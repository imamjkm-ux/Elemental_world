/* cam29.js - V2.9.0: TABRAKAN KAMERA CINEMATIC.
   Membungkus Game.camOverride (kamera sinematik/skill): setelah kamera diposisikan, (1) kamera tidak boleh masuk tanah / bukit (dipendekkan ke titik aman),
   (2) bangunan/pohon besar yang menghalangi garis pandang kamera->target dibuat TRANSPARAN sementara (materi diklon, dipulihkan 0.3 dtk setelah tidak menghalangi),
   (3) kamera tidak boleh di dalam tanah. Aman Android: daftar penghalang dibangun ulang tiap 0.8 dtk, 1 raycast per frame, tanpa InstancedMesh. J.Cam29.stats untuk uji. */
(function boot29c(n) {
  'use strict';
  const J = window.JKM, T = window.THREE; if (!(J && T && J.Game && J.Game.camera && J.Game.scene && J.Game.register)) { if ((n || 0) < 600) setTimeout(function () { boot29c((n || 0) + 1); }, 100); return; }
  const G = J.Game, cam = G.camera, CL = J.Cam29 = { stats: { adjusted: 0, faded: 0, maxFaded: 0, lifted: 0, frames: 0 }, look: null, lookT: 0, list: [], listT: 0, faded: new Map() };
  const l0 = cam.lookAt.bind(cam); cam.lookAt = function (x, y, z) { if (x && x.isVector3) CL.look = (CL.look || new T.Vector3()).copy(x); else CL.look = (CL.look || new T.Vector3()).set(x, y, z); CL.lookT = performance.now(); return l0.apply(cam, arguments); };
  const ray = new T.Raycaster(), dir = new T.Vector3(), sp = new T.Sphere(), box = new T.Box3();
  function refresh() {
    const out = [], c = cam.position; G.scene.traverse(function (o) {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || !o.material || Array.isArray(o.material) || o.userData.noOccl) return; const mt = o.material;
      if (mt.blending === T.AdditiveBlending || (mt.transparent && mt.opacity < 0.9 && !o.userData._cam) || mt.isShaderMaterial || mt.isSpriteMaterial) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); sp.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); if (sp.radius < 0.7 || sp.radius > 45 || sp.center.distanceTo(c) > 90) return; out.push(o); });
    CL.list = out;
  }
  function fade(o) {
    let e = CL.faded.get(o); if (!e) { const orig = o.material, cl = orig.clone(); cl.transparent = true; cl.opacity = 0.2; cl.depthWrite = false; o.material = cl; o.userData._cam = 1; e = { orig: orig, cl: cl }; CL.faded.set(o, e); CL.stats.faded++; }
    e.t = performance.now();
  }
  function restore(force) {
    const now = performance.now(); CL.faded.forEach(function (e, o) { if (force || now - e.t > 300) { o.material = e.orig; e.cl.dispose(); delete o.userData._cam; CL.faded.delete(o); } });
  }
  function adjust() {
    const T0 = CL.look; if (!T0 || performance.now() - CL.lookT > 250) return; CL.stats.frames++;
    const C = cam.position; dir.subVectors(C, T0); const L = dir.length(); if (L < 0.8) return; dir.multiplyScalar(1 / L); let Lm = L;
    for (let i = 1; i <= 8; i++) { const s = L * i / 8, x = T0.x + dir.x * s, y = T0.y + dir.y * s, z = T0.z + dir.z * s; if (y < G.heightAt(x, z) + 0.7) { Lm = Math.min(Lm, Math.max(1.5, L * (i - 1) / 8)); break; } }
    const now = performance.now(); if (now - CL.listT > 800) { CL.listT = now; cam.updateMatrixWorld(true); refresh(); }
    ray.set(T0, dir); ray.far = Lm; const hits = ray.intersectObjects(CL.list, false); hits.forEach(function (h) { if (h.distance > 1.6 && h.distance < Lm - 0.2) fade(h.object); });
    restore(false); CL.stats.maxFaded = Math.max(CL.stats.maxFaded, CL.faded.size);
    if (Lm < L) { C.copy(T0).addScaledVector(dir, Lm); CL.stats.adjusted++; }
    const hh = G.heightAt(C.x, C.z) + 1.0; if (C.y < hh) { C.y = hh; CL.stats.lifted++; }
    if (Lm < L || C.y === hh) cam.lookAt(T0);
  }
  let fn0 = G.camOverride || null, wrapped = null;
  Object.defineProperty(G, 'camOverride', { configurable: true, enumerable: true, get: function () { return wrapped; }, set: function (f) { fn0 = f; if (!f) { wrapped = null; restore(true); } else wrapped = function () { const r = f.apply(this, arguments); if (r) { try { adjust(); } catch (e) { CL.err = e.message; } } return r; }; } });
  if (fn0) G.camOverride = fn0;
  G.register({ name: 'cam29', update: function () { if (!wrapped && CL.faded.size) restore(true); } });
})();
