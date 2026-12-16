/* ==========================================================
   JKM: ELEMENTAL WORLD - V1.2.0  |  minions.js
   Anak buah boss: 18 jenis (3 per pulau), 3 tingkat (Normal / Elite /
   Guardian), model & tekstur sendiri, animasi idle/jalan/serang,
   skill khusus, AI kejar + kembali ke area jaga (memakai AI Monsters).
   Jumlah dibatasi (6 per pulau) dan disembunyikan bila jauh.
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
  const H = () => J.Bosses.H;

  /* ---------- definisi jenis ----------
     style: 'biped' | 'quad' | 'wraith' ; skills: id skill (lihat SKILLS) */
  const TYPES = {
    // ===== HOME =====
    rootguard:  { island: 'home', name: 'Root Guardian', style: 'biped', tex: 'bark', c1: 0x6b4a2f, c2: 0x3f7a35, glow: 0x9fe05a, hp: 330, dmg: 20, size: 1.25, speed: 2.4, range: 2.8, theme: 'nature', weak: 'fire', skills: ['slam', 'rootline', 'rootnova'], acc: 'antler' },
    forestalk:  { island: 'home', name: 'Forest Stalker', style: 'quad', tex: 'bark', c1: 0x4c6a3a, c2: 0x2b3a22, glow: 0xc5ff7a, hp: 210, dmg: 17, size: 0.95, speed: 4.6, range: 2.2, theme: 'nature', weak: 'fire', skills: ['leap', 'rootline'], acc: 'tail' },
    sprout:     { island: 'home', name: 'Ancient Sprout', style: 'biped', tex: 'leaf', c1: 0x59b04a, c2: 0x2f6b2a, glow: 0xfff08a, hp: 160, dmg: 14, size: 0.8, speed: 2.8, range: 11, ranged: true, theme: 'nature', weak: 'fire', skills: ['seed', 'heal'], acc: 'bloom' },
    // ===== FOREST =====
    thornbeast: { island: 'forest', name: 'Thorn Beast', style: 'quad', tex: 'bark', c1: 0x3f5a2a, c2: 0x241a10, glow: 0xff8a3a, hp: 480, dmg: 28, size: 1.3, speed: 4.2, range: 2.6, theme: 'nature', weak: 'fire', skills: ['charge', 'thornnova', 'leap'], acc: 'spikes' },
    rootwar:    { island: 'forest', name: 'Root Warrior', style: 'biped', tex: 'bark', c1: 0x5a3c22, c2: 0x2e5a2a, glow: 0x9fe05a, hp: 520, dmg: 30, size: 1.3, speed: 2.8, range: 3.0, theme: 'nature', weak: 'fire', skills: ['slam', 'rootline', 'combo'], acc: 'club' },
    sentinel:   { island: 'forest', name: 'Forest Sentinel', style: 'biped', tex: 'leaf', c1: 0x3a6a3a, c2: 0x1c2e20, glow: 0xbfff6a, hp: 400, dmg: 32, size: 1.45, speed: 2.2, range: 14, ranged: true, theme: 'nature', weak: 'fire', skills: ['volley', 'rootline', 'heal'], acc: 'bow' },
    // ===== REEF =====
    abguard:    { island: 'reef', name: 'Abyssal Guardian', style: 'biped', tex: 'scale', c1: 0x2a78b8, c2: 0x123a60, glow: 0x7fe9ff, hp: 700, dmg: 38, size: 1.35, speed: 2.8, range: 3.4, theme: 'water', weak: 'lightning', skills: ['thrust', 'slam', 'wavenova'], acc: 'trident' },
    coralbeast: { island: 'reef', name: 'Coral Beast', style: 'quad', tex: 'rock', c1: 0xd9607a, c2: 0x7a2a48, glow: 0xffd0e0, hp: 780, dmg: 36, size: 1.4, speed: 3.2, range: 2.8, theme: 'water', weak: 'lightning', skills: ['slam', 'shell', 'charge'], acc: 'coral' },
    hunter:     { island: 'reef', name: 'Deep Sea Hunter', style: 'biped', tex: 'scale', c1: 0x1f5a7a, c2: 0x0c2a40, glow: 0xffe35a, hp: 560, dmg: 40, size: 1.15, speed: 3.6, range: 13, ranged: true, theme: 'water', weak: 'lightning', skills: ['harpoon', 'leap', 'volley'], acc: 'fin' },
    // ===== SNOW =====
    frostwolf:  { island: 'snow', name: 'Frost Wolf', style: 'quad', tex: 'ice', c1: 0xcfe8f5, c2: 0x6a8aa8, glow: 0x9fe8ff, hp: 760, dmg: 42, size: 1.1, speed: 5.4, range: 2.4, theme: 'ice', weak: 'fire', skills: ['leap', 'frostnova'], acc: 'tail' },
    iceguard:   { island: 'snow', name: 'Ice Guardian', style: 'biped', tex: 'ice', c1: 0x8fd4ee, c2: 0x3a6a9a, glow: 0xdff8ff, hp: 980, dmg: 46, size: 1.5, speed: 2.4, range: 3.2, theme: 'ice', weak: 'fire', skills: ['slam', 'frostnova', 'shardline'], acc: 'crystal' },
    frozenwar:  { island: 'snow', name: 'Frozen Warrior', style: 'biped', tex: 'ice', c1: 0x7a9ab8, c2: 0x2a3a58, glow: 0xaef0ff, hp: 860, dmg: 48, size: 1.3, speed: 3.2, range: 3.0, theme: 'ice', weak: 'fire', skills: ['combo', 'shardline', 'dashcut'], acc: 'sword' },
    // ===== VOLCANO =====
    magmabeast: { island: 'volcano', name: 'Magma Beast', style: 'quad', tex: 'magma', c1: 0x3a2018, c2: 0xff5a14, glow: 0xffa030, hp: 1100, dmg: 54, size: 1.5, speed: 4.0, range: 2.8, theme: 'fire', weak: 'water', skills: ['charge', 'firenova', 'leap'], acc: 'spikes' },
    lavaguard:  { island: 'volcano', name: 'Lava Guardian', style: 'biped', tex: 'magma', c1: 0x4a2a1c, c2: 0xff6a1a, glow: 0xffc14a, hp: 1350, dmg: 58, size: 1.6, speed: 2.4, range: 3.4, theme: 'fire', weak: 'water', skills: ['slam', 'firenova', 'lavaline'], acc: 'crown' },
    infwar:     { island: 'volcano', name: 'Inferno Warrior', style: 'biped', tex: 'magma', c1: 0x2a1a18, c2: 0xff3a0a, glow: 0xffe08a, hp: 1180, dmg: 62, size: 1.35, speed: 3.6, range: 3.0, theme: 'fire', weak: 'water', skills: ['dashcut', 'combo', 'firenova'], acc: 'sword' },
    // ===== SKY =====
    wraith:     { island: 'sky', name: 'Storm Wraith', style: 'wraith', tex: 'cloud', c1: 0xcfd8ff, c2: 0x5a6aa8, glow: 0xffee66, hp: 1050, dmg: 66, size: 1.2, speed: 4.0, range: 15, ranged: true, theme: 'storm', weak: 'earth', skills: ['bolt', 'blink', 'volley'], acc: 'halo' },
    thunderg:   { island: 'sky', name: 'Thunder Guardian', style: 'biped', tex: 'plate', c1: 0xd8c070, c2: 0x2a2a3a, glow: 0xfff08a, hp: 1500, dmg: 72, size: 1.6, speed: 2.6, range: 3.4, theme: 'storm', weak: 'earth', skills: ['slam', 'thundernova', 'boltline'], acc: 'halo' },
    skysent:    { island: 'sky', name: 'Sky Sentinel', style: 'biped', tex: 'plate', c1: 0xeaeaff, c2: 0x6a7ac0, glow: 0xaaf0ff, hp: 1300, dmg: 70, size: 1.4, speed: 3.4, range: 3.2, theme: 'storm', weak: 'earth', skills: ['thrust', 'dashcut', 'boltline'], acc: 'wings' }
  };
  const TIERS = {
    normal:   { label: '', hp: 1, dmg: 1, scale: 1, exp: 1, respawn: 60, nSk: 2, ring: 0 },
    elite:    { label: 'Elite ', hp: 2.2, dmg: 1.3, scale: 1.18, exp: 2.2, respawn: 90, nSk: 3, ring: 0xffa030 },
    guardian: { label: 'Guardian ', hp: 4.2, dmg: 1.6, scale: 1.4, exp: 4.5, respawn: 150, nSk: 9, ring: 0xffe14a }
  };
  const DEF_BY_TIER = { normal: 0, elite: 0.06, guardian: 0.12 };

  /* ---------- model ---------- */
  function mats(t) {
    const v = V(), tex = t.tex === 'rock' ? v.rockTex && v.rockTex() : t.tex === 'magma' ? v.magmaTex && v.magmaTex() : t.tex === 'plate' ? v.plateTex && v.plateTex(t.c1, t.glow) : (['bark', 'scale', 'ice', 'cloud', 'leaf'].indexOf(t.tex) >= 0 ? v.tex(t.tex) : null);
    const main = v.lit(t.tex === 'plate' ? 0xffffff : 0xffffff, tex, { color: t.tex === 'plate' ? 0xffffff : t.c1, flatShading: true, roughness: 0.9, emissive: t.tex === 'magma' ? 0x4a1a00 : 0x000000 });
    const dark = v.lit(t.c2, null, { flatShading: true, roughness: 0.95, emissive: t.tex === 'magma' ? 0x2a0c00 : 0x000000 });
    const glow = new T.MeshBasicMaterial({ color: t.glow });
    main.userData.be = main.emissive ? main.emissive.getHex() : 0; dark.userData.be = dark.emissive ? dark.emissive.getHex() : 0;
    return { main: main, dark: dark, glow: glow };
  }
  function box(parent, g, m, x, y, z, sx, sy, sz, rx, ry, rz) { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0); parent.add(o); return o; }
  function piv(parent, x, y, z) { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; }
  let G = null;
  function geos() { if (!G) { const v = V().G; G = { box: v.box || new T.BoxGeometry(1, 1, 1), cone: v.cone6 || new T.ConeGeometry(0.5, 1, 6), ico: v.ico || new T.IcosahedronGeometry(0.5, 0), sph: v.sphere || new T.SphereGeometry(0.5, 8, 6), cyl: v.cyl || new T.CylinderGeometry(0.5, 0.5, 1, 7), octa: v.octa || new T.OctahedronGeometry(0.5, 0) }; } return G; }

  function accessory(t, a, M, body, head, armR, g) {
    const acc = t.acc, k = geos();
    if (acc === 'antler') for (const s of [-1, 1]) { box(head, k.cone, M.main, s * 0.3, 0.55, 0, 0.1, 0.8, 0.1, 0, 0, -s * 0.5); box(head, k.cone, M.main, s * 0.55, 0.85, 0, 0.07, 0.5, 0.07, 0, 0, -s * 0.9); }
    else if (acc === 'bloom') for (let i = 0; i < 6; i++) box(head, k.cone, M.glow, Math.cos(i) * 0.35, 0.55, Math.sin(i) * 0.35, 0.18, 0.5, 0.06, 0.4, i, 0);
    else if (acc === 'club') { box(armR, k.cyl, M.dark, 0, -1.2, 0.3, 0.28, 1.4, 0.28, 0.4, 0, 0); box(armR, k.ico, M.main, 0, -1.9, 0.6, 0.9, 0.9, 0.9); }
    else if (acc === 'bow') { box(armR, k.cyl, M.dark, 0, -1.0, 0.4, 0.07, 2.0, 0.07, 0, 0, 0); box(armR, k.cone, M.glow, 0, -1.0, 0.4, 0.2, 1.8, 0.1, 0, 0, 0); }
    else if (acc === 'trident') { box(armR, k.cyl, M.dark, 0, -1.3, 0.3, 0.08, 3.0, 0.08, 0.2, 0, 0); for (const s of [-1, 0, 1]) box(armR, k.cone, M.glow, s * 0.25, -2.9, 0.6, 0.12, 0.7, 0.12, 0.2, 0, 0); }
    else if (acc === 'sword') { box(armR, k.box, M.glow, 0, -1.6, 0.3, 0.12, 2.2, 0.3, 0.3, 0, 0); box(armR, k.box, M.dark, 0, -0.6, 0.3, 0.6, 0.12, 0.2, 0.3, 0, 0); }
    else if (acc === 'crown') for (let i = 0; i < 5; i++) box(head, k.cone, M.glow, (i - 2) * 0.22, 0.6, 0, 0.12, 0.6 + (2 - Math.abs(i - 2)) * 0.15, 0.12);
    else if (acc === 'crystal') for (const s of [-1, 1]) { box(body, k.octa, M.glow, s * 0.95, 0.7, -0.1, 0.4, 1.1, 0.4, 0, 0, s * 0.3); }
    else if (acc === 'halo') { const h = new T.Mesh(new T.TorusGeometry(0.7, 0.06, 5, 16), M.glow); h.position.set(0, 0.95, 0); h.rotation.x = Math.PI / 2; head.add(h); g.userData.halo = h; }
    else if (acc === 'wings') for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(body, k.cone, M.main, s * (0.7 + i * 0.35), 0.5 - i * 0.28, -0.5, 0.1, 1.6 - i * 0.2, 0.3, 0, 0, -s * (1.1 + i * 0.12));
    else if (acc === 'spikes') for (let i = 0; i < 5; i++) box(body, k.cone, M.glow, 0, 0.55, (i - 2) * 0.45, 0.16, 0.7, 0.16);
    else if (acc === 'coral') for (let i = 0; i < 4; i++) box(body, k.cone, M.glow, (i % 2 ? 1 : -1) * 0.35, 0.6, (i - 1.5) * 0.45, 0.2, 0.9, 0.2, 0, 0, (i % 2 ? -1 : 1) * 0.3);
  }

  function buildBiped(t) {
    const k = geos(), M = mats(t), g = new T.Group(), s = t.size;
    const root = piv(g, 0, 0, 0); root.scale.setScalar(s);
    const body = piv(root, 0, 1.45, 0); box(body, k.box, M.main, 0, 0, 0, 0.95, 1.15, 0.6); box(body, k.box, M.dark, 0, -0.5, 0, 1.0, 0.3, 0.64); box(body, k.ico, M.glow, 0, 0.1, 0.34, 0.26, 0.26, 0.12);
    for (const sx of [-1, 1]) box(body, k.ico, M.dark, sx * 0.62, 0.55, 0, 0.55, 0.4, 0.55);
    const head = piv(body, 0, 0.95, 0.03); box(head, k.box, M.main, 0, 0, 0, 0.62, 0.58, 0.58); box(head, k.box, M.glow, -0.15, 0.05, 0.3, 0.14, 0.09, 0.05); box(head, k.box, M.glow, 0.15, 0.05, 0.3, 0.14, 0.09, 0.05);
    const armL = piv(body, -0.68, 0.45, 0), armR = piv(body, 0.68, 0.45, 0);
    for (const a of [armL, armR]) { box(a, k.box, M.main, 0, -0.55, 0, 0.34, 1.1, 0.34); box(a, k.ico, M.dark, 0, -1.15, 0, 0.42, 0.42, 0.42); }
    const legL = piv(root, -0.28, 0.95, 0), legR = piv(root, 0.28, 0.95, 0);
    for (const l of [legL, legR]) { box(l, k.box, M.dark, 0, -0.45, 0, 0.38, 0.95, 0.4); box(l, k.box, M.main, 0, -0.95, 0.08, 0.46, 0.2, 0.6); }
    accessory(t, t.acc, M, body, head, armR, g);
    return { group: g, mats: [M.main, M.dark, M.glow], parts: { armL: armL, armR: armR, legL: legL, legR: legR, head: head, body: body, root: root, halo: g.userData.halo } };
  }
  function buildQuad(t) {
    const k = geos(), M = mats(t), g = new T.Group(), s = t.size;
    const root = piv(g, 0, 0, 0); root.scale.setScalar(s);
    const body = piv(root, 0, 0.95, 0); box(body, k.ico, M.main, 0, 0, 0, 0.8, 0.7, 1.5); box(body, k.ico, M.dark, 0, -0.1, -0.5, 0.7, 0.6, 0.8);
    const head = piv(body, 0, 0.3, 0.95); box(head, k.box, M.main, 0, 0, 0.1, 0.55, 0.5, 0.6); box(head, k.cone, M.dark, 0, -0.1, 0.55, 0.3, 0.45, 0.3, Math.PI / 2, 0, 0); box(head, k.box, M.glow, -0.16, 0.12, 0.35, 0.1, 0.08, 0.05); box(head, k.box, M.glow, 0.16, 0.12, 0.35, 0.1, 0.08, 0.05);
    for (const sx of [-1, 1]) box(head, k.cone, M.dark, sx * 0.2, 0.35, -0.05, 0.12, 0.35, 0.12);
    const tail = piv(body, 0, 0.1, -0.85); box(tail, k.cone, M.main, 0, 0, -0.4, 0.2, 1.0, 0.2, -Math.PI / 2, 0, 0);
    const legL = piv(root, 0, 0.7, 0), legR = piv(root, 0, 0.7, 0), armL = piv(root, 0, 0.7, 0), armR = piv(root, 0, 0.7, 0);
    const leg = (p, x, z) => { const l = piv(p, x, 0, z); box(l, k.box, M.dark, 0, -0.35, 0, 0.24, 0.8, 0.26); return l; };
    leg(legL, -0.38, 0.6); leg(legL, 0.38, -0.6); leg(legR, 0.38, 0.6); leg(legR, -0.38, -0.6);
    accessory(t, t.acc, M, body, head, armR, g);
    return { group: g, mats: [M.main, M.dark, M.glow], parts: { armL: armL, armR: armR, legL: legL, legR: legR, head: head, body: body, tail: tail, root: root, quad: true } };
  }
  function buildWraith(t) {
    const k = geos(), M = mats(t), g = new T.Group(), s = t.size;
    const root = piv(g, 0, 0, 0); root.scale.setScalar(s); const fl = piv(root, 0, 2.0, 0);
    const body = piv(fl, 0, 0, 0); box(body, k.cone, M.main, 0, -0.6, 0, 0.9, 2.2, 0.8, Math.PI, 0, 0); box(body, k.ico, M.main, 0, 0.35, 0, 0.9, 0.9, 0.7);
    const wm = new T.MeshBasicMaterial({ color: t.glow, transparent: true, opacity: 0.55, depthWrite: false }); M.glowT = wm;
    const head = piv(body, 0, 0.95, 0.05); box(head, k.ico, M.dark, 0, 0, 0, 0.55, 0.6, 0.55); box(head, k.box, M.glow, -0.14, 0.04, 0.27, 0.13, 0.08, 0.05); box(head, k.box, M.glow, 0.14, 0.04, 0.27, 0.13, 0.08, 0.05);
    const armL = piv(body, -0.6, 0.45, 0), armR = piv(body, 0.6, 0.45, 0);
    for (const a of [armL, armR]) { box(a, k.cone, M.main, 0, -0.7, 0, 0.22, 1.5, 0.22, Math.PI, 0, 0); box(a, k.ico, M.glow, 0, -1.5, 0.05, 0.3, 0.3, 0.3); }
    for (let i = 0; i < 5; i++) box(body, k.cone, wm, (i - 2) * 0.28, -1.6 - Math.abs(i - 2) * 0.1, 0.0, 0.14, 1.0 + (i % 2) * 0.4, 0.14, Math.PI, 0, 0);
    accessory(t, t.acc, M, body, head, armR, g);
    const legL = piv(root, 0, 1, 0), legR = piv(root, 0, 1, 0);
    return { group: g, mats: [M.main, M.dark, M.glow, wm], parts: { armL: armL, armR: armR, legL: legL, legR: legR, head: head, body: body, root: root, float: fl, halo: g.userData.halo, wraith: true } };
  }
  function build(tid, tier) {
    const t = TYPES[tid], tr = TIERS[tier], b = t.style === 'quad' ? buildQuad(t) : t.style === 'wraith' ? buildWraith(t) : buildBiped(t);
    if (tr.ring) {
      const ring = new T.Mesh(new T.RingGeometry(1.4, 1.75, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: tr.ring, transparent: true, opacity: 0.7, side: T.DoubleSide, depthWrite: false })); ring.position.y = 0.08; b.group.add(ring); b.parts.ring = ring; b.mats.push(ring.material);
      if (tier === 'guardian') for (let i = 0; i < 4; i++) { const o = new T.Mesh(geos().octa, new T.MeshBasicMaterial({ color: tr.ring })); o.scale.set(0.2, 0.4, 0.2); b.group.add(o); (b.parts.orbs = b.parts.orbs || []).push(o); b.mats.push(o.material); }
    }
    return b;
  }

  /* ---------- damage & skill ---------- */
  const R = () => J.rpg;
  function hurtPlayer(m, mul, slow) {
    const S = R().Stats; if (S.dead || m.dead) return false;
    if (m.blindT > 0 && Math.random() < 0.5) return false;
    S.hurt(Math.max(1, Math.round(m.def.dmg * mul)));
    if (slow) J.Player.applySlow(slow.t, slow.f);
    return true;
  }
  const inC = (x, z, r) => Math.hypot(J.Player.pos.x - x, J.Player.pos.z - z) <= r + 0.4;
  function inRect(x, z, dx, dz, len, w) { const P = J.Player.pos, px = P.x - x, pz = P.z - z, al = px * dx + pz * dz, lat = Math.abs(-px * dz + pz * dx); return al > -0.5 && al < len && lat < w / 2 + 0.4; }
  const after = (t, f) => J.Skills.after(t, f);
  const burst = (th, x, z, big) => J.Bosses.H.themeBurst(th, x, gh(x, z), z, big);
  function dirTo(m) { const P = J.Player.pos, dx = P.x - m.pos.x, dz = P.z - m.pos.z, d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d, d: d }; }

  /* min,max = jarak pemain; cd; kind */
  const SKILLS = {
    slam:      { cd: 5, min: 0, max: 5, wind: 0.7, run: function (m, th) { const x = m.pos.x, z = m.pos.z, R_ = 4.6 * m.tierScale; V().telegraph('circle', x, z, R_, 0, 0.7); after(0.7, function () { if (m.dead) return; burst(th, x, z, true); V().ringWave(x, z, 0.5, R_ * 1.1, m.def.glow, 0.5, { opacity: 0.8 }); V().shake(0.25, 0.3); V().sfx('boom', 0.6); if (inC(x, z, R_)) hurtPlayer(m, 1.3, { t: 1.2, f: 0.7 }); }); } },
    thrust:    { cd: 4.5, min: 0, max: 9, wind: 0.6, run: function (m, th) { const d = dirTo(m), x = m.pos.x, z = m.pos.z; V().telegraph('rect', x, z, 9, Math.atan2(d.x, d.z), 0.6, { width: 1.8 }); after(0.6, function () { if (m.dead) return; for (let i = 1; i <= 4; i++) burst(th, x + d.x * i * 2.2, z + d.z * i * 2.2, false); V().sfx('whoosh', 0.7); if (inRect(x, z, d.x, d.z, 9, 1.8)) hurtPlayer(m, 1.4); }); } },
    rootline:  { cd: 6, min: 3, max: 18, wind: 0.8, run: function (m, th) { const d = dirTo(m), x = m.pos.x, z = m.pos.z; V().telegraph('rect', x, z, 14, Math.atan2(d.x, d.z), 0.8, { width: 2.2 }); after(0.8, function () { if (m.dead) return; for (let i = 1; i <= 5; i++) after(i * 0.06, function () { H().rootSpike(x + d.x * i * 2.8, z + d.z * i * 2.8, 0, th === 'ice' ? 'ice' : 'nature'); }); V().sfx('crack', 0.7); if (inRect(x, z, d.x, d.z, 14, 2.2)) hurtPlayer(m, 1.2, { t: 1.5, f: 0.6 }); }); } },
    shardline: { cd: 6, min: 3, max: 18, wind: 0.8, run: function (m) { J.Bosses.SKILLS_ALIAS.rootline.run(m, 'ice'); } },
    lavaline:  { cd: 6, min: 3, max: 16, wind: 0.8, run: function (m) { const d = dirTo(m), x = m.pos.x, z = m.pos.z; V().telegraph('rect', x, z, 14, Math.atan2(d.x, d.z), 0.8, { width: 2.4 }); after(0.8, function () { if (m.dead) return; for (let i = 1; i <= 5; i++) after(i * 0.06, function () { burst('fire', x + d.x * i * 2.8, z + d.z * i * 2.8, false); }); V().sfx('boom', 0.6); if (inRect(x, z, d.x, d.z, 14, 2.4)) hurtPlayer(m, 1.4); }); } },
    boltline:  { cd: 6, min: 3, max: 18, wind: 0.8, run: function (m) { const d = dirTo(m), x = m.pos.x, z = m.pos.z; V().telegraph('rect', x, z, 16, Math.atan2(d.x, d.z), 0.8, { width: 2.2 }); after(0.8, function () { if (m.dead) return; J.Skills.strikeAt(x + d.x * 8, z + d.z * 8, { branches: 3, width: 0.2 }); V().sfx('thunder', 0.7); if (inRect(x, z, d.x, d.z, 16, 2.2)) hurtPlayer(m, 1.4); }); } },
    rootnova:  { cd: 9, min: 0, max: 10, wind: 1.0, run: function (m, th) { SKILLS.nova.run(m, th, 6.5, 1.2); } },
    thornnova: { cd: 9, min: 0, max: 9, wind: 1.0, run: function (m, th) { SKILLS.nova.run(m, th, 6.0, 1.3); } },
    wavenova:  { cd: 9, min: 0, max: 10, wind: 1.0, run: function (m) { SKILLS.nova.run(m, 'water', 7, 1.3); } },
    frostnova: { cd: 8, min: 0, max: 9, wind: 0.9, run: function (m) { SKILLS.nova.run(m, 'ice', 6.5, 1.2, { t: 2, f: 0.55 }); } },
    firenova:  { cd: 8, min: 0, max: 9, wind: 0.9, run: function (m) { SKILLS.nova.run(m, 'fire', 6.5, 1.4); } },
    thundernova: { cd: 8, min: 0, max: 10, wind: 0.9, run: function (m) { SKILLS.nova.run(m, 'storm', 7, 1.4); } },
    nova:      { cd: 8, min: 0, max: 9, wind: 0.9, run: function (m, th, R_, mul, slow) { const x = m.pos.x, z = m.pos.z; R_ = (R_ || 6) * (m.tierScale > 1.2 ? 1.15 : 1); V().telegraph('circle', x, z, R_, 0, 0.9); V().sfx('charge', 0.5); after(0.9, function () { if (m.dead) return; V().ringWave(x, z, 0.5, R_ * 1.1, m.def.glow, 0.6, { opacity: 0.9 }); for (let i = 0; i < 6; i++) burst(th, x + Math.cos(i) * R_ * 0.6, z + Math.sin(i) * R_ * 0.6, false); V().shake(0.3, 0.4); V().sfx('boom', 0.7); if (inC(x, z, R_)) hurtPlayer(m, mul || 1.3, slow || { t: 1.2, f: 0.7 }); }); } },
    leap:      { cd: 6, min: 4, max: 12, wind: 0.6, run: function (m, th) { const P = J.Player.pos, x = P.x, z = P.z; V().telegraph('circle', x, z, 3.2, 0, 0.6); const sx = m.pos.x, sz = m.pos.z; m.mv = { t: 0, dur: 0.55, sx: sx, sz: sz, ex: x, ez: z, arc: 3.2 }; after(0.6, function () { if (m.dead) return; burst(th, x, z, false); V().shake(0.15, 0.2); if (inC(x, z, 3.2)) hurtPlayer(m, 1.4); }); } },
    charge:    { cd: 7, min: 5, max: 16, wind: 0.8, run: function (m, th) { const d = dirTo(m), x = m.pos.x, z = m.pos.z, len = Math.min(d.d + 4, 16); V().telegraph('rect', x, z, len, Math.atan2(d.x, d.z), 0.8, { width: 2.6 }); after(0.8, function () { if (m.dead) return; m.mv = { t: 0, dur: 0.45, sx: x, sz: z, ex: x + d.x * len, ez: z + d.z * len, arc: 0 }; V().sfx('whoosh', 0.8); if (inRect(x, z, d.x, d.z, len, 2.6)) hurtPlayer(m, 1.5); }); } },
    dashcut:   { cd: 5, min: 3, max: 11, wind: 0.5, run: function (m, th) { const d = dirTo(m), x = m.pos.x, z = m.pos.z, len = Math.min(d.d + 2, 11); V().telegraph('rect', x, z, len, Math.atan2(d.x, d.z), 0.5, { width: 2.0 }); after(0.5, function () { if (m.dead) return; m.mv = { t: 0, dur: 0.25, sx: x, sz: z, ex: x + d.x * len, ez: z + d.z * len, arc: 0 }; for (let i = 1; i <= 3; i++) burst(th, x + d.x * len * i / 3, z + d.z * len * i / 3, false); V().sfx('zap', 0.7); if (inRect(x, z, d.x, d.z, len, 2.0)) hurtPlayer(m, 1.4); }); } },
    combo:     { cd: 5, min: 0, max: 4.5, wind: 0.5, run: function (m, th) { for (let i = 0; i < 3; i++) after(0.5 + i * 0.32, function () { if (m.dead) return; const x = m.pos.x + Math.sin(m.heading) * 2, z = m.pos.z + Math.cos(m.heading) * 2; m.slamT = 0.25; burst(th, x, z, false); V().sfx('hit', 0.6); if (inC(x, z, 2.6)) hurtPlayer(m, 0.75); }); } },
    shell:     { cd: 12, min: 0, max: 30, wind: 0.5, run: function (m) { m.shellT = 4; V().ringWave(m.pos.x, m.pos.z, 0.5, 3, 0xffffff, 0.5, { opacity: 0.7 }); V().sfx('crack', 0.6); } },
    heal:      { cd: 10, min: 0, max: 30, wind: 0.6, run: function (m) { V().ringWave(m.pos.x, m.pos.z, 0.5, 9, 0x8fff8f, 0.7, { opacity: 0.8 }); V().sfx('charge', 0.5); const R_ = R(); for (const o of R_.Monsters.list) { if (o.dead || !o.def.minion || Math.hypot(o.pos.x - m.pos.x, o.pos.z - m.pos.z) > 9) continue; o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.14); V().burst(o.pos.x, o.pos.y + 1.5, o.pos.z, { n: 6, speed: 2, life: 0.8, s0: 0.5, s1: 0.1, c0: 0x8fff8f, tex: 'glow', g: -2 }); } } },
    seed:      { cd: 3.5, min: 4, max: 13, wind: 0.5, run: function (m, th) { SKILLS._shot(m, th, 1.0, 0.9, 0x9fe05a); } },
    bolt:      { cd: 3.5, min: 4, max: 16, wind: 0.5, run: function (m) { SKILLS._shot(m, 'storm', 1.1, 1.0, 0xffee66, 22); } },
    harpoon:   { cd: 4, min: 4, max: 15, wind: 0.6, run: function (m) { SKILLS._shot(m, 'water', 1.3, 0.9, 0x9fe8ff, 26, { t: 1.2, f: 0.7 }); } },
    volley:    { cd: 6, min: 5, max: 16, wind: 0.7, run: function (m, th) { for (let i = -1; i <= 1; i++) after(0.7 + (i + 1) * 0.12, function () { if (m.dead) return; SKILLS._shot(m, m.def.theme, 0.8, 0.8, m.def.glow, 22, null, i * 0.18); }); } },
    blink:     { cd: 8, min: 0, max: 30, wind: 0.4, run: function (m) { const P = J.Player.pos, a = Math.random() * TAU, x = P.x + Math.cos(a) * 9, z = P.z + Math.sin(a) * 9; V().burst(m.pos.x, m.pos.y + 1.5, m.pos.z, { n: 14, speed: 4, life: 0.5, s0: 0.8, s1: 0.1, c0: 0xffee66, tex: 'glow' }); if (gh(x, z) > 0.5) { m.pos.x = x; m.pos.z = z; } V().sfx('zap', 0.7); V().burst(m.pos.x, m.pos.y + 1.5, m.pos.z, { n: 14, speed: 4, life: 0.5, s0: 0.8, s1: 0.1, c0: 0xffee66, tex: 'glow' }); } },
    _shot:     { run: null }
  };
  SKILLS._shot = function (m, th, mul, size, color, speed, slow, ang) {
    const P = J.Player.pos, dx = P.x - m.pos.x, dz = P.z - m.pos.z, d = Math.hypot(dx, dz) || 1, a = Math.atan2(dx, dz) + (ang || 0), tx = m.pos.x + Math.sin(a) * d, tz = m.pos.z + Math.cos(a) * d;
    H().shot(m, tx, tz, { color: color, speed: speed || 18, size: 0.45 * size, theme: th, mul: mul, extra: slow ? { slow: slow } : null, y0: 2.2, hitR: 1.3, hurt: function (mm, mu, ex) { return hurtPlayer(mm, mu, ex && ex.slow); } });
  };
  // alias untuk shardline -> pakai rootline dengan tema es
  J.Bosses.SKILLS_ALIAS = SKILLS;
  SKILLS.rootline.cd = 6;

  /* ---------- API ---------- */
  const Minions = {
    TYPES: TYPES, TIERS: TIERS, SKILLS: SKILLS, list: [], MAX_PER_ISLAND: 6,
    build: build,
    makeDef: function (tid, tier, MT) {
      const t = TYPES[tid], tr = TIERS[tier], base = MT.golem, lootId = { home: 'core', forest: 'forestBloom', reef: 'coralPearl', snow: 'iceShard', volcano: 'magmaCore', sky: 'skyCrystal' }[t.island];
      return Object.assign({}, base, {
        id: 'minion_' + tid + '_' + tier, kind: t.island, minion: true, minionType: tid, tier: tier,
        name: tr.label + t.name, build: function () { return build(tid, tier); },
        hp: Math.round(t.hp * tr.hp), dmg: Math.round(t.dmg * tr.dmg), def: DEF_BY_TIER[tier],
        speed: t.speed * 0.6, chaseSpeed: t.speed * (tier === 'normal' ? 1 : 1.08), detect: 22, leash: 46, patrol: 7, range: t.range, ranged: !!t.ranged,
        atkCd: tier === 'guardian' ? 1.5 : 2.0, windup: 0.5, radius: 0.9 * t.size * tr.scale, hover: 0, labelY: 3.0 * t.size * tr.scale,
        weak: t.weak, resist: '', exp: Math.round(t.hp * 0.12 * tr.exp), respawn: tr.respawn, glow: t.glow, theme: t.theme, bossScale: tr.scale, nSk: tr.nSk,
        gold: [Math.round(8 * tr.exp * (1 + t.hp / 400)), Math.round(16 * tr.exp * (1 + t.hp / 400))],
        loot: [{ id: lootId, chance: tier === 'normal' ? 0.35 : tier === 'elite' ? 0.8 : 1, min: 1, max: tier === 'guardian' ? 2 : 1 }, { id: 'potion', chance: tier === 'normal' ? 0.1 : 0.3, min: 1, max: 1 }]
      });
    },
    spawnAll: function (Mon, findFreeSpot, islands, bosses, reg) {
      const MT = J.rpg.MONSTER_TYPES; this.MT = MT;
      const plan = ['normal', 'normal', 'normal', 'normal', 'elite', 'guardian'];
      for (const b of bosses) {
        const isl = b.island, ids = Object.keys(TYPES).filter(k => TYPES[k].island === isl.id);
        for (let i = 0; i < plan.length; i++) {
          const tier = plan[i], tid = ids[i % 3], def = this.makeDef(tid, tier, MT);
          const a = i / plan.length * TAU + 0.5, r = 14 + (i % 3) * 5, spot = findFreeSpot(isl.x + b.dx + Math.cos(a) * r, isl.z + b.dz + Math.sin(a) * r, def.radius + 1);
          const setup = function (m) { m.biome = isl.biome; m.minion = true; m.tierScale = TIERS[tier].scale; m.mcd = {}; if (m.def.bossScale) m.group.scale.setScalar(m.def.bossScale); };
          if (reg) { reg({ kind: 'minion', def: def, x: spot.x, z: spot.z, setup: setup, poolKey: 'm:' + def.id + ':' + isl.id }); continue; }
          const m = Mon.spawn(def, spot.x, spot.z); setup(m); this.list.push(m);
        }
      }
    },
    /* dipanggil Monsters.strike saat pemain dalam jangkauan serang */
    strike: function (m) {
      const D = m.def, t = TYPES[D.minionType], P = J.Player.pos, dx = P.x - m.pos.x, dz = P.z - m.pos.z, d = Math.hypot(dx, dz) || 1;
      m.mcd = m.mcd || {};
      const allowed = t.skills.slice(0, D.nSk);
      const ok = allowed.filter(function (id) { const s = SKILLS[id]; return s && (m.mcd[id] || 0) <= 0 && d >= s.min && d <= s.max; });
      if (ok.length && Math.random() < 0.8) {
        const id = ok[Math.floor(Math.random() * ok.length)], s = SKILLS[id];
        m.mcd[id] = s.cd * (D.tier === 'guardian' ? 0.75 : 1); m.slamT = 0.4;
        try { s.run(m, t.theme); } catch (e) { console.error('[Minion]', id, e); }
        return;
      }
      // serangan dasar
      m.slamT = 0.35;
      if (t.ranged) { SKILLS._shot(m, t.theme, 0.8, 0.7, t.glow, 20); return; }
      const fx = m.pos.x + Math.sin(m.heading) * 1.6, fz = m.pos.z + Math.cos(m.heading) * 1.6;
      burst(t.theme, fx, fz, false); V().sfx('hit', 0.5);
      if (inC(fx, fz, 2.4 * m.tierScale)) hurtPlayer(m, 1.0);
    },
    animate: function (m, dt) {
      const p = m.parts, t = TYPES[m.def.minionType], s = Math.sin(m.phase), k = J.util.smooth(dt, 14);
      m.mcd = m.mcd || {}; for (const id in m.mcd) if (m.mcd[id] > 0) m.mcd[id] -= dt;
      if (m.shellT > 0) m.shellT -= dt;
      if (m.mv) { const v = m.mv; v.t += dt; const u = clamp(v.t / v.dur, 0, 1); m.pos.x = v.sx + (v.ex - v.sx) * u; m.pos.z = v.sz + (v.ez - v.sz) * u; m.lift = Math.sin(u * Math.PI) * v.arc; if (u >= 1) { m.mv = null; m.lift = 0; } }
      const windup = m.state === 'windup' ? 1 : 0, hit = m.slamT > 0 ? 1 : 0;
      if (p.wraith) {
        p.float.position.y = 2.0 + Math.sin(m.phase * 0.6) * 0.3; p.body.rotation.z = Math.sin(m.phase * 0.4) * 0.08;
        p.armL.rotation.x = -0.4 + Math.sin(m.phase * 0.7) * 0.15 - windup * 1.8; p.armR.rotation.x = p.armL.rotation.x;
      } else if (p.quad) {
        const sw = m.moving ? s * 0.7 : 0; p.legL.rotation.x = sw; p.legR.rotation.x = -sw;
        p.body.position.y = 0.95 + (m.moving ? Math.abs(s) * 0.08 : Math.sin(m.phase * 0.5) * 0.03) - windup * 0.25;
        p.body.rotation.x = windup * 0.35 - hit * 0.25; p.head.rotation.x = -windup * 0.3 + Math.sin(m.phase * 0.6) * 0.05;
        if (p.tail) p.tail.rotation.y = Math.sin(m.phase * 1.2) * 0.5;
      } else {
        const sw = m.moving ? s * 0.55 : 0; p.legL.rotation.x = sw; p.legR.rotation.x = -sw;
        let arm = -sw * 0.7 + Math.sin(m.phase * 0.5) * 0.05; if (windup) arm = -2.3; else if (hit) arm = 0.9;
        p.armL.rotation.x += (arm - p.armL.rotation.x) * k; p.armR.rotation.x += (arm - p.armR.rotation.x) * k;
        p.body.rotation.x = windup * -0.15 + hit * 0.25; p.head.rotation.y = Math.sin(m.phase * 0.3) * 0.2;
        p.body.position.y = 1.45 + (m.moving ? Math.abs(s) * 0.05 : Math.sin(m.phase * 0.5) * 0.02);
      }
      if (p.halo) p.halo.rotation.z += dt * 2;
      if (p.ring) { p.ring.rotation.y += dt; p.ring.material.opacity = 0.5 + 0.2 * Math.sin(m.phase * 0.8); }
      if (p.orbs) p.orbs.forEach(function (o, i) { const a = m.phase * 0.5 + i * TAU / 4; o.position.set(Math.cos(a) * 1.8, 2.2 + Math.sin(a * 2) * 0.2, Math.sin(a) * 1.8); o.rotation.y += dt * 3; });
      const base = m.flash > 0 ? 0x888888 : 0; if (m.shellT > 0) m.flash = Math.max(m.flash, 0.05);
      for (const mt of m.mats) if (mt.emissive) mt.emissive.setHex(base || (mt.userData.be || 0));
      m.group.visible = m.dead ? false : Math.hypot(m.pos.x - J.Player.pos.x, m.pos.z - J.Player.pos.z) < 130;
    }
  };
  J.Minions = Minions;
})();
