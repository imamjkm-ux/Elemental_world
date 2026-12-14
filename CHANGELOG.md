# JKM: Elemental World — V1.1.0 (Camera, UI, World, Arena & Fusion Combat)

Dibangun di atas V1.0.0 tanpa membangun ulang dan tanpa menghapus fitur yang berfungsi.

## Kamera
- Third person halus: putar vertikal bebas (pitch −0.95…1.35), kamera tidak menembus **tanah** (ray terrain, jarak memendek otomatis).
- **First Person**: tombol 👁 (atau Pengaturan), kamera di mata (tinggi 1,62), model pemain disembunyikan sehingga armor tidak menghalangi; efek skill tetap terlihat.
- Pengaturan: Mode kamera, Jarak, Sensitivitas, gerak vertikal, invert.

## Crosshair / bidik
- Titik tengah layar (toggle, ukuran, opasitas). Saat aktif (atau First Person) serangan dasar dan skill terarah memakai arah kamera + target dalam kerucut bidik.

## Audio
- Volume Master / Musik / SFX, kompresor (anti-clipping), gain keseluruhan lebih keras, batas suara ganda.

## UI "Futuristic Fantasy"
- Skin baru menu, panel, tombol aksi, toast, dialog; warna bertema elemen.
- Boss bar semi-transparan, animasi HP, nama + fase.
- Pemilih **Tab ELEMEN (6 dasar) / Tab FUSION (15)**; Fusion terkunci tetap terkunci dengan pesan syarat Inti.

## Boss (rebalance) & Minion
- HP 5400–22500, damage, defense, resist CC (stun dibatasi tiap fase), AI membaca gerak pemain (lead bidikan, strafe, lunge fase 3), skill fase 1 berurutan (bisa dipelajari).
- **Perbaikan kepala Abyssal Tide Serpent** (indeks segmen terbalik): kepala kini di depan, model lebih besar dengan gigi, kumis, sirip.
- **Minion**: 18 jenis (3 per pulau) × 3 tingkat (Normal/Elite/Guardian), model/tekstur/skill sendiri, AI kejar & kembali, maksimal 36 aktif, disembunyikan bila jauh.

## Mana Fusion
- Elemen dasar → Fusion butuh mana ≥ 35% (min 20); mana jatuh ke 1 dengan animasi mana tersedot, aura, suara. Mana tidak cukup → ditolak + pesan. Mana tak pernah negatif.

## Arena (pulau baru)
- Pulau arena terpisah (tribun, pilar, kristal elemen, lantai simbol sihir, langit bintang + aurora). Masuk lewat menu Mode atau NPC **Lyra Sang Juara**.
- Pilih lawan: Elemental **Beginner / Fighter / Expert / Champion**; kesulitan **Mudah / Normal / Sulit / Sangat Sulit**.
- Countdown, bar HP/MP kedua pihak, layar menang/kalah, tombol Ulangi/Keluar. Posisi, HP, MP, elemen, langit dipulihkan; progres/inventori/EXP tidak berubah.
- AI: mana & cooldown sendiri, waktu reaksi, telegraph semua serangan, pindah elemen (counter) dan Fusion (menyedot mana), dash menghindar proyektil, menjauhi zona ultimate pemain, mundur saat HP rendah, menghukum setelah ultimate pemain, combo (Expert/Champion), perisai.

## NPC
- 6 NPC (tambah **Orin si Pemandu** dan **Lyra**), model/aksesori berbeda, animasi idle/jalan/bicara, menghadap pemain, dialog **typewriter** + tombol Lanjut/Lewati, info pulau/monster/boss/Fusion/tips.

## Fusion
- **Plasma** Supernova Rail diperkaya (cincin, petir mini, ledakan, shockwave).
- **Kabut Beku** Rime Domain: slow nyata (animasi ikut melambat), kristal es, memudar, boss tahan.
- **Aurora**: Solar Flare Lance (jejak cahaya mengurangi cooldown + kecepatan, dibatasi), Aurora Borealis (refleksi cahaya, batas target).
- **Stormspark**: Volt Dash (+recast blink), ultimate dua varian (Area Control / Burst & Chaos).
- **Badai**: Squall Lance (stun bila Basah/Tersetrum), Cloudburst Leap (+recast backstep), ultimate dua varian.
- **Magma**: Pyroclastic Cataclysm dua varian (Lava Flood / Core Eruption).
- Tombol chip **MODE ULT** memilih varian. Slow kini juga memperlambat serangan/animasi monster.

## Catatan batasan (jujur)
- Slot skill hanya basic/S1/S2/Ult, sehingga Badai S2 dan S3 digabung (Downpour + Cloudburst Leap).
- Kamera tidak bertabrakan dengan pohon/batu (hanya tanah). Tidak ada model tangan First Person.
- Kit AI Arena untuk Fusion memakai template per-elemen berwarna Fusion, bukan salinan skill pemain.
