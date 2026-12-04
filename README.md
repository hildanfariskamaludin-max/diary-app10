# 📔 Diary App 10 — Authentication & Authorization

Aplikasi catatan pribadi (private diary) dengan **authentication** dan **authorization** penuh.
Setiap pengguna hanya bisa melihat, mengubah, dan menghapus catatannya sendiri.

Praktikum **Modul 10 — Mobile Programming**
Program Studi Teknik Informatika, Universitas Muhammadiyah Sukabumi.

---

## 🧱 Teknologi

| Bagian | Teknologi |
|---|---|
| Frontend | React Native + Expo Router (SDK 58) |
| State | Redux Toolkit + React-Redux |
| Penyimpanan token | Expo SecureStore (native) / memori (web) |
| Backend | Node.js + Express 5 |
| Database | MySQL 8 (utf8mb4) |
| Auth | JWT (HS256) + bcryptjs |
| Testing API | Postman / script Node (`fetch`) |

---

## 📁 Struktur Project

```
p10/
├── diary-api10/                 # Backend REST API
│   ├── src/
│   │   ├── db.js                # Pool koneksi MySQL
│   │   ├── auth.js              # Register, login, /me, requireAuth
│   │   ├── diaries.js           # CRUD diary terproteksi
│   │   └── server.js            # Express app + error handler
│   ├── schema.sql               # DDL database + tabel
│   ├── .env                     # Konfigurasi (TIDAK di-commit)
│   ├── .env.example             # Contoh konfigurasi
│   └── package.json
│
└── diary-app10/                 # Aplikasi mobile
    ├── app/
    │   ├── _layout.tsx          # Provider + restore sesi + Stack.Protected
    │   ├── (auth)/
    │   │   ├── _layout.tsx
    │   │   ├── login.tsx
    │   │   └── register.tsx
    │   └── (private)/
    │       ├── _layout.tsx
    │       ├── index.tsx        # Home + logout
    │       ├── create.tsx
    │       ├── detail/[id].tsx  # Detail + hapus
    │       └── edit/[id].tsx    # Edit
    ├── src/
    │   ├── api.ts               # fetch wrapper + tipe
    │   ├── session.ts           # SecureStore helper
    │   ├── authSlice.ts         # State auth
    │   ├── diarySlice.ts        # Thunk CRUD
    │   ├── store.ts             # Redux store + typed hooks
    │   └── ui.tsx               # Komponen Password + styles
    ├── .env                     # EXPO_PUBLIC_API_URL (TIDAK di-commit)
    └── .env.example
```

---

## ✨ Fitur

- Register akun (email unik, password minimal 8 karakter)
- Login dengan password ter-hash (bcrypt, cost 12)
- JWT HS256 berlaku 1 jam, dikirim sebagai `Authorization: Bearer <token>`
- Protected routes (`Stack.Protected`) — halaman private tidak bisa diakses tanpa token
- Token native disimpan di **SecureStore**, web hanya di memori (reload = login ulang)
- CRUD diary lengkap: list, detail, tambah, edit, hapus
- **Isolasi data**: catatan hanya bisa diakses pemiliknya (`WHERE user_id = ?`)
- Auto-logout saat server merespons `401`
- Tombol mata untuk lihat/sembunyikan password
- Tampilan mood emoji dengan charset `utf8mb4`

---

## ⚙️ Prasyarat

- Node.js LTS (disarankan 22/24) + npm
- MySQL Server 8 (atau XAMPP/Laragon) — **hanya satu server** di port 3306
- Expo Go (SDK 58) atau emulator
- Postman (opsional, untuk uji manual)

---

## 🚀 Cara Menjalankan

### 1. Database

```sql
-- Jalankan seluruh isi diary-api10/schema.sql
-- lewat MySQL Workbench, phpMyAdmin, atau CLI:
```

```bash
mysql -u root < schema.sql
```

Database yang dibuat: `diary_app10` dengan tabel `users` dan `diaries`
(relasi one-to-many: `users.id` → `diaries.user_id`).

### 2. Backend

```bash
cd diary-api10
cp .env.example .env         # Windows: copy .env.example .env
```

Isi `.env`:

```env
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=diary_app10
JWT_SECRET=<hasil: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
```

```bash
npm install
npm run dev
```

Cek: `http://localhost:3000/health` → `{"status":"ok"}`

### 3. Mobile

```bash
cd diary-app10
copy .env.example .env       # lalu sesuaikan alamat API
npm install
npx expo start -c
```

Pilih `w` (web), `a` (Android), atau scan QR di Expo Go.

| Target | `EXPO_PUBLIC_API_URL` |
|---|---|
| Web / iOS simulator | `http://localhost:3000` |
| Android emulator | `http://10.0.2.2:3000` |
| HP fisik (satu Wi-Fi) | `http://<IP-LAPTOP>:3000` |

---

## 🔌 Endpoint API

| Method | Endpoint | Auth | Keterangan |
|---|---|---|---|
| GET | `/health` | – | Cek server + database |
| POST | `/api/auth/register` | – | Daftar akun (`name`, `email`, `password`) |
| POST | `/api/auth/login` | – | Login → `{ token, user }` |
| GET | `/api/auth/me` | Bearer | Profil pengguna aktif |
| GET | `/api/diaries` | Bearer | List catatan milik pengguna |
| GET | `/api/diaries/:id` | Bearer | Detail (milik sendiri) |
| POST | `/api/diaries` | Bearer | Tambah catatan |
| PUT | `/api/diaries/:id` | Bearer | Ubah catatan (field lengkap) |
| DELETE | `/api/diaries/:id` | Bearer | Hapus catatan |

Status penting:
`201` dibuat · `200` sukses · `400` input invalid · `401` token salah/tidak ada ·
`404` data tidak ada **atau milik pengguna lain** · `409` email sudah terdaftar.

Contoh:

```http
POST /api/auth/login
Content-Type: application/json

{ "email": "budi@example.com", "password": "Latihan123!" }
```

```http
GET /api/diaries
Authorization: Bearer <token>
```

---

## 🔐 Alur Authentication & Authorization

```
Login → Express → MySQL (bandingkan hash bcrypt)
              ↓
        JWT bertanda tangan (HS256, 1 jam)
              ↓
React Native ── Authorization: Bearer <token> ──► requireAuth
                                              ↓
                                   verifikasi tanda tangan + expiry
                                              ↓
                                   req.userId = Number(payload.sub)
                                              ↓
                          SQL: WHERE id = ? AND user_id = req.userId
                                              ↓
                                    JSON → Redux → UI
```

- **JWT bukan enkripsi.** Isinya hanya identitas + masa berlaku, bukan rahasia.
- Password **tidak pernah** masuk payload JWT maupun disimpan di Redux/SecureStore.
- `user_id` pada `POST` diambil dari token (`req.userId`), bukan dari body request.
- Logout = hapus token di client. Token yang sudah disalin tetap berlaku sampai kedaluwarsa
  (modul ini belum memakai refresh token/revocation).

---

## 📸 Screenshot Aplikasi

Screenshot berikut diambil langsung dari aplikasi yang berjalan (Expo web, viewport mobile).

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/01-login.png" width="240" /><br /><sub><b>Login</b></sub></td>
    <td align="center"><img src="docs/screenshots/02-register.png" width="240" /><br /><sub><b>Register</b></sub></td>
    <td align="center"><img src="docs/screenshots/03-home.png" width="240" /><br /><sub><b>Home (Budi)</b></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/04-create.png" width="240" /><br /><sub><b>Tambah Diary</b></sub></td>
    <td align="center"><img src="docs/screenshots/05-detail.png" width="240" /><br /><sub><b>Detail</b></sub></td>
    <td align="center"><img src="docs/screenshots/06-edit.png" width="240" /><br /><sub><b>Edit</b></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/07-konfirmasi-hapus.png" width="240" /><br /><sub><b>Konfirmasi hapus</b></sub></td>
    <td align="center"><img src="docs/screenshots/08-setelah-logout.png" width="240" /><br /><sub><b>Setelah logout</b></sub></td>
    <td align="center"><img src="docs/screenshots/09-login-error.png" width="240" /><br /><sub><b>Login gagal (401)</b></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/10-home-siti-terisolasi.png" width="240" /><br /><sub><b>Home Siti — catatan Budi tidak terlihat</b></sub></td>
    <td></td>
    <td></td>
  </tr>
</table>

---

## ✅ Hasil Pengujian

### Authentication

| Uji | Hasil |
|---|---|
| Register akun baru | `201`, respons tanpa `password_hash` |
| Register email duplikat | `409` |
| Register password < 8 karakter | `400` |
| Register email tidak valid | `400` |
| Login password salah | `401` |
| Login benar | `200` + JWT (3 segmen) |
| `GET /me` dengan token | `200` profil |
| `GET /me` tanpa token / token palsu | `401` |

### CRUD & Isolasi Akun

| Uji | Hasil |
|---|---|
| A buat catatan | `201` |
| A lihat list & detail | `200` |
| B lihat list | `200`, **tanpa** catatan A |
| B akses detail / PUT / DELETE catatan A | `404` / `404` / `404` |
| Tanpa token | `401` |
| Data A tetap utuh setelah percobaan B | ✔ |
| A edit lalu hapus catatannya | `200` / `200` |
| Emoji tersimpan benar | `HEX F09F9982`, 1 karakter (`utf8mb4`) |
| Hash password di database | 60 karakter, prefix `$2b$` (bcrypt) |

### Kualitas Kode & Build

| Pemeriksaan | Hasil |
|---|---|
| `npx expo-doctor` | **20/20 checks passed** |
| `npx tsc --noEmit` | **0 error** |
| `npx expo export --platform web` | **Bundling sukses**, semua route ter-export |
| Uji UI otomatis (headless browser) | **15/15 skenario lulus** |

Skenario UI yang diuji otomatis: buka app tanpa sesi → login, daftar akun, login salah (error),
login benar, reload web (sesi RAM hilang), tambah catatan, buka detail, edit, hapus
(batal + konfirmasi), logout, dan akses route privat tanpa sesi (ditolak).

### Skenario UI

| Skenario | Hasil yang diharapkan |
|---|---|
| Buka tanpa sesi | Login tampil, private route ditolak |
| Register | Kembali ke halaman login |
| Login salah / benar | Pesan error / masuk Home pribadi |
| Tambah, edit, hapus | Data berubah di layar & MySQL |
| Logout lalu login akun lain | Catatan akun sebelumnya tidak tampil |
| Restart native saat token valid | Profil + diary dimuat ulang (SecureStore) |
| Reload web | Login ulang (sesi di RAM) |
| Token kedaluwarsa | `401` lalu kembali ke login |

---

## 📚 Konsep untuk Laporan

### Authentication vs Authorization

- **Authentication** = *siapa* pengguna. Diverifikasi saat login
  (`email` + `password` → `bcrypt.compare` → JWT).
- **Authorization** = *apa yang boleh* diakses. Diverifikasi di setiap request
  (`requireAuth` → `req.userId` → SQL `WHERE user_id = ?`).

### Hashing vs Enkripsi

- **Hashing** (bcrypt) bersifat **satu arah** dan memakai salt; hasilnya tidak bisa
  dikembalikan menjadi password. Dipakai untuk menyimpan password.
- **Enkripsi** bersifat dua arah (bisa didekripsi dengan kunci). Dipakai saat data
  memang perlu dibaca ulang. JWT pun **bukan** enkripsi — hanya ditandatangani.

### Mengapa `WHERE user_id` wajib?

Membatasi UI saja tidak cukup: server tetap menerima request apa pun. Filter
`user_id` di query **list, detail, update, dan delete** memastikan pengguna tidak
bisa membaca atau mengubah data orang lain meskipun menebak ID.
Respons `404` (bukan `403`) dipakai agar keberadaan data pengguna lain tidak bocor.

---

## 🧪 Troubleshooting

| Masalah | Solusi |
|---|---|
| `Unknown database` / `Access denied` | Pastikan MySQL aktif **satu** server & `.env` benar |
| `EADDRINUSE` | Hentikan proses lama di port 3000 |
| `Network request failed` | Cek IP laptop, Wi-Fi, firewall, `/health` |
| `Unmatched Route` | Pastikan hanya ada satu direktori route (`app/`) |
| `Stack.Protected` tidak dikenal | Gunakan Expo SDK 53+ (project ini SDK 58) |
| `401` terus | Login ulang, cek header Bearer & `JWT_SECRET` |
| `404` saat akun B buka diary A | **Benar** — itu bukti isolasi berjalan |
| Emoji jadi `?` di MySQL | Pastikan database/tabel `utf8mb4` + charset koneksi |

---

## ⚠️ Batasan (khusus praktikum)

Contoh lokal **tanpa** HTTPS, rate limiting, refresh token, revocation server, atau reset
password. CORS dibuka untuk lab. **Jangan** dipakai langsung di produksi.

---

## 👤 Akun Uji

Dibuat melalui endpoint register (bukan seed):

| Nama | Email | Password |
|---|---|---|
| Budi | `budi@example.com` | `Latihan123!` |
| Siti | `siti@example.com` | `Latihan456!` |

> Ganti/tambahkan akun sendiri; jangan memakai password pribadi.
