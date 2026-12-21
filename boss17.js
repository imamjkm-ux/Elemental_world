/* boss17.js - V1.7.0: Portal Nexus = kristal kosmik gelap; Boss VEYRATH dirombak (model kosmik, 7 skill unik, HP/damage naik, fase);
   monster kendali Veyrath (tubuh hitam + aura kosmik); Boss Cahaya & Bayangan (model tambahan, 6 skill baru, HP/damage). Memakai kerangka S.BOSSES / S.ATT. */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, S = J.Story;
  if (!S || !S.B2 || !S.BOSSES || !S.BOSSES.veyrath) { console.warn('boss17: prasyarat belum siap'); return; }
  const B2 = S.B2, H = S.H, hyp = Math.hypot, TAU = Math.PI * 2, rnd = H.rnd, mat = H.mat, glow = H.glow, mesh = H.mesh, ATT = S.ATT, BS = S.BOSSES;
  const VF = function () { return J.VFX; }, G = J.Game, C = function () { return S.C; };
  const PP = function () { return C().Player.pos; }, gy = function (x, z) { return G.heightAt(x, z); };
  const tele = function (k, x, z, s, rot, life, o) { VF().telegraph(k, x, z, s, rot, life, o); };
  const dmgP = function (n) { if (!C().Stats.dead) S.dmgPlayer ? S.dmgPlayer(Math.max(1, Math.round(n))) : C().Stats.hurt(n); };
  const gm = function (kind, color, op, sx, sy, sz, x, y, z, life) { const o = mesh(kind, glow(color, op), sx, sy, sz, x, y, z); return B2.add(o, life); };
  const shake = function (a, d) { S.shake(a, d); }, snd = function (n) { try { S.snd(n); } catch (e) { } };
  const pushP = function (x, z, ang, speed, dmg, color, size, life) { S.shootP({ pos: { x: x, z: z } }, ang, speed, dmg, color, size); };
  const PURP = 0x9a3aff, PINK = 0xff3a9a, VIO = 0x5a1aa8, DEEP = 0x06020e;

  /* ================= 1. PORTAL NEXUS = KRISTAL KOSMIK GELAP ================= */
  const starTex = (function () { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#06020e'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 22; i++) { const g = x.createRadialGradient(Math.random() * 128, Math.random() * 128, 0, 0, 0, 1); }
    for (let i = 0; i < 6; i++) { const cx = Math.random() * 128, cy = Math.random() * 128, g = x.createRadialGradient(cx, cy, 2, cx, cy, 34 + Math.random() * 20); g.addColorStop(0, 'rgba(120,40,200,.55)'); g.addColorStop(1, 'rgba(6,2,14,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }
    for (let i = 0; i < 70; i++) { x.fillStyle = 'rgba(255,' + (200 + (Math.random() * 55 | 0)) + ',255,' + (0.5 + Math.random() * 0.5) + ')'; const s = Math.random() < 0.15 ? 2 : 1; x.fillRect(Math.random() * 128, Math.random() * 128, s, s); }
    const t = new T.CanvasTexture(x.canvas); t.wrapS = t.wrapT = T.RepeatWrapping; return t; })();
  const cosmicMat = function (tint, em) { return new T.MeshLambertMaterial({ map: starTex, emissiveMap: starTex, color: tint || 0x4a2a7a, emissive: em || 0xffffff, emissiveIntensity: 0.55, flatShading: true }); };
  const DK = {};
  function motes(n, R, col, size) { const p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, u = Math.random() * 2 - 1, r = R * (0.5 + Math.random() * 0.6), s = Math.sqrt(1 - u * u); p[i * 3] = Math.cos(a) * s * r; p[i * 3 + 1] = u * r; p[i * 3 + 2] = Math.sin(a) * s * r; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); return new T.Points(g, new T.PointsMaterial({ color: col, size: size || 0.22, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false })); }
  function buildNexus2() {
    const P = S.props && S.props.nexus; if (!P || P.v17) return false; const g = P.g;
    [P.cr, P.cr2, P.ring].forEach(function (o) { if (o) o.visible = false; });
    const root = new T.Group(); g.add(root); const sh = [], dm = cosmicMat(0x3a1a6a);
    // kristal utama tak beraturan: ico memanjang yang dibengkokkan + 9 pecahan runcing berbeda ukuran/arah
    const mg = new T.IcosahedronGeometry(1, 1), pos = mg.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = 0.78 + 0.5 * Math.abs(Math.sin(x * 5.1 + y * 3.3 + z * 4.7)); pos.setXYZ(i, x * k, y * k * 1.9, z * k); } mg.computeVertexNormals();
    const main = new T.Mesh(mg, dm); main.scale.set(1.8, 2.1, 1.6); main.position.y = 4.4; main.rotation.set(0.1, 0.4, 0.12); root.add(main);
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + Math.random() * 0.4, h = 1.6 + Math.random() * 3.4, s = new T.Mesh(new T.OctahedronGeometry(1, 0), cosmicMat(i % 2 ? 0x2a1050 : 0x4a1a8a)); s.scale.set(0.45 + Math.random() * 0.4, h, 0.45 + Math.random() * 0.4); s.position.set(Math.cos(a) * (1.6 + Math.random()), h * 0.55 + 0.4, Math.sin(a) * (1.6 + Math.random())); s.rotation.set(Math.sin(a) * 0.5, Math.random() * 3, -Math.cos(a) * 0.5); root.add(s); sh.push(s); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, s = new T.Mesh(new T.OctahedronGeometry(1, 0), cosmicMat(0x24083e)); s.scale.set(0.35, 1.3 + Math.random(), 0.35); s.position.set(Math.cos(a) * 3.5, 6 + Math.random() * 3, Math.sin(a) * 3.5); s.userData.ph = Math.random() * 6; root.add(s); DK.fl = DK.fl || []; DK.fl.push(s); }   // pecahan melayang
    const core = new T.Mesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ color: 0xff7ae8, transparent: true, opacity: 0.95 })); core.scale.setScalar(0.8); core.position.y = 4.4; root.add(core);
    const coreH = new T.Mesh(new T.SphereGeometry(1, 12, 10), new T.MeshBasicMaterial({ color: 0xb040ff, transparent: true, opacity: 0.35, blending: T.AdditiveBlending, depthWrite: false })); coreH.scale.setScalar(2.2); coreH.position.y = 4.4; root.add(coreH);
    const aura = new T.Mesh(new T.SphereGeometry(1, 14, 10), new T.MeshBasicMaterial({ color: 0x1a0638, transparent: true, opacity: 0.32, side: T.BackSide, depthWrite: false })); aura.scale.setScalar(6.5); aura.position.y = 4.2; root.add(aura);
    const rings = [0, 1, 2].map(function (i) { const r = new T.Mesh(new T.TorusGeometry(3.2 + i * 0.9, 0.07, 6, 48), new T.MeshBasicMaterial({ color: [0xb040ff, 0xff3a9a, 0x7a8aff][i], transparent: true, opacity: 0.7, blending: T.AdditiveBlending, depthWrite: false })); r.position.y = 4.4; r.rotation.set(i * 1.0 + 0.4, i * 0.8, 0); root.add(r); return r; });
    const pts = motes(90, 7.5, 0xe0b8ff, 0.2), pts2 = motes(40, 4.5, 0xff7ac8, 0.26); pts.position.y = pts2.position.y = 4.4; root.add(pts, pts2);
    // lantai runik gelap + cincin bercahaya
    const fl = new T.Mesh(new T.CircleGeometry(7.5, 40), new T.MeshBasicMaterial({ map: starTex, color: 0x9a6aff, transparent: true, opacity: 0.85, depthWrite: false })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.08; root.add(fl);
    const fr = new T.Mesh(new T.RingGeometry(6.6, 7.5, 48), new T.MeshBasicMaterial({ color: 0xb040ff, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false })); fr.rotation.x = -Math.PI / 2; fr.position.y = 0.12; root.add(fr);
    const light = new T.PointLight(0xa040ff, 0, 40, 2); light.userData.w2 = true; light.position.set(0, 5, 0); root.add(light);
    P.v17 = { root: root, main: main, core: core, coreH: coreH, rings: rings, pts: pts, pts2: pts2, shards: sh, dm: dm, aura: aura, light: light, healed: false };
    P.cr = main; P.cr2 = coreH; P.ring = rings[0]; P.mat = dm;
    const old = P.setHealed; P.setHealed = function (v) { const q = P.v17; q.healed = !!v; q.dm.color.setHex(v ? 0xffe9a0 : 0x3a1a6a); q.core.material.color.setHex(v ? 0xffffff : 0xff7ae8); q.coreH.material.color.setHex(v ? 0xffd860 : 0xb040ff); q.light.color.setHex(v ? 0xffd860 : 0xa040ff); q.rings.forEach(function (r, i) { r.material.color.setHex(v ? 0xffe9a0 : [0xb040ff, 0xff3a9a, 0x7a8aff][i]); }); q.aura.material.color.setHex(v ? 0x5a4a10 : 0x1a0638); q.shards.forEach(function (s, i) { s.material.color.setHex(v ? 0xffe9a0 : (i % 2 ? 0x2a1050 : 0x4a1a8a)); }); };
    if (S.st && S.st.flags && S.st.flags.nexusHealed) P.setHealed(true);
    return true;
  }
  function nexusTick(dt) {
    const P = S.props && S.props.nexus; if (!P || !P.v17) return; const q = P.v17, t = performance.now() / 1000, d = hyp(PP().x - P.g.position.x, PP().z - P.g.position.z);
    if (d > 140) { q.root.visible = false; return; } q.root.visible = true; q.rings.forEach(function (r, i) { r.rotation.z += dt * (0.5 + i * 0.4) * (i % 2 ? -1 : 1); r.rotation.x += dt * 0.12; });
    q.main.rotation.y += dt * 0.12; q.core.scale.setScalar(0.8 + 0.1 * Math.sin(t * 3)); q.core.rotation.y += dt; q.coreH.material.opacity = 0.28 + 0.12 * Math.sin(t * 2.1); q.pts.rotation.y += dt * 0.25; q.pts.rotation.x += dt * 0.07; q.pts2.rotation.y -= dt * 0.5; q.aura.scale.setScalar(6.5 + Math.sin(t * 1.3) * 0.3);
    (DK.fl || []).forEach(function (s) { s.position.y += Math.sin(t * 1.1 + s.userData.ph) * dt * 0.5; s.rotation.y += dt * 0.7; }); q.light.intensity = d < 60 ? 1.6 + 0.4 * Math.sin(t * 2.4) : 0;
  }

  /* ================= 2. VEYRATH ================= */
  function buildVeyrath2() {
    const g = new T.Group(), mats = [], parts = {}; const M = function (c, e) { const m = cosmicMat(c, e); mats.push(m); m.userData.be = 0; return m; };
    const body = new T.Group(); g.add(body); parts.body = body; const dark = M(0x1a0a30), mid = M(0x2a1050), edge = M(0x4a1a8a);
    mesh('cone', dark, 2.1, 4.2, 2.1, 0, 2.1, 0, body); mesh('cone', mid, 1.5, 2.6, 1.5, 0, 2.6, 0, body);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; mesh('octa', edge, 0.25, 1.2 + (i % 3) * 0.4, 0.25, Math.cos(a) * 1.35, 0.9, Math.sin(a) * 1.35, body).rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); }   // jubah berpecah kristal
    mesh('box', M(0x120628), 1.7, 1.6, 1.0, 0, 4.6, 0, body);
    parts.head = mesh('sph', M(0x080214), 0.68, 0.84, 0.68, 0, 5.9, 0, body); const face = mesh('sph', new T.MeshBasicMaterial({ map: starTex, color: 0xb070ff }), 0.5, 0.6, 0.3, 0, 5.9, 0.34, body);
    mesh('box', glow(0xff7ac8, 1), 0.36, 0.08, 0.05, -0.2, 5.98, 0.62, body); mesh('box', glow(0xff7ac8, 1), 0.36, 0.08, 0.05, 0.2, 5.98, 0.62, body);
    parts.crown = new T.Group(); parts.crown.position.set(0, 6.9, 0); body.add(parts.crown); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; mesh('octa', M(0x3a0a7a), 0.16, 0.5 + (i % 3) * 0.3, 0.16, Math.cos(a) * 1.0, (i % 2) * 0.4, Math.sin(a) * 1.0, parts.crown); }
    [-1, 1].forEach(function (s) { const sp = mesh('sph', glow(PURP, 0.5), 0.9, 0.7, 0.9, s * 1.5, 5.0, 0, body); mesh('octa', edge, 0.35, 1.1, 0.35, s * 1.5, 5.8, 0, body).rotation.z = -s * 0.4; });  // bahu nebula
    parts.handL = mesh('sph', new T.MeshBasicMaterial({ map: starTex, color: 0xc080ff }), 0.5, 0.5, 0.5, -2.4, 3.4, 0.6, body); parts.handR = mesh('sph', new T.MeshBasicMaterial({ map: starTex, color: 0xc080ff }), 0.5, 0.5, 0.5, 2.4, 3.4, 0.6, body);
    parts.handL.add(new T.Mesh(new T.TorusGeometry(0.9, 0.04, 5, 20), new T.MeshBasicMaterial({ color: PINK, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false }))); parts.handR.add(new T.Mesh(new T.TorusGeometry(0.9, 0.04, 5, 20), new T.MeshBasicMaterial({ color: PINK, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false })));
    parts.wingL = new T.Group(); parts.wingR = new T.Group(); parts.wingL.position.set(-1.6, 4.8, -0.8); parts.wingR.position.set(1.6, 4.8, -0.8); body.add(parts.wingL, parts.wingR); parts.wingL.rotation.z = 0.9; parts.wingR.rotation.z = -0.9;
    [parts.wingL, parts.wingR].forEach(function (w, wi) { const s = wi ? 1 : -1; for (let i = 0; i < 6; i++) { const q = mesh('octa', i % 2 ? edge : mid, 0.18, 3.6 - i * 0.35, 0.06, 0, 1.6 - i * 0.18, 0, w); q.position.x = s * i * 0.55; q.rotation.z = s * (0.2 + i * 0.12); } });
    parts.orb = mesh('sph', new T.MeshBasicMaterial({ color: 0x000000 }), 0.8, 0.8, 0.8, 0, 8.7, 0, body); const acc = mesh('torus', glow(0xffb0ff, 0.95), 1.5, 1.5, 0.25, 0, 8.7, 0, body); acc.rotation.x = 1.2; parts.acc = acc; mesh('sph', glow(0xb040ff, 0.18), 1.5, 1.5, 1.5, 0, 8.7, 0, body);
    parts.ring1 = mesh('torus', glow(PINK, 0.8), 2.0, 2.0, 2.0, 0, 8.7, 0, body); parts.ring2 = mesh('torus', glow(0x9a6aff, 0.8), 2.7, 2.7, 2.7, 0, 8.7, 0, body);
    parts.moons = new T.Group(); parts.moons.position.y = 4.2; body.add(parts.moons); for (let i = 0; i < 3; i++) { const mo = mesh('sph', M(0x3a2a6a), 0.35 + i * 0.1, 0.35 + i * 0.1, 0.35 + i * 0.1, 0, 0, 0, parts.moons); mo.userData.a = i / 3 * TAU; mo.userData.r = 3.2 + i * 0.5; parts.moons.userData['m' + i] = mo; }
    parts.stars = motes(110, 5.2, 0xe8c8ff, 0.22); parts.stars.position.y = 4.4; body.add(parts.stars);
    parts.aura = mesh('sph', new T.MeshBasicMaterial({ color: 0x1a0638, transparent: true, opacity: 0.2, depthWrite: false, side: T.BackSide }), 4.4, 5.4, 4.4, 0, 4.4, 0, body);
    return { group: g, mats: mats, parts: parts };
  }
  const SA0 = S.animate;
  S.animate = function (m, dt) {
    const r = SA0.apply(this, arguments);
    if (m && m.def && m.def.id === 'sb_veyrath' && m.parts && m.parts.moons) { const p = m.parts, t = performance.now() / 1000; p.stars.rotation.y += dt * 0.3; p.acc.rotation.z += dt * 3; for (let i = 0; i < 3; i++) { const mo = p.moons.userData['m' + i]; mo.userData.a += dt * (0.8 + i * 0.3); mo.position.set(Math.cos(mo.userData.a) * mo.userData.r, Math.sin(mo.userData.a * 1.3) * 1.4, Math.sin(mo.userData.a) * mo.userData.r); } p.aura.material.opacity = 0.16 + 0.05 * Math.sin(t * 1.5) + (m.sb && m.sb.phase > 1 ? 0.05 : 0); }
    return r;
  };
  const tmpDir = function (m) { const p = PP(); return Math.atan2(p.x - m.pos.x, p.z - m.pos.z); };
  // --- skill unik Veyrath ---
  ATT.ve_comet = function (m, B) {
    const n = 6 + m.sb.phase * 2, pts = [], P = PP(); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = i < 2 ? 0 : 3 + Math.random() * 9, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (gy(x, z) < 1) continue; pts.push({ x: x, z: z, t: 0.9 + i * 0.28, f: 0, m: null }); tele('circle', x, z, 2.8, 0, 0.9 + i * 0.28); }
    return { dur: 1.2 + n * 0.3 + 0.5, start: function () { snd('vo_rift'); }, tick: function (k, dt, tt) { pts.forEach(function (o) { const y = gy(o.x, o.z); if (!o.f && tt > o.t - 0.45) { o.f = 1; o.m = gm('sph', 0xff7ac8, 0.95, 1.1, 1.1, 1.1, o.x - 6, y + 26, o.z, 3); o.tr = gm('cone', 0xb040ff, 0.5, 0.8, 7, 0.8, o.x - 6, y + 30, o.z, 3); o.tr.rotation.z = 0.3; }
        if (o.f === 1) { const u = Math.min(1, (tt - (o.t - 0.45)) / 0.45); o.m.position.set(o.x - 6 * (1 - u), y + 26 * (1 - u) + 1, o.z); o.tr.position.set(o.m.position.x - 1.4 * (1 - u), o.m.position.y + 3.4, o.m.position.z); if (u >= 1) { o.f = 2; B2.kill && B2.kill(o.m); B2.kill && B2.kill(o.tr); VF().ringWave(o.x, o.z, 0.3, 3.4, PINK, 0.4); VF().burst(o.x, y + 1, o.z, { n: 18, speed: 7, life: 0.6, s0: 0.8, s1: 0.04, c0: PINK, c1: 0xffffff }); snd('boom'); shake(0.12, 0.2); const p = PP(); if (hyp(p.x - o.x, p.z - o.z) < 2.9 && p.y < y + 2.2) dmgP(m.def.dmg * 0.8); } } }); } };
  };
  ATT.ve_constel = function (m, B) {
    const cx = m.pos.x, cz = m.pos.z, R = 17, N = 5, nodes = [], order = [0, 2, 4, 1, 3, 0]; const a0 = Math.random() * TAU;
    for (let i = 0; i < N; i++) { const a = a0 + i / N * TAU, x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R, y = gy(x, z) + 1.8; nodes.push({ x: x, z: z, y: y, o: gm('oct', 0xffd0ff, 1, 0.7, 1.4, 0.7, x, y + 1.5, z, 9) }); tele('circle', x, z, 1.8, 0, 0.8); }
    const segs = []; for (let i = 0; i < 5; i++) { const A = nodes[order[i]], Bn = nodes[order[i + 1]], L = hyp(Bn.x - A.x, Bn.z - A.z), mx = (A.x + Bn.x) / 2, mz = (A.z + Bn.z) / 2, ln = gm('box', PINK, 0.18, 0.18, 0.18, L, mx, gy(mx, mz) + 1.2, mz, 9); ln.rotation.y = Math.atan2(Bn.x - A.x, Bn.z - A.z); segs.push({ A: A, B: Bn, ln: ln, L: L, t0: 1.0 + i * 0.7, on: 0 }); }
    return { dur: 1.0 + 5 * 0.7 + 1.2, start: function () { snd('li_charge'); }, tick: function (k, dt, tt) { nodes.forEach(function (n, i) { n.o.rotation.y += dt * 3; n.o.position.y = n.y + 1.5 + Math.sin(tt * 4 + i) * 0.3; });
        segs.forEach(function (s) { const q = tt - s.t0; if (q < 0) { s.ln.material.opacity = 0.18 + 0.12 * Math.sin(tt * 18); return; } if (q < 0.55) { s.ln.scale.set(0.5, 0.5 + 2 * Math.min(1, q / 0.1), 1); s.ln.material.opacity = 0.95; const p = PP(), dx = s.B.x - s.A.x, dz = s.B.z - s.A.z, u = Math.max(0, Math.min(1, ((p.x - s.A.x) * dx + (p.z - s.A.z) * dz) / (s.L * s.L))), d = hyp(p.x - s.A.x - dx * u, p.z - s.A.z - dz * u); if (d < 1.25 && p.y < gy(p.x, p.z) + 2.6 && !s.h) { s.h = 1; dmgP(m.def.dmg * 0.95); } } else s.ln.material.opacity = Math.max(0, s.ln.material.opacity - dt * 5); }); } };
  };
  ATT.ve_nebula = function (m, B) {
    const P = PP(), cl = []; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.random(), r = i === 0 ? 0 : 7 + Math.random() * 4, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (gy(x, z) < 1) continue; tele('circle', x, z, 5, 0, 0.9); cl.push({ x: x, z: z, o: null, tk: 0 }); }
    return { dur: 8.5, start: function () { snd('vo_rift'); }, tick: function (k, dt, tt) { cl.forEach(function (c) { if (tt < 0.9) return; if (!c.o) { c.o = gm('sph', 0x8a2aff, 0.3, 1, 0.5, 1, c.x, gy(c.x, c.z) + 0.8, c.z, 9); c.o2 = gm('sph', 0xff3a9a, 0.2, 1, 0.4, 1, c.x, gy(c.x, c.z) + 1.0, c.z, 9); }
        const r = Math.min(5.5, 2.5 + (tt - 0.9) * 1.2) * (tt > 7.3 ? Math.max(0, 1 - (tt - 7.3) / 1.2) : 1); c.o.scale.set(r, r * 0.45, r); c.o2.scale.set(r * 0.7, r * 0.3, r * 0.7); c.o.rotation.y += dt; c.o2.rotation.y -= dt * 1.6; if (Math.random() < dt * 14) VF().emit({ x: c.x + (Math.random() - 0.5) * r * 1.6, y: gy(c.x, c.z) + 0.6, z: c.z + (Math.random() - 0.5) * r * 1.6, vy: 1.2, life: 1.0, s0: 0.7, s1: 0.05, c0: PURP, c1: PINK, add: true, a0: 0.7 });
        c.tk -= dt; if (c.tk <= 0 && tt < 7.5) { c.tk = 0.5; const p = PP(); if (hyp(p.x - c.x, p.z - c.z) < r * 0.95 && p.y < gy(p.x, p.z) + 2.5) dmgP(m.def.dmg * 0.16); } }); } };
  };
  ATT.ve_warp = function (m, B) {
    const P0 = PP(); tele('circle', P0.x, P0.z, 3, 0, 0.7); let st = 0, hits = 0;
    return { dur: 3.0, start: function () { snd('vo_rift'); }, tick: function (k, dt, tt) { const P = PP();
        if (st === 0 && tt > 0.7) { st = 1; VF().ringWave(m.pos.x, m.pos.z, 0.3, 4, PURP, 0.4); const a = (C().Player.heading || 0) + Math.PI, x = P.x + Math.sin(a) * (5 + 7 * (m.sb.phase - 1)), z = P.z + Math.cos(a) * (5 + 7 * (m.sb.phase - 1)); if (gy(x, z) > 1) { m.pos.x = x; m.pos.z = z; } m.pos.y = gy(m.pos.x, m.pos.z); m.heading = tmpDir(m); VF().ringWave(m.pos.x, m.pos.z, 0.3, 4, PINK, 0.4); VF().burst(m.pos.x, m.pos.y + 3, m.pos.z, { n: 24, speed: 7, life: 0.6, s0: 0.9, s1: 0.04, c0: PURP, c1: 0xffffff }); snd('boom'); }
        [1.1, 1.7, 2.3].forEach(function (t0, i) { if (tt > t0 && hits === i) { hits++; const a = tmpDir(m); tele('cone', m.pos.x, m.pos.z, 9, a, 0.01); for (let q = -2; q <= 2; q++) pushP(m.pos.x, m.pos.z, a + q * 0.17, 16, m.def.dmg * 0.5, PINK, 0.6); VF().burst(m.pos.x + Math.sin(a) * 2, m.pos.y + 3, m.pos.z + Math.cos(a) * 2, { n: 14, speed: 9, life: 0.4, s0: 0.8, s1: 0.04, c0: PINK, c1: 0xffffff }); snd('li_flash'); } }); } };
  };
  ATT.ve_orbit = function (m, B) {
    const N = 10, orbs = []; for (let i = 0; i < N; i++) orbs.push({ o: gm('sph', 0xe070ff, 0.95, 0.55, 0.55, 0.55, m.pos.x, m.pos.y + 3, m.pos.z, 9), a: i / N * TAU, f: 0 }); const cl = function () { orbs.forEach(function (q) { B2.kill && B2.kill(q.o); }); };
    return { dur: 4.6, cleanup: cl, end: cl, start: function () { snd('li_charge'); }, tick: function (k, dt, tt) { orbs.forEach(function (q, i) { const r = 3.6 + Math.sin(tt * 3) * 0.3; if (!q.f) { q.a += dt * (1.6 + tt * 0.5); q.o.position.set(m.pos.x + Math.cos(q.a) * r, m.pos.y + 3.2 + Math.sin(tt * 4 + i) * 0.4, m.pos.z + Math.sin(q.a) * r); } const t0 = 1.2 + i * 0.28; if (!q.f && tt > t0) { q.f = 1; pushP(q.o.position.x, q.o.position.z, q.a + Math.PI / 2 - 0.15 + (tmpDir(m) - (q.a + Math.PI / 2)) * 0.35, 12, m.def.dmg * 0.6, 0xe070ff, 0.55); q.o.visible = false; VF().burst(q.o.position.x, q.o.position.y, q.o.position.z, { n: 6, speed: 4, life: 0.3, s0: 0.5, s1: 0.04, c0: 0xe070ff, c1: 0xffffff }); } }); } };
  };
  ATT.ve_legion = function (m, B) {
    return { dur: 1.6, start: function () { try { S.bark('VEYRATH', 'Kosmos ini milikku. Bangkitlah, pasukan hampa!', 3); } catch (e) { } VF().ringWave(m.pos.x, m.pos.z, 1, 12, PURP, 0.7); },
      end: function () { const alive = S.mons.filter(function (q) { return !q.dead && q.def && q.def.void17; }).length; if (alive >= 6) return; S.spawnWave({ kinds: ['slime', 'imp'], ring: 11, lv: C().Stats.level, name: 'Pelayan Veyrath', tint: 0x1a0a30, void17: true }, m.pos, 3, null).forEach(function (x) { x.sq = null; }); } };
  };
  ATT.ve_supernova = function (m, B) {
    const cx = m.pos.x, cz = m.pos.z, zones = [], a0 = Math.random() * TAU; for (let i = 0; i < 3; i++) { const a = a0 + i / 3 * TAU, r = 10 + Math.random() * 6, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (gy(x, z) < 1) { zones.push({ x: cx + Math.cos(a) * 7, z: cz + Math.sin(a) * 7 }); continue; } zones.push({ x: x, z: z }); }
    zones.forEach(function (z) { z.o = gm('torus', 0x7ad0ff, 0.9, 4.6, 4.6, 4.6, z.x, gy(z.x, z.z) + 0.3, z.z, 9); z.o.rotation.x = Math.PI / 2; z.o2 = gm('cyl', 0x7ad0ff, 0.12, 4, 9, 4, z.x, gy(z.x, z.z) + 4.5, z.z, 9); });
    const sph = gm('sph', 0xffd0ff, 0.0, 1, 1, 1, cx, m.pos.y + 5, cz, 9), cl = function () { }; let done = 0;
    return { dur: 6.3, start: function () { try { S.bark('VEYRATH', 'Cahaya dan waktu... lenyap!', 3); } catch (e) { } snd('li_charge'); try { C().UI.banner('SUPERNOVA · berlindung di lingkaran biru!'); } catch (e) { } }, cleanup: cl,
      tick: function (k, dt, tt) { m.pos.y = gy(cx, cz) + Math.min(3, tt * 1.2); const u = Math.min(1, tt / 4.6); sph.material.opacity = 0.2 + 0.6 * u; sph.scale.setScalar(2 + u * 7 + Math.sin(tt * 20) * 0.2); zones.forEach(function (z) { z.o.rotation.z += dt * 2; });
        if (tt < 4.6 && Math.random() < dt * 40) { const a = Math.random() * TAU, r = 16; VF().emit({ x: cx + Math.cos(a) * r, y: m.pos.y + 5 + Math.random() * 3, z: cz + Math.sin(a) * r, vx: -Math.cos(a) * 8, vz: -Math.sin(a) * 8, life: 1.6, s0: 0.5, s1: 0.05, c0: 0xffffff, c1: PINK, add: true, a0: 0.9 }); }
        if (!done && tt >= 4.6) { done = 1; sph.scale.setScalar(26); sph.material.opacity = 0.9; VF().ringWave(cx, cz, 1, 48, 0xffffff, 0.9); VF().flash('#ffffff', 0.3, 0.5); shake(0.6, 0.8); snd('boom'); const p = PP(); let safe = false; zones.forEach(function (z) { if (hyp(p.x - z.x, p.z - z.z) < 2.6) safe = true; }); if (!safe) dmgP(Math.min(m.def.dmg * 2.4, C().Stats.maxHp * 0.8)); else { try { C().UI.toast('Terlindungi!', 'good'); } catch (e) { } } }
        if (done) sph.material.opacity = Math.max(0, sph.material.opacity - dt * 0.7); }, end: function () { m.pos.y = gy(cx, cz); } };
  };
  Object.assign(BS.veyrath, { hp: 17500, dmg: 58, phases: [0.66, 0.33], ult: 've_supernova', build: buildVeyrath2,
    kit: [['shot', 've_comet', 'slam', 've_orbit'], ['ve_comet', 've_constel', 've_nebula', 've_warp', 've_legion', 've_orbit', 'slam'], ['ve_comet', 've_constel', 've_nebula', 've_warp', 've_legion', 've_orbit', 'beam']], mod: { speed: 1.25, atkCd: 0.75, windup: 0.8, cd: 0.85 }, armor: 0.14 });

  /* ================= 3. MONSTER KENDALI VEYRATH ================= */
  const eyeG = new T.BoxGeometry(0.22, 0.09, 0.05), eyeM = new T.MeshBasicMaterial({ color: 0xff3aa0 }), auraG = new T.SphereGeometry(1, 10, 8);
  function corrupt(m) {
    if (!m || m.void17) return; m.void17 = true; m.def.void17 = true;
    m.mats.forEach(function (mt) { if (mt.color) mt.color.setHex(0x0a0412); if (mt.emissive) { mt.emissive.setHex(0x2a0a4a); mt.userData.be = 0x2a0a4a; } if (mt.map !== undefined) { mt.map = starTex; mt.needsUpdate = true; } });
    const bb = new T.Box3().setFromObject(m.group), sz = bb.getSize(new T.Vector3()), cn = bb.getCenter(new T.Vector3()), k = 1 / Math.max(0.01, m.group.scale.x), hy = (bb.max.y - m.group.position.y) * k * 0.72, front = sz.z * k * 0.4;
    [-1, 1].forEach(function (s) { const e = new T.Mesh(eyeG, eyeM); e.scale.setScalar(Math.max(1, sz.y * k * 0.28)); e.position.set(s * sz.x * k * 0.13, hy, front); m.group.add(e); });
    const au = new T.Mesh(auraG, new T.MeshBasicMaterial({ color: 0x3a0a7a, transparent: true, opacity: 0.2, depthWrite: false, blending: T.AdditiveBlending })); au.scale.set(sz.x * k * 0.8, sz.y * k * 0.7, sz.z * k * 0.8); au.position.set(0, sz.y * k * 0.5, 0); m.group.add(au); m.vAura = au;
    m.vFx = 0; if (m.def.name && !/Veyrath|Hampa/.test(m.def.name)) m.def.name = 'Pelayan Veyrath';
  }
  const SW0 = S.spawnWave;
  S.spawnWave = function (o, p, n, tag) { const out = SW0.apply(this, arguments); if ((o && (o.void17 || o.name === 'Pelayan Void')) || (S.bossM && S.bossM.bossId === 'veyrath')) out.forEach(function (m) { corrupt(m); }); return out; };
  const BD0 = S.bossDefeated; S.bossDefeated = function (m, q, o) { const r = BD0.apply(this, arguments); if (m && m.bossId === 'veyrath') S.mons.slice().forEach(function (x) { if (x.void17 && !x.dead) { try { S.removeMon(x); } catch (e) { } VF().burst(x.pos.x, x.pos.y + 1, x.pos.z, { n: 10, speed: 5, life: 0.6, s0: 0.7, s1: 0.04, c0: 0x7a2aff, c1: 0x000000 }); } }); return r; };
  function voidTick(dt) {
    const P = PP(); for (let i = 0; i < S.mons.length; i++) { const m = S.mons[i]; if (!m.void17 || m.dead) continue; if (hyp(P.x - m.pos.x, P.z - m.pos.z) > 60) continue; m.vAura.material.opacity = 0.16 + 0.07 * Math.sin(performance.now() * 0.004 + i); m.vFx -= dt; if (m.vFx <= 0 && VF() && VF().emit) { m.vFx = 0.22; VF().emit({ x: m.pos.x + (Math.random() - 0.5) * 1.6, y: m.pos.y + 0.6 + Math.random() * 1.4, z: m.pos.z + (Math.random() - 0.5) * 1.6, vy: 0.9, life: 1.0, s0: 0.35, s1: 0.03, c0: 0x7a2aff, c1: 0x120418, add: true, a0: 0.8 }); } }
  }

  /* ================= 4. CAHAYA & BAYANGAN: model tambahan + skill baru ================= */
  const wrapBuild = function (fn, extra) { return function () { const r = fn.apply(this, arguments); try { extra(r.parts, r.group, r.mats); } catch (e) { console.warn('extra', e); } return r; }; };
  const shExtra = function (p, g) {
    const b = p.body || g, flame = [];   // sayap api bayangan 5 bilah per sisi, aura asap hitam & pecahan bayangan melayang
    [-1, 1].forEach(function (s) { for (let i = 0; i < 5; i++) { const w = mesh('cone', glow(i % 2 ? 0x5a1aa8 : 0x1a0a30, 0.8), 0.16, 2.6 - i * 0.28, 0.08, s * (0.9 + i * 0.35), 3.3 - i * 0.1, -0.7, b); w.rotation.z = -s * (0.9 + i * 0.16); w.rotation.x = 0.2; flame.push(w); } });
    p.shFlame = flame; p.shDust = motes(70, 3.4, 0xa070ff, 0.2); p.shDust.position.y = 2.4; b.add(p.shDust); p.shGround = mesh('disc', new T.MeshBasicMaterial({ color: 0x120420, transparent: true, opacity: 0.55, depthWrite: false }), 4.4, 4.4, 4.4, 0, 0.06, 0, g); p.shGround.rotation.x = -Math.PI / 2;
  };
  const liExtra = function (p, g) {
    const b = p.body || g; p.liHalo = [0, 1].map(function (i) { const r = mesh('torus', glow(i ? 0xffffff : 0xffd35a, 0.8), 1.5 + i * 0.7, 1.5 + i * 0.7, 1.5 + i * 0.7, 0, 3.7, -0.4, b); r.rotation.x = Math.PI / 2 - 0.3 + i * 0.4; return r; });
    p.liRays = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = mesh('cone', glow(0xffe890, 0.55), 0.12, 1.6 + (i % 2) * 0.8, 0.12, Math.cos(a) * 1.7, 3.7 + Math.sin(a) * 1.7, -0.4, b); r.rotation.z = a - Math.PI / 2; p.liRays.push(r); }
    p.liDust = motes(60, 3.2, 0xfff0a0, 0.2); p.liDust.position.y = 2.4; b.add(p.liDust);
  };
  const SB0 = BS.voidwarden.build, LB0 = BS.radiant.build; BS.voidwarden.build = wrapBuild(SB0, shExtra); BS.radiant.build = wrapBuild(LB0, liExtra);
  const SA1 = S.animate; S.animate = function (m, dt) { const r = SA1.apply(this, arguments); const p = m && m.parts; if (p && m.def && m.def.sb && hyp(PP().x - m.pos.x, PP().z - m.pos.z) < 90) { const t = performance.now() / 1000;
      if (p.shFlame) { p.shFlame.forEach(function (w, i) { w.scale.y = 1 + 0.15 * Math.sin(t * 5 + i); }); p.shDust.rotation.y += dt * 0.6; p.shGround.scale.setScalar(1 + 0.05 * Math.sin(t * 2)); }
      if (p.liHalo) { p.liHalo[0].rotation.z += dt * 1.2; p.liHalo[1].rotation.z -= dt * 1.8; p.liRays.forEach(function (r2, i) { r2.scale.y = 1 + 0.2 * Math.sin(t * 4 + i); }); p.liDust.rotation.y -= dt * 0.7; } } return r; };
  const pull = function (m, d) { if (J.Zeus && J.Zeus.pushPlayer) J.Zeus.pushPlayer(m.pos.x, m.pos.z, -d); };
  ATT.sh2_chains = function (m, B) {
    const P = PP(), n = 4, pts = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random(), x = P.x + Math.cos(a) * 3.5, z = P.z + Math.sin(a) * 3.5; if (gy(x, z) < 1) continue; pts.push({ x: x, z: z, t: 0.8 + i * 0.4 }); tele('circle', x, z, 1.6, 0, 0.8 + i * 0.4); }
    return { dur: 0.8 + n * 0.4 + 0.8, start: function () { snd('sh_prison'); }, tick: function (k, dt, tt) { pts.forEach(function (o) { if (!o.h && tt >= o.t) { o.h = 1; const y = gy(o.x, o.z), c = gm('cyl', 0x6a2aff, 0.8, 0.22, 4, 0.22, o.x, y + 2, o.z, 0.7); VF().burst(o.x, y + 1, o.z, { n: 10, speed: 5, life: 0.5, s0: 0.5, s1: 0.04, c0: 0x6a2aff, c1: 0x120420 }); snd('boom'); const p = PP(); if (hyp(p.x - o.x, p.z - o.z) < 1.8 && p.y < y + 2.2) { dmgP(m.def.dmg * 0.55); pull(m, 3.2); } } }); } };
  };
  ATT.sh2_eclipse = function (m, B) {
    const P = PP(), x0 = P.x, z0 = P.z; tele('circle', x0, z0, 12, 0, 1.0); let z = null, tk = 0;
    return { dur: 7, start: function () { snd('sh_blackhole'); }, tick: function (k, dt, tt) { if (tt < 1.0) return; if (!z) z = gm('disc', 0x120420, 0.85, 12, 12, 12, x0, gy(x0, z0) + 0.12, z0, 9), z.rotation.x = -Math.PI / 2; z.rotation.z += dt * 0.4; const out = tt > 6.2 ? Math.max(0, 1 - (tt - 6.2) / 0.8) : 1; z.scale.setScalar(12 * out + 0.01);
        if (Math.random() < dt * 18) VF().emit({ x: x0 + (Math.random() - 0.5) * 20, y: gy(x0, z0) + 0.5, z: z0 + (Math.random() - 0.5) * 20, vy: 2, life: 1.1, s0: 0.7, s1: 0.05, c0: 0x6a2aff, c1: 0x000000, add: false, a0: 0.8 });
        tk -= dt; if (tk <= 0 && tt < 6.5) { tk = 0.5; const p = PP(); if (hyp(p.x - x0, p.z - z0) < 11 && p.y < gy(p.x, p.z) + 2.5) { dmgP(m.def.dmg * 0.13); C().Stats.slowT = Math.max(C().Stats.slowT || 0, 0.8); } } } };
  };
  ATT.sh2_reaper = function (m, B) {
    const P = PP(), a = Math.atan2(P.x - m.pos.x, P.z - m.pos.z), legs = [], sx = m.pos.x, sz = m.pos.z; let cx = sx, cz = sz;
    for (let i = 0; i < 3; i++) { const ang = a + (i - 1) * 0.9, L = 11, nx = cx + Math.sin(ang) * L, nz = cz + Math.cos(ang) * L; legs.push({ a: [cx, cz], b: [nx, nz], t: 0.9 + i * 0.7 }); tele('rect', cx, cz, L, ang, 0.9 + i * 0.7, { width: 2 }); cx = nx; cz = nz; if (gy(cx, cz) < 1) { cx = sx; cz = sz; } }
    return { dur: 0.9 + 3 * 0.7 + 0.5, start: function () { snd('sh_claw'); }, tick: function (k, dt, tt) { legs.forEach(function (l, i) { const q = tt - l.t; if (q >= -0.1 && q < 0.3) { const u = Math.max(0, Math.min(1, (q + 0.1) / 0.3)); m.pos.x = l.a[0] + (l.b[0] - l.a[0]) * u; m.pos.z = l.a[1] + (l.b[1] - l.a[1]) * u; m.pos.y = gy(m.pos.x, m.pos.z); m.heading = Math.atan2(l.b[0] - l.a[0], l.b[1] - l.a[1]); if (Math.random() < 0.8) VF().burst(m.pos.x, m.pos.y + 1.5, m.pos.z, { n: 4, speed: 3, life: 0.4, s0: 0.7, s1: 0.04, c0: 0x6a2aff, c1: 0x120420 }); const p = PP(), dx = l.b[0] - l.a[0], dz = l.b[1] - l.a[1], L2 = dx * dx + dz * dz, v = Math.max(0, Math.min(1, ((p.x - l.a[0]) * dx + (p.z - l.a[1]) * dz) / L2)); if (!l.h && hyp(p.x - l.a[0] - dx * v, p.z - l.a[1] - dz * v) < 1.7 && p.y < gy(p.x, p.z) + 2.4) { l.h = 1; dmgP(m.def.dmg * 0.8); } } }); } };
  };
  ATT.li2_close = function (m, B) {
    const P = PP(), cx = P.x, cz = P.z, N = 12, ps = []; tele('circle', cx, cz, 16, 0, 0.9); const gap = Math.random() * TAU;
    for (let i = 0; i < N; i++) { const a = i / N * TAU; if (Math.abs(((a - gap + Math.PI * 3) % TAU) - Math.PI) < 0.5) continue; ps.push({ a: a, o: null }); }
    return { dur: 4.2, start: function () { snd('li_charge'); }, tick: function (k, dt, tt) { if (tt < 0.9) return; const q = tt - 0.9, r = Math.max(1.2, 16 - q * 5.2); ps.forEach(function (o) { const x = cx + Math.cos(o.a) * r, z = cz + Math.sin(o.a) * r, y = gy(x, z); if (!o.o) o.o = gm('cyl', 0xffe14a, 0.7, 1.2, 30, 1.2, x, y + 15, z, 9); o.o.position.set(x, y + 15, z); const p = PP(); if (!o.h && hyp(p.x - x, p.z - z) < 1.5 && q > 0.2) { o.h = 1; dmgP(m.def.dmg * 0.75); } }); if (q > 3.1) ps.forEach(function (o) { if (o.o) o.o.visible = false; }); } };
  };
  ATT.li2_prism = function (m, B) {
    const cx = m.pos.x, cz = m.pos.z, bm = [0, 1, 2].map(function (i) { const b = gm('box', 0xffe890, 0.0, 0.5, 0.5, 26, cx, gy(cx, cz) + 1.1, cz, 9); return b; }); let a0 = tmpDir(m); tele('circle', cx, cz, 26, 0, 1.0); const hit = [0, 0, 0];
    return { dur: 4.6, start: function () { snd('li_charge'); }, tick: function (k, dt, tt) { m.stunT = Math.max(m.stunT || 0, 0.1); if (tt < 1.0) return; const q = tt - 1.0, ang = a0 + q * 1.15 * (m.sb.phase > 1 ? 1 : 0.85); bm.forEach(function (b, i) { const aa = ang + i * TAU / 3; b.material.opacity = Math.min(0.9, q * 4) * (tt > 4.2 ? Math.max(0, (4.6 - tt) / 0.4) : 1); b.position.set(cx + Math.sin(aa) * 13, gy(cx, cz) + 1.1, cz + Math.cos(aa) * 13); b.rotation.y = aa; const p = PP(), px = p.x - cx, pz = p.z - cz, bx = Math.sin(aa), bz = Math.cos(aa), u = px * bx + pz * bz, d = Math.abs(px * bz - pz * bx); if (u > 0 && u < 26 && d < 1.0 && p.y < gy(p.x, p.z) + 2.4) { hit[i] -= dt; if (hit[i] <= 0) { hit[i] = 0.6; dmgP(m.def.dmg * 0.3); } } }); } };
  };
  ATT.li2_sunburst = function (m, B) {
    const cx = m.pos.x, cz = m.pos.z, N = 8, a0 = Math.random() * TAU; tele('circle', cx, cz, 22, 0, 1.0); let fin = 0;
    return { dur: 4.4, start: function () { snd('li_charge'); }, tick: function (k, dt, tt) { m.pos.y = gy(cx, cz) + Math.min(2.2, tt * 1.5); for (let i = 0; i < N; i++) { const t0 = 1.0 + i * 0.3; if (tt >= t0 && !this['s' + i]) { this['s' + i] = 1; const a = a0 + i * TAU / N, L = 22; tele('rect', cx, cz, L, a, 0.01, { width: 2 }); const mx = cx + Math.sin(a) * L / 2, mz = cz + Math.cos(a) * L / 2, ln = gm('box', 0xfff2a0, 0.9, 1.4, 1.4, L, mx, gy(mx, mz) + 1.2, mz, 0.4); ln.rotation.y = a; snd('li_flash'); const p = PP(), px = p.x - cx, pz = p.z - cz, u = px * Math.sin(a) + pz * Math.cos(a), d = Math.abs(px * Math.cos(a) - pz * Math.sin(a)); if (u > 0 && u < L && d < 1.5 && p.y < gy(p.x, p.z) + 2.4) dmgP(m.def.dmg * 0.8); } }
        if (!fin && tt > 1.0 + N * 0.3 + 0.2) { fin = 1; VF().ringWave(cx, cz, 1, 12, 0xfff2a0, 0.5); shake(0.3, 0.4); const p = PP(); if (hyp(p.x - cx, p.z - cz) < 6) dmgP(m.def.dmg * 1.1); } }, end: function () { m.pos.y = gy(cx, cz); } };
  };
  const addKit = function (id, ph, names) { names.forEach(function (n) { BS[id].kit[ph].push(n); }); };
  Object.assign(BS.voidwarden, { hp: 11500, dmg: 42 }); addKit('voidwarden', 0, ['sh2_chains']); addKit('voidwarden', 1, ['sh2_chains', 'sh2_eclipse', 'sh2_reaper']); addKit('voidwarden', 2, ['sh2_eclipse', 'sh2_reaper', 'sh2_chains']);
  Object.assign(BS.radiant, { hp: 11200, dmg: 42 }); addKit('radiant', 0, ['li2_close']); addKit('radiant', 1, ['li2_close', 'li2_prism', 'li2_sunburst']); addKit('radiant', 2, ['li2_prism', 'li2_sunburst', 'li2_close']);

  /* ================= registrasi ================= */
  const sys = { name: 'boss17', t: 0, update: function (dt) { try { sys.t += dt; if (!sys.nx && sys.t > 0.4) { sys.nx = buildNexus2() ? 1 : 0; if (sys.t > 20) sys.nx = 1; } nexusTick(dt); voidTick(dt); } catch (e) { if (!sys.err) { sys.err = 1; sys.msg = e.message + ' | ' + (e.stack || '').split('\n')[1]; console.warn('boss17', e); } } } };
  J.Game.register(sys); J.Boss17 = { corrupt: corrupt, buildNexus2: buildNexus2 };
})();
