/* village23.js - V2.3.0: Desa Pulau Utama bergaya HIGH FANTASY MEDIEVAL (aditif di atas village20.js: rumah lama tetap, denah/tabrakan/rumah NPC tidak berubah).
   Tiap rumah mendapat gaya berbeda (6 arketipe): lantai atas kayu menjorok, menara batu + balkon, atap lengkung, rumah saudagar, rumah dengan kubah kristal, pondok berdetail.
   Ditambah air mancur plaza + pasar. Semua tambahan berada di atas tinggi kepala / dalam jejak rumah => tidak memblokir jalan. Idempotent, bisa purge. */
(function boot(n) {
  'use strict';
  const J = window.JKM, T = window.THREE;
  if (!(J && T && J.Game && J.Game.scene && J.Village20 && J.Village20.built && J.Game.heightAt)) { if ((n || 0) < 900) setTimeout(function () { boot((n || 0) + 1); }, 100); return; }
  const G = J.Game, V = J.Village23 = { built: false, added: [], cols: [] }, hyp = Math.hypot;
  const lam = function (c, e) { return new T.MeshLambertMaterial({ color: c, emissive: e || 0, flatShading: true }); };
  const bx = new T.BoxGeometry(1, 1, 1), cy = new T.CylinderGeometry(1, 1, 1, 10), cn = new T.ConeGeometry(1, 1, 8), hc = new T.CylinderGeometry(1, 1, 1, 14, 1, false, 0, Math.PI);
  const wood = lam(0x5a3a22), plaster = lam(0xe4d6b6), dark = lam(0x3a2a1e), stone = lam(0x8c8a84), slate = lam(0x4a5a78), copper = lam(0x4fa090, 0x0a2a24), glowM = new T.MeshBasicMaterial({ color: 0xffd488 }), crys = new T.MeshBasicMaterial({ color: 0x9ae8ff, transparent: true, opacity: 0.85 });
  function M(g, geo, mat, sx, sy, sz, x, y, z, ry) { const o = new T.Mesh(geo, mat); o.scale.set(sx, sy, sz); o.position.set(x, y, z); if (ry) o.rotation.y = ry; g.add(o); return o; }
  /* tambahan per arketipe, koordinat lokal rumah (depan = +z). Hanya menambah di ATAS/di dalam jejak rumah. */
  const beams = function (g, w, d, h) { const fz = d / 2 + 0.03; for (let i = -2; i <= 2; i++) M(g, bx, wood, 0.16, h * 0.9, 0.08, i * w * 0.22, h * 0.5 + 0.5, fz); M(g, bx, wood, w * 0.98, 0.16, 0.1, 0, h * 0.55 + 0.5, fz); for (const sx of [-1, 1]) { const q = M(g, bx, wood, 0.1, h * 0.5, 0.08, sx * w * 0.37, h * 0.3 + 0.5, fz); q.rotation.z = sx * 0.6; } };
  const dormer = function (g, w, d, h, x) { const y = h + 0.5 + h * 0.2; M(g, bx, plaster, 1.5, 1.2, 1.0, x, y + 0.6, d * 0.1); M(g, bx, glowM, 0.7, 0.6, 0.06, x, y + 0.65, d * 0.1 + 0.52); const r = M(g, cn, lam(0x6a3a2a), 1.25, 0.9, 1.25, x, y + 1.65, d * 0.1); r.rotation.y = Math.PI / 4; };
  const STY = [
    function timber(g, w, d, h) { beams(g, w, d, h); dormer(g, w, d, h, 0); },
    function stoneTower(g, w, d, h) { M(g, cy, stone, 0.8, h * 1.4, 0.8, w * 0.3, h * 0.7 + 1.0, -d * 0.2); M(g, cy, dark, 1.05, 0.3, 1.05, w * 0.3, h * 1.4 + 1.1, -d * 0.2); M(g, bx, wood, w * 0.6, 0.18, 1.1, 0, h * 0.78 + 0.5, d / 2 + 0.5); M(g, bx, wood, w * 0.6, 0.45, 0.08, 0, h * 0.78 + 0.8, d / 2 + 1.0); for (const sx of [-1, 1]) M(g, bx, wood, 0.1, 0.9, 0.1, sx * w * 0.28, h * 0.78 + 0.3, d / 2 + 1.0); },
    function curved(g, w, d, h) { const c = M(g, hc, copper, 1.5, w * 0.6, 1.5, 0, h * 0.78 + 0.5, d / 2 + 0.9); c.rotation.set(0, 0, Math.PI / 2); c.rotation.order = 'YXZ'; c.rotation.y = Math.PI / 2; for (const sx of [-1, 1]) M(g, cy, stone, 0.16, h * 0.78, 0.16, sx * w * 0.3, h * 0.39 + 0.5, d / 2 + 1.7); dormer(g, w, d, h, w * 0.22); },
    function merchant(g, w, d, h) { M(g, bx, wood, w * 0.98, 0.14, 1.8, 0, 3.45, d / 2 + 1.0).rotation.x = 0.12; M(g, bx, lam(0x2a4a8a), w * 0.98, 0.08, 1.9, 0, 3.55, d / 2 + 1.0).rotation.x = 0.12; for (const sx of [-1, 1]) M(g, bx, wood, 0.14, 3.0, 0.14, sx * w * 0.46, 1.9, d / 2 + 1.85); M(g, bx, wood, 0.9, 0.9, 0.9, -w * 0.5 - 0.1, 0.55, d * 0.1); M(g, bx, wood, 0.8, 0.5, 0.1, w * 0.3, 3.0, d / 2 + 1.9); beams(g, w, d, h); },
    function crystal(g, w, d, h) { const c = M(g, new T.OctahedronGeometry(1, 0), crys, 0.7, 1.5, 0.7, 0, h + 0.5 + h * 0.62 + 1.2, 0); c.userData.spin = 1; for (const sx of [-1, 1]) for (const sz of [-1, 1]) { M(g, cy, stone, 0.5, h + 1.4, 0.5, sx * w * 0.5, (h + 1.4) / 2 + 0.2, sz * d * 0.5); M(g, cn, slate, 0.65, 1.1, 0.65, sx * w * 0.5, h + 2.2, sz * d * 0.5); } },
    function cottage(g, w, d, h) { for (const sx of [-1, 1]) { M(g, bx, wood, 0.9, 0.3, 0.45, sx * w * 0.28, h * 0.62 - 0.25, d / 2 + 0.3); M(g, bx, lam(0xd84a6a), 0.8, 0.16, 0.3, sx * w * 0.28, h * 0.62 - 0.06, d / 2 + 0.3); } M(g, bx, wood, 0.1, 0.9, 1.1, 0.9, 3.4, d / 2 + 0.7); M(g, bx, wood, 1.0, 0.6, 0.08, 0.9, 3.6, d / 2 + 1.25); M(g, cy, lam(0xffc060, 0x4a3000), 0.13, 0.4, 0.13, -1.0, 3.0, d / 2 + 0.4); dormer(g, w, d, h, -w * 0.2); }
  ];
  V.build = function () {
    if (V.built) return; V.built = true; let k = 0;
    G.scene.children.slice().forEach(function (o) {
      if (!o.userData || !o.userData.v20 || String(o.userData.v20).indexOf('h_') !== 0) return; const hs = J.Village20.houses.find(function (q) { return q.id === o.userData.v20; }); if (!hs) return;
      const ex = new T.Group(); o.add(ex); V.added.push(ex);
      const t = hs.type === 'round' ? 4 : [0, 1, 3, 2, 5, 0, 1, 3][k % 8]; k++; const w = hs.w || 6, d = hs.d || 6, h = hs.h || 3;
      if (hs.type === 'gable' || hs.type === 'hip') { try { STY[t](ex, w, d, h); } catch (e) { console.warn('village23', e); } }
    });
    /* air mancur plaza + pasar (hanya di titik bebas) */
    const free = function (x, z, r) { if (G.heightAt(x, z) < 1.5 || G.heightAt(x, z) > 9) return false; if (J.World.riverInfo && J.World.riverInfo(x, z) !== null) return false; return !G.colliders.some(function (c) { return c.r > 0.6 && hyp(c.x - x, c.z - z) < r + c.r; }); };
    const spots = [[0, 14], [0, -14], [16, 6], [-16, 6], [18, -8], [-18, -8], [8, 22], [-8, 22]]; let fx = null; spots.forEach(function (s) { if (!fx && free(s[0], s[1], 4)) fx = s; });
    if (fx) { const g = new T.Group(), y = G.heightAt(fx[0], fx[1]); g.position.set(fx[0], y, fx[1]); G.scene.add(g); V.added.push(g); M(g, cy, stone, 3.0, 0.7, 3.0, 0, 0.35, 0); M(g, cy, new T.MeshLambertMaterial({ color: 0x3a8ac8, emissive: 0x08203a, transparent: true, opacity: 0.8 }), 2.6, 0.12, 2.6, 0, 0.7, 0); M(g, cy, stone, 0.5, 1.8, 0.5, 0, 1.3, 0); M(g, cy, stone, 1.3, 0.2, 1.3, 0, 2.1, 0); const o = M(g, new T.OctahedronGeometry(1, 0), crys, 0.4, 0.7, 0.4, 0, 2.7, 0); o.userData.spin = 1; V.fountain = o; const c = { x: fx[0], z: fx[1], r: 3.0, v23: true }; G.colliders.push(c); V.cols.push(c); }
    let ms = 0; [[16, 14], [-16, 14], [24, 2], [-24, 2], [0, 28]].forEach(function (s, i) { if (ms >= 3 || !free(s[0], s[1], 2.4)) return; ms++; const g = new T.Group(); g.position.set(s[0], G.heightAt(s[0], s[1]), s[1]); g.rotation.y = Math.atan2(-s[0], -s[1]); G.scene.add(g); V.added.push(g); const cc = [0xb23a3a, 0x2a6aa8, 0xc8962a][i % 3]; M(g, bx, wood, 2.4, 0.9, 1.2, 0, 0.45, 0); for (const sx of [-1, 1]) M(g, bx, wood, 0.12, 2.6, 0.12, sx * 1.15, 1.3, 0.5); M(g, bx, lam(cc), 2.7, 0.1, 1.9, 0, 2.7, 0.2).rotation.x = -0.12; M(g, bx, lam(0xd8a050), 0.5, 0.4, 0.5, -0.6, 1.1, 0); M(g, bx, lam(0xb04040), 0.5, 0.3, 0.5, 0.5, 1.05, 0); const c = { x: s[0], z: s[1], r: 1.4, v23: true }; G.colliders.push(c); V.cols.push(c); });
    V.stats = { houses: k, fountain: !!fx, stalls: ms };
  };
  V.purge = function () { V.added.forEach(function (g) { if (g.parent) g.parent.remove(g); g.traverse(function (o) { if (o.geometry && o.geometry !== bx && o.geometry !== cy && o.geometry !== cn && o.geometry !== hc && o.geometry.dispose) o.geometry.dispose(); }); }); V.added = []; const cl = G.colliders; V.cols.forEach(function (c) { const i = cl.indexOf(c); if (i >= 0) cl.splice(i, 1); }); V.cols = []; V.built = false; };
  V.build();
  G.register({ name: 'village23', update: function (dt) { if (V.fountain) V.fountain.rotation.y += dt * 1.2; } });
})(0);
