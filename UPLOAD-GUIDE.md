# Panduan Pemasangan lewat HP Android (Chrome)

## A. Update game (paket FLAT, disarankan)
1. Cadangkan dulu: buka repo di Chrome → **Code → Download ZIP**.
2. Di aplikasi **Files**, ketuk `JKM-Elemental-World-V2.6.0-FLAT.zip` → **Ekstrak**.
3. Jika `firebase-config.js` di repo sudah berisi konfigurasi Firebase milikmu, **jangan pilih** `firebase-config.js` dari paket ini.
4. Buka repo → **Add file → Upload files** (kalau tidak muncul: menu ⋮ → **Situs desktop**).
5. **Choose your files** → buka folder hasil ekstrak → tekan lama satu file → **Pilih semua**. Jumlahnya 91 (batas GitHub 100 per upload).
6. Tunggu semua selesai → **Commit changes**.
7. Tunggu beberapa menit, buka game, lalu muat ulang.
8. Setelah game dipastikan normal, hapus folder lama: buka folder `backend` → menu **…** → **Delete directory** → Commit. Ulangi untuk `tests`.

Update berikutnya cukup ulangi langkah 2 sampai 6.

## B. Backend Firebase (hanya jika memakai fitur akun)
GitHub Pages **tidak menjalankan** backend. File `backend_*` di GitHub hanya tersimpan. Agar aktif, harus di-deploy ke Firebase.

Siapkan project Firebase dulu (`backend_SETUP.md` langkah 1–4). Lalu buka **shell.cloud.google.com** di Chrome:

```bash
git clone https://github.com/USERNAME/NAMA-REPO.git
cd NAMA-REPO
firebase login --no-localhost
bash backend_deploy.sh ID-PROJECT
```

Ganti `USERNAME`, `NAMA-REPO`, dan `ID-PROJECT`. Jika `firebase` belum ada: `npm i -g firebase-tools`.

Saat pertama kali, secret Owner harus dibuat sebelum deploy berhasil (lihat bagian "Tahap Owner Admin" di `backend_SETUP.md`):

```bash
firebase functions:secrets:set OWNER_SETUP_HASH --project ID-PROJECT
```

Deploy berikutnya:

```bash
cd NAMA-REPO && git pull && bash backend_deploy.sh ID-PROJECT
```

## C. Alternatif: paket GITHUB (struktur folder asli)
Pakai **salah satu** paket saja, A atau C. Paket ini tidak bisa diunggah lewat tombol Upload di HP tanpa kehilangan folder, jadi gunakan Cloud Shell:

1. Di Cloud Shell: menu ⋮ → **Upload** → pilih `JKM-Elemental-World-V2.6.0-GITHUB.zip`.
2. Jalankan:

```bash
git clone https://github.com/USERNAME/NAMA-REPO.git
unzip -o JKM-Elemental-World-V2.6.0-GITHUB.zip -d NAMA-REPO -x firebase-config.js
cd NAMA-REPO && git add -A && git commit -m "Update V2.6.0" && git push
```

Saat diminta password, gunakan **Personal Access Token** GitHub. Jika repo belum punya `firebase-config.js`, hapus `-x firebase-config.js`.

Deploy backend untuk struktur ini:

```bash
cd backend/functions && npm install && cd .. && firebase deploy --project ID-PROJECT --only firestore:rules,functions
```
