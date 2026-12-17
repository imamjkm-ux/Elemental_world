# V1.3.0 — Boss Overhaul, Skill Elemen & Portal Dimensi

## File baru
- `story_boss2.js` — infrastruktur boss: efek terkelola, objek 3D sementara auto-dispose, langit/kabut sementara, gravitasi, overlay layar, **sintesis suara per boss**, musik boss per fase, tekstur prosedural, model Shadow/Light/Void, animasi (idle/jalan/cast/ult/transformasi/terkena), transformasi fase.
- `story_boss3.js` — pustaka skill boss, penjadwal serangan baru, statistik boss diperkuat.
- `story_skills.js` — skill pemain Shadow / Light / Duality (mode Entity, Supernova, Divine Light, Eclipse Quality), tombol tambahan "3" dan "U2", pedang ganda, reaksi Light/Shadow.
- `story_portal.js` — portal dimensi baru (3 identitas) + urutan aktivasi.

## File diubah
- `story_world.js` (ekspor helper, hook bossInit/portalBuild, bossInit dipanggil setelah `m.sb` ada), `rpg.js` (2 hook kecil: `Combat.cast` -> `Story.SK.cast`, HUD cooldown -> `Story.SK.ui`), `index.html` (4 script baru, versi V1.3.0, cache-bust `?v=130`).

## Boss
- Semua boss story: HP/damage/armor naik, serangan lebih cepat, 3 fase (ambang HP), skill baru, transformasi fase (banner, ledakan cahaya, musik berganti).
- **Boss Shadow** (Penguasa Kegelapan): Shadow Claw, Abyssal Prison, Shadow Clone Army (klon bisa dipukul, asap saat mati; fase 2+ boss berselubung sampai klon habis), Black Hole, Shadow Meteor, Shadow Step, **Abyssal Dimension** (langit hitam, tangan bayangan dari tanah, gelombang kejut).
- **Boss Light** (Penguasa Cahaya): Divine Laser, Solar Rain, Flash Strike, Radiant Explosion, Celestial Spears, **Supernova** (langit emas-putih, pilar cahaya yang jadi perlindungan). Fase 2 melayang, fase 3 Divine Form.
- **Boss Void** (Penjaga Gerbang): Dimensional Rift, Gravity Collapse, Void Portal (boss berpindah lewat portal), Spatial Distortion (lingkaran palsu), Cosmic Devourer (bola pengejar), **Absolute Nothingness** (arena kosmik, sinar berputar yang dilompati, gravitasi rendah, retakan).
- Warden/Lostguard/Ancient/Veyrath/Bayangan Veyrath: skill unik tambahan (Dash, Gelombang Api, Akar Kuno, dsb.) dan kit 3 fase.

## Skill pemain
- **Shadow**: Shadow Hand, Shadow Devourer (monster biasa 1 hit, boss damage khusus), Shadow Form, **Shadow Entity** (Tiga Bayangan Imam/Pikla/Yogi 10 dtk, Segel Gelap 5 dtk, ultimate naga bayangan + 3 bola 700 dmg + laser 6 dtk 1000 dmg/dtk ke boss, monster biasa tumbang).
- **Light**: Light Spear (buta), Prism Dash (3x, jejak meledak), Radiant Shield, **Supernova Light**, **Divine Light** (sayap + halo, terbang cepat, Cincin Cahaya 10 dtk, Vortex Suci, Divine Judgment: panen jiwa, boss dibutakan + dibekukan 30 dtk lalu musnah; CD 120 dtk).
- **Duality**: pedang cahaya emas-putih + pedang bayangan ungu, Duality Wave (3 tebasan berbeda), Reflection Shift, Phase Balance (Shadow Step / Light Surge), **Eclipse Quality** (40 dtk, klon cahaya otomatis, skill pemain jadi bayangan), reaksi Purifikasi/Gerhana (reset cooldown sebagian).

## Portal
Outer Ring berukir rune, 3 Energy Ring + orbit energi, Portal Core shader bergelombang, Dimensional Rift (retakan + partikel), partikel terhisap/gelombang keluar, asap hitam + api hitam (Shadow), cincin suci (Light), bintang + distorsi (Void); suara dekat/buka/masuk; urutan aktivasi; **satu kali teleport** (guard `S.entering`).

# V1.2.2b — Perbaikan misi story + menu futuristik
- **BUG FIX**: misi "Energi Shadow" (sumur Shadow) tidak bisa diselesaikan — pemain tertahan penghalang sumur di jarak ±2,7 m sedangkan radius ambil hanya 2,4 m. Radius ambil pickup kini minimal 3,8 m (juga melindungi cermin Light).
- Audit otomatis: semua titik tujuan/pickup/aktivasi quest dicek terjangkau dengan tabrakan nyata; semua NPC & interaktif terdeteksi saat didekati.
- Playthrough bot ulang (kini dengan tabrakan + chunk loading): 39/39 misi utama, 68/68 misi non-ulang, ending, Duality, simpan/muat.
- Menu awal futuristik (neon cyan/violet) untuk menu utama, mode, arena, pengaturan.
- Catatan: monster Overworld baru muncul bila pemain >16 m dari titik spawn (aturan chunk); boss pulau tidak muncul jika pemain langsung diteleport tepat di titiknya sampai ia melangkah menjauh.

---
# V1.2.2 — Dynamic Chunk Loading (Overworld)

## Baru
- **Sistem Chunk** (`chunks.js`): dunia dibagi grid 140 m (pusat pulau = pusat chunk). Monster Overworld kini berupa *record* yang dibuat hanya ketika chunk-nya dekat pemain (aktif ≤ 95 m, nonaktif > 150 m, histeresis). Pemeriksaan tiap 0,25 dtk, maks. 3 monster dibuat per pemeriksaan, jeda 0,6 dtk, tidak muncul < 16 m dari pemain atau di depan kamera < 45 m.
- **Persistensi**: HP, posisi, fase boss, status mati, reward, dan waktu respawn disimpan di record saat unload. Reward tidak bisa terulang karena reload chunk. Boss tetap memakai sistem respawn boss lama (`Bosses.defeats`, tersimpan di save).
- **Chunk ditahan** (hingga 240 m) selama ada monster/boss yang sedang bertarung.
- **Object pooling** mob (monster biasa, minion, boss): mesh/material dipakai ulang dengan reset transform, warna, emissive, dan anak objek tambahan; state mob selalu objek baru (tidak mewarisi HP/status).
- **Teleportasi**: wilayah lama dilepas dan tujuan dimuat sinkron di balik layar loading; teleportasi menunggu `Chunks.ready()`.
- **Arena** tidak tersentuh: chunk dibekukan selama Arena aktif; musuh Arena tidak terdaftar di chunk.
- **Debug opsional**: `?debug` di URL, tombol F3, atau 5 ketukan cepat di pojok kiri atas. Tampil: posisi, ID chunk, chunk termuat, monster aktif/tidak aktif/mati, pool, NPC.
- Konfigurasi di `JKM.Chunks.cfg` (ukuran chunk, radius aktif/nonaktif, budget, jeda).

## Diubah
- `rpg.js`: `Monsters.init` mendaftarkan record (bukan spawn langsung); `spawn` menerima objek terbangun (pool); penjaga `released` pada `hurt/dot/kill`; respawn monster biasa & minion kini lewat timer chunk (waktu game).
- `minions.js`: `spawnAll` mendaftarkan record. Monster cerita (story) dan NPC tidak di-chunk.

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
