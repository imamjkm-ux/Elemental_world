/* collision26.js - V2.6.0: jaring pengaman collision.
   Audit otomatis menemukan objek padat (kristal es, batu, tiang) di dunia yang tampil tapi tidak punya collider, sehingga pemain bisa menembusnya.
   Modul ini memindai mesh STATIS sekali setelah dunia dibangun (dan lagi setelah pindah pulau), lalu menambah collider lingkaran {x,z,r,c26:true}
   per klaster. Tidak menyentuh objek dengan collider sendiri, makhluk hidup, efek (MeshBasic/transparan), pintu/gerbang atau struktur quest (v20-v23, q23, w21). */
(function boot26(n) {
  'use strict';
  const J = window.JKM; if (!(J && J.Game && J.Game.scene && J.rpg && window.THREE)) { if ((n || 0) < 600) setTimeout(function () { boot26((n || 0) + 1); }, 100); return; }
  const T = window.THREE, G = J.Game, C26 = J.Collision26 = { added: 0, scans: 0, last: null };
  const SKIP_KEYS = /^(v2[0-3]|q23|w21|v17|torso|core|head|eyes|isNpc|npc|monster|boss|door|gate|noCol|terrain|orb|shadowRole)$/;
  const SKIP_NAME = /door|gate|pintu|gerbang|portal|cloud|awan|water|sea|ocean|sky/i;
  function skipChain(o) { let p = o; while (p && p !== G.scene) { if (SKIP_NAME.test(p.name || '')) return true; const u = p.userData; if (u) for (const k in u) if (SKIP_KEYS.test(k) && !(k === 'shadowRole' && p === o)) return true; p = p.parent; } return false; }
  /* sample(): kumpulkan kandidat mesh padat tanpa collider. Dipanggil 2x berselang 1,5 dtk: hanya yang DIAM (posisi sama) yang dianggap statis. */
  function sample() {
    const cols = G.colliders, cs = 8, grid = new Map(), out = [];
    cols.forEach(function (c) { const k = Math.floor(c.x / cs) + ',' + Math.floor(c.z / cs); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(c); });
    const near = function (x, z, rad, pad) { const gx = Math.floor(x / cs), gz = Math.floor(z / cs); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const a = grid.get((gx + i) + ',' + (gz + j)); if (a) for (const c of a) if (Math.hypot(c.x - x, c.z - z) < c.r + rad + pad) return c; } return null; };
    const bb = new T.Box3(), sz = new T.Vector3(), ct = new T.Vector3(), m4 = new T.Matrix4(); G.scene.updateMatrixWorld(true);
    /* Portal / pintu masuk (cincin Torus/Ring/Circle) harus tetap bisa dimasuki: kandidat dalam 6 m dari cincin dilewati */
    const rings = []; G.scene.traverse(function (o) { if (o.isMesh && o.visible && o.geometry && /^(Torus|Ring|Circle)Geometry$/.test(o.geometry.type)) { const q = new T.Vector3(); o.getWorldPosition(q); rings.push(q); } });
    const nearRing = function (x, z) { for (const q of rings) if (Math.hypot(q.x - x, q.z - z) < 6) return true; return false; };
    const test = function (geo, mat4) {
      bb.copy(geo.boundingBox).applyMatrix4(mat4); bb.getSize(sz); bb.getCenter(ct); const w = Math.max(sz.x, sz.z); if (w < 1.3 || w > 14 || sz.y < 1.4 || w / sz.y > 6) return;
      if (Math.abs(ct.x) > 1500 || Math.abs(ct.z) > 1500) return; const gh = G.heightAt(ct.x, ct.z); if (bb.min.y > gh + 5 || bb.max.y < gh + 1) return;
      if (nearRing(ct.x, ct.z) || near(ct.x, ct.z, Math.min(w, 8) * 0.45, 0.6)) return; out.push({ x: ct.x, z: ct.z, y: ct.y, w: w });
    };
    G.scene.traverse(function (o) {
      if (!o.isMesh || !o.visible || !o.geometry || o.isSkinnedMesh) return; const ms = [].concat(o.material || []); if (!ms.length) return;
      for (const m of ms) if (!m || m.isMeshBasicMaterial || (m.transparent && m.opacity < 0.5) || m.isShaderMaterial) return; if (skipChain(o)) return;
      const geo = o.geometry; if (!geo.boundingBox) geo.computeBoundingBox();
      if (o.isInstancedMesh) { for (let i = 0; i < Math.min(o.count, 4000); i++) { o.getMatrixAt(i, m4); test(geo, m4.clone().premultiply(o.matrixWorld)); } } else test(geo, o.matrixWorld);
    });
    return out;
  }
  C26.scan = function (done) {
    C26.scans++; const s1 = sample();
    setTimeout(function () {
      const cols = G.colliders, s2 = sample(), cl = new Map(), still = s1.filter(function () { return true; });
      const stable = s2.filter(function (q) { return still.some(function (p) { return Math.abs(p.x - q.x) < 0.05 && Math.abs(p.z - q.z) < 0.05 && Math.abs(p.y - q.y) < 0.05; }); });
      stable.forEach(function (q) { const k = Math.round(q.x / 4) + ',' + Math.round(q.z / 4); let e = cl.get(k); if (!e) cl.set(k, e = { x: 0, z: 0, n: 0, w: 0 }); e.x += q.x; e.z += q.z; e.n++; e.w = Math.max(e.w, q.w); });
      let add = 0; cl.forEach(function (e) { const x = e.x / e.n, z = e.z / e.n, r = Math.max(0.6, Math.min(2.6, e.w * 0.38)); for (const c of cols) if (Math.hypot(c.x - x, c.z - z) < c.r + r * 0.5) return; cols.push({ x: x, z: z, r: r, c26: true }); add++; });
      C26.added += add; C26.last = add; C26.cand = s2.length; C26.stable = stable.length; if (done) done(add);
    }, 1500);
  };
  /* tahap lambat: dunia (chunk/pulau) selesai dibangun beberapa detik setelah Main; pindah pulau memicu pindai lagi */
  const sched = function (ms) { setTimeout(function () { try { C26.scan(); } catch (e) { console.warn('collision26', e.message); } }, ms); };
  sched(6000); sched(20000);
  const UI = J.rpg.UI; if (UI && UI.travelToIsland && !UI._c26) { UI._c26 = true; const f = UI.travelToIsland; UI.travelToIsland = function () { const r = f.apply(this, arguments); sched(6000); return r; }; }
})();
