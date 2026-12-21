/* stream20.js - V2.0.0: ISLAND STREAMING.
   Masalah: seluruh dunia = 1 mesh terrain 145k segitiga (frustum culling tidak berguna karena satu mesh) + ~970 objek root yang selalu
   dikirim ke renderer, termasuk pulau lain. Penyelesaian:
   1) Terrain dipecah menjadi tile (10x10) -> frustum culling + streaming per tile.
   2) Setiap objek root didaftarkan ke pulau asalnya. Objek pulau lain (jauh dari pemain) dinonaktifkan dari render
      (visible=false -> renderer melewatinya sepenuhnya; bukan transparansi) dan otomatis dimuat lagi saat pemain mendekat.
   3) Properti `visible` dikomposisikan (kemauan pemilik && !culled): kode lama yang mengubah visible tetap benar.
   Data game (quest, boss, NPC, inventori) tidak disentuh: yang di-stream hanya tampilan. Monster sudah di-stream oleh chunks.js. */
(function () {
  'use strict';
  const J = window.JKM; if (!J || !J.Game) return;
  const T = window.THREE, G = J.Game, hyp = Math.hypot;
  const ISL = [['home', 0, 0, 250], ['forest', -420, 0, 165], ['reef', 0, 420, 165], ['snow', 0, -420, 165], ['volcano', 420, 0, 165], ['sky', 420, -420, 140]];
  const CFG = { tile: 145, sameIsland: 380, otherIsland: 150, tileFar: 300, hyst: 25, interval: 0.2, scan: 1.0, bigRadius: 450 };
  const St = { enabled: true, recs: [], seen: new WeakSet(), tiles: 0, hidden: 0, total: 0, acc: 0, scanAcc: 0, split: false, island: null, ready: false, lastMs: 0 };

  function islandKey(x, z) { for (let i = 0; i < ISL.length; i++) { const q = ISL[i]; if (hyp(x - q[1], z - q[2]) < q[3] + 45) return q[0]; } return null; }

  function composeVisible(o) {
    if (o.__strm) return; o.__strm = 1; o._v = o.visible; o._c = false;
    Object.defineProperty(o, 'visible', { get: function () { return this._v && !this._c; }, set: function (v) { this._v = !!v; }, configurable: true });
  }

  function splitTerrain() {
    const sc = G.scene; let tm = null;
    for (let i = 0; i < sc.children.length; i++) { const o = sc.children[i]; if (o.isMesh && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count > 60000 && o.geometry.index && o.geometry.attributes.color) { tm = o; break; } }
    if (!tm) return false;
    const g = tm.geometry, P = g.attributes.position, N = g.attributes.normal, Cc = g.attributes.color, UV = g.attributes.uv, idx = g.index.array, TS = CFG.tile, half = 725, cells = new Map();
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t], b = idx[t + 1], c = idx[t + 2], mx = (P.getX(a) + P.getX(b) + P.getX(c)) / 3, mz = (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3;
      const cx = Math.max(0, Math.min(9, Math.floor((mx + half) / TS))), cz = Math.max(0, Math.min(9, Math.floor((mz + half) / TS))), k = cx * 10 + cz; let arr = cells.get(k); if (!arr) { arr = []; cells.set(k, arr); } arr.push(a, b, c);
    }
    const out = [];
    cells.forEach(function (tri, k) {
      const map = new Map(), pos = [], nor = [], col = [], uv = [], ind = [];
      for (let i = 0; i < tri.length; i++) {
        const v = tri[i]; let nv = map.get(v);
        if (nv === undefined) { nv = pos.length / 3; map.set(v, nv); pos.push(P.getX(v), P.getY(v), P.getZ(v)); nor.push(N.getX(v), N.getY(v), N.getZ(v)); col.push(Cc.getX(v), Cc.getY(v), Cc.getZ(v)); if (UV) uv.push(UV.getX(v), UV.getY(v)); }
        ind.push(nv);
      }
      const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); ge.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); ge.setAttribute('color', new T.Float32BufferAttribute(col, 3)); if (UV) ge.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); ge.setIndex(ind); ge.computeBoundingSphere(); ge.computeBoundingBox();
      const m = new T.Mesh(ge, tm.material); m.position.copy(tm.position); m.rotation.copy(tm.rotation); m.scale.copy(tm.scale); m.receiveShadow = tm.receiveShadow; m.castShadow = tm.castShadow; m.userData = Object.assign({}, tm.userData); m.userData.terrainTile = true; m.renderOrder = tm.renderOrder; m.matrixAutoUpdate = tm.matrixAutoUpdate;
      m.updateMatrix(); sc.add(m); out.push(m);
    });
    sc.remove(tm); try { tm.geometry.dispose(); } catch (e) { }
    St.tiles = out.length; St.terrainSplitFrom = P.count; out.forEach(function (m) { const bs = m.geometry.boundingSphere; reg(m, bs.center.x, bs.center.z, bs.radius, true); }); return true;
  }

  function reg(o, cx, cz, rad, tile) {
    composeVisible(o); St.seen.add(o); const rec = { o: o, cx: cx, cz: cz, rad: rad, tile: !!tile, isl: islandKey(cx, cz), dx: 0, dz: 0 };
    if (!tile) { rec.dx = cx - o.position.x; rec.dz = cz - o.position.z; }
    St.recs.push(rec);
  }

  function scan() {
    if (J.RD && J.RD.ready) { const nI = G.scene.children.filter(function (q) { return q.isInstancedMesh && !q.userData.rdSkip; }).length; if (nI > J.RD.inst.length) J.RD.scan(); }
    const sc = G.scene, pm = J.rpg && J.rpg.Player && J.rpg.Player.model, ch = sc.children, box = new T.Box3(), c = new T.Vector3(), s = new T.Vector3();
    for (let i = 0; i < ch.length; i++) {
      const o = ch[i]; if (St.seen.has(o)) continue; St.seen.add(o);
      if (o.isLight || o.isCamera || o.name === 'VFXParticles' || (o.userData && o.userData.noCull) || o === pm || o.isPoints && o.frustumCulled === false) continue;
      if (o.isInstancedMesh) { const e = J.RD && J.RD.inst && J.RD.inst.find(function (q) { return q.o === o; }), arr = e ? e.src : o.instanceMatrix.array, n = e ? e.n : o.count; box.makeEmpty(); for (let q = 0; q < n; q++) { c.set(arr[q * 16 + 12], arr[q * 16 + 13], arr[q * 16 + 14]); box.expandByPoint(c); } box.expandByScalar(8); } else box.setFromObject(o); if (box.isEmpty()) continue; box.getCenter(c); box.getSize(s); const rad = Math.max(s.x, s.z) * 0.5 + s.y * 0.25;
      if (rad > CFG.bigRadius || !isFinite(rad)) continue;      // langit, laut, kabut: tetap
      reg(o, c.x, c.z, rad, false);
    }
  }

  function apply() {
    const P = J.Player.pos, px = P.x, pz = P.z, pk = islandKey(px, pz); let hid = 0; St.island = pk;
    for (let i = 0; i < St.recs.length; i++) {
      const r = St.recs[i], o = r.o; if (!r.tile && !o.parent) continue;
      const x = r.tile ? r.cx : o.position.x + r.dx, z = r.tile ? r.cz : o.position.z + r.dz, d = hyp(x - px, z - pz) - r.rad;
      let lim; if (r.tile) lim = (r.isl && r.isl === pk) ? 9999 : CFG.tileFar;
      else if (pk === null) lim = 330; else lim = (r.isl === pk || r.isl === null) ? CFG.sameIsland : CFG.otherIsland;
      if (r.isl === null && !r.tile && pk !== null) lim = Math.max(CFG.otherIsland, 260);   // laut/objek lepas: jarak biasa
      const want = o._c ? d > lim - CFG.hyst : d > lim;
      if (want !== o._c) o._c = want; if (want) hid++;
    }
    St.hidden = hid; St.total = St.recs.length;
  }

  const sys = {
    name: 'stream20', update: function (dt) {
      try {
        if (!St.enabled) { if (St.on) { St.on = false; St.recs.forEach(function (r) { r.o._c = false; }); } return; } St.on = true;
        if (!St.split) { if (G.scene.children.length > 50 && J.Player && J.Player.pos) { St.split = true; St.ready = splitTerrain(); scan(); } return; }
        const t0 = performance.now();
        St.scanAcc += dt; if (St.scanAcc > CFG.scan) { St.scanAcc = 0; scan(); }
        St.acc += dt; if (St.acc > CFG.interval) { St.acc = 0; apply(); }
        St.lastMs = performance.now() - t0;
      } catch (e) { if (!St.err) { St.err = 1; console.warn('stream20', e); } }
    }
  };
  G.register(sys);
  J.Stream = { St: St, CFG: CFG, islandKey: islandKey, apply: apply, scan: scan };
})();
