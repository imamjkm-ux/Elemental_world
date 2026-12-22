/* world21.js - V2.1.0: (1) Patung Pahlawan IMAM di Pulau Karang (dekor, tidak bisa diambil, tanpa quest),
   (2) Rumah Pribadi Pemain di Pulau Utama (bisa dimasuki, kamar + perabot, tidur di kasur memajukan jam dunia). */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE; if (!J || !T) return;
  const W21 = J.World21 = { statue: null, house: null, err: null, err2: null, built: false };
  const lam = function (c, o) { return new T.MeshLambertMaterial(Object.assign({ color: c }, o || {})); };
  const BOX = new T.BoxGeometry(1, 1, 1);
  let seed = 21; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function mk(parent, geo, mat, x, y, z, sx, sy, sz, rx, ry, rz) {
    const m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (sx !== undefined) m.scale.set(sx, sy, sz); if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.userData.shadowRole = 'none'; parent.add(m); return m;
  }
  function glowTex() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(120,255,190,0.9)'); g.addColorStop(0.4, 'rgba(60,220,150,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  }
  function inscriptionTex() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d');
    x.fillStyle = '#8d9288'; x.fillRect(0, 0, 512, 160);
    for (let i = 0; i < 700; i++) { x.fillStyle = 'rgba(' + (60 + rnd() * 60 | 0) + ',' + (70 + rnd() * 60 | 0) + ',' + (60 + rnd() * 50 | 0) + ',0.25)'; x.fillRect(rnd() * 512, rnd() * 160, 2 + rnd() * 5, 2 + rnd() * 5); }
    x.font = '900 118px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = 'rgba(230,235,225,0.65)'; x.fillText('IMAM', 258, 84);
    x.fillStyle = '#23282a'; x.fillText('IMAM', 256, 80);
    x.strokeStyle = 'rgba(20,24,24,0.7)'; x.lineWidth = 3; x.beginPath(); x.moveTo(310, 0); x.lineTo(290, 60); x.lineTo(320, 110); x.lineTo(300, 160); x.stroke();
    for (let i = 0; i < 26; i++) { x.fillStyle = 'rgba(70,120,50,' + (0.35 + rnd() * 0.4) + ')'; x.beginPath(); x.arc(rnd() * 512, 120 + rnd() * 40, 4 + rnd() * 12, 0, 7); x.fill(); }
    const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
  }

  /* ============================== PATUNG IMAM ============================== */
  function buildStatue() {
    const G = J.Game, H = G.heightAt, isl = { x: 0, z: 420 };
    let best = null;
    for (let r = 20; r <= 80 && !best; r += 6) for (let a = 0; a < 24; a++) {
      const an = a / 24 * 6.283 + 0.7, x = isl.x + Math.cos(an) * r, z = isl.z + Math.sin(an) * r, h0 = H(x, z);
      if (h0 < 1.6 || h0 > 6) continue;
      let ok = true, mn = 99, mx = -99;
      for (let k = 0; k < 12; k++) { const q = H(x + Math.cos(k / 12 * 6.283) * 7, z + Math.sin(k / 12 * 6.283) * 7); mn = Math.min(mn, q); mx = Math.max(mx, q); }
      if (mn < 1.0 || mx - mn > 1.6) ok = false;
      if (ok && J.World.riverInfo && J.World.riverInfo(x, z)) ok = false;
      if (ok && G.colliders.some(function (c) { return c.r > 0.8 && Math.hypot(c.x - x, c.z - z) < 8 + c.r; })) ok = false;
      if (ok) best = { x: x, z: z, y: mn };
    }
    if (!best) best = { x: isl.x + 25, z: isl.z + 25, y: Math.max(1.5, H(isl.x + 25, isl.z + 25)) };
    const g = new T.Group(); g.position.set(best.x, best.y, best.z); g.rotation.y = Math.atan2(-66 - best.x, 493 - best.z);   /* menghadap titik tiba pemain */
    const stone = lam(0x8d9288), dark = lam(0x4c5350), moss = lam(0x4f7a3a), moss2 = lam(0x3a6a34), crack = new T.MeshBasicMaterial({ color: 0x1c2022 });
    const sph = new T.IcosahedronGeometry(1, 0), cyl = new T.CylinderGeometry(1, 1, 1, 7);
    mk(g, BOX, dark, 0, 0.25, 0, 5.4, 1.2, 5.4); mk(g, BOX, stone, 0, 1.2, 0, 4.4, 0.7, 4.4); mk(g, BOX, stone, 0, 2.3, 0, 3.0, 1.7, 3.0);
    const plaq = new T.Mesh(new T.PlaneGeometry(2.7, 0.84), new T.MeshLambertMaterial({ map: inscriptionTex() })); plaq.position.set(0, 2.1, 1.52); plaq.name = 'IMAM_plaque'; plaq.userData.shadowRole = 'none'; g.add(plaq);
    mk(g, BOX, dark, 0, 3.2, 0, 3.3, 0.18, 3.3);
    const F = new T.Group(); F.position.set(0, 3.3, 0); g.add(F);
    mk(F, BOX, stone, -0.38, 0.95, 0.25, 0.5, 1.9, 0.55, 0, 0, 0.05); mk(F, BOX, stone, 0.4, 0.95, -0.15, 0.5, 1.9, 0.55, 0, 0, -0.05);
    mk(F, BOX, dark, -0.38, 0.12, 0.45, 0.58, 0.26, 0.9); mk(F, BOX, dark, 0.4, 0.12, 0, 0.58, 0.26, 0.9);
    mk(F, BOX, stone, 0, 2.05, 0, 1.25, 0.5, 0.7); mk(F, BOX, stone, 0, 3.0, 0, 1.45, 1.5, 0.75); mk(F, BOX, dark, 0, 2.38, 0.02, 1.3, 0.18, 0.78);
    mk(F, BOX, stone, 0, 3.7, 0, 1.9, 0.3, 0.8);
    mk(F, sph, stone, 0, 4.2, 0, 0.45, 0.5, 0.45); mk(F, sph, dark, 0, 4.4, -0.08, 0.5, 0.35, 0.5);
    mk(F, BOX, stone, 0, 3.15, -0.5, 1.5, 2.4, 0.12, 0.18, 0, 0); mk(F, BOX, dark, 0.65, 2.0, -0.62, 0.35, 0.8, 0.1, 0.18, 0, 0.3);
    mk(F, BOX, stone, 1.2, 4.35, 0.15, 0.42, 1.7, 0.42, 0, 0, -0.5); mk(F, sph, stone, 1.62, 5.15, 0.25, 0.34, 0.34, 0.34);
    mk(F, BOX, stone, -1.05, 3.3, 0.1, 0.42, 1.4, 0.42, 0, 0, 0.2); mk(F, BOX, dark, -1.28, 2.55, 0.12, 0.34, 0.18, 0.34, 0, 0, 0.2);
    const em = new T.Mesh(new T.OctahedronGeometry(0.55, 0), new T.MeshBasicMaterial({ color: 0x12a85a })); em.scale.set(0.8, 1.25, 0.8); em.position.set(1.62, 5.9, 0.25); em.name = 'IMAM_emerald'; F.add(em);
    for (let k = 0; k < 4; k++) { const a = k * 1.57; mk(F, BOX, stone, 1.62 + Math.cos(a) * 0.3, 5.45, 0.25 + Math.sin(a) * 0.3, 0.13, 0.5, 0.13, Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); }
    const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color: 0x22c878, transparent: true, opacity: 0.3, depthWrite: false, blending: T.AdditiveBlending })); halo.scale.set(3.6, 3.6, 1); halo.position.copy(em.position); F.add(halo);
    mk(F, BOX, dark, -1.2, 0.9, 1.0, 0.12, 1.8, 0.04, 0.05, 0, 0.08); mk(F, BOX, dark, -1.22, 1.86, 1.0, 0.5, 0.1, 0.1);
    [[0.2, 3.3, 0.39, 0.05, 1.1, 0.02, 0, 0, 0.3], [-0.5, 1.2, 0.3, 0.05, 0.9, 0.02, 0, 0, -0.4], [0.7, 4.0, 0.2, 0.04, 0.6, 0.02, 0, 0, 0.7]].forEach(function (c) { mk(F, BOX, crack, c[0], c[1], c[2], c[3], c[4], c[5], c[6], c[7], c[8]); });
    mk(g, BOX, crack, 1.0, 2.5, 1.52, 0.05, 1.2, 0.02, 0, 0, 0.35); mk(g, BOX, crack, -1.1, 1.3, 2.2, 0.05, 0.7, 0.02, 0, 0, -0.5);
    [[-1.4, 3.35, 1.2, 1.1, 0.25, 0.8], [0.6, 3.45, 0.9, 0.8, 0.2, 0.6], [1.9, 1.7, 1.4, 1.0, 0.25, 0.7], [-1.9, 1.6, -0.6, 0.9, 0.3, 1.1], [0, 1.0, 2.35, 1.6, 0.25, 0.5]].forEach(function (m, i) { mk(g, sph, i % 2 ? moss : moss2, m[0], m[1], m[2], m[3], m[4], m[5]); });
    mk(F, sph, moss, -0.55, 3.8, 0.1, 0.5, 0.18, 0.4); mk(F, sph, moss2, 0.5, 1.6, 0.55, 0.22, 0.12, 0.18); mk(F, sph, moss, -0.3, 1.9, -0.55, 0.45, 0.45, 0.2);
    for (let i = 0; i < 6; i++) mk(g, BOX, i % 2 ? stone : dark, (rnd() - 0.5) * 7, 0.15 + rnd() * 0.2, 3 + rnd() * 2.5, 0.4 + rnd() * 0.7, 0.3 + rnd() * 0.4, 0.4 + rnd() * 0.6, rnd(), rnd() * 3, rnd());
    const pil = [];
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.4, r = 10.5, hh = 1.2 + rnd() * 3.2; mk(g, cyl, stone, Math.cos(a) * r, hh / 2 - 0.3, Math.sin(a) * r, 0.55, hh, 0.55, 0, 0, (rnd() - 0.5) * 0.15); mk(g, sph, moss, Math.cos(a) * r, hh - 0.2, Math.sin(a) * r, 0.5, 0.2, 0.5); pil.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const nR = 26, rocks = new T.InstancedMesh(new T.DodecahedronGeometry(1, 0), lam(0xffffff), nR), d = new T.Object3D(), cc = new T.Color(), cols = [0xe8806a, 0xd95f7a, 0x6fc7c0, 0xf0b090, 0x8a6fc7];
    for (let i = 0; i < nR; i++) { const a = rnd() * 6.283, r = 7 + rnd() * 7; d.position.set(Math.cos(a) * r, 0.2 + rnd() * 0.4, Math.sin(a) * r); const s = 0.4 + rnd() * 1.0; d.scale.set(s, s * (0.7 + rnd()), s); d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); d.updateMatrix(); rocks.setMatrixAt(i, d.matrix); cc.setHex(cols[i % cols.length]); rocks.setColorAt(i, cc); }
    rocks.userData.shadowRole = 'none'; g.add(rocks);
    const nB = 24, bush = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), lam(0xffffff), nB), gc = [0x2f6a3a, 0x3f8a4a, 0x56a05a, 0x2a5a48];
    for (let i = 0; i < nB; i++) { const a = rnd() * 6.283, r = 5 + rnd() * 10; d.position.set(Math.cos(a) * r, 0.35, Math.sin(a) * r); const s = 0.5 + rnd() * 0.7; d.scale.set(s, s * 0.8, s); d.rotation.set(0, rnd() * 3, 0); d.updateMatrix(); bush.setMatrixAt(i, d.matrix); cc.setHex(gc[i % 4]); bush.setColorAt(i, cc); }
    bush.userData.shadowRole = 'none'; g.add(bush);
    const NP = 14, pg = new T.BufferGeometry(), pp = new Float32Array(NP * 3), ph = [];
    for (let i = 0; i < NP; i++) ph.push(rnd() * 6.283);
    pg.setAttribute('position', new T.BufferAttribute(pp, 3));
    const pts = new T.Points(pg, new T.PointsMaterial({ color: 0x40d890, map: glowTex(), size: 0.35, transparent: true, opacity: 0.45, depthWrite: false, blending: T.AdditiveBlending })); pts.frustumCulled = false; F.add(pts);
    g.name = 'IMAM_Statue'; G.scene.add(g); g.updateMatrixWorld(true);
    G.colliders.push({ x: best.x, z: best.z, r: 3.0, v21: true });
    pil.forEach(function (p) { const w = new T.Vector3(p[0], 0, p[1]).applyMatrix4(g.matrixWorld); G.colliders.push({ x: w.x, z: w.z, r: 0.6, v21: true }); });
    let t = 0;
    G.register({ name: 'imam21', update: function (dt) {
      const P = J.Story && J.Story.C ? J.Story.C.Player.pos : null; if (!P || Math.hypot(P.x - best.x, P.z - best.z) > 90) return;
      t += dt; const s = 0.5 + 0.5 * Math.sin(t * 1.6); halo.material.opacity = 0.18 + 0.14 * s; halo.scale.setScalar(2.6 + 0.5 * s); em.rotation.y += dt * 0.6;
      for (let i = 0; i < NP; i++) { const u = (t * 0.25 + i / NP) % 1, a = ph[i] + t * 0.4; pp[i * 3] = em.position.x + Math.cos(a) * (0.5 + u * 0.8); pp[i * 3 + 1] = em.position.y - 0.4 + u * 2.2; pp[i * 3 + 2] = em.position.z + Math.sin(a) * (0.5 + u * 0.8); }
      pg.attributes.position.needsUpdate = true;
    } });
    W21.statue = { group: g, x: best.x, z: best.z, y: best.y, emerald: em, plaque: plaq, takeable: false };
  }

  /* ============================== RUMAH PRIBADI ============================== */
  function buildHouse() {
    const G = J.Game, H = G.heightAt, W = 26, D = 20, HW = W / 2, HD = D / 2;
    let site = null;
    const cand = []; for (let r = 62; r <= 130; r += 6) for (let a = 0; a < 36; a++) cand.push([Math.cos(a / 36 * 6.283) * r, Math.sin(a / 36 * 6.283) * r]);
    for (let i = 0; i < cand.length && !site; i++) {
      const x = cand[i][0], z = cand[i][1]; let mn = 99, mx = -99, ok = true;
      for (let u = -1; u <= 1 && ok; u++) for (let v = -1; v <= 1; v++) { const q = H(x + u * HW, z + v * HD); mn = Math.min(mn, q); mx = Math.max(mx, q); if (q < 1.6) ok = false; if (J.World.riverInfo && J.World.riverInfo(x + u * HW, z + v * HD)) ok = false; }
      if (!ok || mx - mn > 1.0) continue;
      if (G.colliders.some(function (c) { return Math.abs(c.x - x) < HW + 5 + c.r && Math.abs(c.z - z) < HD + 5 + c.r && c.r > 0.4; })) continue;
      site = { x: x, z: z, y: mx + 0.12 };
    }
    if (!site) site = { x: -75, z: 75, y: Math.max(2, H(-75, 75)) + 0.1 };
    const ry = Math.atan2(-site.x, -site.z);
    const g = new T.Group(); g.position.set(site.x, site.y, site.z); g.rotation.y = ry; g.name = 'PlayerHouse21';
    const sn = Math.sin(ry), cs = Math.cos(ry);
    const toW = function (lx, lz) { return { x: site.x + lx * cs + lz * sn, z: site.z - lx * sn + lz * cs }; };
    const stone = lam(0x8a8a82), wood = lam(0x6a4a30), wdark = lam(0x4a2f1c), floorM = lam(0xa88458), rugM = lam(0x8a2a34), rug2 = lam(0x2a4a7a), cloth = lam(0xd8d0b8);
    const wallM = new T.MeshLambertMaterial({ color: 0xe0d2b0, transparent: true, opacity: 1 }), wallBeam = lam(0x5a3a24), roofM = lam(0x8a3a28);
    const glowM = new T.MeshBasicMaterial({ color: 0xffd080 }), winM = new T.MeshBasicMaterial({ color: 0xe8c878 });
    const solids = [], sphG = new T.SphereGeometry(1, 8, 6), cylG = new T.CylinderGeometry(1, 1, 1, 10);
    function add(geo, mat, x, y, z, sx, sy, sz, ry2) { return mk(g, geo, mat, x, y, z, sx, sy, sz, 0, ry2 || 0, 0); }
    const solid = function (x, z, r) { solids.push([x, z, r]); };
    function seg(x1, z1, x2, z2, h, th) {
      const L = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(x2 - x1, z2 - z1);
      add(BOX, wallM, (x1 + x2) / 2, h / 2, (z1 + z2) / 2, th, h, L, ang);
      const n = Math.max(1, Math.ceil(L / 0.8)); for (let i = 0; i <= n; i++) solid(x1 + (x2 - x1) * i / n, z1 + (z2 - z1) * i / n, 0.55);
    }
    const WH = 4.4;
    add(BOX, stone, 0, -1.4, 0, W + 1.2, 3, D + 1.2); add(BOX, floorM, 0, 0.02, 0, W, 0.1, D);
    seg(-HW, -HD, HW, -HD, WH, 0.5); seg(-HW, -HD, -HW, HD, WH, 0.5); seg(HW, -HD, HW, HD, WH, 0.5);
    seg(-HW, HD, -1.7, HD, WH, 0.5); seg(1.7, HD, HW, HD, WH, 0.5); add(BOX, wallM, 0, WH - 0.6, HD, 3.4, 1.2, 0.5);
    add(BOX, wallBeam, -1.85, 1.9, HD + 0.05, 0.3, 3.8, 0.4); add(BOX, wallBeam, 1.85, 1.9, HD + 0.05, 0.3, 3.8, 0.4); add(BOX, wallBeam, 0, 3.9, HD + 0.05, 4, 0.3, 0.4);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (c) { add(BOX, wallBeam, c[0] * HW, WH / 2, c[1] * HD, 0.7, WH, 0.7); });
    [-9, 9].forEach(function (x) { add(BOX, winM, x, 2.5, HD + 0.27, 1.6, 1.3, 0.08); add(BOX, wallBeam, x, 3.2, HD + 0.3, 1.9, 0.18, 0.12); add(BOX, wallBeam, x, 1.8, HD + 0.3, 1.9, 0.18, 0.12); });
    [-6, 6].forEach(function (z) { add(BOX, winM, -HW - 0.27, 2.5, z, 0.08, 1.3, 1.6); add(BOX, winM, HW + 0.27, 2.5, z, 0.08, 1.3, 1.6); });
    [-6, 6].forEach(function (x) { seg(x, -HD, x, -6.7, WH, 0.35); seg(x, -3.3, x, 3.3, WH, 0.35); seg(x, 6.7, x, HD, WH, 0.35); });
    seg(-HW, 0, -6, 0, WH, 0.35); seg(6, 0, HW, 0, WH, 0.35);
    const roof = new T.Group(); roof.name = 'roof21'; g.add(roof);
    [-1, 1].forEach(function (s) { mk(roof, BOX, roofM, 0, WH + 1.3, s * 5, W + 2.2, 0.35, 11.2, s * 0.216, 0, 0); });
    mk(roof, BOX, wallM, 0, WH + 1.0, HD - 0.1, W, 2.0, 0.4); mk(roof, BOX, wallM, 0, WH + 1.0, -HD + 0.1, W, 2.0, 0.4);
    mk(roof, BOX, stone, 0, WH + 2.5, -HD + 0.3, 2.6, 6.5, 1.6);
    const doorL = new T.Group(), doorR = new T.Group(); doorL.position.set(-1.65, 0, HD + 0.1); doorR.position.set(1.65, 0, HD + 0.1);
    mk(doorL, BOX, wdark, 0.8, 1.7, 0, 1.6, 3.4, 0.14); mk(doorR, BOX, wdark, -0.8, 1.7, 0, 1.6, 3.4, 0.14); mk(doorL, BOX, glowM, 1.4, 1.7, 0.1, 0.12, 0.12, 0.1); mk(doorR, BOX, glowM, -1.4, 1.7, 0.1, 0.12, 0.12, 0.1);
    g.add(doorL); g.add(doorR);
    add(BOX, stone, 0, 0.0, HD + 1.6, 6, 0.3, 3); add(BOX, stone, 0, -0.1, HD + 3.4, 4.2, 0.3, 1);
    [-3.4, 3.4].forEach(function (x) { add(BOX, wood, x, 1.4, HD + 2.8, 0.2, 2.8, 0.2); add(sphG, glowM, x, 2.95, HD + 2.8, 0.28, 0.28, 0.28); solid(x, HD + 2.8, 0.3); });
    function furn(geo, mat, x, y, z, sx, sy, sz) { return add(geo, mat, x, y, z, sx, sy, sz); }
    /* aula utama */
    furn(BOX, rugM, 0, 0.09, 1, 7, 0.04, 8); furn(BOX, lam(0xd8b050), 0, 0.115, 1, 6.2, 0.02, 7.2);
    furn(BOX, stone, 0, 1.6, -HD + 0.8, 5, 3.2, 1.3); furn(BOX, new T.MeshBasicMaterial({ color: 0x120a06 }), 0, 1.0, -HD + 1.45, 3, 1.9, 0.1); furn(BOX, stone, 0, 3.4, -HD + 0.8, 5.6, 0.35, 1.5);
    const flames = []; for (let i = 0; i < 3; i++) flames.push(furn(new T.ConeGeometry(0.4, 1.2, 6), new T.MeshBasicMaterial({ color: i === 1 ? 0xffd060 : 0xff6a20, transparent: true, opacity: 0.85 }), (i - 1) * 0.7, 0.7, -HD + 1.5, 1, 1, 1)); furn(BOX, wdark, 0, 0.2, -HD + 1.5, 2.4, 0.25, 0.5);
    solid(-2, -HD + 1.2, 0.9); solid(0, -HD + 1.2, 0.9); solid(2, -HD + 1.2, 0.9);
    furn(BOX, wood, 0, 1.0, 2.5, 4.2, 0.18, 1.7); [[-1.9, 1.8], [1.9, 1.8], [-1.9, 3.2], [1.9, 3.2]].forEach(function (p) { furn(BOX, wdark, p[0], 0.5, p[1], 0.2, 1, 0.2); });
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const cx = -1.3 + i * 1.3, cz = 2.5 + s * 1.5; furn(BOX, wdark, cx, 0.55, cz, 0.7, 0.12, 0.7); furn(BOX, wdark, cx, 1.0, cz + s * 0.3, 0.7, 0.9, 0.1); solid(cx, cz, 0.35); }
    solid(-1.4, 2.5, 0.9); solid(0, 2.5, 0.9); solid(1.4, 2.5, 0.9);
    furn(BOX, wood, 4.8, 1.3, 2.2, 0.8, 2.6, 2.2); furn(BOX, wdark, 4.4, 1.3, 2.2, 0.06, 2.4, 1.0); solid(4.8, 1.6, 0.8); solid(4.8, 2.8, 0.8);
    furn(BOX, wood, -4.8, 1.3, 7.5, 0.8, 2.6, 2.4); solid(-4.8, 7.0, 0.8); solid(-4.8, 8.0, 0.8);
    furn(sphG, glowM, 0, 4.0, 1, 0.3, 0.3, 0.3); furn(BOX, wdark, 0, 3.7, 1, 3.2, 0.1, 0.1); furn(BOX, wdark, 0, 3.7, 1, 0.1, 0.1, 3.2); [[-1.6, 1], [1.6, 1], [0, -0.6], [0, 2.6]].forEach(function (p) { furn(sphG, glowM, p[0], 3.55, p[1], 0.14, 0.14, 0.14); });
    /* kamar tidur */
    const BEDX = -10.2, BEDZ = -7.2;
    furn(BOX, wood, BEDX, 0.35, BEDZ, 2.4, 0.5, 3.6); furn(BOX, cloth, BEDX, 0.72, BEDZ + 0.1, 2.2, 0.28, 3.3); furn(BOX, lam(0x2a4a7a), BEDX, 0.9, BEDZ + 0.7, 2.25, 0.12, 2.2); furn(BOX, lam(0xf0ece0), BEDX, 0.98, BEDZ - 1.4, 1.5, 0.2, 0.6); furn(BOX, wdark, BEDX, 1.3, BEDZ - 1.85, 2.5, 1.5, 0.2);
    solid(BEDX - 0.7, BEDZ - 1.2, 0.8); solid(BEDX + 0.7, BEDZ - 1.2, 0.8); solid(BEDX, BEDZ + 1.4, 0.9); solid(BEDX, BEDZ, 0.9);
    furn(BOX, wood, -12.2, 0.5, -3.5, 1.0, 1.0, 1.4); solid(-12.2, -3.5, 0.8); furn(sphG, glowM, -12.2, 1.2, -3.5, 0.15, 0.2, 0.15);
    furn(BOX, wood, -12.2, 1.5, -1.3, 1.0, 3.0, 2.0); solid(-12.2, -1.0, 0.8); solid(-12.2, -1.8, 0.8); furn(BOX, rug2, -9.5, 0.1, -4.0, 3.5, 0.04, 2.4);
    /* gudang */
    [[-12.2, 1.4], [-12.2, 2.6], [-11.0, 1.4], [-9.5, 1.4]].forEach(function (p, i) { furn(BOX, i % 2 ? wood : wdark, p[0], 0.6, p[1], 1.0, 1.2, 1.0); solid(p[0], p[1], 0.65); });
    [[-12.0, 4.5], [-12.0, 5.8], [-11.0, 8.8]].forEach(function (p) { furn(cylG, wood, p[0], 0.8, p[1], 0.55, 1.6, 0.55); solid(p[0], p[1], 0.6); });
    furn(BOX, wood, -9.0, 1.2, 9.5, 4.5, 2.4, 0.7); solid(-10.2, 9.3, 0.7); solid(-8.0, 9.3, 0.7); furn(BOX, wood, -7.0, 0.5, 4.5, 1.6, 1.0, 1.2); solid(-7.0, 4.5, 0.9);
    /* area dekorasi */
    furn(BOX, stone, 9.5, 0.6, -6, 1.6, 1.2, 1.6); solid(9.5, -6, 1.0); const gem = furn(new T.OctahedronGeometry(0.5, 0), new T.MeshBasicMaterial({ color: 0x7aa8ff }), 9.5, 1.9, -6, 1, 1.3, 1);
    furn(BOX, rug2, 9.5, 0.1, -5, 5, 0.04, 6); furn(BOX, lam(0xa03040), 12.7, 2.6, -6, 0.08, 2.2, 1.4); furn(BOX, lam(0x305a8a), 12.7, 2.6, -3, 0.08, 2.2, 1.4); furn(BOX, wood, 9.5, 0.5, -9.2, 3.6, 1.0, 0.8); solid(8.5, -9.2, 0.8); solid(10.5, -9.2, 0.8);
    furn(sphG, glowM, 7, 1.4, -1, 0.17, 0.2, 0.17); furn(BOX, wood, 7, 0.65, -1, 0.3, 1.3, 0.3); solid(7, -1, 0.35);
    /* ruang santai */
    furn(BOX, rugM, 9.5, 0.1, 5, 5, 0.04, 5.5); furn(BOX, lam(0x3a5a6a), 9.5, 0.45, 8.6, 3.6, 0.9, 1.1); furn(BOX, lam(0x3a5a6a), 9.5, 1.0, 9.1, 3.6, 1.0, 0.25); solid(8.2, 8.6, 0.8); solid(9.5, 8.6, 0.8); solid(10.8, 8.6, 0.8);
    furn(BOX, wood, 9.5, 0.4, 5.6, 1.6, 0.8, 1.0); solid(9.5, 5.6, 0.9); furn(BOX, lam(0x3a5a6a), 12.2, 0.5, 5, 1.0, 1.0, 1.0); solid(12.2, 5, 0.65);
    furn(BOX, wood, 12.6, 2.0, 3.5, 0.7, 4.0, 3.2); solid(12.6, 2.6, 0.8); solid(12.6, 3.5, 0.8); solid(12.6, 4.4, 0.8);
    for (let i = 0; i < 10; i++) furn(BOX, lam([0xa03030, 0x3050a0, 0x308050, 0xb09030][i % 4]), 12.2, 0.9 + (i % 5) * 0.65, 2.4 + Math.floor(i / 5) * 2.2 + rnd() * 0.2, 0.3, 0.5, 0.4);
    furn(BOX, wood, 6.9, 1.4, 8.4, 0.6, 2.8, 2.0); solid(6.9, 8.0, 0.7); solid(6.9, 8.8, 0.7);
    [[-12.4, -9.4], [12.4, -9.4], [12.4, 9.4], [-12.4, 9.4], [-5.3, -9.4], [5.3, 9.4]].forEach(function (p) { furn(sphG, glowM, p[0], 3.1, p[1], 0.16, 0.2, 0.16); furn(BOX, wdark, p[0], 3.0, p[1] + (p[1] < 0 ? -0.1 : 0.1), 0.1, 0.4, 0.1); });
    g.traverse(function (o) { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } });
    [doorL, doorR, roof, flames[0], flames[1], flames[2], gem].forEach(function (o) { o.matrixAutoUpdate = true; });
    G.scene.add(g); g.updateMatrixWorld(true);
    solids.forEach(function (s) { const w = toW(s[0], s[1]); G.colliders.push({ x: w.x, z: w.z, r: s[2], v21: true }); });
    const prevH = G.heightAt, floorY = site.y + 0.07;
    const inFoot = function (x, z, m) { const dx = x - site.x, dz = z - site.z, lx = dx * cs - dz * sn, lz = dx * sn + dz * cs; return Math.abs(lx) < HW + m && Math.abs(lz) < HD + m; };
    const wrap = function (x, z) { return inFoot(x, z, 0.2) ? floorY : prevH.call(this, x, z); };
    G.heightAt = wrap; if (J.World) J.World.heightAt = wrap;
    const H21 = W21.house = { group: g, x: site.x, z: site.z, ry: ry, floorY: floorY, inside: false, sleeping: false, bedPos: toW(BEDX, BEDZ), bed: toW(BEDX + 2.4, BEDZ + 0.8), door: toW(0, HD + 1.5), colliders: solids.length, inFoot: inFoot, wallM: wallM, roof: roof, sleeps: 0 };
    const S = J.Story;
    H21.sleep = function () {
      const C = S.C; if (H21.sleeping || C.Stats.dead || C.Arena.active || S.busy()) return;
      H21.sleeping = true; H21.st = 0; H21.slept = false; C.Player.locked = true; S.fade(true);
      if (C.UI && C.UI.toast) C.UI.toast('Kau berbaring di kasur... 💤', 'good');
    };
    if (S && S.addInter) S.addInter({ id: 'house_bed21', x: H21.bedPos.x, z: H21.bedPos.z, r: 3.2, realm: null, label: 'TIDUR', fn: H21.sleep });
    let tt = 0, od = 0, pOrder = null;
    G.register({ name: 'house21', update: function (dt) {
      const C = S && S.C; if (!C) return; const P = C.Player; tt += dt;
      if (!H21.sleeping && Math.hypot(P.pos.x - site.x, P.pos.z - site.z) > 45) { if (H21.inside) { H21.inside = false; roof.visible = true; P.camDistAdd = (P.camDistAdd || 0) + 3; } return; }
      const ins = inFoot(P.pos.x, P.pos.z, -0.3);
      H21.guardT = (H21.guardT || 0) + dt;
      if (H21.guardT > 0.5) {   /* monster biasa tidak boleh berada di dalam rumah (tidak menjebak pemain) */
        H21.guardT = 0; const R = J.rpg;
        if (R && R.Monsters && R.Monsters.list) for (const m of R.Monsters.list) {
          if (m.dead || m.def.boss || m.def.story || !m.pos || !inFoot(m.pos.x, m.pos.z, 1.5)) continue;
          const o = toW((Math.random() - 0.5) * 6, HD + 9 + Math.random() * 3); m.pos.set(o.x, G.heightAt(o.x, o.z), o.z); if (m.group) m.group.position.copy(m.pos); H21.evicted = (H21.evicted || 0) + 1;
        }
      }
      if (ins !== H21.inside) { H21.inside = ins; roof.visible = !ins; wallM.depthWrite = !ins; P.camDistAdd = (P.camDistAdd || 0) + (ins ? -3 : 3); }
      const to = ins ? 0.2 : 1; wallM.opacity += (to - wallM.opacity) * Math.min(1, dt * 5);
      const dd = Math.hypot(P.pos.x - H21.door.x, P.pos.z - H21.door.z) < 5.5 ? 1.45 : 0; od += (dd - od) * Math.min(1, dt * 4); doorL.rotation.y = od; doorR.rotation.y = -od;
      if (ins) { flames.forEach(function (f, i) { f.scale.set(1, 0.8 + 0.35 * Math.sin(tt * 9 + i * 2), 1); }); gem.rotation.y += dt; }
      if (H21.sleeping) {
        H21.st += dt; const M = P.model; if (!M) return; P.locked = true; C.Stats.iframe = 2;
        if (!pOrder) { pOrder = M.rotation.order; M.rotation.order = 'YXZ'; }
        const bp = H21.bedPos, lie = H21.st < 2.6 ? Math.min(1, H21.st / 1.0) : Math.max(0, 1 - (H21.st - 2.6) / 0.8);
        P.pos.x += (bp.x - P.pos.x) * Math.min(1, dt * 4); P.pos.z += (bp.z - P.pos.z) * Math.min(1, dt * 4);
        M.rotation.y = P.heading = ry + Math.PI; M.rotation.x = -1.5708 * lie; M.position.set(P.pos.x, floorY + 0.15 + 0.78 * lie, P.pos.z);
        if (H21.st > 2.6 && !H21.slept) {
          H21.slept = true; H21.sleeps++; const L = J.Living; if (L && L.hour) { let add = (7 - L.hour() + 24) % 24; if (add < 1) add += 24; L.t += add / 24 * 720; }
          C.Stats.hp = C.Stats.maxHp; C.Stats.mp = C.Stats.maxMp; S.fade(false); if (C.UI && C.UI.toast) C.UI.toast('Kau bangun segar di pagi hari. HP & MP pulih.', 'good');
        }
        if (H21.st > 3.5) { M.rotation.order = pOrder; M.rotation.x = 0; pOrder = null; P.pos.set(H21.bed.x, floorY, H21.bed.z); H21.sleeping = false; P.locked = false; }
      }
    } });
    W21.built = true;
  }
  function boot() {
    const G = J.Game, R = J.rpg; if (!G.scene || !R || !R.NPCs || !R.NPCs.list.length || !J.World || !J.World.riverInfo || !J.Story || !J.Story.C) return;
    if (W21.tried) return; W21.tried = true;
    try { buildStatue(); } catch (e) { console.error('statue21', e); W21.err = String(e && e.stack || e); }
    try { buildHouse(); } catch (e) { console.error('house21', e); W21.err2 = String(e && e.stack || e); }
  }
  if (J.Game && J.Game.register) J.Game.register({ name: 'world21boot', update: boot });
})();
