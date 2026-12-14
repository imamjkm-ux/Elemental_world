/* ==========================================================
   JKM: ELEMENTAL WORLD - V1.1.0  |  fusionset.js
   Skill Fusion 1-8: Plasma, Uap, Uap Beku, Magma, Bara,
   Kabut Beku, Badai, Lumpur.  (9-15 ada di fusionset2.js)
   ========================================================== */
'use strict';
(function () {
  const J = window.JKM, F = J && J.Fusion;
  if (!F || typeof THREE === 'undefined') return;
  const T = THREE, TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a), clamp = J.util.clamp;
  const V = () => J.VFX, gh = (x, z) => J.Game.heightAt(x, z), K = F.K, IMP = F.IMP, BV = F.BV;
  const kit = F.kit = {
    mat: (c, o, tex, add) => V().mat(c, o, tex, add !== false),
    mesh: (geo, mat, x, y, z, sx, sy, sz) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.scale.set(sx || 1, sy == null ? (sx || 1) : sy, sz == null ? (sx || 1) : sz); return m; },
    em: (x, y, z, o) => V().emit(Object.assign({ x: x, y: y, z: z }, o)),
    bu: (x, y, z, o) => V().burst(x, y, z, o),
    rnd: (r) => rand(-r, r),
    pt: (x, z) => new T.Vector3(x, gh(x, z) + 1.0, z)
  };
  const mat = kit.mat, mesh = kit.mesh, em = kit.em, bu = kit.bu;
  const front = (c, d) => ({ x: c.P.x + c.dir.x * d, z: c.P.z + c.dir.z * d });
  const hand = (c) => ({ x: c.P.x + c.dir.x * 0.9, y: c.P.y + 1.4, z: c.P.z + c.dir.z * 0.9 });
  const yawOf = (d) => Math.atan2(d.x, d.z);
  /* tabung memanjang sepanjang +z */
  const cylZ = (r0, r1, len, seg) => new T.CylinderGeometry(r1, r0, len, seg || 8, 1, true).rotateX(Math.PI / 2);
  const coneZ = (r, len, seg) => new T.ConeGeometry(r, len, seg || 6).rotateX(Math.PI / 2);
  const cloudPuff = (x, y, z, o) => em(x, y, z, Object.assign({ life: 1.2, s0: 1, s1: 2.6, tex: 'smoke', add: false, a0: 0.45 }, o));
  /* kontrol bersama: pusaran yang menarik musuh */
  function vortex(c, x, z, R, life, opt) {
    const dir = opt.dir || 1, y0 = gh(x, z), grp = new T.Group(); grp.position.set(x, y0, z);
    for (let i = 0; i < opt.layers; i++) {
      const k = i / (opt.layers - 1 || 1), m = mesh(new T.CylinderGeometry(R * (0.35 + 0.65 * k) * 0.55, R * (0.12 + 0.2 * k) * 0.55, opt.h * (0.5 + 0.5 * k), 16, 1, true), mat(opt.col[i % opt.col.length], 0.5 - k * 0.2, opt.tex[i % opt.tex.length]), 0, opt.h * (0.25 + 0.25 * k), 0);
      grp.add(m);
    }
    const R2 = V().add(grp, life + 0.4, function (o, k, dt, t) {
      const fade = clamp(t / 0.4, 0, 1) * clamp((life + 0.4 - t) / 0.4, 0, 1);
      o.children.forEach(function (m, i) { m.rotation.y += dt * dir * (6 + i * 2.5); m.material.opacity = (0.5 - i * 0.07) * fade; m.scale.set(0.3 + 0.7 * fade, 1, 0.3 + 0.7 * fade); });
    });
    const tk = F.ticker(opt.tick || 0.5), em2 = F.ticker(0.05);
    F.zone(life, function (dt, t) {
      F.circ(x, z, R, function (m) {
        F.pull(m, x, z, (opt.pull || 3) * dt, 1.2); F.tangent(m, x, z, (opt.swirl || 2) * dt, dir);
        if (opt.vuln) F.vuln(m, 1.2, opt.vuln); if (opt.blind) F.blind(m, 1.2); if (opt.slow) F.slow(m, 0.6, opt.slow);
      });
      if (em2(dt)) for (let i = 0; i < 3; i++) { const a = rand(0, TAU), r = rand(0.3, 1) * R, hh = rand(0, opt.h); em(x + Math.cos(a) * r, y0 + hh, z + Math.sin(a) * r, { vx: -Math.sin(a) * 6 * dir, vz: Math.cos(a) * 6 * dir, vy: 1.5, life: 0.7, s0: opt.ps || 0.5, s1: 0.1, c0: opt.pc[i % opt.pc.length], tex: opt.pt || 'glow', add: opt.padd !== false, a0: 0.8 }); }
      if (tk(dt)) { F.circ(x, z, R, function (m) { F.hit(m, opt.mul, c.el, opt.extra, { x: x, z: z }); }); if (opt.tickFx) opt.tickFx(x, y0, z); }
    }, function () { if (opt.onEnd) opt.onEnd(x, y0, z); });
    return R2;
  }
  F.vortex = vortex;

  /* =======================================================
     1. PLASMA  (Api + Petir)
     ======================================================= */
  IMP.plasma = function (x, y, z, s) {
    bu(x, y, z, { n: 10 * s + 4, speed: 8, life: 0.45, s0: 0.5, s1: 0.04, c0: 0xffe9a8, c1: 0xff6fd0, tex: 'spark', g: 2 });
    V().ringWave(x, z, 0.3, 2.2 + 3 * s, 0xff6fd0, 0.35, { opacity: 0.8 });
    if (s > 0.8) { V().flash('#ffd0f0', 0.1, 0.12); F.env('plasma', x, z, 1.8); }
  };
  BV.plasma = function (g) {
    const core = F.spr(g, 'spark', 0xffffff, 0.95), halo = F.spr(g, 'glow', 0xff6fd0, 1.9, 0.75);
    return function (p, dt, t) { core.material.rotation += dt * 16; halo.scale.setScalar(1.7 + 0.4 * Math.sin(t * 30)); em(p.x, p.y, p.z, { vx: rand(-2, 2), vy: rand(-2, 2), vz: rand(-2, 2), life: 0.25, s0: 0.32, s1: 0.03, c0: Math.random() < 0.5 ? 0xffe9a8 : 0xff6fd0, tex: 'spark' }); };
  };
  K.plasma = {
    s1: function (c) {
      const el = c.el, sk = c.sk, self = this, h = hand(c);
      this.shoot({ el: el, x: h.x, z: h.z, dx: c.dir.x, dz: c.dir.z, speed: 52, range: 30, r: 1.1, pierce: true, h: 1.4,
        build: function (g) {
          g.add(mesh(cylZ(0.07, 0.07, 3.6), mat(0xffe9a8, 0.95, 'glow'), 0, 0, 0));
          g.add(mesh(coneZ(0.26, 1.3), mat(0xffffff, 1, 'glow'), 0, 0, 2.4));
          g.add(mesh(coneZ(0.55, 3.2), mat(0xff6fd0, 0.5, 'flame'), 0, 0, -2.2).rotateY(Math.PI));
          const rings = [-0.9, 0, 0.9].map(function (z) { const r = mesh(new T.TorusGeometry(0.36, 0.045, 6, 16), mat(0xff9be0, 0.9, 'glow'), 0, 0, z); g.add(r); return r; });
          F.spr(g, 'glow', 0xff6fd0, 2.2, 0.6);
          return function (p, dt, t) { rings.forEach(function (r, i) { r.rotation.z += dt * (9 + i * 4); r.scale.setScalar(1 + 0.2 * Math.sin(t * 25 + i)); }); em(p.x - c.dir.x, p.y, p.z - c.dir.z, { vx: rand(-1.5, 1.5), vy: rand(-1, 2), vz: rand(-1.5, 1.5), life: 0.4, s0: 0.35, s1: 0.03, c0: 0xffe9a8, c1: 0xff3ca0, tex: 'spark' }); };
        },
        onHit: function (p, m) { self.hit(m, sk.mul, el, { burn: sk.burn }, { x: p.x, z: p.z }); self.vuln(m, 3, 0.2); self.shock(m, 1.5, 0.12); IMP.plasma(m.pos.x, m.pos.y + 1.2, m.pos.z, 0.8); self.snd('plasma', 'hit'); V().shake(0.08, 0.15); },
        onEnd: function (p) { IMP.plasma(p.x, p.y, p.z, 0.5); }
      });
    },
    dashStart: function (el, d) {
      const P = C0().Player.pos, x = P.x, z = P.z, y = gh(x, z), self = this, g = new T.Group(); g.position.set(x, y + 0.15, z);
      const ring = mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat(0xff6fd0, 0.8, 'ringwave'), 0, 0, 0, 3.2, 1, 3.2), core = F.spr(g, 'spark', 0xffe9a8, 1.2, 0.95);
      core.position.y = 0.6; g.add(ring);
      V().burst(x, y + 1, z, { n: 16, speed: 7, life: 0.6, s0: 0.5, s1: 0.04, c0: 0xffe9a8, c1: 0xff6fd0, tex: 'spark', g: 0 }); V().flash('#ffd0f0', 0.12, 0.12);
      let used = false; const rec = V().add(g, 6, function (o, k, dt, t) {
        ring.rotation.y += dt * 2; core.material.rotation += dt * 9; core.scale.setScalar(1 + 0.3 * Math.sin(t * 14)); if (Math.random() < dt * 14) em(x + rand(-1.2, 1.2), y + 0.6, z + rand(-1.2, 1.2), { vy: 2, life: 0.3, s0: 0.3, s1: 0.03, c0: 0xffe9a8, tex: 'spark' });
        if (used || t < 0.3) return;
        let near = false; F.circ(x, z, 2.6, function () { near = true; });
        if (near) { used = true; V().kill(rec); F.circ(x, z, 4.2, function (m) { F.hit(m, 2.2, el, null, { x: x, z: z }); F.shock(m, 2.5, 0.15); F.push(m, x, z, 5); }); IMP.plasma(x, y + 0.6, z, 1.2); V().shake(0.2, 0.3); self.snd('plasma', 'ultHit', 0.7); }
      });
    },
    dashTick: function (el, d, dt) { const P = C0().Player.pos; em(P.x + rand(-0.3, 0.3), P.y + rand(0.4, 1.8), P.z + rand(-0.3, 0.3), { life: 0.35, s0: 0.5, s1: 0.05, c0: 0xff6fd0, tex: 'glow' }); if (Math.random() < 0.5) em(P.x, P.y + 1, P.z, { vx: rand(-3, 3), vy: rand(0, 3), vz: rand(-3, 3), life: 0.3, s0: 0.35, s1: 0.03, c0: 0xffe9a8, tex: 'spark' }); },
    dashEnd: function (el, d) { const P = C0().Player.pos; IMP.plasma(P.x, P.y + 1, P.z, 0.5); },
    ult: function (c) {
      const el = c.el, sk = c.sk, self = this, P = c.P, dx = c.dir.x, dz = c.dir.z, yaw = yawOf(c.dir), v = V();
      const ox = P.x + dx * 2.2, oz = P.z + dz * 2.2, oy = P.y + 1.7; this.lock(1.9); C0().Player.heading = yaw;
      const orb = new T.Group(); orb.position.set(ox, oy, oz);
      const core = F.spr(orb, 'glow', 0xffffff, 1, 1), mid = F.spr(orb, 'glow', 0xff9be0, 2, 0.8), halo = F.spr(orb, 'glow', 0xff3ca0, 3, 0.45);
      const rings = [0, 1, 2].map(function (i) { const r = mesh(new T.TorusGeometry(1, 0.05, 6, 28), mat(0xffd0f0, 0.8, 'glow'), 0, 0, 0); r.rotation.set(i * 1.0, i * 0.7, 0); orb.add(r); return r; });
      v.add(orb, 1.7, function (o, k, dt, t) {
        const s = 0.3 + 3.2 * k * k; core.scale.setScalar(s * 0.5); mid.scale.setScalar(s); halo.scale.setScalar(s * 1.5); rings.forEach(function (r, i) { r.scale.setScalar(s * (0.8 + i * 0.15)); r.rotation.x += dt * (6 + i * 3); r.rotation.y += dt * 4; });
        v.shake(0.03 + k * 0.1, 0.06); if (Math.random() < 0.8) { const a = rand(0, TAU), e = rand(-1, 1), r = 7 * (1 - k * 0.5); em(ox + Math.cos(a) * r, oy + e * r * 0.6, oz + Math.sin(a) * r, { vx: -Math.cos(a) * r * 1.3, vy: -e * r * 0.8, vz: -Math.sin(a) * r * 1.3, life: 0.75, s0: 0.4, s1: 0.05, c0: 0xffe9a8, c1: 0xff3ca0, tex: 'spark' }); }
      });
      v.sfx('charge', 0.7);
      this.after(1.7, function () {
        const len = 30, w = 4, mid = new T.Group(), cy = oy;
        const layers = [[1.9, 0xff3ca0, 0.35], [1.1, 0xff9be0, 0.6], [0.5, 0xffffff, 0.95]].map(function (l) { const m = mesh(cylZ(l[0], l[0], len, 12), mat(l[1], l[2], 'glow'), 0, 0, len / 2); mid.add(m); return m; });
        mid.position.set(ox, cy, oz); mid.rotation.y = yaw;
        v.add(mid, 0.9, function (o, k, dt, t) { const f = k < 0.15 ? k / 0.15 : (1 - k) / 0.85; layers.forEach(function (m, i) { m.scale.set(f * (1 + 0.12 * Math.sin(t * 60 + i)), f * (1 + 0.12 * Math.cos(t * 55 + i)), 1); }); });
        v.flash('#ffd0f0', 0.28, 0.35); v.shake(0.5, 0.7); self.snd('plasma', 'ultHit', 1);
        for (let i = 0; i < 14; i++) { const t = i / 14 * len; em(ox + dx * t, cy, oz + dz * t, { vx: rand(-3, 3), vy: rand(1, 5), vz: rand(-3, 3), life: 0.6, s0: 0.6, s1: 0.05, c0: 0xffe9a8, c1: 0xff3ca0, tex: 'spark', g: 4 }); }
        F.rect(ox, oz, dx, dz, len, w, function (m) { self.hit(m, sk.mul, el, { burn: { t: 4, dps: 0.3 } }, { x: ox, z: oz }); self.shock(m, 3, 0.2); self.vuln(m, 3, 0.15); });
        for (let i = 2; i <= len; i += 5) { F.stamp(ox + dx * i, oz + dz * i, 2.4, 'scorch', 0xff9be0, 3.6, 0.7); F.ring(ox + dx * i, oz + dz * i, 0.4, 3, 0xff6fd0, 0.4, 0.7); }
        const tk = F.ticker(0.5);   // jejak panas sementara di lintasan
        F.zone(3.5, function (dt, t) {
          if (tk(dt)) F.rect(ox, oz, dx, dz, len, w * 0.85, function (m) { self.hit(m, 0.35, el, { burn: { t: 2, dps: 0.15 } }, null); F.shock(m, 1, 0.1); });
          if (Math.random() < dt * 18) { const q = rand(2, len); em(ox + dx * q + rand(-1.5, 1.5) * dz, gh(ox + dx * q, oz + dz * q) + 0.3, oz + dz * q - rand(-1.5, 1.5) * dx, { vy: 1.5, life: 0.7, s0: 0.5, s1: 0.1, c0: 0xffa0d8, tex: 'ember' }); }
        }, function () { self.snd('plasma', 'end'); });
      });
    }
  };
  function C0() { return F.ctx(); }

  /* =======================================================
     2. UAP  (Air + Api)
     ======================================================= */
  IMP.uap = function (x, y, z, s) {
    bu(x, y, z, { n: 8 * s + 3, speed: 5, life: 1, s0: 0.8, s1: 2.2, c0: 0xeaf4f8, tex: 'smoke', add: false, a0: 0.5, g: -1 });
    V().ringWave(x, z, 0.3, 2 + 2.5 * s, 0xffffff, 0.45, { opacity: 0.6 });
    if (s > 0.8) bu(x, y, z, { n: 6, speed: 6, life: 0.6, s0: 0.3, s1: 0.04, c0: 0xffb070, tex: 'ember' });
  };
  BV.uap = function (g) {
    const a = F.spr(g, 'smoke', 0xf2f6f8, 1.5, 0.7); a.material.blending = T.NormalBlending; F.spr(g, 'glow', 0xffb070, 0.9, 0.5);
    return function (p, dt, t) { a.material.rotation += dt * 3; cloudPuff(p.x, p.y, p.z, { vx: rand(-1, 1), vy: rand(0.3, 1.2), vz: rand(-1, 1), life: 0.7, s0: 0.6, s1: 1.6, c0: 0xf2f6f8, a0: 0.4 }); };
  };
  K.uap = {
    s1: function (c) {
      const el = c.el, sk = c.sk, self = this, P = c.P, dx = c.dir.x, dz = c.dir.z, v = V();
      v.sfx('whoosh', 0.5); v.shake(0.12, 0.5);
      const n = F.ticker(0.03); let acc = 0;
      F.zone(0.65, function (dt, t, k) {
        const hx = P.x + dx * 0.9, hz = P.z + dz * 0.9, hy = P.y + 1.3;
        if (n(dt)) for (let i = 0; i < 5; i++) { const sp = rand(-0.5, 0.5), vx = (dx * Math.cos(sp) - dz * Math.sin(sp)) * rand(14, 20), vz = (dz * Math.cos(sp) + dx * Math.sin(sp)) * rand(14, 20); em(hx, hy, hz, { vx: vx, vz: vz, vy: rand(-0.4, 1.4), life: 0.65, s0: 0.5, s1: 2.0, c0: i % 3 ? 0xf2f6f8 : 0xffd0a0, tex: i % 3 ? 'smoke' : 'glow', add: i % 3 === 0, a0: 0.55, drag: 1.2 }); }
      });
      F.cone(P.x, P.z, dx, dz, 11.5, 0.5, function (m, d) {
        self.hit(m, sk.mul, el, null, { x: P.x - dx, z: P.z - dz }); F.push(m, P.x, P.z, 8); self.blind(m, 4.5);
        V().burst(m.pos.x, m.pos.y + 1.2, m.pos.z, { n: 8, speed: 4, life: 0.8, s0: 0.7, s1: 1.8, c0: 0xf2f6f8, tex: 'smoke', add: false, a0: 0.5 });
      });
      F.env('uap', P.x + dx * 5, P.z + dz * 5, 3);
    },
    s2: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), LIFE = 7.5, R = 6.5;
      v.sfx('whoosh', 0.4); C0().Combat.buff = { t: LIFE, defMul: 1.25 };
      const grp = new T.Group(), P = c.P;
      const layers = [0, 1, 2].map(function (i) { const m = mesh(new T.CylinderGeometry(R * 0.9, R * 0.8, 3.4, 18, 1, true), mat(0xf4f8fa, 0.42, 'cloud', false), 0, 1.7, 0); m.material.blending = T.NormalBlending; m.rotation.y = i * 1.3; grp.add(m); return m; });
      const ring = mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat(0xdfe9ee, 0.5, 'ringwave'), 0, 0.2, 0, R * 2.1, 1, R * 2.1); grp.add(ring);
      v.add(grp, LIFE, function (o, k, dt, t) {
        o.position.set(P.x, gh(P.x, P.z), P.z); const f = clamp(t / 0.6, 0, 1) * clamp((LIFE - t) / 1.2, 0, 1);
        layers.forEach(function (m, i) { m.rotation.y += dt * (0.8 + i * 0.5) * (i % 2 ? -1 : 1); m.scale.set(f, 1 + 0.08 * Math.sin(t * 2 + i), f); m.material.opacity = 0.42 * f; });
        ring.material.opacity = 0.5 * f;
      });
      const tk = F.ticker(1), em2 = F.ticker(0.06);
      F.zone(LIFE, function (dt, t) {
        if (em2(dt)) { const a = rand(0, TAU), r = rand(0.5, R); cloudPuff(P.x + Math.cos(a) * r, P.y + rand(0.2, 3), P.z + Math.sin(a) * r, { vx: Math.cos(a + 1.6) * 1.8, vz: Math.sin(a + 1.6) * 1.8, vy: 0.5, life: 1.6, s0: 1.2, s1: 2.8, c0: 0xf4f8fa, a0: 0.35 }); }
        F.circ(P.x, P.z, R, function (m) { F.blind(m, 1.2); F.slow(m, 0.8, 0.8); });
        if (tk(dt)) { F.circ(P.x, P.z, R, function (m) { self.hit(m, sk.mul, el, null, P); }); }
      }, function () { self.snd('uap', 'end'); });
    },
    ult: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), x = c.tgt.x, z = c.tgt.z, y = gh(x, z), R = sk.radius;
      v.telegraph('circle', x, z, R, 0, 1.0); v.sfx('rumble', 0.7);
      for (let i = 0; i < 10; i++) this.after(i * 0.08, function () { v.shake(0.1, 0.15); em(x + rand(-R, R) * 0.7, y + 0.3, z + rand(-R, R) * 0.7, { vy: 3, life: 0.6, s0: 0.5, s1: 1.2, c0: 0xf2f6f8, tex: 'smoke', add: false, a0: 0.4 }); });
      this.after(1.0, function () {
        F.stamp(x, z, R * 0.9, 'crack', 0xffb070, 5, 0.85); F.ring(x, z, 0.5, R * 1.3, 0xffffff, 0.7, 0.8); v.flash('#ffffff', 0.22, 0.3); v.shake(0.55, 0.9); self.snd('uap', 'ultHit', 1);
        const col = new T.Group(); col.position.set(x, y, z);
        const ms = [0, 1, 2].map(function (i) { const m = mesh(new T.CylinderGeometry(R * (0.55 - i * 0.12), R * (0.8 - i * 0.15), 30, 16, 1, true), mat(i === 2 ? 0xffd9b0 : 0xf4f8fa, 0.6 - i * 0.12, i === 2 ? 'glow' : 'cloud', i === 2), 0, 15, 0); if (i < 2) m.material.blending = T.NormalBlending; col.add(m); return m; });
        v.add(col, 2.2, function (o, k, dt, t) { const e = k < 0.12 ? k / 0.12 : 1, f = 1 - Math.pow(Math.max(0, (k - 0.55) / 0.45), 2); ms.forEach(function (m, i) { m.rotation.y += dt * (9 + i * 4); m.scale.set(e * f, e, e * f); m.material.opacity = (0.6 - i * 0.12) * f; }); });
        for (let i = 0; i < 40; i++) em(x + rand(-R, R) * 0.6, y + 0.5, z + rand(-R, R) * 0.6, { vx: rand(-3, 3), vy: rand(8, 20), vz: rand(-3, 3), life: 1.6, s0: 1.2, s1: 3.4, c0: 0xf2f6f8, tex: 'smoke', add: false, a0: 0.55, g: 4 });
        F.circ(x, z, R, function (m) {
          self.hit(m, sk.mul * 0.55, el, { burn: { t: 2, dps: 0.12 } }, { x: x, z: z }); F.blind(m, 4);
          if (!F.lift(m, 7, function (mm) { self.hit(mm, sk.mul * 0.45, el, { slow: { t: 2, f: 0.6 } }, { x: mm.pos.x, z: mm.pos.z }); V().ringWave(mm.pos.x, mm.pos.z, 0.3, 3, 0xf4f8fa, 0.4, { opacity: 0.7 }); V().burst(mm.pos.x, mm.pos.y + 0.3, mm.pos.z, { n: 8, speed: 5, life: 0.8, s0: 0.8, s1: 2, c0: 0xf2f6f8, tex: 'smoke', add: false, a0: 0.5 }); V().shake(0.15, 0.2); self.snd('uap', 'hit'); })) { self.hit(m, sk.mul * 0.45, el, { stun: 0.6 }, { x: x, z: z }); F.push(m, x, z, 4); }
        });
        const tk = F.ticker(0.35); F.zone(2.2, function (dt, t) { if (tk(dt) && t < 1.8) { const a = rand(0, TAU), r = rand(2, R); V().burst(x + Math.cos(a) * r, y + 0.2, z + Math.sin(a) * r, { n: 6, speed: 5, life: 0.8, s0: 0.8, s1: 2.4, c0: 0xf2f6f8, tex: 'smoke', add: false, a0: 0.5, elevMin: 0.8, elevMax: 1.4 }); } });
      });
    }
  };

  /* =======================================================
     3. UAP BEKU  (Api + Es)
     ======================================================= */
  IMP.uapbeku = function (x, y, z, s) {
    bu(x, y, z, { n: 8 * s + 3, speed: 5, life: 0.9, s0: 0.35, s1: 0.04, c0: 0xdff8ff, tex: 'shard', g: 7, spin: 5 });
    bu(x, y, z, { n: 5, speed: 3, life: 1.3, s0: 0.9, s1: 2.2, c0: 0xcff4ff, tex: 'smoke', add: false, a0: 0.4, g: -0.6 });
    V().ringWave(x, z, 0.3, 2 + 2 * s, 0xa8ecff, 0.4, { opacity: 0.7 });
  };
  BV.uapbeku = function (g) {
    const sh = mesh(new T.OctahedronGeometry(0.5, 0), V().lit(0xffffff, V().tex('ice'), { emissive: 0x58b8ff, emissiveIntensity: 0.6, roughness: 0.15, transparent: true, opacity: 0.92 }), 0, 0, 0, 0.45, 0.45, 1.4); g.add(sh); F.spr(g, 'glow', 0xffc890, 0.9, 0.45);
    return function (p, dt, t) { sh.rotation.z += dt * 6; cloudPuff(p.x, p.y, p.z, { life: 0.9, s0: 0.5, s1: 1.4, c0: 0xcff4ff, a0: 0.35 }); };
  };
  function mistCloud(x, z, R, life, fn) {
    const v = V(), y = gh(x, z), grp = new T.Group(); grp.position.set(x, y + 0.2, z);
    const ps = [0, 1, 2, 3].map(function (i) { const m = mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat(0xcff4ff, 0.4, 'cloud', false), 0, 0.2 + i * 0.5, 0, R * 2, 1, R * 2); m.material.blending = T.NormalBlending; m.rotation.y = i * 1.4; grp.add(m); return m; });
    v.add(grp, life, function (o, k, dt, t) { const f = clamp(t / 0.5, 0, 1) * clamp((life - t) / 0.8, 0, 1); ps.forEach(function (m, i) { m.rotation.y += dt * (0.3 + 0.2 * i) * (i % 2 ? -1 : 1); m.material.opacity = 0.42 * f; }); });
    const em2 = F.ticker(0.09);
    F.zone(life, function (dt, t) { if (em2(dt)) { const a = rand(0, TAU), r = rand(0, R); cloudPuff(x + Math.cos(a) * r, y + rand(0.3, 1.8), z + Math.sin(a) * r, { vx: 0.9, vz: 0.5, life: 1.5, s0: 1, s1: 2.4, c0: 0xcff4ff, a0: 0.3 }); } if (fn) fn(dt, t); });
  }
  K.uapbeku = {
    s1: function (c) {
      const el = c.el, sk = c.sk, self = this, h = hand(c);
      this.shoot({ el: el, x: h.x, z: h.z, dx: c.dir.x, dz: c.dir.z, speed: 34, range: 24, r: 0.9, h: 1.3,
        build: function (g) { const sh = mesh(new T.OctahedronGeometry(0.5, 0), V().lit(0xffffff, V().tex('ice'), { emissive: 0x58b8ff, emissiveIntensity: 0.7, roughness: 0.15, transparent: true, opacity: 0.95 }), 0, 0, 0, 0.55, 0.55, 2.2); g.add(sh); F.spr(g, 'glow', 0xffc890, 1.3, 0.5); F.spr(g, 'glow', 0xa8ecff, 2.2, 0.35);
          return function (p, dt, t) { sh.rotation.z += dt * 8; cloudPuff(p.x - c.dir.x, p.y, p.z - c.dir.z, { life: 0.9, s0: 0.7, s1: 1.8, c0: 0xcff4ff, a0: 0.4 }); em(p.x, p.y, p.z, { vx: rand(-1, 1), vy: rand(-1, 1), vz: rand(-1, 1), life: 0.5, s0: 0.2, s1: 0.03, c0: 0xdff8ff, tex: 'shard', g: 3 }); }; },
        onHit: function (p, m) {
          self.hit(m, sk.mul, el, null, { x: p.x, z: p.z }); IMP.uapbeku(m.pos.x, m.pos.y + 1, m.pos.z, 1); self.snd('uapbeku', 'hit');
          const x = m.pos.x, z = m.pos.z; let stack = 0; self.slow(m, 3, 0.8);
          mistCloud(x, z, 3.6, 3.6, function (dt) { F.circ(x, z, 3.6, function (mm) { stack = Math.min(1, stack + dt * 0.3); F.slow(mm, 0.6, 0.85 - stack * 0.5); }); });
        } });
    },
    s2: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), P = c.P, R = 8, LIFE = 6.5; v.sfx('crack', 0.5);
      F.stamp(P.x, P.z, R, 'frost', 0xffffff, LIFE, 0.8); v.ringWave(P.x, P.z, 0.5, R * 1.1, 0xa8ecff, 0.7, { opacity: 0.8 }); v.flash('#bfe8ff', 0.08, 0.15);
      const px = P.x, pz = P.z, tk = F.ticker(1);
      mistCloud(px, pz, R, LIFE, function (dt) {
        F.circ(px, pz, R, function (m) { F.slow(m, 0.5, 0.55); m.atkCd += dt * 0.7; });
        if (tk(dt)) { F.circ(px, pz, R, function (m) { self.hit(m, sk.mul, el, null, { x: px, z: pz }); V().burst(m.pos.x, m.pos.y + 0.6, m.pos.z, { n: 3, speed: 3, life: 0.7, s0: 0.3, s1: 0.04, c0: 0xdff8ff, tex: 'shard', g: 5 }); }); }
      });
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; this.after(0.05 * i, function () { const x = px + Math.cos(a) * R * 0.85, z = pz + Math.sin(a) * R * 0.85; F.shardCrystal(x, z, rand(1.2, 2.2), LIFE - 0.6, 0xa8ecff); }); }
    },
    ult: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), x = c.tgt.x, z = c.tgt.z, R = sk.radius, LIFE = 6;
      v.telegraph('circle', x, z, R, 0, 1.1); v.sfx('charge', 0.6);
      this.after(1.1, function () {
        v.flash('#d8f4ff', 0.25, 0.4); v.shake(0.4, 0.7); self.snd('uapbeku', 'ultHit', 1); F.stamp(x, z, R * 1.05, 'frost', 0xffffff, LIFE, 0.9); F.ring(x, z, 0.5, R * 1.3, 0xa8ecff, 0.8, 0.9);
        for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; self.after(i * 0.04, function () { F.shardCrystal(x + Math.cos(a) * R * 0.92, z + Math.sin(a) * R * 0.92, rand(4, 6.5), LIFE - 0.6, 0xa8ecff); }); }
        F.circ(x, z, R, function (m) { self.hit(m, sk.mul, el, { freeze: 2.6 }, { x: x, z: z }); F.slow(m, 4, 0.5); });
        mistCloud(x, z, R, LIFE, function (dt) { F.circ(x, z, R, function (m) { F.slow(m, 0.6, 0.6); }); });
        const tk = F.ticker(1.2);
        F.zone(LIFE, function (dt) { if (tk(dt)) F.circ(x, z, R, function (m) { self.hit(m, 0.45, el, null, { x: x, z: z }); }); }, function () { v.burst(x, gh(x, z) + 1, z, { n: 24, speed: 9, life: 1, s0: 0.5, s1: 0.04, c0: 0xdff8ff, tex: 'shard', g: 9, spin: 6 }); v.sfx('crack', 0.9); self.snd('uapbeku', 'end', 0.9); });
      });
    }
  };
  /* kristal es yang tumbuh lalu pecah (dipakai bersama) */
  F.shardCrystal = function (x, z, h, life, col) {
    const v = V(), y = gh(x, z), im = v.lit(0xffffff, v.tex('ice'), { roughness: 0.12, metalness: 0.1, emissive: col == null ? 0x2a7fb0 : col, emissiveIntensity: 0.55, transparent: true, opacity: 0.9, flatShading: true });
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.set(rand(-0.22, 0.22), rand(0, TAU), rand(-0.22, 0.22));
    const w = h * 0.2; g.add(mesh(new T.CylinderGeometry(w * 0.5, w, h * 0.7, 6), im, 0, h * 0.35, 0)); g.add(mesh(new T.ConeGeometry(w * 0.5, h * 0.35, 6), im, 0, h * 0.87, 0));
    g.add(mesh(new T.ConeGeometry(w * 0.4, h * 0.5, 5), im, w * 0.8, h * 0.18, 0).rotateZ(-0.6)); g.scale.setScalar(0.001);
    v.add(g, life, function (o, k, dt, t) { const a = clamp(t / 0.3, 0, 1), b = clamp((life - t) / 0.3, 0, 1); o.scale.setScalar(Math.max(0.001, (1 - Math.pow(1 - a, 3)) * b)); },
      function () { im.dispose(); v.burst(x, y + h * 0.4, z, { n: 7, speed: 4, life: 0.7, s0: 0.28, s1: 0.03, c0: 0xdff8ff, tex: 'shard', g: 9, spin: 5 }); });
  };

  /* =======================================================
     4. MAGMA  (Api + Tanah)
     ======================================================= */
  IMP.magma = function (x, y, z, s) {
    bu(x, y + 0.3, z, { n: 12 * s + 4, speed: 8, life: 0.8, s0: 0.5, s1: 0.06, c0: 0xffc14a, c1: 0xff3a0a, tex: 'ember', g: 10 });
    V().debrisBurst(x, y + 0.3, z, 6 * s + 2, 8, 0x3a2418, 0.3); V().ringWave(x, z, 0.3, 2.5 + 3 * s, 0xff6a1a, 0.5, { opacity: 0.8 });
    if (s > 0.8) { F.env('magma', x, z, 2.4); V().shake(0.2, 0.3); }
  };
  BV.magma = function (g) {
    const r = mesh(new T.IcosahedronGeometry(0.42, 1), V().lit(0xffffff, V().magmaTex(false), { roughness: 0.8, emissive: 0xffffff, emissiveMap: V().magmaTex(true), emissiveIntensity: 1 }), 0, 0, 0); g.add(r); F.spr(g, 'glow', 0xff6a1a, 1.7, 0.6);
    return function (p, dt) { r.rotation.x += dt * 5; r.rotation.y += dt * 3; em(p.x, p.y, p.z, { vy: 0.8, life: 0.6, s0: 0.3, s1: 0.04, c0: 0xffa040, c1: 0xff3a0a, tex: 'ember' }); };
  };
  function lavaPool(x, z, r, life, el, self, mul) {
    F.stamp(x, z, r, 'crack', 0xff8a30, life, 0.9); F.stamp(x, z, r * 0.9, 'scorch', 0xffa060, life, 0.55);
    const tk = F.ticker(0.5), em2 = F.ticker(0.12);
    F.zone(life, function (dt) { if (em2(dt)) em(x + rand(-r, r) * 0.8, gh(x, z) + 0.3, z + rand(-r, r) * 0.8, { vy: rand(1, 3), life: 0.8, s0: 0.35, s1: 0.04, c0: 0xffa040, c1: 0xff3a0a, tex: 'ember' }); if (tk(dt)) F.circ(x, z, r, function (m) { self.hit(m, mul, el, { burn: { t: 2, dps: 0.15 } }, null); F.slow(m, 1, 0.7); }); });
  }
  K.magma = {
    s1: function (c) {
      const el = c.el, sk = c.sk, self = this, h = hand(c), tx = c.aim.target ? c.aim.target.pos.x : c.P.x + c.dir.x * 14, tz = c.aim.target ? c.aim.target.pos.z : c.P.z + c.dir.z * 14;
      this.shoot({ el: el, x: h.x, z: h.z, y: h.y, dx: c.dir.x, dz: c.dir.z, speed: 18, range: 20, r: 1.2, arc: { tx: tx, tz: tz }, pierce: false,
        build: function (g) { const r = mesh(new T.IcosahedronGeometry(0.85, 1), V().lit(0xffffff, V().magmaTex(false), { roughness: 0.85, emissive: 0xffffff, emissiveMap: V().magmaTex(true), emissiveIntensity: 1 }), 0, 0, 0); g.add(r); F.spr(g, 'glow', 0xff6a1a, 3, 0.55);
          for (let i = 0; i < 5; i++) { const s = mesh(new T.DodecahedronGeometry(0.2, 0), mat(0xff8a30, 0.9, null), Math.cos(i * 1.3) * 0.8, Math.sin(i * 2.1) * 0.6, Math.sin(i * 1.3) * 0.8); g.add(s); }
          return function (p, dt) { r.rotation.x += dt * 3; r.rotation.z += dt * 2; em(p.x, p.y, p.z, { vy: 0.5, life: 0.9, s0: 0.5, s1: 0.06, c0: 0xffa040, c1: 0xff3a0a, tex: 'flame' }); em(p.x, p.y, p.z, { vx: rand(-2, 2), vy: rand(0, 2), vz: rand(-2, 2), life: 0.7, s0: 0.2, s1: 0.03, c0: 0xffd080, tex: 'ember', g: 6 }); }; },
        onHit: function (p) { p.t = p.life; },
        onEnd: function (p) {
          const x = p.x, z = p.z, y = gh(x, z); IMP.magma(x, y, z, 1.2); self.snd('magma', 'ultHit', 0.6); V().flash('#ffb060', 0.1, 0.15);
          F.circ(x, z, 4.4, function (m) { self.hit(m, sk.mul, el, { burn: sk.burn }, { x: x, z: z }); F.push(m, x, z, 5); });
          for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + rand(-0.3, 0.3); self.shoot({ el: el, x: x, z: z, y: y + 0.4, dx: Math.cos(a), dz: Math.sin(a), speed: 8, range: 6, r: 0.5, arc: { tx: x + Math.cos(a) * rand(3, 6), tz: z + Math.sin(a) * rand(3, 6) },
            build: function (g) { g.add(mesh(new T.DodecahedronGeometry(0.28, 0), V().lit(0xffffff, V().magmaTex(false), { emissive: 0xff5a14, emissiveIntensity: 0.9 }), 0, 0, 0)); F.spr(g, 'glow', 0xff6a1a, 1, 0.5); return function (q, dt) { g.rotation.x += dt * 9; }; },
            onHit: function (q, m) { self.hit(m, 0.5, el, { burn: { t: 2, dps: 0.12 } }, { x: q.x, z: q.z }); q.t = q.life; }, onEnd: function (q) { V().burst(q.x, q.y, q.z, { n: 4, speed: 4, life: 0.5, s0: 0.3, s1: 0.04, c0: 0xffa040, tex: 'ember', g: 8 }); } }); }
          lavaPool(x, z, 3.2, 3.5, el, self, 0.3);
        } });
    },
    s2: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), P = c.P, dx = c.dir.x, dz = c.dir.z, len = 17, yaw = yawOf(c.dir);
      v.sfx('crack', 0.9); v.sfx('rumble', 0.6); v.shake(0.3, 0.6); this.lock(0.3);
      for (let i = 1; i <= 9; i++) {
        this.after(i * 0.05, function () {
          const d = i * (len / 9) , x = P.x + dx * d, z = P.z + dz * d, y = gh(x, z);
          F.stamp(x, z, 3.2, 'crack', 0xff8a30, 4.2, 0.95, rand(0, TAU)); V().burst(x, y + 0.3, z, { n: 7, speed: 6, life: 0.7, s0: 0.5, s1: 0.05, c0: 0xffc14a, c1: 0xff3a0a, tex: 'ember', g: 9 });
          V().debrisBurst(x, y + 0.3, z, 2, 6, 0x3a2418, 0.3);
          F.rect(P.x + dx * (d - len / 9), P.z + dz * (d - len / 9), dx, dz, len / 9 + 0.3, 3.4, function (m) { if (!m._fs || m._fs !== v.fxList.length) { self.hit(m, sk.mul / 3, el, { burn: sk.burn }, { x: P.x, z: P.z }); F.slow(m, 1.5, 0.7); F.vuln(m, 3, 0.1); } });
        });
      }
      F.rect(P.x, P.z, dx, dz, len, 3.4, function (m) { self.hit(m, sk.mul * 0.4, el, { burn: sk.burn, knock: -1.5 }, { x: m.pos.x + dx, z: m.pos.z + dz }); });
      const tk = F.ticker(0.5), em2 = F.ticker(0.08);
      F.zone(4.2, function (dt, t) { if (em2(dt)) { const d = rand(1, len); em(P.x + dx * d + rand(-1, 1), gh(P.x + dx * d, P.z + dz * d) + 0.4, P.z + dz * d + rand(-1, 1), { vy: rand(2, 5), life: 0.8, s0: 0.4, s1: 0.05, c0: 0xffa040, c1: 0xff3a0a, tex: 'ember' }); }
        if (tk(dt)) F.rect(P.x, P.z, dx, dz, len, 3, function (m) { self.hit(m, 0.25, el, { burn: { t: 2, dps: 0.12 } }, null); }); });
    },
    ult: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), x = c.P.x, z = c.P.z, R = sk.radius, LIFE = 6.5, y0 = gh(x, z);
      this.lock(0.9); v.sfx('rumble', 1); v.shake(0.4, 1.0); v.telegraph('circle', x, z, R, 0, 0.8);
      this.after(0.8, function () {
        self.snd('magma', 'ultHit', 1); v.flash('#ffa060', 0.22, 0.4); v.shake(0.6, 0.9);
        F.stamp(x, z, R * 1.05, 'scorch', 0xffffff, LIFE + 1, 0.5); F.stamp(x, z, R, 'crack', 0xff7a20, LIFE + 1, 1, 0.3);
        F.ring(x, z, 0.5, R * 1.3, 0xff6a1a, 0.8, 0.9);
        for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; V().debrisBurst(x + Math.cos(a) * R, y0 + 0.5, z + Math.sin(a) * R, 1, 9, 0x3a2418, 0.5); }
        for (let i = 0; i < 5; i++) { const a = i * 1.26 + rand(0, 0.5); lavaPool(x + Math.cos(a) * R * 0.55, z + Math.sin(a) * R * 0.55, 3, LIFE - 0.5, el, self, 0.3); }
        const t1 = F.ticker(0.2), t2 = F.ticker(0.6);
        F.zone(LIFE, function (dt, t) {
          F.circ(x, z, R, function (m) { F.slow(m, 0.6, 0.5); });
          if (t1(dt)) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R, ix = x + Math.cos(a) * r, iz = z + Math.sin(a) * r, iy = gh(ix, iz);
            const mt = new T.Group(); mt.position.set(ix, iy + 22, iz); mt.add(mesh(new T.IcosahedronGeometry(0.6, 1), V().lit(0xffffff, V().magmaTex(false), { emissive: 0xff5a14, emissiveIntensity: 1 }), 0, 0, 0)); mt.add(mesh(coneZ(0.7, 3.5, 6).rotateX(Math.PI), mat(0xff7a20, 0.6, 'flame'), 0, 2, 0)); F.spr(mt, 'glow', 0xff6a1a, 2.4, 0.6);
            V().stamp(ix, iz, 2.2, 'tgFill', 0xff6a1a, 0.6, 0.5);
            V().add(mt, 0.6, function (o, k) { o.position.y = iy + 22 * (1 - k * k); o.rotation.y += 0.2; }, function () { IMP.magma(ix, iy, iz, 0.7); F.circ(ix, iz, 2.7, function (m) { self.hit(m, 0.75, el, { burn: { t: 2, dps: 0.15 } }, { x: ix, z: iz }); }); self.snd('magma', 'hit', 0.5); });
          }
          if (t2(dt)) { v.shake(0.12, 0.25); em(x + rand(-R, R) * 0.6, y0 + 1, z + rand(-R, R) * 0.6, { vx: rand(-2, 2), vy: rand(6, 12), vz: rand(-2, 2), life: 1.4, s0: 0.8, s1: 0.2, c0: 0xffa040, c1: 0xff3a0a, tex: 'flame', g: 8 }); }
        }, function () {
          v.shake(0.5, 0.8); v.flash('#ffb070', 0.2, 0.3); self.snd('magma', 'ultHit', 1); IMP.magma(x, y0, z, 1.5);
          F.circ(x, z, R, function (m) { self.hit(m, sk.mul * 3.0, el, { burn: { t: 4, dps: 0.25 }, knock: 2 }, { x: x, z: z }); });
          v.burst(x, y0 + 1, z, { n: 30, speed: 14, life: 1.4, s0: 1.2, s1: 0.2, c0: 0xffc14a, c1: 0xff3a0a, tex: 'flame', g: 4 });
        });
      });
    }
  };

  /* =======================================================
     5. BARA  (Api + Angin)
     ======================================================= */
  IMP.bara = function (x, y, z, s) {
    bu(x, y, z, { n: 12 * s + 3, speed: 7, life: 1.0, s0: 0.35, s1: 0.04, c0: 0xffc060, c1: 0xff4a10, tex: 'ember', g: -1, drag: 1.1 });
    bu(x, y, z, { n: 4, speed: 4, life: 1.4, s0: 0.8, s1: 2, c0: 0x8a8780, tex: 'smoke', add: false, a0: 0.35, g: -0.5 });
    V().ringWave(x, z, 0.3, 2.2 + 2 * s, 0xffa23a, 0.4, { opacity: 0.6 });
  };
  BV.bara = function (g) {
    const a = F.spr(g, 'flame', 0xffa23a, 1.4, 0.9); F.spr(g, 'glow', 0xffe0a0, 0.7, 0.9);
    return function (p, dt, t) { a.material.rotation += dt * 4; for (let i = 0; i < 2; i++) em(p.x, p.y, p.z, { vx: -p.dx * 2 + rand(-1.5, 1.5), vy: rand(0, 2), vz: -p.dz * 2 + rand(-1.5, 1.5), life: 0.8, s0: 0.25, s1: 0.03, c0: 0xffc060, c1: 0xff4a10, tex: 'ember', g: -1 }); };
  };
  K.bara = {
    s1: function (c) {
      const el = c.el, sk = c.sk, self = this, P = c.P, dx = c.dir.x, dz = c.dir.z, v = V();
      v.sfx('whoosh', 0.7); v.shake(0.1, 0.5); const n = F.ticker(0.025);
      F.zone(0.7, function (dt) { if (n(dt)) for (let i = 0; i < 5; i++) { const sp = rand(-0.55, 0.55), c0 = Math.cos(sp), s0 = Math.sin(sp), s = rand(12, 19);
        em(P.x + dx, P.y + rand(0.9, 1.6), P.z + dz, { vx: (dx * c0 - dz * s0) * s, vz: (dz * c0 + dx * s0) * s, vy: rand(0, 2.5), life: rand(0.7, 1.2), s0: rand(0.25, 0.5), s1: 0.04, c0: i % 2 ? 0xffc060 : 0xffe9b0, c1: 0xff3a10, tex: i % 3 === 0 ? 'flame' : 'ember', g: -1.5, drag: 1.4 }); } });
      F.cone(P.x, P.z, dx, dz, 13, 0.55, function (m) { self.hit(m, sk.mul, el, { burn: { t: 3, dps: 0.2 }, knock: 1 }, { x: P.x, z: P.z }); IMP.bara(m.pos.x, m.pos.y + 1.2, m.pos.z, 0.5); });
      F.env('bara', P.x + dx * 6, P.z + dz * 6, 3.4);
    },
    s2: function (c) {
      const el = c.el, sk = c.sk, self = this, x = c.P.x + c.dir.x * 5.5, z = c.P.z + c.dir.z * 5.5;
      V().sfx('whoosh', 0.8); F.stamp(x, z, 6, 'scorch', 0xaaaaaa, 4.5, 0.6);
      vortex(c, x, z, 6, 4.2, { layers: 4, h: 9, col: [0x8a8780, 0xffa23a, 0xb8b0a0, 0xff7a20], tex: ['smoke', 'flame', 'wind', 'flame'], pc: [0xb8b0a0, 0xffa23a, 0x6a6560], pt: 'smoke', ps: 0.8, padd: false, pull: 4.5, swirl: 3.2, vuln: 0.25, mul: sk.mul * 0.5, extra: { burn: { t: 2, dps: 0.1 } }, tick: 0.6 });
      this.snd('bara', 'cast');
    },
    ult: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), x = c.tgt.x, z = c.tgt.z, R = sk.radius, LIFE = 8;
      v.telegraph('circle', x, z, R, 0, 0.8); v.sfx('whoosh', 1);
      this.after(0.8, function () {
        v.flash('#ffb060', 0.16, 0.3); v.shake(0.35, 0.6); self.snd('bara', 'ultHit', 1);
        vortex(c, x, z, R, LIFE, { layers: 6, h: 22, col: [0xff7a20, 0xffa23a, 0x8a8780, 0xff4a10, 0xffd080, 0x6a6560], tex: ['flame', 'wind', 'flame', 'smoke', 'flame', 'wind'], pc: [0xffa23a, 0xffc060, 0xff4a10], pt: 'ember', ps: 0.6, pull: 6, swirl: 4, mul: sk.mul * 0.55, extra: { burn: { t: 3, dps: 0.25 } }, tick: 0.45,
          tickFx: function (xx, yy, zz) { v.shake(0.1, 0.2); v.burst(xx, yy + 1, zz, { n: 6, speed: 8, life: 0.8, s0: 0.6, s1: 0.05, c0: 0xffc060, c1: 0xff3a10, tex: 'flame', g: 0 }); },
          onEnd: function (xx, yy, zz) { v.burst(xx, yy + 1, zz, { n: 28, speed: 12, life: 1.1, s0: 1.0, s1: 0.1, c0: 0xffc060, c1: 0xff3a10, tex: 'flame', g: 2 }); v.ringWave(xx, zz, 0.5, R * 1.3, 0xffa23a, 0.7, { opacity: 0.8 }); F.circ(xx, zz, R, function (m) { self.hit(m, sk.mul * 0.6, el, { burn: { t: 3, dps: 0.2 }, knock: 3 }, { x: xx, z: zz }); }); self.snd('bara', 'end'); } });
      });
    }
  };

  /* =======================================================
     6. KABUT BEKU  (Air + Es)
     ======================================================= */
  IMP.kabutbeku = function (x, y, z, s) {
    bu(x, y, z, { n: 8 * s + 2, speed: 5, life: 1.0, s0: 0.3, s1: 0.04, c0: 0xdff8ff, tex: 'shard', g: 6, spin: 4 });
    bu(x, y, z, { n: 4, speed: 3, life: 1.2, s0: 0.8, s1: 2, c0: 0xeaf8ff, tex: 'smoke', add: false, a0: 0.35, g: -0.4 });
    V().ringWave(x, z, 0.3, 1.8 + 1.5 * s, 0xbfe8ff, 0.35, { opacity: 0.6 });
  };
  BV.kabutbeku = function (g) { F.spr(g, 'drop', 0xbfe8ff, 0.8, 0.95); F.spr(g, 'glow', 0x5ab4ff, 1.2, 0.35); return function (p, dt) { cloudPuff(p.x, p.y, p.z, { life: 0.7, s0: 0.4, s1: 1.1, c0: 0xeaf8ff, a0: 0.3 }); em(p.x, p.y, p.z, { vx: rand(-1, 1), vy: rand(-1, 1), vz: rand(-1, 1), life: 0.5, s0: 0.15, s1: 0.02, c0: 0xdff8ff, tex: 'shard', g: 3 }); }; };
  function iceGrow(m, self) {
    const v = V(), grp = new T.Group(), im = v.lit(0xffffff, v.tex('ice'), { roughness: 0.12, emissive: 0x2a7fb0, emissiveIntensity: 0.55, transparent: true, opacity: 0.85, flatShading: true }), r = Math.max(0.7, m.radius), hh = Math.max(1.4, (m.def.labelY || 2) * 0.55);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + rand(-0.3, 0.3), s = rand(0.5, 1); const cr = mesh(new T.ConeGeometry(0.22 * r, hh * s, 5), im, Math.cos(a) * r * 0.85, hh * s * 0.5 + rand(0, hh * 0.5), Math.sin(a) * r * 0.85); cr.rotation.z = -Math.cos(a) * 0.5; cr.rotation.x = Math.sin(a) * 0.5; grp.add(cr); }
    F.attach(m, grp, 3.2); const a = m.fAtt[m.fAtt.length - 1]; a.onEnd = function () { im.dispose(); v.burst(m.pos.x, m.pos.y + 1, m.pos.z, { n: 12, speed: 6, life: 0.8, s0: 0.3, s1: 0.03, c0: 0xdff8ff, tex: 'shard', g: 9, spin: 5 }); v.sfx('crack', 0.35); };
  }
  K.kabutbeku = {
    s1: function (c) {
      const el = c.el, sk = c.sk, self = this, P = c.P, dx = c.dir.x, dz = c.dir.z, v = V(); v.sfx('whoosh', 0.45); const n = F.ticker(0.03);
      F.zone(0.7, function (dt) { if (n(dt)) for (let i = 0; i < 4; i++) { const sp = rand(-0.45, 0.45), c0 = Math.cos(sp), s0 = Math.sin(sp), s = rand(10, 15);
        em(P.x + dx, P.y + 1.3, P.z + dz, { vx: (dx * c0 - dz * s0) * s, vz: (dz * c0 + dx * s0) * s, vy: rand(-0.3, 1.2), life: rand(0.7, 1.1), s0: rand(0.4, 0.9), s1: rand(1.4, 2.2), c0: i % 2 ? 0xeaf8ff : 0x9fd8ff, tex: i % 3 ? 'smoke' : 'drop', add: i % 3 === 0, a0: 0.5, drag: 1.5 }); } });
      F.cone(P.x, P.z, dx, dz, 10.5, 0.5, function (m) { self.hit(m, sk.mul, el, null, P); F.slow(m, 3.5, 0.6); iceGrow(m, self); IMP.kabutbeku(m.pos.x, m.pos.y + 1, m.pos.z, 0.8); });
      F.env('kabutbeku', P.x + dx * 5, P.z + dz * 5, 3.5); this.snd('kabutbeku', 'cast');
    },
    dashStart: function (el, d) { const P = C0().Player.pos; d.trail = []; V().burst(P.x, P.y + 0.3, P.z, { n: 12, speed: 6, life: 0.7, s0: 0.5, s1: 1.4, c0: 0xeaf8ff, tex: 'smoke', add: false, a0: 0.4 }); },
    dashTick: function (el, d, dt) {
      const P = C0().Player.pos; d.acc = (d.acc || 0) + dt; em(P.x + rand(-0.4, 0.4), P.y + 0.15, P.z + rand(-0.4, 0.4), { vy: 0.5, life: 0.7, s0: 0.5, s1: 1.1, c0: 0xdff8ff, tex: 'smoke', add: false, a0: 0.35 }); em(P.x, P.y + 0.3, P.z, { vx: rand(-2, 2), vy: rand(1, 3), vz: rand(-2, 2), life: 0.5, s0: 0.2, s1: 0.03, c0: 0xdff8ff, tex: 'shard', g: 6 });
      if (d.acc >= 0.05) { d.acc = 0; d.trail.push({ x: P.x, z: P.z }); }
    },
    dashEnd: function (el, d) {
      const self = this, pts = d.trail || []; if (!pts.length) return;
      V().sfx('crack', 0.5);
      const strip = pts.filter(function (p, i) { return i % 2 === 0; }); strip.forEach(function (p, i) { if (i % 2 === 0) F.stamp(p.x, p.z, 2.0, 'frost', 0xffffff, 5, 0.85, rand(0, TAU)); });
      const tk = F.ticker(0.4);
      F.zone(5, function (dt, t) { if (tk(dt)) for (const p of strip) F.circ(p.x, p.z, 1.8, function (m) { F.slow(m, 0.6, 0.45); m.atkCd += 0.1; }); if (Math.random() < dt * 10) { const p = strip[(Math.random() * strip.length) | 0]; em(p.x, gh(p.x, p.z) + 0.2, p.z, { vy: 1, life: 0.8, s0: 0.3, s1: 0.05, c0: 0xdff8ff, tex: 'spark' }); } });
    },
    ult: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), x = c.P.x, z = c.P.z, y0 = gh(x, z), R = sk.radius, LIFE = 9;
      v.sfx('charge', 0.6); v.flash('#d0f0ff', 0.14, 0.3); F.ring(x, z, 0.5, R * 1.2, 0xbfe8ff, 0.9, 0.8); F.stamp(x, z, R, 'frost', 0xffffff, LIFE + 1, 0.85); this.snd('kabutbeku', 'ult');
      const px = x, pz = z; let st = 0;
      mistCloud(px, pz, R, LIFE, function (dt, t) { st += dt;
        F.circ(px, pz, R, function (m) { F.slow(m, 0.6, Math.max(0.3, 0.75 - t * 0.06)); F.vuln(m, 1.2, 0.1); });
        if (Math.random() < dt * 14) { const a = rand(0, TAU), r = rand(0, R); em(px + Math.cos(a) * r, y0 + rand(5, 9), pz + Math.sin(a) * r, { vx: 1, vy: -2.5, vz: 0.4, life: 2, s0: 0.2, s1: 0.1, c0: 0xffffff, tex: 'glow', a0: 0.8 }); } });
      const tk = F.ticker(1);
      F.zone(LIFE, function (dt) { if (tk(dt)) F.circ(px, pz, R, function (m) { self.hit(m, 0.45, el, null, { x: px, z: pz }); }); },
        function () { v.sfx('crack', 1); v.flash('#d0f0ff', 0.2, 0.3); v.shake(0.4, 0.6); self.snd('kabutbeku', 'ultHit'); F.ring(px, pz, 0.5, R * 1.3, 0xffffff, 0.7, 0.9);
          F.circ(px, pz, R, function (m) { self.hit(m, sk.mul, el, { freeze: 2.5 }, { x: px, z: pz }); iceGrow(m, self); });
          v.burst(px, y0 + 1, pz, { n: 28, speed: 11, life: 1.0, s0: 0.4, s1: 0.04, c0: 0xdff8ff, tex: 'shard', g: 8, spin: 6 }); });
    }
  };

  /* =======================================================
     7. BADAI  (Air + Petir)
     ======================================================= */
  IMP.badai = function (x, y, z, s) {
    bu(x, y, z, { n: 8 * s + 2, speed: 6, life: 0.5, s0: 0.45, s1: 0.04, c0: 0xfff07a, tex: 'spark', g: 2 });
    bu(x, y, z, { n: 8, speed: 4, life: 0.6, s0: 0.35, s1: 0.1, c0: 0xcfe8ff, tex: 'drop', g: 9 });
    V().ringWave(x, z, 0.3, 2 + 2 * s, 0x6fb4ff, 0.4, { opacity: 0.8 });
  };
  BV.badai = function (g) { F.spr(g, 'drop', 0x9fd0ff, 1.0, 0.95); F.spr(g, 'glow', 0x4f9bff, 1.6, 0.5); const sp = F.spr(g, 'spark', 0xfff07a, 0.9, 0.9);
    return function (p, dt) { sp.material.rotation += dt * 12; if (Math.random() < 0.6) em(p.x, p.y, p.z, { vx: rand(-2, 2), vy: rand(-1, 2), vz: rand(-2, 2), life: 0.25, s0: 0.28, s1: 0.03, c0: 0xfff07a, tex: 'spark' }); em(p.x, p.y, p.z, { life: 0.5, s0: 0.3, s1: 0.1, c0: 0x9fd0ff, tex: 'drop', g: 6 }); }; };
  function chainBolt(self, el, from, first, mul, jumps, wetBonus) {
    const v = V(), seen = new Set([first]); let cur = first, src = new T.Vector3(from.x, from.y, from.z);
    for (let i = 0; i <= jumps && cur; i++) {
      const to = new T.Vector3(cur.pos.x, cur.pos.y + 1.2 + (cur.lift || 0), cur.pos.z);
      v.bolt(src, to, { color: i % 2 ? 0x9fd0ff : 0xfff07a, width: 0.16, segs: 8, jit: 0.8, branches: 2, life: 0.3 }); v.burst(to.x, to.y, to.z, { n: 6, speed: 5, life: 0.35, s0: 0.4, s1: 0.04, c0: 0xfff07a, tex: 'spark', g: 0 });
      const wet = cur.wetT > 0; self.hit(cur, mul * Math.pow(0.85, i) * (wet ? 1.4 : 1), el, null, { x: src.x, z: src.z }); F.shock(cur, 2, wet ? 0.3 : 0.18); F.wet(cur, 5); self.snd('badai', 'hit', 0.5);
      src = to; let next = null, nd = 9;
      F.enemies(function (m) { if (seen.has(m)) return; const d = Math.hypot(m.pos.x - cur.pos.x, m.pos.z - cur.pos.z); if (d < nd) { nd = d; next = m; } });
      if (next) seen.add(next); cur = next;
    }
  }
  K.badai = {
    s1: function (c) {
      const el = c.el, sk = c.sk, self = this, h = hand(c);
      this.shoot({ el: el, x: h.x, z: h.z, dx: c.dir.x, dz: c.dir.z, speed: 26, range: 22, r: 1.3, h: 1.2,
        build: function (g) { const w = mesh(new T.CylinderGeometry(1.1, 0.5, 0.9, 14, 1, true), mat(0x6fb4ff, 0.6, 'water'), 0, 0, 0); w.rotation.x = Math.PI / 2 - 0.2; g.add(w); const w2 = mesh(new T.TorusGeometry(0.9, 0.08, 6, 18), mat(0xcfe8ff, 0.7, 'glow'), 0, 0, 0.2); g.add(w2); F.spr(g, 'glow', 0x4f9bff, 2.4, 0.5); const sp = F.spr(g, 'spark', 0xfff07a, 1, 0.9);
          return function (p, dt, t) { w.rotation.y += dt * 9; sp.material.rotation += dt * 14; em(p.x, p.y + rand(-0.5, 0.5), p.z, { vx: rand(-1, 1), vy: rand(0, 2), vz: rand(-1, 1), life: 0.5, s0: 0.3, s1: 0.1, c0: 0x9fd0ff, tex: 'drop', g: 8 }); if (Math.random() < 0.4) em(p.x, p.y, p.z, { vx: rand(-3, 3), vy: rand(-1, 3), vz: rand(-3, 3), life: 0.25, s0: 0.3, s1: 0.03, c0: 0xfff07a, tex: 'spark' }); }; },
        onHit: function (p, m) { self.hit(m, sk.mul, el, null, { x: p.x, z: p.z }); F.wet(m, 5); IMP.badai(m.pos.x, m.pos.y + 1, m.pos.z, 1); V().splashSafe && 0; chainBolt(self, el, { x: m.pos.x, y: m.pos.y + 1.2, z: m.pos.z }, m, sk.mul * 0.8, 4); V().flash('#cfe0ff', 0.08, 0.1); } });
    },
    dashStart: function (el, d) {
      const P = C0().Player.pos, x = P.x, z = P.z, self = this, v = V(); v.burst(x, P.y + 1, z, { n: 14, speed: 7, life: 0.5, s0: 0.5, s1: 0.04, c0: 0xfff07a, tex: 'spark', g: 0 }); v.ringWave(x, z, 0.3, 3, 0x4f9bff, 0.5, { opacity: 0.8 });
      const g = new T.Group(), y = gh(x, z); g.position.set(x, y + 0.2, z); const ring = mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat(0x6fb4ff, 0.8, 'ringwave'), 0, 0, 0, 3, 1, 3); g.add(ring); const sp = F.spr(g, 'spark', 0xfff07a, 1.3, 0.9); sp.position.y = 0.8; let used = false;
      const rec = v.add(g, 6.5, function (o, k, dt, t) { ring.rotation.y += dt * 3; sp.material.rotation += dt * 10; if (Math.random() < dt * 20) em(x + rand(-1.2, 1.2), y + rand(0.3, 2.5), z + rand(-1.2, 1.2), { vy: -3, life: 0.4, s0: 0.15, s1: 0.1, c0: 0x9fd0ff, tex: 'drop' }); if (used || t < 0.3) return; let near = null; F.circ(x, z, 2.6, function (m) { near = near || m; });
        if (near) { used = true; v.kill(rec); const top = new T.Vector3(x + rand(-2, 2), y + 26, z + rand(-2, 2)), bot = new T.Vector3(x, y + 0.2, z); J.Skills.bentBolt(top, bot, { color: 0xfff07a, width: 0.3, segs: 12, jit: 1.2, branches: 3, life: 0.4 }); v.flash('#e0eaff', 0.2, 0.2); v.shake(0.3, 0.3); self.snd('badai', 'ultHit', 0.8);
          F.circ(x, z, 3.8, function (m) { self.hit(m, 2.4, el, { stun: 0.9 }, { x: x, z: z }); F.shock(m, 2.5, 0.2); F.wet(m, 4); }); IMP.badai(x, y + 0.5, z, 1.2); F.stamp(x, z, 2.2, 'scorch', 0xaaccff, 4, 0.7); } });
    },
    dashTick: function (el, d, dt) { const P = C0().Player.pos; em(P.x + rand(-0.5, 0.5), P.y + rand(0.2, 2.2), P.z + rand(-0.5, 0.5), { vx: -d.dir.x * 4, vz: -d.dir.z * 4, vy: -1, life: 0.35, s0: 0.2, s1: 0.1, c0: 0x9fd0ff, tex: 'drop', g: 4 }); if (Math.random() < 0.5) em(P.x, P.y + 1, P.z, { vx: rand(-3, 3), vy: rand(-1, 3), vz: rand(-3, 3), life: 0.25, s0: 0.35, s1: 0.03, c0: 0xfff07a, tex: 'spark' }); F.circ(P.x, P.z, 1.6, function (m) { F.wet(m, 4); F.slow(m, 1, 0.8); }); },
    dashEnd: function (el, d) { const P = C0().Player.pos; V().ringWave(P.x, P.z, 0.3, 3.2, 0x9fd0ff, 0.4, { opacity: 0.7 }); },
    ult: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), x = c.tgt.x, z = c.tgt.z, y0 = gh(x, z), R = sk.radius, LIFE = 7.5;
      v.telegraph('circle', x, z, R, 0, 0.8); v.sfx('whoosh', 0.8); this.snd('badai', 'ult');
      this.after(0.7, function () {
        const cl = new T.Group(); cl.position.set(x, y0 + 26, z);
        const cs = [0, 1, 2].map(function (i) { const m = mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat(0x2a3550, 0.75, 'cloud', false), 0, i * 1.2, 0, R * 2.4 - i * 3, 1, R * 2.4 - i * 3); m.material.blending = T.NormalBlending; cl.add(m); return m; });
        v.add(cl, LIFE + 1, function (o, k, dt, t) { const f = clamp(t / 0.8, 0, 1) * clamp((LIFE + 1 - t) / 1, 0, 1); cs.forEach(function (m, i) { m.rotation.y += dt * (0.5 + i * 0.3) * (i % 2 ? -1 : 1); m.material.opacity = 0.75 * f; }); });
        const t1 = F.ticker(0.2), rain = F.ticker(0.03), t2 = F.ticker(0.5);
        F.zone(LIFE, function (dt, t) {
          if (rain(dt)) for (let i = 0; i < 6; i++) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R; em(x + Math.cos(a) * r, y0 + rand(14, 22), z + Math.sin(a) * r, { vx: 5, vy: -26, vz: 1.5, life: 0.55, s0: 0.12, s1: 0.12, c0: 0xcfe8ff, tex: 'streak', a0: 0.7, rot: 0.2 }); }
          F.circ(x, z, R, function (m) { F.wet(m, 3); F.slow(m, 0.5, 0.8); });
          if (t1(dt)) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R, ix = x + Math.cos(a) * r, iz = z + Math.sin(a) * r; J.Skills.strikeAt(ix, iz, { branches: 3, width: 0.24, scorch: 1.8, color: Math.random() < 0.5 ? 0xbcd4ff : 0xfff07a });
            F.circ(ix, iz, 3.0, function (m) { const wet = m.wetT > 0; self.hit(m, sk.mul * (wet ? 0.75 : 0.5), el, null, { x: ix, z: iz }); F.shock(m, 1.5, 0.18); if (!F.isBoss(m)) m.stunT = Math.max(m.stunT, 0.3); }); }
          if (t2(dt)) F.circ(x, z, R, function (m) { self.tangent(m, x, z, 1.4, 1); });
        }, function () {
          J.Skills.strikeAt(x, z, { branches: 5, width: 0.45, scorch: 4, big: true, h: 40 }); v.flash('#ffffff', 0.35, 0.4); v.shake(0.7, 0.9); self.snd('badai', 'ultHit', 1);
          F.circ(x, z, R * 0.8, function (m) { self.hit(m, sk.mul * 2, el, { stun: 1.2 }, { x: x, z: z }); F.shock(m, 3, 0.25); }); F.ring(x, z, 0.5, R * 1.2, 0x9fd0ff, 0.8, 0.9);
        });
      });
    }
  };
  F.tangent = F.tangent; // sudah ada di fusion.js

  /* =======================================================
     8. LUMPUR  (Air + Tanah)
     ======================================================= */
  const MUD = 0x7a5530;
  IMP.lumpur = function (x, y, z, s) {
    bu(x, y + 0.3, z, { n: 10 * s + 3, speed: 6, life: 0.8, s0: 0.5, s1: 0.2, c0: MUD, tex: 'drop', add: false, a0: 0.9, g: 12 });
    V().debrisBurst(x, y + 0.3, z, 4 * s + 1, 6, 0x5a3e22, 0.28); V().ringWave(x, z, 0.3, 2 + 2 * s, 0x8a6238, 0.45, { opacity: 0.7, additive: false });
    if (s > 0.8) F.env('lumpur', x, z, 2.4);
  };
  BV.lumpur = function (g) { const b = mesh(new T.IcosahedronGeometry(0.5, 1), V().lit(0xffffff, V().rockTex(0x5a3e22), { roughness: 1, color: 0x7a5530 }), 0, 0, 0, 1, 0.85, 1); g.add(b);
    return function (p, dt) { b.rotation.x += dt * 4; b.scale.y = 0.85 + 0.12 * Math.sin(p.t * 20); em(p.x, p.y, p.z, { vx: rand(-1, 1), vy: rand(-1, 1), vz: rand(-1, 1), life: 0.6, s0: 0.25, s1: 0.1, c0: MUD, tex: 'drop', add: false, a0: 0.9, g: 10 }); }; };
  function mudBlob(m) {
    const v = V(), grp = new T.Group(), mm = v.lit(0xffffff, v.rockTex(0x5a3e22), { color: 0x7a5530, roughness: 1, flatShading: true });
    grp.add(mesh(new T.IcosahedronGeometry(m.radius * 0.9, 1), mm, 0, 0.35, 0, 1, 0.45, 1));
    for (let i = 0; i < 5; i++) grp.add(mesh(new T.IcosahedronGeometry(0.28, 0), mm, rand(-1, 1) * m.radius, rand(0.4, 1.4), rand(-1, 1) * m.radius));
    F.attach(m, grp, 5); m.fAtt[m.fAtt.length - 1].onEnd = function () { mm.dispose(); };
  }
  K.lumpur = {
    s1: function (c) {
      const el = c.el, sk = c.sk, self = this, h = hand(c);
      this.shoot({ el: el, x: h.x, z: h.z, dx: c.dir.x, dz: c.dir.z, speed: 17, range: 20, r: 1.2, h: 1.2,
        build: function (g) { const b = mesh(new T.IcosahedronGeometry(0.8, 1), V().lit(0xffffff, V().rockTex(0x5a3e22), { color: 0x7a5530, roughness: 1, flatShading: true }), 0, 0, 0, 1, 0.9, 1); g.add(b); for (let i = 0; i < 4; i++) g.add(mesh(new T.IcosahedronGeometry(0.22, 0), b.material, Math.cos(i * 1.6) * 0.75, Math.sin(i * 2.3) * 0.5, Math.sin(i * 1.6) * 0.75));
          return function (p, dt) { b.rotation.x += dt * 3; b.rotation.z += dt * 2; em(p.x, p.y - 0.3, p.z, { vx: rand(-1, 1), vy: rand(-1, 0), vz: rand(-1, 1), life: 0.7, s0: 0.3, s1: 0.12, c0: MUD, tex: 'drop', add: false, a0: 0.9, g: 12 }); }; },
        onHit: function (p, m) { self.hit(m, sk.mul, el, null, { x: p.x, z: p.z }); F.slow(m, 5, 0.5); mudBlob(m); IMP.lumpur(m.pos.x, m.pos.y + 1, m.pos.z, 1); self.snd('lumpur', 'hit'); V().shake(0.1, 0.2);
          for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; self.shoot({ el: el, x: m.pos.x, z: m.pos.z, y: m.pos.y + 1.2, dx: Math.cos(a), dz: Math.sin(a), speed: 7, range: 5, r: 0.5, arc: { tx: m.pos.x + Math.cos(a) * 3.5, tz: m.pos.z + Math.sin(a) * 3.5 }, build: function (g) { g.add(mesh(new T.IcosahedronGeometry(0.22, 0), V().lit(0x7a5530, null, { flatShading: true }), 0, 0, 0)); return null; }, onHit: function (q, mm) { if (mm !== m) { self.hit(mm, 0.5, el, null, { x: q.x, z: q.z }); F.slow(mm, 3, 0.65); } q.t = q.life; }, onEnd: function (q) { V().burst(q.x, q.y, q.z, { n: 3, speed: 3, life: 0.4, s0: 0.2, s1: 0.1, c0: MUD, tex: 'drop', add: false, g: 10 }); } }); } } });
    },
    s2: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), x = c.tgt.x, z = c.tgt.z, R = 6.2, LIFE = 6.5, y0 = gh(x, z); v.sfx('rumble', 0.6);
      const grp = new T.Group(); grp.position.set(x, y0 + 0.06, z);
      const pit = mesh(new T.CircleGeometry(R, 24).rotateX(-Math.PI / 2), v.lit(0xffffff, v.rockTex(0x4a3320), { color: 0x6a4a28, roughness: 1, transparent: true, opacity: 0.0 }), 0, 0, 0); grp.add(pit);
      const sw = mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat(0x9a7242, 0.7, 'ringwave', false), 0, 0.05, 0, R * 2, 1, R * 2); sw.material.blending = T.NormalBlending; grp.add(sw);
      v.add(grp, LIFE, function (o, k, dt, t) { const f = clamp(t / 0.5, 0, 1) * clamp((LIFE - t) / 0.7, 0, 1); pit.material.opacity = 0.95 * f; sw.rotation.y -= dt * 1.5; sw.material.opacity = 0.7 * f; }, function () { pit.material.dispose(); });
      F.ring(x, z, 0.5, R * 1.2, 0x8a6238, 0.6, 0.8); const tk = F.ticker(0.7), em2 = F.ticker(0.1); this.snd('lumpur', 'cast');
      F.zone(LIFE, function (dt, t) {
        F.circ(x, z, R, function (m) { F.slow(m, 0.5, 0.25); F.pull(m, x, z, 1.6 * dt, 0.8); F.sink(m, 0.7, 0.6); F.tangent(m, x, z, 0.8 * dt, 1); });
        if (em2(dt)) { const a = rand(0, TAU), r = rand(0.5, R); em(x + Math.cos(a) * r, y0 + 0.2, z + Math.sin(a) * r, { vy: rand(1, 3), life: 0.6, s0: 0.3, s1: 0.15, c0: MUD, tex: 'drop', add: false, a0: 0.9, g: 8 }); }
        if (tk(dt)) F.circ(x, z, R, function (m) { self.hit(m, sk.mul * 0.8, el, null, { x: x, z: z }); v.burst(m.pos.x, m.pos.y + 0.2, m.pos.z, { n: 4, speed: 3, life: 0.5, s0: 0.25, s1: 0.1, c0: MUD, tex: 'drop', add: false, g: 10 }); });
      }, function () { self.snd('lumpur', 'end'); });
    },
    ult: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), P = c.P, dx = c.dir.x, dz = c.dir.z, yaw = yawOf(c.dir), LEN = 24, W = 13, DUR = 2.2, y0 = gh(P.x, P.z);
      this.lock(0.6); v.sfx('rumble', 1); v.shake(0.3, 0.7); v.telegraph('rect', P.x, P.z, LEN, yaw, 0.7, { width: W });
      this.after(0.7, function () {
        self.snd('lumpur', 'ult'); const seen = new Set(), wave = new T.Group(); wave.position.set(P.x, y0, P.z); wave.rotation.y = yaw;
        const wm = v.lit(0xffffff, v.rockTex(0x5a3e22), { color: 0x7a5530, roughness: 1, flatShading: true });
        const front = mesh(new T.BoxGeometry(W, 3.2, 3.2, 8, 1, 1), wm, 0, 1.6, 0); wave.add(front);
        for (let i = 0; i < 9; i++) wave.add(mesh(new T.DodecahedronGeometry(rand(0.7, 1.4), 0), v.lit(0xffffff, v.rockTex(0x6a5a48), { roughness: 1, flatShading: true }), rand(-W / 2, W / 2), rand(1, 3.4), rand(-1, 2)));
        v.add(wave, DUR, function (o, k, dt, t) { const d = k * LEN, x = P.x + dx * d, z = P.z + dz * d; o.position.set(x, gh(x, z), z); o.children.forEach(function (ch, i) { if (i) ch.rotation.x += dt * 3; }); front.scale.y = 1 + 0.15 * Math.sin(t * 8);
          if (Math.random() < 0.8) em(x + rand(-W / 2, W / 2) * dz + dx, gh(x, z) + rand(0.5, 3), z - rand(-W / 2, W / 2) * dx + dz, { vy: rand(2, 6), life: 0.8, s0: 0.5, s1: 0.2, c0: MUD, tex: 'drop', add: false, a0: 0.9, g: 8 });
          if (Math.random() < dt * 20) v.debrisBurst(x, gh(x, z) + 1.5, z, 1, 6, 0x5a3e22, 0.4); v.shake(0.1, 0.1);
          F.rect(P.x + dx * Math.max(0, d - 2), P.z + dz * Math.max(0, d - 2), dx, dz, 4, W, function (m) { if (seen.has(m)) return; seen.add(m); self.hit(m, sk.mul, el, { knock: 2.5 }, { x: x - dx * 2, z: z - dz * 2 }); F.slow(m, 5, 0.45); mudBlob(m); IMP.lumpur(m.pos.x, m.pos.y + 1, m.pos.z, 1); self.snd('lumpur', 'hit', 0.7); });
          if (Math.random() < dt * 8) F.stamp(x - dx * 3, z - dz * 3, 3.2, 'scorch', MUD, 4, 0.6, rand(0, TAU)); }, function () { wm.dispose(); v.shake(0.4, 0.5); self.snd('lumpur', 'ultHit'); IMP.lumpur(P.x + dx * LEN, gh(P.x + dx * LEN, P.z + dz * LEN), P.z + dz * LEN, 1.5); });
      });
    }
  };
  F.mistCloud = mistCloud; F.iceGrow = iceGrow; F.lavaPool = lavaPool;
})();
