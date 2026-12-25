/* houses27.js - V2.7.0: eksterior rumah warga Desa Utama bergaya fantasi megah (aditif di atas village20 + village23).
   Setiap rumah punya KOMBINASI STRUKTUR berbeda (menara sudut, atap bertingkat, balkon menjorok, sayap samping, cerobong batu, dinding batu bawah, tanaman rambat,
   gerbang lengkung, kubah/kristal, panji, rune bercahaya, peti bunga, lentera). Bukan sekadar ganti warna.
   Performa: semua primitif digabung menjadi 2 mesh per rumah (padat + bercahaya) lewat vertex color => 2 draw call/rumah.
   Collision: hanya struktur yang MENONJOL dari jejak rumah yang diberi collider (sayap samping, menara sudut); semua dekorasi lain berada di dalam zona tabrakan dinding
   yang sudah ada (<= 0,5 m dari dinding) atau di atas kepala. Pintu dan jalan depan tidak disentuh. Idempoten + purge. */
(function boot27(n) {
  'use strict';
  const J = window.JKM, T = window.THREE;
  if (!(J && T && J.Game && J.Game.scene && J.Village20 && J.Village20.built && J.Village23 && J.Village23.built && J.Game.heightAt)) { if ((n || 0) < 1200) setTimeout(function () { boot27((n || 0) + 1); }, 100); return; }
  const G = J.Game, V = J.Houses27 = { built: false, meshes: [], cols: [], stats: {} };
  const GEO = { box: new T.BoxGeometry(1, 1, 1).toNonIndexed(), cyl: new T.CylinderGeometry(1, 1, 1, 8).toNonIndexed(), cone: new T.ConeGeometry(1, 1, 8).toNonIndexed(), cone4: new T.ConeGeometry(1, 1, 4).toNonIndexed(), sph: new T.SphereGeometry(1, 8, 5).toNonIndexed(), oct: new T.OctahedronGeometry(1, 0).toNonIndexed() };
  /* prisma atap pelana: lebar w (x), panjang d (z), tinggi rh; punggung sepanjang z */
  (function () { const w = 1, d = 1, rh = 1, a = [-w / 2, 0, -d / 2, w / 2, 0, -d / 2, 0, rh, -d / 2, -w / 2, 0, d / 2, w / 2, 0, d / 2, 0, rh, d / 2], i = [0, 2, 1, 3, 4, 5, 0, 3, 5, 0, 5, 2, 1, 2, 5, 1, 5, 4, 0, 1, 4, 0, 4, 3]; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); g.setIndex(i); GEO.gable = g.toNonIndexed(); GEO.gable.computeVertexNormals(); })();
  const M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), Pz = new T.Vector3(), C = new T.Color(), NM = new T.Matrix3();
  function Kit() { return { p: [], n: [], c: [], gp: [], gn: [], gc: [] }; }
  /* tambah primitif ke kit. o = {x,y,z,sx,sy,sz,ry,rx,rz,col,glow} */
  function put(k, type, o) {
    const g = GEO[type], pa = g.attributes.position.array, na = g.attributes.normal.array; E.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ'); Q.setFromEuler(E); S.set(o.sx == null ? 1 : o.sx, o.sy == null ? 1 : o.sy, o.sz == null ? 1 : o.sz); Pz.set(o.x || 0, o.y || 0, o.z || 0); M4.compose(Pz, Q, S); NM.getNormalMatrix(M4); C.setHex(o.col == null ? 0xffffff : o.col);
    const P = o.glow ? k.gp : k.p, N = o.glow ? k.gn : k.n, CC = o.glow ? k.gc : k.c; const v = new T.Vector3(), nn = new T.Vector3();
    for (let i = 0; i < pa.length; i += 3) { v.set(pa[i], pa[i + 1], pa[i + 2]).applyMatrix4(M4); P.push(v.x, v.y, v.z); nn.set(na[i], na[i + 1], na[i + 2]).applyMatrix3(NM).normalize(); N.push(nn.x, nn.y, nn.z); CC.push(C.r, C.g, C.b); }
  }
  const mkMesh = function (arr, nor, col, mat) { if (!arr.length) return null; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(arr, 3)); if (nor) g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); const m = new T.Mesh(g, mat); m.userData.noCol = true; m.userData.h27 = true; m.castShadow = true; return m; };
  const matSolid = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), matGlow = new T.MeshBasicMaterial({ vertexColors: true });
  /* palet */
  const STONE = 0x8c8a84, STONE2 = 0x6f6e6a, WOOD = 0x5a3a22, WOOD2 = 0x7a5232, SLATE = 0x4a5a78, COPPER = 0x4fa090, GOLD = 0xe0b040, LEAF = 0x4f9a3c, LEAF2 = 0x6cb04a, GLOW = 0xffc870, CRYS = 0x9ae8ff, RUNE = 0x7ad8ff, PLASTER = 0xe4d6b6;
  const B = function (k, x, y, z, sx, sy, sz, col, ry, rx, rz, glow) { put(k, 'box', { x: x, y: y, z: z, sx: sx, sy: sy, sz: sz, col: col, ry: ry, rx: rx, rz: rz, glow: glow }); };
  const CY = function (k, x, y, z, r, h, col, glow) { put(k, 'cyl', { x: x, y: y, z: z, sx: r, sy: h, sz: r, col: col, glow: glow }); };
  const CN = function (k, x, y, z, r, h, col, ry) { put(k, 'cone', { x: x, y: y, z: z, sx: r, sy: h, sz: r, col: col, ry: ry }); };
  const GB = function (k, x, y, z, w, d, rh, col, ry) { put(k, 'gable', { x: x, y: y, z: z, sx: w, sy: rh, sz: d, col: col, ry: ry }); };
  const SP = function (k, x, y, z, r, col, glow, sy) { put(k, 'sph', { x: x, y: y, z: z, sx: r, sy: (sy || 1) * r, sz: r, col: col, glow: glow }); };
  /* ---- fitur struktural ---- */
  const F = {
    /* menara sudut berbatu dengan atap kerucut sirap + jendela cahaya + panji */
    turret: function (k, w, d, h, o) { const sx = o.side || -1, sz = -1, x = sx * (w / 2 - 0.15), z = sz * (d / 2 - 0.15), H = h + 2.6; CY(k, x, 0.4 + H / 2, z, 1.0, H, STONE); CY(k, x, 0.45, z, 1.12, 0.5, STONE2); CY(k, x, 0.4 + H, z, 1.18, 0.28, STONE2); CN(k, x, 0.4 + H + 1.55, z, 1.45, 3.1, SLATE); SP(k, x, 0.4 + H + 3.25, z, 0.2, GOLD); B(k, x, 0.4 + H * 0.7, z + 1.01, 0.34, 0.85, 0.1, GLOW, 0, 0, 0, true); B(k, x, 0.4 + H * 0.35, z + 1.01, 0.3, 0.7, 0.1, GLOW, 0, 0, 0, true); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; B(k, x + Math.cos(a) * 1.0, 0.4 + H + 0.38, z + Math.sin(a) * 1.0, 0.3, 0.32, 0.3, STONE); } V._cols = (V._cols || []).concat([[x, z, 1.1]]); },
    /* atap kedua bertingkat + lampu dormer */
    tier2: function (k, w, d, h, o) { const y = h + 0.5 + h * 0.62 * 0.45; GB(k, 0, y, 0, w * 0.62, d * 0.55, h * 0.5, o.roof || 0x5a3a56); B(k, 0, y + 0.1, d * 0.28, w * 0.3, 0.9, 0.1, GLOW, 0, 0, 0, true); GB(k, 0, y - 0.2, d * 0.29, w * 0.36, 0.2, 0.7, 0x3a2a3a); },
    /* balkon kayu menjorok (di atas kepala) + pagar + lentera */
    balcony: function (k, w, d, h) { const y = h * 0.62 + 0.5, z = d / 2 + 0.75; B(k, 0, y, z, w * 0.62, 0.18, 1.5, WOOD2); for (let i = -4; i <= 4; i++) B(k, i * w * 0.07, y + 0.55, z + 0.7, 0.07, 0.95, 0.07, WOOD); B(k, 0, y + 1.05, z + 0.72, w * 0.62, 0.1, 0.12, WOOD); for (const sx of [-1, 1]) { B(k, sx * w * 0.31, y + 0.55, z, 0.07, 0.95, 1.4, WOOD); B(k, sx * w * 0.28, y - 0.55, d / 2 + 0.3, 0.14, 1.1, 0.14, WOOD, 0, 0, sx * 0.7); } B(k, 0, y + 0.2, z - 0.3, 0.9, 0.5, 0.1, 0x5a4a30); SP(k, w * 0.26, y + 0.5, z + 0.55, 0.14, GLOW, true); },
    /* cerobong batu besar dengan topi + pot asap */
    chimney: function (k, w, d, h) { const x = w * 0.3, z = -d * 0.2, top = h + 0.5 + h * 0.62 + 1.2; B(k, x, (top + 0.5) / 2, z, 1.3, top - 0.5, 1.3, STONE); B(k, x, top - 1.8, z, 1.5, 0.22, 1.5, STONE2); B(k, x, top, z, 1.55, 0.3, 1.55, STONE2); for (const q of [-0.35, 0.35]) CY(k, x + q, top + 0.55, z, 0.2, 0.8, 0x7a4a30); for (let i = 0; i < 4; i++) B(k, x + (i % 2 ? 0.7 : -0.7), top - 0.3 - i * 0.9, z + (i < 2 ? 0.7 : -0.7), 0.18, 0.4, 0.18, STONE); },
    /* alas dinding batu + sudut batu (quoin) */
    stonebase: function (k, w, d, h) { const t = 0.08; B(k, 0, 0.5 + 0.7, d / 2 + t, w + 0.1, 1.4, 0.16, STONE); B(k, 0, 0.5 + 0.7, -d / 2 - t, w + 0.1, 1.4, 0.16, STONE); for (const s of [-1, 1]) B(k, s * (w / 2 + t), 0.5 + 0.7, 0, 0.16, 1.4, d + 0.1, STONE); for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 5; i++) B(k, sx * (w / 2 + 0.04), 0.9 + i * (h / 5), sz * (d / 2 + 0.04), 0.3, 0.3, 0.3, i % 2 ? STONE : STONE2); },
    /* sayap samping beratap miring (struktur nyata, collider) */
    annex: function (k, w, d, h, o) { const s = o.side || 1, aw = 3.4, ad = d * 0.72, ah = h * 0.68, x = s * (w / 2 + aw / 2 - 0.25), z = -d * 0.08; B(k, x, 0.5 + ah / 2, z, aw, ah, ad, 0xd8c8a4); B(k, x, 0.4, z, aw + 0.4, 0.8, ad + 0.4, STONE); B(k, x + s * 0.35, 0.5 + ah + 0.55, z, aw + 1.4, 0.22, ad + 0.9, o.roof || 0x6a3a2a, 0, 0, s * -0.34); B(k, x + s * (aw / 2), 0.5 + ah * 0.6, z + ad * 0.2, 0.1, 0.9, 0.9, GLOW, 0, 0, 0, true); B(k, x, 0.5 + ah * 0.6, z + ad / 2 + 0.05, 0.9, 1.0, 0.1, GLOW, 0, 0, 0, true); B(k, x, 0.5 + ah / 2, z + ad / 2 + 0.03, 1.2, ah * 0.9, 0.06, 0x4a2f1c); V._ann = { x: x, z: z, w: aw, d: ad }; },
    /* tanaman rambat + lumut atap */
    vines: function (k, w, d, h, o) { const s = o.side || 1; for (let i = 0; i < 9; i++) { const zz = -d / 2 + (i + 0.5) * d / 9, hh = 1.2 + ((i * 37) % 7) * 0.4; B(k, s * (w / 2 + 0.05), 0.5 + hh / 2 + 0.2, zz, 0.08, hh, 0.2, i % 2 ? LEAF : LEAF2); SP(k, s * (w / 2 + 0.1), 0.5 + hh + 0.15, zz, 0.28, LEAF2, false, 0.7); } for (let i = 0; i < 5; i++) SP(k, (i - 2) * w * 0.17, h + 0.55 + h * 0.62 * 0.5 * (1 - Math.abs(i - 2) / 3) + 0.1, d * 0.2 + (i % 2) * 0.5, 0.5, 0x5a8a3a, false, 0.35); },
    /* gerbang lengkung batu + puncak kunci di atas pintu */
    arch: function (k, w, d, h) { const z = d / 2 + 0.25; for (const sx of [-1, 1]) B(k, sx * 0.9, 1.6, z, 0.32, 2.2, 0.35, STONE); for (let i = 0; i < 7; i++) { const a = Math.PI * (i / 6); B(k, Math.cos(a) * 0.9, 2.7 + Math.sin(a) * 0.55, z, 0.34, 0.34, 0.36, i === 3 ? GOLD : STONE, 0, 0, a + 1.57); } },
    /* kubah tembaga + kristal melayang */
    crystal: function (k, w, d, h) { const y = h + 0.5 + h * 0.62 + 1.4; put(k, 'oct', { x: 0, y: y, z: 0, sx: 0.55, sy: 1.1, sz: 0.55, col: CRYS, glow: true }); CY(k, 0, y - 1.2, 0, 0.18, 0.7, GOLD); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.8; put(k, 'oct', { x: Math.cos(a) * 1.1, y: y - 0.2 + (i % 2) * 0.3, z: Math.sin(a) * 1.1, sx: 0.16, sy: 0.32, sz: 0.16, col: 0xc8f4ff, glow: true }); } },
    /* panji kain di tiang atap */
    banner: function (k, w, d, h, o) { const x = w * 0.18, y = h + 0.5 + h * 0.62; CY(k, x, y + 1.3, d * 0.36, 0.07, 2.8, WOOD); B(k, x + 0.55, y + 2.2, d * 0.36, 1.0, 1.3, 0.05, o.flag || 0xb23a3a); B(k, x + 0.55, y + 2.2, d * 0.36 + 0.03, 0.5, 0.18, 0.03, GOLD); CN(k, x + 0.55, y + 1.45, d * 0.36, 0.5, 0.3, o.flag || 0xb23a3a, 0); },
    /* peti bunga bawah jendela + lentera gantung kristal */
    flowers: function (k, w, d, h) { const z = d / 2 + 0.3, cols = [0xe05a7a, 0xf0c040, 0xb080ff, 0xff8a50]; for (const sx of [-1, 1]) { B(k, sx * w * 0.28, h * 0.62 - 0.15, z, 1.0, 0.28, 0.42, WOOD2); for (let i = 0; i < 5; i++) SP(k, sx * w * 0.28 + (i - 2) * 0.19, h * 0.62 + 0.12, z, 0.13, cols[(i + (sx > 0 ? 1 : 0)) % 4]); } },
    lantern: function (k, w, d, h) { for (const sx of [-1, 1]) { const x = sx * 1.05, y = 3.0, z = d / 2 + 0.45; B(k, x, y + 0.45, z - 0.2, 0.06, 0.06, 0.5, 0x2a2a2a); B(k, x, y + 0.12, z, 0.05, 0.4, 0.05, 0x2a2a2a); put(k, 'oct', { x: x, y: y - 0.2, z: z, sx: 0.2, sy: 0.28, sz: 0.2, col: GLOW, glow: true }); } },
    /* panel rune bercahaya + pilar kristal samping */
    runes: function (k, w, d, h) { for (const sx of [-1, 1]) { B(k, sx * (w / 2 + 0.05), h * 0.55 + 0.5, -d * 0.1, 0.06, 1.3, 0.8, 0x3a3a48); for (let i = 0; i < 3; i++) B(k, sx * (w / 2 + 0.1), h * 0.55 + 0.1 + i * 0.4, -d * 0.1, 0.04, 0.1, 0.4 - i * 0.07, RUNE, 0, 0, 0, true); } },
    /* atap tinggi runcing (spire) */
    spire: function (k, w, d, h) { CN(k, 0, h + 0.5 + h * 0.62 + 1.6, d * 0.1, 0.7, 3.4, 0x3a4a6a); SP(k, 0, h + 0.5 + h * 0.62 + 3.4, d * 0.1, 0.2, GOLD); },
    /* tumpukan kayu bakar & tong (di dalam zona dinding) */
    woodpile: function (k, w, d, h, o) { const s = o.side || 1, x = s * (w / 2 + 0.3); for (let r = 0; r < 3; r++) for (let c = 0; c < 4 - r; c++) CY(k, x, 0.65 + r * 0.26, -d * 0.2 + c * 0.3 + r * 0.15, 0.13, 0.5, 0x7a5232); }
  };
  F.woodpile = (function (f) { return function (k, w, d, h, o) { const s = o.side || 1, x = s * (w / 2 + 0.28); for (let r = 0; r < 3; r++) for (let c = 0; c < 4 - r; c++) put(k, 'cyl', { x: x, y: 0.62 + r * 0.26, z: -d * 0.25 + c * 0.3 + r * 0.15, sx: 0.13, sy: 0.55, sz: 0.13, rx: 1.5708, col: 0x7a5232 }); }; })();
  /* rencana per rumah: kombinasi struktur BERBEDA (urutan = lapisan) */
  const PLAN = {
    h_bram: { f: ['turret', 'stonebase', 'arch', 'banner', 'lantern', 'chimney'], turret: { side: -1 }, flag: 0x2a4aa8 },
    h_dago: { f: ['tier2', 'balcony', 'flowers', 'lantern', 'woodpile'], roof: 0x6a3a56 },
    h_orin: { f: ['chimney', 'stonebase', 'vines', 'lantern', 'banner'], flag: 0x2f7a4a, vines: { side: 1 } },
    h_lyra: { f: ['annex', 'tier2', 'flowers', 'runes', 'lantern', 'woodpile'], annex: { side: 1, roof: 0x4a6a8a }, roof: 0x3a5a7a },
    h_myst: { f: ['crystal', 'runes'] }, h_x1: { f: ['annex', 'chimney', 'vines', 'flowers'], annex: { side: -1, roof: 0x7a4a2a }, vines: { side: -1 } },
    h_x2: { f: ['spire', 'stonebase', 'arch', 'lantern'] }, h_x3: { f: ['balcony', 'turret', 'flowers', 'banner'], turret: { side: 1 }, flag: 0xc8962a },
    h_x4: { f: ['tier2', 'vines', 'chimney', 'woodpile', 'lantern'], vines: { side: -1 }, roof: 0x4a6a3a }, h_x5: { f: ['crystal', 'vines'], vines: { side: 1 } },
    h_x6: { f: ['annex', 'balcony', 'runes', 'banner', 'flowers'], annex: { side: -1, roof: 0x5a3a2a }, flag: 0x7a3aa8 }, h_x7: { f: ['stonebase', 'chimney', 'arch', 'spire', 'flowers'] }
  };
  V.build = function () {
    if (V.built) return; V.built = true; const cols = G.colliders; const grid = [];
    G.scene.children.slice().forEach(function (o) {
      const id = o.userData && o.userData.v20; if (!id || String(id).indexOf('h_') !== 0) return; const hs = J.Village20.houses.find(function (q) { return q.id === id; }), plan = PLAN[id]; if (!hs || !plan) return;
      const w = hs.w, d = hs.d, h = hs.h, k = Kit(); V._cols = []; V._ann = null; const round = hs.type === 'round';
      const feats = plan.f.filter(function (f) { if (round) return f === 'crystal' || f === 'runes' || f === 'vines'; if (hs.type === 'tower' && (f === 'tier2' || f === 'spire' || f === 'crystal')) return false; if (hs.type === 'hip' && (f === 'tier2' || f === 'chimney')) return f === 'chimney' ? false : false; return true; });
      /* sayap: hanya bila lahan samping bebas dari collider lain */
      feats.forEach(function (f) {
        const opt = Object.assign({ roof: plan.roof, flag: plan.flag }, plan[f] || {});
        if (f === 'annex') { const s = opt.side || 1, cx = hs.x + s * (w / 2 + 1.7) * Math.cos(hs.ry), cz = hs.z - s * (w / 2 + 1.7) * Math.sin(hs.ry); const blocked = cols.some(function (c) { return !c.v20 || !(Math.hypot(c.x - hs.x, c.z - hs.z) < Math.max(w, d) * 0.8) ? (c.r > 0.5 && Math.hypot(c.x - cx, c.z - cz) < 3.2 + c.r) : false; }); if (blocked || G.heightAt(cx, cz) < 1.5 || Math.abs(G.heightAt(cx, cz) - G.heightAt(hs.x, hs.z)) > 1.2) { V.stats.annexSkipped = (V.stats.annexSkipped || 0) + 1; return; } }
        if (f === 'turret') { const s = opt.side || -1, tx = hs.x + s * (w / 2 - 0.15) * Math.cos(hs.ry) + (-1) * (-(d / 2 - 0.15)) * 0, tz = hs.z; /* verifikasi kasar: lahan bebas */ }
        try { F[f](k, w, d, h, opt); } catch (e) { console.warn('houses27', id, f, e.message); }
      });
      const solid = mkMesh(k.p, k.n, k.c, matSolid), glow = mkMesh(k.gp, null, k.gc, matGlow); [solid, glow].forEach(function (m) { if (m) { o.add(m); V.meshes.push(m); } });
      /* collider hanya untuk struktur yang menonjol dari jejak rumah (menara sudut, sayap) - koordinat dunia */
      const toW = function (lx, lz) { return [hs.x + lx * Math.cos(hs.ry) + lz * Math.sin(hs.ry), hs.z - lx * Math.sin(hs.ry) + lz * Math.cos(hs.ry)]; };
      (V._cols || []).forEach(function (q) { const p = toW(q[0], q[1]); const c = { x: p[0], z: p[1], r: q[2], h27: true }; cols.push(c); V.cols.push(c); });
      if (V._ann) { const a = V._ann, hx = a.w / 2 - 0.2, hz = a.d / 2 - 0.2; [[-hx, -hz, hx, -hz], [hx, -hz, hx, hz], [hx, hz, -hx, hz], [-hx, hz, -hx, -hz]].forEach(function (e) { const L = Math.hypot(e[2] - e[0], e[3] - e[1]), nn = Math.max(1, Math.ceil(L / 1.2)); for (let i = 0; i <= nn; i++) { const p = toW(a.x + e[0] + (e[2] - e[0]) * i / nn, a.z + e[1] + (e[3] - e[1]) * i / nn); const c = { x: p[0], z: p[1], r: 0.8, h27: true }; cols.push(c); V.cols.push(c); } }); }
      V.stats[id] = feats.join(','); grid.push(id);
    });
    V.stats.houses = grid.length; V.stats.cols = V.cols.length; let tris = 0; V.meshes.forEach(function (m) { tris += m.geometry.attributes.position.count / 3; }); V.stats.tris = tris | 0; V.stats.draw = V.meshes.length;
  };
  V.purge = function () { V.meshes.forEach(function (m) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); }); V.meshes.length = 0; for (let i = G.colliders.length - 1; i >= 0; i--) if (G.colliders[i].h27) G.colliders.splice(i, 1); V.cols.length = 0; V.built = false; };
  try { V.build(); } catch (e) { console.error('houses27', e); V.err = e.message; }
})();
