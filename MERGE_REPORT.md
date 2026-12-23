# Laporan Merge V2.2.0 FINAL

Basis: v2 (visual/collision) + lapisan mana v1. Bukti basis bersama: world21.js v1 identik byte-per-byte dengan backup_old di v2.

## File
| File | Sumber |
|---|---|
| world21.js, game.js, backup_old/ | v2 |
| manabal21.js, story_skills.js, avoltra.js, style.css | v1 (style.css = style v2 + blok indikator mana) |
| index.html | v2 + script manabal21.js (setelah stream20.js, sama seperti v1), cache-bust ?v=220, teks versi |
| CHANGELOG.md | kedua catatan digabung |
| TESTS.md | v2 (superset v1) + hasil uji merge |
| File lain | identik di kedua versi |

## Konflik dan penyelesaian
1. Dua cabang sama-sama bernama V2.2.0: digabung, keduanya dipertahankan.
2. index.html: v2 tidak memuat manabal21.js: ditambahkan kembali.
3. world21.js: v2 dipakai; versi lama tetap ada di backup_old (tidak dimuat).
4. story_skills.js: aturan v2 "ultimate menguras mana jadi 1" (Light/Shadow/Duality) diganti aturan v1 "80% MAX MANA" sesuai permintaan mempertahankan sistem mana. Ini aturan mana v1, bukan keseimbangan baru.

## Pemeriksaan statis
- node --check: 50 file JS lolos (termasuk backup_old). Script inline index.html tidak diperiksa terpisah; tidak muncul pageerror saat dijalankan.
- 50 referensi lokal index.html: semua ada. Semua JS di folder utama dimuat.
- Tidak ada aset gambar/audio/model eksternal yang direferensikan (visual dibuat lewat kode).
- AST: tidak ada deklarasi fungsi/key objek ganda dalam satu scope, tidak ada tabrakan deklarasi top-level.
- Pembungkusan berantai S.worldUpdate / Stats.update memang disengaja. manabal21.js tidak menambah addEventListener. Event listener lain tidak diaudit satu per satu.

## Uji runtime (Chromium headless + SwiftShader, desktop; BUKAN Android)
- Boot: 0 pageerror. 1 rumah, 1 patung; rebuild 2x tetap 1/1.
- Mana: Light, Shadow, Avoltra, Duality dipotong sesuai tabel; ultimate 48/60 (80%). Tes mana kurang dan jeda regen lolos; angka sama dengan v1.
- Elemen dasar s1/ult dan satu Fusion (Api+Air) s1/ult: berfungsi.
- 9 boss: spawn, tick singkat, hapus tanpa exception (bukan pertarungan penuh).
- Arena: mulai, musuh muncul, keluar, mana pulih ke nilai semula.
- NPC: 57/57 data dialog terbaca (percakapan lewat UI tidak diuji).
- Story: prolog dapat dilewati, save berjalan (quest tidak ditamatkan).
- Gerak (keyboard) berjalan; collision rumah 36 arah: 0 mencapai pusat (simulasi fungsi collision).
- Camera blocker rumah aktif (fungsi diperiksa, bukan penilaian visual).
- Tidur: HP/MP penuh, bangun, kontrol kembali.
- Streaming: teleport 4 titik tanpa error.

## Belum terselesaikan / belum diuji
1. (Dari v1) manabal21.js menganggap SEMUA penurunan mana sebagai pemakaian. Penurunan non-skill (mis. pemulihan nilai mana lama) dapat memicu teks "-N MP" dan jeda regen palsu. Dibuktikan dengan penurunan buatan: jeda 2,2 dtk.
2. (Dari v2) Jumlah collider rumah/patung berubah 500 -> 497 setelah rebuild; penyebab belum ditelusuri.
3. Peringatan three.js: flatShading tidak dikenal MeshLambertMaterial.
4. Font Google butuh internet (uji dilakukan offline).
5. Belum diuji: Android, sentuh, FPS, audio, penampilan visual menyeluruh, chapter story penuh, pertarungan boss/arena sampai selesai.
