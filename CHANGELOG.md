# V1.2.2 — Tampilan menu awal futuristik (neon cyan/violet/magenta di latar gelap, grid bergerak, tombol sudut miring); berlaku juga untuk menu Mode, Arena, Pengaturan. Landscape pendek dipadatkan jadi 2 kolom.

# JKM: Elemental World — V1.2.1 (THE LOST DUALITY — Story Expansion)

## Baru
- **Story Mode**: Prolog + 8 bab (Awal Aneh, Kebangkitan, Pulau Terpecah, Penjaga Kuno, Kebenaran Retak, Bayangan Bangkit @ Moonless Sanctuary, Cahaya Bangkit @ Celestial Tower, Final Eclipse). 39 misi utama berurutan, 9 misi tambahan/jelajah/tempur, 4 misi pasca-tamat (2 bisa diulang).
- **NPC cerita**: Eldric, Lyra (id `lyras`), Kaelen, Pak Tarn, Nocthar, Seraphiel; **Veyrath** boss final (model unik, aura, 3 fase, serangan khusus, dialog saat bertarung, zona merah fase 2).
- **Sistem quest**: nama, deskripsi, pemberi, tujuan, daftar objektif+progres, hadiah, status; pelacak di layar + panah arah; **Quest Log** (tombol L atau ketuk panel quest) dengan tab Utama/Tambahan/Jelajah/Tempur/Ujian/Selesai.
- **Dialog NPC** bernama pembicara + ekspresi, pilihan, mulai/selesaikan misi, hadiah.
- **Cutscene sinematik** (kamera, subtitle, efek, musik prosedural, SFX, letterbox, tombol **LEWATI**/Esc/Spasi; watchdog; kontrol tidak pernah terkunci permanen). 9 cutscene: Prolog, Awal petualangan, Kebangkitan elemen, Bertemu Penjaga, Shadow, Light, Veyrath muncul, Duality, Ending.
- **Gating elemen**: Shadow hanya via Bab 6, Light via Bab 7, Duality via Bab 8 (di-blok di `Combat.setElement` & save).
- Hadiah: EXP, Gold, Elemental Shard, Pecahan Nexus, akses pulau, skill/elemen, gelar, kosmetik.
- **Simpan cerita** di save profil (bab, quest, objektif, flag, elemen, gelar), lanjut setelah keluar.
- **Pasca-tamat**: jelajah bebas, dialog baru NPC, misi tambahan terbuka, monster respawn, Echo Veyrath & Tantangan Duality (ulang), tulisan "THE LOST DUALITY — THE BALANCE HAS BEEN RESTORED."
- Dunia: 3 realm jauh (Moonless Sanctuary, Celestial Tower, Great Eclipse) + situs di pulau lama.

## Perbaikan
- `Dialog.show` kini memakai nama/ekspresi pembicara; `Player.locked` menghormati cutscene; peta pulau menerima akses cerita.
- Tombol Quest Log memakai **L** (J sudah dipakai serang).

## Belum diverifikasi
Perangkat Android asli, audio (didengar), keseimbangan jangka panjang, dan permainan manual penuh. Lihat TESTS.md.

---
# JKM: Elemental World — V1.2.0 (Living NPC System)

## Baru
- **Jam dunia** (1 hari = 12 menit, mulai 08:00) + pil jam + tint malam. Jadwal NPC: pagi/siang/sore/malam.
- **20 NPC hidup** di 4 pulau (desa: elder, Mira, Bram, Dago, Orin, Lyra, Gorm pandai besi, Elna tabib, Tobi petani, Rik penjaga malam, Myst misterius; Reef: nelayan, penyelam, penjaga pantai; Snow: penjelajah, penduduk, penjaga; Volcano: penambang, peneliti, penjaga gunung).
- Aktivitas bertujuan: kerja, duduk di bangku, ngobrol berpasangan, patroli, jelajah, pulang ke rumah.
- Kepribadian & profesi: Merchant, Blacksmith (Asah Senjata 40 Gold: ATK +20% 5 menit), Healer (Pulihkan 10 Gold), Quest Giver, Guard, Villager, Adventurer, Mystic.
- Animasi berbaur halus: idle, jalan, duduk, bicara, sapa, palu, gali, mancing, tani, tulis, sapu, siaga, panik, sorak, kaget.
- Reaksi: monster mengejar (penjaga siaga, warga panik), serangan di dekat NPC, kemenangan boss (sorak + ucapan selamat), komentar elemen.
- Dialog sadar konteks (waktu, lokasi, jumlah boss, ancaman).
- Penampilan beragam (wajah, rambut, topi, baju bertekstur, tinggi/lebar, aksesori, alat).
- Pathfinding steering: hindari bangunan/NPC/pemain, deteksi macet, relokasi senyap; LOD jarak (>130 m beku/sembunyi, 55–130 m ±5 Hz).

## Perbaikan UI
- Bar Elemen/Fusion tidak lagi terpotong (akar: `max-height:48px` + aturan left/transform bentrok); posisi diturunkan, semua tombol bisa ditekan di portrait & landscape.
- **Tombol Fusion hanya muncul setelah fusion berhasil digabung**; tab FUSION disembunyikan jika belum ada.
- Chip "ULT" dipindah agar tidak menutupi panel quest; tombol Fusion terpilih terbaca jelas.
