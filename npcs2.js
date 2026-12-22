/* ==========================================================
   JKM: ELEMENTAL WORLD - V1.2.0  |  npcs2.js
   LIVING NPC SYSTEM
   - Jam dunia (1 hari = 12 menit) + jadwal per profesi
   - Aktivitas bertujuan: bekerja, duduk di bangku, ngobrol berpasangan,
     patroli, menjelajah, pulang ke rumah/tenda, beristirahat
   - Kepribadian (ramah, serius, santai, penasaran, pemalu, misterius)
   - Animasi mulus (idle, jalan, lari, duduk, bicara, menyapa, melihat sekitar,
     bekerja, siaga tempur, panik, bersorak) lewat pose blending
   - Pathfinding ringan: steering + penghindar rintangan/NPC/pemain,
     deteksi macet, jalur alternatif, tidak keluar pulau
   - Reaksi: pemain dekat/menyerang, monster muncul, boss kalah, quest selesai,
     elemen yang dipakai pemain
   - Profesi: Merchant, Blacksmith, Quest Giver, Guard, Villager, Adventurer,
     Healer + Nelayan/Penyelam/Penambang/Peneliti/Penjelajah
   - 20 NPC di 4 pulau; LOD: jauh = tidak diperbarui / disembunyikan
   ========================================================== */
'use strict';
(function () {
  const J = window.JKM;
  if (!J || typeof THREE === 'undefined') return;
  const T = THREE, TAU = Math.PI * 2;
  const L = {};
  J.Living = L;
  let C = null;   // konteks dari rpg.js
  L.bind = function (c) { C = c; };
  const clamp = J.util.clamp;
  const lerp = (a, b, k) => a + (b - a) * k;
  const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
  const gh = (x, z) => J.Game.heightAt(x, z);
  function rng(seed) { let s = seed >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  /* =====================================================
     JAM DUNIA
     ===================================================== */
  const DAY_SEC = 720;
  L.t = DAY_SEC * (8 / 24);                   // mulai pukul 08:00
  L.hour = function () { return (L.t / DAY_SEC * 24) % 24; };
  L.period = function () { const h = L.hour(); return h < 5 ? 'malam' : h < 11 ? 'pagi' : h < 15 ? 'siang' : h < 18.5 ? 'sore' : h < 21 ? 'senja' : 'malam'; };
  let clockEl = null, tintEl = null, clockAcc = 0;
  function initClock() {
    if (clockEl) return;
    const st = document.createElement('style');
    st.textContent = '#worldClock{position:fixed;top:calc(env(safe-area-inset-top,0px) + 3px);left:50%;transform:translateX(-50%);z-index:12;padding:1px 9px;font:700 10px/16px system-ui,sans-serif;color:#dff1ff;background:rgba(10,20,40,.45);border:1px solid rgba(160,200,255,.35);border-radius:9px;pointer-events:none}' +
      '#nightTint{position:fixed;inset:0;z-index:3;pointer-events:none;background:#0a1440;opacity:0;mix-blend-mode:multiply}' +
      '.nsay{display:none;margin-top:2px;padding:3px 7px;max-width:170px;font:600 11px/1.25 system-ui,sans-serif;color:#10202e;background:rgba(255,255,255,.92);border-radius:8px;white-space:normal;text-align:center}.nsay.on{display:block}' +
      'body.arena-on #worldClock{display:none}';
    document.head.appendChild(st);
    clockEl = document.createElement('div'); clockEl.id = 'worldClock'; document.body.appendChild(clockEl);
    tintEl = document.createElement('div'); tintEl.id = 'nightTint'; document.body.appendChild(tintEl);
  }
  function updClock() {
    const h = L.hour(), hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
    const icon = h >= 6 && h < 18 ? '☀' : '☾';
    clockEl.textContent = icon + ' ' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0') + ' · ' + L.period();
    const night = h >= 21 || h < 5 ? 1 : h >= 18 ? (h - 18) / 3 : h < 7 ? (7 - h) / 2 : 0;
    tintEl.style.opacity = (clamp(night, 0, 1) * 0.08).toFixed(2);
    clockEl.style.display = (C && C.Arena.active) ? 'none' : 'block';
    tintEl.style.display = (C && C.Arena.active) ? 'none' : 'block';
  }

  /* =====================================================
     MODEL: manusia prosedural dengan variasi
     ===================================================== */
  const SKINS = [0xf2cfa8, 0xe3b48a, 0xc88f64, 0x9a6a46, 0x70492f, 0xf6dcc4];
  const HAIRS = [0x2a1c12, 0x5a3a1a, 0x8a5a2a, 0xc8a050, 0xdddddd, 0x1a1a22, 0x7a2a1a, 0xe8d8a0];
  const texCache = {};
  function cv(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; return t; }
  function hex(c) { return '#' + c.toString(16).padStart(6, '0'); }
  function clothTex(kind, color) {
    const key = kind + color; if (texCache[key]) return texCache[key];
    const base = new T.Color(color), dk = base.clone().multiplyScalar(0.72), lt = base.clone().lerp(new T.Color(0xffffff), 0.25);
    const t = cv(32, 32, function (x, w, h) {
      x.fillStyle = '#' + base.getHexString(); x.fillRect(0, 0, w, h);
      if (kind === 'stripes') { x.fillStyle = '#' + dk.getHexString(); for (let i = 0; i < w; i += 8) x.fillRect(0, i, w, 3); }
      else if (kind === 'check') { x.fillStyle = '#' + dk.getHexString(); for (let i = 0; i < w; i += 8) { x.fillRect(i, 0, 3, h); x.fillRect(0, i, w, 3); } }
      else if (kind === 'weave') { x.fillStyle = '#' + dk.getHexString(); for (let i = 0; i < w; i += 4) for (let j = 0; j < h; j += 4) if (((i + j) / 4) % 2 === 0) x.fillRect(i, j, 4, 4); }
      else if (kind === 'patch') { x.fillStyle = '#' + lt.getHexString(); x.fillRect(5, 6, 9, 9); x.strokeStyle = '#' + dk.getHexString(); x.strokeRect(5, 6, 9, 9); x.fillStyle = '#' + dk.getHexString(); x.fillRect(20, 20, 8, 7); }
      else if (kind === 'scale') { x.strokeStyle = '#' + dk.getHexString(); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.beginPath(); x.arc(i * 8 + (j % 2) * 4, j * 8 + 4, 5, 0, Math.PI); x.stroke(); } }
      else if (kind === 'fur') { for (let i = 0; i < 70; i++) { x.fillStyle = Math.random() < 0.5 ? '#' + lt.getHexString() : '#' + dk.getHexString(); x.fillRect(Math.random() * w, Math.random() * h, 2, 3); } }
      else { for (let i = 0; i < 40; i++) { x.fillStyle = Math.random() < 0.5 ? '#' + lt.getHexString() : '#' + dk.getHexString(); x.globalAlpha = 0.35; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } x.globalAlpha = 1; }
    });
    texCache[key] = t; return t;
  }
  function lam(c, kind) { const m = new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }); if (kind) m.map = clothTex(kind, c); else m.color.setHex(c); return m; }
  function plain(c, em) { const m = new T.MeshLambertMaterial({ color: c, flatShading: true }); if (em) m.emissive = new T.Color(em); return m; }
  function faceTex(skin, r, look) {
    return cv(32, 32, function (x, w, h) {
      x.fillStyle = hex(skin); x.fillRect(0, 0, w, h);
      const eye = [0x3a2a1a, 0x2a5a8a, 0x2a7a4a, 0x6a3a8a, 0x1a1a1a][(r() * 5) | 0], brow = look.brow || 0x2a1c12;
      x.fillStyle = '#fff'; x.fillRect(7, 13, 6, 4); x.fillRect(19, 13, 6, 4);
      x.fillStyle = hex(eye); x.fillRect(9, 13, 3, 4); x.fillRect(21, 13, 3, 4);
      x.fillStyle = '#111'; x.fillRect(10, 14, 1, 2); x.fillRect(22, 14, 1, 2);
      x.fillStyle = hex(brow); const bt = (r() * 3) | 0; x.fillRect(6, 10 - (bt === 1 ? 1 : 0), 8, 2); x.fillRect(18, 10 - (bt === 1 ? 1 : 0), 8, 2); if (look.serious || bt === 2) { x.fillRect(12, 11, 2, 2); x.fillRect(18, 11, 2, 2); }
      x.fillStyle = 'rgba(255,120,120,.35)'; x.fillRect(5, 19, 4, 3); x.fillRect(23, 19, 4, 3);
      x.fillStyle = '#7a3a2a';
      const mood = look.mood || (r() < 0.6 ? 'smile' : 'flat');
      if (mood === 'smile') { x.fillRect(11, 22, 10, 1); x.fillRect(10, 21, 1, 1); x.fillRect(21, 21, 1, 1); }
      else if (mood === 'open') { x.fillRect(12, 22, 8, 3); x.fillStyle = '#c85a4a'; x.fillRect(13, 23, 6, 1); }
      else { x.fillRect(12, 23, 8, 1); }
      if (look.freckles) { x.fillStyle = 'rgba(120,70,40,.55)'; for (let i = 0; i < 7; i++) x.fillRect(6 + r() * 20, 17 + r() * 4, 1, 1); }
      if (look.scar) { x.fillStyle = 'rgba(150,60,60,.8)'; x.fillRect(22, 8, 1, 8); }
      if (look.stubble) { x.fillStyle = 'rgba(40,30,20,.3)'; x.fillRect(8, 22, 16, 6); }
    });
  }
  /* look: shirt,pants,hair,hairStyle,skin,pattern,hat,tool,... */
  L.build = function (look, id) {
    look = Object.assign({}, look || {});
    if (look.staff && !look.tool) look.tool = 'staff'; if (look.spear && !look.tool) look.tool = 'spear'; if (look.hammer && !look.tool) look.tool = 'hammer'; if (look.longHair && !look.hairStyle) look.hairStyle = 'long'; if (look.crown && !look.hat) look.hat = 'crown';
    const r = rng(hash(id || 'x'));
    const sh = look.h || (0.93 + r() * 0.14), sw = look.w || (0.94 + r() * 0.14);
    const skin = look.skin != null ? look.skin : SKINS[(r() * SKINS.length) | 0];
    const hairC = look.hair != null ? look.hair : HAIRS[(r() * HAIRS.length) | 0];
    const hairM = plain(hairC), skinM = plain(skin), dark = plain(0x15151a);
    const shirtM = lam(look.shirt || 0x6a6a8a, look.pattern), pantsM = lam(look.pants || 0x4a4036, look.pantsPattern || 'weave'), bootM = plain(look.boots || 0x2a1c14);
    const g = new T.Group(), root = new T.Group(); g.add(root);
    const bx = (w, h, d, m, x, y, z, p) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); (p || root).add(o); return o; };
    const grp = (x, y, z, p) => { const o = new T.Group(); o.position.set(x, y, z); (p || root).add(o); return o; };
    // kaki: paha + betis (lutut dapat menekuk)
    const mkLeg = (sx) => { const hip = grp(sx * 0.18, 0.8, 0); bx(0.29, 0.44, 0.31, pantsM, 0, -0.21, 0, hip); const knee = grp(0, -0.42, 0, hip); bx(0.28, 0.4, 0.3, pantsM, 0, -0.18, 0, knee); bx(0.3, 0.16, 0.4, bootM, 0, -0.36, 0.04, knee); return { hip: hip, knee: knee }; };
    const legL = mkLeg(-1), legR = mkLeg(1);
    const body = grp(0, 0, 0);
    const torso = bx(0.78, 0.92, 0.44, shirtM, 0, 1.18, 0, body);
    if (look.skirt) { bx(0.98, 0.5, 0.62, lam(look.skirtColor || look.shirt, look.pattern === 'check' ? 'check' : null), 0, 0.72, 0, body); }
    if (look.robe) { const rb = new T.Mesh(new T.ConeGeometry(0.72, 1.3, 8, 1, true), shirtM); rb.position.y = 0.75; rb.material.side = T.DoubleSide; body.add(rb); }
    // lengan: bahu + siku
    const mkArm = (sx) => { const sho = grp(sx * 0.52, 1.56, 0, body); bx(0.23, 0.4, 0.25, look.sleeve ? lam(look.sleeve) : shirtM, 0, -0.18, 0, sho); const elb = grp(0, -0.38, 0, sho); bx(0.2, 0.34, 0.22, skinM, 0, -0.15, 0, elb); bx(0.2, 0.15, 0.22, look.gloves ? plain(look.gloves) : skinM, 0, -0.35, 0, elb); return { sho: sho, elb: elb }; };
    const armL = mkArm(-1), armR = mkArm(1);
    // kepala
    const head = grp(0, 1.64, 0, body);
    const face = faceTex(skin, r, look);
    const fm = [skinM, skinM, skinM, skinM, new T.MeshLambertMaterial({ map: face }), skinM];
    const hd = new T.Mesh(new T.BoxGeometry(0.5, 0.5, 0.5), fm); hd.position.y = 0.26; head.add(hd);
    bx(0.08, 0.1, 0.08, skinM, 0, 0.22, 0.27, head);                 // hidung
    const hs = look.hairStyle || ['short', 'long', 'bun', 'spiky', 'ponytail', 'short'][(r() * 6) | 0];
    if (hs !== 'bald' && look.hat !== 'hood' && look.hat !== 'helmet') {
      bx(0.54, 0.16, 0.54, hairM, 0, 0.55, -0.01, head); bx(0.54, 0.34, 0.12, hairM, 0, 0.36, -0.22, head); bx(0.1, 0.22, 0.4, hairM, -0.26, 0.42, -0.03, head); bx(0.1, 0.22, 0.4, hairM, 0.26, 0.42, -0.03, head);
      if (hs === 'long') bx(0.56, 0.9, 0.12, hairM, 0, -0.05, -0.26, head);
      if (hs === 'bun') { const b = new T.Mesh(new T.SphereGeometry(0.16, 6, 5), hairM); b.position.set(0, 0.7, -0.08); head.add(b); }
      if (hs === 'spiky') for (let i = 0; i < 4; i++) { const c = new T.Mesh(new T.ConeGeometry(0.07, 0.24, 4), hairM); c.position.set(-0.18 + i * 0.12, 0.7, 0); head.add(c); }
      if (hs === 'ponytail') { const p = bx(0.14, 0.6, 0.14, hairM, 0, 0.15, -0.34, head); p.rotation.x = 0.25; }
    }
    if (look.beard) bx(0.44, 0.3, 0.14, plain(look.beardColor || 0xe8e8e8), 0, 0.08, 0.2, head);
    const hat = look.hat;
    if (hat === 'helmet') { bx(0.58, 0.3, 0.58, plain(0x8e949c), 0, 0.5, 0, head); bx(0.1, 0.32, 0.46, plain(0xc83a3a), 0, 0.76, -0.04, head); bx(0.6, 0.06, 0.6, plain(0x6a7078), 0, 0.36, 0, head); }
    if (hat === 'straw') { const br = new T.Mesh(new T.CylinderGeometry(0.66, 0.66, 0.05, 10), plain(0xd9b45a)); br.position.y = 0.6; head.add(br); const tp = new T.Mesh(new T.CylinderGeometry(0.3, 0.34, 0.26, 8), plain(0xd9b45a)); tp.position.y = 0.74; head.add(tp); }
    if (hat === 'wizard') { const c = new T.Mesh(new T.ConeGeometry(0.4, 0.85, 6), plain(0x6a4aa8)); c.position.y = 1.0; head.add(c); const br = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 0.05, 8), plain(0x6a4aa8)); br.position.y = 0.58; head.add(br); }
    if (hat === 'cap') { bx(0.56, 0.16, 0.56, plain(look.hatColor || 0x2a5a8a), 0, 0.58, 0, head); bx(0.5, 0.05, 0.3, plain(look.hatColor || 0x2a5a8a), 0, 0.52, 0.36, head); }
    if (hat === 'hood') { bx(0.62, 0.62, 0.6, plain(look.hatColor || 0x2a2438), 0, 0.3, -0.04, head); bx(0.44, 0.4, 0.06, plain(0x07070c), 0, 0.26, 0.27, head); }
    if (hat === 'fur') { bx(0.62, 0.22, 0.62, lam(0xf0f0f8, 'fur'), 0, 0.6, 0, head); bx(0.64, 0.12, 0.64, lam(0xf0f0f8, 'fur'), 0, 0.44, 0, head); }
    if (hat === 'miner') { bx(0.58, 0.2, 0.58, plain(0xe0b030), 0, 0.58, 0, head); const lp = bx(0.14, 0.12, 0.1, plain(0xfff2a0, 0xfff2a0), 0, 0.62, 0.32, head); lp.name = 'lamp'; }
    if (hat === 'bandana') bx(0.56, 0.12, 0.56, plain(look.hatColor || 0xc83a3a), 0, 0.5, 0, head);
    if (hat === 'crown') for (let i = 0; i < 5; i++) bx(0.08, 0.22, 0.08, plain(0xffd84a, 0x553300), -0.2 + i * 0.1, 0.72, 0, head);
    if (look.goggles) { bx(0.54, 0.12, 0.06, plain(0x3a3a4a), 0, 0.32, 0.27, head); bx(0.14, 0.12, 0.05, plain(0x7be7ff, 0x2a7a9a), -0.13, 0.32, 0.3, head); bx(0.14, 0.12, 0.05, plain(0x7be7ff, 0x2a7a9a), 0.13, 0.32, 0.3, head); }
    // pakaian & aksesori
    if (look.scarf) bx(0.86, 0.16, 0.54, lam(look.scarf, 'stripes'), 0, 1.66, 0, body);
    if (look.fur) { bx(0.9, 0.2, 0.56, lam(0xf0f0f8, 'fur'), 0, 1.62, 0, body); bx(0.26, 0.12, 0.28, lam(0xf0f0f8, 'fur'), -0.52, 1.18, 0, armL.sho); bx(0.26, 0.12, 0.28, lam(0xf0f0f8, 'fur'), 0.52, 1.18, 0, armR.sho); }
    if (look.apron) bx(0.62, 0.78, 0.05, plain(look.apron), 0, 1.0, 0.25, body);
    if (look.belt) bx(0.82, 0.1, 0.48, plain(look.belt), 0, 0.78, 0, body);
    if (look.pads) { bx(0.4, 0.2, 0.44, plain(look.pads), -0.54, 1.66, 0, body); bx(0.4, 0.2, 0.44, plain(look.pads), 0.54, 1.66, 0, body); }
    if (look.plate) bx(0.7, 0.6, 0.1, plain(look.plate, 0x111118), 0, 1.3, 0.26, body);
    if (look.cape) { const cp = bx(0.74, 1.15, 0.07, plain(look.cape), 0, 1.0, -0.28, body); cp.name = 'cape'; }
    if (look.backpack) bx(0.55, 0.7, 0.35, plain(0x7a4a22), 0, 1.22, -0.38, body);
    if (look.orbs) { const ob = new T.Mesh(new T.OctahedronGeometry(0.12), new T.MeshBasicMaterial({ color: look.orbs })); ob.position.set(0.75, 2.1, 0); g.add(ob); g.userData.orb = ob; }
    // alat di tangan kanan / kiri
    const hand = (arm, y) => { const h = grp(0, y || -0.42, 0.04, arm.elb); return h; };
    let tool = null, toolL = null;
    const tl = look.tool;
    const wood = plain(0x6b4a2f), steel = plain(0xcfd6dc);
    if (tl) {
      tool = hand(armR);
      if (tl === 'hammer') { bx(0.07, 1.0, 0.07, wood, 0, 0.3, 0.1, tool).rotation.x = 0.3; bx(0.42, 0.28, 0.28, plain(0x8e949c), 0, 0.82, 0.26, tool); }
      if (tl === 'pickaxe') { bx(0.07, 1.2, 0.07, wood, 0, 0.35, 0.08, tool); bx(0.9, 0.09, 0.09, steel, 0, 0.95, 0.08, tool); }
      if (tl === 'rod') { const rd = bx(0.04, 2.3, 0.04, wood, 0, 0.9, 0.2, tool); rd.rotation.x = -1.0; const ln = bx(0.01, 1.8, 0.01, plain(0xffffff), 0, -0.1, 1.7, tool); ln.name = 'line'; }
      if (tl === 'spear') { bx(0.05, 2.6, 0.05, wood, 0.05, 0.4, 0.1, tool); const c = new T.Mesh(new T.ConeGeometry(0.1, 0.4, 5), steel); c.position.set(0.05, 1.85, 0.1); tool.add(c); }
      if (tl === 'sword') { bx(0.08, 1.1, 0.16, steel, 0, 0.55, 0.1, tool); bx(0.4, 0.08, 0.1, plain(0xb08a3a), 0, 0.02, 0.1, tool); }
      if (tl === 'staff') { bx(0.06, 2.4, 0.06, wood, 0, 0.5, 0.1, tool); const o = new T.Mesh(new T.IcosahedronGeometry(0.14, 0), new T.MeshBasicMaterial({ color: look.orbs || 0x7be7ff })); o.position.set(0, 1.75, 0.1); tool.add(o); }
      if (tl === 'lantern') { bx(0.16, 0.22, 0.16, plain(0xffd070, 0xffa030), 0, -0.1, 0.1, tool); bx(0.02, 0.2, 0.02, wood, 0, 0.1, 0.1, tool); }
      if (tl === 'broom') { bx(0.05, 1.5, 0.05, wood, 0, 0.3, 0.1, tool); bx(0.3, 0.3, 0.2, plain(0xc8a050), 0, -0.5, 0.1, tool); }
      if (tl === 'pen') { bx(0.04, 0.3, 0.04, wood, 0, 0.1, 0.1, tool); }
    }
    if (look.book) { toolL = hand(armL); bx(0.3, 0.05, 0.4, plain(0x8a3a2a), 0, 0.05, 0.2, toolL); bx(0.26, 0.03, 0.34, plain(0xf4ecd4), 0, 0.09, 0.2, toolL); }
    if (look.shield) { toolL = hand(armL); bx(0.08, 0.7, 0.6, plain(look.shield), 0.18, 0, 0.1, toolL); }
    if (look.basket) { toolL = hand(armL); bx(0.42, 0.26, 0.34, plain(0xb88a4a), 0, 0, 0.12, toolL); }
    g.scale.set(sw, sh, sw);
    return { group: g, root: root, body: body, head: head, armL: armL.sho, armR: armR.sho, elbL: armL.elb, elbR: armR.elb, legL: legL.hip, legR: legR.hip, kneeL: legL.knee, kneeR: legR.knee, tool: tool, toolL: toolL, hasTool: !!tl, cape: root.getObjectByName('cape') };
  };

  /* =====================================================
     POSE & ANIMASI (blending halus)
     ===================================================== */
  const POSE0 = { hipL: 0, hipR: 0, kneeL: 0, kneeR: 0, shL: 0, shR: 0, shLz: 0, shRz: 0, elL: 0, elR: 0, lean: 0, hy: 0, hp: 0, sit: 0, bob: 0, twist: 0, drop: 0.42 };
  function poseFor(n, t, dt) {
    const S = n.L, p = Object.assign({}, POSE0), a = S.anim, sp = S.v, ph = S.walkPh;
    // ayunan jalan sesuai kecepatan
    const sw = Math.sin(ph) * clamp(sp / 2.2, 0, 1) * (sp > 3 ? 0.95 : 0.6);
    if (sp > 0.15) { p.hipL = sw; p.hipR = -sw; p.kneeL = Math.max(0, -Math.sin(ph)) * 0.8 * clamp(sp / 2, 0, 1.2); p.kneeR = Math.max(0, Math.sin(ph)) * 0.8 * clamp(sp / 2, 0, 1.2); p.shL = -sw * 0.8; p.shR = sw * 0.8; p.bob = Math.abs(Math.sin(ph)) * 0.05 * clamp(sp / 2, 0, 1.5); p.lean = clamp(sp / 8, 0, 0.35); p.elL = 0.3; p.elR = 0.3; }
    else { p.shL = Math.sin(t * 1.4 + n.phase) * 0.04; p.shR = Math.sin(t * 1.4 + n.phase + 1) * 0.04; p.bob = Math.sin(t * 2 + n.phase) * 0.012; }
    // arah pandang
    p.hy = S.lookYaw; p.hp = S.lookPitch;
    if (a === 'idle' && sp < 0.15) { S.scan -= dt; if (S.scan <= 0) { S.scan = 2 + Math.random() * 4; S.scanYaw = (Math.random() - 0.5) * 1.3; S.scanPit = (Math.random() - 0.5) * 0.25; } S.lookYaw = lerp(S.lookYaw, S.watch ? S.watchYaw : S.scanYaw, clamp(dt * 3, 0, 1)); S.lookPitch = lerp(S.lookPitch, S.scanPit, clamp(dt * 3, 0, 1)); p.hy = S.lookYaw; p.hp = S.lookPitch; }
    else if (S.watch) { S.lookYaw = lerp(S.lookYaw, S.watchYaw, clamp(dt * 5, 0, 1)); p.hy = S.lookYaw; S.lookPitch = lerp(S.lookPitch, 0, dt * 3); p.hp = S.lookPitch; }
    else { S.lookYaw = lerp(S.lookYaw, 0, clamp(dt * 3, 0, 1)); S.lookPitch = lerp(S.lookPitch, 0, clamp(dt * 3, 0, 1)); p.hy = S.lookYaw; p.hp = S.lookPitch; }
    const w = S.animT;
    switch (a) {
      case 'sit': p.sit = 1; p.shL = -0.5; p.shR = -0.5; p.elL = 0.9; p.elR = 0.9; p.hipL = -1.5; p.hipR = -1.5; p.kneeL = 1.4; p.kneeR = 1.4; p.bob = 0; p.lean = 0.05; break;
      case 'talk': p.shR = -0.9 + Math.sin(w * 5) * 0.45; p.elR = 0.9 + Math.sin(w * 5 + 1) * 0.4; p.shL = -0.4 + Math.sin(w * 3.7 + 1) * 0.3; p.elL = 0.7; p.hp = Math.sin(w * 4) * 0.08; p.hy = S.lookYaw + Math.sin(w * 1.5) * 0.08; p.lean = 0.04; break;
      case 'greet': p.shR = -2.5 + Math.sin(w * 9) * 0.15; p.shRz = 0.25; p.elR = 0.5 + Math.sin(w * 9) * 0.5; p.hp = -0.1; break;
      case 'hammer': p.shR = -1.1 + Math.sin(w * 7) * 0.9; p.elR = 1.0 + Math.sin(w * 7) * 0.5; p.shL = -0.7; p.elL = 1.0; p.lean = 0.12; p.hp = 0.25; break;
      case 'mine': { const s = Math.sin(w * 4.5); p.shR = -2.0 + s * 1.4; p.shL = -2.0 + s * 1.4; p.elR = 0.4; p.elL = 0.4; p.lean = 0.1 + Math.max(0, s) * 0.2; p.hp = 0.2; break; }
      case 'fish': p.shR = -0.95 + Math.sin(w * 0.8) * 0.06; p.elR = 0.8; p.shL = -0.5; p.elL = 0.9; p.hp = 0.15 + Math.sin(w * 0.6) * 0.05; break;
      case 'farm': { const s = Math.sin(w * 2.4); p.lean = 0.55 + s * 0.12; p.shR = -0.5 + s * 0.6; p.shL = -0.5 + s * 0.6; p.elR = 0.5; p.elL = 0.5; p.hp = 0.2; p.hipL = 0.15; p.hipR = -0.15; break; }
      case 'write': p.shR = -0.9 + Math.sin(w * 6) * 0.08; p.elR = 1.2; p.shL = -0.9; p.elL = 1.1; p.hp = 0.5; p.lean = 0.06; break;
      case 'sweep': { const s = Math.sin(w * 3); p.shR = -0.8 + s * 0.35; p.shL = -0.7 + s * 0.35; p.elR = 0.6; p.elL = 0.6; p.lean = 0.2; p.hy = s * 0.2; p.hp = 0.3; break; }
      case 'trade': { const s = Math.sin(w * 1.6); p.shL = -0.5 + s * 0.2; p.elL = 0.8; p.shR = -0.3; p.shRz = 0.6 + s * 0.2; p.elR = 0.5; break; }
      case 'pray': p.shL = -1.2; p.shR = -1.2; p.elL = 1.6; p.elR = 1.6; p.hp = 0.35; p.bob = Math.sin(w * 1.2) * 0.02; break;
      case 'look': p.shR = -1.9; p.elR = 1.9; p.hp = -0.05; break;
      case 'watch': p.shR = -0.1; p.elR = 0.1; p.shL = 0.0; p.hp = 0; break;
      case 'cheer': { const s = Math.abs(Math.sin(w * 6)); p.shL = -2.7; p.shR = -2.7; p.shLz = -0.3; p.shRz = 0.3; p.elL = 0.3; p.elR = 0.3; p.bob = s * 0.18; p.hp = -0.2; break; }
      case 'panic': p.shL = -2.4 + Math.sin(w * 14) * 0.5; p.shR = -2.4 - Math.sin(w * 14) * 0.5; p.elL = 0.6; p.elR = 0.6; p.lean = 0.25; break;
      case 'alert': p.shR = -1.35; p.elR = 0.4; p.shL = -0.5; p.elL = 1.0; p.lean = 0.14; p.hipL += 0.2; p.hipR -= 0.2; p.hp = -0.05; break;
      case 'flinch': p.lean = -0.18; p.shL = -1.2; p.shR = -1.2; p.elL = 1.3; p.elR = 1.3; break;
      case 'rest': p.sit = 1; p.drop = 0.74; p.shL = -0.4; p.shR = -0.4; p.elL = 0.9; p.elR = 0.9; p.hipL = -1.5; p.hipR = -1.5; p.kneeL = 1.4; p.kneeR = 1.4; p.hp = 0.35; p.lean = 0.12; p.bob = Math.sin(t * 1.1 + n.phase) * 0.01; break;
      case 'think': p.shR = -1.5; p.elR = 2.0; p.hp = 0.2; break;
    }
    if (S.cooldownTool) { }
    return p;
  }
  function applyPose(n, p, dt, instant) {
    const S = n.L, M = n.model, k = instant ? 1 : clamp(dt * 9, 0, 1), c = S.pose;
    for (const key in p) c[key] = lerp(c[key] == null ? p[key] : c[key], p[key], key === 'sit' || key === 'drop' ? clamp(dt * 5, 0, 1) : k);
    M.legL.rotation.x = c.hipL; M.legR.rotation.x = c.hipR; M.kneeL.rotation.x = c.kneeL; M.kneeR.rotation.x = c.kneeR;
    M.armL.rotation.x = c.shL; M.armR.rotation.x = c.shR; M.armL.rotation.z = c.shLz; M.armR.rotation.z = c.shRz; M.elbL.rotation.x = -c.elL; M.elbR.rotation.x = -c.elR;
    M.body.rotation.x = c.lean; M.body.rotation.y = c.twist * 0; M.head.rotation.y = c.hy; M.head.rotation.x = c.hp - c.lean * 0.6;
    M.root.position.y = -c.sit * c.drop + c.bob;
    M.body.position.z = c.sit * 0.04;
    if (M.cape) M.cape.rotation.x = 0.1 + clamp(S.v / 6, 0, 0.5);
    if (M.group.userData.orb) { const o = M.group.userData.orb; o.position.y = 2.1 + Math.sin(L.t * 2 + n.phase) * 0.12; o.rotation.y += dt * 2; }
  }

  /* =====================================================
     PROPS & DATA NPC
     ===================================================== */
  const props = { benches: [], list: [] };
  function addProp(mesh, x, z, rad) { if (Math.hypot(x, z) > 300) { const q = C.findFreeSpot(x, z, 1.6); x = q.x; z = q.z; } mesh.position.set(x, gh(x, z), z); J.Game.scene.add(mesh); props.list.push(mesh); if (rad) J.Game.colliders.push({ x: x, z: z, r: rad, prop: true }); return { x: x, z: z }; }
  function addBench(x, z, face) {
    const g = new T.Group(), wood = plain(0x7a5230), dk = plain(0x4a3220);
    const seat = new T.Mesh(new T.BoxGeometry(1.7, 0.1, 0.5), wood); seat.position.y = 0.45; g.add(seat);
    const back = new T.Mesh(new T.BoxGeometry(1.7, 0.4, 0.08), wood); back.position.set(0, 0.7, -0.24); g.add(back);
    for (const sx of [-0.7, 0.7]) { const lg = new T.Mesh(new T.BoxGeometry(0.1, 0.45, 0.45), dk); lg.position.set(sx, 0.22, 0); g.add(lg); }
    g.rotation.y = face; const q = addProp(g, x, z, 0);
    props.benches.push({ x: q.x, z: q.z, face: face, y: gh(q.x, q.z), occ: null });
  }
  function addAnvil(x, z) { const g = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(0.7, 0.5, 0.5), plain(0x5a4a3a)); b.position.y = 0.25; g.add(b); const t = new T.Mesh(new T.BoxGeometry(1.0, 0.25, 0.4), plain(0x3a3e46)); t.position.y = 0.62; g.add(t); const glow = new T.Mesh(new T.BoxGeometry(0.5, 0.04, 0.2), new T.MeshBasicMaterial({ color: 0xff7a2a })); glow.position.y = 0.76; g.add(glow); addProp(g, x, z, 0.8); }
  function addFarm(x, z) { const g = new T.Group(); const soil = new T.Mesh(new T.BoxGeometry(6, 0.12, 4), plain(0x5a3c24)); soil.position.y = 0.06; g.add(soil); for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const c = new T.Mesh(new T.ConeGeometry(0.16, 0.5, 5), plain(0x59b04a)); c.position.set(-2.3 + j * 0.95, 0.35, -1.4 + i * 0.95); g.add(c); } addProp(g, x, z, 0); }
  function addFire(x, z, col) { const g = new T.Group(); for (let i = 0; i < 5; i++) { const lg = new T.Mesh(new T.BoxGeometry(0.1, 0.7, 0.1), plain(0x5a3a22)); lg.position.set(Math.cos(i * 1.26) * 0.25, 0.3, Math.sin(i * 1.26) * 0.25); lg.rotation.z = Math.cos(i * 1.26) * 0.4; lg.rotation.x = -Math.sin(i * 1.26) * 0.4; g.add(lg); } const f = new T.Mesh(new T.ConeGeometry(0.28, 0.8, 6), new T.MeshBasicMaterial({ color: col || 0xff9a3a })); f.position.y = 0.55; f.name = 'flame'; g.add(f); addProp(g, x, z, 0.7); props.fire = props.fire || []; props.fire.push(f); }
  function addRock(x, z) { const g = new T.Group(); const r = new T.Mesh(new T.DodecahedronGeometry(1.3, 0), plain(0x6a5a56)); r.position.y = 1.0; g.add(r); for (let i = 0; i < 3; i++) { const o = new T.Mesh(new T.OctahedronGeometry(0.22), new T.MeshBasicMaterial({ color: 0xffa040 })); o.position.set(Math.cos(i * 2.1) * 1.0, 1.0 + i * 0.2, Math.sin(i * 2.1) * 1.0); g.add(o); } addProp(g, x, z, 1.4); }
  function addGear(x, z) { const g = new T.Group(); for (let i = 0; i < 3; i++) { const l = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 1.6, 4), plain(0x6a6a72)); l.position.set(Math.cos(i * 2.1) * 0.5, 0.8, Math.sin(i * 2.1) * 0.5); l.rotation.z = Math.cos(i * 2.1) * 0.3; l.rotation.x = -Math.sin(i * 2.1) * 0.3; g.add(l); } const o = new T.Mesh(new T.IcosahedronGeometry(0.28, 0), new T.MeshBasicMaterial({ color: 0xff8a3a })); o.position.y = 1.7; g.add(o); addProp(g, x, z, 0.6); }
  function addDock(x, z, ang) { const g = new T.Group(); const p = new T.Mesh(new T.BoxGeometry(1.8, 0.14, 5), plain(0x8a6a42)); p.position.set(0, 0, 0); g.add(p); g.rotation.y = ang; addProp(g, x, z, 0); }

  function blockedAtRaw(x, z, rad) { for (const c of J.Game.colliders) { if (c.npc) continue; if (Math.hypot(x - c.x, z - c.z) < c.r + rad) return c; } return null; }
  /* titik penting tiap pulau */
  function shorePoint(isl, ang) {
    const base = isl.baseHeight || 0;
    for (let r = isl.radius * 0.8; r > 20; r -= 2) { const x = isl.x + Math.cos(ang) * r, z = isl.z + Math.sin(ang) * r; if (gh(x, z) - base > 1.2) return { x: x, z: z, r: r }; }
    return { x: isl.x + Math.cos(ang) * 40, z: isl.z + Math.sin(ang) * 40, r: 40 };
  }
  function ring(cx, cz, r, n, a0) { const o = []; for (let i = 0; i < n; i++) { const a = (a0 || 0) + i / n * TAU; o.push({ x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r }); } return o; }

  const P = {};   // pembangun def per pulau
  /* ----- jadwal per profesi: jam → aktivitas ----- */
  const SCH = {
    villager: function (h) { return h < 5 ? 'rest' : h < 7 ? 'wander' : h < 12 ? 'work' : h < 13 ? 'social' : h < 17 ? 'work' : h < 19 ? 'sit' : h < 21 ? 'wander' : 'rest'; },
    merchant: function (h) { return h < 6 ? 'rest' : h < 7 ? 'wander' : h < 12 ? 'work' : h < 13 ? 'sit' : h < 18 ? 'work' : h < 19.5 ? 'social' : h < 21 ? 'sit' : 'rest'; },
    blacksmith: function (h) { return h < 6 ? 'rest' : h < 12 ? 'work' : h < 13 ? 'sit' : h < 18 ? 'work' : h < 19.5 ? 'social' : h < 21 ? 'sit' : 'rest'; },
    healer: function (h) { return h < 6 ? 'rest' : h < 7 ? 'wander' : h < 12 ? 'work' : h < 13 ? 'social' : h < 18 ? 'work' : h < 20 ? 'sit' : 'rest'; },
    quest: function (h) { return h < 6 ? 'rest' : h < 9 ? 'wander' : h < 12 ? 'work' : h < 13 ? 'social' : h < 17 ? 'work' : h < 20 ? 'sit' : 'rest'; },
    guardDay: function (h) { return h < 5 ? 'rest' : h < 18 ? 'patrol' : h < 20 ? 'sit' : 'rest'; },
    guardNight: function (h) { return h >= 19 || h < 5 ? 'patrol' : h < 8 ? 'rest' : h < 17 ? 'sit' : 'wander'; },
    adventurer: function (h) { return h < 6 ? 'rest' : h < 10 ? 'explore' : h < 12 ? 'sit' : h < 17 ? 'explore' : h < 19 ? 'social' : h < 21 ? 'sit' : 'rest'; },
    fisher: function (h) { return h < 5 ? 'rest' : h < 12 ? 'work' : h < 13 ? 'sit' : h < 18 ? 'work' : h < 20 ? 'social' : 'rest'; },
    mystic: function (h) { return h >= 19 || h < 5 ? 'wander' : 'work'; }
  };

  /* dialog: baris obrolan unik per NPC */
  function island(id) { return J.Config.islands.find(function (i) { return i.id === id; }); }
  function minionInfo(isl) {
    const o = []; const TY = J.Minions && J.Minions.TYPES; if (!TY) return '';
    for (const k in TY) if (TY[k].island === isl) o.push(TY[k].name + ' (lemah: ' + ({ fire: 'Api', water: 'Air', earth: 'Tanah', wind: 'Angin', lightning: 'Petir', ice: 'Es' }[TY[k].weak] || '—') + ')');
    return o.join(', ');
  }
  function bossInfo(isl) { const d = J.Bosses && J.Bosses.DEFS && J.Bosses.DEFS[isl]; return d ? d.title : 'penguasa pulau ini'; }

  function buildDefs() {
    const defs = [];
    const spawnOf = function (id) { return C.pickSpawn(island(id)); };
    /* ================= PULAU AWAL (desa) ================= */
    // bangku & properti
    addBench(5, 12.6, Math.PI); addBench(-5, 12.6, Math.PI); addBench(-6, -7.5, 0); addBench(10, -8.5, 0.4);
    addAnvil(18, -5); addFarm(-8, -26); addFire(2.5, 16, 0xff9a3a);
    const HOME = { gorm: { x: 16, z: -8.2 }, elna: { x: -16, z: -8.2 }, tobi: { x: -23, z: 4.8 }, rik: { x: 23, z: 4.8 }, elder: { x: 16.5, z: 17.8 }, mira: { x: -16, z: 17.8 }, bram: { x: -29.3, z: -6.9 }, dago: { x: -31.1, z: 8.65 }, orin: { x: 29.7, z: -13.96 }, lyra: { x: 8.5, z: -28.9 }, myst: { x: -26.5, z: -26.5 } }; /* V2.0.0: rumah pribadi baru di village20.js (titik = depan pintu) */
    const social = { x: 0, z: 14 };
    const patrolV = [{ x: 10, z: 4 }, { x: 10, z: -12 }, { x: 0, z: -18 }, { x: -10, z: -12 }, { x: -10, z: 12 }, { x: 0, z: 18 }, { x: 10, z: 12 }];
    const patrolV2 = patrolV.slice().reverse();
    defs.push(
      { id: 'elder', prof: 'quest', pers: 'wise', sched: 'quest', home: HOME.elder, work: { x: 9, z: 6, type: 'think', face: Math.PI }, social: social, friend: 'mira', wanderR: 6,
        talk: ['Desa ini tua, Nak. Tapi selalu ada yang baru dipelajari.', 'Elemen itu seperti napas. Jangan paksa, selaraskan.', 'Setiap boss di pulau jauh menjaga Inti. Hati-hati.'],
        chat: ['Mira, kau rajin sekali hari ini.', 'Hm, angin membawa kabar.'], greet: ['Selamat datang, Pahlawan Elemen.'] },
      { id: 'mira', prof: 'villager', pers: 'friendly', sched: 'villager', home: HOME.mira, work: { x: 5, z: -9, type: 'sweep', face: 0 }, social: social, friend: 'elder', wanderR: 8,
        talk: ['Aku suka menyapu di sini; jalannya selalu penuh daun.', 'Roti Pak Dago enak, tapi aku lebih suka masak sendiri.', 'Kalau sore, sumur itu tempat paling tenang.'],
        chat: ['Tetua, cuacanya bagus ya.', 'Iya, anak-anak desa senang.'], greet: ['Hai! Mau mampir?', 'Halo, semangat ya!'] },
      { id: 'bram', prof: 'guard', pers: 'serious', sched: 'guardDay', home: HOME.bram, work: { x: -9, z: 7, type: 'watch', face: 0.5 }, patrol: patrolV, social: { x: -9, z: 9 }, wanderR: 4, talk: ['Jaga jarak dari monster yang sedang mengejar.', 'Gerbang desa aman selama aku berjaga.', 'Tatap musuh, jangan tatap ketakutan.'], greet: ['Tetap waspada.', 'Siap, Pahlawan.'], chat: [] },
      { id: 'dago', prof: 'merchant', pers: 'friendly', sched: 'merchant', home: HOME.dago, work: { x: -8, z: -9, type: 'trade', face: 0 }, social: social, friend: 'gorm', wanderR: 5, talk: ['Ramuan terbaik, harga tetangga!', 'Bawa loot, bawa untung.', 'Monster slime? Lootnya laku keras.'], greet: ['Selamat datang! Lihat-lihat dulu!', 'Hei, langganan!', 'Ramuan segar hari ini!'], chat: ['Gorm, palumu berisik tapi merdu.', 'Hahaha, pelangganmu ramai!'] },
      { id: 'orin', prof: 'adventurer', pers: 'curious', sched: 'adventurer', home: HOME.orin, work: { x: 12, z: -6, type: 'write', face: 0 }, explore: ring(0, 0, 38, 8, 0.4), social: social, wanderR: 10, talk: ['Aku mencatat semua yang kulihat, termasuk kamu.', 'Ada pulau-pulau lain di balik kabut.', 'Peta di tombol PETA itu hasil kerjaku.'], greet: ['Oh! Subjek penelitian!', 'Catatan baru: kamu datang!'], chat: ['Menurutku kristal itu hidup.', 'Kau terlalu banyak berkhayal.'] },
      { id: 'lyra', prof: 'quest', pers: 'proud', sched: 'quest', home: HOME.lyra, work: { x: 0, z: -14, type: 'watch', face: 0 }, social: social, wanderR: 3, talk: ['Arena menguji tekad, bukan hanya kekuatan.', 'Champion belum pernah kalah oleh pemula.'], greet: ['Sudah siap bertarung?'], chat: [] },
      { id: 'gorm', prof: 'blacksmith', pers: 'gruff', sched: 'blacksmith', home: HOME.gorm, work: { x: 16.7, z: -5.6, type: 'hammer', face: Math.atan2(1.3, 0.6) }, social: social, friend: 'dago', wanderR: 4, name: 'Gorm Si Pandai Besi', role: 'Pandai Besi', look: { shirt: 0x6a3a2a, pants: 0x2a2a30, pattern: 'patch', apron: 0x3a2a1a, tool: 'hammer', hairStyle: 'bald', beard: true, beardColor: 0x3a2a1a, skin: 0xc88f64, h: 1.04, w: 1.12, gloves: 0x3a2a1a, scarf: null, belt: 0x2a1a10, stubble: true },
        talk: ['Besi yang baik butuh api yang sabar.', 'Senjatamu tumpul? Serahkan padaku.', 'Pedang bagus tak berguna di tangan yang ragu.'], greet: ['Hmph. Mau senjata dipertajam?'], chat: ['Dago, jangan ganggu kerjaku!', 'Haha, aku cuma lewat!'] },
      { id: 'elna', prof: 'healer', pers: 'gentle', sched: 'healer', home: HOME.elna, work: { x: -14, z: -5, type: 'pray', face: 0 }, social: social, wanderR: 5, name: 'Suster Elna', role: 'Tabib', look: { shirt: 0xf4f0e0, pants: 0xdfe8e0, pattern: 'weave', robe: true, scarf: 0x6ac28a, hairStyle: 'long', hair: 0xc8a050, h: 0.98, w: 0.96, basket: true, freckles: true, mood: 'smile' },
        talk: ['Luka kecil jangan dibiarkan, ya.', 'Ramuan herbal itu dari kebun Tobi.', 'Elemen api cepat melukai; air menenangkan.'], greet: ['Kamu terlihat lelah. Duduklah.'], chat: ['Tobi, bayam hari ini segar.', 'Terima kasih, Suster!'] },
      { id: 'tobi', prof: 'villager', pers: 'relaxed', sched: 'villager', home: HOME.tobi, work: { x: -8, z: -24.5, type: 'farm', face: 0 }, social: social, friend: 'elna', wanderR: 6, name: 'Paman Tobi', role: 'Petani', look: { shirt: 0x8aa860, pants: 0x6a5a3a, pattern: 'check', hat: 'straw', hairStyle: 'short', tool: 'broom', skin: 0xc88f64, w: 1.05, h: 0.97, freckles: true }, talk: ['Tanah desa ini subur, kecuali di dekat monster.', 'Panen pagi lebih manis.', 'Santai saja, Nak, dunia tidak lari.'], greet: ['Pagi! Kebun lagi bagus nih.'], chat: ['Suster, bayamnya matang.', 'Wah, bagus sekali!'] },
      { id: 'rik', prof: 'guard', pers: 'serious', sched: 'guardNight', home: HOME.rik, work: { x: 10, z: 14.5, type: 'watch', face: Math.PI }, patrol: patrolV2, social: { x: 10, z: 16 }, wanderR: 4, name: 'Rik Penjaga Malam', role: 'Penjaga', look: { shirt: 0x2a3a5a, pants: 0x20242e, hat: 'helmet', tool: 'spear', shield: 0x4a5a7a, plate: 0x6a7a9a, pads: 0x6a7a9a, cape: 0x2a3a5a, mood: 'flat', serious: true, scar: true },
        talk: ['Malam hari monster lebih berani.', 'Lampu desa tetap menyala selama aku berjaga.', 'Tidurlah. Aku di sini.'], greet: ['Malam yang tenang. Semoga begitu.'], chat: [] },
      { id: 'myst', prof: 'mystic', pers: 'mysterious', sched: 'mystic', home: HOME.myst, work: { x: -26, z: -18, type: 'watch', face: 0.8 }, wander: { x: 0, z: 12 }, wanderR: 8, name: 'Sosok Berjubah', role: '???', look: { shirt: 0x2a2438, pants: 0x1c1a28, hat: 'hood', robe: true, tool: 'staff', orbs: 0xc88aff, cape: 0x1a1428, mood: 'flat', skin: 0x9a8aa0 }, talk: ['Inti bukan sekadar batu. Ia ingatan.', '...dua menjadi satu, satu menjadi badai.', 'Arena melihat siapa dirimu. Pulau hanya melihat langkahmu.'], greet: ['...kau akhirnya datang.'], chat: [] }
    );
    // dialog bersyarat Fusion/Arena
    defs.find(d => d.id === 'myst').mystic = true;
    /* ================= PULAU KARANG ================= */
    {
      const sp = spawnOf('reef'), isl = island('reef'), cx = sp.x, cz = sp.z, base = 0;
      const sh = shorePoint(isl, Math.PI * 1.5 - 0.3), sh2 = shorePoint(isl, Math.PI * 1.5 + 0.3);
      addFire(cx + 5, cz - 2, 0xffa23a); addBench(cx + 8, cz, Math.PI / 2); addBench(cx + 2, cz + 7, Math.PI);
      const soc = { x: cx + 5, z: cz + 2 };
      const waypts = [sh, { x: (sh.x + sh2.x) / 2 + 4, z: (sh.z + sh2.z) / 2 }, sh2, { x: cx - 6, z: cz - 12 }, { x: cx - 8, z: cz }];
      defs.push(
        { id: 'sandi', island: 'reef', prof: 'fisher', pers: 'relaxed', sched: 'fisher', home: { x: cx + 9, z: cz + 4 }, work: { x: sh.x, z: sh.z, type: 'fish', face: Math.atan2(sh.x - isl.x, sh.z - isl.z) }, social: soc, friend: 'nara', wanderR: 5, name: 'Sandi Sang Nelayan', role: 'Nelayan', look: { shirt: 0x3a7aa8, pants: 0x6a5a3a, pattern: 'stripes', hat: 'cap', hatColor: 0xc8a040, tool: 'rod', skin: 0xc88f64, freckles: true, hairStyle: 'short', w: 1.04 }, talk: ['Ikan hari ini malas, tapi aku lebih malas.', 'Di bawah karang itu, ada naga laut yang tidur.', 'Penguasa pulau ini: ' + bossInfo('reef') + '.'], greet: ['Sst, jangan ganggu umpanku... eh, halo.'], chat: ['Nara, dapat apa di dasar?', 'Kerang! Dan sedikit kabar buruk.'] },
        { id: 'nara', island: 'reef', prof: 'adventurer', pers: 'curious', sched: 'adventurer', home: { x: cx + 7, z: cz + 6 }, work: { x: sh2.x, z: sh2.z, type: 'look', face: Math.atan2(sh2.x - isl.x, sh2.z - isl.z) }, explore: waypts, social: soc, friend: 'sandi', wanderR: 8, name: 'Nara Si Penyelam', role: 'Penyelam', look: { shirt: 0x1f5a7a, pants: 0x14323f, pattern: 'scale', goggles: true, hairStyle: 'ponytail', hair: 0x1a1a22, tool: 'lantern', skin: 0xe3b48a, h: 0.98 }, talk: ['Anak buah boss di sini: ' + minionInfo('reef') + '.', 'Air memadamkan api, tapi petir menyambar air.', 'Aku menyelam tiap pagi; arusnya suka berubah.'], greet: ['Air sedang tenang. Bagus.'], chat: ['Sandi, kail kosong lagi?', 'Hush!'] },
        { id: 'dika', island: 'reef', prof: 'guard', pers: 'serious', sched: 'guardDay', home: { x: cx + 6, z: cz - 6 }, work: { x: cx - 4, z: cz - 6, type: 'watch', face: Math.PI }, patrol: waypts, social: soc, wanderR: 6, name: 'Dika Penjaga Pantai', role: 'Penjaga Pantai', look: { shirt: 0x3a8aa0, pants: 0x20444f, hat: 'helmet', tool: 'spear', pads: 0x6a9ab0, mood: 'flat', serious: true, w: 1.06 }, talk: ['Pantai ini kujaga dari Coral Beast.', 'Jangan berenang jauh; arus menyeret.', 'Elite dan Guardian lebih berbahaya. Hindari lingkaran merah.'], greet: ['Pantai aman. Tetap di jalur.'], chat: [] }
      );
    }
    /* ================= PULAU SALJU ================= */
    {
      const sp = spawnOf('snow'), cx = sp.x, cz = sp.z, isl = island('snow');
      addFire(cx + 4, cz - 3, 0xff9a3a); addBench(cx + 8, cz - 3, Math.PI / 2); addBench(cx + 1, cz + 6, Math.PI);
      const soc = { x: cx + 4, z: cz + 0 };
      defs.push(
        { id: 'hilda', island: 'snow', prof: 'adventurer', pers: 'curious', sched: 'adventurer', home: { x: cx + 9, z: cz + 3 }, work: { x: cx - 8, z: cz - 6, type: 'look', face: -0.8 }, explore: ring(cx, cz, 28, 7, 0.7), social: soc, friend: 'pip', wanderR: 8, name: 'Hilda Si Penjelajah', role: 'Penjelajah Salju', look: { shirt: 0xb0482a, pants: 0x3a3f58, pattern: 'check', fur: true, hat: 'fur', tool: 'staff', orbs: 0x9fe8ff, hairStyle: 'long', hair: 0x7a2a1a, skin: 0xf6dcc4, backpack: true }, talk: ['Dingin ini memperlambat semua, termasuk musuh.', 'Anak buah boss: ' + minionInfo('snow') + '.', 'Boss pulau ini: ' + bossInfo('snow') + '.'], greet: ['Wah, ada yang tahan dingin juga!'], chat: ['Pip, hangatkan tanganmu!', 'Cerita lagi soal serigala itu!'] },
        { id: 'pip', island: 'snow', prof: 'villager', pers: 'friendly', sched: 'villager', home: { x: cx + 7, z: cz + 6 }, work: { x: cx + 4, z: cz - 6, type: 'sweep', face: 0 }, social: soc, friend: 'hilda', wanderR: 6, name: 'Pip Warga Salju', role: 'Warga', look: { shirt: 0x5a8ad0, pants: 0x3a3a50, pattern: 'stripes', fur: true, hat: 'fur', hairStyle: 'short', skin: 0xf2cfa8, h: 0.9, w: 0.92, freckles: true, tool: 'broom', mood: 'open' }, talk: ['Api unggun itu kesayanganku!', 'Aku pernah melihat serigala es sebesar rumah.', 'Salju lembut kalau tidak ada monster.'], greet: ['Halo halo! Dingin ya?'], chat: ['Hilda, kisahmu seru.', 'Hehe, tentu!'] },
        { id: 'ivar', island: 'snow', prof: 'guard', pers: 'serious', sched: 'guardDay', home: { x: cx + 6, z: cz - 7 }, work: { x: cx - 3, z: cz - 9, type: 'watch', face: 3.0 }, patrol: ring(cx, cz, 14, 6, 0.2), social: soc, wanderR: 6, name: 'Ivar Penjaga Gletser', role: 'Penjaga', look: { shirt: 0x4a6a8a, pants: 0x2a3a50, fur: true, hat: 'helmet', tool: 'spear', shield: 0x9ab8d0, pads: 0xc0d8ea, plate: 0x8aa8c0, mood: 'flat', serious: true, w: 1.1, h: 1.05, beard: true, beardColor: 0xdddddd }, talk: ['Frost Wolf berburu berkelompok.', 'Es lemah pada api. Ingat itu.', 'Kabut turun cepat. Tetap dekat api.'], greet: ['Salju bersih, hati waspada.'], chat: [] }
      );
    }
    /* ================= PULAU VULKANIK ================= */
    {
      const sp = spawnOf('volcano'), cx = sp.x, cz = sp.z;
      addRock(cx - 9, cz - 4); addGear(cx + 8, cz - 5); addFire(cx + 3, cz + 4, 0xff6a2a); addBench(cx + 7, cz + 4, Math.PI / 2);
      const soc = { x: cx + 3, z: cz + 7 };
      defs.push(
        { id: 'brokk', island: 'volcano', prof: 'villager', pers: 'gruff', sched: 'fisher', home: { x: cx - 6, z: cz + 6 }, work: { x: cx - 7.2, z: cz - 2.6, type: 'mine', face: Math.atan2(-1.8, -1.4) }, social: soc, friend: 'zeph', wanderR: 5, name: 'Brokk Si Penambang', role: 'Penambang', look: { shirt: 0x7a4a2a, pants: 0x3a3028, pattern: 'patch', hat: 'miner', tool: 'pickaxe', hairStyle: 'bald', beard: true, beardColor: 0x2a1a10, skin: 0x9a6a46, w: 1.14, h: 1.02, gloves: 0x2a1a10 }, talk: ['Bijih lava hangat sampai pagi.', 'Anak buah boss: ' + minionInfo('volcano') + '.', 'Retakan itu menyala kalau gunung marah.'], greet: ['Awas debu, Nak!'], chat: ['Zeph, batu apa lagi?', 'Hm, panasnya tak wajar.'] },
        { id: 'zeph', island: 'volcano', prof: 'adventurer', pers: 'curious', sched: 'adventurer', home: { x: cx + 6, z: cz + 8 }, work: { x: cx + 7.2, z: cz - 3, type: 'write', face: 0.4 }, explore: ring(cx, cz, 20, 6, 1.0), social: soc, friend: 'brokk', wanderR: 7, name: 'Zeph Sang Peneliti', role: 'Peneliti', look: { shirt: 0xd8d0c0, pants: 0x3a3a48, pattern: 'weave', goggles: true, hairStyle: 'spiky', hair: 0xe8d8a0, book: true, tool: 'pen', skin: 0xf2cfa8, h: 1.06, w: 0.92 }, talk: ['Magma bereaksi pada air dengan cara menarik.', 'Boss gunung: ' + bossInfo('volcano') + '.', 'Alatku mengukur panas tanah; angkanya naik.'], greet: ['Sebentar, aku mencatat... oh, halo.'], chat: ['Brokk, ini sampel baru.', 'Taruh saja di situ.'] },
        { id: 'kael', island: 'volcano', prof: 'guard', pers: 'serious', sched: 'guardDay', home: { x: cx - 4, z: cz + 8 }, work: { x: cx, z: cz - 9, type: 'watch', face: 3.14 }, patrol: ring(cx, cz, 15, 6, 0.5), social: soc, wanderR: 6, name: 'Kael Penjaga Magma', role: 'Penjaga Gunung', look: { shirt: 0x8a2a1a, pants: 0x2a1a18, hat: 'helmet', tool: 'sword', shield: 0x5a3a30, plate: 0x7a3a2a, pads: 0x7a3a2a, cape: 0x8a2a1a, mood: 'flat', serious: true, skin: 0x9a6a46, w: 1.1 }, talk: ['Hindari tanah merah menyala.', 'Magma Beast menyerbu tanpa peringatan.', 'Air memadamkan, tapi uapnya melukai.'], greet: ['Jaga langkahmu di sini.'], chat: [] }
      );
    }
    // titik di pulau lain divalidasi (tidak di air / dalam pohon)
    const fixPt = function (p, isl) { if (!p) return p; const base = isl.baseHeight || 0, h = gh(p.x, p.z); const okk = h - base > 1.0 && Math.hypot(p.x - isl.x, p.z - isl.z) < isl.radius * 0.8 && !blockedAtRaw(p.x, p.z, 0.8); if (okk) return p; const q = C.findFreeSpot(p.x, p.z, 1.6); p.x = q.x; p.z = q.z; return p; };
    defs.forEach(function (d) { if (!d.island) return; const isl = island(d.island); ['home', 'work', 'social', 'wander'].forEach(function (k) { if (d[k]) fixPt(d[k], isl); }); ['patrol', 'explore'].forEach(function (k) { if (d[k]) d[k].forEach(function (p) { fixPt(p, isl); }); }); });
    // lengkapi default
    defs.forEach(function (d) { d.walkR = d.walkR || (d.prof === 'adventurer' ? 60 : 28); });
    return defs;
  }

  /* =====================================================
     GRID RINTANGAN + PATHFINDING RINGAN
     ===================================================== */
  const grid = { cell: 8, map: new Map(), n: -1 };
  function buildGrid() {
    grid.map.clear(); const cs = grid.cell; let n = 0;
    for (const c of J.Game.colliders) { if (c.npc) continue; const k = Math.floor(c.x / cs) + ',' + Math.floor(c.z / cs); let a = grid.map.get(k); if (!a) { a = []; grid.map.set(k, a); } a.push(c); n++; }
    grid.n = J.Game.colliders.length;
  }
  function nearby(x, z, out) {
    out.length = 0; const cs = grid.cell, cx = Math.floor(x / cs), cz = Math.floor(z / cs);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = grid.map.get((cx + i) + ',' + (cz + j)); if (a) for (const c of a) out.push(c); }
    return out;
  }
  const tmp = [];
  function blockedAt(x, z, rad, skip) {
    nearby(x, z, tmp);
    for (const c of tmp) { if (Math.hypot(x - c.x, z - c.z) < c.r + rad) return c; }
    return null;
  }
  function walkable(n, x, z) {
    const isl = n.L.isl, base = isl.baseHeight || 0, h = gh(x, z);
    if (!(h - base > 0.9) || !Number.isFinite(h)) return false;
    if (Math.hypot(x - isl.x, z - isl.z) > isl.radius * 0.86) return false;
    const hm = n.L.home; if (Math.hypot(x - hm.x, z - hm.z) > n.def.walkR + 20) return false;
    return !blockedAt(x, z, 0.45);
  }

  /* gerak satu langkah menuju tujuan; kembalikan jarak tersisa */
  function steer(n, tx, tz, speed, dt) {
    const S = n.L, dx = tx - n.pos.x, dz = tz - n.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.001) return 0;
    let ux = dx / d, uz = dz / d;
    // detour sementara
    if (S.detour && S.detour.t > 0) { S.detour.t -= dt; ux = S.detour.x; uz = S.detour.z; }
    // hindari NPC lain & pemain (gaya tolak halus)
    let ax = 0, az = 0;
    for (const o of C.NPCs.list) { if (o === n) continue; const ox = n.pos.x - o.pos.x, oz = n.pos.z - o.pos.z, od = Math.hypot(ox, oz); if (od < 1.5 && od > 0.001) { const f = (1.5 - od) / 1.5; ax += ox / od * f * 1.3; az += oz / od * f * 1.3; } }
    const pp = C.Player.pos, px = n.pos.x - pp.x, pz = n.pos.z - pp.z, pd = Math.hypot(px, pz);
    if (pd < 2.4 && !S.talking && pd > 0.001) { const f = (2.4 - pd) / 2.4; ax += px / pd * f * 1.6; az += pz / pd * f * 1.6; }
    ux += ax; uz += az; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
    // coba arah: lurus, lalu ±35°, ±70°, ±110°
    const step = speed * dt, look = Math.max(step * 2, 0.9);
    const base = Math.atan2(ux, uz);
    let chosen = null;
    const offs = S.side > 0 ? [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9] : [0, -0.6, 0.6, -1.2, 1.2, -1.9, 1.9];
    for (const o of offs) {
      const a = base + o, sx = Math.sin(a), sz = Math.cos(a);
      if (walkable(n, n.pos.x + sx * look, n.pos.z + sz * look) && walkable(n, n.pos.x + sx * step, n.pos.z + sz * step)) { chosen = { x: sx, z: sz, o: o }; break; }
    }
    if (!chosen) { S.blocked += dt; return d; }
    if (chosen.o !== 0) S.side = chosen.o > 0 ? 1 : -1;
    S.blocked = 0;
    n.pos.x += chosen.x * step; n.pos.z += chosen.z * step;
    S.heading = base + (chosen.o || 0) * 0.6;
    S.moveDir = Math.atan2(chosen.x, chosen.z);
    return Math.hypot(tx - n.pos.x, tz - n.pos.z);
  }

  /* =====================================================
     SISTEM TUGAS (task) & KEPUTUSAN
     ===================================================== */
  function setAnim(n, a) { const S = n.L; if (S.anim !== a) { S.anim = a; S.animT = 0; } }
  function say(n, text, dur) {
    const el = n.sayEl; if (!el) return;
    const S = n.L; if (J.Game.time < S.sayCd) return;
    el.textContent = text; el.classList.add('on'); S.sayT = dur || 3.2; S.sayCd = J.Game.time + 4;
  }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function task(n, k) { n.L.task = k; n.L.stuckT = 0; n.L.stuckRef = { x: n.pos.x, z: n.pos.z, t: L.t }; n.L.detour = null; n.L.blocked = 0; }
  const wp = (n, x, z) => ({ x: x, z: z });
  function homeSpot(n) { return n.L.home; }

  function resolveAct(n, act) {
    const d = n.def, S = n.L;
    switch (act) {
      case 'work': { const w = d.work; if (!w) return { kind: 'wander', x: S.home.x, z: S.home.z, r: d.wanderR }; return { kind: 'go', x: w.x, z: w.z, then: w.type, face: w.face, dur: 20 + Math.random() * 25, act: 'work' }; }
      case 'rest': { const h = d.home; return { kind: 'go', x: h.x, z: h.z, then: 'rest', face: S.faceHome || 0, dur: 40 + Math.random() * 30, act: 'rest' }; }
      case 'sit': { const b = props.benches.filter(function (b) { return !b.occ && Math.hypot(b.x - S.home.x, b.z - S.home.z) < 40; }).sort(function (a, c) { return Math.hypot(a.x - n.pos.x, a.z - n.pos.z) - Math.hypot(c.x - n.pos.x, c.z - n.pos.z); })[0]; if (!b) return { kind: 'go', x: S.home.x, z: S.home.z, then: 'rest', face: 0, dur: 30, act: 'sit' }; b.occ = n; S.bench = b; return { kind: 'go', x: b.x + Math.sin(b.face) * 0.0, z: b.z + Math.cos(b.face) * 0.0, then: 'sit', face: b.face, dur: 30 + Math.random() * 30, act: 'sit', bench: b, snap: true }; }
      case 'social': { const s = d.social || S.home; const fr = d.friend && C.NPCs.byId(d.friend); if (fr && fr.L && fr.L.isl === S.isl && Math.hypot(fr.pos.x - s.x, fr.pos.z - s.z) < 60 && !fr.L.partner && !n.L.partner) { S.partner = fr; fr.L.partner = n; if (!fr.L.mode && !fr.L.talking) fr.L.task = null; fr.L.forced = { kind: 'go', x: s.x + 1.7, z: s.z, then: 'chat', face: Math.atan2(-1, 0), dur: 24, act: 'social', partner: n }; return { kind: 'go', x: s.x - 0.0, z: s.z, then: 'chat', face: Math.atan2(1, 0), dur: 24, act: 'social', partner: fr }; } return { kind: 'go', x: s.x + (Math.random() - 0.5) * 3, z: s.z + (Math.random() - 0.5) * 3, then: 'idle', face: Math.random() * TAU, dur: 15 + Math.random() * 10, act: 'social' }; }
      case 'patrol': { const pl = d.patrol; if (!pl) return resolveAct(n, 'wander'); S.pi = ((S.pi == null ? Math.floor(Math.random() * pl.length) : S.pi) + 1) % pl.length; const q = pl[S.pi]; return { kind: 'go', x: q.x, z: q.z, then: 'watchpause', face: null, dur: 2 + Math.random() * 3, act: 'patrol', speed: 1.5 }; }
      case 'explore': { const pl = d.explore || ring(S.home.x, S.home.z, 20, 6); const q = pl[(Math.random() * pl.length) | 0]; return { kind: 'go', x: q.x + (Math.random() - 0.5) * 4, z: q.z + (Math.random() - 0.5) * 4, then: pick(['look', 'write', 'idle']), face: null, dur: 4 + Math.random() * 6, act: 'explore', speed: 1.7 }; }
      default: { const c = d.wander || d.work || S.home; const r = d.wanderR || 6, a = Math.random() * TAU, rr = 2 + Math.random() * r; return { kind: 'go', x: c.x + Math.cos(a) * rr, z: c.z + Math.sin(a) * rr, then: 'idle', face: null, dur: 4 + Math.random() * 6, act: 'wander', speed: 1.15 }; }
    }
  }
  function think(n) {
    const S = n.L, h = L.hour();
    S.partner && S.partner.L && (S.partner.L.partner === n) && 0;
    if (S.bench) { S.bench.occ = null; S.bench = null; }
    if (S.partner) { if (S.partner.L.partner === n) S.partner.L.partner = null; S.partner = null; }
    let tk = S.forced; S.forced = null;
    if (!tk) {
      const act = SCHED_OF(n, h); S.blockAct = act;
      let a = act;
      // variasi: sebagian waktu 'work' diselingi jalan-jalan atau ngobrol
      if (act === 'work' && Math.random() < 0.28) a = (n.def.friend && Math.random() < 0.5) ? 'social' : 'wander';
      if (act === 'patrol' && Math.random() < 0.15) a = 'sit';
      tk = resolveAct(n, a);
    }
    tk.t0 = L.t; tk.state = 'go'; task(n, tk);
  }
  const SCHED_OF = (n, h) => SCH[n.def.sched](h);

  function wakeAt(n) {   // pindahkan NPC ke posisi jadwal saat player jauh (tak terlihat)
    const S = n.L, act = SCHED_OF(n, L.hour()), tk = resolveAct(n, act);
    if (tk.x != null && walkable(n, tk.x, tk.z)) { n.pos.x = tk.x; n.pos.z = tk.z; n.pos.y = gh(n.pos.x, n.pos.z); }
    S.task = null; S.partner = null; S.forced = null; if (S.bench) { S.bench.occ = null; S.bench = null; }
  }

  /* =====================================================
     UPDATE satu NPC
     ===================================================== */
  function updateNPC(n, dt, dist) {
    const S = n.L, M = n.model, pp = C.Player.pos;
    S.animT += dt; S.walkPh += dt * (3 + S.v * 2.2);
    if (S.sayT > 0) { S.sayT -= dt; if (S.sayT <= 0) n.sayEl.classList.remove('on'); }
    // === override: percakapan dengan pemain ===
    if (S.talking) {
      S.v = lerp(S.v, 0, clamp(dt * 8, 0, 1));
      const ang = Math.atan2(pp.x - n.pos.x, pp.z - n.pos.z); S.heading = ang; S.lookYaw = 0;
      setAnim(n, 'talk'); S.watch = false;
      return;
    }
    // === override: mode reaksi ===
    if (S.mode) {
      S.modeT -= dt;
      if (S.mode === 'panic') {
        const th = S.threat; if (th) { const away = Math.atan2(n.pos.x - th.x, n.pos.z - th.z); const hm = S.home, tx = hm.x, tz = hm.z; const dh = steer(n, (Math.hypot(tx - n.pos.x, tz - n.pos.z) > 3) ? tx : n.pos.x + Math.sin(away) * 3, (Math.hypot(tx - n.pos.x, tz - n.pos.z) > 3) ? tz : n.pos.z + Math.cos(away) * 3, 4.2, dt); S.v = lerp(S.v, 4.2, clamp(dt * 6, 0, 1)); S.heading = S.moveDir != null ? S.moveDir : S.heading; setAnim(n, 'panic'); }
      } else if (S.mode === 'alert') {
        const th = S.threat; setAnim(n, 'alert'); S.v = lerp(S.v, 0, clamp(dt * 6, 0, 1));
        if (th) { const ang = Math.atan2(th.x - n.pos.x, th.z - n.pos.z); S.heading = ang; const dd = Math.hypot(th.x - n.pos.x, th.z - n.pos.z); if (dd > 9 && Math.hypot(n.pos.x - S.home.x, n.pos.z - S.home.z) < n.def.walkR + 4) { steer(n, th.x, th.z, 2.4, dt); S.v = lerp(S.v, 2.4, clamp(dt * 5, 0, 1)); } }
      } else if (S.mode === 'cheer') { setAnim(n, 'cheer'); S.v = lerp(S.v, 0, clamp(dt * 8, 0, 1)); const ang = Math.atan2(pp.x - n.pos.x, pp.z - n.pos.z); S.heading = ang; }
      else if (S.mode === 'flinch') { setAnim(n, 'flinch'); S.v = lerp(S.v, 0, clamp(dt * 8, 0, 1)); }
      if (S.modeT <= 0) { S.mode = null; S.threat = null; S.task = null; S.postMode = 1; }
      return;
    }
    // === tugas ===
    let tk = S.task;
    if (!tk) { think(n); tk = S.task; if (!tk) return; }
    // jadwal berubah → akhiri tugas panjang
    S.chk -= dt; if (S.chk <= 0) { S.chk = 6; const act = SCHED_OF(n, L.hour()); if (act !== S.blockAct && tk.state === 'do' && !(tk.act === 'social' && tk.partner)) { S.task = null; S.blockAct = act; return; } }
    if (tk.state === 'go') {
      const speed = tk.speed || (tk.act === 'patrol' ? 1.5 : 1.6);
      const run = tk.run ? 3.4 : speed;
      const dleft = steer(n, tk.x, tk.z, S.v > 0.05 || true ? Math.max(0.01, S.v) : 0, dt);   // v diperhalus di bawah
      const want = dleft > (tk.snap ? 0.25 : 0.6) ? run : 0;
      const slow = clamp(dleft / 1.6, 0.25, 1);
      S.v = lerp(S.v, want * (dleft < 1.6 ? slow : 1), clamp(dt * 4, 0, 1));
      if (S.moveDir != null && S.v > 0.12) S.heading = S.moveDir;
      setAnim(n, S.v > 2.6 ? 'idle' : 'idle');
      // macet?
      S.stuckT += dt;
      if (S.stuckT > 1.4) { const mv = Math.hypot(n.pos.x - S.stuckRef.x, n.pos.z - S.stuckRef.z); S.stuckRef = { x: n.pos.x, z: n.pos.z }; S.stuckT = 0; if (mv < 0.25 && dleft > 1.0) { S.stuckN = (S.stuckN || 0) + 1; const a = S.heading + (S.stuckN % 2 ? 1.3 : -1.3); S.detour = { x: Math.sin(a), z: Math.cos(a), t: 1.2 }; if (S.stuckN >= 4) { S.stuckN = 0; S.task = null; S.cool = 3; if (dist > 45 && !S.visible) wakeAt(n); } } else if (mv > 0.6) S.stuckN = 0; }
      if (S.blocked > 1.0) { S.blocked = 0; S.task = null; S.cool = 2; }
      if (dleft <= (tk.snap ? 0.3 : 0.7) && S.v < 0.5) {
        tk.state = 'do'; tk.tDo = 0; S.v = 0;
        if (tk.snap && tk.bench) { n.pos.x = tk.bench.x; n.pos.z = tk.bench.z; }
      }
    } else if (tk.state === 'do') {
      tk.tDo += dt; S.v = lerp(S.v, 0, clamp(dt * 8, 0, 1));
      const then = tk.then;
      if (tk.face != null && then !== 'watchpause') S.heading = lerpAng(S.heading, tk.face, clamp(dt * 4, 0, 1));
      if (then === 'chat') {
        const pa = tk.partner; if (pa && pa.pos) { S.heading = lerpAng(S.heading, Math.atan2(pa.pos.x - n.pos.x, pa.pos.z - n.pos.z), clamp(dt * 5, 0, 1)); const near = Math.hypot(pa.pos.x - n.pos.x, pa.pos.z - n.pos.z) < 3.2; S.chatSw = (S.chatSw || 0) - dt; if (near) { if (S.chatSw <= 0) { S.chatSw = 3 + Math.random() * 2; S.talkTurn = !S.talkTurn; } const myTurn = (n.def.id < pa.def.id) === S.talkTurn; setAnim(n, myTurn ? 'talk' : 'idle'); if (myTurn && S.sayT <= 0 && n.def.chat && n.def.chat.length && Math.random() < dt * 0.4 && dist < 22) say(n, pick(n.def.chat), 3.4); } else if (tk.tDo > 12) S.task = null; } else S.task = null;
      } else if (then === 'sit') { setAnim(n, 'sit'); }
      else if (then === 'rest') { setAnim(n, tk.act === 'rest' ? 'rest' : 'sit'); }
      else if (then === 'watchpause') { setAnim(n, 'idle'); S.watch = false; }
      else if (then === 'idle') setAnim(n, 'idle');
      else if (then === 'think') setAnim(n, 'think');
      else if (then === 'watch') { setAnim(n, 'watch'); S.watch = false; if (Math.random() < dt * 0.15) { S.scan = 0; } }
      else setAnim(n, then);
      // pandangan ke pemain jika dekat (kecuali bekerja keras)
      S.watch = false;
      if (tk.tDo > tk.dur && !(then === 'chat' && tk.partner && tk.tDo < 14)) { S.task = null; S.cool = 0.4; }
      if (S.cool > 0) { S.cool -= dt; }
    }
    // sapaan & tatapan pemain (semua keadaan non-mode)
    if (dist < 9 && S.v < 0.6 && !S.mode) {
      const ang = Math.atan2(pp.x - n.pos.x, pp.z - n.pos.z), rel = angDiff(S.heading, ang);
      if (n.def.pers !== 'shy') { S.watch = Math.abs(rel) < 1.9; S.watchYaw = clamp(rel, -1.0, 1.0); S.lookPitch = lerp(S.lookPitch, 0.0, 0.1); }
      else { S.watch = false; }
    }
  }
  function lerpAng(a, b, k) { return a + angDiff(a, b) * k; }

  /* =====================================================
     REAKSI & EVENT
     ===================================================== */
  const EL_LINES = {
    fire: { guard: 'Api? Jauhkan dari rumah-rumah!', villager: 'Wah, hangat sekali!', merchant: 'Hati-hati dagangannya!', adventurer: 'Api itu cantik.', healer: 'Awas luka bakar ya.' },
    water: { guard: 'Air memadamkan api, bagus.', villager: 'Segar!', merchant: 'Jangan basahi barangku!', adventurer: 'Air itu mengalir, seperti petualangan.', healer: 'Air menenangkan.' },
    earth: { guard: 'Tanah bergetar? Hati-hati.', villager: 'Tanahnya bergetar!', merchant: 'Hei, rak jatuh!', adventurer: 'Kekuatan bumi.', healer: 'Tanah itu penyembuh.' },
    wind: { guard: 'Angin kencang, tetap waspada.', villager: 'Dingin... topiku!', merchant: 'Barangku beterbangan!', adventurer: 'Anginmu membawa kabar?', healer: 'Anginnya segar.' },
    lightning: { guard: 'Petir! Menjauh dari logam!', villager: 'Waaa, petir!', merchant: 'Jangan di sini!', adventurer: 'Listrik menarik.', healer: 'Hati-hati tersengat.' },
    ice: { guard: 'Es? Dingin sekali.', villager: 'Brr!', merchant: 'Barangku membeku!', adventurer: 'Es itu indah.', healer: 'Es mengurangi bengkak.' }
  };
  const FLINCH = ['Hei, hati-hati!', 'Aduh, kaget!', 'Jangan di sini ya!'];
  const PANIC = ['Monster! Lari!', 'Tolong!', 'Ada monster!'];
  const GUARD_ALERT = ['Monster mendekat! Bersiap!', 'Semua mundur, aku hadapi!', 'Waspada!'];
  const CONGRATS = ['Selamat! Boss itu tumbang!', 'Luar biasa, Pahlawan!', 'Kami semua berutang padamu!'];
  const QDONE = ['Misi selesai! Kerja bagus.', 'Hebat, kau menepati janji!'];
  const profOf = (n) => ({ guard: 'guard', merchant: 'merchant', blacksmith: 'merchant', healer: 'healer', adventurer: 'adventurer', quest: 'adventurer', mystic: 'adventurer', villager: 'villager' }[n.def.prof] || 'villager');
  const ev = { lastAtt: false, bossN: -1, questN: -1, el: null, monT: 0, combatT: 0, elCd: 0 };

  function nearestNPCs(x, z, r, fn) { for (const n of C.NPCs.list) { const d = Math.hypot(n.pos.x - x, n.pos.z - z); if (d < r) fn(n, d); } }
  function doEvents(dt) {
    const pp = C.Player.pos, S = C.Stats;
    // pertempuran pemain (serangan)
    const att = C.Player.attackT > 0;
    ev.combatT = Math.max(0, ev.combatT - dt);
    // monster mengancam
    ev.monT -= dt;
    if (ev.monT <= 0) {
      ev.monT = 0.6; let anyThreat = false;
      for (const m of C.Monsters.list) {
        if (m.dead || m.arenaEnemy) continue;
        if (!(m.state === 'chase' || m.state === 'windup' || m.state === 'cast')) continue;
        if (Math.hypot(m.pos.x - pp.x, m.pos.z - pp.z) > 70) continue;
        nearestNPCs(m.pos.x, m.pos.z, 26, function (n) {
          const S2 = n.L; if (!S2 || S2.talking || n.def.pers === 'mysterious') return;
          const pr = n.def.prof; anyThreat = true;
          if (pr === 'guard' || (pr === 'adventurer' && n.def.pers === 'curious' && n.def.id === 'nara') || pr === 'blacksmith') { if (S2.mode !== 'alert') { S2.mode = 'alert'; S2.modeT = 8; S2.threat = { x: m.pos.x, z: m.pos.z }; if (pr === 'guard') say(n, pick(GUARD_ALERT), 3); } else { S2.modeT = Math.max(S2.modeT, 4); S2.threat = { x: m.pos.x, z: m.pos.z }; } }
          else if (pr !== 'quest' && n.def.id !== 'lyra') { if (S2.mode !== 'panic') { S2.mode = 'panic'; S2.modeT = 6; S2.threat = { x: m.pos.x, z: m.pos.z }; say(n, pick(PANIC), 2.6); } else S2.threat = { x: m.pos.x, z: m.pos.z }; }
        });
        if (anyThreat) break;
      }
      ev.hasThreat = anyThreat;
    }
    // pemain menyerang dekat NPC
    if (att && !ev.lastAtt) {
      const monNear = C.Monsters.list.some(m => !m.dead && !m.arenaEnemy && Math.hypot(m.pos.x - pp.x, m.pos.z - pp.z) < 30);
      nearestNPCs(pp.x, pp.z, 8, function (n) {
        const S2 = n.L; if (!S2 || S2.mode || S2.talking) return;
        if (monNear) { if (n.def.prof === 'guard' && Math.random() < 0.3) say(n, 'Bagus! Hajar mereka!', 2.5); return; }
        if (n.def.pers === 'mysterious') return;
        if (n.def.prof === 'guard') { say(n, 'Tenang. Jangan ganggu warga.', 3); } else { S2.mode = 'flinch'; S2.modeT = 1.2; say(n, pick(FLINCH), 2.4); }
      });
    }
    ev.lastAtt = att;
    // boss kalah
    const bn = Object.keys(S.defeatedBosses || {}).length;
    if (ev.bossN < 0) ev.bossN = bn;
    else if (bn > ev.bossN) { ev.bossN = bn; ev.bossMsg = J.Game.time; nearestNPCs(pp.x, pp.z, 60, function (n) { const S2 = n.L; if (!S2 || S2.talking || n.def.pers === 'mysterious') return; S2.mode = 'cheer'; S2.modeT = 4; say(n, pick(CONGRATS), 4); }); }
    // quest selesai
    const qn = C.Quests.list.filter(q => q.state === 'done').length;
    if (ev.questN < 0) ev.questN = qn; else if (qn > ev.questN) { ev.questN = qn; nearestNPCs(pp.x, pp.z, 25, function (n) { const S2 = n.L; if (!S2 || S2.talking || S2.mode) return; say(n, pick(QDONE), 3.5); if (n.def.id === 'elder' || n.def.pers === 'friendly') { S2.mode = 'cheer'; S2.modeT = 2.5; } }); }
    // elemen yang dipakai pemain
    ev.elCd -= dt; const el = String(C.Combat.element || '');
    if (ev.el !== el) { const first = ev.el === null; ev.el = el; if (!first && ev.elCd <= 0) { ev.elCd = 20; const base = el.indexOf('fusion_') === 0 ? 'fusion' : el; nearestNPCs(pp.x, pp.z, 7, function (n) { const S2 = n.L; if (!S2 || S2.mode || S2.talking) return; if (S2.elSay && J.Game.time < S2.elSay) return; S2.elSay = J.Game.time + 120; const txt = base === 'fusion' ? (n.def.pers === 'mysterious' ? '...Fusion. Menarik.' : 'Wah, kekuatan gabungan!') : (EL_LINES[base] || {})[profOf(n)]; if (txt) say(n, txt, 3); }); } }
  }

  /* =====================================================
     KONTEKS DIALOG (lokasi, waktu, kondisi dunia)
     ===================================================== */
  L.greeting = function (n) {
    const d = n.def, per = L.period(), isl = n.L.isl, S = C.Stats;
    const parts = [];
    const g = d.greet && d.greet.length ? pick(d.greet) : null; if (g) parts.push(g);
    const tl = { pagi: 'Pagi yang cerah.', siang: 'Siang terik, ya.', sore: 'Sore yang tenang.', senja: 'Senja mulai turun.', malam: 'Malam sudah larut.' }[per];
    if (d.pers === 'friendly' || d.pers === 'gentle' || d.pers === 'relaxed') parts.push(tl);
    else if (d.pers === 'serious' && per === 'malam') parts.push('Malam berbahaya, jangan berkeliaran.');
    const loc = { home: 'Selamat datang di ' + isl.name + '.', reef: 'Pulau Karang selalu berangin.', snow: 'Dingin sekali di Pulau Salju.', volcano: 'Tanah di Pulau Vulkanik masih hangat.' }[isl.id]; if (loc && Math.random() < 0.5) parts.push(loc);
    const bn = Object.keys(S.defeatedBosses || {}).length;
    if (bn > 0 && Math.random() < 0.6) parts.push('Kudengar sudah ' + bn + ' boss yang kau kalahkan.');
    if (ev.hasThreat && d.prof === 'guard') parts.push('Ada monster berkeliaran, hati-hati.');
    if (d.mystic) { parts.length = 0; parts.push(g || '...'); if (bn >= 3) parts.push('Kau telah menyentuh banyak Inti.'); }
    return parts.join(' ');
  };
  L.chatLine = function (n) { const t = n.def.talk || []; n.L.ti = ((n.L.ti == null ? Math.floor(Math.random() * Math.max(1, t.length)) : n.L.ti) + 1) % Math.max(1, t.length); return t[n.L.ti] || '...'; };

  /* node dialog untuk NPC baru + dekorasi untuk NPC lama */
  L.dialog = function (n) {
    const d = n.def, St = C.Stats, Inv = C.Inventory, UI = C.UI;
    const talkNode = function () { return { text: L.chatLine(n), choices: [{ label: 'Ngobrol lagi', run: talkNode }, { label: 'Tutup' }] }; };
    const common = function () { return { label: 'Ngobrol', run: talkNode }; };
    if (d.prof === 'blacksmith') {
      const forge = function () {
        const left = Math.max(0, Math.ceil((St.forgeUntil || 0) - J.Game.time));
        return { text: 'Aku bisa mengasah senjata: serangan +20% selama 5 menit (40 Gold; belum tersimpan di save).' + (left ? '\nSenjatamu masih tajam ' + left + ' detik.' : '') + '\nGold-mu: ' + Inv.count('gold'), choices: [
          { label: 'Asah Senjata (40 Gold)', run: function () { if (Inv.count('gold') < 40) return { text: 'Gold-mu belum cukup. Kembalilah setelah berburu.', choices: [{ label: 'Tutup' }] }; Inv.items.gold -= 40; St.forgeUntil = J.Game.time + 300; UI.toast('Senjata diasah: ATK +20% (5 menit)', 'good'); C.FX.ring(C.Player.pos, 3, 0xffa23a, 0.8, 'expand'); return { text: 'Selesai! Bilahmu menyala. Jangan sia-siakan.', choices: [{ label: 'Tutup' }] }; } }, common(), { label: 'Tutup' }] };
      };
      return forge();
    }
    if (d.prof === 'healer') {
      return { text: 'Aku bisa memulihkan HP dan MP-mu. Biayanya 10 Gold.\nGold-mu: ' + Inv.count('gold'), choices: [
        { label: 'Pulihkan (10 Gold)', run: function () { if (St.hp >= St.maxHp && St.mp >= St.maxMp) return { text: 'Kondisimu sudah prima. Simpan Gold-mu.', choices: [{ label: 'Tutup' }] }; if (Inv.count('gold') < 10) return { text: 'Maaf, Gold-mu kurang.', choices: [{ label: 'Tutup' }] }; Inv.items.gold -= 10; St.hp = St.maxHp; St.mp = St.maxMp; C.FX.ring(C.Player.pos, 3, 0x6ee07a, 0.8, 'expand'); UI.toast('HP & MP pulih penuh', 'good'); return { text: 'Sudah. Jaga dirimu baik-baik.', choices: [{ label: 'Tutup' }] }; } }, common(), { label: 'Tutup' }] };
    }
    /* V2.1.0: foreshadowing kegelapan besar (tanpa menyebut nama/identitas, tanpa NPC/boss baru) */
    function foreDark() {
      const end = function () { return { text: 'Entah siapa yang berada di balik semua ini... tetapi jika kekuatan itu benar-benar bangkit, dunia ini mungkin tidak akan pernah sama lagi.\n\nBerhati-hatilah, Pengelana. Sesuatu sedang menunggu... dan ia sangat sabar.', choices: [{ label: 'Tutup' }] }; };
      const who = function () { return { text: 'Entahlah. Aku hanya mendengar gema, bukan nama. Dan aku tak ingin menebaknya... nama yang diucapkan terlalu cepat bisa memanggil sesuatu yang belum waktunya hadir.', choices: [{ label: 'Lalu bagaimana?', run: end }, { label: 'Tutup' }] }; };
      const old = function () { return { text: 'Ini bukan sekadar kegelapan biasa. Ada sesuatu yang jauh lebih tua dan lebih kuat sedang bergerak.\n\nSetiap malam aku merasakan sepasang mata mengawasi dari balik kegelapan, seakan menunggu sesuatu... atau seseorang.', choices: [{ label: 'Siapa dia?', run: who }, { label: 'Apa yang harus kulakukan?', run: end }, { label: 'Tutup' }] }; };
      return { text: 'Sudah lama sekali aku tidak merasakan energi seperti ini...\n\nDingin. Berat. Berbeda dari kegelapan yang pernah kukenal. Seolah dunia sedang menahan napas.', choices: [{ label: 'Energi apa itu?', run: old }, { label: 'Tutup' }] };
    }
    if (d.mystic) return { text: pick(['Satu Inti berbicara kepada Inti lain. Kau dengar?', 'Bukan musuh yang sulit, melainkan diri sendiri.']), choices: [{ label: 'Apa itu Fusion?', run: function () { return { text: 'Dua Inti, satu kehendak. Namun tubuh harus menyerahkan tenaganya: mana turun hingga hampir kosong. Hanya yang siap yang bisa berubah.', choices: [{ label: 'Tutup' }] }; } }, { label: 'Tentang Arena', run: function () { return { text: 'Di Arena, ada petarung yang membaca langkahmu. Jangan ulangi pola yang sama.', choices: [{ label: 'Tutup' }] }; } }, { label: 'Ada yang kau rasakan?', run: function () { return foreDark(); } }, common(), { label: 'Tutup' }] };
    // penjaga/penduduk/lain: info pulau
    const isl = n.L.isl.id, ch = [common()];
    if (isl !== 'home') {
      ch.push({ label: 'Soal monster di sini', run: function () { return { text: 'Anak buah boss: ' + minionInfo(isl) + '.', choices: [{ label: 'Tutup' }] }; } });
      ch.push({ label: 'Soal penguasa pulau', run: function () { return { text: 'Penguasa pulau ini: ' + bossInfo(isl) + '. Siapkan dirimu dan elemen yang tepat.', choices: [{ label: 'Tutup' }] }; } });
    }
    ch.push({ label: 'Tutup' });
    return { text: L.chatLine(n), choices: ch };
  };
  L.decorate = function (n, node) {
    if (!node || !node.text) return node;
    const g = L.greeting(n); if (g) node.text = g + '\n' + node.text;
    return node;
  };

  /* =====================================================
     SPAWN, UPDATE UTAMA
     ===================================================== */
  L.init = function () {
    initClock();
    const defs = buildDefs();
    const have = (L.existingIds || []);
    L.extraDefs = defs.filter(function (d) { return have.indexOf(d.id) < 0; });
    L.allDefs = defs;
    return L.extraDefs;
  };
  /* dipanggil setelah NPC dibuat: pasang perilaku ke semua NPC */
  L.attach = function (n) {
    if (grid.n < 0) buildGrid();
    const info = (L.allDefs || []).find(function (d) { return d.id === n.id; });
    const d = n.def; if (info) { for (const k in info) if (d[k] == null || k === 'prof' || k === 'pers' || k === 'sched' || k === 'home' || k === 'work' || k === 'social' || k === 'friend' || k === 'patrol' || k === 'explore' || k === 'wanderR' || k === 'talk' || k === 'greet' || k === 'chat' || k === 'walkR' || k === 'wander' || k === 'mystic') d[k] = info[k]; }
    const isl = n.def.island ? island(n.def.island) : island('home');
    n.L = { isl: isl, home: { x: n.pos.x, z: n.pos.z }, state: 'idle', anim: 'idle', animT: Math.random() * 5, v: 0, walkPh: Math.random() * 6, heading: n.heading || 0, lookYaw: 0, lookPitch: 0, scan: Math.random() * 3, scanYaw: 0, scanPit: 0, watch: false, watchYaw: 0, task: null, chk: 3 + Math.random() * 3, pose: Object.assign({}, POSE0), side: Math.random() < 0.5 ? 1 : -1, blocked: 0, stuckT: 0, stuckRef: { x: n.pos.x, z: n.pos.z }, sayT: 0, sayCd: 0, last: 0, accum: 0, visible: true, dormantT: 0, cool: Math.random() * 3 };
    // posisi awal sesuai jadwal
    n.L.home = d.home ? { x: d.home.x, z: d.home.z } : n.L.home;
    // titik awal aman: dekat lokasi 'home' bila bisa
    const col = n.col;
    const sp = { x: n.pos.x, z: n.pos.z };
    n.sayEl = document.createElement('div'); n.sayEl.className = 'nsay'; n.label.appendChild(n.sayEl);
    n.L.heading = n.heading;
    n.L.faceHome = 0;
    wakeAt(n); n.model.group.position.set(n.pos.x, n.pos.y, n.pos.z);
  };
  const tmpP = new T.Vector3();
  let inited = false;
  L.update = function (dt) {
    if (!C) return;
    if (!inited) { inited = true; buildGrid(); }
    if (grid.n !== J.Game.colliders.length) buildGrid();
    dt = Math.min(dt, 0.1);
    L.t += dt; clockAcc += dt; if (clockAcc > 1) { clockAcc = 0; updClock(); }
    if (props.fire) for (const f of props.fire) { f.scale.y = 0.9 + Math.sin(L.t * 9 + f.id) * 0.2; f.scale.x = f.scale.z = 0.95 + Math.sin(L.t * 7 + f.id) * 0.1; }
    if (C.Arena.active) { document.body.classList.add('arena-on'); return; } else document.body.classList.remove('arena-on');
    const pp = C.Player.pos;
    doEvents(dt);
    const combat = !!ev.hasThreat || C.Player.attackT > 0;
    for (const n of C.NPCs.list) {
      const S = n.L; if (!S) continue;
      const dist = Math.hypot(n.pos.x - pp.x, n.pos.z - pp.z);
      // LOD
      if (dist > 130) { if (S.visible) { n.model.group.visible = false; S.visible = false; S.sayT = 0; n.sayEl.classList.remove('on'); } S.dormantT += dt; continue; }
      if (!S.visible) { S.visible = true; n.model.group.visible = true; if (S.dormantT > 20) { wakeAt(n); } S.dormantT = 0; }
      let step = dt;
      if (dist > 55) { S.accum += dt; if (S.accum < 0.2) continue; step = S.accum; S.accum = 0; }
      step = Math.min(step, 0.25);
      S.talking = (C.Dialog.npc === n);
      updateNPC(n, step, dist);
      // transformasi
      n.heading = lerpAng(n.heading, S.heading, clamp(step * 7, 0, 1));
      n.pos.y = lerp(n.pos.y, gh(n.pos.x, n.pos.z), clamp(step * 10, 0, 1));
      const p = poseFor(n, L.t, step);
      if (S.anim === 'sit' || S.anim === 'rest') { /* duduk di bangku: tinggi bangku */ }
      applyPose(n, p, step, false);
      n.model.group.position.set(n.pos.x, n.pos.y, n.pos.z); n.model.group.rotation.y = n.heading;
      // koleder mengikuti; nonaktif saat pertarungan agar tidak mengganggu
      if (n.col) { n.col.x = n.pos.x; n.col.z = n.pos.z; n.col.r = (combat && dist < 14) ? 0.05 : 0.55; }
    }
  };
})();
