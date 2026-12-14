/* ==========================================================
   JKM: ELEMENTAL WORLD - V1.1.0  |  bosses.js
   Enam boss: model detail bertekstur, animasi (idle/jalan/serang/
   terkena damage), beberapa skill + ultimate fase 2, AI kejar-serang,
   efek suara, dan HP bar boss di atas layar.
   Dipanggil dari Monsters (rpg.js) lewat J.Bosses.*
   ========================================================== */
'use strict';
(function () {
  const J = window.JKM;
  if (!J || typeof THREE === 'undefined') return;
  const T = THREE, TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = J.util.clamp;
  const V = () => J.VFX;
  const gh = (x, z) => J.Game.heightAt(x, z);
  let C = null;

  /* ---------- bahan & pembantu model ---------- */
  function L(color, map, extra) { const m = J.VFX.lit(color, map, Object.assign({ flatShading: true, roughness: 0.95, metalness: 0.02 }, extra || {})); m.userData.be = (extra && extra.emissive) || 0; return m; }
  function add(parent, geo, mat, x, y, z, sx, sy, sz, rx, ry, rz) {
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0); parent.add(m); return m;
  }
  function pivot(parent, x, y, z) { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; }
  function glowMat(color, op) { const m = J.VFX.mat(color, op == null ? 0.9 : op, 'glow', true); return m; }

  /* kerangka raksasa humanoid: pelat batu/kayu/es/magma sesuai tema */
  function giant(o) {
    const G = V().G, g = new T.Group();
    const main = o.main, dark = o.dark, acc = o.acc, trim = o.trim || dark;
    const legs = [], arms = [];
    const hips = pivot(g, 0, 0, 0);
    for (const s of [-1, 1]) {
      const leg = pivot(g, s * 1.25, 3.4, 0); legs.push(leg);
      add(leg, G.dodeca, main, 0, -1.3, 0, 1.0, 1.6, 1.0);
      add(leg, G.dodeca, dark, 0, -2.4, 0.1, 0.95, 0.9, 1.1);
      add(leg, G.box, trim, 0, -3.1, 0.55, 1.5, 0.55, 2.0);
    }
    const torso = pivot(g, 0, 5.4, 0);
    add(torso, G.dodeca, main, 0, 0, 0, 2.6, 2.6, 1.8);
    add(torso, G.dodeca, dark, 0, -1.7, 0, 2.0, 0.9, 1.5);
    add(torso, G.dodeca, trim, 0, 0.7, 1.05, 1.5, 1.2, 0.5);
    if (o.coreGlow) { const core = add(torso, G.ico, o.coreGlow, 0, 0.1, 1.5, 0.55, 0.65, 0.35); g.userData.core = core; }
    const head = pivot(torso, 0, 2.55, 0.15);
    add(head, G.dodeca, dark, 0, 0.1, 0, 1.0, 0.95, 0.95);
    add(head, G.box, trim, 0, 0.55, 0.55, 1.35, 0.22, 0.4);
    const eyes = [add(head, G.box, o.eye, -0.38, 0.25, 0.86, 0.3, 0.16, 0.12), add(head, G.box, o.eye, 0.38, 0.25, 0.86, 0.3, 0.16, 0.12)];
    add(head, G.box, trim, 0, -0.45, 0.65, 0.9, 0.22, 0.45);
    for (const s of [-1, 1]) {
      add(torso, G.dodeca, main, s * 2.65, 1.5, 0, 1.45, 1.1, 1.35);
      add(torso, G.dodeca, dark, s * 2.75, 2.2, 0, 0.7, 0.4, 0.7);
      const arm = pivot(torso, s * 3.0, 1.3, 0); arms.push(arm);
      add(arm, G.dodeca, main, 0, -1.6, 0, 0.95, 1.9, 0.95);
      add(arm, G.dodeca, dark, 0, -3.5, 0.1, 1.4, 1.5, 1.35);          // kepalan besar
    }
    g.userData.eyes = eyes; g.userData.torso = torso; g.userData.head = head;
    return { g: g, torso: torso, head: head, arms: arms, legs: legs, eyes: eyes };
  }
  function packParts(b, extra) {
    return { group: b.g, mats: b.mats, parts: Object.assign({ armL: b.arms[0], armR: b.arms[1], legL: b.legs[0], legR: b.legs[1], torso: b.torso, head: b.head, eyes: b.eyes }, extra || {}) };
  }

  /* ---------- 1. Verdant Colossus (pohon kuno) ---------- */
  function buildColossus() {
    const v = V(), G = v.G;
    const bark = L(0xffffff, v.tex('bark')), dark = L(0xffffff, v.tex('bark'), { color: 0x5c4630 }), moss = L(0xffffff, v.rockTex(0x5d8a44)), leaf = L(0x4fa044, v.tex('bark'), { color: 0x4fa044 });
    const eye = new T.MeshBasicMaterial({ color: 0x9dff6a }), core = new T.MeshBasicMaterial({ color: 0x8cff5a });
    const b = giant({ main: bark, dark: dark, acc: moss, trim: moss, eye: eye, coreGlow: core });
    b.mats = [bark, dark, moss, leaf, eye, core];
    const g = b.g;
    // kanopi daun di kepala
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; add(b.head, G.ico, leaf, Math.cos(a) * 0.9, 1.25 + (i % 2) * 0.3, Math.sin(a) * 0.8, 0.75, 0.55, 0.75); }
    add(b.head, G.ico, leaf, 0, 1.9, 0, 1.1, 0.7, 1.1);
    // dahan di bahu & lumut
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(b.torso, G.cone6, dark, s * (2.8 + i * 0.4), 2.4 + i * 0.5, -0.2, 0.28, 1.8 - i * 0.3, 0.28, 0, 0, -s * (0.4 + i * 0.35));
    for (let i = 0; i < 4; i++) add(b.torso, G.ico, leaf, rand(-1.8, 1.8), 1.6 + rand(0, 0.6), -rand(0.2, 1.0), 0.6, 0.35, 0.6);
    // akar besar yang menjalar di sekitar kaki
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; add(g, G.cone6, dark, Math.cos(a) * 2.6, 0.3, Math.sin(a) * 2.6, 0.45, 3.0 + (i % 3), 0.45, Math.cos(a) * 0.4 + Math.PI / 2 * 0, 0, -Math.sin(a) * 0.4 + Math.PI / 2 * 0).rotation.set(Math.sin(a) * 1.35, -a, Math.cos(a) * 0.0); }
    for (const a of b.arms) for (let i = 0; i < 3; i++) add(a, G.cone6, dark, rand(-0.5, 0.5), -3.4, rand(-0.5, 0.5), 0.2, 1.0, 0.2, Math.PI, 0, 0);
    return packParts(b);
  }

  /* ---------- 2. Ancient Root Titan ---------- */
  function buildTitan() {
    const v = V(), G = v.G;
    const wood = L(0xffffff, v.tex('bark'), { color: 0xb08a5a }), dark = L(0xffffff, v.tex('bark'), { color: 0x3d2c1c }), moss = L(0xffffff, v.rockTex(0x2f6a3a)), leaf = L(0x2e8a45, v.tex('bark'), { color: 0x2e8a45 });
    const eye = new T.MeshBasicMaterial({ color: 0xffc23a }), core = new T.MeshBasicMaterial({ color: 0xffa020 });
    const b = giant({ main: wood, dark: dark, trim: moss, eye: eye, coreGlow: core });
    b.mats = [wood, dark, moss, leaf, eye, core];
    b.arms.forEach(function (a) { a.scale.set(0.9, 1.4, 0.9); }); b.legs.forEach(function (l) { l.scale.y = 1.2; }); b.torso.scale.x = 0.82; b.head.scale.setScalar(0.88);
    // tanduk akar (rusa)
    for (const s of [-1, 1]) {
      add(b.head, G.cone6, dark, s * 0.6, 1.0, -0.1, 0.22, 1.9, 0.22, 0, 0, -s * 0.5);
      for (let i = 0; i < 3; i++) add(b.head, G.cone6, dark, s * (1.0 + i * 0.25), 1.2 + i * 0.5, -0.1, 0.14, 0.95, 0.14, 0, 0, -s * (0.95 + i * 0.1));
    }
    // lapisan papan kayu di dada & punggung
    for (let i = 0; i < 5; i++) add(b.torso, G.box, wood, (i - 2) * 0.62, 0.2, -0.85, 0.5, 2.5, 0.28, 0.1, 0, (i - 2) * 0.05);
    for (let i = 0; i < 5; i++) add(b.torso, G.cone6, dark, (i - 2) * 0.6, 1.5, -1.0, 0.25, 1.4, 0.25, -0.6, 0, 0);
    // sulur & daun menjuntai
    for (let i = 0; i < 8; i++) add(b.torso, G.cyl, moss, rand(-2, 2), -0.4, 1.0 + rand(0, 0.3), 0.07, 2.0 + rand(0, 1), 0.07);
    for (let i = 0; i < 6; i++) add(b.torso, G.ico, leaf, rand(-2.4, 2.4), rand(1.2, 2.2), rand(-0.6, 0.8), 0.5, 0.3, 0.5);
    for (const a of b.arms) for (let i = 0; i < 4; i++) add(a, G.cone6, dark, (i - 1.5) * 0.35, -4.1, 0.3, 0.16, 0.9, 0.16, Math.PI - 0.3, 0, 0);
    return packParts(b);
  }

  /* ---------- 4. Frostbound Behemoth ---------- */
  function buildBehemoth() {
    const v = V(), G = v.G;
    const ice = L(0xffffff, v.tex('ice'), { color: 0xbfe6f5, emissive: 0x15405a, emissiveIntensity: 0.4, roughness: 0.35 }), dark = L(0xffffff, v.rockTex(0x516f86)), fur = L(0xffffff, v.tex('frost'), { color: 0xeaf6ff, roughness: 1 });
    const crystal = L(0xffffff, v.tex('ice'), { color: 0x9fe6ff, emissive: 0x2a8ac0, emissiveIntensity: 0.9, roughness: 0.15, transparent: true, opacity: 0.92 });
    const eye = new T.MeshBasicMaterial({ color: 0x9ff0ff }), core = new T.MeshBasicMaterial({ color: 0x7fe0ff });
    const b = giant({ main: ice, dark: dark, trim: fur, eye: eye, coreGlow: core });
    b.mats = [ice, dark, fur, crystal, eye, core];
    b.arms.forEach(function (a) { a.scale.set(1.3, 1.35, 1.3); }); b.legs.forEach(function (l) { l.scale.set(1.15, 0.78, 1.15); }); b.torso.scale.x = 1.3; b.torso.scale.z = 1.25; b.head.scale.setScalar(0.72);
    // kristal es di punggung, bahu, kepala
    for (let i = 0; i < 7; i++) add(b.torso, G.octa, crystal, (i - 3) * 0.7, 1.3 + (3 - Math.abs(i - 3)) * 0.35, -1.1, 0.34, 1.3 + (3 - Math.abs(i - 3)) * 0.35, 0.34, -0.5, 0, (i - 3) * 0.12);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) add(b.torso, G.octa, crystal, s * (2.7 + i * 0.35), 2.5 + i * 0.4, 0, 0.3, 1.1 + i * 0.15, 0.3, 0, 0, -s * (0.35 + i * 0.3));
      add(b.head, G.cone6, crystal, s * 0.65, 1.0, 0, 0.24, 1.6, 0.24, 0, 0, -s * 0.5);
    }
    for (let i = 0; i < 6; i++) add(b.torso, G.ico, fur, rand(-1.8, 1.8), rand(-1.6, 0.6), 0.85, 0.7, 0.5, 0.35);
    for (const a of b.arms) for (let i = 0; i < 3; i++) add(a, G.octa, crystal, (i - 1) * 0.5, -4.1, 0.4, 0.22, 0.9, 0.22, Math.PI - 0.2, 0, 0);
    return packParts(b);
  }

  /* ---------- 5. Inferno Tyrant ---------- */
  function buildTyrant() {
    const v = V(), G = v.G;
    const magma = new T.MeshStandardMaterial({ color: 0xffffff, map: v.magmaTex(false), emissive: 0xffffff, emissiveMap: v.magmaTex(true), emissiveIntensity: 0.9, roughness: 0.85, flatShading: true }); magma.userData.be = 0xffffff; magma.emissive.setHex(0xffffff);
    const dark = L(0xffffff, v.rockTex(0x2c2420)), obs = L(0xffffff, v.magmaTex(false), { emissive: 0x551a08, emissiveMap: v.magmaTex(true), emissiveIntensity: 0.7 });
    const eye = new T.MeshBasicMaterial({ color: 0xffe35a }), core = new T.MeshBasicMaterial({ color: 0xff7a20 });
    const flames = v.mat(0xff7a1f, 0.85, 'flame', true);
    const b = giant({ main: obs, dark: dark, trim: magma, eye: eye, coreGlow: core });
    b.mats = [obs, dark, magma, eye, core, flames];
    b.head.scale.setScalar(1.25); b.arms.forEach(function (a) { a.scale.set(1.2, 1.1, 1.2); }); b.torso.scale.x = 1.15;
    const crown = [];
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, f = add(b.head, G.cone6, flames, Math.cos(a) * 0.7, 1.4, Math.sin(a) * 0.6, 0.45, 1.6 + (i % 2) * 0.6, 0.45); f.userData.ph = i; crown.push(f); }
    for (const s of [-1, 1]) {
      add(b.head, G.cone6, dark, s * 0.8, 0.9, -0.1, 0.3, 1.7, 0.3, 0, 0, -s * 0.7);
      for (let i = 0; i < 3; i++) add(b.torso, G.cone6, dark, s * (2.8 + i * 0.3), 2.4 + i * 0.5, -0.2, 0.34, 1.3, 0.34, 0, 0, -s * (0.3 + i * 0.3));
    }
    for (let i = 0; i < 5; i++) add(b.torso, G.cone6, dark, (i - 2) * 0.7, 1.4, -1.0, 0.3, 1.5, 0.3, -0.6, 0, 0);
    add(b.torso, G.plane, v.mat(0xff6a20, 0.8, 'crack', true), 0, 0, 1.35, 2.2, 2.6, 1);
    for (const a of b.arms) { add(a, G.dodeca, magma, 0, -3.5, 0.15, 1.25, 1.2, 1.2); }
    return packParts(b, { crown: crown });
  }

  /* ---------- 3. Abyssal Tide Serpent ---------- */
  function buildSerpent() {
    const v = V(), G = v.G, g = new T.Group();
    const scale = L(0xffffff, v.tex('scale'), { color: 0x3aa8e8, emissive: 0x0a4a80, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.2 });
    const belly = L(0xffffff, v.tex('scale'), { color: 0xcfeeff, emissive: 0x2a6a99, emissiveIntensity: 0.4 });
    const fin = v.mat(0x7fe0ff, 0.85, 'water', true), horn = L(0xf4ecd0, null), eye = new T.MeshBasicMaterial({ color: 0xffe35a });
    const N = 18, segs = [];
    const body = new T.Group(); g.add(body);
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1), r = 1.75 * (1 - Math.pow(t, 1.4) * 0.8) + 0.2;
      const sg = new T.Group(); body.add(sg);
      add(sg, G.sphere, scale, 0, 0, 0, r, r * 0.95, r * 1.3);
      add(sg, G.sphere, belly, 0, -r * 0.45, 0.05, r * 0.8, r * 0.5, r * 1.15);
      if (i < N - 2) add(sg, G.cone4, fin, 0, r * 0.95, 0, 0.14 * r + 0.08, r * 1.0, 0.7 * r, -0.3, 0, 0);
      if (i % 3 === 1 && i < N - 4) for (const s of [-1, 1]) add(sg, G.cone4, fin, s * r * 0.9, 0, 0, 0.1, r * 0.9, 0.5, 0, 0, -s * 1.2);
      sg.userData.r = r; sg.userData.t = t; segs.push(sg);
    }
    add(segs[N - 1], G.cone4, fin, 0, 0, -0.6, 0.16, 2.6, 1.8, -Math.PI / 2, 0, 0);
    const head = new T.Group(); body.add(head);
    add(head, G.sphere, scale, 0, 0, 0, 1.5, 1.2, 1.9);
    add(head, G.cone6, scale, 0, -0.15, 2.4, 0.95, 1.8, 0.7, Math.PI / 2, 0, 0);
    const jaw = pivot(head, 0, -0.65, 0.4); add(jaw, G.box, belly, 0, 0, 1.0, 1.0, 0.24, 2.2);
    add(head, G.sphere, new T.MeshBasicMaterial({ color: 0xaaf0ff }), 0, -0.5, 1.7, 0.5, 0.12, 1.0);
    for (const s of [-1, 1]) {
      add(head, G.cone6, horn, s * 0.75, 1.0, -0.5, 0.28, 2.4, 0.28, -0.9, 0, -s * 0.35);
      add(head, G.cone6, horn, s * 1.1, 0.4, -0.2, 0.18, 1.3, 0.18, -0.6, 0, -s * 0.95);
      add(head, G.sphere, eye, s * 0.78, 0.45, 0.95, 0.26, 0.26, 0.26);
      add(head, G.cyl, fin, s * 0.7, -0.35, 2.4, 0.05, 2.8, 0.05, 0.9, 0, s * 1.2);
      add(head, G.cone4, fin, s * 1.4, 0.1, -0.7, 0.14, 1.7, 1.2, 0, 0, -s * 1.35);
    }
    add(head, G.cone4, fin, 0, 1.0, -0.9, 0.18, 2.0, 1.5, -0.5, 0, 0);
    // gigi taring atas/bawah, kumis sulur, dan kipas insang agar bentuk naga laut jelas dari sudut mana pun
    const tooth = L(0xfff6e0, null);
    for (let i = -3; i <= 3; i++) { add(head, G.cone6, tooth, i * 0.26, -0.55, 3.0 - Math.abs(i) * 0.12, 0.09, 0.55, 0.09, Math.PI, 0, 0); add(jaw, G.cone6, tooth, i * 0.26, 0.28, 1.5 + (3 - Math.abs(i)) * 0.18, 0.09, 0.5, 0.09); }
    for (const s of [-1, 1]) { add(head, G.cyl, fin, s * 0.55, -0.35, 3.1, 0.04, 3.4, 0.04, 1.1, s * 0.3, s * 0.8); add(head, G.cone4, fin, s * 1.3, 0.55, -0.4, 0.1, 2.6, 1.6, 0, 0, -s * 1.1); add(head, G.cone4, fin, s * 1.0, 1.2, -0.2, 0.08, 1.9, 1.0, 0, 0, -s * 0.5); }
    head.scale.setScalar(1.3);
    g.userData.segs = segs; g.userData.head = head; g.userData.jaw = jaw;
    return { group: g, mats: [scale, belly, fin, horn, eye], parts: { segs: segs, head: head, jaw: jaw, serpent: true } };
  }

  /* ---------- 6. Tempest Archon ---------- */
  function buildArchon() {
    const v = V(), G = v.G, g = new T.Group();
    const armor = L(0xffffff, v.plateTex(0xd8c070, 0xfff0a0), { emissive: 0x4a3c00, emissiveIntensity: 0.5, roughness: 0.3, metalness: 0.6 });
    const dark = L(0xffffff, v.plateTex(0x2a2a3a, 0xffd22a), { roughness: 0.4, metalness: 0.5 });
    const glow = v.mat(0xffee66, 0.95, 'glow', true), eye = new T.MeshBasicMaterial({ color: 0xbfe8ff }), core = new T.MeshBasicMaterial({ color: 0xfff2a0 });
    const bolt = v.mat(0xfff08a, 0.85, 'streak', true);
    const float = pivot(g, 0, 3.0, 0);
    const torso = pivot(float, 0, 2.8, 0);
    add(torso, G.dodeca, armor, 0, 0, 0, 2.2, 2.6, 1.5);
    add(torso, G.cone4, dark, 0, -3.2, 0, 1.9, 3.4, 1.4, Math.PI, 0, 0);       // jubah bawah, tanpa kaki
    add(torso, G.ico, core, 0, 0.2, 1.1, 0.55, 0.7, 0.3);
    add(torso, G.plane, glow, 0, 0.2, 1.3, 2.6, 2.6, 1);
    const head = pivot(torso, 0, 2.6, 0.1);
    add(head, G.dodeca, dark, 0, 0, 0, 0.9, 0.95, 0.85);
    const eyes = [add(head, G.box, eye, -0.33, 0.12, 0.74, 0.28, 0.1, 0.1), add(head, G.box, eye, 0.33, 0.12, 0.74, 0.28, 0.1, 0.1)];
    for (let i = -2; i <= 2; i++) add(head, G.cone4, glow, i * 0.3, 1.0 + (2 - Math.abs(i)) * 0.18, -0.1, 0.12, 1.1 + (2 - Math.abs(i)) * 0.4, 0.12, 0, 0, -i * 0.2);
    const arms = [];
    for (const s of [-1, 1]) {
      add(torso, G.dodeca, armor, s * 2.4, 1.3, 0, 1.2, 0.9, 1.2);
      const arm = pivot(torso, s * 3.0, 1.1, 0.1); arms.push(arm);
      add(arm, G.dodeca, armor, 0, -1.3, 0, 0.75, 1.5, 0.75);
      add(arm, G.dodeca, dark, 0, -2.8, 0.1, 1.05, 1.0, 1.0);
      add(arm, G.octa, core, 0, -3.1, 0.7, 0.35, 0.5, 0.3);
    }
    // sayap petir berbentuk bilah
    const wings = [];
    for (const s of [-1, 1]) { const w = pivot(torso, s * 0.9, 1.2, -0.9); wings.push(w); for (let i = 0; i < 5; i++) add(w, G.cone4, armor, s * (1.0 + i * 0.7), 0.7 - i * 0.55, 0, 0.18, 3.4 - i * 0.35, 0.5, 0, 0, -s * (1.25 + i * 0.12)); }
    // halo berputar
    const halo = new T.Mesh(new T.TorusGeometry(2.6, 0.12, 6, 28), glow); halo.position.set(0, 3.8, -0.9); torso.add(halo);
    const halo2 = new T.Mesh(new T.TorusGeometry(1.9, 0.08, 6, 24), glow); halo2.position.set(0, 3.8, -0.9); torso.add(halo2);
    return { group: g, mats: [armor, dark, glow, eye, core, bolt], parts: { armL: arms[0], armR: arms[1], torso: torso, head: head, eyes: eyes, float: float, wings: wings, halo: halo, halo2: halo2, archon: true, legL: null, legR: null } };
  }

  /* =====================================================
     DEFINISI BOSS
     ===================================================== */
  const DEFS = {
    home:    { build: buildColossus, radius: 4.2, labelY: 12.4, range: 7.4, chase: 3.4, atkCd: 2.4, theme: 'nature', color: 0x6fd05a, rage: 0xff8a2a, scale: 1.25, title: 'Penguasa Akar Purba' },
    forest:  { build: buildTitan,    radius: 4.6, labelY: 14.0, range: 8.1, chase: 3.5, atkCd: 2.3, theme: 'nature', color: 0x5fbf4a, rage: 0xffc23a, scale: 1.38, title: 'Raja Hutan Kuno' },
    reef:    { build: buildSerpent,  radius: 4.0, labelY: 9.6,  range: 9.0, chase: 4.3, atkCd: 2.2, theme: 'water',  color: 0x3ba7ff, rage: 0xff5a8a, scale: 1.12, title: 'Naga Samudra Jurang' },
    snow:    { build: buildBehemoth, radius: 5.0, labelY: 15.6, range: 8.3, chase: 3.4, atkCd: 2.4, theme: 'ice',    color: 0x8fe0ff, rage: 0xb08aff, scale: 1.5,  title: 'Raksasa Es Abadi' },
    volcano: { build: buildTyrant,   radius: 5.4, labelY: 17.0, range: 8.5, chase: 3.6, atkCd: 2.2, theme: 'fire',   color: 0xff6a2a, rage: 0xffee66, scale: 1.58, title: 'Tiran Gunung Api' },
    sky:     { build: buildArchon,   radius: 4.2, labelY: 15.0, range: 8.5, chase: 4.5, atkCd: 2.0, theme: 'storm',  color: 0xffe14a, rage: 0xff4a6a, scale: 1.3,  title: 'Penguasa Badai Langit' }
  };


  /* =====================================================
     Utilitas skill
     ===================================================== */
  function dirTo(m) { const P = C.Player.pos, dx = P.x - m.pos.x, dz = P.z - m.pos.z, d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d, d: d }; }
  function hitPlayer(m, mul, extra) {
    if (C.Stats.dead) return false;
    if (m.blindT > 0 && Math.random() < 0.5) return false;
    C.Stats.hurt(Math.max(1, Math.round(m.def.dmg * mul * [1, 1, 1.15, 1.35][(m.bs && m.bs.phase) || 1])));
    if (extra && extra.slow) C.Player.applySlow(extra.slow.t, extra.slow.f);
    return true;
  }
  function inCircle(x, z, r) { const P = C.Player.pos; return Math.hypot(P.x - x, P.z - z) <= r + 0.4; }
  function inRect(x, z, dx, dz, len, w) {
    const P = C.Player.pos, px = P.x - x, pz = P.z - z, along = px * dx + pz * dz, lat = Math.abs(-px * dz + pz * dx);
    return along > -0.5 && along < len && lat < w * 0.5 + 0.4;
  }
  function inCone(x, z, dx, dz, len, half) {
    const P = C.Player.pos, px = P.x - x, pz = P.z - z, d = Math.hypot(px, pz); if (d > len || d < 0.01) return d < 1.2;
    return Math.acos(clamp((px * dx + pz * dz) / d, -1, 1)) <= half + 0.12;
  }
  const after = (t, fn) => J.Skills.after(t, fn);
  const alive = (m) => !m.dead && !C.Stats.dead;

  /* efek tematik */
  function themeBurst(theme, x, y, z, big) {
    const v = V(), n = big ? 1.6 : 1;
    if (theme === 'fire') { v.burst(x, y + 0.6, z, { n: 16 * n, speed: 9, life: 0.8, s0: 1.0, s1: 0.1, c0: 0xffc14a, c1: 0xff3a0a, tex: 'flame', g: -2 }); v.burst(x, y + 0.6, z, { n: 10 * n, speed: 9, life: 1, s0: 0.15, s1: 0.02, c0: 0xffe08a, c1: 0xff5a1a, tex: 'ember', g: 9 }); v.ringWave(x, z, 0.4, 3.2 * n, 0xff8a2a, 0.5, { opacity: 0.8 }); v.stamp(x, z, 2.2 * n, 'scorch', 0xffffff, 4, 0.6); }
    else if (theme === 'water') { J.Skills.splash(x, y, z, 1.6 * n); }
    else if (theme === 'ice') { J.Skills.iceBurst(x, y, z, 1.6 * n); v.stamp(x, z, 2.2 * n, 'frost', 0xffffff, 3, 0.7); }
    else if (theme === 'storm') { J.Skills.strikeAt(x, z, { branches: 3, width: 0.22, scorch: 1.8 }); }
    else { v.burst(x, y + 0.5, z, { n: 12 * n, speed: 6, life: 1, s0: 0.8, s1: 1.8, c0: 0xa89677, tex: 'smoke', add: false, a0: 0.45, g: -0.3 }); v.debrisBurst(x, y + 0.5, z, 6, 8, 0x5c4630, 0.35); v.ringWave(x, z, 0.4, 3.2 * n, 0x9fd06a, 0.5, { opacity: 0.7, additive: false }); v.stamp(x, z, 2 * n, 'crack', 0xffffff, 4, 0.7, rand(0, TAU)); }
  }
  function rootSpike(x, z, color, theme) {
    const v = V(), y = gh(x, z), g = new T.Group(); g.position.set(x, y, z);
    const m = theme === 'ice' ? v.lit(0xcfeeff, v.tex('ice'), { emissive: 0x2a7fb0, emissiveIntensity: 0.6, flatShading: true }) : v.lit(0xffffff, v.tex('bark'), { color: 0x6b4a2f, flatShading: true });
    for (let i = 0; i < 3; i++) { const c = new T.Mesh(theme === 'ice' ? v.G.octa : v.G.cone6, m); const h = rand(2.4, 4.0); c.scale.set(0.5, h, 0.5); c.position.set(rand(-0.8, 0.8), h * 0.4, rand(-0.8, 0.8)); c.rotation.set(rand(-0.35, 0.35), 0, rand(-0.35, 0.35)); g.add(c); }
    g.scale.set(1, 0.05, 1);
    v.add(g, 1.3, function (o, k, dt, t) { const e = clamp(t / 0.18, 0, 1), out = clamp((1.3 - t) / 0.4, 0, 1); o.scale.set(1, Math.max(0.05, e * out), 1); }, function () { m.dispose(); });
    themeBurst(theme === 'ice' ? 'ice' : 'nature', x, y, z, false);
  }

  /* =====================================================
     SKILL TIAP BOSS
     fn start(m, ctx) dipanggil saat windup dimulai; fire(m, ctx) saat serangan keluar
     ===================================================== */
  const SK = {};

  function circleAtPlayer(m, R, wind, mul, theme, extra) {
    const P = C.Player.pos, x = P.x + (extra && extra.ox || 0), z = P.z + (extra && extra.oz || 0);
    V().telegraph('circle', x, z, R, 0, wind);
    after(wind, function () { if (m.dead) return; const y = gh(x, z); themeBurst(theme, x, y, z, false); if (inCircle(x, z, R)) hitPlayer(m, mul, extra); V().shake(0.12, 0.2); });
  }
  function slam(m, R, mul, theme, extra) {
    const x = m.pos.x + Math.sin(m.heading) * 2.5, z = m.pos.z + Math.cos(m.heading) * 2.5, y = gh(x, z), v = V();
    themeBurst(theme, x, y, z, true); v.ringWave(x, z, 0.5, R * 1.1, DEFS[m.def.kind].color, 0.6, { opacity: 0.8 });
    v.debrisBurst(x, y + 0.5, z, 8, 10, 0x6a5a48, 0.4); v.shake(0.4, 0.55); v.sfx('boom', 0.8);
    if (inCircle(x, z, R)) hitPlayer(m, mul, extra);
  }

  // ---- Verdant Colossus ----
  SK.home = [
    { id: 'root', name: 'Akar Menusuk', cd: 7, min: 3, max: 26, wind: 1.0, rec: 0.7, pose: 'slam',
      start: function (m, c) { const d = dirTo(m); c.d = d; c.x = m.pos.x; c.z = m.pos.z; V().telegraph('rect', c.x, c.z, 20, Math.atan2(d.x, d.z), 1.0, { width: 3.4 }); },
      fire: function (m, c) { for (let i = 1; i <= 7; i++) after(i * 0.07, function () { const x = c.x + c.d.x * i * 3, z = c.z + c.d.z * i * 3; rootSpike(x, z, 0, 'nature'); }); after(0.25, function () { if (inRect(c.x, c.z, c.d.x, c.d.z, 21, 3.4)) hitPlayer(m, 1.1); }); V().sfx('crack', 0.8); V().shake(0.2, 0.4); } },
    { id: 'slam', name: 'Hantaman Tanah', cd: 6, min: 0, max: 9, wind: 1.1, rec: 0.8, pose: 'slam',
      start: function (m, c) { V().telegraph('circle', m.pos.x, m.pos.z, 9, 0, 1.1); },
      fire: function (m, c) { const x = m.pos.x, z = m.pos.z, y = gh(x, z); themeBurst('nature', x, y, z, true); V().ringWave(x, z, 0.5, 10, 0x9fd06a, 0.7, { opacity: 0.8 }); V().shake(0.5, 0.6); V().sfx('boom', 0.9); if (inCircle(x, z, 9)) hitPlayer(m, 1.3, { slow: { t: 1.5, f: 0.6 } }); } },
    { id: 'ult', ult: true, name: 'Amukan Rimba', cd: 22, min: 0, max: 30, wind: 1.6, rec: 1.0, pose: 'roar',
      start: function (m, c) { V().telegraph('circle', m.pos.x, m.pos.z, 14, 0, 1.6); V().sfx('roar', 1); },
      fire: function (m, c) { const x = m.pos.x, z = m.pos.z; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = 5 + (i % 3) * 3.2; after(i * 0.06, function () { rootSpike(x + Math.cos(a) * r, z + Math.sin(a) * r, 0, 'nature'); }); } V().shake(0.6, 0.8); V().sfx('boom', 1); if (inCircle(x, z, 14)) hitPlayer(m, 2.0, { slow: { t: 2.5, f: 0.5 } }); } }
  ];
  // ---- Ancient Root Titan ----
  SK.forest = [
    { id: 'summon', name: 'Panggil Akar', cd: 7, min: 0, max: 28, wind: 1.1, rec: 0.7, pose: 'raise',
      start: function (m, c) { for (let i = 0; i < 3; i++) circleAtPlayer(m, 2.8, 1.1 + i * 0.35, 0.9, 'nature', i ? { ox: rand(-5, 5), oz: rand(-5, 5) } : null); },
      fire: function (m, c) { V().sfx('rumble', 0.7); } },
    { id: 'punch', name: 'Pukulan Berat', cd: 5, min: 0, max: 8.5, wind: 1.0, rec: 0.8, pose: 'slam',
      start: function (m, c) { V().telegraph('cone', m.pos.x, m.pos.z, 9, Math.atan2(Math.sin(m.heading), Math.cos(m.heading)) * 0 + m.heading, 1.0, { half: 0.7 }); c.h = m.heading; c.x = m.pos.x; c.z = m.pos.z; },
      fire: function (m, c) { const x = c.x + Math.sin(c.h) * 4, z = c.z + Math.cos(c.h) * 4; themeBurst('nature', x, gh(x, z), z, true); V().shake(0.45, 0.5); V().sfx('boom', 0.9); if (inCone(c.x, c.z, Math.sin(c.h), Math.cos(c.h), 9, 0.7)) hitPlayer(m, 1.7); } },
    { id: 'ult', ult: true, name: 'Badai Daun', cd: 22, min: 0, max: 30, wind: 1.5, rec: 1.0, pose: 'roar',
      start: function (m, c) { V().telegraph('circle', m.pos.x, m.pos.z, 15, 0, 1.5); V().sfx('roar', 1); },
      fire: function (m, c) { const x = m.pos.x, z = m.pos.z, v = V(); v.ringWave(x, z, 0.5, 16, 0x6fd05a, 0.8, { opacity: 0.8 }); for (let k = 0; k < 40; k++) v.emit({ x: x + rand(-2, 2), y: gh(x, z) + rand(0.5, 3), z: z + rand(-2, 2), vx: Math.cos(k) * rand(8, 14), vy: rand(1, 5), vz: Math.sin(k) * rand(8, 14), life: 1.2, s0: 0.5, s1: 0.3, c0: 0x6fb04a, tex: 'leaf', add: false, spin: rand(-6, 6) }); v.shake(0.5, 0.8); v.sfx('whoosh', 1); if (inCircle(x, z, 15)) hitPlayer(m, 2.1, { slow: { t: 2.5, f: 0.5 } }); for (let i = 0; i < 4; i++) circleAtPlayer(m, 2.6, 0.9 + i * 0.3, 0.8, 'nature', { ox: rand(-6, 6), oz: rand(-6, 6) }); } }
  ];
  // ---- Abyssal Tide Serpent ----
  SK.reef = [
    { id: 'jet', name: 'Semburan Air', cd: 6, min: 3, max: 24, wind: 1.0, rec: 0.7, pose: 'rear',
      start: function (m, c) { const d = dirTo(m); c.d = d; c.x = m.pos.x; c.z = m.pos.z; V().telegraph('rect', c.x, c.z, 22, Math.atan2(d.x, d.z), 1.0, { width: 2.6 }); },
      fire: function (m, c) { const v = V(); V().sfx('splash', 0.9); for (let i = 0; i < 12; i++) after(i * 0.04, function () { for (let k = 0; k < 6; k++) { const t = rand(2, 22); v.emit({ x: c.x + c.d.x * t, y: gh(c.x, c.z) + 1.5 + rand(-0.5, 0.5), z: c.z + c.d.z * t, vx: c.d.x * 6, vz: c.d.z * 6, life: 0.5, s0: 0.5, s1: 0.2, c0: 0xbff0ff, tex: k % 2 ? 'drop' : 'bubble', add: false, a0: 0.9 }); } }); V().shake(0.25, 0.5); after(0.2, function () { if (inRect(c.x, c.z, c.d.x, c.d.z, 22, 2.6)) hitPlayer(m, 1.5, { slow: { t: 1.5, f: 0.6 } }); }); } },
    { id: 'wave', name: 'Gelombang Pasang', cd: 8, min: 0, max: 16, wind: 1.2, rec: 0.8, pose: 'rear',
      start: function (m, c) { c.h = m.heading; c.x = m.pos.x; c.z = m.pos.z; V().telegraph('cone', c.x, c.z, 16, c.h, 1.2, { half: 0.9 }); },
      fire: function (m, c) { const v = V(); v.sfx('splash', 1); v.shake(0.4, 0.6); for (let i = 1; i <= 5; i++) after(i * 0.08, function () { const x = c.x + Math.sin(c.h) * i * 3, z = c.z + Math.cos(c.h) * i * 3; J.Skills.splash(x, gh(x, z), z, 2.2); }); if (inCone(c.x, c.z, Math.sin(c.h), Math.cos(c.h), 16, 0.9)) hitPlayer(m, 1.6, { slow: { t: 2, f: 0.5 } }); } },
    { id: 'ult', ult: true, name: 'Pusaran Abyss', cd: 22, min: 0, max: 30, wind: 1.7, rec: 1.0, pose: 'roar',
      start: function (m, c) { const P = C.Player.pos; c.x = P.x; c.z = P.z; V().telegraph('circle', c.x, c.z, 9, 0, 1.7); V().sfx('roar', 1); },
      fire: function (m, c) { const y = gh(c.x, c.z); J.Skills.splashColumn(c.x, y, c.z, 1.5); V().shake(0.55, 0.8); if (inCircle(c.x, c.z, 9)) hitPlayer(m, 2.2, { slow: { t: 2.5, f: 0.5 } }); for (let i = 0; i < 4; i++) circleAtPlayer(m, 2.6, 1 + i * 0.3, 0.8, 'water', { ox: rand(-6, 6), oz: rand(-6, 6) }); } }
  ];
  // ---- Frostbound Behemoth ----
  SK.snow = [
    { id: 'shards', name: 'Tombak Es', cd: 6, min: 3, max: 24, wind: 1.0, rec: 0.7, pose: 'slam',
      start: function (m, c) { c.x = m.pos.x; c.z = m.pos.z; c.ang = Math.atan2(dirTo(m).x, dirTo(m).z); c.rays = [-0.35, 0, 0.35]; c.rays.forEach(function (o) { V().telegraph('rect', c.x, c.z, 18, c.ang + o, 1.0, { width: 2.2 }); }); },
      fire: function (m, c) { V().sfx('crack', 0.9); V().shake(0.3, 0.4); c.rays.forEach(function (o, k) { const dx = Math.sin(c.ang + o), dz = Math.cos(c.ang + o); for (let i = 1; i <= 6; i++) after(i * 0.07 + k * 0.03, function () { rootSpike(c.x + dx * i * 3, c.z + dz * i * 3, 0, 'ice'); }); }); after(0.2, function () { for (const o of c.rays) { if (inRect(c.x, c.z, Math.sin(c.ang + o), Math.cos(c.ang + o), 18, 2.2)) { hitPlayer(m, 1.2, { slow: { t: 1.5, f: 0.6 } }); break; } } }); } },
    { id: 'wave', name: 'Gelombang Beku', cd: 8, min: 0, max: 14, wind: 1.2, rec: 0.8, pose: 'raise',
      start: function (m, c) { V().telegraph('circle', m.pos.x, m.pos.z, 11, 0, 1.2); },
      fire: function (m, c) { const x = m.pos.x, z = m.pos.z, v = V(); v.ringWave(x, z, 0.5, 12, 0xbfefff, 0.8, { opacity: 0.9 }); v.ringWave(x, z, 0.5, 8, 0xffffff, 0.6, { opacity: 0.6 }); J.Skills.iceBurst(x, gh(x, z), z, 2.2); v.flash('#bfe8ff', 0.1, 0.2); v.shake(0.4, 0.6); v.sfx('crack', 1); if (inCircle(x, z, 11)) hitPlayer(m, 1.4, { slow: { t: 3, f: 0.35 } }); } },
    { id: 'ult', ult: true, name: 'Blizzard Penghancur', cd: 22, min: 0, max: 30, wind: 1.7, rec: 1.0, pose: 'roar',
      start: function (m, c) { V().telegraph('circle', m.pos.x, m.pos.z, 15, 0, 1.7); V().sfx('roar', 1); },
      fire: function (m, c) { const x = m.pos.x, z = m.pos.z, v = V(); v.ringWave(x, z, 0.5, 16, 0xbfefff, 0.9, { opacity: 0.9 }); v.flash('#cfe8ff', 0.14, 0.3); v.shake(0.55, 0.8); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = 5 + (i % 3) * 3.2; after(i * 0.06, function () { rootSpike(x + Math.cos(a) * r, z + Math.sin(a) * r, 0, 'ice'); }); } if (inCircle(x, z, 15)) hitPlayer(m, 2.1, { slow: { t: 3, f: 0.35 } }); } }
  ];
  // ---- Inferno Tyrant ----
  SK.volcano = [
    { id: 'breath', name: 'Semburan Api', cd: 6, min: 2, max: 14, wind: 1.0, rec: 0.9, pose: 'rear',
      start: function (m, c) { c.h = m.heading; c.x = m.pos.x; c.z = m.pos.z; V().telegraph('cone', c.x, c.z, 14, c.h, 1.0, { half: 0.55 }); },
      fire: function (m, c) { const v = V(); v.sfx('whoosh', 1); v.shake(0.2, 0.9); const hx = c.x, hz = c.z, ox = Math.sin(c.h), oz = Math.cos(c.h); let n = 0; J.Skills.job(function (dt) { n += dt; for (let k = 0; k < 8; k++) { const t = rand(1, 14), sp = rand(-0.3, 0.3); v.emit({ x: hx + ox * t + oz * sp * t * 0.5, y: gh(hx, hz) + 3 - t * 0.12 + rand(-0.4, 0.4), z: hz + oz * t - ox * sp * t * 0.5, vx: ox * 3, vz: oz * 3, vy: rand(0, 1.5), life: 0.55, s0: 0.8, s1: 2.0, c0: 0xffc14a, c1: 0xff3a0a, tex: 'flame' }); } return n > 0.9; }); for (let i = 0; i < 4; i++) after(0.15 + i * 0.22, function () { if (!m.dead && inCone(hx, hz, ox, oz, 14, 0.55)) hitPlayer(m, 0.55); }); } },
    { id: 'magma', name: 'Ledakan Magma', cd: 7, min: 0, max: 26, wind: 1.1, rec: 0.7, pose: 'raise',
      start: function (m, c) { for (let i = 0; i < 3; i++) circleAtPlayer(m, 3.2, 1.1 + i * 0.4, 1.0, 'fire', i ? { ox: rand(-6, 6), oz: rand(-6, 6) } : null); },
      fire: function (m, c) { V().sfx('rumble', 0.8); } },
    { id: 'ult', ult: true, name: 'Hujan Meteor', cd: 22, min: 0, max: 30, wind: 1.5, rec: 1.2, pose: 'roar',
      start: function (m, c) { V().sfx('roar', 1); },
      fire: function (m, c) { for (let i = 0; i < 9; i++) { const a = rand(0, TAU), r = rand(0, 12); circleAtPlayer(m, 3.0, 1.0 + i * 0.28, 1.2, 'fire', { ox: Math.cos(a) * r, oz: Math.sin(a) * r }); } V().shake(0.3, 0.6); } }
  ];
  // ---- Tempest Archon ----
  SK.sky = [
    { id: 'bolt', name: 'Sambaran Petir', cd: 5, min: 0, max: 30, wind: 1.0, rec: 0.6, pose: 'raise',
      start: function (m, c) { for (let i = 0; i < 3; i++) circleAtPlayer(m, 2.8, 0.9 + i * 0.3, 1.0, 'storm', i ? { ox: rand(-5, 5), oz: rand(-5, 5) } : null); },
      fire: function (m, c) { V().sfx('zap', 0.8); } },
    { id: 'dash', name: 'Terjang Petir', cd: 7, min: 5, max: 24, wind: 0.9, rec: 0.7, pose: 'slam',
      start: function (m, c) { const d = dirTo(m); c.d = d; c.x = m.pos.x; c.z = m.pos.z; c.len = Math.min(d.d + 3, 22); V().telegraph('rect', c.x, c.z, c.len, Math.atan2(d.x, d.z), 0.9, { width: 3 }); V().sfx('charge', 0.8); },
      fire: function (m, c) { const v = V(), a = new T.Vector3(c.x, gh(c.x, c.z) + 2, c.z), nx = c.x + c.d.x * c.len, nz = c.z + c.d.z * c.len, b = new T.Vector3(nx, gh(nx, nz) + 2, nz); v.bolt(a, b, { color: 0xfff08a, width: 0.35, segs: 10, jit: 1.2, branches: 4, life: 0.5 }); v.flash('#e0eaff', 0.2, 0.2); v.sfx('thunder', 0.9); v.shake(0.35, 0.4); if (inRect(c.x, c.z, c.d.x, c.d.z, c.len, 3)) hitPlayer(m, 1.5); m.dashTo = { x: nx, z: nz, t: 0.25 }; } },
    { id: 'ult', ult: true, name: 'Badai Archon', cd: 22, min: 0, max: 32, wind: 1.5, rec: 1.0, pose: 'roar',
      start: function (m, c) { V().sfx('roar', 1); V().telegraph('circle', m.pos.x, m.pos.z, 12, 0, 1.5); },
      fire: function (m, c) { for (let i = 0; i < 12; i++) { const a = rand(0, TAU), r = rand(0, 11); circleAtPlayer(m, 2.6, 0.7 + i * 0.22, 1.0, 'storm', { ox: Math.cos(a) * r, oz: Math.sin(a) * r }); } V().flash('#cfe0ff', 0.14, 0.2); } }
  ];

  /* =====================================================
     J.Bosses  (API untuk rpg.js)
     ===================================================== */
  const Bosses = {
    DEFS: DEFS, SK: SK, bar: null,
    bind: function (ctx) { C = ctx; },

    build: function (islandId) { return DEFS[islandId].build; },

    state: function (m) {
      return m.bs || (m.bs = { cd: {}, gcd: 2.0, hit: 0, t: Math.random() * 6, pose: null, poseT: 0, ultCd: 6, lean: 0, ph2: false });
    },

    /* AI: dipanggil saat boss mengejar. true = mulai skill */
    tryCast: function (m, dp) {
      const bs = this.state(m), set = SK[m.def.kind]; if (m.cast && m.state !== 'cast') m.cast = null; if (!set || bs.gcd > 0 || m.cast) return false;
      if (dp > 36 || C.Stats.dead) return false;
      const ph = this.checkPhase(m); if (m.cast) return false;
      let ok = set.filter(function (s) { return (bs.cd[s.id] || 0) <= 0 && dp >= s.min && dp <= s.max && (s.ph || 1) <= ph && (!s.ult || (ph >= 2 && bs.ultCd <= 0)) && (!s.fin || (ph >= 3 && (bs.finCd || 0) <= 0)); });
      if (!ok.length) return false;
      if (ok.length > 1 && bs.last) { const alt = ok.filter(function (s) { return s.id !== bs.last; }); if (alt.length) ok = alt; }
      const fin = ok.find(function (s) { return s.fin; }), ult = ok.find(function (s) { return s.ult; });
      let pick;
      if (ph === 1) { const order = set.map(function (s) { return s.id; }), li = order.indexOf(bs.last); pick = ok.slice().sort(function (a, b) { return ((order.indexOf(a.id) - li + 99) % 99) - ((order.indexOf(b.id) - li + 99) % 99); })[0]; }   // fase 1: pola berurutan, bisa dipelajari
      else pick = ok[Math.floor(Math.random() * ok.length)];
      const sk = fin || ult || pick; bs.last = sk.id;
      m.cast = { sk: sk, t: 0, fired: false, c: {} };
      m.state = 'cast'; m.windT = sk.wind;
      bs.cd[sk.id] = sk.cd; if (sk.ult) bs.ultCd = sk.cd; if (sk.fin) bs.finCd = sk.cd; bs.pose = sk.pose; bs.poseT = sk.wind + 0.5;
      try { sk.start(m, m.cast.c); } catch (e) { console.error('[Boss]', e); }
      if (!sk.ult) V().sfx('roar', 0.45);
      return true;
    },
    castUpdate: function (m, dt) {
      const c = m.cast, bs = this.state(m);
      if (!c) { m.state = 'chase'; return; }
      c.t += dt;
      const P = C.Player.pos; if (!c.fired && c.sk.id !== 'dash') { const dx = P.x - m.pos.x, dz = P.z - m.pos.z; m.heading = J.util.lerpAngle(m.heading, Math.atan2(dx, dz), J.util.smooth(dt, c.t < c.sk.wind * 0.5 ? 6 : 0)); }
      if (!c.fired && c.t >= c.sk.wind) { c.fired = true; bs.pose = 'strike'; bs.poseT = 0.5; try { c.sk.fire(m, c.c); } catch (e) { console.error('[Boss]', e); } }
      if (c.fired && c.t >= c.sk.wind + c.sk.rec) { m.cast = null; m.state = 'chase'; m.atkCd = Math.max(m.atkCd, 0.9); bs.gcd = (1.4 + Math.random()) * ((bs.phase || 1) === 1 ? 1 : (bs.phase === 2 ? 0.7 : 0.5)); }
      if (m.dashTo) { const d = m.dashTo; d.t -= dt; const dx = d.x - m.pos.x, dz = d.z - m.pos.z, l = Math.hypot(dx, dz); if (l > 0.5 && d.t > 0) { m.pos.x += dx / l * Math.min(l, 60 * dt); m.pos.z += dz / l * Math.min(l, 60 * dt); } else m.dashTo = null; }
    },

    /* serangan dasar (pengganti strike monster biasa) */
    basic: function (m) {
      const k = m.def.kind, th = DEFS[k].theme;
      m.slamT = 0.5; this.state(m).pose = 'strike'; this.state(m).poseT = 0.5;
      if (k === 'reef') { const x = m.pos.x + Math.sin(m.heading) * 4, z = m.pos.z + Math.cos(m.heading) * 4; J.Skills.splash(x, gh(x, z), z, 1.5); V().shake(0.25, 0.3); if (inCircle(x, z, 5)) hitPlayer(m, 1.0); }
      else if (k === 'sky') { const x = m.pos.x + Math.sin(m.heading) * 3.5, z = m.pos.z + Math.cos(m.heading) * 3.5; J.Skills.strikeAt(x, z, { branches: 2, width: 0.18 }); V().shake(0.25, 0.3); if (inCircle(x, z, 4.5)) hitPlayer(m, 1.0); }
      else slam(m, 5.2, 1.0, th);
    },

    onHurt: function (m) { this.state(m).hit = 0.28; if (m.hp > 0) this.checkPhase(m); if (Math.random() < 0.25) V().sfx('hit', 0.3); },

    onDeath: function (m) { m.cast = null; this.deathStart(m); this.updateBar(true); },

    /* =====  Animasi  ===== */
    animate: function (m, dt) {
      const bs = this.state(m), p = m.parts, def = DEFS[m.def.kind], sm = J.util.smooth;
      m.phase += dt * (m.moving ? 5 : 1.6) * (1 + 0.18 * ((bs.phase || 1) - 1));
      if (m.riseT > 0) this.riseAnim(m, dt); else if (bs.phase > 1) this.rageAnim(m, dt);
      bs.t += dt; bs.hit = Math.max(0, bs.hit - dt); bs.poseT = Math.max(0, bs.poseT - dt); bs.gcd = Math.max(0, bs.gcd - dt); bs.ultCd = Math.max(0, bs.ultCd - dt); bs.finCd = Math.max(0, (bs.finCd || 0) - dt);
      for (const k in bs.cd) if (bs.cd[k] > 0) bs.cd[k] -= dt;
      const pose = bs.poseT > 0 ? bs.pose : null, k = sm(dt, 12);
      const hitK = bs.hit / 0.28;
      if (p.serpent) { this.animSerpent(m, bs, dt, pose, hitK); }
      else if (p.archon) { this.animArchon(m, bs, dt, pose, hitK); }
      else {
        const s = Math.sin(m.phase), walk = m.moving ? 1 : 0;
        p.legL.rotation.x += (s * 0.55 * walk - p.legL.rotation.x) * k; p.legR.rotation.x += (-s * 0.55 * walk - p.legR.rotation.x) * k;
        let armT = -s * 0.4 * walk + Math.sin(bs.t * 1.4) * 0.06, armTR = armT, torsoX = 0.04 * Math.sin(bs.t * 1.6) + (m.moving ? 0.1 : 0), headX = 0;
        if (pose === 'slam') { armT = armTR = bs.poseT > 0.3 ? -2.5 : 0.9; torsoX = bs.poseT > 0.3 ? -0.18 : 0.35; }
        else if (pose === 'strike') { armT = armTR = 0.9; torsoX = 0.35; }
        else if (pose === 'raise') { armT = armTR = -2.9; torsoX = -0.12; headX = -0.25; }
        else if (pose === 'rear') { armT = armTR = -1.2; torsoX = -0.35; headX = -0.3; }
        else if (pose === 'roar') { armT = armTR = -2.3 + Math.sin(bs.t * 30) * 0.08; torsoX = -0.3; headX = -0.45; }
        torsoX -= hitK * 0.25;
        p.armL.rotation.x += (armT - p.armL.rotation.x) * k; p.armR.rotation.x += (armTR - p.armR.rotation.x) * k;
        p.armL.rotation.z = -0.05 - (pose === 'roar' ? 0.5 : 0); p.armR.rotation.z = 0.05 + (pose === 'roar' ? 0.5 : 0);
        p.torso.rotation.x += (torsoX - p.torso.rotation.x) * k; p.head.rotation.x += (headX - p.head.rotation.x) * k;
        p.torso.scale.y = 1 + Math.sin(bs.t * 1.8) * 0.012 + hitK * 0.03;
        const core = m.group.userData.core; if (core) core.scale.setScalar(0.55 * (0.85 + 0.3 * Math.sin(bs.t * 4)));
        if (p.crown) p.crown.forEach(function (f) { f.scale.y = (1.6 + (f.userData.ph % 2) * 0.6) * (0.8 + 0.3 * Math.sin(bs.t * 12 + f.userData.ph)); });
        m.group.position.y += Math.abs(Math.sin(m.phase)) * 0.08 * walk;
      }
      this.ambient(m, def, dt);
      if ((bs.phase || 1) > 1 && m.group.userData.eyes) m.group.userData.eyes.forEach(function (e) { e.scale.y = 0.2 + 0.05 * Math.sin(bs.t * 12); });
    },
    animSerpent: function (m, bs, dt, pose, hitK) {
      const p = m.parts, segs = p.segs, N = segs.length, ph = m.phase;
      // tubuh berbaring di tanah membentuk S, leher terangkat dan kepala menjulang
      const lift = pose === 'rear' || pose === 'roar' ? 1.25 : (pose === 'strike' || pose === 'slam' ? 0.55 : 1.0);
      bs.liftS = (bs.liftS == null ? 1 : bs.liftS) + (lift - (bs.liftS == null ? 1 : bs.liftS)) * J.util.smooth(dt, 8);
      for (let i = 0; i < N; i++) {
        const t = i / (N - 1), idx = i; // segs[0] = leher paling tebal tepat di belakang kepala; ekor di belakang (dulu urutannya terbalik sehingga kepala jatuh di ujung ekor)
        const u = idx / (N - 1);
        const z = -u * 20 + 1.5, neck = Math.max(0, 1 - u * 4.2);
        const y = 1.4 + neck * neck * 4.6 * bs.liftS + Math.sin(ph * 2 + u * 7) * 0.12;
        const x = Math.sin(ph * 1.4 + u * 7) * (0.8 + u * 3.4) * (m.moving ? 1.3 : 0.8);
        segs[i].position.set(x, y, z - neck * 2.4 * (1 - bs.liftS) * -1);
        const nx = Math.sin(ph * 1.4 + (u + 0.02) * 7) * (0.8 + (u + 0.02) * 3.4) - x;
        segs[i].rotation.y = Math.atan2(nx, -0.4 * 20 * 0.02 * -1) * 0.6; segs[i].rotation.x = -neck * 0.5;
      }
      const hsg = segs[0]; p.head.position.set(hsg.position.x, hsg.position.y + 0.3, hsg.position.z + 1.8);
      p.head.rotation.x = 0.25 - (pose === 'rear' ? 0.6 : 0) + (pose === 'strike' ? 0.5 : 0) - hitK * 0.4; p.head.rotation.y = Math.sin(bs.t * 0.8) * 0.2;
      p.jaw.rotation.x = (pose === 'rear' || pose === 'roar' ? 0.5 : 0.08 + 0.05 * Math.sin(bs.t * 2)) ;
    },
    animArchon: function (m, bs, dt, pose, hitK) {
      const p = m.parts, k = J.util.smooth(dt, 10);
      p.float.position.y = 3.0 + Math.sin(bs.t * 1.6) * 0.45 + (m.moving ? 0.25 : 0);
      p.halo.rotation.z += dt * 1.6; p.halo2.rotation.z -= dt * 2.4; p.halo.rotation.x = 0.2 * Math.sin(bs.t);
      p.wings.forEach(function (w, i) { w.rotation.z = (i ? -1 : 1) * (0.1 + 0.12 * Math.sin(bs.t * 3)) * -1; });
      let armT = 0.3 * Math.sin(bs.t * 1.5), torsoX = m.moving ? 0.2 : 0, headX = 0;
      if (pose === 'raise' || pose === 'roar') { armT = -2.7; torsoX = -0.25; headX = -0.3; }
      else if (pose === 'slam') { armT = bs.poseT > 0.3 ? -2.2 : 1.0; torsoX = bs.poseT > 0.3 ? -0.2 : 0.5; }
      else if (pose === 'strike') { armT = 1.0; torsoX = 0.4; }
      torsoX -= hitK * 0.25;
      p.armL.rotation.x += (armT - p.armL.rotation.x) * k; p.armR.rotation.x += (armT - p.armR.rotation.x) * k;
      p.torso.rotation.x += (torsoX - p.torso.rotation.x) * k; p.head.rotation.x += (headX - p.head.rotation.x) * k;
      if (Math.random() < dt * 8 && V().q() > 0.5) { const a = rand(0, TAU); V().emit({ x: m.pos.x + Math.cos(a) * 2.5, y: m.pos.y + rand(2, 9), z: m.pos.z + Math.sin(a) * 2.5, vx: rand(-2, 2), vy: rand(-1, 2), vz: rand(-2, 2), life: 0.25, s0: 0.4, s1: 0.05, c0: 0xfff6a0, tex: 'spark' }); }
    },
    ambient: function (m, def, dt) {
      const v = V(); if (v.q() < 0.5 || Math.random() > dt * 5) return;
      const x = m.pos.x + rand(-2.5, 2.5), z = m.pos.z + rand(-2.5, 2.5), y = m.pos.y + rand(0.5, 8);
      if (def.theme === 'fire') v.emit({ x: x, y: y, z: z, vy: 2.2, life: 1.2, s0: 0.2, s1: 0.03, c0: 0xffa030, c1: 0xff3a0a, tex: 'ember' });
      else if (def.theme === 'ice') v.emit({ x: x, y: y, z: z, vy: -0.8, life: 1.6, s0: 0.2, s1: 0.1, c0: 0xdff8ff, tex: 'ember', add: false });
      else if (def.theme === 'water') v.emit({ x: x, y: m.pos.y + rand(0.5, 3), z: z, vy: 1, life: 1.2, s0: 0.2, s1: 0.3, c0: 0xdff8ff, tex: 'bubble', add: false, a0: 0.7 });
      else if (def.theme === 'nature') v.emit({ x: x, y: y, z: z, vx: 0.8, vy: -0.6, life: 2, s0: 0.35, s1: 0.3, c0: 0x6fb04a, tex: 'leaf', add: false, spin: rand(-3, 3) });
    },

    /* =====  HP BAR BOSS  ===== */
    initBar: function () {
      this.bar = document.getElementById('bossBar'); if (!this.bar) return;
      this.barName = this.bar.querySelector('.bb-name'); this.barFill = this.bar.querySelector('.bb-fill'); this.barTrail = this.bar.querySelector('.bb-trail'); this.barText = this.bar.querySelector('.bb-text'); this.barTitle = this.bar.querySelector('.bb-title');
    },
    updateBar: function (forceHide) {
      if (!this.bar) return;
      let best = null, bd = Infinity;
      if (!forceHide && !C.Arena.active && !C.Stats.dead) {
        for (const m of C.Monsters.list) {
          if (!m.def.boss || m.dead) continue;
          const d = Math.hypot(m.pos.x - C.Player.pos.x, m.pos.z - C.Player.pos.z);
          const engaged = (m.state === 'chase' || m.state === 'windup' || m.state === 'cast') && d < Math.max(45, m.def.detect * 2.2);
          if (engaged && d < bd) { bd = d; best = m; }
        }
      }
      if (!best) { if (this.shown) { this.bar.classList.remove('show'); this.shown = false; this.cur = null; } return; }
      if (this.cur !== best) { this.cur = best; this.barName.textContent = best.def.name; this.barTitle.textContent = best.def.bossTitle || 'BOSS'; this.bar.style.setProperty('--bc', '#' + DEFS[best.def.kind].color.toString(16).padStart(6, '0')); }
      if (!this.shown) { this.bar.classList.add('show'); this.shown = true; }
      const pct = clamp(best.hp / best.maxHp, 0, 1) * 100, txt = Math.max(0, Math.ceil(best.hp)) + ' / ' + best.maxHp;
      if (this._pct !== pct) { this.barFill.style.width = pct.toFixed(2) + '%'; this._pct = pct; }
      if (this._txt !== txt) { this.barText.textContent = txt; this._txt = txt; }
      this._trail = this._trail == null ? pct : this._trail; this._trail += (pct - this._trail) * 0.08; if (this._trail < pct) this._trail = pct; this.barTrail.style.width = this._trail.toFixed(2) + '%';
      this.bar.classList.toggle('rage', best.hp < best.maxHp * 0.5);
    },
    update: function (dt) { this.updateBar(false); if (this.tick2) this.tick2(dt); }
  };

  Bosses.H = { dirTo: dirTo, hitPlayer: hitPlayer, inCircle: inCircle, inRect: inRect, themeBurst: themeBurst, rootSpike: rootSpike, circleAtPlayer: circleAtPlayer, after: after, DEFS: DEFS, L: L, add: add, pivot: pivot };
  J.Bosses = Bosses;
})();
