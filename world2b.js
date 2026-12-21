/* world2b.js - V1.5.0: Ice Kingdom, Primitive Village, tepi pulau karang (pintu Amethyst Cave). */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, W2 = J && J.World2; if (!W2) return;
  const G = J.Game, scene = G.scene, TAU = Math.PI * 2, hyp = Math.hypot;
  const HH = W2.H, mat = HH.mat, glow = HH.glow, mesh = HH.mesh, grp = HH.grp, col = HH.col, wall = HH.wall, reg = HH.reg, rnd = HH.rnd, rr = HH.rr, rot2 = HH.rot2, geo = HH.geo, TX = W2.TX;
  const hut = HH.hut;
  const H = function (x, z) { return G.heightAt(x, z); };
  const VF = function () { return J.VFX; };
  W2.pos = W2.pos || {};

  /* ================= ICE KINGDOM ================= */
  W2.build.ice = function () {
    const K = { x: -62, z: -484 }, py = H(K.x, K.z); W2.pos.ice = K;
    const iceM = mat(0xffffff, { map: TX.ice, e: 0x0c2a3a }), iceD = mat(0x9fd8ee, { map: TX.ice, e: 0x0a3044 }), snow = mat(0xf2f8fb);
    // alun-alun: lantai ubin es melingkar + patung/air mancur beku di tengah
    const plz = grp(K.x, K.z + 6, 0.08); const pd = mesh('disc', mat(0xffffff, { map: TX.ice }), 15, 15, 15, 0, 0, 0, plz); pd.rotation.x = -Math.PI / 2; mesh('torus', glow(0x9fe4ff, 0.7), 12, 12, 12, 0, 0.05, 0, plz).rotation.x = Math.PI / 2;
    mesh('cyl', iceM, 3, 0.9, 3, 0, 0.45, 0, plz); mesh('cyl', iceD, 1.6, 0.5, 1.6, 0, 1.2, 0, plz); const fs = mesh('cone', mat(0xcff4ff, { e: 0x3a9ac0 }), 0.9, 4.4, 0.9, 0, 3.6, 0, plz); mesh('octa', glow(0xbff4ff, 0.6), 1.6, 2.2, 1.6, 0, 4.6, 0, plz); fs.userData.spin = true; col(K.x, K.z + 6, 3.2); reg(plz, K.x, K.z + 6, 16, {});
    // jalan ubin dari gerbang timur ke alun-alun dan istana
    for (let i = 0; i < 18; i++) { const x = K.x + 46 - i * 3.2, z = K.z + 6 - i * 0.2; const t = grp(x, z, 0.06); const m = mesh('box', mat(0xffffff, { map: TX.ice }), 3, 0.1, 4, 0, 0, 0, t); reg(t, x, z, 3, { mult: 1.2 }); }
    for (let i = 0; i < 10; i++) { const x = K.x, z = K.z - 8 - i * 3.2; const t = grp(x, z, 0.06); mesh('box', mat(0xffffff, { map: TX.ice }), 5, 0.1, 3, 0, 0, 0, t); reg(t, x, z, 3, { mult: 1.2 }); }
    // gerbang kerajaan (lengkung es) di sisi timur
    const gx = K.x + 50, gz = K.z + 5, gg = grp(gx, gz); gg.rotation.y = Math.PI / 2;
    mesh('box', iceM, 2.4, 11, 2.4, -6, 5.5, 0, gg); mesh('box', iceM, 2.4, 11, 2.4, 6, 5.5, 0, gg); const arch = mesh('torus', mat(0xdff6ff, { e: 0x4a9ac0 }), 6.4, 6.4, 6.4, 0, 9.6, 0, gg); arch.scale.set(6.4, 5, 1.2); arch.rotation.z = 0; arch.position.y = 9;
    mesh('box', iceD, 15, 1.5, 3, 0, 11.4, 0, gg); mesh('cone', mat(0xbff4ff, { e: 0x3a9ac0 }), 1.2, 4, 1.2, 0, 14, 0, gg); mesh('cone', mat(0xbff4ff, { e: 0x3a9ac0 }), 0.8, 3, 0.8, -6, 13, 0, gg); mesh('cone', mat(0xbff4ff, { e: 0x3a9ac0 }), 0.8, 3, 0.8, 6, 13, 0, gg);
    [-6, 6].forEach(function (o) { const p = rot2(o, 0, Math.PI / 2); col(gx + p[0] * 1, gz + p[1] * 1, 1.6); torchLamp2(gg, o * 0.7, 0, 3.2, 0x7fdcff); });
    reg(gg, gx, gz, 14, { mult: 1.6 });
    // tembok kerajaan (lengkungan) mengelilingi pemukiman, celah di gerbang
    for (let a = 0; a < 360; a += 12) { const ang = a * Math.PI / 180; if (Math.cos(ang) > 0.93) continue; const x = K.x + Math.cos(ang) * 52, z = K.z + Math.sin(ang) * 52 + 4; if (H(x, z) < 1.5) continue; const w = grp(x, z); w.rotation.y = -ang + Math.PI / 2; mesh('box', iceM, 11, 4.6, 1.8, 0, 2.3, 0, w); mesh('box', snow, 11, 0.4, 2, 0, 4.7, 0, w); for (let k = -1; k <= 1; k++) mesh('box', iceD, 1.2, 1.2, 1.8, k * 4, 5.3, 0, w); /* V2.0.0: tabrakan mengikuti panjang tembok (sebelumnya 1 lingkaran r=3 per panel 11 m => celah ±4 m) */ { const tx = Math.sin(ang) * 5.7, tz = -Math.cos(ang) * 5.7; wall(x - tx, z - tz, x + tx, z + tz, 1.1, 'icewall'); } reg(w, x, z, 7, { mult: 1.3 }); }
    /* V2.0.0: celah gerbang sebelumnya ±33 m (tanpa tembok & tanpa tabrakan); tutup, sisakan bukaan gerbang 10 m */
    [-1, 1].forEach(function (sd) { const cx = K.x + 50.5, cz = gz + sd * 11.8; if (H(cx, cz) < 1.5) return; const w = grp(cx, cz); w.rotation.y = Math.PI / 2; mesh('box', iceM, 9, 4.6, 1.8, 0, 2.3, 0, w); mesh('box', snow, 9, 0.4, 2, 0, 4.7, 0, w); for (let k = -1; k <= 1; k++) mesh('box', iceD, 1.2, 1.2, 1.8, k * 3.5, 5.3, 0, w); reg(w, cx, cz, 6, { mult: 1.3 }); wall(cx, cz - 4.6, cx, cz + 4.6, 1.1, 'icewall'); });
    // ISTANA: dinding luar, menara, aula singgasana
    const C = { x: K.x, z: K.z - 34 }, cg = grp(C.x, C.z); W2.pos.castle = C;
    mesh('box', mat(0xffffff, { map: TX.ice, e: 0x0c2a3a }), 30, 14, 3, 0, 7, -12, cg);                 // dinding belakang
    mesh('box', mat(0xffffff, { map: TX.ice, e: 0x0c2a3a }), 3, 14, 24, -14.5, 7, 0, cg); mesh('box', mat(0xffffff, { map: TX.ice, e: 0x0c2a3a }), 3, 14, 24, 14.5, 7, 0, cg);
    mesh('box', iceM, 9.5, 14, 3, -10, 7, 12, cg); mesh('box', iceM, 9.5, 14, 3, 10, 7, 12, cg); mesh('box', iceD, 12, 4, 3, 0, 12, 12, cg);   // dinding depan dengan pintu
    mesh('box', mat(0xffffff, { map: TX.ice, e: 0x1a4a62 }), 31, 1.4, 27, 0, 14.7, 0, cg); mesh('box', snow, 32, 0.5, 28, 0, 15.6, 0, cg);
    [[-15, -13], [15, -13], [-15, 13], [15, 13]].forEach(function (t) { mesh('cyl', iceM, 3.4, 22, 3.4, t[0], 11, t[1], cg); mesh('cone', mat(0xdff8ff, { e: 0x3a9ac0 }), 4, 7, 4, t[0], 25, t[1], cg); mesh('sph', glow(0xaaf0ff, 0.5), 0.8, 0.8, 0.8, t[0], 29.5, t[1], cg); col(C.x + t[0], C.z + t[1], 3.6); });
    mesh('cone', mat(0xdff8ff, { e: 0x3a9ac0 }), 5, 12, 5, 0, 22, -4, cg); mesh('cone', mat(0xbff0ff, { e: 0x2a8ab0 }), 3, 8, 3, -8, 19, -6, cg); mesh('cone', mat(0xbff0ff, { e: 0x2a8ab0 }), 3, 8, 3, 8, 19, -6, cg);
    wall(C.x - 15, C.z - 12, C.x + 15, C.z - 12, 1.8); wall(C.x - 14.5, C.z - 12, C.x - 14.5, C.z + 12, 1.8); wall(C.x + 14.5, C.z - 12, C.x + 14.5, C.z + 12, 1.8);
    wall(C.x - 15, C.z + 12, C.x - 3.2, C.z + 12, 1.8); wall(C.x + 3.2, C.z + 12, C.x + 15, C.z + 12, 1.8);
    // interior: karpet, pilar, singgasana
    const fl = mesh('box', mat(0xe8f6fb, { map: TX.ice }), 27, 0.1, 22, 0, 0.12, 0, cg); const rg = mesh('box', mat(0x2a4a9a, { e: 0x0a1a44 }), 4, 0.06, 22, 0, 0.2, 0, cg); mesh('box', mat(0xffd860, { e: 0x4a3a08 }), 4.4, 0.05, 0.3, 0, 0.22, 4, cg);
    for (let i = 0; i < 4; i++) { [-7, 7].forEach(function (sx) { mesh('cyl', iceM, 1.1, 13, 1.1, sx, 6.5, -8 + i * 5.5, cg); col(C.x + sx, C.z - 8 + i * 5.5, 1.2); }); }
    const th = grp(C.x, C.z - 9.5); W2.pos.throne = { x: C.x, z: C.z - 8 };
    mesh('box', mat(0xe8f6fb, { map: TX.ice }), 9, 0.6, 5, 0, 0.3, 0, th); mesh('box', mat(0xdff4fb, { map: TX.ice }), 7, 0.6, 4, 0, 0.9, 0, th);
    mesh('box', mat(0x8fd0ea, { map: TX.ice, e: 0x1a5a7a }), 2.6, 1.4, 2, 0, 2.0, -0.6, th); mesh('box', mat(0x8fd0ea, { map: TX.ice, e: 0x1a5a7a }), 2.6, 4.4, 0.6, 0, 3.8, -1.4, th);
    mesh('cone', mat(0xffe28a, { e: 0x6a4a0a }), 0.4, 2, 0.4, -1.2, 6.4, -1.4, th); mesh('cone', mat(0xffe28a, { e: 0x6a4a0a }), 0.4, 2.6, 0.4, 0, 6.8, -1.4, th); mesh('cone', mat(0xffe28a, { e: 0x6a4a0a }), 0.4, 2, 0.4, 1.2, 6.4, -1.4, th);
    mesh('box', mat(0xbff4ff, { e: 0x3a8ab0 }), 0.5, 3, 0.4, -1.7, 3.6, -1.1, th); mesh('box', mat(0xbff4ff, { e: 0x3a8ab0 }), 0.5, 3, 0.4, 1.7, 3.6, -1.1, th);
    col(C.x, C.z - 11, 1.8); reg(cg, C.x, C.z, 30, { mult: 1.8 }); reg(th, C.x, C.z - 9, 6, { mult: 1.8 });
    // rumah penduduk (cincin) dan toko
    const hs = [[-34, -6, 7, 6, 4.2, 0.4], [-36, 10, 6, 6, 4, 0.9], [-28, 24, 7, 6, 4.4, 1.5], [30, -20, 7, 6, 4.2, -0.5], [38, -4, 6, 6, 4, 2.3], [34, 14, 8, 6, 4.4, 2.8], [-18, 28, 6, 6, 4, 0.1], [14, 30, 6, 6, 4.2, -0.2], [-40, -24, 6, 6, 4, 0.2], [26, -34, 6, 6, 4, -0.3]];
    hs.forEach(function (h, i) { iceHouseW(K.x + h[0], K.z + h[1], h[2], h[3], h[4], h[5], i % 2 ? 0xd6eef8 : 0xc4e4f2); });
    // toko (kios terbuka) & aula berkumpul
    stall(K.x - 16, K.z + 14, 0.1, 0xd05a4a); stall(K.x + 18, K.z + 16, -0.2, 0x4a8ad0); stall(K.x - 20, K.z - 8, 1.5, 0x4ab08a);
    const hall = grp(K.x + 24, K.z - 12); hall.rotation.y = -0.4; mesh('box', iceM, 14, 5, 9, 0, 2.5, 0, hall); mesh('cone4', mat(0x8fd0ea, { map: TX.ice, e: 0x0c3446 }), 11, 4, 8, 0, 7, 0, hall).rotation.y = Math.PI / 4; mesh('box', mat(0x3a5a78, { map: TX.wood }), 2.4, 3.2, 0.2, 0, 1.6, 4.55, hall); mesh('box', glow(0xffe9a8, 0.8), 1.6, 1.2, 0.1, -4.4, 3, 4.56, hall); mesh('box', glow(0xffe9a8, 0.8), 1.6, 1.2, 0.1, 4.4, 3, 4.56, hall);
    col(K.x + 24, K.z - 12, 5.4); col(K.x + 28, K.z - 14, 4); col(K.x + 20, K.z - 10, 4); reg(hall, K.x + 24, K.z - 12, 9, {});
    // bangku & perapian biru di alun-alun
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = K.x + Math.cos(a) * 11, z = K.z + 6 + Math.sin(a) * 11; const b = grp(x, z); b.rotation.y = -a; mesh('box', iceD, 2.2, 0.4, 0.7, 0, 0.5, 0, b); mesh('box', iceM, 0.3, 0.5, 0.6, -0.9, 0.25, 0, b); mesh('box', iceM, 0.3, 0.5, 0.6, 0.9, 0.25, 0, b); reg(b, x, z, 2, {}); }
    // pohon bersalju & kristal es & hiasan
    const pines = W2.scatter(K.x, K.z, 120, 70, function (x, z, y) { return hyp(x - K.x, z - K.z - 4) > 58 && hyp(x - 72, z + 384) > 28; }, 5);
    W2.instForest(pines, { snow: true, tint: 0xd8e8f0 });
    const cr = W2.scatter(K.x, K.z, 110, 36, function (x, z, y) { return hyp(x - K.x, z - K.z) > 55; }, 6);
    cr.forEach(function (p, i) { const g = grp(p.x, p.z); for (let k = 0; k < 3; k++) mesh('octa', mat(0xcff4ff, { e: 0x2a7aa0 }), 0.5 * p.s, rr(1.6, 3.6) * p.s, 0.5 * p.s, rr(-0.7, 0.7), 1.2, rr(-0.7, 0.7), g).rotation.z = rr(-0.3, 0.3); reg(g, p.x, p.z, 2, { kind: 'deco' }); });
    // gunung es: pohon beku & menara es di lereng
    const imt = W2.scatter(-112, -392, 48, 26, function (x, z, y) { return y > 4; }, 6);
    imt.forEach(function (p) { const g = grp(p.x, p.z); mesh('cone', mat(0xdff4fb, { e: 0x2a7aa0 }), 1 * p.s, 6 * p.s, 1 * p.s, 0, 3 * p.s, 0, g); mesh('cone', mat(0xffffff), 1.6 * p.s, 3 * p.s, 1.6 * p.s, 0, 1.5, 0, g); reg(g, p.x, p.z, 3, { kind: 'deco' }); col(p.x, p.z, 0.9 * p.s); });
    // danau beku di (72,-384)
    const lk = grp(72, -384, 0.12), L = mesh('disc', new T.MeshLambertMaterial({ map: TX.ice, color: 0xaee8ff, emissive: 0x0a2a3a, transparent: true, opacity: 0.93 }), 26, 26, 26, 0, 0, 0, lk); L.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 8; i++) { const a = rnd() * TAU, r = rr(4, 20); const c = mesh('octa', mat(0xdff8ff, { e: 0x2a8ab0 }), rr(0.7, 1.8), rr(1, 2.8), rr(0.7, 1.8), Math.cos(a) * r, 0.8, Math.sin(a) * r, lk); c.rotation.y = rnd() * 3; }
    reg(lk, 72, -384, 26, { mult: 1.6 });
    // gua es (pintu): batu gerbang di kaki gunung es
    const ic = grp(-92, -366); mesh('ico', mat(0xdff4fb, { map: TX.ice, e: 0x1a5a7a }), 6, 5, 4.5, 0, 2.2, 0, ic); mesh('cyl', mat(0x06121c), 2, 3.4, 1.2, 0, 1.7, 3.6, ic).scale.set(1.5, 1.7, 0.8); mesh('torus', glow(0x9fe8ff, 0.8), 2.2, 2.2, 2.2, 0, 1.8, 4, ic).scale.set(1.8, 2.2, 1); W2.pos.iceCaveDoor = { x: -92, z: -361 }; reg(ic, -92, -366, 8, {});
    col(-96, -366, 3.2); col(-88, -366, 3.2);
    W2.regions.ice = { x: K.x, z: K.z, R: 160, tick: iceTick };
  };
  function iceHouseW(x, z, w, d, h, ang, tint) {
    const g = grp(x, z); g.rotation.y = ang;
    const wallM = mat(tint, { map: TX.ice, e: 0x0a2230 }), roofM = mat(0x8fd0ea, { map: TX.ice, e: 0x0c3446 });
    mesh('box', wallM, w, h, d, 0, h / 2, 0, g);
    const rf = mesh('cone4', roofM, 1, 1, 1, 0, h + h * 0.4, 0, g); rf.rotation.y = Math.PI / 4; rf.scale.set(w * 0.78, h * 0.85, d * 0.78);
    mesh('box', mat(0xf4fafd), w * 1.05, 0.25, d * 1.05, 0, h + 0.05, 0, g);
    mesh('box', mat(0x3a5a78, { map: TX.wood }), 1.1, 2, 0.15, 0, 1, d / 2 + 0.02, g);
    const win = mat(0xffe9a8, { e: 0xffc860 }); mesh('box', win, 0.9, 0.9, 0.12, -w * 0.3, h * 0.6, d / 2 + 0.03, g); mesh('box', win, 0.9, 0.9, 0.12, w * 0.3, h * 0.6, d / 2 + 0.03, g);
    mesh('cyl', mat(0xdff4fb), 0.4, 1.4, 0.4, w / 3, h + 1.8, -d / 4, g);
    reg(g, x, z, Math.max(w, d), {}); const n = Math.ceil(Math.max(w, d) / 3);
    for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : (i / (n - 1) - 0.5) * (Math.max(w, d) - 2), p = w >= d ? rot2(t, 0, ang) : rot2(0, t, ang); col(x + p[0], z + p[1], Math.min(w, d) / 2 + 0.3); }
    return g;
  }
  function torchLamp2(p, x, y, z, c) { mesh('cyl', mat(0xdff4fb), 0.2, 3, 0.2, x, y + 1.5, z, p); const f = mesh('octa', glow(c, 0.9), 0.4, 0.7, 0.4, x, y + 3.4, z, p); f.userData.flame = true; return f; }
  function stall(x, z, ang, awn) {
    const g = grp(x, z); g.rotation.y = ang; const wd = mat(0xffffff, { map: TX.wood });
    mesh('box', wd, 4, 1.1, 1.2, 0, 0.55, 0, g); mesh('box', mat(0xe8f6fb, { map: TX.ice }), 4.2, 0.12, 1.5, 0, 1.15, 0, g);
    [-1.9, 1.9].forEach(function (sx) { mesh('cyl', wd, 0.12, 3, 0.12, sx, 1.5, -0.6, g); mesh('cyl', wd, 0.12, 3, 0.12, sx, 1.5, 0.6, g); });
    mesh('box', mat(awn), 4.6, 0.12, 2.0, 0, 3.0, 0, g).rotation.x = 0.16; mesh('box', mat(0xffffff, { map: TX.wood }), 2, 0.7, 0.08, 0, 3.4, 0.9, g);
    const goods = [0xffd24a, 0x9fe8ff, 0xd06ad8]; for (let i = 0; i < 5; i++) mesh('sph', mat(goods[i % 3], { e: 0x222222 }), 0.22, 0.22, 0.22, -1.5 + i * 0.75, 1.35, 0.05, g);
    col(x, z, 2.2); reg(g, x, z, 4, {});
  }
  let snowPts = null, snowT = 0;
  function iceTick(dt, P) {
    if (!snowPts) {
      const n = 220, g = new T.BufferGeometry(), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = rr(-40, 40); a[i * 3 + 1] = rr(0, 26); a[i * 3 + 2] = rr(-40, 40); }
      g.setAttribute('position', new T.BufferAttribute(a, 3)); snowPts = new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: 0.35, transparent: true, opacity: 0.85, depthWrite: false, fog: true })); snowPts.frustumCulled = false; scene.add(snowPts);
    }
    const lowQ = J.Quality && J.Quality.settings.quality === 'low';
    snowPts.visible = !lowQ; if (lowQ) return;
    const a = snowPts.geometry.attributes.position.array; snowT += dt;
    for (let i = 0; i < a.length; i += 3) { a[i + 1] -= dt * (1.6 + (i % 7) * 0.12); a[i] += Math.sin(snowT + i) * dt * 0.5; if (a[i + 1] < 0) { a[i + 1] = 26; a[i] = rr(-40, 40); a[i + 2] = rr(-40, 40); } }
    snowPts.geometry.attributes.position.needsUpdate = true; snowPts.position.set(Math.round(P.x / 8) * 8, H(P.x, P.z), Math.round(P.z / 8) * 8);
  }
  W2.stopSnow = function () { if (snowPts) snowPts.visible = false; };

  /* ================= PRIMITIVE VILLAGE (Pulau Hutan) ================= */
  W2.build.primitive = function () {
    const K = { x: -345, z: 36 }; W2.pos.primitive = K;
    const dirt = mat(0xffffff, { map: TX.dirt }), wd = mat(0xffffff, { map: TX.wood });
    const pad = grp(K.x, K.z, 0.07); const dd = mesh('disc', dirt, 30, 30, 30, 0, 0, 0, pad); dd.rotation.x = -Math.PI / 2; reg(pad, K.x, K.z, 30, { mult: 1.6 });
    // rumah kayu tradisional melingkar
    const hs = [[-18, -8, 2.8, 2.8, 0.4, 1], [-20, 8, 2.6, 2.6, 0.9, 0], [-8, 18, 3, 2.8, 1.9, 2], [10, 18, 2.8, 2.8, 2.6, 1], [20, 6, 3.2, 3, 3.3, 0], [18, -10, 2.8, 2.6, 4.2, 2], [4, -20, 3, 3.2, 5.1, 1], [-8, -18, 2.6, 2.6, 5.7, 0]];
    hs.forEach(function (h) { hut(K.x + h[0], K.z + h[1], h[2], h[3], h[4], h[5]); });
    // rumah kepala suku besar
    const ch = grp(K.x, K.z - 8); mesh('cyl', wd, 4.2, 3.8, 4.2, 0, 1.9, 0, ch); mesh('cone', mat(0xffffff, { map: TX.thatch }), 6.2, 3.4, 6.2, 0, 5.4, 0, ch); mesh('box', mat(0x2a1a10), 1.4, 2.4, 0.15, 0, 1.2, 4.2, ch); for (let i = 0; i < 4; i++) mesh('cone', mat(0xe8e0c8), 0.25, 1.2, 0.25, Math.cos(i * 1.57) * 3.4, 4.2, Math.sin(i * 1.57) * 3.4, ch); col(K.x, K.z - 8, 4.6); reg(ch, K.x, K.z - 8, 7, {});
    W2.pos.chief = { x: K.x, z: K.z - 3.5 };
    // api unggun di tengah (batang kayu melingkar + api animasi + cahaya)
    const fire = grp(K.x, K.z + 1); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; const lg = mesh('cyl', wd, 0.18, 1.8, 0.18, Math.cos(a) * 0.7, 0.2, Math.sin(a) * 0.7, fire); lg.rotation.z = Math.PI / 2; lg.rotation.y = -a; }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; mesh('ico', mat(0x777770, { map: TX.rock }), 0.3, 0.25, 0.3, Math.cos(a) * 1.5, 0.15, Math.sin(a) * 1.5, fire); }
    const f1 = mesh('cone', glow(0xff8a20, 0.9), 0.55, 1.5, 0.55, 0, 0.9, 0, fire), f2 = mesh('cone', glow(0xffd860, 0.9), 0.3, 1.0, 0.3, 0, 0.7, 0, fire); f1.userData.flame = true; f2.userData.flame = true;
    const fl = new T.PointLight(0xff8a30, 1.0, 26, 2); fl.position.set(0, 2, 0); fire.add(fl); W2.fireLight = fl; col(K.x, K.z + 1, 1.8); reg(fire, K.x, K.z + 1, 5, { mult: 2 });
    // api unggun kecil di tiap kelompok + obor
    [[-12, 12], [14, -14], [-16, -16]].forEach(function (o) { const g = grp(K.x + o[0], K.z + o[1]); mesh('cyl', wd, 0.12, 1.2, 0.12, 0.3, 0.2, 0, g).rotation.z = 1.3; mesh('cone', glow(0xff8a20, 0.9), 0.35, 0.9, 0.35, 0, 0.6, 0, g).userData.flame = true; col(K.x + o[0], K.z + o[1], 0.8); reg(g, K.x + o[0], K.z + o[1], 3, { mult: 1.6 }); });
    // totem
    [[-26, 0], [26, 0], [0, 28]].forEach(function (o, i) { const g = grp(K.x + o[0], K.z + o[1]); for (let k = 0; k < 3; k++) { mesh('box', mat(k % 2 ? 0xb83a2a : 0x2a8a5a, { map: TX.wood }), 0.9, 1.1, 0.9, 0, 0.6 + k * 1.1, 0, g); mesh('box', mat(0xffe28a), 0.2, 0.2, 0.1, -0.2, 0.8 + k * 1.1, 0.5, g); mesh('box', mat(0xffe28a), 0.2, 0.2, 0.1, 0.2, 0.8 + k * 1.1, 0.5, g); } mesh('cone', mat(0xe8e0c8), 0.3, 0.9, 0.3, 0, 4.2, 0, g); mesh('box', mat(0xffffff, { map: TX.wood }), 2.6, 0.15, 0.15, 0, 2.6, 0, g); col(K.x + o[0], K.z + o[1], 0.8); reg(g, K.x + o[0], K.z + o[1], 3, {}); });
    // sungai kecil + jembatan kayu
    const rv = grp(K.x - 4, K.z + 36, 0.03), wm = new T.MeshLambertMaterial({ color: 0x4aa8c8, transparent: true, opacity: 0.8, emissive: 0x0a2a3a }); for (let i = 0; i < 9; i++) { const sg = mesh('box', wm, 4.2, 0.05, 8, i * 5.6 - 22, 0, 0, rv); sg.rotation.y = 0; } W2.pos.river = { x: K.x - 4, z: K.z + 36 }; reg(rv, K.x - 4, K.z + 36, 30, { mult: 1.5 });
    const br = grp(K.x + 4, K.z + 36, 0.1); for (let i = 0; i < 7; i++) mesh('box', wd, 1.1, 0.18, 3.6, i * 1.0 - 3, 0.35, 0, br).rotation.y = 0; [-1.7, 1.7].forEach(function (s) { mesh('box', wd, 7.2, 0.12, 0.12, 0, 1.3, s, br).rotation.y = 0; for (let i = 0; i < 4; i++) mesh('cyl', wd, 0.1, 1.2, 0.1, -3 + i * 2, 0.8, s, br); }); br.rotation.y = Math.PI / 2; reg(br, K.x + 4, K.z + 36, 5, {});
    // pagar kayu, rak jemuran, panci, kulit hewan, menara pandang
    for (let a = 0; a < 360; a += 14) { const ang = a * Math.PI / 180; if (ang > 1.2 && ang < 1.6) continue; const x = K.x + Math.cos(ang) * 31, z = K.z + Math.sin(ang) * 31; if (H(x, z) < 1.2) continue; const f = grp(x, z); mesh('cyl', wd, 0.12, 1.6, 0.12, 0, 0.8, 0, f); mesh('cone', wd, 0.12, 0.3, 0.12, 0, 1.7, 0, f); col(x, z, 0.45); reg(f, x, z, 2, { mult: 1.1 }); }
    const rk = grp(K.x + 11, K.z + 8); mesh('box', wd, 3, 0.1, 0.1, 0, 1.8, 0, rk); [-1.4, 1.4].forEach(function (s) { mesh('cyl', wd, 0.1, 1.9, 0.1, s, 0.9, 0, rk); }); for (let i = 0; i < 4; i++) mesh('box', mat(i % 2 ? 0x9a6a44 : 0xb88a5a), 0.5, 0.9, 0.04, -1 + i * 0.66, 1.3, 0, rk); col(K.x + 11, K.z + 8, 1.5); reg(rk, K.x + 11, K.z + 8, 3, {});
    const pot = grp(K.x - 6, K.z + 3); mesh('sph', mat(0x2a2a2a), 0.7, 0.55, 0.7, 0, 0.7, 0, pot); for (let i = 0; i < 3; i++) { mesh('cyl', wd, 0.07, 1.4, 0.07, Math.cos(i * 2.1) * 0.6, 0.6, Math.sin(i * 2.1) * 0.6, pot).rotation.z = 0.2; } col(K.x - 6, K.z + 3, 0.8); reg(pot, K.x - 6, K.z + 3, 3, {});
    const tw = grp(K.x + 22, K.z - 24); for (let i = 0; i < 4; i++) mesh('cyl', wd, 0.18, 7, 0.18, Math.cos(i * 1.57 + 0.78) * 1.2, 3.5, Math.sin(i * 1.57 + 0.78) * 1.2, tw); mesh('box', wd, 3.6, 0.25, 3.6, 0, 6.8, 0, tw); mesh('cone', mat(0xffffff, { map: TX.thatch }), 2.8, 1.5, 2.8, 0, 8.3, 0, tw); col(K.x + 22, K.z - 24, 1.8); reg(tw, K.x + 22, K.z - 24, 5, {});
    W2.regions.primitive = { x: K.x, z: K.z, R: 130, tick: function (dt) { W2._pt = (W2._pt || 0) + dt; if (W2.fireLight) W2.fireLight.intensity = 0.9 + 0.3 * Math.sin(W2._pt * 11); const v = VF(), P = J.Story.C.Player.pos; if (v && hyp(P.x - K.x, P.z - K.z) < 80) { W2._pf = (W2._pf || 0) - dt; if (W2._pf <= 0) { W2._pf = 0.18; v.emit({ x: K.x + rr(-0.3, 0.3), y: H(K.x, K.z + 1) + 1.5, z: K.z + 1 + rr(-0.3, 0.3), vx: rr(-0.3, 0.3), vy: rr(1.5, 2.6), vz: rr(-0.3, 0.3), life: 2.2, s0: 0.5, s1: 1.8, c0: 0x6a6460, c1: 0x9a948c, add: false, a0: 0.35, drag: 0.3 }); } } } };
    // hutan lebat lebih bervariasi di sekitar desa
    const trees = W2.scatter(K.x, K.z, 150, 60, function (x, z, y) { return hyp(x - K.x, z - K.z) > 36; }, 4.5);
    W2.instForest(trees.map(function (t) { t.s *= 1.3; return t; }), { round: true, tint: 0xa8d890 });
  };

  /* ================= PULAU KARANG: pintu Amethyst Cave ================= */
  W2.build.reef = function () {
    const E = { x: 62, z: 470 }, g = grp(E.x, E.z - 8); g.position.y = H(E.x, E.z - 14) - 0.8; W2.pos.caveDoor = { x: E.x, z: E.z - 12 };
    const rock = mat(0xffffff, { map: TX.cave, e: 0x120a22 });
    mesh('ico', rock, 9, 7, 6, -7, 3.2, 0, g); mesh('ico', rock, 9, 7.5, 6, 7, 3.4, 0, g); mesh('ico', rock, 12, 4, 6.5, 0, 8.5, 0, g);
    mesh('cyl', mat(0x050310), 3.4, 6, 1, 0, 3, -2.7, g).scale.set(3.4, 3.4, 1.2);
    const rim = mesh('torus', glow(0xb06aff, 0.85), 3.6, 3.6, 3.6, 0, 3.4, -3.4, g); rim.scale.set(3.8, 3.8, 1.5);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI, s = rr(0.7, 1.6); const c = mesh('octa', mat(0xb070ff, { e: 0x5a2a9a }), 0.4 * s, 1.5 * s, 0.4 * s, Math.cos(a) * 4.6 + rr(-0.3, 0.3), 3.2 + Math.sin(a) * 4.3, -3.2, g); c.rotation.z = a - Math.PI / 2 + rr(-0.3, 0.3); }
    col(E.x - 8, E.z - 8, 4.2); col(E.x + 8, E.z - 8, 4.2); col(E.x - 4.8, E.z - 5, 2.2); col(E.x + 4.8, E.z - 5, 2.2);
    reg(g, E.x, E.z - 8, 14, { mult: 1.8 });
    // kristal di sekitar mulut gua
    for (let i = 0; i < 10; i++) { const a = rnd() * TAU, r = rr(6, 18), x = E.x + Math.cos(a) * r, z = E.z - 14 + Math.sin(a) * r; if (H(x, z) < 1.2) continue; const c = grp(x, z); for (let k = 0; k < 3; k++) mesh('octa', mat(0xa86aff, { e: 0x4a2a8a }), 0.35, rr(1, 2.6), 0.35, rr(-0.5, 0.5), 0.9, rr(-0.5, 0.5), c).rotation.z = rr(-0.3, 0.3); reg(c, x, z, 2, { kind: 'deco' }); }
    // dekor pantai: karang, batu, pohon palem
    const palms = W2.scatter(0, 420, 150, 28, function (x, z, y) { return y < 5 && Math.hypot(x - E.x, z - E.z) > 25; }, 6);
    palms.forEach(function (p) { const q = grp(p.x, p.z); mesh('cyl', mat(0xffffff, { map: TX.bark }), 0.22, 4.6 * p.s * 0.8, 0.28, 0, 2.2, 0, q).rotation.z = rr(-0.2, 0.2); for (let k = 0; k < 6; k++) { const l = mesh('box', mat(0x2f9a52, { map: TX.leaf }), 0.5, 0.05, 2.8, Math.cos(k * 1.05) * 0.9, 4.5 * p.s * 0.8, Math.sin(k * 1.05) * 0.9, q); l.rotation.y = -k * 1.05 + Math.PI / 2; l.rotation.x = 0.4; } col(p.x, p.z, 0.4); reg(q, p.x, p.z, 3, { kind: 'veg' }); });
    W2.scatterDeco('reef', 0, 420, 150, 70, 0x3a9a7a, 0xff9ad0, { skip: function (x, z) { return hyp(x - E.x, z - E.z) < 20; } });
  };
})();
