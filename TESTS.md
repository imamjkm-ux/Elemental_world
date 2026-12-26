# V2.8.0 tes akun (SIMULASI; Firebase asli, Firestore Rules emulator, email asli, dan Android BELUM diuji)
- `node test-session.js`: logika server asli + Firestore palsu: login A/B, A ditolak di 7 operasi, B menyimpan, konflik revisi, data kosong/rusak/oversize, kedaluwarsa, balapan 6 login (tepat 1 sesi valid).
- `t_sess28` (browser headless, 2-6 'perangkat' ke satu server simulasi): daftar, verifikasi, JKM ID, reload tidak mengganti sesi, A digantikan B + notifikasi, A tidak bisa save & lokal utuh, pemulihan progres, dialog dua progres, needsession, offline + sinkron, offline lalu digantikan, migrasi (Nanti/Sinkronkan), logout & login ulang. 0 error JS.
- Regresi: test-handlers, test-owner, t_acc28 (admin/profil/owner), mode tanpa konfigurasi.
- Tidak teruji: firestore.rules (tanpa emulator), deploy Functions, Firebase Auth/email, onSnapshot asli, perangkat Android.

# V2.7.0 tes (headless/simulasi, Android BELUM diuji)
- t_p1v27 / a_orph: collider hantu desa 470 -> 2; semua jalur bebas tembus.
- t_ice27: 21 titik penting tanpa bentrok.
- t_house27: 56 probe dinding, 12 jalur plaza-pintu, 6 dash: 0 menembus.
- t_hotbar27, t_sky27, t_cin27, t_acc27, t_col27 (lulus), quick27 (5 skrip, tanpa error JS bermakna).

# TESTS V2.3.0 (headless Chromium SwiftShader; Android BELUM diuji; FPS asli tidak diukur)

- Blizzard: t_bz23/t_bz23b - lulus fungsional (basic, S1-S3, ult golem, form golem S1-S3+ult, CD, level 20 CD 10s)
- Swim dash: t_swim23 - bergerak 11.3 m di air, tetap di permukaan
- Ice Kingdom collision: t_ice23c - tembok 90 sudut/0 bocor, gerbang, kastil hanya lewat tangga
- Quest: t_q2 (fase 1-4), t_q5/q7/q8 (colosseum, king 3 fase, pingsan, grant Blizzard), flag ice_ph/ice_done tersimpan
- Zeus: t_zeus (screenshot + 0 error); Veyrath: t_vey (3 dialog persis, amuk, lubang hitam, bisikan)
# TESTS V2.2.0 (headless Chrome SwiftShader; BUKAN uji Android nyata)
- Build [UJI t_v22a]: 1 rumah, 1 patung, 0 error JS. Rumah 23k tri/12 mesh, patung 38k tri/4 mesh.
- Tampilan [VISUAL shots22/*.png]: patung jauh/depan/wajah/inti/plakat "GUARDIAN NEXUS"; rumah depan/3-4/aula/kamar. Tidak ada kaki; Nexus Core di dada ditopang dua tangan berjari (terlihat di s_core.png). Screenshot belakang/lounge rumah sudah diambil tetapi tidak dinilai satu per satu.
- Collision rumah [UJI t_v22c house]: 36 arah menuju pusat: 33 terblokir, 3 masuk lewat pintu, 0 kebocoran tembok; lompat di dinding: 0 masuk selain pintu; tangga: y mulus (lompatan maks 0,14); keliling interior 23 waypoint (empat ruang) tanpa keluar/tembus lantai; 60 jalan acak: 0 di luar footprint, 0 di bawah lantai. Kamera dekat dinding: 0 tembus.
- Collision patung [UJI t_v22c statue]: 36 arah: 0 masuk tier-2/pedestal; tangga naik ke dek (y 8,34->10,76, lompatan maks 0,14); keliling dek 17 titik: 0 menembus; dorong+lompat 8 sisi: 0; jalan di bawah dek: 0; kamera: 0 masuk pedestal.
- Bug ditemukan & diperbaiki: resolveCollisions satu putaran membuat pemain menembus sudut dinding di 2 dari 36 arah -> kini sampai 3 putaran (0 kebocoran). Lantai interior tertutup fondasi batu -> diturunkan.
- Reload/streaming [UJI t_v22d]: rebuild x3 tetap 1 rumah + 1 patung (1 sistem tiap jenis, 2 zona tinggi, 2 blocker kamera); teleport pulau hutan -> rumah -> karang -> rumah: visibilitas benar (rumah hanya di pulau utama, patung hanya di karang); kebocoran tembok setelahnya 0.
- Tidur/pintu [UJI t_v22e]: label TIDUR, tidur -> jam 8,13->7,03, HP/MP penuh, bangun, kontrol terbuka, keluar lewat pintu.
- FPS/sumber daya: tidak diukur secara bermakna (SwiftShader). Hanya hitungan: draw call ~487 di rumah vs ~213 saat rumah di pulau aktif lain (angka kasar, mencakup seluruh scene).
- Tidak diuji: Android/perangkat nyata, FPS nyata, sentuh. Screenshot yang Anda sebut tidak terlihat oleh saya pada pesan ini.

# TESTS V2.1.0 (headless Chrome SwiftShader; BUKAN uji Android nyata)
Jenis: [UJI] = headless; [VISUAL] = screenshot dilihat; [KODE] = hanya pembacaan kode.
- Yogi [UJI]: di pulau hutan mode guard -> kembali ke desa (dissolve lalu teleport), jauh/di luar layar -> teleport instan; follow di pulau lain tetap bersama pemain. [KODE] deteksi macet; jalur jalan alami di pulau utama tidak diuji.
- EXP [UJI t_v21a]: expNext Lv1/5/10/11/15/20/25/29 = 50/210/410/450/1080/3010/6440/10460; total ke Lv30 = 76.630; addExp(1e7) tetap Lv30; 40 kill normal Lv12 = 682 EXP (penalti aktif).
- Mana ultimate [UJI]: Light (supernova), Shadow (entity), Duality (lightdark) -> mp=1. TIDAK diuji: Divine Light (ult2), Day&Night, tampilan UI, interaksi regen.
- Arena [UJI t_v21b]: Open World 500 tetap 500 (3 elemen, semua slot); Arena Shadow s2 -> 150, s2 3000 dmg dibatasi 220 pada musuh 1000 HP; Api tidak berubah. TIDAK diuji: pertandingan 1v1/2v2/3v3 penuh (hanya penalaran kode: flag sama).
- Shadow Dragon [UJI + VISUAL shots21/dragon_*]: cd laser 18, Naga 39 (definisi); ketinggian ~7,5 m, camLift 5; laser dari moncong terlihat di screenshot samping. Cooldown ultimate 37 dtk hanya [KODE] (waktu nyata tidak diukur). Tabrakan naga vs lingkungan tidak diuji.
- Gating Eldric [UJI t_v21d]: awal game: prologue selesai, eldric_called=false, c1_find tidak ada; level 10 -> cutscene eldric_call berjalan -> c1_find mulai, tracker terisi. [VISUAL] eldric_call.png. TIDAK diuji: jalur "semua misi dasar selesai" (hanya fungsi basicsDone), migrasi save lama secara nyata.
- Patung IMAM [UJI t_v21c/e + VISUAL statue_*.png]: tampil di Pulau Karang, "IMAM" terbaca, Zamrud hijau di tangan, takeable=false, 0 error. Dekat area monster elite (tanda ada di dekatnya).
- Rumah [UJI t_v21f + VISUAL house_front/hall/bedroom.png]: 231 collider; jalan masuk lewat pintu, lewat ambang sekat, sampai kasur; label TIDUR muncul; tidur -> rotasi berbaring -1.26..-1.08 (menuju -1.57), jam 8.2 -> 7.0, HP 12->100, MP pulih, bangun, kontrol terbuka, keluar rumah lewat pintu (tidak terjebak). Animasi berbaring hanya terverifikasi angka (layar gelap saat screenshot). Kontrol sentuh dan kamera nyata Android tidak diuji; ditemukan 1 monster di dalam rumah -> ditambah pengusir monster (belum diuji ulang visual).
- Misterius [UJI t_v21g]: pilihan baru muncul, 4 tingkat dialog, tidak ada nama Asnata, 0 NPC Asnata, pilihan lama (Fusion, Arena) utuh.
- Regresi [UJI]: t_pick, t_arena, t_teleport, t_skills, t_settings, t_min, t_var, t_live tanpa error JS; t_boss19, t_arena19, t_lock OK; t_story done=68 (= baseline) setelah menyetel flag eldric_called pada tes (gating diuji terpisah).
- Tidak diuji: Android/perangkat nyata, FPS nyata, memori, sentuh, bermain lama.

# TESTS V2.0.0 (headless Chrome SwiftShader; BUKAN uji Android nyata)
Jenis: [UJI] = dijalankan di headless browser; [VISUAL] = screenshot dilihat; [KODE] = hanya pemeriksaan kode.
- Zeus ganda [UJI t_zeus20]: sebelum perbaikan 1 Zeus folk lama terlihat di singgasana; sesudah: 0 di semua sensus; start/restart/reset berulang selalu tepat 1 monster sb_zeus; 0 error JS.
- Replika Veyrath [UJI unit t_cut20]: v19 meninggalkan model cu.tmp di scene setelah endCut; v20 menghapusnya. BELUM DIUJI: alur cutscene alami veyrath_appear sampai shot 2 tidak bisa digerakkan headless; bukti = uji unit + pembacaan kode.
- Gunung Api [VISUAL lava_a/b/c.png + UJI]: kerucut lama hilang; lava mengikuti lereng, bercabang, tidak lurus; 1 mesh/1 draw call; 0 error. Warna di-clamp (tidak putih).
- Quest Tracker [UJI t_trk20, t_ast]: path 10 titik, beacon tampil, hint pulau lain, bar progres; A*: jalur ~8% lebih panjang dari garis lurus, target di laut -> tanpa jalur (fallback panah lurus). BELUM DIUJI: semua tipe objektif (collect/follow/boss), kontrol sentuh.
- Island streaming [UJI t_perf20, t_stp20]: segitiga/frame v19 -> v20: home 358k->28k, forest 342k->65k, reef 366k->38k, snow 340k->33k, volcano 349k->31k; draw call home 732->~515. Teleport forest/reef/snow/volcano/home berulang: pulau aktif benar, objek muncul lagi, NPC (58), level, inventory tetap, 0 error. BELUM DIUJI: FPS/memori nyata (SwiftShader membuat FPS tak bermakna).
- Sungai [UJI t_swim20 + VISUAL river_*.png]: masuk air terdeteksi, state Berenang, y=-0.90 (mengapung), pose renang, strafe/mundur bergerak, lompat diabaikan, keluar tepi kembali berjalan; 0 collider besar/0 pohon-instance di air; 0 NPC di zona sungai. Renang diuji hanya di sungai Pulau Utama; sungai Hutan hanya VISUAL + kode yang sama. Ada pop kecil y saat keluar air.
- Desa [UJI t_vil20, t_npc20 + VISUAL village_*.png]: 12 rumah, NPC bram/dago/orin/lyra/myst pulang ke ~1 m dari pintu saat jam istirahat, 0 kali masuk collider (2400 langkah). Myst (jadwal mystic) berkeliaran malam, tidak tidur.
- Tembok Ice Kingdom [UJI t_ice20]: dorongan dari 98 arah: v19 bocor di 67 arah; v20 0 kebocoran, 0 kebocoran sambungan, gerbang bisa dilewati (percobaan gagal hanya 9 derajat dari tengah, di luar bukaan 10 m). BELUM DIUJI: monster menabrak tembok (memakai daftar collider yang sama, hanya kode), setelah reload.
- Regresi [UJI]: t_pick, t_arena, t_teleport, t_skills, t_settings, t_min, t_var, t_live tanpa error JS; t_story done=68 (= baseline); t_boss19, t_arena19, t_lock19 OK. Pesan pre-existing di ?debug=1 (chunks.js renderDebug toFixed) juga ada di v19.
- Tidak diuji: Android/perangkat nyata, FPS nyata, CPU/GPU/memori nyata, sentuh, bermain lama.

# TESTS V1.9.0 (headless Chrome SwiftShader; BUKAN uji Android nyata)
Skrip: `t_arena19.js`, `t_boss19.js`, `t_lock19.js` + regresi (t_pick, t_arena, t_teleport, t_skills, t_settings, t_min, t_var, t_live, t_story).
- Arena/Goa Karang terpisah: h(2600,2600) tidak berubah saat Arena aktif; pemain di (3676,-3200) lantai y=14, musuh (3724,-3200); keluar Arena memulihkan posisi [ok].
- 4 pola AI Arena berjalan (pref 7/15/11/9, jarak rata-rata berbeda, dash maju terpakai, tidak keluar arena, 0 macet). Catatan: pada tes 30 dtk dengan pemain diam, pola Aggressive/Defensive tidak sempat mengenai pemain (0 hit) - serangan memang bisa dihindari; tidak ada uji lawan pemain manusia.
- Veyrath: Lockdown aktif; 4 skill baru jalan sampai selesai, objek efek kembali ke 0-4 sisa dan dibersihkan; meteor/dragon/black hole/laser melukai pemain di area (102-971 dmg terukur), black hole menarik pemain 15 unit; P1->P2 (skala 2.0->3.4) dan P2->P3 (->4.4) berjalan, boss tetap bisa dipukul saat transformasi (hp turun), tidak beku [ok].
- Summon P3: boss pulau muncul dari portal (cap 2 pada headless FPS rendah), tekstur menggelap + mata, tidak memberi loot, menyerang pemain (100 hit pemain), HP Veyrath tidak berubah oleh pasukannya; summon yang dibunuh diganti; semua dibersihkan saat Veyrath kalah [ok].
- Lockdown (t_lock19, waktu nyata): Radiant, Voidwarden, Veyrath -> teleport/exitRealm/enterRealm/travelToIsland/Arena diblok, pesan tepat muncul; setelah boss kalah teleport normal lagi; pemain mati -> boss dibersihkan dan kunci lepas; Warden (mini boss) tidak mengunci [ok].
- Regresi: t_pick, t_arena, t_teleport, t_skills, t_settings, t_min, t_var, t_live tanpa error JS; t_story resume: done=68, sama dengan baseline V1.8.0 (hanya baris ringkasan terakhir yang saya baca; hitungan 39/39 tidak saya ulang).
- Tidak diuji: Android/ perangkat nyata, FPS nyata, memori jangka panjang, kerja sama tim Arena (tidak dibuat).

# TESTS V1.8.0 (headless Chrome SwiftShader; BUKAN uji Android nyata) - `t_sk18b.js`
Shadow: ult cd 34 [ok]; laser giant berakhir ~18,8 dtk [ok]; transformasi naga -> mode dragon [ok]; meteor 1/3,2/3,3/3 lalu cd ~7,9 dtk dan seri reset [ok]; laser fire 8 dtk (+0,95 charge) [ok]; dive: monster knockback +9 unit, pemain kembali ke bentuk Entity, kamera dilepas [ok]; ganti elemen saat naga: mode berakhir, model terlihat, tidak terkunci [ok].
Light: Supernova freeze (posisi monster tidak berubah, stun aktif, damage 8,5%/dtk), setelah selesai frozen=0, stun=0, monster bergerak lagi [ok].
Duality: S1 cd 2,5 dan clone cd ~10 terpisah [ok]; clone menyerang [ok]; Pillar Slash cd 8 + damage [ok]; Sky Slash boss tepat 5000, monster biasa mati, cd 24 [ok]; LIGHTDARK: 2 sekutu, HP pemain tetap, BRUTAL def x1,7 move x1,4 attack cd 0,4 vs 1,0 [ok]; berakhir bersih (cd 70, badge hilang, tidak ada objek tersisa) [ok]; Day & Night di ult2 [ok]. JS error: 0.
Belum diuji: FPS Android nyata, boss sekutu menghadapi boss pulau sungguhan, uji lama (>10 menit) kebocoran memori.

# TESTS V1.7.0 (semua = headless Chrome SwiftShader; BUKAN uji Android nyata)
Kategori: [H] headless otomatis, [V] pemeriksaan visual screenshot, [A] Android nyata = **TIDAK DIUJI**.
- [H] ai17: slime di dekat Yogi menarget Yogi; boss kebal elemen tema di 6 pulau; gradasi kasta - OK.
- [H] Avoltra: dash x3, descent, domain, Divine Impact (boss -1000 + bakar, normal mati), cooldown, ganti elemen - OK.
- [H] Zeus: alur penuh (5 prajurit -> berdiri -> petir terkunci -> fase 3 semua skill -> sinematik -> Avoltra, petir kembali, tersimpan, tanpa sisa) - OK. Belum diuji: alur tanpa petir, reload tengah-fight.
- [H] world17: pohon, papan, langit, malam terbangun tanpa error. Jumlah segitiga satu frame naik ~173k -> ~356k (headless) - risiko performa Android, tidak diukur di perangkat.
- [H] Crystal Golem: spawn, 4 serangan teramati (spikes/shards/quake/prism), kill menyimpan `jkm_cg17`; `nova` belum teramati.
- [H] Folk: 18 Ice Golem; 8 penduduk primitif mengejar & melukai pemain, tak ada friendly-fire.
- [H] Boss17: Veyrath (ve_comet/orbit/warp/nebula/legion teramati; ve_constel & ve_supernova diuji lewat skrip langsung), Bayangan (sh2_eclipse teramati), Cahaya diuji fase 1-3; minion hitam; kematian via bossDefeated membersihkan minion/efek; 0 error JS.
- [V] Screenshot di shots17.zip. Beberapa sudut kamera kurang ideal.
- Regresi [H] pada v17: t_pick, t_arena, t_teleport, t_skills, t_settings, t_min, t_var, t_live tanpa error baru; t_story: main 39/39, quests 68/70 (sama dengan baseline). Lava: Air/Tanah mati, Api imun (berubah langsung saat ganti elemen). Belum diuji: Zeus tanpa petir, reload tengah-fight, Android nyata.

# V1.6.1 - tes pause (headless, klik UI nyata)
- Pengaturan: waktu, pemain, monster, cooldown, MP/HP beku 2 detik meski W+Spasi ditahan. Custom HUD dari Pengaturan tetap beku. Kembali: lanjut normal, pemain tidak bergerak/melompat sendiri.
- Menu Mode & Esc beku, LANJUTKAN melanjutkan; Arena mulai tidak dijeda; menu utama tidak dijeda. Error 0.
- Regresi ulang: t_pick/arena/teleport/skills/settings/min/var/live OK; t_v15c/f/w/g/sk tanpa error; t_hud semua lolos; story utama 39/39, quest 68/70.

# V1.6.0 - tes Custom HUD (headless Chrome, mouse/pointer events; Android nyata BELUM)
- t_hud.js: 5 resolusi (960x540, 844x390, 390x844, 360x640, 1280x720) x preset default/compact: tidak ada tombol keluar layar, tidak ada tumpang tindih baru.
- Drag nyata 15 elemen (semua tombol + joystick + bar elemen) bergeser; seret ke luar layar di-clamp; slider ukuran min/maks (min sisi 40px); transparansi (filter opacity); Reset ukuran.
- Drag tidak mengubah MP/cooldown. BATAL mengembalikan; SIMPAN tersimpan dan sama setelah refresh; RESET DEFAULT + simpan = tata letak awal.
- Setelah dipindah: Skill 1 (MP turun), ATK, LOMPAT, joystick (pemain bergerak) tetap berfungsi.
- t_hud2.js: layout custom ekstrem tetap di layar saat resize/rotasi (5 ukuran termasuk 320x568); Skill 3 muncul saat elemen Shadow; Reset Game menjaga HUD; preset dari Pengaturan; spasi diblok saat edit.
- Regresi V1.5.0: t_pick, t_arena, t_teleport, t_skills, t_settings, t_min, t_var, t_live OK; story utama 39/39, quest 68/70 (sama seperti sebelumnya).

# V1.5.0 - hasil tes (SEMUA headless Chrome SwiftShader; Android nyata BELUM)
- Boot: ready, 0 error, 41 folk, 15 kelelawar (t_v15a).
- Teleport ke 12 area incl. 2 gua: tanpa warning (t_v15w).
- Gerbang: terkunci tanpa kunci, guard dorong balik, ambil kunci -> inventori, buka -> animasi, tersimpan & tetap terbuka setelah reload (t_v15f).
- Folk bukan Monsters.list; warga tidak menyerang; PIKLI berjalan & dialog 4 topik; pemburu melukai monster.
- Kelelawar: terealisasi, menyerang, bisa dibunuh.
- Render Distance 4 level + Reset Game + Yogi (t_v15c); skill Shadow/Light/Duality (t_v15g, t_v15sk).
- Regresi: t_pick, t_arena, t_teleport, t_skills, t_settings, t_min, t_var, t_live OK; t_story utama 39/39, quest 68/70 (sama seperti V1.4.0).
- Leak: 6 siklus bolak-balik pulau, collider/geometri/tekstur/npc stabil.
- Perf headless (draw calls/tris, dibanding V1.4.0 ~48-715 / ~130-157k): V1.5.0 low 141-907 / 157-192k; ultra 244-1491 / 160-219k. Lebih berat dari V1.4.0, terutama Ultra.

# TESTS V1.4.0
Dijalankan (headless Chromium): t_v14a (semua skill dicast, tanpa error JS), t_v14g (ganti elemen berulang saat Smoke/Entity/Dash/Ult: material tubuh pulih), t_v14c (Yogi dialog/ikut/bertarung/mundur/revive/stay/guard, render distance 4 level + tersimpan, reset hapus save tetapi menjaga pengaturan), regresi t_pick/t_arena/t_teleport/t_skills/t_settings/t_min/t_var/t_live, t_story (39/39 utama, 68/70 misi).
TIDAK diuji: perangkat Android asli, audio, balans damage, tampilan visual detail semua skill (hanya sebagian screenshot dilihat), reload nyata untuk Render Distance/Reset (diuji lewat localStorage tanpa reload).
Tahap 2 (lingkungan) belum dikerjakan.


Regresi V1.8.0 [headless]: t_pick, t_arena, t_teleport, t_skills, t_settings, t_min, t_var, t_live tanpa error baru; t_story main 39/39, quests 68/70 (sama dengan baseline).

# TESTS V2.4.0
- backend/test/handlers.test.js: logika Cloud Functions dengan Firestore PALSU in-memory (ID unik+bentrok+idempoten, reset menjaga ID/email/role, achievement permanen). Bukan Firebase asli; atomisitas transaksi nyata tidak dibuktikan.
- t_acc.js: alur klien end-to-end dengan backend SIMULASI (daftar, verifikasi, ID, simpan, perangkat baru memuat, logout/login ID sama, reset, perangkat stale ditolak, email duplikat, akun ke-2 ID berbeda). Bukan keamanan nyata.
- BELUM DITEST: Firebase Auth/Firestore/Functions asli, firestore.rules (tidak ada emulator), Google Sign-In, email sungguhan, Android.


# TESTS V2.5.0
- backend/test/owner.test.js (Firestore PALSU): init Owner (tanpa kode/verifikasi/email resmi ditolak; Owner kedua ditolak), password admin tersimpan sebagai hash, kunci setelah 5 gagal, token tidak tersimpan plaintext, perintah dinormalisasi/ditolak, log tanpa password, sesi kedaluwarsa, pemulihan password, profil publik hanya field aman, privasi, XSS nama, badge Owner dari system/owner.
- t_acc25.js [headless + backend SIMULASI]: Owner init via UI (kode salah ditolak), buat password (pendek ditolak), login salah/benar, perintah dijalankan di game (level 17, gold 4321, god memulihkan HP, noclip, speed x2, teleport), token palsu ditolak, tidak ada password/kode/token di storage, logout mencabut sesi, pemain biasa tanpa tombol admin dan semua panggilan owner ditolak, badge Owner terlihat di profil orang lain tanpa email/UID, ID salah/tidak ada, privasi, achievement Lv22 (2 diperoleh, sisanya terkunci), reset progres tidak menghapus badge Owner. 0 error JS.
- Regresi cepat (t_pick, t_arena, t_skills, t_settings, t_teleport): bersih.
- Screenshot: shots25/ (headless SwiftShader).
- BELUM DITEST: Firebase asli (Auth/Firestore/Functions/Secret Manager), firestore.rules (tanpa emulator), scrypt di Cloud Functions asli, Google Sign-In, email sungguhan, FLY/NOCLIP di perangkat sentuh nyata, Android. Fly/noclip/spawn boss/story/ice phase tidak diuji satu per satu secara visual.


# TESTS V2.6.0
- a_scan.js (audit): memindai seluruh scene, melaporkan mesh padat tanpa collider per pulau/klaster. Sebelum perbaikan: ~179 mesh (pengelompokan: kristal es, batu, tiang). Setelah perbaikan: 56 collider ditambahkan oleh collision26.js.
- t_col26.js [headless, engine nyata]: (1) tidak ada collider baru yang menutup spawn pulau, NPC, posisi pemain, dan cincin portal (135 titik); (2) 9 probe lari nyata (tombol W+Shift lewat Input) ke collider baru di 4 pulau: pemain berhenti tepat di radius (jarak min == radius+0.45); (3) KONTROL: collider dilepas -> pemain menembus (jarak 0.01). 0 error JS.
- t_acc26.js / run_quick26.sh: regresi akun/admin/profil dan 5 skrip regresi cepat pada v26 (lihat hasil di laporan).
- Screenshot sebelum/sesudah: shots26/ (before_*, after_*).
- BELUM DITEST: FPS/frame time di Android (SwiftShader headless tidak mewakili GPU ponsel; total segitiga detail yang tampil: ~60-95 ribu saat satu pulau terlihat, setengahnya di mobile), lompat di atas objek, collision interior semua bangunan, kemampuan gerak (terbang/dash) terhadap collider baru selain dash yang sudah punya sub-step.
