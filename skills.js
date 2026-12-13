/* ==========================================================
   JKM: ELEMENTAL WORLD - V0.9.0  |  skills.js
   Visual + logika skill & ultimate enam elemen.
   Dipanggil dari Combat (rpg.js) lewat J.Skills.*
   Semua efek memakai J.VFX (tekstur prosedural, pool partikel,
   dispose otomatis) sehingga tidak ada objek yang tertinggal.
   ========================================================== */
'use strict';
(function () {
  const J = window.JKM;
  if (!J || typeof THREE === 'undefined') return;
  const T = THREE, TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = J.util.clamp;
  let C = null;          // konteks dari rpg.js
  const V = () => J.VFX;
  const gh = (x, z) => J.Game.heightAt(x, z);

  const Skills = {
    jobs: [], shield: null, drag: null,

    bind: function (ctx) { C = ctx; },

    /* tugas berjalan per-frame: fn(dt) -> true jika selesai */
    job: function (fn) { this.jobs.push(fn); },
    after: function (delay, fn) { let t = delay; this.jobs.push(function (dt) { t -= dt; if (t <= 0) { fn(); return true; } return false; }); },

    enemies: function (cb) {
      for (const m of C.Monsters.list) { if (m.dead || (C.Arena.active && !m.arenaEnemy)) continue; cb(m); }
    },
    /* damage area terpisah: dipanggil sekali per ledakan */
    area: function (center, radius, mulK, sk, el, extra) {
      const hit = [];
      const o = Object.assign({}, sk || {}, extra || {});
      this.enemies(function (m) {
        const d = Math.hypot(m.pos.x - center.x, m.pos.z - center.z) - m.radius;
        if (d > radius) return;
        C.Monsters.hurt(m, C.Combat.dmg(mulK), el.id, o, center); hit.push(m);
      });
      return hit;
    },

    /* =====================================================
       PROYEKTIL  (visual per elemen/slot)
       ===================================================== */
    flameTongues: function (g, n, len, rad, col) {
      const v = V(), list = [];
      for (let i = 0; i < n; i++) {
        const m = new T.Mesh(new T.ConeGeometry(rad, len, 6, 1, true), v.mat(col, 0.85, 'flame', true));
        m.rotation.x = -Math.PI / 2; m.position.z = -len * 0.5; m.rotation.z = (i / n) * TAU;
        const holder = new T.Group(); holder.rotation.z = (i / n) * TAU; holder.add(m); m.position.y = rad * 0.6; g.add(holder); list.push(holder);
      }
      return list;
    },

    projVis: function (elId, slot, sk, dir) {
      if (elId.indexOf('fusion_') === 0 && J.Fusion) return J.Fusion.projVis(elId, slot, sk, dir);
      const v = V(), size = sk.size || 0.3, g = new T.Group(), self = this;
      const yaw = Math.atan2(dir.x, dir.z); g.rotation.y = yaw;
      const vis = { mesh: g, t: 0, big: size > 0.5 };
      const sprite = (tex, col, s, op) => { const sp = new T.Sprite(new T.SpriteMaterial({ map: v.tex(tex), color: col, transparent: true, opacity: op == null ? 1 : op, depthWrite: false, blending: T.AdditiveBlending })); sp.scale.setScalar(s); g.add(sp); return sp; };

      if (elId === 'fire') {
        const S = slot === 's2' ? 1.0 : (slot === 's1' ? 1.15 : 0.55);
        if (slot === 's2') {          // KOMET: batu berapi
          const rock = new T.Mesh(new T.IcosahedronGeometry(0.5 * S, 1), v.lit(0xffffff, v.magmaTex(false), { roughness: 0.8, emissive: 0xffffff, emissiveMap: v.magmaTex(true), emissiveIntensity: 0.9 }));
          g.add(rock); vis.spin = rock;
          vis.halo = sprite('glow', 0xff7a1f, 3.2 * S, 0.8);
          vis.tongues = this.flameTongues(g, 4, 2.4 * S, 0.42 * S, 0xff8a2a);
        } else {                       // FIREBALL / percik: inti terang + lidah api berlapis
          vis.core = sprite('glow', 0xfff2b0, 1.15 * S, 1);
          vis.mid = sprite('flame', 0xff9a2a, 2.3 * S, 0.95);
          vis.halo = sprite('glow', 0xff4a12, 3.6 * S, 0.55);
          vis.tongues = this.flameTongues(g, slot === 's1' ? 5 : 3, 2.3 * S, 0.34 * S, 0xff7a1f);
        }
        vis.tick = function (p, dt) {
          vis.t += dt; const f = 1 + 0.13 * Math.sin(vis.t * 31) + 0.07 * Math.sin(vis.t * 53);
          if (vis.core) vis.core.scale.setScalar(1.15 * S * f);
          if (vis.mid) { vis.mid.scale.setScalar(2.3 * S * (0.92 + (f - 1) * 1.4)); }
          vis.halo.scale.setScalar((slot === 's2' ? 3.2 : 3.6) * S * f);
          if (vis.spin) { vis.spin.rotation.x += dt * 3; vis.spin.rotation.y += dt * 2; }
          vis.tongues.forEach(function (h, i) { h.rotation.z += dt * (3 + i); h.scale.setScalar(0.85 + 0.3 * Math.sin(vis.t * 25 + i * 2)); });
          const px = p.x, py = gh(p.x, p.z) + 1.1, pz = p.z;
          v.emitN(slot === 'basic' ? 1 : 2, function () {
            v.emit({ x: px - p.dx * 0.5 + rand(-.2, .2), y: py + rand(-.2, .2), z: pz - p.dz * 0.5 + rand(-.2, .2), vx: -p.dx * 2 + rand(-1, 1), vy: rand(0.2, 1.6), vz: -p.dz * 2 + rand(-1, 1), life: rand(0.35, 0.8), s0: rand(0.1, 0.22) * S, s1: 0.02, c0: 0xffc14a, c1: 0xff3a0a, tex: 'ember', g: -1.5 });
          });
          if (slot !== 'basic' && Math.random() < 0.5) v.emit({ x: px - p.dx * 0.9, y: py + 0.1, z: pz - p.dz * 0.9, vy: 0.8, life: 0.9, s0: 0.3 * S, s1: 0.9 * S, c0: 0x3a2a24, tex: 'smoke', add: false, a0: 0.4 });
        };
        vis.hit = function (p, pos) { self.fireBlast(p.x, p.z, slot === 'basic' ? 1.5 : (p.sk.explode || 2.5), slot !== 'basic'); };
      } else if (elId === 'water') {
        const wm = v.mat(0x58c4ff, 0.7, 'water', false);
        const wave = slot === 's1';
        const core = new T.Mesh(new T.SphereGeometry(1, 14, 10), wm); core.scale.set(size * (wave ? 1.6 : 1.1), size * (wave ? 0.9 : 1.1), size * (wave ? 2.4 : 1.1)); g.add(core);
        const shell = new T.Mesh(new T.SphereGeometry(1, 12, 9), v.mat(0xd8f6ff, 0.32, 'bubble', true)); shell.scale.copy(core.scale).multiplyScalar(1.35); g.add(shell);
        if (wave) {  // lengkung gelombang: dua cincin setengah lingkaran dengan tekstur air
          for (let i = 0; i < 3; i++) {
            const arc = new T.Mesh(new T.TorusGeometry(0.9 + i * 0.35, 0.16, 6, 16, Math.PI), v.mat(0x9fe4ff, 0.6 - i * 0.12, 'water', true));
            arc.position.z = -0.3 - i * 0.6; arc.rotation.z = 0; g.add(arc);
          }
        }
        vis.tick = function (p, dt) {
          vis.t += dt; core.rotation.z += dt * 2; wm.map.offset.x = (wm.map.offset.x + dt * 1.4) % 1;
          const k = 1 + 0.08 * Math.sin(vis.t * 18); core.scale.y = size * (wave ? 0.9 : 1.1) * k;
          const px = p.x, py = gh(p.x, p.z) + 1.1, pz = p.z;
          v.emitN(wave ? 3 : 2, function () {
            const tx = Math.random() < 0.5;
            v.emit({ x: px - p.dx * rand(0, 1) + rand(-.4, .4), y: py + rand(-.4, .5), z: pz - p.dz * rand(0, 1) + rand(-.4, .4), vx: rand(-1, 1), vy: rand(0, 2), vz: rand(-1, 1), life: rand(0.4, 0.8), s0: tx ? 0.2 : 0.14, s1: tx ? 0.28 : 0.1, c0: tx ? 0xdff8ff : 0x6fc8ff, tex: tx ? 'bubble' : 'drop', g: tx ? -0.6 : 6, add: false, a0: 0.85 });
          });
        };
        vis.hit = function (p) { self.splash(p.x, gh(p.x, p.z), p.z, wave ? 2.4 : 1.4); };
      } else if (elId === 'ice') {
        if (slot === 's1') {    // PANAH ES sungguhan
          const im = v.lit(0xffffff, v.tex('ice'), { roughness: 0.15, metalness: 0.1, emissive: 0x2a7fb0, emissiveIntensity: 0.7, transparent: true, opacity: 0.95 });
          const shaft = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 1.7, 6), im); shaft.rotation.x = Math.PI / 2; g.add(shaft);
          const tip = new T.Mesh(new T.ConeGeometry(0.2, 0.7, 4), im); tip.rotation.x = Math.PI / 2; tip.position.z = 1.2; g.add(tip);
          for (let i = 0; i < 3; i++) {
            const f = new T.Mesh(new T.PlaneGeometry(0.5, 0.45), v.mat(0xcfefff, 0.9, 'shard', false)); f.position.z = -0.78; f.rotation.z = i * Math.PI / 3; f.rotation.y = Math.PI / 2; g.add(f);
          }
          g.add(new T.Mesh(new T.OctahedronGeometry(0.16, 0), im)).position.z = -0.95;
          vis.halo = sprite('glow', 0x8fe0ff, 1.8, 0.55); g.scale.setScalar(1.25);
        } else {
          const im = v.lit(0xffffff, v.tex('ice'), { roughness: 0.2, emissive: 0x2a7fb0, emissiveIntensity: 0.6 });
          const sh = new T.Mesh(new T.OctahedronGeometry(0.34, 0), im); sh.scale.set(0.7, 0.7, 1.7); g.add(sh);
          vis.halo = sprite('glow', 0x8fe0ff, 1.3, 0.5);
        }
        vis.tick = function (p, dt) {
          vis.t += dt; vis.halo.scale.setScalar((slot === 's1' ? 1.8 : 1.3) * (1 + 0.1 * Math.sin(vis.t * 20)));
          const px = p.x, py = gh(p.x, p.z) + 1.1, pz = p.z;
          v.emitN(2, function () {
            v.emit({ x: px - p.dx * rand(0, 1.2) + rand(-.15, .15), y: py + rand(-.2, .2), z: pz - p.dz * rand(0, 1.2) + rand(-.15, .15), vx: rand(-.8, .8), vy: rand(-.4, .6), vz: rand(-.8, .8), life: rand(0.4, 0.8), s0: rand(0.14, 0.26), s1: 0.03, c0: 0xdff8ff, tex: Math.random() < 0.6 ? 'shard' : 'spark', g: 3, spin: rand(-6, 6) });
          });
        };
        vis.hit = function (p) { self.iceBurst(p.x, gh(p.x, p.z), p.z, slot === 's1' ? 2 : 1.2); };
      } else if (elId === 'wind') {
        const m = new T.Mesh(new T.TorusGeometry(0.55, 0.07, 5, 14, Math.PI * 1.1), v.mat(0xcffff0, 0.9, 'wind', true)); m.rotation.y = Math.PI / 2; m.rotation.x = 0; g.add(m);
        const m2 = new T.Mesh(new T.TorusGeometry(0.38, 0.05, 5, 12, Math.PI), v.mat(0x8fe3b8, 0.6, 'wind', true)); m2.rotation.y = Math.PI / 2; m2.position.z = -0.25; g.add(m2);
        vis.halo = sprite('glow', 0xbfffe5, 1.1, 0.45);
        vis.tick = function (p, dt) {
          vis.t += dt; m.rotation.z += dt * 9;
          const px = p.x, py = gh(p.x, p.z) + 1.1, pz = p.z;
          v.emit({ x: px - p.dx * rand(0, 1.5), y: py + rand(-.3, .3), z: pz - p.dz * rand(0, 1.5), vx: -p.dx * 3, vz: -p.dz * 3, life: 0.35, s0: 0.6, s1: 0.12, c0: 0xdfffee, tex: 'streak', a0: 0.6, rot: -yaw + Math.PI / 2 });
        };
        vis.hit = function (p) { v.burst(p.x, gh(p.x, p.z) + 1, p.z, { n: 8, speed: 4, life: 0.5, s0: 0.3, s1: 0.05, c0: 0xdfffee, tex: 'glow', g: 0 }); };
      } else if (elId === 'lightning') {
        vis.halo = sprite('glow', 0xfff3a0, 1.5, 0.9); sprite('glow', 0xffffff, 0.6, 1);
        const zig = new T.Mesh(new T.PlaneGeometry(0.2, 1.9), v.mat(0xffffff, 0.95, 'streak', true)); zig.rotation.x = Math.PI / 2; zig.rotation.y = Math.PI / 2; g.add(zig);
        vis.tick = function (p, dt) {
          vis.t += dt; vis.halo.scale.setScalar(1.5 * (0.8 + Math.random() * 0.5));
          const px = p.x, py = gh(p.x, p.z) + 1.1, pz = p.z;
          if (Math.random() < 0.7) v.emit({ x: px - p.dx * rand(0, 1.5) + rand(-.3, .3), y: py + rand(-.3, .3), z: pz - p.dz * rand(0, 1.5) + rand(-.3, .3), vx: rand(-2, 2), vy: rand(-1, 2), vz: rand(-2, 2), life: 0.22, s0: 0.3, s1: 0.04, c0: 0xfff6a0, tex: 'spark' });
        };
        vis.hit = function (p) { v.burst(p.x, gh(p.x, p.z) + 1, p.z, { n: 8, speed: 5, life: 0.35, s0: 0.35, s1: 0.04, c0: 0xfff6a0, tex: 'spark', g: 0 }); };
      } else { return null; }
      vis.end = function (p) { };
      return vis;
    },

    /* ---------- efek ledakan / percikan umum ---------- */
    fireBlast: function (x, z, r, big) {
      const v = V(), y = gh(x, z) + 0.6;
      v.burst(x, y, z, { n: big ? 22 : 10, speed: big ? 9 : 6, life: 0.7, s0: big ? 0.9 : 0.55, s1: 0.1, c0: 0xffc14a, c1: 0xff3a0a, tex: 'flame', g: -2, drag: 1 });
      v.burst(x, y, z, { n: big ? 14 : 6, speed: 8, life: 0.9, s0: 0.14, s1: 0.02, c0: 0xffe08a, c1: 0xff5a1a, tex: 'ember', g: 9, elevMin: 0.4, elevMax: 1.4 });
      if (big) v.burst(x, y + 0.5, z, { n: 7, speed: 3, life: 1.3, s0: 0.8, s1: 2.2, c0: 0x4a3a34, tex: 'smoke', add: false, a0: 0.5, g: -1.5 });
      v.ringWave(x, z, 0.4, r * 1.2, 0xff8a2a, 0.45, { opacity: 0.8 });
      if (big) { v.stamp(x, z, r * 0.8, 'scorch', 0xffffff, 3.5, 0.6); v.flash('#ff9a40', 0.12, 0.15); v.shake(0.1, 0.18); v.sfx('boom', 0.5); }
    },
    splash: function (x, y, z, s) {
      const v = V(); y = y + 0.5;
      v.burst(x, y, z, { n: Math.round(10 * s), speed: 4 + s, life: 0.7, s0: 0.2, s1: 0.1, c0: 0xcff2ff, tex: 'drop', g: 12, add: false, a0: 0.9, elevMin: 0.5, elevMax: 1.5 });
      v.burst(x, y, z, { n: Math.round(5 * s), speed: 2.5, life: 0.9, s0: 0.3, s1: 0.5, c0: 0xe8fbff, tex: 'bubble', g: -0.5, add: false, a0: 0.8 });
      v.ringWave(x, z, 0.3, 1.2 * s, 0xa8e8ff, 0.5, { opacity: 0.7 });
      v.sfx('splash', 0.35 * Math.min(1.4, s));
    },
    iceBurst: function (x, y, z, s) {
      const v = V();
      v.burst(x, y + 0.8, z, { n: Math.round(12 * s), speed: 5, life: 0.8, s0: 0.28, s1: 0.04, c0: 0xdff8ff, tex: 'shard', g: 9, spin: 6 });
      v.burst(x, y + 0.8, z, { n: 6, speed: 3, life: 0.6, s0: 0.5, s1: 0.1, c0: 0xbfeaff, tex: 'glow', g: 0 });
      v.ringWave(x, z, 0.3, 1.4 * s, 0xbfefff, 0.45, { opacity: 0.8 });
      v.sfx('crack', 0.3);
    },

    /* =====================================================
       FIRE ULT  -  Meteor Apocalypse
       ===================================================== */
    meteorRock: function () {
      const v = V(), g = new T.Group();
      const geo = new T.IcosahedronGeometry(1, 2), pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {   // permukaan batu bergerigi
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), n = 0.78 + 0.45 * v.fbm((x + 1) * 0.5, (y + z + 2) * 0.25, 3, 3, 2, 7);
        pos.setXYZ(i, x * n, y * n * 0.95, z * n);
      }
      geo.computeVertexNormals();
      const rock = new T.Mesh(geo, v.lit(0xffffff, v.magmaTex(false), { roughness: 0.85, emissive: 0xffffff, emissiveMap: v.magmaTex(true), emissiveIntensity: 1.1, flatShading: true }));
      g.add(rock);
      const core = new T.Sprite(new T.SpriteMaterial({ map: v.tex('glow'), color: 0xffb040, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.9 })); core.scale.setScalar(2.9); g.add(core);
      const halo = new T.Sprite(new T.SpriteMaterial({ map: v.tex('glow'), color: 0xff4a12, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.5 })); halo.scale.setScalar(6.5); g.add(halo);
      const tongues = [];
      for (let i = 0; i < 7; i++) {
        const h = new T.Group(), m = new T.Mesh(new T.ConeGeometry(0.9, 6, 7, 1, true), v.mat(i % 2 ? 0xff7a1f : 0xffa83a, 0.7, 'flame', true));
        m.position.y = 3.5; h.add(m); h.rotation.z = rand(-0.5, 0.5); h.rotation.y = i * 0.9; tongues.push(h); g.add(h);
      }
      return { group: g, rock: rock, core: core, halo: halo, tongues: tongues };
    },

    fireUlt: function (c, sk, el) {
      const v = V(), self = this, T0 = sk.delay || 4.4, R = sk.radius;
      const ang = rand(0, TAU), off = { x: Math.cos(ang) * 34, z: Math.sin(ang) * 34 };
      const startY = c.y + 62, mm = this.meteorRock();
      mm.group.scale.setScalar(3.1);
      mm.group.position.set(c.x + off.x, startY, c.z + off.z);
      const frag = new T.MeshStandardMaterial({ color: 0xffffff, map: v.magmaTex(false), emissive: 0xffffff, emissiveMap: v.magmaTex(true), emissiveIntensity: 1.0, roughness: 0.8, flatShading: true });
      frag.userData.shared = true;
      v.telegraph('circle', c.x, c.z, R, 0, T0 + 0.1);
      v.sfx('whoosh', 0.5);
      let nextFrag = 0.4, shakeT = 0;
      v.add(mm.group, T0, function (o, k, dt, t) {
        const e = Math.pow(k, 1.55);
        o.position.set(c.x + off.x * (1 - e), startY + (c.y + 2 - startY) * e, c.z + off.z * (1 - e));
        o.rotation.y += dt * 1.5; mm.rock.rotation.x += dt * 2.2;
        const f = 1 + 0.1 * Math.sin(t * 25); mm.core.scale.setScalar(2.9 * f); mm.halo.scale.setScalar(6.5 * (1 + 0.08 * Math.sin(t * 17)));
        mm.tongues.forEach(function (h, i) { h.rotation.y += dt * (2 + i * 0.3); h.scale.y = 0.85 + 0.3 * Math.sin(t * 20 + i); });
        const p = o.position;
        v.emitN(3, function () {
          v.emit({ x: p.x + rand(-2, 2), y: p.y + rand(-1, 2), z: p.z + rand(-2, 2), vx: off.x * 0.1 + rand(-1, 1), vy: rand(2, 6), vz: off.z * 0.1 + rand(-1, 1), life: rand(0.8, 1.6), s0: rand(0.5, 1.2), s1: 0.1, c0: 0xffa030, c1: 0xff3a0a, tex: 'flame', g: 1 });
        });
        if (Math.random() < 0.6) v.emit({ x: p.x, y: p.y + 1, z: p.z, vx: rand(-2, 2), vy: rand(1, 3), vz: rand(-2, 2), life: 2.0, s0: 1.5, s1: 4, c0: 0x3a2f2a, tex: 'smoke', add: false, a0: 0.4 });
        // serpihan meteor kecil + bara jatuh di sekitar area
        nextFrag -= dt;
        if (nextFrag <= 0 && t < T0 - 0.2) { nextFrag = rand(0.1, 0.2); self.meteorFragment(c, R, frag, sk, el); }
        if (k > 0.55) { shakeT -= dt; if (shakeT <= 0) { shakeT = 0.25; v.shake(0.05 + 0.1 * (k - 0.55) / 0.45, 0.3); } }
      }, function () {
        frag.dispose();
        self.meteorImpact(c, sk, el);
      });
    },
    meteorFragment: function (c, R, mat, sk, el) {
      const v = V(), self = this;
      const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R * 0.95, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r, gy = gh(x, z);
      const m = new T.Mesh(V().G.dodeca, mat); const s = rand(0.28, 0.6); m.scale.setScalar(s);
      const sy = gy + rand(26, 36), fall = rand(0.55, 0.85);
      m.position.set(x + rand(-4, 4), sy, z + rand(-4, 4)); const sx = m.position.x, sz = m.position.z;
      v.add(m, fall, function (o, k, dt) {
        const e = k * k; o.position.set(sx + (x - sx) * e, sy + (gy - sy) * e, sz + (z - sz) * e); o.rotation.x += dt * 6; o.rotation.z += dt * 4;
        v.emit({ x: o.position.x, y: o.position.y, z: o.position.z, vy: 1, life: 0.5, s0: 0.35, s1: 0.04, c0: 0xffb04a, c1: 0xff3a0a, tex: 'ember' });
      }, function () {
        v.burst(x, gy + 0.3, z, { n: 6, speed: 5, life: 0.6, s0: 0.3, s1: 0.04, c0: 0xffc14a, c1: 0xff4a10, tex: 'ember', g: 10 });
        v.ringWave(x, z, 0.2, 1.4, 0xff7a20, 0.35, { opacity: 0.7 });
        if (Math.random() < 0.3) v.stamp(x, z, 0.9, 'scorch', 0xffffff, 3, 0.5);
        self.area({ x: x, z: z }, 1.5, sk.mul * 0.05, null, el);
      });
    },
    meteorImpact: function (c, sk, el) {
      const v = V(), R = sk.radius;
      v.flash('#ffb060', 0.3, 0.45); v.shake(0.55, 0.9); v.sfx('boom', 1);
      v.burst(c.x, c.y + 1, c.z, { n: 34, speed: 14, life: 1.0, s0: 1.8, s1: 0.2, c0: 0xffd070, c1: 0xff3a0a, tex: 'flame', g: -3, drag: 1.2 });
      v.burst(c.x, c.y + 1, c.z, { n: 24, speed: 16, life: 1.3, s0: 0.2, s1: 0.02, c0: 0xffe08a, c1: 0xff4a10, tex: 'ember', g: 12, elevMin: 0.5, elevMax: 1.6 });
      v.burst(c.x, c.y + 1.5, c.z, { n: 14, speed: 6, life: 2.6, s0: 2, s1: 6, c0: 0x3a2f2a, tex: 'smoke', add: false, a0: 0.55, g: -2, elevMin: 0.3, elevMax: 1 });
      v.ringWave(c.x, c.z, 0.5, R * 1.35, 0xffa040, 0.7, { opacity: 0.9 });
      v.ringWave(c.x, c.z, 0.5, R * 0.9, 0xff5a1a, 0.5, { opacity: 0.8 });
      v.stamp(c.x, c.z, R * 0.75, 'scorch', 0xffffff, 7, 0.75);
      v.debrisBurst(c.x, c.y + 1, c.z, 18, 14, 0x4a3b34, 0.45);
      // gelombang kejut berupa kubah tipis yang membesar
      const dome = new T.Mesh(new T.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2), v.mat(0xffc080, 0.5, null, true)); dome.position.set(c.x, c.y, c.z);
      v.add(dome, 0.55, function (o, k) { const s = 1 + R * 1.25 * (1 - Math.pow(1 - k, 2)); o.scale.set(s, s * 0.35, s); o.material.opacity = 0.5 * (1 - k); });
      this.area(c, R, sk.mul, sk, el, { knock: 6 });
      if (sk.destroy && C.Physics && C.Physics.breakAt) C.Physics.breakAt(c, R, 7);
    },

    /* =====================================================
       WATER ULT  -  Water Dragon
       ===================================================== */
    buildDragon: function () {
      const v = V(), G = v.G, g = new T.Group();
      const scaleMat = v.lit(0x2f9fe0, v.tex('scale'), { roughness: 0.35, metalness: 0.2, emissive: 0x0a4a80, emissiveIntensity: 0.55 });
      const belly = v.lit(0xcfeeff, v.tex('scale'), { roughness: 0.4, emissive: 0x2a6a99, emissiveIntensity: 0.4 });
      const finMat = v.mat(0x7fe0ff, 0.8, 'water', true), horn = v.lit(0xf4ecd0, null, { roughness: 0.5 });
      const eyeMat = new T.MeshBasicMaterial({ color: 0xffe35a });
      const N = 22, segs = [];
      for (let i = 0; i < N; i++) {
        const sg = new T.Group(), r = 0.95 * (1 - Math.pow(i / N, 1.3) * 0.82) + 0.1;
        const b = new T.Mesh(G.sphere, scaleMat); b.scale.set(r, r, r * 1.25); sg.add(b);
        const bl = new T.Mesh(G.sphere, belly); bl.scale.set(r * 0.8, r * 0.5, r * 1.1); bl.position.y = -r * 0.45; sg.add(bl);
        if (i < N - 3) { const f = new T.Mesh(G.cone4, finMat); f.scale.set(0.14 * r + 0.05, r * 0.9, 0.55 * r); f.position.y = r * 0.95; f.rotation.x = -0.35; sg.add(f); }
        if (i > 1 && i < 10 && i % 2 === 0) for (const s of [-1, 1]) { const fn = new T.Mesh(G.cone4, finMat); fn.scale.set(0.08, r * 0.9, 0.4); fn.position.set(s * r * 0.9, 0, 0); fn.rotation.z = -s * 1.2; sg.add(fn); }
        g.add(sg); segs.push(sg);
      }
      const tail = new T.Mesh(G.cone4, finMat); tail.scale.set(0.12, 1.8, 1.0); tail.rotation.x = -Math.PI / 2; tail.position.z = -0.4; segs[N - 1].add(tail);
      // kepala
      const head = new T.Group();
      const skull = new T.Mesh(G.sphere, scaleMat); skull.scale.set(1.0, 0.85, 1.3); head.add(skull);
      const snout = new T.Mesh(G.cone6, scaleMat); snout.rotation.x = Math.PI / 2; snout.position.set(0, -0.1, 1.45); snout.scale.set(0.62, 1.2, 0.5); head.add(snout);
      const jaw = new T.Mesh(G.box, belly); jaw.scale.set(0.7, 0.16, 1.5); jaw.position.set(0, -0.5, 1.0); jaw.rotation.x = 0.12; head.add(jaw);
      const mouth = new T.Mesh(G.sphere, new T.MeshBasicMaterial({ color: 0xaaf0ff })); mouth.scale.set(0.35, 0.1, 0.7); mouth.position.set(0, -0.35, 1.2); head.add(mouth);
      for (const s of [-1, 1]) {
        const h = new T.Mesh(G.cone6, horn); h.scale.set(0.2, 1.7, 0.2); h.position.set(s * 0.5, 0.75, -0.35); h.rotation.x = -0.9; h.rotation.z = -s * 0.35; head.add(h);
        const h2 = new T.Mesh(G.cone6, horn); h2.scale.set(0.12, 0.9, 0.12); h2.position.set(s * 0.75, 0.3, -0.1); h2.rotation.x = -0.6; h2.rotation.z = -s * 0.9; head.add(h2);
        const e = new T.Mesh(G.sphere, eyeMat); e.scale.setScalar(0.17); e.position.set(s * 0.52, 0.3, 0.62); head.add(e);
        const wh = new T.Mesh(G.cyl, finMat); wh.scale.set(0.035, 2.0, 0.035); wh.position.set(s * 0.45, -0.25, 1.75); wh.rotation.z = s * 1.2; wh.rotation.x = 0.9; head.add(wh);
        const fin = new T.Mesh(G.cone4, finMat); fin.scale.set(0.1, 1.2, 0.8); fin.position.set(s * 0.95, 0.1, -0.4); fin.rotation.z = -s * 1.35; head.add(fin);
      }
      const mane = new T.Mesh(G.cone4, finMat); mane.scale.set(0.12, 1.3, 1.1); mane.position.set(0, 0.7, -0.5); mane.rotation.x = -0.55; head.add(mane);
      head.scale.setScalar(1.25); g.add(head);
      return { group: g, segs: segs, head: head, N: N, mats: [scaleMat, belly, finMat, horn, eyeMat] };
    },

    waterUlt: function (c, sk, el, dir) {
      const v = V(), self = this, d = dir.clone().setY(0).normalize();
      const P = (fx, fy, fz) => new T.Vector3(c.x + d.x * fz + (-d.z) * fx, c.y + fy, c.z + d.z * fz + d.x * fx);
      // titik jalur: muncul dari bawah tanah -> naik vertikal -> puncak & berbalik -> turun vertikal
      const pts = [P(0, -16, 0), P(0, -6, 0), P(0, 0.5, 0), P(0, 8, 0), P(0, 16, 0.4), P(0, 21, 2.2), P(0, 22.5, 4.6), P(0, 20, 7), P(0, 14, 8.4), P(0, 7, 8.8), P(0, 0.5, 8.8), P(0, -6, 8.8), P(0, -16, 8.8)];
      const curve = new T.CatmullRomCurve3(pts, false, 'catmullrom', 0.4), L = curve.getLength();
      const dr = this.buildDragon(), N = dr.N, spacing = 1.25, speed = 30;
      const tUp = (L * 0.0), surfUp = (16 + 0.5) / 1; // dihitung lewat pencarian
      // cari arc-length saat kepala melewati permukaan naik & turun
      let sUp = 0, sDown = L;
      for (let i = 0; i <= 400; i++) { const u = i / 400, p = curve.getPointAt(u); if (p.y > c.y + 0.5 && sUp === 0) sUp = u * L; if (u > 0.5 && p.y < c.y + 0.6 && sDown === L) sDown = u * L; }
      const total = (L + N * spacing + 2) / speed;
      let s = 0, hit1 = false, hit2 = false, prevS = 0;
      const tmp = new T.Vector3(), tan = new T.Vector3();
      const place = function (obj, sPos, extra) {
        const u = clamp(sPos / L, 0, 1); curve.getPointAt(u, tmp); curve.getTangentAt(u, tan);
        obj.position.copy(tmp); obj.lookAt(tmp.x + tan.x, tmp.y + tan.y, tmp.z + tan.z);
      };
      v.sfx('rumble', 0.9);
      v.telegraph('circle', c.x, c.z, 7, 0, 0.7);
      const g = dr.group;
      v.add(g, total, function (o, k, dt, t) {
        prevS = s; s = Math.min(L + N * spacing + 1, s + speed * dt * (0.8 + 0.4 * Math.sin(Math.PI * clamp(s / L, 0, 1))));
        place(dr.head, s);
        dr.segs.forEach(function (sg, i) { place(sg, s - (i + 1) * spacing); sg.rotation.z += Math.sin(t * 4 + i * 0.6) * 0.02; });
        // kepala di bawah tanah/air = disembunyikan oleh terrain; kurangi render bila terlalu dalam
        const hp = dr.head.position;
        v.emitN(2, function () { v.emit({ x: hp.x + rand(-1, 1), y: hp.y + rand(-1, 1), z: hp.z + rand(-1, 1), vx: rand(-2, 2), vy: rand(-3, 1), vz: rand(-2, 2), life: 0.7, s0: 0.25, s1: 0.1, c0: 0xcff5ff, tex: Math.random() < 0.5 ? 'drop' : 'bubble', g: 10, add: false, a0: 0.85 }); });
        if (!hit1 && s >= sUp) {      // DAMAGE 1: naik
          hit1 = true; self.splashColumn(c.x, c.y, c.z, 1.6); v.shake(0.35, 0.5); v.flash('#9fe8ff', 0.12, 0.2);
          self.area(c, 7.5, sk.mul * 0.5, sk, el, { knock: 6, slow: null });
        }
        if (!hit2 && s >= sDown) {    // DAMAGE 2: turun
          hit2 = true; const e = P(0, 0, 8.8); self.splashColumn(e.x, e.y, e.z, 2.0); v.shake(0.5, 0.7); v.sfx('boom', 0.8);
          v.debrisBurst(e.x, e.y + 0.5, e.z, 10, 9, 0x6a5a48, 0.35);
          self.area({ x: e.x, y: e.y, z: e.z }, 8.5, sk.mul * 0.85, sk, el, { knock: 8 });
          if (sk.destroy && C.Physics && C.Physics.breakAt) C.Physics.breakAt({ x: e.x, y: e.y, z: e.z }, 8, 7);
        }
      }, function () { dr.mats.forEach(function (m) { m.dispose(); }); });
    },
    splashColumn: function (x, y, z, s) {
      const v = V();
      this.splash(x, y, z, 2.4 * s); this.splash(x, y, z, 1.4 * s);
      v.ringWave(x, z, 0.5, 8 * s, 0xa8e8ff, 0.8, { opacity: 0.85 }); v.ringWave(x, z, 0.3, 5 * s, 0xffffff, 0.55, { opacity: 0.6 });
      const col = new T.Mesh(new T.CylinderGeometry(1.2 * s, 2.2 * s, 6 * s, 18, 1, true), v.mat(0xbfeeff, 0.65, 'water', true));
      col.position.set(x, y + 2.5 * s, z);
      v.add(col, 0.6, function (o, k) { o.scale.set(1 + k * 1.2, 0.4 + k * 1.2, 1 + k * 1.2); o.material.opacity = 0.65 * (1 - k); o.material.map.offset.y -= 0.03; });
      v.burst(x, y + 1, z, { n: 22, speed: 9 * s, life: 1.1, s0: 0.3, s1: 0.1, c0: 0xdff8ff, tex: 'drop', g: 13, add: false, a0: 0.9, elevMin: 0.6, elevMax: 1.6 });
    },

    /* =====================================================
       EARTH
       ===================================================== */
    earthCrack: function (el, sk) {
      const v = V(), self = this, pp = C.Player.pos, R = sk.radius, h0 = C.Player.heading;
      const cx = pp.x, cz = pp.z;
      v.sfx('rumble', 0.9); v.shake(0.4, 0.75);
      v.stamp(cx, cz, 2.6, 'crack', 0xffffff, 5, 0.95, rand(0, TAU));
      const rays = 9;
      for (let i = 0; i < rays; i++) {
        const a = h0 + (i / rays) * TAU + rand(-0.2, 0.2), len = R * rand(1.05, 1.5), wd = rand(1.4, 2.3);
        this.after(i * 0.03, function () {
          const rot = a, d = v.decal(cx, cz, wd, len, rot, 'crack', 0xffffff, 0.95, { seg: 12, anchorStart: true, lift: 0.2 });
          d.scale.set(1, 1, 0.05);
          v.add(d, 5, function (o, k, dt, t) { const g = Math.min(1, t / 0.28); o.scale.z = 0.05 + 0.95 * (1 - Math.pow(1 - g, 3)); o.material.opacity = 0.95 * (k > 0.7 ? (1 - k) / 0.3 : 1); });
          const ex = cx + Math.sin(a) * len * 0.85, ez = cz + Math.cos(a) * len * 0.85;
          v.debrisBurst(ex, gh(ex, ez) + 0.3, ez, 3, 7, 0x7a6a54, 0.32);
          v.burst(ex, gh(ex, ez) + 0.2, ez, { n: 3, speed: 2.5, life: 1.3, s0: 0.8, s1: 2.0, c0: 0xa89677, tex: 'smoke', add: false, a0: 0.4, g: -0.4 });
        });
      }
      v.ringWave(cx, cz, 0.5, R * 1.2, 0xd2b078, 0.55, { opacity: 0.8, additive: false });
      v.burst(cx, gh(cx, cz) + 0.4, cz, { n: 14, speed: 6, life: 1.6, s0: 1.0, s1: 3.0, c0: 0xa89677, tex: 'smoke', add: false, a0: 0.5, g: -0.6, elevMin: 0.1, elevMax: 0.6 });
      v.debrisBurst(cx, gh(cx, cz) + 0.5, cz, 14, 10, 0x7a6a54, 0.38);
      this.after(sk.delay || 0.2, function () {
        self.area({ x: cx, z: cz }, R, sk.mul, sk, el, { knock: 3 });
        v.shake(0.3, 0.5);
      });
    },

    earthShield: function (el, sk) {
      const v = V(), P = C.Player, G = v.G;
      if (this.shield) this.dropShield(true);
      const root = new T.Group(); root.name = 'EarthShield';
      const m1 = v.lit(0xffffff, v.rockTex(0xa38660), { roughness: 1, flatShading: true }), m2 = v.lit(0xffffff, v.rockTex(0x6b5a44), { roughness: 1, flatShading: true });
      const glow = v.mat(0xffb347, 0.7, 'crack', true);
      const slabs = [];
      const ring = (n, r, h, w, mat, y0, yaw0, layer) => {
        for (let i = 0; i < n; i++) {
          const a = yaw0 + i / n * TAU, pv = new T.Group();
          pv.position.set(Math.sin(a) * r, y0, Math.cos(a) * r); pv.rotation.y = a;
          const rock = new T.Mesh(G.dodeca, mat); rock.scale.set(w, h, 0.32); rock.position.y = h * 0.8; rock.rotation.z = rand(-0.2, 0.2); pv.add(rock);
          const cap = new T.Mesh(G.dodeca, m2); cap.scale.set(w * 0.6, 0.35, 0.3); cap.position.set(rand(-0.1, 0.1), h * 1.7, 0.05); pv.add(cap);
          const lt = new T.Mesh(G.plane, glow); lt.scale.set(w * 1.6, h * 1.4, 1); lt.position.set(0, h * 0.8, 0.34); pv.add(lt);
          pv.scale.set(0.001, 0.001, 0.001); root.add(pv); slabs.push({ pv: pv, base: y0, delay: i * 0.045 + layer * 0.2, bob: rand(0, 6) });
        }
      };
      ring(7, 1.15, 0.8, 0.45, m1, 0.0, 0, 0);
      ring(9, 1.65, 1.0, 0.5, m2, 0.0, 0.3, 1);
      P.model.add(root);
      this.shield = { root: root, slabs: slabs, t: 0, life: sk.t || 8, mats: [m1, m2, glow], state: 'in' };
      v.sfx('rumble', 0.6);
      const p = P.pos;
      v.burst(p.x, p.y + 0.3, p.z, { n: 12, speed: 4, life: 1.0, s0: 0.8, s1: 1.8, c0: 0xa89677, tex: 'smoke', add: false, a0: 0.45, g: -0.3, elevMin: 0.1, elevMax: 0.5 });
      v.debrisBurst(p.x, p.y + 0.3, p.z, 8, 6, 0x7a6a54, 0.3);
      v.ringWave(p.x, p.z, 0.4, 3.2, 0xd2b078, 0.5, { opacity: 0.7, additive: false });
    },
    dropShield: function (instant) {
      const s = this.shield; if (!s) return;
      if (instant) { this.freeShield(s); this.shield = null; return; }
      s.state = 'out'; s.t = 0;
    },
    freeShield: function (s) {
      if (s.root.parent) s.root.parent.remove(s.root);
      s.root.traverse(function (n) { if (n.material && !n.material.userData.shared) { /* dibuang lewat mats */ } });
      s.mats.forEach(function (m) { m.dispose(); });
    },
    updateShield: function (dt) {
      const s = this.shield; if (!s) return;
      s.t += dt;
      if (s.state === 'in' || s.state === 'on') {
        const t = s.t, p = C.Player.pos;
        s.slabs.forEach(function (sl) {
          const k = clamp((t - sl.delay) / 0.45, 0, 1), e = 1 - Math.pow(1 - k, 3);
          sl.pv.scale.setScalar(Math.max(0.001, e)); sl.pv.position.y = sl.base - 1.2 * (1 - e) + Math.sin(t * 2 + sl.bob) * 0.04 * e;
        });
        if (t > 1.0) s.state = 'on';
        if (t >= s.life - 0.6) { s.state = 'out'; s.t = 0; }
        if (Math.random() < dt * 4) V().emit({ x: p.x + rand(-1.5, 1.5), y: p.y + rand(0.2, 1.8), z: p.z + rand(-1.5, 1.5), vy: 0.3, life: 0.8, s0: 0.1, s1: 0.02, c0: 0xffc060, tex: 'ember' });
      } else {   // 'out': batu tenggelam ke tanah lalu hilang
        const k = clamp(s.t / 0.55, 0, 1);
        s.slabs.forEach(function (sl, i) {
          const kk = clamp((s.t - i * 0.02) / 0.45, 0, 1);
          sl.pv.position.y = sl.base - 1.4 * kk; sl.pv.scale.setScalar(Math.max(0.001, 1 - kk * kk));
        });
        if (k >= 1) {
          const p = C.Player.pos; V().burst(p.x, p.y + 0.3, p.z, { n: 8, speed: 3, life: 0.8, s0: 0.7, s1: 1.4, c0: 0xa89677, tex: 'smoke', add: false, a0: 0.4, g: -0.2 });
          this.freeShield(s); this.shield = null;
        }
      }
    },

    /* --- Living Earth Golem: model detail --- */
    buildGolem: function () {
      const v = V(), G = v.G, g = new T.Group();
      const rock = v.lit(0xffffff, v.rockTex(0x8a7a68), { roughness: 1, flatShading: true }), dark = v.lit(0xffffff, v.rockTex(0x5b4f42), { roughness: 1, flatShading: true });
      const moss = v.lit(0xffffff, v.rockTex(0x5d7a44), { roughness: 1, flatShading: true });
      const glowMat = new T.MeshBasicMaterial({ color: 0xffa23a }), crackMat = v.mat(0xff8a2a, 0.9, 'crack', true);
      const add = (geo, mat, x, y, z, sx, sy, sz, parent) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); (parent || g).add(m); return m; };
      const torso = new T.Group(); torso.position.y = 2.6; g.add(torso);
      add(G.dodeca, rock, 0, 0, 0, 1.15, 1.25, 0.85, torso);
      add(G.dodeca, dark, 0, -0.9, 0, 0.85, 0.5, 0.7, torso);
      add(G.dodeca, moss, 0.2, 0.9, -0.3, 0.7, 0.3, 0.5, torso);
      add(G.plane, crackMat, 0, 0.1, 0.86, 1.6, 1.8, 1, torso);      // retakan bercahaya di dada
      add(G.plane, crackMat, 0, 0.0, -0.86, 1.6, 1.8, 1, torso).rotation.y = Math.PI;
      const core = add(G.ico, glowMat, 0, 0.1, 0.72, 0.26, 0.26, 0.16, torso);
      for (let i = 0; i < 5; i++) add(G.cone6, dark, (i - 2) * 0.42, 0.9 + (i % 2) * 0.15, -0.8, 0.2, 0.7 + (i % 2) * 0.3, 0.2, torso).rotation.x = -0.5;
      const head = new T.Group(); head.position.set(0, 1.55, 0.12); torso.add(head);
      add(G.dodeca, dark, 0, 0, 0, 0.55, 0.5, 0.52, head);
      add(G.box, dark, 0, 0.2, 0.42, 0.6, 0.12, 0.2, head);                       // alis
      const eyes = [add(G.box, glowMat, -0.2, 0.06, 0.5, 0.16, 0.09, 0.08, head), add(G.box, glowMat, 0.2, 0.06, 0.5, 0.16, 0.09, 0.08, head)];
      add(G.box, rock, 0, -0.28, 0.36, 0.4, 0.12, 0.2, head);
      const arms = [], legs = [];
      for (const s of [-1, 1]) {
        add(G.dodeca, rock, s * 1.35, 3.55, 0, 0.8, 0.62, 0.72);               // bahu besar
        add(G.cone6, dark, s * 1.45, 4.1, 0, 0.18, 0.55, 0.18);
        add(G.dodeca, moss, s * 1.3, 3.95, -0.1, 0.4, 0.2, 0.35);
        const arm = new T.Group(); arm.position.set(s * 1.4, 3.35, 0); g.add(arm); arms.push(arm);
        add(G.dodeca, rock, 0, -0.8, 0, 0.45, 0.95, 0.45, arm);
        add(G.dodeca, dark, 0, -1.8, 0.05, 0.62, 0.72, 0.6, arm);            // kepalan batu
        add(G.plane, crackMat, 0, -0.9, 0.46, 0.5, 1.2, 1, arm);
        const leg = new T.Group(); leg.position.set(s * 0.62, 1.85, 0); g.add(leg); legs.push(leg);
        add(G.dodeca, dark, 0, -0.8, 0, 0.5, 0.95, 0.5, leg);
        add(G.box, rock, 0, -1.7, 0.2, 0.7, 0.3, 0.95, leg);
      }
      g.userData.core = core; g.userData.eyes = eyes; g.userData.torso = torso; g.userData.head = head;
      return { group: g, mats: [rock, dark, moss, glowMat, crackMat], parts: { armL: arms[0], armR: arms[1], legL: legs[0], legR: legs[1], torso: torso, head: head, core: core, eyes: eyes } };
    },

    spawnGolem: function (at) {
      const v = V(), S = C.Summons;
      if (S.active) this.disposeGolem(S.active, false);
      const b = this.buildGolem();
      const gl = { group: b.group, mats: b.mats, parts: b.parts, x: at.x, z: at.z, heading: C.Player.heading, phase: 0, life: 26, attackCd: 0.8, moving: false, hitFlash: 0, assembleT: 1.7, idleT: 0, chunks: [] };
      gl.group.scale.setScalar(1.55);
      gl.group.position.set(gl.x, gh(gl.x, gl.z), gl.z);
      gl.group.visible = true; gl.group.traverse(function (n) { if (n.isMesh) n.visible = false; });
      J.Game.scene.add(gl.group);
      // batu melayang berkumpul membentuk tubuh
      const cm = v.lit(0xffffff, v.rockTex(0x8a7a68), { roughness: 1, flatShading: true }); gl.chunkMat = cm;
      for (let i = 0; i < 18; i++) {
        const m = new T.Mesh(v.G.dodeca, cm), a = rand(0, TAU), r = rand(4, 9);
        m.scale.setScalar(rand(0.3, 0.8)); const sx = Math.cos(a) * r, sz = Math.sin(a) * r, sy = rand(2, 8);
        m.position.set(gl.x + sx, gh(gl.x, gl.z) + sy, gl.z + sz); J.Game.scene.add(m);
        gl.chunks.push({ m: m, sx: sx, sy: sy, sz: sz, tx: rand(-1.2, 1.2), ty: rand(0.8, 5), tz: rand(-1.2, 1.2), dl: rand(0, 0.45) });
      }
      const gy = gh(gl.x, gl.z);
      v.stamp(gl.x, gl.z, 5, 'crack', 0xffffff, 6, 0.95, rand(0, TAU));
      v.stamp(gl.x, gl.z, 3, 'crack', 0xffffff, 5, 0.9, rand(0, TAU));
      v.ringWave(gl.x, gl.z, 0.5, 9, 0xd2b078, 0.8, { opacity: 0.8, additive: false });
      v.sfx('rumble', 1); v.shake(0.4, 1.0);
      S.active = gl;
      C.UI.toast('Golem Tanah dipanggil! Ia membantumu menyerang selama 26 detik.', 'good');
      if (C.AudioManager) C.AudioManager.effect('ultimate', 'earth', 'summon');
    },
    golemAssemble: function (gl, dt) {
      const v = V(); gl.assembleT -= dt;
      const k = 1 - gl.assembleT / 1.7, gy = gh(gl.x, gl.z);
      gl.chunks.forEach(function (c) {
        const kk = clamp((k * 1.7 - c.dl) / 1.0, 0, 1), e = kk * kk * (3 - 2 * kk);
        c.m.position.set(gl.x + c.sx + (c.tx - c.sx) * e, gy + c.sy + (c.ty - c.sy) * e, gl.z + c.sz + (c.tz - c.sz) * e);
        c.m.rotation.x += dt * 3; c.m.rotation.y += dt * 2; c.m.scale.setScalar(Math.max(0.001, c.m.scale.x * (kk > 0.9 ? 0.9 : 1)));
      });
      if (k > 0.55 && !gl.shown) { gl.shown = true; gl.group.traverse(function (n) { if (n.isMesh) n.visible = true; }); }
      const rise = clamp((k - 0.55) / 0.45, 0, 1); gl.group.scale.setScalar(1.55 * Math.max(0.05, rise));
      if (Math.random() < 0.5) v.emit({ x: gl.x + rand(-2, 2), y: gy + 0.3, z: gl.z + rand(-2, 2), vy: 1.5, life: 1, s0: 0.8, s1: 2, c0: 0xa89677, tex: 'smoke', add: false, a0: 0.35 });
      if (gl.assembleT <= 0) {
        gl.chunks.forEach(function (c) { J.Game.scene.remove(c.m); }); gl.chunks.length = 0; gl.chunkMat.dispose(); gl.chunkMat = null;
        gl.group.scale.setScalar(1.55); gl.group.traverse(function (n) { if (n.isMesh) n.visible = true; });
        v.burst(gl.x, gy + 1, gl.z, { n: 16, speed: 6, life: 1, s0: 1, s1: 2.4, c0: 0xa89677, tex: 'smoke', add: false, a0: 0.5, g: -0.3 }); v.shake(0.3, 0.5); v.sfx('boom', 0.6);
      }
    },
    golemIdle: function (gl, dt) {
      gl.idleT += dt; const p = gl.parts, t = gl.idleT;
      p.torso.scale.y = 1 + Math.sin(t * 2) * 0.015; p.torso.position.y = 2.6 + (gl.moving ? Math.abs(Math.sin(gl.phase)) * 0.12 : Math.sin(t * 2) * 0.03);
      p.head.rotation.y = Math.sin(t * 0.9) * 0.2;
      const pulse = 0.75 + 0.25 * Math.sin(t * 4); p.core.scale.setScalar(0.26 * (0.8 + pulse * 0.4));
      p.eyes.forEach(function (e) { e.scale.y = 0.09 * (0.8 + pulse * 0.4); });
      if (Math.random() < dt * 3) V().emit({ x: gl.x + rand(-0.8, 0.8), y: gh(gl.x, gl.z) + rand(1, 5), z: gl.z + rand(-0.8, 0.8), vy: 0.5, life: 0.7, s0: 0.12, s1: 0.02, c0: 0xffb347, tex: 'ember' });
    },
    golemSlam: function (pos) {
      const v = V(); v.ringWave(pos.x, pos.z, 0.4, 4, 0xd2b078, 0.45, { opacity: 0.8, additive: false });
      v.debrisBurst(pos.x, pos.y + 0.4, pos.z, 6, 8, 0x7a6a54, 0.35); v.shake(0.14, 0.25); v.sfx('crack', 0.5);
      v.stamp(pos.x, pos.z, 1.8, 'crack', 0xffffff, 3, 0.8, rand(0, TAU));
      v.burst(pos.x, pos.y + 0.3, pos.z, { n: 5, speed: 3, life: 1, s0: 0.7, s1: 1.8, c0: 0xa89677, tex: 'smoke', add: false, a0: 0.4, g: -0.3 });
    },
    disposeGolem: function (gl, crumble) {
      const v = V();
      if (crumble) {
        const y = gh(gl.x, gl.z);
        v.burst(gl.x, y + 2, gl.z, { n: 18, speed: 5, life: 1.2, s0: 1, s1: 2.6, c0: 0xa89677, tex: 'smoke', add: false, a0: 0.5, g: -0.2 });
        v.debrisBurst(gl.x, y + 2.5, gl.z, 14, 8, 0x7a6a54, 0.5); v.sfx('crack', 0.7);
      }
      if (gl.chunks) gl.chunks.forEach(function (c) { J.Game.scene.remove(c.m); });
      if (gl.chunkMat) gl.chunkMat.dispose();
      J.Game.scene.remove(gl.group); v.disposeTree(gl.group);
      gl.mats.forEach(function (m) { if (m && m.dispose) m.dispose(); });
    },
    earthUlt: function (c, sk, el) {
      const v = V(), self = this;
      v.telegraph('circle', c.x, c.z, sk.radius, 0, 1.0);
      v.sfx('rumble', 1);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + rand(-0.2, 0.2); this.after(i * 0.05, function () { const d = v.decal(c.x, c.z, 2, 9, a, 'crack', 0xffffff, 0.95, { seg: 12, anchorStart: true }); v.add(d, 6, function (o, k, dt, t) { o.scale.z = Math.min(1, t / 0.4); o.material.opacity = 0.95 * (k > 0.75 ? (1 - k) / 0.25 : 1); }); }); }
      this.after(1.0, function () {
        v.debrisBurst(c.x, c.y + 0.5, c.z, 20, 12, 0x7a6a54, 0.45);
        self.area(c, sk.radius, sk.mul, sk, el, { knock: 4 });
        self.spawnGolem(c);
        if (sk.destroy && C.Physics && C.Physics.breakAt) C.Physics.breakAt(c, sk.radius, 9);
      });
    },

    /* =====================================================
       WIND
       ===================================================== */
    dashDir: function (aim) {
      const I = J.Input, st = J.Game.camState;
      if (I.moveMag > 0.15) {                       // arah joystick, relatif terhadap kamera
        const yaw = st.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
        let x = fx * I.move.y + rx * I.move.x, z = fz * I.move.y + rz * I.move.x; const l = Math.hypot(x, z) || 1;
        return new T.Vector3(x / l, 0, z / l);
      }
      if (aim && aim.target) return aim.dir.clone();
      return new T.Vector3(Math.sin(C.Player.heading), 0, Math.cos(C.Player.heading));
    },
    dashStart: function (el, d) {
      if (el.id.indexOf('fusion_') === 0 && J.Fusion) return J.Fusion.dashStart(el, d);
      const v = V(), P = C.Player, self = this, id = el.id;
      d.last = { x: P.pos.x, y: P.pos.y + 1, z: P.pos.z }; d.fxT = 0;
      if (id === 'wind') {
        v.sfx('whoosh', 0.7);
        const vort = new T.Group(); vort.rotation.y = Math.atan2(d.dir.x, d.dir.z);
        for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.CylinderGeometry(0.5 + i * 0.35, 0.15 + i * 0.1, 3.2, 14, 1, true), v.mat(0xcfffee, 0.55 - i * 0.12, 'wind', true)); m.rotation.x = Math.PI / 2; m.position.z = -1.0; vort.add(m); }
        vort.position.set(P.pos.x, P.pos.y + 1, P.pos.z);
        d.vort = v.add(vort, (d.t || 0.25) + 0.3, function (o, k, dt) { o.position.set(P.pos.x, P.pos.y + 1, P.pos.z); o.children.forEach(function (m, i) { m.rotation.y += dt * (14 + i * 5); m.material.opacity = (0.55 - i * 0.12) * (1 - k * k); }); });
        v.burst(P.pos.x, P.pos.y + 0.3, P.pos.z, { n: 8, speed: 4, life: 0.6, s0: 0.8, s1: 1.8, c0: 0xc9b999, tex: 'smoke', add: false, a0: 0.4, g: -0.2, elevMax: 0.4 });
      } else {
        v.sfx('zap', 0.7); v.flash('#d8e4ff', 0.12, 0.1);
        v.burst(P.pos.x, P.pos.y + 1, P.pos.z, { n: 10, speed: 6, life: 0.3, s0: 0.5, s1: 0.05, c0: 0xfff6a0, tex: 'spark', g: 0 });
      }
    },
    dashTick: function (el, d, dt) {
      if (el.id.indexOf('fusion_') === 0 && J.Fusion) return J.Fusion.dashTick(el, d, dt);
      const v = V(), P = C.Player, id = el.id;
      d.fxT -= dt; if (d.fxT > 0) return; d.fxT = id === 'lightning' ? 0.035 : 0.03;
      const x = P.pos.x, y = P.pos.y + 1, z = P.pos.z;
      if (id === 'wind') {
        const yaw = Math.atan2(d.dir.x, d.dir.z);
        for (let i = 0; i < 3; i++) v.emit({ x: x + rand(-0.7, 0.7) - d.dir.x * rand(0, 1.5), y: y + rand(-0.8, 0.9), z: z + rand(-0.7, 0.7) - d.dir.z * rand(0, 1.5), vx: -d.dir.x * 6, vz: -d.dir.z * 6, life: 0.28, s0: 1.4, s1: 0.2, c0: 0xdfffee, tex: 'streak', a0: 0.8, rot: -yaw + Math.PI / 2 });
        v.emit({ x: x, y: P.pos.y + 0.2, z: z, vx: rand(-1, 1), vy: 0.6, vz: rand(-1, 1), life: 0.7, s0: 0.5, s1: 1.5, c0: 0xc9b999, tex: 'smoke', add: false, a0: 0.4 });
      } else {
        const a = new T.Vector3(d.last.x, d.last.y, d.last.z), b = new T.Vector3(x, y, z);
        if (a.distanceTo(b) > 0.4) v.bolt(a, b, { color: 0xfff08a, width: 0.09, segs: 4, jit: 0.45, branches: 1, life: 0.28 });
        v.emit({ x: x, y: y, z: z, vx: rand(-3, 3), vy: rand(-1, 3), vz: rand(-3, 3), life: 0.25, s0: 0.35, s1: 0.04, c0: 0xfff6a0, tex: 'spark' });
        d.last = { x: x, y: y, z: z };
      }
    },
    dashEnd: function (el, d) {
      if (el.id.indexOf('fusion_') === 0 && J.Fusion) return J.Fusion.dashEnd(el, d);
      const v = V(), P = C.Player;
      if (el.id === 'lightning') { v.burst(P.pos.x, P.pos.y + 1, P.pos.z, { n: 12, speed: 6, life: 0.35, s0: 0.45, s1: 0.04, c0: 0xfff6a0, tex: 'spark', g: 0 }); v.flash('#e0eaff', 0.15, 0.12); v.sfx('thunder', 0.35); v.ringWave(P.pos.x, P.pos.z, 0.3, 2.2, 0xfff08a, 0.3, { opacity: 0.8 }); }
      else v.ringWave(P.pos.x, P.pos.z, 0.3, 2.4, 0xdfffee, 0.35, { opacity: 0.6 });
    },

    windUlt: function (c, sk, el) {
      const v = V(), self = this, LIFE = 10, group = new T.Group(); group.position.set(c.x, c.y, c.z);
      const wtex = v.tex('wind').clone(); wtex.needsUpdate = true; wtex.wrapS = wtex.wrapT = T.RepeatWrapping;
      const layers = [], NL = 8, mats = [];
      for (let i = 0; i < NL; i++) {
        const h = 2.4, rb = 0.5 + i * 0.5, rt = 0.5 + (i + 1) * 0.5 + 0.2;
        const m = new T.MeshBasicMaterial({ color: i % 2 ? 0xbfffe5 : 0x8fe3b8, transparent: true, opacity: 0.4 - i * 0.02, depthWrite: false, side: T.DoubleSide, map: wtex.clone(), blending: T.AdditiveBlending }); m.map.needsUpdate = true; m.map.repeat.set(3, 1); mats.push(m);
        const mesh = new T.Mesh(new T.CylinderGeometry(rt, rb, h, 22, 1, true), m); mesh.position.y = i * 2.2 + h / 2; mesh.userData.spd = (6 - i * 0.4) * (i % 2 ? -1 : 1); group.add(mesh); layers.push(mesh);
      }
      const coreM = new T.MeshBasicMaterial({ color: 0x4a5a52, transparent: true, opacity: 0.35, depthWrite: false, map: v.tex('cloud') }); mats.push(coreM);
      const core = new T.Mesh(new T.CylinderGeometry(3.2, 0.5, 17, 16, 1, true), coreM); core.position.y = 8.5; group.add(core);
      const orb = [];
      const spr = function (tex, col, s, add) { const m = new T.SpriteMaterial({ map: v.tex(tex), color: col, transparent: true, depthWrite: false, opacity: 0.9, blending: add ? T.AdditiveBlending : T.NormalBlending }); mats.push(m); const sp = new T.Sprite(m); sp.scale.setScalar(s); group.add(sp); return sp; };
      for (let i = 0; i < 16; i++) orb.push({ s: spr('leaf', i % 2 ? 0x6fb04a : 0x8a9a3a, 0.7, false), a: rand(0, TAU), h: rand(0.5, 15), sp: rand(2, 5), rf: rand(0.8, 1.15) });
      for (let i = 0; i < 12; i++) orb.push({ s: spr('smoke', 0xc9b999, 1.6, false), a: rand(0, TAU), h: rand(0.3, 6), sp: rand(2, 4), rf: rand(0.7, 1.2) });
      v.telegraph('circle', c.x, c.z, 5.5, 0, 0.8);
      v.sfx('whoosh', 0.9); v.shake(0.15, 0.4);
      let dustT = 0;
      v.add(group, LIFE, function (o, k, dt, t) {
        const grow = clamp(t / 0.7, 0, 1), fade = clamp((LIFE - t) / 0.9, 0, 1), sc = grow * (0.4 + 0.6 * fade) + 0.0001;
        o.scale.set(Math.max(0.05, sc), Math.max(0.05, grow * (0.6 + 0.4 * fade)), Math.max(0.05, sc));
        layers.forEach(function (m) { m.rotation.y += dt * m.userData.spd; m.material.map.offset.y -= dt * 0.8; m.material.opacity = Math.min(m.material.opacity, 0.42) * 1; });
        core.rotation.y += dt * 3;
        orb.forEach(function (b) { b.a += dt * b.sp; const r = (0.6 + b.h * 0.3) * b.rf; b.s.position.set(Math.cos(b.a) * r, b.h, Math.sin(b.a) * r); b.s.material.rotation += dt * 3; b.h += Math.sin(t * 2 + b.a) * dt * 0.8; if (b.h > 15.5) b.h = 0.5; });
        dustT -= dt; if (dustT <= 0) { dustT = 0.12; const a = rand(0, TAU), r = rand(2, 5); v.emit({ x: c.x + Math.cos(a) * r, y: c.y + 0.4, z: c.z + Math.sin(a) * r, vx: -Math.sin(a) * 6, vz: Math.cos(a) * 6, vy: 2, life: 1.0, s0: 0.6, s1: 1.5, c0: 0xc9b999, tex: 'smoke', add: false, a0: 0.35 }); }
        if (Math.random() < dt * 0.8) v.sfx('whoosh', 0.2);
      }, function () { mats.forEach(function (m) { if (m.map && m.map.dispose) m.map.dispose(); }); wtex.dispose(); });
      // data kontrol dibaca Combat.update (tarikan + knockback)
      const ctl = new T.Object3D();
      C.Combat.tornado = { group: ctl, center: { x: c.x, y: c.y, z: c.z }, time: LIFE, hitCd: 0, sk: sk, el: el };
      C.UI.toast('Tornado aktif selama 10 detik: menarik lalu melempar musuh!', 'good');
      if (sk.destroy && C.Physics && C.Physics.breakAt) this.after(0.4, function () { C.Physics.breakAt(c, sk.radius, 7); });
    },

    /* =====================================================
       LIGHTNING
       ===================================================== */
    bentBolt: function (top, bot, o) {
      const v = V(), mid = new T.Vector3().lerpVectors(top, bot, rand(0.35, 0.6));
      const lat = new T.Vector3(rand(-1, 1), 0, rand(-1, 1)).normalize().multiplyScalar(top.distanceTo(bot) * rand(0.08, 0.17));
      mid.add(lat);
      v.bolt(top, mid, Object.assign({}, o, { branches: 1 }));
      v.bolt(mid, bot, Object.assign({}, o, { branches: o.branches == null ? 3 : o.branches }));
    },
    strikeAt: function (x, z, o) {
      o = o || {};
      const v = V(), y = gh(x, z), top = new T.Vector3(x + rand(-4, 4), y + (o.h || 32), z + rand(-4, 4)), bot = new T.Vector3(x, y + 0.2, z);
      this.bentBolt(top, bot, { color: o.color || 0xbcd4ff, width: o.width || 0.2, segs: 12, jit: 1.1, branches: o.branches == null ? 3 : o.branches, life: o.life || 0.4 });
      v.stamp(x, z, o.scorch || 1.4, 'scorch', 0xffffff, 4, 0.7);
      v.burst(x, y + 0.4, z, { n: o.big ? 22 : 8, speed: o.big ? 10 : 6, life: 0.4, s0: 0.5, s1: 0.04, c0: 0xfff6a0, tex: 'spark', g: 3 });
      v.ringWave(x, z, 0.3, o.big ? 9 : 2.8, 0xcfe0ff, 0.35, { opacity: 0.8 });
      v.sfx('thunder', o.big ? 1 : 0.5);
    },
    lightningStrike: function (c, sk, el) {
      const v = V(), self = this;
      v.telegraph('circle', c.x, c.z, sk.radius, 0, sk.delay || 0.45);
      v.sfx('zap', 0.5);
      this.after(sk.delay || 0.45, function () {
        self.strikeAt(c.x, c.z, { width: 0.3, branches: 5, scorch: 2.2 });
        v.flash('#cfe0ff', 0.26, 0.2); v.shake(0.22, 0.3);
        const hit = self.area(c, sk.radius, sk.mul, sk, el, null);
        // sambaran melompat ke dua musuh terdekat (rantai petir)
        let nb = []; self.enemies(function (m) { if (hit.indexOf(m) < 0) { const d = Math.hypot(m.pos.x - c.x, m.pos.z - c.z); if (d < 11) nb.push({ m: m, d: d }); } });
        nb.sort(function (a, b) { return a.d - b.d; }); nb.slice(0, 2).forEach(function (n, i) {
          const a = new T.Vector3(c.x, c.y + 1.2, c.z), b = new T.Vector3(n.m.pos.x, n.m.pos.y + 1.2, n.m.pos.z);
          v.bolt(a, b, { color: 0xbcd4ff, width: 0.12, segs: 8, jit: 0.8, branches: 2, life: 0.3 });
          C.Monsters.hurt(n.m, C.Combat.dmg(sk.mul * 0.5), el.id, { stun: 0.4 }, c);
          v.burst(n.m.pos.x, n.m.pos.y + 1, n.m.pos.z, { n: 6, speed: 4, life: 0.3, s0: 0.35, s1: 0.04, c0: 0xfff6a0, tex: 'spark', g: 0 });
        });
      });
    },
    thunderstorm: function (c, sk, el) {
      const v = V(), self = this, DUR = 6, itv = 0.17;
      v.telegraph('circle', c.x, c.z, sk.radius, 0, 0.8);
      // awan badai gelap di atas area
      const cg = new T.Group(), cm = []; cg.position.set(c.x, c.y + 28, c.z);
      for (let i = 0; i < 9; i++) { const m = new T.SpriteMaterial({ map: v.tex('cloud'), color: 0x3a4660, transparent: true, opacity: 0, depthWrite: false }); cm.push(m); const sp = new T.Sprite(m); const a = rand(0, TAU), r = rand(0, sk.radius * 0.9); sp.position.set(Math.cos(a) * r, rand(-1, 2), Math.sin(a) * r); sp.scale.setScalar(rand(11, 17)); cg.add(sp); }
      v.add(cg, DUR + 1.8, function (o, k, dt, t) { const f = clamp(t / 0.8, 0, 1) * clamp((DUR + 1.8 - t) / 0.8, 0, 1); cm.forEach(function (m, i) { m.opacity = 0.6 * f; }); o.rotation.y += dt * 0.15; }, function () { cm.forEach(function (m) { m.dispose(); }); });
      v.sfx('thunder', 0.7);
      let t = 0.5, acc = 0, n = 0;
      const dmgSk = Object.assign({}, sk, { stun: 0.12 });
      this.job(function (dt) {
        t += dt; if (t < 0.5) return false;
        acc += dt;
        while (acc >= itv && t < DUR + 0.5) {
          acc -= itv; n++;
          const a = rand(0, TAU), r = Math.sqrt(Math.random()) * sk.radius, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
          self.strikeAt(x, z, { branches: 2, width: 0.14, life: 0.3, scorch: 0.9 });
          self.area({ x: x, z: z }, 2.6, sk.mul * 0.2, null, el, { stun: 0.12 });
          if (n % 4 === 0) { v.flash('#bcd0ff', 0.1, 0.1); v.shake(0.08, 0.15); }
        }
        if (t >= DUR + 0.5) {      // sambaran besar penutup
          const y = gh(c.x, c.z), top = new T.Vector3(c.x, y + 45, c.z), bot = new T.Vector3(c.x, y + 0.2, c.z);
          self.bentBolt(top, bot, { color: 0xdfe8ff, width: 0.7, segs: 14, jit: 2.2, branches: 8, life: 0.8 });
          self.strikeAt(c.x, c.z, { big: true, width: 0.5, branches: 4, scorch: 4 });
          v.flash('#e8f0ff', 0.32, 0.4); v.shake(0.6, 0.8); v.sfx('boom', 0.8);
          v.stamp(c.x, c.z, 5.5, 'scorch', 0xffffff, 7, 0.75);
          self.area(c, sk.radius * 1.25, sk.mul * 1.5, sk, el, { stun: 0.8 });
          if (sk.destroy && C.Physics && C.Physics.breakAt) C.Physics.breakAt(c, sk.radius, 7);
          return true;
        }
        return false;
      });
    },

    /* =====================================================
       ICE
       ===================================================== */
    crystal: function (x, z, h, w, life, delay) {
      const v = V(), y = gh(x, z);
      const im = v.lit(0xffffff, v.tex('ice'), { roughness: 0.15, metalness: 0.1, emissive: 0x2a7fb0, emissiveIntensity: 0.6, transparent: true, opacity: 0.92 });
      const g = new T.Group(); g.position.set(x, y, z); g.rotation.set(rand(-0.25, 0.25), rand(0, TAU), rand(-0.25, 0.25));
      const body = new T.Mesh(new T.CylinderGeometry(w * 0.5, w, h * 0.7, 6), im); body.position.y = h * 0.35; g.add(body);
      const tip = new T.Mesh(new T.ConeGeometry(w * 0.5, h * 0.35, 6), im); tip.position.y = h * 0.87; g.add(tip);
      const side = new T.Mesh(new T.ConeGeometry(w * 0.4, h * 0.5, 5), im); side.position.set(w * 0.8, h * 0.18, 0); side.rotation.z = -0.6; g.add(side);
      g.scale.setScalar(0.001);
      v.add(g, life + delay, function (o, k, dt, t) {
        const a = clamp((t - delay) / 0.3, 0, 1), b = clamp((life + delay - t) / 0.35, 0, 1), e = (1 - Math.pow(1 - a, 3)) * b;
        o.scale.setScalar(Math.max(0.001, e));
      }, function () { im.dispose(); v.burst(x, y + h * 0.4, z, { n: 6, speed: 4, life: 0.6, s0: 0.25, s1: 0.03, c0: 0xdff8ff, tex: 'shard', g: 9, spin: 5 }); });
    },
    shell: function (m, dur, kind) {
      if (m.iceShell) { m.freezeT = Math.max(m.freezeT || 0, dur); return; }
      const v = V(), sc = m.group.scale.x || 1;
      const mat = v.lit(0xcdeeff, v.tex('ice'), { roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.62, emissive: 0x2a7fb0, emissiveIntensity: 0.5, flatShading: true });
      const g = new T.Group(), r = Math.max(0.9, m.radius * 1.05) / sc;
      const h = Math.max(1.6, (m.def.labelY || 2) - 0.2) / sc;
      const blk = new T.Mesh(v.G.ico, mat); blk.scale.set(r * 1.25, h * 0.62, r * 1.25); blk.position.y = h * 0.5; g.add(blk);
      for (let i = 0; i < 5; i++) { const sp = new T.Mesh(v.G.cone6, mat); const a = i / 5 * TAU; sp.scale.set(r * 0.28, h * 0.45, r * 0.28); sp.position.set(Math.cos(a) * r * 0.9, h * 0.25, Math.sin(a) * r * 0.9); sp.rotation.z = -Math.cos(a) * 0.5; sp.rotation.x = Math.sin(a) * 0.5; g.add(sp); }
      g.scale.setScalar(0.1); m.group.add(g); m.iceShell = { g: g, mat: mat, t: 0 }; m.freezeT = dur;
      v.burst(m.pos.x, m.pos.y + 1, m.pos.z, { n: 10, speed: 5, life: 0.6, s0: 0.3, s1: 0.04, c0: 0xdff8ff, tex: 'shard', g: 8 }); v.sfx('crack', 0.4);
    },
    unshell: function (m, shatter) {
      const s = m.iceShell; if (!s) return;
      m.group.remove(s.g); V().disposeTree(s.g); s.mat.dispose(); m.iceShell = null;
      if (shatter) { const v = V(); v.burst(m.pos.x, m.pos.y + 1.2, m.pos.z, { n: 18, speed: 7, life: 0.9, s0: 0.35, s1: 0.04, c0: 0xdff8ff, tex: 'shard', g: 10, spin: 6 }); v.burst(m.pos.x, m.pos.y + 1, m.pos.z, { n: 6, speed: 3, life: 0.6, s0: 0.6, s1: 0.1, c0: 0xbfeaff, tex: 'glow', g: 0 }); v.sfx('crack', 0.6); }
    },
    updateShell: function (m, dt) {
      const s = m.iceShell; if (!s) return; s.t += dt; s.g.scale.setScalar(Math.min(1, 0.1 + s.t * 5));
    },

    iceFreeze: function (el, sk) {
      const v = V(), self = this, p = C.Player.pos, R = sk.radius;
      v.sfx('crack', 0.8); v.flash('#bfe8ff', 0.1, 0.15);
      v.ringWave(p.x, p.z, 0.4, R * 1.2, 0xbfefff, 0.6, { opacity: 0.9 });
      v.stamp(p.x, p.z, R * 0.9, 'frost', 0xffffff, 3.5, 0.8);
      const n = 11;
      for (let i = 0; i < n; i++) { const a = i / n * TAU + rand(-.1, .1), r = R * rand(0.55, 1.0); self.crystal(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, rand(1.8, 3.4), rand(0.3, 0.55), 2.4, i * 0.02); }
      v.burst(p.x, p.y + 0.5, p.z, { n: 18, speed: 6, life: 1.0, s0: 0.3, s1: 0.04, c0: 0xdff8ff, tex: 'shard', g: 5 });
      v.burst(p.x, p.y + 0.4, p.z, { n: 8, speed: 3, life: 1.4, s0: 0.9, s1: 2.2, c0: 0xcfeaff, tex: 'smoke', add: false, a0: 0.35, g: -0.2, elevMax: 0.4 });
      this.after(sk.delay || 0.2, function () { self.area({ x: p.x, z: p.z }, R, sk.mul, sk, el, { freeze: sk.stun, stun: 0 }); });
    },
    iceStorm: function (c, sk, el) {
      const v = V(), self = this, R = sk.radius, DUR = 5.2;
      v.flash('#cfeaff', 0.14, 0.3); v.sfx('whoosh', 0.8); v.shake(0.25, 0.5);
      v.ringWave(c.x, c.z, 0.5, R * 1.1, 0xbfefff, 0.9, { opacity: 0.9 }); v.ringWave(c.x, c.z, 0.5, R * 0.7, 0xffffff, 0.6, { opacity: 0.6 });
      v.stamp(c.x, c.z, R, 'frost', 0xffffff, DUR, 0.85);
      v.telegraph('circle', c.x, c.z, R, 0, 0.45);
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + rand(-.15, .15), r = R * rand(0.5, 1.0); this.crystal(c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, rand(2.5, 5.5), rand(0.45, 0.85), DUR - 0.5, i * 0.06); }
      // kabut dingin rendah
      const fm = [], fg = new T.Group(); fg.position.set(c.x, c.y + 1.2, c.z);
      for (let i = 0; i < 10; i++) { const m = new T.SpriteMaterial({ map: v.tex('cloud'), color: 0xcfeaff, transparent: true, opacity: 0, depthWrite: false }); fm.push(m); const sp = new T.Sprite(m); const a = rand(0, TAU), r = rand(0, R * 0.9); sp.position.set(Math.cos(a) * r, rand(0, 1.2), Math.sin(a) * r); sp.scale.setScalar(rand(6, 10)); fg.add(sp); }
      v.add(fg, DUR, function (o, k, dt, t) { const f = clamp(t / 0.6, 0, 1) * clamp((DUR - t) / 0.8, 0, 1); fm.forEach(function (m) { m.opacity = 0.3 * f; }); o.rotation.y += dt * 0.2; }, function () { fm.forEach(function (m) { m.dispose(); }); });
      this.after(sk.delay || 0.45, function () { self.area(c, R, sk.mul, sk, el, { freeze: sk.stun, stun: 0 }); });
      let t = 0, snow = 0, tick = 0.9;
      this.job(function (dt) {
        t += dt; snow -= dt; tick -= dt;
        if (snow <= 0) {
          snow = 0.05;
          v.emitN(3, function () { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R; v.emit({ x: c.x + Math.cos(a) * r, y: c.y + rand(9, 14), z: c.z + Math.sin(a) * r, vx: rand(-3, -1), vy: rand(-6, -3), vz: rand(-1, 1), life: 1.8, s0: rand(0.12, 0.22), s1: 0.1, c0: 0xffffff, tex: Math.random() < 0.7 ? 'ember' : 'shard', add: false, a0: 0.9, spin: 2 }); });
        }
        if (tick <= 0 && t < DUR) {  // hujan pecahan es berkala
          tick = 0.55;
          for (let i = 0; i < 3; i++) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R, x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; v.burst(x, gh(x, z) + 0.4, z, { n: 5, speed: 4, life: 0.5, s0: 0.25, s1: 0.03, c0: 0xdff8ff, tex: 'shard', g: 9, spin: 5 }); }
          self.area(c, R, sk.mul * 0.1, null, el, { slow: { t: 1.5, f: 0.55 } });
        }
        return t >= DUR;
      });
      if (sk.destroy && C.Physics && C.Physics.breakAt) this.after(0.5, function () { C.Physics.breakAt(c, R * 0.5, 6); });
    },

    /* =====================================================
       Entri utama dari Combat.cast
       return true bila skill ditangani sepenuhnya di sini
       ===================================================== */
    cast: function (slot, el, sk, aim) {
      const id = el.id, pp = C.Player.pos;
      if (id.indexOf('fusion_') === 0 && J.Fusion) { const t0 = sk.at === 'self' ? pp.clone() : (aim.target ? aim.target.pos.clone() : pp.clone().addScaledVector(aim.dir, slot === 'ult' ? 7 : 6)); t0.y = gh(t0.x, t0.z); return J.Fusion.cast(slot, el, sk, aim, t0); }
      const tgt = sk.at === 'self' ? pp.clone() : (aim.target ? aim.target.pos.clone() : pp.clone().addScaledVector(aim.dir, slot === 'ult' ? 7 : 5));
      tgt.y = gh(tgt.x, tgt.z);
      if (slot === 'ult') return this.ult(el, sk, tgt, aim.dir);
      if (false) {
        if (id === 'fire') { this.fireUlt(tgt, sk, el); return true; }
        if (id === 'water') { this.waterUlt(tgt, sk, el, aim.dir); return true; }
        if (id === 'earth') { this.earthUlt(tgt, sk, el); return true; }
        if (id === 'wind') { this.windUlt(tgt, sk, el); return true; }
        if (id === 'lightning') { this.thunderstorm(tgt, sk, el); return true; }
        if (id === 'ice') { this.iceStorm(tgt, sk, el); return true; }
        return false;
      }
      if (id === 'earth' && slot === 's1') { this.earthCrack(el, sk); return true; }
      if (id === 'earth' && slot === 's2') { this.earthShield(el, sk); C.Combat.buff = { t: sk.t, defMul: sk.defMul }; C.UI.toast('Perisai Batu aktif: pertahanan naik ' + Math.round((sk.defMul - 1) * 100) + '% selama ' + sk.t + ' detik', 'good'); return true; }
      if (id === 'lightning' && slot === 's2') { this.lightningStrike(tgt, sk, el); return true; }
      if (id === 'ice' && slot === 's2') { this.iceFreeze(el, sk); return true; }
      return false;
    },

    ult: function (el, sk, tgt, dir) {
      const id = el.id;
      if (id.indexOf('fusion_') === 0 && J.Fusion) return J.Fusion.cast('ult', el, sk, { dir: dir, target: null }, { x: tgt.x, y: gh(tgt.x, tgt.z), z: tgt.z }); tgt = { x: tgt.x, y: gh(tgt.x, tgt.z), z: tgt.z };
      if (id === 'fire') { this.fireUlt(tgt, sk, el); return true; }
      if (id === 'water') { this.waterUlt(tgt, sk, el, dir); return true; }
      if (id === 'earth') { this.earthUlt(tgt, sk, el); return true; }
      if (id === 'wind') { this.windUlt(tgt, sk, el); return true; }
      if (id === 'lightning') { this.thunderstorm(tgt, sk, el); return true; }
      if (id === 'ice') { this.iceStorm(tgt, sk, el); return true; }
      return false;
    },

    update: function (dt) {
      for (let i = this.jobs.length - 1; i >= 0; i--) {
        let done = true; try { done = this.jobs[i](dt); } catch (e) { console.error('[Skills]', e); }
        if (done) this.jobs.splice(i, 1);
      }
      this.updateShield(dt);
    },

    /* bersihkan semua (arena berhenti / pindah mode) */
    clear: function () {
      this.jobs.length = 0;
      if (this.shield) { this.freeShield(this.shield); this.shield = null; }
      if (C && C.Combat) C.Combat.tornado = null;
      if (J.Fusion) J.Fusion.clear();
      if (V()) V().clearAll();
    }
  };

  J.Skills = Skills;
})();
