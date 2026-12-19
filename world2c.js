/* world2c.js - V1.5.0: Pulau Langit melayang, Zeus Kingdom + gerbang terkunci, Kunci Gerbang Zeus, interior Amethyst Cave & Gua Es, manajer wilayah. */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, W2 = J && J.World2; if (!W2) return;
  const G = J.Game, scene = G.scene, TAU = Math.PI * 2, hyp = Math.hypot;
  const HH = W2.H, mat = HH.mat, glow = HH.glow, mesh = HH.mesh, grp = HH.grp, col = HH.col, wall = HH.wall, reg = HH.reg, rnd = HH.rnd, rr = HH.rr, rot2 = HH.rot2, geo = HH.geo, TX = W2.TX, dropCols = HH.dropCols;
  const H = function (x, z) { return G.heightAt(x, z); };
  const VF = function () { return J.VFX; };
  const PL = function () { return J.Story.C.Player; };
  const KEY = 'jkm_world2_v1';
  W2.state = { key: false, gate: false };
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) { W2.state.key = !!d.key; W2.state.gate = !!d.gate; } } catch (e) { }
  W2.save = function () { try { localStorage.setItem(KEY, JSON.stringify(W2.state)); } catch (e) { } };

  /* ================= PULAU LANGIT ================= */
  const SKY = { x: 420, z: -420 };
  function underRock(x, z, R, topY, depth) {
    const g = new T.ConeGeometry(R, depth, 18, 4, false); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > -depth / 2 + 0.5 && y < depth / 2 - 0.5) { p.setX(i, p.getX(i) * (0.85 + rnd() * 0.3)); p.setZ(i, p.getZ(i) * (0.85 + rnd() * 0.3)); } p.setY(i, y + (rnd() - 0.5) * 2.5); }
    g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshLambertMaterial({ map: TX.rock, color: 0xd0c4b0, emissive: 0x4a4238, flatShading: true })); m.rotation.x = Math.PI; m.position.set(x, topY - depth / 2, z); scene.add(m); W2.stats.meshes++;
    // stalaktit tambahan + kristal melayang
    for (let i = 0; i < 7; i++) { const a = rnd() * TAU, r = rr(0.2, 0.7) * R, s = rr(3, 9); const c = mesh('cone', new T.MeshLambertMaterial({ map: TX.rock, color: 0xc0b4a0, emissive: 0x3a342c, flatShading: true }), s * 0.5, s * 2, s * 0.5, x + Math.cos(a) * r, topY - depth * 0.7 - s, z + Math.sin(a) * r); c.rotation.x = Math.PI; scene.add(c); }
    reg(m, x, z, R + 20, { mult: 2.2, kind: 'far' });
    return m;
  }
  function column(g, x, z, h, r, broken, m) { const c = mesh('cyl', m, r, h, r, x, h / 2, z, g); for (const y of [0.15, h - 0.2]) mesh('box', m, r * 1.5, 0.3, r * 1.5, x, y, z, g); if (broken) { c.scale.y = h * rr(0.4, 0.8); c.position.y = c.scale.y / 2; } return c; }
  function bridgeVis(a, b, w, h1, h2) {
    const L = hyp(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 2.4), ang = Math.atan2(b[0] - a[0], b[1] - a[1]), st = mat(0xffffff, { map: TX.stone }), wd = mat(0xffffff, { map: TX.wood });
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = h1 + (h2 - h1) * t; const g = new T.Group(); g.position.set(x, y - 0.18, z); g.rotation.y = ang; scene.add(g); mesh('box', st, w + 0.6, 0.36, 2.5, 0, 0, 0, g); if (i % 3 === 0) { [-1, 1].forEach(function (s) { mesh('cyl', st, 0.18, 1.4, 0.18, s * (w / 2 + 0.2), 0.9, 0, g); mesh('sph', glow(0xaee0ff, 0.9), 0.22, 0.22, 0.22, s * (w / 2 + 0.2), 1.75, 0, g); }); } [-1, 1].forEach(function (s) { mesh('box', wd, 0.1, 0.1, 2.5, s * (w / 2 + 0.2), 1.2, 0, g); }); reg(g, x, z, 3, { mult: 1.4 }); }
  }
  W2.build.sky = function () {
    const F = J.Config.features, sky = J.Config.islands[5];
    underRock(SKY.x, SKY.z, sky.radius * 1.02, 50.5, 78);
    F.filter(function (f) { return f.t === 'plat'; }).forEach(function (f) { underRock(f.x, f.z, f.r + 4, f.h - 3, f.id === 'zeus' ? 46 : 26); });
    F.filter(function (f) { return f.t === 'strip'; }).forEach(function (f) { bridgeVis([f.x1, f.z1], [f.x2, f.z2], f.w, f.h1, f.h2); });
    const st = mat(0xffffff, { map: TX.stone, e: 0x080a10 }), mb = mat(0xffffff, { map: TX.marble });
    // reruntuhan kuno di pulau utama: kuil bundar patah, lengkung, tiang
    const R1 = { x: 440, z: -450 }, g1 = grp(R1.x, R1.z); mesh('cyl', st, 13, 0.7, 13, 0, 0.35, 0, g1); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; column(g1, Math.cos(a) * 10.5, Math.sin(a) * 10.5, 7, 0.8, i % 3 === 0, mb); if (i % 3 !== 0) col(R1.x + Math.cos(a) * 10.5, R1.z + Math.sin(a) * 10.5, 1); }
    mesh('torus', glow(0xaee0ff, 0.5), 8, 8, 8, 0, 0.8, 0, g1).rotation.x = Math.PI / 2; reg(g1, R1.x, R1.z, 14, {});
    for (let i = 0; i < 9; i++) { const x = SKY.x + rr(-110, 110), z = SKY.z + rr(-110, 110); if (hyp(x - SKY.x, z - SKY.z) > 125 || hyp(x - R1.x, z - R1.z) < 18 || H(x, z) < 40) continue; const g = grp(x, z); if (i % 3 === 0) { mesh('box', st, 1.4, 7, 1.4, -3, 3.5, 0, g); mesh('box', st, 1.4, 7, 1.4, 3, 3.5, 0, g); mesh('box', mb, 8, 1.3, 1.8, 0, 7.4, 0, g).rotation.z = rr(-0.08, 0.08); col(x - 3, z, 1.1); col(x + 3, z, 1.1); } else { const c = column(g, 0, 0, rr(4, 9), 0.8, i % 2, mb); col(x, z, 0.9); } reg(g, x, z, 6, {}); }
    // kristal awan melayang + lampu petir
    for (let i = 0; i < 16; i++) { const x = SKY.x + rr(-120, 120), z = SKY.z + rr(-120, 120); if (hyp(x - SKY.x, z - SKY.z) > 130 || H(x, z) < 40) continue; const g = grp(x, z); const c = mesh('octa', mat(0xcfe8ff, { e: 0x3a7aaa }), 0.6, 1.6, 0.6, 0, 2.2 + rnd(), 0, g); c.userData.bob = rnd() * 6; mesh('octa', glow(0xcfe8ff, 0.4), 1.1, 2.4, 1.1, 0, 2.2, 0, g); reg(g, x, z, 3, { kind: 'deco' }); }
    // satelit A: kuil bundar kecil, B: menara petir, C: observatorium
    const A = F.find(function (f) { return f.id === 'sky_a'; }), B = F.find(function (f) { return f.id === 'sky_b'; }), C = F.find(function (f) { return f.id === 'sky_c'; });
    const ga = grp(A.x, A.z); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; column(ga, Math.cos(a) * 11, Math.sin(a) * 11, 6, 0.7, false, mb); col(A.x + Math.cos(a) * 11, A.z + Math.sin(a) * 11, 0.9); } mesh('torus', glow(0xaee0ff, 0.5), 5, 5, 5, 0, 0.5, 0, ga).rotation.x = Math.PI / 2; mesh('cyl', mb, 3, 1.4, 3, 0, 0.7, 0, ga); mesh('octa', mat(0xcfe8ff, { e: 0x5a9ad0 }), 0.8, 1.8, 0.8, 0, 3, 0, ga); reg(ga, A.x, A.z, 14, {});
    const gb = grp(B.x, B.z); mesh('cyl', st, 1.6, 16, 1.6, 0, 8, 0, gb); mesh('cyl', mat(0x444a58, { e: 0x101428 }), 0.3, 6, 0.3, 0, 19, 0, gb); mesh('sph', glow(0xffe860, 0.9), 1.2, 1.2, 1.2, 0, 22.4, 0, gb); mesh('torus', glow(0xffe860, 0.8), 3, 3, 3, 0, 18, 0, gb).rotation.x = Math.PI / 2; for (let i = 0; i < 4; i++) { const a = i * 1.57; mesh('cyl', st, 0.4, 5, 0.4, Math.cos(a) * 5, 2.5, Math.sin(a) * 5, gb); col(B.x + Math.cos(a) * 5, B.z + Math.sin(a) * 5, 0.5); } col(B.x, B.z, 1.8); reg(gb, B.x, B.z, 24, { mult: 2 }); W2.pos.rodB = { x: B.x, z: B.z, y: H(B.x, B.z) + 22.4 };
    const gc = grp(C.x, C.z); mesh('cyl', mb, 5, 5, 5, 0, 2.5, 0, gc); const dome = mesh('sph', mat(0xdff0ff, { e: 0x2a5a8a }), 5, 3.2, 5, 0, 5, 0, gc); mesh('torus', glow(0xaee0ff, 0.7), 6.5, 6.5, 6.5, 0, 8.5, 0, gc).rotation.x = 1.2; mesh('cyl', mat(0x555a68), 0.25, 5, 0.25, 0, 10.5, 0, gc).rotation.z = 0.5; col(C.x, C.z, 5.2); reg(gc, C.x, C.z, 12, {});
    // awan: gugus instanced dalam grup yang berputar pelan
    const n = 150, cl = new T.InstancedMesh(geo('ico'), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88, fog: true, depthWrite: false }), n), d = new T.Object3D();
    const cg = new T.Group(); cg.position.set(SKY.x, 0, SKY.z); let k = 0;
    for (let c = 0; c < 24 && k < n; c++) { const a = rnd() * TAU, r = rr(110, 330), cy = rr(8, 62), cx = Math.cos(a) * r, cz = Math.sin(a) * r, m = 5 + Math.floor(rnd() * 3); for (let q = 0; q < m && k < n; q++, k++) { const s = rr(5, 13); d.position.set(cx + rr(-14, 14), cy + rr(-2, 3), cz + rr(-14, 14)); d.scale.set(s * 1.4, s * 0.7, s); d.rotation.set(0, rnd() * 3, 0); d.updateMatrix(); cl.setMatrixAt(k, d.matrix); } }
    cl.count = k; cg.add(cl); scene.add(cg); W2.clouds = cg; cl.userData.rdInst = true; cl.userData.rdSkip = true; W2.stats.meshes++;
    W2.regions.sky = { x: SKY.x, z: SKY.z, R: 330, tick: skyTick };
    buildZeus();
  };
  /* ---------- petir ---------- */
  let bolts = [], boltT = 2, boltFlash = 0;
  function makeBolt() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(10 * 3), 3)); const l = new T.Line(g, new T.LineBasicMaterial({ color: 0xfff6a8, transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false, fog: false })); l.frustumCulled = false; l.visible = false; scene.add(l); return { l: l, t: 0 }; }
  function strike(ax, ay, az, bx, by, bz) {
    let b = bolts.find(function (q) { return q.t <= 0; }); if (!b) { if (bolts.length >= 6) return; b = makeBolt(); bolts.push(b); }
    const p = b.l.geometry.attributes.position.array, n = 10; for (let i = 0; i < n; i++) { const t = i / (n - 1), j = (i === 0 || i === n - 1) ? 0 : 1; p[i * 3] = ax + (bx - ax) * t + (rnd() - 0.5) * 3 * j; p[i * 3 + 1] = ay + (by - ay) * t; p[i * 3 + 2] = az + (bz - az) * t + (rnd() - 0.5) * 3 * j; }
    b.l.geometry.attributes.position.needsUpdate = true; b.l.visible = true; b.t = 0.22; b.l.material.opacity = 1;
    const v = VF(); if (v) { v.burst(bx, by, bz, { n: 10, speed: 6, life: 0.4, s0: 0.5, s1: 0.05, c0: 0xffffff, c1: 0xffe060 }); }
  }
  W2.strike = strike;
  function skyTick(dt, P) {
    if (W2.clouds) W2.clouds.rotation.y += dt * 0.012;
    bolts.forEach(function (b) { if (b.t > 0) { b.t -= dt; b.l.material.opacity = Math.max(0, b.t / 0.22); if (b.t <= 0) b.l.visible = false; } });
    boltT -= dt; const lowQ = J.Quality && J.Quality.settings.quality === 'low';
    if (boltT <= 0) { boltT = (lowQ ? 6 : 3) + rnd() * 4; const r = W2.pos.rodB; if (r) { const tx = r.x + rr(-30, 30), tz = r.z + rr(-30, 30), ty = H(tx, tz); strike(r.x, r.y + 30, r.z, r.x, r.y, r.z); if (rnd() < 0.6) strike(tx + rr(-10, 10), ty + 45, tz, tx, ty + 1, tz); const A = J.rpg.Audio; if (A && A.sfx && hyp(P.x - r.x, P.z - r.z) < 220) try { A.sfx('zap', 0.5); } catch (e) { } } }
    if (W2.zeus && W2.zeus.rods) { W2.zeus.t = (W2.zeus.t || 0) - dt; if (W2.zeus.t <= 0 && hyp(P.x - 420, P.z + 650) < 150) { W2.zeus.t = lowQ ? 4 : 1.8 + rnd() * 2; const a = W2.zeus.rods[Math.floor(rnd() * W2.zeus.rods.length)], b = W2.zeus.rods[Math.floor(rnd() * W2.zeus.rods.length)]; if (a !== b) strike(a[0], a[1], a[2], b[0], b[1], b[2]); } }
  }

  /* ================= ZEUS KINGDOM ================= */
  const ZP = { x: 420, z: -652 };
  function buildZeus() {
    const zy = H(ZP.x, ZP.z), mb = mat(0xffffff, { map: TX.marble, e: 0x14140c }), gold = mat(0xffd860, { e: 0x5a4208 }), st = mat(0xffffff, { map: TX.stone });
    W2.pos.zeus = { x: ZP.x, z: -690 }; W2.pos.zgate = { x: 420, z: -598 };
    // lantai marmer plateau (cakram) + cincin rune
    const fl = grp(ZP.x, ZP.z, 0.1); const d = mesh('disc', mat(0xffffff, { map: TX.marble }), 54, 54, 54, 0, 0, 0, fl); d.rotation.x = -Math.PI / 2; for (const r of [20, 36, 50]) { const t = mesh('torus', glow(0xffe28a, 0.45), r, r, r, 0, 0.05, 0, fl); t.rotation.x = Math.PI / 2; } reg(fl, ZP.x, ZP.z, 56, { keep: false, mult: 2 });
    // arena pertarungan (platform bundar) di depan istana
    const A = { x: 420, z: -640 }, ag = grp(A.x, A.z, 0.2); W2.pos.arena = A; mesh('cyl', mb, 13, 0.5, 13, 0, 0, 0, ag); const ad = mesh('disc', glow(0xffe28a, 0.4), 11, 11, 11, 0, 0.3, 0, ag); ad.rotation.x = -Math.PI / 2; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; mesh('box', gold, 0.5, 0.4, 3, Math.cos(a) * 9, 0.35, Math.sin(a) * 9, ag).rotation.y = -a; } const bolt = mesh('octa', glow(0xffe860, 0.8), 1.2, 2.4, 1.2, 0, 1.6, 0, ag); bolt.userData.spinY = 1; reg(ag, A.x, A.z, 14, {});
    // jalan tiang raksasa dari gerbang ke arena & istana
    for (let i = 0; i < 6; i++) { [-9, 9].forEach(function (sx) { const x = ZP.x + sx, z = -610 - i * 9 - (i > 2 ? 12 : 0); const g = grp(x, z); mesh('cyl', mb, 1.5, 15, 1.5, 0, 7.5, 0, g); mesh('box', mb, 3.6, 0.8, 3.6, 0, 0.4, 0, g); mesh('box', gold, 3.4, 0.7, 3.4, 0, 15.3, 0, g); mesh('sph', glow(0xffe860, 0.8), 0.7, 0.7, 0.7, 0, 16.6, 0, g); col(x, z, 1.9); reg(g, x, z, 6, { mult: 1.6 }); if (i % 2 === 0) { const o = grp(x * 0 + ZP.x + sx * 1.5, z); mesh('cyl', mb, 0.7, 1.4, 0.7, 0, 0.7, 0, o); const e = mesh('cone', gold, 0.7, 1.6, 0.7, 0, 2.2, 0, o); e.rotation.x = 0.3; col(o.position.x, z, 0.8); reg(o, o.position.x, z, 3, {}); } }); }
    // PALACE (z -690): tangga, kolonade, pedimen, dinding, singgasana
    const P = { x: 420, z: -696 }, pg = grp(P.x, P.z);
    for (let i = 0; i < 4; i++) mesh('box', mb, 46 - i * 2.4, 0.6, 24 - i * 1.4, 0, 0.3 + i * 0.6, 3 - i * 0.7, pg);
    for (let i = 0; i < 8; i++) { const x = -16.8 + i * 4.8; mesh('cyl', mb, 1.4, 20, 1.4, x, 12.6, 12, pg); mesh('box', gold, 3.2, 0.9, 3.2, x, 22.8, 12, pg); mesh('box', mb, 3.2, 0.9, 3.2, x, 2.7, 12, pg); if (i !== 3 && i !== 4) col(P.x + x, P.z + 12, 1.7); else col(P.x + x, P.z + 12, 0.5); }
    mesh('box', mb, 42, 2, 5, 0, 24, 11.5, pg); const ped = mesh('cone4', mat(0xffffff, { map: TX.marble, e: 0x1a1a0e }), 1, 1, 1, 0, 28, 11.5, pg); ped.scale.set(26, 6, 4.6); ped.rotation.y = Math.PI / 4; mesh('sph', glow(0xffe860, 0.9), 1.6, 1.6, 1.6, 0, 28.6, 13.2, pg);
    mesh('box', mb, 42, 22, 3, 0, 14, -9, pg); mesh('box', mb, 3, 22, 20, -20.5, 14, 1, pg); mesh('box', mb, 3, 22, 20, 20.5, 14, 1, pg); mesh('box', mat(0xffffff, { map: TX.marble, e: 0x14140c }), 44, 1.2, 24, 0, 25.6, 1, pg);
    wall(P.x - 21, P.z - 9, P.x + 21, P.z - 9, 1.8); wall(P.x - 20.5, P.z - 9, P.x - 20.5, P.z + 11, 1.8); wall(P.x + 20.5, P.z - 9, P.x + 20.5, P.z + 11, 1.8);
    // mural lore di dinding belakang (kanvas)
    const mt = HH.ctex(256, 128, function (x, w, h) { x.fillStyle = '#16121e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffd860'; x.lineWidth = 3; x.strokeRect(6, 6, w - 12, h - 12); x.fillStyle = '#ffe28a'; x.beginPath(); x.moveTo(128, 20); x.lineTo(110, 70); x.lineTo(126, 66); x.lineTo(118, 108); x.lineTo(150, 60); x.lineTo(132, 64); x.closePath(); x.fill(); x.fillStyle = '#3a2a5a'; for (let i = 0; i < 5; i++) x.fillRect(20 + i * 8, 100 - i * 6, 6, 18 + i * 6); x.fillStyle = '#05040a'; x.fillRect(200, 40, 40, 70); x.fillStyle = '#8a6ae0'; x.fillRect(214, 56, 12, 8); }); mt.repeat.set(1, 1);
    const mu = mesh('box', new T.MeshBasicMaterial({ map: mt }), 16, 8, 0.2, 0, 10, -7.4, pg);
    const th = grp(P.x, P.z - 4); mesh('box', mb, 8, 0.8, 6, 0, 0.4, 0, th); mesh('box', mb, 6, 0.8, 4.4, 0, 1.2, 0, th); mesh('box', gold, 2.6, 1.3, 2.2, 0, 2.2, -0.4, th); mesh('box', gold, 2.6, 5, 0.6, 0, 4.6, -1.2, th); mesh('box', gold, 0.5, 1.4, 2, -1.5, 3, -0.3, th); mesh('box', gold, 0.5, 1.4, 2, 1.5, 3, -0.3, th); mesh('cone', gold, 0.4, 2.2, 0.4, -1.1, 7.6, -1.2, th); mesh('cone', gold, 0.4, 3, 0.4, 0, 8, -1.2, th); mesh('cone', gold, 0.4, 2.2, 0.4, 1.1, 7.6, -1.2, th); col(P.x, P.z - 6, 2.2);
    W2.pos.throne2 = { x: P.x, z: P.z - 1 };
    // patung elang & batang petir, menara penangkal di tepi
    const rods = [];
    [[-38, -626], [38, -626], [-40, -680], [40, -680], [-26, -712], [26, -712]].forEach(function (o) { const x = ZP.x + o[0], z = o[1]; if (H(x, z) < 20) return; const g = grp(x, z); mesh('cyl', mb, 1.2, 9, 1.2, 0, 4.5, 0, g); mesh('cyl', mat(0x444a58), 0.2, 6, 0.2, 0, 12, 0, g); const o2 = mesh('sph', glow(0xffe860, 0.9), 0.9, 0.9, 0.9, 0, 15.2, 0, g); o2.userData.pulse = true; col(x, z, 1.3); reg(g, x, z, 5, { mult: 2 }); rods.push([x, H(x, z) + 15.2, z]); });
    W2.zeus = { rods: rods, t: 0 };
    // pagar awan di tepi & batu gantung
    for (let a = 0; a < 360; a += 20) { const ang = a * Math.PI / 180, x = ZP.x + Math.cos(ang) * 53, z = ZP.z + Math.sin(ang) * 53; if (Math.abs(x - 420) < 6 && z > -600) continue; const g = grp(x, z); mesh('cyl', mb, 0.5, 1.8, 0.5, 0, 0.9, 0, g); mesh('sph', glow(0xffe28a, 0.6), 0.3, 0.3, 0.3, 0, 2, 0, g); reg(g, x, z, 2, { mult: 1.4 }); col(x, z, 0.5); }
    buildGate();
    W2.regions.zeus = { x: ZP.x, z: ZP.z, R: 120, tick: zeusTick };
  }
  /* ---------- gerbang Zeus + kunci ---------- */
  const GATE = { x: 420, z: -600, open: 0, opening: 0 };
  function buildGate() {
    const g = grp(GATE.x, GATE.z), mb = mat(0xffffff, { map: TX.marble, e: 0x14140c }), gold = mat(0xffd860, { e: 0x5a4208 }); GATE.g = g;
    mesh('box', mb, 3, 18, 3, -8, 9, 0, g); mesh('box', mb, 3, 18, 3, 8, 9, 0, g); mesh('box', gold, 3.6, 1, 3.6, -8, 18.4, 0, g); mesh('box', gold, 3.6, 1, 3.6, 8, 18.4, 0, g); mesh('box', mb, 20, 2.6, 3.4, 0, 19.6, 0, g); const tp = mesh('cone4', mb, 1, 1, 1, 0, 22.4, 0, g); tp.scale.set(10, 3, 2); tp.rotation.y = Math.PI / 4;
    const dm = mat(0x2a2a44, { e: 0x1a1a44 }); GATE.dl = new T.Group(); GATE.dr = new T.Group(); GATE.dl.position.set(-6.5, 0, 0); GATE.dr.position.set(6.5, 0, 0); g.add(GATE.dl, GATE.dr);
    mesh('box', dm, 6.4, 15, 0.8, 3.2, 7.5, 0, GATE.dl); mesh('box', dm, 6.4, 15, 0.8, -3.2, 7.5, 0, GATE.dr); mesh('box', gold, 0.4, 15, 0.9, 6.3, 7.5, 0, GATE.dl); mesh('box', gold, 0.4, 15, 0.9, -6.3, 7.5, 0, GATE.dr);
    GATE.seal = mesh('torus', glow(0xffe860, 0.9), 3.6, 3.6, 3.6, 0, 8, 0.5, g); GATE.seal2 = mesh('octa', glow(0xffe860, 0.7), 1.4, 2.6, 0.3, 0, 8, 0.5, g);
    [-8, 8].forEach(function (s) { mesh('sph', glow(0xffe860, 0.9), 0.8, 0.8, 0.8, s, 20.2, 0, g); });
    reg(g, GATE.x, GATE.z, 20, { keep: true, mult: 2.4 });
    // kolider penutup: seluruh lebar jembatan/ gerbang (tag zgate)
    for (let x = -13; x <= 13; x += 1.6) col(GATE.x + x, GATE.z + 0.2, 1.1, 'zgate');
    col(GATE.x - 8, GATE.z, 1.8); col(GATE.x + 8, GATE.z, 1.8);
    if (W2.state.gate) { GATE.open = 1; applyGate(1); dropCols('zgate'); }
  }
  function applyGate(k) { if (!GATE.dl) return; GATE.dl.rotation.y = -k * 1.35; GATE.dr.rotation.y = k * 1.35; GATE.seal.visible = GATE.seal2.visible = k < 0.4; }
  W2.gateStatus = function () { return GATE.open >= 1 ? 'open' : GATE.opening ? 'opening' : 'locked'; };
  W2.openGate = function () {
    if (GATE.open >= 1 || GATE.opening) return false;
    if (!(J.rpg.Inventory.count('zeusKey') > 0)) return false;
    J.rpg.Inventory.add('zeusKey', -1); GATE.opening = 3.2; strike(GATE.x - 8, GATE.z && H(GATE.x, GATE.z) + 40, GATE.z, GATE.x - 8, H(GATE.x, GATE.z) + 20, GATE.z); strike(GATE.x + 8, H(GATE.x, GATE.z) + 40, GATE.z, GATE.x + 8, H(GATE.x, GATE.z) + 20, GATE.z);
    const v = VF(); if (v) v.flash('#fff6c0', 0.4, 0.6); return true;
  };
  W2.giveKey = function () {
    if (W2.state.key || W2.state.gate) return false; W2.state.key = true; W2.save();
    J.rpg.Inventory.add('zeusKey', 1); return true;
  };
  function zeusTick(dt, P) {
    if (GATE.opening > 0) {
      GATE.opening -= dt; const k = 1 - Math.max(0, GATE.opening) / 3.2; applyGate(Math.min(1, k)); GATE.seal.rotation.z += dt * 8;
      if (Math.random() < dt * 6) strike(GATE.x + rr(-9, 9), H(GATE.x, GATE.z) + 38, GATE.z, GATE.x + rr(-6, 6), H(GATE.x, GATE.z) + rr(4, 16), GATE.z + 1);
      if (GATE.opening <= 0) { GATE.open = 1; GATE.opening = 0; applyGate(1); dropCols('zgate'); W2.state.gate = true; W2.save(); if (J.rpg.UI) J.rpg.UI.toast('Gerbang Zeus terbuka!', 'good'); }
    } else if (GATE.open < 1 && GATE.seal) { GATE.seal.rotation.z += dt * 0.8; GATE.seal.material.opacity = 0.7 + 0.25 * Math.sin(W2._t * 3); }
    // ornamen: orb berdenyut + arena
  }
  /* penjaga: tidak boleh ada pemain di sisi Zeus tanpa gerbang terbuka (teleport ilegal / glitch) */
  function gateGuard(P) {
    if (GATE.open >= 1 || GATE.opening > 0) return;
    if (P.z < GATE.z - 1.5 && P.x > ZP.x - 70 && P.x < ZP.x + 70 && P.z > -720 && P.y > 40) {
      const S = J.Story; P.x = 420; P.z = GATE.z + 6; P.y = H(P.x, P.z); P.vy = 0; if (J.rpg.UI) J.rpg.UI.toast('Gerbang Zeus terkunci. Temukan kuncinya di Amethyst Cave.', 'warn');
    }
  }
  W2.gateGuard = gateGuard;

  /* ================= INTERIOR GUA ================= */
  W2.interiors = {};
  function segDist(px, pz, x1, z1, x2, z2) { const ax = x2 - x1, az = z2 - z1, L2 = ax * ax + az * az || 1; let u = ((px - x1) * ax + (pz - z1) * az) / L2; u = u < 0 ? 0 : u > 1 ? 1 : u; return hyp(px - x1 - ax * u, pz - z1 - az * u); }
  function makeInside(def) { return function (lx, lz) { for (let i = 0; i < def.shapes.length; i++) { const s = def.shapes[i]; if (s.r !== undefined) { if (hyp(lx - s.x, lz - s.z) < s.r) return true; } else if (segDist(lx, lz, s.x1, s.z1, s.x2, s.z2) < s.w / 2) return true; } return false; }; }
  function buildInterior(def) {
    const cx = def.cx, cz = def.cz, fy = def.floor, inside = makeInside(def), CELL = 3, N = Math.ceil(def.B * 2 / CELL), P = def.pal;
    const I = { def: def, inside: inside, g: new T.Group() }; I.g.position.set(cx, fy, cz); scene.add(I.g);
    // grid walkable
    const ok = []; for (let i = 0; i < N; i++) { ok[i] = []; for (let j = 0; j < N; j++) ok[i][j] = inside(-def.B + (i + 0.5) * CELL, -def.B + (j + 0.5) * CELL); }
    // lantai
    const pg = new T.PlaneGeometry(def.B * 2, def.B * 2, N, N); pg.rotateX(-Math.PI / 2); const idx = pg.index.array, out = [];
    for (let t = 0; t < idx.length; t += 6) { const q = t / 6, i = q % N, j = Math.floor(q / N); /* urutan PlaneGeometry: baris z (j), kolom x (i) */ if (ok[i] && ok[i][j]) { out.push(idx[t], idx[t + 1], idx[t + 2], idx[t + 3], idx[t + 4], idx[t + 5]); } }
    pg.setIndex(out); const ft = TX[P.floorTex].clone(); ft.needsUpdate = true; ft.repeat.set(def.B / 6, def.B / 6);
    const fm = new T.Mesh(pg, new T.MeshLambertMaterial({ map: ft, color: P.floor, emissive: P.floorE, flatShading: true })); fm.position.y = 0.02; I.g.add(fm);
    // langit-langit gelap + stalaktit
    const ct = new T.Mesh(new T.PlaneGeometry(def.B * 2.4, def.B * 2.4), new T.MeshBasicMaterial({ color: P.ceil, fog: true })); ct.rotation.x = Math.PI / 2; ct.position.y = 13; I.g.add(ct);
    // dinding: blok batu pada sel non-walkable yang bertetangga dengan sel walkable
    const wallCells = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { if (ok[i][j]) continue; let nb = false; for (let di = -1; di <= 1 && !nb; di++) for (let dj = -1; dj <= 1; dj++) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < N && b < N && ok[a][b]) { nb = true; break; } } if (nb) wallCells.push([i, j]); }
    const wm = new T.InstancedMesh(geo('ico'), new T.MeshLambertMaterial({ map: TX[P.wallTex], color: P.wall, emissive: P.wallE, flatShading: true }), wallCells.length), d = new T.Object3D();
    wallCells.forEach(function (c, k) { const x = -def.B + (c[0] + 0.5) * CELL + rr(-0.4, 0.4), z = -def.B + (c[1] + 0.5) * CELL + rr(-0.4, 0.4), s = rr(2, 2.7); d.position.set(x, 5.5, z); d.rotation.set(rnd() * 0.5, rnd() * 3, rnd() * 0.5); d.scale.set(s, rr(6.5, 8.5), s); d.updateMatrix(); wm.setMatrixAt(k, d.matrix); }); wm.userData.rdSkip = true; I.g.add(wm);
    const wfill = new T.InstancedMesh(geo('box'), new T.MeshBasicMaterial({ color: P.ceil }), wallCells.length); wallCells.forEach(function (c, k) { const x = -def.B + (c[0] + 0.5) * CELL, z = -def.B + (c[1] + 0.5) * CELL; d.position.set(x, 8, z); d.rotation.set(0, 0, 0); d.scale.set(CELL * 1.15, 16, CELL * 1.15); d.updateMatrix(); wfill.setMatrixAt(k, d.matrix); }); wfill.userData.rdSkip = true; I.g.add(wfill);
    // kristal
    const walk = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (ok[i][j]) walk.push([-def.B + (i + 0.5) * CELL, -def.B + (j + 0.5) * CELL]);
    const cm = new T.MeshLambertMaterial({ color: 0xffffff, emissive: P.crysE, flatShading: true }), nS = def.id === 'amethyst' ? 230 : 90, nL = def.id === 'amethyst' ? 36 : 14, cs = new T.InstancedMesh(geo('octa'), cm, nS), cl = new T.InstancedMesh(geo('octa'), cm, nL), col2 = new T.Color();
    const hue = function (o) { col2.setHSL(P.hue + (rnd() - 0.5) * 0.06, 0.65, 0.5 + rnd() * 0.2); return col2; };
    for (let i = 0; i < nS; i++) { const c = wallCells.length ? wallCells[Math.floor(rnd() * wallCells.length)] : [0, 0]; const x = -def.B + (c[0] + 0.5) * CELL, z = -def.B + (c[1] + 0.5) * CELL, s = rr(0.3, 0.8); d.position.set(x + rr(-1, 1), rr(0.6, 5), z + rr(-1, 1)); d.rotation.set(rr(-0.6, 0.6), rnd() * 3, rr(-0.6, 0.6)); d.scale.set(s * 0.5, s * rr(1.6, 3), s * 0.5); d.updateMatrix(); cs.setMatrixAt(i, d.matrix); cs.setColorAt(i, hue()); }
    const big = []; def.shapes.forEach(function (s) { if (s.r !== undefined && s.r > 8) big.push(s); });
    for (let i = 0; i < nL; i++) { const s = big.length ? big[i % big.length] : { x: 0, z: 0, r: 8 }, a = rnd() * TAU, r = s.r * rr(0.45, 0.8), sc = rr(1, 1.7); d.position.set(s.x + Math.cos(a) * r, 3.2 * sc, s.z + Math.sin(a) * r); d.rotation.set(rr(-0.2, 0.2), rnd() * 3, rr(-0.2, 0.2)); d.scale.set(sc * 0.9, 3.4 * sc, sc * 0.9); d.updateMatrix(); cl.setMatrixAt(i, d.matrix); cl.setColorAt(i, hue()); if (r > 2) HH.col.call(null, cx + d.position.x, cz + d.position.z, sc * 0.9, 'int_' + def.id); }
    cs.userData.rdSkip = cl.userData.rdSkip = true; I.g.add(cs, cl);
    const nSt = 110, stm = new T.InstancedMesh(geo('cone'), new T.MeshLambertMaterial({ map: TX[P.wallTex], color: P.wall, flatShading: true }), nSt); for (let i = 0; i < nSt; i++) { const w = walk[Math.floor(rnd() * walk.length)], s = rr(0.4, 1.1); d.position.set(w[0], 13 - s * 1.5, w[1]); d.rotation.set(Math.PI, 0, 0); d.scale.set(s, s * rr(2, 4), s); d.updateMatrix(); stm.setMatrixAt(i, d.matrix); } stm.userData.rdSkip = true; I.g.add(stm);
    // kilau cahaya lantai di bawah kristal besar
    big.forEach(function (s) { const gl = mesh('disc', glow(P.glow, 0.28), s.r * 0.9, s.r * 0.9, 1, s.x, 0.06, s.z, I.g); gl.rotation.x = -Math.PI / 2; });
    W2.interiors[def.id] = I; I.walk = walk; return I;
  }
  const AME = { id: 'amethyst', cx: 2600, cz: 2600, floor: 14, B: 105, R: 112,
    pal: { floorTex: 'cave', wallTex: 'cave', floor: 0x8a7aa8, floorE: 0x1a0e2a, wall: 0x6a5a88, wallE: 0x2a1448, ceil: 0x07040e, crysE: 0xb050ff, hue: 0.77, glow: 0xc27aff, bg: 0x0b0615, fog: 0x24103f },
    shapes: [ { x: 0, z: 70, r: 12 }, { x1: 0, z1: 70, x2: 0, z2: 40, w: 12 }, { x: 0, z: 26, r: 24 },
      { x1: -14, z1: 26, x2: -48, z2: 14, w: 10 }, { x: -58, z: 10, r: 17 }, { x1: -58, z1: 10, x2: -66, z2: -26, w: 9 }, { x: -70, z: -42, r: 18 },
      { x1: 14, z1: 26, x2: 46, z2: 10, w: 10 }, { x: 56, z: 4, r: 18 }, { x1: 56, z1: 4, x2: 48, z2: -36, w: 10 }, { x: 44, z: -48, r: 20 },
      { x1: 30, z1: -52, x2: 0, z2: -58, w: 9 }, { x: 0, z: -60, r: 15 }, { x1: -10, z1: -62, x2: -40, z2: -56, w: 9 }, { x1: -40, z1: -56, x2: -64, z2: -46, w: 9 },
      { x1: 0, z1: 40, x2: 0, z2: 44, w: 12 } ] };
  AME.entry = { x: 0, z: 70 }; AME.exitTrig = { x: 0, z: 76 }; AME.keySpot = { x: -72, z: -44 };
  const ICE = { id: 'ice', cx: 3100, cz: 2600, floor: 14, B: 55, R: 62,
    pal: { floorTex: 'ice', wallTex: 'ice', floor: 0xb8e6f6, floorE: 0x0a2a3a, wall: 0x9ad0e6, wallE: 0x0c3c54, ceil: 0x061622, crysE: 0x2a8ab8, hue: 0.54, glow: 0x7fdcff, bg: 0x071826, fog: 0x0f3550 },
    shapes: [ { x: 0, z: 38, r: 6 }, { x1: 0, z1: 38, x2: 0, z2: 12, w: 6 }, { x: 0, z: 4, r: 14 }, { x1: -10, z1: 4, x2: -30, z2: -6, w: 5 }, { x: -34, z: -8, r: 8 }, { x1: 8, z1: 0, x2: 14, z2: -24, w: 5 }, { x: 8, z: -32, r: 10 } ] };
  ICE.entry = { x: 0, z: 36 }; ICE.exitTrig = { x: 0, z: 42 };
  W2.build.interiors = function () {
    [AME, ICE].forEach(function (d) { const I = buildInterior(d); reg(I.g, d.cx, d.cz, d.R + 20, { keep: false, mult: 1, kind: 'interior' }); I.g.visible = false; });
    // kunci pada pedestal kristal di ruang tersembunyi
    const k = AME.keySpot, I = W2.interiors.amethyst, ped = new T.Group(); ped.position.set(k.x, 0, k.z); I.g.add(ped);
    mesh('cyl', mat(0x3a2a58, { e: 0x2a1048 }), 1.5, 1.2, 1.5, 0, 0.6, 0, ped); mesh('cyl', glow(0xc890ff, 0.5), 2.2, 0.1, 2.2, 0, 0.1, 0, ped);
    const key = new T.Group(); key.position.y = 2.4; ped.add(key); W2.keyMesh = key; W2.keyPed = ped;
    mesh('torus', mat(0xffd860, { e: 0x8a6a10 }), 0.55, 0.55, 0.55, 0, 0.5, 0, key); mesh('box', mat(0xffd860, { e: 0x8a6a10 }), 0.16, 1.3, 0.16, 0, -0.35, 0, key); mesh('box', mat(0xffd860, { e: 0x8a6a10 }), 0.5, 0.16, 0.16, 0.25, -0.75, 0, key); mesh('box', mat(0xffd860, { e: 0x8a6a10 }), 0.35, 0.16, 0.16, 0.17, -0.5, 0, key);
    const bolt = mesh('octa', glow(0xffe860, 0.7), 0.5, 0.9, 0.2, 0, 0.5, 0, key); key.userData.k = 1;
    const aura = mesh('sph', glow(0xc890ff, 0.28), 1.6, 1.6, 1.6, 0, 0, 0, key);
    if (W2.state.key || W2.state.gate) key.visible = false;
    W2.pos.keySpot = { x: AME.cx + k.x, z: AME.cz + k.z };
    // pilar kristal besar dekoratif (area penyimpanan kunci)
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; const c = mesh('octa', mat(0xb070ff, { e: 0x6a2ab8 }), 0.9, rr(3.5, 5.5), 0.9, k.x + Math.cos(a) * 6.5, 2.8, k.z + Math.sin(a) * 6.5, I.g); c.rotation.z = rr(-0.2, 0.2); }
    W2.pos.amethyst = { x: AME.cx, z: AME.cz }; W2.pos.amEntry = { x: AME.cx + AME.entry.x, z: AME.cz + AME.entry.z }; W2.pos.iceEntry = { x: ICE.cx + ICE.entry.x, z: ICE.cz + ICE.entry.z };
    // heightAt: interior
    const orig = G.heightAt, ints = [AME, ICE].map(function (d) { return { d: d, f: makeInside(d) }; });
    G.heightAt = function (x, z) { for (let i = 0; i < ints.length; i++) { const q = ints[i], dx = x - q.d.cx, dz = z - q.d.cz; if (dx > -q.d.R && dx < q.d.R && dz > -q.d.R && dz < q.d.R) return q.f(dx, dz) ? q.d.floor : -3; } return orig.call(G, x, z); };
    if (J.World) J.World.heightAt = G.heightAt; 
    W2.regions.amethyst = { x: AME.cx, z: AME.cz, R: 120, tick: interiorTick }; W2.regions.icecave = { x: ICE.cx, z: ICE.cz, R: 70, tick: interiorTick };
  };
  /* lingkungan interior: latar/kabut gelap, cahaya dunia diredam */
  let envSaved = null, lights = null, inCave = null, tele = false;
  function envEnter(d) {
    if (!lights) { lights = []; scene.traverse(function (o) { if (o.isLight && !o.userData.w2) lights.push({ o: o, i: o.intensity }); }); }
    if (!envSaved) envSaved = { bg: scene.background && scene.background.getHex ? scene.background.getHex() : null, fc: scene.fog ? scene.fog.color.getHex() : null, fn: scene.fog ? scene.fog.near : 0, ff: scene.fog ? scene.fog.far : 0 };
    inCave = d;
  }
  function envLeave() { if (!envSaved) { inCave = null; return; } if (scene.background && scene.background.setHex && envSaved.bg !== null) scene.background.setHex(envSaved.bg); if (scene.fog) { scene.fog.color.setHex(envSaved.fc); scene.fog.near = envSaved.fn; scene.fog.far = envSaved.ff; } lights.forEach(function (l) { l.o.intensity = l.i; }); envSaved = null; inCave = null; if (W2.skyHide) W2.skyHide(false); }
  function interiorTick(dt, P) {
    const d = hyp(P.x - AME.cx, P.z - AME.cz) < 120 ? AME : hyp(P.x - ICE.cx, P.z - ICE.cz) < 70 ? ICE : null;
    if (d && !inCave) envEnter(d); else if (!d && inCave) envLeave();
    if (d) {
      if (scene.background && scene.background.setHex) scene.background.setHex(d.pal.bg); if (scene.fog) { scene.fog.color.setHex(d.pal.fog); scene.fog.near = 12; scene.fog.far = 95; }
      lights.forEach(function (l) { l.o.intensity = l.i * 0.28; });
      if (G.sky) G.sky.visible = false; if (G.sun && G.sun.visible !== undefined) { }
      W2.skyHide = function (h) { if (G.sky) G.sky.visible = true; };
      // kilau partikel kristal
      const v = VF(), I = W2.interiors[d.id]; W2._cp = (W2._cp || 0) - dt;
      if (v && W2._cp <= 0) { W2._cp = (J.Quality && J.Quality.settings.quality === 'low') ? 0.5 : 0.16; const w = I.walk[Math.floor(rnd() * I.walk.length)]; if (w && hyp(w[0] + d.cx - P.x, w[1] + d.cz - P.z) < 40) v.emit({ x: d.cx + w[0], y: d.floor + rr(0.5, 4), z: d.cz + w[1], vx: rr(-0.2, 0.2), vy: rr(0.3, 0.8), vz: rr(-0.2, 0.2), life: 3, s0: 0.25, s1: 0.02, c0: d.pal.glow, c1: 0xffffff, add: true, a0: 0.9, drag: 0.1 }); }
      // keluar gua
      const ex = { x: d.cx + d.exitTrig.x, z: d.cz + d.exitTrig.z };
      if (!tele && hyp(P.x - ex.x, P.z - ex.z) < 4.5) { tele = true; const out = d === AME ? W2.pos.caveDoor : W2.pos.iceCaveDoor, S = J.Story; S.teleport(out.x, out.z + 6, 0, function () { tele = false; }); setTimeout(function () { tele = false; }, 2500); }
      if (d === AME && W2.keyMesh && W2.keyMesh.visible) { W2.keyMesh.rotation.y += dt * 1.4; W2.keyMesh.position.y = 2.4 + Math.sin(W2._t * 2) * 0.2; }
    }
  }
  W2.enterCave = function (id) {
    const t = id === 'ice' ? W2.pos.iceEntry : W2.pos.amEntry; if (tele || J.Story.busy()) return; tele = true; const S = J.Story;
    S.teleport(t.x, t.z - 3, Math.PI, function () { tele = false; }); setTimeout(function () { tele = false; }, 2500);
  };
  /* pintu masuk: pemain melangkah ke mulut gua */
  W2.doorCheck = function (P) {
    const a = W2.pos.caveDoor, b = W2.pos.iceCaveDoor;
    if (a && hyp(P.x - a.x, P.z - a.z) < 3.4 && P.y < 40) W2.enterCave('amethyst');
    else if (b && hyp(P.x - b.x, P.z - b.z) < 3.2) W2.enterCave('ice');
  };
})();
