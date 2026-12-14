/* ==========================================================
   JKM: ELEMENTAL WORLD - V1.1.0  |  fusion3.js
   Rework Fusion V1.1: Plasma (Supernova Rail), Kabut Beku (Rime Domain),
   Aurora (Solar Flare Lance + Aurora Borealis), Stormspark (Volt Dash +
   Skybreaker Maelstrom), Badai (Squall Lance, Cloudburst Leap, Cataclysmic
   Tempest), Magma (Pyroclastic Cataclysm).
   Ultimate Magma/Stormspark/Badai punya 2 variasi (tombol "MODE ULT").
   ========================================================== */
'use strict';
(function () {
  const J = window.JKM, F = J && J.Fusion;
  if (!F || typeof THREE === 'undefined') return;
  const T = THREE, TAU = Math.PI * 2, rand = (a, b) => a + Math.random() * (b - a), clamp = J.util.clamp;
  const V = () => J.VFX, gh = (x, z) => J.Game.heightAt(x, z), K = F.K, IMP = F.IMP, kit = F.kit;
  const mat = kit.mat, mesh = kit.mesh, em = kit.em, bu = kit.bu;
  const C0 = () => F.ctx();
  const now = () => J.Game.time;
  const AUR = [0x7dffd0, 0x8aa8ff, 0xc88aff, 0xffa0e0], aurC = () => AUR[(Math.random() * 4) | 0];

  /* ---------- infrastruktur ---------- */
  /* stun dengan batas: tidak bisa ditumpuk (jeda 2,5 dtk setelah stun selesai) */
  F.stunLim = function (m, t) { if (now() < (m._stunNext || 0)) return false; m._stunNext = now() + t + 2.5; C0().Monsters.applyCC(m, 'stun', t); return true; };
  /* recast: skill yang bisa ditekan lagi saat cooldown berjalan */
  F.rc = null;
  F.openRecast = function (slot, el, win, fn, label) { this.rc = { slot: slot, id: el.id, until: now() + win, fn: fn }; if (label) C0().UI.toast(label + ' (tekan lagi)', 'good'); };
  F.recast = function (slot, el) {
    const r = this.rc; if (!r || r.slot !== slot || r.id !== el.id || now() > r.until) return false;
    this.rc = null; try { r.fn(); } catch (e) { console.error('[Fusion recast]', e); } return true;
  };
  /* arah yang sama dengan bidikan (kamera) */
  F.aimDir = function () { const a = C0().Combat.aim(); return a.dir; };
  F.blink = function (dir, dist, col) {
    const Pl = C0().Player, P = Pl.pos, ox = P.x, oz = P.z; let d = dist;
    while (d > 0.5 && !(gh(ox + dir.x * d, oz + dir.z * d) > J.Config.walkableMin + 0.2)) d -= 1;
    if (d < 0.5) return false;
    const nx = ox + dir.x * d, nz = oz + dir.z * d, v = V();
    v.bolt(new T.Vector3(ox, P.y + 1, oz), new T.Vector3(nx, gh(nx, nz) + 1, nz), { color: col, width: 0.18, segs: 8, jit: 0.6, branches: 2, life: 0.3 });
    v.burst(ox, P.y + 1, oz, { n: 12, speed: 6, life: 0.5, s0: 0.5, s1: 0.04, c0: col, tex: 'spark', g: 0 }); v.burst(nx, gh(nx, nz) + 1, nz, { n: 12, speed: 6, life: 0.5, s0: 0.5, s1: 0.04, c0: col, tex: 'spark', g: 0 });
    F.rect(ox, oz, dir.x, dir.z, d, 2.4, function (m) { F.shock(m, 1.5, 0.12); });
    P.x = nx; P.z = nz; Pl.pos.y = Math.max(Pl.pos.y, gh(nx, nz)); return true;
  };
  /* arc lompat pemain */
  F.leap = function (tx, tz, dur, h, onLand) {
    const Pl = C0().Player, sx = Pl.pos.x, sz = Pl.pos.z, sy = Pl.pos.y; this.lock(dur + 0.1); Pl.grounded = false; let tt = 0;
    this.zone(dur, function (dt) { tt += dt; const u = clamp(tt / dur, 0, 1); Pl.pos.x = sx + (tx - sx) * u; Pl.pos.z = sz + (tz - sz) * u; Pl.pos.y = sy + (gh(tx, tz) - sy) * u + Math.sin(u * Math.PI) * h; Pl.vy = 0; },
      function () { Pl.pos.y = gh(Pl.pos.x, Pl.pos.z); Pl.vy = 0; Pl.grounded = true; if (onLand) onLand(Pl.pos.x, Pl.pos.z); });
  };

  /* ---------- MODE ULT (variasi ultimate) ---------- */
  F.ultMode = { magma: 0, stormspark: 0, badai: 0 };
  const VAR = {
    magma: ['Lava Flood', 'Core Eruption'], stormspark: ['Area Control', 'Burst & Chaos'], badai: ['Area Lock', 'Burst & Chaos']
  };
  F.VAR = VAR;
  let chip = null;
  F.syncChip = function () {
    if (!chip) {
      chip = document.createElement('button'); chip.id = 'ultMode'; chip.type = 'button'; chip.style.display = 'none';
      chip.addEventListener('pointerdown', function (ev) { ev.preventDefault(); const k = F.curKey(); if (!k || !VAR[k]) return; F.ultMode[k] = 1 - F.ultMode[k]; chip.textContent = 'ULT: ' + VAR[k][F.ultMode[k]]; C0().UI.toast('Mode Ultimate: ' + VAR[k][F.ultMode[k]], 'good'); });
      const h = document.getElementById('hud'); if (h) h.appendChild(chip);
    }
    const k = this.curKey(), show = !!(k && VAR[k]);
    if (show) { const t = 'ULT: ' + VAR[k][this.ultMode[k]]; if (chip.textContent !== t) chip.textContent = t; }
    if (chip.style.display !== (show ? 'block' : 'none')) chip.style.display = show ? 'block' : 'none';
  };
  F.curKey = function () { const e = C0() && C0().Combat && C0().Combat.element; return e && e.indexOf('fusion_') === 0 ? this.keyOf(e) : null; };
  const origUpdate = F.update;
  let chipT = 0;
  F.update = function (dt) { origUpdate.call(F, dt); chipT -= dt; if (chipT <= 0) { chipT = 0.25; try { F.syncChip(); } catch (e) { } } if (this.aurU && this.aurU.t > 0) this.aurU.t -= dt; };

  /* ---------- refleksi Aurora ---------- */
  F.aurU = null;
  F.onHurt = function (m, amount, elId) {
    const u = this.aurU; if (!u || u.t <= 0 || u.busy || !elId || elId.indexOf('fusion_') !== 0 || this.keyOf(elId) !== 'aurora') return;
    if (Math.hypot(m.pos.x - u.x, m.pos.z - u.z) > u.R) return;
    if (now() < (u.next || 0) || (u.budget || 0) <= 0) return;
    u.next = now() + 0.25; u.budget--; u.busy = true;
    try {
      const cand = []; F.enemies(function (o) { if (o !== m && !o.dead && Math.hypot(o.pos.x - m.pos.x, o.pos.z - m.pos.z) < 9) cand.push(o); });
      cand.sort(function (a, b) { return Math.hypot(a.pos.x - m.pos.x, a.pos.z - m.pos.z) - Math.hypot(b.pos.x - m.pos.x, b.pos.z - m.pos.z); });
      cand.slice(0, 3).forEach(function (o) {
        V().bolt(new T.Vector3(m.pos.x, m.pos.y + 1.3, m.pos.z), new T.Vector3(o.pos.x, o.pos.y + 1.3, o.pos.z), { color: aurC(), width: 0.14, segs: 8, jit: 0.5, branches: 1, life: 0.3 });
        C0().Monsters.hurt(o, { amount: Math.max(1, Math.round(amount * 0.4)), crit: false }, 'ice', null, { x: m.pos.x, z: m.pos.z }); F.slow(o, 1.5, 0.7); IMP.aurora(o.pos.x, o.pos.y + 1.2, o.pos.z, 0.5);
      });
      if (cand.length) F.snd('aurora', 'hit', 0.5);
    } finally { u.busy = false; }
  };

  /* =======================================================
     PLASMA — Supernova Rail (tambahan: petir inti, cincin, gelombang kejut, ledakan)
     ======================================================= */
  const plasmaUlt0 = K.plasma.ult;
  K.plasma.ult = function (c) {
    plasmaUlt0.call(this, c);
    const self = this, v = V(), el = c.el, P = c.P, dx = c.dir.x, dz = c.dir.z, ox = P.x + dx * 2.2, oz = P.z + dz * 2.2, oy = P.y + 1.7, len = 30;
    const hot = new T.Group(); hot.position.set(ox, oy, oz); F.spr(hot, 'glow', 0xfff0c0, 1, 0.6); const halo2 = F.spr(hot, 'flame', 0xff7aa0, 1, 0.4);
    v.add(hot, 1.75, function (o, k) { o.children[0].scale.setScalar(1 + k * 7); halo2.scale.setScalar(2 + k * 9); halo2.material.rotation += 0.15; });
    const tk = F.ticker(0.07);
    F.zone(1.7, function (dt, t, k) {
      if (tk(dt)) { const a = new T.Vector3(ox + rand(-1, 1), oy + rand(-1, 1), oz + rand(-1, 1)), r = 1.2 + 2.6 * k, b = new T.Vector3(ox + rand(-r, r), oy + rand(-r, r), oz + rand(-r, r)); v.bolt(a, b, { color: Math.random() < 0.5 ? 0xffe9a8 : 0xff9be0, width: 0.07 + 0.05 * k, segs: 5, jit: 0.5, branches: 1, life: 0.18 }); }
    });
    this.after(0.4, function () { v.ringWave(ox, oz, 0.5, 6, 0xff9be0, 0.6, { opacity: 0.7 }); });
    this.after(1.0, function () { v.ringWave(ox, oz, 0.5, 9, 0xffd0f0, 0.6, { opacity: 0.7 }); v.sfx('charge', 0.8); });
    this.after(1.72, function () {
      v.sfx('zap', 1); v.sfx('boom', 0.8); F.ring(ox, oz, 0.5, 14, 0xff9be0, 0.7, 0.9); F.ring(ox, oz, 0.5, 8, 0xffffff, 0.5, 0.9); F.stamp(ox, oz, 4, 'scorch', 0xff9be0, 4, 0.7);
      for (let i = 0; i < 6; i++) { const t = 4 + i * 4.5, x = ox + dx * t, z = oz + dz * t; F.ring(x, z, 0.4, 5, 0xff6fd0, 0.45, 0.6); v.bolt(new T.Vector3(x, oy, z), new T.Vector3(x + rand(-3, 3), oy + rand(-2, 4), z + rand(-3, 3)), { color: 0xffe9a8, width: 0.1, segs: 6, jit: 0.6, branches: 1, life: 0.25 }); }
      let far = null, fd = 0;
      F.rect(ox, oz, dx, dz, len, 4, function (m, al) { IMP.plasma(m.pos.x, m.pos.y + 1.2, m.pos.z, 1.3); F.ring(m.pos.x, m.pos.z, 0.4, 5, 0xffe9a8, 0.4, 0.8); self.snd('plasma', 'hit', 0.6); if (al > fd) { fd = al; far = m; } });
      const ex = ox + dx * (far ? fd : len), ez = oz + dz * (far ? fd : len);
      IMP.plasma(ex, gh(ex, ez) + 1, ez, 1.6); F.ring(ex, ez, 0.5, 11, 0xffd0f0, 0.7, 0.9); F.stamp(ex, ez, 3.4, 'scorch', 0xff9be0, 4, 0.7); v.flash('#ffe9f8', 0.3, 0.35);
      F.circ(ex, ez, 6, function (m) { self.hit(m, 0.9, el, { burn: { t: 3, dps: 0.2 } }, { x: ex, z: ez }); F.push(m, ex, ez, 6); });
    });
  };

  /* =======================================================
     KABUT BEKU — Rime Domain
     ======================================================= */
  K.kabutbeku.ult = function (c) {
    const el = c.el, sk = c.sk, self = this, v = V(), x = c.P.x, z = c.P.z, y0 = gh(x, z), R = sk.radius, LIFE = 9;
    v.sfx('charge', 0.6); v.flash('#d0f0ff', 0.14, 0.3); F.ring(x, z, 0.5, R * 1.2, 0xbfe8ff, 0.9, 0.8); F.stamp(x, z, R, 'frost', 0xffffff, LIFE + 1, 0.85); this.snd('kabutbeku', 'ult');
    V().telegraph('circle', x, z, R, 0, 0.6);
    const mc = F.mistCloud; const tag = new Set();
    mc(x, z, R, LIFE, function (dt, t) {
      if (Math.random() < dt * 14) { const a = rand(0, TAU), r = rand(0, R); em(x + Math.cos(a) * r, y0 + rand(5, 9), z + Math.sin(a) * r, { vx: 1, vy: -2.5, vz: 0.4, life: 2, s0: 0.2, s1: 0.1, c0: 0xffffff, tex: 'glow', a0: 0.8 }); }
    });
    const tk = F.ticker(0.5), t1 = F.ticker(1);
    F.zone(LIFE, function (dt, t) {
      const fade = t > LIFE - 2 ? clamp((LIFE - t) / 2, 0, 1) : 1;          // efek memudar perlahan di 2 dtk terakhir
      const f = 1 - (1 - Math.max(0.35, 0.7 - t * 0.04)) * fade;             // 0.35 (maks) .. 1 (hilang)
      F.circ(x, z, R, function (m) {
        F.slow(m, 0.7, f); m.rimeT = 0.7; if (fade > 0.3) F.vuln(m, 0.8, 0.1);
        if (!tag.has(m) && !m.dead) { tag.add(m); F.iceGrow(m, self); }
      });
      if (tk(dt) && fade > 0.3) F.circ(x, z, R, function (m) { m.atkCd = Math.max(m.atkCd, 0.4); });
      if (t1(dt)) { F.circ(x, z, R, function (m) { self.hit(m, 0.45, el, null, { x: x, z: z }); F.iceGrow(m, self); V().burst(m.pos.x, m.pos.y + 1, m.pos.z, { n: 4, speed: 2, life: 0.8, s0: 0.3, s1: 0.04, c0: 0xdff8ff, tex: 'shard', g: 2 }); }); v.sfx('crack', 0.25); }
    }, function () {
      v.sfx('crack', 1); v.flash('#d0f0ff', 0.2, 0.3); v.shake(0.4, 0.6); self.snd('kabutbeku', 'ultHit'); F.ring(x, z, 0.5, R * 1.3, 0xffffff, 0.7, 0.9);
      F.circ(x, z, R, function (m) { self.hit(m, sk.mul, el, { freeze: 2.0 }, { x: x, z: z }); F.iceGrow(m, self); });
      v.burst(x, y0 + 1, z, { n: 28, speed: 11, life: 1.0, s0: 0.4, s1: 0.04, c0: 0xdff8ff, tex: 'shard', g: 8, spin: 6 });
    });
  };

  /* =======================================================
     AURORA — Solar Flare Lance (S1), Polar Step (S2 diperkuat), Aurora Borealis (ult + pantulan)
     ======================================================= */
  K.aurora.s1 = function (c) {
    const el = c.el, sk = c.sk, self = this, v = V(), P = c.P, dx = c.dir.x, dz = c.dir.z, trail = [];
    const key = el.id + ':s1', cdKey = key; let cdCut = 0, lastCut = 0, speedLast = 0;
    v.sfx('zap', 0.9); v.flash('#d8fff0', 0.12, 0.12); v.shake(0.12, 0.25);
    this.shoot({ el: el, x: P.x + dx, z: P.z + dz, dx: dx, dz: dz, speed: 46, range: 32, r: 1.3, pierce: true, h: 1.5,
      build: function (g) {
        g.add(mesh(new T.ConeGeometry(0.34, 3.4, 6).rotateX(Math.PI / 2), V().lit(0xffffff, V().tex('ice'), { emissive: 0x7dffd0, emissiveIntensity: 0.9, roughness: 0.1, transparent: true, opacity: 0.95 }), 0, 0, 1.2));
        g.add(mesh(new T.CylinderGeometry(0.1, 0.1, 5, 6, 1, true).rotateX(Math.PI / 2), mat(0xffffff, 0.9, 'glow'), 0, 0, -0.6));
        const rs = [0, 1, 2].map(function (i) { const r = mesh(new T.TorusGeometry(0.5 + i * 0.1, 0.04, 5, 16), mat(AUR[i], 0.85, 'glow'), 0, 0, -0.8 + i * 0.9); g.add(r); return r; });
        F.spr(g, 'glow', 0x7dffd0, 3, 0.6); F.spr(g, 'glow', 0xc88aff, 2, 0.5);
        let ta = 0;
        return function (p, dt, t) { rs.forEach(function (r, i) { r.rotation.z += dt * (8 + i * 3); }); ta += dt; if (ta > 0.05) { ta = 0; trail.push({ x: p.x, z: p.z, t: 4 }); F.stamp(p.x, p.z, 1.6, 'frost', aurC(), 4, 0.6, rand(0, TAU)); } em(p.x, p.y + rand(-0.3, 0.3), p.z, { vy: rand(0, 1.5), life: 0.9, s0: 0.5, s1: 0.04, c0: aurC(), tex: 'glow', a0: 0.9 }); };
      },
      onHit: function (p, m) { self.hit(m, sk.mul, el, null, { x: p.x, z: p.z }); F.shock(m, 2, 0.15); F.slow(m, 2, 0.6); IMP.aurora(m.pos.x, m.pos.y + 1.2, m.pos.z, 0.9); self.snd('aurora', 'hit', 0.6); },
      onEnd: function (p) { IMP.aurora(p.x, p.y, p.z, 0.6); }
    });
    // jejak cahaya 4 dtk: melewatinya memotong cooldown S1 (maks 4 dtk per cast) + sprint singkat
    const Pl = C0().Player, Cmb = C0().Combat; let tk = F.ticker(0.1);
    F.zone(4.6, function (dt) {
      for (const q of trail) q.t -= dt;
      if (!tk(dt)) return;
      let on = false; for (const q of trail) { if (q.t > 0 && Math.hypot(q.x - Pl.pos.x, q.z - Pl.pos.z) < 2.0) { on = true; break; } }
      if (!on) return;
      if (cdCut < 4 && (Cmb.cd[cdKey] || 0) > 0.2) { const cut = Math.min(0.6, 4 - cdCut); Cmb.cd[cdKey] = Math.max(0, Cmb.cd[cdKey] - cut); cdCut += cut; V().burst(Pl.pos.x, Pl.pos.y + 1, Pl.pos.z, { n: 4, speed: 3, life: 0.5, s0: 0.4, s1: 0.04, c0: aurC(), tex: 'glow' }); }
      if (now() - speedLast > 2.0 && !(Pl.boostT > 0.3)) { speedLast = now(); Pl.boostT = 1.6; Pl.boostF = 1.28; }
    });
  };
  const aurDashTick0 = K.aurora.dashTick;
  K.aurora.dashTick = function (el, d, dt) {
    aurDashTick0.call(this, el, d, dt); const P = C0().Player.pos;
    d.rib = (d.rib || 0) + dt; if (d.rib > 0.05) { d.rib = 0; F.stamp(P.x, P.z, 1.5, 'frost', aurC(), 2.5, 0.55, rand(0, TAU)); for (let i = 0; i < 3; i++) em(P.x - d.dir.x * i * 0.6, P.y + 0.6 + i * 0.5, P.z - d.dir.z * i * 0.6, { life: 0.8, s0: 0.9, s1: 0.1, c0: AUR[i], tex: 'streak', a0: 0.7, rot: Math.atan2(d.dir.x, d.dir.z) }); }
  };
  const aurUlt0 = K.aurora.ult;
  K.aurora.ult = function (c) {
    aurUlt0.call(this, c);
    // pantulan cahaya: serangan Aurora yang mengenai musuh di area memantul ke musuh dekatnya (maks 3 target, 0,25 dtk antar-pantulan, 14 pantulan per ult)
    this.aurU = F.aurU = { x: c.tgt.x, z: c.tgt.z, R: c.sk.radius, t: 7.9, budget: 14, next: 0 };
  };

  /* =======================================================
     STORMSPARK — Volt Dash (S1) + recast blink; Skybreaker Maelstrom (2 variasi)
     ======================================================= */
  K.stormspark.dashStart = function (el, d) {
    const P = C0().Player.pos; d.tr = []; d.ac = 0; F.rc = null;
    V().burst(P.x, P.y + 1, P.z, { n: 18, speed: 8, life: 0.5, s0: 0.5, s1: 0.04, c0: 0xfff07a, tex: 'spark', g: 0 }); V().flash('#e8fff6', 0.1, 0.1); V().sfx('zap', 0.8);
    // pusaran angin di sekeliling selama dash
    const g = new T.Group(); for (let i = 0; i < 2; i++) { const m = mesh(new T.CylinderGeometry(0.9 - i * 0.3, 0.3, 3.2, 12, 1, true).rotateX(Math.PI / 2), mat(i ? 0xfff07a : 0xb8ffe8, 0.5, 'wind'), 0, 0, 0); g.add(m); }
    g.rotation.y = Math.atan2(d.dir.x, d.dir.z); g.position.set(P.x, P.y + 1, P.z); const Pl = C0().Player;
    V().add(g, 0.45, function (o, k, dt) { o.position.set(Pl.pos.x, Pl.pos.y + 1, Pl.pos.z); o.children.forEach(function (m, i) { m.rotation.y += dt * 18; m.material.opacity = 0.5 * (1 - k); }); }, function () { g.children.forEach(function (m) { m.material.dispose(); }); });
  };
  K.stormspark.dashTick = function (el, d, dt) {
    const P = C0().Player.pos; d.ac += dt;
    em(P.x + rand(-0.4, 0.4), P.y + rand(0.3, 2), P.z + rand(-0.4, 0.4), { vx: -d.dir.x * 5, vz: -d.dir.z * 5, life: 0.4, s0: 0.4, s1: 0.04, c0: Math.random() < 0.5 ? 0xfff07a : 0xb8ffe8, tex: 'spark' });
    F.circ(P.x, P.z, 2.0, function (m) { F.slow(m, 2, 0.6); F.shock(m, 1.5, 0.12); });
    if (d.ac > 0.06) { d.ac = 0; d.tr.push({ x: P.x, z: P.z }); }
  };
  K.stormspark.dashEnd = function (el, d) {
    const self = this, Pl = C0().Player, pts = d.tr || [], v = V(); v.sfx('whoosh', 0.7);
    if (pts.length) {
      const strip = pts.filter(function (p, i) { return i % 2 === 0; }); strip.forEach(function (p, i) { if (i % 2 === 0) F.stamp(p.x, p.z, 1.6, 'scorch', 0xb8ffe8, 3.5, 0.55, rand(0, TAU)); });
      const tk = F.ticker(0.35);
      F.zone(3.2, function (dt) {
        if (tk(dt)) for (const p of strip) F.circ(p.x, p.z, 1.7, function (m) { self.hit(m, 0.28, el, null, null); F.slow(m, 0.6, 0.55); F.shock(m, 1, 0.1); });
        if (Math.random() < dt * 22) { const p = strip[(Math.random() * strip.length) | 0]; em(p.x, gh(p.x, p.z) + 0.3, p.z, { vx: rand(-2, 2), vy: rand(0.5, 2), vz: rand(-2, 2), life: 0.5, s0: 0.35, s1: 0.04, c0: 0xfff07a, tex: 'spark' }); }
      });
    }
    const dir = d.dir.clone();
    F.openRecast('s1', el, 2.2, function () {
      const aim = F.aimDir(); if (F.blink(aim, 7, 0xfff07a)) { self.snd('stormspark', 'ultHit', 0.5); v.flash('#e8fff6', 0.1, 0.1); }
    }, 'Volt Dash: blink');
  };

  function strikeEnemy(self, el, m, mul, col) {
    const x = m.pos.x, z = m.pos.z; J.Skills.strikeAt(x, z, { branches: 3, width: 0.24, scorch: 1.6, color: col });
    F.circ(x, z, 2.8, function (o) { self.hit(o, mul, el, null, { x: x, z: z }); F.shock(o, 1.5, 0.15); F.stunLim(o, 0.35); });
  }
  /* zona badai bergaya Area Control: tarik 1,6 dtk ↔ dorong 1,6 dtk, petir memprioritaskan musuh di dalam area */
  function areaControl(c, o) {
    const el = c.el, sk = c.sk, self = F, v = V(), x = c.tgt.x, z = c.tgt.z, R = sk.radius, LIFE = o.life, y0 = gh(x, z);
    v.telegraph('circle', x, z, R, 0, 0.8); v.sfx('whoosh', 0.8); F.snd(o.key, 'ult');
    F.after(0.7, function () {
      v.flash('#10182a', 0.25, 0.5);
      F.vortex(c, x, z, R * 0.9, LIFE, { layers: 4, h: 15, col: o.cols, tex: ['wind', 'cloud', 'wind', 'streak'], pull: 0, swirl: 2.2, mul: 0.0001, tick: 99, slow: 0.65, ps: 0.4, pc: o.cols });
      F.stamp(x, z, R, 'scorch', o.cols[0], LIFE, 0.45);
      const tp = F.ticker(0.9), ts = F.ticker(0.25); let phase = 1;
      F.zone(LIFE, function (dt, t) {
        phase = Math.floor(t / 1.6) % 2 ? -1 : 1;
        F.circ(x, z, R, function (m) { F.slow(m, 0.5, 0.6); if (phase > 0) F.pull(m, x, z, 7 * dt, 1.5); else F.push(m, x, z, 7); });
        if (ts(dt)) F.circ(x, z, R, function (m) { self.hit(m, sk.mul * 0.12, el, null, { x: x, z: z }); });
        if (tp(dt)) { let best = null, bd = 1e9; F.circ(x, z, R, function (m) { const d = Math.hypot(m.pos.x - x, m.pos.z - z) + Math.random() * 3; if (d < bd) { bd = d; best = m; } }); if (best) strikeEnemy(self, el, best, sk.mul * 0.55, o.cols[1]); else { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R; J.Skills.strikeAt(x + Math.cos(a) * r, z + Math.sin(a) * r, { branches: 2, width: 0.2, color: o.cols[1] }); } v.flash('#cfe0ff', 0.08, 0.1); v.shake(0.1, 0.2); }
      }, function () {
        J.Skills.strikeAt(x, z, { branches: 5, width: 0.45, scorch: 4, big: true, h: 40 }); v.flash('#ffffff', 0.35, 0.4); v.shake(0.6, 0.8); F.snd(o.key, 'ultHit', 1); F.ring(x, z, 0.5, R * 1.2, o.cols[0], 0.8, 0.9);
        F.circ(x, z, R * 0.85, function (m) { self.hit(m, sk.mul * 1.8, el, null, { x: x, z: z }); F.stunLim(m, 0.9); F.shock(m, 2.5, 0.2); });
      });
    });
  }
  /* Burst & Chaos: tanda peringatan -> ledakan petir; angin mendorong musuh keluar; bisa dihindari */
  function burstChaos(c, o) {
    const el = c.el, sk = c.sk, self = F, v = V(), x = c.tgt.x, z = c.tgt.z, R = sk.radius, LIFE = o.life, y0 = gh(x, z);
    v.telegraph('circle', x, z, R, 0, 0.8); v.sfx('whoosh', 0.8); F.snd(o.key, 'ult');
    F.after(0.7, function () {
      v.flash('#10182a', 0.25, 0.5); F.stamp(x, z, R, 'scorch', o.cols[0], LIFE, 0.4);
      const cl = new T.Group(); cl.position.set(x, y0 + 24, z);
      const cs = [0, 1, 2].map(function (i) { const m = mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat(0x2a3550, 0.75, 'cloud', false), 0, i * 1.2, 0, R * 2.4 - i * 3, 1, R * 2.4 - i * 3); m.material.blending = T.NormalBlending; cl.add(m); return m; });
      v.add(cl, LIFE + 1, function (ob, k, dt, t) { const f = clamp(t / 0.8, 0, 1) * clamp((LIFE + 1 - t) / 1, 0, 1); cs.forEach(function (m, i) { m.rotation.y += dt * (0.5 + i * 0.3) * (i % 2 ? -1 : 1); m.material.opacity = 0.75 * f; }); }, function () { cs.forEach(function (m) { m.material.dispose(); }); });
      const tb = F.ticker(1.15), rain = F.ticker(0.04);
      F.zone(LIFE, function (dt, t) {
        F.circ(x, z, R, function (m) { F.push(m, x, z, 2.2 * 0 + 0); const dx = m.pos.x - x, dz = m.pos.z - z, d = Math.hypot(dx, dz) || 1; C0().Monsters.shift(m, dx / d * 2.2 * dt, dz / d * 2.2 * dt); F.slow(m, 0.5, 0.75); });
        if (rain(dt)) for (let i = 0; i < 4; i++) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R; em(x + Math.cos(a) * r, y0 + rand(12, 20), z + Math.sin(a) * r, { vx: 4, vy: -24, vz: 1, life: 0.55, s0: 0.12, s1: 0.12, c0: o.cols[0], tex: 'streak', a0: 0.6, rot: 0.2 }); }
        if (tb(dt)) {
          const n = 3 + (t > LIFE * 0.6 ? 1 : 0);
          for (let i = 0; i < n; i++) {
            const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R * 0.9, ix = x + Math.cos(a) * r, iz = z + Math.sin(a) * r, BR = 4.2;
            v.telegraph('circle', ix, iz, BR, 0, 1.0); v.stamp(ix, iz, BR, 'tgFill', o.cols[1], 1.0, 0.35);
            F.after(1.0, function () {
              J.Skills.strikeAt(ix, iz, { branches: 4, width: 0.32, scorch: 2.2, color: o.cols[1], big: true }); v.shake(0.2, 0.25); v.sfx('thunder', 0.5); F.ring(ix, iz, 0.4, BR + 1, o.cols[0], 0.5, 0.8);
              F.circ(ix, iz, BR, function (m) { self.hit(m, sk.mul * 1.2, el, null, { x: ix, z: iz }); F.shock(m, 2, 0.18); F.push(m, ix, iz, 9); if (Math.hypot(m.pos.x - ix, m.pos.z - iz) < BR * 0.4) F.stunLim(m, 0.4); });
            });
          }
          F.ring(x, z, 0.5, R, o.cols[0], 0.9, 0.35);
        }
      }, function () { v.flash('#ffffff', 0.3, 0.4); v.shake(0.5, 0.7); F.snd(o.key, 'ultHit', 1); F.ring(x, z, 0.5, R * 1.2, o.cols[0], 0.8, 0.9); F.circ(x, z, R * 0.8, function (m) { self.hit(m, sk.mul * 1.4, el, null, { x: x, z: z }); F.push(m, x, z, 8); }); });
    });
  }
  K.stormspark.ult = function (c) { const o = { key: 'stormspark', life: 8, cols: [0xb8ffe8, 0xfff07a] }; if (F.ultMode.stormspark === 0) areaControl(c, o); else burstChaos(c, o); };

  /* =======================================================
     BADAI — Squall Lance (S1), Cloudburst Leap + Downpour (S2), Cataclysmic Tempest (2 variasi)
     ======================================================= */
  K.badai.s1 = function (c) {
    const el = c.el, sk = c.sk, self = this, h = { x: c.P.x + c.dir.x * 0.9, z: c.P.z + c.dir.z * 0.9 };
    V().sfx('whoosh', 0.8); V().shake(0.1, 0.2);
    this.shoot({ el: el, x: h.x, z: h.z, dx: c.dir.x, dz: c.dir.z, speed: 30, range: 24, r: 1.5, h: 1.3, pierce: true,
      build: function (g) {
        const w = mesh(new T.ConeGeometry(0.7, 3.2, 8, 1, true).rotateX(Math.PI / 2), mat(0x6fb4ff, 0.6, 'water'), 0, 0, 1); g.add(w);
        const w2 = mesh(new T.CylinderGeometry(0.9, 0.3, 3.4, 12, 1, true).rotateX(Math.PI / 2), mat(0xcfe8ff, 0.45, 'wind'), 0, 0, 0); g.add(w2);
        const sp = F.spr(g, 'spark', 0xfff07a, 1.2, 0.9); F.spr(g, 'glow', 0x4f9bff, 2.2, 0.5);
        return function (p, dt, t) { w.rotation.z += dt * 10; w2.rotation.z -= dt * 14; sp.material.rotation += dt * 14; em(p.x - c.dir.x, p.y + rand(-0.4, 0.4), p.z - c.dir.z, { vx: rand(-1, 1), vy: rand(0, 2), vz: rand(-1, 1), life: 0.7, s0: 0.35, s1: 0.1, c0: 0x9fd0ff, tex: 'drop', g: 6 }); em(p.x, p.y, p.z, { life: 0.6, s0: 0.5, s1: 1.3, c0: 0xdfeeff, tex: 'smoke', add: false, a0: 0.3 }); };
      },
      onHit: function (p, m) {
        const soaked = m.wetT > 0, charged = !!m.fshock;
        self.hit(m, sk.mul, el, null, { x: p.x, z: p.z }); F.wet(m, 5); IMP.badai(m.pos.x, m.pos.y + 1, m.pos.z, 1);
        if (soaked || charged) { F.stunLim(m, 0.6); F.shock(m, 2, 0.2); J.Skills.strikeAt(m.pos.x, m.pos.z, { branches: 2, width: 0.18, scorch: 1.2 }); } else F.push(m, c.P.x, c.P.z, -9 * -1);
        self.snd('badai', 'hit', 0.6);
      }
    });
  };
  K.badai.dashStart = null; K.badai.dashTick = null; K.badai.dashEnd = null;
  K.badai.s2 = function (c) {
    const el = c.el, sk = c.sk, self = this, v = V(), P = c.P, Pl = C0().Player, tgt = c.aim.target;
    let tx = tgt ? tgt.pos.x - c.dir.x * 3 : P.x + c.dir.x * 11, tz = tgt ? tgt.pos.z - c.dir.z * 3 : P.z + c.dir.z * 11;
    const dd = Math.hypot(tx - P.x, tz - P.z); if (dd > 13) { tx = P.x + (tx - P.x) / dd * 13; tz = P.z + (tz - P.z) / dd * 13; }
    if (!(gh(tx, tz) > J.Config.walkableMin + 0.2)) { tx = P.x + c.dir.x * 5; tz = P.z + c.dir.z * 5; }
    v.sfx('whoosh', 0.9); v.burst(P.x, P.y + 0.4, P.z, { n: 12, speed: 6, life: 0.6, s0: 0.5, s1: 1.2, c0: 0xcfe8ff, tex: 'smoke', add: false, a0: 0.4 });
    const ox = P.x, oz = P.z;
    F.leap(tx, tz, 0.55, 4.5, function (lx, lz) {
      const y = gh(lx, lz); J.Skills.strikeAt(lx, lz, { branches: 3, width: 0.26, scorch: 2, color: 0xfff07a }); v.shake(0.3, 0.4); v.flash('#e0eaff', 0.15, 0.2); self.snd('badai', 'ultHit', 0.7);
      F.ring(lx, lz, 0.4, 7, 0x9fd0ff, 0.6, 0.9); IMP.badai(lx, y + 0.5, lz, 1.4);
      F.circ(lx, lz, 5.5, function (m) { self.hit(m, sk.mul, el, null, { x: lx, z: lz }); F.shock(m, 2.5, 0.2); F.wet(m, 6); F.push(m, lx, lz, 8); });
      // awan kecil + hujan (Downpour): membasahi musuh, melambatkan, dan memberi sprint bagi pemain di dalam area
      const R = 6, cg = new T.Group(); cg.position.set(lx, y + 9, lz); const cs = [0, 1].map(function (i) { const m = mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat(0x3a4560, 0.7, 'cloud', false), 0, i * 0.8, 0, R * 1.6 - i * 2, 1, R * 1.6 - i * 2); m.material.blending = T.NormalBlending; cg.add(m); return m; });
      v.add(cg, 5.5, function (o, k, dt, t) { const f = clamp(t / 0.4, 0, 1) * clamp((5.5 - t) / 0.8, 0, 1); cs.forEach(function (m, i) { m.rotation.y += dt * (0.6 + i * 0.3); m.material.opacity = 0.7 * f; }); }, function () { cs.forEach(function (m) { m.material.dispose(); }); });
      F.stamp(lx, lz, R, 'cloud', 0x9fb4d8, 5, 0.35);
      const rain = F.ticker(0.04), tk = F.ticker(0.5);
      F.zone(5, function (dt, t) {
        if (rain(dt)) for (let i = 0; i < 3; i++) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R; em(lx + Math.cos(a) * r, y + rand(5, 9), lz + Math.sin(a) * r, { vx: 3, vy: -22, vz: 1, life: 0.4, s0: 0.1, s1: 0.1, c0: 0xcfe8ff, tex: 'streak', a0: 0.6, rot: 0.2 }); }
        F.circ(lx, lz, R, function (m) { F.wet(m, 3); F.slow(m, 0.6, 0.75); m.atkCd = Math.max(m.atkCd, 0.25); });
        if (Math.hypot(Pl.pos.x - lx, Pl.pos.z - lz) < R && !(Pl.boostT > 0.3)) { Pl.boostT = 1.0; Pl.boostF = 1.3; }
        if (tk(dt)) F.circ(lx, lz, R, function (m) { self.hit(m, 0.2, el, null, null); });
      });
      F.openRecast('s2', el, 2.5, function () { const bd = { x: -c.dir.x, z: -c.dir.z }; F.blink(bd, 7, 0x9fd0ff); v.sfx('whoosh', 0.7); }, 'Cloudburst Leap: backstep');
    });
  };
  K.badai.ult = function (c) { const o = { key: 'badai', life: 8, cols: [0x6fb4ff, 0xfff07a] }; if (F.ultMode.badai === 0) areaControl(c, o); else burstChaos(c, o); };

  /* =======================================================
     MAGMA — Pyroclastic Cataclysm: Lava Flood / Core Eruption
     ======================================================= */
  const lavaTex = () => V().lit(0xffffff, V().magmaTex(false), { emissive: 0xff5a14, emissiveIntensity: 1 });
  function fallingRock(self, el, ix, iz, mul, r) {
    const v = V(), iy = gh(ix, iz), mt = new T.Group(); mt.position.set(ix, iy + 24, iz);
    const rk = mesh(new T.IcosahedronGeometry(0.7, 1), lavaTex(), 0, 0, 0); mt.add(rk); F.spr(mt, 'glow', 0xff6a1a, 3.2, 0.6);
    v.telegraph('circle', ix, iz, r, 0, 0.7); v.stamp(ix, iz, r, 'tgFill', 0xff6a1a, 0.7, 0.45);
    v.add(mt, 0.7, function (o, k) { o.position.y = iy + 24 * (1 - k * k); rk.rotation.x += 0.2; }, function () { rk.material.dispose(); IMP.magma(ix, iy, iz, 0.8); self.snd('magma', 'hit', 0.5); F.circ(ix, iz, r, function (m) { self.hit(m, mul, el, { burn: { t: 2, dps: 0.15 } }, { x: ix, z: iz }); F.push(m, ix, iz, 4); }); });
  }
  K.magma.ult = function (c) {
    const el = c.el, sk = c.sk, self = this, v = V(), x = c.P.x, z = c.P.z, R = sk.radius, y0 = gh(x, z);
    if (F.ultMode.magma === 0) {
      /* ===== Variasi 1: Lava Flood ===== */
      const LIFE = 7.5; this.lock(0.9); v.sfx('rumble', 1); v.shake(0.4, 1.0); v.telegraph('circle', x, z, R, 0, 0.8);
      this.after(0.8, function () {
        self.snd('magma', 'ultHit', 1); v.flash('#ffa060', 0.22, 0.4); v.shake(0.5, 0.9);
        F.stamp(x, z, R * 1.05, 'scorch', 0xffffff, LIFE + 1, 0.55); F.stamp(x, z, R, 'crack', 0xff7a20, LIFE + 1, 1, 0.3);
        for (let i = 0; i < 3; i++) F.ring(x, z, 0.5, R * (0.5 + 0.4 * i), 0xff6a1a, 0.9 + i * 0.3, 0.85);
        for (let i = 0; i < 7; i++) { const a = i * 0.9 + rand(0, 0.5); F.lavaPool(x + Math.cos(a) * R * (0.25 + 0.5 * (i % 3) / 2), z + Math.sin(a) * R * (0.25 + 0.5 * (i % 3) / 2), 3.4, LIFE - 0.5, el, self, 0.25); }
        const t1 = F.ticker(0.55), t2 = F.ticker(0.5), asht = F.ticker(0.05);
        F.zone(LIFE, function (dt, t) {
          const rr = R * Math.min(1, 0.3 + t / 1.6);                      // genangan menyebar
          F.circ(x, z, rr, function (m) {
            m._lava = (m._lava || 0) + dt; F.slow(m, 0.6, 0.55);
            if (!m.burn) C0().Monsters.dot && 0;
          });
          if (t2(dt)) F.circ(x, z, rr, function (m) { const k = 1 + Math.min(1.5, (m._lava || 0) * 0.35); self.hit(m, 0.32 * k, el, { burn: { t: 2, dps: 0.12 * k } }, null); });   // damage naik jika bertahan
          if (t1(dt)) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * R; fallingRock(self, el, x + Math.cos(a) * r, z + Math.sin(a) * r, 0.7, 2.6); }
          if (asht(dt) && v.q() > 0.4) { const a = rand(0, TAU), r = Math.sqrt(Math.random()) * rr; em(x + Math.cos(a) * r, y0 + 0.2, z + Math.sin(a) * r, { vy: rand(1, 4), life: 1.2, s0: 0.4, s1: 0.06, c0: Math.random() < 0.6 ? 0x6a6560 : 0xffa040, tex: Math.random() < 0.5 ? 'smoke' : 'ember', add: false, a0: 0.5 }); }
          if (Math.random() < dt * 3) { v.shake(0.1, 0.2); }
        }, function () {
          v.shake(0.5, 0.8); v.flash('#ffb070', 0.2, 0.3); self.snd('magma', 'ultHit', 0.8); IMP.magma(x, y0, z, 1.4);
          F.circ(x, z, R, function (m) { self.hit(m, sk.mul * 1.6, el, { burn: { t: 4, dps: 0.25 }, knock: 2 }, { x: x, z: z }); m._lava = 0; });
        });
      });
    } else {
      /* ===== Variasi 2: Core Eruption ===== */
      this.lock(1.8); v.sfx('rumble', 1); const WARN = 1.8;
      v.telegraph('circle', x, z, R, 0, WARN); v.telegraph('circle', x, z, R * 0.4, 0, WARN);
      F.stamp(x, z, R * 0.6, 'crack', 0xff7a20, WARN + 0.5, 0.6, 0.4);
      const tk = F.ticker(0.12);
      F.zone(WARN, function (dt, t, k) {
        v.shake(0.06 + k * 0.28, 0.1);
        if (tk(dt)) { const a = rand(0, TAU), r = rand(0, R); em(x + Math.cos(a) * r, y0 + 0.2, z + Math.sin(a) * r, { vy: rand(2, 7) * (0.4 + k), life: 0.8, s0: 0.5, s1: 0.06, c0: 0xffa040, c1: 0xff3a0a, tex: 'ember', g: 6 }); if (k > 0.5) F.stamp(x + Math.cos(a) * r * 0.5, z + Math.sin(a) * r * 0.5, 2.2, 'crack', 0xff8a30, 1, 0.7, rand(0, TAU)); }
        F.circ(x, z, R, function (m) { m._core = true; });
      }, function () {
        self.snd('magma', 'ultHit', 1); v.flash('#ffd0a0', 0.45, 0.5); v.shake(0.8, 1.1); v.sfx('boom', 1);
        F.ring(x, z, 0.5, R * 1.4, 0xff6a1a, 0.9, 0.95); F.ring(x, z, 0.3, R * 0.8, 0xffe0a0, 0.6, 0.9); F.stamp(x, z, R, 'scorch', 0xffffff, 8, 0.7);
        v.burst(x, y0 + 1, z, { n: 50, speed: 16, life: 1.6, s0: 1.4, s1: 0.2, c0: 0xffc14a, c1: 0xff3a0a, tex: 'flame', g: 4 });
        const col = new T.Group(); col.position.set(x, y0, z); col.add(mesh(new T.CylinderGeometry(1.8, 3.2, 26, 10, 1, true), mat(0xff7a20, 0.7, 'flame'), 0, 13, 0)); F.spr(col, 'glow', 0xffc080, 9, 0.7); col.children[1].position.y = 3;
        v.add(col, 1.1, function (o, k) { o.scale.set(1 + k, 1 - k * 0.2, 1 + k); o.children[0].material.opacity = 0.7 * (1 - k); o.children[1].material.opacity = 0.7 * (1 - k); }, function () { col.children[0].material.dispose(); col.children[1].material.dispose(); });
        F.circ(x, z, R, function (m) {                                      // damage terbesar di tengah
          const d = Math.hypot(m.pos.x - x, m.pos.z - z), k = d < R * 0.4 ? 1 : d < R * 0.7 ? 0.6 : 0.35;
          self.hit(m, sk.mul * 3.4 * k, el, { burn: { t: 4, dps: 0.25 * k }, knock: 3 }, { x: x, z: z }); F.push(m, x, z, 10 * k + 3);
        });
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + rand(-0.2, 0.2), rr = rand(R * 0.6, R * 1.15); self.shoot({ el: el, x: x, z: z, y: y0 + 1, dx: Math.cos(a), dz: Math.sin(a), speed: 14, range: 18, r: 0.7, arc: { tx: x + Math.cos(a) * rr, tz: z + Math.sin(a) * rr },
          build: function (g) { g.add(mesh(new T.DodecahedronGeometry(0.4, 0), lavaTex(), 0, 0, 0)); F.spr(g, 'glow', 0xff6a1a, 1.6, 0.5); return function (q, dt) { g.rotation.x += dt * 9; }; },
          onHit: function (q, m) { self.hit(m, 0.6, el, { burn: { t: 2, dps: 0.12 } }, { x: q.x, z: q.z }); q.t = q.life; }, onEnd: function (q) { IMP.magma(q.x, gh(q.x, q.z), q.z, 0.6); F.stamp(q.x, q.z, 1.8, 'scorch', 0xff9a50, 5, 0.6); } }); }
        // area luar: bara & pecahan masih berbahaya
        const t2 = F.ticker(0.5);
        F.zone(4.5, function (dt, t) {
          if (t2(dt)) F.circ(x, z, R * 1.15, function (m) { const d = Math.hypot(m.pos.x - x, m.pos.z - z); if (d > R * 0.35) self.hit(m, 0.22, el, { burn: { t: 2, dps: 0.1 } }, null); });
          if (Math.random() < dt * 22) { const a = rand(0, TAU), r = rand(R * 0.3, R); em(x + Math.cos(a) * r, y0 + 0.3, z + Math.sin(a) * r, { vy: rand(1, 4), life: 1.0, s0: 0.3, s1: 0.05, c0: 0xffa040, tex: 'ember' }); }
        });
      });
    }
  };

  /* hapus petunjuk lama pada data nama skill */
  const D = F.DATA;
  D.aurora.sk[0][0] = 'Solar Flare Lance'; D.aurora.sk[2][0] = 'Aurora Borealis';
  D.stormspark.sk[0][0] = 'Volt Dash'; D.stormspark.sk[2][0] = 'Skybreaker Maelstrom';
  D.badai.sk[0][0] = 'Squall Lance'; D.badai.sk[1][0] = 'Cloudburst Leap'; D.badai.sk[2][0] = 'Cataclysmic Tempest';
  D.magma.sk[2][0] = 'Pyroclastic Cataclysm';
})();
