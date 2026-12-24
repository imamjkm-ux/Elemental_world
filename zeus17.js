/* zeus17.js - V1.7.0: Lima prajurit penjaga Zeus (Ryan, Erwin, Adrian, Masukan, Alip) + Boss Zeus 4 fase + sinematik + penyerahan Avoltra.
   Memakai kerangka boss cerita (S.BOSSES / S.ATT / B2). Dimuat setelah world2*.js, npcs3.js, avoltra.js. */
(function boot17(n) {
  'use strict';
  const J = window.JKM, T = window.THREE, S = J.Story, W2 = J.World2, R = J.rpg;
  if (!S || !S.B2 || !W2 || !W2.pos || !W2.pos.throne2 || !R) { if ((n || 0) < 900) { setTimeout(function () { boot17((n || 0) + 1); }, 100); } else console.warn('zeus17: prasyarat belum siap'); return; }   /* V2.3.0: coba lagi (urutan muat kadang membuat World2 belum siap) */
  const B2 = S.B2, H = S.H, hyp = Math.hypot, TAU = Math.PI * 2, rnd = H.rnd, mat = H.mat, glow = H.glow, mesh = H.mesh, ATT = S.ATT;
  const VF = function () { return J.VFX; }, GM = function () { return J.Game; }, C = function () { return S.C; };
  const PP = function () { return S.C.Player.pos; }, gy = function (x, z) { return GM().heightAt(x, z); };
  const TH = W2.pos.throne2, ARENA = { x: 420, z: -652 };
  const GOLD = 0xffd860, BLUE = 0xbfe0ff, YEL = 0xffe14a;
  const KEY = 'jkm_zeus17';
  const Z = J.Zeus = { state: 0, soldiers: [], boss: null, done: false, lockedEl: false, cine: null };
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) { Z.done = !!d.done; Z.soldiersDown = !!d.sd; } } catch (e) { }
  const save = function () { try { localStorage.setItem(KEY, JSON.stringify({ done: Z.done, sd: !!Z.soldiersDown })); } catch (e) { } };
  Z.save = save;
  const say = function (who, text, s) { try { S.bark(who, text, s || 3.6); } catch (e) { } };
  const toast = function (t, k) { try { C().UI.toast(t, k || 'good'); } catch (e) { } };
  const tele = function (k, x, z, s, rot, life, o) { VF().telegraph(k, x, z, s, rot, life, o); };
  const dmgP = function (n) { if (!C().Stats.dead) S.dmgPlayer ? S.dmgPlayer(Math.max(1, Math.round(n))) : C().Stats.hurt(n); };
  const lvK = function () { return S.lvScale(Math.max(C().Stats.level, 15)) * 0.55 + 0.45; };

  /* ============ efek stun & dorong pemain (berimbang: maksimal 1.4 dtk, kebal stun 6 dtk sesudahnya) ============ */
  const PS = Z.pstun = { t: 0, imm: 0, ring: null };
  Z.stunPlayer = function (t, why) {
    const P = C().Player, St = C().Stats; if (St.dead || PS.imm > 0 || PS.t > 0 || (Z.cine && Z.cine.on)) return false;
    t = Math.min(1.4, t); PS.t = t; PS.imm = t + 6; P.locked = true; C().Input && (C().Input.attackHeld = false);
    if (!PS.ring) { PS.ring = new T.Group(); for (let i = 0; i < 4; i++) mesh('sph', glow(YEL, 0.95), 0.16, 0.16, 0.16, Math.cos(i * TAU / 4) * 0.5, 0, Math.sin(i * TAU / 4) * 0.5, PS.ring); }
    GM().scene.add(PS.ring); toast(why || 'Tersambar! Terkena stun sebentar', 'warn'); return true;
  };
  Z.pushPlayer = function (fx, fz, dist) { const P = C().Player, dx = P.pos.x - fx, dz = P.pos.z - fz, d = hyp(dx, dz) || 1; const nx = P.pos.x + dx / d * dist, nz = P.pos.z + dz / d * dist; if (gy(nx, nz) > 1) { P.pos.x = nx; P.pos.z = nz; } };
  function pstunTick(dt) {
    PS.imm = Math.max(0, PS.imm - dt);
    if (PS.t > 0) {
      const P = C().Player; PS.t -= dt; P.locked = true; if (PS.ring) { PS.ring.position.set(P.pos.x, P.pos.y + 2.5, P.pos.z); PS.ring.rotation.y += dt * 7; }
      if (PS.t <= 0 || C().Stats.dead) { PS.t = 0; if (!(Z.cine && Z.cine.on) && !S.busy()) P.locked = false; if (PS.ring && PS.ring.parent) PS.ring.parent.remove(PS.ring); }
    }
  }

  /* ============ model prajurit ============ */
  const ROLES = {
    ryan: { name: 'Ryan', title: 'Komandan Pedang', col: 0x2a4a9a, trim: GOLD, plume: 0xd02a2a, hp: 1500, dmg: 24, range: 3.4, chase: 7.4, atkCd: 1.0, windup: 0.42, w: 'sword' },
    erwin: { name: 'Erwin', title: 'Penombak Langit', col: 0x2a7a8a, trim: 0xd8e8f0, plume: 0x2ad0d0, hp: 1350, dmg: 27, range: 5.6, chase: 6.6, atkCd: 1.35, windup: 0.55, w: 'spear' },
    adrian: { name: 'Adrian', title: 'Pemanah Petir', col: 0x3a6a3a, trim: 0xc8e070, plume: 0xe8e050, hp: 950, dmg: 22, range: 24, chase: 5.6, atkCd: 1.55, windup: 0.7, w: 'bow', ranged: true },
    masukan: { name: 'Masukan', title: 'Pelindung Tameng', col: 0x6a6a78, trim: 0xe0e0f0, plume: 0x9a9aff, hp: 2800, dmg: 18, range: 3.0, chase: 5.6, atkCd: 1.5, windup: 0.5, w: 'shield', scale: 1.1 },
    alip: { name: 'Alip', title: 'Bayangan Pedang Kembar', col: 0x6a2a8a, trim: 0xe0a8ff, plume: 0xff60e0, hp: 1050, dmg: 20, range: 2.7, chase: 9.6, atkCd: 0.7, windup: 0.28, w: 'dual' }
  };
  function buildSoldier(key) {
    const r = ROLES[key], g = new T.Group(), mats = [], parts = {};
    const M = function (c, e) { const m = mat(c, e || 0); mats.push(m); m.userData.be = e || 0; return m; };
    const armor = M(r.col), trim = M(r.trim, 0x3a3010), skin = M(0xe8c8a0), dark = M(0x22222c), cloth = M(0xf0ead8);
    const body = new T.Group(); g.add(body); parts.body = body;
    parts.legL = new T.Group(); parts.legL.position.set(-0.28, 1.0, 0); body.add(parts.legL); parts.legR = new T.Group(); parts.legR.position.set(0.28, 1.0, 0); body.add(parts.legR);
    [parts.legL, parts.legR].forEach(function (l) { mesh('box', dark, 0.36, 1.0, 0.4, 0, -0.5, 0, l); mesh('box', trim, 0.4, 0.25, 0.46, 0, -0.95, 0.03, l); });
    mesh('box', armor, 1.1, 1.1, 0.64, 0, 1.65, 0, body); mesh('box', trim, 0.9, 0.14, 0.68, 0, 1.15, 0, body); mesh('box', trim, 0.5, 0.5, 0.1, 0, 1.75, 0.34, body);
    mesh('box', cloth, 0.9, 0.7, 0.1, 0, 0.95, 0.3, body);
    [-1, 1].forEach(function (s) { mesh('box', trim, 0.5, 0.3, 0.6, s * 0.75, 2.15, 0, body); });
    parts.head = mesh('box', skin, 0.55, 0.55, 0.55, 0, 2.4, 0, body); mesh('box', dark, 0.38, 0.07, 0.06, 0, 2.43, 0.28, parts.head.parent);
    const helm = mesh('box', armor, 0.64, 0.4, 0.64, 0, 2.62, 0, body); mesh('box', trim, 0.66, 0.08, 0.66, 0, 2.45, 0, body);
    const pl = mesh('box', M(r.plume), 0.12, 0.5, 0.5, 0, 2.98, -0.05, body); pl.rotation.x = -0.3;
    parts.armL = new T.Group(); parts.armL.position.set(-0.78, 2.0, 0); body.add(parts.armL); parts.armR = new T.Group(); parts.armR.position.set(0.78, 2.0, 0); body.add(parts.armR);
    [parts.armL, parts.armR].forEach(function (a) { mesh('box', armor, 0.3, 1.0, 0.32, 0, -0.5, 0, a); mesh('box', skin, 0.28, 0.26, 0.3, 0, -1.1, 0, a); });
    const wp = parts.weapon = new T.Group(); wp.position.set(0, -1.1, 0.1); parts.armR.add(wp);
    const steel = M(0xdfe6ee, 0x202830), lt = glow(YEL, 0.85);
    if (r.w === 'sword' || r.w === 'dual') {
      mesh('box', steel, 0.12, 2.0, 0.05, 0, 1.0, 0, wp); mesh('box', trim, 0.5, 0.1, 0.12, 0, 0.0, 0, wp); mesh('box', lt, 0.05, 1.7, 0.07, 0, 1.0, 0, wp);
      if (r.w === 'dual') { const w2 = parts.weapon2 = new T.Group(); w2.position.set(0, -1.1, 0.1); parts.armL.add(w2); mesh('box', steel, 0.12, 1.8, 0.05, 0, 0.9, 0, w2); mesh('box', trim, 0.46, 0.1, 0.12, 0, 0, 0, w2); mesh('box', glow(0xe0a8ff, 0.85), 0.05, 1.5, 0.07, 0, 0.9, 0, w2); }
    } else if (r.w === 'spear') {
      mesh('box', M(0x6a4a2a), 0.1, 4.4, 0.1, 0, 1.2, 0, wp); mesh('cone', steel, 0.3, 0.9, 0.12, 0, 3.6, 0, wp); mesh('box', lt, 0.05, 0.7, 0.07, 0, 3.4, 0, wp); mesh('box', M(r.plume), 0.28, 0.4, 0.06, 0, 3.0, 0, wp);
    } else if (r.w === 'bow') {
      const bw = mesh('torus', M(0x8a5a2a), 1.0, 1.0, 0.1, 0, 0.7, 0, wp); bw.rotation.y = Math.PI / 2; bw.scale.set(0.12, 1.5, 0.5); mesh('box', glow(0xfff0a0, 0.7), 0.02, 2.0, 0.02, 0, 0.7, -0.05, wp);
      parts.quiver = mesh('box', M(0x4a3a22), 0.24, 0.9, 0.24, 0.2, 2.1, -0.45, body);
    } else if (r.w === 'shield') {
      mesh('box', M(0x8a8a98), 0.3, 1.0, 0.3, 0, 0.4, 0, wp); mesh('sph', M(0x9a9ab0), 0.34, 0.34, 0.34, 0, 0.95, 0, wp);   // palu
      const sh = parts.shield = new T.Group(); sh.position.set(-0.15, -0.6, 0.45); parts.armL.add(sh); mesh('box', trim, 1.5, 2.0, 0.14, 0, 0, 0, sh); mesh('box', armor, 1.3, 1.8, 0.2, 0, 0, 0.04, sh); mesh('box', glow(YEL, 0.9), 0.5, 1.1, 0.06, 0, 0, 0.16, sh); mesh('box', glow(YEL, 0.9), 1.0, 0.25, 0.06, 0, 0.1, 0.16, sh);
    }
    if (r.w !== 'shield' && r.w !== 'dual') { const sh = parts.buckler = new T.Group(); sh.position.set(-0.1, -0.7, 0.3); parts.armL.add(sh); if (r.w !== 'bow') { mesh('box', trim, 0.8, 0.9, 0.1, 0, 0, 0, sh); mesh('box', armor, 0.64, 0.74, 0.14, 0, 0, 0.03, sh); } }
    const aura = parts.aura = mesh('sph', glow(r.trim, 0.0), 2.2, 2.4, 2.2, 0, 1.8, 0, g); aura.visible = false;
    return { group: g, mats: mats, parts: parts };
  }
  function soldierDef(key, i) {
    const r = ROLES[key], base = C().MONSTER_TYPES.golem, k = lvK();
    return Object.assign({}, base, { id: 'zs_' + key, zsoldier: key, name: r.name, bossTitle: r.title, hp: Math.round(r.hp * k), dmg: Math.round(r.dmg * (0.85 + Math.max(C().Stats.level, 15) * 0.04)), exp: 380, gold: [90, 140], loot: [], weak: 'earth', resist: '',
      radius: 0.95 * (r.scale || 1), detect: 60, leash: 160, patrol: 3, speed: 3.2, chaseSpeed: r.chase, range: r.range, ranged: !!r.ranged, atkCd: r.atkCd, windup: r.windup, hover: 0, labelY: 3.9 * (r.scale || 1), respawn: 1e9, def: 0.06, ccRes: 0.5,
      build: function () { return buildSoldier(key); }, noTier: true });
  }

  /* ============ perilaku prajurit ============ */
  const alive = function () { return Z.soldiers.filter(function (m) { return !m.dead; }); };
  const P0 = function () { return C().Player; };
  function swingFx(m, col, r) { const x = m.pos.x + Math.sin(m.heading) * r * 0.6, z = m.pos.z + Math.cos(m.heading) * r * 0.6; VF().ringWave(x, z, 0.4, r * 0.8, col, 0.25); VF().burst(x, m.pos.y + 1.4, z, { n: 8, speed: 5, life: 0.3, s0: 0.6, s1: 0.04, c0: col, c1: 0xffffff }); }
  function inCone(m, range, half) { const p = PP(), dx = p.x - m.pos.x, dz = p.z - m.pos.z, d = hyp(dx, dz), da = Math.atan2(dx, dz) - m.heading; return d < range && Math.abs(Math.atan2(Math.sin(da), Math.cos(da))) < half; }
  function inRect(m, len, wid) { const p = PP(), dx = p.x - m.pos.x, dz = p.z - m.pos.z, s = Math.sin(m.heading), c = Math.cos(m.heading), f = dx * s + dz * c, l = dx * c - dz * s; return f > -0.5 && f < len && Math.abs(l) < wid / 2; }
  const M0 = C().Monsters, strike0 = M0.strike, anim0 = M0.animate;
  M0.strike = function (m) {
    const D = m.def; if (!D.zsoldier) return strike0.apply(this, arguments);
    const key = D.zsoldier, dm = D.dmg; m.slamT = 0.4; const pd = hyp(PP().x - m.pos.x, PP().z - m.pos.z);
    if (key === 'ryan') { swingFx(m, 0x6aa0ff, 4); if (inCone(m, 4.2, 1.2)) dmgP(dm); }
    else if (key === 'erwin') { const mm = glow(0xaaf0ff, 0.9), s = mesh('cyl', mm, 0.3, 6, 0.3, m.pos.x + Math.sin(m.heading) * 3, m.pos.y + 1.6, m.pos.z + Math.cos(m.heading) * 3); s.rotation.set(Math.PI / 2, m.heading, 0); s.rotation.order = 'YXZ'; s.rotation.set(Math.PI / 2, m.heading, 0); B2.add(s, 0.18); VF().burst(m.pos.x + Math.sin(m.heading) * 6, m.pos.y + 1.4, m.pos.z + Math.cos(m.heading) * 6, { n: 8, speed: 6, life: 0.3, s0: 0.5, s1: 0.04, c0: 0xaaf0ff, c1: 0xffffff }); if (inRect(m, 6.4, 1.8)) dmgP(dm); }
    else if (key === 'adrian') { const a0 = Math.atan2(PP().x - m.pos.x, PP().z - m.pos.z), n = m.hp < m.maxHp * 0.5 ? 3 : 1; for (let i = 0; i < n; i++) S.shootP(m, a0 + (i - (n - 1) / 2) * 0.18, 27, dm, 0xfff0a0, 0.24); VF().burst(m.pos.x, m.pos.y + 2, m.pos.z, { n: 6, speed: 4, life: 0.25, s0: 0.4, s1: 0.03, c0: 0xfff0a0, c1: 0xffffff }); }
    else if (key === 'masukan') { swingFx(m, 0xb0b0ff, 3.6); if (inCone(m, 3.6, 1.0)) { dmgP(dm); Z.pushPlayer(m.pos.x, m.pos.z, 3.2); } }
    else if (key === 'alip') { swingFx(m, 0xe0a8ff, 3.2); if (inCone(m, 3.4, 1.3)) dmgP(dm * 0.8); m._hit2 = 0.22; }
    return;
  };
  M0.animate = function (m, dt) {
    const D = m.def; if (!D.zsoldier) return anim0.apply(this, arguments);
    m.phase += dt * (m.moving ? 10 : 2.2); const p = m.parts, s = Math.sin(m.phase), key = D.zsoldier, w = m.state === 'windup', sl = m.slamT > 0, k = Math.min(1, dt * 16);
    const lerp = function (a, b) { return a + (b - a) * k; };
    const sw = m.moving ? s * 0.7 : 0; p.legL.rotation.x = sw; p.legR.rotation.x = -sw; p.body.position.y = Math.abs(sw) * 0.05 + (m.moving ? 0 : Math.sin(m.phase) * 0.02);
    let aR = -sw * 0.5, aL = sw * 0.5, rz = 0, lz = 0;
    if (key === 'ryan') { aR = w ? -2.7 : sl ? 0.9 : aR; }
    else if (key === 'erwin') { aR = w ? -0.4 : sl ? -1.5 : -1.1; p.weapon.rotation.x = w ? 1.4 : sl ? 1.2 : 0.3; }
    else if (key === 'adrian') { aL = w ? -1.55 : -0.5; aR = w ? -1.4 : -0.3; p.weapon.rotation.x = 0; }
    else if (key === 'masukan') { aL = w ? -1.4 : (m.zrush ? -1.6 : -0.6); aR = w ? -2.6 : sl ? 0.8 : aR; }
    else if (key === 'alip') { aR = w ? -2.4 : sl ? 1.0 : -Math.abs(sw); aL = w ? -2.4 : sl ? 1.0 : Math.abs(sw); }
    p.armR.rotation.x = lerp(p.armR.rotation.x, aR); p.armL.rotation.x = lerp(p.armL.rotation.x, aL); p.armR.rotation.z = lerp(p.armR.rotation.z, rz); p.armL.rotation.z = lerp(p.armL.rotation.z, lz);
    if (p.aura) { p.aura.visible = m.zguardFx > 0; if (m.zguardFx > 0) { m.zguardFx -= dt; p.aura.material.opacity = 0.25 * Math.min(1, m.zguardFx * 3); } }
  };
  /* tameng melindungi prajurit lain: damage ke prajurit non-tameng di dekat Masukan dikurangi */
  const hurt0 = M0.hurt; M0.hurt = function (m, d, elId, sk, src) {
    if (m && m.def && m.def.zsoldier && m.def.zsoldier !== 'masukan' && d) {
      const sh = Z.soldiers.find(function (o) { return o.def.zsoldier === 'masukan' && !o.dead && hyp(o.pos.x - m.pos.x, o.pos.z - m.pos.z) < 10; });
      if (sh) { d = Object.assign({}, d, { amount: Math.max(1, Math.round(d.amount * 0.55)) }); sh.zguardFx = 0.5; VF().ringWave(m.pos.x, m.pos.z, 0.3, 2.2, 0xb0b0ff, 0.3); }
    }
    return hurt0.call(this, m, d, elId, sk, src);
  };
  /* kerja sama + skill khusus */
  function soldierTick(dt) {
    const L = alive(); if (!L.length) return; const P = P0(), pp = P.pos;
    let near = false, hot = false; L.forEach(function (m) { if (hyp(m.pos.x - pp.x, m.pos.z - pp.z) < 26) near = true; if (m.aggroT > 0 || m.hp < m.maxHp) hot = true; });
    if ((near || hot) && !C().Stats.dead) L.forEach(function (m) { m.aggroT = Math.max(m.aggroT, 20); if (m.state === 'patrol' || m.state === 'return') m.state = 'chase'; });
    if (C().Stats.dead) return;
    L.forEach(function (m) {
      const key = m.def.zsoldier, d = hyp(pp.x - m.pos.x, pp.z - m.pos.z); m.zcd = (m.zcd || 4) - dt;
      if (m._hit2 > 0) { m._hit2 -= dt; if (m._hit2 <= 0) { swingFx(m, 0xe0a8ff, 3.2); if (inCone(m, 3.6, 1.3)) dmgP(m.def.dmg * 0.8); } }
      if (m.stunT > 0 || m.zrush) { if (m.zrush) rushTick(m, dt); return; }
      if (key === 'masukan' && m.zcd <= 0 && d < 15 && d > 4) startRush(m);
      else if (key === 'alip' && m.zcd <= 0 && d < 16 && d > 5) blink(m);
      else if (key === 'erwin' && m.zcd <= 0 && d < 9 && d > 3) { m.zcd = 7; m.zhop = 0.5; m.def = Object.assign({}, m.def); }   // tusukan melompat
      if (key === 'adrian' && d < 7 && m.state === 'chase') { m.speedMul = 1; }
    });
  }
  function blink(m) {   // Alip menghilang & muncul di belakang pemain
    m.zcd = 7.5; const P = PP(), a = P0().heading + Math.PI, nx = P.x + Math.sin(a) * 2.6, nz = P.z + Math.cos(a) * 2.6;
    VF().burst(m.pos.x, m.pos.y + 1.5, m.pos.z, { n: 16, speed: 6, life: 0.5, s0: 0.9, s1: 0.04, c0: 0xe0a8ff, c1: 0x30104a }); VF().ringWave(m.pos.x, m.pos.z, 0.3, 3, 0xe0a8ff, 0.4);
    if (gy(nx, nz) > 1) { m.pos.set(nx, gy(nx, nz), nz); m.heading = Math.atan2(P.x - nx, P.z - nz); m.atkCd = 0; }
    VF().burst(m.pos.x, m.pos.y + 1.5, m.pos.z, { n: 16, speed: 6, life: 0.5, s0: 0.9, s1: 0.04, c0: 0xe0a8ff, c1: 0xffffff });
  }
  /* SKILL TAMENG (terinspirasi Tigreal): Sacred Rush -> benturan -> Implosion (tarik + stun singkat) */
  function startRush(m) {
    const P = PP(); m.zcd = 9.5; m.zrush = { t: 0, ph: 0, a: Math.atan2(P.x - m.pos.x, P.z - m.pos.z), hit: false }; m.heading = m.zrush.a; m.stunT = 99;
    tele('rect', m.pos.x, m.pos.z, 15, m.zrush.a, 0.8, { width: 3.4 }); say('Masukan', 'Tameng ini takkan membiarkanmu lewat!', 2.4); VF().ringWave(m.pos.x, m.pos.z, 0.3, 3, 0xb0b0ff, 0.5);
  }
  function rushTick(m, dt) {
    const r = m.zrush, P = P0(); r.t += dt; m.stunT = 99; m.lift = 0;
    if (r.ph === 0) { if (r.t >= 0.8) { r.ph = 1; r.t = 0; } return; }
    if (r.ph === 1) {          // menerjang
      const sp = 30, nx = m.pos.x + Math.sin(r.a) * sp * dt, nz = m.pos.z + Math.cos(r.a) * sp * dt; if (gy(nx, nz) > 1) { m.pos.x = nx; m.pos.z = nz; } m.group.rotation.y = r.a;
      VF().emit && VF().emit({ x: m.pos.x, y: m.pos.y + 1, z: m.pos.z, c0: 0xb0b0ff, c1: 0x303060, s0: 0.9, s1: 0.1, life: 0.4, tex: 'glow' });
      const p = PP(); if (!r.hit && hyp(p.x - m.pos.x, p.z - m.pos.z) < 2.3 && Math.abs(p.y - m.pos.y) < 3) {
        r.hit = true; dmgP(m.def.dmg * 1.1); r.ph = 2; r.t = 0; VF().ringWave(m.pos.x, m.pos.z, 0.3, 6, 0xb0b0ff, 0.5); VF().burst(m.pos.x, m.pos.y + 1.5, m.pos.z, { n: 24, speed: 9, life: 0.6, s0: 1, s1: 0.05, c0: YEL, c1: 0xffffff }); S.shake(0.25, 0.4); C().Audio && C().Audio.sfx && C().Audio.sfx('boom', 0.6);
        // Implosion: tarik pemain ke depan tameng + stun singkat
        const fx = m.pos.x + Math.sin(r.a) * 2.2, fz = m.pos.z + Math.cos(r.a) * 2.2; r.pull = { x: fx, z: fz }; Z.stunPlayer(1.2, 'Tameng Masukan membenturmu! Stun sebentar');
        VF().ringWave(fx, fz, 5, 0.5, YEL, 0.5);
      }
      if (r.t >= 0.5) { r.ph = 2; r.t = 0; }
      return;
    }
    if (r.pull && r.t < 0.35) { const k = Math.min(1, dt * 10); P.pos.x += (r.pull.x - P.pos.x) * k; P.pos.z += (r.pull.z - P.pos.z) * k; }
    if (r.t >= 0.5) { m.zrush = null; m.stunT = 0; m.atkCd = 0.6; }
  }

  /* ============ Zeus: model ============ */
  function buildZeus() {
    const g = new T.Group(), mats = [], parts = {};
    const M = function (c, e) { const m = mat(c, e || 0); mats.push(m); m.userData.be = e || 0; return m; };
    const robe = M(0xf0e8d0, 0x2a2618), gold = M(GOLD, 0x6a4a08), skin = M(0xe8c8a0), white = M(0xffffff, 0x303030), dark = M(0x2a2a3a), blue = M(0x7ab0ff, 0x203a6a);
    const body = new T.Group(); g.add(body); parts.body = body;
    parts.legL = new T.Group(); parts.legL.position.set(-0.32, 1.25, 0); body.add(parts.legL); parts.legR = new T.Group(); parts.legR.position.set(0.32, 1.25, 0); body.add(parts.legR);
    [parts.legL, parts.legR].forEach(function (l) { mesh('box', robe, 0.46, 1.25, 0.5, 0, -0.62, 0, l); mesh('box', gold, 0.5, 0.3, 0.56, 0, -1.2, 0.03, l); });
    mesh('cone', robe, 1.5, 1.3, 1.1, 0, 1.05, 0, body).rotation.x = Math.PI;    // rok/jubah
    mesh('box', robe, 1.35, 1.5, 0.8, 0, 2.15, 0, body); mesh('box', gold, 1.0, 1.1, 0.14, 0, 2.2, 0.44, body); mesh('sph', glow(YEL, 0.95), 0.26, 0.26, 0.26, 0, 2.25, 0.54, body);
    mesh('box', gold, 1.42, 0.16, 0.86, 0, 1.55, 0, body);
    [-1, 1].forEach(function (s) { mesh('box', gold, 0.7, 0.36, 0.8, s * 0.95, 2.82, 0, body); mesh('cone', gold, 0.2, 0.7, 0.2, s * 1.15, 3.2, 0, body).rotation.z = -s * 0.4; });
    parts.head = mesh('box', skin, 0.72, 0.78, 0.7, 0, 3.35, 0, body);
    mesh('box', white, 0.74, 0.5, 0.2, 0, 3.05, 0.42, body); mesh('box', white, 0.5, 0.45, 0.14, 0, 2.7, 0.46, body);              // janggut
    mesh('box', white, 0.8, 0.3, 0.76, 0, 3.74, -0.02, body); [-1, 1].forEach(function (s) { mesh('box', white, 0.16, 0.9, 0.5, s * 0.45, 3.35, -0.05, body); });      // rambut panjang
    mesh('box', glow(BLUE, 1), 0.18, 0.08, 0.06, -0.19, 3.42, 0.37, body); mesh('box', glow(BLUE, 1), 0.18, 0.08, 0.06, 0.19, 3.42, 0.37, body);
    for (let i = 0; i < 9; i++) { const a = -1.3 + i * 0.32; mesh('box', M(0xe8c040, 0x6a5008), 0.2, 0.08, 0.1, Math.sin(a) * 0.45, 3.86, Math.cos(a) * 0.42 - 0.05, body); }   // mahkota daun emas
    parts.halo = mesh('torus', glow(GOLD, 0.7), 1.3, 1.3, 1.3, 0, 4.3, -0.3, body); parts.halo.rotation.x = Math.PI / 2 - 0.35;
    parts.armL = new T.Group(); parts.armL.position.set(-0.95, 2.65, 0); body.add(parts.armL); parts.armR = new T.Group(); parts.armR.position.set(0.95, 2.65, 0); body.add(parts.armR);
    [parts.armL, parts.armR].forEach(function (a) { mesh('box', robe, 0.38, 1.3, 0.4, 0, -0.65, 0, a); mesh('box', gold, 0.42, 0.3, 0.44, 0, -1.3, 0, a); mesh('box', skin, 0.34, 0.3, 0.36, 0, -1.55, 0, a); });
    const sw = parts.sword = new T.Group(); sw.position.set(0, -1.6, 0.2); parts.armR.add(sw);
    mesh('box', M(0xfff6a8, 0xc8a820), 0.18, 3.2, 0.07, 0, 1.6, 0, sw); mesh('box', glow(YEL, 0.85), 0.08, 3.0, 0.09, 0, 1.6, 0, sw); mesh('box', gold, 0.8, 0.14, 0.2, 0, 0.0, 0, sw); mesh('sph', glow(YEL, 0.5), 0.9, 3.4, 0.9, 0, 1.7, 0, sw);
    parts.cape = new T.Group(); parts.cape.position.set(0, 2.8, -0.45); body.add(parts.cape); mesh('box', M(0x2a4a9a, 0x0a1a4a), 1.5, 2.8, 0.1, 0, -1.4, 0, parts.cape); mesh('box', gold, 1.5, 0.14, 0.12, 0, -2.78, 0, parts.cape);
    parts.wings = new T.Group(); parts.wings.position.set(0, 2.6, -0.5); body.add(parts.wings); parts.wings.visible = false;
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const f = mesh('box', glow(i % 2 ? YEL : BLUE, 0.7), 0.12, 2.6 - i * 0.28, 0.05, s * (0.8 + i * 0.5), 0.6 - i * 0.2, 0, parts.wings); f.rotation.z = -s * (0.7 + i * 0.12); }
    parts.aura = mesh('sph', glow(0xbfe0ff, 0.14), 3.2, 3.6, 3.2, 0, 2.4, 0, body);
    parts.ring1 = mesh('torus', glow(YEL, 0.55), 2.4, 2.4, 2.4, 0, 2.3, 0, body); parts.ring2 = mesh('torus', glow(BLUE, 0.4), 3.2, 3.2, 3.2, 0, 2.3, 0, body); parts.ring2.rotation.x = 1.2;
    return { group: g, mats: mats, parts: parts };
  }
  S.BOSSES.zeus = { name: 'ZEUS', title: 'RAJA LANGIT · BOSS SKY KINGDOM', base: 'golem', custom: true, kind: 'zeus', build: buildZeus, scale: 1.7, hp: 17000, dmg: 46, range: 16, tint: YEL, bar: GOLD, exp: 6000, gold: [1500, 2200], phases: [0.66, 0.33], armor: 0.12,
    mod: { speed: 1.0, atkCd: 0.8, windup: 0.8, cd: 0.85 }, ult: 'zs_judge',
    kit: [['zs_bolt', 'zs_spear', 'zs_chain'], ['zs_bolt', 'zs_ring', 'zs_orbs', 'zs_dive', 'zs_chain', 'zs_spear'], ['zs_rain', 'zs_dive', 'zs_orbs', 'zs_ring', 'zs_chain', 'zs_bolt', 'zs_spear', 'zs_judge']] };
  /* ---- skill Zeus (masing-masing pola, efek, & animasi sendiri) ---- */
  const aim = function (m) { const p = PP(); return Math.atan2(p.x - m.pos.x, p.z - m.pos.z); };
  const hurtM = function (m, mul) { dmgP(m.def.dmg * mul); };
  const bk = function (x, z, y0) { try { W2.strike(x + rnd(-6, 6), (y0 || gy(x, z)) + 46, z + rnd(-6, 6), x, gy(x, z) + 0.5, z); } catch (e) { } };
  const pil = function (x, z, r, life) { const y0 = gy(x, z), a = glow(YEL, 0.9), b = glow(0xbfe0ff, 0.35); const o = new T.Group(); o.add(mesh('cyl', a, r * 0.5, 50, r * 0.5, x, y0 + 25, z)); o.add(mesh('cyl', b, r * 1.4, 50, r * 1.4, x, y0 + 25, z)); B2.add(o, life || 0.35); };
  ATT.zs_bolt = function (m, B) {
    const p = PP(), pts = [], n = m.sb.phase >= 2 ? 5 : 4;
    for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(0, 1), r = i === 0 ? 0 : rnd(4, 9); const x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (gy(x, z) < 1) continue; tele('circle', x, z, 3, 0, 1.0 + i * 0.22); pts.push({ x: x, z: z, t: 1.0 + i * 0.22 }); }
    return { dur: 2.4 + n * 0.12, start: function () { S.snd('li_charge'); }, tick: function (k, dt, tt) { pts.forEach(function (o) { if (!o.h && tt >= o.t) { o.h = 1; bk(o.x, o.z); pil(o.x, o.z, 1.2); VF().ringWave(o.x, o.z, 0.3, 3, YEL, 0.4); VF().burst(o.x, gy(o.x, o.z) + 1, o.z, { n: 16, speed: 7, life: 0.5, s0: 0.9, s1: 0.04, c0: YEL, c1: 0xffffff }); S.shake(0.14, 0.25); S.snd('boom'); const q = PP(); if (hyp(q.x - o.x, q.z - o.z) < 3.1 && q.y < gy(q.x, q.z) + 2.5) hurtM(m, 1.1); } }); } };
  };
  ATT.zs_spear = function (m, B) {
    const a = aim(m), L = 40; tele('rect', m.pos.x, m.pos.z, L, a, 1.2, { width: 3.2 }); let fired = false;
    return { dur: 2.0, start: function () { S.snd('li_charge'); m.heading = a; }, tick: function (k, dt, tt) { m.heading = a; if (!fired && tt >= 1.2) { fired = true; S.snd('li_boom'); S.shake(0.22, 0.3);
      const sp = new T.Group(); sp.add(mesh('cone', glow(YEL, 0.95), 0.6, 3.5, 0.6, 0, 0, 0)); sp.add(mesh('cyl', glow(BLUE, 0.5), 0.3, L, 0.3, 0, -L / 2, 0)); sp.position.set(m.pos.x, m.pos.y + 5, m.pos.z); sp.rotation.order = 'YXZ'; sp.rotation.set(-Math.PI / 2, a, 0); B2.add(sp, 0.25);
      for (let i = 1; i <= 8; i++) { const x = m.pos.x + Math.sin(a) * i * 5, z = m.pos.z + Math.cos(a) * i * 5; VF().burst(x, gy(x, z) + 1, z, { n: 8, speed: 5, life: 0.5, s0: 0.9, s1: 0.04, c0: YEL, c1: 0xffffff }); if (i % 3 === 0) bk(x, z); }
      const p = PP(), dx = p.x - m.pos.x, dz = p.z - m.pos.z, f = dx * Math.sin(a) + dz * Math.cos(a), l = dx * Math.cos(a) - dz * Math.sin(a); if (f > 0 && f < L && Math.abs(l) < 1.9) { hurtM(m, 1.5); Z.pushPlayer(m.pos.x, m.pos.z, 3); } } } };
  };
  ATT.zs_chain = function (m, B) {
    const p = PP(), nodes = [], n = m.sb.phase >= 3 ? 6 : 5; let px = p.x + rnd(-3, 3), pz = p.z + rnd(-3, 3);
    for (let i = 0; i < n; i++) { const x = px + rnd(-6, 6), z = pz + rnd(-6, 6); if (gy(x, z) < 1) continue; nodes.push({ x: x, z: z, t: 0.7 + i * 0.5 }); tele('circle', x, z, 2.5, 0, 0.7 + i * 0.5); px = x; pz = z; }
    return { dur: 0.7 + n * 0.5 + 0.6, start: function () { S.snd('li_flash'); }, tick: function (k, dt, tt) { let prev = { x: m.pos.x, y: m.pos.y + 5, z: m.pos.z }; nodes.forEach(function (o) { if (!o.h && tt >= o.t) { o.h = 1; const to = { x: o.x, y: gy(o.x, o.z) + 0.8, z: o.z }; if (S.AV && S.AV.bolt) S.AV.bolt(prev, to, { color: YEL, th: 0.2, n: 9, jit: 1.4, life: 0.35 }); bk(o.x, o.z); VF().ringWave(o.x, o.z, 0.3, 2.6, YEL, 0.3); VF().burst(o.x, to.y, o.z, { n: 10, speed: 6, life: 0.4, s0: 0.7, s1: 0.04, c0: YEL, c1: 0xffffff }); S.snd('boom'); const q = PP(); if (hyp(q.x - o.x, q.z - o.z) < 2.6 && q.y < gy(q.x, q.z) + 2.5) hurtM(m, 0.95); } if (o.h) prev = { x: o.x, y: gy(o.x, o.z) + 0.8, z: o.z }; }); } };
  };
  ATT.zs_ring = function (m, B) {
    const cx = m.pos.x, cz = m.pos.z, rings = [0.4, 1.1, 1.8], RM = 36; tele('circle', cx, cz, 8, 0, 0.5);
    return { dur: 4.2, start: function () { S.snd('rumble'); }, tick: function (k, dt, tt) { rings.forEach(function (t0, i) { const q = tt - t0; if (q < 0) return; const r = q * 22; if (!rings['s' + i]) { rings['s' + i] = 1; S.snd('boom'); } if (r > RM) return; if (Math.random() < dt * 40) { const a = rnd(0, TAU); VF().emit({ x: cx + Math.cos(a) * r, y: gy(cx, cz) + 0.5, z: cz + Math.sin(a) * r, c0: YEL, c1: 0xffffff, s0: 0.8, s1: 0.05, life: 0.4, tex: 'glow' }); }
      if (!rings['w' + i] && q > 0) { rings['w' + i] = 1; VF().ringWave(cx, cz, 1, RM, YEL, RM / 22); }
      const P = PP(), d = hyp(P.x - cx, P.z - cz); if (Math.abs(d - r) < 1.7 && P.y < gy(P.x, P.z) + 1.1 && !rings['h' + i]) { rings['h' + i] = 1; hurtM(m, 0.9); } }); } };
  };
  ATT.zs_orbs = function (m, B) {
    const N = m.sb.phase >= 3 ? 8 : 6, orbs = []; for (let i = 0; i < N; i++) { const o = mesh('sph', glow(YEL, 0.95), 0.7, 0.7, 0.7, 0, 0, 0); GM().scene.add(o); orbs.push(o); }
    const cl = function () { orbs.forEach(function (o) { if (o.parent) o.parent.remove(o); o.material.dispose(); }); };
    return { dur: 0.9 + N * 0.32 + 0.5, cleanup: cl, start: function () { S.snd('li_charge'); }, end: cl, tick: function (k, dt, tt) { orbs.forEach(function (o, i) { if (o.userData.go) return; const a = tt * 2.5 + i / N * TAU; o.position.set(m.pos.x + Math.cos(a) * 3.4, m.pos.y + 6 + Math.sin(tt * 3 + i) * 0.5, m.pos.z + Math.sin(a) * 3.4);
      if (tt >= 0.9 + i * 0.32 && !o.userData.go) { o.userData.go = 1; const a2 = Math.atan2(PP().x - o.position.x, PP().z - o.position.z); S.snd('li_flash'); const pr = S.shootP({ pos: { x: o.position.x, z: o.position.z } }, a2, 21, m.def.dmg * 0.85, YEL, 0.7); pr.x = o.position.x; pr.z = o.position.z; if (o.parent) o.parent.remove(o); } }); } };
  };
  ATT.zs_dive = function (m, B) {
    const p = PP(), tx = p.x, tz = p.z; tele('circle', tx, tz, 7.5, 0, 1.5); let ph = 0, y0 = m.lift || 7;
    return { dur: 3.0, start: function () { S.snd('roar'); }, tick: function (k, dt, tt) {
      if (tt < 1.5) { m.pos.x += (tx - m.pos.x) * Math.min(1, dt * 3); m.pos.z += (tz - m.pos.z) * Math.min(1, dt * 3); m.lift = y0 + (1.5 - tt) * 0 + Math.sin(tt * 4) * 0.4 + tt * 3; }
      else if (ph === 0) { ph = 1; m.lift = 0; m.pos.x = tx; m.pos.z = tz; S.shake(0.4, 0.5); S.snd('boom'); VF().ringWave(tx, tz, 1, 14, YEL, 0.6); VF().ringWave(tx, tz, 1, 8, 0xbfe0ff, 0.4); VF().burst(tx, gy(tx, tz) + 1, tz, { n: 40, speed: 12, life: 0.8, s0: 1.3, s1: 0.05, c0: YEL, c1: 0xffffff }); VF().flash('#ffe890', 0.2, 0.2); for (let i = 0; i < 6; i++) bk(tx + Math.cos(i) * 6, tz + Math.sin(i) * 6);
        const q = PP(); if (hyp(q.x - tx, q.z - tz) < 7.5 && q.y < gy(q.x, q.z) + 2) { hurtM(m, 1.6); Z.stunPlayer(0.9, 'Terjangan Zeus! Stun sebentar'); } }
      else if (tt > 2.0) { m.lift = Math.min(7, (m.lift || 0) + dt * 6); } } };
  };
  ATT.zs_rain = function (m, B) {
    const pts = []; for (let i = 0; i < 15; i++) { const a = rnd(0, TAU), r = rnd(2, 30), x = ARENA.x + Math.cos(a) * r, z = ARENA.z + Math.sin(a) * r; if (gy(x, z) < 1) continue; pts.push({ x: x, z: z, t: 0.4 + i * 0.24, s: false }); }
    const p0 = PP(); pts.push({ x: p0.x, z: p0.z, t: 1.9, s: false });
    return { dur: 0.4 + 16 * 0.24 + 1.2, start: function () { S.snd('rumble'); }, tick: function (k, dt, tt) { pts.forEach(function (o) { if (!o.s && tt >= o.t - 0.9) { o.s = true; tele('circle', o.x, o.z, 2.6, 0, 0.9); } if (!o.h && tt >= o.t) { o.h = 1; bk(o.x, o.z); pil(o.x, o.z, 0.9, 0.3); VF().ringWave(o.x, o.z, 0.3, 2.6, YEL, 0.3); S.snd('boom'); const q = PP(); if (hyp(q.x - o.x, q.z - o.z) < 2.7 && q.y < gy(q.x, q.z) + 2.5) hurtM(m, 0.85); } }); } };
  };
  ATT.zs_judge = function (m, B) {
    const shelters = []; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + rnd(0, 0.5), r = rnd(12, 22), x = ARENA.x + Math.cos(a) * r, z = ARENA.z + Math.sin(a) * r; shelters.push({ x: x, z: z }); }
    const rings = shelters.map(function (s) { const r = mesh('torus', glow(0x7ac0ff, 0.8), 3.2, 3.2, 3.2, s.x, gy(s.x, s.z) + 0.3, s.z); r.rotation.x = Math.PI / 2; r.scale.z = 0.1; GM().scene.add(r); const c = mesh('cyl', glow(0x7ac0ff, 0.2), 3.2, 30, 3.2, s.x, gy(s.x, s.z) + 15, s.z); GM().scene.add(c); return [r, c]; });
    const cl = function () { rings.forEach(function (rc) { rc.forEach(function (o) { if (o.parent) o.parent.remove(o); o.material.dispose(); }); }); B2.overlay(null); };
    tele('circle', ARENA.x, ARENA.z, 40, 0, 2.6); let w = 0;
    return { dur: 5.6, cleanup: cl, end: cl, start: function () { S.snd('roar'); C().UI.banner('PENGHAKIMAN ZEUS — berlindung di lingkaran biru!'); B2.overlay('radial-gradient(ellipse at center, rgba(10,10,40,0) 30%, rgba(10,10,50,.55) 100%)', 1); say('ZEUS', 'Biarkan langit menghakimimu!', 2.6); VF().flash('#9ac0ff', 0.2, 0.4); },
      tick: function (k, dt, tt) { if (Math.random() < dt * 12) { bk(ARENA.x + rnd(-30, 30), ARENA.z + rnd(-30, 30)); } rings.forEach(function (rc, i) { rc[0].rotation.z += dt * 2; rc[1].material.opacity = 0.15 + 0.1 * Math.sin(tt * 6 + i); });
        [2.8, 4.4].forEach(function (t0, i) { if (!w || w < i + 1) { if (tt >= t0 && w === i) { w = i + 1; S.shake(0.5, 0.6); S.snd('li_boom'); VF().flash('#ffe890', 0.35, 0.3); VF().ringWave(ARENA.x, ARENA.z, 2, 44, YEL, 0.8); for (let q = 0; q < 14; q++) bk(ARENA.x + rnd(-34, 34), ARENA.z + rnd(-34, 34));
          const P = PP(); const safe = shelters.some(function (s) { return hyp(P.x - s.x, P.z - s.z) < 3.3; }); if (!safe) { hurtM(m, 2.4); Z.stunPlayer(0.8, 'Dihantam Penghakiman Zeus!'); } else toast('Terlindungi dari Penghakiman!', 'good'); } } }); } };
  };
  /* penjadwal serangan Zeus: hanya aktif saat pertarungan (fase 3 encounter) */
  const think0 = S.think; S.think = function (m, dp, dt) { if (m.def.id === 'sb_zeus') { if (Z.state !== 3 || m._zfrozen) return; } return think0.apply(this, arguments); };

  /* ---- animasi Zeus: duduk, berdiri, terbang, kalah ---- */
  const an0 = S.animate; S.animate = function (m, dt) {
    if (m.def.id !== 'sb_zeus' || !m.parts || !m.parts.body) return an0.apply(this, arguments);
    const p = m.parts, t = performance.now() / 1000, sb = m.sb, ph = sb.phase, cast = !!sb.cast, k = Math.min(1, dt * 7), st = Z.state, lerp = function (a, b) { return a + (b - a) * k; };
    const sit = (st <= 1) ? 1 : (st === 2 ? Z.standK : 0), fly = (st === 3) ? 1 : (st === 4 ? Z.flyK : 0), mv = m.moving ? 1 : 0;
    m.phase += dt * (mv ? 8 : 2);
    p.legL.rotation.x = lerp(p.legL.rotation.x, -1.5 * sit + (1 - sit) * (fly ? 0.25 : Math.sin(m.phase) * 0.5 * mv)); p.legR.rotation.x = lerp(p.legR.rotation.x, -1.5 * sit + (1 - sit) * (fly ? -0.15 : -Math.sin(m.phase) * 0.5 * mv));
    p.body.position.y = lerp(p.body.position.y, sit * 2.6 + fly * (0.4 + Math.sin(t * 2.4) * 0.35), 1);
    p.body.rotation.x = lerp(p.body.rotation.x, fly * (cast ? 0.1 : 0.22) + (sit ? 0 : mv * 0.1), 1);
    const raise = cast ? -2.6 : (st === 2 ? -1.2 : 0), ar = sit ? -0.9 : raise + Math.sin(t * 2) * 0.1;
    p.armL.rotation.x = lerp(p.armL.rotation.x, sit ? -1.0 : (cast ? -2.4 : -0.3 + Math.sin(t * 2.1) * 0.1)); p.armR.rotation.x = lerp(p.armR.rotation.x, sit ? -1.1 : (cast ? -2.8 : ar));
    p.armL.rotation.z = lerp(p.armL.rotation.z, sit ? 0.2 : (cast ? 0.6 : 0.15)); p.armR.rotation.z = lerp(p.armR.rotation.z, sit ? -0.2 : (cast ? -0.6 : -0.15));
    p.cape.rotation.x = 0.1 + Math.sin(t * 3) * 0.1 + fly * 0.5; p.wings.visible = ph >= 2 && st >= 2; if (p.wings.visible) { const f = Math.sin(t * 6) * 0.15; p.wings.children.forEach(function (c, i) { c.rotation.y = (i < 5 ? 1 : -1) * (0.3 + f); }); }
    p.halo.rotation.z += dt * 1.5; p.ring1.rotation.z += dt * (1.4 + ph * 0.6); p.ring2.rotation.z -= dt * (1 + ph * 0.5); p.aura.scale.setScalar((st <= 1 ? 0.7 : 1 + ph * 0.18 + (cast ? 0.3 : 0)) * (1 + Math.sin(t * 3) * 0.05)); p.aura.material.opacity = st <= 1 ? 0.06 : 0.14 + ph * 0.04;
    p.sword.visible = true; p.ring1.visible = p.ring2.visible = st >= 2 && st !== 5;
    m.lift = lerp(m.lift || 0, fly * 7, 0.6 * 1) * 1; if (st === 3 || st === 2) m.lift = (m.lift || 0);
  };
  Z.standK = 1; Z.flyK = 0;

  /* ============ lingkaran sinematik ============ */
  const Cine = Z.Cine = { on: false, t: 0, shots: [], ev: [], total: 0, done: null };
  let bars = null;
  function showBars(v) {
    if (!bars) { bars = document.createElement('div'); bars.id = 'zCine'; bars.style.cssText = 'position:fixed;inset:0;z-index:58;pointer-events:none;display:none'; bars.innerHTML = '<div style="position:absolute;left:0;right:0;top:0;height:11%;background:#000"></div><div style="position:absolute;left:0;right:0;bottom:0;height:11%;background:#000"></div><button id="zSkip" style="position:absolute;right:14px;bottom:13%;pointer-events:auto;padding:9px 14px;border-radius:8px;border:1px solid #fff8;background:#0008;color:#fff;font:700 12px system-ui">LEWATI ⏭</button>'; document.body.appendChild(bars); bars.querySelector('#zSkip').addEventListener('click', function () { Cine.skip(); }); }
    bars.style.display = v ? 'block' : 'none';
  }
  const v3 = function (a) { return typeof a === 'function' ? a() : a; };
  Cine.play = function (shots, events, done) {
    const G = GM(), P = C().Player; Cine.on = true; Cine.t = 0; Cine.shots = shots; Cine.ev = events.map(function (e) { return { t: e.t, fn: e.fn, d: false }; }); Cine.done = done;
    Cine.total = shots.reduce(function (a, s) { return a + s.d; }, 0); Cine.fov0 = G.camera.fov; P.locked = true; C().Stats.iframe = Math.max(C().Stats.iframe, Cine.total + 2); showBars(true);
    const C0 = C().Input; if (C0) { C0.attackHeld = false; }
    G.camOverride = function (dt) {
      if (!Cine.on) return false; let t = Cine.t, i = 0; while (i < Cine.shots.length - 1 && t > Cine.shots[i].d) { t -= Cine.shots[i].d; i++; } const s = Cine.shots[i], k = Math.min(1, t / s.d), e = k * k * (3 - 2 * k);
      const a = v3(s.a), b = v3(s.b || s.a), la = v3(s.la), lb = v3(s.lb || s.la);
      G.camera.position.set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e); G.camera.lookAt(la[0] + (lb[0] - la[0]) * e, la[1] + (lb[1] - la[1]) * e, la[2] + (lb[2] - la[2]) * e);
      if (s.fov && G.camera.fov !== s.fov) { G.camera.fov = s.fov; G.camera.updateProjectionMatrix(); } return true;
    };
  };
  Cine.tick = function (dt) {
    if (!Cine.on) return; Cine.t += dt;
    Cine.ev.forEach(function (e) { if (!e.d && Cine.t >= e.t) { e.d = true; try { e.fn(false); } catch (x) { console.warn('cine ev', x); } } });
    if (Cine.t >= Cine.total) Cine.end();
  };
  Cine.skip = function () { if (!Cine.on) return; Cine.ev.forEach(function (e) { if (!e.d) { e.d = true; try { e.fn(true); } catch (x) { console.warn('cine skip', x); } } }); Cine.end(); };
  Cine.end = function () {
    if (!Cine.on) return; Cine.on = false; const G = GM(); G.camOverride = null; if (J.CameraRig) J.CameraRig.first = true; if (Cine.fov0 && G.camera.fov !== Cine.fov0) { G.camera.fov = Cine.fov0; G.camera.updateProjectionMatrix(); }
    showBars(false); if (!PS.t) C().Player.locked = false; const d = Cine.done; Cine.done = null; if (d) { try { d(); } catch (e) { console.warn('cine done', e); } }
  };

  /* ============ alur encounter ============ */
  const THR = { x: TH.x, z: TH.z };
  const seat = function () { return { x: THR.x, z: THR.z - 3.4, y: gy(THR.x, THR.z) + 0.8 }; };
  Z.hasLightning = function () { return !!(S._ORDER && S._ORDER.indexOf('lightning') >= 0); };
  function lockLightning() {
    if (Z.lockedEl || !Z.hasLightning()) return false; const ORDER = S._ORDER, i = ORDER.indexOf('lightning'); Z.elIdx = i; ORDER.splice(i, 1); Z.lockedEl = true;
    if (C().Combat.element === 'lightning') C().Combat.setElement(ORDER.indexOf('fire') >= 0 ? 'fire' : ORDER[0], true);
    try { C().UI.renderPicker && C().UI.renderPicker(); } catch (e) { } return true;
  }
  function unlockLightning() {
    if (!Z.lockedEl) return; const ORDER = S._ORDER; if (ORDER.indexOf('lightning') < 0) ORDER.splice(Math.min(Z.elIdx == null ? 4 : Z.elIdx, ORDER.length), 0, 'lightning'); Z.lockedEl = false;
    try { C().UI.renderPicker && C().UI.renderPicker(); } catch (e) { }
  }
  Z.unlockLightning = unlockLightning;
  function spawnSoldiers() {
    Z.soldiers.forEach(function (m) { if (!m.dead) S.removeMon(m); }); Z.soldiers = [];
    const keys = ['masukan', 'ryan', 'erwin', 'alip', 'adrian'], xs = [-2.5, 3, -9, 9.5, 0.5], zs = [5.5, 7, 6, 6.2, 12];
    keys.forEach(function (key, i) {
      const x = THR.x + xs[i], z = THR.z + zs[i] - 3, m = C().Monsters.spawn(soldierDef(key, i), x, z); m.state = 'patrol'; m.group.scale.setScalar(1.25 * (ROLES[key].scale || 1)); m.radius = 0.95 * 1.25; m.heading = Math.PI; m.home = { x: x, z: z };
      m.def.labelY *= 1.25; m.label.classList.add('boss-label'); S.mons.push(m); Z.soldiers.push(m);
    });
  }
  /* V2.0: Zeus lama (Folk di singgasana) dibuang TOTAL (model, label, collider, daftar NPC). Dipanggil berkala karena Folk dibangun
     belakangan (saat wilayah langit aktif) - pada init() daftarnya masih kosong sehingga versi lama tidak pernah terhapus. */
  function disableOldZeus() {
    const F = W2.Folk; if (!F || !F.list) return 0; let n = 0;
    F.list.filter(function (q) { return q.d && q.d.id === 'zeus'; }).forEach(function (f) {
      n++; f.d.custom = function () { }; const g = f.n.model && f.n.model.group; if (g) { g.visible = false; if (g.parent) g.parent.remove(g); }
      f.n.pos.y = -300; if (f.n.col) f.n.col.r = 0; if (f.n.label && f.n.label.remove) f.n.label.remove();
      const i = F.list.indexOf(f); if (i >= 0) F.list.splice(i, 1); const nl = C().NPCs.list, j = nl.indexOf(f.n); if (j >= 0) nl.splice(j, 1);
    });
    Z.oldPurged = (Z.oldPurged || 0) + n; return n;
  }
  Z.purgeOld = disableOldZeus;
  function spawnZeus() {
    const s = seat(); const m = S.spawnBoss('zeus', { x: s.x, z: s.z }, 'zeus17', { lv: 15 });
    m.state = 'patrol'; m.aggroT = 0; m.pos.set(s.x, gy(s.x, s.z), s.z); m.heading = Math.PI; m.group.position.copy(m.pos); m.sb.riseT = 99999; m.riseT = 99999; m.stunT = 99; Z.boss = m; S.hideBar(); S.bossM = null; B2.music(null);
    m.label.style.display = 'none'; m.sb.t = 99; return m;
  }
  Z.start = function () {
    if (Z.state !== 0 || Z.done) return; Z.state = 1; spawnSoldiers(); const z = spawnZeus();
    Z.cine = null; const P = PP();
    say('ZEUS', 'Seorang pendatang menembus awanku... Menarik. Dengarkan, wahai manusia.', 4);
    setTimeout(function () { if (Z.state === 1) say('ZEUS', 'Lima pengawalku adalah dinding kerajaan ini. Kalahkan mereka, baru aku akan berdiri untukmu.', 4.4); }, 4600);
    setTimeout(function () { if (Z.state === 1) say('ZEUS', 'Aku akan duduk dan menonton. Tunjukkan padaku apakah kau layak.', 3.6); }, 9600);
    C().UI.banner('PASUKAN ZEUS — Kalahkan 5 prajurit!');
    if (S.music) S.music('tense');
  };
  Z.onSoldierDeath = function (m) {
    const r = ROLES[m.def.zsoldier]; const L = {
      ryan: 'Ryan: "Maafkan hamba, Yang Mulia..."', erwin: 'Erwin: "Tombakku... patah..."', adrian: 'Adrian: "Anak panahku... habis..."', masukan: 'Masukan: "Tameng ini... akhirnya retak."', alip: 'Alip: "Cepat... namun tidak cukup cepat."' }[m.def.zsoldier];
    say(r.name, L.substr(L.indexOf(':') + 3).replace(/"$/, ''), 2.8); VF().burst(m.pos.x, m.pos.y + 1.5, m.pos.z, { n: 26, speed: 8, life: 0.8, s0: 1, s1: 0.05, c0: r.trim, c1: 0xffffff });
    if (alive().length === 0 && Z.state === 1) { Z.soldiersDown = true; save(); setTimeout(function () { if (Z.state === 1) Z.rise(); }, 1600); }
  };
  /* FASE 2: Zeus berdiri, mendekat, menangkap & mengangkat pemain, menyerap petir */
  Z.rise = function () {
    const m = Z.boss; if (!m || m.dead) return; Z.state = 2; Z.standK = 1; const P = C().Player, pp = P.pos; P.locked = true; C().Stats.iframe = 30;
    const s = seat(), hasL = Z.hasLightning(); let lx = pp.x, lz = pp.z;
    const zpos = function () { return [m.pos.x, m.pos.y + (m.lift || 0) + 4.4, m.pos.z]; };
    const away = function (d, h) { const dx = pp.x - m.pos.x, dz = pp.z - m.pos.z, l = hyp(dx, dz) || 1; return [m.pos.x + dx / l * d + dz / l * 4, m.pos.y + h, m.pos.z + dz / l * d - dx / l * 4]; };
    const shots = [
      { d: 3.2, a: [s.x + 9, gy(s.x, s.z) + 6, s.z + 14], b: [s.x + 5, gy(s.x, s.z) + 5, s.z + 10], la: [s.x, gy(s.x, s.z) + 4, s.z], fov: 55 },
      { d: 3.4, a: function () { return away(9, 5); }, b: function () { return away(6, 4); }, la: zpos },
      { d: 3.6, a: function () { return away(7, 4); }, b: function () { return away(5, 3.4); }, la: function () { return [m.pos.x, m.pos.y + 4, m.pos.z]; } },
      { d: 4.4, a: function () { return [pp.x + 6, pp.y + 4, pp.z + 6]; }, b: function () { return [pp.x + 5, pp.y + 7, pp.z + 7]; }, la: function () { return [pp.x, pp.y + 2, pp.z]; } },
      { d: 2.6, a: function () { return [m.pos.x + 12, m.pos.y + 12, m.pos.z + 12]; }, b: function () { return [m.pos.x + 9, m.pos.y + 14, m.pos.z + 10]; }, la: function () { return [m.pos.x, m.pos.y + 8, m.pos.z]; } }
    ];
    let grabbed = false, absorbT = -1;
    const ev = [
      { t: 0.2, fn: function () { m.group.visible = true; say('ZEUS', 'Mereka jatuh... lebih cepat dari dugaanku.', 3); VF().ringWave(m.pos.x, m.pos.z, 1, 12, YEL, 1); S.shake(0.15, 0.6); S.snd('rumble'); } },
      { t: 3.2, fn: function () { say('ZEUS', 'Baiklah. Aku sendiri yang akan berdiri.', 2.8); S.snd('li_charge'); C().UI.banner('ZEUS BERDIRI'); VF().flash('#9ac0ff', 0.25, 0.4); Z.walk = true; m.sb.riseT = 0; } },
      { t: 5.0, fn: function () { say('ZEUS', hasL ? 'Aku mencium petir di dalam dirimu. Elemen itu berasal dariku — kembalikan!' : 'Kau tidak membawa petir sama sekali... baiklah, kekuatanku sendiri cukup untuk menghancurkanmu.', 4); } },
      { t: 6.6, fn: function (sk) { Z.walk = false; if (hasL) { grabbed = true; S.snd('li_boom'); S.shake(0.3, 0.5); VF().flash('#ffe890', 0.2, 0.3); } } },
      { t: 6.8, fn: function () { if (hasL) { absorbT = 0; say('ZEUS', 'Serahkan petirmu!', 2); } } },
      { t: 10.4, fn: function (sk) { if (hasL) { lockLightning(); toast('Elemen PETIR diserap Zeus! (dinonaktifkan sementara)', 'warn'); C().UI.banner('PETIR DISERAP'); } VF().flash('#ffe890', 0.4, 0.4); S.shake(0.4, 0.6); } },
      { t: 11.2, fn: function () { say('ZEUS', hasL ? 'Dengan petirmu di tanganku, kau tak punya apa-apa. Sekarang rasakan kerajaan langit!' : 'Tunjukkan apa yang kau punya!', 4); } }
    ];
    // gerak per-frame sinematik (Zeus berjalan mendekat, mengangkat pemain, aliran energi)
    Z.cineTick = function (dt, t) {
      if (Z.walk) { const dx = pp.x - m.pos.x, dz = pp.z - m.pos.z, d = hyp(dx, dz); if (d > 2.6) { m.pos.x += dx / d * 4.2 * dt; m.pos.z += dz / d * 4.2 * dt; m.moving = true; m.heading = Math.atan2(dx, dz); } else m.moving = false; m.group.rotation.y = m.heading; }
      if (grabbed) { const k = Math.min(1, (t - 6.6) / 1.3); P.pos.x += (m.pos.x + Math.sin(m.heading) * 1.4 - P.pos.x) * Math.min(1, dt * 6); P.pos.z += (m.pos.z + Math.cos(m.heading) * 1.4 - P.pos.z) * Math.min(1, dt * 6); P.pos.y = gy(m.pos.x, m.pos.z) + 0.2 + k * 5.2 + Math.sin(t * 6) * 0.08; P.vy = 0; P.grounded = false; m.heading = m.heading; m.sb.cast = null;
        if (t > 7.2 && t < 10.4) { const s0 = { x: P.pos.x, y: P.pos.y + 1.2, z: P.pos.z }, e0 = { x: m.pos.x, y: m.pos.y + 4.8, z: m.pos.z - 0.2 }; for (let i = 0; i < 3; i++) { const f = Math.random(); VF().emit({ x: s0.x + (e0.x - s0.x) * f + rnd(-0.4, 0.4), y: s0.y + (e0.y - s0.y) * f + rnd(-0.4, 0.4), z: s0.z + (e0.z - s0.z) * f + rnd(-0.4, 0.4), c0: YEL, c1: 0xffffff, s0: 0.5, s1: 0.05, life: 0.4, tex: 'glow' }); } if (Math.random() < 0.3 && S.AV) S.AV.bolt(s0, e0, { color: YEL, th: 0.1, n: 5, jit: 0.6, life: 0.16, noPart: true }); m.parts && m.parts.ring1 && (m.parts.ring1.scale.setScalar(1 + Math.sin(t * 9) * 0.15)); } }
    };
    Cine.play(shots, ev, function () {
      Z.cineTick = null; P.grounded = false; Z.phase3();
    });
  };
  /* FASE 3: pertarungan sebenarnya - Zeus terbang di arena */
  Z.phase3 = function () {
    const m = Z.boss, P = C().Player; if (!m || m.dead) return; Z.state = 3; Z.walk = false;
    const nx = ARENA.x, nz = ARENA.z + 4;   // kilat: Zeus & pemain berpindah ke arena terbuka
    VF().flash('#ffe890', 0.5, 0.5); VF().burst(m.pos.x, m.pos.y + 3, m.pos.z, { n: 40, speed: 12, life: 0.8, s0: 1.4, s1: 0.05, c0: YEL, c1: 0xffffff }); S.snd('li_boom');
    P.pos.set(ARENA.x, gy(ARENA.x, ARENA.z + 20) + 0.1, ARENA.z + 20); P.vy = 0; P.grounded = true; P.locked = false; P.heading = Math.PI; if (J.CameraRig) J.CameraRig.first = true; if (S.syncEnv) { }
    m.pos.set(nx, gy(nx, nz), nz); m.group.position.copy(m.pos); m.sb.riseT = 1.6; m.riseT = 1.6; m.stunT = 0; m.state = 'chase'; m.aggroT = 120; m.lift = 0; m.sb.fly = true; m.sb.t = 2.2; m.sb.phase = Math.max(1, m.sb.phase);
    m.label.style.display = ''; S.bossM = m; S.updBar(m); B2.music('light'); B2.musicPhase = 1; P.pos.y = gy(P.pos.x, P.pos.z); C().Stats.iframe = 1.5;
    C().UI.banner('BOSS: ZEUS — RAJA LANGIT'); say('ZEUS', 'Sekarang... kau akan merasakan murka langit!', 3.4);
  };
  /* FASE 4: Zeus kalah -> sinematik penyerahan AVOLTRA */
  Z.defeat = function (m) {
    if (Z.state === 4 || Z.state === 5) return; Z.state = 4; Z.flyK = 1; const P = C().Player, pp = P.pos; m.hp = 1; m.riseT = 99999; m.sb.riseT = 99999; m.sb.cast = null; m._zfrozen = true; m.stunT = 99; m.state = 'patrol'; S.hideBar(); S.bossM = null; B2.clearFx(); B2.music(null); S.removeProjs && S.removeProjs();
    (S.projs || []).forEach(function (q) { q.life = 0; });
    P.locked = true; C().Stats.iframe = 60; const base = { x: m.pos.x, z: m.pos.z }; const gx = base.x, gz = base.z, gyy = gy(gx, gz);
    P.pos.x = gx + 0; P.pos.z = gz + 8; P.pos.y = gy(P.pos.x, P.pos.z); P.heading = Math.PI; P.grounded = true;
    const zc = function () { return [m.pos.x, m.pos.y + (m.lift || 0) + 3.4, m.pos.z]; };
    const shots = [
      { d: 3.6, a: function () { return [m.pos.x + 11, m.pos.y + 10, m.pos.z + 11]; }, b: function () { return [m.pos.x + 9, m.pos.y + 8, m.pos.z + 12]; }, la: zc, fov: 58 },
      { d: 3.6, a: function () { return [pp.x + 5, pp.y + 3.4, pp.z - 3]; }, b: function () { return [pp.x + 4, pp.y + 3, pp.z - 2]; }, la: function () { return [m.pos.x, m.pos.y + 3, m.pos.z]; } },
      { d: 4.6, a: function () { return [m.pos.x - 4, m.pos.y + 3.2, m.pos.z + 6.5]; }, b: function () { return [m.pos.x - 2, m.pos.y + 3.6, m.pos.z + 5]; }, la: function () { return [m.pos.x, m.pos.y + 3.6, m.pos.z]; } },
      { d: 4.6, a: function () { return [pp.x + 7, pp.y + 3, pp.z + 4]; }, b: function () { return [pp.x + 6, pp.y + 4.5, pp.z + 3]; }, la: function () { return [pp.x, pp.y + 2.6, pp.z]; } },
      { d: 4.0, a: function () { return [m.pos.x + 7, m.pos.y + 5, m.pos.z + 9]; }, b: function () { return [m.pos.x + 12, m.pos.y + 9, m.pos.z + 12]; }, la: function () { return [m.pos.x, m.pos.y + 4, m.pos.z]; } }
    ];
    let energy = false, red = false, dust = false, dt0 = 0, granted = false;
    const ev = [
      { t: 0.2, fn: function () { m.group.visible = true; say('ZEUS', 'Tidak... mungkin...', 2.6); VF().flash('#ffffff', 0.2, 0.4); S.shake(0.3, 0.8); S.snd('boom'); m.mats.forEach(function (mt) { mt.userData.be = 0; if (mt.emissive) mt.emissive.setHex(0); }); } },
      { t: 1.2, fn: function () { Z.fallK = 1; say('ZEUS', 'Kekuatanku... meninggalkanku.', 2.8); VF().ringWave(m.pos.x, m.pos.z, 1, 18, YEL, 1); } },
      { t: 3.7, fn: function () { say('ZEUS', 'Aku mengakuinya. Tak seorang pun pernah menjatuhkanku dari langit.', 3.6); } },
      { t: 6.2, fn: function () { say('ZEUS', 'Kau gigih dan berani. Aku, Zeus, mengakui kekuatanmu.', 3.6); } },
      { t: 8.2, fn: function () { say('ZEUS', 'Petirmu kukembalikan... tetapi petir biasa tak layak bagi seseorang sepertimu.', 4); energy = true; } },
      { t: 10.6, fn: function () { say('ZEUS', 'Terimalah AVOLTRA — petir merah yang membelah langit!', 3.4); red = true; S.snd('li_boom'); VF().flash('#ff1a2a', 0.4, 0.5); S.shake(0.4, 0.8); } },
      { t: 12.8, fn: function (sk) { grant(); } },
      { t: 13.2, fn: function () { say('ZEUS', 'Gunakan dia dengan bijak... dan temukan Arthur di kedalaman.', 3.6); } },
      { t: 15.4, fn: function () { dust = true; say('ZEUS', 'Langit... akan terus mengawasimu.', 3); } },
      { t: 17.8, fn: function () { finish(); } }
    ];
    function grant() { if (granted) return; granted = true; unlockLightning(); if (!S.st.el.avoltra) S.grantElement('avoltra'); else C().Combat.setElement('avoltra', true); S.st.flags.zeus_defeated = true; try { S.save(); } catch (e) { } C().UI.banner('ELEMEN AVOLTRA DIPEROLEH!'); toast('Elemen baru: AVOLTRA (petir merah). Petirmu kembali.', 'good'); }
    function finish() {
      if (Z.state === 5) return; if (!granted) grant(); Z.state = 5; Z.done = true; save(); Z.dustOut(m);
      C().Stats.addExp(6000); C().Inventory.add('gold', 1800); toast('Zeus kalah: +6000 EXP, +1800 Gold', 'good');
    }
    Z.cineTick = function (dt, t) {
      m.moving = false; const gyz = gy(m.pos.x, m.pos.z);
      if (Z.fallK) { m.lift = Math.max(0, (m.lift || 0) - dt * 3.2); Z.flyK = Math.max(0, Z.flyK - dt * 0.6); }
      m.mats.forEach(function (mt) { if (mt.color && !dust) { mt.color.lerp(new T.Color(0x8a8a90), dt * 0.4); } });
      if (energy && !red && Math.random() < 0.9) { for (let i = 0; i < 2; i++) { const f = Math.random(); VF().emit({ x: m.pos.x + (P.pos.x - m.pos.x) * f, y: m.pos.y + 4 + (P.pos.y + 1.5 - m.pos.y - 4) * f + rnd(-0.3, 0.3), z: m.pos.z + (P.pos.z - m.pos.z) * f, c0: YEL, c1: 0xfff0a0, s0: 0.5, s1: 0.05, life: 0.5, tex: 'glow' }); } }
      if (red) { for (let i = 0; i < 4; i++) { const f = Math.random(); VF().emit({ x: m.pos.x + (P.pos.x - m.pos.x) * f + rnd(-0.4, 0.4), y: m.pos.y + 4 + (P.pos.y + 1.5 - m.pos.y - 4) * f + rnd(-0.4, 0.4), z: m.pos.z + (P.pos.z - m.pos.z) * f + rnd(-0.4, 0.4), c0: 0xff2a38, c1: 0x9a0a1a, s0: 0.7, s1: 0.05, life: 0.55, tex: 'glow' }); } if (S.AV && Math.random() < 0.35) S.AV.bolt({ x: m.pos.x, y: m.pos.y + 4, z: m.pos.z }, { x: P.pos.x + rnd(-0.5, 0.5), y: P.pos.y + 1.4, z: P.pos.z }, { color: 0xff2a38, th: 0.16, n: 8, jit: 1, life: 0.22, noPart: true }); P.pos.y = gy(P.pos.x, P.pos.z) + Math.max(0, Math.min(1.8, (t - 10.6) * 0.8)); P.grounded = false; P.vy = 0; if (t > 13) { P.pos.y += (gy(P.pos.x, P.pos.z) - P.pos.y) * Math.min(1, dt * 4); } }
      if (dust) Z.dustTick(m, dt);
    };
    Cine.play(shots, ev, function () { Z.cineTick = null; if (Z.state !== 5) finish(); P.locked = false; P.grounded = true; });
  };
  Z.dustOut = function (m) { Z.dustM = m; Z.dustT = 0; };
  Z.dustTick = function (m, dt) {
    Z.dustT = (Z.dustT || 0) + dt; const k = Math.min(1, Z.dustT / 3.2);
    m.mats.forEach(function (mt) { if (!mt.transparent) mt.transparent = true; mt.opacity = 1 - k; });
    m.group.scale.setScalar(1.7 * (1 - k * 0.15));
    for (let i = 0; i < 5; i++) { VF().emit({ x: m.pos.x + rnd(-1.4, 1.4), y: m.pos.y + (m.lift || 0) + rnd(0.3, 6), z: m.pos.z + rnd(-1.4, 1.4), vy: rnd(1.5, 4), vx: rnd(-1, 1), c0: GOLD, c1: 0xfff0b0, s0: 0.45, s1: 0.02, life: 1.6, tex: 'glow' }); }
    if (k >= 1 && !Z.dustDone) { Z.dustDone = true; S.removeMon(m); Z.boss = null; }
  };
  /* Zeus tidak boleh mati begitu saja: tahan kematian -> sinematik */
  const kill0 = M0.kill; M0.kill = function (m) { if (m && m.def && m.def.id === 'sb_zeus' && Z.state === 3 && !m.dead) { Z.defeat(m); return; } if (m && m.def && m.def.zsoldier && !m.dead) { kill0.apply(this, arguments); Z.onSoldierDeath(m); return; } return kill0.apply(this, arguments); };

  /* ============ singgasana lebih megah ============ */
  function upgradeThrone() {
    const g = new T.Group(); g.position.set(THR.x, gy(THR.x, THR.z), THR.z - 4); GM().scene.add(g);
    const gold = mat(GOLD, 0x6a4a08), mb = mat(0xf2eee2, 0x1a1a10), blueg = glow(BLUE, 0.7), yel = glow(YEL, 0.9);
    mesh('box', mb, 14, 0.5, 10, 0, 0.25, 1, g); mesh('box', mb, 11, 0.5, 8, 0, 0.75, 1, g);            // anak tangga lebar
    [-1, 1].forEach(function (s) { mesh('box', gold, 0.9, 7.2, 0.9, s * 2.6, 5, -1.2, g); mesh('sph', yel, 0.7, 0.7, 0.7, s * 2.6, 8.9, -1.2, g); mesh('box', gold, 0.7, 2.2, 1.5, s * 2.0, 3.0, 0.3, g); });
    const crest = new T.Group(); crest.position.set(0, 10.4, -1.4); g.add(crest); mesh('box', yel, 0.5, 4.2, 0.35, 0, 0, 0, crest); mesh('box', yel, 0.5, 2.6, 0.35, -1.1, -0.8, 0, crest).rotation.z = 0.55; mesh('box', yel, 0.5, 2.6, 0.35, 1.1, -0.8, 0, crest).rotation.z = -0.55; mesh('box', yel, 0.5, 1.6, 0.35, 0.4, 1.9, 0, crest).rotation.z = -0.5;   // petir bercabang
    g.userData.crest = crest;
    const rune = mesh('torus', glow(YEL, 0.5), 8.5, 8.5, 8.5, 0, 0.9, 5, g); rune.rotation.x = Math.PI / 2; rune.scale.z = 0.05; const rune2 = mesh('torus', blueg, 6, 6, 6, 0, 0.95, 5, g); rune2.rotation.x = Math.PI / 2; rune2.scale.z = 0.05;
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; mesh('box', glow(YEL, 0.6), 0.25, 0.05, 1.8, Math.cos(a) * 3.6, 0.98, 5 + Math.sin(a) * 3.6, g).rotation.y = -a; }
    const brazier = function (x) { mesh('cyl', gold, 0.9, 1.6, 0.9, x, 0.8, 7, g); mesh('cone', glow(0x9ac8ff, 0.85), 0.9, 2.2, 0.9, x, 2.4, 7, g); const l = new T.PointLight(0x9ac8ff, 1.1, 22); l.position.set(x, 3.2, 7); g.add(l); };
    brazier(-6.2); brazier(6.2);
    Z.throneG = g; Z.throneRune = [rune, rune2];
  }
  function throneTick(dt, t) { if (!Z.throneG) return; Z.throneRune[0].rotation.z += dt * 0.4; Z.throneRune[1].rotation.z -= dt * 0.6; Z.throneG.userData.crest.children.forEach(function (c, i) { if (c.material) c.material.opacity = 0.75 + 0.2 * Math.sin(t * 5 + i); }); }

  /* ============ sistem ============ */
  let tt = 0, deadT = 0;
  function reset(why) {   // pemain mati / keluar: encounter diulang (progres prajurit tetap jika sudah kalah)
    if (Z.state === 0 || Z.state === 5) return; B2.clearFx(); unlockLightning(); Z.state = 0; Z.walk = false; Z.cineTick = null; Cine.on && Cine.end(); S.hideBar(); S.bossM = null; B2.music(null);
    Z.soldiers.forEach(function (m) { if (!m.dead) S.removeMon(m); }); Z.soldiers = []; if (Z.boss) { S.removeMon(Z.boss); Z.boss = null; } PS.t = 0; PS.imm = 0; C().Player.locked = false;
  }
  Z.reset = reset;
  let purgeT = 0;
  const sys = { name: 'zeus17', update: function (dt) {
    purgeT -= dt; if (purgeT <= 0) { purgeT = 0.5; try { disableOldZeus(); } catch (e) { } }
    try {
      tt += dt; pstunTick(dt); Cine.tick(dt); if (Z.cineTick) Z.cineTick(dt, Cine.t); if (Z.dustM && !Cine.on) Z.dustTick(Z.dustM, dt); throneTick(dt, tt);
      if (Z.done || !W2.ready && 0) return;
      const P = PP(), st = C().Stats;
      if (Z.state === 0) { if (hyp(P.x - THR.x, P.z - (THR.z + 6)) < 20 && P.y > 40 && !st.dead && !S.busy() && W2.state.gate) Z.start(); }
      else if (Z.state === 1) { soldierTick(dt); if (st.dead) { deadT += dt; if (deadT > 1.2) { deadT = 0; reset('mati'); } } else deadT = 0; if (hyp(P.x - THR.x, P.z - THR.z) > 90) reset('jauh'); }
      else if (Z.state === 3) { if (st.dead) { deadT += dt; if (deadT > 1.2) { deadT = 0; reset('mati'); } } else deadT = 0; const m = Z.boss; if (m && !m.dead) { m.sb.fly = true; m.lift = (m.lift || 0) + (7 - (m.lift || 0)) * Math.min(1, dt * 1.5); } }
      if (Z.state === 1 && Z.boss) { Z.boss.stunT = 99; Z.boss.sb.riseT = 99999; Z.boss.riseT = 99999; Z.boss.group.rotation.y = Math.PI; Z.boss.pos.y = gy(Z.boss.pos.x, Z.boss.pos.z); }
    } catch (e) { if (!sys.err) { sys.err = 1; console.warn('zeus17', e); } }
  } };
  GM().register(sys);
  const wu = S.worldUpdate; void wu;
  function init() { try { disableOldZeus(); upgradeThrone(); if (Z.done) { /* Zeus sudah dikalahkan: tidak muncul lagi */ } } catch (e) { console.warn('zeus17 init', e); } }
  init();
})(0);
