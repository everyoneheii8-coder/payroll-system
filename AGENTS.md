# AGENTS.md — Instruksi Singkat untuk AI Coding Agents

> Dokumen ringkas berbahasa Indonesia untuk membantu agen AI (Copilot/agents) cepat produktif di repositori ini.

Tujuan: jelaskan di mana menemukan perintah build/run, batasan arsitektur, dan konvensi penting. Jangan menyalin dokumentasi panjang; tautkan ke file terkait.

1) Perintah penting
- Frontend (React/Capacitor):
  - Jalankan: `cd frontend && npm install && npm start`
  - Build: `cd frontend && npm run build`
  - Package.json: [frontend/package.json](frontend/package.json)
- Backend (Node/Express/MongoDB):
  - Jalankan: `node backend/server.js` (atau tambahkan `start` script di `backend/package.json`)
  - File server: [backend/server.js](backend/server.js)
  - Package.json: [backend/package.json](backend/package.json)

2) Struktur penting (cepat)
- Backend:
  - Routes: [backend/routes](backend/routes) — endpoint utama seperti `payroll`, `roles`, `auth`
  - Models: [backend/models](backend/models) — `Karyawan`, `Payroll`, `User`, `Roles`, `History`
  - Middleware: [backend/middleware](backend/middleware) — autentikasi dan otorisasi
- Frontend:
  - Sumber utama: [frontend/src](frontend/src)
  - Komponen: [frontend/src/components](frontend/src/components) — halaman seperti `LoginPage`, `Dashboard`, `Sidebar`

3) Konvensi dan panduan agen
- Prioritaskan perubahan minimal dan fokus pada perbaikan akar masalah.
- Jika menambahkan skrip run/build untuk developer, perbarui `backend/package.json` atau `frontend/package.json` dan dokumentasikan di sini.
- Jangan ubah struktur folder besar tanpa persetujuan.
- Untuk perubahan API, perbarui rute di `backend/routes` dan beri contoh panggilan dari `frontend/src`.

4) Hal yang berguna untuk dicek dulu
- `backend/server.js` — koneksi MongoDB via `process.env.MONGO_URI`.
- Periksa `frontend/package.json` scripts untuk dev/build/test.

5) Jika masih ragu
- Tanyakan perubahan yang diusulkan (jenis: `fix`, `feature`, `refactor`) dan apakah ada PR terkait.

--
Jika Anda mau, saya bisa juga membuat file `.github/copilot-instructions.md` dengan ringkasan lebih singkat. Beri tahu saya jika ingin versi tersebut atau penambahan lainnya.
