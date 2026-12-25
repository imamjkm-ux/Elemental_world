# SETUP BACKEND JKM (dikerjakan OWNER, sekali saja)

Saya (Claude) tidak bisa membuat/mengakses project Firebase milikmu, jadi langkah ini wajib kamu lakukan. **Sampai selesai, game berjalan lokal seperti biasa dan panel Akun menampilkan "Backend belum dikonfigurasi".**

1. https://console.firebase.google.com → **Add project** (mis. `jkm-elemental-world`).
2. **Build → Authentication → Get started**. Aktifkan provider **Email/Password** dan (opsional) **Google**.
   - Settings → **User actions**: pastikan *Enable create (sign-up)* aktif dan **"One account per email address"** aktif (default) — ini yang mencegah akun ganda dengan email sama.
   - Settings → **Authorized domains**: tambahkan domain GitHub Pages-mu (`USERNAME.github.io`).
   - Templates → ubah teks email verifikasi/pemulihan ke Bahasa Indonesia (opsional).
3. **Build → Firestore Database → Create database** (production mode, region `asia-southeast2` Jakarta).
4. **Upgrade ke paket Blaze** (wajib untuk Cloud Functions; ada kuota gratis, set budget alert).
5. Di komputermu: `npm i -g firebase-tools`, lalu di folder `backend/`: `firebase login` → `firebase use --add` (pilih project) → `cd functions && npm install && cd ..` → `firebase deploy --only firestore:rules,functions`.
6. Project settings → **Your apps → Web app (</>)** → salin objek `firebaseConfig`. Isi `firebase-config.js` di root game:
   ```js
   window.JKM_FIREBASE = { apiKey:"...", authDomain:"...", projectId:"...", appId:"...", functionsRegion:"asia-southeast2" };
   ```
   (nilai ini publik, bukan rahasia; keamanan ada pada Rules + Functions).
7. Upload game ke GitHub Pages seperti biasa. Uji: Daftar → verifikasi email → cek JKM ID muncul → main → login di perangkat lain.

## Cara kerja
- **Verifikasi email**: Firebase mengirim tautan. Rules menolak penyimpanan cloud & Functions menolak pembuatan ID sebelum `email_verified`.
- **JKM Player ID**: Cloud Function `claimPlayerId` membuat dokumen `playerIds/{6 digit}` di dalam transaksi (unik atomik), lalu mengikat ke UID di `users/{uid}.jkmId`. Dipanggil ulang? Fungsi memeriksa DB dulu dan mengembalikan ID lama. Klien tidak bisa menulis `users/*` maupun `playerIds/*` (Rules: `write: if false`).
- **Cloud Save**: `saves/{uid}` (kunci UID). Rules: hanya pemilik, email terverifikasi, skema ketat, ukuran < 600 KB, dan `gen` harus sama dengan `users/{uid}.gen`.
- **Reset Game Progress**: Function `resetProgress` menaikkan `gen`, mencadangkan save lama ke `saveBackups/{uid}/items/g<gen>`, mengosongkan save. Email/UID/ID/role tidak disentuh. Perangkat lain yang masih membawa gen lama ditolak Rules dan progres lokal lamanya dibuang saat login.
- **Aturan achievement permanen**: achievement yang pernah diraih (dihitung server dari save: `achievements24.js`) dan level tertinggi disimpan permanen di `users/{uid}` (`permAch`, `maxLevel`) dan TIDAK ikut direset. Rank diturunkan dari `maxLevel`.

## Batasan jujur
- Game ini single-player yang berjalan penuh di sisi klien: pemain yang mengutak-atik JavaScript miliknya bisa mengubah progres lokal. Backend hanya bisa memeriksa skema/ukuran dan menghitung achievement dari save yang diunggah, **bukan** membuktikan bahwa progres itu dimainkan secara sah.
- Owner Admin, profil publik, dan badge Owner dikerjakan di rilis V2.5.0 (lihat CHANGELOG).


## Tahap Owner Admin (V2.5.0) - dikerjakan OWNER
1. **Pilih kode setup rahasia milikmu sendiri** (jangan kirim ke siapa pun, termasuk Claude). Hitung hash-nya:
   `node -e "console.log(require('crypto').createHash('sha256').update('KODE-SETUP-MU').digest('hex'))"`
2. Simpan hash sebagai secret: `firebase functions:secrets:set OWNER_SETUP_HASH` (tempel hash), lalu `firebase deploy --only functions,firestore:rules`.
3. Di game, daftar dengan **imamjkm@gmail.com**, verifikasi email, dapatkan JKM ID.
4. Menu akun -> **Inisialisasi Owner** -> masukkan kode setup. Ini hanya bisa sekali; UID-mu tersimpan permanen di `system/owner`.
5. Buat **Admin Password** (min. 10 karakter, pilihanmu sendiri). Lalu **Developer Admin** -> masuk. Sesi 30 menit.
6. Lupa Admin Password: masuk ulang akun (sesi baru) lalu pakai pemulihan dengan kode setup (fungsi ownerResetAdminPassword).
Batasan: lihat bagian Batasan jujur. Diamond, Cuaca, dan kontrol NPC tidak ada di game sehingga tidak tersedia.
