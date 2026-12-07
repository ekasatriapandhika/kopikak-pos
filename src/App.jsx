import React, { useEffect, useMemo, useState } from "react";
import { loginWithEmployeeId, logoutUser, db } from "./api";

import {
  collection,
  getDocs,
  onSnapshot,
  query,
  where,
  limit,
  addDoc,
  serverTimestamp,
    doc,
  updateDoc,
  deleteDoc,
  runTransaction
} from "firebase/firestore";
const rupiah = (n) => "Rp " + Number(n || 0).toLocaleString("id-ID");
const seed = [
  {
    id: 1,
    name: "Americano",
    category: "Coffee",
    price: 18000,
    hpp: 7000,
    stock: 30,
  },
  {
    id: 2,
    name: "Latte",
    category: "Coffee",
    price: 20000,
    hpp: 9000,
    stock: 24,
  },
  {
    id: 3,
    name: "Matcha Latte",
    category: "Non Coffee",
    price: 22000,
    hpp: 11000,
    stock: 18,
  },
  {
    id: 4,
    name: "Es Kopi Susu",
    category: "Coffee",
    price: 20000,
    hpp: 8000,
    stock: 40,
  },
  {
    id: 5,
    name: "Caramel Latte",
    category: "Coffee",
    price: 24000,
    hpp: 10000,
    stock: 16,
  },
  {
    id: 6,
    name: "Thai Tea",
    category: "Non Coffee",
    price: 20000,
    hpp: 8500,
    stock: 20,
  },
];
function ProductIllustration({ name = "" }) {
  const product = name.toLowerCase();

  const illustrations = {
    americano: { emoji: "☕", color: "#b88761" },
    "lemon tea": { emoji: "🥛", color: "#e5ad43" },
    "cafe latte": { emoji: "☕", color: "#bd8b62" },
    "roti bakar keju": { emoji: "🧀", color: "#e5ad43" },
    "taro latte": { emoji: "🥛", color: "#a88acb" },
    "matcha latte": { emoji: "🥛", color: "#83a85b" },
    cappuccino: { emoji: "☕", color: "#b88761" },
    chocolate: { emoji: "🥛", color: "#70452f" },
    "susu senyum dede": { emoji: "🥛", color: "#e8c6a5" },
    "roti bakar coklat": { emoji: "🍞", color: "#98603d" },
    "kopi senyum dede": { emoji: "☕", color: "#b88761" },
    "vanilla latte": { emoji: "☕", color: "#d9bd91" },
    "hazelnut latte": { emoji: "☕", color: "#a8794f" },
    "esteh anget": { emoji: "🥛", color: "#a66b45" },
    "lychee tea": { emoji: "🥛", color: "#e5a4b4" },
    "stawberry milk": { emoji: "🥛", color: "#e99cac" },
    "strawberry milk": { emoji: "🥛", color: "#e99cac" },
    "mocha latte": { emoji: "☕", color: "#80533e" },
    "sosis bakar": { emoji: "🌭", color: "#c87545" },
    "chicken nugget": { emoji: "🍗", color: "#dca34d" },
    "kopi susu gula aren": { emoji: "☕", color: "#a66b45" },
    "french fries": { emoji: "🍟", color: "#e8b83f" },
    micau: { emoji: "🥛", color: "#a66b45" },
  };

  const item = illustrations[product] || {
    emoji: "☕",
    color: "#bd8b62",
  };

  return (
    <div
      className="product-illustration"
      style={{ background: `${item.color}18` }}
    >
      <span style={{ fontSize: "58px" }}>{item.emoji}</span>
    </div>
  );
}
export default function App() {
const [user, setUser] = useState(null);
const [employeeId, setEmployeeId] = useState("");
const [pin, setPin] = useState("");
const [loginLoading, setLoginLoading] = useState(false);
const [page, setPage] = useState("Dashboard"),
  [products, setProducts] = useState([]),
  [shift, setShift] = useState(null),
  [cart, setCart] = useState({}),
  [category, setCategory] = useState("Semua"),
  [search, setSearch] = useState(""),
  [message, setMessage] = useState(""),
  [report, setReport] = useState(null),
  [expenses, setExpenses] = useState([]),
  [transactions, setTransactions] = useState([]);

const [received, setReceived] = useState("");
const [paymentMethod, setPaymentMethod] = useState("tunai");
const [receipt, setReceipt] = useState(null);
const [selectedTransaction, setSelectedTransaction] = useState(null);
const [reportType, setReportType] = useState("keseluruhan");
const [reportPeriod, setReportPeriod] = useState("semua");
const [reportDate, setReportDate] = useState("");
const [reportMonth, setReportMonth] = useState("");
const [reportYear, setReportYear] = useState(
  String(new Date().getFullYear())
);
const [selectedShiftId, setSelectedShiftId] = useState("");
const [shifts, setShifts] = useState([]);
const [reportTransactions, setReportTransactions] = useState([]);
const [reportExpenses, setReportExpenses] = useState([]);

const role = user?.role;
const canManage = ["admin", "owner"].includes(role);
const filtered = products.filter((p) => {
  const cocokKategori =
    category === "Semua" || p.category === category;
  const cocokPencarian = p.name
    ?.toLowerCase()
    .includes(search.toLowerCase());

  return p.active !== false && cocokKategori && cocokPencarian;
});

const total = Object.entries(cart).reduce((sum, [id, quantity]) => {
  const product = products.find((p) => p.id === id);

  return sum + (product ? Number(product.price) * quantity : 0);
}, 0);
const change = Math.max(0, Number(received || 0) - total);
  async function load() {
  try {
    // Mengambil produk dari Firestore
    const productSnapshot = await getDocs(
      collection(db, "products")
    );

    const productData = productSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data()
    }));

    setProducts(productData);
    // Mengambil riwayat transaksi
const transactionSnapshot = await getDocs(
  collection(db, "transactions")
);

const transactionData = transactionSnapshot.docs.map((doc) => ({
  id: doc.id,
  ...doc.data()
}));

setTransactions(transactionData);

    // Mengambil shift yang masih aktif
    const shiftQuery = query(
      collection(db, "shifts"),
      where("status", "==", "open"),
      limit(1)
    );

    const shiftSnapshot = await getDocs(shiftQuery);

    if (!shiftSnapshot.empty) {
      const shiftDoc = shiftSnapshot.docs[0];

      setShift({
        id: shiftDoc.id,
        ...shiftDoc.data()
      });
    } else {
      setShift(null);
    }
    // Mengambil semua data shift untuk laporan
const allShiftSnapshot = await getDocs(
  collection(db, "shifts")
);

const shiftData = allShiftSnapshot.docs.map((item) => ({
  id: item.id,
  ...item.data()
}));

setShifts(shiftData);

  } catch (e) {
    setMessage(e.message);
  }
}
  async function handleLogin(e) {
  e.preventDefault();

  try {
    setLoginLoading(true);
    setMessage("");

    const loggedInUser = await loginWithEmployeeId(
      employeeId,
      pin
    );

    setUser(loggedInUser);
    setEmployeeId("");
    setPin("");
    setPage("Dashboard");

  } catch (error) {
    console.error("Gagal login:", error);
    setMessage("ID Pegawai atau PIN salah.");
  } finally {
    setLoginLoading(false);
  }
}
async function handleLogout() {
  try {
    await logoutUser();
    setUser(null);
    setPage("Dashboard");
    setCart({});
    setReceipt(null);
    setSelectedTransaction(null);
    setMessage("");
  } catch (error) {
    console.error("Gagal logout:", error);
    setMessage("Gagal keluar dari akun.");
  }
}
useEffect(() => {
  if (user) {
    load();
  }
}, [user]);
useEffect(() => {
  if (!user) return;

  const unsubscribeTransactions = onSnapshot(
    collection(db, "transactions"),
    (snapshot) => {
      const data = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data()
      }));

      setReportTransactions(data);
    },
    (error) => setMessage(error.message)
  );

  const unsubscribeExpenses = onSnapshot(
    collection(db, "expenses"),
    (snapshot) => {
      const data = snapshot.docs.map((item) => ({
        id: item.id,
        ...item.data()
      }));

      setReportExpenses(data);
    },
    (error) => setMessage(error.message)
  );

  return () => {
    unsubscribeTransactions();
    unsubscribeExpenses();
  };
}, [user]);
  
  async function checkout(e) {
  e.preventDefault();

  if (!shift) {
    setMessage("Buka shift terlebih dahulu.");
    return;
  }

  const f = new FormData(e.currentTarget);
  const form = e.currentTarget;

  try {
    const paymentMethod = f.get("method");
    const amountReceived = Number(f.get("received") || total);

    if (paymentMethod === "tunai" && amountReceived < total) {
      setMessage("Uang pembayaran masih kurang.");
      return;
    }

    const items = Object.entries(cart)
      .filter(([, quantity]) => quantity > 0)
      .map(([id, quantity]) => ({
        productId: id,
        quantity
      }));

    if (items.length === 0) {
      setMessage("Keranjang masih kosong.");
      return;
    }

    const result = await runTransaction(db, async (transaction) => {
      const productSnapshots = [];

      for (const item of items) {
        const productRef = doc(db, "products", item.productId);
        const productSnapshot = await transaction.get(productRef);

        if (!productSnapshot.exists()) {
          throw new Error("Produk tidak ditemukan.");
        }

        const product = productSnapshot.data();

        if (Number(product.stock) < item.quantity) {
          throw new Error(`Stok ${product.name} tidak mencukupi.`);
        }

        productSnapshots.push({
          ref: productRef,
          data: product,
          quantity: item.quantity
        });
      }

      const transactionItems = productSnapshots.map((item) => ({
        product_id: item.ref.id,
        name: item.data.name,
        quantity: item.quantity,
        price: Number(item.data.price),
        hpp: Number(item.data.hpp),
        subtotal: Number(item.data.price) * item.quantity
      }));

      const transactionTotal = transactionItems.reduce(
        (sum, item) => sum + item.subtotal,
        0
      );

      const transactionRef = doc(collection(db, "transactions"));

      for (const item of productSnapshots) {
        transaction.update(item.ref, {
          stock: Number(item.data.stock) - item.quantity,
          updatedAt: serverTimestamp()
        });
      }

      transaction.set(transactionRef, {
        transaction_code: "KK-" + Date.now(),
        items: transactionItems,
        notes: f.get("notes") || "",
        total: transactionTotal,
        payment_method: paymentMethod,
        amount_received: paymentMethod === "tunai" ? amountReceived : transactionTotal,
        change: paymentMethod === "tunai" ? amountReceived - transactionTotal : 0,
        shift_id: shift.id,
        created_by: user.uid,
        created_at: serverTimestamp()
      });

      return {
  transactionCode: "KK-" + Date.now(),
  total: transactionTotal,
  items: transactionItems,
  paymentMethod,
  amountReceived: paymentMethod === "tunai" ? amountReceived : transactionTotal,
  change: paymentMethod === "tunai" ? amountReceived - transactionTotal : 0,
  notes: f.get("notes") || "",
  createdAt: new Date()
};
    });

   setReceipt(result);
setCart({});
setReceived("");
form.reset();
await load();

    setMessage(
      `Transaksi ${result.transactionCode} berhasil. Total ${rupiah(result.total)}.`
    );

  } catch (e) {
    setMessage(e.message);
  }
}
 async function addProduct(e) {
    console.log("TOMBOL TAMBAH DIKLIK");
  e.preventDefault();

  const f = new FormData(e.currentTarget);
  const form = e.currentTarget;

  try {
    await addDoc(collection(db, "products"), {
      name: f.get("name"),
      category: f.get("category"),
      price: Number(f.get("price")),
      hpp: Number(f.get("hpp")),
      stock: Number(f.get("stock")),
      active: true,
      createdAt: serverTimestamp()
    });
    console.log("PRODUK BERHASIL DISIMPAN");

    form.reset();
    await load();

    setMessage("Produk berhasil ditambahkan ke Firebase.");

  } catch (e) {
  console.error("GAGAL MENYIMPAN PRODUK:", e);
  setMessage(e.message);
}
}
async function deleteProduct(id, name) {
  const yakin = window.confirm(
    `Yakin ingin menghapus produk ${name}?`
  );

  if (!yakin) return;

  try {
    await deleteDoc(doc(db, "products", id));
    await load();

    setMessage(`Produk ${name} berhasil dihapus.`);
  } catch (e) {
    console.error(e);
    setMessage(e.message);
  }
}
async function openShift(e) {
  e.preventDefault();

  const form = e.currentTarget;
  const f = new FormData(form);

  try {
    const shiftData = {
      shift_name: f.get("shift"),
      opening_cash: Number(f.get("cash")),
      status: "open",
      opened_by: user.uid,
      opened_at: serverTimestamp()
    };

    const shiftRef = await addDoc(
      collection(db, "shifts"),
      shiftData
    );

    setShift({
      id: shiftRef.id,
      ...shiftData
    });

    form.reset();
    setMessage("Shift berhasil dibuka.");
  } catch (e) {
    console.error(e);
    setMessage(e.message);
  }
}
async function closeShift(e) {
  e.preventDefault();

  const f = new FormData(e.currentTarget);

  try {
    await updateDoc(doc(db, "shifts", shift.id), {
      status: "closed",
      physical_cash: Number(f.get("physical")),
      closing_note: f.get("note"),
      closed_at: serverTimestamp()
    });

    setShift(null);
    setCart({});
    await load();

    setMessage("Shift berhasil ditutup.");
  } catch (e) {
    console.error(e);
    setMessage(e.message);
  }
}
  async function addExpense(e) {
  e.preventDefault();
  const form = e.currentTarget;

  const f = new FormData(e.currentTarget);

  try {
    if (!shift) {
      setMessage("Buka shift terlebih dahulu.");
      return;
    }

    await addDoc(collection(db, "expenses"), {
      description: f.get("description"),
      category: f.get("category"),
      payment_method: f.get("method"),
      amount: Number(f.get("amount")),
      shift_id: shift.id,
      created_by: user.uid,
      created_at: serverTimestamp()
    });

    form.reset();

    setMessage("Pengeluaran berhasil disimpan ke Firebase.");

  } catch (e) {
    setMessage(e.message);
  }
}
 async function loadReport() {
  try {
    let transactionData = [...reportTransactions];
    let expenseData = [...reportExpenses];

    const startDate = (date) => {
      const d = new Date(date);
      d.setHours(0, 0, 0, 0);
      return d;
    };

    const isWithinPeriod = (timestamp) => {
      if (!timestamp?.toDate) return false;

      const date = timestamp.toDate();

      if (reportPeriod === "tanggal") {
        return reportDate &&
          date.toDateString() === new Date(reportDate).toDateString();
      }

      if (reportPeriod === "bulan") {
        return reportMonth &&
          date.getFullYear() === Number(reportMonth.split("-")[0]) &&
          date.getMonth() === Number(reportMonth.split("-")[1]) - 1;
      }

      if (reportPeriod === "tahun") {
        return date.getFullYear() === Number(reportYear);
      }

      return true;
    };

    if (reportType === "per_shift" && selectedShiftId) {
      transactionData = transactionData.filter(
        (item) => item.shift_id === selectedShiftId
      );

      expenseData = expenseData.filter(
        (item) => item.shift_id === selectedShiftId
      );
    }

    if (reportPeriod !== "semua") {
      transactionData = transactionData.filter(
        (item) => isWithinPeriod(item.created_at)
      );

      expenseData = expenseData.filter(
        (item) => isWithinPeriod(item.created_at)
      );
    }

    let sales = 0;
    let hpp = 0;
    let expensesTotal = 0;

    const paymentBreakdown = {
      tunai: 0,
      qris: 0,
      transfer: 0,
      "e-wallet": 0
    };

    transactionData.forEach((item) => {
      const amount = Number(item.total || 0);

      sales += amount;

      const method = item.payment_method;

      if (paymentBreakdown[method] !== undefined) {
        paymentBreakdown[method] += amount;
      }

      (item.items || []).forEach((product) => {
        hpp +=
          Number(product.hpp || 0) *
          Number(product.quantity || 0);
      });
    });

    expenseData.forEach((item) => {
      expensesTotal += Number(item.amount || 0);
    });

    const grossProfit = sales - hpp;
    const estimatedProfit = grossProfit - expensesTotal;

    setReport({
      sales,
      transactions: transactionData.length,
      hpp,
      expenses: expensesTotal,
      gross_profit: grossProfit,
      estimated_profit: estimatedProfit,
      paymentBreakdown
    });

  } catch (e) {
    setMessage(e.message);
  }
}
useEffect(() => {
  if (page === "Laporan") {
    loadReport();
  }
}, [
  page,
  reportTransactions,
  reportExpenses,
  reportType,
  reportPeriod,
  reportDate,
  reportMonth,
  reportYear,
  selectedShiftId
]);
  async function sync() {
    try {
      const d = await api("/sync/run", { method: "POST", body: "{}" });
      setMessage(
        `Sinkronisasi selesai: ${d.success}/${d.processed} data berhasil.`,
      );
    } catch (e) {
      setMessage(e.message);
    }
  }
 if (!user) {
  return (
    <div className="login-container">
      <form className="login-box" onSubmit={handleLogin}>
        <h1>☕ KopiKak POS</h1>
        <p>Silakan masuk ke akun pegawai</p>

        <label>
          ID Pegawai
          <input
            type="text"
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            placeholder="Masukkan ID Pegawai"
            required
          />
        </label>

        <label>
          PIN
          <input
            type="password"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="Masukkan PIN"
            required
          />
        </label>

        {message && <p className="error">{message}</p>}

        <button
          type="submit"
          className="primary"
          disabled={loginLoading}
        >
          {loginLoading ? "Memproses..." : "Masuk"}
        </button>
      </form>
    </div>
  );
}
 const nav = [
  "Dashboard",
  "Kasir",
  "Riwayat Transaksi",
  "Produk",
  "Shift",
  "Pengeluaran",
  "Laporan",
];
  return (
    <div className="layout">
      <aside>
        <div className="brand">
          ☕ <b>KopiKak</b>
          <small>Good Coffee, Good Mood</small>
        </div>
        <nav>
          {nav
            .filter(
              (n) =>
                !["Produk", "Pengeluaran", "Laporan", "Google Sheets"].includes(
                  n,
                ) || canManage,
            )
            .map((n) => (
              <button
                className={page === n ? "selected" : ""}
               onClick={() => {
  setPage(n);

  if (n === "Laporan") loadReport();
  if (n === "Riwayat Transaksi") load();
}}
              >
                {n}
              </button>
            ))}
        </nav>
        <div className="sideuser">
          <b>{user.name}</b>
          <small>{user.role}</small>
        </div>
        <button
  type="button"
  className="logout-button"
  onClick={handleLogout}
>
  Keluar
</button>
      </aside>
      <main>
        <header>
          <div>
            <h1>{page}</h1>
            <p>Panel pengelolaan operasional KopiKak</p>
          </div>
          <span className={shift ? "online" : "offline"}>
            {shift ? "● Shift aktif" : "● Belum ada shift"}
          </span>
        </header>
        {message && (
          <div className="notice">
            {message}
            <button onClick={() => setMessage("")}>×</button>
          </div>
        )}
        {receipt && (
  <section className="box receipt">
    <h2>KopiKak</h2>
    <p>Struk Pembelian</p>
    <hr />

    <p>Nomor: {receipt.transactionCode}</p>
    <p>
      Tanggal: {receipt.createdAt.toLocaleString("id-ID")}
    </p>

    <hr />

    {receipt.items.map((item, index) => (
      <div key={index}>
        <p>
          {item.name} x {item.quantity}
        </p>
        <p>{rupiah(item.subtotal)}</p>
      </div>
    ))}

    <hr />

    <h3>Total: {rupiah(receipt.total)}</h3>
    <p>Metode: {receipt.paymentMethod}</p>

    {receipt.paymentMethod === "tunai" && (
      <>
        <p>Uang diterima: {rupiah(receipt.amountReceived)}</p>
        <p>Kembalian: {rupiah(receipt.change)}</p>
      </>
    )}

    {receipt.notes && <p>Catatan: {receipt.notes}</p>}

    <button className="primary" onClick={() => window.print()}>
      Cetak Struk
    </button>

    <button onClick={() => setReceipt(null)}>
      Tutup Struk
    </button>
  </section>
)}
        {page === "Dashboard" && (
          <>
            <div className="stats">
              <article>
                <small>Produk aktif</small>
                <strong>{products.length}</strong>
              </article>
              <article>
                <small>Status shift</small>
                <strong>{shift ? "Aktif" : "Belum dibuka"}</strong>
              </article>
              <article>
                <small>Pengguna</small>
                <strong>{user.role}</strong>
              </article>
            </div>
            <section className="box">
              <h2>Selamat datang, {user.name}</h2>
              <p>
                Mulai dengan membuka shift, lalu catat pesanan pelanggan melalui
                menu Kasir.
              </p>
              <button className="primary" onClick={() => setPage("Kasir")}>
                Buka halaman kasir
              </button>
            </section>
          </>
        )}
        {page === "Kasir" && (
          <div className="pos">
            <section className="box">
              <div className="toolbar">
                <input
                  placeholder="Cari menu..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {["Semua", "Coffee", "Non Coffee", "Snack"].map((c) => (
                  <button
                    className={category === c ? "chip active" : "chip"}
                    onClick={() => setCategory(c)}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="products">
                {filtered.map((p) => (
                  <button
                    className="product"
                    disabled={!shift || p.stock <= 0}
                    onClick={() =>
                      setCart({
                        ...cart,
                        [p.id]: Math.min((cart[p.id] || 0) + 1, p.stock),
                      })
                    }
                  >
                    <ProductIllustration name={p.name} />
                    <b>{p.name}</b>
                    <small>Stok {p.stock}</small>
                    <strong>{rupiah(p.price)}</strong>
                  </button>
                ))}
              </div>
            </section>
            <section className="box">
              <h2>Keranjang</h2>
              {Object.entries(cart).map(([id, q]) => {
  const p = products.find((x) => x.id === id);

  if (!p) return null;

  return (
    <div className="cartrow" key={id}>
      <span>
        {p.name}
        <small>{rupiah(p.price)}</small>
      </span>

      <div>
        <button
          type="button"
          onClick={() =>
            setCart({ ...cart, [id]: Math.max(0, q - 1) })
          }
        >
          −
        </button>

        {" "}{q}{" "}

        <button
          type="button"
          onClick={() =>
            setCart({ ...cart, [id]: Math.min(p.stock, q + 1) })
          }
        >
          +
        </button>

        <button
          type="button"
          onClick={() => {
            const newCart = { ...cart };
            delete newCart[id];
            setCart(newCart);
          }}
        >
          Hapus
        </button>
      </div>
    </div>
  );
})}
              <div className="grand">
                <span>Total</span>
                <b>{rupiah(total)}</b>
              </div>
              <form onSubmit={checkout}>
                <label>
                  Metode pembayaran
                  <select
  name="method"
  value={paymentMethod}
  onChange={(e) => setPaymentMethod(e.target.value)}
>
  <option value="tunai">Tunai</option>
  <option value="qris">QRIS</option>
  <option value="transfer">Transfer</option>
  <option value="e-wallet">E-Wallet</option>
</select>
                </label>
                {paymentMethod === "qris" && (
  <div className="qris-box">
    <h3>Pembayaran QRIS</h3>
    <p>Silakan scan QR Code berikut.</p>

  <div className="qris-placeholder">
  <img
    src="/images/qris-kopikak.jpeg"
    alt="QRIS KopiKak"
    style={{
      width: "100%",
      height: "100%",
      objectFit: "contain"
    }}
    onError={() => console.log("GAMBAR QRIS GAGAL DIMUAT")}
    onLoad={() => console.log("GAMBAR QRIS BERHASIL DIMUAT")}
  />
</div>

    <h2>{rupiah(total)}</h2>

    <small>Pastikan pembayaran sudah diterima sebelum menyimpan transaksi.</small>
  </div>
)}
            {paymentMethod === "tunai" && (
  <>
    <label>
      Uang diterima (tunai)
      <input
        name="received"
        type="number"
        min="0"
        value={received}
        onChange={(e) => setReceived(e.target.value)}
        placeholder="Masukkan uang pelanggan"
      />
    </label>

    <div className="grand">
      <span>Kembalian</span>
      <b>{rupiah(change)}</b>
    </div>
  </>
)}
<label>
  Catatan pesanan
  <textarea
    name="notes"
    placeholder="Contoh: less sugar, no ice, pisahkan sedotan..."
    rows="3"
  />
</label>
                <button className="primary" disabled={!shift || !total}>
                  Simpan transaksi
                </button>
              </form>
              {!shift && (
                <small className="error">
                  Buka shift sebelum melakukan transaksi.
                </small>
              )}
            </section>
          </div>
        )}
        {page === "Riwayat Transaksi" && (
  <section className="box">
    <h2>Riwayat Transaksi</h2>
    <p>Daftar transaksi penjualan KopiKak.</p>

    <div style={{ overflowX: "auto" }}>
      <table>
        <thead>
          <tr>
            <th>No.</th>
            <th>Kode Transaksi</th>
            <th>Tanggal</th>
            <th>Total</th>
            <th>Pembayaran</th>
          </tr>
        </thead>

        <tbody>
          {transactions.length === 0 ? (
            <tr>
              <td colSpan="5">Belum ada transaksi.</td>
            </tr>
          ) : (
            transactions.map((item, index) => (
            <tr
  key={item.id}
  onClick={() => setSelectedTransaction(item)}
  style={{ cursor: "pointer" }}
>
                <td>{index + 1}</td>
                <td>{item.transaction_code}</td>
                <td>
                  {item.created_at?.toDate
                    ? item.created_at.toDate().toLocaleString("id-ID")
                    : "-"}
                </td>
                <td>{rupiah(item.total)}</td>
                <td>{item.payment_method?.toUpperCase()}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </section>
)}
{selectedTransaction && (
  <section className="box">
    <h2>Detail Transaksi</h2>

    <p>
      <strong>Kode Transaksi:</strong>{" "}
      {selectedTransaction.transaction_code}
    </p>

    <p>
      <strong>Tanggal:</strong>{" "}
      {selectedTransaction.created_at?.toDate
        ? selectedTransaction.created_at.toDate().toLocaleString("id-ID")
        : "-"}
    </p>

    <hr />

    <h3>Produk yang Dibeli</h3>

    {selectedTransaction.items?.map((item, index) => (
      <div key={index}>
        <p><strong>{item.name}</strong></p>
        <p>Harga: {rupiah(item.price)}</p>
        <p>Jumlah: {item.quantity}</p>
        <p>Subtotal: {rupiah(item.subtotal)}</p>
        <hr />
      </div>
    ))}

    <h3>Total: {rupiah(selectedTransaction.total)}</h3>

    <p>
      Metode Pembayaran:{" "}
      {selectedTransaction.payment_method?.toUpperCase()}
    </p>

    <p>Uang Diterima: {rupiah(selectedTransaction.amount_received)}</p>
    <p>Kembalian: {rupiah(selectedTransaction.change)}</p>

    {selectedTransaction.notes && (
      <p>Catatan: {selectedTransaction.notes}</p>
    )}

    <button
      onClick={() => setSelectedTransaction(null)}
    >
      Tutup Detail
    </button>
  </section>
)}
        {page === "Produk" && (
          <section className="box">
            <h2>Tambah produk</h2>
            <form className="formgrid" onSubmit={addProduct}>
              <label>
                Nama
                <input name="name" required />
              </label>
              <label>
                Kategori
                <select name="category">
                  <option>Coffee</option>
                  <option>Non Coffee</option>
                  <option>Snack</option>
                </select>
              </label>
              <label>
                Harga jual
                <input name="price" type="number" min="1" required />
              </label>
              <label>
                HPP
                <input name="hpp" type="number" min="0" required />
              </label>
              <label>
                Stok
                <input name="stock" type="number" min="0" required />
              </label>
              <button className="primary">Tambah</button>
            </form>
            <h2>Daftar produk</h2>
            <div className="tablewrap">
              <table>
                <thead>
                  <tr>
                    <th>Nama</th>
                    <th>Kategori</th>
                    <th>Harga</th>
                    <th>HPP</th>
                    <th>Stok</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr>
                      <td>{p.name}</td>
                      <td>{p.category}</td>
                      <td>{rupiah(p.price)}</td>
                      <td>{rupiah(p.hpp)}</td>
                     <td>{p.stock}</td>
<td>
  <button
    type="button"
    onClick={() => deleteProduct(p.id, p.name)}
  >
    Hapus
  </button>
</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
        {page === "Shift" && (
          <section className="box">
            {shift ? (
              <>
                <h2>Shift {shift.shift_name} sedang aktif</h2>
                <p>Kas awal: {rupiah(shift.opening_cash)}</p>
                <form onSubmit={closeShift}>
                  <label>
                    Uang fisik di laci
                    <input name="physical" type="number" min="0" required />
                  </label>
                  <label>
                    Catatan selisih
                    <input name="note" placeholder="Wajib jika ada selisih" />
                  </label>
                  <button className="primary">Konfirmasi closing</button>
                </form>
              </>
            ) : (
              <>
                <h2>Buka shift</h2>
                <form onSubmit={openShift}>
                  <label>
                    Nama shift
                    <select name="shift">
                      <option>Pagi</option>
                      <option>Sore</option>
                      <option>Malam</option>
                    </select>
                  </label>
                  <label>
                    Kas awal (Rp)
                    <input
                      name="cash"
                      type="number"
                      min="0"
                      defaultValue="500000"
                      required
                    />
                  </label>
                  <button className="primary">Buka shift</button>
                </form>
              </>
            )}
          </section>
        )}
        {page === "Pengeluaran" && (
          <section className="box">
            <h2>Catat pengeluaran</h2>
            <form onSubmit={addExpense}>
              <label>
                Keterangan
                <input name="description" required />
              </label>
              <label>
                Kategori
                <input name="category" defaultValue="Operasional" />
              </label>
              <label>
                Metode
                <select name="method">
                  <option value="tunai">Tunai</option>
                  <option value="transfer">Transfer</option>
                </select>
              </label>
              <label>
                Nominal
                <input name="amount" type="number" min="1" required />
              </label>
              <button className="primary">Simpan pengeluaran</button>
            </form>
          </section>
        )}
        {page === "Laporan" && (
  <section className="box">
    <h2>Laporan Keuangan KopiKak</h2>

    <div className="formgrid">
      <label>
        Jenis Laporan
        <select
          value={reportType}
          onChange={(e) => setReportType(e.target.value)}
        >
          <option value="keseluruhan">Keseluruhan</option>
          <option value="per_shift">Per Shift</option>
        </select>
      </label>

      {reportType === "per_shift" && (
        <label>
          Pilih Shift
          <select
            value={selectedShiftId}
            onChange={(e) => setSelectedShiftId(e.target.value)}
          >
            <option value="">Semua Shift</option>
            {shifts.map((item) => (
              <option key={item.id} value={item.id}>
                {item.shift_name} - {item.id}
              </option>
            ))}
          </select>
        </label>
      )}

      <label>
        Periode Laporan
        <select
          value={reportPeriod}
          onChange={(e) => setReportPeriod(e.target.value)}
        >
          <option value="semua">Semua Periode</option>
          <option value="tanggal">Tanggal Tertentu</option>
          <option value="bulan">Bulanan</option>
          <option value="tahun">Tahunan</option>
        </select>
      </label>

      {reportPeriod === "tanggal" && (
        <label>
          Pilih Tanggal
          <input
            type="date"
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
          />
        </label>
      )}

      {reportPeriod === "bulan" && (
        <label>
          Pilih Bulan
          <input
            type="month"
            value={reportMonth}
            onChange={(e) => setReportMonth(e.target.value)}
          />
        </label>
      )}

      {reportPeriod === "tahun" && (
        <label>
          Pilih Tahun
          <input
            type="number"
            value={reportYear}
            onChange={(e) => setReportYear(e.target.value)}
          />
        </label>
      )}
    </div>

    <button
      className="primary"
      onClick={loadReport}
      style={{ marginTop: "16px" }}
    >
      Terapkan Filter
    </button>

    {report && (
      <>
        <h3 style={{ marginTop: "28px" }}>
          Ringkasan Keuangan
        </h3>

        <div className="stats">
          {[
            ["Total Omzet", report.sales],
            ["Total Transaksi", report.transactions],
            ["Total HPP", report.hpp],
            ["Total Pengeluaran", report.expenses],
            ["Laba Kotor", report.gross_profit],
            ["Estimasi Laba Bersih", report.estimated_profit]
          ].map(([k, v]) => (
            <article key={k}>
              <small>{k}</small>
              <strong>
                {k === "Total Transaksi" ? v : rupiah(v)}
              </strong>
            </article>
          ))}
        </div>

        <h3 style={{ marginTop: "28px" }}>
          Rincian Metode Pembayaran
        </h3>

        <div className="stats">
          {[
            ["Tunai", report.paymentBreakdown.tunai],
            ["QRIS", report.paymentBreakdown.qris],
            ["Transfer", report.paymentBreakdown.transfer],
            ["E-Wallet", report.paymentBreakdown["e-wallet"]]
          ].map(([name, amount]) => (
            <article key={name}>
              <small>{name}</small>
              <strong>{rupiah(amount)}</strong>
            </article>
          ))}
        </div>
      </>
    )}
  </section>
)}      
      </main>
    </div>
  );
}
