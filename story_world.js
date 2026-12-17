/* story_world.js - lokasi, NPC cerita, prop, realm (Moonless Sanctuary / Celestial Tower / Final Eclipse),
   monster & boss cerita, elemen Shadow/Light/Duality. */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, S = J.Story;
  const hyp = Math.hypot, TAU = Math.PI * 2;
  let C = null, G = null, scene = null;
  const rnd = function (a, b) { return a + Math.random() * (b - a); };
  const VF = function () { return J.VFX; };

  /* ---------- lokasi ---------- */
  const SITES = {
    eldric_s: ['Hutan Kecil Utara', 42, -34], p1: ['', 4, -40], p2: ['', -30, -44], shelter: ['Perlindungan Tua', -56, -46],
    eldric_v: ['Desa', -8, 4], nexus: ['Reruntuhan Eternal Nexus', -105, -32], lyracamp: ['Kemah Penelitian Lyra', -34, -76],
    kaelencamp: ['Pos Pengintai Kaelen', 34, -84], shrine_home: ['Kuil Elemental Kuno', 108, -66], tarn: ['Ladang Pak Tarn', -78, 68],
    battlefield: ['Dataran Great Eclipse', 135, 88], gate_home: ['Gerbang Kuno', 6, -158], moonrift: ['Retakan Bayangan', -148, 62], lightgate: ['Gerbang Cahaya', 148, -34],
    mote1: ['', 28, -40], mote2: ['', -42, -18], mote3: ['', 58, 22], mote4: ['', -62, 40], mote5: ['', 22, -66],
    tab1: ['', -92, -72], tab2: ['', 84, -28], tab3: ['', -118, 40], tab4: ['', 70, 110], tab5: ['', -20, 110],
    sig1: ['', -120, -90], sig2: ['', 100, 40], sig3: ['', 20, 150],
    nexus1: ['', -80, 0], nexus2: ['', 70, -50], nexus3: ['', 0, 70], nexus4: ['', -45, 120], nexus5: ['', 120, -10],
    relic1: ['Relik Menara Tua', 160, -90], relic2: ['Relik Batu Berbisik', -140, -40], relic3: ['Relik Sumur Retak', -30, 150],
    ore1: ['', 20, -6], ore2: ['', 24, -22], ore3: ['', 38, -12], ore4: ['', 30, 8],
    herb1: ['', -50, -10], herb2: ['', -64, 10], herb3: ['', -42, 28],
    flower1: ['', 8, 24], flower2: ['', -14, 30], flower3: ['', 22, 28], flower4: ['', -26, 22], flower5: ['', 2, 36],
    f_ruins: ['Reruntuhan Guardian Kuno', -440, -18], f_shrine: ['Kuil Hutan', -392, 38], f_ped1: ['', -450, -32], f_ped2: ['', -430, -34], f_ped3: ['', -430, -6], f_ped4: ['', -452, -8],
    f_note1: ['', -405, -45], f_note2: ['', -468, 20], f_sanct: ['Ruang Guardian', -440, 20], f_tab: ['', -380, -30], f_wave: ['', -420, -30],
    r_light: ['Mercusuar Retak', 14, 446], r_cave: ['Gua Karang', -28, 398], r_shrine: ['Kuil Karang', 38, 402], r_net: ['', -40, 440], r_tab: ['', 40, 445],
    s_cairn: ['Cairn Es', 14, -446], s_cave: ['Gua Beku', -30, -400], s_shrine: ['Kuil Salju', 40, -396], s_tab: ['', -40, -440],
    v_crater: ['Tepi Kawah', 448, 28], v_cave: ['Gua Magma', 402, -32], v_shrine: ['Kuil Vulkanik', 392, 30], v_tab: ['', 440, -40]
  };
  const REALMS = {
    moon: { name: 'Moonless Sanctuary', cx: -2600, cz: 2600, R: 72, floor: 14, bg: 0x07040f, fog: 0x160a2a, fogN: 60, fogF: 300, floorCol: 0x1c1432, ret: 'moonrift' },
    light: { name: 'Celestial Tower', cx: 2600, cz: -2600, R: 72, floor: 14, bg: 0x6fa8e8, fog: 0xcfe2ff, fogN: 120, fogF: 520, floorCol: 0xe8e2c8, ret: 'lightgate' },
    eclipse: { name: 'Final Eclipse', cx: -2600, cz: -2600, R: 84, floor: 14, bg: 0x0a0210, fog: 0x2a0a22, fogN: 70, fogF: 340, floorCol: 0x1a0c20, ret: 'nexus' }
  };
  const RS = {   // situs dalam realm (offset dari pusat)
    m_spawn: ['moon', 0, 40], m_ret: ['moon', 0, 50], m_well1: ['moon', -34, 18], m_well2: ['moon', 34, 18], m_well3: ['moon', 0, -24], m_noct: ['moon', 0, -44], m_mid: ['moon', 0, 4], m_sig: ['moon', 20, -30],
    l_spawn: ['light', 0, 40], l_ret: ['light', 0, 50], l_mir1: ['light', -34, 18], l_mir2: ['light', 34, 18], l_mir3: ['light', 0, -24], l_sera: ['light', 0, -46], l_mid: ['light', 0, 6], l_mech: ['light', 22, -20],
    e_spawn: ['eclipse', 0, 52], e_ret: ['eclipse', 0, 62], e_army: ['eclipse', 0, 12], e_altar: ['eclipse', 0, -30], e_mid: ['eclipse', 0, 0]
  };
  S.SITES = SITES; S.REALMS = REALMS;
  S.NAMES = { eldric: 'Eldric', lyras: 'Lyra', kaelen: 'Kaelen', tarn: 'Pak Tarn', seraphiel: 'Seraphiel', nocthar: 'Nocthar', dago: 'Dago', mira: 'Mira', gorm: 'Gorm', elna: 'Elna', sandi: 'Sandi', ivar: 'Ivar' };
  const sp = {};   // situs ter-resolve
  S.sitePos = function (id) { return sp[id] || null; };
  S.realmOf = function (p) { for (const k in REALMS) { const r = REALMS[k]; if (hyp(p.x - r.cx, p.z - r.cz) < r.R + 10) return k; } return null; };
  S.realmName = function (id) { return REALMS[id] ? REALMS[id].name : id; };

  function resolve(x, z) {
    const ok = function (px, pz) { const h = G.heightAt(px, pz); if (!(h > 1.2)) return false; for (const c of G.colliders) { if (c.npc) continue; if (hyp(c.x - px, c.z - pz) < c.r + 1.8) return false; } return true; };
    if (ok(x, z)) return { x: x, z: z };
    for (let r = 3; r <= 36; r += 3) for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (ok(px, pz)) return { x: px, z: pz }; }
    return { x: x, z: z };
  }

  /* ---------- helper mesh ---------- */
  const mat = function (c, e, o) { return new T.MeshLambertMaterial(Object.assign({ color: c, emissive: e || 0, flatShading: true }, o || {})); };
  const glow = function (c, op) { return new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op == null ? 0.6 : op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }); };
  const gm = {};
  function geo(k) { return gm[k] || (gm[k] = ({ box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(1, 1, 1, 10), cone: new T.ConeGeometry(1, 1, 8), octa: new T.OctahedronGeometry(1, 0), sph: new T.SphereGeometry(1, 10, 8), torus: new T.TorusGeometry(1, 0.08, 6, 28), plane: new T.PlaneGeometry(1, 1), cylO: new T.CylinderGeometry(1, 1, 1, 14, 1, true) })[k]); }
  function mesh(k, m, sx, sy, sz, x, y, z, p) { const o = new T.Mesh(geo(k), m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); if (p) p.add(o); return o; }
  function addCol(x, z, r) { const c = { x: x, z: z, r: r, prop: true }; G.colliders.push(c); return c; }
  S.props = {};
  S.H = { mat: mat, glow: glow, geo: geo, mesh: mesh, rnd: rnd, hyp: hyp, TAU: TAU, addCol: addCol };

  /* ---------- prop dunia ---------- */
  function buildShrine(id, st, color) {
    const p = sp[st]; if (!p) return;
    const g = new T.Group(); g.position.set(p.x, p.y, p.z);
    mesh('cyl', mat(0x7a7468), 2.6, 0.4, 2.6, 0, 0.2, 0, g); mesh('cyl', mat(0x9a9488), 1.8, 0.4, 1.8, 0, 0.6, 0, g);
    for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.78; mesh('box', mat(0x8a8478), 0.35, 3.2, 0.35, Math.cos(a) * 2.1, 1.8, Math.sin(a) * 2.1, g); mesh('octa', mat(0x6a645a), 0.3, 0.3, 0.3, Math.cos(a) * 2.1, 3.5, Math.sin(a) * 2.1, g); }
    const cm = mat(0x555a66, 0x000000), cr = mesh('octa', cm, 0.7, 1.1, 0.7, 0, 2.2, 0, g);
    const ring = mesh('torus', glow(color, 0), 1.6, 1.6, 1.6, 0, 0.75, 0, g); ring.rotation.x = Math.PI / 2;
    const beam = mesh('cyl', glow(color, 0), 0.5, 30, 0.5, 0, 16, 0, g);
    scene.add(g); addCol(p.x, p.z, 2.4);
    const o = { g: g, cr: cr, ring: ring, beam: beam, color: color, on: false, setOn: function (v) { this.on = v; cm.color.setHex(v ? color : 0x555a66); cm.emissive.setHex(v ? color : 0); ring.material.opacity = v ? 0.7 : 0; beam.material.opacity = v ? 0.25 : 0; } };
    S.props[id] = o; return o;
  }
  S.shrineOn = function (id, v) { const o = S.props[id]; if (o) o.setOn(v !== false); S.st.flags['sh_' + id] = v !== false ? true : 0; if (!v && v !== undefined) delete S.st.flags['sh_' + id]; };
  function buildPortal(id, st, color) {
    const p = sp[st]; if (!p) return;
    if (S.portalBuild) { S.portalBuild(id, st, color, p); return; }
    const g = new T.Group(); g.position.set(p.x, p.y + 0.2, p.z);
    const r1 = mesh('torus', glow(color, 0.9), 2.6, 2.6, 2.6, 0, 3, 0, g); r1.scale.z = 2.2; const r2 = mesh('torus', glow(0xffffff, 0.5), 2.1, 2.1, 2.1, 0, 3, 0, g);
    const sw = mesh('plane', glow(color, 0.35), 4.6, 5.4, 1, 0, 3, 0, g); sw.material.side = T.DoubleSide;
    mesh('box', mat(0x2a2636), 0.6, 6.4, 0.6, -2.7, 3.2, 0, g); mesh('box', mat(0x2a2636), 0.6, 6.4, 0.6, 2.7, 3.2, 0, g);
    g.visible = false; scene.add(g);
    S.props[id] = { g: g, r1: r1, r2: r2, sw: sw, st: st };
    S.addInter({ id: 'portal_' + id, x: p.x, z: p.z, r: 5, realm: null, label: 'MASUK GERBANG', on: function () { return !!S.st.portals[id]; }, fn: function () { S.enterRealm(id); } });
  }
  S.openPortal = function (id) { S.st.portals[id] = true; const o = S.props[id]; if (o) o.g.visible = true; S.save(); };
  function buildCamp(st, color) {
    const p = sp[st]; if (!p) return; const g = new T.Group(); g.position.set(p.x, p.y, p.z);
    for (let i = 0; i < 2; i++) { const t = mesh('cone', mat(color), 2.2, 2.6, 2.2, (i ? 3.4 : -3.2), 1.3, (i ? -1.2 : 0.8), g); t.rotation.y = i; }
    const fire = mesh('cone', glow(0xff9a3a, 0.8), 0.45, 1.1, 0.45, 0, 0.6, 2.5, g); mesh('cyl', mat(0x3a2a1a), 0.7, 0.25, 0.7, 0, 0.12, 2.5, g);
    scene.add(g); addCol(p.x + 3.4, p.z - 1.2, 1.4); addCol(p.x - 3.2, p.z + 0.8, 1.4); S.props['camp_' + st] = { fire: fire };
  }
  function buildShelter() {
    const p = sp.shelter; const g = new T.Group(); g.position.set(p.x, p.y, p.z);
    mesh('box', mat(0x6a5a48), 7, 3.2, 5, 0, 1.6, -2, g); const roof = mesh('cone', mat(0x4a3a2c), 6.4, 2.4, 6.4, 0, 4.3, -2, g); roof.rotation.y = Math.PI / 4;
    mesh('box', mat(0x1a1410), 1.6, 2.4, 0.2, 0, 1.2, 0.55, g); mesh('box', glow(0xffc070, 0.5), 1.0, 0.8, 0.05, 2, 2, 0.52, g);
    scene.add(g); addCol(p.x, p.z - 2, 4.6);
  }
  function buildNexus() {
    const p = sp.nexus; const g = new T.Group(); g.position.set(p.x, p.y, p.z);
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7; mesh('box', mat(0x6e6a64), 1, 4 + (i % 3), 1, Math.cos(a) * 8, 2, Math.sin(a) * 8, g).rotation.z = (i % 2 ? 0.1 : -0.12); }
    mesh('cyl', mat(0x504c48), 3.2, 0.6, 3.2, 0, 0.3, 0, g);
    const cm = mat(0x6a3a9a, 0x2a0a4a), cr = mesh('octa', cm, 1.5, 2.6, 1.5, 0, 3.4, 0, g);
    const cr2 = mesh('octa', glow(0xff4a8a, 0.35), 2.0, 3.2, 2.0, 0, 3.4, 0, g); const ring = mesh('torus', glow(0x9a6aff, 0.5), 3.2, 3.2, 3.2, 0, 3.4, 0, g); ring.rotation.x = 1.2;
    scene.add(g); addCol(p.x, p.z, 3.4);
    S.props.nexus = { g: g, cr: cr, cr2: cr2, ring: ring, mat: cm, setHealed: function (v) { cm.color.setHex(v ? 0xffe9a0 : 0x6a3a9a); cm.emissive.setHex(v ? 0xc89a2a : 0x2a0a4a); cr2.material.color.setHex(v ? 0xffffff : 0xff4a8a); } };
  }
  function buildRuins() {
    const p = sp.f_ruins; const g = new T.Group(); g.position.set(p.x, p.y, p.z);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8, h = 5 + (i % 3) * 1.6; mesh('box', mat(0x7a8a78), 1.4, h, 1.4, Math.cos(a) * 14, h / 2, Math.sin(a) * 14, g); if (i % 2) mesh('box', mat(0x6a7a68), 1.6, 1, 8, Math.cos(a + 0.4) * 14, h + 0.4, Math.sin(a + 0.4) * 14, g).rotation.y = -a; }
    scene.add(g);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; addCol(p.x + Math.cos(a) * 14, p.z + Math.sin(a) * 14, 1.1); }
  }
  function buildPedestal(id, st, color) {
    const p = sp[st]; if (!p) return; const g = new T.Group(); g.position.set(p.x, p.y, p.z);
    mesh('cyl', mat(0x7a7a78), 0.9, 1.2, 0.9, 0, 0.6, 0, g); const cm = mat(0x555a66), cr = mesh('octa', cm, 0.45, 0.6, 0.45, 0, 1.8, 0, g);
    scene.add(g); addCol(p.x, p.z, 1);
    S.props[id] = { g: g, cr: cr, setOn: function (v) { cm.color.setHex(v ? color : 0x555a66); cm.emissive.setHex(v ? color : 0); } };
  }
  function buildGate() {
    const p = sp.gate_home; const g = new T.Group(); g.position.set(p.x, p.y, p.z);
    mesh('box', mat(0x5a5650), 2.2, 11, 2.2, -6, 5.5, 0, g); mesh('box', mat(0x5a5650), 2.2, 11, 2.2, 6, 5.5, 0, g); mesh('box', mat(0x4a4640), 15, 2.4, 2.4, 0, 11.6, 0, g);
    const door = mesh('box', mat(0x1a1620, 0x2a0a3a), 10, 10, 0.8, 0, 5, 0, g); const seal = mesh('torus', glow(0xff4a8a, 0.7), 3.2, 3.2, 3.2, 0, 5.5, 0.6, g);
    scene.add(g); addCol(p.x - 6, p.z, 1.6); addCol(p.x + 6, p.z, 1.6); addCol(p.x, p.z, 4);
    S.props.gate = { g: g, door: door, seal: seal, setOpen: function (v) { door.visible = !v; seal.visible = !v; } };
  }
  /* ---------- NPC cerita ---------- */
  function npcDef(id, name, role, st, look, lines) {
    const p = sp[st];
    const d = { id: id, name: name, role: role, x: p.x, z: p.z, look: look, story: true, sched: 'villager', marker: function () { return ''; },
      dialog: function () { return { text: (lines && lines.base) || '...', choices: [{ label: 'Sampai jumpa', run: function () { return null; } }] }; } };
    const n = C.NPCs.add(d); n.story = true; n.L = null; n.pos.y = G.heightAt(n.pos.x, n.pos.z);
    n.sline = function () { const L = lines || {}; const arr = S.st.ended ? (L.post || L.base) : (L.talk || L.base); if (!arr) return ''; const a = Array.isArray(arr) ? arr : [arr]; n._li = ((n._li || 0) + 1) % a.length; return a[n._li]; };
    S.wrapNPC(n); return n;
  }
  S.setStatic = function (n, on) { if (n) n.static = on; };
  S.placeNPC = function (n, x, z) { if (!n) return; const r = resolve(x, z); n.pos.set(r.x, G.heightAt(r.x, r.z), r.z); if (n.col) { n.col.x = r.x; n.col.z = r.z; } n.model.group.position.copy(n.pos); };
  S.moveNPC = function (n, dx, dz) {
    let nx = n.pos.x + dx, nz = n.pos.z + dz;
    for (const c of G.colliders) { if (c.npc) continue; const ox = nx - c.x, oz = nz - c.z, d = hyp(ox, oz), rr = c.r + 0.7; if (d < rr && d > 0.001) { nx = c.x + ox / d * rr; nz = c.z + oz / d * rr; } }
    if (G.heightAt(nx, nz) < 1) return;
    n.pos.set(nx, G.heightAt(nx, nz), nz); if (n.col) { n.col.x = nx; n.col.z = nz; } n.model.group.position.copy(n.pos);
    if (n.model.legL) { const t = performance.now() / 130; n.model.legL.rotation.x = Math.sin(t) * 0.6; n.model.legR.rotation.x = -Math.sin(t) * 0.6; n.model.armL.rotation.x = -Math.sin(t) * 0.5; n.model.armR.rotation.x = Math.sin(t) * 0.5; }
  };
  S.placeAll = function () {
    const n = function (id) { return C.NPCs.byId(id); }, st = function (id) { return sp[id]; };
    const el = n('eldric'); if (el) { const s = S.isDone('c1_follow') ? 'shelter' : 'eldric_s'; const q = S.st.q.c1_follow; if (!(q && q.s === 'active')) S.placeNPC(el, st(s).x + (s === 'shelter' ? 3 : 0), st(s).z + (s === 'shelter' ? 5 : 0)); }
  };

  /* ---------- pickup & efek ---------- */
  S.makePickup = function (id, p, o) {
    const g = new T.Group(); const c = o.color || 0x8fe0ff;
    g.add(mesh('octa', mat(c, c), 0.45, 0.7, 0.45, 0, 0, 0)); g.add(mesh('cyl', glow(c, 0.25), 0.18, 26, 0.18, 0, 13, 0));
    g.position.set(p.x, p.y + 1.1, p.z); scene.add(g); return { id: id, p: p, mesh: g, gone: false };
  };
  S.removePickup = function (it) { if (it && it.mesh && it.mesh.parent) { it.mesh.parent.remove(it.mesh); } };
  S.pickupFx = function (p, c) { const v = VF(); v.burst(p.x, p.y + 1.2, p.z, { n: 22, speed: 5, life: 0.7, s0: 0.6, s1: 0.05, c0: c, c1: 0xffffff }); if (C.Audio) C.Audio.sfx('zap', 0.5); };
  S.activateFx = function (p, c) {
    const v = VF(); v.ringWave(p.x, p.z, 1, 9, c, 0.9); v.burst(p.x, p.y + 1.5, p.z, { n: 36, speed: 8, life: 1, s0: 0.9, s1: 0.05, c0: c, c1: 0xffffff }); v.flash('#fff', 0.16, 0.25); S.shake(0.18, 0.4); if (C.Audio) { C.Audio.sfx('charge', 0.7); setTimeout(function () { C.Audio.sfx('boom', 0.5); }, 250); }
  };
  /* ---------- teleport & realm ---------- */
  let fadeEl = null;
  S.fade = function (on) { if (!fadeEl) { fadeEl = document.createElement('div'); fadeEl.id = 'sFade'; document.body.appendChild(fadeEl); } fadeEl.classList.toggle('on', !!on); };
  let envSaved = null, envNow = null;
  S.setEnv = function (id) {
    if (envNow === id) return; envNow = id; const sc = scene;
    if (!envSaved) envSaved = { bg: sc.background && sc.background.getHex ? sc.background.getHex() : null, fc: sc.fog ? sc.fog.color.getHex() : null, fn: sc.fog ? sc.fog.near : 0, ff: sc.fog ? sc.fog.far : 0 };
    if (J.Arena2 && C.Arena.active) return;
    const r = id && REALMS[id];
    if (sc.background && sc.background.setHex) sc.background.setHex(r ? r.bg : envSaved.bg);
    if (sc.fog) { sc.fog.color.setHex(r ? r.fog : envSaved.fc); sc.fog.near = r ? r.fogN : envSaved.fn; sc.fog.far = r ? r.fogF : envSaved.ff; }
    for (const k in S.realmG) S.realmG[k].visible = (k === id);
    if (S.music) S.music(id === 'moon' ? 'dark' : id === 'light' ? 'light' : id === 'eclipse' ? 'tense' : null);
  };
  S.teleport = function (x, z, yaw, cb) {
    S.fade(true);
    setTimeout(function () {
      try {
        const P = C.Player, h = G.heightAt(x, z); P.pos.set(x, h, z); P.vy = 0; P.grounded = true; P.heading = yaw || 0;
        if (P.model) { P.model.position.copy(P.pos); P.model.rotation.y = P.heading; }
        if (G.camState) { G.camState.yaw = (yaw || 0) + Math.PI; G.camState.pitch = 0.25; } if (J.CameraRig) J.CameraRig.first = true;
        S.syncEnv(true); if (cb) cb();
      } catch (e) { console.warn(e); }
      setTimeout(function () { S.fade(false); }, 250);
    }, 520);
  };
  S.syncEnv = function (force) { const r = S.realmOf(C.Player.pos); if (force) envNow = undefined; S.setEnv(r); };
  S.enterRealm = function (id) {
    const R = REALMS[id], sx = id === 'moon' ? 'm_spawn' : id === 'light' ? 'l_spawn' : 'e_spawn'; if (!R || S.busy()) return;
    const p = sp[sx]; S.teleport(p.x, p.z, Math.PI, function () { C.UI.banner(R.name.toUpperCase()); });
  };
  S.exitRealm = function (id) { const R = REALMS[id], p = sp[R.ret]; S.teleport(p.x + 3, p.z + 3, 0); };

  /* ---------- bangun dunia realm ---------- */
  S.realmG = {};
  function canvasTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return new T.CanvasTexture(c); }
  function buildRealm(id) {
    const R = REALMS[id], g = new T.Group(); g.position.set(R.cx, R.floor, R.cz); g.visible = false;
    const tex = canvasTex(256, 256, function (x, w, h) {
      x.fillStyle = '#' + R.floorCol.toString(16).padStart(6, '0'); x.fillRect(0, 0, w, h);
      const lc = id === 'light' ? 'rgba(210,150,40,.55)' : id === 'moon' ? 'rgba(160,90,255,.6)' : 'rgba(255,60,120,.55)';
      x.strokeStyle = lc; x.lineWidth = 3; for (let r = 30; r <= 120; r += 30) { x.beginPath(); x.arc(128, 128, r, 0, TAU); x.stroke(); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.beginPath(); x.moveTo(128 + Math.cos(a) * 30, 128 + Math.sin(a) * 30); x.lineTo(128 + Math.cos(a) * 120, 128 + Math.sin(a) * 120); x.stroke(); }
      for (let i = 0; i < 500; i++) { x.fillStyle = 'rgba(255,255,255,' + Math.random() * 0.06 + ')'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    });
    const fl = new T.Mesh(new T.CylinderGeometry(R.R, R.R + 2, 2, 40), new T.MeshLambertMaterial({ map: tex, color: 0xffffff })); fl.position.y = -1.02; g.add(fl);
    const under = new T.Mesh(new T.ConeGeometry(R.R + 2, 40, 24), mat(R.floorCol)); under.rotation.x = Math.PI; under.position.y = -22; g.add(under);
    const pc = id === 'light' ? 0xffe9a0 : id === 'moon' ? 0x9a5cff : 0xff3a7a;
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; mesh('box', mat(id === 'light' ? 0xf4f0e0 : 0x2a2038, pc & 0x303030), 1.2, 7 + (i % 3) * 2, 1.2, Math.cos(a) * (R.R - 2), 3.5, Math.sin(a) * (R.R - 2), g); mesh('octa', glow(pc, 0.8), 0.5, 0.7, 0.5, Math.cos(a) * (R.R - 2), 8 + (i % 3) * 2, Math.sin(a) * (R.R - 2), g); }
    S.realmG[id] = g; scene.add(g);
    const wx = function (o, r) { addCol(R.cx + o[0], R.cz + o[1], r); };
    if (id === 'moon') {
      const ob = mesh('cone', mat(0x120a22, 0x2a0a5a), 3, 16, 3, 0, 8, -2, g); ob.rotation.y = 0.5; mesh('octa', glow(0x9a5cff, 0.5), 3.5, 6, 3.5, 0, 12, -2, g); wx([0, -2], 3);
      for (const w of [[-34, 18], [34, 18], [0, -24]]) { mesh('cyl', mat(0x201638), 2.4, 0.8, 2.4, w[0], 0.4, w[1], g); mesh('cyl', glow(0x7a2cff, 0.5), 1.6, 0.2, 1.6, w[0], 0.85, w[1], g); wx(w, 2.2); }
      const moon = mesh('sph', new T.MeshBasicMaterial({ color: 0x0b0610, fog: false }), 40, 40, 40, 0, 150, -260, g); mesh('torus', glow(0x9a5cff, 0.7), 46, 46, 46, 0, 150, -258, g);
    } else if (id === 'light') {
      mesh('cyl', mat(0xf0ead6, 0x40380c), 6, 14, 6, 0, 7, 0, g); mesh('cyl', mat(0xf4f0e2, 0x504410), 4.6, 12, 4.6, 0, 20, 0, g); mesh('cyl', mat(0xfff6d8, 0x806a1a), 3.2, 12, 3.2, 0, 32, 0, g); mesh('cone', mat(0xffd35a, 0x805a10), 3.6, 8, 3.6, 0, 42, 0, g);
      mesh('torus', glow(0xffe08a, 0.7), 7, 7, 7, 0, 14.5, 0, g).rotation.x = Math.PI / 2; wx([0, 0], 6.4);
      for (const w of [[-34, 18], [34, 18], [0, -24]]) { mesh('cyl', mat(0xe8e0c8), 1.2, 6, 1.2, w[0], 3, w[1], g); mesh('octa', mat(0xffe08a, 0xc89a2a), 1.1, 1.6, 0.4, w[0], 7, w[1], g); wx(w, 1.6); }
      mesh('sph', new T.MeshBasicMaterial({ color: 0xfff2b0, fog: false }), 30, 30, 30, 120, 190, -300, g);
    } else {
      mesh('cyl', mat(0x1a0e22, 0x3a0a2a), 3.4, 1.2, 3.4, 0, 0.6, -30, g); const nx = mesh('octa', mat(0x6a2a8a, 0x40104a), 1.6, 2.8, 1.6, 0, 4, -30, g); wx([0, -30], 3.2);
      S.props.altar = { cr: nx, setOn: function (v) { nx.material.color.setHex(v ? 0xffe9a0 : 0x6a2a8a); nx.material.emissive.setHex(v ? 0xd8a02a : 0x40104a); } };
      mesh('sph', new T.MeshBasicMaterial({ color: 0x000000, fog: false }), 42, 42, 42, 0, 170, -320, g); mesh('torus', glow(0xffc86a, 0.9), 49, 49, 49, 0, 170, -318, g); mesh('torus', glow(0xff4a8a, 0.5), 56, 56, 56, 0, 170, -317, g);
    }
  }
  /* patch tinggi tanah */
  function wrapHeight() {
    const orig = G.heightAt, list = Object.keys(REALMS).map(function (k) { return REALMS[k]; });
    G.heightAt = function (x, z) { for (let i = 0; i < 3; i++) { const r = list[i]; const d = hyp(x - r.cx, z - r.cz); if (d < r.R + 6) return d < r.R ? r.floor : -3; } return orig.call(G, x, z); };
  }

  /* ---------- monster cerita ---------- */
  S.mons = [];
  const lvScale = function (lv) { return 1 + 0.16 * (Math.max(1, lv) - 1); };
  S.spawnMon = function (base, x, z, o) {
    o = o || {}; const M = C.Monsters, bt = C.MONSTER_TYPES[base] || C.MONSTER_TYPES.slime;
    const lv = Math.max(C.Stats.level, o.lv || 1), k = lvScale(lv) * (o.hpMul || 1);
    const def = Object.assign({}, bt, { id: 'sm_' + (o.id || base), base: base, story: true, name: o.name || bt.name, hp: Math.round(bt.hp * k * (o.elite ? 3.2 : 1)), dmg: Math.round(bt.dmg * (0.9 + lv * 0.06) * (o.dmgMul || 1)), exp: Math.round(bt.exp * (o.elite ? 3 : 1.2)), respawn: 1e9, leash: 140, detect: o.detect || 24, loot: [], gold: [o.elite ? 12 : 2, o.elite ? 30 : 6], patrol: 3 });
    if (o.def) Object.assign(def, o.def);
    const m = M.spawn(def, x, z); m.aggroT = 40; m.sq = o.tag || null; m.state = 'chase';
    if (o.scale) { m.group.scale.setScalar(o.scale); m.radius = def.radius * o.scale; def.labelY = bt.labelY * o.scale; }
    const tint = o.tint == null ? 0x7a3aff : o.tint;
    m.mats.forEach(function (mt) { if (mt.color) mt.color.lerp(new T.Color(tint), 0.55); if (mt.emissive) { mt.emissive.setHex(tint & 0x3f3f3f); mt.userData.be = tint & 0x3f3f3f; } });
    S.mons.push(m); return m;
  };
  S.spawnWave = function (o, p, n, tag) {
    const out = [], kinds = o.kinds || ['slime']; const lv = o.lv || 1;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, r = (o.ring || 10) * (0.5 + Math.random() * 0.6); let x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
      if (G.heightAt(x, z) < 1) { x = p.x; z = p.z; }
      const elite = o.elite && i === 0;
      out.push(S.spawnMon(kinds[i % kinds.length], x, z, { tag: tag, lv: lv, name: elite ? (o.ename || 'Penguasa Ternoda') : (o.name || 'Makhluk Ternoda'), tint: o.tint, elite: elite, scale: elite ? 1.5 : 0 }));
    }
    VF().ringWave(p.x, p.z, 1, o.ring || 10, o.tint || 0x7a3aff, 0.9);
    return out;
  };
  S.removeMon = function (m) {
    if (!m) return; const M = C.Monsters; const i = M.list.indexOf(m); if (i >= 0) M.list.splice(i, 1);
    if (m.group && m.group.parent) m.group.parent.remove(m.group); if (m.label && m.label.remove) m.label.remove();
    const j = S.mons.indexOf(m); if (j >= 0) S.mons.splice(j, 1);
  };
  S.clearMons = function (arr) { (arr || []).forEach(function (m) { if (!m.dead) S.removeMon(m); }); };

  /* ---------- boss cerita ---------- */
  function buildVeyrath() {
    const g = new T.Group(), mats = [], parts = {};
    const M = function (c, e) { const m = mat(c, e); mats.push(m); m.userData.be = e || 0; return m; };
    const body = new T.Group(); g.add(body); parts.body = body;
    mesh('cone', M(0x0c0612, 0x18062a), 1.9, 3.8, 1.9, 0, 1.9, 0, body); mesh('box', M(0x120a1c, 0x200a38), 1.4, 1.5, 0.9, 0, 4.4, 0, body);
    const head = mesh('sph', M(0x080410, 0x12041e), 0.62, 0.78, 0.62, 0, 5.6, 0, body); parts.head = head;
    mesh('box', glow(0xff2a6a, 1), 0.34, 0.08, 0.05, -0.2, 5.65, 0.52, body); mesh('box', glow(0xff2a6a, 1), 0.34, 0.08, 0.05, 0.2, 5.65, 0.52, body);
    parts.crown = new T.Group(); parts.crown.position.set(0, 6.5, 0); body.add(parts.crown);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; mesh('octa', M(0x3a0a5a, 0x7a1aff), 0.18, 0.55, 0.18, Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9, parts.crown); }
    parts.handL = mesh('sph', M(0x0c0612, 0x2a0a4a), 0.45, 0.45, 0.45, -2.3, 3.4, 0.6, body); parts.handR = mesh('sph', M(0x0c0612, 0x2a0a4a), 0.45, 0.45, 0.45, 2.3, 3.4, 0.6, body);
    parts.wingL = mesh('cone', M(0x14081e, 0x1c0830), 0.7, 5.5, 0.12, -2.0, 4.6, -0.8, body); parts.wingL.rotation.z = 0.9; parts.wingR = mesh('cone', M(0x14081e, 0x1c0830), 0.7, 5.5, 0.12, 2.0, 4.6, -0.8, body); parts.wingR.rotation.z = -0.9;
    parts.orb = mesh('sph', glow(0xaa2aff, 0.85), 0.9, 0.9, 0.9, 0, 8.4, 0, body); parts.ring1 = mesh('torus', glow(0xff3a8a, 0.8), 1.8, 1.8, 1.8, 0, 8.4, 0, body); parts.ring2 = mesh('torus', glow(0x9a6aff, 0.8), 2.4, 2.4, 2.4, 0, 8.4, 0, body);
    return { group: g, mats: mats, parts: parts };
  }
  const BOSSES = S.BOSSES = {
    warden: { name: 'Penjaga Ternoda', title: 'MINI-BOSS', base: 'golem', hp: 1100, dmg: 20, scale: 1.55, tint: 0x8a3aff, range: 4.2, kit: [['slam', 'shot'], [], []], bar: 0xb07aff, exp: 220, gold: [60, 90] },
    lostguard: { name: 'Guardian Kehilangan Kendali', title: 'GUARDIAN', base: 'golem', hp: 1500, dmg: 24, scale: 1.8, tint: 0xff7a3a, range: 4.6, kit: [['slam', 'rain'], ['slam', 'rain', 'nova'], []], phases: [0.5, 0], bar: 0xff9a3a, exp: 320, gold: [80, 120] },
    ancient: { name: 'Guardian Kuno Aethon', title: 'GUARDIAN KUNO', base: 'golem', hp: 2200, dmg: 28, scale: 2.0, tint: 0x4ae0a0, range: 5, kit: [['slam', 'shot'], ['slam', 'rain', 'beam'], ['nova', 'rain', 'beam']], phases: [0.6, 0.3], bar: 0x4ae0a0, exp: 520, gold: [120, 180] },
    gatekeeper: { name: 'Penjaga Gerbang Void', title: 'PENJAGA GERBANG', base: 'golem', hp: 2600, dmg: 30, scale: 2.1, tint: 0xff3a7a, range: 5, kit: [['slam', 'shot', 'beam'], ['rain', 'nova', 'beam'], ['nova', 'rain', 'pull']], phases: [0.6, 0.3], bar: 0xff3a7a, exp: 650, gold: [150, 220] },
    voidwarden: { name: 'Penjaga Kehampaan', title: 'BOSS SHADOW', base: 'golem', hp: 2900, dmg: 32, scale: 2.2, tint: 0x5a1aff, range: 5, kit: [['shot', 'beam', 'slam'], ['rain', 'nova', 'pull'], ['nova', 'rain', 'beam', 'pull']], phases: [0.6, 0.3], bar: 0x9a5cff, exp: 800, gold: [180, 260] },
    radiant: { name: 'Sentinel Radian', title: 'BOSS LIGHT', base: 'golem', hp: 2900, dmg: 32, scale: 2.2, tint: 0xffd35a, range: 5, kit: [['beam', 'slam', 'shot'], ['rain', 'nova', 'beam'], ['nova', 'rain', 'beam', 'pull']], phases: [0.6, 0.3], bar: 0xffd35a, exp: 800, gold: [180, 260] },
    shadecl: { name: 'Bayangan Veyrath', title: 'GEMA VEYRATH', base: 'golem', hp: 5200, dmg: 36, scale: 2.4, tint: 0x7a1aff, range: 5.5, kit: [['shot', 'beam', 'slam'], ['rain', 'nova', 'pull'], ['nova', 'rain', 'beam', 'pull']], phases: [0.6, 0.3], bar: 0xaa2aff, exp: 1500, gold: [400, 600] },
    veyrath: { name: 'VEYRATH', title: 'FINAL BOSS · THE VOID', base: 'golem', build: buildVeyrath, hp: 6800, dmg: 40, scale: 2.0, tint: 0xaa2aff, range: 6.5, kit: [['shot', 'beam', 'slam'], ['rain', 'nova', 'pull', 'summon'], ['nova', 'rain', 'beam', 'pull', 'summon']], phases: [0.66, 0.33], bar: 0xaa2aff, exp: 3000, gold: [800, 1200], veyrath: true }
  };
  S.spawnBoss = function (id, p, tag, o) {
    const B = BOSSES[id], lv = (o && o.lv) || 1, M = C.Monsters, bt = C.MONSTER_TYPES[B.base];
    const k = lvScale(Math.max(C.Stats.level, lv)) * 0.55 + 0.45;
    const def = Object.assign({}, bt, { id: 'sb_' + id, base: B.base, story: true, sb: B, name: B.name, hp: Math.round(B.hp * k), dmg: Math.round(B.dmg * (0.8 + Math.max(C.Stats.level, lv) * 0.04)), exp: B.exp, gold: B.gold, loot: [], respawn: 1e9, leash: 200, detect: 70, range: B.range, windup: 0.9, atkCd: 2.6, speed: 2.4, chaseSpeed: 3.3, patrol: 2, weak: o && o.weak || 'water', resist: 'none', hover: 0 });
    if (B.build) def.build = B.build;
    const m = M.spawn(def, p.x, p.z); m.sq = tag; m.state = 'chase'; m.aggroT = 60; m.group.scale.setScalar(B.scale); m.radius = bt.radius * B.scale * (B.veyrath ? 1.2 : 1); def.labelY = bt.labelY * B.scale * (B.veyrath ? 1.7 : B.custom ? 1.5 : 1); 
    if (!B.veyrath && !B.custom) m.mats.forEach(function (mt) { if (mt.color) mt.color.lerp(new T.Color(B.tint), 0.6); if (mt.emissive) { mt.emissive.setHex(B.tint & 0x303030); mt.userData.be = B.tint & 0x303030; } });
    m.label.classList.add('boss-label');
    m.sb = { phase: 1, t: 3, cast: null, riseT: 0 }; m.bossId = id; S.bossM = m; S.mons.push(m); if (S.bossInit) S.bossInit(m, B);
    C.UI.banner(B.title + ': ' + B.name); if (C.Audio) C.Audio.sfx('roar', 0.8); S.shake(0.2, 0.6);
    if (S.music) S.music(B.veyrath ? 'epic' : 'tense');
    if (S.bossLine) S.bossLine(id, 'spawn');
    return m;
  };
  S.removeBoss = function (m) { S.removeMon(m); if (S.bossM === m) S.bossM = null; S.hideBar(); if (S.music) S.music(S.realmOf(C.Player.pos) === 'moon' ? 'dark' : S.realmOf(C.Player.pos) === 'light' ? 'light' : null); };
  S.bossDefeated = function (m, q, o) {
    const B = m.def.sb; if (S.bossM === m) S.bossM = null; S.hideBar();
    C.UI.banner('✔ ' + B.name.toUpperCase() + ' DIKALAHKAN');
    const p = m.pos; VF().burst(p.x, p.y + 3, p.z, { n: 60, speed: 12, life: 1.4, s0: 1.4, s1: 0.1, c0: B.bar, c1: 0xffffff }); VF().ringWave(p.x, p.z, 2, 22, B.bar, 1.2); VF().flash('#fff', 0.25, 0.5); S.shake(0.3, 0.9);
    if (C.Audio) C.Audio.sfx('boom', 1);
    if (S.bossLine) S.bossLine(m.bossId, 'death');
    setTimeout(function () { S.removeMon(m); }, 1800);
    if (S.music) S.music(null);
  };
  const bar = { el: null };
  S.hideBar = function () { if (bar.el) bar.el.style.display = 'none'; };
  function updBar(m) {
    if (!bar.el) { bar.el = document.createElement('div'); bar.el.id = 'sBar'; bar.el.innerHTML = '<div class="t"></div><div class="nm"></div><div class="f"><i></i></div><div class="ph"></div>'; document.getElementById('hud').appendChild(bar.el); }
    const B = m.def.sb; bar.el.style.display = 'block'; bar.el.style.borderColor = '#' + B.bar.toString(16).padStart(6, '0');
    bar.el.children[0].textContent = B.title; bar.el.children[1].textContent = B.name; bar.el.children[2].firstChild.style.width = Math.max(0, m.hp / m.maxHp * 100).toFixed(1) + '%'; bar.el.children[2].firstChild.style.background = 'linear-gradient(90deg,#' + (B.bar & 0x7f7f7f).toString(16).padStart(6, '0') + ',#' + B.bar.toString(16).padStart(6, '0') + ')';
    bar.el.children[3].textContent = 'FASE ' + m.sb.phase + '/' + (B.phases ? 3 : 1);
  }
  /* proyektil & zona */
  S.projs = []; S.zones = [];
  S.shootP = function (m, ang, speed, dmg, color, size) {
    const mm = new T.Mesh(geo('sph'), glow(color, 0.95)); mm.scale.setScalar(size || 0.5); scene.add(mm);
    const o = { m: mm, x: m.pos.x + Math.sin(ang) * 2, z: m.pos.z + Math.cos(ang) * 2, dx: Math.sin(ang), dz: Math.cos(ang), v: speed, dmg: dmg, life: 3.2 }; S.projs.push(o); return o;
  };
  const dmgPlayer = function (n) { if (!C.Stats.dead) C.Stats.hurt(n); };
  const ATT = {
    slam: function (m, B) {
      const R = 5.5 + B.scale, x = m.pos.x + Math.sin(m.heading) * 2.5, z = m.pos.z + Math.cos(m.heading) * 2.5;
      VF().telegraph('circle', x, z, R, 0, 1.0); return { dur: 1.05, end: function () { VF().ringWave(x, z, 1, R, B.tint, 0.6); VF().burst(x, m.pos.y + 0.5, z, { n: 20, speed: 8, life: 0.7, s0: 0.8, s1: 0.05, c0: B.tint, c1: 0xffffff }); if (C.Audio) C.Audio.sfx('boom', 0.6); S.shake(0.16, 0.3); const pp = C.Player.pos; if (hyp(pp.x - x, pp.z - z) < R + 0.3) dmgPlayer(m.def.dmg * 1.3); } };
    },
    shot: function (m, B) {
      const a0 = Math.atan2(C.Player.pos.x - m.pos.x, C.Player.pos.z - m.pos.z), n = m.sb.phase >= 2 ? 7 : 5;
      return { dur: 0.9, start: function () { if (C.Audio) C.Audio.sfx('charge', 0.4); }, end: function () { for (let i = 0; i < n; i++) S.shootP(m, a0 + (i - (n - 1) / 2) * 0.22, 14, m.def.dmg * 0.8, B.tint, 0.55); if (C.Audio) C.Audio.sfx('whoosh', 0.6); } };
    },
    rain: function (m, B) {
      const pp = C.Player.pos, n = 4 + m.sb.phase, pts = [];
      for (let i = 0; i < n; i++) { pts.push({ t: i * 0.35, x: pp.x + rnd(-5, 5) + (i === 0 ? 0 : 0), z: pp.z + rnd(-5, 5), done: false, shown: false }); }
      return { dur: n * 0.35 + 1.1, tick: function (k, dt, tt) { for (const p of pts) { if (!p.shown && tt >= p.t) { p.shown = true; VF().telegraph('circle', p.x, p.z, 3.2, 0, 0.95); } if (p.shown && !p.done && tt >= p.t + 0.95) { p.done = true; VF().ringWave(p.x, p.z, 0.5, 3.2, B.tint, 0.5); VF().burst(p.x, G.heightAt(p.x, p.z) + 0.5, p.z, { n: 14, speed: 6, life: 0.6, s0: 0.7, s1: 0.05, c0: B.tint, c1: 0xffffff }); if (C.Audio) C.Audio.sfx('crack', 0.5); const q = C.Player.pos; if (hyp(q.x - p.x, q.z - p.z) < 3.4) dmgPlayer(m.def.dmg * 1.1); } } } };
    },
    nova: function (m, B) {
      const R = 16 + B.scale * 2; VF().telegraph('circle', m.pos.x, m.pos.z, R, 0, 1.9);
      return { dur: 2.0, end: function () { VF().ringWave(m.pos.x, m.pos.z, 1, R, B.tint, 0.9); VF().flash('#fff', 0.18, 0.25); S.shake(0.3, 0.5); if (C.Audio) C.Audio.sfx('boom', 0.9); const pp = C.Player.pos; if (hyp(pp.x - m.pos.x, pp.z - m.pos.z) < R && pp.y < G.heightAt(pp.x, pp.z) + 0.9) dmgPlayer(m.def.dmg * 1.5); } };
    },
    beam: function (m, B) {
      const a = Math.atan2(C.Player.pos.x - m.pos.x, C.Player.pos.z - m.pos.z), L = 34;
      VF().telegraph('rect', m.pos.x, m.pos.z, L, a, 1.3, { width: 3.4 });
      return { dur: 1.4, end: function () { for (let i = 1; i <= 8; i++) { const x = m.pos.x + Math.sin(a) * i * 4.2, z = m.pos.z + Math.cos(a) * i * 4.2; VF().burst(x, G.heightAt(x, z) + 1, z, { n: 8, speed: 4, life: 0.5, s0: 0.9, s1: 0.1, c0: B.tint, c1: 0xffffff }); } VF().flash('#fff', 0.12, 0.2); if (C.Audio) C.Audio.sfx('zap', 0.7); S.shake(0.2, 0.3); const pp = C.Player.pos, dx = pp.x - m.pos.x, dz = pp.z - m.pos.z, al = dx * Math.sin(a) + dz * Math.cos(a), pr = Math.abs(dx * Math.cos(a) - dz * Math.sin(a)); if (al > 0 && al < L && pr < 2.1) dmgPlayer(m.def.dmg * 1.4); } };
    },
    pull: function (m, B) {
      VF().telegraph('circle', m.pos.x, m.pos.z, 12, 0, 1.4);
      return { dur: 1.6, tick: function (k, dt, tt) { if (tt > 0.3 && tt < 1.4) { const pp = C.Player.pos, dx = m.pos.x - pp.x, dz = m.pos.z - pp.z, d = hyp(dx, dz); if (d < 16 && d > 3) { const nx = pp.x + dx / d * 8 * dt, nz = pp.z + dz / d * 8 * dt; if (G.heightAt(nx, nz) > 1) { pp.x = nx; pp.z = nz; } } } }, end: function () { VF().ringWave(m.pos.x, m.pos.z, 1, 7, B.tint, 0.5); S.shake(0.2, 0.3); const pp = C.Player.pos; if (hyp(pp.x - m.pos.x, pp.z - m.pos.z) < 7) dmgPlayer(m.def.dmg * 1.2); } };
    },
    summon: function (m, B) {
      return { dur: 1.2, start: function () { if (S.bark) S.bark('VEYRATH', 'Bangkitlah, pelayanku!'); }, end: function () { const w = S.spawnWave({ kinds: ['slime', 'imp'], ring: 9, lv: C.Stats.level, name: 'Pelayan Void', tint: B.tint }, m.pos, 3, null); w.forEach(function (x) { x.sq = null; }); } };
    }
  };
  S.ATT = ATT; S.lvScale = lvScale; S.dmgPlayer = dmgPlayer; S.updBar = function (m) { updBar(m); };
  S.think = function (m, dp, dt) {
    const B = m.def.sb; if (!B || m.dead || !m.sb) return; const sb = m.sb;
    if (S.bossM === m) updBar(m);
    if (sb.riseT > 0) { sb.riseT -= dt; m.riseT = sb.riseT; } else if (m.riseT > 0 && B.veyrath) m.riseT = 0;
    if (B.phases) {
      const f = m.hp / m.maxHp, ph = f <= B.phases[1] ? 3 : f <= B.phases[0] ? 2 : 1;
      if (ph > sb.phase) { sb.phase = ph; sb.cast = null; sb.t = 3; if (S.bossPhase) S.bossPhase(m, ph); }
    }
    if (sb.cast) {
      const c = sb.cast; c.t += dt; if (c.a.tick) c.a.tick(c.t / c.a.dur, dt, c.t);
      if (c.t >= c.a.dur) { try { c.a.end && c.a.end(); } catch (e) { console.warn(e); } sb.cast = null; sb.t = (B.veyrath ? 1.6 : 2.3) - sb.phase * 0.25; m.speedMul = 1; }
      else m.speedMul = 0.35;
      return;
    }
    sb.t -= dt;
    const kit = B.kit[sb.phase - 1] && B.kit[sb.phase - 1].length ? B.kit[sb.phase - 1] : B.kit[0];
    if (sb.t <= 0 && dp < 60 && m.stunT <= 0 && !C.Stats.dead) {
      const k = kit[(sb.n = ((sb.n || 0) + (Math.random() < 0.5 ? 1 : 2))) % kit.length], a = ATT[k](m, B);
      sb.cast = { a: a, t: 0 }; if (a.start) a.start();
    }
  };
  S.strike = function (m) {
    const D = m.def, pp = C.Player.pos, dx = pp.x - m.pos.x, dz = pp.z - m.pos.z, d = hyp(dx, dz) || 1;
    if (D.base === 'imp') { C.Monsters.shoot(m, dx / d, dz / d); return; }
    const R = D.range + 1.2; VF().ringWave(m.pos.x + Math.sin(m.heading) * 1.4, m.pos.z + Math.cos(m.heading) * 1.4, 0.5, Math.min(R, 6), D.sb ? D.sb.tint : 0x8a3aff, 0.4);
    if (d <= R) C.Stats.hurt(D.dmg); m.slamT = 0.4;
  };
  S.animate = function (m, dt) {
    m.phase += dt * (m.moving ? 10 : 2.5); const p = m.parts, s = Math.sin(m.phase), t = performance.now() / 1000;
    if (m.def.id === 'sb_veyrath') {
      p.body.position.y = 0.4 + Math.sin(t * 1.4) * 0.25; p.crown.rotation.y += dt * (0.8 + m.sb.phase * 0.5); p.ring1.rotation.x += dt * 1.6; p.ring2.rotation.y += dt * 1.1; p.orb.scale.setScalar(0.9 + Math.sin(t * 4) * 0.12 + (m.sb.cast ? 0.5 : 0));
      p.handL.position.y = 3.4 + Math.sin(t * 2) * 0.3 + (m.sb.cast ? 1.2 : 0); p.handR.position.y = 3.4 + Math.cos(t * 2) * 0.3 + (m.sb.cast ? 1.2 : 0); p.wingL.rotation.z = 0.9 + Math.sin(t * 1.5) * 0.12; p.wingR.rotation.z = -0.9 - Math.sin(t * 1.5) * 0.12; return;
    }
    if (m.def.base === 'slime' && p.body) { const w = m.state === 'windup'; p.body.scale.set(w ? 1.25 : 1 + 0.08 * s, w ? 0.55 : 0.8 - 0.1 * s, w ? 1.25 : 1 + 0.08 * s); if (p.eyes) p.eyes.scale.y = p.body.scale.y / 0.8; }
    else if (m.def.base === 'imp' && p.flame) p.flame.scale.set(1, (m.state === 'windup' ? 1.9 : 1) + 0.25 * Math.sin(m.phase * 3), 1);
    else if (p.legL) { const sw = m.moving ? s * 0.5 : 0; p.legL.rotation.x = sw; p.legR.rotation.x = -sw; let arm = -sw * 0.6; if (m.state === 'windup' || (m.sb && m.sb.cast)) arm = -2.4; else if (m.slamT > 0) arm = 0.9; p.armL.rotation.x += (arm - p.armL.rotation.x) * Math.min(1, dt * 18); p.armR.rotation.x += (arm - p.armR.rotation.x) * Math.min(1, dt * 18); }
  };

  /* ---------- elemen Shadow / Light / Duality ---------- */
  S.defineElements = function (ELEMENTS, ORDER) {
    S._EL = ELEMENTS; S._ORDER = ORDER;
    ELEMENTS.shadow = { id: 'shadow', name: 'Bayangan', color: 0x7a2cff, css: '#a06bff',
      basic: { name: 'Tusukan Void', type: 'proj', mul: 1.15, speed: 26, size: 0.32, range: 17, cd: 0.4, mana: 0, slow: { t: 1.2, f: 0.8 } },
      s1: { name: 'Shadow Bolt', type: 'proj', mul: 2.4, speed: 24, size: 0.6, range: 22, cd: 4, mana: 12, pierce: true, slow: { t: 2.5, f: 0.55 } },
      s2: { name: 'Shadow Step', type: 'dash', dist: 11, mul: 2.1, stun: 0.5, cd: 4, mana: 12 },
      ult: { name: 'Void Eclipse', type: 'aoe', at: 'target', radius: 11, mul: 6.2, delay: 0.9, cd: 30, mana: 42, knock: -6, stun: 2, destroy: true } };
    ELEMENTS.light = { id: 'light', name: 'Cahaya', color: 0xffd35a, css: '#ffd35a',
      basic: { name: 'Sinar Suci', type: 'proj', mul: 1.15, speed: 32, size: 0.3, range: 18, cd: 0.38, mana: 0 },
      s1: { name: 'Solar Lance', type: 'proj', mul: 2.5, speed: 34, size: 0.5, range: 25, cd: 4, mana: 12, pierce: true },
      s2: { name: 'Divine Protection', type: 'buff', defMul: 2.2, t: 8, cd: 14, mana: 16 },
      ult: { name: 'Solar Judgment', type: 'aoe', at: 'target', radius: 12, mul: 6.4, delay: 0.8, cd: 30, mana: 42, stun: 2.5, destroy: true } };
    ELEMENTS.duality = { id: 'duality', name: 'Duality', color: 0xe0b8ff, css: '#e0b8ff',
      basic: { name: 'Twin Spark', type: 'proj', mul: 1.5, speed: 34, size: 0.36, range: 19, cd: 0.36, mana: 0 },
      s1: { name: 'Twin Edge', type: 'proj', mul: 3.1, speed: 32, size: 0.6, range: 24, cd: 3.5, mana: 12, pierce: true, slow: { t: 2, f: 0.6 } },
      s2: { name: 'Balance', type: 'heal', pct: 0.45, cd: 12, mana: 18 },
      ult: { name: 'Eclipse Duality', type: 'aoe', at: 'self', radius: 15, mul: 9.5, delay: 0.6, cd: 32, mana: 50, stun: 3, knock: 6, destroy: true } };
    S.unlockEls();
  };
  S.unlockEls = function () { if (!S._ORDER) return; ['shadow', 'light', 'duality'].forEach(function (id) { if (S.st.el[id] && S._ORDER.indexOf(id) < 0) S._ORDER.push(id); }); };
  S.grantElement = function (id) {
    S.st.el[id] = true; S.unlockEls(); if (C.UI.renderPicker) C.UI.renderPicker(); C.Combat.setElement(id, true); S.save();
  };
  /* aura & kosmetik */
  let auraT = 0;
  S.auraTick = function (dt) {
    auraT -= dt; if (auraT > 0 || S.busy() && !S.cut.aura) return; auraT = 0.09;
    const P = C.Player.pos, el = C.Combat.element, v = VF(), cs = S.st.cos;
    const em = function (c, up, r) { const a = Math.random() * TAU; v.emit({ x: P.x + Math.cos(a) * r, y: P.y + rnd(0.1, 1.8), z: P.z + Math.sin(a) * r, vy: up, life: 0.9, s0: 0.35, s1: 0.02, c0: c, c1: 0xffffff, tex: 'glow' }); };
    if (el === 'shadow' || el === 'duality') { em(0x7a2cff, -0.5, 0.8); em(0x2a0a5a, 0.4, 0.9); }
    if (el === 'light' || el === 'duality') { em(0xffd35a, 1.6, 0.7); em(0xffffff, 1.2, 0.5); }
    if (cs.halo) v.emit({ x: P.x + Math.cos(performance.now() / 300) * 0.35, y: P.y + 2.4, z: P.z + Math.sin(performance.now() / 300) * 0.35, life: 0.6, s0: 0.25, s1: 0.02, c0: 0xffe08a, tex: 'glow' });
    if (cs.cape) em(0x8fe0ff, 0.6, 0.6);
    if (cs.crown) v.emit({ x: P.x + rnd(-0.3, 0.3), y: P.y + 2.2, z: P.z + rnd(-0.3, 0.3), vy: 0.8, life: 0.8, s0: 0.3, s1: 0.02, c0: Math.random() < 0.5 ? 0xe0b8ff : 0xffd35a, tex: 'glow' });
  };

  /* ---------- beacon ---------- */
  let beacon = null;
  S.beaconUpdate = function (dt) {
    if (!beacon) { beacon = new T.Group(); beacon.add(mesh('cyl', glow(0xffe08a, 0.28), 0.5, 70, 0.5, 0, 35, 0)); const r = mesh('torus', glow(0xffe08a, 0.8), 1.8, 1.8, 1.8, 0, 0.3, 0); r.rotation.x = Math.PI / 2; beacon.add(r); beacon.userData.r = r; beacon.visible = false; scene.add(beacon); }
    const tr = S.tracker(); const t = tr && tr.target;
    if (!t || S.busy() || S.realmOf(C.Player.pos) !== (t.realm || null) || C.Arena.active) { beacon.visible = false; return; }
    beacon.visible = true; beacon.position.set(t.x, G.heightAt(t.x, t.z), t.z); const s = 1 + Math.sin(performance.now() / 300) * 0.15; beacon.userData.r.scale.set(1.8 * s, 1.8 * s, 1.8 * s);
  };

  /* ---------- update dunia ---------- */
  let envAcc = 0;
  S.worldUpdate = function (dt) {
    if (C.Arena.active) return;
    envAcc += dt; if (envAcc > 0.5) { envAcc = 0; S.syncEnv(); }
    // peluncur proyektil boss
    for (let i = S.projs.length - 1; i >= 0; i--) {
      const p = S.projs[i]; p.x += p.dx * p.v * dt; p.z += p.dz * p.v * dt; p.life -= dt; p.m.position.set(p.x, G.heightAt(p.x, p.z) + 1.2, p.z);
      const pp = C.Player.pos; let done = p.life <= 0;
      if (!C.Stats.dead && hyp(p.x - pp.x, p.z - pp.z) < 1.0 && Math.abs(pp.y + 1 - p.m.position.y) < 2.2) { C.Stats.hurt(p.dmg); VF().burst(p.x, p.m.position.y, p.z, { n: 10, speed: 5, life: 0.4, s0: 0.5, s1: 0.05, c0: 0xff7aff }); done = true; }
      if (done) { scene.remove(p.m); p.m.material.dispose(); S.projs.splice(i, 1); }
    }
    // bersihkan monster mati
    for (let i = S.mons.length - 1; i >= 0; i--) { const m = S.mons[i]; if (m.dead && m.deathT <= 0 && !m.def.sb) { S.removeMon(m); } }
    if (S.bossM && (S.bossM.dead)) S.hideBar();
    S.auraTick(dt);
    // animasi prop
    const t = performance.now() / 1000, nx = S.props.nexus; if (nx) { nx.cr.rotation.y += dt * 0.6; nx.ring.rotation.z += dt * 0.8; }
    for (const k in S.props) { const o = S.props[k]; if (o && o.sw && o.g.visible) { o.sw.rotation.z += dt * 0.6; o.r2.rotation.z += dt * 1.2; } if (o && o.on && o.cr) o.cr.rotation.y += dt; if (o && o.fire) o.fire.scale.y = 1 + Math.sin(t * 9) * 0.2; }
    // jaga pemain tak jatuh dari realm
    if (S.realmOf(C.Player.pos)) { const P = C.Player.pos; if (P.y < 5) { const r = REALMS[S.realmOf(P)]; P.set(r.cx, r.floor + 0.5, r.cz + r.R * 0.5); } }
    // frame Intro: invulnerable saat cutscene
    if (S.busy()) C.Stats.iframe = Math.max(C.Stats.iframe || 0, 0.5);
  };

  /* ---------- bangun dunia ---------- */
  S.buildWorld = function () {
    C = S.C; G = C.Game; scene = G.scene;
    wrapHeight();
    Object.keys(SITES).forEach(function (id) { const s = SITES[id]; const r = resolve(s[1], s[2]); sp[id] = { id: id, name: s[0], x: r.x, z: r.z, y: G.heightAt(r.x, r.z), realm: null }; });
    Object.keys(RS).forEach(function (id) { const s = RS[id], R = REALMS[s[0]]; sp[id] = { id: id, name: R.name, x: R.cx + s[1], z: R.cz + s[2], y: R.floor, realm: s[0] }; });
    ['moon', 'light', 'eclipse'].forEach(buildRealm);
    buildShelter(); buildNexus(); buildRuins(); buildGate(); buildCamp('lyracamp', 0x4a6a9a); buildCamp('kaelencamp', 0x7a4a3a);
    buildShrine('sh_home', 'shrine_home', 0xff8a3a); buildShrine('sh_forest', 'f_shrine', 0x4ae0a0); buildShrine('sh_reef', 'r_shrine', 0x3ba7ff); buildShrine('sh_snow', 's_shrine', 0x8fe0ff); buildShrine('sh_vol', 'v_shrine', 0xff5a2a);
    buildPedestal('ped1', 'f_ped1', 0xff5a2a); buildPedestal('ped2', 'f_ped2', 0x3ba7ff); buildPedestal('ped3', 'f_ped3', 0xb08a4a); buildPedestal('ped4', 'f_ped4', 0x8fe3b8);
    buildPortal('moon', 'moonrift', 0x9a5cff); buildPortal('light', 'lightgate', 0xffd35a); buildPortal('eclipse', 'nexus', 0xff3a8a);
    for (const k of ['m_ret', 'l_ret', 'e_ret']) {
      const rid = k[0] === 'm' ? 'moon' : k[0] === 'l' ? 'light' : 'eclipse', p = sp[k], g = new T.Group(); g.position.set(p.x, p.y, p.z);
      mesh('torus', glow(0x8fe0ff, 0.9), 1.6, 1.6, 1.6, 0, 1.8, 0, g); mesh('cyl', glow(0x8fe0ff, 0.3), 1.1, 0.1, 1.1, 0, 0.1, 0, g); S.realmG[rid].add(g); g.position.set(p.x - REALMS[rid].cx, 0, p.z - REALMS[rid].cz);
      S.addInter({ id: 'ret_' + rid, x: p.x, z: p.z, r: 3.5, realm: rid, label: 'KEMBALI KE PULAU', fn: function () { S.exitRealm(rid); } });
    }
    // NPC cerita
    npcDef('eldric', 'Eldric', 'Pemandu Kuno', 'eldric_s', { shirt: 0x3a4a7a, pants: 0x2a2a3a, hair: 0xeeeeee, hairStyle: 'long', beard: true, beardColor: 0xeeeeee, skin: 0xe3b48a, tool: 'staff', robe: true, hat: 'hood', h: 1.0, mood: 'smile' }, { base: 'Aetheria menyimpan banyak rahasia, Nak.', talk: ['Nexus memanggilmu, Nak. Aku hanya menuntun.', 'Keseimbangan adalah satu-satunya kekuatan sejati.'], post: ['Dunia kembali bernapas. Terima kasih, Penjaga Duality.', 'Aku sudah tua, tapi hari ini aku merasa muda lagi.'] });
    npcDef('lyras', 'Lyra', 'Cendekiawan Elemen', 'lyracamp', { shirt: 0x2a7a8a, pants: 0x3a3a5a, hair: 0x7a2a1a, hairStyle: 'long', skin: 0xf2cfa8, book: true, skirt: true, skirtColor: 0x2a5a6a, mood: 'open', freckles: true }, { base: 'Energi elemental selalu bisa diukur... kecuali yang ini.', talk: ['Catatanku penuh dengan angka yang tak masuk akal!', 'Cahaya dan bayangan saling bergantung. Menarik, bukan?'], post: ['Data baruku menunjukkan Nexus stabil! Aku akan menulis buku.', 'Kau tahu? Duality adalah topik penelitian terbaikku.'] });
    npcDef('kaelen', 'Kaelen', 'Prajurit yang Jatuh', 'kaelencamp', { shirt: 0x5a3a3a, pants: 0x2a2a2a, hair: 0x1a1a22, skin: 0xc88f64, plate: true, pads: true, scar: true, serious: true, tool: 'sword', cape: true, mood: 'flat', stubble: true, h: 1.06 }, { base: 'Aku tak bicara dengan orang yang belum teruji.', talk: ['Tebasan tanpa niat hanya membuang tenaga.', 'Jangan percaya siapa pun terlalu cepat.'], post: ['Kau layak... aku akui itu.', 'Bila monster kembali liar, aku akan berdiri di sampingmu.'] });
    npcDef('tarn', 'Pak Tarn', 'Petani Terdampak', 'tarn', { shirt: 0x7a6a3a, pants: 0x4a4036, hair: 0xdddddd, skin: 0xc88f64, hat: 'straw', stubble: true, tool: 'hammer', apron: true }, { base: 'Ladangku rusak diinjak makhluk aneh itu...', post: ['Ladangku hijau lagi! Terima kasih, Nak.'] });
    S.buildNPCsLate();
    S.placeAll(); S.applyFlags();
    S.hookRpg();
  };
  S.buildNPCsLate = function () {
    // Seraphiel & Nocthar berada di realm: dibuat di titik realm, NPCs.add memakai findFreeSpot; geser manual
    const mk = function (id, name, role, st, look, lines) { const n = npcDef(id, name, role, 'eldric_s', look, lines); const p = sp[st]; n.pos.set(p.x, p.y, p.z); n.col.x = p.x; n.col.z = p.z; n.model.group.position.copy(n.pos); n.model.group.visible = true; return n; };
    mk('nocthar', 'Nocthar', 'Penjaga Bayangan', 'm_noct', { shirt: 0x1a1226, pants: 0x120a1e, hair: 0x2a2a3a, hairStyle: 'long', skin: 0xb8b0c0, plate: true, pads: true, cape: true, tool: 'sword', serious: true, mood: 'flat', h: 1.12, orbs: true }, { base: 'Bayangan bukan musuh cahaya.', post: ['Bayangan dan cahaya berdamai berkatmu.'] });
    mk('seraphiel', 'Seraphiel', 'Penjaga Cahaya', 'l_sera', { shirt: 0xf0e6c0, pants: 0xe0d8b8, hair: 0xe8d8a0, hairStyle: 'long', skin: 0xf6dcc4, plate: true, pads: true, cape: true, tool: 'spear', crown: true, mood: 'smile', h: 1.12, orbs: true }, { base: 'Cahaya sejati lahir dari keseimbangan.', post: ['Cahaya bersinar bersama bayangan. Kau lakukan dengan baik.'] });
  };
  S.applyFlags = function () {
    const F = S.st.flags;
    ['sh_home', 'sh_forest', 'sh_reef', 'sh_snow', 'sh_vol'].forEach(function (k) { if (S.props[k]) S.props[k].setOn(!!F['sh_' + k]); });
    ['ped1', 'ped2', 'ped3', 'ped4'].forEach(function (k) { if (S.props[k]) S.props[k].setOn(!!F['sh_' + k]); });
    Object.keys(S.st.portals).forEach(function (k) { if (S.props[k]) S.props[k].g.visible = true; });
    if (S.props.nexus) S.props.nexus.setHealed(!!F.nexus_healed);
    if (S.props.gate) S.props.gate.setOpen(!!F.gate_open);
    if (S.props.altar) S.props.altar.setOn(!!F.altar_on);
  };
  S.hookRpg = function () { };
})();
