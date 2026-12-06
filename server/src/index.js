require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('./db');
const { auth, allow } = require('./middleware/auth');
const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
app.use(express.json({ limit: '1mb' }));
const asyncRoute = fn => (req,res,next) => Promise.resolve(fn(req,res,next)).catch(next);

app.get('/api/health', (req,res) => res.json({ status:'ok', app:'KopiKak POS' }));

app.post('/api/auth/login', asyncRoute(async (req,res) => {
  const { username, password } = req.body;
  if (!username || !password) return res.status(400).json({message:'Username dan password wajib diisi.'});
  const [rows] = await pool.query('SELECT * FROM users WHERE username=? AND active=1 LIMIT 1',[username]);
  if (!rows.length || !(await bcrypt.compare(password, rows[0].password_hash)))
    return res.status(401).json({message:'Username atau password salah.'});
  const u = rows[0];
  const token = jwt.sign({id:u.id,name:u.name,username:u.username,role:u.role}, process.env.JWT_SECRET, {expiresIn:'12h'});
  res.json({ token, user:{id:u.id,name:u.name,username:u.username,role:u.role} });
}));

app.get('/api/products', auth, asyncRoute(async (req,res) => {
  const [rows] = await pool.query('SELECT id,name,category,price,hpp,stock,active FROM products WHERE active=1 ORDER BY name');
  res.json(rows);
}));
app.post('/api/products', auth, allow('admin','owner'), asyncRoute(async (req,res) => {
  const {name,category,price,hpp=0,stock=0} = req.body;
  if (!name || !category || !(Number(price)>0) || Number(hpp)<0 || Number(stock)<0) return res.status(400).json({message:'Data produk tidak valid.'});
  const [r] = await pool.query('INSERT INTO products(name,category,price,hpp,stock) VALUES(?,?,?,?,?)',[name,category,price,hpp,stock]);
  res.status(201).json({id:r.insertId,message:'Produk ditambahkan.'});
}));
app.put('/api/products/:id', auth, allow('admin','owner'), asyncRoute(async (req,res) => {
  const {name,category,price,hpp,stock,active=true} = req.body;
  await pool.query('UPDATE products SET name=?,category=?,price=?,hpp=?,stock=?,active=? WHERE id=?',[name,category,price,hpp,stock,active,req.params.id]);
  res.json({message:'Produk diperbarui.'});
}));

app.post('/api/shifts/open', auth, asyncRoute(async (req,res) => {
  const {shift_name,opening_cash} = req.body;
  if (!shift_name || Number(opening_cash)<0) return res.status(400).json({message:'Nama shift dan kas awal wajib benar.'});
  const [open] = await pool.query("SELECT id FROM shifts WHERE user_id=? AND status='open'",[req.user.id]);
  if (open.length) return res.status(409).json({message:'Anda masih memiliki shift aktif.'});
  const [r] = await pool.query('INSERT INTO shifts(user_id,shift_name,opening_cash) VALUES(?,?,?)',[req.user.id,shift_name,opening_cash]);
  res.status(201).json({id:r.insertId,message:'Shift dibuka.'});
}));
app.get('/api/shifts/current', auth, asyncRoute(async (req,res) => {
  const [rows] = await pool.query("SELECT * FROM shifts WHERE user_id=? AND status='open' ORDER BY id DESC LIMIT 1",[req.user.id]);
  res.json(rows[0] || null);
}));
app.post('/api/shifts/:id/close', auth, asyncRoute(async (req,res) => {
  const {physical_cash,note=''} = req.body;
  const [s] = await pool.query("SELECT * FROM shifts WHERE id=? AND user_id=? AND status='open' FOR UPDATE",[req.params.id,req.user.id]);
  if (!s.length) return res.status(404).json({message:'Shift aktif tidak ditemukan.'});
  const [sales] = await pool.query("SELECT COALESCE(SUM(total),0) total FROM transactions WHERE shift_id=? AND payment_method='tunai' AND status='paid'",[req.params.id]);
  const [exp] = await pool.query("SELECT COALESCE(SUM(amount),0) total FROM expenses WHERE shift_id=? AND payment_method='tunai'",[req.params.id]);
  const expected = Number(s[0].opening_cash)+Number(sales[0].total)-Number(exp[0].total);
  const difference = Number(physical_cash)-expected;
  if (difference!==0 && !String(note).trim()) return res.status(400).json({message:'Catatan selisih wajib diisi.'});
  await pool.query("UPDATE shifts SET status='closed',closed_at=NOW(),physical_cash=?,expected_cash=?,cash_difference=?,closing_note=? WHERE id=?",
    [physical_cash,expected,difference,note,req.params.id]);
  res.json({message:'Shift ditutup.',expected_cash:expected,cash_difference:difference});
}));

app.post('/api/transactions', auth, asyncRoute(async (req,res) => {
  const {items,payment_method,amount_received,discount=0,client_id} = req.body;
  if (!Array.isArray(items)||!items.length) return res.status(400).json({message:'Keranjang kosong.'});
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [shifts] = await conn.query("SELECT * FROM shifts WHERE user_id=? AND status='open' LIMIT 1 FOR UPDATE",[req.user.id]);
    if (!shifts.length) throw Object.assign(new Error('Buka shift sebelum transaksi.'),{status:400});
    if (!['tunai','qris','transfer','e-wallet'].includes(payment_method)) throw Object.assign(new Error('Metode pembayaran tidak valid.'),{status:400});
    let subtotal=0, lines=[];
    for (const item of items) {
      const [p] = await conn.query('SELECT * FROM products WHERE id=? AND active=1 FOR UPDATE',[item.product_id]);
      if (!p.length || !Number.isInteger(Number(item.quantity)) || Number(item.quantity)<=0) throw Object.assign(new Error('Produk atau jumlah tidak valid.'),{status:400});
      if (p[0].stock < item.quantity) throw Object.assign(new Error(`Stok ${p[0].name} tidak mencukupi.`),{status:400});
      const line = Number(p[0].price)*Number(item.quantity); subtotal+=line;
      lines.push({p:p[0],quantity:Number(item.quantity),line});
    }
    const total=Math.max(0,subtotal-Number(discount));
    const received=Number(amount_received ?? total);
    if (payment_method==='tunai' && received<total) throw Object.assign(new Error('Uang diterima kurang dari total.'),{status:400});
    const code=client_id || `KK-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
    const [tr]=await conn.query(`INSERT INTO transactions(transaction_code,user_id,shift_id,subtotal,discount,total,payment_method,amount_received,change_amount)
      VALUES(?,?,?,?,?,?,?,?,?)`,[code,req.user.id,shifts[0].id,subtotal,discount,total,payment_method,received,payment_method==='tunai'?received-total:0]);
    for (const line of lines) {
      await conn.query(`INSERT INTO transaction_items(transaction_id,product_id,product_name,quantity,unit_price,unit_hpp,line_total)
        VALUES(?,?,?,?,?,?,?)`,[tr.insertId,line.p.id,line.p.name,line.quantity,line.p.price,line.p.hpp,line.line]);
      await conn.query('UPDATE products SET stock=stock-? WHERE id=?',[line.quantity,line.p.id]);
    }
    await conn.query("INSERT IGNORE INTO sync_logs(record_type,record_id,status) VALUES('transaction',?,'pending')",[tr.insertId]);
    await conn.commit();
    res.status(201).json({id:tr.insertId,transaction_code:code,subtotal,total,change:payment_method==='tunai'?received-total:0,sync_status:'pending'});
  } catch(e) { await conn.rollback(); throw e; } finally { conn.release(); }
}));

app.post('/api/expenses', auth, allow('admin','owner'), asyncRoute(async (req,res) => {
  const {description,category='Operasional',payment_method='tunai',amount,shift_id=null}=req.body;
  if (!description || !(Number(amount)>0)) return res.status(400).json({message:'Keterangan dan nominal wajib diisi.'});
  const [r]=await pool.query('INSERT INTO expenses(user_id,shift_id,description,category,payment_method,amount) VALUES(?,?,?,?,?,?)',[req.user.id,shift_id,description,category,payment_method,amount]);
  await pool.query("INSERT IGNORE INTO sync_logs(record_type,record_id,status) VALUES('expense',?,'pending')",[r.insertId]);
  res.status(201).json({id:r.insertId,message:'Pengeluaran tersimpan.'});
}));

app.get('/api/reports/summary', auth, allow('admin','owner'), asyncRoute(async (req,res) => {
  const from=req.query.from || new Date(new Date().getFullYear(),new Date().getMonth(),1).toISOString().slice(0,10);
  const to=req.query.to || new Date().toISOString().slice(0,10);
  const [[sales]] = await pool.query(`SELECT COALESCE(SUM(total),0) sales,COUNT(*) transactions FROM transactions WHERE status='paid' AND DATE(created_at) BETWEEN ? AND ?`,[from,to]);
  const [[cost]] = await pool.query(`SELECT COALESCE(SUM(ti.quantity*ti.unit_hpp),0) hpp FROM transaction_items ti JOIN transactions t ON t.id=ti.transaction_id WHERE t.status='paid' AND DATE(t.created_at) BETWEEN ? AND ?`,[from,to]);
  const [[expense]] = await pool.query('SELECT COALESCE(SUM(amount),0) expenses FROM expenses WHERE DATE(created_at) BETWEEN ? AND ?',[from,to]);
  res.json({...sales,hpp:cost.hpp,expenses:expense.expenses,gross_profit:Number(sales.sales)-Number(cost.hpp),estimated_profit:Number(sales.sales)-Number(cost.hpp)-Number(expense.expenses)});
}));

app.get('/api/sync/pending', auth, allow('admin','owner'), asyncRoute(async (req,res) => {
  const [rows]=await pool.query("SELECT * FROM sync_logs WHERE status IN ('pending','failed') ORDER BY id LIMIT 100");
  res.json(rows);
}));
app.post('/api/sync/run', auth, allow('admin','owner'), asyncRoute(async (req,res) => {
  const url=process.env.GOOGLE_SHEETS_WEBHOOK_URL;
  if (!url) return res.status(503).json({message:'GOOGLE_SHEETS_WEBHOOK_URL belum dikonfigurasi.'});
  const fetcher = global.fetch;
  const [rows]=await pool.query("SELECT * FROM sync_logs WHERE status IN ('pending','failed') ORDER BY id LIMIT 100");
  let success=0;
  for (const row of rows) {
    try {
      let data;
      if (row.record_type==='transaction') {
        const [[header]]=await pool.query('SELECT * FROM transactions WHERE id=?',[row.record_id]);
        const [items]=await pool.query('SELECT * FROM transaction_items WHERE transaction_id=?',[row.record_id]);
        data={...header,items};
      } else {
        const [[expense]]=await pool.query('SELECT * FROM expenses WHERE id=?',[row.record_id]); data=expense;
      }
      const response=await fetcher(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({record_type:row.record_type,data})});
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      await pool.query("UPDATE sync_logs SET status='success',synced_at=NOW(),message=NULL WHERE id=?",[row.id]); success++;
    } catch(e) { await pool.query("UPDATE sync_logs SET status='failed',message=? WHERE id=?",[e.message,row.id]); }
  }
  res.json({processed:rows.length,success,message:'Proses sinkronisasi selesai.'});
}));

app.use((err,req,res,next)=>{ console.error(err); res.status(err.status||500).json({message:err.message||'Terjadi kesalahan server.'}); });
const port=Number(process.env.PORT||4000);
app.listen(port,()=>console.log(`KopiKak API berjalan di http://localhost:${port}`));
