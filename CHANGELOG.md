# V1.8.0 - Update Besar Shadow, Light & Duality
File baru: `skills18.js`. File diubah: `story_skills.js` (cooldown Shadow Entity 34 dtk, laser naga 6 -> 11 dtk, ghost state mode naga, cd Duality S1), `index.html`.
## Shadow
- Cooldown ultimate Shadow Entity 34 detik (dihitung setelah mode berakhir). Laser Shadow Dragon 6 -> 11 detik (+5 dtk dari 6; total 13,6 -> 18,6 dtk), efek partikel sepanjang laser ditambah.
- Skill 3 (mode Entity) **Naga Bayangan**: transformasi 2,7 detik (aura, energi berkumpul, selimut asap, perubahan bentuk, sayap terbuka, raungan), pemain menjadi naga bayangan (24 dtk) dengan 3 skill:
  - **Shadow Meteor**: bola hitam-ungu terarah (ikut kontrol/target), ledakan + shockwave + asap; max 3x per seri, cooldown 8 dtk setelah 3x.
  - **Shadow Dragon Laser**: semburan tebal 5 lapis + cincin heliks, 8 dtk, mengikuti arah kontrol, cooldown 10 dtk.
  - **Shadow Dragon Dive**: terbang tinggi (kamera mengikuti), mengunci area, menukik, ledakan + retakan tanah + gelombang kejut + knockback monster/boss (boss kebal elemen shadow tetap kebal), lalu kembali ke bentuk pemain (Shadow Entity jika waktu tersisa).
## Light
- **Supernova**: 6 pilar cahaya berputar (aliran energi menuju pusat, partikel mengorbit, lingkaran sihir di tanah). Monster di area benar-benar FREEZE (stun tiap frame, tidak bisa bergerak, cincin + kolom cahaya emas), damage berkala tiap 1 dtk (8,5% HP monster biasa, 1,3x serangan untuk boss). Boss hanya terkena stun lewat batas CC boss (applyCC). Setelah selesai / keluar area / mati, freeze dilepas dan warna dikembalikan. Monster biasa tidak lagi langsung mati.
## Duality
- S1 **Clone** (cd 2,5 dtk): tebasan + memunculkan clone energi Duality emas-ungu (9 dtk, menyerang musuh otomatis). Cooldown clone 10 dtk terpisah.
- S2 **Pillar Slash** (cd 8): tebasan emas+ungu, pilar cahaya jatuh, ledakan area.
- S3 **Sky Slash** (cd 24): kumpul energi, lompat tinggi (kamera mengikuti), tebasan, mendarat dengan ledakan dua warna + retakan. Monster biasa one-hit kill, boss tepat 5000, satu kali per target.
- **Ultimate LIGHTDARK** (cd 70 setelah selesai, durasi 26 dtk): dua portal raksasa (cahaya & bayangan), Boss Cahaya dan Boss Bayangan keluar dan mendarat sebagai SEKUTU (ikut pemain, cari target sendiri, serangan biasa + skill, idle/jalan/serang/skill), menghilang lewat portal di akhir. Buff **BRUTAL**: attack speed (cooldown serangan dasar 1,6x lebih cepat), move speed x1,4, defense x1,7 + aura, jejak kaki, aura tangan, efek saat terkena serangan, indikator HUD berdurasi.
- Ultimate lama **Day & Night** dipindah ke tombol Ultimate 2 (cooldown 60 dtk).
- Catatan: Skill 2/3 Duality lama (Shadow Dash, Shadow Speed) digantikan sesuai spesifikasi; BRUTAL memberi kecepatan bergerak.

# V1.7.0 - World, AI, Boss & Avoltra Overhaul
## File baru
`ai17.js` (target terdekat, kasta monster, resistensi boss, imunitas lava), `avoltra.js` (elemen Avoltra), `zeus17.js` (5 prajurit + Zeus 4 fase + sinematik), `world17.js` (siklus malam, papan peringatan, pohon fantasi, pulau langit), `cave17.js` (Crystal Golem), `folk17.js` (Ice Golem + Primitive Village bermusuhan), `boss17.js` (Nexus kristal kosmik, Veyrath, minion Veyrath, Cahaya & Bayangan).
## File diubah
`rpg.js` (hook AI target terdekat, dmgMul), `v14_core.js` (Yogi dapat dilukai lewat J.Target; Reset Game juga menghapus `jkm_zeus17`, `jkm_cg17`), `world2.js` (gunung api dibangun ulang, lava/heat), `world2c.js` (gua amethyst lebih besar, kristal lebih terang), `game.js` (terrain gunung api baru, pulau langit & jembatan tambahan, getter input), `npcs2.js` (overlay malam), `index.html` (script + versi).
## Fitur
- Primitive Village: 8 penduduk dewasa menjadi monster bermusuhan (kejar/serang, saling bantu, tanpa dialog, tidak melukai sesama).
- Ice Golem: model golem es sungguhan (bongkahan es, inti & mata menyala, ukuran bervariasi, > pemain); Raja jauh lebih besar dengan mahkota es, aura.
- Amethyst Cave diperlebar + kristal bercahaya; monster CRYSTAL GOLEM penjaga Kunci Zeus (5 serangan, bar HP). Mekanisme kunci tidak diubah.
- Gunung api dibangun ulang (kawah jelas, danau lava, sungai lava, inti panas, damage panas bagi non-api).
- 5 prajurit Zeus (Ryan pedang, Erwin tombak, Adrian busur, Masukan perisai + tarik/stun, Alip) bekerja sama.
- Zeus 4 fase: duduk+dialog -> berdiri, mengangkat pemain & menyerap petir sementara (cek petir; alur alternatif jika tak punya) -> terbang 8 skill unik -> sinematik kekalahan -> Avoltra.
- Elemen AVOLTRA: Dash (3x, CD 6.7 dtk), Thunder Descent (6 dtk), Storm Domain (5 dtk aktif, CD 8), Divine Impact (monster biasa mati, boss tepat 1000 + bakar 5 dtk, CD 32).
- Portal Nexus: kristal kosmik gelap (desain baru, inti, cincin, partikel); fungsi portal tetap.
- Veyrath: model kosmik, HP 17.500 dasar, damage 58, 3 fase, 7 skill unik (ve_comet, ve_constel, ve_nebula, ve_warp, ve_orbit, ve_legion, ve_supernova); minion hitam beraura kosmik; hilang saat boss mati.
- Boss Cahaya & Bayangan: model tambahan (sayap api/halo), HP ~11.000, damage 42, 6 skill baru.
- Siklus siang/malam: langit hitam + bintang + bulan, pulau tak berpenghuni gelap, pulau berpenghuni tetap ada lampu/obor, transisi bertahap.
- Sistem kasta monster (Normal/Elite/Veteran/Champion/Boss) + papan: WILAYAH BERBAHAYA, AREA MONSTER ELITE, DILARANG MASUK, AREA BOSS.
- Pohon fantasi raksasa (6 tipe), semak, batu; pulau hutan lebat dengan jalur; pulau langit melayang + jembatan tali + awan.
- Imunitas lava hanya untuk elemen Api (langsung berubah saat ganti elemen); boss kebal elemen tema pulaunya.
- AI monster menarget entitas valid terdekat (Pemain, Yogi, dll), tanpa flicker.
## Bug diperbaiki
Veyrath: lompat fase/cooldown/pembersihan efek; minion tertinggal setelah boss mati; Crystal Golem tidak mengulang cast saat menempel pemain; Yogi/target; crash applyQuaternion r128 & Color vs Vector3 di sistem malam.

# V1.6.1 - Game berhenti (pause) saat menu dibuka
- `Game.setPaused()` di `game.js`: saat dijeda dunia membeku total (monster, NPC, cooldown, waktu, efek), render tetap jalan, input (joystick/keyboard/lompat/kamera) dibersihkan.
- Otomatis dijeda saat membuka Pengaturan (termasuk mode Edit Custom HUD), menu Mode, dan menu Jeda (Esc); lanjut saat kembali/LANJUTKAN/mulai game; menu utama tidak dijeda.
- Catatan: timer jam-dinding (respawn boss) tetap berjalan; itu memang berbasis waktu nyata.

# V1.6.0 - Custom HUD
- File baru: `hud_custom.js`. Diubah: `index.html` (script, menu Pengaturan: preset + tombol CUSTOM HUD, versi), `game.js` (joystick: radius ikut skala, 3 baris).
- Mode Edit HUD (Pengaturan > CUSTOM HUD): geser tombol (ATK, LOMPAT, Skill 1/2/3, ULT, U2, joystick, TAS, PETA, MODE, kamera, pengaturan, BICARA, bar elemen), batas layar bergaris, tombol terpilih bersorot, preview langsung.
- Ukuran per tombol (slider, batas aman min sisi 40px / maks 1.8x atau muat layar, Reset ukuran) dan transparansi per tombol.
- SIMPAN / BATAL / RESET DEFAULT; preset DEFAULT / COMPACT / CUSTOM (juga pilihan di Pengaturan).
- Disimpan di localStorage `jkm_hud_v1` (posisi sebagai pecahan layar -> menyesuaikan resolusi/rotasi). Reset Game tidak menghapus pengaturan HUD.
- Tombol tidak bisa keluar layar; saat dilepas yang menumpuk digeser otomatis ke tempat kosong terdekat; tumpang tindih baru ditandai merah.
- Mode edit memakai lapisan penangkap sentuhan: drag tidak memicu skill/serangan/lompat/kamera/joystick.
- Fungsi tombol tidak diubah (hanya CSS translate/scale/filter).

# V1.5.0 - Massive World Expansion
## File baru
`world2.js` (toolkit, Gunung Rumah, Volcano Island), `world2b.js` (Ice Kingdom, Primitive Village, Reef/Amethyst entrance), `world2c.js` (Sky Island, Zeus Kingdom, Gerbang Zeus + kunci, interior gua), `world2m.js` (manajer: culling Render Distance, tekstur ulang alam lama, tick region), `npcs3.js` (sistem Folk: 18 warga Ice Golem + Raja Glacius XII, penduduk Primitive Village, PIKLI, Zeus + makhluk langit, kelelawar Amethyst Cave).
## File diubah
`game.js` (fitur terrain: gunung, vulkano, dataran, pulau langit melayang, jembatan; segmen mesh 270), `rpg.js` (item Kunci Gerbang Zeus), `v14_core.js` (RD.scan inkremental, reset ikut hapus save dunia), `index.html` (V1.5.0).
## Fitur
- Volcano Island: kawah+lava, sungai lava, desa terbengkalai, tengkorak, asap/ember, damage lava.
- Sky Island: pulau melayang, awan, jembatan, reruntuhan, petir; jalur ke Zeus Kingdom.
- Ice Kingdom (bukan zona monster): istana, raja, rumah, plaza, kios, danau beku, gua es; 18 warga Ice Golem dengan rutinitas, dialog, tidak menyerang. Raja Glacius XII (model & mahkota berbeda, singgasana).
- Primitive Village: rumah kayu, jembatan, api unggun, penduduk, pemburu.
- Amethyst Cave: lorong, kristal, kelelawar (15, terbang, menyerang, HP/damage), Kunci Gerbang Zeus (masuk inventori).
- Gerbang Zeus terkunci tanpa kunci (guard anti-teleport/tembus), animasi buka + petir, status tersimpan (`jkm_world2_v1`).
- Zeus Kingdom: istana, pilar, singgasana, mural, Zeus, petunjuk Arthur.
- PIKLI (penjelajah, bukan monster): jalan/lari, pindah kamp, dialog info & petunjuk.
- Render Distance 4 level kini juga memengaruhi bangunan/dekor/vegetasi dunia baru; pohon/batu lama diberi tekstur & skala baru.
- Tidak ada misi baru (sesuai keputusan CEO).
## Belum / catatan
Tanpa boss baru, tanpa Ice Golem musuh; rework monumen pulau lama hanya sebagian; tes Android nyata, audio, balance belum dilakukan.

# V1.4.0 - Tahap 1 (skill, Render Distance, Reset, Yogi)
- Fix Bayang transparan: manajer Ghost berbasis state (opacity/warna dipulihkan otomatis saat efek habis / ganti elemen).
- Shadow: serangan dasar, Shadow Claw (tangan 5 jari), Devouring Shadow (3 dtk, CD 12, monster biasa 1 hit, boss damage skala), Shadow Smoke (asap), Shadow Entity (aura/tanduk/mata), Entitas x3, Shadow Dragon area (boss 600 dmg), naga Entity Ult baru.
- Light: jejak emas, Light Dash, perisai kristal, Supernova (6 pilar, boss beku sementara sampai ult selesai), Divine Light (sayap berbulu, animasi terbang, laser mengalir).
- Duality: Sword Slash, Shadow Dash (klon bentuk pemain), Shadow Speed, Day & Night (langit benar-benar berganti siang/malam).
- Pengaturan Jarak Render Rendah/Sedang/Tinggi/Ultra (tersimpan): culling pohon/batu instance + radius chunk monster; monster yang sedang bertarung tidak dihilangkan.
- RESET GAME di Pengaturan (konfirmasi BATAL/RESET, pengaturan grafis tetap).
- NPC Yogi (ksatria): 1. IKUT BERTARUNG, 2. aku akan pergi, 3. JAGA DESA; melee, perisai, bisa tumbang & dihidupkan dengan Ramuan HP, mundur ke desa saat HP rendah.
- BELUM (Tahap 2): gunung/vulkano, pulau langit melayang, Ice Kingdom, Primitive Village, Amethyst Cave, Zeus Kingdom, PIKLI, ulang tekstur pulau awal.

# V1.3.0 (digabung dengan V1.2.3 fix-misi: pulau diperluas, titik tiba aman, perbaikan Quest Log, Tas Fusion) — Boss Overhaul, Skill Elemen & Portal Dimensi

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


# V1.2.3-fix — Buku Misi tidak bisa ditekan
- **BUG FIX**: saat menekan panel Misi, Buku Misi (`#storyLog`) bergeser keluar layar (tombol ✕, tab, dan daftar misi berada di luar layar) sementara game sudah terkunci (modal aktif) → tidak ada yang bisa ditekan. Penyebab: panel memakai class `.modal-card` yang menambah `transform: translate(-50%,-50%)`, `width: 390px` dan `max-height: 78vh`, bertabrakan dengan posisi `inset` milik Buku Misi. Kini transform/width/max-height dinetralkan dan lebar disesuaikan layar.
- Tombol **Esc** kini menutup Buku Misi (selain tombol ✕ dan L).
- Klik sisa dari ketukan pembuka (350 ms pertama) diabaikan agar tidak salah memilih tab/misi.
- Diuji (headless, ketukan nyata): 390x780, 844x390, 640x320, 360x640, 1280x720 → panel penuh di dalam layar, ✕/tab/misi bisa diklik, modal terlepas setelah ditutup, 0 error.

---
# V1.2.3 — Spawn pulau aman, Fusion 3 slot + Tas Fusion, Ultimate 80% MAX MANA

## Pulau & spawn
- Pulau tujuan diperluas: Hutan/Karang/Salju/Vulkanik 105 → 165 m, Langit 90 → 140 m (Pulau Awal tidak diubah: sudah 250 m dan boss-nya ±80 m dari spawn).
- **Bug**: titik tiba lama = 12 m dari pusat pulau, sedangkan boss hanya ±26–33 m dari situ (radius deteksi boss 34 m) → pemain langsung diserang. Kini tiap pulau punya `spawn` (offset dari pusat) di sisi BERLAWANAN dari boss: jarak spawn–boss ≈ 160–190 m.
- Boss + minion-nya digeser ke area pertarungan di tepi pulau (±0,55 × radius dari pusat).
- **Zona aman** (`Config.safeRadius` = 48 m dari titik tiba): monster/boss tidak memulai agro selama pemain di dalamnya (kecuali monster itu sedang diserang pemain). Tidak ada monster/minion yang dibuat di zona aman.
- +4 monster biasa per pulau tujuan (memakai sistem record/chunk yang sama) tersebar di luar zona aman dan jauh dari boss.
- `pickSpawn` memakai titik `spawn` bila ada (tetap mencari titik bebas tabrakan terdekat); pulau tanpa `spawn` memakai logika lama.

## Fusion
- Maksimal **3 Fusion aktif**. Tab FUSION di bar elemen hanya menampilkan 3 aktif + tombol 🎒 TAS.
- **Tas Fusion** (modal baru): bagian Fusion Aktif (3 slot), bagian Tas (semua yang dimiliki), info nama/rarity/deskripsi, tombol GANTI. Aktif ditandai border berwarna + “● AKTIF · SLOT n”; yang tersimpan ditandai garis putus-putus + “🎒 TAS”.
- Tas = (dimiliki − aktif), dihitung, bukan daftar terpisah → mustahil duplikat/hilang. `Inventory.fusionAudit()` memeriksa integritas.
- Hanya Fusion aktif yang bisa dipakai (`Combat.setElement`). Jika Fusion yang sedang dipakai dikeluarkan, pemain pindah ke penggantinya.
- Save: field baru `fusionActive` (save lama tanpa field ini tetap terbaca: fusion yang dipakai + urutan terbuka mengisi 3 slot, sisanya ke tas). `fusions` (daftar dimiliki) tidak berubah.
- Fusion baru otomatis masuk slot aktif bila masih ada slot kosong, jika tidak masuk Tas.
- Rarity diturunkan dari tingkat boss penghasil kedua inti (Rare/Epic/Legendary/Mythic) karena data lama tidak punya rarity.

## Mana Ultimate
- Biaya Ultimate = 80% **MAX MANA** (`Combat.ultCost()`), untuk semua Ultimate pemain (6 dasar, 5+ fusion, Shadow/Light/Duality). Satu titik potong mana di `Combat.cast` → tidak bisa terpotong ganda. Ditolak bila mana < biaya (toast menyebut biaya & mana saat ini).
- Tombol ULT menampilkan biaya (mis. “Meteor Apocalypse · 800 MP”), ikut naik saat level up.
- Tidak diubah: skill 1/2, biaya pindah ke Fusion (35% → tersisa 1), mana lawan di Arena.

---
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
