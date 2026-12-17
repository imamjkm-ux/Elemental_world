/* story_boss3.js - V1.3.0 Boss Overhaul: pustaka skill unik, penjadwal serangan, definisi boss yang diperkuat. */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, S = J.Story;
  if (!S || !S.B2) return;
  const B2 = S.B2, H = S.H, hyp = Math.hypot, TAU = Math.PI * 2, rnd = H.rnd, mesh = H.mesh, glow = H.glow, mat = H.mat;
  const VF = function () { return J.VFX; }, ATT = S.ATT, G = function () { return J.Game; };
  const PP = function () { return S.C.Player.pos; };
  const gy = function (x, z) { return J.Game.heightAt(x, z); };
  const hurt = function (m, mul) { if (!S.C.Stats.dead) S.C.Stats.hurt(Math.max(1, Math.round(m.def.dmg * mul))); };
  const onGround = function () { const p = PP(); return p.y < gy(p.x, p.z) + 1.5; };
  const aim = function (m) { const p = PP(); return Math.atan2(p.x - m.pos.x, p.z - m.pos.z); };
  const alive = function (m) { return m && !m.dead && S.bossM === m; };
  const slowP = function (t, f) { const pl = S.C.Player; pl.slowT = Math.max(pl.slowT || 0, t); pl.slowF = Math.min(pl.slowF && pl.slowT > 0 ? pl.slowF : 1, f); };
  const shake = function (a, d) { S.shake(a, d); };
  const tele = function (k, x, z, s, rot, life, o) { VF().telegraph(k, x, z, s, rot, life, o); };
  const gm = function (kind, color, op, sx, sy, sz, x, y, z, life) { const o = mesh(kind, glow(color, op), sx, sy, sz, x, y, z); return B2.add(o, life); };
  const emit = function (x, y, z, o) { VF().emit(Object.assign({ x: x, y: y, z: z, life: 0.7, s0: 0.5, s1: 0.05, tex: 'glow' }, o)); };
  const pushP = function (x, z, ang, speed, dmg, color, size, life) {
    const mm = new T.Mesh(H.geo('sph'), glow(color, 0.95)); mm.scale.setScalar(size || 0.5); J.Game.scene.add(mm);
    S.projs.push({ m: mm, x: x, z: z, dx: Math.sin(ang), dz: Math.cos(ang), v: speed, dmg: dmg, life: life || 3.2 });
  };
  const pull = function (cx, cz, speed, dt, maxD) { const pp = PP(), dx = cx - pp.x, dz = cz - pp.z, d = hyp(dx, dz); if (d < maxD && d > 1.2) { const nx = pp.x + dx / d * speed * dt, nz = pp.z + dz / d * speed * dt; if (gy(nx, nz) > 1) { pp.x = nx; pp.z = nz; } } };
  const shell = function (m, B) { return B.tint; };
  /* zona bahaya yang bertahan: ring + damage berkala */
  function zone(m, x, z, r, dur, mul, color, slow) {
    let t = 0, tk = 0, em = 0, ring = gm('torus', color, 0.55, r, r, r, x, gy(x, z) + 0.2, z, dur + 0.5); ring.rotation.x = Math.PI / 2; ring.scale.z = 0.08;
    return B2.fx(function (dt) {
      t += dt; tk -= dt; em -= dt; ring.material.opacity = 0.35 + Math.sin(t * 6) * 0.15; if (em <= 0) { em = 0.16; emit(x + rnd(-r, r) * 0.7, gy(x, z) + 0.4, z + rnd(-r, r) * 0.7, { vy: 1.6, c0: color, c1: 0xffffff, s0: 0.5 }); }
      if (tk <= 0) { tk = 0.5; const p = PP(); if (hyp(p.x - x, p.z - z) < r && onGround() && !S.C.Stats.dead) { hurt(m, mul); if (slow) slowP(0.8, slow); } }
      return t >= dur;
    });
  }
  /* ========= SHADOW ========= */
  ATT.sh_claw = function (m, B) {
    const hits = [0.5, 1.05, 1.6], done = [0, 0, 0], tl = [0, 0, 0], angs = [0, 0, 0];
    return {
      dur: 2.5, start: function () { S.snd('sh_claw'); },
      tick: function (k, dt, tt) {
        for (let i = 0; i < 3; i++) {
          if (!tl[i] && tt >= hits[i] - 0.5) { tl[i] = 1; angs[i] = aim(m) + (i - 1) * 0.42; m.heading = angs[i]; tele('cone', m.pos.x, m.pos.z, 12, angs[i], 0.5, { half: 0.62 }); }
          if (!done[i] && tt >= hits[i]) {
            done[i] = 1; S.snd('sh_claw'); const a = angs[i], x = m.pos.x, z = m.pos.z, y = m.pos.y + 3.5;
            const c = gm('cone', 0xb060ff, 0.85, 1.6, 8, 1.2, x + Math.sin(a) * 5, y, z + Math.cos(a) * 5, 0.28); c.rotation.set(Math.PI / 2, 0, -a); c.rotation.order = 'YXZ'; c.rotation.set(Math.PI / 2, a, 0);
            for (let j = 1; j <= 5; j++) emit(x + Math.sin(a) * j * 2.3, gy(x, z) + 1.2, z + Math.cos(a) * j * 2.3, { c0: 0xc27aff, c1: 0x2a0a5a, s0: 1.1, s1: 0.1, life: 0.6 });
            const p = PP(), da = Math.atan2(p.x - x, p.z - z) - a, dd = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
            if (hyp(p.x - x, p.z - z) < 12 && dd < 0.62) hurt(m, 1.15);
            zone(m, x + Math.sin(a) * 7, z + Math.cos(a) * 7, 2.4, 3.2, 0.12, 0x7a2cff, 0.8);
          }
        }
      }
    };
  };
  ATT.sh_prison = function (m, B) {
    const p0 = PP(), cx = p0.x, cz = p0.z, R = 6; tele('circle', cx, cz, R, 0, 1.1); S.snd('sh_prison');
    return {
      dur: 1.2, end: function () {
        const cy = gy(cx, cz), pil = []; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; const o = gm('cone', 0x5a1aff, 0.8, 0.5, 4.5, 0.5, cx + Math.cos(a) * R, cy + 2.2, cz + Math.sin(a) * R, 4.6); pil.push(o); }
        const wall = gm('cyl', 0x6a2aff, 0.12, R, 5, R, cx, cy + 2.5, cz, 4.6); wall.material.side = T.DoubleSide; let t = 0, tk = 0; S.snd('sh_prison'); shake(0.2, 0.4);
        B2.fx(function (dt) {
          t += dt; tk -= dt; pil.forEach(function (o, i) { o.position.y = cy + Math.min(2.2, t * 8) - 2.2 + 2.2 + Math.sin(t * 3 + i) * 0.1; }); wall.material.opacity = 0.1 + Math.sin(t * 5) * 0.04;
          const p = PP(), d = hyp(p.x - cx, p.z - cz);
          if (d < R + 1.5 && !S.C.Stats.dead) { if (d > R - 0.8) { p.x = cx + (p.x - cx) / d * (R - 0.8); p.z = cz + (p.z - cz) / d * (R - 0.8); } slowP(0.3, 0.7); if (tk <= 0) { tk = 0.5; hurt(m, 0.3); emit(p.x, p.y + 1, p.z, { c0: 0x8a4aff, c1: 0x000000 }); } }
          return t >= 4.5;
        });
      }
    };
  };
  const sh_smoke = function (x, y, z) { VF().burst(x, y, z, { n: 14, speed: 3, life: 0.9, s0: 1.3, s1: 0.1, c0: 0x1a0a2a, c1: 0x6a2aff, g: -1 }); S.snd('poof'); };
  ATT.sh_clones = function (m, B) {
    return {
      dur: 1.4, start: function () { S.snd('sh_clone'); VF().ringWave(m.pos.x, m.pos.z, 1, 9, 0x7a2cff, 0.8); },
      end: function () {
        const n = [2, 4, 5][m.sb.phase - 1] || 3, lv = S.C.Stats.level;
        for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(0, 1), x = m.pos.x + Math.cos(a) * 8, z = m.pos.z + Math.sin(a) * 8; if (gy(x, z) < 1) continue; const c = S.spawnMon(i % 2 ? 'imp' : 'golem', x, z, { name: 'Klon Bayangan', tint: 0x1a0a30, scale: 0.8, lv: lv, hpMul: 0.22, dmgMul: 0.7, id: 'clone' }); c.def.speed = (c.def.speed || 2) * 1.2; m.sb.clones.push(c); B2.clones.push(c); sh_smoke(x, c.pos.y + 1, z); }
        if (m.sb.phase >= 2) S.C.UI.toast('Bayangan melindungi boss! Kalahkan klon-klonnya.', 'warn');
        let smoked = new Set(); B2.fx(function () { for (const c of m.sb.clones) if (c.dead && !smoked.has(c)) { smoked.add(c); sh_smoke(c.pos.x, c.pos.y + 1, c.pos.z); if (c.group) c.group.visible = false; } return !alive(m) || m.sb.clones.every(function (c) { return smoked.has(c); }); });
      }
    };
  };
  ATT.sh_blackhole = function (m, B) {
    const p0 = PP(), cx = p0.x + rnd(-6, 6), cz = p0.z + rnd(-6, 6), R = 16; tele('circle', cx, cz, R, 0, 0.9);
    return {
      dur: 0.9, start: function () { S.snd('sh_hole'); }, end: function () {
        const cy = gy(cx, cz) + 3.2, core = gm('sph', 0x000000, 0.98, 0.1, 0.1, 0.1, cx, cy, cz, 4), disc = gm('torus', 0xa050ff, 0.8, 0.1, 0.1, 0.1, cx, cy, cz, 4), disc2 = gm('torus', 0xff4fd8, 0.6, 0.1, 0.1, 0.1, cx, cy, cz, 4); disc.rotation.x = 1.2; disc2.rotation.x = 1.5; core.material.blending = T.NormalBlending; let t = 0, em = 0;
        B2.fx(function (dt) {
          t += dt; em -= dt; const s = Math.min(1, t * 2) * 3.0; core.scale.setScalar(s * 0.7); disc.scale.setScalar(s * 1.6); disc2.scale.setScalar(s * 2.2); disc.rotation.z += dt * 5; disc2.rotation.z -= dt * 3;
          if (em <= 0) { em = 0.08; const a = rnd(0, TAU); emit(cx + Math.cos(a) * 9, cy + rnd(-1, 1), cz + Math.sin(a) * 9, { c0: 0xa050ff, c1: 0x000000, s0: 0.6, life: 0.6 }); }
          if (t < 3.2) { pull(cx, cz, 9, dt, 18); if (hyp(PP().x - cx, PP().z - cz) < 3 && ((t * 3) % 1) < dt * 3 && !S.C.Stats.dead) hurt(m, 0.35); }
          if (t >= 3.2) { VF().ringWave(cx, cz, 1, 8, 0xa050ff, 0.7); VF().burst(cx, cy, cz, { n: 40, speed: 12, life: 0.9, s0: 1.4, s1: 0.1, c0: 0xff4fd8, c1: 0x2a0a5a }); S.snd('sh_hole_end'); shake(0.35, 0.5); VF().flash('#6a1aff', 0.25, 0.3); const p = PP(); if (hyp(p.x - cx, p.z - cz) < 8) hurt(m, 2.0); return true; }
          return !alive(m);
        });
      }
    };
  };
  ATT.sh_meteor = function (m, B) {
    const n = Math.round(4 + m.sb.phase * 1.6), pts = [];
    for (let i = 0; i < n; i++) pts.push({ t: i * 0.3, d: 0 });
    return {
      dur: n * 0.3 + 1.3, start: function () { S.snd('meteor'); },
      tick: function (k, dt, tt) {
        pts.forEach(function (q, i) {
          if (!q.s && tt >= q.t) { q.s = 1; const pp = PP(); q.x = pp.x + (i === 0 ? 0 : rnd(-8, 8)); q.z = pp.z + (i === 0 ? 0 : rnd(-8, 8)); if (gy(q.x, q.z) < 1) { q.x = pp.x; q.z = pp.z; } tele('circle', q.x, q.z, 3.6, 0, 1.0); S.snd('meteor'); q.o = gm('sph', 0x6a2aff, 0.95, 1.4, 1.4, 1.4, q.x, gy(q.x, q.z) + 36, q.z, 1.3); q.o2 = gm('sph', 0xff4fd8, 0.35, 2.0, 2.0, 2.0, q.x, gy(q.x, q.z) + 36, q.z, 1.3); }
          if (q.s && !q.h) { const f = Math.min(1, (tt - q.t) / 1.0), y = gy(q.x, q.z) + 36 * (1 - f * f) + 0.6; q.o.position.y = y; q.o2.position.y = y; emit(q.x, y + 1, q.z, { c0: 0xa050ff, c1: 0x000000, vy: 4, s0: 0.9 }); if (f >= 1) { q.h = 1; B2.kill(q.o); B2.kill(q.o2); VF().ringWave(q.x, q.z, 0.5, 3.8, 0xa050ff, 0.5); VF().burst(q.x, gy(q.x, q.z) + 0.6, q.z, { n: 24, speed: 9, life: 0.8, s0: 1.2, s1: 0.1, c0: 0xff4fd8, c1: 0x2a0a5a }); S.snd('meteor_hit'); shake(0.18, 0.3); const p = PP(); if (hyp(p.x - q.x, p.z - q.z) < 3.8 && onGround()) hurt(m, 1.3); } }
        });
      },
      cleanup: function () { pts.forEach(function (q) { if (q.o && q.o.parent) B2.kill(q.o); if (q.o2 && q.o2.parent) B2.kill(q.o2); }); }
    };
  };
  ATT.sh_step = function (m, B) {
    return {
      dur: 1.5, start: function () { S.snd('sh_clone'); sh_smoke(m.pos.x, m.pos.y + 2, m.pos.z); m.sb.blink = 0.5; }, tick: function (k, dt, tt) {
        if (!this.j && tt >= 0.5) { this.j = 1; const p = PP(), a = Math.atan2(p.x - m.pos.x, p.z - m.pos.z); const x = p.x - Math.sin(a) * 4.5, z = p.z - Math.cos(a) * 4.5; if (gy(x, z) > 1) { m.pos.x = x; m.pos.z = z; } sh_smoke(m.pos.x, m.pos.y + 2, m.pos.z); m.heading = Math.atan2(p.x - m.pos.x, p.z - m.pos.z); tele('circle', m.pos.x, m.pos.z, 6, 0, 0.7); }
        if (!this.h && tt >= 1.2) { this.h = 1; S.snd('sh_claw'); VF().ringWave(m.pos.x, m.pos.z, 1, 6, 0xa050ff, 0.5); shake(0.15, 0.3); const p = PP(); if (hyp(p.x - m.pos.x, p.z - m.pos.z) < 6) hurt(m, 1.4); }
      }
    };
  };
  ATT.sh_abyss = function (m, B) {
    return {
      dur: 2.2, start: function () { m.sb.ult = 18; S.snd('abyss'); B2.env(0x000000, 0x07020f, 18, 150); B2.overlay('radial-gradient(ellipse at center, rgba(10,0,30,0) 30%, rgba(8,0,24,.78) 100%)', 1); S.C.UI.banner('ABYSSAL DIMENSION'); VF().flash('#000', 0.6, 0.6); shake(0.3, 1.2); },
      end: function () {
        const sp0 = m.def.speed; m.def.speed = sp0 * 1.3; m.sb.abyssal = true; let t = 0, hand = 0, wave = 2, hands = [];
        const fxf = B2.fx(function (dt) {
          t += dt; hand -= dt; wave -= dt; if (!alive(m)) return true;
          if (hand <= 0) { hand = m.sb.phase >= 3 ? 0.5 : 0.7; const pp = PP(), x = pp.x + rnd(-3, 3), z = pp.z + rnd(-3, 3); if (gy(x, z) > 1) { tele('circle', x, z, 2.8, 0, 0.9); const y = gy(x, z); const h = gm('cone', 0x120a22, 0.95, 0.7, 3.2, 0.7, x, y - 3, z, 2.2); const f = gm('cone', 0x8a4aff, 0.7, 0.9, 3.4, 0.9, x, y - 3, z, 2.2); hands.push({ x: x, z: z, y: y, t: 0, h: h, f: f, hit: 0 }); S.snd('hand'); } }
          for (let i = hands.length - 1; i >= 0; i--) { const q = hands[i]; q.t += dt; if (q.t > 0.9 && q.t < 1.6) { const k = Math.min(1, (q.t - 0.9) / 0.15); q.h.position.y = q.y - 3 + k * 4.6; q.f.position.y = q.h.position.y; q.h.rotation.z = Math.sin(q.t * 20) * 0.2; if (!q.hit) { q.hit = 1; const p = PP(); VF().burst(q.x, q.y + 1, q.z, { n: 12, speed: 5, life: 0.6, s0: 1, s1: 0.1, c0: 0x8a4aff, c1: 0x000000 }); if (hyp(p.x - q.x, p.z - q.z) < 2.8 && onGround()) hurt(m, 1.1); } } if (q.t > 1.9) { B2.kill(q.h); B2.kill(q.f); hands.splice(i, 1); } }
          if (wave <= 0) { wave = 4.2; tele('circle', m.pos.x, m.pos.z, 24, 0, 0.9); setTimeout(function () { if (!alive(m)) return; S.snd('hole_end'); S.snd('sh_hole_end'); const x = m.pos.x, z = m.pos.z; VF().ringWave(x, z, 1, 24, 0xa050ff, 1.2); shake(0.3, 0.4); let r = 0, hit = 0; B2.fx(function (d2) { r += d2 * 20; const p = PP(); if (!hit && Math.abs(hyp(p.x - x, p.z - z) - r) < 1.6 && onGround()) { hit = 1; hurt(m, 1.3); } return r > 25; }); }, 900); }
          if (t >= 15) { return true; }
          return false;
        });
        fxf.cleanup = function () { m.def.speed = sp0; m.sb.abyssal = false; hands.forEach(function (q) { B2.kill(q.h); B2.kill(q.f); }); hands = []; };
        const end0 = fxf; B2.fx(function () { if (t >= 15 || !alive(m)) { end0.cleanup(); B2.envRestore(); B2.overlay(null); m.sb.ult = 0; return true; } return false; });
      }
    };
  };

  /* ========= LIGHT ========= */
  ATT.li_laser = function (m, B) {
    let ang = aim(m), beam = null, t2 = 0;
    return {
      dur: 2.3, start: function () { S.snd('li_laser_charge'); m.sb.ult = 1.4; },
      tick: function (k, dt, tt) {
        if (tt < 0.7) { const d = Math.atan2(Math.sin(aim(m) - ang), Math.cos(aim(m) - ang)); ang += d * Math.min(1, dt * 5); m.heading = ang; emit(m.pos.x + Math.sin(ang) * 2, m.pos.y + 4, m.pos.z + Math.cos(ang) * 2, { c0: 0xfff2b0, c1: 0xffffff, s0: 0.7, life: 0.4 }); }
        if (tt >= 0.7 && !this.t) { this.t = 1; tele('rect', m.pos.x, m.pos.z, 42, ang, 0.8, { width: 3.2 }); }
        if (tt >= 1.5 && !this.f) { this.f = 1; S.snd('li_laser'); shake(0.2, 0.7); VF().flash('#fff6c8', 0.18, 0.2); beam = new T.Group(); beam.position.set(m.pos.x, m.pos.y + 4, m.pos.z); beam.rotation.y = ang; const c = mesh('cyl', glow(0xfff6c8, 0.9), 0.9, 21, 0.9, 0, 0, 21, beam); c.rotation.x = Math.PI / 2; const c2 = mesh('cyl', glow(0xffffff, 0.9), 0.4, 21, 0.4, 0, 0, 21, beam); c2.rotation.x = Math.PI / 2; B2.add(beam, 0.75); this.bm = beam; t2 = 0; const p = PP(), da = Math.atan2(p.x - m.pos.x, p.z - m.pos.z) - ang, along = hyp(p.x - m.pos.x, p.z - m.pos.z) * Math.cos(da), side = Math.abs(hyp(p.x - m.pos.x, p.z - m.pos.z) * Math.sin(da)); if (along > 0 && along < 42 && side < 2.2) hurt(m, 2.0); }
        if (this.f && tt < 2.25) { t2 -= dt; const bm = this.bm; if (bm) { bm.material = null; bm.scale.set(1, 1 + Math.sin(tt * 40) * 0.1, 1 + Math.sin(tt * 40) * 0.1); } for (let j = 1; j <= 5; j++) emit(m.pos.x + Math.sin(ang) * j * 7, m.pos.y + 3.5, m.pos.z + Math.cos(ang) * j * 7, { c0: 0xffe08a, c1: 0xffffff, s0: 0.8, life: 0.3 }); if (t2 <= 0) { t2 = 0.2; const p = PP(), da = Math.atan2(p.x - m.pos.x, p.z - m.pos.z) - ang, d = hyp(p.x - m.pos.x, p.z - m.pos.z), side = Math.abs(d * Math.sin(da)); if (d * Math.cos(da) > 0 && side < 2.2) hurt(m, 0.25); } }
      },
      cleanup: function () { if (this.bm && this.bm.parent) B2.kill(this.bm); }
    };
  };
  ATT.li_rain = function (m, B) {
    const n = 10 + m.sb.phase * 3, q = []; for (let i = 0; i < n; i++) q.push({ t: i * 0.16 });
    return {
      dur: n * 0.16 + 1.1, start: function () { S.snd('li_rain'); },
      tick: function (k, dt, tt) {
        q.forEach(function (o, i) {
          if (!o.s && tt >= o.t) { o.s = 1; const pp = PP(); o.x = pp.x + (i % 3 === 0 ? 0 : rnd(-7, 7)); o.z = pp.z + (i % 3 === 0 ? 0 : rnd(-7, 7)); if (gy(o.x, o.z) < 1) { o.x = pp.x; o.z = pp.z; } tele('circle', o.x, o.z, 2.2, 0, 0.75); S.snd('li_rain'); }
          if (o.s && !o.h && tt >= o.t + 0.75) { o.h = 1; const y = gy(o.x, o.z); gm('cyl', 0xfff2b0, 0.85, 0.7, 16, 0.7, o.x, y + 16, o.z, 0.25); VF().burst(o.x, y + 0.6, o.z, { n: 10, speed: 6, life: 0.5, s0: 0.9, s1: 0.05, c0: 0xffe08a, c1: 0xffffff }); VF().ringWave(o.x, o.z, 0.4, 2.3, 0xffe08a, 0.35); const p = PP(); if (hyp(p.x - o.x, p.z - o.z) < 2.3 && onGround()) hurt(m, 0.9); }
        });
      }
    };
  };
  ATT.li_flash = function (m, B) {
    const n = 3 + m.sb.phase, st = []; for (let i = 0; i < n; i++) st.push({ t: i * 0.78 });
    return {
      dur: n * 0.78 + 0.5, start: function () { S.snd('li_flash'); },
      tick: function (k, dt, tt) {
        st.forEach(function (o) {
          if (!o.s && tt >= o.t) { o.s = 1; const pp = PP(), a = rnd(0, TAU); o.x = pp.x + Math.cos(a) * 4.8; o.z = pp.z + Math.sin(a) * 4.8; if (gy(o.x, o.z) < 1) { o.x = pp.x; o.z = pp.z + 4; } tele('circle', o.x, o.z, 4, 0, 0.5); }
          if (o.s && !o.h && tt >= o.t + 0.45) {
            o.h = 1; const x0 = m.pos.x, z0 = m.pos.z; for (let j = 0; j < 10; j++) emit(x0 + (o.x - x0) * j / 10, m.pos.y + 3, z0 + (o.z - z0) * j / 10, { c0: 0xfff2b0, c1: 0xffffff, s0: 1.2, life: 0.5 });
            m.pos.x = o.x; m.pos.z = o.z; m.heading = aim(m); S.snd('li_flash'); VF().ringWave(o.x, o.z, 0.5, 4, 0xffe08a, 0.4); VF().burst(o.x, m.pos.y + 2, o.z, { n: 14, speed: 8, life: 0.5, s0: 1, s1: 0.05, c0: 0xffffff, c1: 0xffd35a }); shake(0.12, 0.2); const p = PP(); if (hyp(p.x - o.x, p.z - o.z) < 4) hurt(m, 1.0);
          }
        });
      }
    };
  };
  ATT.li_explosion = function (m, B) {
    const R = 16; tele('circle', m.pos.x, m.pos.z, R, 0, 2.2); let em = 0;
    return {
      dur: 2.3, start: function () { S.snd('li_charge'); m.sb.ult = 2.3; },
      tick: function (k, dt, tt) { em -= dt; if (em <= 0) { em = 0.35; VF().ringWave(m.pos.x, m.pos.z, R * (1 - tt / 2.3) + 2, 0.5, 0xffe08a, 0.45, { opacity: 0.5 }); } emit(m.pos.x + rnd(-1, 1), m.pos.y + 3.5, m.pos.z + rnd(-1, 1), { c0: 0xffffff, c1: 0xffd35a, s0: 0.5 + tt * 0.6, vy: 2 }); },
      end: function () { S.snd('li_boom'); VF().ringWave(m.pos.x, m.pos.z, 1, R, 0xffe08a, 0.8); VF().ringWave(m.pos.x, m.pos.z, 1, R * 0.7, 0xffffff, 0.6); VF().flash('#fff6c8', 0.35, 0.35); shake(0.35, 0.6); VF().burst(m.pos.x, m.pos.y + 3, m.pos.z, { n: 60, speed: 16, life: 1.0, s0: 1.4, s1: 0.1, c0: 0xffd35a, c1: 0xffffff }); const p = PP(); if (hyp(p.x - m.pos.x, p.z - m.pos.z) < R) hurt(m, 2.2); }
    };
  };
  ATT.li_spears = function (m, B) {
    const n = 5 + m.sb.phase, a = aim(m), sp = [], P0 = PP(); for (let i = 0; i < n; i++) { const d = 3 + i * 3.4, side = (i % 2 ? 1 : -1) * rnd(0, 2.5); sp.push({ t: i * 0.22, x: m.pos.x + Math.sin(a) * d + Math.cos(a) * side, z: m.pos.z + Math.cos(a) * d - Math.sin(a) * side }); }
    return {
      dur: n * 0.22 + 1.2, start: function () { S.snd('li_spear'); },
      tick: function (k, dt, tt) {
        sp.forEach(function (o) {
          if (!o.s && tt >= o.t) { o.s = 1; if (gy(o.x, o.z) < 1) { o.h = 1; return; } tele('circle', o.x, o.z, 1.8, 0, 0.7); o.o = gm('cone', 0xfff2b0, 0.95, 0.35, 4.5, 0.35, o.x, gy(o.x, o.z) + 30, o.z, 4); o.o.rotation.x = Math.PI; S.snd('li_spear'); }
          if (o.s && !o.h && o.o) { const f = Math.min(1, (tt - o.t) / 0.7), y = gy(o.x, o.z) + 30 * (1 - f) + 2.2; o.o.position.y = y; if (f >= 1) { o.h = 1; VF().burst(o.x, y, o.z, { n: 10, speed: 6, life: 0.5, s0: 0.8, s1: 0.05, c0: 0xffe08a, c1: 0xffffff }); VF().ringWave(o.x, o.z, 0.3, 1.9, 0xffe08a, 0.3); const p = PP(); if (hyp(p.x - o.x, p.z - o.z) < 1.9 && onGround()) hurt(m, 1.3); } }
        });
      },
      cleanup: function () { sp.forEach(function (o) { if (o.o && o.o.parent && !o.h) B2.kill(o.o); }); }
    };
  };
  ATT.li_nova = function (m, B) {
    const pil = []; const base = rnd(0, TAU);
    return {
      dur: 4.6, start: function () {
        m.sb.ult = 7; S.snd('li_nova'); S.C.UI.banner('SUPERNOVA'); B2.env(0xfff2c0, 0xffefc8, 130, 520); B2.overlay('radial-gradient(ellipse at center, rgba(255,248,210,.0) 35%, rgba(255,236,160,.55) 100%)', 1);
        for (let i = 0; i < 4; i++) { const a = base + i * TAU / 4, x = m.pos.x + Math.cos(a) * 12, z = m.pos.z + Math.sin(a) * 12; if (gy(x, z) < 1) continue; const y = gy(x, z); tele('circle', x, z, 3.4, 0, 4.0); const c = gm('cyl', 0xfff2b0, 0.5, 1.4, 22, 1.4, x, y + 11, z, 6.4); const c2 = gm('cyl', 0xffffff, 0.8, 0.5, 22, 0.5, x, y + 11, z, 6.4); pil.push({ x: x, z: z }); }
      },
      tick: function (k, dt, tt) { if (tt > 0.5 && tt < 3.9) { VF().ringWave(m.pos.x, m.pos.z, 34 * (1 - (tt - 0.5) / 3.4) + 3, 1, 0xffe08a, 0.4, { opacity: 0.4 }); } shake(0.04 + tt * 0.02, 0.1); },
      end: function () {
        S.snd('li_nova_boom'); VF().flash('#ffffff', 0.9, 0.9); shake(0.5, 1.0); VF().ringWave(m.pos.x, m.pos.z, 2, 34, 0xffe08a, 1.3); VF().ringWave(m.pos.x, m.pos.z, 2, 24, 0xffffff, 1.0); VF().burst(m.pos.x, m.pos.y + 3, m.pos.z, { n: 90, speed: 20, life: 1.4, s0: 1.6, s1: 0.1, c0: 0xffd35a, c1: 0xffffff });
        const p = PP(); let cover = false; pil.forEach(function (q) { if (hyp(p.x - q.x, p.z - q.z) < 3.6) cover = true; }); hurt(m, cover ? 0.4 : 3.2);
        setTimeout(function () { m.sb.ult = 0; B2.envRestore(); B2.overlay(null); }, 2200);
      }
    };
  };

  /* ========= VOID ========= */
  ATT.vo_rift = function (m, B) {
    const pp = PP(), n = 2 + (m.sb.phase > 1 ? 1 : 0), rf = [];
    for (let i = 0; i < n; i++) { const a = TAU * i / n + rnd(0, 1), x = pp.x + Math.cos(a) * 6, z = pp.z + Math.sin(a) * 6; if (gy(x, z) < 1) continue; tele('circle', x, z, 2.6, 0, 1.0); rf.push({ x: x, z: z }); }
    return {
      dur: 1.1, start: function () { S.snd('vo_rift'); },
      end: function () {
        rf.forEach(function (r) { const y = gy(r.x, r.z) + 2.4; const a = gm('plane', 0x8a6aff, 0.9, 0.5, 4.6, 1, r.x, y, r.z, 5.6), b = gm('plane', 0x000000, 0.95, 0.3, 3.8, 1, r.x, y, r.z + 0.02, 5.6), rg = gm('torus', 0x6a8cff, 0.6, 1.4, 1.4, 1.4, r.x, y, r.z, 5.6); a.material.side = b.material.side = T.DoubleSide; b.material.blending = T.NormalBlending; r.a = a; r.b = b; r.rg = rg; r.tm = 0; r.sh = 0; });
        S.snd('vo_rift'); shake(0.15, 0.3); let t = 0;
        B2.fx(function (dt) { t += dt; rf.forEach(function (r) { r.a.rotation.y = Math.sin(t * 3) * 0.3; r.rg.rotation.z += dt * 2; r.a.scale.y = 4.6 + Math.sin(t * 7) * 0.5; r.tm -= dt; if (r.tm <= 0 && t < 5.2) { r.tm = 1.0; const a0 = rnd(0, TAU); for (let k = 0; k < 8; k++) pushP(r.x, r.z, a0 + k * TAU / 8, 9, m.def.dmg * 0.8, 0x8a6aff, 0.5, 3); S.snd('vo_rift'); VF().ringWave(r.x, r.z, 0.3, 2.5, 0x8a6aff, 0.4); } }); return t >= 5.6 || !alive(m); });
      }
    };
  };
  ATT.vo_gravity = function (m, B) {
    const cx = m.pos.x, cz = m.pos.z; tele('circle', cx, cz, 22, 0, 0.9);
    return {
      dur: 4.6, start: function () { S.snd('vo_grav'); m.sb.ult = 3.6; },
      tick: function (k, dt, tt) { if (tt > 0.9 && tt < 4.2) { B2.setGrav(13); pull(m.pos.x, m.pos.z, 8.5, dt, 26); const p = PP(); if (hyp(p.x - m.pos.x, p.z - m.pos.z) < 4 && ((tt * 2.5) % 1) < dt * 2.5) hurt(m, 0.45); emit(m.pos.x + rnd(-14, 14), m.pos.y + rnd(0.5, 6), m.pos.z + rnd(-14, 14), { c0: 0x6a8cff, c1: 0xffffff, s0: 0.5, life: 0.5 }); shake(0.05, 0.1); } },
      end: function () { B2.setGrav(0); S.snd('sh_hole_end'); VF().ringWave(m.pos.x, m.pos.z, 1, 9, 0x6a8cff, 0.7); VF().flash('#5a6aff', 0.2, 0.3); shake(0.3, 0.4); const p = PP(); if (hyp(p.x - m.pos.x, p.z - m.pos.z) < 8) hurt(m, 1.3); },
      cleanup: function () { B2.setGrav(0); }
    };
  };
  ATT.vo_portal = function (m, B) {
    const pp = PP(), ps = [], a0 = rnd(0, TAU); S.snd('vo_portal');
    for (let i = 0; i < 3; i++) { const a = a0 + i * TAU / 3, x = pp.x + Math.cos(a) * 11, z = pp.z + Math.sin(a) * 11; if (gy(x, z) < 1) continue; const y = gy(x, z) + 2.2; const r1 = gm('torus', 0x6a8cff, 0.9, 2.1, 2.1, 2.1, x, y, z, 5), r2 = gm('torus', 0xa05aff, 0.7, 1.5, 1.5, 1.5, x, y, z, 5), d = gm('sph', 0x000000, 0.95, 1.6, 1.6, 0.15, x, y, z, 5); d.material.blending = T.NormalBlending; r1.rotation.y = r2.rotation.y = a; d.rotation.y = a; ps.push({ x: x, z: z, y: y, r1: r1, r2: r2 }); }
    let moved = false, fire = 0;
    return {
      dur: 3.2, start: function () { m.sb.blink = 0.5; },
      tick: function (k, dt, tt) {
        ps.forEach(function (o) { o.r1.rotation.z += dt * 2; o.r2.rotation.z -= dt * 3; });
        if (!moved && tt >= 0.5 && ps.length) { moved = true; const o = ps[Math.floor(Math.random() * ps.length)]; VF().burst(m.pos.x, m.pos.y + 3, m.pos.z, { n: 16, speed: 6, life: 0.6, s0: 1, s1: 0.05, c0: 0x6a8cff, c1: 0x000000 }); m.pos.x = o.x; m.pos.z = o.z; S.snd('vo_warp'); VF().ringWave(o.x, o.z, 0.5, 6, 0x6a8cff, 0.5); shake(0.2, 0.3); const p = PP(); if (hyp(p.x - o.x, p.z - o.z) < 6) hurt(m, 1.3); o.used = true; }
        if (moved && tt > 1.0) { fire -= dt; if (fire <= 0) { fire = 0.55; ps.forEach(function (o) { if (o.used) return; const a = Math.atan2(PP().x - o.x, PP().z - o.z); pushP(o.x, o.z, a, 12, m.def.dmg * 0.9, 0x8a9aff, 0.55, 3); S.snd('vo_rift'); }); } }
      }
    };
  };
  ATT.vo_distort = function (m, B) {
    let t = 0, wave = 0;
    return {
      dur: 6, start: function () { S.snd('vo_warp'); B2.overlay('radial-gradient(circle at 50% 50%, rgba(90,60,255,.0) 20%, rgba(120,60,255,.35) 100%)', 1); S.C.UI.toast('Ruang terdistorsi! Lingkaran palsu akan menghilang cepat.', 'warn'); },
      tick: function (k, dt, tt) {
        shake(0.05 + Math.sin(tt * 3) * 0.02, 0.1); wave -= dt;
        if (wave <= 0 && tt < 4.6) { wave = 1.15; const pp = PP(); for (let i = 0; i < 5; i++) { const real = i < 2, a = rnd(0, TAU), r = real ? (i === 0 ? 0 : rnd(3, 6)) : rnd(4, 9), x = pp.x + Math.cos(a) * r, z = pp.z + Math.sin(a) * r; if (gy(x, z) < 1) continue; tele('circle', x, z, 3.2, 0, real ? 1.0 : 0.42); if (real) { (function (x, z) { VF().burst(x, gy(x, z) + 1, z, { n: 10, speed: 2, life: 0.9, s0: 0.8, s1: 0.05, c0: 0xa05aff, c1: 0x6a8cff }); setTimeout(function () { if (!alive(m)) return; VF().ringWave(x, z, 0.5, 3.3, 0xa05aff, 0.4); VF().burst(x, gy(x, z) + 0.6, z, { n: 14, speed: 7, life: 0.6, s0: 1, s1: 0.05, c0: 0xa05aff, c1: 0xffffff }); S.snd('vo_warp'); const p = PP(); if (hyp(p.x - x, p.z - z) < 3.3 && onGround()) hurt(m, 1.4); }, 1000); })(x, z); } } }
      },
      end: function () { B2.overlay(null); }, cleanup: function () { B2.overlay(null); }
    };
  };
  ATT.vo_devour = function (m, B) {
    const n = 2 + m.sb.phase;
    return {
      dur: 1.2, start: function () { S.snd('vo_orb'); },
      end: function () {
        const orbs = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; const o = gm('sph', 0x6a4aff, 0.9, 1.0, 1.0, 1.0, m.pos.x + Math.cos(a) * 2, m.pos.y + 3.5, m.pos.z + Math.sin(a) * 2, 7); const o2 = gm('sph', 0x000000, 0.95, 0.6, 0.6, 0.6, o.position.x, o.position.y, o.position.z, 7); o2.material.blending = T.NormalBlending; orbs.push({ o: o, o2: o2, v: 6.0 + i * 0.4, hit: 0 }); }
        S.snd('vo_orb'); let t = 0;
        B2.fx(function (dt) {
          t += dt; const p = PP(); let live = 0;
          orbs.forEach(function (q) { if (q.hit) return; live++; const dx = p.x - q.o.position.x, dz = p.z - q.o.position.z, dy = p.y + 1 - q.o.position.y, d = Math.sqrt(dx * dx + dz * dz + dy * dy) || 1; q.o.position.x += dx / d * q.v * dt; q.o.position.z += dz / d * q.v * dt; q.o.position.y += dy / d * q.v * dt * 0.7; q.o2.position.copy(q.o.position); q.o.scale.setScalar(1 + Math.sin(t * 8) * 0.1); emit(q.o.position.x, q.o.position.y, q.o.position.z, { c0: 0x6a8cff, c1: 0x000000, s0: 0.5, life: 0.4 }); if (d < 1.5 && !S.C.Stats.dead) { q.hit = 1; B2.kill(q.o); B2.kill(q.o2); hurt(m, 1.3); VF().burst(p.x, p.y + 1, p.z, { n: 14, speed: 6, life: 0.5, s0: 1, s1: 0.05, c0: 0x6a8cff, c1: 0xffffff }); S.snd('vo_rift'); } });
          return t >= 6.5 || live === 0 || !alive(m);
        });
      }
    };
  };
  ATT.vo_null = function (m, B) {
    return {
      dur: 2.2, start: function () { m.sb.ult = 18; S.snd('vo_null'); S.C.UI.banner('ABSOLUTE NOTHINGNESS'); B2.env(0x02010a, 0x080626, 25, 260); B2.overlay('radial-gradient(ellipse at center, rgba(0,0,20,0) 30%, rgba(10,6,50,.7) 100%)', 1); VF().flash('#000', 0.6, 0.7); shake(0.3, 1.4); },
      end: function () {
        const cx = m.pos.x, cz = m.pos.z, cy = m.pos.y; B2.setGrav(15);
        const sg = new T.BufferGeometry(), sa = []; for (let i = 0; i < 260; i++) { const a = rnd(0, TAU), r = rnd(20, 90); sa.push(Math.cos(a) * r, rnd(-5, 50), Math.sin(a) * r); } sg.setAttribute('position', new T.Float32BufferAttribute(sa, 3)); sg.userData.own = true;
        const stars = new T.Points(sg, new T.PointsMaterial({ color: 0xcfe0ff, size: 1.6, transparent: true, opacity: 0.9, depthWrite: false, fog: false })); stars.position.set(cx, cy, cz); B2.add(stars, 16);
        const rings = []; for (let i = 0; i < 3; i++) { const r = gm('torus', i % 2 ? 0x6a8cff : 0xa05aff, 0.7, 30, 30, 30, cx, cy + 14, cz, 16); r.rotation.set(i * 1.0, i * 0.7, 0); rings.push(r); }
        let t = 0, beam = new T.Group(); beam.position.set(cx, cy + 0.9, cz); const bc = mesh('box', glow(0xa05aff, 0.9), 1.2, 0.5, 42, 0, 0, 21, beam); mesh('box', glow(0xffffff, 0.9), 0.4, 0.2, 42, 0, 0, 21, beam); B2.add(beam, 16); let ang = 0, hitCd = 0, pulse = 3.5, pl = 0, rm = 0;
        const f = B2.fx(function (dt) {
          t += dt; hitCd -= dt; pulse -= dt; rm -= dt; if (!alive(m)) return true; rings.forEach(function (r, i) { r.rotation.z += dt * (0.4 + i * 0.2); });
          ang += dt * (0.7 + m.sb.phase * 0.1); beam.rotation.y = ang; beam.position.set(m.pos.x, gy(m.pos.x, m.pos.z) + 0.9, m.pos.z); stars.rotation.y += dt * 0.05;
          const p = PP(), dx = p.x - m.pos.x, dz = p.z - m.pos.z, a = Math.atan2(dx, dz), da = Math.atan2(Math.sin(a - ang), Math.cos(a - ang)), d = hyp(dx, dz);
          if (Math.abs(da) < Math.atan2(1.6, Math.max(1, d)) && d < 42 && p.y < gy(p.x, p.z) + 1.3 && hitCd <= 0 && !S.C.Stats.dead) { hitCd = 0.9; hurt(m, 1.4); VF().burst(p.x, p.y + 1, p.z, { n: 12, speed: 6, life: 0.5, s0: 1, s1: 0.05, c0: 0xa05aff, c1: 0xffffff }); }
          if (pulse <= 0) { pulse = 4.5; pl = 1.3; tele('circle', m.pos.x, m.pos.z, 28, 0, 0.6); S.snd('vo_grav'); } if (pl > 0) { pl -= dt; pull(m.pos.x, m.pos.z, 8, dt, 34); }
          if (rm <= 0) { rm = 1.6; const a0 = rnd(0, TAU); for (let k = 0; k < 6; k++) pushP(m.pos.x, m.pos.z, a0 + k * TAU / 6, 10, m.def.dmg * 0.7, 0x8a9aff, 0.5, 3); S.snd('vo_rift'); }
          return t >= 15.5;
        });
        const f0 = f; B2.fx(function () { if (t >= 15.5 || !alive(m)) { B2.setGrav(0); B2.envRestore(); B2.overlay(null); m.sb.ult = 0; return true; } return false; });
      },
      cleanup: function () { B2.setGrav(0); }
    };
  };

  /* ========= boss lain (kemampuan tambahan) ========= */
  ATT.wd_dash = function (m, B) {
    const a = aim(m); tele('rect', m.pos.x, m.pos.z, 15, a, 0.9, { width: 3.2 }); let go = false, t = 0, x0 = m.pos.x, z0 = m.pos.z;
    return { dur: 1.5, start: function () { S.snd('li_flash'); }, tick: function (k, dt, tt) { if (tt >= 0.9 && tt < 1.2) { const f = (tt - 0.9) / 0.3; m.pos.x = x0 + Math.sin(a) * 15 * f; m.pos.z = z0 + Math.cos(a) * 15 * f; emit(m.pos.x, m.pos.y + 1.5, m.pos.z, { c0: B.tint, c1: 0xffffff }); } if (!go && tt >= 1.2) { go = true; shake(0.2, 0.3); VF().ringWave(m.pos.x, m.pos.z, 1, 6, B.tint, 0.5); const p = PP(), d = hyp(p.x - m.pos.x, p.z - m.pos.z), dl = Math.atan2(p.x - x0, p.z - z0) - a, side = Math.abs(hyp(p.x - x0, p.z - z0) * Math.sin(dl)); if (d < 6 || side < 2.2 && hyp(p.x - x0, p.z - z0) < 16) hurt(m, 1.4); } } };
  };
  ATT.lg_waves = function (m, B) {
    const hits = [0.6, 1.1, 1.6], d = [0, 0, 0];
    return { dur: 2.4, start: function () { S.snd('roar'); }, tick: function (k, dt, tt) { for (let i = 0; i < 3; i++) { if (!d[i] && tt >= hits[i]) { d[i] = 1; const a = aim(m) + (i - 1) * 0.3; tele('cone', m.pos.x, m.pos.z, 15, a, 0.3, { half: 0.5 }); (function (a) { setTimeout(function () { if (!alive(m)) return; S.snd('boom'); for (let j = 1; j <= 6; j++) VF().burst(m.pos.x + Math.sin(a) * j * 2.4, gy(m.pos.x, m.pos.z) + 1, m.pos.z + Math.cos(a) * j * 2.4, { n: 10, speed: 4, life: 0.6, s0: 1.1, s1: 0.1, c0: 0xff7a3a, c1: 0xffe08a }); const p = PP(), da = Math.atan2(Math.sin(Math.atan2(p.x - m.pos.x, p.z - m.pos.z) - a), Math.cos(Math.atan2(p.x - m.pos.x, p.z - m.pos.z) - a)); if (hyp(p.x - m.pos.x, p.z - m.pos.z) < 15 && Math.abs(da) < 0.5) hurt(m, 1.1); }, 300); })(a); } } } };
  };
  ATT.an_roots = function (m, B) {
    const pp = PP(), pts = []; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, r = i ? 4 : 0, x = pp.x + Math.cos(a) * r, z = pp.z + Math.sin(a) * r; if (gy(x, z) < 1) continue; tele('circle', x, z, 3, 0, 1.0 + i * 0.12); pts.push({ x: x, z: z, t: 1.0 + i * 0.12 }); }
    return { dur: 2.2, start: function () { S.snd('rumble'); }, tick: function (k, dt, tt) { pts.forEach(function (o) { if (!o.h && tt >= o.t) { o.h = 1; VF().burst(o.x, gy(o.x, o.z) + 1, o.z, { n: 16, speed: 6, life: 0.7, s0: 1, s1: 0.05, c0: 0x4ae0a0, c1: 0x1a6a3a }); VF().ringWave(o.x, o.z, 0.3, 3, 0x4ae0a0, 0.4); const p = PP(); if (hyp(p.x - o.x, p.z - o.z) < 3 && onGround()) { hurt(m, 1.0); slowP(2.2, 0.45); } } }); } };
  };

  /* ---------- penjadwal serangan (menggantikan S.think; perilaku boss lama dipertahankan) ---------- */
  S.think = function (m, dp, dt) {
    const B = m.def.sb; if (!B || m.dead || !m.sb) return; const sb = m.sb;
    if (S.bossM === m) S.updBar(m);
    if (sb.riseT > 0) { sb.riseT -= dt; m.riseT = sb.riseT; } else if (m.riseT > 0 && (B.veyrath || B.kind)) m.riseT = 0;
    if (B.phases) { const f = m.hp / m.maxHp, ph = f <= B.phases[1] ? 3 : f <= B.phases[0] ? 2 : 1; if (ph > sb.phase) { sb.phase = ph; sb.cast = null; sb.t = 3; if (S.bossPhase) S.bossPhase(m, ph); } }
    sb.ultCd = (sb.ultCd || 0) - dt;
    if (B.kind === 'shadow' && sb.phase >= 2) { const al = (sb.clones || []).some(function (c) { return c && !c.dead; }); sb.veil = al ? 1 : 0; if (m.parts && m.parts.aura) m.parts.aura.material.opacity = al ? 0.34 : 0.14; }
    if (sb.cast) {
      const c = sb.cast; c.t += dt; if (c.a.tick) c.a.tick(c.t / c.a.dur, dt, c.t);
      if (c.t >= c.a.dur) { try { c.a.end && c.a.end(); } catch (e) { console.warn(e); } sb.cast = null; sb.t = ((B.veyrath ? 1.6 : 2.3) - sb.phase * 0.25) * ((B.mod && B.mod.cd) || 1); m.speedMul = 1; }
      else m.speedMul = (B.kind === 'light' ? 0.6 : 0.35);
      return;
    }
    sb.t -= dt;
    if (sb.t <= 0 && dp < 70 && m.stunT <= 0 && !S.C.Stats.dead) {
      const kit = B.kit[sb.phase - 1] && B.kit[sb.phase - 1].length ? B.kit[sb.phase - 1] : B.kit[0]; let k = null;
      if (sb.force && ATT[sb.force]) { k = sb.force; sb.force = null; sb.ultCd = 40; }
      else { for (let i = 0; i < 6 && !k; i++) { const c = kit[Math.floor(Math.random() * kit.length)]; if (c === sb.last && kit.length > 1) continue; if (c === B.ult && sb.ultCd > 0) continue; k = c; } if (!k) k = kit[0]; if (k === B.ult) sb.ultCd = 40; }
      sb.last = k; const a = ATT[k](m, B); sb.cast = { a: a, t: 0 }; if (a.start) a.start(); m.sb.animCast = k;
    }
  };

  /* ---------- definisi boss yang diperkuat ---------- */
  const BS = S.BOSSES;
  const up = function (id, o) { Object.assign(BS[id], o); };
  up('warden', { hp: 2400, dmg: 26, scale: 1.7, range: 4.8, phases: [0.6, 0.3], kit: [['slam', 'shot', 'wd_dash'], ['slam', 'wd_dash', 'shot', 'rain'], ['wd_dash', 'slam', 'nova', 'rain', 'shot']], mod: { speed: 1.2, atkCd: 0.8, windup: 0.85 }, armor: 0.06 });
  up('lostguard', { hp: 3600, dmg: 30, scale: 1.95, range: 5, phases: [0.6, 0.3], kit: [['slam', 'lg_waves', 'rain'], ['lg_waves', 'rain', 'wd_dash', 'slam'], ['nova', 'lg_waves', 'rain', 'wd_dash']], mod: { speed: 1.2, atkCd: 0.8 }, armor: 0.08 });
  up('ancient', { hp: 5200, dmg: 33, scale: 2.1, range: 5.2, phases: [0.6, 0.3], kit: [['slam', 'an_roots', 'beam'], ['an_roots', 'rain', 'beam', 'slam'], ['nova', 'an_roots', 'beam', 'rain', 'wd_dash']], mod: { speed: 1.15, atkCd: 0.8 }, armor: 0.1 });
  up('shadecl', { hp: 8000, dmg: 38, kit: [['sh_claw', 'sh_meteor', 'sh_prison', 'shot'], ['sh_claw', 'sh_blackhole', 'sh_clones', 'sh_step', 'beam'], ['sh_blackhole', 'sh_meteor', 'sh_step', 'sh_clones', 'nova', 'beam']], mod: { speed: 1.2, atkCd: 0.8 }, armor: 0.12 });
  up('veyrath', { hp: 10000, dmg: 44, kit: [['shot', 'beam', 'slam', 'vo_devour'], ['rain', 'nova', 'pull', 'summon', 'vo_devour', 'sh_blackhole', 'vo_rift'], ['nova', 'rain', 'beam', 'pull', 'summon', 'vo_gravity', 'vo_devour', 'sh_meteor', 'vo_rift']], mod: { speed: 1.2, atkCd: 0.8 }, armor: 0.12 });
  up('voidwarden', { name: 'Penguasa Kegelapan', title: 'BOSS SHADOW', kind: 'shadow', custom: true, build: B2.builders.shadow, scale: 0.9, hp: 7600, dmg: 34, range: 5.2, tint: 0x7a2cff, bar: 0xa050ff, ult: 'sh_abyss', phases: [0.66, 0.33], mod: { speed: 1.25, atkCd: 0.75, windup: 0.8, cd: 0.9 }, armor: 0.1,
    kit: [['sh_claw', 'sh_meteor', 'sh_prison', 'sh_step'], ['sh_claw', 'sh_clones', 'sh_blackhole', 'sh_prison', 'sh_step'], ['sh_claw', 'sh_meteor', 'sh_blackhole', 'sh_clones', 'sh_step', 'sh_prison']] });
  up('radiant', { name: 'Penguasa Cahaya', title: 'BOSS LIGHT', kind: 'light', custom: true, build: B2.builders.light, scale: 0.9, hp: 7400, dmg: 34, range: 5.2, tint: 0xffd35a, bar: 0xffd35a, ult: 'li_nova', phases: [0.66, 0.33], mod: { speed: 1.5, atkCd: 0.65, windup: 0.7, cd: 0.8 }, armor: 0.08,
    kit: [['li_laser', 'li_rain', 'li_spears', 'li_flash'], ['li_flash', 'li_laser', 'li_rain', 'li_explosion', 'li_spears'], ['li_flash', 'li_laser', 'li_spears', 'li_explosion', 'li_rain']] });
  up('gatekeeper', { name: 'Penjaga Gerbang Void', title: 'PENJAGA GERBANG · VOID', kind: 'void', custom: true, build: B2.builders.void, scale: 0.9, hp: 8200, dmg: 35, range: 5.5, tint: 0x6a4aff, bar: 0x8a6aff, ult: 'vo_null', phases: [0.66, 0.33], mod: { speed: 1.1, atkCd: 0.8, cd: 0.9 }, armor: 0.1,
    kit: [['vo_rift', 'vo_devour', 'vo_gravity', 'shot'], ['vo_portal', 'vo_rift', 'vo_devour', 'vo_distort', 'vo_gravity'], ['vo_portal', 'vo_distort', 'vo_rift', 'vo_devour', 'vo_gravity']] });
})();
