/* world21.js - V2.2.0 (redesign): (1) PATUNG IMAM "Ancient Nexus Guardian" - monumen raksasa (bust) memegang NEXUS CORE,
   (2) RUMAH PRIBADI "Fantasy Adventurer Sanctuary". Desain lama (V2.1.0) DIHAPUS total (lihat backup_old/); modul ini membangun SATU
   rumah dan SATU patung, idempoten (purge sebelum build). Semua geometri digabung per material (batch) + vertex color + tekstur kanvas
   -> sedikit draw call, tanpa PointLight. */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE; if (!J || !T) return;
  const W21 = J.World21 = J.World21 || {};
  Object.assign(W21, { statue: null, house: null, err: null, err2: null, built: false, version: '2.2.0' });
  W21.zones = W21.zones || [];
  const STATUE_ISLAND = { x: 0, z: 420 };   /* Pulau Karang (sesuai spesifikasi V2.1.0). Ubah di sini bila ingin dipindah. */

  /* ---------------------------------------------------------------- util */
  let seed = 2210; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  const PI = Math.PI, hyp = Math.hypot;
  function nz(x, y, z) { return Math.sin(x * 1.3 + y * 0.7) * Math.sin(y * 1.1 + z * 1.7) * Math.sin(z * 0.9 + x * 1.9); }
  const _v = new T.Vector3(), _n = new T.Vector3(), _nm = new T.Matrix3(), _m = new T.Matrix4(), _c = new T.Color(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3(), _y = new T.Vector3(0, 1, 0), _d = new T.Vector3();
  function M(x, y, z, sx, sy, sz, rx, ry, rz) {
    if (sx === undefined) sx = 1; if (sy === undefined) sy = sx; if (sz === undefined) sz = sx;
    _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _q.setFromEuler(_e); return new T.Matrix4().compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz));
  }
  const ni = function (g) { return g.index ? g.toNonIndexed() : g; };
  const GEO = {};
  function gBox(sub) { const k = 'b' + (sub || 1); return GEO[k] || (GEO[k] = ni(new T.BoxGeometry(1, 1, 1, sub || 1, sub || 1, sub || 1))); }
  function gSph(w, h) { const k = 's' + w + h; return GEO[k] || (GEO[k] = ni(new T.SphereGeometry(1, w || 10, h || 8))); }
  function gCyl(ratio, seg) { const k = 'c' + ratio.toFixed(3) + '_' + seg; return GEO[k] || (GEO[k] = ni(new T.CylinderGeometry(ratio, 1, 1, seg, 1))); }
  function gIco(d) { const k = 'i' + d; return GEO[k] || (GEO[k] = ni(new T.IcosahedronGeometry(1, d))); }
  function gOct() { return GEO.oct || (GEO.oct = ni(new T.OctahedronGeometry(1, 0))); }

  /* Batch: gabungkan banyak bentuk (dengan matriks + warna vertex + AO palsu + UV triplanar) jadi 1 mesh per material */
  function Batch(mat, us) { this.mat = mat; this.us = us || 0.3; this.P = []; this.N = []; this.C = []; this.U = []; this.base = new T.Matrix4(); this.tris = 0; }
  Batch.prototype.add = function (geo, m, hex, o) {
    o = o || {}; const g = ni(geo), pa = g.attributes.position, na = g.attributes.normal, n = pa.count;
    _m.multiplyMatrices(this.base, m); _nm.getNormalMatrix(_m); _c.setHex(hex === undefined ? 0xffffff : hex);
    const jit = o.j || 0, gy = o.gy || 0, tint = 1 + (rnd() - 0.5) * (o.t === undefined ? 0.22 : o.t), us = this.us * (o.us || 1);
    for (let i = 0; i < n; i++) {
      _v.fromBufferAttribute(pa, i).applyMatrix4(_m); _n.fromBufferAttribute(na, i).applyMatrix3(_nm).normalize();
      if (jit) { const d = nz(_v.x * 0.9, _v.y * 0.9, _v.z * 0.9) * jit + nz(_v.x * 2.7, _v.y * 2.3, _v.z * 2.9) * jit * 0.4; _v.addScaledVector(_n, d); }
      const ao = o.ao === false ? 1 : 0.58 + 0.42 * Math.min(1, Math.max(0, (_v.y - gy) / 2.4)), k = tint * ao * (o.k || 1);
      this.P.push(_v.x, _v.y, _v.z); this.N.push(_n.x, _n.y, _n.z); this.C.push(Math.min(1, _c.r * k), Math.min(1, _c.g * k), Math.min(1, _c.b * k));
      const ax = Math.abs(_n.x), ay = Math.abs(_n.y), az = Math.abs(_n.z);
      if (ay >= ax && ay >= az) this.U.push(_v.x * us, _v.z * us); else if (ax >= az) this.U.push(_v.z * us, _v.y * us); else this.U.push(_v.x * us, _v.y * us);
    }
    this.tris += n / 3;
  };
  Batch.prototype.mesh = function (role) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.U, 2)); g.computeBoundingSphere();
    const m = new T.Mesh(g, this.mat); m.userData.shadowRole = role || 'none'; m.userData.w21 = true; return m;
  };
  const bx = function (B, x, y, z, w, h, d, hex, ry, o, rx, rz) { B.add(gBox(o && o.sub), M(x, y, z, w, h, d, rx, ry, rz), hex, o); };
  const sp = function (B, x, y, z, sx, sy, sz, hex, o, ry) { B.add(gSph(o && o.w, o && o.h), M(x, y, z, sx, sy, sz, 0, ry || 0, 0), hex, o); };
  const cy = function (B, x, y, z, rt, rb, h, hex, seg, o, rx, rz) { B.add(gCyl(rt / rb, seg || 8), M(x, y, z, rb, h, rb, rx, 0, rz), hex, o); };
  function limb(B, a, b, r0, r1, hex, o, seg) {
    _d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const L = _d.length(); _d.normalize(); _q.setFromUnitVectors(_y, _d);
    const m = new T.Matrix4().compose(_p.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), _q, _s.set(r0, L, r0)); B.add(gCyl(r1 / r0, seg || 8), m, hex, o);
  }
  function triPrism(w, h, t) {   /* segitiga sama kaki (alas w, tinggi h) tebal t, pusat di bawah-tengah */
    const a = [-w / 2, 0, -t / 2, w / 2, 0, -t / 2, 0, h, -t / 2, -w / 2, 0, t / 2, w / 2, 0, t / 2, 0, h, t / 2], i = [0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4, 0, 1, 4, 0, 4, 3];
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.setIndex(i); const n = g.toNonIndexed(); n.computeVertexNormals(); return n;
  }
  function slab(B, x0, y0, x1, y1, z, len, th, hex, o) {   /* papan atap miring pada bidang XY, memanjang di z */
    const dx = x1 - x0, dy = y1 - y0, L = hyp(dx, dy), ang = Math.atan2(dy, dx);
    B.add(gBox(1), M((x0 + x1) / 2, (y0 + y1) / 2, z, L, th, len, 0, 0, ang), hex, o);
  }

  /* ------------------------------------------------------------ tekstur */
  const TEX = {};
  function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; }
  function mkTex(c, rep) { const t = new T.CanvasTexture(c); if (rep !== false) { t.wrapS = t.wrapT = T.RepeatWrapping; } t.anisotropy = 2; return t; }
  function noiseDots(x, W, H, n, a0, a1, cols) { for (let i = 0; i < n; i++) { x.fillStyle = cols[(rnd() * cols.length) | 0].replace('A', (a0 + rnd() * (a1 - a0)).toFixed(2)); x.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 3, 1 + rnd() * 3); } }
  function texStone() {
    const c = cv(256), x = c.getContext('2d'); x.fillStyle = '#3a3b38'; x.fillRect(0, 0, 256, 256);
    let y = 0; while (y < 256) { const h = 30 + rnd() * 20; let xx = -rnd() * 40; while (xx < 256) { const w = 40 + rnd() * 50, g = 118 + rnd() * 50 | 0; x.fillStyle = 'rgb(' + g + ',' + (g - 2 + rnd() * 6 | 0) + ',' + (g - 8 + rnd() * 8 | 0) + ')'; x.fillRect(xx + 2, y + 2, w - 3, h - 3); x.fillStyle = 'rgba(255,255,240,0.10)'; x.fillRect(xx + 2, y + 2, w - 3, 3); x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(xx + 2, y + h - 5, w - 3, 3); xx += w; } y += h; }
    noiseDots(x, 256, 256, 1400, 0.05, 0.22, ['rgba(0,0,0,A)', 'rgba(255,255,255,A)', 'rgba(60,70,40,A)']);
    x.strokeStyle = 'rgba(20,20,18,0.55)'; x.lineWidth = 1.2; for (let i = 0; i < 7; i++) { let px = rnd() * 256, py = rnd() * 256; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (rnd() - 0.5) * 22; py += rnd() * 16; x.lineTo(px, py); } x.stroke(); }
    return mkTex(c);
  }
  function texWood() {
    const c = cv(256), x = c.getContext('2d'); x.fillStyle = '#5a3d26'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) { const g = 70 + rnd() * 50 | 0; x.fillStyle = 'rgba(' + g + ',' + (g * 0.66 | 0) + ',' + (g * 0.4 | 0) + ',0.55)'; x.fillRect(0, rnd() * 256, 256, 1 + rnd() * 3); }
    x.fillStyle = 'rgba(0,0,0,0.5)'; for (let i = 0; i < 4; i++) x.fillRect(i * 64, 0, 2, 256);
    for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(30,18,10,0.55)'; x.beginPath(); x.ellipse(rnd() * 256, rnd() * 256, 3 + rnd() * 4, 6 + rnd() * 6, 0, 0, 7); x.fill(); }
    noiseDots(x, 256, 256, 500, 0.05, 0.2, ['rgba(0,0,0,A)', 'rgba(255,230,190,A)']); return mkTex(c);
  }
  function texPlaster() { const c = cv(256), x = c.getContext('2d'); x.fillStyle = '#d9ccaa'; x.fillRect(0, 0, 256, 256); noiseDots(x, 256, 256, 2200, 0.04, 0.16, ['rgba(120,100,70,A)', 'rgba(255,250,230,A)', 'rgba(90,80,60,A)']); for (let i = 0; i < 6; i++) { const g = x.createRadialGradient(rnd() * 256, rnd() * 256, 2, rnd() * 256, rnd() * 256, 60); g.addColorStop(0, 'rgba(80,70,50,0.12)'); g.addColorStop(1, 'rgba(80,70,50,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); } return mkTex(c); }
  function texShingle() {
    const c = cv(256), x = c.getContext('2d'); x.fillStyle = '#2a1a16'; x.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 8; r++) for (let k = -1; k < 8; k++) { const px = k * 36 + (r % 2 ? 18 : 0), py = r * 32, g = 90 + rnd() * 50 | 0; x.fillStyle = 'rgb(' + (g + 20) + ',' + (g * 0.42 | 0) + ',' + (g * 0.32 | 0) + ')'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 34, py); x.lineTo(px + 34, py + 20); x.quadraticCurveTo(px + 17, py + 38, px, py + 20); x.closePath(); x.fill(); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(px, py + 18, 34, 3); }
    noiseDots(x, 256, 256, 600, 0.05, 0.2, ['rgba(0,0,0,A)', 'rgba(70,110,60,A)']); return mkTex(c);
  }
  function texFloor() { const c = cv(256), x = c.getContext('2d'); for (let r = 0; r < 8; r++) { const g = 100 + rnd() * 40 | 0; x.fillStyle = 'rgb(' + (g + 40) + ',' + (g + 5) + ',' + (g - 30) + ')'; x.fillRect(0, r * 32, 256, 31); x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(0, r * 32 + 31, 256, 1); const o = rnd() * 200; x.fillRect(o, r * 32, 1, 31); } noiseDots(x, 256, 256, 900, 0.05, 0.18, ['rgba(0,0,0,A)', 'rgba(255,220,170,A)']); return mkTex(c); }
  function glyphs(x, W, H, rows, cols, col, lw) {
    x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round';
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const cx = (k + 0.5) * W / cols, cy2 = (r + 0.5) * H / rows, s = Math.min(W / cols, H / rows) * 0.34; x.beginPath();
      const t = rnd() * 5 | 0; if (t === 0) { x.moveTo(cx, cy2 - s); x.lineTo(cx, cy2 + s); x.moveTo(cx - s * .6, cy2 - s * .3); x.lineTo(cx + s * .6, cy2 + s * .3); } else if (t === 1) { x.arc(cx, cy2, s * .7, 0, 5); x.moveTo(cx, cy2 - s); x.lineTo(cx, cy2 + s); } else if (t === 2) { x.moveTo(cx - s, cy2 + s); x.lineTo(cx, cy2 - s); x.lineTo(cx + s, cy2 + s); x.moveTo(cx - s * .5, cy2 + s * .2); x.lineTo(cx + s * .5, cy2 + s * .2); } else if (t === 3) { x.moveTo(cx - s, cy2 - s); x.lineTo(cx + s, cy2 - s); x.lineTo(cx, cy2 + s); x.closePath(); x.moveTo(cx, cy2 - s * .2); x.lineTo(cx, cy2 + s * .2); } else { x.moveTo(cx - s, cy2); x.lineTo(cx + s, cy2); x.moveTo(cx, cy2 - s); x.lineTo(cx + s * .6, cy2); x.lineTo(cx, cy2 + s); }
      x.stroke();
    }
  }
  function texRuneGlow() { const c = cv(512, 128), x = c.getContext('2d'); glyphs(x, 512, 128, 2, 10, 'rgba(70,255,170,0.95)', 5); x.globalAlpha = 0.5; glyphs(x, 512, 128, 2, 10, 'rgba(70,255,170,0.5)', 11); return mkTex(c, false); }
  function texRuneCarved() { const c = cv(512, 128), x = c.getContext('2d'); glyphs(x, 512, 128, 2, 10, 'rgba(12,16,14,0.92)', 6); return mkTex(c, false); }
  function texSocket() {
    const c = cv(256), x = c.getContext('2d'); x.translate(128, 128); x.strokeStyle = 'rgba(80,255,175,0.9)'; x.lineWidth = 5;
    [118, 96, 62].forEach(function (r) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); });
    for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; x.save(); x.rotate(a); x.beginPath(); x.moveTo(0, -100); x.lineTo(0, -114); x.stroke(); x.beginPath(); x.moveTo(-6, -82); x.lineTo(0, -92); x.lineTo(6, -82); x.stroke(); x.restore(); }
    x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.rotate(1.047); x.beginPath(); x.moveTo(0, -62); x.lineTo(0, -20); x.lineTo(20, 0); x.stroke(); }
    return mkTex(c, false);
  }
  function texRing() { const c = cv(512, 64), x = c.getContext('2d'); glyphs(x, 512, 64, 1, 16, 'rgba(90,255,180,0.95)', 4); return mkTex(c); }
  function glowTex(col) { const c = cv(64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(' + col + ',0.95)'); g.addColorStop(0.35, 'rgba(' + col + ',0.35)'); g.addColorStop(1, 'rgba(' + col + ',0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return mkTex(c, false); }
  function texImam() {
    const c = cv(512, 192), x = c.getContext('2d'); x.fillStyle = '#7d8278'; x.fillRect(0, 0, 512, 192); noiseDots(x, 512, 192, 1800, 0.05, 0.25, ['rgba(0,0,0,A)', 'rgba(255,255,255,A)', 'rgba(60,90,40,A)']);
    x.strokeStyle = '#2a2e2b'; x.lineWidth = 6; x.strokeRect(10, 10, 492, 172); x.strokeStyle = 'rgba(80,255,175,0.5)'; x.lineWidth = 2; x.strokeRect(18, 18, 476, 156);
    x.font = '900 84px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    [['GUARDIAN', 66], ['NEXUS', 142]].forEach(function (L) { x.fillStyle = 'rgba(225,235,220,0.55)'; x.fillText(L[0], 258, L[1] + 3); x.fillStyle = '#1b201e'; x.fillText(L[0], 256, L[1]); x.strokeStyle = 'rgba(80,255,175,0.8)'; x.lineWidth = 2; x.strokeText(L[0], 256, L[1]); });
    x.strokeStyle = 'rgba(15,18,16,0.7)'; x.lineWidth = 3; x.beginPath(); x.moveTo(380, 10); x.lineTo(362, 70); x.lineTo(392, 120); x.lineTo(370, 182); x.stroke();
    for (let i = 0; i < 18; i++) { x.fillStyle = 'rgba(70,120,50,' + (0.3 + rnd() * 0.4) + ')'; x.beginPath(); x.arc(rnd() * 512, 150 + rnd() * 42, 4 + rnd() * 12, 0, 7); x.fill(); }
    return mkTex(c, false);
  }
  function texRug(c1, c2, c3) {
    const c = cv(256), x = c.getContext('2d'); x.fillStyle = c1; x.fillRect(0, 0, 256, 256); x.strokeStyle = c3; x.lineWidth = 10; x.strokeRect(10, 10, 236, 236); x.strokeStyle = c2; x.lineWidth = 4; x.strokeRect(28, 28, 200, 200);
    x.fillStyle = c2; for (let i = 0; i < 3; i++) { const s = 90 - i * 28; x.save(); x.translate(128, 128); x.rotate(PI / 4); x.strokeStyle = i % 2 ? c3 : c2; x.lineWidth = 5; x.strokeRect(-s / 2, -s / 2, s, s); x.restore(); } noiseDots(x, 256, 256, 600, 0.05, 0.2, ['rgba(0,0,0,A)']); return mkTex(c, false);
  }
  function texPaint() { const c = cv(128), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#f0b070'); g.addColorStop(0.55, '#7a9ac0'); g.addColorStop(1, '#2a4a3a'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.fillStyle = '#3a4a5a'; x.beginPath(); x.moveTo(0, 90); x.lineTo(30, 50); x.lineTo(55, 80); x.lineTo(85, 40); x.lineTo(128, 88); x.lineTo(128, 128); x.lineTo(0, 128); x.fill(); x.fillStyle = '#ffe9a0'; x.beginPath(); x.arc(96, 28, 9, 0, 7); x.fill(); return mkTex(c, false); }
  function texRock() {
    const c = cv(256), x = c.getContext('2d'); x.fillStyle = '#7f827a'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 70; i++) { const g = x.createRadialGradient(rnd() * 256, rnd() * 256, 2, rnd() * 256, rnd() * 256, 20 + rnd() * 50), d = rnd() > 0.5; g.addColorStop(0, d ? 'rgba(30,34,30,0.22)' : 'rgba(200,205,190,0.16)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }
    noiseDots(x, 256, 256, 2600, 0.05, 0.25, ['rgba(0,0,0,A)', 'rgba(255,255,245,A)', 'rgba(70,95,45,A)']);
    x.strokeStyle = 'rgba(18,20,18,0.5)'; x.lineWidth = 1.3; for (let i = 0; i < 9; i++) { let px = rnd() * 256, py = rnd() * 256; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 7; k++) { px += (rnd() - 0.5) * 26; py += (rnd() - 0.3) * 20; x.lineTo(px, py); } x.stroke(); }
    return mkTex(c);
  }
  function buildTex() {
    if (TEX.stone) return; TEX.stone = texStone(); TEX.rock = texRock(); TEX.wood = texWood(); TEX.plaster = texPlaster(); TEX.shingle = texShingle(); TEX.floor = texFloor();
    TEX.runeGlow = texRuneGlow(); TEX.runeCarved = texRuneCarved(); TEX.socket = texSocket(); TEX.ring = texRing(); TEX.imam = texImam();
    TEX.glowG = glowTex('90,255,190'); TEX.glowW = glowTex('255,200,110'); TEX.paint = texPaint();
    TEX.rug1 = texRug('#7a2430', '#d8b050', '#2a1418'); TEX.rug2 = texRug('#26406a', '#c8c0a0', '#12203a');
  }
  const lamM = function (map, o) { return new T.MeshLambertMaterial(Object.assign({ map: map || null, vertexColors: true }, o || {})); };

  /* ------------------------------------------------- bersihkan (idempoten) */
  function disposeTree(o) { o.traverse(function (n) { if (n.geometry && !n.geometry.userData.shared) n.geometry.dispose(); if (n.material && n.material.userData && n.material.userData.w21own) n.material.dispose(); }); }
  function purge() {
    const G = J.Game, sc = G.scene;
    ['IMAM_Statue', 'PlayerHouse21'].forEach(function (nm) { let o; while ((o = sc.getObjectByName(nm))) { sc.remove(o); disposeTree(o); } });
    for (let i = G.colliders.length - 1; i >= 0; i--) if (G.colliders[i].v21) G.colliders.splice(i, 1);
    for (let i = G.systems.length - 1; i >= 0; i--) { const n = G.systems[i] && G.systems[i].name; if (n === 'imam21' || n === 'house21') G.systems.splice(i, 1); }
    if (J.Story && J.Story.removeInter) J.Story.removeInter('house_bed21');
    W21.zones.length = 0; if (J.CamBlock) J.CamBlock = J.CamBlock.filter(function (f) { return !f.w21; });
    if (W21.house && W21.house.camAdj) { /* kembalikan offset kamera bila sedang di dalam rumah */ try { J.Story.C.Player.camDistAdd = (J.Story.C.Player.camDistAdd || 0) + 3; } catch (e) { } }
    W21.statue = null; W21.house = null;
  }
  function installH() {
    const G = J.Game; if (G.heightAt && G.heightAt.__w21) return; const base = G.heightAt;
    const wrap = function (x, z) { const Z = W21.zones; for (let i = 0; i < Z.length; i++) { const r = Z[i](x, z); if (r !== null) return r; } return base.call(this, x, z); };
    wrap.__w21 = true; W21.baseH = base; G.heightAt = wrap; if (J.World) J.World.heightAt = wrap;
  }
  function camBlock(fn) { fn.w21 = true; J.CamBlock = J.CamBlock || []; J.CamBlock.push(fn); }
  function ringColl(cols, cx, cz, r, step, cr) { const n = Math.max(6, Math.ceil(2 * PI * r / step)); for (let i = 0; i < n; i++) { const a = i / n * 2 * PI; cols.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, cr]); } }
  function lineColl(cols, x1, z1, x2, z2, step, cr) { const L = hyp(x2 - x1, z2 - z1), n = Math.max(1, Math.ceil(L / step)); for (let i = 0; i <= n; i++) cols.push([x1 + (x2 - x1) * i / n, z1 + (z2 - z1) * i / n, cr]); }
  function pushCols(cols, toW) { const G = J.Game; cols.forEach(function (c) { const w = toW(c[0], c[1]); G.colliders.push({ x: w.x, z: w.z, r: c[2], v21: true }); }); }

  /* ============================== PATUNG IMAM: THE ANCIENT NEXUS GUARDIAN ============================== */
  function buildStatue() {
    const G = J.Game, H = W21.baseH || G.heightAt, isl = STATUE_ISLAND;
    let best = null;
    for (let r = 14; r <= 95 && !best; r += 6) for (let a = 0; a < 28; a++) {
      const an = a / 28 * 6.283 + 0.7, x = isl.x + Math.cos(an) * r, z = isl.z + Math.sin(an) * r; let mn = 99, mx = -99, ok = H(x, z) > 1.4;
      for (let k = 0; k < 16 && ok; k++) { const q = H(x + Math.cos(k / 16 * 6.283) * 14, z + Math.sin(k / 16 * 6.283) * 14), q2 = H(x + Math.cos(k / 16 * 6.283) * 7, z + Math.sin(k / 16 * 6.283) * 7); mn = Math.min(mn, q, q2); mx = Math.max(mx, q, q2); }
      if (!ok || mn < 0.9 || mx - mn > 2.4) continue;
      if (J.World.riverInfo && J.World.riverInfo(x, z)) continue;
      if (G.colliders.some(function (c) { return !c.v21 && c.r > 0.8 && hyp(c.x - x, c.z - z) < 20 + c.r; })) continue;
      best = { x: x, z: z, y: mx };
    }
    if (!best) best = { x: isl.x + 30, z: isl.z + 30, y: Math.max(1.8, H(isl.x + 30, isl.z + 30)) + 1 };
    const ry = Math.atan2(-66 - best.x, 493 - best.z), sn = Math.sin(ry), cs = Math.cos(ry);
    const toW = function (lx, lz) { return { x: best.x + lx * cs + lz * sn, z: best.z - lx * sn + lz * cs }; };
    const g = new T.Group(); g.name = 'IMAM_Statue'; g.position.set(best.x, best.y, best.z); g.rotation.y = ry;
    const TOP = 1.4;   /* tinggi dek tier-1 di atas tanah */
    const stoneM = lamM(TEX.rock), mossM = lamM(null), darkM = lamM(TEX.rock), glowM = new T.MeshBasicMaterial({ vertexColors: true });
    [stoneM, mossM, darkM].forEach(function (m) { m.userData.w21own = true; }); glowM.userData.w21own = true;
    const S = new Batch(stoneM, 0.22), D = new Batch(darkM, 0.28), MS = new Batch(mossM, 0.3), GL = new Batch(glowM, 0.3);
    const ST = 0x8a8c84, DK = 0x55584f, MO = 0x4f7a34, MO2 = 0x37602c, MO3 = 0x6a8a3c;
    /* ---- pedestal bertingkat ---- */
    bx(S, 0, -2.3, 0, 22.4, 7.4, 22.4, 0x6a6c64, 0, { gy: -9, j: 0.1, sub: 3 });                  /* tier-1 (tenggelam ke tanah) */
    bx(S, 0, TOP - 0.15, 0, 21.4, 0.5, 21.4, 0x94968c, 0, { ao: false });                         /* dek */
    for (let i = 0; i < 12; i++) bx(S, -9.6 + i * 1.75 + rnd() * 0.2, TOP + 0.15, 10.35, 1.5, 0.45, 0.7, 0x9a9c92, 0, { ao: false });  /* gigi pagar depan (dihias) */
    bx(S, 0, TOP + 0.9, 0, 17.0, 1.6, 17.0, 0x7e8076, 0, { sub: 2, j: 0.08 });                   /* tier-2 */
    bx(S, 0, TOP + 1.85, 0, 17.8, 0.35, 17.8, 0x93958b, 0, { ao: false });
    cy(S, 0, TOP + 5.6, 0, 6.2, 7.4, 7.2, 0x7a7c72, 8, { j: 0.12, gy: 0 });                      /* badan pedestal oktagonal */
    cy(S, 0, TOP + 9.5, 0, 7.8, 7.2, 0.9, 0x96988e, 8, { ao: false }); cy(S, 0, TOP + 2.4, 0, 7.8, 7.8, 0.8, 0x96988e, 8, { ao: false });
    for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI + PI / 8; bx(S, Math.sin(a) * 7.0, TOP + 5.6, Math.cos(a) * 7.0, 0.7, 7.0, 0.7, 0x8c8e84, a, { ao: false }); }   /* pilaster */
    /* tangga depan (landai, bisa dinaiki; heightAt ramp) */
    const STEPS = 7, SL = 7.0;
    for (let i = 0; i < STEPS; i++) bx(S, 0, (TOP * (STEPS - 1 - i) / STEPS) - 0.1 - 0.0, 10.5 + SL * (i + 0.5) / STEPS, 8.4, TOP * (STEPS - i) / STEPS + 0.2, SL / STEPS + 0.05, 0x8e9086, 0, { gy: -2 });
    bx(S, -4.6, TOP / 2, 10.5 + SL / 2, 0.9, TOP + 0.9, SL + 0.2, 0x72746b, 0, { gy: -2 }); bx(S, 4.6, TOP / 2, 10.5 + SL / 2, 0.9, TOP + 0.9, SL + 0.2, 0x72746b, 0, { gy: -2 });
    for (const sx of [-1, 1]) { bx(S, sx * 4.6, TOP + 1.2, 10.4, 1.3, 2.4, 1.3, 0x8a8c82, 0, { j: 0.05 }); sp(GL, sx * 4.6, TOP + 2.7, 10.4, 0.4, 0.5, 0.4, 0x50e8a0, { ao: false }); }   /* tiang gerbang + lentera zamrud */
    /* plakat IMAM */
    const plq = new T.Mesh(new T.PlaneGeometry(6.0, 2.25), new T.MeshLambertMaterial({ map: TEX.imam })); plq.material.userData.w21own = true; plq.position.set(0, TOP + 5.0, 7.55 * 0.92 + 0.12); plq.name = 'IMAM_plaque'; plq.userData.shadowRole = 'none'; plq.userData.w21 = true; g.add(plq);
    /* relief rune di pedestal (glow) */
    const runeMat = new T.MeshBasicMaterial({ map: TEX.runeGlow, color: 0x55ffb0, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending }); runeMat.userData.w21own = true;
    const carvedMat = new T.MeshLambertMaterial({ map: TEX.runeCarved, transparent: true, depthWrite: false }); carvedMat.userData.w21own = true;
    const decal = function (mat, w, h, x, y, z, rx, ry2, rz) { const m = new T.Mesh(new T.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx || 0, ry2 || 0, rz || 0, 'YXZ'); m.userData.shadowRole = 'none'; m.userData.w21 = true; g.add(m); return m; };
    for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI + PI / 8, rr = 6.85; if (i === 0) continue; decal(i % 2 ? runeMat : carvedMat, 4.2, 1.05, Math.sin(a) * rr, TOP + 7.9, Math.cos(a) * rr, 0, a, 0); }
    decal(runeMat, 5.6, 1.4, 0, TOP + 7.9, 7.0, 0, 0, 0);
    /* ---- massa batu tempat torso "muncul" (menyembunyikan potongan; TIDAK ada kaki) ---- */
    const BY = TOP + 10.0;
    sp(S, 0, BY + 1.2, 0, 7.8, 2.4, 5.6, 0x6e7068, { j: 0.45, w: 14, h: 10 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; sp(S, Math.sin(a) * 7.2, BY + 0.4 + rnd() * 1.0, Math.cos(a) * 5.0, 1.3 + rnd(), 0.9 + rnd() * 0.7, 1.2 + rnd(), i % 2 ? 0x62645c : 0x7a7c72, { j: 0.25 }); }
    /* ---- torso, bahu, dada ---- */
    const CY = BY + 6.6;   /* pusat dada */
    sp(S, 0, CY, 0, 6.6, 5.6, 3.7, 0x7c7e74, { j: 0.12, w: 14, h: 10 });                                   /* dada */
    sp(S, -2.5, CY + 0.9, 2.0, 2.9, 2.3, 1.7, 0x868880, { j: 0.1 }); sp(S, 2.5, CY + 0.9, 2.0, 2.9, 2.3, 1.7, 0x868880, { j: 0.1 });   /* otot dada */
    sp(S, 0, CY - 2.8, 1.2, 4.4, 2.0, 2.2, 0x6f7168, { j: 0.12 });                                          /* perut atas */
    sp(S, 0, CY + 3.4, -0.1, 8.7, 2.1, 3.4, 0x7a7c72, { j: 0.1, w: 14 });                                 /* yoke bahu */
    cy(S, 0, CY + 5.6, 0, 1.8, 2.0, 2.6, 0x7e8076, 10, { j: 0.06 });                                       /* leher */
    for (const sx of [-1, 1]) {
      sp(S, sx * 7.3, CY + 3.0, 0, 3.0, 2.2, 3.1, 0x80827a, { j: 0.2, w: 12, h: 9 });                       /* pauldron */
      cy(D, sx * 7.3, CY + 3.0, 0, 3.0, 3.2, 0.5, 0x4c5048, 12, { ao: false }, 0, sx * 0.05); cy(D, sx * 7.3, CY + 2.0, 0, 2.8, 3.0, 0.4, 0x4c5048, 12, { ao: false });
      for (let k = 0; k < 4; k++) bx(S, sx * (6.0 + k * 0.9), CY + 4.9 - k * 0.35, 0, 0.35, 0.7, 4.2, 0x92948a, 0, { ao: false }, 0, sx * -0.35);   /* rusuk pauldron */
      /* lengan atas turun, siku, lengan bawah naik ke tangan */
      const sh = [sx * 6.9, CY + 1.8, 0.2], el = [sx * 6.5, CY - 4.8, 1.6], wr = [sx * 2.9, CY - 3.0, 4.4];
      limb(S, sh, el, 1.9, 1.6, 0x7e8076, { j: 0.12 }, 10); sp(S, el[0], el[1], el[2], 1.7, 1.7, 1.7, 0x78796f, { j: 0.15 });
      limb(S, el, wr, 1.55, 1.15, 0x7e8076, { j: 0.1 }, 10); cy(D, (el[0] + wr[0]) / 2 + sx * 0.0, (el[1] + wr[1]) / 2, (el[2] + wr[2]) / 2, 1.2, 1.2, 0.5, 0x474b44, 10, { ao: false }, 1.0, sx * -0.6);   /* gelang */
      /* tangan: telapak + jari melingkar menopang kristal */
      bx(S, sx * 2.45, CY - 2.55, 4.6, 1.5, 0.6, 2.4, 0x84867c, 0, { j: 0.05 }, 0, sx * 0.25);
      for (let f = 0; f < 4; f++) {
        const z = 3.55 + f * 0.62, conv = (z - 4.7) * 0.18, p = [[sx * 2.95, CY - 2.7, z], [sx * 2.95, CY - 1.7, z + conv], [sx * 2.5, CY - 0.75, z + conv * 1.7], [sx * 1.85, CY - 0.05, z + conv * 2.2]];
        for (let s = 0; s < 3; s++) { limb(S, p[s], p[s + 1], 0.26 - s * 0.02, 0.24 - s * 0.02, 0x8a8c82, { ao: false }, 6); sp(S, p[s + 1][0], p[s + 1][1], p[s + 1][2], 0.27, 0.27, 0.27, 0x7e8076, { ao: false }); }
      }
      limb(S, [sx * 1.9, CY - 2.5, 5.8], [sx * 1.25, CY - 1.3, 5.7], 0.3, 0.26, 0x8a8c82, { ao: false }, 6); limb(S, [sx * 1.25, CY - 1.3, 5.7], [sx * 0.9, CY - 0.5, 5.2], 0.26, 0.22, 0x8a8c82, { ao: false }, 6);   /* ibu jari depan */
    }
    /* ---- kepala: wajah agung, tenang, rusak oleh usia ---- */
    const HY = CY + 9.2, HZ = 0.4;
    sp(S, 0, HY, HZ, 2.35, 2.75, 2.45, 0x82847a, { j: 0.06, w: 14, h: 12 });                                    /* tengkorak */
    cy(S, 0, HY - 1.9, HZ + 0.45, 1.5, 2.0, 2.4, 0x7e8076, 10, { j: 0.05 });                                    /* rahang */
    bx(S, 0, HY - 3.0, HZ + 0.95, 1.3, 0.9, 1.0, 0x80827a, 0, { j: 0.04 });                                     /* dagu */
    bx(S, 0, HY + 0.65, HZ + 1.95, 3.9, 0.6, 1.1, 0x8a8c82, 0, { j: 0.04, sub: 2 });                            /* tonjolan alis */
    for (const sx of [-1, 1]) {
      sp(D, sx * 0.95, HY + 0.15, HZ + 2.05, 0.75, 0.32, 0.45, 0x1a1d1b, { ao: false });                         /* rongga mata (terpejam sebagian) */
      bx(S, sx * 0.95, HY + 0.32, HZ + 2.28, 1.1, 0.16, 0.3, 0x8a8c82, 0, { ao: false }, 0, sx * -0.12);        /* kelopak */
      bx(GL, sx * 0.95, HY + 0.12, HZ + 2.2, 0.55, 0.06, 0.08, 0x1ec878, 0, { ao: false });                      /* sorot zamrud sangat redup */
      sp(S, sx * 1.45, HY - 0.7, HZ + 1.65, 0.75, 0.5, 0.55, 0x868880, { j: 0.05 });                            /* tulang pipi */
      sp(S, sx * 2.35, HY - 0.1, HZ - 0.1, 0.35, 0.8, 0.5, 0x7c7e74, { j: 0.05 });                              /* telinga */
      bx(S, sx * 0.55, HY - 2.05, HZ + 2.3, 1.0, 0.18, 0.35, 0x6c6f66, 0, { ao: false }, 0, sx * 0.18);          /* kumis */
    }
    B_nose: { S.add(gCyl(0.001, 4), M(0, HY - 0.55, HZ + 2.2, 0.8, 1.9, 0.85, 0.22, PI / 4, 0), 0x8c8e84, { ao: false }); }
    bx(D, 0, HY - 1.6, HZ + 2.22, 1.2, 0.08, 0.1, 0x161a18, 0, { ao: false }); bx(S, 0, HY - 1.35, HZ + 2.18, 1.1, 0.16, 0.2, 0x84867c, 0, { ao: false });  /* mulut + bibir */
    S.add(gCyl(0.15, 8), M(0, HY - 5.1, HZ + 1.2, 1.8, 4.4, 1.2, 0.18, 0, 0), 0x74766c, { j: 0.12 });             /* janggut panjang */
    for (let k = -2; k <= 2; k++) bx(D, k * 0.5, HY - 4.7 - Math.abs(k) * 0.15, HZ + 1.95 - Math.abs(k) * 0.2, 0.07, 3.0, 0.1, 0x2c302c, 0, { ao: false }, 0.2);
    /* mahkota/ornamen kepala batu + rambut pahatan */
    cy(D, 0, HY + 1.55, HZ + 0.1, 2.55, 2.65, 0.55, 0x4a4e46, 12, { ao: false });
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.42, hgt = i === 5 ? 1.0 : 2.4 + (3 - Math.abs(i - 3)) * 0.5; bx(S, Math.sin(a) * 2.35, HY + 2.1 + hgt / 2, HZ - 0.2 + Math.cos(a) * 0.6, 0.55, hgt, 0.4, 0x8a8c82, a, { j: 0.04 }, 0, -a * 0.25); }
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.55; bx(D, Math.sin(a) * 2.4, HY - 0.3, HZ - 1.6 - Math.cos(a) * 0.6, 0.9, 5.2 + (i % 2) * 0.8, 0.7, 0x5c5f56, a, { j: 0.06 }); }   /* rambut batu panjang ke bahu */
    sp(GL, 0, HY + 1.75, HZ + 2.45, 0.3, 0.42, 0.18, 0x2ee890, { ao: false });                                     /* permata di dahi */
    /* kerusakan: lubang, retak */
    sp(D, 0.35, HY - 0.9, HZ + 2.45, 0.22, 0.28, 0.12, 0x20241f, { ao: false }); sp(D, -1.8, HY - 0.4, HZ + 1.9, 0.3, 0.3, 0.2, 0x20241f, { ao: false });
    bx(D, 0.6, HY + 1.0, HZ + 2.32, 0.07, 1.4, 0.06, 0x14171a, 0, { ao: false }, 0, 0.4); bx(D, -0.3, CY + 4.6, 2.4, 0.08, 2.2, 0.06, 0x14171a, 0, { ao: false }, 0, -0.3); bx(D, 3.2, CY + 0.6, 3.35, 0.08, 3.0, 0.06, 0x14171a, 0, { ao: false }, 0, 0.5); bx(D, -4.5, CY + 3.5, 1.2, 0.08, 1.8, 0.06, 0x14171a, 0, { ao: false }, 0, 0.9);
    bx(D, 4.2, CY + 5.3, 0.6, 1.0, 0.7, 1.2, 0x3c4038, 0.4, { ao: false });                                         /* sisa pecahan bahu */
    /* ukiran rune di dada, bahu, lengan */
    decal(carvedMat, 7.0, 1.7, 0, CY + 3.0, 3.35, -0.4, 0, 0); decal(runeMat, 7.0, 1.7, 0, CY + 3.0, 3.36, -0.4, 0, 0);
    for (const sx of [-1, 1]) { decal(carvedMat, 4.2, 1.05, sx * 7.4, CY + 5.05, 0.6, -1.4, 0, 0); decal(carvedMat, 3.2, 0.8, sx * 6.5, CY - 1.3, 3.0, 0, sx * 0.9, 0); decal(runeMat, 3.2, 0.8, sx * 6.55, CY - 1.3, 3.02, 0, sx * 0.9, 0); }
    /* ---- lumut tidak merata ---- */
    const moss = function (x, y, z, sx, sy, sz, c) { sp(MS, x, y, z, sx, sy, sz, c || (rnd() > 0.5 ? MO : MO2), { j: 0.18, ao: false, t: 0.3 }); };
    moss(0, HY + 2.65, HZ - 0.2, 1.6, 0.35, 1.3); moss(-1.2, HY + 2.3, HZ + 0.6, 0.8, 0.25, 0.6, MO3); moss(1.7, HY + 0.9, HZ - 0.6, 0.5, 0.9, 0.7); moss(0, HY - 3.6, HZ + 1.9, 0.8, 0.9, 0.5);
    moss(-1.6, HY + 0.8, HZ + 2.0, 0.5, 0.25, 0.4); moss(0, HY - 2.2, HZ - 1.0, 1.2, 0.7, 1.2);
    for (const sx of [-1, 1]) { moss(sx * 7.3, CY + 4.95, 0.3, 2.4, 0.35, 2.2); moss(sx * 6.2, CY + 4.9, 1.2, 1.3, 0.25, 1.0, MO3); moss(sx * 8.4, CY + 3.0, -1.0, 0.7, 1.6, 1.2); moss(sx * 6.7, CY - 4.5, 2.0, 1.6, 0.5, 1.2); moss(sx * 3.0, CY - 2.15, 4.7, 1.0, 0.2, 1.4); moss(sx * 4.6, CY - 3.2, 3.1, 0.6, 0.5, 0.5); moss(sx * 3.4, CY + 3.6, 1.0, 2.0, 0.3, 1.2); }
    moss(0, CY + 5.0, -0.3, 2.6, 0.3, 1.6); moss(1.5, CY + 2.0, 3.3, 1.1, 0.7, 0.35); moss(-3.0, CY - 0.5, 3.4, 1.3, 0.8, 0.3, MO3);
    for (let i = 0; i < 26; i++) { const a = rnd() * 2 * PI, r = 4 + rnd() * 6.5; moss(Math.sin(a) * r, TOP + 1.95, Math.cos(a) * r, 0.7 + rnd() * 1.6, 0.18, 0.7 + rnd() * 1.6); }
    for (let i = 0; i < 16; i++) { const a = rnd() * 2 * PI; moss(Math.sin(a) * 7.3, TOP + 2.0 + rnd() * 7, Math.cos(a) * 7.3, 0.6 + rnd(), 0.8 + rnd() * 2.0, 0.4, rnd() > 0.5 ? MO : MO2); }
    for (let i = 0; i < 18; i++) moss((rnd() - 0.5) * 21, TOP + 0.25, (rnd() - 0.5) * 21, 0.9 + rnd() * 1.6, 0.16, 0.9 + rnd() * 1.6);
    /* tanaman liar di sela batu (rumput/pakis) */
    const tuft = function (x, y, z, s) { for (let k = 0; k < 5; k++) { const a = k * 1.256 + rnd(); MS.add(gCyl(0.02, 4), M(x + Math.sin(a) * 0.12 * s, y + 0.5 * s, z + Math.cos(a) * 0.12 * s, 0.07 * s, 1.0 * s, 0.07 * s, Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5), rnd() > 0.5 ? 0x4f9a3c : 0x6aaa44, { ao: false, t: 0.3 }); } };
    for (let i = 0; i < 30; i++) { const a = rnd() * 2 * PI, r = 6 + rnd() * 5; tuft(Math.sin(a) * r, TOP + 1.95, Math.cos(a) * r, 0.7 + rnd() * 0.9); }
    for (const sx of [-1, 1]) { tuft(sx * 7.4, CY + 5.05, 0.3, 1.4); tuft(sx * 6.0, CY + 5.0, 1.0, 1.0); tuft(sx * 7.0, CY + 5.0, -0.8, 1.2); tuft(sx * 8.0, CY + 3.2, -1.3, 0.9); tuft(sx * 3.1, CY - 2.2, 4.8, 0.5); }
    tuft(0, HY + 2.8, HZ - 0.2, 1.3); tuft(0.8, HY + 2.7, HZ + 0.2, 0.9); tuft(0, CY + 5.2, -0.3, 1.2);
    for (let i = 0; i < 30; i++) { const a = rnd() * 2 * PI, r = 13 + rnd() * 6; tuft(Math.sin(a) * r, 0, Math.cos(a) * r, 0.9 + rnd()); }
    /* ---- tiang batu & batu kuno di sekitar (area suci) ---- */
    const pil = [], cols = [];
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * 2 * PI + PI / 8, r = 20.5, px = Math.sin(a) * r, pz = Math.cos(a) * r, broken = i % 3 === 1, hh = broken ? 5.2 + rnd() * 2.0 : 10.5;
      bx(S, px, 0.5, pz, 3.0, 1.6, 3.0, 0x7a7c72, a, { gy: -2, j: 0.05 }); cy(S, px, 1.3 + hh / 2, pz, 1.05, 1.2, hh, 0x8a8c82, 8, { j: 0.06, gy: 0 });
      for (let k = 0; k < 5; k++) bx(D, px + Math.sin(a + k * 1.26) * 1.12, 1.3 + hh / 2, pz + Math.cos(a + k * 1.26) * 1.12, 0.12, hh * 0.9, 0.12, 0x555a52, a + k * 1.26, { ao: false });
      if (!broken) { cy(S, px, 1.3 + hh + 0.4, pz, 1.7, 1.25, 0.8, 0x92948a, 8, { ao: false }); bx(S, px, 1.3 + hh + 1.0, pz, 2.4, 0.5, 2.4, 0x8a8c82, a, { ao: false }); sp(GL, px, 1.3 + hh + 1.75, pz, 0.5, 0.7, 0.5, 0x40e090, { ao: false }); decal(runeMat, 2.2, 0.6, px - Math.sin(a) * 1.28 * 0.0, 5.0, pz, 0, a, 0).position.set(px + Math.sin(a + PI) * -1.3 * -1 * 0 + Math.sin(a) * -1.3 * 0, 5.0, pz); }
      else { bx(S, px + 0.2, 1.3 + hh + 0.15, pz, 1.6, 0.9, 1.4, 0x7a7c72, a + 0.5, { j: 0.15 }, 0.2, 0.3); cy(S, px + Math.sin(a + 0.6) * 4.0, 0.9, pz + Math.cos(a + 0.6) * 4.0, 1.0, 1.1, 3.6, 0x84867c, 8, { j: 0.08 }, 0, 1.45); cols.push([px + Math.sin(a + 0.6) * 4.0, pz + Math.cos(a + 0.6) * 4.0, 1.0]); }
      moss(px, 1.5 + hh * 0.5, pz, 1.2, hh * 0.3, 1.15); tuft(px + 1.2, 1.4, pz, 1.1);
      cols.push([px, pz, 1.35]);
    }
    for (let i = 0; i < 16; i++) { const a = rnd() * 2 * PI, r = 14 + rnd() * 12, s = 0.7 + rnd() * 1.6; if (hyp(Math.sin(a) * r, Math.cos(a) * r - 17) < 6) continue; sp(S, Math.sin(a) * r, s * 0.3, Math.cos(a) * r, s, s * 0.7, s, rnd() > 0.5 ? 0x77796f : 0x5d5f58, { j: 0.2, gy: -1 }); if (s > 1.1) cols.push([Math.sin(a) * r, Math.cos(a) * r, s * 0.85]); if (i % 3 === 0) moss(Math.sin(a) * r, s * 0.7, Math.cos(a) * r, s * 0.7, 0.2, s * 0.7); }
    /* ---- sulur menjuntai (tabung hijau) ---- */
    const vines = []; for (const sx of [-1, 1]) { vines.push([[sx * 8.3, CY + 4.0, 0.6], [sx * 8.9, CY + 1.0, 1.0], [sx * 8.6, CY - 3.0, 1.8], [sx * 8.0, CY - 7.0, 2.6]]); vines.push([[sx * 5.6, CY + 4.8, 1.4], [sx * 5.9, CY + 2.0, 2.4], [sx * 6.0, CY - 2.0, 2.0]]); vines.push([[sx * 1.9, HY - 2.9, HZ + 1.0], [sx * 3.0, HY - 5.0, HZ + 1.6], [sx * 3.3, HY - 8.0, 2.8]]); }
    vines.push([[3, TOP + 9.5, 7.2], [3.4, TOP + 5.0, 7.5], [3.2, TOP + 0.5, 8.4]]);
    vines.forEach(function (pts) {
      const curve = new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); })), tg = ni(new T.TubeGeometry(curve, 10, 0.13, 5, false));
      MS.add(tg, new T.Matrix4(), 0x3f7a30, { ao: false }); for (let k = 0; k <= 10; k++) { const p = curve.getPoint(k / 10); sp(MS, p.x + (rnd() - 0.5) * 0.3, p.y, p.z + 0.1, 0.22 + rnd() * 0.12, 0.1, 0.18, rnd() > 0.5 ? 0x5aa83a : 0x3f8a30, { ao: false, w: 5, h: 4 }); }
    });
    /* ---- NEXUS CORE (kristal zamrud raksasa) ---- */
    const core = new T.Group(); core.position.set(0, CY + 0.7, 4.7); core.name = 'NexusCore'; g.add(core);
    const shellM = new T.MeshPhongMaterial({ color: 0x0f9a58, emissive: 0x06703c, specular: 0x9affc8, shininess: 90, transparent: true, opacity: 0.8, flatShading: true }); shellM.userData.w21own = true;
    const shell = new T.Group(); shell.userData.w21 = true; core.add(shell);
    [[gCyl(1, 6), M(0, 0, 0, 1.45, 3.4, 1.45)], [gCyl(0.001, 6), M(0, 2.55, 0, 1.45, 1.9, 1.45)], [gCyl(0.001, 6), M(0, -2.55, 0, 1.45, 1.9, 1.45, PI, 0, 0)]].forEach(function (d) { const m = new T.Mesh(d[0], shellM); m.applyMatrix4(d[1]); m.userData.shadowRole = 'none'; m.userData.w21 = true; shell.add(m); });
    [[0.9, 0.4, 0.9, 1.1, 0.5, 0.2], [-0.85, -0.3, 0.7, 0.9, 0.55, -0.25]].forEach(function (q) { const m = new T.Mesh(gCyl(0.001, 5), shellM); m.applyMatrix4(M(q[0], q[1], q[2], 0.45, q[3] * 1.6, 0.45, q[4], 0, q[5])); m.userData.w21 = true; shell.add(m); });   /* serpihan kristal kecil */
    const innerM = new T.MeshBasicMaterial({ color: 0x7affc4, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false }); innerM.userData.w21own = true;
    const inner = new T.Mesh(gOct(), innerM); inner.scale.set(0.7, 1.7, 0.7); inner.userData.w21 = true; core.add(inner);
    const inner2 = new T.Mesh(gOct(), innerM); inner2.scale.set(0.5, 1.1, 0.5); inner2.rotation.y = 0.8; inner2.userData.w21 = true; core.add(inner2);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: TEX.glowG, color: 0x50ffb0, transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending })); halo.scale.set(10, 10, 1); halo.userData.w21 = true; core.add(halo);
    const ringM = new T.MeshBasicMaterial({ map: TEX.ring, color: 0x70ffc0, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }); ringM.userData.w21own = true; TEX.ring.repeat.set(2, 1);
    const ring = new T.Mesh(new T.CylinderGeometry(4.3, 4.3, 0.9, 32, 1, true), ringM); ring.position.y = -0.3; ring.userData.w21 = true; core.add(ring);
    const socketM = new T.MeshBasicMaterial({ map: TEX.socket, color: 0x60ffb8, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending }); socketM.userData.w21own = true;
    const sock = new T.Mesh(new T.PlaneGeometry(7.6, 7.6), socketM); sock.position.set(0, CY + 0.7, 3.42); sock.userData.w21 = true; g.add(sock);
    cy(D, 0, CY + 0.7, 3.1, 3.9, 4.0, 0.7, 0x3c4038, 20, { ao: false }, PI / 2);           /* cincin dudukan di dada */
    const gh = new T.Sprite(new T.SpriteMaterial({ map: TEX.glowG, color: 0x2ee890, transparent: true, opacity: 0.22, depthWrite: false, blending: T.AdditiveBlending })); gh.scale.set(24, 18, 1); gh.position.set(0, CY - 1.0, 3.6); gh.userData.w21 = true; g.add(gh);   /* cahaya lembut ke dada & tangan */
    const gg = new T.Mesh(new T.CircleGeometry(15, 24), new T.MeshBasicMaterial({ map: TEX.glowG, color: 0x2ee890, transparent: true, opacity: 0.16, depthWrite: false, blending: T.AdditiveBlending })); gg.material.userData.w21own = true; gg.rotation.x = -PI / 2; gg.position.set(0, TOP + 0.2, 6); gg.userData.w21 = true; g.add(gg);   /* pendar di dek */
    const NP = 40, pg = new T.BufferGeometry(), pp = new Float32Array(NP * 3), ph = []; for (let i = 0; i < NP; i++) ph.push([rnd() * 6.283, rnd(), 0.5 + rnd() * 1.6]);
    pg.setAttribute('position', new T.BufferAttribute(pp, 3));
    const pts = new T.Points(pg, new T.PointsMaterial({ color: 0x50e8a0, map: TEX.glowG, size: 0.55, transparent: true, opacity: 0.6, depthWrite: false, blending: T.AdditiveBlending })); pts.material.userData.w21own = true; pts.frustumCulled = false; pts.userData.w21 = true; g.add(pts);
    /* ---- rakit mesh ---- */
    const roles = [[S, 'castHigh'], [D, 'none'], [MS, 'none'], [GL, 'none']], meshes = [];
    roles.forEach(function (r) { if (r[0].P.length) { const m = r[0].mesh(r[1]); g.add(m); meshes.push(m); } });
    g.userData.tris = S.tris + D.tris + MS.tris + GL.tris;
    const sc = G.scene; sc.add(g); g.updateMatrixWorld(true);
    /* ---- collision (visual = collider): dek bisa dijalani, tiang/pedestal/batu solid ---- */
    const HP = 10.65;
    lineColl(cols, -HP, -HP, HP, -HP, 1.5, 1.05); lineColl(cols, -HP, -HP, -HP, HP, 1.5, 1.05); lineColl(cols, HP, -HP, HP, HP, 1.5, 1.05);
    lineColl(cols, -HP, HP, -5.4, HP, 1.5, 1.05); lineColl(cols, 5.4, HP, HP, HP, 1.5, 1.05);
    lineColl(cols, -5.35, HP, -5.35, HP + SL, 1.5, 0.7); lineColl(cols, 5.35, HP, 5.35, HP + SL, 1.5, 0.7);
    lineColl(cols, -8.9, -8.9, 8.9, -8.9, 1.4, 0.95); lineColl(cols, -8.9, -8.9, -8.9, 8.9, 1.4, 0.95); lineColl(cols, 8.9, -8.9, 8.9, 8.9, 1.4, 0.95); lineColl(cols, -8.9, 8.9, 8.9, 8.9, 1.4, 0.95);
    cols.push([0, 0, 8.0]); [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5], [6.5, 6.5]].forEach(function (p) { cols.push([p[0], p[1], 2.2]); });
    pushCols(cols, toW);
    const topY = best.y + TOP;
    const inLocal = function (x, z) { const dx = x - best.x, dz = z - best.z; return [dx * cs - dz * sn, dx * sn + dz * cs]; };
    const g0 = H(toW(0, HP + SL).x, toW(0, HP + SL).z);
    W21.zones.push(function (x, z) {
      const l = inLocal(x, z), lx = l[0], lz = l[1];
      if (Math.abs(lx) < 10.7 && Math.abs(lz) < 10.7) return topY;
      if (Math.abs(lx) < 5.4 && lz >= 10.7 && lz < 10.7 + SL) { const t = (lz - 10.7) / SL; return topY + (Math.min(g0, topY) - topY) * t; }
      return null;
    });
    camBlock(function (x, y, z) { const l = inLocal(x, z), ax = Math.abs(l[0]), az = Math.abs(l[1]), h = y - best.y; return (ax < 8.9 && az < 8.9 && h < TOP + 2.6) || (ax < 7.9 && az < 7.9 && h < TOP + 10.6) || (ax < 9.8 && az < 5.0 && h > TOP + 10.0 && h < TOP + 27) || (ax < 3.2 && az < 3.2 && h >= TOP + 27 && h < TOP + 34); });
    /* ---- animasi (hanya saat dekat) ---- */
    let t = 0;
    G.register({ name: 'imam21', update: function (dt) {
      const P = J.Story && J.Story.C ? J.Story.C.Player.pos : null; if (!P || hyp(P.x - best.x, P.z - best.z) > 140) return;
      t += dt; const k = 0.5 + 0.5 * Math.sin(t * 1.2);
      innerM.opacity = 0.55 + 0.35 * k; inner.scale.set(0.62 + 0.14 * k, 1.5 + 0.35 * k, 0.62 + 0.14 * k); inner.rotation.y += dt * 0.5; inner2.rotation.y -= dt * 0.8;
      shellM.emissive.setRGB(0.02 + 0.03 * k, 0.36 + 0.12 * k, 0.17 + 0.07 * k); halo.material.opacity = 0.38 + 0.25 * k; halo.scale.setScalar(9 + 1.6 * k); gh.material.opacity = 0.14 + 0.12 * k;
      ring.rotation.y += dt * 0.35; ringM.opacity = 0.35 + 0.3 * k; socketM.opacity = 0.45 + 0.35 * k; runeMat.opacity = 0.35 + 0.35 * k; core.position.y = CY + 0.7 + Math.sin(t * 0.9) * 0.08;
      for (let i = 0; i < NP; i++) { const u = (t * 0.12 * ph[i][2] + ph[i][1]) % 1, a = ph[i][0] + t * 0.3; pp[i * 3] = Math.cos(a) * (1.2 + u * 3.2); pp[i * 3 + 1] = CY - 2.5 + u * 8; pp[i * 3 + 2] = 4.7 + Math.sin(a) * (1.2 + u * 3.2); }
      pg.attributes.position.needsUpdate = true;
    } });
    W21.statue = { group: g, x: best.x, z: best.z, y: best.y, ry: ry, topY: topY, emerald: core, core: core, plaque: plq, takeable: false, CY: CY, HY: HY, colliders: cols.length, tris: g.userData.tris, meshes: meshes.length, toW: toW, SL: SL };
  }

  /* ============================== RUMAH PRIBADI: FANTASY ADVENTURER SANCTUARY ============================== */
  function buildHouse() {
    const G = J.Game, H = W21.baseH || G.heightAt, W = 26, D = 20, HW = W / 2, HD = D / 2, HH = 6.4, WH = 3.5;
    let site = null; const cand = []; for (let r = 48; r <= 150; r += 5) for (let a = 0; a < 36; a++) cand.push([Math.cos(a / 36 * 6.283) * r, Math.sin(a / 36 * 6.283) * r]);
    const tryFit = function (x, z) {
      let mn = 99, mx = -99; for (let u = -1.2; u <= 1.2; u += 0.6) for (let v = -1.3; v <= 2.2; v += 0.5) { const q = H(x + u * HW, z + v * HD); mn = Math.min(mn, q); mx = Math.max(mx, q); if (q < 1.6) return null; if (J.World.riverInfo && J.World.riverInfo(x + u * HW, z + v * HD)) return null; }
      if (mx - mn > 1.5) return null;
      if (G.colliders.some(function (c) { return !c.v21 && hyp(c.x - x, c.z - z) < 22 + c.r && c.r > 0.4; })) return null;
      return { x: x, z: z, y: mx };
    };
    for (let i = 0; i < cand.length && !site; i++) site = tryFit(cand[i][0], cand[i][1]);
    if (!site) site = { x: -75, z: 75, y: Math.max(2, H(-75, 75)) };
    const ry = Math.atan2(-site.x, -site.z), sn = Math.sin(ry), cs = Math.cos(ry), FY = site.y + 0.35;     /* lantai rumah di atas tanah (fondasi batu) */
    const toW = function (lx, lz) { return { x: site.x + lx * cs + lz * sn, z: site.z - lx * sn + lz * cs }; };
    const inLocal = function (x, z) { const dx = x - site.x, dz = z - site.z; return [dx * cs - dz * sn, dx * sn + dz * cs]; };
    const g = new T.Group(); g.name = 'PlayerHouse21'; g.position.set(site.x, FY, site.z); g.rotation.y = ry;
    /* material: dinding (shell) bisa memudar saat pemain di dalam; interior/atap terpisah */
    const mkS = function (map, us, tr) { const m = lamM(map, tr ? { transparent: true, opacity: 1 } : {}); m.userData.w21own = true; return new Batch(m, us); };
    const stoneS = mkS(TEX.stone, 0.3, true), plasS = mkS(TEX.plaster, 0.25, true), woodS = mkS(TEX.wood, 0.4, true);
    const roofB = mkS(TEX.shingle, 0.16), stoneB = mkS(TEX.stone, 0.3), woodB = mkS(TEX.wood, 0.4), floorB = mkS(TEX.floor, 0.22), clothB = mkS(null, 1), plantB = mkS(null, 1);
    const glowMat = new T.MeshBasicMaterial({ vertexColors: true }); glowMat.userData.w21own = true; const glowB = new Batch(glowMat, 1);
    const shellMats = [stoneS.mat, plasS.mat, woodS.mat], solids = [];
    const solid = function (x, z, r) { solids.push([x, z, r]); };
    const ST = 0x8c8a80, STD = 0x6a6962, WD = 0x6a4a30, WDD = 0x3e2a1a, PL = 0xe0d3b0, MOSS = 0x4f7a34;
    /* ---- fondasi + lantai ---- */
    bx(stoneB, 0, -1.6, 0, W + 1.6, 3.6, D + 1.6, STD, 0, { gy: -4, sub: 2, j: 0.05 }); bx(stoneB, 0, -0.1, 0, W + 1.0, 0.5, D + 1.0, 0x9a988e, 0, { ao: false });
    bx(floorB, 0, 0.2, 0, W - 0.2, 0.12, D - 0.2, 0xffffff, 0, { ao: false, t: 0.05 });
    /* ---- dinding luar ---- */
    function tframe(x1, z1, x2, z2, h, th, y0) {   /* rangka kayu (balok tegak, tie-beam, tangga silang) di kedua sisi dinding */
      const L = hyp(x2 - x1, z2 - z1), ang = Math.atan2(x2 - x1, z2 - z1), n = Math.max(1, Math.round(L / 2.8)), ux = (x2 - x1) / L, uz = (z2 - z1) / L;
      const P = function (u, y, w, hh, d, rz) { const cx = x1 + ux * u, cz = z1 + uz * u; woodS.add(gBox(1), M(cx, y, cz, d, hh, w, 0, ang, rz || 0), WDD, { ao: false }); };
      for (let i = 0; i <= n; i++) P(L * i / n, (y0 + h) / 2, 0.32, h - y0, th + 0.16);
      P(L / 2, y0 + 0.1, L, 0.3, th + 0.18); P(L / 2, h - 0.15, L, 0.32, th + 0.18);
      for (let i = 0; i < n; i += 1) if ((i + (x1 > 0 ? 1 : 0)) % 2 === 0) { const u0 = L * i / n, u1 = L * (i + 1) / n, dh = h - y0 - 0.5, dl = hyp(u1 - u0, dh), a2 = Math.atan2(u1 - u0, dh); const cx = x1 + ux * (u0 + u1) / 2, cz = z1 + uz * (u0 + u1) / 2; woodS.add(gBox(1), M(cx, y0 + 0.25 + dh / 2, cz, th + 0.1, dl, 0.22, 0, ang + PI / 2, a2 * 0 + 0), WDD, { ao: false }); }
    }
    function wall(x1, z1, x2, z2, h, th, o) {
      o = o || {}; const L = hyp(x2 - x1, z2 - z1), ang = Math.atan2(x2 - x1, z2 - z1), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2, sb = Math.min(1.7, h * 0.45);
      stoneS.add(gBox(2), M(cx, sb / 2 + 0.2, cz, th + 0.28, sb, L, 0, ang, 0), 0x8d8b80, { j: 0.04, gy: 0 });                                 /* kaki batu alam */
      for (let i = 0; i < Math.floor(L / 1.6); i++) { const u = (i + 0.5) / Math.floor(L / 1.6) - 0.5; stoneS.add(gBox(1), M(cx + Math.sin(ang) * u * L + rnd() * 0.1, 0.3 + rnd() * sb, cz + Math.cos(ang) * u * L, th + 0.42, 0.45 + rnd() * 0.3, 0.8 + rnd() * 0.5, 0, ang, 0), rnd() > 0.5 ? 0x9a988c : 0x77756c, { gy: 0 }); }   /* batu menonjol */
      plasS.add(gBox(1), M(cx, (sb + 0.2 + h) / 2, cz, th, h - sb - 0.2, L, 0, ang, 0), PL, { gy: 0 });                                               /* plester */
      if (!o.noFrame) tframe(x1, z1, x2, z2, h, th, sb + 0.2);
      const n = Math.max(1, Math.ceil(L / 0.8)); for (let i = 0; i <= n; i++) solid(x1 + (x2 - x1) * i / n, z1 + (z2 - z1) * i / n, 0.55);
    }
    /* belakang & samping & depan sayap */
    wall(-HW, -HD, HW, -HD, WH + 0.0, 0.55, { noFrame: false }); wall(-HW, -HD, -HW, HD, WH, 0.55); wall(HW, -HD, HW, HD, WH, 0.55);
    wall(-HW, HD, -6, HD, WH, 0.55); wall(6, HD, HW, HD, WH, 0.55);
    /* aula (lebih tinggi): dinding belakang atas, depan dengan pintu melengkung */
    plasS.add(gBox(1), M(0, (WH + HH) / 2, -HD, 12.4, HH - WH, 0.55), PL, { ao: false }); tframe(-6, -HD, 6, -HD, HH, 0.55, WH);
    wall(-6, HD, -2.45, HD, HH, 0.6); wall(2.45, HD, 6, HD, HH, 0.6);
    for (const sx of [-1, 1]) { stoneB.add(gBox(1), M(sx * 2.05, 1.9, HD + 0.02, 0.7, 3.7, 0.9), ST, { j: 0.03 }); solid(sx * 2.0, HD, 0.4); }          /* tiang pintu */
    for (let i = 0; i < 6; i++) { solid(-6 + (6 - 2.45) * i / 5, HD, 0.55); solid(6 - (6 - 2.45) * i / 5, HD, 0.55); }
    solid(-1.7, HD, 0.5); solid(1.7, HD, 0.5);
    const archShape = new T.Shape(); archShape.moveTo(-2.45, 3.3); archShape.lineTo(-1.7, 3.3); archShape.absarc(0, 3.3, 1.7, PI, 0, true); archShape.lineTo(2.45, 3.3); archShape.lineTo(2.45, HH); archShape.lineTo(-2.45, HH); archShape.lineTo(-2.45, 3.3);
    const archG = new T.ExtrudeGeometry(archShape, { depth: 0.6, bevelEnabled: false, curveSegments: 14 }); plasS.add(archG, M(0, 0, HD - 0.3), PL, { ao: false });
    for (let i = 0; i <= 12; i++) { const a = PI * i / 12, r = 2.05; stoneS.add(gBox(1), M(Math.cos(a) * r, 3.3 + Math.sin(a) * r, HD + 0.34, 0.62, 0.72, 0.5, 0, 0, a - PI / 2), i === 6 ? 0xb8b6a8 : (i % 2 ? 0x8c8a80 : 0x9e9c90), { ao: false }); }   /* batu busur */
    glowB.add(gSph(6, 5), M(0, 5.6, HD + 0.62, 0.28, 0.4, 0.12), 0x40f0a0, { ao: false });                                                                            /* batu kunci bersinar */
    /* segitiga gable depan & belakang aula + jendela bundar */
    plasS.add(triPrism(12.4, 4.7, 0.6), M(0, HH, HD - 0.0), PL, { ao: false }); plasS.add(triPrism(12.4, 4.7, 0.6), M(0, HH, -HD), PL, { ao: false });
    for (const z of [HD + 0.17, -HD - 0.17]) { woodS.add(triPrism(12.7, 0.3, 0.5), M(0, HH - 0.1, z), WDD, { ao: false }); for (const sx of [-1, 1]) woodS.add(gBox(1), M(sx * 3.15, HH + 2.25, z, 6.9, 0.3, 0.3, 0, 0, sx * -0.6), WDD, { ao: false }); woodS.add(gBox(1), M(0, HH + 2.35, z, 0.32, 4.6, 0.3), WDD, { ao: false }); }
    glowB.add(gCyl(1, 14), M(0, HH + 2.2, HD + 0.32, 0.95, 0.12, 0.95, PI / 2, 0, 0), 0xffc060, { ao: false }); woodS.add(ni(new T.TorusGeometry(1, 0.13, 6, 16)), M(0, HH + 2.2, HD + 0.36, 1.0, 1.0, 1.0), WDD, { ao: false });
    glowB.add(gCyl(1, 14), M(0, HH + 2.2, -HD - 0.32, 0.95, 0.12, 0.95, PI / 2, 0, 0), 0xffc060, { ao: false });
    /* partisi interior */
    const inner = function (x1, z1, x2, z2, h) { wall(x1, z1, x2, z2, h, 0.38, { noFrame: true }); };
    for (const x of [-6, 6]) { inner(x, -HD, x, -6.7, HH); inner(x, -3.3, x, 3.3, HH); inner(x, 6.7, x, HD, HH); for (const zc of [-5, 5]) { plasS.add(gBox(1), M(x, (3.3 + HH) / 2 + 0.0, zc, 0.38, HH - 3.3, 3.4), PL, { ao: false }); woodS.add(gBox(1), M(x, 3.35, zc, 0.5, 0.3, 3.6), WDD, { ao: false }); for (const q of [-1.7, 1.7]) woodS.add(gBox(1), M(x, 1.65, zc + q, 0.5, 3.3, 0.3), WDD, { ao: false }); } }
    inner(-HW, 0, -6, 0, WH); inner(6, 0, HW, 0, WH);
    /* jendela dengan bingkai tebal + kaca hangat */
    function win(x, y, z, ang, w, h) {
      const f = function (ox, oy, ow, oh) { const c = Math.cos(ang), s = Math.sin(ang); woodS.add(gBox(1), M(x + c * ox + s * 0.0, y + oy, z - s * ox, ow, oh, 0.38, 0, ang, 0), WDD, { ao: false }); };
      glowB.add(gBox(1), M(x, y, z, w, h, 0.12, 0, ang, 0), 0xffc468, { ao: false });
      f(0, h / 2 + 0.1, w + 0.5, 0.22); f(0, -h / 2 - 0.1, w + 0.7, 0.26); f(-w / 2 - 0.1, 0, 0.22, h + 0.4); f(w / 2 + 0.1, 0, 0.22, h + 0.4); f(0, 0, 0.1, h); f(0, 0, w, 0.1);
      stoneS.add(gBox(1), M(x + Math.sin(ang) * 0.0, y - h / 2 - 0.3, z + Math.cos(ang) * 0.16, w + 0.8, 0.18, 0.5, 0, ang, 0), 0x9a988e, { ao: false });
    }
    [-10, -3.2, 3.2, 10].forEach(function (x) { if (Math.abs(x) > 4) win(x, 2.2, HD + 0.32, 0, 1.5, 1.4); }); win(-4.0, 4.9, HD + 0.36, 0, 0.9, 0.9); win(4.0, 4.9, HD + 0.36, 0, 0.9, 0.9);
    [-6, 6].forEach(function (z) { win(-HW - 0.32, 2.1, z, PI / 2, 1.5, 1.4); win(HW + 0.32, 2.1, z, PI / 2, 1.5, 1.4); }); win(-4, 2.2, -HD - 0.32, PI, 1.4, 1.4); win(4, 2.2, -HD - 0.32, PI, 1.4, 1.4); win(-10, 2.2, -HD - 0.32, PI, 1.4, 1.4);
    /* ---- atap bertingkat ---- */
    const roofG = new T.Group(); roofG.name = 'roof21';
    const rb = new Batch(roofB.mat, 0.16), rw = new Batch(woodB.mat, 0.4), rs = new Batch(stoneB.mat, 0.3);
    const RIDGE = HH + 4.7;
    for (const sx of [-1, 1]) {
      slab(rb, sx * 0.0, RIDGE + 0.1, sx * 7.2, HH - 0.55, 0, D + 2.6, 0.42, 0x8a3a2a, { ao: false, t: 0.35, us: 1 });
      /* tail kasau + papan pinggir */
      for (let i = 0; i < 11; i++) { const z = -HD - 1 + i * 2.2; rw.add(gBox(1), M(sx * 7.15, HH - 0.7, z, 0.4, 0.3, 0.3, 0, 0, sx * 0.0), WDD, { ao: false }); rw.add(gBox(1), M(sx * 3.5, (RIDGE + HH) / 2 - 0.2, z, 7.9, 0.2, 0.22, 0, 0, sx * -0.6), WDD, { ao: false }); }
      /* atap sayap (lean-to) */
      slab(rb, sx * 6.0, HH - 1.05, sx * 14.0, WH + 0.35, 0, D + 1.8, 0.4, 0x7d3426, { ao: false, t: 0.35 });
      for (let i = 0; i < 10; i++) rw.add(gBox(1), M(sx * 13.9, WH + 0.15, -HD - 0.6 + i * 2.3, 0.45, 0.3, 0.3), WDD, { ao: false });
      /* dormer di atap sayap depan */
      const dx = sx * 10.2; rs.add(gBox(1), M(dx, WH + 1.3, HD - 2.2, 2.4, 1.6, 1.8), PL, { ao: false }); rw.add(gBox(1), M(dx, WH + 1.3, HD - 1.28, 1.5, 1.0, 0.1), WDD, { ao: false });
      slab(rb, dx - 1.5, WH + 1.9, dx, WH + 2.9, HD - 2.2, 2.4, 0.2, 0x8a3a2a, { ao: false }); slab(rb, dx, WH + 2.9, dx + 1.5, WH + 1.9, HD - 2.2, 2.4, 0.2, 0x8a3a2a, { ao: false });
      glowB.add(gBox(1), M(dx, WH + 1.3, HD - 1.3, 1.1, 0.8, 0.08), 0xffc468, { ao: false });
    }
    rb.add(gBox(1), M(0, RIDGE + 0.28, 0, 0.9, 0.42, D + 2.6), 0x5a2a20, { ao: false });                    /* bubungan */
    for (let i = 0; i < 6; i++) rs.add(gCyl(0.6, 6), M(0, RIDGE + 0.6, -HD - 0.8 + i * (D + 1.6) / 5, 0.28, 0.4, 0.28), 0x9a988e, { ao: false });
    rs.add(gSph(8, 6), M(0, RIDGE + 1.3, HD + 1.3, 0.35, 0.6, 0.35), 0x50e8a0, { ao: false });
    /* atap teras kecil (pelana) */
    slab(rb, 0, HH - 0.6, 4.8, HH - 2.2, HD + 1.7, 3.8, 0.3, 0x8a3a2a, { ao: false }); slab(rb, 0, HH - 0.6, -4.8, HH - 2.2, HD + 1.7, 3.8, 0.3, 0x8a3a2a, { ao: false });
    rw.add(gBox(1), M(0, HH - 0.55, HD + 1.7, 0.3, 0.3, 3.9), WDD, { ao: false });
    /* menara bundar dengan balkon + atap kerucut */
    const TX = HW + 1.2, TZ = -HD - 0.8, TR = 3.7, TH = 12.5;
    stoneB.add(gCyl(0.92, 14), M(TX, TH / 2 - 0.5, TZ, TR, TH + 1, TR), 0x8a887e, { j: 0.05, gy: 0 });
    for (let i = 0; i < 4; i++) stoneB.add(gCyl(1.0, 14), M(TX, 2 + i * 3, TZ, TR + 0.15, 0.35, TR + 0.15), 0x6e6c64, { ao: false });
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.8; glowB.add(gBox(1), M(TX + Math.sin(a) * (TR - 0.05), 4 + (i % 2) * 3.4, TZ + Math.cos(a) * (TR - 0.05), 0.5, 1.5, 0.15, 0, a, 0), 0xffc468, { ao: false }); }
    stoneB.add(gCyl(1.0, 16), M(TX, 9.3, TZ, TR + 1.0, 0.35, TR + 1.0), 0x7a786f, { ao: false }); woodB.add(gCyl(1.0, 16), M(TX, 9.0, TZ, TR + 0.9, 0.4, TR + 0.9), WD, { ao: false });
    for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; woodB.add(gBox(1), M(TX + Math.sin(a) * (TR + 0.95), 9.9, TZ + Math.cos(a) * (TR + 0.95), 0.14, 1.0, 0.14), WDD, { ao: false }); }
    woodB.add(gCyl(1.0, 16), M(TX, 10.4, TZ, TR + 1.0, 0.12, TR + 1.0), WDD, { ao: false });
    roofB.add(gCyl(0.02, 14), M(TX, TH + 3.2, TZ, TR + 1.5, 6.2, TR + 1.5), 0x8a3a2a, { ao: false, t: 0.3 });
    glowB.add(gOct(), M(TX, TH + 6.8, TZ, 0.45, 0.9, 0.45), 0x40f0a0, { ao: false });
    for (let i = 0; i < 3; i++) stoneB.add(gBox(1), M(TX + Math.sin(i * 2.1 + 0.3) * (TR - 0.1), 11.0, TZ + Math.cos(i * 2.1 + 0.3) * (TR - 0.1), 0.6, 0.5, 0.5, 0, i * 2.1, 0), 0x777777, { ao: false });
    const ringN = Math.ceil(2 * PI * TR / 1.1); for (let i = 0; i < ringN; i++) { const a = i / ringN * 2 * PI, px = TX + Math.cos(a) * TR, pz = TZ + Math.sin(a) * TR; if (Math.abs(px) < HW - 1 && Math.abs(pz) < HD - 1) continue; solid(px, pz, 0.6); }
    /* cerobong batu besar + asap */
    stoneB.add(gBox(2), M(0, 7.0, -HD - 1.0, 3.2, 14.0, 2.0), 0x84827a, { j: 0.05, gy: 0 }); stoneB.add(gBox(1), M(0, 14.2, -HD - 1.0, 3.8, 0.7, 2.6), 0x9a988e, { ao: false });
    stoneB.add(gBox(1), M(-0.8, 14.9, -HD - 1.0, 1.0, 0.8, 1.0), 0x6e6c64, { ao: false }); stoneB.add(gBox(1), M(0.8, 14.9, -HD - 1.0, 1.0, 0.8, 1.0), 0x6e6c64, { ao: false });
    for (let i = 0; i < 5; i++) solid(-1.4 + i * 0.7, -HD - 1.0, 0.7);
    /* ---- teras, tiang berukir, pagar, tangga batu ---- */
    const PZ = HD + 2.9, SL = 4.4;
    woodB.add(gBox(1), M(0, 0.15, HD + 1.7, 9.6, 0.4, 3.4), 0x7a5a3a, { ao: false }); stoneB.add(gBox(2), M(0, -1.2, HD + 1.7, 10.2, 2.8, 3.8), STD, { gy: -3, j: 0.04 });
    for (const sx of [-1, 1]) {
      cy(woodB, sx * 4.4, 2.4, PZ - 0.4, 0.34, 0.4, 4.6, WD, 8, { gy: 0 }); bx(stoneB, sx * 4.4, 0.5, PZ - 0.4, 1.1, 0.9, 1.1, ST, 0, { gy: 0 }); bx(woodB, sx * 4.4, 4.8, PZ - 0.4, 0.9, 0.36, 0.9, WDD, 0, { ao: false });
      limb(woodB, [sx * 4.4, 4.3, PZ - 0.4], [sx * 3.0, 5.2, PZ - 0.4], 0.14, 0.12, WDD, { ao: false });
      solid(sx * 4.4, PZ - 0.4, 0.5);
      /* ukiran rune di tiang & lentera */
      glowB.add(gBox(1), M(sx * 4.4, 3.2, PZ - 0.04, 0.16, 0.9, 0.05), 0x40f0a0, { ao: false }); glowB.add(gSph(8, 6), M(sx * 4.9, 3.6, PZ + 0.1, 0.24, 0.3, 0.24), 0xffc468, { ao: false }); woodB.add(gBox(1), M(sx * 4.9, 3.95, PZ + 0.1, 0.1, 0.5, 0.1), WDD, { ao: false });
      bx(woodB, sx * 4.4, 1.05, HD + 1.7, 0.12, 0.12, 3.4, WDD, 0, { ao: false }); bx(woodB, sx * 4.4, 0.7, HD + 1.7, 0.1, 0.5, 3.0, WD, 0, { ao: false });   /* pagar samping */
    }
    lineColl(solids, -4.4, HD + 0.6, -4.4, PZ - 0.4, 0.9, 0.35); lineColl(solids, 4.4, HD + 0.6, 4.4, PZ - 0.4, 0.9, 0.35);
    for (const sx of [-1, 1]) { bx(woodB, sx * 3.3, 1.0, PZ - 0.4, 2.2, 0.12, 0.12, WDD, 0, { ao: false }); for (let i = 0; i < 4; i++) bx(woodB, sx * (2.3 + i * 0.6), 0.65, PZ - 0.4, 0.1, 0.8, 0.1, WD, 0, { ao: false }); lineColl(solids, sx * 2.5, PZ - 0.4, sx * 4.2, PZ - 0.4, 0.9, 0.35); }
    for (let i = 0; i < 6; i++) bx(stoneB, 0, 0.2 - i * 0.12 - 0.0, PZ + 0.35 + (i + 0.5) * SL / 6, 5.4, 0.36 + i * 0.0, SL / 6 + 0.06, 0x94928a, 0, { gy: -2, j: 0.01 });
    for (let i = 0; i < 6; i++) { bx(stoneB, 0, -i * 0.12 - 0.35, PZ + 0.35 + (i + 0.5) * SL / 6, 5.2, 0.2 + i * 0.0, SL / 6 + 0.02, 0x7a786f, 0, { gy: -2 }); }
    for (const sx of [-1, 1]) { stoneB.add(gBox(2), M(sx * 3.0, -0.3, PZ + 0.35 + SL / 2, 0.7, 1.6, SL + 0.4), 0x7d7b72, { gy: -2, j: 0.03 }); lineColl(solids, sx * 3.1, PZ + 0.2, sx * 3.1, PZ + 0.5 + SL, 0.9, 0.35); glowB.add(gSph(8, 6), M(sx * 3.0, 1.7, PZ + 0.6 + SL, 0.26, 0.32, 0.26), 0xffc468, { ao: false }); woodB.add(gCyl(0.8, 6), M(sx * 3.0, 0.9, PZ + 0.6 + SL, 0.1, 1.6, 0.1), WDD, { ao: false }); }
    /* ---- ornamen: kristal, tanaman, rambat, pot ---- */
    const crystal = function (x, z, s) { for (let k = 0; k < 4; k++) { const a = k * 1.7 + rnd(); glowB.add(gCyl(0.001, 5), M(x + Math.sin(a) * 0.5 * s, 0.5 * s, z + Math.cos(a) * 0.5 * s, 0.3 * s, (1.1 + rnd() * 1.2) * s, 0.3 * s, Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3), k % 2 ? 0x30d890 : 0x40f0b0, { ao: false }); } stoneB.add(gSph(6, 5), M(x, 0.1, z, 0.9 * s, 0.4 * s, 0.9 * s), 0x77756c, { j: 0.15 }); };
    const ground = function (lx, lz) { const w = toW(lx, lz); return H(w.x, w.z) - FY; };
    const bush = function (lx, lz, s) { const y = Math.max(ground(lx, lz), -1.2); for (let k = 0; k < 3; k++) sp(plantB, lx + (rnd() - 0.5) * s, y + s * 0.5, lz + (rnd() - 0.5) * s, s * (0.55 + rnd() * 0.3), s * 0.5, s * (0.55 + rnd() * 0.3), [0x2f6a3a, 0x3f8a4a, 0x56a05a, 0x2a5a48][(rnd() * 4) | 0], { j: 0.12, w: 6, h: 5, gy: y }); };
    [[-HW - 1.6, -HD + 4], [-HW - 1.4, 2], [-HW - 1.8, 8], [HW + 1.5, 2], [HW + 1.6, 7], [-7.5, HD + 1.3], [7.5, HD + 1.3], [-11, HD + 1.2], [11, HD + 1.2], [0, -HD - 3.8], [-8, -HD - 2.0], [8.2, -HD - 3.2]].forEach(function (p) { bush(p[0], p[1], 1.2 + rnd() * 0.5); });
    crystal(-6.6, HD + 3.4, 0.9); crystal(6.8, HD + 3.0, 0.8); crystal(-HW - 1.0, -2, 0.7); crystal(HW + 1.2, 4, 0.8);
    for (const sx of [-1, 1]) {   /* pot tanaman + bunga di dekat pintu */
      for (let k = 0; k < 2; k++) { const px = sx * (5.6 + k * 1.2), pz = HD + 1.0 + k * 0.3; cy(stoneB, px, 0.55, pz, 0.45, 0.35, 0.7, 0x9a6a4a, 8, { gy: 0 }); sp(plantB, px, 1.1, pz, 0.5, 0.45, 0.5, 0x3f8a4a, { j: 0.1, w: 6, h: 5 }); for (let f = 0; f < 4; f++) glowB.add(gSph(5, 4), M(px + (rnd() - 0.5) * 0.7, 1.25 + rnd() * 0.3, pz + (rnd() - 0.5) * 0.7, 0.1, 0.1, 0.1), [0xff6a8a, 0xffd060, 0xc090ff][f % 3], { ao: false }); solid(px, pz, 0.45); }
    }
    /* tanaman rambat di dinding (tabung + daun) */
    const vine = function (pts) { const cv2 = new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); })); plantB.add(ni(new T.TubeGeometry(cv2, 12, 0.06, 4, false)), new T.Matrix4(), 0x3a6a2a, { ao: false }); for (let k = 0; k <= 14; k++) { const p = cv2.getPoint(k / 14); sp(plantB, p.x + (rnd() - 0.5) * 0.3, p.y, p.z + (rnd() - 0.5) * 0.15, 0.2 + rnd() * 0.1, 0.07, 0.17, rnd() > 0.4 ? 0x4f9a3c : 0x6aaa44, { ao: false, w: 5, h: 4 }); } };
    vine([[-HW + 0.3, 0.4, HD + 0.45], [-HW + 0.6, 1.8, HD + 0.5], [-HW + 0.4, 3.0, HD + 0.52]]); vine([[6.3, 0.5, HD + 0.5], [6.5, 2.5, HD + 0.55], [6.2, 4.6, HD + 0.58], [5.8, 6.0, HD + 0.6]]); vine([[HW + 0.3, 0.4, 1], [HW + 0.5, 1.8, 0.5], [HW + 0.4, 3.0, -0.5]]); vine([[-6.3, 0.5, HD + 0.5], [-6.1, 2.8, HD + 0.55], [-6.4, 5.2, HD + 0.58]]); vine([[-HW - 0.3, 0.5, -4], [-HW - 0.5, 1.9, -3.5], [-HW - 0.4, 3.1, -2.5]]);
    /* batu hias + jalan setapak + pagar kebun + lentera luar */
    const stones = [], pathLen = 36; for (let i = 0; i < 24; i++) { const t = i / 23, lz = PZ + 0.9 + SL + 1.2 + t * pathLen, lx = Math.sin(t * 5) * 1.6 + (rnd() - 0.5) * 0.4; stones.push([lx, lz, 0.7 + rnd() * 0.5]); }
    const pstone = new Batch(stoneB.mat, 0.4); stones.forEach(function (s) { const y = Math.max(ground(s[0], s[1]), -1.0); pstone.add(gSph(7, 4), M(s[0], y + 0.04, s[1], s[2], 0.14, s[2] * 0.85, 0, rnd() * 3, 0), rnd() > 0.5 ? 0x9a988c : 0x84827a, { j: 0.04, ao: false }); });
    for (let i = 0; i < 12; i++) { const a = rnd() * 6.283, r = 3 + rnd() * 5, lx = (rnd() > 0.5 ? 1 : -1) * (HW + 3 + rnd() * 4), lz = (rnd() - 0.5) * 24, s = 0.5 + rnd() * 0.9; const y = Math.max(ground(lx, lz), -1.2); stoneB.add(gSph(7, 5), M(lx, y + s * 0.3, lz, s, s * 0.7, s), rnd() > 0.5 ? 0x77756c : 0x5f5d56, { j: 0.2, gy: y }); if (s > 0.9) solid(lx, lz, s * 0.8); if (i % 2) sp(plantB, lx, y + s * 0.65, lz, s * 0.6, 0.15, s * 0.6, MOSS, { j: 0.12, ao: false }); }
    const fp = []; for (const sx of [-1, 1]) { for (let i = 0; i < 9; i++) fp.push([sx * (4.2 + i * 1.3), PZ + SL + 4.2]); for (let i = 1; i <= 6; i++) fp.push([sx * 15.4, PZ + SL + 4.2 - i * 1.3]); fp.push([sx * 15.4, PZ + SL + 4.2]); }
    fp.forEach(function (p) { const y = Math.max(ground(p[0], p[1]), -1.2); cy(woodB, p[0], y + 0.6, p[1], 0.09, 0.12, 1.2, WD, 6, { gy: y }); solid(p[0], p[1], 0.3); });
    for (const sx of [-1, 1]) { for (let i = 0; i < 8; i++) { const x1 = sx * (4.2 + i * 1.3), x2 = sx * (4.2 + (i + 1) * 1.3), yy = ground(x1, PZ + SL + 4.2); bx(woodB, (x1 + x2) / 2, Math.max(yy, -1) + 0.95, PZ + SL + 4.2, 1.3, 0.1, 0.08, WDD, 0, { ao: false }); bx(woodB, (x1 + x2) / 2, Math.max(yy, -1) + 0.55, PZ + SL + 4.2, 1.3, 0.1, 0.08, WDD, 0, { ao: false }); } }
    [[-3.8, PZ + SL + 4.2], [3.8, PZ + SL + 4.2], [-12, PZ + 2], [12, PZ + 2]].forEach(function (p) { const y = Math.max(ground(p[0], p[1]), -1.2); cy(stoneB, p[0], y + 1.2, p[1], 0.1, 0.16, 2.4, 0x3a3836, 6, { gy: y }); glowB.add(gSph(8, 6), M(p[0], y + 2.6, p[1], 0.3, 0.38, 0.3), 0xffc468, { ao: false }); woodB.add(gCyl(0.3, 6), M(p[0], y + 2.95, p[1], 0.36, 0.2, 0.36), WDD, { ao: false }); solid(p[0], p[1], 0.3); });
    /* ====================== INTERIOR ====================== */
    const furn = function () { };
    const FW = woodB, FS = stoneB, FC = clothB, FG = glowB;
    const rugs = new T.Group(); rugs.userData.w21 = true;
    const rugMesh = function (map, x, z, w, d, rot) { const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshLambertMaterial({ map: map })); m.material.userData.w21own = true; m.rotation.x = -PI / 2; m.rotation.z = rot || 0; m.position.set(x, 0.29, z); m.userData.shadowRole = 'none'; m.userData.w21 = true; rugs.add(m); };
    rugMesh(TEX.rug1, 0, 1, 7.4, 8.6); rugMesh(TEX.rug2, -9.5, -4, 4.4, 3.2); rugMesh(TEX.rug1, 9.5, -5, 5.0, 6.0, 0); rugMesh(TEX.rug2, 9.5, 5.2, 5.4, 5.6, 0);
    /* perapian batu besar */
    stoneB.add(gBox(2), M(0, 2.1, -HD + 0.9, 5.4, 4.2, 1.6), 0x84827a, { j: 0.04, gy: 0 }); stoneB.add(gBox(1), M(0, 4.4, -HD + 0.9, 6.2, 0.4, 2.0), 0x9a988e, { ao: false });
    const hearthM = new T.Mesh(new T.PlaneGeometry(2.8, 2.0), new T.MeshBasicMaterial({ color: 0x140a06 })); hearthM.material.userData.w21own = true; hearthM.position.set(0, 1.4, -HD + 1.72); hearthM.userData.w21 = true; rugs.add(hearthM);
    for (const sx of [-1, 1]) { woodB.add(gBox(1), M(sx * 1.55, 1.2, -HD + 1.74, 0.35, 2.5, 0.3), WDD, { ao: false }); } woodB.add(gBox(1), M(0, 2.5, -HD + 1.74, 3.5, 0.4, 0.3), WDD, { ao: false });
    woodB.add(gCyl(1, 6), M(0, 0.4, -HD + 1.5, 0.24, 1.9, 0.24, 0, 0, PI / 2), 0x4a2f1c, { ao: false }); woodB.add(gCyl(1, 6), M(0, 0.7, -HD + 1.35, 0.22, 1.7, 0.22, 0, 0, PI / 2), 0x3a2414, { ao: false });
    const flames = []; for (let i = 0; i < 3; i++) { const f = new T.Mesh(ni(new T.ConeGeometry(0.42, 1.3, 6)), new T.MeshBasicMaterial({ color: i === 1 ? 0xffd868 : 0xff6a20, transparent: true, opacity: 0.88 })); f.material.userData.w21own = true; f.position.set((i - 1) * 0.65, 1.0, -HD + 1.5); f.userData.w21 = true; flames.push(f); rugs.add(f); }
    solid(-2.4, -HD + 1.2, 0.9); solid(0, -HD + 1.2, 0.9); solid(2.4, -HD + 1.2, 0.9);
    /* meja makan panjang + kursi berukir + lilin */
    woodB.add(gBox(1), M(0, 1.15, 2.5, 4.4, 0.2, 1.8), 0x7a5a3a, { ao: false }); for (const [px, pz] of [[-2.0, 1.7], [2.0, 1.7], [-2.0, 3.3], [2.0, 3.3]]) woodB.add(gCyl(0.8, 6), M(px, 0.6, pz, 0.14, 1.1, 0.14), WDD, { ao: false }); woodB.add(gBox(1), M(0, 0.55, 2.5, 3.8, 0.1, 0.2), WDD, { ao: false });
    clothB.add(gBox(1), M(0, 1.27, 2.5, 3.0, 0.04, 0.9), 0xb04050, { ao: false });
    for (const px of [-1.2, 0.2, 1.4]) { woodB.add(gCyl(1, 6), M(px, 1.45, 2.5, 0.06, 0.4, 0.06), 0xe8e0c0, { ao: false }); glowB.add(gSph(5, 4), M(px, 1.72, 2.5, 0.07, 0.12, 0.07), 0xffd070, { ao: false }); }
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const cx = -1.3 + i * 1.3, cz = 2.5 + s * 1.5; woodB.add(gBox(1), M(cx, 0.65, cz, 0.75, 0.12, 0.75), WD, { ao: false }); for (const q of [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]]) woodB.add(gBox(1), M(cx + q[0], 0.35, cz + q[1], 0.1, 0.65, 0.1), WDD, { ao: false }); woodB.add(gBox(1), M(cx, 1.25, cz + s * 0.34, 0.75, 1.1, 0.1), WD, { ao: false }); glowB.add(gSph(5, 4), M(cx, 1.65, cz + s * 0.34, 0.1, 0.12, 0.08), 0x40f0a0, { ao: false }); solid(cx, cz, 0.35); }
    solid(-1.4, 2.5, 0.9); solid(0, 2.5, 0.9); solid(1.4, 2.5, 0.9);
    /* lemari hias, kabinet, rak buku (aula) */
    woodB.add(gBox(1), M(4.8, 1.5, 2.2, 0.9, 3.0, 2.4), 0x6a4a30, { ao: false }); woodB.add(gBox(1), M(4.34, 1.5, 2.2, 0.08, 2.7, 1.0), WDD, { ao: false }); woodB.add(gBox(1), M(4.3, 1.5, 2.2, 0.1, 0.1, 0.3), 0xc8a050, { ao: false }); solid(4.8, 1.5, 0.8); solid(4.8, 2.9, 0.8);
    woodB.add(gBox(1), M(-4.8, 1.6, 7.5, 0.9, 3.2, 2.6), 0x6a4a30, { ao: false }); solid(-4.8, 6.9, 0.8); solid(-4.8, 8.1, 0.8);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) clothB.add(gBox(1), M(-4.38, 0.7 + r * 0.7, 6.5 + k * 0.28 + (r % 2) * 0.04, 0.3, 0.52, 0.2), [0xa03030, 0x3050a0, 0x308050, 0xb09030, 0x704090][(r + k) % 5], { ao: false });
    /* lampu gantung berhias (cincin besi + lilin) */
    const chand = function (x, z) { woodB.add(gCyl(1, 6), M(x, 5.7, z, 0.04, 1.4, 0.04), 0x2a2826, { ao: false }); woodB.add(ni(new T.TorusGeometry(1, 0.08, 5, 16)), M(x, 4.9, z, 1.1, 1.1, 1.1, PI / 2, 0, 0), 0x2a2826, { ao: false }); for (let i = 0; i < 6; i++) { const a = i / 6 * 2 * PI; woodB.add(gCyl(1, 6), M(x + Math.sin(a) * 1.1, 5.1, z + Math.cos(a) * 1.1, 0.06, 0.4, 0.06), 0xe8e0c0, { ao: false }); glowB.add(gSph(5, 4), M(x + Math.sin(a) * 1.1, 5.4, z + Math.cos(a) * 1.1, 0.09, 0.15, 0.09), 0xffd070, { ao: false }); } };
    chand(0, 0.8); chand(0, 6.6);
    for (const [x, z] of [[-4, -HD + 0.7], [4, -HD + 0.7]]) { woodB.add(gBox(1), M(x, 2.2, z, 0.6, 0.9, 0.2), WDD, { ao: false }); glowB.add(gSph(5, 4), M(x, 2.75, z + 0.1, 0.11, 0.18, 0.11), 0xffd070, { ao: false }); }
    /* dekorasi dinding aula: lukisan + panji + perisai */
    const paintM = new T.Mesh(new T.PlaneGeometry(2.4, 1.6), new T.MeshLambertMaterial({ map: TEX.paint })); paintM.material.userData.w21own = true; paintM.position.set(-5.7, 3.2, 5.0); paintM.rotation.y = PI / 2; paintM.userData.w21 = true; rugs.add(paintM); woodB.add(gBox(1), M(-5.76, 3.2, 5.0, 0.1, 1.9, 2.7), WDD, { ao: false });
    for (const [x, z, c] of [[-2.8, -HD + 0.35, 0x8a2a34], [2.8, -HD + 0.35, 0x26406a], [-2.2, HD - 0.35, 0x8a2a34], [2.2, HD - 0.35, 0x26406a]]) { clothB.add(gBox(1), M(x, 3.6, z, 1.0, 2.6, 0.06), c, { ao: false }); clothB.add(gBox(1), M(x, 2.25, z, 0.4, 0.5, 0.06, 0, 0, PI / 4), c, { ao: false }); woodB.add(gBox(1), M(x, 4.95, z, 1.3, 0.1, 0.1), WDD, { ao: false }); glowB.add(gSph(5, 4), M(x, 3.6, z + (z > 0 ? -0.06 : 0.06), 0.18, 0.22, 0.06), 0xe8c050, { ao: false }); }
    /* kamar tidur: ranjang berkanopi */
    const BEDX = -10.2, BEDZ = -7.2;
    woodB.add(gBox(1), M(BEDX, 0.7, BEDZ, 2.6, 0.5, 3.8), 0x6a4a30, { ao: false }); clothB.add(gBox(1), M(BEDX, 1.08, BEDZ + 0.1, 2.4, 0.36, 3.5), 0xd8d0b8, { ao: false }); clothB.add(gBox(1), M(BEDX, 1.3, BEDZ + 0.8, 2.45, 0.12, 2.1), 0x2a4a7a, { ao: false }); clothB.add(gBox(1), M(BEDX - 0.5, 1.4, BEDZ - 1.4, 0.9, 0.25, 0.55), 0xf0ece0, { ao: false }); clothB.add(gBox(1), M(BEDX + 0.5, 1.4, BEDZ - 1.4, 0.9, 0.25, 0.55), 0xf0ece0, { ao: false });
    woodB.add(gBox(1), M(BEDX, 1.9, BEDZ - 1.95, 2.8, 2.2, 0.2), WDD, { ao: false }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) woodB.add(gCyl(0.9, 6), M(BEDX + sx * 1.3, 1.9, BEDZ + sz * 1.9, 0.1, 3.6, 0.1), WDD, { ao: false }); clothB.add(gBox(1), M(BEDX, 3.7, BEDZ, 2.8, 0.08, 4.0), 0x6a2a40, { ao: false }); for (const sx of [-1, 1]) clothB.add(gBox(1), M(BEDX + sx * 1.38, 2.9, BEDZ, 0.05, 1.5, 3.6), 0x7a3a50, { ao: false });
    solid(BEDX - 0.7, BEDZ - 1.2, 0.8); solid(BEDX + 0.7, BEDZ - 1.2, 0.8); solid(BEDX, BEDZ + 1.4, 0.9); solid(BEDX, BEDZ, 0.9);
    woodB.add(gBox(1), M(-12.2, 0.9, -3.5, 1.0, 1.2, 1.4), 0x6a4a30, { ao: false }); glowB.add(gSph(5, 4), M(-12.2, 1.75, -3.5, 0.14, 0.24, 0.14), 0xffd070, { ao: false }); solid(-12.2, -3.5, 0.8);
    woodB.add(gBox(1), M(-12.3, 1.7, -1.3, 0.9, 3.2, 2.0), 0x6a4a30, { ao: false }); solid(-12.2, -1.0, 0.8); solid(-12.2, -1.8, 0.8);
    /* gudang: peti, tong berpita besi, rak toples */
    [[-12.2, 1.4], [-12.2, 2.6], [-11.0, 1.4], [-9.5, 1.4]].forEach(function (p, i) { woodB.add(gBox(1), M(p[0], 0.8, p[1], 1.0, 1.0, 1.0), i % 2 ? WD : 0x5a3a24, { ao: false }); woodB.add(gBox(1), M(p[0], 0.8, p[1], 1.06, 0.12, 1.06), 0x2a2826, { ao: false }); solid(p[0], p[1], 0.65); });
    [[-12.0, 4.5], [-12.0, 5.8], [-11.0, 8.8]].forEach(function (p) { woodB.add(gCyl(0.85, 10), M(p[0], 1.1, p[1], 0.55, 1.7, 0.55), WD, { ao: false }); for (const yy of [0.5, 1.7]) woodB.add(gCyl(1.0, 10), M(p[0], yy, p[1], 0.58, 0.1, 0.58), 0x2a2826, { ao: false }); solid(p[0], p[1], 0.6); });
    woodB.add(gBox(1), M(-9.0, 1.4, 9.5, 4.5, 2.8, 0.7), 0x6a4a30, { ao: false }); for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) glowB.add(gCyl(1, 6), M(-10.6 + k * 0.62, 0.6 + r * 0.9, 9.2, 0.15, 0.4, 0.15), [0x2a6a8a, 0x8a4a2a, 0x4a8a3a][(r + k) % 3], { ao: false }); solid(-10.2, 9.3, 0.7); solid(-8.0, 9.3, 0.7); woodB.add(gBox(1), M(-7.0, 0.6, 4.5, 1.6, 1.0, 1.2), WD, { ao: false }); solid(-7.0, 4.5, 0.9);
    /* ruang dekorasi: altar kristal, rak senjata, panji */
    stoneB.add(gCyl(0.8, 8), M(9.5, 0.6, -6, 0.9, 1.4, 0.9), 0x9a988e, { ao: false }); stoneB.add(gCyl(1.0, 8), M(9.5, 1.35, -6, 1.1, 0.2, 1.1), 0x7a786f, { ao: false }); solid(9.5, -6, 1.0);
    const gem = new T.Mesh(gOct(), new T.MeshBasicMaterial({ color: 0x40f0a0 })); gem.material.userData.w21own = true; gem.scale.set(0.5, 0.8, 0.5); gem.position.set(9.5, 2.2, -6); gem.userData.w21 = true; rugs.add(gem);
    woodB.add(gBox(1), M(9.5, 1.0, -9.3, 3.8, 2.0, 0.6), 0x6a4a30, { ao: false }); for (let k = 0; k < 4; k++) { woodB.add(gBox(1), M(8.2 + k * 0.85, 1.6, -9.0, 0.1, 1.5, 0.05), 0xb8b8c0, { ao: false }); woodB.add(gBox(1), M(8.2 + k * 0.85, 0.95, -9.0, 0.4, 0.08, 0.06), 0xc8a050, { ao: false }); } solid(8.5, -9.2, 0.8); solid(10.5, -9.2, 0.8);
    clothB.add(gBox(1), M(12.7, 3.0, -6, 0.06, 2.4, 1.3), 0x8a2a34, { ao: false }); clothB.add(gBox(1), M(12.7, 3.0, -3, 0.06, 2.4, 1.3), 0x26406a, { ao: false }); woodB.add(gBox(1), M(7, 0.65, -1, 0.3, 1.3, 0.3), WDD, { ao: false }); glowB.add(gSph(5, 4), M(7, 1.5, -1, 0.17, 0.24, 0.17), 0xffd070, { ao: false }); solid(7, -1, 0.35);
    /* lounge: sofa, kursi, meja teh, rak buku besar, tanaman pot */
    clothB.add(gBox(1), M(9.5, 0.65, 8.6, 3.8, 0.9, 1.2), 0x3a5a6a, { ao: false }); clothB.add(gBox(1), M(9.5, 1.3, 9.2, 3.8, 1.2, 0.3), 0x2f4a58, { ao: false }); for (const sx of [-1, 1]) clothB.add(gBox(1), M(9.5 + sx * 1.9, 0.95, 8.6, 0.3, 0.8, 1.2), 0x2f4a58, { ao: false }); solid(8.2, 8.6, 0.8); solid(9.5, 8.6, 0.8); solid(10.8, 8.6, 0.8);
    woodB.add(gCyl(1, 10), M(9.5, 0.55, 5.6, 0.7, 0.8, 0.7), 0x7a5a3a, { ao: false }); solid(9.5, 5.6, 0.9); clothB.add(gBox(1), M(12.2, 0.7, 5, 1.0, 0.9, 1.0), 0x3a5a6a, { ao: false }); solid(12.2, 5, 0.65);
    woodB.add(gBox(1), M(12.7, 2.2, 3.5, 0.8, 4.4, 3.4), 0x6a4a30, { ao: false }); for (let r = 0; r < 6; r++) for (let k = 0; k < 9; k++) clothB.add(gBox(1), M(12.28, 0.7 + r * 0.66, 2.0 + k * 0.33 + (r % 2) * 0.04, 0.3, 0.52, 0.22), [0xa03030, 0x3050a0, 0x308050, 0xb09030, 0x704090, 0xc06a30][(r * 3 + k) % 6], { ao: false }); solid(12.6, 2.6, 0.8); solid(12.6, 3.5, 0.8); solid(12.6, 4.4, 0.8);
    woodB.add(gBox(1), M(6.9, 1.6, 8.4, 0.7, 3.2, 2.2), 0x6a4a30, { ao: false }); solid(6.9, 8.0, 0.7); solid(6.9, 8.8, 0.7);
    for (const [px, pz] of [[12.2, 8.6], [-12.2, -9.2], [7.0, -9.2]]) { cy(stoneB, px, 0.6, pz, 0.45, 0.35, 0.8, 0x9a6a4a, 8, { gy: 0 }); sp(plantB, px, 1.4, pz, 0.7, 0.8, 0.7, 0x3f8a4a, { j: 0.12, w: 7, h: 6 }); }
    /* balok langit-langit terlihat (tie beam + king post) di aula */
    for (let k = 0; k < 5; k++) { const z = -8 + k * 4; woodB.add(gBox(1), M(0, HH - 0.2, z, 12.6, 0.4, 0.4), WDD, { ao: false }); woodB.add(gBox(1), M(0, HH + 1.2, z, 0.3, 2.4, 0.3), WDD, { ao: false }); for (const sx of [-1, 1]) woodB.add(gBox(1), M(sx * 3.2, HH + 1.1, z, 0.3, 4.3, 0.3, 0, 0, sx * 0.62), WDD, { ao: false }); }
    /* ---- rakit ---- */
    const all = [[stoneS, 'castHigh'], [plasS, 'castHigh'], [woodS, 'none'], [floorB, 'none'], [stoneB, 'castHigh'], [woodB, 'none'], [clothB, 'none'], [plantB, 'none'], [glowB, 'none']], meshes = [];
    let tris = 0; all.forEach(function (a) { if (a[0].P.length) { const m = a[0].mesh(a[1]); g.add(m); meshes.push(m); tris += a[0].tris; } });
    [[rb, 'castHigh'], [rw, 'none'], [rs, 'castHigh']].forEach(function (a) { if (a[0].P.length) { const m = a[0].mesh(a[1]); roofG.add(m); meshes.push(m); tris += a[0].tris; } });
    g.add(roofG); g.add(rugs); const pm = pstone.mesh('none'); g.add(pm); tris += pstone.tris;
    /* pintu lengkung besar dua daun */
    const leafShape = function (flip) { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(1.7, 0); s.lineTo(1.7, 3.3); s.absarc(1.7, 3.3, 1.7, 0, PI / 2, false); s.lineTo(1.7, 5.0); s.lineTo(0, 3.3); s.lineTo(0, 0); return s; };
    const lsh = new T.Shape(); lsh.moveTo(0, 0); lsh.lineTo(1.7, 0); lsh.lineTo(1.7, 5.0); lsh.absarc(1.7, 3.3, 1.7, PI / 2, PI, false); lsh.lineTo(0, 0);
    const leafG = new T.ExtrudeGeometry(lsh, { depth: 0.16, bevelEnabled: false, curveSegments: 10 }), doorM = new T.MeshLambertMaterial({ map: TEX.wood, color: 0xb08a68 }); doorM.userData.w21own = true;
    const mkLeaf = function (sx) { const L = new T.Group(), m = new T.Mesh(leafG, doorM); m.scale.x = sx; m.userData.shadowRole = 'none'; L.add(m); const ib = new Batch(lamM(null), 1); ib.mat.userData.w21own = true; for (const y of [0.8, 2.0, 3.2]) ib.add(gBox(1), M(sx * 0.85, y, 0.09, 1.7, 0.14, 0.04), 0x2a2826, { ao: false }); ib.add(gBox(1), M(sx * 0.85, 2.4, 0.1, 0.14, 4.2, 0.04), 0x2a2826, { ao: false }); const im = ib.mesh('none'); L.add(im); const gb = new Batch(glowMat, 1); gb.add(gBox(1), M(sx * 1.3, 1.9, 0.12, 0.1, 0.7, 0.03), 0x40f0a0, { ao: false }); gb.add(gSph(6, 5), M(sx * 1.45, 1.6, 0.12, 0.1, 0.1, 0.05), 0xffd070, { ao: false }); L.add(gb.mesh('none')); L.userData.w21 = true; return L; };
    const doorL = mkLeaf(1), doorR = mkLeaf(-1); doorL.position.set(-1.7, 0.26, HD - 0.08); doorR.position.set(1.7, 0.26, HD - 0.08); g.add(doorL); g.add(doorR);
    const sc = G.scene; sc.add(g); g.updateMatrixWorld(true);
    pushCols(solids, toW);
    /* ---- lantai/teras/tangga (heightAt) : deck & tangga walkable, lantai datar di dalam ---- */
    const g0 = H(toW(0, PZ + 0.35 + SL).x, toW(0, PZ + 0.35 + SL).z);
    W21.zones.push(function (x, z) {
      const l = inLocal(x, z), lx = l[0], lz = l[1];
      if (Math.abs(lx) < HW + 0.2 && lz > -HD - 0.2 && lz < HD + 0.2) return FY + 0.26;
      if (Math.abs(lx) < 4.8 && lz >= HD + 0.2 && lz < PZ + 0.35) return FY + 0.26;
      if (Math.abs(lx) < 2.9 && lz >= PZ + 0.35 && lz < PZ + 0.35 + SL) { const t = (lz - PZ - 0.35) / SL; return FY + 0.26 + (Math.min(g0, FY + 0.26) - FY - 0.26) * t; }
      return null;
    });
    const floorY = FY + 0.26;
    const inFoot = function (x, z, m) { const l = inLocal(x, z); return Math.abs(l[0]) < HW + m && Math.abs(l[1]) < HD + m; };
    camBlock(function (x, y, z) { const l = inLocal(x, z), h = y - FY; if (!H21.inside && Math.abs(l[0]) < HW + 0.2 && Math.abs(l[1]) < HD + 0.2 && h < 12) return true; const dx = x - toW(TX, TZ).x, dz = z - toW(TX, TZ).z; if (hyp(dx, dz) < TR + 0.2 && h < 17) return true; return false; });
    const H21 = W21.house = { group: g, x: site.x, z: site.z, ry: ry, floorY: floorY, inside: false, sleeping: false, bedPos: toW(BEDX, BEDZ), bed: toW(BEDX + 2.4, BEDZ + 0.8), door: toW(0, HD + 1.5), colliders: solids.length, inFoot: inFoot, wallMats: shellMats, roof: roofG, sleeps: 0, tris: tris, meshes: meshes.length, toW: toW, camAdj: false, HW: HW, HD: HD, PZ: PZ, SL: SL };
    const S = J.Story;
    H21.sleep = function () { const C = S.C; if (H21.sleeping || C.Stats.dead || C.Arena.active || S.busy()) return; H21.sleeping = true; H21.st = 0; H21.slept = false; C.Player.locked = true; S.fade(true); if (C.UI && C.UI.toast) C.UI.toast('Kau berbaring di kasur... 💤', 'good'); };
    if (S && S.addInter) S.addInter({ id: 'house_bed21', x: H21.bedPos.x, z: H21.bedPos.z, r: 3.2, realm: null, label: 'TIDUR', fn: H21.sleep });
    /* asap cerobong (sprite sederhana, hanya animasi saat dekat) */
    const smoke = []; const smokeMap = TEX.glowW; for (let i = 0; i < 7; i++) { const sp2 = new T.Sprite(new T.SpriteMaterial({ map: smokeMap, color: 0xb8b8b8, transparent: true, opacity: 0.2, depthWrite: false })); sp2.userData.w21 = true; sp2.userData.u = i / 7; g.add(sp2); smoke.push(sp2); }
    const fly = new T.BufferGeometry(), NF = 18, fp2 = new Float32Array(NF * 3), fph = []; for (let i = 0; i < NF; i++) fph.push([rnd() * 6.283, rnd() * 6.283, 3 + rnd() * 7]); fly.setAttribute('position', new T.BufferAttribute(fp2, 3));
    const flies = new T.Points(fly, new T.PointsMaterial({ color: 0xffe08a, map: TEX.glowW, size: 0.4, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending })); flies.material.userData.w21own = true; flies.frustumCulled = false; flies.userData.w21 = true; g.add(flies);
    let tt = 0, od = 0, pOrder = null, guardT = 0;
    G.register({ name: 'house21', update: function (dt) {
      const C = S && S.C; if (!C) return; const P = C.Player; tt += dt; const near = hyp(P.pos.x - site.x, P.pos.z - site.z) < 70;
      if (!H21.sleeping && !near) { if (H21.inside) { H21.inside = false; roofG.visible = true; P.camDistAdd = (P.camDistAdd || 0) + 3; H21.camAdj = false; } return; }
      const ins = inFoot(P.pos.x, P.pos.z, -0.3);
      guardT += dt; if (guardT > 0.5) { guardT = 0; const R = J.rpg; if (R && R.Monsters && R.Monsters.list) for (const m of R.Monsters.list) { if (m.dead || m.def.boss || m.def.story || !m.pos || !inFoot(m.pos.x, m.pos.z, 2.5)) continue; const o = toW((Math.random() - 0.5) * 8, PZ + SL + 8 + Math.random() * 4); m.pos.set(o.x, G.heightAt(o.x, o.z), o.z); if (m.group) m.group.position.copy(m.pos); H21.evicted = (H21.evicted || 0) + 1; } }
      if (ins !== H21.inside) { H21.inside = ins; roofG.visible = !ins; P.camDistAdd = (P.camDistAdd || 0) + (ins ? -3 : 3); H21.camAdj = ins; }
      const to = ins ? 0.18 : 1; shellMats.forEach(function (m) { m.opacity += (to - m.opacity) * Math.min(1, dt * 5); m.depthWrite = m.opacity > 0.95; });
      const dd = hyp(P.pos.x - H21.door.x, P.pos.z - H21.door.z) < 6 ? 1.5 : 0; od += (dd - od) * Math.min(1, dt * 4); doorL.rotation.y = od; doorR.rotation.y = -od;
      for (let i = 0; i < smoke.length; i++) { const s = smoke[i], u = (tt * 0.12 + s.userData.u) % 1; s.position.set(Math.sin(u * 5 + i) * 0.5 + u * 1.5, 15.4 + u * 6, -HD - 1.0); s.scale.setScalar(1.2 + u * 3.2); s.material.opacity = 0.22 * (1 - u); }
      for (let i = 0; i < NF; i++) { const f = fph[i]; fp2[i * 3] = Math.sin(tt * 0.3 + f[0]) * (HW + 3); fp2[i * 3 + 1] = 1.2 + 1.6 * (0.5 + 0.5 * Math.sin(tt * 0.7 + f[1])); fp2[i * 3 + 2] = HD + 3 + Math.cos(tt * 0.25 + f[1]) * 8; } fly.attributes.position.needsUpdate = true;
      if (ins) { flames.forEach(function (f, i) { f.scale.set(1, 0.8 + 0.35 * Math.sin(tt * 9 + i * 2), 1); }); gem.rotation.y += dt; }
      if (H21.sleeping) {
        H21.st += dt; const M2 = P.model; if (!M2) return; P.locked = true; C.Stats.iframe = 2;
        if (!pOrder) { pOrder = M2.rotation.order; M2.rotation.order = 'YXZ'; }
        const bp = H21.bedPos, lie = H21.st < 2.6 ? Math.min(1, H21.st / 1.0) : Math.max(0, 1 - (H21.st - 2.6) / 0.8);
        P.pos.x += (bp.x - P.pos.x) * Math.min(1, dt * 4); P.pos.z += (bp.z - P.pos.z) * Math.min(1, dt * 4);
        M2.rotation.y = P.heading = ry + PI; M2.rotation.x = -1.5708 * lie; M2.position.set(P.pos.x, floorY + 0.55 + 0.78 * lie, P.pos.z);
        if (H21.st > 2.6 && !H21.slept) { H21.slept = true; H21.sleeps++; const L = J.Living; if (L && L.hour) { let add = (7 - L.hour() + 24) % 24; if (add < 1) add += 24; L.t += add / 24 * 720; } C.Stats.hp = C.Stats.maxHp; C.Stats.mp = C.Stats.maxMp; S.fade(false); if (C.UI && C.UI.toast) C.UI.toast('Kau bangun segar di pagi hari. HP & MP pulih.', 'good'); }
        if (H21.st > 3.5) { M2.rotation.order = pOrder; M2.rotation.x = 0; pOrder = null; P.pos.set(H21.bed.x, floorY, H21.bed.z); H21.sleeping = false; P.locked = false; }
      }
    } });
  }

  function build() {
    seed = 2210; purge(); buildTex(); installH();
    try { buildStatue(); } catch (e) { console.error('statue21', e); W21.err = String(e && e.stack || e); }
    try { buildHouse(); } catch (e) { console.error('house21', e); W21.err2 = String(e && e.stack || e); }
    W21.built = !!(W21.statue && W21.house); W21.builds = (W21.builds || 0) + 1;
  }
  W21.rebuild = build; W21.purge = purge;
  W21.census = function () { const sc = J.Game.scene; let hs = 0, ss = 0; sc.children.forEach(function (o) { if (o.name === 'PlayerHouse21') hs++; if (o.name === 'IMAM_Statue') ss++; }); return { houses: hs, statues: ss, colliders: J.Game.colliders.filter(function (c) { return c.v21; }).length, zones: W21.zones.length, camBlock: (J.CamBlock || []).filter(function (f) { return f.w21; }).length, systems: J.Game.systems.filter(function (s) { return s && (s.name === 'imam21' || s.name === 'house21'); }).length }; };
  function boot() {
    const G = J.Game, R = J.rpg; if (!G.scene || !R || !R.NPCs || !R.NPCs.list.length || !J.World || !J.World.riverInfo || !J.Story || !J.Story.C) return;
    if (W21.tried) return; W21.tried = true; build();
  }
  if (J.Game && J.Game.register) J.Game.register({ name: 'world21boot', update: boot });
})();
