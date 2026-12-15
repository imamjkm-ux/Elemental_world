/* ==========================================================
   JKM: ELEMENTAL WORLD - V1.2.0  |  fusionset2.js
   Skill Fusion 9-15: Topan Laut, Kristal, Badai Salju, Magnet,
   Stormspark, Debu, Aurora.
   ========================================================== */
'use strict';
(function () {
  const J = window.JKM, F = J && J.Fusion;
  if (!F || !F.kit || typeof THREE === 'undefined') return;
  const T = THREE, TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a), clamp = J.util.clamp;
  const V = () => J.VFX, gh = (x, z) => J.Game.heightAt(x, z), K = F.K, IMP = F.IMP, BV = F.BV, kit = F.kit;
  const mat = kit.mat, mesh = kit.mesh, em = kit.em, bu = kit.bu;
  const hand = (c) => ({ x: c.P.x + c.dir.x * 0.9, y: c.P.y + 1.4, z: c.P.z + c.dir.z * 0.9 });
  const yawOf = (d) => Math.atan2(d.x, d.z);
  const coneZ = (r, len, seg) => new T.ConeGeometry(r, len, seg || 6).rotateX(Math.PI / 2);
  const C0 = () => F.ctx();
  const cloudPuff = (x, y, z, o) => em(x, y, z, Object.assign({ life: 1.2, s0: 1, s1: 2.6, tex: 'smoke', add: false, a0: 0.45 }, o));
  const icy = (extra) => V().lit(0xffffff, V().tex('ice'), Object.assign({ roughness: 0.12, metalness: 0.1, emissive: 0x2a7fb0, emissiveIntensity: 0.55, transparent: true, opacity: 0.9, flatShading: true }, extra || {}));

  /* =======================================================
     9. TOPAN LAUT  (Air + Angin)
     ======================================================= */
  IMP.topan = function (x, y, z, s) {
    bu(x, y, z, { n: 10 * s + 3, speed: 6, life: 0.7, s0: 0.4, s1: 0.1, c0: 0xcffbff, tex: 'drop', g: 8 });
    bu(x, y, z, { n: 4, speed: 4, life: 0.6, s0: 0.5, s1: 0.1, c0: 0xe4fffb, tex: 'bubble', add: false, a0: 0.7, g: -2 });
    V().ringWave(x, z, 0.3, 2.2 + 2 * s, 0x3fd0d8, 0.4, { opacity: 0.8 }); if (s > 0.8) F.env('topan', x, z, 2.6);
  };
  BV.topan = function (g) { const d = mesh(new T.TorusGeometry(0.5, 0.12, 6, 16, Math.PI * 1.6), mat(0x9ff0f4, 0.9, 'water'), 0, 0, 0); d.rotation.x = Math.PI / 2; g.add(d); F.spr(g, 'glow', 0x3fd0d8, 1.4, 0.5);
    return function (p, dt) { d.rotation.z += dt * 18; em(p.x, p.y, p.z, { vx: rand(-1, 1), vy: rand(0, 1), vz: rand(-1, 1), life: 0.5, s0: 0.3, s1: 0.1, c0: 0xcffbff, tex: 'drop', g: 5 }); }; };
  K.topan = {
    s1: function (c) {
      const el = c.el, sk = c.sk, self = this, h = hand(c), nx = -c.dir.z, nz = c.dir.x;
      this.shoot({ el: el, x: h.x, z: h.z, dx: c.dir.x, dz: c.dir.z, speed: 46, range: 26, r: 1.6, pierce: true, h: 1.3,
        build: function (g) { const bl = mesh(new T.TorusGeometry(1.5, 0.11, 6, 22, Math.PI * 0.7), mat(0xe4fffb, 0.95, 'glow'), 0, 0, 0); bl.rotation.set(0, 0, Math.PI / 2 - Math.PI * 0.35).y = 0; g.add(bl);
          const bl2 = mesh(new T.TorusGeometry(1.5, 0.3, 6, 22, Math.PI * 0.7), mat(0x3fd0d8, 0.5, 'water'), 0, 0, -0.05); bl2.rotation.z = Math.PI / 2 - Math.PI * 0.35; g.add(bl2); bl.rotation.z = bl2.rotation.z;
          const w = mesh(coneZ(0.9, 4, 8), mat(0x9ff0f4, 0.28, 'wind'), 0, 0, -2.4); w.rotation.y = Math.PI; g.add(w); F.spr(g, 'glow', 0x3fd0d8, 2.6, 0.35);
          return function (p, dt) { bl.rotation.x += 0; for (let i = 0; i < 2; i++) em(p.x + nx * rand(-1.4, 1.4) - c.dir.x * rand(0, 2), p.y + rand(-0.5, 0.5), p.z + nz * rand(-1.4, 1.4) - c.dir.z * rand(0, 2), { vx: -c.dir.x * 4, vz: -c.dir.z * 4, life: 0.4, s0: 0.25, s1: 0.04, c0: 0xcffbff, tex: 'drop', g: 3 }); }; },
        onHit: function (p, m) { self.hit(m, sk.mul, el, { knock: 0.6 }, { x: p.x - c.dir.x, z: p.z - c.dir.z }); J.Skills.splash(m.pos.x, m.pos.y, m.pos.z, 0.9); V().shake(0.06, 0.12); self.snd('topan', 'hit', 0.8); F.slow(m, 1.5, 0.8); },
        onEnd: function (p) { IMP.topan(p.x, p.y - 0.4, p.z, 0.7); } });
    },
    s2: function (c) {
      const el = c.el, sk = c.sk, self = this, x = c.tgt.x, z = c.tgt.z, R = 7;
      V().sfx('splash', 0.8); F.ring(x, z, 0.5, R * 1.2, 0x3fd0d8, 0.7, 0.8);
      F.vortex(c, x, z, R, 5.2, { layers: 4, h: 7, col: [0x3fd0d8, 0xcffbff, 0x2a9ab0, 0x9ff0f4], tex: ['water', 'wind', 'water', 'wind'], pc: [0xcffbff, 0x3fd0d8, 0xffffff], pt: 'drop', ps: 0.45, padd: false, pull: 5.5, swirl: 3.5, mul: sk.mul * 0.5, tick: 0.6, dir: -1,
        tickFx: function (xx, yy, zz) { V().burst(xx + rand(-3, 3), yy + 0.4, zz + rand(-3, 3), { n: 5, speed: 4, life: 0.6, s0: 0.4, s1: 0.1, c0: 0xcffbff, tex: 'bubble', add: false, a0: 0.7, g: -2 }); },
        blind: true });
      this.snd('topan', 'cast');
    },
    ult: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), x = c.tgt.x, z = c.tgt.z, R = sk.radius, LIFE = 8;
      v.telegraph('circle', x, z, R, 0, 0.8); v.sfx('whoosh', 1); this.snd('topan', 'ult');
      this.after(0.8, function () {
        v.flash('#c8fbff', 0.14, 0.25); v.shake(0.35, 0.6);
        let power = 0;
        F.vortex(c, x, z, R, LIFE, { layers: 7, h: 20, col: [0x3fd0d8, 0xe4fffb, 0x2a9ab0, 0x9ff0f4, 0x3fd0d8, 0xe4fffb, 0x2a9ab0], tex: ['water', 'wind', 'water', 'wind', 'water', 'wind', 'water'], pc: [0xcffbff, 0x3fd0d8, 0xffffff], pt: 'drop', ps: 0.5, padd: false, pull: 7, swirl: 5, mul: sk.mul * 0.12, tick: 0.5, dir: 1,
          tickFx: function (xx, yy, zz) { v.shake(0.1 + (power += 0.012), 0.2); v.burst(xx, yy + 0.4, zz, { n: 6, speed: 8, life: 0.8, s0: 0.6, s1: 0.1, c0: 0xcffbff, tex: 'drop', g: 6 }); self.snd('topan', 'cast', 0.4); },
          onEnd: function (xx, yy, zz) { v.flash('#e4fffb', 0.25, 0.35); v.shake(0.7, 0.9); J.Skills.splashColumn(xx, yy, zz, 1.8); F.ring(xx, zz, 0.5, R * 1.5, 0xe4fffb, 0.8, 0.9); self.snd('topan', 'ultHit', 1);
            F.circ(xx, zz, R * 1.1, function (m) { self.hit(m, sk.mul * 0.7, el, { knock: 6, stun: 0.8 }, { x: xx, z: zz }); }); } });
      });
    }
  };

  /* =======================================================
     10. KRISTAL  (Es + Tanah)
     ======================================================= */
  IMP.kristal = function (x, y, z, s) {
    bu(x, y + 0.3, z, { n: 10 * s + 3, speed: 7, life: 0.9, s0: 0.35, s1: 0.03, c0: 0xcfeaff, tex: 'shard', g: 9, spin: 7 });
    bu(x, y + 0.3, z, { n: 5, speed: 5, life: 0.8, s0: 0.3, s1: 0.03, c0: 0xd8b8ff, tex: 'spark', g: 3 });
    V().debrisBurst(x, y + 0.3, z, 3 * s + 1, 6, 0x9ad7ff, 0.22); V().ringWave(x, z, 0.3, 2 + 2 * s, 0xc8a8ff, 0.4, { opacity: 0.7 });
    if (s > 0.8) F.env('kristal', x, z, 2.2);
  };
  function crystalMesh(h, w) { const im = icy({ emissive: 0x6a8cff, emissiveIntensity: 0.5 }), g = new T.Group(); g.add(mesh(new T.CylinderGeometry(w * 0.35, w, h * 0.65, 6), im, 0, h * 0.325, 0)); g.add(mesh(new T.ConeGeometry(w * 0.35, h * 0.35, 6), im, 0, h * 0.82, 0)); g.add(mesh(new T.ConeGeometry(w * 0.3, h * 0.45, 5), im, w * 0.7, h * 0.15, 0).rotateZ(-0.6)); g.userData.mat = im; return g; }
  BV.kristal = function (g) { const c = crystalMesh(1.1, 0.22); c.rotation.x = Math.PI / 2; c.position.z = -0.4; g.add(c); F.spr(g, 'glow', 0xc8a8ff, 1.0, 0.45); return function (p, dt) { c.rotation.y += dt * 8; if (Math.random() < 0.5) em(p.x, p.y, p.z, { vx: rand(-1, 1), vy: rand(-1, 1), vz: rand(-1, 1), life: 0.5, s0: 0.2, s1: 0.03, c0: Math.random() < 0.5 ? 0xcfeaff : 0xd8b8ff, tex: 'spark' }); }; };
  const walls = [];   // dinding / kubah kristal aktif
  K.kristal = {
    s1: function (c) {
      const el = c.el, sk = c.sk, self = this, P = c.P, dx = c.dir.x, dz = c.dir.z; V().sfx('crack', 0.7);
      for (let i = 0; i < 6; i++) {
        const side = (i - 2.5) * 1.1, ox = P.x + dx * 1.6 - dz * side, oz = P.z + dz * 1.6 + dx * side;
        this.after(i * 0.09, function () {
          const y = gh(ox, oz); V().debrisBurst(ox, y + 0.2, oz, 3, 5, 0x8a7a68, 0.2); V().burst(ox, y + 0.3, oz, { n: 5, speed: 3, life: 0.5, s0: 0.5, s1: 1.2, c0: 0xb89a6a, tex: 'smoke', add: false, a0: 0.35 }); F.stamp(ox, oz, 1.1, 'crack', 0xbfe8ff, 2.2, 0.7, rand(0, TAU));
          self.shoot({ el: el, x: ox, z: oz, y: y + 0.4, dx: dx, dz: dz, speed: 38, range: 24, r: 0.8, pierce: false, h: 1.0,
            build: function (g) { const cr = crystalMesh(1.8, 0.3); cr.rotation.x = Math.PI / 2; cr.position.z = -0.6; g.add(cr); F.spr(g, 'glow', 0xc8a8ff, 1.3, 0.35); return function (p, dt) { cr.rotation.y += dt * 5; if (Math.random() < 0.5) em(p.x, p.y, p.z, { vx: rand(-1, 1), vy: rand(0, 1), vz: rand(-1, 1), life: 0.4, s0: 0.2, s1: 0.03, c0: 0xcfeaff, tex: 'shard', g: 3 }); }; },
            onHit: function (p, m) { self.hit(m, sk.mul, el, { knock: 0.4 }, { x: p.x, z: p.z }); IMP.kristal(m.pos.x, m.pos.y + 1, m.pos.z, 0.8); self.snd('kristal', 'hit', 0.7); },
            onEnd: function (p) { IMP.kristal(p.x, p.y - 0.5, p.z, 0.5); } });
        });
      }
      this.snd('kristal', 'shot');
    },
    s2: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), P = c.P, R = 3.4, LIFE = 8; v.sfx('crack', 0.8); self.snd('kristal', 'hit');
      C0().Combat.buff = { t: LIFE, defMul: 1.7 };
      const grp = new T.Group(), im = icy({ emissive: 0x6a8cff, emissiveIntensity: 0.4, opacity: 0.42 }), panels = [];
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, w = mesh(new T.OctahedronGeometry(1, 0), im, Math.cos(a) * R, 1.4, Math.sin(a) * R, 0.2, 1.7, 0.9); w.rotation.y = -a; grp.add(w); panels.push(w); }
      const dome = mesh(new T.SphereGeometry(R, 14, 8, 0, TAU, 0, Math.PI / 2), mat(0xc8d8ff, 0.18, 'ice'), 0, 0, 0); grp.add(dome);
      const base = mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat(0xc8a8ff, 0.6, 'ringwave'), 0, 0.1, 0, R * 2.3, 1, R * 2.3); grp.add(base);
      const wd = { x: P.x, z: P.z, r: R, life: LIFE }; walls.push(wd);
      v.add(grp, LIFE, function (o, k, dt, t) { o.position.set(P.x, gh(P.x, P.z), P.z); wd.x = P.x; wd.z = P.z; const e = clamp(t / 0.4, 0, 1), f = clamp((LIFE - t) / 0.5, 0, 1); o.scale.set(e * f + 0.001, Math.max(0.001, e * f), e * f + 0.001); panels.forEach(function (w, i) { w.rotation.x = 0.1 * Math.sin(t * 2 + i); }); base.rotation.y += dt;
        if (Math.random() < dt * 12) { const a = rand(0, TAU); em(P.x + Math.cos(a) * R, P.y + rand(0.3, 2.6), P.z + Math.sin(a) * R, { life: 0.5, s0: 0.35, s1: 0.03, c0: Math.random() < 0.5 ? 0xfff0ff : 0xc8e0ff, tex: 'spark' }); } },
        function () { im.dispose(); const i = walls.indexOf(wd); if (i >= 0) walls.splice(i, 1); bu(P.x, P.y + 1, P.z, { n: 20, speed: 7, life: 0.9, s0: 0.35, s1: 0.03, c0: 0xcfeaff, tex: 'shard', g: 9, spin: 6 }); v.sfx('crack', 0.6); self.snd('kristal', 'end'); });
      const tk = F.ticker(0.4);
      F.zone(LIFE, function (dt) { if (tk(dt)) F.circ(P.x, P.z, R + 0.4, function (m) { F.push(m, P.x, P.z, 7); self.hit(m, sk.mul, el, null, P); IMP.kristal(m.pos.x, m.pos.y + 1, m.pos.z, 0.4); }); });
    },
    ult: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), x = c.tgt.x, z = c.tgt.z, R = sk.radius, LIFE = 5.5, y0 = gh(x, z);
      v.telegraph('circle', x, z, R, 0, 1.0); v.sfx('rumble', 0.8); this.snd('kristal', 'ult');
      for (let i = 0; i < 8; i++) this.after(i * 0.1, function () { v.shake(0.12, 0.2); v.burst(x + rand(-R, R) * 0.6, y0 + 0.3, z + rand(-R, R) * 0.6, { n: 4, speed: 3, life: 0.6, s0: 0.6, s1: 1.4, c0: 0xb89a6a, tex: 'smoke', add: false, a0: 0.35 }); });
      this.after(1.0, function () {
        v.flash('#e8e0ff', 0.28, 0.4); v.shake(0.7, 0.9); self.snd('kristal', 'ultHit', 1); F.ring(x, z, 0.5, R * 1.4, 0xc8a8ff, 0.8, 0.9); F.stamp(x, z, R * 1.1, 'crack', 0xcfeaff, LIFE, 0.9);
        const spire = new T.Group(), H = 15; spire.position.set(x, y0, z); const main = crystalMesh(H, 2.6); spire.add(main);
        for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, s = crystalMesh(rand(4, 8), rand(0.7, 1.2)); s.position.set(Math.cos(a) * 3.2, 0, Math.sin(a) * 3.2); s.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); spire.add(s); }
        const rainbow = [0xff9aa8, 0xffe08a, 0x9affc0, 0x8ac8ff, 0xd0a0ff].map(function (col, i) { const s = F.spr(spire, 'glow', col, 5 + i * 0.8, 0.28); s.position.y = H * 0.6; return s; });
        spire.scale.set(1, 0.01, 1);
        v.add(spire, LIFE, function (o, k, dt, t) { const e = clamp(t / 0.35, 0, 1), f = clamp((LIFE - t) / 0.5, 0, 1); o.scale.set(f, Math.max(0.01, (1 - Math.pow(1 - e, 3)) * f), f); rainbow.forEach(function (s, i) { s.position.y = H * (0.45 + 0.3 * Math.sin(t * 2 + i)); s.position.x = Math.cos(t * 1.5 + i) * 1.4; s.material.opacity = 0.28 * f; });
          if (Math.random() < dt * 14) em(x + rand(-3, 3), y0 + rand(1, H), z + rand(-3, 3), { life: 0.5, s0: 0.5, s1: 0.04, c0: [0xff9aa8, 0x9affc0, 0x8ac8ff, 0xd0a0ff][(Math.random() * 4) | 0], tex: 'spark' }); },
          function () { main.userData.mat.dispose(); v.burst(x, y0 + 4, z, { n: 40, speed: 12, life: 1.2, s0: 0.5, s1: 0.04, c0: 0xcfeaff, tex: 'shard', g: 10, spin: 7 }); v.debrisBurst(x, y0 + 3, z, 12, 9, 0x9ad7ff, 0.4); v.sfx('crack', 1); v.shake(0.3, 0.5); self.snd('kristal', 'end');
            F.circ(x, z, R * 0.8, function (m) { self.hit(m, sk.mul * 0.3, el, null, { x: x, z: z }); }); });
        F.circ(x, z, R, function (m) { self.hit(m, sk.mul, el, { stun: 1.6, knock: 3 }, { x: x, z: z }); F.vuln(m, 4, 0.2); IMP.kristal(m.pos.x, m.pos.y + 1, m.pos.z, 1); });
        for (let i = 0; i < 16; i++) { const a = rand(0, TAU), r = rand(2, R); F.shardCrystal(x + Math.cos(a) * r, z + Math.sin(a) * r, rand(1.5, 3.5), LIFE - 0.4, 0xc8a8ff); }
      });
    },
    tick: function (dt) {   // dinding kristal memantulkan proyektil musuh
      if (!walls.length) return; const L = C0().Monsters.projs;
      for (const w of walls) for (const p of L) { if (p.reflected) continue; if (Math.hypot(p.x - w.x, p.z - w.z) < w.r + 0.6) { p.dx = -p.dx; p.dz = -p.dz; p.reflected = true; p.life = Math.max(p.life, 1); p.dmg = 0; V().burst(p.x, 1.2, p.z, { n: 8, speed: 5, life: 0.4, s0: 0.3, s1: 0.03, c0: 0xcfeaff, tex: 'spark', g: 0 }); V().sfx('crack', 0.3); } }
    },
    reset: function () { walls.length = 0; }
  };

  /* =======================================================
     11. BADAI SALJU  (Es + Angin)
     ======================================================= */
  const SNOW = 0xe6f4ff;
  IMP.saljubadai = function (x, y, z, s) {
    bu(x, y, z, { n: 12 * s + 3, speed: 6, life: 1.2, s0: 0.3, s1: 0.1, c0: 0xffffff, tex: 'ember', g: -0.5, drag: 1.2, add: false, a0: 0.9 });
    bu(x, y, z, { n: 5, speed: 5, life: 0.8, s0: 0.3, s1: 0.03, c0: 0xcfeaff, tex: 'shard', g: 6, spin: 5 }); V().ringWave(x, z, 0.3, 2.2 + 2 * s, 0xe6f4ff, 0.45, { opacity: 0.7 });
  };
  BV.saljubadai = function (g) { const a = F.spr(g, 'cloud', 0xffffff, 1.5, 0.8); a.material.blending = T.NormalBlending; F.spr(g, 'glow', 0x9cc8ee, 1.1, 0.4);
    return function (p, dt) { a.material.rotation += dt * 4; for (let i = 0; i < 2; i++) em(p.x, p.y, p.z, { vx: -p.dx * 2 + rand(-2, 2), vy: rand(-0.5, 1.5), vz: -p.dz * 2 + rand(-2, 2), life: 0.9, s0: 0.2, s1: 0.1, c0: 0xffffff, tex: 'ember', add: false, a0: 0.9, g: 1 }); }; };
  K.saljubadai = {
    s1: function (c) {
      const el = c.el, sk = c.sk, self = this, h = hand(c);
      this.shoot({ el: el, x: h.x, z: h.z, dx: c.dir.x, dz: c.dir.z, speed: 30, range: 24, r: 1.1, h: 1.3,
        build: function (g) { const im = icy({ emissive: 0x9cc8ee }), up = mesh(coneZ(0.4, 2.4, 5), im, 0, 0.3, 1.0), dn = mesh(coneZ(0.4, 2.4, 5), im, 0, -0.3, 1.0); up.rotation.x += 0.18; dn.rotation.x -= 0.18; g.add(up, dn); for (let i = 0; i < 4; i++) { const s = mesh(coneZ(0.14, 0.8, 4), im, (i % 2 ? 1 : -1) * 0.5, (i < 2 ? 0.4 : -0.4), -0.1 - i * 0.2); g.add(s); }
          const sn = F.spr(g, 'cloud', 0xffffff, 2.8, 0.55); sn.material.blending = T.NormalBlending; F.spr(g, 'glow', 0x9cc8ee, 2.2, 0.35);
          return function (p, dt, t) { up.rotation.x = 0.18 + 0.18 * Math.sin(t * 22); dn.rotation.x = -up.rotation.x; sn.material.rotation += dt * 3; for (let i = 0; i < 3; i++) em(p.x - c.dir.x * rand(0, 2), p.y + rand(-0.6, 0.6), p.z - c.dir.z * rand(0, 2), { vx: rand(-2, 2), vy: rand(-0.5, 1.5), vz: rand(-2, 2), life: 0.9, s0: 0.2, s1: 0.1, c0: 0xffffff, tex: 'ember', add: false, a0: 0.9 }); }; },
        onHit: function (p, m) { self.hit(m, sk.mul, el, { slow: { t: 3, f: 0.6 } }, { x: p.x, z: p.z }); F.slow(m, 3, 0.55); const x = m.pos.x, z = m.pos.z; let n = 0; F.zone(2.4, function (dt) { n += dt; if (n >= 0.8) { n = 0; self.hit(m, 0.3, el, null, null); V().burst(m.pos.x, m.pos.y + 1, m.pos.z, { n: 4, speed: 3, life: 0.6, s0: 0.3, s1: 0.03, c0: 0xcfeaff, tex: 'shard', g: 5 }); } }); IMP.saljubadai(m.pos.x, m.pos.y + 1, m.pos.z, 1); self.snd('saljubadai', 'hit'); V().shake(0.08, 0.15); F.env('saljubadai', m.pos.x, m.pos.z, 2); } });
    },
    dashStart: function (el, d) {
      const P = C0().Player.pos, pl = C0().Player; d.hidden = true;
      V().burst(P.x, P.y + 1, P.z, { n: 20, speed: 7, life: 1.0, s0: 1.0, s1: 2.2, c0: 0xffffff, tex: 'cloud', add: false, a0: 0.8, g: -0.5 }); V().burst(P.x, P.y + 1, P.z, { n: 14, speed: 6, life: 0.8, s0: 0.3, s1: 0.1, c0: 0xffffff, tex: 'ember', add: false, a0: 0.9 }); V().sfx('whoosh', 0.5);
      if (pl.model) pl.model.visible = false; F.hiddenT = 0.7;
      F.blindZone = { x: P.x, z: P.z };
    },
    dashTick: function (el, d, dt) { const P = C0().Player.pos; em(P.x + rand(-0.6, 0.6), P.y + rand(0.2, 2), P.z + rand(-0.6, 0.6), { vx: -d.dir.x * 3 + rand(-1, 1), vy: rand(-0.3, 1), vz: -d.dir.z * 3 + rand(-1, 1), life: 0.8, s0: 0.9, s1: 1.8, c0: 0xffffff, tex: 'cloud', add: false, a0: 0.6 }); F.circ(P.x, P.z, 4, function (m) { F.blind(m, 3.5); }); },
    dashEnd: function (el, d) {
      const P = C0().Player.pos, pl = C0().Player; V().burst(P.x, P.y + 1, P.z, { n: 18, speed: 7, life: 1.0, s0: 1.0, s1: 2.2, c0: 0xffffff, tex: 'cloud', add: false, a0: 0.8, g: -0.5 }); V().ringWave(P.x, P.z, 0.3, 4, 0xe6f4ff, 0.5, { opacity: 0.7 });
      F.hiddenT = 0.12; F.circ(P.x, P.z, 6, function (m) { F.blind(m, 3.5); F.slow(m, 2, 0.75); }); F.snd('saljubadai', 'end');
    },
    tick: function (dt) { if (F.hiddenT > 0) { F.hiddenT -= dt; if (F.hiddenT <= 0) { const pl = C0().Player; if (pl.model) pl.model.visible = true; } } },
    reset: function () { F.hiddenT = 0; const pl = C0().Player; if (pl && pl.model) pl.model.visible = true; },
    ult: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), x = c.P.x, z = c.P.z, R = sk.radius, LIFE = 8.5, y0 = gh(x, z);
      v.sfx('whoosh', 1); v.flash('#f0f8ff', 0.2, 0.4); this.snd('saljubadai', 'ult'); F.ring(x, z, 0.5, R * 1.3, 0xe6f4ff, 0.9, 0.9); F.stamp(x, z, R, 'frost', 0xffffff, LIFE + 1, 0.8);
      const grp = new T.Group(), ws = [0, 1, 2].map(function (i) { const m = mesh(new T.CylinderGeometry(R * (0.7 + i * 0.1), R * (0.5 + i * 0.1), 14, 20, 1, true), mat(0xf0f8ff, 0.32, 'cloud', false), 0, 7, 0); m.material.blending = T.NormalBlending; grp.add(m); return m; });
      grp.position.set(x, y0, z); v.add(grp, LIFE + 0.8, function (o, k, dt, t) { const f = clamp(t / 0.6, 0, 1) * clamp((LIFE + 0.8 - t) / 0.8, 0, 1); ws.forEach(function (m, i) { m.rotation.y += dt * (1.6 + i * 0.7) * (i % 2 ? -1 : 1); m.scale.set(f, 1, f); m.material.opacity = 0.32 * f; }); });
      const sn = F.ticker(0.04), t1 = F.ticker(0.5), t2 = F.ticker(0.9);
      F.zone(LIFE, function (dt, t) {
        if (sn(dt)) for (let i = 0; i < 6; i++) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R, hh = rand(0, 12); em(x + Math.cos(a) * r, y0 + hh, z + Math.sin(a) * r, { vx: -Math.sin(a) * 9 + 3, vz: Math.cos(a) * 9, vy: rand(-3, 0), life: 1.1, s0: rand(0.2, 0.45), s1: 0.1, c0: 0xffffff, tex: i % 3 ? 'ember' : 'shard', add: false, a0: 0.9, spin: rand(-4, 4) }); }
        F.circ(x, z, R, function (m) { F.blind(m, 1.2); F.slow(m, 0.6, 0.6); });
        if (t1(dt)) F.circ(x, z, R, function (m) { self.hit(m, sk.mul * 0.65, el, null, { x: x, z: z }); V().burst(m.pos.x, m.pos.y + 1, m.pos.z, { n: 3, speed: 3, life: 0.5, s0: 0.25, s1: 0.03, c0: 0xcfeaff, tex: 'shard', g: 5 }); });
        if (t2(dt)) { v.shake(0.07, 0.3); self.snd('saljubadai', 'cast', 0.4); }
      }, function () { v.burst(x, y0 + 1, z, { n: 24, speed: 10, life: 1.2, s0: 1, s1: 2.5, c0: 0xffffff, tex: 'cloud', add: false, a0: 0.7 }); self.snd('saljubadai', 'end'); F.circ(x, z, R, function (m) { F.slow(m, 2, 0.6); }); });
    }
  };

  /* =======================================================
     12. MAGNET  (Petir + Tanah)
     ======================================================= */
  const MET = 0xb2c0d6;
  IMP.magnet = function (x, y, z, s) {
    bu(x, y, z, { n: 8 * s + 3, speed: 6, life: 0.6, s0: 0.3, s1: 0.03, c0: 0x5ccaff, tex: 'spark', g: 1 });
    V().debrisBurst(x, y + 0.3, z, 3 * s + 1, 6, 0x8a98ac, 0.18); V().ringWave(x, z, 0.3, 2.4 + 2 * s, 0x5ccaff, 0.45, { opacity: 0.8 });
  };
  const fieldRings = (x, y, z, r, col, life, dir, yaw) => {   // garis medan magnet: cincin berlapis menyempit/melebar
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = yaw || 0;
    for (let i = 0; i < 4; i++) { const t = mesh(new T.TorusGeometry(1, 0.03, 6, 28), mat(col, 0.7, 'glow'), 0, 0, 0); g.add(t); }
    V().add(g, life, function (o, k) { o.children.forEach(function (t, i) { const kk = (k + i / 4) % 1, s = dir > 0 ? 0.2 + kk * r : r - kk * (r - 0.2); t.scale.set(s, s, s); t.material.opacity = 0.7 * (1 - Math.abs(kk * 2 - 1)) * (1 - k * 0.5); }); });
  };
  BV.magnet = function (g) { const b = mesh(new T.BoxGeometry(0.3, 0.3, 0.9), V().lit(0xc8d2e0, null, { metalness: 0.9, roughness: 0.25, emissive: 0x2a5a88, emissiveIntensity: 0.5 }), 0, 0, 0); g.add(b); const ring = mesh(new T.TorusGeometry(0.5, 0.03, 6, 20), mat(0x5ccaff, 0.8, 'glow'), 0, 0, 0); g.add(ring); F.spr(g, 'glow', 0x5ccaff, 1.2, 0.4);
    return function (p, dt, t) { b.rotation.z += dt * 10; ring.scale.setScalar(1 + 0.3 * Math.sin(t * 20)); if (Math.random() < 0.5) em(p.x + rand(-0.5, 0.5), p.y + rand(-0.5, 0.5), p.z + rand(-0.5, 0.5), { life: 0.25, s0: 0.2, s1: 0.03, c0: 0x5ccaff, tex: 'spark' }); }; };
  let magPush = false;
  K.magnet = {
    s1: function (c) {
      const el = c.el, sk = c.sk, self = this, P = c.P, v = V(), pull = !magPush; magPush = !magPush; const R = 11, dx = c.dir.x, dz = c.dir.z, cx = P.x + dx * 6, cz = P.z + dz * 6;
      v.sfx('zap', 0.4); v.shake(0.15, 0.4); v.flash('#bfe8ff', 0.06, 0.1);
      fieldRings(cx, P.y + 1.2, cz, 6, 0x5ccaff, 0.8, pull ? -1 : 1, yawOf(c.dir));
      for (let i = 0; i < 12; i++) { const a = rand(-0.8, 0.8), s = Math.sin(a), co = Math.cos(a), d = rand(3, 10), bx = P.x + (dx * co - dz * s) * d, bz = P.z + (dz * co + dx * s) * d;   // serpihan logam bergerak mengikuti medan
        const sh = mesh(new T.BoxGeometry(0.16, 0.16, 0.5), V().lit(0xc8d2e0, null, { metalness: 0.9, roughness: 0.3, emissive: 0x1a4a70, emissiveIntensity: 0.5 }), bx, gh(bx, bz) + 0.4, bz); const sx = bx, sz = bz, tx = pull ? P.x + dx : bx + (dx * co - dz * s) * 5, tz = pull ? P.z + dz : bz + (dz * co + dx * s) * 5;
        V().add(sh, 0.8, function (o, k, dt) { const e = k * k; o.position.set(sx + (tx - sx) * e, gh(sx, sz) + 0.5 + Math.sin(k * 3.14) * 1.2, sz + (tz - sz) * e); o.rotation.x += dt * 14; o.rotation.y += dt * 9; }, function () { sh.material.dispose(); }); }
      F.cone(P.x, P.z, dx, dz, R, 0.85, function (m) {
        self.hit(m, sk.mul, el, null, P); F.shock(m, 1.5, 0.12);
        if (pull) { F.pull(m, P.x + dx * 1.8, P.z + dz * 1.8, 6, 1.2); m.kb.set(-(m.pos.x - P.x) * 0.3, 0, -(m.pos.z - P.z) * 0.3).multiplyScalar(F.isBoss(m) ? 0.25 : 1); } else F.push(m, P.x, P.z, 9);
        v.bolt(new T.Vector3(P.x, P.y + 1.4, P.z), new T.Vector3(m.pos.x, m.pos.y + 1.2, m.pos.z), { color: 0x5ccaff, width: 0.08, segs: 6, jit: 0.4, branches: 0, life: 0.25 }); IMP.magnet(m.pos.x, m.pos.y + 1, m.pos.z, 0.5);
      });
      C0().Monsters.projs.forEach(function (p) { if (Math.hypot(p.x - cx, p.z - cz) < R) { if (pull) { p.dx = (P.x - p.x) / 6; p.dz = (P.z - p.z) / 6; } else { p.dx = -p.dx; p.dz = -p.dz; } } });
      self.toast && 0; C0().UI.toast(pull ? 'Ferro Pulse: menarik (berikutnya mendorong)' : 'Ferro Pulse: mendorong (berikutnya menarik)', 'good');
    },
    s2: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), P = c.P, LIFE = 8.5, R = 3.6; v.sfx('zap', 0.6); C0().Combat.buff = { t: LIFE, defMul: 1.5 };
      const grp = new T.Group(), sph = mesh(new T.SphereGeometry(R, 16, 10), mat(0x5ccaff, 0.14, 'glow'), 0, 1.4, 0), wire = mesh(new T.IcosahedronGeometry(R * 1.02, 1), new T.MeshBasicMaterial({ color: 0x8ad8ff, wireframe: true, transparent: true, opacity: 0.35, depthWrite: false }), 0, 1.4, 0); grp.add(sph, wire);
      const rocks = []; for (let i = 0; i < 7; i++) { const r = mesh(new T.DodecahedronGeometry(rand(0.2, 0.38), 0), V().lit(0xffffff, V().rockTex(0x7a6a58), { roughness: 0.9, flatShading: true }), 0, 0, 0); r.userData = { a: i / 7 * TAU, h: rand(0.5, 2.4), sp: rand(1.4, 2.6) }; grp.add(r); rocks.push(r); }
      const wd = { x: P.x, z: P.z, r: R };
      v.add(grp, LIFE, function (o, k, dt, t) { o.position.set(P.x, P.y, P.z); const f = clamp(t / 0.35, 0, 1) * clamp((LIFE - t) / 0.5, 0, 1); sph.scale.setScalar(f + 0.001); wire.scale.setScalar(f + 0.001); wire.rotation.y += dt * 0.8; wire.rotation.x += dt * 0.5; sph.material.opacity = 0.14 + 0.05 * Math.sin(t * 6);
        rocks.forEach(function (r) { const u = r.userData; u.a += dt * u.sp; r.position.set(Math.cos(u.a) * (R * 0.85) * f, u.h + Math.sin(t * 2 + u.a) * 0.2, Math.sin(u.a) * (R * 0.85) * f); r.rotation.x += dt * 4; r.rotation.y += dt * 3; });
        if (Math.random() < dt * 10) { const a = rand(0, TAU); v.bolt(new T.Vector3(P.x + Math.cos(a) * R, P.y + rand(0.5, 2.5), P.z + Math.sin(a) * R), new T.Vector3(P.x + Math.cos(a + 0.6) * R, P.y + rand(0.5, 2.5), P.z + Math.sin(a + 0.6) * R), { color: 0x8ad8ff, width: 0.05, segs: 5, jit: 0.3, branches: 0, life: 0.18 }); } },
        function () { sph.material.dispose(); wire.material.dispose(); rocks.forEach(function (r) { r.material.dispose(); }); v.ringWave(P.x, P.z, 0.3, R * 1.2, 0x5ccaff, 0.4, { opacity: 0.7 }); self.snd('magnet', 'end'); });
      const tk = F.ticker(0.5);
      F.zone(LIFE, function (dt) {
        C0().Monsters.projs.forEach(function (p) { if (Math.hypot(p.x - P.x, p.z - P.z) < R + 0.8 && !p.reflected) { p.reflected = true; p.dx = -p.dx; p.dz = -p.dz; p.dmg = 0; p.life = Math.max(p.life, 1); v.burst(p.x, 1.3, p.z, { n: 8, speed: 5, life: 0.4, s0: 0.3, s1: 0.03, c0: 0x8ad8ff, tex: 'spark', g: 0 }); v.sfx('zap', 0.3); } });
        if (tk(dt)) F.circ(P.x, P.z, R + 0.6, function (m) { F.push(m, P.x, P.z, 5); self.hit(m, sk.mul, el, null, P); F.shock(m, 1, 0.1); });
      });
    },
    ult: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), x = c.tgt.x, z = c.tgt.z, R = sk.radius, LIFE = 4.2, y0 = gh(x, z) + 3.2;
      v.telegraph('circle', x, z, R, 0, 0.8); v.sfx('charge', 0.9); this.snd('magnet', 'ult');
      this.after(0.8, function () {
        const orb = new T.Group(); orb.position.set(x, y0, z);
        const core = mesh(new T.SphereGeometry(1, 16, 12), new T.MeshBasicMaterial({ color: 0x05070c }), 0, 0, 0), halo = F.spr(orb, 'glow', 0x5ccaff, 6, 0.55); orb.add(core);
        const disk = mesh(new T.RingGeometry(1.4, 4, 32).rotateX(-Math.PI / 2), mat(0x8ad8ff, 0.6, 'streak'), 0, 0, 0); disk.rotation.x = -Math.PI / 2 + 0.35; orb.add(disk);
        v.add(orb, LIFE, function (o, k, dt, t) { const f = clamp(t / 0.5, 0, 1) * (k > 0.9 ? 1 + (k - 0.9) * 10 : 1); core.scale.setScalar(0.9 * f + 0.001); halo.scale.setScalar(6 * f + 0.001); disk.rotation.z += dt * 6; disk.scale.setScalar(f + 0.001); v.shake(0.04 + 0.1 * k, 0.1);
          if (Math.random() < 0.9) { const a = rand(0, TAU), r = rand(R * 0.4, R); em(x + Math.cos(a) * r, y0 + rand(-3, 3), z + Math.sin(a) * r, { vx: -Math.cos(a) * r * 1.6, vz: -Math.sin(a) * r * 1.6, vy: (y0 - 1.5) * 0.2, life: 0.6, s0: 0.3, s1: 0.03, c0: Math.random() < 0.5 ? 0x8ad8ff : 0xb2c0d6, tex: 'spark' }); } });
        const tk = F.ticker(0.5), rk = F.ticker(0.25);
        F.zone(LIFE, function (dt, t) {
          F.circ(x, z, R, function (m) { F.pull(m, x, z, (4 + t * 2) * dt, 1.4); F.tangent(m, x, z, 1.5 * dt, 1); F.shock(m, 0.8, 0.1); F.slow(m, 0.5, 0.5); });
          C0().Monsters.projs.forEach(function (p) { if (Math.hypot(p.x - x, p.z - z) < R) { p.dx = (x - p.x) / 3; p.dz = (z - p.z) / 3; } });
          if (rk(dt)) { const a = rand(0, TAU), r = rand(R * 0.5, R); const sh = mesh(new T.BoxGeometry(0.2, 0.2, 0.6), V().lit(0xc8d2e0, null, { metalness: 0.9, roughness: 0.3 }), x + Math.cos(a) * r, gh(x + Math.cos(a) * r, z + Math.sin(a) * r) + 0.4, z + Math.sin(a) * r), sx = sh.position.x, sy = sh.position.y, sz = sh.position.z; v.add(sh, 0.7, function (o, k, dt2) { const e = k * k; o.position.set(sx + (x - sx) * e, sy + (y0 - sy) * e, sz + (z - sz) * e); o.rotation.x += dt2 * 16; }, function () { sh.material.dispose(); }); }
          if (tk(dt)) F.circ(x, z, R, function (m) { self.hit(m, sk.mul * 0.12, el, null, { x: x, z: z }); });
        }, function () {
          v.flash('#e0f4ff', 0.35, 0.4); v.shake(0.8, 1.0); self.snd('magnet', 'ultHit', 1); F.ring(x, z, 0.5, R * 1.1, 0x8ad8ff, 0.9, 0.95); F.stamp(x, z, 6, 'scorch', 0x8ad8ff, 4, 0.8);
          for (let i = 0; i < 6; i++) v.bolt(new T.Vector3(x, y0, z), new T.Vector3(x + rand(-9, 9), gh(x, z) + rand(0, 4), z + rand(-9, 9)), { color: 0x8ad8ff, width: 0.2, segs: 8, jit: 1, branches: 2, life: 0.4 });
          v.burst(x, y0, z, { n: 36, speed: 14, life: 1, s0: 0.5, s1: 0.04, c0: 0x8ad8ff, tex: 'spark', g: 3 }); v.debrisBurst(x, y0, z, 10, 11, 0x8a98ac, 0.25);
          F.circ(x, z, R * 0.75, function (m) { self.hit(m, sk.mul * 0.65, el, { knock: 5, stun: 1 }, { x: x, z: z }); F.shock(m, 3, 0.25); });
        });
      });
    }
  };

  /* =======================================================
     13. STORMSPARK  (Petir + Angin)
     ======================================================= */
  IMP.stormspark = function (x, y, z, s) {
    bu(x, y, z, { n: 9 * s + 3, speed: 7, life: 0.45, s0: 0.4, s1: 0.04, c0: 0xfff07a, tex: 'spark', g: 0 });
    bu(x, y, z, { n: 5, speed: 6, life: 0.6, s0: 0.5, s1: 1.2, c0: 0xb8ffe8, tex: 'wind', add: true, a0: 0.5, g: 0 }); V().ringWave(x, z, 0.3, 2 + 2 * s, 0xb8ffe8, 0.35, { opacity: 0.8 });
  };
  BV.stormspark = function (g) { const sp = F.spr(g, 'spark', 0xfff07a, 1.0, 1); F.spr(g, 'glow', 0xb8ffe8, 1.6, 0.5); const w = mesh(coneZ(0.4, 2.2, 6), mat(0xb8ffe8, 0.4, 'wind'), 0, 0, -1.4); w.rotation.y = Math.PI; g.add(w); let last = null;
    return function (p, dt, t) { sp.material.rotation += dt * 14; w.rotation.z += dt * 12; const cur = new T.Vector3(p.x, p.y, p.z); if (last && last.distanceTo(cur) > 0.7) { V().bolt(last, cur, { color: 0xfff07a, width: 0.06, segs: 3, jit: 0.25, branches: 0, life: 0.16 }); last = cur; } else if (!last) last = cur; }; };
  let slip = null;
  K.stormspark = {
    s1: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), P = c.P, tgt = c.aim.target, ex = tgt ? tgt.pos.x : P.x + c.dir.x * 18, ez = tgt ? tgt.pos.z : P.z + c.dir.z * 18;
      v.sfx('zap', 0.8); v.flash('#e8fff6', 0.12, 0.1); v.shake(0.1, 0.2);
      const a = new T.Vector3(P.x + c.dir.x, P.y + 1.4, P.z + c.dir.z), b = new T.Vector3(ex, gh(ex, ez) + 1.2, ez), nx = -(b.z - a.z), nz = b.x - a.x, nl = Math.hypot(nx, nz) || 1;
      const mid = new T.Vector3().lerpVectors(a, b, 0.5); mid.x += nx / nl * 3.5; mid.z += nz / nl * 3.5; mid.y += 1.5;  // lengkung diterbangkan angin
      const q1 = new T.Vector3().lerpVectors(a, mid, 0.5), q2 = new T.Vector3().lerpVectors(mid, b, 0.5);
      [[a, mid], [mid, b]].forEach(function (s) { v.bolt(s[0], s[1], { color: 0xfff07a, width: 0.2, segs: 9, jit: 0.9, branches: 3, life: 0.4 }); v.bolt(s[0], s[1], { color: 0xb8ffe8, width: 0.1, segs: 7, jit: 0.6, branches: 1, life: 0.35 }); });
      for (let i = 0; i < 10; i++) { const k = i / 10, p = new T.Vector3().lerpVectors(a, b, k); em(p.x, p.y + rand(-0.5, 0.5), p.z, { vx: nx / nl * 3, vz: nz / nl * 3, vy: rand(-0.5, 0.5), life: 0.5, s0: 0.6, s1: 0.1, c0: 0xb8ffe8, tex: 'wind', a0: 0.6 }); }
      const hit = []; F.rect(P.x, P.z, (b.x - a.x) / (a.distanceTo(b) || 1), (b.z - a.z) / (a.distanceTo(b) || 1), a.distanceTo(b) + 1, 3, function (m) { hit.push(m); });
      hit.sort(function (m1, m2) { return Math.hypot(m1.pos.x - P.x, m1.pos.z - P.z) - Math.hypot(m2.pos.x - P.x, m2.pos.z - P.z); });
      hit.slice(0, 3).forEach(function (m, i) { self.hit(m, sk.mul * (i ? 0.6 : 1), el, null, P); F.shock(m, 2.5, 0.18); IMP.stormspark(m.pos.x, m.pos.y + 1.2, m.pos.z, 0.8); });
      self.snd('stormspark', 'ultHit', 0.5); F.stamp(ex, ez, 1.4, 'scorch', 0xb8ffe8, 3, 0.6);
    },
    s2: function (c) {
      const P = C0().Player, v = V(); v.sfx('whoosh', 0.7); v.flash('#e8fff6', 0.08, 0.15); this.snd('stormspark', 'cast');
      P.boostT = 6.5; P.boostF = 1.55; slip = { t: 6.5, acc: 0, last: null, segs: [] }; C0().UI.toast('Static Slipstream: lari lebih cepat dan lompat lebih tinggi', 'good');
      v.burst(P.pos.x, P.pos.y + 1, P.pos.z, { n: 16, speed: 7, life: 0.6, s0: 0.5, s1: 0.04, c0: 0xfff07a, tex: 'spark', g: 0 }); v.ringWave(P.pos.x, P.pos.z, 0.3, 3.5, 0xb8ffe8, 0.5, { opacity: 0.8 });
    },
    tick: function (dt) {
      if (!slip) return; const P = C0().Player.pos, v = V(); slip.t -= dt; slip.acc += dt;
      if (slip.acc >= 0.14 && Math.hypot(P.x - (slip.px || 1e9), P.z - (slip.pz || 1e9)) > 0.6) { slip.acc = 0; slip.px = P.x; slip.pz = P.z; slip.segs.push({ x: P.x, z: P.z, t: 3.2 }); F.stamp(P.x, P.z, 1.3, 'scorch', 0xb8ffe8, 2.4, 0.5, rand(0, TAU)); v.ringWave(P.x, P.z, 0.2, 1.8, 0xb8ffe8, 0.4, { opacity: 0.7 }); }
      em(P.x + rand(-0.4, 0.4), P.y + rand(0.2, 2), P.z + rand(-0.4, 0.4), { vx: rand(-1, 1), vy: rand(0, 1.5), vz: rand(-1, 1), life: 0.3, s0: 0.3, s1: 0.03, c0: Math.random() < 0.5 ? 0xfff07a : 0xb8ffe8, tex: 'spark' });
      slip.sc = (slip.sc || 0) + dt;
      for (let i = slip.segs.length - 1; i >= 0; i--) { const s = slip.segs[i]; s.t -= dt; if (s.t <= 0) { slip.segs.splice(i, 1); continue; }
        if (slip.sc > 0.3) F.circ(s.x, s.z, 1.7, function (m) { F.shock(m, 1.5, 0.15); F.slow(m, 1, 0.7); if (!m._ssT || m._ssT < J.Game.time) { m._ssT = J.Game.time + 0.6; F.hit(m, 0.45, F.curEl || { id: 'fusion' }, null, s); em(m.pos.x, m.pos.y + 1, m.pos.z, { life: 0.3, s0: 0.5, s1: 0.04, c0: 0xfff07a, tex: 'spark' }); } }); }
      if (slip.sc > 0.3) slip.sc = 0;
      if (slip.t <= 0 && !slip.segs.length) slip = null;
    },
    reset: function () { slip = null; },
    ult: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), x = c.tgt.x, z = c.tgt.z, R = sk.radius, LIFE = 7.5, y0 = gh(x, z);
      v.telegraph('circle', x, z, R, 0, 0.8); v.sfx('whoosh', 1); this.snd('stormspark', 'ult');
      this.after(0.8, function () {
        const cl = new T.Group(); cl.position.set(x, y0 + 24, z);
        const cs = [0, 1, 2, 3].map(function (i) { const m = mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat(i % 2 ? 0x4a6a60 : 0x2a3a50, 0.7, 'cloud', false), 0, i * 1.0, 0, R * 2.2 - i * 2.5, 1, R * 2.2 - i * 2.5); m.material.blending = T.NormalBlending; cl.add(m); return m; });
        v.add(cl, LIFE + 1, function (o, k, dt, t) { const f = clamp(t / 0.7, 0, 1) * clamp((LIFE + 1 - t) / 1, 0, 1); cs.forEach(function (m, i) { m.rotation.y += dt * (1.2 + i * 0.5) * (i % 2 ? -1 : 1); m.material.opacity = 0.7 * f; }); });
        const t1 = F.ticker(0.15), wd = F.ticker(0.04), t2 = F.ticker(0.6);
        F.zone(LIFE, function (dt, t) {
          if (wd(dt)) for (let i = 0; i < 4; i++) { const a = rand(0, TAU), r = rand(R * 0.3, R); em(x + Math.cos(a) * r, y0 + rand(1, 14), z + Math.sin(a) * r, { vx: -Math.sin(a) * 12, vz: Math.cos(a) * 12, vy: rand(-1, 2), life: 0.6, s0: 0.7, s1: 0.1, c0: i % 2 ? 0xb8ffe8 : 0xfff07a, tex: i % 2 ? 'streak' : 'spark', rot: -a, a0: 0.8 }); }
          F.circ(x, z, R, function (m) { F.tangent(m, x, z, 1.8 * dt, 1); });
          if (t1(dt)) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R, ix = x + Math.cos(a) * r, iz = z + Math.sin(a) * r; J.Skills.strikeAt(ix, iz, { branches: 4, width: 0.22, scorch: 1.6, color: Math.random() < 0.5 ? 0xfff07a : 0xb8ffe8 });
            F.circ(ix, iz, 3.2, function (m) { self.hit(m, sk.mul * 0.5, el, null, { x: ix, z: iz }); F.shock(m, 2.5, 0.2); }); }
          if (t2(dt)) { v.flash('#e8fff6', 0.08, 0.1); v.shake(0.1, 0.25); }
        }, function () { J.Skills.strikeAt(x, z, { branches: 6, width: 0.5, scorch: 4.5, big: true, h: 42 }); v.flash('#ffffff', 0.35, 0.4); v.shake(0.7, 0.9); self.snd('stormspark', 'ultHit', 1); F.ring(x, z, 0.5, R * 1.2, 0xb8ffe8, 0.8, 0.9); F.circ(x, z, R * 0.7, function (m) { self.hit(m, sk.mul * 1.6, el, { stun: 1.2, knock: 3 }, { x: x, z: z }); F.shock(m, 3, 0.25); }); });
      });
    }
  };

  /* =======================================================
     14. DEBU  (Angin + Tanah)
     ======================================================= */
  const SAND = 0xd9b46c;
  IMP.debu = function (x, y, z, s) {
    bu(x, y + 0.2, z, { n: 10 * s + 3, speed: 6, life: 1.2, s0: 0.8, s1: 2.2, c0: SAND, tex: 'smoke', add: false, a0: 0.55, g: -0.3, drag: 1 });
    bu(x, y + 0.2, z, { n: 6, speed: 7, life: 0.7, s0: 0.2, s1: 0.04, c0: 0xf0d89a, tex: 'ember', g: 4, add: false, a0: 0.9 }); V().debrisBurst(x, y + 0.3, z, 2 * s + 1, 6, 0x9a7a4a, 0.18); V().ringWave(x, z, 0.3, 2 + 2 * s, SAND, 0.4, { opacity: 0.6, additive: false });
  };
  BV.debu = function (g) { const a = F.spr(g, 'cloud', SAND, 1.6, 0.8); a.material.blending = T.NormalBlending; F.spr(g, 'glow', 0xf0d89a, 0.8, 0.4);
    return function (p, dt) { a.material.rotation += dt * 5; for (let i = 0; i < 3; i++) em(p.x, p.y, p.z, { vx: -p.dx * 3 + rand(-2, 2), vy: rand(-1, 1.5), vz: -p.dz * 3 + rand(-2, 2), life: 0.7, s0: 0.2, s1: 0.06, c0: 0xf0d89a, tex: 'ember', add: false, a0: 0.9 }); }; };
  const dustWall = (x, z, yaw, w, life, hgt) => {
    const grp = new T.Group(), ms = [0, 1, 2].map(function (i) { const m = mesh(new T.PlaneGeometry(w, hgt || 5), mat(SAND, 0.6, 'cloud', false), 0, (hgt || 5) / 2, (i - 1) * 0.9); m.material.blending = T.NormalBlending; grp.add(m); return m; });
    grp.position.set(x, gh(x, z), z); grp.rotation.y = yaw;
    V().add(grp, life, function (o, k, dt, t) { const f = clamp(t / 0.4, 0, 1) * clamp((life - t) / 0.8, 0, 1); ms.forEach(function (m, i) { m.position.x = Math.sin(t * 0.8 + i * 2) * 0.8; m.scale.y = f + 0.001; m.material.opacity = 0.6 * f; }); });
    return grp;
  };
  K.debu = {
    s1: function (c) {
      const el = c.el, sk = c.sk, self = this, P = c.P, dx = c.dir.x, dz = c.dir.z, v = V(); v.sfx('whoosh', 0.6); v.shake(0.1, 0.5); const n = F.ticker(0.025);
      F.zone(0.7, function (dt) { if (n(dt)) for (let i = 0; i < 5; i++) { const sp = rand(-0.5, 0.5), c0 = Math.cos(sp), s0 = Math.sin(sp), s = rand(12, 18);
        em(P.x + dx, P.y + rand(0.5, 1.6), P.z + dz, { vx: (dx * c0 - dz * s0) * s, vz: (dz * c0 + dx * s0) * s, vy: rand(-1, 2), life: rand(0.8, 1.3), s0: rand(0.5, 1), s1: rand(1.8, 3), c0: i % 3 ? SAND : 0xf0d89a, tex: i % 3 ? 'smoke' : 'ember', add: false, a0: 0.55, drag: 1.3 }); } });
      F.cone(P.x, P.z, dx, dz, 12, 0.6, function (m) { self.hit(m, sk.mul, el, { knock: 0.8, slow: { t: 2, f: 0.8 } }, P); F.blind(m, 3.5); IMP.debu(m.pos.x, m.pos.y + 1, m.pos.z, 0.5); });
      for (let i = 0; i < 3; i++) V().debrisBurst(P.x + dx * (3 + i * 3), P.y + 0.4, P.z + dz * (3 + i * 3), 2, 7, 0x9a7a4a, 0.16);
      const mx = P.x + dx * 6, mz = P.z + dz * 6, tk = F.ticker(0.15);
      F.zone(2.2, function (dt) { if (tk(dt)) cloudPuffD(mx + rand(-3, 3), gh(mx, mz) + 0.6, mz + rand(-3, 3)); });
      F.env('debu', mx, mz, 3.2);
    },
    s2: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), P = c.P, dx = c.dir.x, dz = c.dir.z, LIFE = 6.5, wx = P.x + dx * 2.8, wz = P.z + dz * 2.8; v.sfx('whoosh', 0.7); this.snd('debu', 'cast');
      dustWall(wx, wz, yawOf(c.dir), 9, LIFE, 5.5); F.ring(wx, wz, 0.4, 5, SAND, 0.6, 0.6);
      C0().Player.boostT = 3.2; C0().Player.boostF = 1.4;
      const tk = F.ticker(0.3);
      F.zone(LIFE, function (dt, t) {
        F.rect(P.x - dz * 0 + dx * 1.5, P.z + dz * 1.5, dx, dz, 18, 12, function (m) { F.blind(m, 1.2); m.aggroT = 0; });
        if (tk(dt)) { for (let i = 0; i < 3; i++) cloudPuffD(wx + (-dz) * rand(-4, 4), gh(wx, wz) + rand(0.4, 3), wz + dx * rand(-4, 4)); F.rect(wx - dx, wz - dz, dx, dz, 9, 9, function (m) { self.hit(m, 0.3, el, null, P); }); }
      }, function () { self.snd('debu', 'end'); });
    },
    ult: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), P = c.P, dx = c.dir.x, dz = c.dir.z, yaw = yawOf(c.dir), LEN = 26, W = 17, DUR = 3.6, sx = P.x, sz = P.z;
      v.telegraph('rect', sx, sz, LEN, yaw, 0.7, { width: W }); v.sfx('rumble', 0.8); this.snd('debu', 'ult'); this.lock(0.6);
      this.after(0.7, function () {
        v.flash('#f0d89a', 0.12, 0.3); const wall = dustWall(sx, sz, yaw, W, DUR + 1.4, 9), tk = F.ticker(0.3), em2 = F.ticker(0.03), trail = []; let dist = 0;
        F.zone(DUR, function (dt, t, k) {
          const d = k * LEN; dist = d; const wx = sx + dx * d, wz = sz + dz * d; wall.position.set(wx, gh(wx, wz), wz); v.shake(0.1, 0.1);
          if (em2(dt)) for (let i = 0; i < 6; i++) { const lat = rand(-W / 2, W / 2); em(wx - dz * lat + rand(-1, 1), gh(wx, wz) + rand(0.3, 7), wz + dx * lat + rand(-1, 1), { vx: dx * 9 + rand(-2, 2), vz: dz * 9 + rand(-2, 2), vy: rand(-1, 2), life: 0.9, s0: rand(1, 2.2), s1: rand(2.4, 4), c0: i % 3 ? SAND : 0xf0d89a, tex: 'smoke', add: false, a0: 0.5 }); }
          F.rect(sx + dx * Math.max(0, d - 3), sz + dz * Math.max(0, d - 3), dx, dz, 6, W, function (m) { F.blind(m, 4); F.slow(m, 1, 0.55); F.push(m, wx - dx * 3, wz - dz * 3, 3 * (F.isBoss(m) ? 1 : 1)); m.kb.x += dx * 4; m.kb.z += dz * 4; });
          if (tk(dt)) { F.rect(sx + dx * Math.max(0, d - 4), sz + dz * Math.max(0, d - 4), dx, dz, 8, W, function (m) { self.hit(m, sk.mul * 0.55, el, null, { x: wx - dx * 4, z: wz - dz * 4 }); IMP.debu(m.pos.x, m.pos.y + 0.8, m.pos.z, 0.4); }); self.snd('debu', 'cast', 0.4); trail.push(d); if (trail.length % 2 === 0) F.stamp(wx - dx * 4, wz - dz * 4, 3.4, 'scorch', SAND, 4, 0.5, rand(0, TAU)); }
        }, function () { const wx = sx + dx * LEN, wz = sz + dz * LEN; v.burst(wx, gh(wx, wz) + 1, wz, { n: 24, speed: 10, life: 1.4, s0: 1.4, s1: 3.2, c0: SAND, tex: 'smoke', add: false, a0: 0.55 }); v.shake(0.4, 0.5); self.snd('debu', 'ultHit'); F.rect(sx + dx * (LEN - 6), sz + dz * (LEN - 6), dx, dz, 8, W, function (m) { self.hit(m, sk.mul * 0.9, el, { knock: 3 }, { x: wx - dx * 4, z: wz - dz * 4 }); F.blind(m, 5); }); });
      });
    }
  };
  function cloudPuffD(x, y, z) { em(x, y, z, { vx: rand(-1, 1), vy: rand(0.2, 1), vz: rand(-1, 1), life: 1.4, s0: 1.2, s1: 3, c0: SAND, tex: 'smoke', add: false, a0: 0.45 }); }

  /* =======================================================
     15. AURORA  (Es + Petir)
     ======================================================= */
  const AUR = [0x7dffd0, 0x7da8ff, 0xc88aff, 0xff8ad8];
  const aurC = () => AUR[(Math.random() * AUR.length) | 0];
  IMP.aurora = function (x, y, z, s) {
    const a = aurC(), b = aurC();
    bu(x, y, z, { n: 6 * s + 2, speed: 7, life: 0.6, s0: 0.45, s1: 0.04, c0: a, tex: 'spark', g: 1 }); bu(x, y, z, { n: 6 * s + 2, speed: 5, life: 0.8, s0: 0.3, s1: 0.03, c0: b, tex: 'shard', g: 6, spin: 5 });
    V().ringWave(x, z, 0.3, 2 + 3 * s, a, 0.45, { opacity: 0.8 }); V().ringWave(x, z, 0.2, 1.5 + 2 * s, b, 0.35, { opacity: 0.7 });
    if (s > 0.8) { F.env('aurora', x, z, 2.2); V().flash('#c8ffe8', 0.08, 0.15); }
  };
  BV.aurora = function (g) { const s1 = F.spr(g, 'spark', 0x7dffd0, 1.0, 1), s2 = F.spr(g, 'glow', 0xc88aff, 1.8, 0.55), cr = mesh(new T.OctahedronGeometry(0.3, 0), icy({ emissive: 0x7da8ff }), 0, 0, 0, 1, 1, 1.5); g.add(cr);
    return function (p, dt, t) { const k = (t * 1.5) % 1; s1.material.color.setHSL(k, 0.8, 0.65); s2.material.color.setHSL((k + 0.35) % 1, 0.8, 0.6); cr.rotation.z += dt * 8; em(p.x, p.y, p.z, { vx: rand(-1, 1), vy: rand(-1, 2), vz: rand(-1, 1), life: 0.7, s0: 0.35, s1: 0.03, c0: aurC(), tex: Math.random() < 0.5 ? 'spark' : 'glow', a0: 0.9 }); }; };
  K.aurora = {
    s1: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), P = c.P, tgt = c.aim.target, ex = tgt ? tgt.pos.x : P.x + c.dir.x * 18, ez = tgt ? tgt.pos.z : P.z + c.dir.z * 18;
      v.sfx('zap', 0.7); v.flash('#d8fff0', 0.1, 0.12); v.shake(0.1, 0.2);
      const a = new T.Vector3(P.x + c.dir.x, P.y + 1.4, P.z + c.dir.z), b = new T.Vector3(ex, gh(ex, ez) + 1.2, ez), nx = -(b.z - a.z), nz = b.x - a.x, nl = Math.hypot(nx, nz) || 1;
      [-1, 0, 1].forEach(function (o, i) {   // tiga lapis warna berpisah seperti pembiasan prisma
        const a2 = a.clone(), b2 = b.clone(); a2.x += nx / nl * o * 0.25; a2.z += nz / nl * o * 0.25; b2.x += nx / nl * o * 1.3; b2.z += nz / nl * o * 1.3;
        v.bolt(a2, b2, { color: [0x7dffd0, 0xffffff, 0xc88aff][i], width: i === 1 ? 0.14 : 0.1, segs: 9, jit: 0.7, branches: i === 1 ? 2 : 0, life: 0.4 }); });
      const L = a.distanceTo(b) || 1, ddx = (b.x - a.x) / L, ddz = (b.z - a.z) / L;
      F.rect(P.x, P.z, ddx, ddz, L + 1, 3.4, function (m) { self.hit(m, sk.mul, el, null, P); F.shock(m, 2, 0.15); F.slow(m, 2, 0.6); IMP.aurora(m.pos.x, m.pos.y + 1.2, m.pos.z, 0.8); });
      for (let i = 0; i < 12; i++) { const k = i / 12; em(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + rand(-0.4, 0.4), a.z + (b.z - a.z) * k, { vy: rand(0, 1.5), life: 0.8, s0: 0.4, s1: 0.03, c0: aurC(), tex: 'glow', a0: 0.8 }); }
      this.snd('aurora', 'ultHit', 0.5);
    },
    dashStart: function (el, d) { const P = C0().Player.pos; d.cr = []; V().burst(P.x, P.y + 1, P.z, { n: 16, speed: 7, life: 0.7, s0: 0.45, s1: 0.04, c0: 0x7dffd0, tex: 'spark', g: 0 }); V().flash('#d8fff0', 0.1, 0.1); },
    dashTick: function (el, d, dt) {
      const P = C0().Player.pos; d.ac = (d.ac || 0) + dt; em(P.x + rand(-0.3, 0.3), P.y + rand(0.3, 1.9), P.z + rand(-0.3, 0.3), { life: 0.5, s0: 0.5, s1: 0.04, c0: aurC(), tex: 'glow', a0: 0.9 });
      F.circ(P.x, P.z, 1.8, function (m) { F.shock(m, 2.5, 0.16); F.slow(m, 2.5, 0.55); });
      if (d.ac > 0.07) { d.ac = 0; const cx = P.x - d.dir.x * 0.3 + (Math.random() - 0.5), cz = P.z - d.dir.z * 0.3 + (Math.random() - 0.5); F.shardCrystal(cx, cz, rand(1, 2), 1.6, aurC()); if (Math.random() < 0.4) V().bolt(new T.Vector3(P.x, P.y + 1, P.z), new T.Vector3(P.x - d.dir.x * 2 + rand(-1, 1), P.y + rand(0.3, 1.8), P.z - d.dir.z * 2 + rand(-1, 1)), { color: aurC(), width: 0.07, segs: 4, jit: 0.4, branches: 0, life: 0.2 }); }
    },
    dashEnd: function (el, d) { const P = C0().Player.pos; IMP.aurora(P.x, P.y + 0.8, P.z, 0.8); F.snd('aurora', 'end'); },
    ult: function (c) {
      const el = c.el, sk = c.sk, self = this, v = V(), x = c.tgt.x, z = c.tgt.z, R = sk.radius, LIFE = 7, y0 = gh(x, z);
      v.telegraph('circle', x, z, R, 0, 0.9); v.sfx('charge', 0.8); this.snd('aurora', 'ult');
      this.after(0.9, function () {
        v.flash('#c8ffe8', 0.2, 0.4); v.shake(0.3, 0.6);
        const cur = new T.Group(), N = 4, segW = 24, curtains = [];
        for (let i = 0; i < N; i++) { const geo = new T.PlaneGeometry(R * 2.2, 14, segW, 8), m = new T.Mesh(geo, mat(AUR[i], 0.0, 'streak', true)); m.material.map = V().tex('glow'); m.position.set(0, 0, (i - 1.5) * 4); m.rotation.y = i * 0.35; cur.add(m); curtains.push({ m: m, p: geo.attributes.position, base: Float32Array.from(geo.attributes.position.array), i: i }); }
        cur.position.set(x, y0 + 26, z);
        v.add(cur, LIFE + 1, function (o, k, dt, t) {   // pita aurora bergelombang, warna berubah
          const f = clamp(t / 0.8, 0, 1) * clamp((LIFE + 1 - t) / 1, 0, 1);
          curtains.forEach(function (cn) { const arr = cn.p.array, b = cn.base; for (let j = 0; j < arr.length; j += 3) { arr[j + 2] = b[j + 2] + Math.sin(b[j] * 0.35 + t * 1.8 + cn.i) * 2.2 + Math.sin(b[j + 1] * 0.5 + t) * 0.6; arr[j + 1] = b[j + 1] + Math.sin(b[j] * 0.2 + t * 1.2) * 0.8; } cn.p.needsUpdate = true; cn.m.material.color.setHSL(((t * 0.12 + cn.i * 0.22) % 1), 0.85, 0.6); cn.m.material.opacity = 0.42 * f; });
        }, function () { curtains.forEach(function (cn) { cn.m.material.dispose(); }); });
        const t1 = F.ticker(0.16), t2 = F.ticker(0.5);
        F.zone(LIFE, function (dt, t) {
          if (t1(dt)) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R, ix = x + Math.cos(a) * r, iz = z + Math.sin(a) * r, iy = gh(ix, iz), col = aurC();
            const top = new T.Vector3(ix + rand(-3, 3), iy + 26, iz + rand(-3, 3)); J.Skills.bentBolt(top, new T.Vector3(ix, iy + 0.2, iz), { color: col, width: 0.2, segs: 12, jit: 1, branches: 2, life: 0.35 });
            for (let i = 0; i < 5; i++) em(ix + rand(-0.5, 0.5), iy + 2 + i * 3.5, iz + rand(-0.5, 0.5), { vy: -4, life: 0.4, s0: 0.4, s1: 0.05, c0: col, tex: 'shard', rot: rand(0, 3) });
            IMP.aurora(ix, iy + 0.4, iz, 0.9); v.sfx('thunder', 0.35); F.stamp(ix, iz, 1.6, 'frost', col, 3.5, 0.7, rand(0, TAU));
            F.circ(ix, iz, 3.1, function (m) { self.hit(m, sk.mul * 0.45, el, null, { x: ix, z: iz }); F.shock(m, 2, 0.15); F.slow(m, 2, 0.6); if (Math.random() < 0.3 && !F.isBoss(m)) C0().Monsters.applyCC(m, 'freeze', 1.2); }); }
          if (t2(dt)) { self.snd('aurora', 'cast', 0.4); v.shake(0.08, 0.2); }
        }, function () {
          v.flash('#e0fff0', 0.4, 0.5); v.shake(0.7, 0.9); self.snd('aurora', 'ultHit', 1); F.ring(x, z, 0.5, R * 1.3, 0x7dffd0, 0.9, 0.9); F.ring(x, z, 0.3, R, 0xc88aff, 0.8, 0.8);
          for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; F.shardCrystal(x + Math.cos(a) * R * 0.8, z + Math.sin(a) * R * 0.8, rand(3, 5), 1.6, AUR[i % 4]); }
          F.circ(x, z, R, function (m) { self.hit(m, sk.mul * 4.2, el, { freeze: 2.5 }, { x: x, z: z }); F.shock(m, 3, 0.2); });
          v.burst(x, y0 + 1, z, { n: 40, speed: 13, life: 1.2, s0: 0.5, s1: 0.04, c0: 0xc8ffe8, tex: 'shard', g: 6, spin: 6 });
        });
      });
    }
  };
})();
