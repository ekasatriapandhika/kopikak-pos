# KopiKak POS — Draft Full Stack

Starter project berdasarkan rancangan Sistem Kasir Mobile KopiKak: transaksi, shift, closing kas, produk/stok, pengeluaran, laporan, dan antrean sinkronisasi Google Sheets.

## Stack
- Frontend: React + Vite
- Backend: Node.js + Express
- Database: MySQL
- Auth: JWT + bcrypt
- Sinkronisasi: webhook Google Apps Script (konfigurasi manual)

## Persiapan
1. Install Node.js LTS dan MySQL.
2. Buat database dengan menjalankan `database/schema.sql` melalui MySQL Workbench atau terminal MySQL.
3. Salin `.env.example` menjadi `.env`, lalu isi konfigurasi database dan `JWT_SECRET`.
4. Install dependency dari folder project:

```powershell
npm install
```

5. Buat akun awal. Dari PowerShell, jalankan perintah berikut untuk membuat hash password:

```powershell
node -e "const b=require('bcryptjs'); console.log(b.hashSync('GantiPassword123!', 12))"
```

Salin hasil hash, lalu jalankan SQL berikut di MySQL (ganti hash dan username/password sesuai kebutuhan):

```sql
USE kopikak_pos;
INSERT INTO users (name, username, password_hash, role)
VALUES ('Owner KopiKak', 'owner', 'TEMPEL_HASH_DI_SINI', 'owner');
```

Buat akun kasir/admin dengan pola SQL yang sama dan role `kasir` atau `admin`.

6. Jalankan aplikasi:

```powershell
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:4000/api/health

## Catatan fitur dan batas draft
- Login menggunakan akun yang ada di tabel `users`.
- Kasir wajib memiliki shift aktif.
- Transaksi disimpan dengan database transaction; stok dikurangi saat pembayaran berhasil.
- Closing menghitung: kas awal + penjualan tunai - pengeluaran tunai. QRIS/transfer/e-wallet tidak dihitung sebagai uang laci.
- Pengeluaran dan transaksi masuk ke `sync_logs` dengan status pending.
- Endpoint sinkronisasi memerlukan `GOOGLE_SHEETS_WEBHOOK_URL` berisi URL Web App Apps Script yang menerima POST JSON.
- Data laporan dihitung dari transaksi, HPP item, dan pengeluaran dalam rentang tanggal default bulan berjalan.

### Yang wajib dilengkapi sebelum operasional
1. Buat akun pengguna dan atur password yang kuat.
2. Tambahkan audit log, refund/cancel dengan alasan, pembatasan akses yang lebih rinci, dan backup database.
3. Buat UI cetak struk/printer sesuai perangkat.
4. Implementasikan service worker + IndexedDB dan mekanisme idempotensi/sinkronisasi offline. Draft ini belum menjamin transaksi offline saat server/database tidak dapat diakses.
5. Konfigurasikan Google Apps Script dan uji agar data tidak terduplikasi.
6. Uji perhitungan pajak/diskon, multi-kasir, dua shift, stok, refund, dan closing dengan data nyata.
7. Gunakan HTTPS, secret environment, validasi input tambahan, rate limiting, dan backup rutin saat deployment.

## Struktur folder
```text
kopikak-pos/
├── database/schema.sql
├── server/src/
│   ├── db.js
│   ├── index.js
│   └── middleware/auth.js
├── src/
│   ├── api.js
│   ├── App.jsx
│   ├── main.jsx
│   └── style.css
├── .env.example
├── index.html
├── package.json
└── vite.config.js
```
