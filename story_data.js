/* story_data.js - isi cerita THE LOST DUALITY: 8 chapter, side quest, eksplorasi, ujian, pasca-cerita. */
(function () {
  'use strict';
  const J = window.JKM, S = J.Story, K = S.K, Q = S.addQuest;
  const hyp = Math.hypot;
  /* ---------- tambahan situs ---------- */
  Object.assign(S.SITES, { ms1: ['', -95, 105], ms2: ['', 60, -135], ms3: ['', -135, -5], ls1: ['', 110, 100], ls2: ['', -60, -130], ls3: ['', 140, -110] });

  /* ---------- jenis objektif tambahan (gerak dasar, elemen, skill) ---------- */
  K.move = { enter: function (q, o, r) { const P = S.C.Player.pos; r.x = P.x; r.z = P.z; r.d = 0; }, tick: function (q, o, r) { const P = S.C.Player.pos; r.d += hyp(P.x - r.x, P.z - r.z) < 6 ? hyp(P.x - r.x, P.z - r.z) : 0; r.x = P.x; r.z = P.z; q.p[q.i] = Math.floor(r.d); if (r.d >= o.n) S.addProg(q, o.n); } };
  K.jump = { enter: function (q, o, r) { r.g = true; }, tick: function (q, o, r) { const P = S.C.Player; const g = P.grounded; if (r.g && !g && P.vy > 1) { S.addProg(q, 1); } r.g = g; } };
  K.switchel = { enter: function (q, o, r) { r.e = S.C.Combat.element; }, tick: function (q, o, r) { const e = S.C.Combat.element; if (e !== r.e) { r.e = e; S.addProg(q, 1); } } };
  K.cast = { enter: function (q, o, r) { r.seen = {}; }, tick: function (q, o, r) { const cb = S.C.Combat, el = cb.element, k = el + ':' + o.slot; const cd = cb.cd[k] || 0; if (cd > 0 && !r.seen[k]) { r.seen[k] = true; S.addProg(q, 1); } if (cd <= 0) r.seen[k] = false; } };

  /* ---------- pembantu penyusun ---------- */
  const NAME = { eldric: 'ELDRIC', lyras: 'LYRA', kaelen: 'KAELEN', nocthar: 'NOCTHAR', seraphiel: 'SERAPHIEL', tarn: 'PAK TARN' };
  const ln = function (npc, t, m) { return { w: NAME[npc] || npc, t: t, m: m }; };
  const talk = function (npc, text, say, o) { return Object.assign({ k: 'talk', npc: npc, text: text, say: say }, o); };
  const go = function (at, text, r, o) { return Object.assign({ k: 'goto', at: at, text: text, r: r || 7 }, o); };
  const wave = function (at, text, n, kinds, o) { return Object.assign({ k: 'wave', at: at, text: text, n: n, kinds: kinds, ring: 11 }, o); };
  const coll = function (pts, text, o) { return Object.assign({ k: 'collect', pts: pts, text: text, n: pts.length }, o); };
  const act = function (at, text, o) { return Object.assign({ k: 'activate', at: at, text: text }, o); };
  const boss = function (id, at, text, o) { return Object.assign({ k: 'boss', boss: id, at: at, text: text }, o); };
  const note = function (w, t) { return { w: w, t: t }; };
  const card = function (n, t, s) { return function () { S.st.ch = Math.max(S.st.ch, n); setTimeout(function () { S.chapterCard(n, t, s); }, 400); }; };
  const E = 'eldric', LY = 'lyras', KA = 'kaelen';

  /* ============ PROLOG & BAB 1: THE STRANGE BEGINNING ============ */
  Q({ id: 'c1_find', ch: 1, type: 'main', auto: true, name: 'Pria di Hutan Utara', giver: E, lvl: 1, loc: 'Hutan Kecil Utara', desc: 'Energi aneh memanggilmu. Seorang tua misterius menunggumu di hutan kecil sebelah utara desa.',
    onStart: card(1, 'THE STRANGE BEGINNING', 'Awal yang Aneh'), reward: { exp: 40, gold: 30 },
    obj: [go('eldric_s', 'Temukan Eldric di hutan utara', 8), talk(E, 'Bicara dengan Eldric', [
      ln(E, 'Jadi benar... kau yang membuat Nexus bergetar semalam.', 'terkejut'), ln(E, 'Aku Eldric, penjaga ingatan Aetheria. Dunia ini sedang sekarat, Nak, dan kau tersambung dengan sesuatu yang kuno.', 'serius'),
      ln(E, 'Di sini tidak aman. Ikuti aku ke tempat perlindungan lama; di sana akan kujelaskan semuanya.', 'tenang')])] });
  Q({ id: 'c1_follow', ch: 1, type: 'main', auto: true, req: ['c1_find'], name: 'Menuju Tempat Perlindungan', giver: E, lvl: 1, loc: 'Perlindungan Tua', desc: 'Ikuti Eldric melewati hutan menuju Perlindungan Tua. Jangan tertinggal jauh.', reward: { exp: 40, gold: 20 },
    obj: [{ k: 'follow', npc: E, path: ['p1', 'p2', 'shelter'], end: 'shelter', text: 'Ikuti Eldric ke Perlindungan Tua', gap: 12, near: 10 }, talk(E, 'Dengarkan Eldric di perlindungan', [
      ln(E, 'Tempat ini dulu markas para penjaga. Dinding batunya masih menahan energi liar.', 'tenang'), ln(E, 'Sebelum bicara soal takdir, aku harus memastikan kau bisa bertahan hidup. Mulai dari yang paling dasar.', 'serius')])] });
  Q({ id: 'c1_basics', ch: 1, type: 'main', auto: true, req: ['c1_follow'], name: 'Dasar-Dasar Pergerakan', giver: E, lvl: 1, desc: 'Eldric mengajarkan cara bergerak. Geser joystick kiri untuk berjalan dan tekan LOMPAT.', reward: { exp: 30, gold: 15 },
    obj: [{ k: 'move', n: 30, text: 'Berjalanlah (geser joystick kiri)' }, { k: 'jump', n: 3, text: 'Melompat dengan tombol LOMPAT' }] });
  Q({ id: 'c1_elem', ch: 1, type: 'main', auto: true, req: ['c1_basics'], name: 'Mengenal Elemen', giver: E, lvl: 1, desc: 'Elemen adalah nadi Aetheria. Ganti elemen lewat bar ELEMEN lalu serang dengan ATK dan Skill.', reward: { exp: 60, gold: 20, items: { potion: 2 } },
    obj: [{ k: 'switchel', n: 2, text: 'Ganti elemen lewat bar elemen' }, { k: 'cast', slot: 'basic', n: 3, text: 'Serang dengan tombol ATK' }, { k: 'cast', slot: 's1', n: 1, text: 'Gunakan Skill 1 (butuh mana)' }] });
  Q({ id: 'c1_first', ch: 1, type: 'combat', auto: true, req: ['c1_elem'], name: 'Monster Pertama', giver: E, lvl: 1, loc: 'Dekat Perlindungan', desc: 'Makhluk-makhluk tertarik energimu. Kalahkan yang mendekat. Monster punya kelemahan elemen, lihat labelnya.', reward: { exp: 80, gold: 30 },
    obj: [wave('shelter', 'Kalahkan makhluk ternoda yang mendekat', 3, ['slime'], { ring: 13, lv: 1, name: 'Slime Ternoda', say: ['ELDRIC', 'Mereka datang! Ingat kelemahan elemennya!'] })] });
  Q({ id: 'c1_source', ch: 1, type: 'main', auto: true, req: ['c1_first'], name: 'Sumber Energi Misterius', giver: E, lvl: 2, loc: 'Reruntuhan Eternal Nexus', desc: 'Getaran energi berasal dari barat. Selidiki Reruntuhan Eternal Nexus.', reward: { exp: 60, gold: 25 },
    onStart: function () { S.placeNPC(S.C.NPCs.byId(E), S.sitePos('nexus').x + 6, S.sitePos('nexus').z + 6); },
    obj: [go('nexus', 'Pergi ke Reruntuhan Eternal Nexus', 12)] });
  Q({ id: 'c1_nexus', ch: 1, type: 'main', auto: true, req: ['c1_source'], name: 'Kristal yang Retak', giver: E, lvl: 2, loc: 'Reruntuhan Eternal Nexus', desc: 'Bantu Eldric memeriksa kerusakan Eternal Nexus.', reward: { exp: 80, gold: 40 },
    obj: [talk(E, 'Bicara dengan Eldric di reruntuhan', [ln(E, 'Lihat kristal itu... retak dan menghitam. Itulah Eternal Nexus, atau yang tersisa darinya.', 'sedih'), ln(E, 'Pindai retakannya dari dekat. Tapi hati-hati, ada yang menjaganya.', 'serius')]),
      act('nexus', 'Periksa retakan Eternal Nexus', { label: 'PERIKSA NEXUS', ir: 6, color: 0xb07aff, hint: '' })] });
  Q({ id: 'c1_mini', ch: 1, type: 'main', auto: true, req: ['c1_nexus'], name: 'Penjaga Ternoda', giver: E, lvl: 2, loc: 'Reruntuhan Eternal Nexus', desc: 'Energi dari retakan membangkitkan sesuatu. Hadapi mini-boss pertamamu!', reward: { exp: 160, gold: 80, shard: 2 },
    obj: [boss('warden', 'nexus', 'Kalahkan Penjaga Ternoda', { trigger: 40, lv: 2, weak: 'water' })] });
  Q({ id: 'c1_symbol', ch: 1, type: 'main', auto: true, req: ['c1_mini'], name: 'Simbol Kuno', giver: E, lvl: 2, loc: 'Reruntuhan Eternal Nexus', desc: 'Sesuatu terukir di dasar kristal yang pecah.', reward: { exp: 120, gold: 60, items: { potion: 3 }, title: 'Pengelana Nexus' },
    obj: [act('sig1', 'Selidiki simbol kuno yang bersinar', { label: 'BACA SIMBOL', color: 0xffe08a, ir: 4 }), talk(E, 'Tunjukkan simbol itu pada Eldric', [
      ln(E, 'Simbol ini... tanda Gerhana Agung. Aku mengira tak akan melihatnya lagi seumur hidup.', 'terkejut'), ln(E, 'Dua lingkaran yang saling menembus: cahaya dan bayangan. Ini bukan sekadar peringatan, Nak. Ini sebuah pesan.', 'serius'), ln(E, 'Temui Lyra, sang cendekiawan elemen, di kemah penelitiannya. Ia akan membantumu memahami kekuatanmu.', 'tenang')])],
    onDone: function () { S.placeNPC(S.C.NPCs.byId(E), S.sitePos('shelter').x + 3, S.sitePos('shelter').z + 5); } });
  S.QUESTS.find(function (d) { return d.id === 'c1_symbol'; }).obj[0].at = 'nexus1';
  S.SITES.nexus1[1] = -92; S.SITES.nexus1[2] = -14;

  /* ============ BAB 2: THE AWAKENING ============ */
  Q({ id: 'c2_lyra', ch: 2, type: 'main', auto: true, req: ['c1_symbol'], name: 'Sang Cendekiawan', giver: LY, lvl: 3, loc: 'Kemah Penelitian Lyra', desc: 'Temui Lyra di kemah penelitiannya.', reward: { exp: 100, gold: 40 }, onStart: card(2, 'THE AWAKENING', 'Kebangkitan Energi'),
    obj: [go('lyracamp', 'Temui Lyra di kemah penelitian', 9), talk(LY, 'Bicara dengan Lyra', [ln(LY, 'Oh! Eldric sudah mengabariku lewat burung kurir. Jadi kau pemilik energi aneh itu?', 'bersemangat'), ln(LY, 'Alat ukurku melonjak setiap kau mendekat! Aku Lyra, peneliti energi elemental. Senang bertemu!', 'gembira')])] });
  Q({ id: 'c2_history', ch: 2, type: 'main', auto: true, req: ['c2_lyra'], name: 'Sejarah Elemental', giver: LY, lvl: 3, desc: 'Lyra menjelaskan asal-usul elemen dan Eternal Nexus.', reward: { exp: 90, gold: 30 },
    obj: [talk(LY, 'Dengarkan penjelasan Lyra tentang elemen', [
      ln(LY, 'Dengar baik-baik. Eternal Nexus adalah sumber yang menyalurkan enam elemen: Api, Air, Tanah, Angin, Petir, dan Es.', 'mengajar'),
      { w: 'LYRA', t: 'Mau dengar tentang apa dulu?', ch: [
        { l: 'Tentang Cahaya dan Bayangan', go: [ln(LY, 'Di atas keenam elemen itu ada dua kekuatan dasar: Cahaya milik Solara dan Bayangan milik Umbra. Tanpa keduanya, elemen lain hanya api yang liar.', 'serius'), ln(LY, 'Sejak Nexus rusak, keduanya terpisah. Itu sebabnya energi liar mengubah monster menjadi ganas.', 'sedih')] },
        { l: 'Tentang Fusion', go: [ln(LY, 'Dua elemen bisa digabung jika energinya selaras. Kumpulkan material monster, lalu gabungkan lewat Tas. Fusion kuat tapi menguras mana.', 'mengajar')] },
        { l: 'Cukup, aku mengerti', end: true }] },
      ln(LY, 'Kuncinya satu: keseimbangan. Kekuatan yang tidak seimbang akan menghancurkan pemiliknya.', 'serius')])] });
  Q({ id: 'c2_motes', ch: 2, type: 'explore', auto: true, req: ['c2_history'], name: 'Energi yang Tersebar', giver: LY, lvl: 3, loc: 'Sekitar desa', desc: 'Pecahan energi elemental tersebar di sekitar pulau. Kumpulkan lima titik cahaya.', reward: { exp: 110, gold: 40, shard: 1 },
    obj: [coll(['mote1', 'mote2', 'mote3', 'mote4', 'mote5'], 'Kumpulkan energi elemental yang tersebar', { color: 0x8fe0ff })] });
  Q({ id: 'c2_research', ch: 2, type: 'main', auto: true, req: ['c2_motes'], name: 'Bantu Penelitian Lyra', giver: LY, lvl: 4, loc: 'Dekat kemah', desc: 'Energi yang kau bawa menarik makhluk ternoda. Lindungi alat ukur Lyra.', reward: { exp: 140, gold: 60 },
    obj: [talk(LY, 'Serahkan energi kepada Lyra', [ln(LY, 'Luar biasa! Dengan ini aku bisa memetakan aliran energinya.', 'gembira'), ln(LY, 'Awas, mereka tertarik! Makhluk yang terkena energi misterius mulai berdatangan!', 'panik')]),
      wave('lyracamp', 'Kalahkan monster yang terkena energi misterius', 5, ['slime', 'imp'], { lv: 4, name: 'Makhluk Ternoda', ring: 12, say: ['LYRA', 'Jangan biarkan mereka merusak alatku!'] }),
      talk(LY, 'Bicara dengan Lyra', [ln(LY, 'Datanya sempurna! Aliran energi mengarah ke sebuah kuil kuno di timur.', 'gembira'), ln(LY, 'Aktifkan Ancient Elemental Shrine itu. Tapi pelan-pelan, penjaganya mungkin terganggu.', 'khawatir')])] });
  Q({ id: 'c2_shrine', ch: 2, type: 'trial', auto: true, req: ['c2_research'], name: 'Ancient Elemental Shrine', giver: LY, lvl: 5, loc: 'Kuil Elemental Kuno', desc: 'Aktifkan kuil, lalu hadapi Guardian yang kehilangan kendali.', reward: { exp: 260, gold: 120, shard: 2, items: { potion: 3 } },
    obj: [go('shrine_home', 'Pergi ke Kuil Elemental Kuno', 10), act('shrine_home', 'Aktifkan kuil elemental', { label: 'AKTIFKAN KUIL', ir: 5, color: 0xff8a3a, act: function () { S.shrineOn('sh_home', true); } }),
      boss('lostguard', 'shrine_home', 'Hadapi Guardian yang kehilangan kendali', { trigger: 45, lv: 5, weak: 'water' }), { k: 'cut', id: 'elemental_rise', text: 'Kekuatan elemenmu bangkit' }] });
  Q({ id: 'c2_unlock', ch: 2, type: 'main', auto: true, req: ['c2_shrine'], name: 'Kemampuan Baru', giver: LY, lvl: 5, desc: 'Lyra akan membantumu memanfaatkan kekuatan baru.', reward: { exp: 120, gold: 80, shard: 2, items: { fire: 2, iceShard: 2, forestBloom: 2 }, skillNote: 'Material Fusion untuk menggabungkan elemen' },
    obj: [talk(LY, 'Kembali ke Lyra', [ln(LY, 'Energimu berubah, aku bisa merasakannya dari sini! Elemenmu lebih kuat.', 'terkagum'), ln(LY, 'Ini material untuk Fusion: gabungkan dua elemen lewat Tas. Setiap pulau yang kau jelajahi akan membuka lebih banyak potensi.', 'mengajar'), ln(LY, 'Kaelen, mantan penjaga wilayah, sedang mengintai di timur laut. Ia bisa mengajarimu bertarung sungguhan. Tapi jangan kaget dengan sikapnya.', 'geli')])] });

  /* ============ BAB 3: THE BROKEN ISLANDS ============ */
  Q({ id: 'c3_kaelen', ch: 3, type: 'main', auto: true, req: ['c2_unlock'], name: 'Prajurit yang Jatuh', giver: KA, lvl: 6, loc: 'Pos Pengintai Kaelen', desc: 'Temukan Kaelen dan buktikan dirimu.', reward: { exp: 180, gold: 80 }, onStart: card(3, 'THE BROKEN ISLANDS', 'Pulau yang Retak'),
    onDone: function () { S.st.pass.reef = S.st.pass.snow = S.st.pass.volcano = true; S.C.UI.toast('Segel Perjalanan Kaelen: Karang, Salju, dan Vulkanik terbuka lewat PETA!', 'good'); },
    obj: [go('kaelencamp', 'Temukan Kaelen di pos pengintai', 9), talk(KA, 'Bicara dengan Kaelen', [ln(KA, 'Berhenti di situ. Aku tak suka tamu yang datang membawa energi liar.', 'curiga'), ln(KA, 'Eldric dan Lyra mengirimmu? Hm. Aku tak percaya kata-kata, hanya tindakan.', 'dingin'), ln(KA, 'Pertarungan pertama: hindari lingkaran merah di tanah. Itu tanda serangan musuh. Bergeraklah, jangan berdiri diam.', 'serius')]),
      wave('kaelencamp', 'Lulus ujian tempur Kaelen', 4, ['imp', 'slime'], { lv: 6, name: 'Boneka Latihan', ring: 12, say: ['KAELEN', 'Hindari lingkaran merah! Serang saat mereka lengah!'] }),
      talk(KA, 'Bicara dengan Kaelen', [ln(KA, '...Tidak buruk. Mungkin kau bukan ancaman.', 'mengakui'), ln(KA, 'Pulau-pulau di luar sana kehilangan keseimbangan. Aku memberi kau Segel Perjalanan untuk mengunjunginya lewat peta.', 'serius'), ln(KA, 'Mulailah dari desa Pak Tarn di barat. Mereka butuh bantuan.', 'serius')])] });
  Q({ id: 'c3_village', ch: 3, type: 'main', auto: true, req: ['c3_kaelen'], name: 'Penduduk yang Terdampak', giver: 'tarn', lvl: 6, loc: 'Ladang Pak Tarn', desc: 'Petani di barat diganggu monster ternoda.', reward: { exp: 160, gold: 100 },
    obj: [go('tarn', 'Pergi ke ladang Pak Tarn', 9), talk('tarn', 'Bicara dengan Pak Tarn', [ln('tarn', 'Syukurlah ada yang datang! Makhluk aneh merusak ladang dan menakuti anakku.', 'cemas')]),
      wave('tarn', 'Usir monster dari ladang', 5, ['slime', 'imp'], { lv: 6, name: 'Perusak Ladang', ring: 11 }), talk('tarn', 'Kabari Pak Tarn', [ln('tarn', 'Terima kasih, Nak! Ambil ini. Kalau ke pulau lain, hati-hati... katanya kondisinya lebih parah.', 'lega')])] });
  Q({ id: 'c3_scan', ch: 3, type: 'explore', auto: true, req: ['c3_village'], name: 'Kerusakan Energi', giver: LY, lvl: 7, loc: 'Pulau Awal', desc: 'Pindai tiga titik retak energi di pulau awal untuk memetakan kerusakannya.', reward: { exp: 150, gold: 60, shard: 1 },
    obj: [coll(['nexus1', 'nexus2', 'nexus3'].map(function (x) { return x; }).map(function (x) { return x === 'nexus1' ? 'tab1' : x; }), 'Pindai titik retak energi', { color: 0xb07aff })] });
  const island = function (id, nm, lvl, siteA, npc, caveSite, tabSite, tint, intro, talkTxt, doneTxt, sh) {
    Q({ id: id, ch: 3, type: 'main', auto: true, req: ['c3_scan'], name: nm, giver: KA, lvl: lvl, loc: nm, desc: 'Jelajahi pulau, bantu penduduk, tumbangkan penguasa ternoda, dan temukan pecahan Eternal Nexus. Buka lewat PETA.', reward: { exp: 300, gold: 150, shard: 3 },
      obj: [go(siteA, 'Jelajahi ' + nm, 14), talk(npc, 'Bicara dengan penduduk setempat', [ln(npc, talkTxt, 'cemas')]), wave(caveSite, 'Kalahkan penguasa ternoda wilayah ini', 4, ['imp', 'golem', 'slime'], { lv: lvl, elite: true, ename: 'Penguasa Ternoda', ring: 13, tint: tint, trigger: 55, say: ['SISTEM', 'Penguasa wilayah muncul!'] }),
        coll([tabSite], 'Ambil pecahan Eternal Nexus', { color: 0xffe08a, found: true, pr: 3 })] });
  };
  island('c3_reef', 'Pulau Karang', 7, 'r_light', 'sandi', 'r_cave', 'r_tab', 0x3a8aff, '', 'Sejak langit menggelap, ombak membawa makhluk aneh. Mercusuar pun retak, Nak.');
  island('c3_snow', 'Pulau Salju', 8, 's_cairn', 'ivar', 's_cave', 's_tab', 0x8fe0ff, '', 'Badai tak pernah sekeras ini. Tanah beku retak dan memuntahkan makhluk gelap.');
  island('c3_volcano', 'Pulau Vulkanik', 9, 'v_crater', 'kael', 'v_cave', 'v_tab', 0xff5a2a, '', 'Kawah bergolak tanpa sebab, dan magma membawa monster ke permukaan.');
  Q({ id: 'c3_shards', ch: 3, type: 'main', auto: true, req: ['c3_reef', 'c3_snow', 'c3_volcano'], name: 'Pecahan Eternal Nexus', giver: LY, lvl: 9, loc: 'Kemah Lyra', desc: 'Bawa tiga pecahan kepada Lyra.', reward: { exp: 350, gold: 200, shard: 3, items: { nexusFragment: 3 }, title: 'Penjelajah Pulau' },
    obj: [talk(LY, 'Serahkan pecahan kepada Lyra', [ln(LY, 'Tiga pecahan Nexus! Dan resonansinya... luar biasa!', 'terkagum'), ln(LY, 'Pecahan-pecahan ini mengingat bentuk asalnya. Ada pola di dalamnya, jejak para Guardian.', 'bersemangat'), ln(LY, 'Guardian kuno menjaga rahasia ini di sebuah reruntuhan di Pulau Hutan. Tapi pertama, kumpulkan tiga prasasti petunjuk di Pulau Awal.', 'serius')])] });

  /* ============ BAB 4: THE ANCIENT GUARDIANS ============ */
  const tabs4 = { tab1: note('Prasasti I', 'Dahulu sembilan Guardian menjaga Nexus. Mereka tidak mati, mereka tertidur menunggu penerus.'), tab2: note('Prasasti II', 'Tiga elemen pembuka: Api menyalakan, Air mengikuti, Tanah menahan. Angin menutup lingkaran.'), tab3: note('Prasasti III', 'Reruntuhan penjaga berdiri di tanah berhutan, di barat. Di sana simbol-simbol menguji hati.') };
  Q({ id: 'c4_clue', ch: 4, type: 'main', auto: true, req: ['c3_shards'], name: 'Petunjuk Guardian Kuno', giver: LY, lvl: 10, loc: 'Pulau Awal', desc: 'Cari prasasti kuno di Pulau Awal untuk menemukan jejak Guardian.', reward: { exp: 220, gold: 90 }, onStart: card(4, 'THE ANCIENT GUARDIANS', 'Rahasia Para Penjaga'),
    obj: [coll(['tab2', 'tab3', 'tab4'], 'Temukan prasasti petunjuk', { color: 0x4ae0a0, note: { tab2: tabs4.tab1, tab3: tabs4.tab2, tab4: tabs4.tab3 }, found: true })] });
  Q({ id: 'c4_ruins', ch: 4, type: 'explore', auto: true, req: ['c4_clue'], name: 'Reruntuhan Kuno', giver: LY, lvl: 10, loc: 'Pulau Hutan (via Peta)', desc: 'Pergi ke Pulau Hutan lewat PETA dan temukan reruntuhan Guardian kuno.', reward: { exp: 200, gold: 80 },
    obj: [go('f_ruins', 'Temukan reruntuhan kuno di Pulau Hutan', 16), coll(['f_note1'], 'Baca ukiran simbol elemental', { color: 0x4ae0a0, note: { f_note1: note('Ukiran Kuno', 'Urutan pembuka: API, AIR, TANAH, ANGIN. Setiap pedestal hanya mengenali satu elemen.') } })] });
  Q({ id: 'c4_puzzle', ch: 4, type: 'trial', auto: true, req: ['c4_ruins'], name: 'Misteri Simbol Elemental', giver: LY, lvl: 10, loc: 'Reruntuhan Guardian', desc: 'Aktifkan keempat pedestal dengan elemen yang tepat: Api, Air, Tanah, Angin (urutan ukiran). Ganti elemen lewat bar elemen sebelum menekan tombol.', reward: { exp: 300, gold: 120, shard: 2 },
    obj: [act('f_ped1', 'Aktifkan pedestal pertama dengan elemen API', { needEl: 'fire', label: 'AKTIFKAN', color: 0xff5a2a, act: function () { S.shrineOn('ped1', true); }, hint: 'Pedestal ini bergetar... ia membutuhkan elemen API.' }),
      act('f_ped2', 'Aktifkan pedestal kedua dengan elemen AIR', { needEl: 'water', color: 0x3ba7ff, act: function () { S.shrineOn('ped2', true); }, hint: 'Pedestal ini menolak. Ia butuh elemen AIR.' }),
      act('f_ped3', 'Aktifkan pedestal ketiga dengan elemen TANAH', { needEl: 'earth', color: 0xb08a4a, act: function () { S.shrineOn('ped3', true); }, hint: 'Pedestal ini menolak. Ia butuh elemen TANAH.' }),
      act('f_ped4', 'Aktifkan pedestal keempat dengan elemen ANGIN', { needEl: 'wind', color: 0x8fe3b8, act: function () { S.shrineOn('ped4', true); }, hint: 'Pedestal ini menolak. Ia butuh elemen ANGIN.' })] });
  Q({ id: 'c4_shrines', ch: 4, type: 'trial', auto: true, req: ['c4_puzzle'], name: 'Tiga Ancient Shrine', giver: E, lvl: 11, loc: 'Pulau Hutan, Salju, Vulkanik', desc: 'Aktifkan Kuil Hutan (elemen Tanah), Kuil Salju (elemen Api untuk mencairkan segelnya), dan Kuil Vulkanik (elemen Air untuk mendinginkannya).', reward: { exp: 380, gold: 160, shard: 3 },
    obj: [act('f_shrine', 'Aktifkan Kuil Hutan (elemen TANAH)', { needEl: 'earth', color: 0x4ae0a0, label: 'AKTIFKAN KUIL', act: function () { S.shrineOn('sh_forest', true); }, hint: 'Segel kuil hanya mengenali elemen TANAH.' }),
      act('s_shrine', 'Aktifkan Kuil Salju (elemen API)', { needEl: 'fire', color: 0x8fe0ff, label: 'AKTIFKAN KUIL', act: function () { S.shrineOn('sh_snow', true); }, hint: 'Es menyegel kuil ini. Cairkan dengan elemen API.' }),
      act('v_shrine', 'Aktifkan Kuil Vulkanik (elemen AIR)', { needEl: 'water', color: 0xff5a2a, label: 'AKTIFKAN KUIL', act: function () { S.shrineOn('sh_vol', true); }, hint: 'Panas menyegel kuil ini. Dinginkan dengan elemen AIR.' })] });
  Q({ id: 'c4_guardian', ch: 4, type: 'main', auto: true, req: ['c4_shrines'], name: 'Penjaga Pecahan Energi', giver: LY, lvl: 12, loc: 'Pulau Hutan', desc: 'Guardian Hutan menjaga pecahan energi. Kalahkan dia.', reward: { exp: 400, gold: 200, shard: 2 },
    obj: [{ k: 'bosskill', id: 'boss_forest', at: 'f_sanct', text: 'Kalahkan Guardian penjaga pecahan di Pulau Hutan' }] });
  Q({ id: 'c4_trial', ch: 4, type: 'trial', auto: true, req: ['c4_guardian'], name: 'Guardian Trial: Aethon', giver: E, lvl: 12, loc: 'Ruang Guardian', desc: 'Guardian Kuno Aethon menguji hatimu dalam tiga ujian.', reward: { exp: 700, gold: 300, shard: 5, title: 'Penguji Guardian', cos: 'cape' },
    obj: [go('f_sanct', 'Masuk ke Ruang Guardian', 12), { k: 'cut', id: 'guardian_meet', text: 'Pertemuan dengan Guardian Aethon' },
      wave('f_sanct', 'Ujian 1: Kalahkan pasukan penguji', 6, ['slime', 'imp'], { lv: 12, ring: 13, name: 'Pasukan Penguji', tint: 0x4ae0a0, trigger: 60 }),
      wave('f_sanct', 'Ujian 2: Kalahkan Penguji Elit', 4, ['golem', 'imp'], { lv: 12, ring: 14, elite: true, ename: 'Penguji Elit', tint: 0x4ae0a0, trigger: 60 }),
      boss('ancient', 'f_sanct', 'Ujian 3: Kalahkan Guardian Kuno Aethon', { trigger: 60, lv: 12, weak: 'fire' })] });
  Q({ id: 'c4_notes', ch: 4, type: 'main', auto: true, req: ['c4_trial'], name: 'Catatan Dua Penjaga', giver: E, lvl: 12, loc: 'Reruntuhan Guardian', desc: 'Aethon menyimpan catatan tentang Seraphiel dan Nocthar.', reward: { exp: 300, gold: 120, items: { nexusFragment: 2 } },
    obj: [coll(['f_note2', 'f_tab'], 'Temukan catatan Seraphiel dan Nocthar', { color: 0xffe08a, found: true, note: { f_note2: note('Catatan Aethon I', 'Seraphiel, penjaga cahaya, dan Nocthar, penjaga bayangan, adalah sahabat sejak awal dunia. Tak seorang pun di antara kami percaya mereka akan saling berpaling.'), f_tab: note('Catatan Aethon II', 'Cahaya tanpa bayangan membutakan. Bayangan tanpa cahaya membekukan. Hanya bila keduanya bersatu, Nexus menyala utuh.') } }),
      talk(E, 'Laporkan temuan kepada Eldric', [ln(E, 'Cahaya dan bayangan... saling melengkapi. Itulah kebenaran yang dikubur oleh Gerhana Agung.', 'terharu'), ln(E, 'Kebenaran ini mengubah segalanya, Nak. Kau harus mengetahui sejarah utuhnya.', 'serius')])] });

  /* ============ BAB 5: THE SHATTERED TRUTH ============ */
  const hist = [note('Catatan Sejarah I', 'Pada hari Gerhana Agung, Veyrath menyusup ke Nexus lewat celah kehampaan.'), note('Catatan Sejarah II', 'Veyrath tak punya wujud. Ia memakan keseimbangan dan menumbuhkan curiga di hati para penjaga.'), note('Catatan Sejarah III', 'Solara mengira Umbra berkhianat. Umbra mengira Solara menjadi tiran. Keduanya salah.'), note('Catatan Sejarah IV', 'Seraphiel dan Nocthar masuk ke jantung Nexus untuk menahan Veyrath. Mereka tidak kembali.'), note('Catatan Sejarah V', 'Gerbang kuno menyegel jalan menuju tempat para kesatria bersemayam. Kuncinya: dua kekuatan yang menyatu.')];
  Q({ id: 'c5_history', ch: 5, type: 'main', auto: true, req: ['c4_notes'], name: 'Catatan yang Tercerai', giver: LY, lvl: 13, loc: 'Pulau Awal', desc: 'Kumpulkan lima catatan sejarah yang tersebar.', reward: { exp: 350, gold: 150, shard: 2 }, onStart: card(5, 'THE SHATTERED TRUTH', 'Kebenaran yang Terpecah'),
    obj: [coll(['sig1', 'sig2', 'sig3', 'tab5', 'tab1'], 'Kumpulkan catatan sejarah yang tersebar', { color: 0xffe08a, found: true, note: { sig1: hist[0], sig2: hist[1], sig3: hist[2], tab5: hist[3], tab1: hist[4] } })] });
  Q({ id: 'c5_eldric', ch: 5, type: 'main', auto: true, req: ['c5_history'], name: 'Kisah Eldric', giver: E, lvl: 13, loc: 'Perlindungan Tua', desc: 'Eldric menceritakan sejarah utuh Great Eclipse.', reward: { exp: 200, gold: 80 },
    obj: [talk(E, 'Bicara dengan Eldric', [ln(E, 'Kini kau tahu sebagian. Biar kuceritakan sisanya, sebab aku ada di sana, dulu sekali.', 'sedih'),
      { w: 'ELDRIC', t: 'Aku adalah penjaga ingatan yang selamat. Apa yang ingin kau ketahui?', ch: [{ l: 'Siapa sebenarnya Veyrath?', go: [ln(E, 'Veyrath lahir dari ruang kosong di antara cahaya dan bayangan. Ia hidup dari perpecahan. Semakin kita bertengkar, semakin kuat ia.', 'serius')] }, { l: 'Apa yang terjadi pada Seraphiel dan Nocthar?', go: [ln(E, 'Mereka mengorbankan diri untuk mengurung Veyrath. Tapi segel itu retak. Aku merasakan mereka masih hidup, jauh di tempat tersembunyi.', 'berharap')] }, { l: 'Aku siap melanjutkan', end: true }] },
      ln(E, 'Selidiki hubungan Veyrath dengan Eternal Nexus. Pindai inti kristal bersama Lyra.', 'tenang')])] });
  Q({ id: 'c5_core', ch: 5, type: 'main', auto: true, req: ['c5_eldric'], name: 'Veyrath dan Nexus', giver: LY, lvl: 13, loc: 'Reruntuhan Eternal Nexus', desc: 'Pindai inti Eternal Nexus untuk menemukan jejak Veyrath.', reward: { exp: 260, gold: 100 },
    obj: [act('nexus', 'Pindai inti Eternal Nexus', { label: 'PINDAI INTI', ir: 6, color: 0xff4a8a }), talk(LY, 'Laporkan hasil pindai kepada Lyra', [ln(LY, 'Ada jejak kehampaan di dalam retakannya... Veyrath masih menempel pada Nexus!', 'ngeri'), ln(LY, 'Pasukannya berkumpul di bekas medan pertempuran Great Eclipse di tenggara. Kita harus menghentikan mereka sebelum menyebar.', 'tegas')])] });
  Q({ id: 'c5_battle', ch: 5, type: 'combat', auto: true, req: ['c5_core'], name: 'Medan Great Eclipse', giver: KA, lvl: 14, loc: 'Dataran Great Eclipse', desc: 'Temukan bekas medan pertempuran dan hadapi pasukan monster yang dikendalikan energi Void.', reward: { exp: 450, gold: 200, shard: 3 },
    obj: [go('battlefield', 'Temukan lokasi bekas pertempuran Great Eclipse', 14), wave('battlefield', 'Hadapi pasukan Void', 8, ['imp', 'golem', 'slime'], { lv: 14, ring: 15, elite: true, ename: 'Komandan Void', tint: 0xff3a7a, trigger: 60, say: ['KAELEN', 'Mereka dikendalikan Void! Jangan berhenti bergerak!'] })] });
  Q({ id: 'c5_defend', ch: 5, type: 'trial', auto: true, req: ['c5_battle'], name: 'Lindungi Ancient Shrine', giver: LY, lvl: 14, loc: 'Kuil Elemental Kuno', desc: 'Pasukan Void menyerbu kuil. Bertahanlah di dekat kuil selama 75 detik.', reward: { exp: 450, gold: 220, shard: 3 },
    obj: [go('shrine_home', 'Kembali ke Kuil Elemental Kuno', 12), { k: 'hold', at: 'shrine_home', n: 75, r: 24, every: 13, perWave: 3, kinds: ['imp', 'slime', 'golem'], lv: 14, mname: 'Prajurit Void', tint: 0xff3a7a, text: 'Pertahankan kuil dari serangan Void' }] });
  Q({ id: 'c5_secret', ch: 5, type: 'main', auto: true, req: ['c5_defend'], name: 'Rahasia Hilangnya Dua Penjaga', giver: E, lvl: 14, loc: 'Gerbang Kuno', desc: 'Ukiran di Gerbang Kuno menyimpan nasib Seraphiel dan Nocthar.', reward: { exp: 300, gold: 140 },
    obj: [go('gate_home', 'Pergi ke Gerbang Kuno di utara', 12), act('gate_home', 'Baca ukiran Gerbang Kuno', { label: 'BACA UKIRAN', ir: 9, color: 0xff4a8a, act: function () { S.readNote(note('Ukiran Gerbang', 'Mereka yang menahan Void kini bersemayam: sang bayangan di Moonless Sanctuary, sang cahaya di Celestial Tower. Gerbang ini terbuka hanya bila penjaganya tumbang.')); } })] });
  Q({ id: 'c5_gate', ch: 5, type: 'main', auto: true, req: ['c5_secret'], name: 'Penjaga Gerbang Void', giver: E, lvl: 15, loc: 'Gerbang Kuno', desc: 'Hadapi boss yang menjaga gerbang kuno.', reward: { exp: 800, gold: 350, shard: 5, title: 'Pemecah Segel', items: { nexusFragment: 3 } },
    onDone: function () { S.flag('gate_open', true); if (S.props.gate) S.props.gate.setOpen(true); },
    obj: [boss('gatekeeper', 'gate_home', 'Kalahkan Penjaga Gerbang Void', { trigger: 50, lv: 15, weak: 'lightning' }), talk(E, 'Beritahu Eldric', [ln(E, 'Gerbang terbuka... Dan yang kau temukan itu menegaskan kecurigaanku.', 'tegang'), ln(E, 'Nocthar bersemayam di Moonless Sanctuary, Seraphiel di Celestial Tower. Kau akan membutuhkan keduanya. Mulailah dari bayangan.', 'serius')])] });

  /* ============ BAB 6: THE SHADOW AWAKENING ============ */
  Q({ id: 'c6_way', ch: 6, type: 'main', auto: true, req: ['c5_gate'], name: 'Jalan ke Moonless Sanctuary', giver: E, lvl: 16, loc: 'Pulau Awal', desc: 'Kumpulkan tiga Segel Bulan lalu buka Retakan Bayangan.', reward: { exp: 450, gold: 200 }, onStart: card(6, 'THE SHADOW AWAKENING', 'Kebangkitan Bayangan'),
    obj: [coll(['ms1', 'ms2', 'ms3'], 'Kumpulkan Segel Bulan', { color: 0x9a5cff, found: true }), go('moonrift', 'Pergi ke Retakan Bayangan di barat laut', 12), act('moonrift', 'Buka Retakan Bayangan', { label: 'BUKA RETAKAN', ir: 8, color: 0x9a5cff, act: function () { S.openPortal('moon'); } })] });
  Q({ id: 'c6_enter', ch: 6, type: 'main', auto: true, req: ['c6_way'], name: 'Memasuki Kegelapan', giver: E, lvl: 16, loc: 'Moonless Sanctuary', desc: 'Masuki gerbang bayangan. Pastikan HP dan mana penuh.', reward: { exp: 200, gold: 80 },
    obj: [{ k: 'realm', id: 'moon', text: 'Masuk ke Moonless Sanctuary lewat gerbang di Retakan Bayangan' }] });
  Q({ id: 'c6_probe', ch: 6, type: 'explore', auto: true, req: ['c6_enter'], name: 'Energi Shadow', giver: E, lvl: 16, loc: 'Moonless Sanctuary', desc: 'Selidiki tiga sumur bayangan.', reward: { exp: 400, gold: 160, shard: 2 },
    obj: [coll(['m_well1', 'm_well2', 'm_well3'], 'Selidiki sumur energi Shadow', { color: 0x9a5cff })] });
  Q({ id: 'c6_guards', ch: 6, type: 'trial', auto: true, req: ['c6_probe'], name: 'Ujian Penjaga Bayangan', giver: E, lvl: 17, loc: 'Moonless Sanctuary', desc: 'Para penjaga bayangan menguji pendatang.', reward: { exp: 600, gold: 240, shard: 3 },
    obj: [wave('m_mid', 'Kalahkan para penjaga bayangan', 6, ['imp', 'slime', 'golem'], { lv: 17, ring: 16, name: 'Penjaga Bayangan', tint: 0x5a1aff, trigger: 80, say: ['SUARA BAYANGAN', 'Pendatang... tunjukkan hatimu.'] }), wave('m_mid', 'Kalahkan Penjaga Elit', 4, ['golem', 'imp'], { lv: 17, ring: 16, elite: true, ename: 'Penjaga Elit Bayangan', tint: 0x5a1aff, trigger: 80 })] });
  Q({ id: 'c6_noct', ch: 6, type: 'main', auto: true, req: ['c6_guards'], name: 'Menemukan Nocthar', giver: 'nocthar', lvl: 17, loc: 'Moonless Sanctuary', desc: 'Nocthar menunggu di ujung sanctuary.', reward: { exp: 400, gold: 160 },
    obj: [go('m_noct', 'Temukan Nocthar', 8), talk('nocthar', 'Dengarkan kisah Nocthar tentang Great Eclipse', [
      ln('nocthar', 'Seseorang menembus ujian penjagaku... Sudah ribuan tahun tak ada yang datang.', 'terkejut'), ln('nocthar', 'Aku Nocthar. Dulu penjaga bayangan di sisi Umbra.', 'tenang'),
      { w: 'NOCTHAR', t: 'Kau ingin mendengar apa?', ch: [{ l: 'Apa yang terjadi saat Great Eclipse?', go: [ln('nocthar', 'Veyrath berbisik pada kami berdua. Pada aku, ia berkata Solara akan memadamkan bayangan. Pada Seraphiel, ia berkata Umbra akan menelan cahaya.', 'getir'), ln('nocthar', 'Kami hampir bertarung. Di detik terakhir, sadar. Terlambat. Nexus telah retak.', 'sedih')] }, { l: 'Mengapa kau bersembunyi di sini?', go: [ln('nocthar', 'Aku menahan sebagian Void agar tidak lepas. Sanctuary ini adalah penjaranya, dan penjaraku sendiri.', 'serius')] }, { l: 'Teruskan', end: true }] },
      ln('nocthar', 'Jika kau ingin kekuatan bayangan, buktikan lewat Shadow Trial.', 'serius')])] });
  Q({ id: 'c6_trial', ch: 6, type: 'trial', auto: true, req: ['c6_noct'], name: 'Shadow Trial', giver: 'nocthar', lvl: 18, loc: 'Moonless Sanctuary', desc: 'Bayanganmu sendiri akan menyerang. Bertahan dan kalahkan mereka.', reward: { exp: 700, gold: 260, shard: 4 },
    obj: [wave('m_mid', 'Kalahkan bayangan dirimu (gelombang 1)', 5, ['imp'], { lv: 18, ring: 14, name: 'Bayangan Dirimu', tint: 0x2a0a5a, trigger: 80 }), wave('m_mid', 'Kalahkan bayangan dirimu (gelombang 2)', 7, ['imp', 'slime'], { lv: 18, ring: 15, name: 'Bayangan Dirimu', tint: 0x2a0a5a, trigger: 80 }), wave('m_mid', 'Kalahkan Pemimpin Bayangan', 3, ['golem'], { lv: 18, ring: 15, elite: true, ename: 'Pemimpin Bayangan', tint: 0x2a0a5a, trigger: 80 })] });
  Q({ id: 'c6_boss', ch: 6, type: 'main', auto: true, req: ['c6_trial'], name: 'Penjaga Kehampaan', giver: 'nocthar', lvl: 18, loc: 'Moonless Sanctuary', desc: 'Void yang menyusup mengambil wujud penjaga. Kalahkan dia.', reward: { exp: 1100, gold: 400, shard: 6 },
    obj: [boss('voidwarden', 'm_mid', 'Kalahkan Penjaga Kehampaan', { trigger: 60, lv: 18, weak: 'light' })] });
  Q({ id: 'c6_shadow', ch: 6, type: 'main', auto: true, req: ['c6_boss'], name: 'Pengakuan Nocthar', giver: 'nocthar', lvl: 18, loc: 'Moonless Sanctuary', desc: 'Nocthar mengakui kemampuanmu dan membangkitkan Shadow.', reward: { exp: 600, gold: 300, title: 'Pewaris Bayangan', skillNote: 'Elemen SHADOW terbuka' },
    obj: [go('m_noct', 'Kembali kepada Nocthar', 9), { k: 'cut', id: 'shadow_awaken', text: 'Terima pengakuan Nocthar: kebangkitan Shadow' }, act('m_ret', 'Kembali ke Pulau Awal lewat gerbang', { label: 'KEMBALI KE PULAU', ir: 5, color: 0x8fe0ff })] });
  S.QUESTS.find(function (d) { return d.id === 'c6_shadow'; }).obj[2] = { k: 'flag', text: 'Selesai: Shadow bangkit. Kembalilah lewat gerbang bila siap.' };

  /* ============ BAB 7: THE LIGHT AWAKENING ============ */
  Q({ id: 'c7_way', ch: 7, type: 'main', auto: true, req: ['c6_shadow'], name: 'Jalan ke Celestial Tower', giver: E, lvl: 20, loc: 'Pulau Awal', desc: 'Kumpulkan tiga Lambang Surya dan buka Gerbang Cahaya di timur.', reward: { exp: 600, gold: 260 }, onStart: card(7, 'THE LIGHT AWAKENING', 'Kebangkitan Cahaya'),
    obj: [coll(['ls1', 'ls2', 'ls3'], 'Kumpulkan Lambang Surya', { color: 0xffd35a, found: true }), go('lightgate', 'Pergi ke Gerbang Cahaya di timur', 12), act('lightgate', 'Buka Gerbang Cahaya', { label: 'BUKA GERBANG', ir: 8, color: 0xffd35a, act: function () { S.openPortal('light'); } })] });
  Q({ id: 'c7_enter', ch: 7, type: 'main', auto: true, req: ['c7_way'], name: 'Mendaki Cahaya', giver: E, lvl: 20, loc: 'Celestial Tower', desc: 'Masuki gerbang cahaya menuju Celestial Tower.', reward: { exp: 250, gold: 100 },
    obj: [{ k: 'realm', id: 'light', text: 'Masuk ke Celestial Tower lewat Gerbang Cahaya' }] });
  Q({ id: 'c7_mech', ch: 7, type: 'trial', auto: true, req: ['c7_enter'], name: 'Mekanisme Kuno', giver: E, lvl: 20, loc: 'Celestial Tower', desc: 'Tiga cermin surya harus dinyalakan: Api, Petir, lalu Angin yang memantulkan cahaya.', reward: { exp: 600, gold: 260, shard: 3 },
    obj: [act('l_mir1', 'Nyalakan cermin pertama (elemen API)', { needEl: 'fire', color: 0xff8a3a, label: 'NYALAKAN CERMIN', hint: 'Cermin ini haus panas. Gunakan elemen API.' }), act('l_mir2', 'Nyalakan cermin kedua (elemen PETIR)', { needEl: 'lightning', color: 0xffe14a, label: 'NYALAKAN CERMIN', hint: 'Cermin ini menyerap kilat. Gunakan elemen PETIR.' }), act('l_mir3', 'Nyalakan cermin ketiga (elemen ANGIN)', { needEl: 'wind', color: 0x8fe3b8, label: 'NYALAKAN CERMIN', hint: 'Cermin ini butuh angin yang memutarnya. Gunakan elemen ANGIN.' })] });
  Q({ id: 'c7_trial', ch: 7, type: 'trial', auto: true, req: ['c7_mech'], name: 'Ujian Cahaya', giver: E, lvl: 21, loc: 'Celestial Tower', desc: 'Para penjaga menara menguji kejernihan hatimu.', reward: { exp: 700, gold: 280, shard: 4 },
    obj: [wave('l_mid', 'Kalahkan penjaga cahaya', 6, ['imp', 'slime', 'golem'], { lv: 21, ring: 16, name: 'Penjaga Cahaya', tint: 0xffd35a, trigger: 80 }), wave('l_mid', 'Kalahkan Penjaga Elit', 4, ['golem', 'imp'], { lv: 21, ring: 16, elite: true, ename: 'Penjaga Elit Cahaya', tint: 0xffd35a, trigger: 80 })] });
  Q({ id: 'c7_sera', ch: 7, type: 'main', auto: true, req: ['c7_trial'], name: 'Menemukan Seraphiel', giver: 'seraphiel', lvl: 21, loc: 'Celestial Tower', desc: 'Seraphiel menunggu di puncak.', reward: { exp: 500, gold: 200 },
    obj: [go('l_sera', 'Temukan Seraphiel', 8), talk('seraphiel', 'Dengarkan kebenaran tentang Great Eclipse', [ln('seraphiel', 'Sinar itu menuntunmu sampai ke sini. Aku Seraphiel, penjaga cahaya.', 'lembut'), ln('seraphiel', 'Nocthar sudah kau temui? Bagus. Aku tahu hatinya terluka sama sepertiku.', 'lembut'),
      { w: 'SERAPHIEL', t: 'Tanyakan yang ingin kau ketahui.', ch: [{ l: 'Apa kebenaran Great Eclipse?', go: [ln('seraphiel', 'Tak ada pengkhianat. Veyrath menyamar sebagai kecurigaan. Kami berdua terpedaya karena terlalu mencintai tugas masing-masing.', 'sedih'), ln('seraphiel', 'Kami menyegelnya dengan menyatukan cahaya dan bayangan... tapi kami tak cukup kuat. Kini segel itu melemah.', 'serius')] }, { l: 'Bagaimana mengalahkan Veyrath?', go: [ln('seraphiel', 'Dengan hal yang ia takuti: keseimbangan. Satukan cahaya dan bayangan dalam dirimu.', 'tegas')] }, { l: 'Aku mengerti', end: true }] }])] });
  Q({ id: 'c7_boss', ch: 7, type: 'trial', auto: true, req: ['c7_sera'], name: 'Guardian Trial: Sentinel Radian', giver: 'seraphiel', lvl: 22, loc: 'Celestial Tower', desc: 'Sentinel Radian menguji penerus cahaya.', reward: { exp: 1200, gold: 450, shard: 6 },
    obj: [boss('radiant', 'l_mid', 'Kalahkan Sentinel Radian', { trigger: 60, lv: 22, weak: 'ice' })] });
  Q({ id: 'c7_light', ch: 7, type: 'main', auto: true, req: ['c7_boss'], name: 'Pengakuan Seraphiel', giver: 'seraphiel', lvl: 22, loc: 'Celestial Tower', desc: 'Seraphiel mengakui kemampuanmu dan membangkitkan Light.', reward: { exp: 700, gold: 320, title: 'Pewaris Cahaya', skillNote: 'Elemen LIGHT terbuka' },
    obj: [go('l_sera', 'Kembali kepada Seraphiel', 9), { k: 'cut', id: 'light_awaken', text: 'Terima pengakuan Seraphiel: kebangkitan Light' }] });

  /* ============ BAB 8: THE FINAL ECLIPSE ============ */
  Q({ id: 'c8_eldric', ch: 8, type: 'main', auto: true, req: ['c7_light'], name: 'Persiapan Terakhir', giver: E, lvl: 24, loc: 'Perlindungan Tua', desc: 'Kembali kepada Eldric, lalu kumpulkan sekutu.', reward: { exp: 600, gold: 300, items: { potion: 8 } }, onStart: card(8, 'THE FINAL ECLIPSE', 'Gerhana Terakhir'),
    obj: [talk(E, 'Kembali menemui Eldric', [ln(E, 'Cahaya dan bayangan sama-sama menyala di dalam dirimu. Nexus mulai bergetar lagi.', 'terharu'), ln(E, 'Veyrath tahu. Ia akan menyerang lebih dulu. Kumpulkan sekutumu: Lyra dan Kaelen.', 'serius')]),
      talk(LY, 'Temui Lyra di kemahnya', [ln(LY, 'Aku sudah menghitung ulang semuanya. Tiga fase, tiga pola, dan satu kelemahan: keseimbangan!', 'bersemangat'), ln(LY, 'Kumpulkan energi terakhir Nexus yang tersebar. Itu akan menyalakan altar di lokasi Final Eclipse.', 'tegas')]),
      talk(KA, 'Temui Kaelen di pos pengintai', [ln(KA, 'Pasukan Void bergerak. Aku akan menahan mereka di sini selama mungkin.', 'tegas'), ln(KA, 'Pergilah. Dan... kembalilah hidup-hidup.', 'lembut')])] });
  Q({ id: 'c8_energy', ch: 8, type: 'explore', auto: true, req: ['c8_eldric'], name: 'Energi Terakhir Eternal Nexus', giver: LY, lvl: 24, loc: 'Pulau Awal', desc: 'Kumpulkan lima energi terakhir yang tersebar.', reward: { exp: 600, gold: 260, shard: 4 },
    obj: [coll(['mote1', 'mote2', 'mote3', 'mote4', 'mote5'], 'Kumpulkan energi terakhir Eternal Nexus', { color: 0xffe08a })] });
  Q({ id: 'c8_portal', ch: 8, type: 'main', auto: true, req: ['c8_energy'], name: 'Gerbang Final Eclipse', giver: E, lvl: 25, loc: 'Reruntuhan Eternal Nexus', desc: 'Buka gerbang menuju lokasi Final Eclipse.', reward: { exp: 400, gold: 150 },
    obj: [go('nexus', 'Pergi ke Reruntuhan Eternal Nexus', 12), act('nexus', 'Bangkitkan gerbang Final Eclipse', { label: 'BUKA GERBANG', ir: 7, color: 0xff3a8a, act: function () { S.openPortal('eclipse'); } }), { k: 'realm', id: 'eclipse', text: 'Masuk ke Final Eclipse lewat gerbang' }] });
  Q({ id: 'c8_army', ch: 8, type: 'combat', auto: true, req: ['c8_portal'], name: 'Pasukan Veyrath', giver: KA, lvl: 25, loc: 'Final Eclipse', desc: 'Pasukan Veyrath menghalangi jalan menuju altar.', reward: { exp: 1200, gold: 500, shard: 6 },
    obj: [wave('e_army', 'Kalahkan gelombang pertama pasukan Veyrath', 7, ['imp', 'slime'], { lv: 25, ring: 18, name: 'Prajurit Void', tint: 0xff3a7a, trigger: 90 }), wave('e_army', 'Kalahkan gelombang kedua', 7, ['golem', 'imp'], { lv: 25, ring: 18, name: 'Pengawal Void', tint: 0xff3a7a, trigger: 90 }), wave('e_army', 'Kalahkan Komandan Void', 4, ['golem', 'imp', 'slime'], { lv: 25, ring: 18, elite: true, ename: 'Komandan Void', tint: 0xff3a7a, trigger: 90 })] });
  Q({ id: 'c8_nexus', ch: 8, type: 'main', auto: true, req: ['c8_army'], name: 'Aktifkan Eternal Nexus', giver: LY, lvl: 25, loc: 'Final Eclipse', desc: 'Nyalakan altar Nexus dengan energi terakhir.', reward: { exp: 500, gold: 200 },
    obj: [go('e_altar', 'Menuju altar Eternal Nexus', 10), act('e_altar', 'Aktifkan Eternal Nexus', { label: 'AKTIFKAN NEXUS', ir: 6, color: 0xffe9a0, act: function () { S.flag('altar_on', true); } })] });
  Q({ id: 'c8_final', ch: 8, type: 'main', auto: true, req: ['c8_nexus'], name: 'Pertempuran Terakhir: Veyrath', giver: E, lvl: 26, loc: 'Final Eclipse', desc: 'Hadapi Veyrath dalam tiga fase dan bangkitkan Duality.', reward: { exp: 6000, gold: 3000, shard: 20, title: 'Penjaga Duality', cos: 'halo' },
    obj: [{ k: 'cut', id: 'veyrath_appear', text: 'Veyrath muncul' }, boss('veyrath', 'e_mid', 'Kalahkan Veyrath (3 fase)', { trigger: 70, lv: 26, weak: 'light', leave: 400 }), { k: 'cut', id: 'ending', text: 'Pulihkan keseimbangan Aetheria' }] });

  /* ============ SIDE / EKSPLORASI / TEMPUR ============ */
  Q({ id: 's_flowers', ch: 0, type: 'side', giver: 'mira', req: [], name: 'Bunga untuk Mira', lvl: 1, loc: 'Sekitar desa', desc: 'Mira ingin merangkai bunga untuk Tetua. Petik lima bunga di sekitar desa.', offer: [{ w: 'Mira', t: 'Aku ingin merangkai bunga untuk Tetua Arga. Bisa bantu petik lima kuntum di sekitar desa?' }], reward: { exp: 60, gold: 40 }, remind: 'Bunga-bunganya ada di sekitar desa.',
    obj: [coll(['flower1', 'flower2', 'flower3', 'flower4', 'flower5'], 'Petik bunga di sekitar desa', { color: 0xff8ab0 }), talk('mira', 'Serahkan bunga kepada Mira', [ln('mira', 'Cantik sekali! Terima kasih, ini upahnya.', 'gembira')])] });
  Q({ id: 's_ore', ch: 0, type: 'side', giver: 'gorm', req: [], name: 'Bijih untuk Gorm', lvl: 3, loc: 'Dekat desa', desc: 'Gorm kehabisan bijih. Kumpulkan empat bongkah bijih.', offer: [{ w: 'Gorm', t: 'Persediaan bijihku habis. Ambilkan empat bongkah dari batu-batu di timur desa.' }], reward: { exp: 90, gold: 70, shard: 1 }, remind: 'Bijih ada di timur desa.',
    obj: [coll(['ore1', 'ore2', 'ore3', 'ore4'], 'Kumpulkan bijih besi', { color: 0xb0b0c0 }), talk('gorm', 'Serahkan bijih kepada Gorm', [ln('gorm', 'Mutu bagus! Senjatamu akan lebih tajam berkat ini.', 'puas')])] });
  Q({ id: 's_herbs', ch: 0, type: 'side', giver: 'elna', req: [], name: 'Ramuan Langka', lvl: 3, loc: 'Barat desa', desc: 'Elna membutuhkan tiga tanaman obat.', offer: [{ w: 'Elna', t: 'Aku butuh tiga tanaman obat untuk ramuan. Bisakah kau mencarinya di barat desa?' }], reward: { exp: 90, gold: 50, items: { potion: 3 } }, remind: 'Tanaman obat ada di barat desa.',
    obj: [coll(['herb1', 'herb2', 'herb3'], 'Kumpulkan tanaman obat', { color: 0x6aff8a }), talk('elna', 'Serahkan ramuan kepada Elna', [ln('elna', 'Sempurna. Ini sebagian ramuan jadi untukmu.', 'lega')])] });
  Q({ id: 's_slime', ch: 0, type: 'combat', giver: 'dago', req: [], name: 'Slime Pengganggu', lvl: 2, loc: 'Pulau Awal', desc: 'Dago kehilangan dagangan karena slime. Kalahkan delapan slime.', offer: [{ w: 'Dago', t: 'Slime-slime itu menghancurkan daganganku! Kalahkan delapan ekor, ya?' }], reward: { exp: 120, gold: 90 }, remind: 'Slime ada di sekitar pulau.',
    obj: [{ k: 'kill', mon: 'slime', n: 8, text: 'Kalahkan slime' }] });
  Q({ id: 's_net', ch: 0, type: 'side', giver: 'sandi', req: ['c3_kaelen'], name: 'Jaring yang Hilang', lvl: 7, loc: 'Pulau Karang', desc: 'Sandi kehilangan jaring ikan di pantai.', offer: [{ w: 'Sandi', t: 'Jaringku hanyut di dekat karang barat. Maukah kau mencarinya?' }], reward: { exp: 140, gold: 100, shard: 1 }, remind: 'Cari di pantai barat.',
    obj: [coll(['r_net'], 'Temukan jaring ikan yang hanyut', { color: 0x6ad0ff }), talk('sandi', 'Kembalikan jaring ke Sandi', [ln('sandi', 'Jaringku! Terima kasih banyak!', 'senang')])] });
  Q({ id: 's_patrol', ch: 0, type: 'combat', giver: 'ivar', req: ['c3_kaelen'], name: 'Patroli Salju', lvl: 8, loc: 'Pulau Salju', desc: 'Ivar butuh bantuan membersihkan makhluk di sekitar cairn.', offer: [{ w: 'Ivar', t: 'Makhluk gelap berkumpul di dekat cairn. Bantu aku membersihkannya.' }], reward: { exp: 200, gold: 120, shard: 1 }, remind: 'Cairn Es di pulau salju.',
    obj: [wave('s_cairn', 'Bersihkan makhluk di sekitar Cairn Es', 5, ['imp', 'slime'], { lv: 8, ring: 12, name: 'Makhluk Ternoda', tint: 0x8fe0ff, trigger: 50 })] });
  Q({ id: 's_cave', ch: 0, type: 'explore', giver: E, req: ['c3_kaelen'], name: 'Tiga Gua Rahasia', lvl: 8, loc: 'Karang, Salju, Vulkanik', desc: 'Eldric mendengar kabar gua tersembunyi di tiga pulau. Selidiki ketiganya.', offer: [{ w: 'Eldric', t: 'Ada gua rahasia di tiap pulau yang menyimpan kenangan para penjaga. Maukah kau menyelidikinya?' }], reward: { exp: 300, gold: 150, shard: 2 },
    obj: [go('r_cave', 'Selidiki Gua Karang', 10), go('s_cave', 'Selidiki Gua Beku', 10), go('v_cave', 'Selidiki Gua Magma', 10)] });
  Q({ id: 's_relic', ch: 0, type: 'explore', giver: LY, req: ['c2_unlock'], name: 'Relik Kuno', lvl: 5, loc: 'Pulau Awal', desc: 'Tiga relik kuno tersebar di pulau awal.', offer: [{ w: 'Lyra', t: 'Ada tiga relik kuno di pulau ini. Kalau ketemu, bawa datanya padaku!' }], reward: { exp: 250, gold: 120, shard: 2 }, remind: 'Relik di timur, barat, dan selatan pulau.',
    obj: [coll(['relic1', 'relic2', 'relic3'], 'Temukan relik kuno', { color: 0xffe08a, found: true })] });
  Q({ id: 's_hunt', ch: 0, type: 'combat', giver: KA, req: ['c3_kaelen'], name: 'Perburuan Kaelen', lvl: 6, loc: 'Seluruh pulau', desc: 'Kalahkan lima belas monster di mana saja.', offer: [{ w: 'Kaelen', t: 'Satu pelajaran lagi: pertarungan sesungguhnya tak pernah berhenti. Kalahkan lima belas monster.' }], reward: { exp: 300, gold: 150 }, remind: 'Monster apa saja.',
    obj: [{ k: 'kill', mon: 'any', n: 15, text: 'Kalahkan monster' }] });

  /* ---- pasca-cerita ---- */
  Q({ id: 'pg_echo', ch: 0, type: 'combat', post: true, repeat: true, giver: E, req: [], name: 'Gema Veyrath', lvl: 28, loc: 'Dataran Great Eclipse', desc: 'Gema Veyrath muncul di medan pertempuran. Tantang dia (bisa diulang lewat Eldric).', offer: [{ w: 'Eldric', t: 'Ada gema Veyrath di Dataran Great Eclipse. Kuat, tapi hadiahnya setimpal. Maukah kau menantangnya?' }], reward: { exp: 1500, gold: 800, shard: 8 }, remind: 'Gema itu di Dataran Great Eclipse.',
    obj: [boss('shadecl', 'battlefield', 'Kalahkan Gema Veyrath', { trigger: 55, lv: 28, weak: 'light', leave: 300 })] });
  Q({ id: 'pg_clean', ch: 0, type: 'combat', post: true, giver: KA, req: [], name: 'Menjaga Kedamaian', lvl: 25, loc: 'Seluruh pulau', desc: 'Monster tetap muncul. Kalahkan 30 monster.', offer: [{ w: 'Kaelen', t: 'Keseimbangan pulih, tapi liar tetap liar. Bantu aku memburu tiga puluh monster.' }], reward: { exp: 1200, gold: 600, shard: 5 }, remind: 'Monster apa saja.',
    obj: [{ k: 'kill', mon: 'any', n: 30, text: 'Kalahkan monster' }] });
  Q({ id: 'pg_duality', ch: 0, type: 'trial', post: true, repeat: true, giver: LY, req: [], name: 'Tantangan Duality', lvl: 28, loc: 'Dataran Great Eclipse', desc: 'Tiga gelombang elit untuk pemegang Duality. Hadiah: Aura Penjaga.', offer: [{ w: 'Lyra', t: 'Aku ingin menguji batas kekuatan Duality! Tiga gelombang elit di dataran tenggara. Mau coba?' }], reward: { exp: 2000, gold: 900, shard: 10, cos: 'cape', title: 'Master Duality' }, remind: 'Dataran Great Eclipse.',
    obj: [wave('battlefield', 'Gelombang 1', 6, ['imp', 'slime'], { lv: 28, ring: 15, elite: true, ename: 'Elit Void', tint: 0xaa2aff, trigger: 60 }), wave('battlefield', 'Gelombang 2', 6, ['golem', 'imp'], { lv: 28, ring: 15, elite: true, ename: 'Elit Void', tint: 0xaa2aff, trigger: 60 }), wave('battlefield', 'Gelombang 3', 6, ['golem', 'imp', 'slime'], { lv: 28, ring: 15, elite: true, ename: 'Elit Void', tint: 0xaa2aff, trigger: 60 })] });
  Q({ id: 'pg_relics', ch: 0, type: 'explore', post: true, giver: E, req: ['s_relic'], name: 'Gema Nexus', lvl: 25, loc: 'Pulau Awal', desc: 'Kumpulkan lima energi Nexus yang kini bersinar damai.', offer: [{ w: 'Eldric', t: 'Energi Nexus kini mengalir bebas. Kumpulkan lima kristalnya untuk disimpan di perlindungan.' }], reward: { exp: 800, gold: 400, shard: 5 },
    obj: [coll(['mote1', 'mote2', 'mote3', 'mote4', 'mote5'], 'Kumpulkan kristal Nexus', { color: 0xffe9a0 })] });

  /* ---------- NPC pemberi misi tambahan di dialog ---------- */
  const npcNode0 = S.npcNode;
  S.npcNode = function (npc, orig) {
    const node = npcNode0(npc, orig);
    if (node && node.choices && !node.who) {
      const extra = [];
      for (const d of S.QUESTS) if (d.repeat && d.giver === npc.id && S.isDone(d.id) && S.st.ended) extra.push({ label: '🔁 Ulangi: ' + d.name, run: function () { delete S.st.q[d.id]; S.start(d.id); return null; } });
      if (extra.length) node.choices = extra.concat(node.choices);
    }
    return node;
  };

  /* ---------- pelanjutan, pemicu intro, ending ---------- */
  S.resume = function () {
    for (const q of S.actives()) { const d = S.qdef[q.id], o = d.obj[q.i]; if (!o) continue; S.rt[q.id + ':' + q.i] = { born: 0 }; const k = K[o.k]; if (k && k.enter && o.k !== 'cut' && o.k !== 'bosskill' && o.k !== 'flag') { try { k.enter(q, o, S.rt[q.id + ':' + q.i]); } catch (e) { console.warn(e); } } else if (o.k === 'cut') { setTimeout(function () { }, 0); } }
  };
  let introState = 0;
  /* V2.1.0: syarat panggilan Eldric. Save lama (cerita sudah berjalan) otomatis dianggap sudah dipanggil. */
  S.basicsDone = function () { const Q = S.C.Quests; return !!(Q && Q.list.length && Q.list.every(function (q) { return q.state === 'done'; })); };
  S.eldricReady = function () { if (S.st.flags.eldric_called) return false; return S.basicsDone() || (S.C.Stats.level >= 10); };
  S.migrateCall = function () { if (!S.st.flags.eldric_called && (S.st.q.c1_find || S.st.ch >= 2 || Object.keys(S.st.q).length)) S.st.flags.eldric_called = true; };
  S.tickHook = function (dt) {
    const C = S.C; if (S.busy() || C.Arena.active) return;
    const mm = document.getElementById('mainMenu'), menuOn = mm && !mm.classList.contains('hidden') && getComputedStyle(mm).display !== 'none';
    if (menuOn || C.UI.modal || C.Stats.dead) return;
    if (S.st.prologue && S.st.ch < 1) S.st.ch = 1;
    if (!S.st.prologue && !introState) { introState = 1; S.cutscene('prologue', function () { introState = 2; }); }
    /* V2.1.0 gating: cerita utama baru dimulai saat Eldric memanggil (misi dasar tuntas ATAU level 10) */
    if (S.st.prologue && !S.st.flags.eldric_called && S.eldricReady() && !S.cut.active) {
      S.st.flags.eldric_called = true; S.save();
      S.cutscene('eldric_call', function () { if (!S.st.q.c1_find) S.start('c1_find'); if (C.UI && C.UI.toast) C.UI.toast('📍 Lokasi Eldric ditandai: Hutan Kecil Utara', 'good'); });
    }
    // pulihkan quest yang tertinggal pada cutscene setelah muat
    for (const q of S.actives()) { const o = S.curObj(q); if (o && o.k === 'cut' && !S.rt[q.id + ':' + q.i + ':c']) { S.rt[q.id + ':' + q.i + ':c'] = true; if (!S.rt[q.id + ':' + q.i] || S.rt[q.id + ':' + q.i].born === 0) { S.cutscene(o.id, function () { S.advance(q.id); }); } } }
  };
  S.onEnding = function () {
    const C = S.C; S.placeNPC(C.NPCs.byId(E), S.sitePos('eldric_v').x, S.sitePos('eldric_v').z);
    S.applyFlags(); S.st.ch = 8; if (!S.st.el.duality) { S.grantElement('duality'); S.st.cos.crown = true; } setTimeout(function () { const p = S.sitePos('eldric_v'); S.teleport(p.x + 4, p.z + 4, 0, function () { C.UI.banner('PASCA-CERITA: dunia tetap terbuka!'); C.UI.toast('Misi pasca-cerita tersedia dari Eldric, Lyra, dan Kaelen.', 'good'); }); S.music(null); }, 300);
    S.save();
  };
  S.postInit = function () { S.migrateCall(); S.resume(); S.placeAll(); S.applyFlags(); S.unlockEls(); };
})();
