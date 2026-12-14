/* ==========================================================
   JKM: ELEMENTAL WORLD - V1.1.0  |  fusion.js
   Inti sistem 15 Fusion Elemental: data skill, mesin proyektil,
   status (shock, slow bertingkat, vuln, blind, wet, lift, sink),
   fisika ringan (tarik/dorong/angkat), suara Web Audio per Fusion,
   pembersihan efek. Isi skill ada di fusionset.js (J.Fusion.K).
   ========================================================== */
'use strict';
(function () {
  const J = window.JKM;
  if (!J || typeof THREE === 'undefined') return;
  const T = THREE, TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = J.util.clamp;
  const V = () => J.VFX;
  const gh = (x, z) => J.Game.heightAt(x, z);
  let C = null;

  /* ---------- peta inti -> elemen -> nama Fusion ---------- */
  const CORE_EL = { fireblaze: 'fire', tidalheart: 'water', terracore: 'earth', windcrest: 'wind', lightning: 'lightning', frostheart: 'ice' };
  const PAIR = {
    'fire+lightning': 'plasma', 'fire+water': 'uap', 'fire+ice': 'uapbeku', 'earth+fire': 'magma', 'fire+wind': 'bara',
    'ice+water': 'kabutbeku', 'lightning+water': 'badai', 'earth+water': 'lumpur', 'water+wind': 'topan',
    'earth+ice': 'kristal', 'ice+wind': 'saljubadai', 'earth+lightning': 'magnet', 'lightning+wind': 'stormspark',
    'earth+wind': 'debu', 'ice+lightning': 'aurora'
  };
  const KEYS = ['plasma', 'uap', 'uapbeku', 'magma', 'bara', 'kabutbeku', 'badai', 'lumpur', 'topan', 'kristal', 'saljubadai', 'magnet', 'stormspark', 'debu', 'aurora'];
  /* nama, warna, deskripsi; skill: [nama, mul, cd, mana, tambahan] */
  const DATA = {
    plasma:     { name: 'Plasma',      color: 0xff6fd0, a: 0xffe9a8, sk: [['Arc Lance', 2.5, 5, 14], ['Overload Blink', 0.5, 7, 16], ["Supernova Rail", 7.0, 34, 48]], basic: 'Pelontar Plasma' },
    uap:        { name: 'Uap',         color: 0xdbe9f0, a: 0xffa860, sk: [['Scalding Jet', 2.3, 5, 13], ['Boiler Shroud', 0.6, 10, 20], ['Thermal Geyser', 3.4, 32, 46]], basic: 'Semburan Uap' },
    uapbeku:    { name: 'Uap Beku',    color: 0xa8ecff, a: 0xffc890, sk: [['Cryo-Mist Dart', 2.2, 5, 13], ['Flash Frost Veil', 0.7, 10, 20], ['Absolute Sublimation', 5.6, 34, 48]], basic: 'Panah Kabut' },
    magma:      { name: 'Magma',       color: 0xff5a14, a: 0x3a1a10, sk: [['Molten Boulder', 3.0, 6, 16], ['Tectonic Fissure', 2.6, 8, 18], ['Caldera Eruption', 1.0, 36, 50]], basic: 'Lontaran Lahar' },
    bara:       { name: 'Bara',        color: 0xffa23a, a: 0xd8d0c0, sk: [['Ember Gust', 2.2, 5, 13], ['Ash Vortex', 1.0, 9, 19], ['Firestorm Cyclone', 1.0, 34, 48]], basic: 'Percikan Bara' },
    kabutbeku:  { name: 'Kabut Beku',  color: 0xbfe8ff, a: 0x5ab4ff, sk: [['Frostbite Spray', 2.1, 5, 13], ['Glacial Slide', 0.6, 8, 15], ['Rime Domain', 4.6, 34, 48]], basic: 'Tetesan Embun Beku' },
    badai:      { name: 'Badai',       color: 0x4f9bff, a: 0xfff07a, sk: [['Chain Surge', 1.8, 6, 15], ['Tempest Dash', 0.6, 8, 16], ['Cataclysmic Squall', 1.1, 36, 50]], basic: 'Tetes Petir' },
    lumpur:     { name: 'Lumpur',      color: 0x8a6238, a: 0x4a3622, sk: [['Mire Shot', 2.6, 5, 14], ['Quicksand Trap', 0.5, 10, 20], ['Landslide Deluge', 5.8, 34, 48]], basic: 'Gumpalan Lumpur' },
    topan:      { name: 'Topan Laut',  color: 0x3fd0d8, a: 0xe4fffb, sk: [['Hydro Cutter', 2.4, 5, 13], ['Rip Current', 0.8, 10, 20], ['Maelstrom Typhoon', 6.0, 36, 50]], basic: 'Cakram Air' },
    kristal:    { name: 'Kristal',     color: 0x9ad7ff, a: 0xc8a8ff, sk: [['Shard Volley', 1.1, 6, 15], ['Prism Bulwark', 0.6, 12, 20], ['Crystalline Spire', 6.6, 34, 48]], basic: 'Serpihan Kristal' },
    saljubadai: { name: 'Badai Salju', color: 0xe6f4ff, a: 0x9cc8ee, sk: [['Blizzard Fang', 2.4, 5, 13], ['Whiteout Step', 0.5, 8, 15], ['Polar Vortex', 0.8, 36, 50]], basic: 'Gumpalan Salju' },
    magnet:     { name: 'Magnet',      color: 0xb2c0d6, a: 0x5ccaff, sk: [['Ferro Pulse', 2.1, 6, 15], ['Polarity Shield', 0.5, 12, 20], ["Magnetic Singularity", 5.2, 36, 50]], basic: 'Peluru Logam' },
    stormspark: { name: 'Stormspark',  color: 0xb8ffe8, a: 0xfff07a, sk: [['Gale Bolt', 2.6, 5, 14], ['Static Slipstream', 0.5, 12, 18], ['Skybreaker Tempest', 1.0, 36, 50]], basic: 'Percik Badai' },
    debu:       { name: 'Debu',        color: 0xd9b46c, a: 0x8a6a40, sk: [['Sandblast', 2.0, 5, 13], ['Dune Veil', 0.4, 11, 18], ['Haboob Surge', 0.9, 34, 48]], basic: 'Semburan Pasir' },
    aurora:     { name: 'Aurora',      color: 0x7dffd0, a: 0xc88aff, sk: [['Prismatic Arc', 2.5, 5, 14], ['Polar Step', 0.6, 8, 16], ['Celestial Rift', 1.0, 36, 52]], basic: 'Percik Prisma' }
  };

  const F = {
    KEYS: KEYS, DATA: DATA,
    pairOf: function (key) { const r = []; Object.keys(PAIR).forEach(function (p) { if (PAIR[p] === key) { const e = p.split('+'), inv = {}; for (const c in CORE_EL) inv[CORE_EL[c]] = c; r.push(inv[e[0]], inv[e[1]]); } }); return r.sort(); }, K: {}, IMP: {}, BV: {}, projs: [], decals: 0, tracked: new Set(), lockT: 0, locked: false,
    bind: function (ctx) { C = ctx; },
    ctx: function () { return C; },
    keyOf: function (id) { const m = /^fusion_([a-z]+)_([a-z]+)$/.exec(String(id)); if (!m || !CORE_EL[m[1]] || !CORE_EL[m[2]]) return null; return PAIR[[CORE_EL[m[1]], CORE_EL[m[2]]].sort().join('+')] || null; },
    isFusion: function (id) { return String(id).indexOf('fusion_') === 0; },

    /* data elemen yang dipakai makeFusion() di rpg.js */
    build: function (id, key) {
      const d = DATA[key], col = d.color, css = '#' + col.toString(16).padStart(6, '0'), s = d.sk;
      const sk = (i, o) => Object.assign({ name: s[i][0], mul: s[i][1], cd: s[i][2], mana: s[i][3] }, o);
      const tbl = {
        plasma:     [{ type: 'fx', burn: { t: 3, dps: 0.22 }, pierce: true }, { type: 'dash', dist: 8, burn: { t: 1, dps: 0.1 } }, { type: 'aoe', at: 'self', radius: 7, delay: 1.6, destroy: false }],
        uap:        [{ type: 'fx', knock: 2.4 }, { type: 'fx', at: 'self' }, { type: 'aoe', radius: 7.5, delay: 1.0, at: 'target' }],
        uapbeku:    [{ type: 'fx' }, { type: 'fx', at: 'self' }, { type: 'aoe', radius: 10, delay: 1.1, at: 'target' }],
        magma:      [{ type: 'fx', burn: { t: 3, dps: 0.2 } }, { type: 'fx', burn: { t: 3, dps: 0.2 } }, { type: 'aoe', radius: 12, delay: 0.8, at: 'self' }],
        bara:       [{ type: 'fx', burn: { t: 3, dps: 0.2 } }, { type: 'fx' }, { type: 'aoe', radius: 9, delay: 0.8, at: 'target' }],
        kabutbeku:  [{ type: 'fx' }, { type: 'dash', dist: 11 }, { type: 'aoe', radius: 13, delay: 0.5, at: 'self' }],
        badai:      [{ type: 'fx', pierce: true }, { type: 'fx', at: 'target' }, { type: 'aoe', radius: 14, delay: 0.6, at: 'target' }],
        lumpur:     [{ type: 'fx' }, { type: 'fx', at: 'target' }, { type: 'aoe', radius: 11, delay: 0.8, at: 'self' }],
        topan:      [{ type: 'fx', pierce: true }, { type: 'fx', at: 'target' }, { type: 'aoe', radius: 11, delay: 0.8, at: 'target' }],
        kristal:    [{ type: 'fx' }, { type: 'fx', at: 'self' }, { type: 'aoe', radius: 7.5, delay: 1.0, at: 'target' }],
        saljubadai: [{ type: 'fx' }, { type: 'dash', dist: 9 }, { type: 'aoe', radius: 13, delay: 0.6, at: 'self' }],
        magnet:     [{ type: 'fx' }, { type: 'fx', at: 'self' }, { type: 'aoe', radius: 13, delay: 0.8, at: 'target' }],
        stormspark: [{ type: 'dash', dist: 12 }, { type: 'fx', at: 'self' }, { type: 'aoe', radius: 14, delay: 0.6, at: 'target' }],
        debu:       [{ type: 'fx' }, { type: 'fx', at: 'self' }, { type: 'aoe', radius: 16, delay: 0.5, at: 'self' }],
        aurora:     [{ type: 'fx', pierce: true }, { type: 'dash', dist: 11 }, { type: 'aoe', radius: 13, delay: 0.7, at: 'target' }]
      }[key];
      return {
        id: id, name: d.name, color: col, css: css, key: key,
        basic: { name: d.basic, type: 'proj', mul: 1.3, speed: key === 'plasma' || key === 'stormspark' ? 34 : 24, size: 0.42, range: 18, cd: 0.4, mana: 0 },
        s1: sk(0, tbl[0]), s2: sk(1, tbl[1]), ult: sk(2, tbl[2])
      };
    },

    /* ======================================================
       Pembantu umum
       ====================================================== */
    P: function () { return C.Player.pos; },
    enemies: function (cb) { J.Skills.enemies(cb); },
    circ: function (x, z, r, cb) { this.enemies(function (m) { if (Math.hypot(m.pos.x - x, m.pos.z - z) - m.radius <= r) cb(m); }); },
    cone: function (ox, oz, dx, dz, len, half, cb) {
      this.enemies(function (m) {
        const px = m.pos.x - ox, pz = m.pos.z - oz, d = Math.hypot(px, pz);
        if (d - m.radius > len) return;
        if (d < 1.5 + m.radius || Math.acos(clamp((px * dx + pz * dz) / (d || 1), -1, 1)) <= half) cb(m, d);
      });
    },
    rect: function (ox, oz, dx, dz, len, w, cb) {
      this.enemies(function (m) {
        const px = m.pos.x - ox, pz = m.pos.z - oz, al = px * dx + pz * dz, lat = Math.abs(-px * dz + pz * dx);
        if (al > -1 && al < len + m.radius && lat < w * 0.5 + m.radius) cb(m, al);
      });
    },
    hit: function (m, mul, el, extra, src) { C.Monsters.hurt(m, C.Combat.dmg(mul), el.id, extra || null, src || this.P()); },
    isBoss: function (m) { return !!(m.def && m.def.boss); },
    job: function (fn) { J.Skills.job(fn); },
    after: function (t, fn) { J.Skills.after(t, fn); },
    /* tugas berdurasi: fn(dt, t, k) tiap frame */
    zone: function (life, fn, onEnd) { let t = 0; J.Skills.job(function (dt) { t += dt; try { fn(dt, t, Math.min(1, t / life)); } catch (e) { console.error('[Fusion]', e); t = life; } if (t >= life) { if (onEnd) try { onEnd(); } catch (e) { console.error(e); } return true; } return false; }); },
    ticker: function (itv) { let a = 0; return function (dt) { a += dt; if (a >= itv) { a -= itv; return true; } return false; }; },
    lock: function (t) { C.Player.locked = true; this.locked = true; this.lockT = Math.max(this.lockT, t); },
    unlock: function () { if (this.locked) { C.Player.locked = false; this.locked = false; this.lockT = 0; } },

    /* ---------- status musuh ---------- */
    track: function (m) { this.tracked.add(m); },
    slow: function (m, t, f) {
      if (this.isBoss(m)) { const ph = (m.bs && m.bs.phase) || 1; f = Math.max(f, ph === 3 ? 0.82 : 0.7); t = Math.min(t, ph === 3 ? 1.6 : 2.5); }
      m.fSlowT = Math.max(m.fSlowT || 0, t); m.fSlow = Math.min(m.fSlow || 1, f); this.track(m);
    },
    shock: function (m, t, k) { m.fshock = { t: Math.max(t, (m.fshock && m.fshock.t) || 0), tick: 0.1, k: k || 0.2 }; this.track(m); },
    vuln: function (m, t, amt) { m.vuln = Math.max(m.vuln || 0, t); m.vulnF = 1 + amt; this.track(m); },
    blind: function (m, t) { m.blindT = Math.max(m.blindT || 0, this.isBoss(m) ? Math.min(t, 3) : t); this.track(m); },
    wet: function (m, t) { m.wetT = Math.max(m.wetT || 0, t); this.track(m); },
    /* angkat ke udara (bukan boss) lalu jatuh: cb dipanggil saat mendarat */
    lift: function (m, h, cb) {
      if (this.isBoss(m) || m.dead) return false;
      m.fAirV = Math.sqrt(2 * 22 * h); m.fAir = m.fAir || 0.01; m.fAirCb = cb || null; this.track(m); return true;
    },
    sink: function (m, depth, t) { m.fSink = depth; m.fSinkT = Math.max(m.fSinkT || 0, t); this.track(m); },
    /* tempelkan mesh ke monster sementara */
    attach: function (m, obj, life) {
      const sc = (m.group.scale && m.group.scale.x) || 1; obj.scale.multiplyScalar(1 / sc); obj.position.multiplyScalar(1 / sc);
      m.group.add(obj); (m.fAtt || (m.fAtt = [])).push({ o: obj, t: life, life: life }); this.track(m);
    },
    pull: function (m, x, z, amt, minD) {
      const dx = x - m.pos.x, dz = z - m.pos.z, d = Math.hypot(dx, dz); if (d < (minD || 0.8)) return;
      const k = (this.isBoss(m) ? 0.22 : 1) * Math.min(amt, d * 0.5) / d; C.Monsters.shift(m, dx * k, dz * k);
    },
    push: function (m, x, z, force) {
      let dx = m.pos.x - x, dz = m.pos.z - z; const d = Math.hypot(dx, dz) || 1; const f = (this.isBoss(m) ? 0.25 : 1) * force;
      m.kb.set(dx / d * f, 0, dz / d * f);
    },
    tangent: function (m, cx, cz, amt, dir) {
      const dx = m.pos.x - cx, dz = m.pos.z - cz, d = Math.hypot(dx, dz) || 1, k = (this.isBoss(m) ? 0.25 : 1) * amt;
      C.Monsters.shift(m, -dz / d * k * (dir || 1), dx / d * k * (dir || 1));
    },
    clearMon: function (m) {
      m.fSlow = 1; m.fSlowT = 0; m.fshock = null; m.vuln = 0; m.blindT = 0; m.wetT = 0; m.fAir = 0; m.fAirV = 0; m.fAirCb = null; m.fSink = 0; m.fSinkT = 0; m.lift = 0;
      if (m.fAtt) { m.fAtt.forEach(function (a) { m.group.remove(a.o); V().disposeTree(a.o); }); m.fAtt = null; }
    },
    updateMon: function (m, dt) {
      if (m.dead) { this.clearMon(m); return false; }
      let any = false;
      if (m.fSlowT > 0) { m.fSlowT -= dt; any = true; if (m.fSlowT <= 0) { m.fSlow = 1; m.fSlowT = 0; } }
      if (m.vuln > 0) { m.vuln -= dt; any = true; }
      if (m.blindT > 0) { m.blindT -= dt; any = true; m.aggroT = 0; }
      if (m.wetT > 0) { m.wetT -= dt; any = true; }
      if (m.fshock) {
        any = true; const s = m.fshock; s.t -= dt; s.tick -= dt;
        if (s.tick <= 0) {
          s.tick = 0.5; C.Monsters.dot(m, C.Stats.atk * s.k); if (m.dead) return false;
          if (!this.isBoss(m)) m.stunT = Math.max(m.stunT, 0.18);
          const v = V(); v.burst(m.pos.x, m.pos.y + 1.2 + (m.lift || 0), m.pos.z, { n: 4, speed: 3, life: 0.25, s0: 0.35, s1: 0.04, c0: 0xfff6a0, tex: 'spark', g: 0 });
        }
        if (s.t <= 0) m.fshock = null;
      }
      if (m.fAir > 0) {
        any = true; m.fAir += m.fAirV * dt; m.fAirV -= 22 * dt; m.stunT = Math.max(m.stunT, 0.12);
        if (m.fAir <= 0 && m.fAirV < 0) { m.fAir = 0; m.fAirV = 0; const cb = m.fAirCb; m.fAirCb = null; if (cb) cb(m); }
      }
      if (m.fSinkT > 0) { m.fSinkT -= dt; any = true; if (m.fSinkT <= 0) m.fSink = 0; }
      m.lift = (m.fAir || 0) - (m.fSink || 0);
      if (m.fAtt) {
        for (let i = m.fAtt.length - 1; i >= 0; i--) {
          const a = m.fAtt[i]; a.t -= dt; any = true;
          if (a.t <= 0) { m.group.remove(a.o); V().disposeTree(a.o); m.fAtt.splice(i, 1); if (a.onEnd) a.onEnd(); }
          else if (a.t < 0.3) a.o.scale.multiplyScalar(Math.max(0.5, 1 - dt * 3));
        }
        if (!m.fAtt.length) m.fAtt = null;
      }
      return any;
    },

    /* ---------- proyektil ---------- */
    shoot: function (o) {
      const v = V(), g = new T.Group(), p = {
        x: o.x, z: o.z, y: o.y == null ? gh(o.x, o.z) + 1.1 : o.y, dx: o.dx, dz: o.dz, speed: o.speed, life: o.range / o.speed, t: 0, r: o.r || 0.8,
        o: o, hit: new Set(), g: g, vy: 0, dead: false
      };
      if (o.arc) { // lemparan parabola menuju titik jatuh
        const d = Math.hypot(o.arc.tx - o.x, o.arc.tz - o.z), T0 = Math.max(0.35, d / o.speed); p.life = T0; p.dx = (o.arc.tx - o.x) / (d || 1); p.dz = (o.arc.tz - o.z) / (d || 1);
        p.speed = d / T0; p.vy = (gh(o.arc.tx, o.arc.tz) + 0.4 - p.y) / T0 + 0.5 * 18 * T0; p.gy = 18;
      }
      g.rotation.y = Math.atan2(p.dx, p.dz);
      p.tickF = o.build ? o.build(g, p) : null;
      g.position.set(p.x, p.y, p.z); J.Game.scene.add(g);
      this.projs.push(p); return p;
    },
    endProj: function (p, why) {
      if (p.dead) return; p.dead = true;
      try { if (p.o.onEnd) p.o.onEnd(p, why); } catch (e) { console.error('[Fusion]', e); }
      J.Game.scene.remove(p.g); V().disposeTree(p.g);
    },
    updateProjs: function (dt) {
      for (let i = this.projs.length - 1; i >= 0; i--) {
        const p = this.projs[i], o = p.o;
        p.t += dt; p.x += p.dx * p.speed * dt; p.z += p.dz * p.speed * dt;
        if (o.arc) { p.y += p.vy * dt; p.vy -= p.gy * dt; } else p.y = gh(p.x, p.z) + (o.h == null ? 1.1 : o.h);
        p.g.position.set(p.x, p.y, p.z);
        if (p.tickF) p.tickF(p, dt);
        let done = p.t >= p.life, why = 'range';
        if (!done) {
          const self = this;
          this.enemies(function (m) {
            if (done && !o.pierce) return;
            if (p.hit.has(m)) return;
            if (Math.hypot(m.pos.x - p.x, m.pos.z - p.z) < m.radius + p.r && (!o.arc || p.y < m.pos.y + (m.def.labelY || 2) + 0.5)) {
              p.hit.add(m); if (o.onHit) o.onHit(p, m);
              if (!o.pierce) { done = true; why = 'hit'; }
            }
          });
        }
        if (done) { this.projs.splice(i, 1); this.endProj(p, why); }
      }
    },

    /* ======================================================
       SUARA  (Web Audio sintetis per Fusion + peristiwa)
       ====================================================== */
    _snd: [],
    SND: {
      plasma:     { w: 'sawtooth', f: [2100, 260], n: ['bandpass', 7000, 1400, 3], x: 'crackle' },
      uap:        { w: 'triangle', f: [520, 240], n: ['highpass', 3000, 6000, 0.7], x: 'hiss' },
      uapbeku:    { w: 'sine', f: [1700, 900], n: ['highpass', 5200, 3000, 1], x: 'chime' },
      magma:      { w: 'square', f: [110, 42], n: ['lowpass', 800, 90, 1.4], x: 'rumble' },
      bara:       { w: 'sawtooth', f: [340, 190], n: ['bandpass', 1500, 500, 1.4], x: 'crackle' },
      kabutbeku:  { w: 'sine', f: [1300, 700], n: ['highpass', 4200, 2600, 0.8], x: 'chime' },
      badai:      { w: 'sawtooth', f: [900, 120], n: ['bandpass', 3800, 300, 1.2], x: 'rain' },
      lumpur:     { w: 'sine', f: [160, 55], n: ['lowpass', 520, 120, 2], x: 'squelch' },
      topan:      { w: 'sine', f: [420, 760], n: ['bandpass', 1200, 2800, 2.2], x: 'swirl' },
      kristal:    { w: 'triangle', f: [1900, 1200], n: ['highpass', 6000, 3500, 1], x: 'shatter' },
      saljubadai: { w: 'sine', f: [300, 200], n: ['bandpass', 2400, 600, 1.2], x: 'swirl' },
      magnet:     { w: 'square', f: [78, 150], n: ['bandpass', 600, 900, 4], x: 'hum' },
      stormspark: { w: 'sawtooth', f: [1500, 500], n: ['bandpass', 3000, 6500, 1.8], x: 'zap' },
      debu:       { w: 'triangle', f: [200, 130], n: ['bandpass', 1700, 800, 0.7], x: 'sand' },
      aurora:     { w: 'sine', f: [1100, 1650], n: ['highpass', 5000, 7000, 1.4], x: 'chime2' }
    },
    snd: function (key, ev, vol) {
      const A = J.rpg && J.rpg.Audio, S = this.SND[key]; if (!A || !S || !A.unlock || !A.unlock()) return;
      const c = A.ctx; if (!c || !A.sfxGain) return;
      const now = c.currentTime, big = ev === 'ult' || ev === 'ultHit';
      // batasi tumpukan suara: maksimal 5 dalam 150 ms (ultimate selalu boleh)
      this._snd = this._snd.filter(function (t) { return now - t < 0.15; });
      if (!big && this._snd.length >= 5) return; this._snd.push(now);
      if (!A.noiseBuf) { const n = c.sampleRate * 1.5, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; A.noiseBuf = b; }
      const E = { cast: [0.35, 1, 0.5], shot: [0.28, 1.2, 0.45], hit: [0.22, 0.7, 0.55], ult: [1.1, 0.55, 0.8], ultHit: [1.0, 0.4, 0.95], end: [0.4, 0.6, 0.3] }[ev] || [0.3, 1, 0.5];
      const dur = E[0], fs = E[1], lvl = E[2] * (vol == null ? 1 : vol) * 0.8;
      const out = A.sfxGain;
      const tone = function (type, f0, f1, d, l, delay) {
        const o = c.createOscillator(), g = c.createGain(); delay = delay || 0; o.type = type;
        o.frequency.setValueAtTime(Math.max(25, f0), now + delay); o.frequency.exponentialRampToValueAtTime(Math.max(25, f1), now + delay + d);
        g.gain.setValueAtTime(0.0001, now + delay); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, l), now + delay + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + delay + d);
        o.connect(g); g.connect(out); o.start(now + delay); o.stop(now + delay + d + 0.05);
      };
      const noise = function (type, f0, f1, q, d, l, delay) {
        const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); delay = delay || 0; s.buffer = A.noiseBuf; f.type = type; f.Q.value = q;
        f.frequency.setValueAtTime(Math.max(40, f0), now + delay); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + delay + d);
        g.gain.setValueAtTime(0.0001, now + delay); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, l), now + delay + Math.min(0.05, d * 0.25)); g.gain.exponentialRampToValueAtTime(0.0001, now + delay + d);
        s.connect(f); f.connect(g); g.connect(out); s.start(now + delay); s.stop(now + delay + d + 0.05);
      };
      tone(S.w, S.f[0] * fs, S.f[1] * fs, dur, lvl * 0.5);
      noise(S.n[0], S.n[1] * (ev === 'hit' ? 0.8 : 1), S.n[2], S.n[3], dur, lvl * 0.45);
      const x = S.x;
      if (x === 'crackle') for (let i = 0; i < (big ? 6 : 3); i++) noise('highpass', 5000, 2500, 1, 0.04, lvl * 0.5, rand(0, dur * 0.9));
      else if (x === 'hiss') noise('highpass', 4000, 9000, 0.6, dur * 1.3, lvl * 0.35);
      else if (x === 'chime' || x === 'chime2') { tone('sine', 2200 * fs, 2200 * fs * 0.98, dur * 1.2, lvl * 0.22); tone('sine', 3400 * fs, 3300 * fs, dur, lvl * 0.15, 0.04); if (x === 'chime2') tone('sine', 1760 * fs, 2640 * fs, dur * 1.4, lvl * 0.2, 0.08); }
      else if (x === 'rumble') tone('sine', 62, 30, dur * 1.4, lvl * 0.8);
      else if (x === 'rain') { noise('highpass', 7000, 5000, 0.5, dur * 1.5, lvl * 0.3); tone('sawtooth', 70, 38, dur * 1.2, lvl * 0.4, 0.05); }
      else if (x === 'squelch') { tone('sine', 220 * fs, 70, 0.18, lvl * 0.5); noise('lowpass', 900, 150, 3, 0.2, lvl * 0.4, 0.05); }
      else if (x === 'swirl') { noise('bandpass', 500, 3200, 3, dur * 0.6, lvl * 0.4); noise('bandpass', 3200, 500, 3, dur * 0.6, lvl * 0.35, dur * 0.5); }
      else if (x === 'shatter') { for (let i = 0; i < (big ? 6 : 3); i++) { noise('highpass', 7000, 3000, 1, 0.07, lvl * 0.45, rand(0, dur * 0.7)); tone('triangle', rand(2400, 4200), 1500, 0.1, lvl * 0.18, rand(0, dur * 0.7)); } }
      else if (x === 'hum') { tone('square', 80 * fs, 83 * fs, dur * 1.3, lvl * 0.3); tone('sine', 160 * fs, 150 * fs, dur * 1.3, lvl * 0.3); }
      else if (x === 'zap') { for (let i = 0; i < 3; i++) tone('sawtooth', rand(1800, 3000), 400, 0.08, lvl * 0.25, i * 0.05); }
      else if (x === 'sand') noise('bandpass', 2200, 900, 0.5, dur * 1.4, lvl * 0.4);
      if (big) { tone('sine', 90, 28, dur * 1.2, lvl * 0.9); noise('lowpass', 900, 70, 0.8, dur * 1.2, lvl * 0.5); }
    },

    /* ======================================================
       Pembantu visual
       ====================================================== */
    spr: function (g, tex, col, s, op) {
      const sp = new T.Sprite(new T.SpriteMaterial({ map: V().tex(tex), color: col, transparent: true, opacity: op == null ? 1 : op, depthWrite: false, blending: T.AdditiveBlending }));
      sp.scale.setScalar(s); g.add(sp); return sp;
    },
    stamp: function (x, z, r, tex, col, life, op, rot) {
      if (this.decals >= 16) return; this.decals++;
      const rec = V().stamp(x, z, r, tex, col, life, op, rot); rec.onEnd = () => { this.decals = Math.max(0, this.decals - 1); };
    },
    ring: function (x, z, r0, r1, col, life, op) { V().ringWave(x, z, r0, r1, col, life, { opacity: op == null ? 0.8 : op }); },
    /* efek lingkungan ringan: tanda lantai sesuai elemen (tidak merusak map) */
    env: function (key, x, z, r) {
      const E = { plasma: ['scorch', 0xffffff], magma: ['scorch', 0xffa060], uap: ['cloud', 0xdddddd], uapbeku: ['frost', 0xcff4ff], kabutbeku: ['frost', 0xffffff], kristal: ['crack', 0xbfe8ff], lumpur: ['scorch', 0x8a6238], debu: ['smoke', 0xd9b46c], saljubadai: ['frost', 0xffffff], magnet: ['crack', 0xb2c0d6], badai: ['scorch', 0xaaccff], stormspark: ['scorch', 0xb8ffe8], bara: ['scorch', 0xffa23a], topan: ['ringwave', 0x9feaff], aurora: ['frost', 0x9affd8] }[key];
      if (!E) return;
      this.stamp(x, z, r, E[0], E[1], 3.2, 0.6, rand(0, TAU));
    },
    glowFlash: function (hex, a, d) { V().flash(hex, a, d); },

    /* ======================================================
       Antarmuka dengan rpg.js
       ====================================================== */
    cast: function (slot, el, sk, aim, tgt) {
      const key = el.key || this.keyOf(el.id), K = this.K[key]; if (!K) return false;
      const fn = K[slot]; if (!fn) return false;       // dash dan basic ditangani Combat
      const P = C.Player.pos, ctx = { el: el, sk: sk, key: key, slot: slot, dir: aim.dir.clone(), aim: aim, tgt: tgt, P: P };
      if (sk.type === 'dash') return false;
      this.snd(key, slot === 'ult' ? 'ult' : 'cast');
      fn.call(this, ctx);
      return true;
    },
    projVis: function (el, slot, sk, dir) {
      const key = typeof el === 'string' ? this.keyOf(el) : el.key; const bv = this.BV[key]; const v = V();
      const g = new T.Group(); g.rotation.y = Math.atan2(dir.x, dir.z);
      const tick = bv ? bv(g, sk) : null; let tt = 0;
      this.snd(key, 'shot', 0.8);
      return { mesh: g, tick: function (p, dt) { tt += dt; if (tick) tick(p, dt, tt); }, hit: function (p) { const f = F.IMP[key]; if (f) f(p.x, p.mesh.position.y, p.z, 0.6); F.snd(key, 'hit', 0.7); } };
    },
    dashStart: function (el, d) { const K = this.K[el.key || this.keyOf(el.id)]; if (K && K.dashStart) K.dashStart.call(this, el, d); this.snd(el.key || this.keyOf(el.id), 'cast'); },
    dashTick: function (el, d, dt) { const K = this.K[el.key || this.keyOf(el.id)]; if (K && K.dashTick) K.dashTick.call(this, el, d, dt); },
    dashEnd: function (el, d) { const K = this.K[el.key || this.keyOf(el.id)]; if (K && K.dashEnd) K.dashEnd.call(this, el, d); },

    update: function (dt) {
      if (this.locked) { this.lockT -= dt; if (this.lockT <= 0) this.unlock(); }
      this.updateProjs(dt);
      for (const m of this.tracked) { if (!this.updateMon(m, dt)) this.tracked.delete(m); }
      for (let i = 0; i < KEYS.length; i++) { const k = this.K[KEYS[i]]; if (k && k.tick) k.tick.call(this, dt); }
    },
    clear: function () {
      for (const p of this.projs) { J.Game.scene.remove(p.g); V().disposeTree(p.g); p.dead = true; }
      this.projs.length = 0; this.decals = 0;
      for (const m of Array.from(this.tracked)) this.clearMon(m);
      this.tracked.clear(); this.unlock();
      for (let i = 0; i < KEYS.length; i++) { const k = this.K[KEYS[i]]; if (k && k.reset) { try { k.reset.call(this); } catch (e) { /* abaikan */ } } }
    }
  };

  J.Fusion = F;
})();
