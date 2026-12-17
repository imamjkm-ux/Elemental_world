/* world2m.js - V1.5.0: manajer dunia: membangun semua wilayah, tekstur & skala pohon/batu lama, pangkas spawn monster di pemukiman,
   culling bangunan/dekor sesuai Jarak Render (histeresis), tick wilayah aktif. */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, W2 = J && J.World2; if (!W2) return;
  const G = J.Game, scene = G.scene, hyp = Math.hypot;
  W2._t = 0; W2.ready = false; W2.errors = [];
  const run = function (name, fn) { try { fn(); } catch (e) { W2.errors.push(name + ': ' + e.message); console.warn('[World2] ' + name, e); } };

  function retexOldNature() {
    const sc = 1.3;
    scene.children.forEach(function (o) {
      if (!o.isInstancedMesh || o.userData.w2seen || o.userData.rdInst) return; o.userData.w2seen = true;
      const gt = o.geometry.type, TX = W2.TX;
      if (gt === 'CylinderGeometry' && o.count > 100) { o.material.map = TX.bark; o.material.needsUpdate = true; }
      else if (gt === 'ConeGeometry' && o.count > 100) { o.material.map = TX.leaf; o.material.needsUpdate = true; }
      else if (gt === 'IcosahedronGeometry' && o.count > 50) { o.material.map = TX.rock; o.material.needsUpdate = true; return; }
      else return;
      const scl = function (a, n) { for (let i = 0; i < n; i++) { const k = i * 16; for (const j of [0, 1, 2, 4, 5, 6, 8, 9, 10]) a[k + j] *= sc; } };   // pohon lebih besar & proporsional
      const en = J.RD && J.RD.inst.find(function (e) { return e.o === o; });
      if (en) scl(en.src, en.n); else scl(o.instanceMatrix.array, o.count);
      o.instanceMatrix.needsUpdate = true; if (J.RD) J.RD.px = 1e9;
    });
  }
  function pruneMonsters() {
    const CH = J.Chunks; if (!CH || !CH.recs) return; let n = 0;
    const zones = [[-62, -490, 72], [-345, 36, 48], [420, -652, 80], [-62, -484, 72]];
    zones.forEach(function (z) { for (let i = CH.recs.length - 1; i >= 0; i--) { const r = CH.recs[i]; if (hyp(r.x - z[0], r.z - z[1]) < z[2]) { const c = r.chunk; if (c) { const k = c.recs.indexOf(r); if (k >= 0) c.recs.splice(k, 1); } if (r.mob) { try { CH.unloadChunk(c); } catch (e) { } } CH.recs.splice(i, 1); n++; } } });
    W2.pruned = n;
  }
  function init() {
    run('retex', retexOldNature);
    run('home', W2.build.home); run('volcano', W2.build.volcano); run('ice', W2.build.ice); run('primitive', W2.build.primitive); run('reef', W2.build.reef);
    run('sky', W2.build.sky); run('interiors', W2.build.interiors);
    if (W2.regions.amethyst) W2.regions.amethyst.always = true; if (W2.regions.icecave) W2.regions.icecave.always = true;
    run('prune', pruneMonsters);
    // daftar objek beranimasi (dikumpulkan sekali; tidak ada traversal per frame)
    W2.anim = []; W2.reg.forEach(function (e) { e.g.children.forEach(function (c) { const u = c.userData; if (u.flame || u.spin || u.spinY || u.pulse || u.bob !== undefined) W2.anim.push({ e: e, c: c, u: u, y0: c.position.y }); }); });
    run('retex2', retexOldNature);
    if (J.RD && J.RD.ready) J.RD.scan();
    W2.ready = true;
  }

  const sys = { name: 'world2', acc: 0, update: function (dt) {
    if (!W2.ready) return; const S = J.Story; if (!S || !S.C || !S.C.Player) return; const P = S.C.Player.pos;
    W2._t += dt; const lvl = (J.RD && J.RD.cur) ? J.RD.cur() : { cull: 150 };
    for (const k in W2.regions) { const r = W2.regions[k]; if (r.always || hyp(P.x - r.x, P.z - r.z) < r.R) { try { r.tick(dt, P); } catch (e) { if (!r.err) { r.err = 1; console.warn('[World2] tick ' + k, e); } } } else if (k === 'ice' && W2.stopSnow) W2.stopSnow(); }
    for (let i = 0; i < W2.tickers.length; i++) W2.tickers[i](dt, P);
    const an = W2.anim, t = W2._t, lowQ = J.Quality && J.Quality.settings.quality === 'low';
    for (let i = 0; i < an.length; i++) { const a = an[i]; if (!a.e.vis || (lowQ && (i & 1) && a.u.flame)) continue; const u = a.u, c = a.c;
      if (u.flame) { c.scale.y = 1 + 0.25 * Math.sin(t * 10 + c.position.x * 3); c.scale.x = c.scale.z = 1 + 0.12 * Math.sin(t * 13); }
      if (u.spin === true) c.rotation.y += dt; if (u.spinY) c.rotation.y += dt * 1.5; if (u.pulse) c.scale.setScalar(0.9 + 0.2 * Math.sin(t * 4)); if (u.bob !== undefined) c.position.y = a.y0 + Math.sin(t * 1.5 + u.bob) * 0.35; }
    sys.acc += dt; if (sys.acc < 0.3) { return; } sys.acc = 0;
    // culling bangunan/dekor/efek dengan histeresis
    let vis = 0;
    for (let i = 0; i < W2.reg.length; i++) {
      const e = W2.reg[i]; const base = lvl.cull * e.mult * (e.kind === 'far' ? 1.8 : e.kind === 'deco' ? 0.8 : e.kind === 'fx' ? 1.1 : 1);
      const d = hyp(P.x - e.x, P.z - e.z), on = e.keep ? true : (e.vis ? d < (base + e.r) * 1.12 : d < base + e.r);
      if (on !== e.vis) { e.vis = on; e.g.visible = on; }
      if (on) vis++;
    }
    W2.visCount = vis;
    if (W2.gateGuard) W2.gateGuard(P); if (W2.doorCheck) W2.doorCheck(P);
  } };
  G.register(sys);
  // dijalankan setelah semua modul siap
  setTimeout(init, 0);
})();
