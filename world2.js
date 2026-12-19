/* world2.js - V1.5.0 Perluasan dunia: toolkit, gunung, Volcano, Ice Kingdom, Primitive Village, dekor & tekstur pulau.
   Terrain (gunung/pad/satelit langit) didefinisikan di Config.features (game.js). File ini membangun objek di atasnya. */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE; if (!J || !T || !J.Game || !J.Game.scene) return;
  const G = J.Game, scene = G.scene, TAU = Math.PI * 2, hyp = Math.hypot;
  const W2 = J.World2 = { reg: [], tickers: [], regions: {}, groups: {}, lava: [], cols: {}, ready: false, stats: { meshes: 0 } };
  const H = function (x, z) { return G.heightAt(x, z); };
  let seed = 1234567; const rnd = function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const rr = function (a, b) { return a + rnd() * (b - a); };

  /* ---------- tekstur prosedural ---------- */
  function ctex(w, h, fn, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); t.anisotropy = 1; return t; }
  const hex = function (c) { return '#' + ('000000' + c.toString(16)).slice(-6); };
  function noiseFill(x, w, h, base, speck, n, a) { x.fillStyle = hex(base); x.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { x.fillStyle = hex(speck[i % speck.length]); x.globalAlpha = a || 0.25; const s = 1 + rnd() * 3; x.fillRect(rnd() * w, rnd() * h, s, s); } x.globalAlpha = 1; }
  const TX = W2.TX = {};
  TX.wood = ctex(128, 128, function (x, w, h) { noiseFill(x, w, h, 0x7a5232, [0x5a3a22, 0x93683f], 500, 0.3); x.strokeStyle = 'rgba(40,22,10,.55)'; x.lineWidth = 2; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(0, i * 16 + 1); x.lineTo(w, i * 16 + 1); x.stroke(); } });
  TX.thatch = ctex(128, 128, function (x, w, h) { noiseFill(x, w, h, 0xb59a52, [0x8d7430, 0xd6bd78], 600, 0.35); x.strokeStyle = 'rgba(80,60,20,.5)'; for (let i = 0; i < 40; i++) { x.beginPath(); const a = rnd() * w; x.moveTo(a, 0); x.lineTo(a + rr(-6, 6), h); x.stroke(); } });
  TX.ice = ctex(128, 128, function (x, w, h) { noiseFill(x, w, h, 0xbfe6f4, [0xffffff, 0x8ccbe0], 400, 0.3); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.5; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) x.strokeRect(c * 32 + 1, r * 32 + 1, 30, 30); x.strokeStyle = 'rgba(80,150,190,.5)'; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(rnd() * w, rnd() * h); x.lineTo(rnd() * w, rnd() * h); x.stroke(); } });
  TX.stone = ctex(128, 128, function (x, w, h) { noiseFill(x, w, h, 0x8a8a86, [0x6c6c68, 0xa6a6a0], 500, 0.3); x.strokeStyle = 'rgba(30,30,30,.45)'; x.lineWidth = 2; for (let r = 0; r < 4; r++) { x.beginPath(); x.moveTo(0, r * 32); x.lineTo(w, r * 32); x.stroke(); for (let c = 0; c < 3; c++) { x.beginPath(); x.moveTo(c * 44 + (r % 2) * 22, r * 32); x.lineTo(c * 44 + (r % 2) * 22, r * 32 + 32); x.stroke(); } } });
  TX.marble = ctex(128, 128, function (x, w, h) { noiseFill(x, w, h, 0xf0ece0, [0xdcd6c4, 0xffffff], 300, 0.25); x.strokeStyle = 'rgba(160,150,130,.5)'; x.lineWidth = 1; for (let i = 0; i < 7; i++) { x.beginPath(); let px = rnd() * w, py = 0; x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += rr(-14, 14); py += h / 6; x.lineTo(px, py); } x.stroke(); } });
  TX.volcanic = ctex(128, 128, function (x, w, h) { noiseFill(x, w, h, 0x3a302e, [0x241c1a, 0x55453f], 700, 0.4); x.strokeStyle = 'rgba(255,110,30,.65)'; x.lineWidth = 1.6; for (let i = 0; i < 6; i++) { x.beginPath(); let px = rnd() * w, py = rnd() * h; x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += rr(-18, 18); py += rr(-18, 18); x.lineTo(px, py); } x.stroke(); } });
  TX.lava = ctex(128, 128, function (x, w, h) { noiseFill(x, w, h, 0xe0501a, [0xffb030, 0xb02a08, 0xffe070], 900, 0.55); });
  TX.bark = ctex(64, 128, function (x, w, h) { noiseFill(x, w, h, 0x5b3d26, [0x3c2616, 0x7a5636], 400, 0.4); x.strokeStyle = 'rgba(20,10,5,.6)'; for (let i = 0; i < 10; i++) { x.beginPath(); const a = rnd() * w; x.moveTo(a, 0); x.lineTo(a + rr(-4, 4), h); x.stroke(); } });
  TX.leaf = ctex(64, 64, function (x, w, h) { noiseFill(x, w, h, 0x2f7a3a, [0x1f5a2a, 0x4a9a4a, 0x7ab85a], 500, 0.4); });
  TX.snowleaf = ctex(64, 64, function (x, w, h) { noiseFill(x, w, h, 0x2d6a4a, [0xe8f2f6, 0x1d4a3a, 0xffffff], 500, 0.45); });
  TX.rock = ctex(64, 64, function (x, w, h) { noiseFill(x, w, h, 0x6f6f6a, [0x555550, 0x8a8a84, 0x77746a], 500, 0.4); });
  TX.dirt = ctex(128, 128, function (x, w, h) { noiseFill(x, w, h, 0x8a6a44, [0x6a4a2c, 0xa88a60], 700, 0.35); });
  TX.amethyst = ctex(64, 64, function (x, w, h) { x.fillStyle = '#7a3fc0'; x.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? 'rgba(220,170,255,.45)' : 'rgba(60,20,110,.5)'; x.beginPath(); x.moveTo(rnd() * w, 0); x.lineTo(rnd() * w + 8, h); x.lineTo(rnd() * w, h); x.fill(); } });
  TX.cave = ctex(128, 128, function (x, w, h) { noiseFill(x, w, h, 0x2a2238, [0x1a1424, 0x3c3050, 0x50407a], 900, 0.4); });
  TX.cloud = ctex(64, 64, function (x, w, h) { const g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  Object.keys(TX).forEach(function (k) { TX[k].userData = { shared: true }; });

  /* ---------- helper ---------- */
  const _mc = {};
  function mat(c, o) { o = o || {}; const key = c + '|' + (o.map ? o.map.uuid : '') + '|' + (o.e || 0) + '|' + (o.op || 1); if (_mc[key]) return _mc[key]; const m = new T.MeshLambertMaterial({ color: c, map: o.map || null, emissive: o.e || 0, flatShading: true, transparent: (o.op || 1) < 1, opacity: o.op || 1 }); return (_mc[key] = m); }
  function glow(c, op) { return new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op == null ? 0.6 : op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: true }); }
  const _gc = {};
  function geo(k) { return _gc[k] || (_gc[k] = ({ box: new T.BoxGeometry(1, 1, 1), cyl: new T.CylinderGeometry(1, 1, 1, 9), cone: new T.ConeGeometry(1, 1, 8), cone4: new T.ConeGeometry(1, 1, 4), octa: new T.OctahedronGeometry(1, 0), sph: new T.SphereGeometry(1, 9, 7), ico: new T.IcosahedronGeometry(1, 0), torus: new T.TorusGeometry(1, 0.1, 6, 20), disc: new T.CircleGeometry(1, 24), cyl6: new T.CylinderGeometry(1, 1, 1, 6) })[k]); }
  function mesh(k, m, sx, sy, sz, x, y, z, p) { const o = new T.Mesh(geo(k), m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); if (p) p.add(o); W2.stats.meshes++; return o; }
  function grp(x, z, yoff) { const g = new T.Group(); g.position.set(x, H(x, z) + (yoff || 0), z); scene.add(g); return g; }
  function col(x, z, r, tag) { const c = { x: x, z: z, r: r, w2: tag || true }; G.colliders.push(c); if (tag) { (W2.cols[tag] = W2.cols[tag] || []).push(c); } return c; }
  function wall(x1, z1, x2, z2, r, tag) { const L = hyp(x2 - x1, z2 - z1), n = Math.max(1, Math.ceil(L / (r * 1.5))); for (let i = 0; i <= n; i++) col(x1 + (x2 - x1) * i / n, z1 + (z2 - z1) * i / n, r, tag); }
  function dropCols(tag) { const a = W2.cols[tag]; if (!a) return; a.forEach(function (c) { const i = G.colliders.indexOf(c); if (i >= 0) G.colliders.splice(i, 1); }); W2.cols[tag] = []; }
  function rot2(lx, lz, ang) { const c = Math.cos(ang), s = Math.sin(ang); return [lx * c + lz * s, -lx * s + lz * c]; }
  /* daftar render-distance: g disembunyikan bila pemain terlalu jauh (histeresis agar tidak berkedip) */
  function reg(g, x, z, r, o) { const e = { g: g, x: x, z: z, r: r, vis: true, keep: !!(o && o.keep), mult: (o && o.mult) || 1.4, kind: (o && o.kind) || 'bld' }; W2.reg.push(e); return e; }
  W2.reg_ = reg; W2.H = { mat: mat, glow: glow, mesh: mesh, grp: grp, col: col, wall: wall, dropCols: dropCols, rnd: rnd, rr: rr, ctex: ctex, geo: geo, rot2: rot2, reg: reg, hex: hex };
  W2.tick = function (fn) { W2.tickers.push(fn); };
  const VF = function () { return J.VFX; };
  function snowCap(p, sx, sz, y) { return mesh('box', mat(0xf4fafd), sx, 0.25, sz, 0, y, 0, p); }

  /* ---------- pohon / vegetasi instanced ---------- */
  function instForest(list, o) {
    // list: [{x,z,s,ry}] -> batang + 2 kerucut daun (+ tekstur)
    const n = list.length; if (!n) return null;
    const tg = new T.CylinderGeometry(0.2, 0.3, 2.2, 6); tg.translate(0, 1.1, 0);
    const la = new T.ConeGeometry(1.7, 3.2, 7); la.translate(0, 3.2, 0); const lb = new T.ConeGeometry(1.25, 2.6, 7); lb.translate(0, 5.0, 0);
    const lc = o.round ? new T.IcosahedronGeometry(1.9, 0) : null; if (lc) lc.translate(0, 3.6, 0);
    const trunk = new T.InstancedMesh(tg, mat(0xffffff, { map: TX.bark }), n), A = new T.InstancedMesh(o.round ? lc : la, mat(0xffffff, { map: o.snow ? TX.snowleaf : TX.leaf }), n);
    const B = o.round ? null : new T.InstancedMesh(lb, A.material, n);
    const d = new T.Object3D(), c = new T.Color();
    list.forEach(function (p, i) { d.position.set(p.x, p.y, p.z); d.rotation.set(0, p.ry, 0); d.scale.set(p.s, p.s * (0.9 + rnd() * 0.5), p.s); d.updateMatrix(); trunk.setMatrixAt(i, d.matrix); A.setMatrixAt(i, d.matrix); if (B) B.setMatrixAt(i, d.matrix); c.setHex(o.tint || 0xffffff); c.offsetHSL((rnd() - 0.5) * 0.05, 0, (rnd() - 0.5) * 0.12); A.setColorAt(i, c); if (B) B.setColorAt(i, c); });
    const out = [trunk, A]; if (B) out.push(B);
    out.forEach(function (m) { m.userData.rdInst = true; scene.add(m); });
    W2.stats.meshes += out.length; return out;
  }
  function scatter(cx, cz, R, n, ok, minD) {
    const pts = []; let tries = 0; minD = minD || 3;
    while (pts.length < n && tries < n * 30) { tries++; const a = rnd() * TAU, r = Math.sqrt(rnd()) * R, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, y = H(x, z); if (y < 0.9) continue; if (ok && !ok(x, z, y)) continue; let good = true; for (let i = 0; i < pts.length; i++) if (Math.abs(pts[i].x - x) < minD && Math.abs(pts[i].z - z) < minD && hyp(pts[i].x - x, pts[i].z - z) < minD) { good = false; break; } if (good) { for (let k = 0; k < G.colliders.length; k++) { const q = G.colliders[k]; if (hyp(q.x - x, q.z - z) < q.r + 1.5) { good = false; break; } } } if (good) pts.push({ x: x, z: z, y: y - 0.1, s: rr(0.9, 1.7), ry: rnd() * TAU }); }
    return pts;
  }
  W2.scatter = scatter; W2.instForest = instForest;

  /* ---------- bangunan ---------- */
  function iceHouse(x, z, w, d, h, ang, tint) {
    const g = grp(x, z); g.rotation.y = ang;
    const wallM = mat(tint || 0xcfeaf6, { map: TX.ice, e: 0x0a2230 }), roofM = mat(0x8fd0ea, { map: TX.ice, e: 0x0c3446 });
    mesh('box', wallM, w, h, d, 0, h / 2, 0, g);
    const rf = mesh('cone4', roofM, Math.max(w, d) * 0.78, h * 0.7, Math.max(w, d) * 0.78, 0, h + h * 0.35, 0, g); rf.rotation.y = Math.PI / 4; rf.scale.x = w * 0.78; rf.scale.z = d * 0.78;
    mesh('box', mat(0xf4fafd), w * 1.05, 0.25, d * 1.05, 0, h + 0.05, 0, g);
    mesh('box', mat(0x3a5a78, { map: TX.wood }), 1.1, 2, 0.15, 0, 1, d / 2 + 0.02, g);
    const win = mat(0xffe9a8, { e: 0xffc860 }); mesh('box', win, 0.9, 0.9, 0.12, -w * 0.3, h * 0.6, d / 2 + 0.03, g); mesh('box', win, 0.9, 0.9, 0.12, w * 0.3, h * 0.6, d / 2 + 0.03, g);
    mesh('cone', mat(0xbfefff, { e: 0x2a6a88 }), 0.35, 1.6, 0.35, w / 2 - 0.4, h + 1.2, d / 2 - 0.4, g);   // kristal es di atap
    reg(g, x, z, Math.max(w, d), {}); const n = Math.ceil(Math.max(w, d) / 3);
    for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : (i / (n - 1) - 0.5) * (Math.max(w, d) - 2), p = w >= d ? rot2(t, 0, ang) : rot2(0, t, ang); col(x + p[0], z + p[1], Math.min(w, d) / 2 + 0.3); }
    return g;
  }
  function hut(x, z, R, h, ang, variant) {
    const g = grp(x, z); g.rotation.y = ang || 0;
    const wallM = mat(0xffffff, { map: TX.wood }), roofM = mat(0xffffff, { map: TX.thatch });
    mesh('cyl', wallM, R, h, R, 0, h / 2, 0, g);
    mesh('cone', roofM, R * 1.45, h * 0.85, R * 1.45, 0, h + h * 0.4, 0, g);
    mesh('box', mat(0x2a1a10), 0.9, 1.7, 0.12, 0, 0.85, R, g);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; mesh('cyl', mat(0xffffff, { map: TX.wood }), 0.1, h * 1.1, 0.1, Math.cos(a) * R * 1.0, h * 0.55, Math.sin(a) * R * 1.0, g); }
    if (variant === 1) mesh('box', mat(0xffffff, { map: TX.wood }), 2.4, 0.2, 1.4, R + 1.4, 1.0, 0, g);                 // para-para
    if (variant === 2) { mesh('cyl', mat(0x4a3a2a), 0.6, 0.7, 0.6, R + 0.9, 0.35, 0.4, g); }
    mesh('cyl', glow(0xffaa44, 0.0), 0.01, 0.01, 0.01, 0, 0, 0, g);
    reg(g, x, z, R + 1, {}); col(x, z, R + 0.4); return g;
  }
  function ruinHouse(x, z, w, d, ang) {
    const g = grp(x, z); g.rotation.y = ang;
    const m = mat(0xffffff, { map: TX.volcanic }), br = mat(0x1a1210);
    const walls = [[0, d / 2, w, 0.5], [0, -d / 2, w, 0.5], [w / 2, 0, 0.5, d], [-w / 2, 0, 0.5, d]];
    walls.forEach(function (q, i) { const hh = rr(0.8, 3.2); const sw = mesh('box', m, q[2] * (i === 0 ? 0.55 : 1), hh, q[3] * (i === 0 ? 1 : (i < 2 ? 1 : 1)), q[0] + (i === 0 ? -w * 0.2 : 0), hh / 2, q[1], g); if (i > 1) { sw.scale.z = d * rr(0.5, 1); sw.position.z = rr(-d * 0.2, d * 0.2); } });
    for (let i = 0; i < 4; i++) { const b = mesh('box', br, 0.3, 0.3, rr(2.5, 4.5), rr(-w / 2, w / 2), rr(1.2, 3), rr(-d / 3, d / 3), g); b.rotation.set(rr(-0.6, 0.6), rr(0, 3), rr(-0.7, 0.7)); }
    for (let i = 0; i < 6; i++) { const r = mesh('ico', m, rr(0.3, 0.8), rr(0.2, 0.5), rr(0.3, 0.8), rr(-w, w) * 0.7, 0.25, rr(-d, d) * 0.7, g); r.rotation.y = rnd() * 3; }
    mesh('cone', mat(0xffffff, { map: TX.thatch }), 1.4, 0.8, 1.4, rr(-w / 3, w / 3), 0.35, rr(-d / 3, d / 3), g).scale.y = 0.5;
    reg(g, x, z, Math.max(w, d), {}); col(x, z, Math.max(w, d) / 2 + 0.2); return g;
  }
  function skull(p, x, y, z, s, ry) {
    const g = new T.Group(); const b = mat(0xe8e0cc);
    mesh('sph', b, 0.32 * s, 0.3 * s, 0.34 * s, 0, 0.35 * s, 0, g); mesh('box', b, 0.26 * s, 0.14 * s, 0.26 * s, 0, 0.1 * s, 0.05 * s, g);
    const eye = mat(0x120808); mesh('sph', eye, 0.07 * s, 0.09 * s, 0.05 * s, -0.12 * s, 0.4 * s, 0.28 * s, g); mesh('sph', eye, 0.07 * s, 0.09 * s, 0.05 * s, 0.12 * s, 0.4 * s, 0.28 * s, g);
    mesh('box', eye, 0.05 * s, 0.09 * s, 0.04 * s, 0, 0.28 * s, 0.32 * s, g);
    g.position.set(x, y, z); g.rotation.y = ry || 0; p.add(g); return g;
  }
  W2.skull = skull;
  function torchLamp(p, x, y, z, c, s) { mesh('cyl', mat(0x3a2a1a), 0.08 * (s || 1), 1.6 * (s || 1), 0.08 * (s || 1), x, y + 0.8 * (s || 1), z, p); const f = mesh('cone', glow(c || 0xffa030, 0.9), 0.22 * (s || 1), 0.5 * (s || 1), 0.22 * (s || 1), x, y + 1.85 * (s || 1), z, p); f.userData.flame = true; return f; }

  /* ---------- pemuat posisi situs cerita agar tidak ditimpa ---------- */
  function siteBlock(x, z, r) { try { const S = J.Story; if (!S || !S.SITES) return false; for (const k in S.SITES) { const q = S.SITES[k]; if (typeof q[1] === 'number' && hyp(q[1] - x, q[2] - z) < r) return true; } } catch (e) { } return false; }

  W2.H.hut = hut; W2.H.torch = torchLamp;
  W2.build = {};

  /* ================= PULAU AWAL: gunung + vegetasi & dekor ================= */
  W2.build.home = function () {
    // gunung di (142,0): batuan di lereng, pohon pinus kecil di kaki, puncak berbatu
    const rocks = scatter(142, 0, 54, 46, function (x, z, y) { return y > 3; }, 4);
    const g = new T.InstancedMesh(geo('ico'), mat(0xffffff, { map: TX.rock }), rocks.length), d = new T.Object3D(), c = new T.Color();
    rocks.forEach(function (p, i) { const s = rr(0.7, 2.2); d.position.set(p.x, p.y + s * 0.3, p.z); d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); d.scale.set(s, s * 0.7, s * 0.9); d.updateMatrix(); g.setMatrixAt(i, d.matrix); c.setHSL(0.1, 0.06, 0.4 + rnd() * 0.2); g.setColorAt(i, c); if (s > 1.3) col(p.x, p.z, s * 0.7); });
    g.userData.rdInst = true; scene.add(g); W2.stats.meshes++;
    const pines = scatter(142, 0, 56, 26, function (x, z, y) { const dd = hyp(x - 142, z); return dd > 30 && y > 2 && y < 12; }, 5);
    instForest(pines.map(function (p) { p.s *= 1.15; return p; }), { tint: 0xc8d8c0, snow: false });
    // menara pengintai tua di lereng
    const px = 142 - 26, pz = 8, g2 = grp(px, pz); mesh('cyl6', mat(0xffffff, { map: TX.stone }), 2.2, 6, 2.2, 0, 3, 0, g2); mesh('cone', mat(0x6a4a3a, { map: TX.thatch }), 2.8, 2, 2.8, 0, 7, 0, g2); reg(g2, px, pz, 3, {}); col(px, pz, 2.4);
    // vegetasi kota: bunga & semak di pulau awal
    W2.scatterDeco('home', 0, 0, 180, 160, 0x3f8f45, 0xffd5ee);
  };

  /* dekor generik: semak (tekstur daun), rumput tinggi, bunga, batu kecil, batang kayu */
  W2.scatterDeco = function (id, cx, cz, R, n, leafC, flowerC, o) {
    o = o || {};
    const pts = scatter(cx, cz, R, n, function (x, z, y) { return y > 1.2 && y < 14 && hyp(x, z) > (id === 'home' ? 30 : 0) && !(o.skip && o.skip(x, z)); }, 3.5);
    const bush = new T.InstancedMesh(geo('ico'), mat(0xffffff, { map: TX.leaf }), pts.length), fl = new T.InstancedMesh(geo('octa'), mat(flowerC, { e: flowerC & 0x303030 }), pts.length), d = new T.Object3D(), c = new T.Color();
    pts.forEach(function (p, i) { d.position.set(p.x, p.y + 0.4, p.z); const s = rr(0.5, 1.1); d.scale.set(s * 1.2, s * 0.8, s * 1.2); d.rotation.set(0, rnd() * 3, 0); d.updateMatrix(); bush.setMatrixAt(i, d.matrix); c.setHex(leafC); c.offsetHSL((rnd() - 0.5) * 0.06, 0, (rnd() - 0.5) * 0.1); bush.setColorAt(i, c); d.position.set(p.x + rr(-0.5, 0.5), p.y + 0.95, p.z + rr(-0.5, 0.5)); d.scale.set(0.12, 0.18, 0.12); d.updateMatrix(); fl.setMatrixAt(i, d.matrix); });
    bush.userData.rdInst = fl.userData.rdInst = true; scene.add(bush, fl); W2.stats.meshes += 2;
  };

  /* ================= VOLCANO ISLAND ================= */
  W2.build.volcano = function () {
    const V = { x: 435, z: -10 }, F = G.Config ? null : null;
    // V1.7.0: GUNUNG BARU - batuan vulkanik, bongkahan tepi kawah, tiang obsidian, danau lava + inti panas, 4 sungai lava menuruni lereng
    const cy = H(V.x, V.z), CR = 26, d = new T.Object3D(), c = new T.Color();
    const rk = scatter(V.x, V.z, 125, 150, function (x, z, y) { const dd = hyp(x - V.x, z - V.z); return y > 1.5 && dd > CR * 1.15; }, 3.6);
    const m = new T.InstancedMesh(geo('ico'), mat(0xffffff, { map: TX.volcanic }), rk.length);
    rk.forEach(function (p, i) { const s = rr(0.8, 2.8); d.position.set(p.x, p.y + s * 0.25, p.z); d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); d.scale.set(s, s * rr(0.6, 1.3), s * 0.9); d.updateMatrix(); m.setMatrixAt(i, d.matrix); c.setHSL(0.03, 0.15, 0.1 + rnd() * 0.14); m.setColorAt(i, c); });
    m.userData.rdInst = true; scene.add(m); W2.stats.meshes++;
    // bongkahan besar mengelilingi bibir kawah (selalu di atas tanah: y dari heightAt)
    const rim = new T.InstancedMesh(geo('ico'), mat(0xffffff, { map: TX.volcanic, e: 0x1a0600 }), 26);
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + rr(-0.1, 0.1), rd = CR * rr(1.08, 1.25), x = V.x + Math.cos(a) * rd, z = V.z + Math.sin(a) * rd, s = rr(2.2, 4.2); d.position.set(x, H(x, z) + s * 0.3, z); d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); d.scale.set(s, s * rr(0.7, 1.2), s); d.updateMatrix(); rim.setMatrixAt(i, d.matrix); if (i % 2 === 0) col(x, z, s * 0.85); }
    rim.userData.rdInst = true; scene.add(rim); W2.stats.meshes++;
    const og = new T.InstancedMesh(geo('cone'), mat(0x15101a, { e: 0x2a0a10 }), 60), ob = scatter(V.x, V.z, 112, 60, function (x, z, y) { return y > 1.5 && hyp(x - V.x, z - V.z) > CR * 1.2; }, 5);
    ob.forEach(function (p, i) { const s = rr(0.6, 1.6); d.position.set(p.x, p.y + s * 1.5, p.z); d.rotation.set(rr(-0.2, 0.2), rnd() * 3, rr(-0.2, 0.2)); d.scale.set(s * 0.6, s * 3.4, s * 0.6); d.updateMatrix(); og.setMatrixAt(i, d.matrix); }); og.count = ob.length; og.userData.rdInst = true; scene.add(og); W2.stats.meshes++;
    const lavaM = new T.MeshBasicMaterial({ map: TX.lava, color: 0xff6a30, fog: false }); W2.lavaMat = lavaM;
    // danau lava di dasar kawah (lantai datar) + inti panas bercahaya
    const lake = mesh('disc', lavaM, 11.5, 11.5, 11.5, V.x, cy + 0.3, V.z); lake.rotation.x = -Math.PI / 2; scene.add(lake); W2.lava.push({ x: V.x, z: V.z, r: 11.5, y: cy + 0.3 }); reg(lake, V.x, V.z, 12, { keep: false, mult: 2.5, kind: 'fx' });
    const core = mesh('ico', glow(0xff8a20, 0.75), 5.5, 5.5, 5.5, V.x, cy + 1.2, V.z); scene.add(core); W2.volCore = core; reg(core, V.x, V.z, 6, { mult: 2.5, kind: 'fx' });
    const pil = mesh('cyl', glow(0xff5a18, 0.18), 7, 46, 7, V.x, cy + 24, V.z); scene.add(pil); W2.volPillar = pil; reg(pil, V.x, V.z, 8, { mult: 3, kind: 'fx' });
    // sungai lava: bergelombang menuruni lereng, satu InstancedMesh cakram
    const rivers = [0.26, 2.18, 3.05, 4.62], segs = []; 
    rivers.forEach(function (a0, ri) { let a = a0, rd = CR * 1.0; for (let k = 0; k < 30; k++) { a += Math.sin(k * 0.55 + ri * 2) * 0.035; rd += 2.9; const x = V.x + Math.cos(a) * rd, z = V.z + Math.sin(a) * rd, y = H(x, z); if (y < 1.4) break; segs.push({ x: x, z: z, y: y, r: rr(1.5, 2.3) * (1 - k / 60) }); } });
    const rv = new T.InstancedMesh(geo('disc'), lavaM, segs.length);
    segs.forEach(function (s, i) { d.position.set(s.x, s.y + 0.22, s.z); d.rotation.set(-Math.PI / 2, 0, 0); d.scale.set(s.r, s.r, s.r); d.updateMatrix(); rv.setMatrixAt(i, d.matrix); W2.lava.push({ x: s.x, z: s.z, r: s.r * 0.9, y: s.y + 0.2 }); });
    rv.userData.rdInst = true; rv.frustumCulled = false; scene.add(rv); W2.stats.meshes++;
    // retakan lava kecil di lereng
    for (let i = 0; i < 16; i++) { const a = rnd() * TAU, r0 = rr(CR * 1.4, 85), x = V.x + Math.cos(a) * r0, z = V.z + Math.sin(a) * r0; if (H(x, z) < 3) continue; let px = x, pz = z; for (let k = 0; k < 4; k++) { const nx = px + rr(-3, 3), nz = pz + rr(-3, 3), s = mesh('box', lavaM, 0.35, 0.06, hyp(nx - px, nz - pz) + 0.4, (px + nx) / 2, H(px, pz) + 0.1, (pz + nz) / 2); s.rotation.y = Math.atan2(nx - px, nz - pz); scene.add(s); reg(s, px, pz, 3, { mult: 1.2, kind: 'fx' }); px = nx; pz = nz; } }
    // cahaya kawah
    const lg = new T.PointLight(0xff5a1a, 1.8, 120, 2); lg.position.set(V.x, cy + 10, V.z); scene.add(lg); W2.craterLight = lg;
    // desa terbengkalai di (492,-86)
    const VR = { x: 492, z: -86 }, gv = []; 
    const spots = [[-22, -10, 7, 6, 0.3], [-8, -22, 6, 6, 1.1], [10, -18, 8, 6, -0.4], [24, -4, 6, 7, 2.2], [14, 14, 7, 6, 0.9], [-14, 14, 6, 6, -0.7], [-26, 8, 5, 5, 0.1]];
    spots.forEach(function (s) { ruinHouse(VR.x + s[0], VR.z + s[1], s[2], s[3], s[4]); });
    // sumur rusak, panggung tengkorak, tiang tengkorak, tumpukan tulang
    const wg = grp(VR.x, VR.z); mesh('cyl6', mat(0xffffff, { map: TX.stone }), 1.5, 0.9, 1.5, 0, 0.45, 0, wg); mesh('cyl', mat(0x050404), 1.1, 0.02, 1.1, 0, 0.92, 0, wg); reg(wg, VR.x, VR.z, 3, {}); col(VR.x, VR.z, 1.7);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + rr(-0.2, 0.2), r0 = rr(7, 30), x = VR.x + Math.cos(a) * r0, z = VR.z + Math.sin(a) * r0; if (H(x, z) < 1.5) continue; const p = grp(x, z); mesh('cyl', mat(0x3a2a1a, { map: TX.wood }), 0.1, 2.2, 0.1, 0, 1.1, 0, p); skull(p, 0, 2.2, 0, rr(1.1, 1.6), rnd() * 6); if (i % 3 === 0) { mesh('box', mat(0x3a2a1a, { map: TX.wood }), 0.8, 0.08, 0.08, 0, 1.7, 0, p); } reg(p, x, z, 1.5, {}); }
    for (let i = 0; i < 9; i++) { const x = VR.x + rr(-30, 30), z = VR.z + rr(-30, 30); if (H(x, z) < 1.5) continue; const p = grp(x, z); for (let k = 0; k < 6; k++) skull(p, rr(-0.8, 0.8), 0.05 + k * 0.03, rr(-0.8, 0.8), rr(0.8, 1.2), rnd() * 6); for (let k = 0; k < 8; k++) { const b = mesh('cyl', mat(0xe2dac4), 0.05, rr(0.5, 1.1), 0.05, rr(-1, 1), 0.1, rr(-1, 1), p); b.rotation.set(rr(1.2, 1.6), rnd() * 3, rr(-0.4, 0.4)); } reg(p, x, z, 2, {}); }
    // rusuk raksasa (kerangka hewan raksasa) di pintu desa
    const rb = grp(VR.x + 2, VR.z + 30); for (let i = 0; i < 6; i++) { const t = mesh('torus', mat(0xe0d8c0), 2.2 - i * 0.12, 2.2 - i * 0.12, 2.2, 0, 0, -3 + i * 1.2, rb); t.scale.set(2.2 - i * 0.1, 2.2 - i * 0.1, 0.3); t.scale.z = 1; t.rotation.y = 0; t.position.y = 0; t.rotation.x = 0; t.geometry = geo('torus'); t.scale.set(2.6, 2.6, 0.5); t.rotation.set(0, Math.PI / 2, 0); t.position.set(0, 0, -3 + i * 1.2); }
    reg(rb, VR.x + 2, VR.z + 30, 6, {});
    // bendera compang-camping + obor merah
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = VR.x + Math.cos(a) * 36, z = VR.z + Math.sin(a) * 36; if (H(x, z) < 1.5) continue; const p = grp(x, z); mesh('cyl', mat(0x2a1a10), 0.1, 5, 0.1, 0, 2.5, 0, p); const fl = mesh('box', mat(0x6a1a14, { e: 0x2a0600 }), 1.8, 1.2, 0.05, 0.95, 4.2, 0, p); fl.userData.flag = true; torchLamp(p, 0.5, 0, 0, 0xff4a20, 1.2); reg(p, x, z, 2, {}); }
    // pohon mati hangus
    const dead = scatter(VR.x, VR.z, 60, 14, function (x, z, y) { return hyp(x - VR.x, z - VR.z) > 28 && y > 2; }, 6);
    dead.forEach(function (q) { const p = grp(q.x, q.z); mesh('cyl', mat(0x1a1412), 0.3, 4.2, 0.3, 0, 2.1, 0, p); for (let k = 0; k < 3; k++) { const br = mesh('cyl', mat(0x1a1412), 0.08, 1.6, 0.08, 0, 3 + k * 0.4, 0, p); br.rotation.z = rr(0.5, 1.2) * (k % 2 ? 1 : -1); br.rotation.y = k * 2; br.position.x = 0.4 * (k % 2 ? 1 : -1); } reg(p, q.x, q.z, 2, {}); col(q.x, q.z, 0.4); });
    // papan peringatan zona bahaya
    const sg = grp(VR.x - 40, VR.z + 6); mesh('cyl', mat(0x2a1a10), 0.1, 2.6, 0.1, 0, 1.3, 0, sg); mesh('box', mat(0xffffff, { map: TX.wood, e: 0x220800 }), 1.8, 0.9, 0.1, 0, 2.4, 0, sg); mesh('box', glow(0xff3a1a, 0.7), 1.5, 0.12, 0.12, 0, 2.5, 0.07, sg); skull(sg, 0, 2.0, 0.1, 0.9, 0); reg(sg, VR.x - 40, VR.z + 6, 2, {});
    W2.regions.volcano = { x: V.x, z: V.z, R: 230, tick: volcanoTick };
    W2.volRuins = VR;
  };
  let smokeT = 0, emberT = 0, lavaHurt = 0, flick = 0;
  function volcanoTick(dt, P) {
    const V = { x: 435, z: -10 }; flick += dt;
    if (W2.lavaMat && W2.lavaMat.map) { W2.lavaMat.map.offset.x = (flick * 0.03) % 1; W2.lavaMat.map.offset.y = (flick * 0.05) % 1; }
    if (W2.craterLight) W2.craterLight.intensity = 1.5 + 0.5 * Math.sin(flick * 3.1) + 0.25 * Math.sin(flick * 7.3);
    if (W2.volCore) { const k = 1 + 0.12 * Math.sin(flick * 2.4) + 0.06 * Math.sin(flick * 6.1); W2.volCore.scale.setScalar(5.5 * k); W2.volCore.rotation.y += dt * 0.4; W2.volCore.material.opacity = 0.6 + 0.2 * Math.sin(flick * 3.3); }
    if (W2.volPillar) W2.volPillar.material.opacity = 0.14 + 0.06 * Math.sin(flick * 1.7);
    { const S0 = J.rpg && J.rpg.Stats, dc = hyp(P.x - V.x, P.z - V.z); /* inti panas: hawa panas melukai non-api di dalam kawah */ if (S0 && !S0.dead && dc < 30 && P.y < H(V.x, V.z) + 14 && !(J.Immune && J.Immune.fire())) { W2._heat = (W2._heat || 0) + dt * (1 - dc / 32); if (W2._heat > 0.5) { W2._heat = 0; S0.hurt(Math.max(1, Math.round(S0.maxHp * 0.03))); } } }
    const dP = hyp(P.x - V.x, P.z - V.z), v = VF(); if (!v) return;
    const lowQ = J.Quality && J.Quality.settings.quality === 'low';
    smokeT -= dt; if (smokeT <= 0 && dP < 260) {
      smokeT = lowQ ? 0.5 : 0.22; const cy = H(V.x, V.z);
      v.emit({ x: V.x + rr(-5, 5), y: cy + 2, z: V.z + rr(-5, 5), vx: rr(-0.6, 0.6), vy: rr(3, 5), vz: rr(-0.6, 0.6), life: 4.5, s0: 4, s1: 15, c0: 0x2a2220, c1: 0x6a5a56, add: false, a0: 0.55, drag: 0.5 });
    }
    emberT -= dt; if (emberT <= 0 && dP < 200) { emberT = lowQ ? 0.5 : 0.18; const cy = H(V.x, V.z); v.emit({ x: V.x + rr(-6, 6), y: cy + 1, z: V.z + rr(-6, 6), vx: rr(-2, 2), vy: rr(5, 10), vz: rr(-2, 2), life: 2.5, s0: 0.35, s1: 0.05, c0: 0xffb040, c1: 0xff3a10, add: true, a0: 1, drag: 0.2 }); }
    // lava melukai pemain
    lavaHurt -= dt;
    if (lavaHurt <= 0 && P.y < 80) { for (let i = 0; i < W2.lava.length; i++) { const l = W2.lava[i]; if (hyp(P.x - l.x, P.z - l.z) < l.r && P.y < l.y + 1.2) { lavaHurt = 0.6; const S = J.rpg && J.rpg.Stats; if (S && !S.dead && !(J.Immune && J.Immune.fire())) { if (J.Immune) J.Immune.lavaKill(); else S.hurt(10 + (S.level || 1)); if (J.rpg.UI && !W2._lt) { W2._lt = 1; J.rpg.UI.toast('Lava! Menjauh dari lahar panas', 'warn'); setTimeout(function () { W2._lt = 0; }, 4000); } } break; } } }
  }
})();
