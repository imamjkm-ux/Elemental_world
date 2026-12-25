/* ice23.js - V2.3.0: ICE GOLEM KINGDOM dibangun ulang (satu-satunya sumber; bangunan lama di world2b.js dihapus).
   Tembok es melingkar r=90 + gerbang + 12 menara, desa golem (15 bangunan beragam), alun-alun + air mancur, pasar, Istana (aula utama, ruang singgasana,
   gudang, senjata, jaga, pertemuan, pribadi raja, penjara 5 sel), Colosseum es, tangga kerajaan. Geometri digabung per material; tabrakan mengikuti dinding.
   Koordinat lokal = relatif ke pusat K (sumbu dunia). Idempoten: build() membersihkan hasil sebelumnya. */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, W2 = J && J.World2; if (!W2 || !J.Game) { console.warn('ice23: prasyarat belum siap'); return; }
  const G = J.Game, hyp = Math.hypot, TAU = Math.PI * 2;
  const I = J.Ice23 = { built: false, solids: [], zones: [], doors: {}, tris: 0, meshes: 0, err: null };
  let seed = 2300; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  const rr = function (a, b) { return a + (b - a) * rnd(); };

  /* ---------------- Batch: gabung geometri per material ---------------- */
  const U = { box: new T.BoxGeometry(1, 1, 1).toNonIndexed(), cyl6: new T.CylinderGeometry(1, 1, 1, 6).toNonIndexed(), cyl12: new T.CylinderGeometry(1, 1, 1, 12).toNonIndexed(), cone6: new T.ConeGeometry(1, 1, 6).toNonIndexed(), cone4: new T.ConeGeometry(1, 1, 4).toNonIndexed(), oct: new T.OctahedronGeometry(1, 0).toNonIndexed() };
  const _m = new T.Matrix4(), _r = new T.Matrix4(), _s = new T.Matrix4(), _e = new T.Euler(), _v = new T.Vector3(), _n = new T.Vector3(), _c = new T.Color();
  function Batch() { this.d = {}; }
  Batch.prototype.add = function (g, key, x, y, z, sx, sy, sz, col, rx, ry, rz, ao) {
    const u = U[g], P = u.attributes.position, N = u.attributes.normal, cnt = P.count; let d = this.d[key]; if (!d) d = this.d[key] = { p: [], n: [], u: [], c: [] };
    _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _r.makeRotationFromEuler(_e); _s.makeScale(sx, sy, sz); _m.copy(_r).multiply(_s); _m.setPosition(x, y, z);
    _c.setHex(col == null ? 0xffffff : col); const k = 0.93 + rnd() * 0.14;
    for (let i = 0; i < cnt; i++) {
      _v.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(_m); _n.set(N.getX(i), N.getY(i), N.getZ(i)).transformDirection(_r);
      d.p.push(_v.x, _v.y, _v.z); d.n.push(_n.x, _n.y, _n.z);
      const ax = Math.abs(_n.x), ay = Math.abs(_n.y); d.u.push((ax > 0.55 ? _v.z : _v.x) * 0.16, (ay > 0.55 ? _v.z : _v.y) * 0.16);
      const dk = ao === false ? 1 : Math.min(1, 0.72 + (_v.y - (y - sy * 0.5)) * 0.06 + 0.2); d.c.push(_c.r * k * dk, _c.g * k * dk, _c.b * k * dk);
    }
    I.tris += cnt / 3;
  };
  Batch.prototype.flush = function (root, mats, name) {
    Object.keys(this.d).forEach(function (key) {
      const d = this.d[key], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(d.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(d.n, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(d.u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(d.c, 3));
      g.computeBoundingSphere(); const m = new T.Mesh(g, mats[key]); m.name = name + '_' + key; m.frustumCulled = true; root.add(m); I.meshes++;
    }, this);
  };

  /* ---------------- util tabrakan / zona tinggi ---------------- */
  function col(x, z, r) { const c = { x: x, z: z, r: r, v23: true }; G.colliders.push(c); I.nCols++; return c; }
  function line(x1, z1, x2, z2, r, step) { const L = hyp(x2 - x1, z2 - z1), n = Math.max(1, Math.ceil(L / (step || r * 1.5))); for (let i = 0; i <= n; i++) col(x1 + (x2 - x1) * i / n, z1 + (z2 - z1) * i / n, r); }
  function installH() {
    if (G.heightAt.__w23) return; const h0 = G.heightAt;
    const f = function (x, z) { let y = h0(x, z); const Z = I.zones; for (let i = 0; i < Z.length; i++) { const q = Z[i](x, z); if (q !== null && q > y) y = q; } return y; };
    f.__w23 = true; f.__prev = h0; G.heightAt = f; if (J.World && J.World.heightAt === h0) J.World.heightAt = f;
  }

  I.purge = function () {
    const sc = G.scene; for (let i = sc.children.length - 1; i >= 0; i--) { const o = sc.children[i]; if (o.name === 'IceKingdom23') { sc.remove(o); o.traverse(function (c) { if (c.geometry) c.geometry.dispose(); }); } }
    for (let i = G.colliders.length - 1; i >= 0; i--) if (G.colliders[i].v23) G.colliders.splice(i, 1);
    if (window.JKM.CamBlock) { for (let i = window.JKM.CamBlock.length - 1; i >= 0; i--) if (window.JKM.CamBlock[i].v23) window.JKM.CamBlock.splice(i, 1); }
    for (let i = G.systems.length - 1; i >= 0; i--) if (G.systems[i].name === 'ice23') G.systems.splice(i, 1);
    I.solids.length = 0; I.zones.length = 0; I.doors = {}; I.tris = 0; I.meshes = 0; I.nCols = 0; I.built = false;
  };

  /* ---------------- build ---------------- */
  I.build = function () {
    const K = W2.pos.ice; if (!K) return; seed = 2300; I.purge(); installH();
    const TX = W2.TX, Y0 = G.heightAt(K.x, K.z); I.K = K; I.Y0 = Y0; const FL = Y0 + 3;       // lantai istana = +3 m
    const mats = {
      ice: new T.MeshLambertMaterial({ map: TX.ice, vertexColors: true, emissive: 0x0a2230 }), brick: new T.MeshLambertMaterial({ map: TX.stone || TX.ice, vertexColors: true, emissive: 0x08161f }),
      wood: new T.MeshLambertMaterial({ map: TX.wood, vertexColors: true }), cloth: new T.MeshLambertMaterial({ vertexColors: true }),
      glow: new T.MeshBasicMaterial({ vertexColors: true }), gold: new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x4a3608 }),
      crys: new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a88c8, flatShading: true })
    };
    const root = new T.Group(); root.name = 'IceKingdom23'; root.position.set(K.x, 0, K.z); G.scene.add(root); I.root = root;
    const B = new Batch(), WORLD = function (dx, dz) { return [K.x + dx, K.z + dz]; };
    const bx = function (key, x, y, z, sx, sy, sz, c, ry) { B.add('box', key, x, y, z, sx, sy, sz, c, 0, ry || 0, 0); };
    const cy = function (key, x, y, z, r, h, c, seg) { B.add(seg === 6 ? 'cyl6' : 'cyl12', key, x, y, z, r, h, r, c, 0, 0, 0); };
    const cn = function (key, x, y, z, r, h, c, seg) { B.add(seg === 4 ? 'cone4' : 'cone6', key, x, y, z, r, h, r, c, 0, 0, 0); };
    const WALL = 0xc4e2ee, DARK = 0x7ab0cc, TRIM = 0xe4f6fc, WOOD = 0x6a4a30, GLOWC = 0xbff0ff, GOLD = 0xe6b84a, RED = 0x9a2a30, BLUE = 0x2a4aa8;
    function solid(x0, x1, z0, z1, y0, y1, doCol, r) { I.solids.push({ x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y0: y0, y1: y1 }); }
    /* dinding sejajar sumbu dengan celah pintu: gaps = [[a,b],...] sepanjang sumbu panjang */
    function wall(x1, z1, x2, z2, th, h, yb, key, c, gaps, lintelY) {
      const alongX = Math.abs(z2 - z1) < 1e-6, a1 = alongX ? Math.min(x1, x2) : Math.min(z1, z2), a2 = alongX ? Math.max(x1, x2) : Math.max(z1, z2), fix = alongX ? z1 : x1;
      const segs = []; let cur = a1; (gaps || []).slice().sort(function (p, q) { return p[0] - q[0]; }).forEach(function (g) { if (g[0] > cur) segs.push([cur, g[0]]); cur = g[1]; }); if (cur < a2) segs.push([cur, a2]);
      segs.forEach(function (s) {
        const L = s[1] - s[0], mid = (s[0] + s[1]) / 2;
        if (alongX) { bx(key, mid, yb + h / 2, fix, L, h, th, c); solid(s[0], s[1], fix - th / 2, fix + th / 2, yb, yb + h); line(K.x + s[0], K.z + fix, K.x + s[1], K.z + fix, th / 2 + 0.05, 1.3); }
        else { bx(key, fix, yb + h / 2, mid, th, h, L, c); solid(fix - th / 2, fix + th / 2, s[0], s[1], yb, yb + h); line(K.x + fix, K.z + s[0], K.x + fix, K.z + s[1], th / 2 + 0.05, 1.3); }
      });
      (gaps || []).forEach(function (g) { const L = g[1] - g[0], mid = (g[0] + g[1]) / 2, ly = lintelY || 6.2; if (alongX) bx(key, mid, yb + (h + ly) / 2, fix, L, h - ly, th, c); else bx(key, fix, yb + (h + ly) / 2, mid, th, h - ly, L, c); });
    }
    /* ===================== TEMBOK KERAJAAN + GERBANG + MENARA ===================== */
    const WR = 90, NSEG = 36, WH = 10.5;
    for (let i = 1; i < NSEG; i++) {                       // i=0 dilewati: celah gerbang (timur)
      const a = (i + 0.5) / NSEG * TAU - TAU / NSEG * 0.5 + 0.0, a0 = (i - 0.5) / NSEG * TAU, a1 = (i + 0.5) / NSEG * TAU, am = (a0 + a1) / 2;
      const x0 = Math.cos(a0) * WR, z0 = Math.sin(a0) * WR, x1 = Math.cos(a1) * WR, z1 = Math.sin(a1) * WR, L = hyp(x1 - x0, z1 - z0) + 0.8, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      B.add('box', 'ice', mx, Y0 + WH / 2 - 0.5, mz, L, WH, 4.6, WALL, 0, -am - Math.PI / 2 + Math.PI, 0);
      B.add('box', 'brick', mx, Y0 - 0.2, mz, L + 0.4, 1.6, 5.4, DARK, 0, -am - Math.PI / 2 + Math.PI, 0);
      for (let k = -1; k <= 1; k++) { const t = k * L * 0.3; B.add('box', 'ice', mx + Math.cos(am + Math.PI / 2) * t, Y0 + WH + 0.5, mz + Math.sin(am + Math.PI / 2) * t, 2.2, 1.6, 1.1, TRIM, 0, -am - Math.PI / 2 + Math.PI, 0); }
      for (let k = 0; k < 3; k++) { const t = (k - 1) * L * 0.33 + rr(-1, 1); B.add('cone6', 'crys', mx + Math.cos(am + Math.PI / 2) * t - Math.cos(am) * 2.6, Y0 + WH * 0.55 + rr(0, 2), mz + Math.sin(am + Math.PI / 2) * t - Math.sin(am) * 2.6, 0.7, rr(2.5, 4.5), 0.7, 0xb8ecff, rr(-0.2, 0.2), 0, rr(-0.2, 0.2)); }
      line(K.x + x0, K.z + z0, K.x + x1, K.z + z1, 2.9, 3.0);
    }
    for (let i = 0; i < 12; i++) { const a = i * 3 / NSEG * TAU; if (i === 0) continue; const x = Math.cos(a) * WR, z = Math.sin(a) * WR; cy('ice', x, Y0 + 9, z, 4.2, 20, WALL); cy('brick', x, Y0 + 0.3, z, 4.9, 1.6, DARK); cn('crys', x, Y0 + 22.5, z, 5.0, 7, 0xa8e4ff); cy('glow', x, Y0 + 18, z, 0.4, 0.5, GLOWC, 6); col(K.x + x, K.z + z, 4.6); }
    /* gerbang timur: dua menara besar + pilar + balok lengkung; daun pintu dianimasi */
    const GX = WR, GW = 7.2;
    [-1, 1].forEach(function (s) { const z = s * (GW + 5.6); cy('ice', GX, Y0 + 11.5, z, 5.6, 25, TRIM); cy('brick', GX, Y0 + 0.3, z, 6.4, 1.8, DARK); cn('crys', GX, Y0 + 28.5, z, 6.4, 9, 0xa8e4ff); cy('glow', GX, Y0 + 23, z, 0.55, 0.6, GLOWC, 6); col(K.x + GX, K.z + z, 5.9); col(K.x + GX + 2, K.z + z, 4.4); col(K.x + GX - 2, K.z + z, 4.4);
    });
    bx('ice', GX, Y0 + 14.5, 0, 6.5, 3.2, 2 * (GW + 0.4), TRIM); bx('ice', GX, Y0 + 16.6, 0, 3.4, 1.6, 2 * (GW + 0.4), WALL);
    [-5, -2.5, 0, 2.5, 5].forEach(function (z) { cn('crys', GX, Y0 + 19.6 + (z === 0 ? 1.4 : 0), z, 0.75, z === 0 ? 5.2 : 3.6, 0xb8ecff); });
    solid(GX - 3.2, GX + 3.2, -GW - 0.4, GW + 0.4, Y0 + 13, Y0 + 18);
    [-1, 1].forEach(function (s) { bx('cloth', GX + 3.4, Y0 + 9, s * 4.2, 0.15, 7, 2.6, BLUE); bx('gold', GX + 3.5, Y0 + 12.6, s * 4.2, 0.2, 0.5, 2.8, GOLD); });
    /* daun pintu gerbang (animasi buka) */
    const gateG = [-1, 1].map(function (s) { const g = new T.Group(); g.position.set(GX, Y0, s * GW); const lf = new Batch(); lf.add('box', 'ice', 0, 5.5, -s * 1.8, 1.3, 11, 3.6, DARK, 0, 0, 0); lf.add('box', 'gold', 0, 5.5, -s * 1.8, 1.5, 0.5, 3.8, GOLD, 0, 0, 0); lf.add('box', 'ice', 0, 2.0, -s * 1.8, 1.5, 0.5, 3.8, TRIM, 0, 0, 0); lf.add('box', 'ice', 0, 8.5, -s * 1.8, 1.5, 0.5, 3.8, TRIM, 0, 0, 0); lf.flush(g, mats, 'gateleaf'); root.add(g); return g; });
    const gateCols = []; for (let z = -GW; z <= GW; z += 1.8) gateCols.push(col(K.x + GX, K.z + z, 1.3));
    I.doors.gate = { open: false, k: 0, g: gateG, cols: gateCols, set: function (v) { this.open = !!v; } };
    I.gate = { x: K.x + GX, z: K.z, out: K.x + GX + 12, inn: K.x + GX - 14 };
    /* ===================== JALAN, ALUN-ALUN, AIR MANCUR ===================== */
    const ROAD = 0xb8d0dc, PLAZA = 0xd8ecf4;
    bx('brick', 0, Y0 + 0.04, 6, 36, 0.14, 36, PLAZA, 0, false); cy('brick', 0, Y0 + 0.06, 6, 18, 0.16, PLAZA); cy('ice', 0, Y0 + 0.18, 6, 11.6, 0.2, 0x9ccbe0);
    bx('brick', (GX - 18 + 18) / 2 + 0, Y0 + 0.04, 0, GX - 18, 0.14, 9, ROAD); bx('brick', 0, Y0 + 0.04, -20, 9, 0.14, 40, ROAD);
    for (let i = 0; i < 20; i++) { bx('brick', 24 + i * 3.4, Y0 + 0.14, rr(-0.3, 0.3), 2.8, 0.05, 8.4, i % 2 ? 0xc2d8e4 : 0xaecbd9, rr(-0.05, 0.05)); }
    const fc = { x: 0, z: 6 };    // air mancur: kolam bertingkat + kristal + pancuran
    cy('ice', fc.x, Y0 + 0.6, fc.z, 7.2, 1.2, TRIM); cy('ice', fc.x, Y0 + 1.0, fc.z, 6.4, 0.5, 0x6ab8de); cy('ice', fc.x, Y0 + 1.6, fc.z, 2.2, 2.2, WALL); cy('ice', fc.x, Y0 + 3.2, fc.z, 3.8, 0.4, TRIM); cy('ice', fc.x, Y0 + 3.8, fc.z, 1.0, 1.4, WALL);
    cn('crys', fc.x, Y0 + 6.2, fc.z, 1.4, 5.2, 0xcff4ff); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; cn('crys', fc.x + Math.cos(a) * 2.5, Y0 + 4.4, fc.z + Math.sin(a) * 2.5, 0.4, 2.2, 0xaee4ff, Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5); }
    col(K.x + fc.x, K.z + fc.z, 7.6);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + 0.2, x = Math.cos(a) * 13.6, z = 6 + Math.sin(a) * 13.6; bx('ice', x, Y0 + 0.5, z, 2.8, 0.45, 0.8, WALL, -a + Math.PI / 2); bx('wood', x, Y0 + 0.2, z, 0.5, 0.4, 0.6, WOOD, -a); }
    /* lampu jalan es (tiang + kristal bercahaya) */
    const lamps = []; for (let i = 0; i < 11; i++) lamps.push([24 + i * 6, -6.2], [24 + i * 6, 6.2]); for (let i = 0; i < 5; i++) lamps.push([-6.2, -14 - i * 5], [6.2, -14 - i * 5]);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + 0.4; lamps.push([Math.cos(a) * 19, 6 + Math.sin(a) * 19]); }
    lamps.forEach(function (p) { cy('ice', p[0], Y0 + 2.2, p[1], 0.16, 4.4, DARK, 6); cn('glow', p[0], Y0 + 4.8, p[1], 0.38, 0.9, 0xcff4ff, 6); bx('ice', p[0], Y0 + 4.4, p[1], 0.7, 0.14, 0.7, DARK); col(K.x + p[0], K.z + p[1], 0.3); });
    /* ===================== RUMAH WARGA (beragam, tidak identik) ===================== */
    const houses = [
      { x: 32, z: -22, w: 9, d: 8, h: 6.5, t: 'tower2', ry: 0 }, { x: 52, z: -22, w: 8, d: 7, h: 5.5, t: 'steep', ry: 0 }, { x: 72, z: -22, w: 11, d: 8.5, h: 6, t: 'merchant', ry: 0 },
      { x: 32, z: 24, w: 8, d: 8, h: 5.2, t: 'dome', ry: Math.PI }, { x: 52, z: 22, w: 7, d: 7, h: 5, t: 'chimney', ry: Math.PI }, { x: 74, z: 24, w: 9, d: 8, h: 6, t: 'balcony', ry: Math.PI },
      { x: 52, z: 48, w: 15, d: 10, h: 6.5, t: 'inn', ry: Math.PI }, { x: 30, z: 46, w: 8, d: 8, h: 5.5, t: 'vault', ry: Math.PI }, { x: 5, z: 45, w: 9, d: 8, h: 6, t: 'steep', ry: Math.PI },
      { x: -62, z: -14, w: 8, d: 8, h: 5.5, t: 'chimney', ry: Math.PI / 2 }, { x: -70, z: 8, w: 7, d: 7, h: 4.8, t: 'cottage', ry: Math.PI / 2 }, { x: -64, z: -38, w: 8, d: 8, h: 6.5, t: 'tower2', ry: Math.PI / 2 },
      { x: -30, z: -14, w: 11, d: 8, h: 5.5, t: 'forge', ry: 0 }, { x: 32, z: -12, w: 14, d: 9, h: 6.2, t: 'hall', ry: 0 }, { x: -16, z: 22, w: 5, d: 4, h: 3, t: 'stall', ry: 0.1, col: 0xd05a4a }
    ];
    I.houses = houses; houses.forEach(function (o) { house(o); });
    [[18, 21, 0xe0a030], [-4, 26, 0x4ab08a], [8, 26, 0x9a5ad8], [26, 17, 0x4a8ad0]].forEach(function (s) { house({ x: s[0], z: s[1], w: 4.6, d: 3.6, h: 3, t: 'stall', ry: Math.PI + rr(-0.15, 0.15), col: s[2] }); });
    /* V2.7.0: koordinat P() lokal terhadap pusat K; collider harus dunia (K + lokal). Sebelumnya tanpa K => collider TAK TERLIHAT menumpuk di desa awal, sedangkan rumah es tembus. */
    function colH(x, z, r) { return col(K.x + x, K.z + z, r); }
    function lineH(a, b, c, d, r, s) { return line(K.x + a, K.z + b, K.x + c, K.z + d, r, s); }
    function house(o) {
      const c = Math.cos(o.ry), s = Math.sin(o.ry), P = function (lx, lz) { return [o.x + lx * c + lz * s, o.z - lx * s + lz * c]; }, w = o.w, d = o.d, h = o.h;
      const add = function (g, key, lx, y, lz, sx, sy, sz, cc, rx, ry, rz) { const p = P(lx, lz); B.add(g, key, p[0], y, p[1], sx, sy, sz, cc, rx || 0, (ry || 0) + o.ry, rz || 0); };
      if (o.t === 'stall') { const aw = o.col; add('box', 'wood', 0, Y0 + 0.5, 0, w, 1.0, d * 0.5, WOOD); add('box', 'ice', 0, Y0 + 1.05, 0, w + 0.2, 0.12, d * 0.6, TRIM); [-1, 1].forEach(function (sx) { add('box', 'wood', sx * (w / 2 - 0.15), Y0 + 1.7, -d / 2 + 0.3, 0.14, 3.4, 0.14, WOOD); add('box', 'wood', sx * (w / 2 - 0.15), Y0 + 1.7, d / 2 - 0.3, 0.14, 3.4, 0.14, WOOD); }); add('box', 'cloth', 0, Y0 + 3.3, 0, w + 0.6, 0.12, d + 0.4, aw, 0.14, 0, 0);
        for (let k = 0; k < 5; k++) add('box', 'cloth', -w * 0.4 + k * w * 0.2, Y0 + 1.25, 0.1, 0.32, 0.3, 0.32, [0xffd24a, 0x9fe8ff, 0xd06ad8, 0xff9a5a, 0x8fe08a][k]); const p = P(0, 0); lineH(p[0], p[1], p[0], p[1], 1, 1); colH(p[0], p[1], Math.max(w, d * 0.6) / 2 - 0.2); if (w > 4) { const q = P(w * 0.3, 0), q2 = P(-w * 0.3, 0); colH(q[0], q[1], 1.0); colH(q2[0], q2[1], 1.0); } return; }
      const base = 'ice', wallC = [WALL, 0xd2e8f2, 0xbad8e8][Math.floor(rnd() * 3)], roofC = [0x5a98c8, 0x4a78b8, 0x7ab0d0, 0x3a6aa0][Math.floor(rnd() * 4)];
      add('box', 'brick', 0, Y0 + 0.3, 0, w + 0.8, 1.0, d + 0.8, DARK);
      const wallH = o.t === 'tower2' ? h + 3 : h;
      if (o.t === 'forge' || o.t === 'hall') { add('box', 'ice', 0, Y0 + wallH / 2, -d / 2 + 0.5, w, wallH, 1.0, wallC); add('box', 'ice', -w / 2 + 0.5, Y0 + wallH / 2, 0, 1.0, wallH, d, wallC); add('box', 'ice', w / 2 - 0.5, Y0 + wallH / 2, 0, 1.0, wallH, d, wallC); add('box', 'ice', -w / 2 + 2.2, Y0 + wallH / 2, d / 2 - 0.5, 4.4, wallH, 1.0, wallC); add('box', 'ice', w / 2 - 2.2, Y0 + wallH / 2, d / 2 - 0.5, 4.4, wallH, 1.0, wallC); add('box', 'ice', 0, Y0 + wallH - 0.8, d / 2 - 0.5, w - 8, 1.6, 1.0, wallC); }
      else add('box', 'ice', 0, Y0 + wallH / 2, 0, w, wallH, d, wallC);
      [-1, 0, 1].forEach(function (k) { if (o.t !== 'hall' && o.t !== 'forge') add('box', 'wood', k * (w / 2 - 0.15), Y0 + wallH / 2, d / 2 + 0.05, 0.3, wallH, 0.3, WOOD); });
      if (o.t === 'tower2') { add('box', 'wood', 0, Y0 + 6.3, d / 2 + 0.06, w + 0.2, 0.4, 0.3, WOOD); add('box', 'brick', 0, Y0 + 6.5, 0, w + 1.4, 0.5, d + 1.4, DARK); }
      /* atap berbeda per tipe */
      const ry = Y0 + wallH;
      if (o.t === 'dome') { add('cyl12', 'ice', 0, ry + 0.4, 0, w * 0.62, 0.8, 0, roofC); cn('crys', P(0, 0)[0], ry + w * 0.62, P(0, 0)[1], w * 0.55, w * 0.9, roofC); cn('glow', P(0, 0)[0], ry + w * 1.3, P(0, 0)[1], 0.3, 1.6, 0xcff4ff, 6); }
      else if (o.t === 'vault') { for (let k = 0; k < 7; k++) { const a = k / 6 * Math.PI, yy = ry + Math.sin(a) * w * 0.42, lx = -Math.cos(a) * w * 0.5; add('box', 'ice', lx, yy + 0.3, 0, 1.4, 0.7, d + 1.2, roofC, 0, 0, a - Math.PI / 2 + Math.PI); } }
      else { const steep = o.t === 'steep' || o.t === 'tower2' ? 1.35 : o.t === 'cottage' ? 0.8 : 1.0, rh = (w * 0.5) * steep; for (let k = 0; k < 2; k++) { const sg = k ? 1 : -1; add('box', 'ice', sg * w * 0.26, ry + rh * 0.48, 0, w * 0.62, 0.45, d + 1.6, roofC, 0, 0, -sg * Math.atan2(rh, w * 0.5)); } add('box', 'gold', 0, ry + rh * 0.98, 0, 0.5, 0.35, d + 1.9, GOLD); add('box', 'ice', 0, ry + rh * 0.5, d / 2 + 0.1, w * 0.9, rh, 0.4, wallC); add('box', 'ice', 0, ry + rh * 0.5, -d / 2 - 0.1, w * 0.9, rh, 0.4, wallC); if (o.t !== 'cottage') cn('crys', P(w * 0.3, -d * 0.3)[0], ry + rh + 1.6, P(w * 0.3, -d * 0.3)[1], 0.5, 2.8, 0xb8ecff); }
      if (o.t === 'chimney' || o.t === 'forge' || o.t === 'merchant' || o.t === 'inn') { const p = P(-w * 0.3, -d * 0.25); cy('brick', p[0], ry + 3.2, p[1], 0.75, 6.4, 0x8aa8b8, 6); cy('brick', p[0], ry + 6.5, p[1], 0.95, 0.4, DARK, 6); cn('glow', p[0], ry + 6.9, p[1], 0.4, 0.9, 0x9ae0ff, 6); }
      if (o.t === 'balcony' || o.t === 'merchant' || o.t === 'inn') { add('box', 'wood', 0, Y0 + h * 0.62, d / 2 + 1.0, w * 0.7, 0.3, 2.0, WOOD); for (let k = 0; k < 7; k++) add('box', 'wood', -w * 0.33 + k * w * 0.11, Y0 + h * 0.62 + 0.55, d / 2 + 1.95, 0.12, 1.0, 0.12, WOOD); add('box', 'wood', 0, Y0 + h * 0.62 + 1.1, d / 2 + 1.95, w * 0.7, 0.12, 0.14, WOOD); [-1, 1].forEach(function (sx) { add('box', 'wood', sx * w * 0.33, Y0 + h * 0.31, d / 2 + 1.7, 0.25, h * 0.62, 0.25, WOOD); }); }
      if (o.t === 'merchant') { add('box', 'cloth', 0, Y0 + 3.3, d / 2 + 1.0, w * 0.5, 0.12, 2.2, RED, 0.18, 0, 0); }
      if (o.t === 'inn') { add('box', 'wood', 0, Y0 + 3.8, d / 2 + 0.8, 4.4, 1.3, 0.2, WOOD); add('box', 'gold', 0, Y0 + 3.8, d / 2 + 0.95, 3.8, 0.7, 0.1, GOLD); add('box', 'wood', w * 0.3, Y0 + 2.9, d / 2 + 2.4, 0.15, 5.8, 0.15, WOOD); add('box', 'cloth', w * 0.3 + 0.9, Y0 + 4.6, d / 2 + 2.4, 1.8, 1.4, 0.1, BLUE); }
      if (o.t === 'forge') { const p = P(w * 0.3, d * 0.1); B.add('box', 'glow', p[0], Y0 + 0.9, p[1], 1.6, 0.4, 1.2, 0xff7a30, 0, 0, 0); add('box', 'brick', w * 0.3, Y0 + 0.5, d * 0.1, 2.0, 1.0, 1.6, DARK); add('box', 'brick', -w * 0.2, Y0 + 0.5, 0, 1.0, 1.0, 0.7, 0x5a6a78); }
      if (o.t === 'hall') { for (let k = 0; k < 3; k++) { add('box', 'wood', 0, Y0 + 0.7, -2 + k * 2.4, w * 0.6, 0.18, 0.9, WOOD); } add('box', 'wood', 0, Y0 + 0.35, -1, 0.2, 0.7, 5.2, WOOD); }
      /* pintu & jendela */
      const dw = o.t === 'hall' || o.t === 'forge' ? 3.2 : 1.7; add('box', 'wood', 0, Y0 + 1.5, d / 2 + 0.16, dw, 3.0, 0.2, 0x4a2f1c); add('box', 'gold', dw * 0.3, Y0 + 1.5, d / 2 + 0.3, 0.14, 0.14, 0.1, GOLD); add('box', 'ice', 0, Y0 + 3.2, d / 2 + 0.2, dw + 0.8, 0.4, 0.3, TRIM);
      [-1, 1].forEach(function (sx) { const wx = sx * w * 0.34; for (let fl = 0; fl < (o.t === 'tower2' ? 2 : 1); fl++) { add('box', 'glow', wx, Y0 + 3.4 + fl * 3.2, d / 2 + 0.12, 1.1, 1.3, 0.12, 0xffe2a0); add('box', 'wood', wx, Y0 + 3.4 + fl * 3.2, d / 2 + 0.18, 1.3, 0.12, 0.14, WOOD); add('box', 'wood', wx, Y0 + 3.4 + fl * 3.2, d / 2 + 0.18, 0.12, 1.5, 0.14, WOOD); } add('box', 'glow', sx * w * 0.5 - 0.0, Y0 + 3.4, 0.0, 0.12, 1.2, 1.0, 0xffe2a0); });
      /* tabrakan: keliling denah (celah pintu bagi bangunan terbuka: hall/forge) */
      const hx = w / 2 - 0.2, hz = d / 2 - 0.2, pts = [[-hx, -hz, hx, -hz], [hx, -hz, hx, hz], [hx, hz, -hx, hz], [-hx, hz, -hx, -hz]];
      pts.forEach(function (e, ei) { const a = P(e[0], e[1]), b = P(e[2], e[3]); if ((o.t === 'forge' || o.t === 'hall') && ei === 2) { const a1 = P(-hx, hz), a2 = P(-1.8, hz), b1 = P(1.8, hz), b2 = P(hx, hz); lineH(a1[0], a1[1], a2[0], a2[1], 0.9, 1.2); lineH(b1[0], b1[1], b2[0], b2[1], 0.9, 1.2); } else lineH(a[0], a[1], b[0], b[1], 0.9, 1.3); });
      const pc = P(0, 0); I.solids.push({ x0: pc[0] - w / 2, x1: pc[0] + w / 2, z0: pc[1] - d / 2, z1: pc[1] + d / 2, y0: Y0, y1: Y0 + h + 4, house: true });
      if (o.t === 'forge' || o.t === 'hall') { for (let k = 0; k < 3; k++) { const q = P(-w * 0.2 + k * w * 0.2, -d * 0.15); colH(q[0], q[1], 0.9); } }
    }
    /* ===================== ISTANA ===================== */
    const CZ0 = -34, CZ1 = -92;       // depan & belakang istana (z lokal, utara negatif)
    /* tangga kerajaan: 12 anak tangga (x -10..10, z -22..-34) */
    const ST = { x0: -10, x1: 10, zA: -22, zB: -34, n: 12 };
    I.zones.push(function (lx, lz) { lx -= K.x; lz -= K.z; if (lx < ST.x0 || lx > ST.x1 || lz > ST.zA || lz < ST.zB) return null; const k = Math.min(ST.n, Math.max(0, Math.ceil((ST.zA - lz) / ((ST.zA - ST.zB) / ST.n)))); return Y0 + 0.25 * k; });
    for (let k = 0; k < ST.n; k++) bx('brick', 0, Y0 + 0.125 * (k + 1), ST.zA - (k + 0.5), 20, 0.25 * (k + 1), 1.0, k % 2 ? 0xd8ecf4 : 0xc4dce8, 0, false);
    [-1, 1].forEach(function (s) { bx('ice', s * 10.7, Y0 + 1.6, -28, 1.4, 3.2, 13, WALL); line(K.x + s * 10.7, K.z - 34, K.x + s * 10.7, K.z - 22, 0.9, 1.0); for (let k = 0; k < 3; k++) { cy('ice', s * 10.7, Y0 + 3.6 + 0, -24 - k * 4.4, 0.55, 0.5, TRIM); cn('glow', s * 10.7, Y0 + 4.6, -24 - k * 4.4, 0.35, 1.0, 0xcff4ff, 6); } });
    /* plinth + lantai */
    bx('brick', 0, Y0 + 1.4, -63, 96, 3.0, 62, 0xb8d4e2, 0, false); bx('ice', 0, FL - 0.02, -63, 92, 0.1, 58, 0xdaeef6, 0, false);
    I.zones.push(function (lx, lz) { lx -= K.x; lz -= K.z; if (lx > -46 && lx < 46 && lz > -92 && lz < -34.2) return FL; return null; });
    /* tinggi per sayap */
    const HH = 16, WH2 = 10.5, TH = 1.6;
    /* dinding luar */
    wall(-46, -34, -10, -34, 2.0, HH, FL, 'ice', WALL); wall(10, -34, 46, -34, 2.0, HH, FL, 'ice', WALL);       // fasad depan, bukaan tangga x -10..10
    bx('ice', 0, FL + HH - 2.2, -34, 20.4, 4.4, 2.0, TRIM); bx('ice', 0, FL + HH + 1.0, -34, 22, 1.2, 2.4, WALL); cn('crys', 0, FL + HH + 5.5, -34, 4.2, 8, 0xc8f0ff); solid(-10, 10, -35, -33, FL + 11.8, FL + HH);
    wall(-46, -92, 46, -92, 2.0, HH, FL, 'ice', WALL); wall(-46, -92, -46, -34, 2.0, HH, FL, 'ice', WALL); wall(46, -92, 46, -34, 2.0, HH, FL, 'ice', WALL);
    /* aula utama (depan) & ruang singgasana: x -18..18 */
    wall(-18, -54, 18, -54, 1.6, HH, FL, 'ice', WALL, [[-4.5, 4.5]], 8.5);                         // pembatas aula utama / singgasana (bukaan lebar 9)
    wall(-18, -36, -18, -54, 1.6, HH, FL, 'ice', WALL, [[-46, -42]], 6.4); wall(18, -36, 18, -54, 1.6, HH, FL, 'ice', WALL, [[-46, -42]], 6.4);
    wall(-18, -54, -18, -78, 1.6, HH, FL, 'ice', WALL); wall(18, -54, 18, -78, 1.6, HH, FL, 'ice', WALL);
    wall(-18, -78, 18, -78, 1.6, HH, FL, 'ice', WALL, [[-17, -11], [11, 17]], 6.6);                   // dinding belakang singgasana: 2 pintu ke penjara
    /* sayap barat: jaga (z -52..-36), gudang senjata (-66..-52), gudang kerajaan (-78..-66) ; sayap timur: pertemuan (-52..-36), pribadi raja (-78..-52) */
    wall(-46, -52, -18, -52, 1.4, WH2, FL, 'ice', WALL, [[-26, -21]]); wall(-46, -66, -18, -66, 1.4, WH2, FL, 'ice', WALL, [[-26, -21]]);
    wall(18, -52, 46, -52, 1.4, WH2, FL, 'ice', WALL, [[22, 27]]);
    /* pintu dari aula utama ke sayap (lorong): bukaan di dinding x=±18 */
    // (dinding x=±18 z -36..-54 dibuat utuh di atas; bukaan sayap melalui lorong pintu pada z -45..-44 diganti bukaan 4 m)
    /* pintu sayap: potong dinding x=±18 (aula utama) dengan bukaan 4m di z -46..-42 -> dibangun sebagai lintel + collider terpisah */
    /* atap */
    bx('ice', 0, FL + HH + 0.5, -63, 94, 1.0, 60, 0xa8d0e4); bx('ice', 0, FL + HH + 1.3, -63, 90, 0.6, 56, TRIM);
    for (let k = 0; k < 12; k++) { cn('crys', -42 + k * 7.6, FL + HH + 3.6, -34, 0.9, 5.0, 0xc8f0ff); cn('crys', -42 + k * 7.6, FL + HH + 3.6, -92, 0.9, 5.0, 0xc8f0ff); }
    [[-46, -34], [46, -34], [-46, -92], [46, -92]].forEach(function (t) { cy('ice', t[0], FL + 14, t[1], 5.2, 30, WALL); cy('brick', t[0], FL + 0.4, t[1], 6.0, 1.8, DARK); cn('crys', t[0], FL + 34, t[1], 6.2, 11, 0xa8e4ff); cy('glow', t[0], FL + 28, t[1], 0.5, 0.6, GLOWC, 6); col(K.x + t[0], K.z + t[1], 5.8); col(K.x + t[0] + (t[0] < 0 ? 2 : -2), K.z + t[1] + (t[1] < -60 ? 2 : -2), 4.2); });
    cn('crys', 0, FL + HH + 14, -66, 7.5, 24, 0xd6f6ff); cn('crys', -12, FL + HH + 8, -60, 3.5, 12, 0xbfecff); cn('crys', 12, FL + HH + 8, -60, 3.5, 12, 0xbfecff); cy('glow', 0, FL + HH + 24.6, -66, 0.6, 0.7, GLOWC, 6);
    /* sejumlah sisi: pilar es raksasa di aula utama & singgasana */
    [-12, 12].forEach(function (x) { for (let k = 0; k < 2; k++) { const z = -41 - k * 6.2; cy('ice', x, FL + HH / 2, z, 1.2, HH, TRIM); cy('brick', x, FL + 0.6, z, 1.7, 1.2, DARK); cy('brick', x, FL + HH - 0.4, z, 1.7, 0.8, DARK); col(K.x + x, K.z + z, 1.5); }
      for (let k = 0; k < 3; k++) { const z = -58 - k * 8; cy('ice', x, FL + HH / 2, z, 1.2, HH, TRIM); cy('brick', x, FL + 0.6, z, 1.7, 1.2, DARK); cy('brick', x, FL + HH - 0.4, z, 1.7, 0.8, DARK); col(K.x + x, K.z + z, 1.5); } });
    /* karpet, singgasana, braziers */
    bx('cloth', 0, FL + 0.07, -50, 6, 0.06, 32, BLUE, 0, false); bx('cloth', 0, FL + 0.07, -70, 6, 0.06, 14, BLUE, 0, false); bx('gold', 0, FL + 0.1, -50, 6.4, 0.03, 0.4, GOLD, 0, false); bx('gold', 0, FL + 0.1, -62, 6.4, 0.03, 0.4, GOLD, 0, false);
    const TZ = -74.4; bx('brick', 0, FL + 0.45, TZ, 15, 0.9, 7, 0xd4e8f2); bx('brick', 0, FL + 1.1, TZ - 0.3, 11, 0.5, 5.6, 0xc4dce8); I.throne = { x: K.x, z: K.z + TZ - 0.4, y: FL + 1.35 };
    bx('ice', 0, FL + 2.0, TZ - 0.6, 4.4, 1.2, 3.0, 0x8fd0ec); bx('ice', 0, FL + 6.0, TZ - 2.0, 5.0, 9.0, 0.9, 0x8fd0ec); [-1, 1].forEach(function (s) { bx('ice', s * 2.6, FL + 2.6, TZ - 0.6, 0.8, 2.4, 3.0, 0xa8dcf2); cn('crys', s * 2.9, FL + 10.6, TZ - 2.0, 0.6, 3.4, 0xcff4ff); }); [-1.9, 0, 1.9].forEach(function (x, i) { cn('crys', x, FL + 11 + (i === 1 ? 1.5 : 0), TZ - 2.0, 0.55, i === 1 ? 4.6 : 3.2, 0xdff8ff); });
    bx('gold', 0, FL + 2.7, TZ - 0.6, 4.6, 0.25, 3.2, GOLD); cn('glow', 0, FL + 9.8, TZ - 1.5, 0.7, 1.6, 0xcff4ff, 6);
    col(K.x, K.z + TZ - 1.8, 2.8); col(K.x - 2.7, K.z + TZ - 0.6, 1.2); col(K.x + 2.7, K.z + TZ - 0.6, 1.2);
    [[-8, -49], [8, -49], [-8, -66], [8, -66], [-14, -76], [14, -76]].forEach(function (p) { cy('brick', p[0], FL + 0.7, p[1], 0.8, 1.4, DARK, 6); cy('glow', p[0], FL + 1.55, p[1], 0.62, 0.3, 0x7ad8ff, 6); cn('glow', p[0], FL + 2.4, p[1], 0.45, 1.3, 0x9ae6ff, 6); col(K.x + p[0], K.z + p[1], 0.9); });
    [-14, 14].forEach(function (x) { for (let k = 0; k < 4; k++) { bx('cloth', x * 1.2 * 0 + x, FL + 8, -40 - k * 9 - (k > 1 ? 2 : 0), 0.15, 6, 2.2, k % 2 ? BLUE : RED); } });
    /* ruang-ruang sayap: perabot */
    const FURN = function (key, x, z, sx, sy, sz, c, r) { bx(key, x, FL + sy / 2, z, sx, sy, sz, c); if (r) col(K.x + x, K.z + z, r); };
    // jaga
    FURN('wood', -32, -44, 6, 0.9, 2, WOOD, 1.8); [-1, 1].forEach(function (s) { FURN('wood', -32, -44 + s * 2.2, 5.4, 0.5, 0.7, 0x5a3a24, 0); }); FURN('wood', -42, -38, 3, 1.2, 1.4, 0x6a4a30, 1.2); FURN('wood', -42, -50, 3, 1.2, 1.4, 0x6a4a30, 1.2); bx('glow', -44.8, FL + 3, -44, 0.2, 1.2, 2, 0xffe2a0);
    // gudang senjata
    for (let k = 0; k < 4; k++) { FURN('wood', -44 + 0.0, -54.5 - k * 2.9, 0.9, 2.2, 2.2, WOOD, 1.0); for (let q = 0; q < 4; q++) { cy('gold', -44, FL + 1.8, -53.8 - k * 2.9 - q * 0.5 + 0, 0.06, 2.8, 0xc8d4dc, 6); } }
    FURN('wood', -30, -59, 4, 1.1, 1.0, WOOD, 1.0); FURN('wood', -24, -64, 1.2, 1.2, 1.2, 0x7a5a3a, 0.8); [-1, 1].forEach(function (s) { bx('gold', -33 + s * 2, FL + 2.4, -52.8, 1.0, 1.6, 0.2, 0xb0c4d0); bx('gold', -33 + s * 3, FL + 4.8, -65.2, 1.4, 1.4, 0.2, 0xc8a040); });
    // gudang kerajaan
    for (let k = 0; k < 5; k++) { FURN('wood', -42 + (k % 3) * 3.6, -68 - Math.floor(k / 3) * 3.6, 2.2, 2.0, 2.2, k % 2 ? 0x7a5a3a : 0x8a6a44, 1.4); } for (let k = 0; k < 4; k++) { cy('wood', -26 + k * 1.8, FL + 0.9, -76, 0.8, 1.8, 0x6a4a30, 6); col(K.x - 26 + k * 1.8, K.z - 76, 0.9); } FURN('gold', -34, -76.4, 3.0, 1.2, 1.4, GOLD, 1.2);
    // ruang pertemuan
    FURN('wood', 32, -44, 14, 1.0, 3.6, 0x6a4a30, 0); col(K.x + 27, K.z - 44, 1.6); col(K.x + 32, K.z - 44, 1.6); col(K.x + 37, K.z - 44, 1.6); for (let k = 0; k < 5; k++) { [-1, 1].forEach(function (s) { FURN('wood', 27 + k * 2.6, -44 + s * 2.8, 0.9, 0.9, 0.9, 0x5a3a24, 0); }); } bx('cloth', 32, FL + 5.5, -51.2, 9, 5, 0.12, 0x5a88b8); bx('gold', 32, FL + 8.2, -51.2, 9.6, 0.3, 0.2, GOLD);
    // pribadi raja
    FURN('wood', 40, -72, 6.6, 1.4, 5, 0x5a3a24, 2.6); bx('cloth', 40, FL + 1.7, -72, 6.2, 0.5, 4.6, BLUE); bx('ice', 40, FL + 3.4, -74.4, 6.8, 3.4, 0.4, 0xa8dcf2); [-1, 1].forEach(function (s) { bx('wood', 40 + s * 3.2, FL + 2.2, -69.6, 0.3, 4.4, 0.3, WOOD); }); bx('cloth', 40, FL + 4.4, -72, 6.8, 0.2, 5.2, 0xa8c8ec);
    FURN('wood', 26, -58, 4.4, 2.6, 1.4, 0x5a3a24, 1.4); FURN('wood', 28, -74, 4.0, 1.0, 2.0, WOOD, 1.2); bx('cloth', 33, FL + 0.08, -64, 7, 0.06, 8, 0x8a3a58, 0, false); bx('glow', 45.2, FL + 3, -60, 0.2, 1.8, 3, 0x9ae0ff); [-1, 1].forEach(function (s) { cy('brick', 33, FL + 0.7, -57 + s * 14, 0.6, 1.4, DARK, 6); cn('glow', 33, FL + 2.0, -57 + s * 14, 0.4, 1.2, 0x9ae6ff, 6); });
    /* ===== PENJARA: koridor z -92..-78, x -17..17; 5 sel di dinding belakang ===== */
    I.cells = [];
    wall(-18, -92, -18, -78, 1.6, HH, FL, 'ice', WALL); wall(18, -92, 18, -78, 1.6, HH, FL, 'ice', WALL);
    bx('brick', 0, FL + 0.06, -85, 34, 0.1, 14, 0x6a8296, 0, false);
    for (let k = 0; k < 5; k++) { const cx = -14 + k * 7, cz = -89.5;       // sel kecil 5 x 5 menghadap utara-selatan
      bx('ice', cx + 3.5, FL + 4, cz - 0.0, 0.5, 8, 5, DARK); line(K.x + cx + 3.5, K.z + cz - 2.5, K.x + cx + 3.5, K.z + cz + 2.5, 0.45, 1.0);
      for (let q = 0; q < 6; q++) { const bz = cz + 2.5, bxp = cx - 3 + q * 1.2; cy('gold', bxp, FL + 3.4, bz, 0.07, 6.8, 0x6a7a86, 6); } bx('gold', cx, FL + 6.8, cz + 2.5, 6.4, 0.2, 0.2, 0x6a7a86); bx('gold', cx, FL + 0.2, cz + 2.5, 6.4, 0.2, 0.2, 0x6a7a86);
      bx('wood', cx, FL + 0.4, cz - 1.4, 2.4, 0.4, 1.0, 0x6a4a30); bx('cloth', cx, FL + 0.66, cz - 1.4, 2.2, 0.14, 0.9, 0x8a8a9a); bx('glow', cx - 2.7, FL + 5, cz - 2.2, 0.12, 0.5, 1.4, 0x9ac8e8);
      I.cells.push({ x: K.x + cx, z: K.z + cz + 0.4, bar: [K.x + cx, K.z + cz + 2.5] });
    }
    for (let k = 0; k < 4; k++) { bx('ice', -10.5 + k * 7, FL + 4, -89.5, 0.5, 8, 5, DARK); line(K.x - 10.5 + k * 7, K.z - 92, K.x - 10.5 + k * 7, K.z - 87, 0.45, 1.0); }
    // sel pemain = sel 3 (tengah): pintu bar bergerak
    const cellDoor = new T.Group(); const cb = new Batch(); const c3 = I.cells[2]; for (let q = 0; q < 6; q++) cb.add('cyl6', 'gold', -2.5 + q * 1.0, 3.4, 0, 0.09, 6.8, 0.09, 0x8a9aa6, 0, 0, 0); cb.add('box', 'gold', 0, 6.8, 0, 6.0, 0.2, 0.2, 0x8a9aa6, 0, 0, 0); cb.add('box', 'gold', 0, 0.2, 0, 6.0, 0.2, 0.2, 0x8a9aa6, 0, 0, 0); cb.flush(cellDoor, mats, 'celldoor'); cellDoor.position.set(c3.bar[0] - 3, FL, c3.bar[1] - K.z + K.z); root.add(cellDoor); cellDoor.position.set(-14 + 2 * 7 - 3 + 0, FL, -87);
    // sel lain: pintu bar statis (5 sel; sel tengah memakai pintu bergerak). Tutup 4 sel lain dengan bar & collider garis penuh
    const cellCols = []; for (let k = 0; k < 5; k++) { const cx = -14 + k * 7; for (let q = -3; q <= 3; q += 1.0) { const c = col(K.x + cx + q, K.z - 87, 0.55); if (k === 2) cellCols.push(c); } }
    I.doors.cell = { open: false, k: 0, g: cellDoor, cols: cellCols, set: function (v) { this.open = !!v; } };
    // dinding sisi antara sel (bagian depan): sudah dari line; koridor tengah z -78..-86 terbuka
    I.cell = { x: K.x - 14 + 14, z: K.z - 89.5 + 0.2, y: FL, doorZ: K.z - 87, out: { x: K.x, z: K.z - 82 } };
    /* ===================== COLOSSEUM ES ===================== */
    const AC = { x: -44, z: 36 }, RI = 14.5, RO = 27; I.arena = { x: K.x + AC.x, z: K.z + AC.z, rIn: RI, rOut: RO, y: Y0 };
    cy('brick', AC.x, Y0 + 0.05, AC.z, RI, 0.1, 0xd6e8f0); cy('ice', AC.x, Y0 + 0.12, AC.z, 4.2, 0.1, 0x8cc4de); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; bx('brick', AC.x + Math.cos(a) * 9, Y0 + 0.1, AC.z + Math.sin(a) * 9, 0.4, 0.06, 7.5, 0x9cc4d8, 0, -a + Math.PI / 2 * 0); }
    const NT = 64; for (let t = 0; t < 5; t++) { const r0 = RI + t * 2.4, hh = 3.2 + t * 1.9;      // tribun berundak
      for (let i = 0; i < NT; i++) { const a = i / NT * TAU, ang = a; if ((Math.abs(Math.cos(ang)) > 0.92 && t < 5) && (Math.abs(Math.sin(ang)) < 0.17)) continue; B.add('box', t % 2 ? 'ice' : 'brick', AC.x + Math.cos(a) * (r0 + 1.2), Y0 + hh / 2, AC.z + Math.sin(a) * (r0 + 1.2), 2.6, hh, 2 * Math.PI * (r0 + 1.2) / NT + 0.35, t % 2 ? 0xc8e2ee : 0xa8c8d8, 0, -a, 0); } }
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; if (Math.abs(Math.cos(a)) > 0.93 && Math.abs(Math.sin(a)) < 0.2) continue; const r = RO + 0.6;         // fasad luar: pilar + lengkung roma
      B.add('box', 'ice', AC.x + Math.cos(a) * r, Y0 + 7.5, AC.z + Math.sin(a) * r, 1.8, 15, 2.0, TRIM, 0, -a, 0); const a2 = a + TAU / 80; B.add('box', 'ice', AC.x + Math.cos(a2) * r, Y0 + 12.8, AC.z + Math.sin(a2) * r, 0.5, 4.4, 5.0, WALL, 0, -a2, 0); B.add('box', 'ice', AC.x + Math.cos(a2) * (r + 0.1), Y0 + 15.4, AC.z + Math.sin(a2) * (r + 0.1), 0.7, 1.4, 5.6, TRIM, 0, -a2, 0); if (i % 4 === 0) B.add('cone6', 'crys', AC.x + Math.cos(a) * r, Y0 + 17.8, AC.z + Math.sin(a) * r, 0.8, 4, 0.8, 0xb8ecff, 0, 0, 0); }
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, am = a + TAU / 48; if (Math.abs(Math.cos(am)) > 0.9 && Math.abs(Math.sin(am)) < 0.3) continue; line(K.x + AC.x + Math.cos(a) * RI, K.z + AC.z + Math.sin(a) * RI, K.x + AC.x + Math.cos(a + TAU / 24) * RI, K.z + AC.z + Math.sin(a + TAU / 24) * RI, 1.2, 1.6); }
    for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; if (Math.abs(Math.cos(a)) > 0.9 && Math.abs(Math.sin(a)) < 0.2) continue; col(K.x + AC.x + Math.cos(a) * (RO + 0.6), K.z + AC.z + Math.sin(a) * (RO + 0.6), 1.7); }
    [-1, 1].forEach(function (sg) { const gx = AC.x + sg * (RI + RO) / 2; for (const z of [-3.6, 3.6]) { bx('ice', gx, Y0 + 3.6, AC.z + z, RO - RI, 7.2, 0.9, WALL); line(K.x + gx - (RO - RI) / 2, K.z + AC.z + z, K.x + gx + (RO - RI) / 2, K.z + AC.z + z, 0.6, 1.2); } bx('ice', gx, Y0 + 7.6, AC.z, RO - RI, 0.8, 8.2, TRIM); bx('brick', AC.x + sg * (RO + 1.8), Y0 + 0.4, AC.z, 2, 0.8, 9, 0xc4dce8); });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.52; cy('ice', AC.x + Math.cos(a) * 12, Y0 + 3.0, AC.z + Math.sin(a) * 12, 0.9, 6, TRIM, 6); cn('glow', AC.x + Math.cos(a) * 12, Y0 + 6.6, AC.z + Math.sin(a) * 12, 0.7, 1.6, 0x9ae6ff, 6); col(K.x + AC.x + Math.cos(a) * 12, K.z + AC.z + Math.sin(a) * 12, 1.1); }
    /* penonton golem (instanced sederhana) */
    const spec = []; for (let t = 0; t < 4; t++) for (let i = 0; i < 18; i++) { const a = (i + rnd()) / 18 * TAU; if (Math.abs(Math.cos(a)) > 0.9 && Math.abs(Math.sin(a)) < 0.25) continue; const r = RI + t * 2.4 + 2.0, hh = 3.2 + t * 1.9; spec.push([AC.x + Math.cos(a) * r, Y0 + hh, AC.z + Math.sin(a) * r, a]); }
    spec.forEach(function (s, i) { const sc = rr(0.8, 1.25), cc = [0xaee4f4, 0x9fd0ee, 0xc4ecf6, 0x8fc4e0][i % 4]; B.add('box', 'ice', s[0], s[2] ? s[1] + 0.7 * sc : 0, s[2], 0.75 * sc, 1.05 * sc, 0.6 * sc, cc, 0, -s[3] + Math.PI / 2, 0); B.add('box', 'ice', s[0], s[1] + 1.5 * sc, s[2], 0.5 * sc, 0.45 * sc, 0.45 * sc, 0xdff6ff, 0, -s[3] + Math.PI / 2, 0); if (i % 3 === 0) B.add('cone6', 'crys', s[0], s[1] + 1.2 * sc, s[2], 0.14, 0.5, 0.14, 0xb8ecff, 0, 0, 0); });
    I.spectators = spec.length;
    /* ===================== NAMA & FINAL ===================== */
    B.flush(root, mats, 'ice23');
    /* anim pintu gerbang & sel */
    const door = function (d, dt) { const tg = d.open ? 1 : 0; if (Math.abs(d.k - tg) > 0.001) { d.k += Math.sign(tg - d.k) * Math.min(Math.abs(tg - d.k), dt * 0.7); } };
    G.register({ name: 'ice23', update: function (dt) {
      door(I.doors.gate, dt); door(I.doors.cell, dt);
      const gd = I.doors.gate; gd.g[0].rotation.y = -gd.k * 1.5; gd.g[1].rotation.y = gd.k * 1.5; gd.cols.forEach(function (c) { c.r = gd.k > 0.85 ? 0 : 1.3; });
      const cd = I.doors.cell; cd.g.rotation.y = cd.k * 1.7; cd.cols.forEach(function (c) { c.r = cd.k > 0.85 ? 0 : 0.55; });
    } });
    /* CamBlock: kamera tidak masuk ke dinding istana/rumah */
    window.JKM.CamBlock = window.JKM.CamBlock || []; const cb2 = function (x, y, z) { const S = I.solids; for (let i = 0; i < S.length; i++) { const s = S[i]; if (x > s.x0 + K.x && x < s.x1 + K.x && z > s.z0 + K.z && z < s.z1 + K.z && y > s.y0 && y < s.y1) return true; } return false; }; cb2.v23 = true; window.JKM.CamBlock.push(cb2);
    I.built = true; I.nCols = G.colliders.filter(function (c) { return c.v23; }).length;
    W2.pos.castle = { x: K.x, z: K.z - 62 }; W2.pos.throne = { x: K.x, z: K.z + TZ };
  };
  /* boot: tunggu NPC/dunia siap lalu bangun sekali */
  G.register({ name: 'ice23boot', update: function () { if (I.built || I.err) return; if (!W2.ready || !J.Story || !J.Story.C || !J.Story.C.Player) return; try { I.build(); } catch (e) { I.err = e.message; console.warn('[ice23]', e); } } });
})();
