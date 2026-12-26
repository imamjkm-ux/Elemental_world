/* zeus23.js - V2.3.0: Kerajaan Zeus ditambah: LAUT AWAN bergerak, pulau-pulau langit melayang, menara kubah + ornamen petir.
   Tidak ada desa/rumah di Zeus. Bersifat aditif (tidak menghapus istana lama), idempotent, bisa di-dispose. */
(function boot(n) {
  'use strict';
  const J = window.JKM, T = window.THREE;
  if (!(J && T && J.Game && J.Game.scene && J.World2 && J.World2.ready && J.Game.heightAt)) { if ((n || 0) < 900) setTimeout(function () { boot((n || 0) + 1); }, 100); return; }
  const G = J.Game, hyp = Math.hypot, TAU = Math.PI * 2, Z = J.Zeus23 = { built: false };
  const ZP = { x: 420, z: -652 };
  let seed = 23; const rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  Z.build = function () {
    if (Z.built) return; Z.built = true;
    const y0 = G.heightAt(ZP.x, ZP.z), g = new T.Group(); g.name = 'Zeus23'; g.position.set(ZP.x, 0, ZP.z); G.scene.add(g); Z.group = g;
    const mm = function (c, e, o) { return new T.MeshLambertMaterial({ color: c, emissive: e || 0x000000, flatShading: true, transparent: o !== undefined, opacity: o === undefined ? 1 : o }); };
    const marble = mm(0xc4beac, 0x0c0b08), gold = mm(0xffd860, 0x5a4208), rock = mm(0x8a8478, 0x100e0a), grass = mm(0x7fb060, 0x0a1a06);
    const glow = new T.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false });
    const bx = new T.BoxGeometry(1, 1, 1), cy = new T.CylinderGeometry(1, 1, 1, 12), co = new T.ConeGeometry(1, 1, 8), sp = new T.SphereGeometry(1, 14, 8, 0, TAU, 0, Math.PI / 2);
    const M = function (geo, mat, sx, sy, sz, x, y, z, p) { const o = new T.Mesh(geo, mat); o.scale.set(sx, sy, sz); o.position.set(x, y, z); (p || g).add(o); return o; };
    /* ---- LAUT AWAN: cakram besar tipis, 3 lapisan, melayang pelan ---- */
    Z.clouds = [];
    const cm = [0, 1, 2].map(function (i) { return new T.MeshBasicMaterial({ color: [0xffffff, 0xf2f4ff, 0xe4e8f8][i], transparent: true, opacity: [0.55, 0.45, 0.4][i], depthWrite: false, side: T.DoubleSide }); });
    for (let i = 0; i < 46; i++) { const a = rnd() * TAU, r = 70 + rnd() * 260, L = i % 3, s = 26 + rnd() * 42, c = M(cy, cm[L], s, 0.8 + rnd() * 1.2, s * (0.6 + rnd() * 0.5), Math.cos(a) * r, y0 - 20 - L * 6 + rnd() * 3, Math.sin(a) * r); c.userData = { a: a, r: r, sp: (0.004 + rnd() * 0.01) * (i % 2 ? 1 : -1), y: c.position.y, ph: rnd() * TAU }; Z.clouds.push(c); }
    /* ---- PULAU LANGIT melayang dengan reruntuhan marmer ---- */
    Z.isles = [];
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU + 0.3, r = 105 + (i % 3) * 22, s = 9 + rnd() * 8, ig = new T.Group(); ig.position.set(Math.cos(a) * r, y0 - 6 + (i % 3) * 9, Math.sin(a) * r); g.add(ig);
      const under = M(co, rock, s, s * 1.3, s, 0, -s * 0.65, 0, ig); under.rotation.x = Math.PI; M(cy, grass, s, 0.9, s, 0, 0.2, 0, ig);
      for (let k = 0; k < 4; k++) { const b = k / 4 * TAU; M(cy, marble, 0.55, 5 + (k % 2) * 2, 0.55, Math.cos(b) * s * 0.55, 3, Math.sin(b) * s * 0.55, ig); }
      M(bx, marble, s * 0.9, 0.5, s * 0.9, 0, 5.7, 0, ig).scale.x = s * 1.2;
      ig.userData = { y: ig.position.y, ph: rnd() * TAU }; Z.isles.push(ig);
    }
    /* ---- MENARA KUBAH di sayap istana (+ collider cincin) & ornamen petir ---- */
    const cols = [], tower = function (x, z) {
      const ty = G.heightAt(ZP.x + x, ZP.z + z), tg = new T.Group(); tg.position.set(x, ty, z); g.add(tg);
      M(cy, marble, 3.6, 3, 3.6, 0, 1.5, 0, tg); M(cy, marble, 3.0, 16, 3.0, 0, 11, 0, tg); for (let i = 0; i < 3; i++) M(cy, gold, 3.25, 0.5, 3.25, 0, 4 + i * 5.5, 0, tg);
      M(sp, mm(0x6fb8e8, 0x103050), 4.2, 3.6, 4.2, 0, 19, 0, tg); M(co, gold, 0.35, 5, 0.35, 0, 23.5, 0, tg);
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; M(bx, glow, 0.25, 3.6, 0.25, Math.cos(a) * 3.1, 11, Math.sin(a) * 3.1, tg).rotation.z = (i % 2 ? 0.3 : -0.3); }
      const c = { x: ZP.x + x, z: ZP.z + z, r: 3.7, z23: true }; G.colliders.push(c); cols.push(c); return tg;
    };
    Z.towers = [tower(-30, -38), tower(30, -38), tower(-30, 20), tower(30, 20)]; Z.cols = cols;
    Z.built = true;
  };
  Z.purge = function () { if (!Z.group) return; G.scene.remove(Z.group); Z.group.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); }); const cl = G.colliders; for (let i = cl.length - 1; i >= 0; i--) if (cl[i].z23) cl.splice(i, 1); Z.group = null; Z.built = false; };
  let t = 0;
  G.register({ name: 'zeus23', update: function (dt) {
    const P = J.Story && J.Story.C && J.Story.C.Player && J.Story.C.Player.pos; if (!P) return;
    const near = hyp(P.x - ZP.x, P.z - ZP.z) < 420; if (near && !Z.built) Z.build(); if (!Z.built || !Z.group) return; Z.group.visible = near; if (!near) return;
    t += dt; Z.clouds.forEach(function (c) { const u = c.userData; u.a += u.sp * dt; c.position.x = Math.cos(u.a) * u.r; c.position.z = Math.sin(u.a) * u.r; c.position.y = u.y + Math.sin(t * 0.3 + u.ph) * 0.8; });
    Z.isles.forEach(function (i) { i.position.y = i.userData.y + Math.sin(t * 0.5 + i.userData.ph) * 1.2; i.rotation.y += dt * 0.03; });
  } });
})(0);
