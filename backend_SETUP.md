# backend_SETUP.md - SETUP BACKEND JKM (dikerjakan OWNER, sekali saja)

Saya (Claude) tidak bisa membuat/mengakses project Firebase milikmu. **Sampai langkah ini selesai, game berjalan lokal seperti biasa dan panel Akun menampilkan "Backend belum dikonfigurasi".** Struktur proyek FLAT: semua file ada di root (tidak ada folder `backend/`, `functions/`, atau `tests/`).

File backend di root: `functions.js` (pintu masuk Cloud Functions), `server-handlers.js` (logika), `server-achievements.js`, `package.json`, `firebase.json`, `firestore.rules`, `firestore.indexes.json`. Deploy dijalankan dari root (`functions.source = "."`; berkas game/HTML/CSS tidak ikut di-upload ke Functions, lihat `ignore` di `firebase.json`).

## Langkah (lakukan di komputer / Cloud Shell; HP-only: gunakan https://shell.cloud.google.com atau GitHub Codespaces)
1. https://console.firebase.google.com -> **Add project**.
2. **Authentication -> Get started** -> aktifkan **Email/Password** (Google opsional). Settings -> User actions: "One account per email" aktif. Authorized domains: tambahkan `USERNAME.github.io`.
3. **Firestore Database -> Create database** (production mode, region `asia-southeast2`).
4. Upgrade ke paket **Blaze** (wajib untuk Cloud Functions; ada kuota gratis, pasang budget alert).
5. Di terminal (folder root proyek = folder yang berisi `index.html`): `npm i -g firebase-tools` -> `firebase login` -> `firebase use --add` -> `npm install` -> `firebase deploy --only firestore:rules,firestore:indexes,functions`.
6. Project settings -> Your apps -> Web app (</>) -> salin `firebaseConfig`, isi `firebase-config.js` di root (nilai publik, bukan rahasia):
   `window.JKM_FIREBASE = { apiKey:"...", authDomain:"...", projectId:"...", appId:"...", functionsRegion:"asia-southeast2" };`
7. Upload ke GitHub (lihat `UPLOAD-GUIDE.md`). Uji: Daftar -> verifikasi email -> JKM ID muncul -> login di perangkat kedua -> perangkat pertama otomatis keluar.

## Sesi aktif tunggal (V2.8.0)
- **Login = ambil alih atomik.** `startSession` (Cloud Function, transaksi Firestore) menaikkan nomor versi sesi, membuat token acak 32 byte, dan hanya menyimpan **hash** token di `sessions/{uid}` (tertutup total untuk klien). Token lama langsung tidak valid.
- **Notifikasi perangkat lama.** `publicSession/{uid}` hanya berisi `{ver, at, label}` dan boleh dibaca pemiliknya. Klien mendengarkan dokumen ini (realtime) + heartbeat tiap 90 detik; bila versi lebih baru dari miliknya, perangkat itu keluar ke layar login dan menampilkan pemberitahuan.
- **Semua operasi akun** (bootstrap, ID, profil, reset, admin, ringkasan achievement, baca save) wajib membawa token sesi aktif; server menolak dengan `SESSION_REPLACED` / `SESSION_EXPIRED` / `SESSION_NONE`.
- **Cloud Save** hanya lewat fungsi `saveCloud`. Klien TIDAK bisa menulis `saves/*` (Rules `write: false`). Dalam SATU transaksi server memeriksa: sesi aktif, `gen` akun, nomor revisi (`baseRev`, mencegah timpa diam-diam), ukuran < 600 KB, JSON valid dan berisi `level` (data kosong ditolak), serta jarak minimal 2 detik antar-simpan.
- Sesi berlaku 30 hari (diperpanjang tiap heartbeat/aktivitas). Sesi tersimpan di perangkat (`localStorage`) hanya sebagai "tiket" milik perangkat itu; keamanannya ada di validasi server, bukan di localStorage.
- Muat ulang halaman di perangkat aktif TIDAK mengganti sesi. Perangkat yang membuka game dengan login tersimpan tetapi tanpa tiket sah dan akunnya sedang aktif di tempat lain akan diminta menekan "Mainkan di perangkat ini" (tidak menendang diam-diam).

## Owner (tidak berubah dari V2.5.0)
1. Pilih kode setup rahasia milikmu sendiri (jangan kirim ke siapa pun, termasuk Claude). Hash: `node -e "console.log(require('crypto').createHash('sha256').update('KODE-SETUP-MU').digest('hex'))"`
2. `firebase functions:secrets:set OWNER_SETUP_HASH` (tempel hash), lalu `firebase deploy --only functions,firestore:rules`.
3. Daftar di game dengan **imamjkm@gmail.com**, verifikasi, dapat JKM ID. Menu akun -> **Inisialisasi Owner** -> masukkan kode setup (sekali saja). Buat Admin Password pilihanmu sendiri (min. 10 karakter). Admin Password hanya disimpan sebagai hash di backend.

## Cara kerja
- **Verifikasi email**: Firebase mengirim tautan. Rules menolak penyimpanan cloud & Functions menolak pembuatan ID sebelum `email_verified`.
- **JKM Player ID**: Cloud Function `claimPlayerId` membuat dokumen `playerIds/{6 digit}` di dalam transaksi (unik atomik), lalu mengikat ke UID di `users/{uid}.jkmId`. Dipanggil ulang? Fungsi memeriksa DB dulu dan mengembalikan ID lama. Klien tidak bisa menulis `users/*` maupun `playerIds/*` (Rules: `write: if false`).
- **Cloud Save**: `saves/{uid}` (kunci UID). Rules: hanya pemilik, email terverifikasi, skema ketat, ukuran < 600 KB, dan `gen` harus sama dengan `users/{uid}.gen`.
- **Reset Game Progress**: Function `resetProgress` menaikkan `gen`, mencadangkan save lama ke `saveBackups/{uid}/items/g<gen>`, mengosongkan save. Email/UID/ID/role tidak disentuh. Perangkat lain yang masih membawa gen lama ditolak Rules dan progres lokal lamanya dibuang saat login.
- **Aturan achievement permanen**: achievement yang pernah diraih (dihitung server dari save: `achievements24.js`) dan level tertinggi disimpan permanen di `users/{uid}` (`permAch`, `maxLevel`) dan TIDAK ikut direset. Rank diturunkan dari `maxLevel`.

## Batasan jujur (tetap berlaku)
- Game ini single-player yang berjalan penuh di sisi klien: pemain yang mengutak-atik JavaScript miliknya bisa mengubah progres lokal. Backend hanya bisa memeriksa skema/ukuran dan menghitung achievement dari save yang diunggah, **bukan** membuktikan bahwa progres itu dimainkan secara sah.
- Owner Admin, profil publik, dan badge Owner dikerjakan di rilis V2.5.0 (lihat CHANGELOG).


