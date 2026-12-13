# JKM Elemental World V0.9.0 — Combat, Boss & Bug Fix Update

## Baru / Diubah
- Fire: Fireball berlapis + jejak bara, Komet Api, Meteor Apocalypse (batu magma bertekstur, ~4,4 dtk, pecahan, ledakan + shockwave).
- Water: Gelombang/percikan, Water Dragon (naik -> damage 1, turun -> damage 2, masing-masing sekali).
- Earth: Earth Crack (camera shake kembali normal), Earth Shield (mengikuti pemain), Living Earth Golem (model detail, animasi, durasi terbatas).
- Wind: Wind Dash (arah sesuai joystick), Cataclysm Tornado 10 dtk (tarik + lempar).
- Lightning: Lightning Dash, Lightning Strike (bercabang), Thunderstorm.
- Ice: Ice Arrow, Ice Freeze (cangkang es, pecah), Ice Storm. Stun/freeze punya batas waktu (boss: batas lebih kecil + kekebalan sementara).
- Armor: dipasang ke tulang model pemain (mengikuti jalan/lompat/serang); ganti elemen = armor lama mengecil lalu dibuang, baru muncul dengan animasi.
- Tombol Settings (⚙) pindah ke kiri atas; bar elemen/tombol disesuaikan untuk portrait.
- Bug teleport Reef/Sky: penyebab = error `Monsters.animate` pada boss pulau tsb (bagian kaki undefined) yang menghentikan frame; diperbaiki + teleport ditulis ulang (spawn aman, tunggu pulau siap).
- 6 Boss baru (model, animasi, 3 skill + ultimate fase 2) + bar HP boss di atas layar.
- Settings: Nama Profil (autosave), Salin Data (JSON, copy, unduh), Pulihkan Data (tempel/pilih file, validasi, konfirmasi).
- Sistem loop game tahan error (try/catch per sistem).
- Fix: tekstur api berbentuk kotak, error render material air.

## Catatan jujur
Lihat TESTS.md. Tidak diuji di perangkat Android asli; suara (WebAudio sintetis) tidak diperiksa dengan telinga; FPS di tes bukan representasi HP.
Kunci level pulau (Reef Lv3, Sky Lv15) tidak diubah.
