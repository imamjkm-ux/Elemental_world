/* npcs3.js - V1.5.0: sistem warga hidup (Folk) - PIKLI, warga Ice Kingdom + Raja Golem Es, penduduk primitif, Zeus & penghuni langit,
   penjaga gerbang/kunci, prasasti petunjuk, kelelawar Amethyst Cave (monster). Warga BUKAN monster: tidak masuk Monsters.list. */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, W2 = J && J.World2; if (!W2 || !J.Story || !J.Story.C) return;
  const C = J.Story.C, G = J.Game, scene = G.scene, hyp = Math.hypot, TAU = Math.PI * 2;
  const HH = W2.H, mat = HH.mat, glow = HH.glow, mesh = HH.mesh, rnd = HH.rnd, rr = HH.rr;
  const H = function (x, z) { return G.heightAt(x, z); };
  const F = W2.Folk = { list: [], t: 0, ready: false };
  const toast = function (m, k) { try { C.UI.toast(m, k || 'info'); } catch (e) { } };

  function stepTo(f, tx, tz, sp, dt, stopD) {
    const n = f.n, dx = tx - n.pos.x, dz = tz - n.pos.z, d = hyp(dx, dz); if (d <= stopD) return d;
    const s = Math.min(sp * dt, d - stopD); let nx = n.pos.x + dx / d * s, nz = n.pos.z + dz / d * s; const cols = G.colliders;
    for (let i = 0; i < cols.length; i++) { const c = cols[i]; if (c === n.col || c.npc) continue; const ox = nx - c.x, oz = nz - c.z; if (Math.abs(ox) > 4 || Math.abs(oz) > 4) continue; const dd = hyp(ox, oz), rr2 = (c.r || 1) + 0.5; if (dd < rr2 && dd > 0.001) { nx = c.x + ox / dd * rr2; nz = c.z + oz / dd * rr2; } }
    const h = H(nx, nz); if (h < 0.9) return d + 0.001; if (Math.abs(h - n.pos.y) > 6) return d + 0.001;
    n.pos.set(nx, h, nz); if (n.col) { n.col.x = nx; n.col.z = nz; } n.heading = Math.atan2(dx, dz); return d;
  }
  function addNpc(d) {
    const n = C.NPCs.add(Object.assign({ sched: 'villager', story: true, marker: function () { return '💬'; } }, d));
    n.L = null; n.story = true; n.folk = true; return n;
  }
  /* membuat warga: d = {id,name,role,x,z,look,scale,dialog,routine,speed,gear(fn),sit,guard} */
  function folk(d) {
    const x = d.x, z = d.z, n = addNpc({ id: d.id, name: d.name, role: d.role, x: x, z: z, look: d.look || {}, dialog: function () { f.talk = 4; const node = d.dialog(f); return node; } });
    n.pos.set(x, H(x, z), z); if (n.col) { n.col.x = x; n.col.z = z; }
    if (d.scale) { n.model.group.scale.setScalar(d.scale); if (n.col) n.col.r = 0.55 * d.scale; }
    if (d.gear) d.gear(n);
    const f = { n: n, d: d, home: { x: x, z: z }, idx: 0, wait: rr(0, 3), act: 'idle', talk: 0, speed: d.speed || 1.6, run: 0, phase: rnd() * 6, routine: d.routine || [], sit: !!d.sit, guard: d.guard, atkT: 0, alive: true };
    F.list.push(f); return f;
  }
  F.folk = folk;
  function talker(d) {   // objek interaktif tanpa tubuh (prasasti, gerbang, kristal)
    const n = addNpc({ id: d.id, name: d.name, role: d.role, x: d.x, z: d.z, look: {}, dialog: d.dialog });
    n.pos.set(d.x, H(d.x, d.z), d.z); if (n.col) { n.col.x = d.x; n.col.z = d.z; n.col.r = d.r || 0.4; }
    n.model.group.visible = false; n.talker = true; if (n.label) n.label.style.display = '';
    const f = { n: n, d: d, talker: true, custom: null, bob: 0 }; F.list.push(f); return f;
  }
  F.talker = talker;
  const back = function (root) { return { label: 'Kembali', run: root }; };
  const end = function (l) { return { label: l || 'Sampai jumpa' }; };
  function menu(text, items, root) { return { text: text, choices: items.concat([end()]) }; }

  /* ---------- pose / animasi warga ---------- */
  function pose(f, dt, moving, run) {
    const n = f.n, m = n.model, g = m.group, w = (F.t * (run ? 11 : 7.5)) + f.phase;
    g.position.copy(n.pos); g.rotation.y = n.heading;
    if (f.sit) { g.position.y = n.pos.y + (f.d.sitY || 0.5); m.legL.rotation.x = m.legR.rotation.x = -1.45; m.armR.rotation.x = f.act === 'greet' ? -2.6 + Math.sin(F.t * 8) * 0.3 : -0.3; m.armL.rotation.x = -0.2; return; }
    if (moving) { const a = run ? 0.95 : 0.55; m.legL.rotation.x = Math.sin(w) * a; m.legR.rotation.x = -Math.sin(w) * a; m.armL.rotation.x = -Math.sin(w) * a * 0.8; m.armR.rotation.x = Math.sin(w) * a * 0.8; g.position.y += Math.abs(Math.sin(w)) * (run ? 0.12 : 0.05); }
    else { m.legL.rotation.x *= 0.8; m.legR.rotation.x *= 0.8;
      if (f.act === 'work') { m.armR.rotation.x = -1.2 + Math.sin(F.t * 9 + f.phase) * 0.9; m.armL.rotation.x = -0.4; }
      else if (f.act === 'chat') { m.armR.rotation.x = -0.9 + Math.sin(F.t * 3.4 + f.phase) * 0.6; m.armL.rotation.x = Math.sin(F.t * 2.1 + f.phase) * 0.2; g.rotation.y += Math.sin(F.t * 1.2 + f.phase) * 0.12; }
      else if (f.act === 'greet') { m.armR.rotation.x = -2.7 + Math.sin(F.t * 9) * 0.35; m.armL.rotation.x = 0; }
      else if (f.act === 'play') { m.armL.rotation.x = Math.sin(F.t * 6 + f.phase) * 1.2; m.armR.rotation.x = -Math.sin(F.t * 6 + f.phase) * 1.2; g.position.y += Math.abs(Math.sin(F.t * 5 + f.phase)) * 0.25; }
      else { m.armL.rotation.x += (Math.sin(F.t * 1.3 + f.phase) * 0.05 - m.armL.rotation.x) * 0.1; m.armR.rotation.x += (Math.sin(F.t * 1.3 + f.phase + 1) * 0.05 - m.armR.rotation.x) * 0.1; g.position.y += Math.sin(F.t * 1.6 + f.phase) * 0.015; }
    }
  }
  function hostiles(cx, cz, R) { const out = [], L = C.Monsters.list; for (let i = 0; i < L.length; i++) { const m = L[i]; if (m.dead || m.released || m.friendly || (m.riseT > 0)) continue; if (hyp(m.pos.x - cx, m.pos.z - cz) < R) out.push(m); } return out; }
  function update(dt) {
    const P = C.Player.pos; F.t += dt; let active = 0;
    for (let i = 0; i < F.list.length; i++) {
      const f = F.list[i], n = f.n, g = n.model.group;
      if (f.talker) { if (f.custom) { f.custom.visible = f.vis !== false; } continue; }
      const dp = hyp(P.x - n.pos.x, P.z - n.pos.z), rd = (J.RD && J.RD.cur) ? J.RD.cur().cull * 1.2 : 150;
      if (dp > rd && !f.talk) { g.visible = false; if (f.custom) f.custom.visible = false; continue; }
      g.visible = !f.d.noBody; if (f.custom) f.custom.visible = true; active++;
      if (dp > 60 && !f.talk) { pose(f, dt, false, false); if (f.custom) f.custom.position.copy(n.pos); continue; }   // jauh: hanya diam, hemat CPU
      let moving = false, run = false;
      if (f.talk > 0 || dp < 3.2) { f.talk = Math.max(0, f.talk - dt); n.heading = Math.atan2(P.x - n.pos.x, P.z - n.pos.z); f.act = f.talk > 0 || dp < 3.2 ? (f.sit ? 'greet' : (dp < 3.2 ? 'greet' : 'idle')) : 'idle'; f.greetT = 1.5; }
      else {
        if (f.act === 'greet') f.act = 'idle';
        if (f.d.custom) f.d.custom(f, dt);
        else if (f.routine.length) {
          const r = f.routine[f.idx % f.routine.length];
          if (f.wait > 0) { f.wait -= dt; f.act = r.act || 'idle'; if (r.face !== undefined) n.heading = r.face; }
          else { const d = stepTo(f, r.x, r.z, f.speed * (f.d.runFar && hyp(n.pos.x - r.x, n.pos.z - r.z) > 20 ? 3.8 : 1), dt, 0.6); run = f.d.runFar && d > 20; moving = d > 0.8; f.stuck = (f.stuck || 0) + (moving ? dt : 0); if (!moving || f.stuck > 25) { f.idx++; f.wait = (r.dur || 4) * rr(0.7, 1.3); f.stuck = 0; f.act = r.act || 'idle'; } else f.act = 'walk'; }
        }
        if (f.guardCfg || f.d.guard) guardTick(f, dt);
      }
      pose(f, dt, moving, run);
      if (f.custom) { f.custom.position.set(n.pos.x, n.pos.y + (f.d.float || 0) + Math.sin(F.t * 2 + f.phase) * (f.d.bob || 0), n.pos.z); f.custom.rotation.y = n.heading; if (f.d.animate) f.d.animate(f, dt); }
    }
    F.active = active;
  }
  function guardTick(f, dt) {   // penduduk primitif membela desa dari monster (tidak pernah menyerang pemain/NPC)
    const cfg = f.d.guard; f.atkT -= dt; if (f.atkT > 0) return;
    const hs = hostiles(cfg.x, cfg.z, cfg.r); if (!hs.length) return; let best = null, bd = 99;
    hs.forEach(function (m) { const d = hyp(m.pos.x - f.n.pos.x, m.pos.z - f.n.pos.z); if (d < bd) { bd = d; best = m; } });
    if (!best) return; const n = f.n; n.heading = Math.atan2(best.pos.x - n.pos.x, best.pos.z - n.pos.z);
    if (bd > 2.4) stepTo(f, best.pos.x, best.pos.z, f.speed * 3.2, dt, 2.0);
    else { f.atkT = 1.3; f.act = 'work'; C.Monsters.hurt(best, { amount: cfg.dmg || 10 }, 'neutral', null, n.pos); const v = J.VFX; if (v && v.burst) v.burst(best.pos.x, best.pos.y + 1, best.pos.z, { n: 6, speed: 3, life: 0.3, s0: 0.4, s1: 0.05, c0: 0xffffff, c1: 0xffc070 }); }
  }

  /* ---------- aksesori ---------- */
  function addHat(n, kind, c) { const h = n.model.head || n.model.group; if (kind === 'crown') { const gm = mat(0xffd860, { e: 0x6a4a08 }); mesh('box', gm, 0.7, 0.18, 0.7, 0, 0.36, 0, h); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; mesh('cone', gm, 0.09, 0.3, 0.09, Math.cos(a) * 0.3, 0.55, Math.sin(a) * 0.3, h); } mesh('octa', mat(0x6ad8ff, { e: 0x2a9ac8 }), 0.1, 0.14, 0.1, 0, 0.45, 0.35, h); }
    else if (kind === 'explorer') { mesh('cyl', mat(c || 0x9a7a44), 0.62, 0.05, 0.62, 0, 0.32, 0, h); mesh('cyl', mat(c || 0x9a7a44), 0.34, 0.22, 0.34, 0, 0.44, 0, h); mesh('cyl', mat(0x4a2a1a), 0.35, 0.05, 0.35, 0, 0.38, 0, h); }
    else if (kind === 'shards') { for (let i = 0; i < 3; i++) mesh('octa', mat(0xcff4ff, { e: 0x2a8ab0 }), 0.1, 0.35, 0.1, (i - 1) * 0.2, 0.5, 0, h).rotation.z = (i - 1) * 0.35; }
    else if (kind === 'feather') { mesh('cyl', mat(c || 0xc83a2a), 0.55, 0.12, 0.55, 0, 0.34, 0, h); for (let i = 0; i < 3; i++) mesh('box', mat([0xe83a2a, 0xffd23a, 0x2a9ad8][i]), 0.06, 0.5, 0.02, -0.15 + i * 0.15, 0.6, -0.15, h).rotation.z = (i - 1) * 0.3; } }
  function iceBody(n, big, tint) {
    const m = n.model, g = m.group, ic = mat(tint || 0xaee4f4, { e: 0x0c3446, map: W2.TX.ice });
    [-1, 1].forEach(function (s) { mesh('octa', mat(0xcff4ff, { e: 0x2a8ab0 }), 0.22 * big, 0.5 * big, 0.22 * big, s * 0.5, 2.0, 0, g).rotation.z = -s * 0.6; });
    mesh('octa', ic, 0.18 * big, 0.28 * big, 0.12 * big, 0, 1.45, 0.24, g);   // inti kristal di dada
    mesh('octa', glow(0x9ff0ff, 0.55), 0.13 * big, 0.2 * big, 0.1 * big, 0, 1.45, 0.27, g);
  }
  function gearSpear(n) { const m = n.model; if (!m.armR) return; const sp = new T.Group(); mesh('cyl', mat(0x5a4a3a, { map: W2.TX.wood }), 0.05, 2.3, 0.05, 0, 0, 0, sp); mesh('cone', mat(0xcff4ff, { e: 0x2a8ab0 }), 0.1, 0.4, 0.1, 0, 1.3, 0, sp); sp.position.set(0, -0.8, 0.3); sp.rotation.x = Math.PI / 2 - 0.1; sp.rotation.set(0.1, 0, 0); m.armR.add(sp); n.spear = sp; }
  function gearShield(n, c) { const m = n.model; if (!m.armL) return; mesh('box', mat(c || 0x7fc4de, { e: 0x0c3446, map: W2.TX.ice }), 0.1, 0.8, 0.6, -0.22, -0.65, 0.05, m.armL); }

  /* ================= ICE KINGDOM: warga + raja ================= */
  function buildIceFolk() {
    const K = W2.pos.ice, Cs = W2.pos.castle, Th = W2.pos.throne; if (!K) return;
    const plaza = { x: K.x, z: K.z + 6 };
    const ice = function (o) { return Object.assign({ skin: 0xbfe8f6, hair: 0xe8f6fb, shirt: 0xaee4f4, pants: 0x7fc4de }, o || {}); };
    const R = function (arr) { return arr.map(function (p) { return { x: p[0], z: p[1], act: p[2] || 'idle', dur: p[3] || 5 }; }); };
    // RAJA
    const king = folk({ id: 'ice_king', name: 'Raja Glacius XII', role: 'Raja Golem Es', x: Th.x, z: Th.z - 0.6, scale: 1.5, look: ice({ shirt: 0x2a4a9a, pants: 0x1a2a6a, cape: 0x2a4aca, hat: 'none', plate: true, pads: 0xffd860, belt: 0xffd860 }), sit: true, sitY: 1.55, speed: 1.2,
      gear: function (n) { addHat(n, 'crown'); iceBody(n, 1.4, 0xcff4ff); const m = n.model; mesh('box', mat(0xffffff), 0.5, 0.5, 0.2, 0, 1.15, 0.3, m.group); const sc = new T.Group(); mesh('cyl', mat(0xffd860, { e: 0x6a4a08 }), 0.05, 1.8, 0.05, 0, 0, 0, sc); mesh('octa', glow(0x9ff0ff, 0.9), 0.2, 0.3, 0.2, 0, 1.0, 0, sc); mesh('octa', mat(0xcff4ff, { e: 0x2a8ab0 }), 0.14, 0.24, 0.14, 0, 1.0, 0, sc); sc.position.set(0, -0.7, 0.25); sc.rotation.x = 0.3; m.armR.add(sc); },
      dialog: function (f) { return kingDialog(); } });
    function kingDialog() {
      const root = function () { return { text: 'Selamat datang di Ice Kingdom, makhluk hangat. Aku Raja Glacius, pemimpin seluruh Golem Es. Di sini tak ada pertumpahan darah, hanya kerajaan yang kami jaga bersama.', choices: [
        { label: 'Ceritakan tentang kerajaanmu', run: function () { return { text: 'Kerajaan ini dibangun dari es yang diam sejak dunia masih muda. Setiap golem punya pekerjaan, setiap rumah punya cerita. Kami tidak berburu dan tidak berperang; monster di pegunungan itu bukan bagian dari kami.', choices: [back(root), end()] }; } },
        { label: 'Siapa penasihatmu?', run: function () { return { text: 'Tetua Frostin, golem tertua. Ia mengingat hal-hal yang sudah dihapus dari prasasti. Bila ingin mendengar kisah lama, temuilah ia di dekat alun-alun.', choices: [back(root), end()] }; } },
        { label: 'Apakah kau tahu soal Zeus?', run: function () { return { text: 'Zeus bersemayam di atas awan. Gerbangnya terkunci sejak lama, dan kuncinya tersimpan di gua kristal ungu di pesisir karang. Tidak ada yang boleh memaksa masuk. Bukan karena kami melarang, melainkan karena petirnya tidak memilih.', choices: [back(root), end()] }; } },
        { label: 'Aku ingin berkeliling kerajaan', run: function () { return { text: 'Silakan. Berbicaralah dengan siapa saja, tetapi jangan mengganggu anak-anak yang sedang bermain. Mereka mudah tertawa, dan tawa mereka membuat atap es berdering.', choices: [end('Terima kasih, Yang Mulia')] }; } }
      ] }; };
      return root();
    }
    folk({ id: 'ice_elder', name: 'Tetua Frostin', role: 'Penasihat Kerajaan', x: plaza.x + 8, z: plaza.z - 6, speed: 0.9, look: ice({ shirt: 0xdff4fb, pants: 0x9ad0e6, hair: 0xffffff, hairStyle: 'long', hat: 'none', cape: 0x6a8ab0 }), scale: 1.15,
      gear: function (n) { iceBody(n, 1.1); const st = new T.Group(); mesh('cyl', mat(0x7a5a3a, { map: W2.TX.wood }), 0.05, 2, 0.05, 0, 0, 0, st); mesh('octa', glow(0x9ff0ff, 0.8), 0.18, 0.28, 0.18, 0, 1.1, 0, st); st.position.set(0, -0.7, 0.3); n.model.armR.add(st); },
      routine: R([[plaza.x + 8, plaza.z - 6, 'idle', 8], [plaza.x + 11, plaza.z + 2, 'chat', 10], [plaza.x + 2, plaza.z + 8, 'idle', 6]]),
      dialog: function () { const root = function () { return { text: 'Hm, makhluk hangat yang sopan. Aku Frostin. Aku sudah melihat tujuh ratus musim dingin lewat.', choices: [
        { label: 'Apa yang kau ingat?', run: function () { return { text: 'Aku ingat prasasti di aula yang namanya dipotong. Hanya potongan: "ARTH...". Penjaga dunia di bawah akar, katanya. Tak seorang pun berani menyelesaikan nama itu.', choices: [back(root), end()] }; } },
        { label: 'Bagaimana golem hidup di sini?', run: function () { return { text: 'Kami bangun saat fajar, menyapa matahari yang tak mampu mencairkan kami, lalu bekerja. Pandai besi menempa, pedagang berdagang, anak-anak bermain. Sederhana, tapi itulah kehidupan.', choices: [back(root), end()] }; } }
      ] }; }; return root(); } });
    // penjaga gerbang & istana (tidak otomatis menyerang)
    const guardDlg = function (name, line) { return function () { return { text: line, choices: [end('Baik')] }; }; };
    folk({ id: 'ice_gate1', name: 'Brom', role: 'Penjaga Gerbang', x: K.x + 44, z: K.z - 3, speed: 1, look: ice({ shirt: 0x7fc4de, pants: 0x4a8aa8, hat: 'none', pads: 0xcff4ff, plate: true }), scale: 1.25, gear: function (n) { gearSpear(n); gearShield(n); iceBody(n, 1.2); }, routine: R([[K.x + 44, K.z - 3, 'idle', 12], [K.x + 44, K.z + 12, 'idle', 8]]), dialog: guardDlg('Brom', 'Selamat datang, pengelana. Letakkan amarahmu di gerbang dan kau boleh melangkah ke Ice Kingdom. Kami tidak memulai pertengkaran dengan tamu yang bersikap baik.') });
    folk({ id: 'ice_gate2', name: 'Kroldar', role: 'Penjaga Gerbang', x: K.x + 44, z: K.z + 13, speed: 1, look: ice({ shirt: 0x7fc4de, pants: 0x4a8aa8, hat: 'none', pads: 0xcff4ff, plate: true }), scale: 1.25, gear: function (n) { gearSpear(n); gearShield(n); iceBody(n, 1.2); }, routine: R([[K.x + 44, K.z + 13, 'idle', 10], [K.x + 30, K.z + 10, 'idle', 8], [K.x + 30, K.z - 2, 'idle', 8]]), dialog: guardDlg('Kroldar', 'Aku berjaga siang dan malam. Dingin tak membuatku lelah, tapi bosan, itu musuh sejatiku. Mau ngobrol sebentar?') });
    [[-6, 'Skaldi'], [6, 'Vorm']].forEach(function (g, i) { folk({ id: 'ice_pal' + i, name: g[1], role: 'Pengawal Istana', x: Cs.x + g[0], z: Cs.z + 15, speed: 1, look: ice({ shirt: 0x2a4a9a, pants: 0x1a2a6a, hat: 'none', pads: 0xffd860, plate: true }), scale: 1.3, gear: function (n) { gearSpear(n); gearShield(n, 0x2a4a9a); iceBody(n, 1.25); }, routine: R([[Cs.x + g[0], Cs.z + 15, 'idle', 15]]), dialog: guardDlg(g[1], 'Yang Mulia menerima tamu yang sopan. Silakan masuk melalui gerbang istana, dan jangan berlari di aula, es lantainya licin.') }); });
    // pandai besi, pedagang, penjual kue, koki, seniman, pemburu, nelayan, anak-anak, warga berbincang
    folk({ id: 'ice_smith', name: 'Hamri', role: 'Pandai Besi Es', x: K.x - 22, z: K.z - 10, speed: 1.1, look: ice({ shirt: 0x5a7a96, pants: 0x3a5a76, apron: true, hat: 'none', gloves: true }), scale: 1.2, gear: function (n) { iceBody(n, 1.2); const hm = new T.Group(); mesh('cyl', mat(0x5a4a3a), 0.05, 0.9, 0.05, 0, 0, 0, hm); mesh('box', mat(0xcff4ff, { e: 0x2a8ab0 }), 0.4, 0.25, 0.25, 0, 0.5, 0, hm); hm.position.set(0, -0.7, 0.3); n.model.armR.add(hm); }, routine: R([[K.x - 22, K.z - 10, 'work', 14], [K.x - 20, K.z - 6, 'work', 10], [K.x - 16, K.z + 10, 'idle', 6]]),
      dialog: function () { return { text: 'Aku Hamri. Palu ini menempa es hingga sekeras baja, tapi hatiku tetap lunak. Banyak pengelana membawa senjata patah; sayangnya aku hanya menempa untuk warga kerajaan.', choices: [{ label: 'Kerajinan apa yang kau buat?', run: function () { return { text: 'Pagar gerbang, tombak penjaga, dan lonceng es untuk festival musim dingin. Dentingnya bisa terdengar sampai pegunungan.', choices: [end('Menarik')] }; } }, end()] }; } });
    folk({ id: 'ice_merch', name: 'Pinga', role: 'Pedagang Pasar', x: K.x - 16, z: K.z + 15, speed: 1, look: ice({ shirt: 0xd05a4a, pants: 0x8a3a30, apron: true, hat: 'feather', hatColor: 0xd05a4a }), scale: 1.1, gear: function (n) { iceBody(n, 1.05); }, routine: R([[K.x - 16, K.z + 15, 'chat', 14], [K.x - 12, K.z + 13, 'idle', 6]]),
      dialog: function () { return { text: 'Hai-hai! Aku Pinga, pedagang paling ramai di Ice Kingdom. Kain wol, manik es, kacang beku, semua ada. Maaf, daganganku hanya untuk penduduk, tapi aku suka bertukar kabar.', choices: [{ label: 'Apa kabar terbaru?', run: function () { return { text: 'Katanya ada penjelajah bernama Pikli yang berkelana antar pulau dengan peta lusuh. Ia sering membawa cerita tempat tersembunyi. Kalau bertemu, tanyakan padanya!', choices: [end('Terima kasih')] }; } }, end()] }; } });
    folk({ id: 'ice_baker', name: 'Mimi', role: 'Penjual Kue Salju', x: K.x + 18, z: K.z + 15, speed: 1, look: ice({ shirt: 0x4ab08a, pants: 0x2a7a5a, apron: true, hat: 'none', hair: 0xffd0e8 }), scale: 1.05, gear: function (n) { iceBody(n, 1); }, routine: R([[K.x + 18, K.z + 15, 'work', 12], [K.x + 14, K.z + 11, 'idle', 5]]),
      dialog: function () { return { text: 'Kue saljuku mengembang meski tanpa api! Rahasianya: sedikit petir dari awan di atas sana. Ssst, jangan bilang pada Raja.', choices: [end('Hehe, aman')] }; } });
    folk({ id: 'ice_cook', name: 'Bolo', role: 'Koki Aula', x: K.x + 22, z: K.z - 8, speed: 1, look: ice({ shirt: 0xffffff, pants: 0x9ad0e6, hat: 'none', apron: true }), scale: 1.3, gear: function (n) { iceBody(n, 1.3); }, routine: R([[K.x + 22, K.z - 8, 'work', 10], [K.x + 26, K.z - 6, 'idle', 6]]), dialog: function () { return { text: 'Sup beku untuk seluruh kerajaan, itu tugasku! Setiap sore aula penuh. Datanglah, dan dengarkan nyanyian warga.', choices: [end('Wah')] }; } });
    folk({ id: 'ice_artist', name: 'Lumi', role: 'Pematung Es', x: plaza.x - 8, z: plaza.z + 6, speed: 1, look: ice({ shirt: 0xb070ff, pants: 0x6a4aa8, hat: 'shards' }), scale: 1.05, gear: function (n) { addHat(n, 'shards'); iceBody(n, 1); }, routine: R([[plaza.x - 8, plaza.z + 6, 'work', 12], [plaza.x - 6, plaza.z + 1, 'idle', 6]]), dialog: function () { return { text: 'Aku sedang memahat patung Raja untuk festival. Es mengingat setiap sentuhan, lho. Karena itu pahatan harus dibuat dengan perasaan.', choices: [end('Indah sekali')] }; } });
    folk({ id: 'ice_hunter', name: 'Tundra', role: 'Penjaga Hutan Salju', x: K.x - 40, z: K.z + 30, speed: 1.8, look: ice({ shirt: 0x4a6a58, pants: 0x2a4a38, hat: 'none', scarf: true }), scale: 1.15, gear: function (n) { gearSpear(n); iceBody(n, 1.15); }, routine: R([[K.x - 40, K.z + 30, 'idle', 6], [K.x - 55, K.z + 20, 'idle', 6], [K.x - 48, K.z + 40, 'idle', 6], [K.x - 20, K.z + 38, 'idle', 6]]), dialog: function () { return { text: 'Aku memantau hutan agar monster dari lereng tidak mendekati kerajaan. Mereka bukan bagian dari kami, ya. Kalau melihat bayangan aneh di salju, beri tahu aku.', choices: [end('Siap')] }; } });
    folk({ id: 'ice_fisher', name: 'Gruk', role: 'Nelayan Danau Beku', x: 64, z: -378, speed: 1, look: ice({ shirt: 0xc8923a, pants: 0x7a5a28, hat: 'none' }), scale: 1.1, sit: true, sitY: 0.35, gear: function (n) { iceBody(n, 1.1); const rod = new T.Group(); mesh('cyl', mat(0x5a4a3a), 0.03, 2.4, 0.03, 0, 0, 0, rod); rod.position.set(0, -0.7, 0.4); rod.rotation.x = 0.6; n.model.armR.add(rod); }, routine: [], dialog: function () { return { text: 'Shhh... Ikan di bawah es ini pemalu. Sudah tiga hari aku menunggu, tapi menunggu juga bagian dari memancing.', choices: [end('Semoga berhasil')] }; } });
    [['Pipi', 0.1], ['Nini', 2.4]].forEach(function (c, i) { folk({ id: 'ice_kid' + i, name: c[0], role: 'Anak Golem', x: plaza.x + (i ? 4 : -4), z: plaza.z + (i ? 5 : -2), speed: 3.2, look: ice({ shirt: i ? 0xffa0c8 : 0xffd23a, pants: 0x7fc4de, hat: 'none' }), scale: 0.62, routine: R([[plaza.x + 6, plaza.z - 4, 'play', 3], [plaza.x - 6, plaza.z + 3, 'play', 3], [plaza.x, plaza.z + 12, 'play', 3], [plaza.x - 10, plaza.z - 6, 'play', 3]]), dialog: function () { return { text: i ? 'Kita main kejar-kejaran! Es itu licin, tapi kami jago meluncur. Mau ikut? ...Eh, kamu terlalu hangat, nanti kami meleleh!' : 'Hihi! Aku bisa meluncur lebih cepat dari Nini! Raja suka mendengar tawa kami, katanya itu musik terbaik.', choices: [end('Main yang seru!')] }; } }); });
    // dua warga berbincang di bangku alun-alun
    folk({ id: 'ice_chat1', name: 'Tarsa', role: 'Warga', x: plaza.x + 11, z: plaza.z + 1, speed: 1, look: ice({ shirt: 0xe8c8f0, pants: 0x8a7ab0, hat: 'none' }), scale: 1.1, gear: function (n) { iceBody(n, 1.1); }, routine: R([[plaza.x + 11, plaza.z + 1, 'chat', 20], [plaza.x + 5, plaza.z + 10, 'chat', 12]]), dialog: function () { return { text: 'Kami sedang membahas festival musim dingin. Tahun ini patung Lumi katanya paling besar. Kau mau ikut? Tentu saja tamu boleh menonton.', choices: [end('Pasti')] }; } });
    folk({ id: 'ice_chat2', name: 'Orlo', role: 'Warga', x: plaza.x + 13, z: plaza.z + 3, speed: 1, look: ice({ shirt: 0x9ad0ff, pants: 0x4a7ab0, hat: 'none' }), scale: 1.2, gear: function (n) { iceBody(n, 1.2); }, routine: R([[plaza.x + 13, plaza.z + 3, 'chat', 20], [plaza.x + 7, plaza.z + 12, 'chat', 12]]), dialog: function () { return { text: 'Kata orang, manusia hangat itu rapuh. Tapi kau berjalan sampai ke sini. Itu keberanian yang patut dihormati.', choices: [end('Terima kasih')] }; } });
    // penghuni Gua Es
    const IC = W2.interiors && W2.interiors.ice;
    if (IC) folk({ id: 'ice_hermit', name: 'Gelu', role: 'Pertapa Gua Es', x: IC.def.cx, z: IC.def.cz + 4, speed: 0.7, look: ice({ shirt: 0x5a7a96, pants: 0x3a5a76, hair: 0xffffff, hairStyle: 'long' }), scale: 1.2, sit: true, sitY: 0.4, gear: function (n) { iceBody(n, 1.2); }, routine: [], dialog: function () { return { text: 'Gua ini mengingat segalanya. Dinding esnya menyimpan bisikan dari masa sebelum kerajaan ada. Ada satu bisikan yang selalu sama: sebuah gerbang di bawah dunia, dan penjaganya yang sunyi.', choices: [end('Aku akan mengingatnya')] }; } });
  }

  /* ================= PRIMITIVE VILLAGE ================= */
  function buildPrimitive() {
    const K = W2.pos.primitive; if (!K) return; const g = { x: K.x, z: K.z, r: 22, dmg: 10 + (C.Stats.level || 1) * 2 };
    const L = function (arr) { return arr.map(function (p) { return { x: K.x + p[0], z: K.z + p[1], act: p[2] || 'idle', dur: p[3] || 5 }; }); };
    const pr = function (o) { return Object.assign({ skin: 0xb88a5a, hair: 0x1a1008, shirt: 0xb88a5a, pants: 0x7a5a38, belt: 0x4a2a1a }, o || {}); };
    const sp = function (n) { gearSpear(n); const s = n.spear; s.children[1].material = mat(0xcfc8b0); };
    folk({ id: 'pv_chief', name: 'Tamba', role: 'Kepala Suku', x: K.x + 1, z: K.z - 4, speed: 1, look: pr({ shirt: 0xc83a2a, cape: 0xffd23a, hat: 'feather', hair: 0xdddddd }), scale: 1.12, gear: function (n) { addHat(n, 'feather'); }, routine: L([[1, -4, 'idle', 12], [4, 1, 'chat', 10]]), dialog: function () { return { text: 'Aku Tamba, kepala suku. Desa ini berdiri sebelum pulau ini punya nama. Api unggun itu tidak pernah padam sejak kakek buyutku. Kalau kau datang dengan damai, kau tamu kami.', choices: [{ label: 'Apa yang kalian lakukan di sini?', run: function () { return { text: 'Kami berburu, meramu, dan menjaga hutan. Bila monster mendekat, para pemburu akan menghalaunya. Kami tidak pernah menyerang orang yang tidak menyerang kami.', choices: [end('Mengerti')] }; } }, { label: 'Tahu soal tempat tersembunyi?', run: function () { return { text: 'Di pulau karang ada gua yang bersinar ungu. Orang kami menyebutnya Mata Malam. Konon di dalamnya tersimpan kunci untuk gerbang di atas awan. Jalan menuju bilik kuncinya sempit, dan tersembunyi di barat laut.', choices: [end('Terima kasih')] }; } }, end()] }; } });
    folk({ id: 'pv_shaman', name: 'Wira', role: 'Dukun Ramuan', x: K.x - 10, z: K.z + 6, speed: 1, look: pr({ shirt: 0x2a8a5a, hat: 'shards' }), gear: function (n) { addHat(n, 'feather', 0x2a8a5a); }, routine: L([[-10, 6, 'work', 12], [-6, 3, 'work', 8], [-14, 2, 'idle', 6]]), dialog: function () { return { text: 'Ramuan herbal cuma berhasil bila dibuat dengan sabar. Daun ini untuk luka, akar itu untuk lelah. Banyak ksatria pulih berkat resepku.', choices: [end('Hebat')] }; } });
    [[-14, -10, 'Rangka'], [16, -6, 'Lira']].forEach(function (h, i) { folk({ id: 'pv_hunter' + i, name: h[2], role: 'Pemburu', x: K.x + h[0], z: K.z + h[1], speed: 2, look: pr({ shirt: i ? 0x8a6a3a : 0x6a8a4a, pads: 0xcfc8b0 }), gear: sp, guard: g, routine: L([[h[0], h[1], 'idle', 8], [h[0] + 12, h[1] + 14, 'idle', 6], [h[0] - 8, h[1] + 24, 'idle', 6]]), dialog: function () { return { text: i ? 'Hutan mengajarkan kami diam. Kalau kau menemukan jejak aneh, tinggal bilang. Aku akan memeriksanya.' : 'Aku menjaga desa dari monster. Mereka datang dari lereng timur. Kami tidak menyerang pengelana. Hanya yang bersikap jahat.', choices: [end('Aku paham')] }; } }); });
    folk({ id: 'pv_cook', name: 'Ndari', role: 'Juru Masak', x: K.x - 6, z: K.z + 4, speed: 1, look: pr({ shirt: 0xd8b04a, apron: true }), routine: L([[-6, 4, 'work', 14], [-3, 0, 'work', 8]]), dialog: function () { return { text: 'Sup ubi hutan sedang mendidih. Ssst, jangan terlalu dekat panci, uapnya panas. Mau mencicipi? ...Maaf, untuk warga dulu, ya.', choices: [end('Wangi sekali')] }; } });
    folk({ id: 'pv_craft', name: 'Boka', role: 'Pengrajin', x: K.x + 11, z: K.z + 10, speed: 1, look: pr({ shirt: 0x9a6a3a, apron: true }), routine: L([[11, 10, 'work', 14], [9, 14, 'idle', 5]]), dialog: function () { return { text: 'Aku membuat tombak, tali, dan keranjang. Lihat kulit itu, hasil buruan Rangka. Tak ada yang terbuang di desa ini.', choices: [end('Rapi sekali')] }; } });
    [['Ubi', 0.1], ['Tuki', 1.3]].forEach(function (c, i) { folk({ id: 'pv_kid' + i, name: c[0], role: 'Anak Desa', x: K.x + 3 + i * 2, z: K.z + 4, speed: 3.2, scale: 0.65, look: pr({ shirt: i ? 0xe8a0c0 : 0x6ab0e8 }), routine: L([[8, -6, 'play', 3], [-8, 8, 'play', 3], [2, 14, 'play', 3], [-12, -4, 'play', 3]]), dialog: function () { return { text: i ? 'Kakak, lihat! Aku bisa lompat sampai tinggi!' : 'Hari ini aku main ke sungai, tapi Ibu bilang jangan jauh-jauh dari api unggun.', choices: [end('Hati-hati ya')] }; } }); });
    folk({ id: 'pv_tower', name: 'Sora', role: 'Penjaga Menara', x: K.x + 22, z: K.z - 21, speed: 1, look: pr({ shirt: 0x4a6a8a }), gear: sp, guard: g, routine: L([[22, -21, 'idle', 12], [14, -14, 'idle', 6]]), dialog: function () { return { text: 'Dari menara aku bisa melihat sampai ke pantai. Kalau ada asap di cakrawala, aku yang pertama tahu.', choices: [end('Terima kasih sudah berjaga')] }; } });
    folk({ id: 'pv_elder', name: 'Nenek Ruwi', role: 'Tetua', x: K.x + 4, z: K.z + 3, speed: 0.8, sit: true, sitY: 0.3, look: pr({ shirt: 0xa83a6a, hair: 0xffffff, hairStyle: 'long' }), routine: [], dialog: function () { return { text: 'Duduklah, Nak. Api unggun bercerita lebih baik daripada mulutku. Kakek buyutku pernah melihat cahaya emas turun dari awan, lalu terdengar derap kuda yang membawa nama yang tidak kami ucapkan.', choices: [end('Aku mendengarkan')] }; } });
  }

  /* ================= PIKLI ================= */
  const PK = { camps: [], ci: 0, moveT: 0 };
  function buildPikli() {
    const VR = W2.volRuins; if (!VR) return;
    const ok = function (x, z) { for (let r = 0; r < 40; r += 4) for (let a = 0; a < 8; a++) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (H(px, pz) > 1.5) return { x: px, z: pz }; } return { x: x, z: z }; };
    PK.camps = [
      { name: 'reruntuhan Desa Vulkanik', isl: 'Pulau Vulkanik', ...ok(VR.x - 38, VR.z + 14) },
      { name: 'tepi Hutan di dekat Desa Primitif', isl: 'Pulau Hutan', ...ok(-300, 6) },
      { name: 'kaki Gunung Es', isl: 'Pulau Salju', ...ok(-84, -352) },
      { name: 'pantai Pulau Karang', isl: 'Pulau Karang', ...ok(-70, 470) },
      { name: 'tepi Pulau Langit', isl: 'Pulau Langit', ...ok(470, -400) }
    ];
    const c0 = PK.camps[0], K0 = c0;
    const route = function () { const c = PK.camps[PK.ci]; return [0, 1, 2, 3].map(function (i) { return { x: c.x + rr(-14, 14), z: c.z + rr(-14, 14), act: i % 2 ? 'idle' : 'chat', dur: 5 }; }); };
    const f = folk({ id: 'pikli', name: 'PIKLI', role: 'Penjelajah', x: K0.x, z: K0.z, speed: 2.4, runFar: true, look: { skin: 0xe0b48a, hair: 0x5a3a1a, shirt: 0x3a8a5a, pants: 0x6a5a3a, scarf: true, belt: 0x4a2a1a, gloves: true },
      gear: function (n) { addHat(n, 'explorer'); const m = n.model; mesh('box', mat(0x8a5a2a, { map: W2.TX.wood }), 0.6, 0.8, 0.28, 0, 1.4, -0.34, m.group); mesh('cyl', mat(0xe8d8a8), 0.12, 0.7, 0.12, 0.2, 1.8, -0.34, m.group).rotation.z = 1.57; mesh('cyl', mat(0x2a2a2a), 0.1, 0.3, 0.1, 0, 1.2, 0.3, m.group); },
      routine: route(), dialog: function () { return pikliDialog(); } });
    PK.f = f; PK.route = route;
  }
  function pikliDialog() {
    const c = PK.camps[PK.ci], root = function () { return { text: 'Halo! Aku Pikli, penjelajah. Aku sudah mengelilingi enam pulau dengan peta yang separuhnya kugambar sendiri. Saat ini aku sedang menjelajah di ' + c.name + '.', choices: [
      { label: 'Ceritakan pengalamanmu', run: function () { return { text: 'Di Pulau Vulkanik aku menemukan desa yang ditinggalkan. Banyak tengkorak berjejer di tiang, jadi jangan lama-lama di sana. Di Pulau Salju ada kerajaan golem yang ramah, dan di Pulau Hutan ada penduduk yang berburu dengan tombak.', choices: [back(root), end()] }; } },
      { label: 'Ada tempat tersembunyi?', run: function () { return { text: 'Ada! Di Pulau Karang ada gua kristal ungu. Aku sempat masuk. Ada bilik kecil yang hanya bisa dicapai lewat lorong sempit di sisi barat laut. Hati-hati, kelelawar penjaganya galak.', choices: [back(root), end()] }; } },
      { label: 'Soal Pulau Langit?', run: function () { return { text: 'Pulau melayang itu indah. Jembatan-jembatan batu menghubungkan pulau-pulau kecilnya. Di ujung utara ada gerbang emas besar, dan gerbang itu tertutup rapat. Katanya hanya kunci khusus yang bisa membukanya.', choices: [back(root), end()] }; } },
      { label: 'Kamu akan ke mana selanjutnya?', run: function () { const nx = PK.camps[(PK.ci + 1) % PK.camps.length]; return { text: 'Mungkin aku akan pindah ke ' + nx.name + ' (' + nx.isl + ') nanti. Kalau tak melihatku di sini, cari di sana.', choices: [back(root), end()] }; } }
    ] }; }; return root();
  }
  function pikliTick(dt, P) {
    const f = PK.f; if (!f) return; PK.moveT += dt; const n = f.n;
    if (PK.moveT > 240 && hyp(P.x - n.pos.x, P.z - n.pos.z) > 70 && !f.talk) {   // berpindah ke pulau lain saat pemain jauh
      PK.moveT = 0; PK.ci = (PK.ci + 1) % PK.camps.length; const c = PK.camps[PK.ci]; n.pos.set(c.x, H(c.x, c.z), c.z); if (n.col) { n.col.x = c.x; n.col.z = c.z; } f.routine = PK.route(); f.idx = 0; f.wait = 1;
    }
    if (f.act === 'walk' && hyp(P.x - n.pos.x, P.z - n.pos.z) < 40) { /* berlari bila rute jauh sudah ditangani runFar */ }
  }

  /* ================= ZEUS & PENGHUNI LANGIT ================= */
  function buildZeusFolk() {
    const Z = W2.pos.zeus, Th = W2.pos.throne2; if (!Z) return;
    const zeus = folk({ id: 'zeus', name: 'ZEUS', role: 'Penguasa Langit', x: Th.x, z: Th.z + 1.5, scale: 1.7, speed: 1.2, noBody: false,
      look: { skin: 0xf0d0b0, hair: 0xffffff, hairStyle: 'long', shirt: 0xf4f0e0, pants: 0xe8e0c8, cape: 0xffd860, pads: 0xffd860, belt: 0xffd860, plate: true },
      gear: function (n) { const m = n.model, hd = m.head || m.group, gold = mat(0xffd860, { e: 0x6a4a08 });
        mesh('box', mat(0xffffff), 0.5, 0.45, 0.2, 0, -0.1, 0.3, hd); mesh('box', mat(0xf4f4f4), 0.4, 0.5, 0.15, 0, -0.35, 0.32, hd);   // jenggot
        for (let i = 0; i < 9; i++) { const a = -0.4 + i * 0.1 * 1.0; mesh('box', mat(0x6aa840), 0.12, 0.05, 0.05, Math.cos(a * 3) * 0.35, 0.33, Math.sin(a * 3) * 0.35, hd); }   // karangan daun
        mesh('box', glow(0xbfe0ff, 0.95), 0.1, 0.06, 0.04, -0.14, 0.05, 0.31, hd); mesh('box', glow(0xbfe0ff, 0.95), 0.1, 0.06, 0.04, 0.14, 0.05, 0.31, hd);
        const sw = new T.Group(); mesh('box', mat(0xfff6a8, { e: 0xc8a820 }), 0.12, 2.2, 0.05, 0, 1.05, 0, sw); for (let i = 0; i < 4; i++) mesh('box', glow(0xffe860, 0.9), 0.1, 0.5, 0.04, (i % 2 ? 0.12 : -0.12), 0.4 + i * 0.5, 0.01, sw).rotation.z = (i % 2 ? 0.5 : -0.5); mesh('box', gold, 0.5, 0.1, 0.12, 0, 0, 0, sw); mesh('box', gold, 0.1, 0.4, 0.1, 0, -0.22, 0, sw); mesh('sph', glow(0xffe860, 0.35), 0.5, 1.4, 0.5, 0, 1.0, 0, sw); sw.position.set(0, -0.85, 0.3); sw.rotation.x = Math.PI / 2 - 0.2; m.armR.add(sw); n.sword = sw;
        const ring = mesh('torus', glow(0xffe28a, 0.55), 0.9, 0.9, 0.9, 0, 1.2, 0, m.group); ring.rotation.x = Math.PI / 2; n.ring = ring; const ring2 = mesh('torus', glow(0xffe860, 0.4), 1.2, 1.2, 1.2, 0, 1.0, 0, m.group); ring2.rotation.set(1.2, 0, 0); n.ring2 = ring2; },
      routine: [], custom: function (f, dt) { const n = f.n; f.zt = (f.zt || 0) + dt; n.model.group.rotation.y = n.heading; if (n.ring) { n.ring.rotation.z += dt; n.ring2.rotation.z -= dt * 1.4; }
        n.model.armR.rotation.x = -0.6 + Math.sin(F.t * 1.2) * 0.04; f.act = 'idle';
        if (f.zt > 9) { f.zt = 0; f.special = 2.2; } if (f.special > 0) { f.special -= dt; n.model.armR.rotation.x = -2.6; n.model.armL.rotation.x = -1.1; const k = f.special; if (k < 1.6 && !f.struck) { f.struck = true; const s = n.pos; W2.strike(s.x + rr(-3, 3), s.y + 40, s.z + rr(-3, 3), s.x + 1.2, s.y + 4.6, s.z + 1.4); } if (f.special <= 0) f.struck = false; } },
      dialog: function () { return zeusDialog(); } });
    zeus.sit = true; zeus.d.sitY = 1.7; zeus.d.sitOk = true;
    function zeusDialog() {
      const root = function () { return { text: 'Aku sadar akan segala yang ada di bawah awan ini: napasmu, langkahmu, bahkan ragu di hatimu. Aku Zeus, dan di kerajaan ini aku mampu melakukan apa pun. Karena itu aku memilih untuk menahan diri.', choices: [
        { label: 'Apa maksudmu "mampu melakukan apa pun"?', run: function () { return { text: 'Petir mendengar perintahku, awan menjadi jalan, dan gerbang itu hanya terbuka pada yang kuizinkan. Tetapi kekuatan yang tidak ditahan hanyalah badai. Dunia ini butuh penjaga, bukan badai.', choices: [back(root), end()] }; } },
        { label: 'Tunjukkan kekuatanmu', run: function () { zeus.special = 2.2; zeus.zt = 0; return { text: 'Lihatlah. Satu denting dari pedangku, dan langit menjawab. Itu hanya sekejap dari apa yang bisa kulakukan.', choices: [back(root), end()] }; } },
        { label: 'Tentang dunia di bawah', run: function () { return { text: 'Ada seseorang di kedalaman, di bawah akar semua pulau. Ia tidak membenci langit, dan aku tidak membenci kedalaman. Namanya jarang kuucapkan, dan aku tidak akan menjelaskan lebih dari itu. Ada hal yang harus kau temukan sendiri.', choices: [back(root), end()] }; } },
        { label: 'Kunci Gerbangmu ada di gua kristal', run: function () { return { text: 'Benar. Aku menitipkannya pada gelap dan kristal, agar hanya yang gigih yang sampai. Kau telah melewati ujian itu bila kau berdiri di hadapanku.', choices: [back(root), end()] }; } }
      ] }; }; return root(); }
    // penghuni langit (makhluk dengan model sendiri)
    const sky = function (id, name, role, x, z, build, text, o) { const f = folk(Object.assign({ id: id, name: name, role: role, x: x, z: z, speed: 1.4, look: {}, noBody: true, float: 1.4, bob: 0.25, gear: function (n) { n.model.group.visible = false; }, routine: o && o.routine || [], dialog: function () { return { text: text, choices: [end('Sampai nanti')] }; } }, o)); f.custom = build(); scene.add(f.custom); return f; };
    const cloudBuild = function () { const g = new T.Group(); const m = new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x6a7a9a, flatShading: true }); [[0, 0, 0, 0.8], [0.7, -0.1, 0.1, 0.55], [-0.7, -0.1, 0, 0.6], [0.2, 0.55, 0, 0.5]].forEach(function (p) { mesh('ico', m, p[3], p[3] * 0.85, p[3], p[0], p[1] + 1, p[2], g); }); mesh('box', mat(0x2a3a5a), 0.08, 0.1, 0.05, -0.2, 1.1, 0.7, g); mesh('box', mat(0x2a3a5a), 0.08, 0.1, 0.05, 0.2, 1.1, 0.7, g); return g; };
    const windBuild = function () { const g = new T.Group(); mesh('octa', mat(0xcff8e8, { e: 0x4a9a88 }), 0.35, 0.55, 0.35, 0, 1, 0, g); const r1 = mesh('torus', glow(0xbfffe8, 0.5), 0.8, 0.8, 0.8, 0, 1, 0, g); r1.rotation.x = 1.2; g.userData.spin = r1; mesh('box', glow(0xe8fff8, 0.6), 0.9, 0.05, 0.35, 0.7, 1.2, 0, g).rotation.z = 0.5; mesh('box', glow(0xe8fff8, 0.6), 0.9, 0.05, 0.35, -0.7, 1.2, 0, g).rotation.z = -0.5; return g; };
    const eagleBuild = function () { const g = new T.Group(), gm = mat(0xd8b050, { e: 0x4a3a10 }), wm = mat(0xf0e8d0, { e: 0x2a2418 }); mesh('box', wm, 0.7, 0.8, 1.6, 0, 1.2, 0, g); mesh('sph', wm, 0.35, 0.35, 0.35, 0, 1.9, 0.7, g); mesh('cone', gm, 0.1, 0.35, 0.1, 0, 1.85, 1.15, g).rotation.x = Math.PI / 2; const wl = new T.Group(), wr = new T.Group(); wl.position.set(-0.35, 1.5, 0); wr.position.set(0.35, 1.5, 0); mesh('box', wm, 1.8, 0.06, 0.9, -0.9, 0, 0, wl); mesh('box', wm, 1.8, 0.06, 0.9, 0.9, 0, 0, wr); g.add(wl, wr); g.userData.wl = wl; g.userData.wr = wr; mesh('box', glow(0xffe860, 0.9), 0.1, 0.08, 0.04, -0.15, 2.0, 1.0, g); mesh('box', glow(0xffe860, 0.9), 0.1, 0.08, 0.04, 0.15, 2.0, 1.0, g); return g; };
    const voltBuild = function () { const g = new T.Group(); mesh('sph', glow(0xffe860, 0.9), 0.35, 0.35, 0.35, 0, 1, 0, g); mesh('octa', mat(0xfff6a8, { e: 0xc8a820 }), 0.22, 0.3, 0.22, 0, 1, 0, g); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; mesh('box', glow(0xffe860, 0.85), 0.05, 0.5, 0.05, Math.cos(a) * 0.4, 1 + Math.sin(a) * 0.4, 0, g).rotation.z = a + 1.57; } return g; };
    const flap = function (f) { const g = f.custom; if (g.userData.wl) { const a = Math.sin(F.t * 7) * 0.7; g.userData.wl.rotation.z = a; g.userData.wr.rotation.z = -a; } if (g.userData.spin) g.userData.spin.rotation.z += 0.05; };
    const R2 = function (cx, cz, pts) { return pts.map(function (p) { return { x: cx + p[0], z: cz + p[1], act: 'idle', dur: 4 }; }); };
    sky('sky_cloud', 'Nimbi', 'Roh Awan', Z.x - 14, -640, cloudBuild, 'Puff~ Aku Nimbi, roh awan. Kami mengantar hujan dan menyimpan rahasia di antara kabut. Zeus baik hati, asal kau tidak menginjak awan kecilku.', { routine: R2(Z.x - 14, -640, [[0, 0], [6, 4], [-4, 6], [2, -5]]), animate: function (f) { } });
    sky('sky_wind', 'Zephra', 'Peri Angin', Z.x + 12, -626, windBuild, 'Whoosh! Aku Zephra, angin yang berhenti sejenak untuk menyapa. Katanya di bawah dunia, angin pun tak berani berbisik. Aku penasaran apa yang ada di sana.', { speed: 2.2, routine: R2(Z.x + 12, -626, [[0, 0], [8, -4], [-6, 8], [4, 10]]), animate: flap });
    sky('sky_eagle', 'Aero', 'Elang Penjaga', Z.x - 9, -614, eagleBuild, 'Kree! Aku Aero, penjaga gerbang. Gerbang itu tidak terbuka tanpa kunci, dan aku mengawasi siapa pun yang mendekat. Namun kau tampak jujur.', { float: 0.2, bob: 0.1, routine: R2(Z.x - 9, -614, [[0, 0], [0, 6]]), animate: flap });
    sky('sky_volt', 'Volt', 'Pelayan Petir', Z.x + 6, -668, voltBuild, 'Zzzt! Aku Volt, pelayan Zeus. Aku mengisi petir setiap malam. Ssst, jangan sentuh aku, nanti rambutmu berdiri semua.', { speed: 2.6, float: 1.2, bob: 0.4, routine: R2(Z.x + 6, -668, [[0, 0], [5, 3], [-3, 6], [-6, -2]]), animate: flap });
  }

  /* ================= GERBANG, KUNCI, PRASASTI ================= */
  function buildTalkers() {
    const gp = W2.pos.zgate, kp = W2.pos.keySpot;
    talker({ id: 'zgate', name: 'Gerbang Zeus', role: 'Segel Petir', x: gp.x, z: gp.z + 5, r: 0.3, dialog: function () {
      const st = W2.gateStatus(), has = C.Inventory.count('zeusKey') > 0;
      if (st === 'open') return { text: 'Gerbang Zeus telah terbuka. Petir di segelnya telah mereda.', choices: [{ label: 'Masuk' }] };
      if (st === 'opening') return { text: 'Segel petir berderak, gerbang sedang terbuka...', choices: [{ label: 'Tunggu' }] };
      if (!has) return { text: 'Gerbang raksasa bertatah petir. Segel emasnya menyala dan tidak bergerak. Sebuah lubang kunci berbentuk petir terukir di tengahnya. Gerbang ini terkunci. Kuncinya tersimpan di Amethyst Cave.', choices: [{ label: 'Mundur' }] };
      return { text: 'Lubang kunci berbentuk petir berdenyut saat Kunci Gerbang Zeus mendekat.', choices: [{ label: 'Gunakan Kunci Gerbang Zeus', run: function () { W2.openGate(); return { text: 'Kunci berputar. Petir menyambar dari langit dan kedua daun gerbang mulai terbuka...', choices: [{ label: 'Mundur' }] }; } }, { label: 'Nanti' }] };
    } });
    talker({ id: 'zkey', name: 'Kristal Kunci', role: 'Pedestal Amethyst', x: kp.x, z: kp.z, r: 1.4, dialog: function () {
      if (W2.state.key || W2.state.gate) return { text: 'Pedestal kristal yang kini kosong. Sisa cahaya ungu berdenyut pelan.', choices: [{ label: 'Tutup' }] };
      return { text: 'Di atas pedestal kristal melayang sebuah kunci emas bertatah petir. Hawa dingin dan listrik halus menyelimutinya.', choices: [{ label: 'Ambil Kunci Gerbang Zeus', run: function () { if (W2.giveKey()) { if (W2.keyMesh) W2.keyMesh.visible = false; toast('Kunci Gerbang Zeus masuk ke inventory', 'good'); const v = J.VFX; if (v) v.flash('#e0c0ff', 0.3, 0.5); return { text: 'Kunci Gerbang Zeus kini ada di inventory-mu. Gerbang di Pulau Langit bisa dibuka dengannya.', choices: [{ label: 'Bagus' }] }; } return { text: 'Tidak ada apa-apa.', choices: [{ label: 'Tutup' }] }; } }, { label: 'Biarkan' }] };
    } });
    const ins = function (id, name, x, z, text) { talker({ id: id, name: name, role: 'Prasasti', x: x, z: z, r: 0.5, dialog: function () { return { text: text, choices: [{ label: 'Tutup' }] }; } }); };
    const VR = W2.volRuins, Ic = W2.pos.ice, A = W2.pos.amethyst, Z = W2.pos.zeus;
    if (VR) ins('ins_vol', 'Prasasti Hangus', VR.x + 4, VR.z + 6, 'Tulisan terbakar separuh: "...yang menjaga pintu di bawah akar tidak pernah tidur. Ia bukan penguasa langit maupun lautan. Nama itu telah dihapus dari prasasti, tinggal huruf awal: A.R.T.H..." Sisanya hangus.');
    if (Ic) ins('ins_ice', 'Ukiran Aula Beku', Ic.x + 24, Ic.z - 4, 'Ukiran di dinding aula: "Es mengingat apa yang dilupakan api. Di bawah dunia ada sunyi yang menunggu, dan penjaganya tidak pernah memilih pihak."');
    ins('ins_cave', 'Dinding Kristal Berukir', A.x, A.z + 4, 'Kristal memantulkan huruf samar: "Kunci disimpan di tempat yang tak dilihat mata yang tergesa. Cari lorong paling sempit di barat laut. Dan ingat, bahkan gerbang Zeus tunduk pada sesuatu yang lebih tua."');
    ins('ins_zeus', 'Mural Petir', Z.x - 5, Z.z - 4, 'Mural di balik singgasana: seorang raja bermahkota petir berdiri menatap sebuah pintu hitam di bawah awan. Di bawah lukisan, huruf yang dipahat tergores: "ARTH". Sisanya sengaja dikikis.');
    ins('ins_sky', 'Batu Kuno Pulau Langit', 440, -440, 'Batu tua beraksara: "Langit menyimpan petir, laut menyimpan arus, dan di bawah keduanya ada pintu yang hanya terbuka sekali. Jangan tanya siapa yang menutupnya."');
  }

  /* ================= KELELAWAR AMETHYST CAVE (monster) ================= */
  function buildBats() {
    const M = C.Monsters, MT = C.MONSTER_TYPES, base = MT.imp, I = W2.interiors.amethyst; if (!I) return;
    const lam = function (c, e) { return new T.MeshLambertMaterial({ color: c, emissive: e || 0, flatShading: true }); };
    function buildBat() {
      const g = new T.Group(), sk = lam(0x2a1a3a, 0x120a22), wm = lam(0x3a2a52, 0x1a0e30), eye = lam(0xff6aff, 0xff3aff);
      const body = new T.Mesh(new T.SphereGeometry(0.34, 7, 6), sk); body.position.y = 1; body.scale.set(1, 1.1, 1.3); g.add(body);
      const head = new T.Mesh(new T.SphereGeometry(0.22, 7, 6), sk); head.position.set(0, 1.28, 0.3); g.add(head);
      [-1, 1].forEach(function (s) { const ear = new T.Mesh(new T.ConeGeometry(0.07, 0.3, 4), sk); ear.position.set(s * 0.14, 1.5, 0.28); g.add(ear); const e = new T.Mesh(new T.BoxGeometry(0.07, 0.05, 0.03), eye); e.position.set(s * 0.09, 1.3, 0.5); g.add(e); });
      const fang = new T.Mesh(new T.ConeGeometry(0.03, 0.12, 4), lam(0xffffff)); fang.position.set(0, 1.15, 0.5); fang.rotation.x = Math.PI; g.add(fang);
      const mkWing = function (s) { const w = new T.Group(); w.position.set(s * 0.3, 1.1, 0); const mem = new T.Mesh(new T.BoxGeometry(1.3, 0.04, 0.8), wm); mem.position.set(s * 0.65, 0, -0.05); w.add(mem); const bone = new T.Mesh(new T.BoxGeometry(1.35, 0.05, 0.05), sk); bone.position.set(s * 0.67, 0.02, 0.28); w.add(bone); for (let i = 0; i < 3; i++) { const f = new T.Mesh(new T.BoxGeometry(0.04, 0.05, 0.7), sk); f.position.set(s * (0.35 + i * 0.4), 0.02, -0.05); w.add(f); } g.add(w); return w; };
      const wL = mkWing(-1), wR = mkWing(1);
      return { group: g, mats: [sk, wm, eye], parts: { body: body, wL: wL, wR: wR, head: head } };
    }
    const def = Object.assign({}, base, { id: 'bat', name: 'Kelelawar Amethyst', build: buildBat, hp: 120, dmg: 14, speed: 3.2, chaseSpeed: 5.4, detect: 15, range: 1.8, atkCd: 1.4, windup: 0.4, leash: 34, patrol: 9, radius: 0.6, hover: 2.0, labelY: 2.4, ranged: false, exp: 55, respawn: 40, weak: 'fire', resist: 'earth', loot: [{ id: 'core', chance: 0.9, min: 1, max: 2 }, { id: 'coralPearl', chance: 0.25, min: 1, max: 1 }], gold: [10, 22] });
    const sp = [[0, 26, 4], [-58, 10, 2], [56, 4, 3], [44, -48, 3], [0, -60, 2], [-70, -40, 1]]; let n = 0;
    sp.forEach(function (s) { for (let i = 0; i < s[2]; i++) { const x = I.def.cx + s[0] + rr(-6, 6), z = I.def.cz + s[1] + rr(-6, 6); if (!I.inside(x - I.def.cx, z - I.def.cz)) continue; M.reg({ kind: 'plain', def: def, x: x, z: z, poolKey: 'bat', setup: function (m) { m.biome = 'cave'; } }); n++; } });
    W2.batCount = n; W2.batDef = def;
    const oa = M.animate; M.animate = function (m, dt) { if (m.def && m.def.id === 'bat') { m.phase += dt * 14; const p = m.parts, a = Math.sin(m.phase) * (m.state === 'windup' ? 1.2 : 0.8); p.wL.rotation.z = a; p.wR.rotation.z = -a; p.body.position.y = 1 + Math.sin(m.phase * 0.5) * 0.05; return; } return oa.call(M, m, dt); };
  }

  /* ---------- siklus ---------- */
  function init() {
    if (!W2.ready) { setTimeout(init, 200); return; }
    const run = function (n, fn) { try { fn(); } catch (e) { (W2.errors = W2.errors || []).push(n + ': ' + e.message); console.warn('[NPCs3] ' + n, e); } };
    run('talkers', buildTalkers); run('ice', buildIceFolk); run('primitive', buildPrimitive); run('pikli', buildPikli); run('zeus', buildZeusFolk); run('bats', buildBats);
    // sinkronkan kunci ke inventory (bila status tersimpan menyatakan sudah diambil tapi belum dipakai)
    if (W2.state.key && !W2.state.gate && C.Inventory.count('zeusKey') < 1) C.Inventory.add('zeusKey', 1);
    if (W2.state.gate && C.Inventory.count('zeusKey') > 0) C.Inventory.items.zeusKey = 0;
    F.ready = true;
  }
  G.register({ name: 'folk', update: function (dt) { if (!F.ready) return; try { update(dt); pikliTick(dt, C.Player.pos); } catch (e) { if (!F.err) { F.err = 1; console.warn('[Folk]', e); } } } });
  setTimeout(init, 300);
})();
