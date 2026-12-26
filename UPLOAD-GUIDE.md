# UPLOAD-GUIDE.md - Pasang V2.8.0 lewat GitHub dari HP

Semua file ada di **root** (tanpa folder). Tidak perlu membuat folder apa pun.

## A. Pasang game (cukup ini dulu; game langsung jalan secara lokal)
1. Ekstrak ZIP di HP (Files / ZArchiver).
2. Buka repo GitHub-mu di browser (mode "Desktop site") atau aplikasi GitHub -> **Add file -> Upload files**.
3. Pilih SEMUA file hasil ekstraksi (tanpa folder) lalu **Commit changes**. File lama dengan nama sama otomatis tertimpa.
4. **Hapus folder lama `backend/` dan `tests/`** dari repo kalau masih ada (dari V2.4-V2.7). Caranya: buka folder -> tiga titik -> *Delete directory*. Isinya sudah dipindah ke root (lihat tabel di bawah).
5. GitHub Pages akan memperbarui dalam 1-2 menit. Buka game -> menu **Akun**: akan tertulis "Backend belum dikonfigurasi" sampai langkah B selesai (normal).

## B. Aktifkan akun online (sekali saja, oleh Owner)
Ikuti `backend_SETUP.md`. Setelah `firebase-config.js` diisi, upload ulang HANYA file itu.

## Pemetaan file lama -> baru (struktur flat)
| Lama | Baru (root) |
|---|---|
| backend/functions/index.js | functions.js |
| backend/functions/lib/handlers.js | server-handlers.js |
| backend/functions/lib/achievements.js | server-achievements.js |
| backend/functions/package.json | package.json |
| backend/firebase.json | firebase.json |
| backend/firestore.rules | firestore.rules (+ firestore.indexes.json) |
| backend/SETUP.md | backend_SETUP.md |
| tests/account24_mock.js | account-mock.js (hanya dimuat saat ?mock=1 di localhost) |
| backend/test/*, tests/fakedb.js, tests/server_sim.js | test-*.js (alat uji Node; tidak dipakai game) |

File uji Node: `node test-handlers.js`, `node test-owner.js`, `node test-session.js` (butuh Node 18+; tanpa Firebase).

## Catatan
- `firebase-config.js` berisi nilai publik. JANGAN pernah menaruh service account / kunci rahasia di repo.
- Progres lokal pemain lama tidak dihapus; saat pertama login, game menawarkan unggah ke akun (Cloud Save kosong) atau menanyakan pilihan bila ada dua versi.
