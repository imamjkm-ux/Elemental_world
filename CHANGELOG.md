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
