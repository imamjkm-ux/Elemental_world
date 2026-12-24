/* visual26.js - V2.6.0: detail dunia per biome (InstancedMesh, jumlah terbatas, tanpa partikel, tanpa shadow).
   home/forest/sky: rumput + bunga (+ jamur di hutan); snow: serpihan kristal es kecil; reef: karang & rumput laut; volcano: duri batu bara.
   Semua kecil (<1.3 m) sehingga tidak butuh collider. Penempatan: acak deterministik (seed), hanya di tanah kering, jauh dari collider, NPC, portal, sungai, desa pusat.
   Performa: <=1 draw call per jenis per pulau, jumlah setengah di perangkat memori rendah, mesh pulau disembunyikan bila pemain jauh. */
(function boot26v(n) {
  'use strict';
  const J = window.JKM; if (!(J && J.Game && J.Game.scene && J.Game.heightAt && J.rpg && J.Config && window.THREE)) { if ((n || 0) < 600) setTimeout(function () { boot26v((n || 0) + 1); }, 100); return; }
  const T = window.THREE, G = J.Game, V = J.Visual26 = { meshes: [], built: false, counts: {}, tris: 0 };
  const low = (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || /Android|iPhone|iPad/i.test(navigator.userAgent || ''), K = low ? 0.5 : 1;
  const rng = function (seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const PAL = {
    grass: [0x4f9a3c, 0x62ad48, 0x3f8734, 0x78b852], flower: [0xffd84a, 0xffffff, 0xff8fb8, 0xb58cff, 0xff7a5a], mush: [0xd8402e, 0xe8a23a, 0xc9b79a],
    shard: [0x7cc8ff, 0x5aa8f0, 0x9fdcff, 0x4a90e0], coral: [0xff7aa8, 0xffa24a, 0xb57cff, 0xff5a6a], weed: [0x2fb59a, 0x3fd1a5, 0x24907f], ember: [0x2a1a16, 0x3a221a, 0x1e1210]
  };
  const PLAN = {
    home: { items: [['tuft', 'grass', 5000], ['flower', 'flower', 360]], minD: 40 }, forest: { items: [['tuft', 'grass', 4400], ['flower', 'flower', 260], ['mush', 'mush', 150]], minD: 0 },
    snow: { items: [['shard', 'shard', 260]], minD: 0 }, reef: { items: [['coral', 'coral', 300], ['tuft', 'weed', 700]], minD: 0 },
    volcano: { items: [['spike', 'ember', 300]], minD: 0 }, sky: { items: [['tuft', 'grass', 800], ['flower', 'flower', 300]], minD: 0 }
  };
  const GEO = {
    tuft: function () { /* 3 bilah rumput menyebar, digabung manual jadi satu geometri (12 segitiga) */ const pos = [], nor = []; for (let b = 0; b < 3; b++) { const g = new T.ConeGeometry(0.09, 0.7, 4, 1, true).toNonIndexed(); g.translate(0, 0.35, 0); g.rotateZ(0.28); g.rotateY(b * 2.094 + 0.4); const p = g.attributes.position.array, nn = g.attributes.normal.array; for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(nn[i]); } } const m = new T.BufferGeometry(); m.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); m.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); return m; }, flower: function () { const g = new T.IcosahedronGeometry(0.15, 0); g.translate(0, 0.52, 0); return g; },
    mush: function () { const g = new T.SphereGeometry(0.2, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2); g.translate(0, 0.22, 0); return g; }, shard: function () { const g = new T.OctahedronGeometry(0.28, 0); g.scale(1, 2.4, 1); g.translate(0, 0.5, 0); return g; },
    coral: function () { const g = new T.ConeGeometry(0.22, 0.95, 5); g.translate(0, 0.47, 0); return g; }, spike: function () { const g = new T.ConeGeometry(0.2, 0.85, 5); g.translate(0, 0.42, 0); return g; }
  };
  function build() {
    if (V.built) return; V.built = true; const cols = G.colliders, cs = 8, grid = new Map();
    cols.forEach(function (c) { const k = Math.floor(c.x / cs) + ',' + Math.floor(c.z / cs); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(c); });
    const blocked = function (x, z, pad) { const gx = Math.floor(x / cs), gz = Math.floor(z / cs); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const a = grid.get((gx + i) + ',' + (gz + j)); if (a) for (const c of a) if (Math.hypot(c.x - x, c.z - z) < c.r + pad) return true; } return false; };
    const avoid = []; try { (J.rpg.NPCs.list || []).forEach(function (q) { if (q.pos) avoid.push([q.pos.x, q.pos.z, 3.5]); }); } catch (e) { } J.Config.islands.forEach(function (i) { if (i.spawn) avoid.push([i.x + i.spawn.dx, i.z + i.spawn.dz, 8]); });
    G.scene.traverse(function (o) { if (o.isMesh && o.visible && o.geometry && /^(Torus|Ring|Circle)Geometry$/.test(o.geometry.type)) { const q = new T.Vector3(); o.getWorldPosition(q); avoid.push([q.x, q.z, 7]); } });
    const dm = new T.Object3D(), col = new T.Color(), mat = new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true, side: T.DoubleSide }), matShard = new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true, emissive: 0x153a66 });
    J.Config.islands.forEach(function (isl, ii) {
      const plan = PLAN[isl.id]; if (!plan) return; const rand = rng(2600 + ii * 97), grp = { isl: isl, meshes: [] };
      plan.items.forEach(function (it, ji) {
        const kind = it[0], pal = PAL[it[1]], want = Math.round(it[2] * K), pts = [], CL = { tuft: 5, flower: 3, mush: 3, shard: 3, coral: 4, spike: 3 }[kind] || 1; let tries = 0;
        const okAt = function (x, z, h) { if (!(h > 0.7 && h < 130)) return false; if (blocked(x, z, 1.2)) return false; if (Math.abs(G.heightAt(x + 1.2, z) - h) > 1.1 || Math.abs(G.heightAt(x, z + 1.2) - h) > 1.1) return false; try { if (J.World && J.World.riverInfo && J.World.riverInfo(x, z) !== null) return false; } catch (e) { } return true; };
        while (pts.length < want && tries++ < want * 6) {
          const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * isl.radius * 0.9, x = isl.x + Math.cos(a) * d, z = isl.z + Math.sin(a) * d, h = G.heightAt(x, z);
          if (!(h > 0.7 && h < 130) || (plan.minD && Math.hypot(x, z) < plan.minD)) continue; if (isl.id === 'snow' && Math.hypot(x - isl.x, z - isl.z) < 70 && x > isl.x - 5) { /* area Kerajaan Es: ice23 punya dekorasi sendiri */ }
          if (blocked(x, z, 1.4)) continue; let bad = false; for (const q of avoid) if (Math.hypot(q[0] - x, q[1] - z) < q[2]) { bad = true; break; } if (bad) continue;
          try { if (J.World && J.World.riverInfo && J.World.riverInfo(x, z) !== null) continue; } catch (e) { }
          if (Math.abs(G.heightAt(x + 1.2, z) - h) > 1.1 || Math.abs(G.heightAt(x, z + 1.2) - h) > 1.1) continue; pts.push([x, h, z, rand()]); for (let c = 1; c < CL && pts.length < want; c++) { const q = rand() * 6.283, dd = 0.35 + rand() * 0.9, mx = x + Math.cos(q) * dd, mz = z + Math.sin(q) * dd, mh = G.heightAt(mx, mz); if (okAt(mx, mz, mh)) pts.push([mx, mh, mz, rand()]); }
        }
        if (!pts.length) return; const geo = GEO[kind](), im = new T.InstancedMesh(geo, kind === 'shard' ? matShard : mat, pts.length); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; im.userData.noCol = true; im.name = 'visual26_' + isl.id + '_' + kind;
        pts.forEach(function (p, i) { const s = (kind === 'shard' ? 0.5 + p[3] * 1.0 : kind === 'tuft' ? 1.0 + p[3] * 0.9 : 0.8 + p[3] * 0.6); dm.position.set(p[0], p[1] - 0.04, p[2]); dm.rotation.set(0, p[3] * 40, kind === 'spike' || kind === 'shard' ? (p[3] - 0.5) * 0.35 : 0); dm.scale.set(s, s * (kind === 'tuft' ? 1 + p[3] * 0.4 : 1), s); dm.updateMatrix(); im.setMatrixAt(i, dm.matrix); col.setHex(pal[(p[3] * 977 | 0) % pal.length]); im.setColorAt(i, col); });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; G.scene.add(im); V.meshes.push(im); grp.meshes.push(im); V.counts[isl.id + ':' + kind] = pts.length; V.tris += pts.length * (geo.index ? geo.index.count / 3 : geo.attributes.position.count / 3);
      });
      grp.meshes.length && (V.groups = V.groups || []).push(grp);
    });
  }
  V.build = build; V.purge = function () { V.meshes.forEach(function (m) { if (m.parent) m.parent.remove(m); m.geometry.dispose(); }); V.meshes.length = 0; V.groups = []; V.built = false; };
  /* hanya tampilkan pulau yang dekat dengan pemain (hemat draw call & fillrate) */
  let acc = 0; function tick() { requestAnimationFrame(tick); const now = performance.now(); if (now - acc < 600) return; acc = now; if (!V.groups) return; let p; try { p = J.Story.C.Player.pos; } catch (e) { return; } V.groups.forEach(function (g) { const on = Math.hypot(p.x - g.isl.x, p.z - g.isl.z) < g.isl.radius + 230; g.meshes.forEach(function (m) { m.visible = on; }); }); }
  setTimeout(function () { try { build(); } catch (e) { console.warn('visual26', e.message); } requestAnimationFrame(tick); }, 7000);
})();
