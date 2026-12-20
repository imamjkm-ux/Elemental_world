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
