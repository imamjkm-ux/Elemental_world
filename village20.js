/* village20.js - V2.0.0: perluasan Desa Pulau Utama. Rumah pribadi NPC (bram, dago, orin, lyra, myst) + rumah warga tambahan,
   jalan setapak, plaza, lampu jalan, pagar, kebun, papan pengumuman, sumur. Tabrakan mengikuti denah rumah. NPC pulang ke rumah lewat jadwal 'rest' (npcs2.js HOME). */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE; if (!J || !T) return;
  const V = J.Village20 = { built: false, houses: [], homes: {}, stats: {} };
  let seed = 5; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  const rr = function (a, b) { return a + (b - a) * rnd(); };
  const lam = function (c, o) { return new T.MeshLambertMaterial(Object.assign({ color: c, flatShading: true }, o || {})); };
  function prism(w, d, rh) {
    const a = [-w / 2, 0, -d / 2, w / 2, 0, -d / 2, 0, rh, -d / 2, -w / 2, 0, d / 2, w / 2, 0, d / 2, 0, rh, d / 2];
    const i = [0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4, 0, 1, 4, 0, 4, 3];
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.setIndex(i); const n = g.toNonIndexed(); n.computeVertexNormals(); return n;
  }
  const PAL = [
    { wall: 0xe2d3b4, roof: 0xa8452e, beam: 0x5a3a24 }, { wall: 0xcdbfa0, roof: 0x3f6f78, beam: 0x4a3322 }, { wall: 0xe8dcc0, roof: 0x7a4a8a, beam: 0x5a3a24 },
    { wall: 0xbfb4a0, roof: 0x7a5a3a, beam: 0x3e2a1a }, { wall: 0xdad0b8, roof: 0x4f7a42, beam: 0x5a3a24 }
  ];
  function build() {
    const G = J.Game, scene = G.scene, H = G.heightAt; V.built = true; const TX = J.World2 && J.World2.TX;
    const woodM = lam(0x6a4a30, TX && TX.wood ? { map: TX.wood } : {}), stoneM = lam(0x8a8a82, TX && TX.stone ? { map: TX.stone } : {}), doorM = lam(0x4a2f1c), winM = new T.MeshBasicMaterial({ color: 0xd8b868 });
    const ptsFree = function (x, z, r) { if (H(x, z) < 1.5 || H(x, z) > 9) return false; if (G.colliders.some(function (c) { return c.r > 0.9 && Math.hypot(c.x - x, c.z - z) < r + c.r; })) return false; return !(J.World.riverInfo && J.World.riverInfo(x, z)); };
    function boxCols(cx, cz, w, d, ry, r) {
      const c = Math.cos(ry), s = Math.sin(ry), n = [];
      const pts = function (ax, az, bx, bz) { const L = Math.hypot(bx - ax, bz - az), k = Math.max(1, Math.ceil(L / (r * 1.5))); for (let q = 0; q <= k; q++) n.push([ax + (bx - ax) * q / k, az + (bz - az) * q / k]); };
      const hx = w / 2 - 0.3, hz = d / 2 - 0.3, P = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]];
      for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; pts(a[0], a[1], b[0], b[1]); }
      n.forEach(function (p) { G.colliders.push({ x: cx + p[0] * c + p[1] * s, z: cz - p[0] * s + p[1] * c, r: r, v20: true }); });
      V.stats.cols = (V.stats.cols || 0) + n.length;
    }
    /* ry: depan (+z lokal) menghadap (sin ry, cos ry) */
    function house(o) {
      const g = new T.Group(), p = PAL[o.pal % PAL.length], w = o.w, d = o.d, h = o.h, y = H(o.x, o.z) - 0.1; g.position.set(o.x, y, o.z); g.rotation.y = o.ry;
      const add = function (geo, m, x, yy, z, sx, sy, sz, ry) { const q = new T.Mesh(geo, m); q.position.set(x, yy, z); if (sx) q.scale.set(sx, sy, sz); if (ry) q.rotation.y = ry; g.add(q); return q; };
      const box = new T.BoxGeometry(1, 1, 1), wallM = lam(p.wall), roofM = lam(p.roof), beamM = lam(p.beam);
      add(box, stoneM, 0, 0.35, 0, w + 0.5, 0.9, d + 0.5);                                // fondasi batu
      if (o.type === 'round') {
        add(new T.CylinderGeometry(w / 2, w / 2 + 0.2, h, 10), wallM, 0, h / 2 + 0.5, 0);
        add(new T.ConeGeometry(w / 2 + 0.9, h * 0.7, 10), roofM, 0, h + 0.5 + h * 0.35, 0);
        add(new T.SphereGeometry(0.35, 6, 5), new T.MeshBasicMaterial({ color: 0x9a7aff }), 0, h + 0.5 + h * 0.72, 0);
      } else {
        add(box, wallM, 0, h / 2 + 0.5, 0, w, h, d);
        if (o.type === 'tower') { add(box, wallM, 0, h + 0.5 + h * 0.3, 0, w * 0.7, h * 0.6, d * 0.7); add(new T.ConeGeometry(Math.max(w, d) * 0.5, h * 0.8, 4), roofM, 0, h * 1.6 + 0.5 + h * 0.4, 0, 1, 1, 1, Math.PI / 4); }
        else if (o.type === 'hip') add(new T.ConeGeometry(Math.max(w, d) * 0.78, h * 0.65, 4), roofM, 0, h + 0.5 + h * 0.325, 0, 1, 1, d / w, Math.PI / 4);
        else add(prism(w + 1.1, d + 1.0, h * 0.62), roofM, 0, h + 0.5, 0);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box, beamM, sx * w / 2, h / 2 + 0.5, sz * d / 2, 0.28, h, 0.28);       // balok sudut
        add(box, beamM, 0, h + 0.4, d / 2 + 0.01, w, 0.25, 0.3);
        add(box, stoneM, w * 0.28, h + 1.4, -d * 0.2, 0.7, 1.8, 0.7);                       // cerobong
      }
      const fz = (o.type === 'round' ? w / 2 : d / 2) + 0.05;
      add(box, doorM, 0, 1.55, fz, 1.1, 2.1, 0.12); add(box, beamM, 0, 2.7, fz + 0.02, 1.5, 0.22, 0.2);
      for (const sx of [-1, 1]) if (o.type !== 'round') { add(box, winM, sx * w * 0.28, h * 0.62 + 0.5, fz, 0.75, 0.75, 0.1); add(box, woodM, sx * w * 0.28, h * 0.62 + 0.05, fz + 0.1, 0.95, 0.25, 0.3); }
      if (o.awning) { add(box, lam(0xb23a3a), 0, 3.0, fz + 1.0, w * 0.8, 0.12, 2.0, 0); add(box, woodM, w * 0.4, 1.5, fz + 1.9, 0.15, 3, 0.15); add(box, woodM, -w * 0.4, 1.5, fz + 1.9, 0.15, 3, 0.15); add(box, woodM, w * 0.3, 0.45, fz + 1.2, 0.9, 0.9, 0.9); add(box, woodM, w * 0.3 + 1, 0.3, fz + 1.4, 0.7, 0.6, 0.7); }
      g.userData.v20 = o.id; scene.add(g); boxCols(o.x, o.z, o.type === 'round' ? w * 0.9 : w, o.type === 'round' ? w * 0.9 : d, o.ry, 0.9);
      const off = (o.type === 'round' ? w / 2 : d / 2) + 1.8; const door = { x: o.x + Math.sin(o.ry) * off, z: o.z + Math.cos(o.ry) * off };
      V.houses.push({ id: o.id, x: o.x, z: o.z, door: door, type: o.type, w: o.w, d: o.d, h: o.h, ry: o.ry }); if (o.npc) V.homes[o.npc] = door; return door;
    }
    const fac = function (x, z) { return Math.atan2(-x, -z); };
    const defs = [
      { id: 'h_bram', npc: 'bram', x: -34, z: -8, w: 6, d: 6, h: 3.8, type: 'tower', pal: 3 },
      { id: 'h_dago', npc: 'dago', x: -36, z: 10, w: 6.5, d: 6.5, h: 3.2, type: 'gable', pal: 0, awning: true },
      { id: 'h_orin', npc: 'orin', x: 34, z: -16, w: 6, d: 6, h: 3.1, type: 'hip', pal: 1 },
      { id: 'h_lyra', npc: 'lyra', x: 10, z: -34, w: 8, d: 7, h: 3.4, type: 'gable', pal: 2 },
      { id: 'h_myst', npc: 'myst', x: -30, z: -30, w: 5, d: 5, h: 4.2, type: 'round', pal: 2 },
      { id: 'h_x1', x: 40, z: 14, w: 7, d: 5.5, h: 3, type: 'gable', pal: 4 }, { id: 'h_x2', x: -46, z: -24, w: 5.5, d: 5.5, h: 3, type: 'hip', pal: 0 },
      { id: 'h_x3', x: -42, z: 28, w: 6, d: 5, h: 3.2, type: 'gable', pal: 1 }, { id: 'h_x4', x: 28, z: -44, w: 6.5, d: 5.5, h: 3.4, type: 'hip', pal: 3 },
      { id: 'h_x5', x: 46, z: -4, w: 5, d: 5, h: 3, type: 'round', pal: 4 }, { id: 'h_x6', x: -16, z: 40, w: 7, d: 6, h: 3.5, type: 'gable', pal: 2 },
      { id: 'h_x7', x: 20, z: 38, w: 5.5, d: 5.5, h: 3.2, type: 'hip', pal: 0 }
    ];
    const placed = [];
    defs.forEach(function (o) {
      let ok = ptsFree(o.x, o.z, 5), tries = 0; const x0 = o.x, z0 = o.z;
      while (!ok && tries++ < 14 && !o.npc) { o.x = x0 + rr(-9, 9); o.z = z0 + rr(-9, 9); ok = ptsFree(o.x, o.z, 5); }
      if (!ok && !o.npc) return;                                  // rumah dekor dilewati bila tak ada tempat
      o.ry = fac(o.x, o.z); placed.push({ o: o, door: house(o) });
    });
    /* jalan setapak: dari tepi plaza ke tiap pintu (satu InstancedMesh) */
    const tiles = []; placed.forEach(function (q) { const dx = q.door.x, dz = q.door.z, L = Math.hypot(dx, dz), n = Math.floor((L - 14) / 2.3); for (let i = 0; i <= n; i++) { const t = (14 + i * 2.3) / L, x = dx * t + rr(-0.15, 0.15), z = dz * t + rr(-0.15, 0.15); if (ptsFree(x, z, 0.1) || H(x, z) > 1.2) tiles.push([x, z, Math.atan2(dx, dz)]); } });
    for (let a = 0; a < 16; a++) { const an = a / 16 * Math.PI * 2; for (const rad of [9.5]) tiles.push([Math.cos(an) * rad, Math.sin(an) * rad, an + 1.57]); }            // cincin plaza
    const pm = new T.InstancedMesh(new T.BoxGeometry(2.1, 0.12, 2.1), lam(0x9a8a70), tiles.length), dm = new T.Object3D(), cc = new T.Color();
    tiles.forEach(function (t, i) { dm.position.set(t[0], H(t[0], t[1]) + 0.04, t[1]); dm.rotation.set(0, t[2], 0); dm.updateMatrix(); pm.setMatrixAt(i, dm.matrix); cc.setHSL(0.09, 0.15, 0.42 + rnd() * 0.12); pm.setColorAt(i, cc); });
    pm.name = 'VillagePath20'; pm.userData.shadowRole = 'none'; scene.add(pm); V.stats.pathTiles = tiles.length;
    /* lampu jalan: tiang + lentera (tanpa PointLight) di sepanjang jalan */
    const lamps = []; placed.forEach(function (q) { const L = Math.hypot(q.door.x, q.door.z); for (let u = 20; u < L - 3; u += 11) { const t = u / L, nx = -q.door.z / L, nz = q.door.x / L, x = q.door.x * t + nx * 2.2, z = q.door.z * t + nz * 2.2; if (ptsFree(x, z, 0.4)) lamps.push([x, z]); } });
    const lp = new T.InstancedMesh(new T.CylinderGeometry(0.07, 0.1, 2.8, 6), lam(0x2e2a28), lamps.length), ll = new T.InstancedMesh(new T.SphereGeometry(0.28, 8, 6), new T.MeshBasicMaterial({ color: 0xf0b860 }), lamps.length);
    lamps.forEach(function (l, i) { const y = H(l[0], l[1]); dm.rotation.set(0, 0, 0); dm.position.set(l[0], y + 1.4, l[1]); dm.updateMatrix(); lp.setMatrixAt(i, dm.matrix); dm.position.set(l[0], y + 2.95, l[1]); dm.updateMatrix(); ll.setMatrixAt(i, dm.matrix); G.colliders.push({ x: l[0], z: l[1], r: 0.25, v20: true }); });
    lp.name = 'VillageLamps20'; ll.name = 'VillageLamps20L'; lp.userData.shadowRole = ll.userData.shadowRole = 'none'; scene.add(lp); scene.add(ll); V.stats.lamps = lamps.length;
    /* kebun berpagar + planter di samping beberapa rumah */
    const posts = [], plants = []; placed.forEach(function (q, i) {
      if (i % 2) return; const o = q.o, sx = Math.cos(o.ry), sz = -Math.sin(o.ry), cx = o.x + sx * (o.w / 2 + 3.2), cz = o.z + sz * (o.w / 2 + 3.2); const gw = 3.2, gd = 2.6;
      if (!ptsFree(cx, cz, 2)) return;
      for (let k = -2; k <= 2; k++) for (const e of [-1, 1]) { const px = cx + sx * k * gw / 2 * 0.5 * 2 / 2 + (-sz) * 0, pz = cz; /* sisi depan/belakang */ const lx = k * gw / 2, lz = e * gd / 2; posts.push([cx + lx * Math.cos(o.ry) + lz * Math.sin(o.ry), cz - lx * Math.sin(o.ry) + lz * Math.cos(o.ry)]); }
      for (const e of [-1, 1]) { const lx = e * gw, lz = 0; posts.push([cx + lx * Math.cos(o.ry), cz - lx * Math.sin(o.ry)]); }
      for (let k = 0; k < 7; k++) plants.push([cx + rr(-gw * 0.8, gw * 0.8) * Math.cos(o.ry) + rr(-0.8, 0.8) * Math.sin(o.ry), cz - rr(-gw * 0.8, gw * 0.8) * Math.sin(o.ry) + rr(-0.8, 0.8) * Math.cos(o.ry), rnd()]);
    });
    if (posts.length) { const fp = new T.InstancedMesh(new T.BoxGeometry(0.18, 1.0, 0.18), woodM, posts.length); posts.forEach(function (p, i) { dm.rotation.set(0, 0, 0); dm.position.set(p[0], H(p[0], p[1]) + 0.5, p[1]); dm.updateMatrix(); fp.setMatrixAt(i, dm.matrix); G.colliders.push({ x: p[0], z: p[1], r: 0.3, v20: true }); }); fp.name = 'VillageFence20'; fp.userData.shadowRole = 'none'; scene.add(fp); }
    if (plants.length) { const pg = new T.InstancedMesh(new T.IcosahedronGeometry(0.4, 0), lam(0xffffff), plants.length); const cols = [0x4f9a3c, 0xd8a028, 0xc84a5a, 0x7a5ac8, 0x4f9a3c]; plants.forEach(function (p, i) { dm.rotation.set(0, rnd() * 6, 0); dm.scale.set(1, 0.8 + rnd() * 0.6, 1); dm.position.set(p[0], H(p[0], p[1]) + 0.3, p[1]); dm.updateMatrix(); pg.setMatrixAt(i, dm.matrix); cc.setHex(cols[Math.floor(p[2] * cols.length) % cols.length]); pg.setColorAt(i, cc); }); dm.scale.set(1, 1, 1); pg.name = 'VillageGarden20'; pg.userData.shadowRole = 'none'; scene.add(pg); }
    V.stats.fence = posts.length; V.stats.plants = plants.length;
    /* papan pengumuman + sumur kedua */
    [[-12, 22], [14, -22]].forEach(function (b, i) {
      if (!ptsFree(b[0], b[1], 1.5)) return; const g = new T.Group(), y = H(b[0], b[1]); g.position.set(b[0], y, b[1]); g.rotation.y = fac(b[0], b[1]);
      const m1 = new T.Mesh(new T.BoxGeometry(0.15, 2.2, 0.15), woodM); m1.position.set(-0.7, 1.1, 0); g.add(m1); const m2 = m1.clone(); m2.position.x = 0.7; g.add(m2);
      const bd = new T.Mesh(new T.BoxGeometry(1.9, 1.1, 0.1), lam(0x8a6a44)); bd.position.set(0, 1.7, 0); g.add(bd); const pp = new T.Mesh(new T.BoxGeometry(0.5, 0.65, 0.02), lam(0xe8dcc0)); pp.position.set(-0.4, 1.7, 0.07); g.add(pp); const p2 = pp.clone(); p2.position.x = 0.35; g.add(p2);
      g.userData.v20 = 'board' + i; scene.add(g); G.colliders.push({ x: b[0], z: b[1], r: 1.0, v20: true });
    });
    const wx = 30, wz = 26; if (ptsFree(wx, wz, 2)) { const g = new T.Group(); g.position.set(wx, H(wx, wz), wz); const rim = new T.Mesh(new T.CylinderGeometry(1.3, 1.4, 1.0, 10), stoneM); rim.position.y = 0.5; g.add(rim); const wt = new T.Mesh(new T.CircleGeometry(1.0, 10), new T.MeshBasicMaterial({ color: 0x2a6a8a })); wt.rotation.x = -Math.PI / 2; wt.position.y = 0.9; g.add(wt); for (const s of [-1, 1]) { const po = new T.Mesh(new T.BoxGeometry(0.15, 2, 0.15), woodM); po.position.set(s * 1.2, 1.9, 0); g.add(po); } const rf = new T.Mesh(prism(3.2, 1.8, 0.8), lam(0x7a4a30)); rf.position.y = 2.9; g.add(rf); g.userData.v20 = 'well2'; scene.add(g); G.colliders.push({ x: wx, z: wz, r: 1.6, v20: true }); }
    V.stats.houses = V.houses.length;
  }
  if (J.Game && J.Game.register) J.Game.register({ name: 'village20boot', update: function () { if (V.built) return; const R = J.rpg; if (!J.Game.scene || !R || !R.NPCs || !R.NPCs.list.length || !J.World || !J.World.riverInfo) return; try { build(); } catch (e) { console.error('village20', e); V.err = String(e && e.stack || e); } } });
})();
