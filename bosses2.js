/* ==========================================================
   JKM: ELEMENTAL WORLD - V1.2.0  |  bosses2.js
   Tambahan boss V1.0: 3 fase (Normal / Enraged / Final Rage),
   skill jarak jauh + spesial + ultimate akhir per boss, menghindar,
   animasi kematian dramatis, respawn 300 detik (timestamp tersimpan),
   animasi bangkit unik, dan UI fase + timer.
   ========================================================== */
'use strict';
(function () {
  const J = window.JKM;
  if (!J || !J.Bosses || typeof THREE === 'undefined') return;
  const B = J.Bosses, H = B.H, T = THREE, TAU = Math.PI * 2, SK = B.SK, DEFS = B.DEFS;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = J.util.clamp;
  const V = () => J.VFX;
  const gh = (x, z) => J.Game.heightAt(x, z);
  const after = H.after, hitPlayer = H.hitPlayer, inCircle = H.inCircle, inRect = H.inRect, circleAtPlayer = H.circleAtPlayer, themeBurst = H.themeBurst, rootSpike = H.rootSpike, dirTo = H.dirTo;
  let C = null;

  B.RESPAWN = 300;                       // detik, nilai normal (tidak berubah di mode normal)
  B.DEATH_T = 3.4;                       // lama animasi mati
  B.RISE_T = 2.8;                        // lama animasi bangkit
  B.PHASE_NAME = ['', 'Normal', 'Enraged', 'Final Rage'];
  B.debugEnabled = /[?&]debug=1/.test((window.location && location.search) || '');
  B.defeats = {};                        // kind -> timestamp ms (waktu boss kalah)
  const PH_SPEED = [1, 1, 1.25, 1.5], PH_SCALE = [1, 1, 1.04, 1.08];
  const origBind = B.bind;
  B.bind = function (ctx) { C = ctx; origBind.call(B, ctx); };

  /* ---------------- helper projektil & zona ---------------- */
  function shot(m, tx, tz, o) {
    const v = V(), G = v.G, col = o.color, y0 = m.pos.y + (o.y0 || 5), base = new T.Vector3(m.pos.x, y0, m.pos.z);
    const ph0 = (m.bs && m.bs.phase) || 1, lead = o.noLead ? 0 : (ph0 === 3 ? 0.9 : ph0 === 2 ? 0.55 : 0);
    tx += (B.pvx || 0) * (Math.hypot(tx - m.pos.x, tz - m.pos.z) / o.speed) * lead; tz += (B.pvz || 0) * (Math.hypot(tx - m.pos.x, tz - m.pos.z) / o.speed) * lead;
    const dx = tx - base.x, dz = tz - base.z, d = Math.hypot(dx, dz) || 1, vx = dx / d * o.speed, vz = dz / d * o.speed;
    const g = new T.Group(), core = new T.Mesh(G.sphere, new T.MeshBasicMaterial({ color: col })); core.scale.setScalar(o.size || 0.6); g.add(core);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: v.tex('glow'), color: col, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.85 })); sp.scale.setScalar((o.size || 0.6) * 5); g.add(sp);
    g.position.copy(base);
    let done = false;
    v.add(g, d / o.speed + 1.2, function (obj, k, dt) {
      if (done) return;
      obj.position.x += vx * dt; obj.position.z += vz * dt;
      const gy = gh(obj.position.x, obj.position.z) + 1.4; obj.position.y += (Math.max(gy, y0 - (obj.position.distanceTo(base) / d) * (y0 - gy)) - obj.position.y) * 0.3;
      if (Math.random() < dt * 30) v.emit({ x: obj.position.x, y: obj.position.y, z: obj.position.z, life: 0.4, s0: 0.5, s1: 0.1, c0: col, tex: 'glow', add: true, a0: 0.7 });
      const P = C.Player.pos;
      if (!C.Stats.dead && Math.hypot(P.x - obj.position.x, P.z - obj.position.z) < (o.hitR || 1.5) && Math.abs(P.y + 1 - obj.position.y) < 5) { boom(obj.position.x, obj.position.z, true); }
      else if (Math.hypot(obj.position.x - base.x, obj.position.z - base.z) >= d - 0.5 && !o.pass) { boom(tx, tz, false); }
    }, function () { core.material.dispose(); sp.material.dispose(); });
    function boom(x, z, direct) {
      if (done) return; done = true;
      themeBurst(o.theme, x, gh(x, z), z, false);
      const hp = o.hurt || hitPlayer;
      if (o.splash) { if (inCircle(x, z, o.splash) && !m.dead) hp(m, o.mul, o.extra); }
      else if (direct && !m.dead) hp(m, o.mul, o.extra);
      v.shake(0.12, 0.2);
      g.visible = false;
    }
  }
  H.shot = shot;
  /* zona yang bertahan beberapa detik dan melukai berkala; opsional mengejar pemain */
  function zone(m, x, z, R, dur, every, mul, theme, extra, follow, vis) {
    const v = V(), g = new T.Group(); g.position.set(x, gh(x, z), z);
    v.telegraph('circle', x, z, R, 0, 0.5);
    let tk = 0.5, pe = 0;
    const rec = v.add(g, dur + 0.5, function (obj, k, dt, t) {
      if (m.dead) { v.kill(rec); return; }
      if (follow) { const P = C.Player.pos, dx = P.x - obj.position.x, dz = P.z - obj.position.z, l = Math.hypot(dx, dz) || 1; obj.position.x += dx / l * Math.min(l, follow * dt); obj.position.z += dz / l * Math.min(l, follow * dt); }
      obj.position.y = gh(obj.position.x, obj.position.z);
      if (vis) vis(obj, t, dt, R);
      tk -= dt; if (tk <= 0 && t < dur) { tk += every; if (inCircle(obj.position.x, obj.position.z, R)) hitPlayer(m, mul, extra); if (v.q() > 0.5) themeBurst(theme, obj.position.x + rand(-R, R) * 0.5, obj.position.y, obj.position.z + rand(-R, R) * 0.5, false); }
    });
    return g;
  }
  function ringOfSpikes(m, x, z, n, r0, dr, theme, gap) {
    for (let i = 0; i < n; i++) { const a = i / n * TAU + r0 * 0.3, r = r0 + (i % 3) * dr; after(i * (gap || 0.05), function () { if (m.dead) return; rootSpike(x + Math.cos(a) * r, z + Math.sin(a) * r, 0, theme === 'ice' ? 'ice' : 'nature'); }); }
  }
  function rain(m, n, R, w, mul, theme, gap, extra) {
    for (let i = 0; i < n; i++) after(i * gap, function () { if (m.dead) return; circleAtPlayer(m, R, w, mul, theme, i % 2 ? { ox: rand(-7, 7), oz: rand(-7, 7) } : extra || null); });
  }
  const tele = (m, R, w) => V().telegraph('circle', m.pos.x, m.pos.z, R, 0, w);
  function bigRing(m, R, col) { const v = V(); v.ringWave(m.pos.x, m.pos.z, 0.5, R, col, 0.9, { opacity: 0.85 }); v.shake(0.7, 1.0); v.sfx('boom', 1); v.flash('#' + col.toString(16).padStart(6, '0'), 0.18, 0.3); }

  /* ---------------- skill tambahan per boss ---------------- */
  function push(id, o) { o.id = id; o.rec = o.rec || 0.8; SK[o.island].push(o); delete o.island; }
  // ===== Verdant Colossus (home)
  push('rock', { island: 'home', name: 'Lempar Batu Akar', cd: 5, min: 9, max: 34, wind: 1.0, rec: 0.7, pose: 'raise', ph: 1,
    start: function (m, c) { const P = C.Player.pos; c.x = P.x; c.z = P.z; V().telegraph('circle', c.x, c.z, 3.2, 0, 1.4); },
    fire: function (m, c) { V().sfx('whoosh', 0.8); shot(m, c.x, c.z, { color: 0x8a6a3a, speed: 22, size: 0.9, theme: 'nature', mul: 1.3, splash: 3.2, y0: 8 }); } });
  push('chase', { island: 'home', name: 'Akar Pengejar', cd: 10, min: 0, max: 30, wind: 1.0, rec: 0.7, pose: 'slam', ph: 2,
    start: function (m, c) { V().sfx('rumble', 0.9); },
    fire: function (m, c) { for (let i = 0; i < 6; i++) after(i * 0.5, function () { if (!m.dead) circleAtPlayer(m, 2.4, 0.7, 0.8, 'nature', { slow: { t: 1, f: 0.7 } }); }); } });
  push('fin', { island: 'home', fin: true, name: 'Raungan Kiamat Rimba', cd: 20, min: 0, max: 34, wind: 2.0, rec: 1.2, pose: 'roar', ph: 3,
    start: function (m, c) { tele(m, 20, 2.0); V().sfx('roar', 1); V().shake(0.3, 2); },
    fire: function (m, c) { const x = m.pos.x, z = m.pos.z; bigRing(m, 22, 0x6fd05a); ringOfSpikes(m, x, z, 20, 4, 4, 'nature'); if (inCircle(x, z, 20)) hitPlayer(m, 2.8, { slow: { t: 3, f: 0.45 } }); for (let i = 0; i < 5; i++) after(0.6 + i * 0.5, function () { if (!m.dead) circleAtPlayer(m, 2.6, 0.7, 1.0, 'nature'); }); } });
  // ===== Ancient Root Titan (forest)
  push('thorns', { island: 'forest', name: 'Hujan Duri', cd: 6, min: 5, max: 32, wind: 1.0, rec: 0.7, pose: 'raise', ph: 1,
    start: function (m, c) { V().sfx('whoosh', 0.7); },
    fire: function (m, c) { rain(m, 6, 2.2, 0.9, 0.9, 'nature', 0.28); } });
  push('guard', { island: 'forest', name: 'Tanaman Penjaga', cd: 12, min: 0, max: 30, wind: 1.2, rec: 0.8, pose: 'slam', ph: 2,
    start: function (m, c) { V().sfx('rumble', 0.8); const P = C.Player.pos; c.pts = [[P.x + 6, P.z], [P.x - 6, P.z + 3], [P.x, P.z - 7]]; c.pts.forEach(function (p) { V().telegraph('circle', p[0], p[1], 3.2, 0, 1.2); }); },
    fire: function (m, c) { c.pts.forEach(function (p) { rootSpike(p[0], p[1], 0, 'nature'); zone(m, p[0], p[1], 3.2, 7, 1.0, 0.7, 'nature', { slow: { t: 1, f: 0.7 } }, 0, function (o, t) { if (Math.random() < 0.3) V().emit({ x: o.position.x + rand(-2, 2), y: o.position.y + rand(0.3, 2), z: o.position.z + rand(-2, 2), vy: 1.5, life: 0.9, s0: 0.3, s1: 0.1, c0: 0x6fb04a, tex: 'leaf', add: false, spin: 3 }); }); }); } });
  push('fin', { island: 'forest', fin: true, name: 'Hutan Murka', cd: 20, min: 0, max: 34, wind: 2.0, rec: 1.2, pose: 'roar', ph: 3,
    start: function (m, c) { tele(m, 22, 2.0); V().sfx('roar', 1); V().shake(0.3, 2); },
    fire: function (m, c) { const x = m.pos.x, z = m.pos.z; bigRing(m, 24, 0x5fbf4a); ringOfSpikes(m, x, z, 24, 4, 4.5, 'nature'); if (inCircle(x, z, 22)) hitPlayer(m, 2.8, { slow: { t: 3, f: 0.45 } }); rain(m, 10, 2.4, 0.8, 1.0, 'nature', 0.3); } });
  // ===== Abyssal Tide Serpent (reef)
  push('bullet', { island: 'reef', name: 'Peluru Air', cd: 5, min: 6, max: 34, wind: 0.9, rec: 0.6, pose: 'rear', ph: 1,
    start: function (m, c) { const P = C.Player.pos; c.x = P.x; c.z = P.z; },
    fire: function (m, c) { V().sfx('splash', 0.8); for (let i = 0; i < 3; i++) after(i * 0.25, function () { if (m.dead) return; const P = C.Player.pos; shot(m, P.x, P.z, { color: 0x8fe0ff, speed: 24, size: 0.55, theme: 'water', mul: 0.9, extra: { slow: { t: 1, f: 0.75 } }, y0: 3 }); }); } });
  push('bigwave', { island: 'reef', name: 'Gelombang Besar', cd: 10, min: 4, max: 30, wind: 1.3, rec: 0.9, pose: 'rear', ph: 2,
    start: function (m, c) { const d = dirTo(m); c.d = d; c.x = m.pos.x; c.z = m.pos.z; V().telegraph('rect', c.x, c.z, 30, Math.atan2(d.x, d.z), 1.3, { width: 9 }); },
    fire: function (m, c) { V().sfx('splash', 1); V().shake(0.5, 0.8); for (let i = 1; i <= 10; i++) after(i * 0.07, function () { for (const s of [-3, 0, 3]) { const x = c.x + c.d.x * i * 3 - c.d.z * s, z = c.z + c.d.z * i * 3 + c.d.x * s; J.Skills.splash(x, gh(x, z), z, 2.0); } }); after(0.3, function () { if (inRect(c.x, c.z, c.d.x, c.d.z, 30, 9)) hitPlayer(m, 1.9, { slow: { t: 2.5, f: 0.5 } }); }); } });
  push('fin', { island: 'reef', fin: true, name: 'Tsunami Abyss', cd: 20, min: 0, max: 34, wind: 2.0, rec: 1.2, pose: 'roar', ph: 3,
    start: function (m, c) { tele(m, 22, 2.0); V().sfx('roar', 1); V().shake(0.3, 2); },
    fire: function (m, c) { const x = m.pos.x, z = m.pos.z; bigRing(m, 24, 0x3ba7ff); for (let i = 0; i < 8; i++) after(i * 0.08, function () { const a = i / 8 * TAU; J.Skills.splashColumn(x + Math.cos(a) * 9, gh(x, z), z + Math.sin(a) * 9, 1.8); }); if (inCircle(x, z, 22)) hitPlayer(m, 2.8, { slow: { t: 3, f: 0.45 } }); for (let i = 0; i < 5; i++) after(0.6 + i * 0.5, function () { if (!m.dead) circleAtPlayer(m, 3, 0.8, 1.0, 'water'); }); } });
  // ===== Frostbound Behemoth (snow)
  push('hail', { island: 'snow', name: 'Hujan Es', cd: 6, min: 5, max: 32, wind: 1.0, rec: 0.7, pose: 'raise', ph: 1,
    start: function (m, c) { V().sfx('whoosh', 0.7); },
    fire: function (m, c) { rain(m, 6, 2.2, 0.9, 0.9, 'ice', 0.28, { slow: { t: 1, f: 0.75 } }); } });
  push('blizzard', { island: 'snow', name: 'Badai Salju', cd: 12, min: 0, max: 30, wind: 1.2, rec: 0.8, pose: 'raise', ph: 2,
    start: function (m, c) { V().sfx('whoosh', 1); const P = C.Player.pos; c.x = P.x; c.z = P.z; V().telegraph('circle', c.x, c.z, 7.5, 0, 1.2); },
    fire: function (m, c) { zone(m, c.x, c.z, 7.5, 6, 0.8, 0.55, 'ice', { slow: { t: 1.5, f: 0.5 } }, 0, function (o, t, dt, R) { if (Math.random() < dt * 40) { const a = rand(0, TAU), r = rand(0, R); V().emit({ x: o.position.x + Math.cos(a) * r, y: o.position.y + rand(0.3, 5), z: o.position.z + Math.sin(a) * r, vx: Math.cos(t * 3) * 6, vz: Math.sin(t * 3) * 6, life: 0.8, s0: 0.5, s1: 0.2, c0: 0xeaf8ff, tex: 'smoke', add: false, a0: 0.5 }); } }); } });
  push('fin', { island: 'snow', fin: true, name: 'Zero Kelvin', cd: 20, min: 0, max: 34, wind: 2.0, rec: 1.2, pose: 'roar', ph: 3,
    start: function (m, c) { tele(m, 22, 2.0); V().sfx('roar', 1); V().shake(0.3, 2); },
    fire: function (m, c) { const x = m.pos.x, z = m.pos.z; bigRing(m, 24, 0x8fe0ff); ringOfSpikes(m, x, z, 22, 4, 4.5, 'ice'); if (inCircle(x, z, 22)) hitPlayer(m, 2.8, { slow: { t: 3.5, f: 0.4 } }); rain(m, 8, 2.4, 0.8, 1.0, 'ice', 0.35); } });
  // ===== Inferno Tyrant (volcano)
  push('lava', { island: 'volcano', name: 'Bola Lava', cd: 5, min: 7, max: 34, wind: 1.0, rec: 0.7, pose: 'raise', ph: 1,
    start: function (m, c) { const P = C.Player.pos; c.x = P.x; c.z = P.z; V().telegraph('circle', c.x, c.z, 4, 0, 1.3); },
    fire: function (m, c) { V().sfx('whoosh', 0.8); shot(m, c.x, c.z, { color: 0xff6a1a, speed: 20, size: 1.0, theme: 'fire', mul: 1.3, splash: 4, y0: 9 }); } });
  push('crack', { island: 'volcano', name: 'Retakan Lava', cd: 10, min: 0, max: 30, wind: 1.2, rec: 0.8, pose: 'slam', ph: 2,
    start: function (m, c) { const d = dirTo(m); c.x = m.pos.x; c.z = m.pos.z; c.a = Math.atan2(d.x, d.z); c.rays = [-0.5, 0, 0.5]; c.rays.forEach(function (o) { V().telegraph('rect', c.x, c.z, 24, c.a + o, 1.2, { width: 3 }); }); },
    fire: function (m, c) { V().sfx('boom', 1); V().shake(0.5, 0.7); c.rays.forEach(function (o, k) { const dx = Math.sin(c.a + o), dz = Math.cos(c.a + o); for (let i = 1; i <= 8; i++) after(i * 0.06 + k * 0.03, function () { themeBurst('fire', c.x + dx * i * 3, gh(c.x, c.z), c.z + dz * i * 3, false); }); }); after(0.25, function () { for (const o of c.rays) if (inRect(c.x, c.z, Math.sin(c.a + o), Math.cos(c.a + o), 24, 3)) { hitPlayer(m, 1.7, { slow: { t: 1.2, f: 0.7 } }); break; } }); } });
  push('fin', { island: 'volcano', fin: true, name: 'Letusan Gunung', cd: 20, min: 0, max: 34, wind: 2.2, rec: 1.3, pose: 'roar', ph: 3,
    start: function (m, c) { tele(m, 24, 2.2); V().sfx('roar', 1); V().shake(0.4, 2.2); },
    fire: function (m, c) { const x = m.pos.x, z = m.pos.z; bigRing(m, 26, 0xff6a2a); if (inCircle(x, z, 24)) hitPlayer(m, 2.9, { slow: { t: 3, f: 0.5 } }); rain(m, 14, 2.8, 0.8, 1.0, 'fire', 0.25); ringOfSpikes(m, x, z, 16, 5, 5, 'nature', 0.04); } });
  // ===== Tempest Archon (sky)
  push('orb', { island: 'sky', name: 'Bola Petir', cd: 4.5, min: 6, max: 34, wind: 0.8, rec: 0.6, pose: 'raise', ph: 1,
    start: function (m, c) { V().sfx('thunder', 0.5); },
    fire: function (m, c) { for (let i = 0; i < 2; i++) after(i * 0.3, function () { if (m.dead) return; const P = C.Player.pos; shot(m, P.x, P.z, { color: 0xffee66, speed: 26, size: 0.6, theme: 'storm', mul: 1.0, extra: { slow: { t: 0.8, f: 0.8 } }, y0: 6, hitR: 1.7 }); }); } });
  push('tornado', { island: 'sky', name: 'Tornado Archon', cd: 12, min: 0, max: 32, wind: 1.2, rec: 0.8, pose: 'raise', ph: 2,
    start: function (m, c) { V().sfx('whoosh', 1); const P = C.Player.pos; c.x = P.x; c.z = P.z; V().telegraph('circle', c.x, c.z, 4, 0, 1.2); },
    fire: function (m, c) {
      const mk = function (ox, oz) {
        const g = zone(m, c.x + ox, c.z + oz, 4, 7, 0.7, 0.6, 'storm', { slow: { t: 1, f: 0.6 } }, 3.5, function (o, t, dt, R) { if (Math.random() < dt * 60) { const a = t * 8 + rand(0, TAU), h = rand(0, 11); V().emit({ x: o.position.x + Math.cos(a) * (1 + h * 0.28), y: o.position.y + h, z: o.position.z + Math.sin(a) * (1 + h * 0.28), life: 0.5, s0: 0.7, s1: 0.4, c0: 0xdfe6ff, tex: 'cloud', add: false, a0: 0.5 }); } });
        return g;
      }; mk(-5, 0); mk(5, 2);
    } });
  push('fin', { island: 'sky', fin: true, name: 'Badai Petir Besar', cd: 20, min: 0, max: 36, wind: 2.0, rec: 1.2, pose: 'roar', ph: 3,
    start: function (m, c) { tele(m, 26, 2.0); V().sfx('roar', 1); V().shake(0.3, 2); },
    fire: function (m, c) { const x = m.pos.x, z = m.pos.z; bigRing(m, 28, 0xffe14a); V().flash('#e8f0ff', 0.3, 0.4); if (inCircle(x, z, 20)) hitPlayer(m, 2.4, { slow: { t: 2.5, f: 0.5 } }); rain(m, 16, 2.4, 0.7, 1.0, 'storm', 0.22); } });

  /* ---------------- fase ---------------- */
  B.phaseOf = function (m) { const r = m.hp / m.maxHp; return r <= 0.2 ? 3 : (r <= 0.5 ? 2 : 1); };
  B.checkPhase = function (m) {
    const bs = this.state(m); if (!bs.phase) bs.phase = 1;
    if (m.dead) return bs.phase;
    const tgt = this.phaseOf(m);
    if (tgt > bs.phase) this.enterPhase(m, tgt, true);
    else if (tgt < bs.phase) this.enterPhase(m, tgt, false);
    return bs.phase;
  };
  B.recolorEyes = function (m, rage) {
    const bs = this.state(m); if (!bs.origCol) { bs.origCol = []; (m.mats || []).forEach(function (mt, i) { if (mt.isMeshBasicMaterial) bs.origCol.push([mt, mt.color.getHex()]); }); }
    const rc = DEFS[m.def.kind].rage; bs.origCol.forEach(function (p) { p[0].color.setHex(rage ? rc : p[1]); });
  };
  B.aura = function (m) {
    const bs = this.state(m); if (bs.aura) return bs.aura;
    const v = V(), def = DEFS[m.def.kind], sp = new T.Sprite(new T.SpriteMaterial({ map: v.tex('glow'), color: def.color, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.0 }));
    sp.position.y = def.labelY / (m.def.bossScale || 1) * 0.5; sp.renderOrder = 3; m.group.add(sp); bs.aura = sp; return sp;
  };
  B.enterPhase = function (m, ph, loud) {
    const bs = this.state(m), def = DEFS[m.def.kind], v = V(); bs.phase = ph;
    m.speedMul = PH_SPEED[ph];
    m.group.scale.setScalar((m.def.bossScale || 1) * PH_SCALE[ph]);
    this.recolorEyes(m, ph >= 2);
    const a = this.aura(m); a.material.color.setHex(ph >= 2 ? def.rage : def.color);
    a.userData.base = (m.def.labelY / (m.def.bossScale || 1)) * [0, 0.8, 1.15, 1.5][ph]; a.userData.op = [0, 0.18, 0.4, 0.6][ph];
    if (!loud) return;
    bs.gcd = 0.4; bs.pose = 'roar'; bs.poseT = 1.2; if (ph === 3) bs.finCd = 0; else bs.ultCd = Math.min(bs.ultCd, 1.5);
    m.stunT = 0; if (m.state !== 'cast') m.cast = null;
    v.ringWave(m.pos.x, m.pos.z, 0.5, ph === 3 ? 22 : 16, def.rage, 0.8, { opacity: 0.9 }); v.ringWave(m.pos.x, m.pos.z, 0.5, ph === 3 ? 14 : 10, def.color, 0.6, { opacity: 0.8 });
    v.shake(ph === 3 ? 0.8 : 0.55, 1.0); v.sfx('roar', 1); v.flash('#' + def.rage.toString(16).padStart(6, '0'), ph === 3 ? 0.3 : 0.2, 0.4);
    v.burst(m.pos.x, m.pos.y + 4, m.pos.z, { n: 30, speed: 12, life: 0.9, s0: 0.8, s1: 0.1, c0: def.rage, c1: def.color, tex: 'glow', g: -2 });
    if (C && C.UI) { C.UI.banner(ph === 3 ? 'FINAL RAGE!' : 'ENRAGED!'); C.UI.toast(m.def.name + ' masuk Fase ' + ph + ': ' + this.PHASE_NAME[ph], 'bad'); }
    if (this.bar) { this.bar.classList.remove('phaseHit'); void this.bar.offsetWidth; this.bar.classList.add('phaseHit'); }
  };
  B.rageAnim = function (m, dt) {
    const bs = this.state(m), v = V(), def = DEFS[m.def.kind];
    if (v.q() > 0.5 && Math.random() < dt * (bs.phase === 3 ? 22 : 10)) v.emit({ x: m.pos.x + rand(-3, 3), y: m.pos.y + rand(1, 9), z: m.pos.z + rand(-3, 3), vy: 3, life: 0.9, s0: 0.5, s1: 0.1, c0: def.rage, tex: 'glow', add: true, a0: 0.6 });
  };
  B.riseAnim = function () { };

  /* aura kecil di semua fase (hidup) */
  const origAnimate = B.animate;
  B.animate = function (m, dt) {
    origAnimate.call(B, m, dt);
    const bs = this.state(m), a = this.aura(m), u = a.userData;
    if (!u.base) { u.base = (m.def.labelY / (m.def.bossScale || 1)) * 0.8; u.op = 0.18; }
    const pul = 1 + 0.08 * Math.sin(bs.t * (bs.phase === 3 ? 7 : 3));
    a.scale.setScalar(u.base * pul * 1.6); a.material.opacity = u.op * (0.85 + 0.15 * Math.sin(bs.t * 4));
  };

  /* ---------------- kematian ---------------- */
  B.deathStart = function (m) {
    const bs = this.state(m); bs.deadT = 0; bs.dFx = 0; m.bossGone = false; bs.baseRot = { x: 0, z: 0 };
    this.defeats[m.def.kind] = Date.now(); bs.perf = (typeof performance !== 'undefined') ? performance.now() : 0;
    m.deathT = 0; m.kb.set(0, 0, 0);
    V().sfx('roar', 1); V().shake(0.7, 1.4); V().flash('#ffffff', 0.25, 0.25);
    if (this.bar) { this.bar.classList.remove('show'); this.shown = false; this.cur = null; }
    if (C && C.Stats && C.Stats.saveLocal) C.Stats.saveLocal();
  };
  B.updateDead = function (m, dt) {
    if (m.bossGone) return;
    const bs = this.state(m), v = V(), def = DEFS[m.def.kind], D = this.DEATH_T;
    bs.deadT = (bs.deadT || 0) + dt; const t = bs.deadT, k = clamp(t / D, 0, 1), bsc = (m.def.bossScale || 1) * PH_SCALE[bs.phase || 1];
    const fall = clamp((t - 1.0) / 1.6, 0, 1), e = fall * fall;
    const isSerp = m.parts && m.parts.serpent, isArch = m.parts && m.parts.archon;
    m.group.rotation.x = isSerp ? 0 : -e * 1.35; m.group.rotation.z = isSerp ? e * 1.2 : Math.sin(t * 40) * 0.03 * (1 - fall);
    const sink = isArch ? e * 3 : e * 1.5 + (t > 2.6 ? (t - 2.6) * 1.2 : 0);
    m.group.position.set(m.pos.x + Math.sin(t * 55) * 0.18 * (1 - fall), m.pos.y - sink + (isArch ? -e * 0.0 : 0), m.pos.z + Math.cos(t * 47) * 0.18 * (1 - fall));
    m.group.scale.setScalar(bsc * (1 - Math.max(0, (t - 2.7) / (D - 2.7)) * 0.55));
    const a = this.aura(m); a.material.opacity = Math.max(0, a.material.opacity - dt * 0.4);
    // kilat emissive
    const f = (Math.sin(t * 30) > 0.2 && t < 1.8) ? 0x777777 : 0; for (const mt of m.mats) if (mt.emissive) mt.emissive.setHex(f || (mt.userData.be || 0));
    // percikan
    bs.dFx -= dt; if (bs.dFx <= 0) {
      bs.dFx = 0.09; const x = m.pos.x + rand(-3, 3), z = m.pos.z + rand(-3, 3), y = m.pos.y + rand(0.5, 9 * (1 - e * 0.6));
      v.burst(x, y, z, { n: 6, speed: 6, life: 0.7, s0: 0.6, s1: 0.1, c0: def.rage, c1: def.color, tex: 'glow', g: 3 });
      if (Math.random() < 0.35) themeBurst(def.theme, x, m.pos.y, z, false);
      if (Math.random() < 0.3) v.sfx('boom', 0.4);
    }
    if (t >= D) {
      m.bossGone = true; m.group.visible = false; m.group.rotation.set(0, m.group.rotation.y, 0);
      themeBurst(def.theme, m.pos.x, m.pos.y, m.pos.z, true); v.ringWave(m.pos.x, m.pos.z, 0.5, 18, def.color, 1.0, { opacity: 0.9 }); v.burst(m.pos.x, m.pos.y + 3, m.pos.z, { n: 50, speed: 14, life: 1.4, s0: 1, s1: 0.1, c0: 0xffffff, c1: def.color, tex: 'glow', g: -1 });
      v.shake(0.8, 1.2); v.sfx('boom', 1); v.flash('#ffffff', 0.3, 0.4);
    }
  };

  /* ---------------- respawn ---------------- */
  B.remaining = function (kind) {
    const ts = this.defeats[kind]; if (ts == null) return null;
    const now = Date.now();
    if (!Number.isFinite(ts) || ts <= 0) { delete this.defeats[kind]; return null; }
    if (ts > now + 5000) { this.defeats[kind] = now; return this.RESPAWN; }       // jam perangkat mundur: mulai ulang dari sekarang
    return this.RESPAWN - (now - ts) / 1000;
  };
  B.exportDefeats = function () { const o = {}; for (const k in this.defeats) if (DEFS[k] && Number.isFinite(this.defeats[k])) o[k] = Math.round(this.defeats[k]); return o; };
  B.loadDefeats = function (o) {
    this.defeats = {}; if (!o || typeof o !== 'object') return;
    for (const k in o) { const t = Number(o[k]); if (DEFS[k] && Number.isFinite(t) && t > 0) this.defeats[k] = t; }
  };
  B.fmt = function (s) { s = Math.max(0, Math.ceil(s)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  B.debugSkip = function (sec) {
    if (!this.debugEnabled) return false;
    for (const k in this.defeats) this.defeats[k] -= sec * 1000; return true;
  };
  B.hidePre = function (m) {
    m.dead = true; m.hp = 0; m.state = 'dead'; m.cast = null; m.bossGone = true; m.group.visible = false; m.status = {}; m.freezeT = 0;
    if (m.label) m.label.style.display = 'none';
  };
  B.revive = function (m) {
    const bs = this.state(m), def = DEFS[m.def.kind], v = V();
    delete this.defeats[m.def.kind];
    m.dead = false; m.bossGone = false; m.hp = m.maxHp; m.state = 'patrol'; m.status = {}; m.freezeT = 0; m.kb.set(0, 0, 0); m.cast = null; m.dashTo = null;
    m.lift = 0; m.fSlow = 1; m.vulnF = 1; m.vuln = 0; m.blindT = 0; m.ccLock = 0; m.aggroT = 0; m.wTarget = null; m.pause = 1; m.atkCd = 2;
    m.pos.set(m.home.x, J.Game.heightAt(m.home.x, m.home.z), m.home.z);
    bs.cd = {}; bs.gcd = 2; bs.ultCd = 6; bs.finCd = 0; bs.phase = 1; bs.last = null; bs.pose = null; bs.poseT = 0; bs.deadT = 0;
    m.speedMul = 1; m.def.leash = 95; this.recolorEyes(m, false);
    m.group.visible = true; m.group.rotation.set(0, m.heading, 0); m.group.scale.setScalar((m.def.bossScale || 1) * 0.6);
    for (const mt of m.mats) if (mt.emissive) mt.emissive.setHex(mt.userData.be || 0);
    const a = this.aura(m); a.userData.base = (m.def.labelY / (m.def.bossScale || 1)) * 0.8; a.userData.op = 0.18; a.material.color.setHex(def.color);
    m.riseT = this.RISE_T; m.riseMax = this.RISE_T; m.riseY = -9; m.stunT = this.RISE_T + 0.5; m.riseFx = 0;
    if (m.label) m.label.style.display = '';
    if (C && C.Stats && C.Stats.saveLocal) C.Stats.saveLocal();
    const near = Math.hypot(m.pos.x - C.Player.pos.x, m.pos.z - C.Player.pos.z) < 90;
    if (near) { C.UI.banner(m.def.name.toUpperCase() + ' BANGKIT!'); C.UI.toast(m.def.name + ' telah bangkit kembali!', 'bad'); v.shake(0.5, 1.2); v.sfx('roar', 1); }
  };
  /* efek bangkit unik per tema */
  function riseFx(m, dt) {
    const v = V(), def = DEFS[m.def.kind], x = m.pos.x, z = m.pos.z, y = m.pos.y, k = 1 - m.riseT / m.riseMax;
    if (v.q() < 0.4) return; const th = def.theme, kd = m.def.kind;
    m.riseFx -= dt; if (m.riseFx > 0) return; m.riseFx = 0.12;
    if (kd === 'home' || kd === 'forest') { rootSpike(x + rand(-5, 5), z + rand(-5, 5), 0, 'nature'); v.emit({ x: x + rand(-4, 4), y: y + 1, z: z + rand(-4, 4), vy: 4, life: 1.2, s0: 0.4, s1: 0.2, c0: 0x6fb04a, tex: 'leaf', add: false, spin: 4 }); }
    else if (th === 'water') { J.Skills.splash(x + rand(-4, 4), y, z + rand(-4, 4), 1.2); v.emit({ x: x, y: y + k * 8, z: z, vy: 6, life: 0.8, s0: 1, s1: 0.4, c0: 0xbff0ff, tex: 'bubble', add: false, a0: 0.7 }); }
    else if (th === 'ice') { J.Skills.iceBurst(x + rand(-4, 4), y, z + rand(-4, 4), 1.0); v.emit({ x: x + rand(-4, 4), y: y + 3, z: z + rand(-4, 4), vy: -1, life: 1.4, s0: 0.3, s1: 0.1, c0: 0xeaf8ff, tex: 'ember', add: false }); }
    else if (th === 'fire') { themeBurst('fire', x + rand(-5, 5), y, z + rand(-5, 5), false); v.emit({ x: x, y: y + k * 6, z: z, vy: 10, vx: rand(-4, 4), vz: rand(-4, 4), life: 1.2, s0: 0.8, s1: 0.1, c0: 0xffc14a, c1: 0xff3a0a, tex: 'flame' }); }
    else { if (Math.random() < 0.5) J.Skills.strikeAt(x + rand(-6, 6), z + rand(-6, 6), { branches: 2, width: 0.2, scorch: 1.2 }); }
  }

  /* ---------------- tick utama (rekonsiliasi boss) ---------------- */
  let uiT = 0;
  B.tick2 = function (dt) {
    if (!C || !C.Monsters) return;
    { const P = C.Player.pos; if (this._px != null && dt > 0) { this.pvx = (P.x - this._px) / dt * 0.5 + (this.pvx || 0) * 0.5; this.pvz = (P.z - this._pz) / dt * 0.5 + (this.pvz || 0) * 0.5; } this._px = P.x; this._pz = P.z; }
    for (const m of C.Monsters.list) {
      if (!m.def.boss) continue;
      const kind = m.def.kind, rem = this.remaining(kind), bs = this.state(m);
      if (!bs.phase) bs.phase = 1;
      if (rem != null) {
        if (!m.dead) { this.hidePre(m); }                                      // ada catatan kalah → pastikan tidak tampil
        else if (rem <= 0 && m.bossGone && !(C.Arena && C.Arena.active)) this.revive(m);
      }
      if (m.riseT > 0) {
        m.riseT -= dt; const k = clamp(1 - m.riseT / m.riseMax, 0, 1), e = 1 - Math.pow(1 - k, 3);
        m.riseY = -9 * (1 - e); m.group.scale.setScalar((m.def.bossScale || 1) * (0.6 + 0.4 * e)); m.group.rotation.y = m.heading + (1 - e) * 2.5;
        if (Math.hypot(m.pos.x - C.Player.pos.x, m.pos.z - C.Player.pos.z) < 100) riseFx(m, dt);
        if (m.riseT <= 0) { m.riseT = 0; m.riseY = 0; m.stunT = 0; m.group.scale.setScalar(m.def.bossScale || 1); V().ringWave(m.pos.x, m.pos.z, 0.5, 14, DEFS[kind].color, 0.7, { opacity: 0.9 }); V().shake(0.5, 0.7); V().sfx('boom', 1); }
      } else if (m.riseY) m.riseY = 0;
      if (!m.dead) {
        this.checkPhase(m);
        if (m.state === 'chase' && !m.cast && !(m.riseT > 0)) { this.dodge(m, dt); this.behave(m, dt); }
      }
    }
    uiT -= dt; if (uiT <= 0) { uiT = 0.2; this.uiTick(); }
    this.phaseUi();
  };
  /* perilaku per fase: F2 = mengitari (strafe) + skill lebih cepat; F3 = menerjang bila pemain menjauh, tidak pernah mundur */
  B.behave = function (m, dt) {
    const bs = this.state(m), P = C.Player.pos, dx = P.x - m.pos.x, dz = P.z - m.pos.z, d = Math.hypot(dx, dz) || 1, ph = bs.phase || 1;
    if (ph >= 2 && m.state === 'chase' && !m.cast) {
      bs.strT = (bs.strT || 0) - dt; if (bs.strT <= 0) { bs.strT = rand(2.5, 4.5); bs.strDir = Math.random() < 0.5 ? -1 : 1; }
      if (d < 16 && d > 5) { m.kb.x += (-dz / d) * bs.strDir * 5 * dt * 10 * 0.15; m.kb.z += (dx / d) * bs.strDir * 5 * dt * 10 * 0.15; }
    }
    if (ph === 3 && m.state === 'chase' && !m.cast) {
      bs.lungeCd = (bs.lungeCd == null ? 3 : bs.lungeCd) - dt;
      if (bs.lungeCd <= 0 && d > 15 && d < 45) {
        bs.lungeCd = 7; m.kb.x += dx / d * 34; m.kb.z += dz / d * 34; bs.pose = 'strike'; bs.poseT = 0.5;
        V().ringWave(m.pos.x, m.pos.z, 0.5, 8, DEFS[m.def.kind].rage, 0.5, { opacity: 0.8 }); V().sfx('whoosh', 1); V().shake(0.3, 0.4);
      }
      m.def.leash = 140;
    }
  };
  /* menghindar: geser samping bila proyektil pemain mengarah ke boss */
  B.dodge = function (m, dt) {
    const bs = this.state(m); bs.dodgeCd = (bs.dodgeCd || 0) - dt; if (bs.dodgeCd > 0 || !C.Combat || !C.Combat.projs) return;
    for (const p of C.Combat.projs) {
      if (!p.mesh) continue; const px = p.mesh.position.x - m.pos.x, pz = p.mesh.position.z - m.pos.z, d = Math.hypot(px, pz);
      if (d < 11 && d > 3) {
        const side = Math.random() < 0.5 ? -1 : 1, dx = pz / d * side, dz = -px / d * side;
        m.kb.x += dx * 11; m.kb.z += dz * 11; bs.dodgeCd = (bs.phase >= 2 ? 2.5 : 4); bs.hit = Math.max(bs.hit, 0.05);
        V().burst(m.pos.x, m.pos.y + 0.5, m.pos.z, { n: 6, speed: 4, life: 0.4, s0: 0.8, s1: 0.2, c0: 0xcccccc, tex: 'smoke', add: false, a0: 0.4 }); break;
      }
    }
  };

  /* ---------------- UI ---------------- */
  B.phaseUi = function () {
    if (!this.bar) return;
    if (!this.shown || !this.cur) return;
    const bs = this.state(this.cur), ph = bs.phase || 1;
    if (this._ph !== ph) {
      this._ph = ph; this.bar.classList.remove('ph1', 'ph2', 'ph3'); this.bar.classList.add('ph' + ph);
      if (this.barPhase) this.barPhase.textContent = 'FASE ' + ph + ' · ' + this.PHASE_NAME[ph].toUpperCase();
    }
  };
  B.uiTick = function () {
    const el = this.respEl; if (!el) return;
    let txt = '';
    try {
      const isl = J.World.nearestIsland(C.Player.pos.x, C.Player.pos.z).island.id;
      for (const m of C.Monsters.list) if (m.def.boss && m.def.kind === isl) {
        const rem = this.remaining(isl);
        if (rem != null && rem > 0) txt = m.def.name + ' akan bangkit kembali dalam ' + this.fmt(rem);
        else if (m.riseT > 0) txt = m.def.name + ' sedang bangkit...';
      }
    } catch (e) { }
    if (this._rt !== txt) { this._rt = txt; el.textContent = txt; el.classList.toggle('show', !!txt); }
    else if (txt && !el.classList.contains('show')) el.classList.add('show');
  };
  const origInit = B.initBar;
  B.initBar = function () {
    origInit.call(B);
    this.barPhase = document.querySelector('#bossBar .bb-phase'); this.respEl = document.getElementById('bossRespawn'); this._ph = 0;
  };
  /* kelas fase pada bar saat boss baru dipilih */
  const origUpdateBar = B.updateBar;
  B.updateBar = function (f) { const prev = this.cur; origUpdateBar.call(B, f); if (this.cur !== prev) this._ph = 0; };
})();
