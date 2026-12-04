# LangkahHijau Web

Dashboard web pemantau jejak emisi karbon dari mobilitas kendaraan mahasiswa Universitas Padjadjaran untuk pihak manajemen kampus (Sarpras/K3L). Aplikasi menampilkan ringkasan emisi harian, sebaran per fakultas, tren jam sibuk, serta daftar perjalanan mahasiswa.

Repositori ini merupakan bagian dari ekosistem **LangkahHijau**:
- **Mobile App**: [framework-kita-blur/mobile-langkah-hijau](https://github.com/framework-kita-blur/mobile-langkah-hijau)
- **Backend API**: [framework-kita-blur/backend-langkah-hijau](https://github.com/framework-kita-blur/backend-langkah-hijau)
- **Web Dashboard** (repositori ini): [framework-kita-blur/web-langkah-hijau](https://github.com/framework-kita-blur/web-langkah-hijau)

---

## Fitur Utama

- **Autentikasi & Kontrol Akses (RBAC)**
  - Login melalui **Express API** (`POST /api/auth/login`) dan menyimpan JWT.
  - Hanya akun `role = "Web"` yang boleh masuk; akun Mobile ditolak.
  - Sesi dipulihkan lewat `GET /api/auth/me`; token kedaluwarsa otomatis menghapus sesi.
  - Proteksi rute `/` dan `/perjalanan`; pengguna yang belum login diarahkan ke `/login`.
- **Dashboard Analitik Emisi (`/`)**
  - Ringkasan total emisi hari ini, jarak tempuh, jumlah perjalanan, dan jumlah mahasiswa.
  - Grafik 5 jam terakhir, sebaran fakultas, tren 7 hari, jam sibuk, dan perjalanan terbaru.
  - Data diagregasi backend Express melalui `GET /api/dashboard/aggregate`, dengan filter label `Unpad` dan rentang tanggal WIB.
- **Daftar Perjalanan (`/perjalanan`)**
  - Data dari `GET /api/dashboard/activities` (khusus role Web).
  - Filter label (`Semua`, `Unpad`, `Pribadi`), ringkasan emisi, dan paginasi.

---

## Teknologi

- **Framework:** React 19 & Vite 8
- **Bahasa:** TypeScript
- **Routing:** React Router DOM v7
- **Visualisasi Grafik:** Recharts v3
- **HTTP Client:** Fetch API (`src/lib/api.ts`)

---

## Struktur Proyek

```text
src/
├── components/           # Komponen UI reusable
├── data/                 # Tipe domain dan data placeholder
├── lib/api.ts            # Base URL, token JWT, dan fetch wrapper
├── pages/                # LoginPage, DashboardPage, TripsPage
├── providers/            # AuthProvider dan context sesi
├── services/             # auth-service, dashboard-service, trip-service
├── App.tsx               # Routing dan proteksi halaman
├── main.tsx              # Entry point
└── vite-env.d.ts         # Tipe environment Vite
```

---

## Menjalankan di Lokal

### Prasyarat

- Node.js LTS dan `npm`
- Backend LangkahHijau berjalan (default dev: `https://backend-langkah-hijau-dev.vercel.app`)
- Akun admin dengan `role = "Web"` di database backend

### Instalasi

```bash
git clone https://github.com/framework-kita-blur/web-langkah-hijau.git
cd web-langkah-hijau
npm install
cp .env.example .env
```

Isi `.env`:

```env
VITE_API_URL=https://backend-langkah-hijau-dev.vercel.app
```

### Akun Admin Web

Akun admin berada di tabel `"User"` backend, bukan Supabase Auth. Generate hash password (jangan commit password asli):

```bash
cd backend-langkah-hijau
node -e "const bcrypt=require('bcryptjs'); console.log(bcrypt.hashSync(process.argv[1], 10));" 'PASSWORD_ADMIN_BARU'
```

Lalu insert ke database:

```sql
INSERT INTO "User" ("user_id", "name", "email", "password", "role")
VALUES (
  gen_random_uuid()::text,
  'Admin Sarpras Unpad',
  'admin.sarpras@unpad.ac.id',
  '<HASH_BCRYPT>',
  'Web'
)
ON CONFLICT ("email") DO NOTHING;
```

### Menjalankan Dev Server

```bash
npm run dev
```

Aplikasi berjalan di `http://localhost:5173`.

---

## Endpoint Backend yang Dipakai

| Kebutuhan | Endpoint | Role |
|---|---|---|
| Login | `POST /api/auth/login` | Publik |
| Pulihkan sesi | `GET /api/auth/me` | Web/Mobile |
| Dashboard | `GET /api/dashboard/aggregate?start_date=...&end_date=...` | Web |
| Daftar perjalanan | `GET /api/dashboard/activities?limit=200` | Web |

Pastikan backend sudah men-deploy endpoint `/api/dashboard/activities` dan field dashboard tambahan (`student_count`, `change_percent`, `last_5_hours`, `last_7_days`, `recent_trips`) sebelum menguji web secara penuh.

---

## Skrip Tersedia

| Perintah | Kegunaan |
| :--- | :--- |
| `npm run dev` | Menjalankan server pengembangan Vite |
| `npm run build` | Typecheck (`tsc --noEmit`) lalu build produksi ke `dist/` |
| `npm run preview` | Pratinjau hasil build produksi |
| `npm run typecheck` | Memeriksa tipe TypeScript saja |
