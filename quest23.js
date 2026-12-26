/* quest23.js - V2.3.0: ICE KINGDOM STORY QUEST (7 fase) + boss Glaciox, 3 Golem Tempur, ICE GOLEM KING (3 fase, tidak mati: pingsan -> memberi Blizzard).
   State disimpan di S.st.flags.ice_ph (1..9). Memakai framework boss (S.BOSSES/S.ATT), sinematik J.Zeus.Cine, dan ice23.js (J.Ice23). */
(function boot23(n) {
  'use strict';
  const J0 = window.JKM; if (!(J0 && J0.Story && J0.Story.BOSSES && J0.Story.SK && J0.Ice23 && J0.Blizzard && J0.Zeus && J0.Zeus.Cine && J0.Game && J0.rpg)) { if ((n || 0) < 600) setTimeout(function () { boot23((n || 0) + 1); }, 100); else console.warn('quest23: prasyarat tidak siap'); return; }
  const J = window.JKM, T = window.THREE, S = J.Story, R = J.rpg, I = J.Ice23, BZ = J.Blizzard, Z = J.Zeus;
  if (!S || !I || !BZ || !Z || !Z.Cine || !S.BOSSES) { console.warn('quest23: prasyarat belum siap'); return; }
  const H = S.H, B2 = S.B2, ATT = S.ATT, hyp = Math.hypot, TAU = Math.PI * 2, rnd = H.rnd;
  const VF = function () { return J.VFX; }, G = function () { return J.Game; }, C = function () { return S.C; }, PP = function () { return S.C.Player.pos; }, gy = function (x, z) { return G().heightAt(x, z); };
  const Cine = Z.Cine, Q = J.IceQuest = { ph: 0, guards: [], actors: [], wave: 0, boss: null, king: null, patches: [], cold: 0, fx: [], log: [] };
  const say = function (w, t, s) { try { S.bark(w, t, s || 3.4); } catch (e) { } };
  const tele = function (k, x, z, s, r, l, o) { VF().telegraph(k, x, z, s, r, l, o); };
  const dmgP = function (n) { if (!C().Stats.dead) S.dmgPlayer(Math.max(1, Math.round(n))); };
  const ICE = 0xaee4f4, ICE2 = 0x6ab0d8, GLO = 0x9fe8ff;
  const gl = function (c, o) { return new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false }); };
  const GEO = { box: new T.BoxGeometry(1, 1, 1), cone: new T.ConeGeometry(1, 1, 6), oct: new T.OctahedronGeometry(1, 0), cyl: new T.CylinderGeometry(1, 1, 1, 8) };
  const mk = function (g, m, sx, sy, sz, x, y, z, p) { const o = new T.Mesh(GEO[g], m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); if (p) p.add(o); return o; };
  const flag = function (k, v) { S.st.flags[k] = v; try { S.save && S.save(); } catch (e) { } };
  const phase = function (n) { Q.ph = n; flag('ice_ph', n); Q.log.push(n); setObj(); };

  /* ================= MODEL GOLEM (variasi: peran, tubuh, ornamen, kristal) ================= */
  const ROLE = { guard: { w: 1.0, h: 1.1, c: 0x9fc8e0, k: 0x7ad8ff }, worker: { w: 1.25, h: 0.95, c: 0xb4d4e4, k: 0x9fe8ff }, merchant: { w: 1.4, h: 0.85, c: 0xcfe2ee, k: 0xffd24a }, smith: { w: 1.3, h: 1.0, c: 0x8fb0c8, k: 0xff9a50 }, elder: { w: 0.9, h: 1.2, c: 0xdcecf4, k: 0xc8a8ff }, king: { w: 1.5, h: 1.5, c: 0xbfe6f6, k: 0x7ad8ff }, brute: { w: 1.5, h: 1.25, c: 0x88aac4, k: 0x5ab8ff } };
  function mkGolemLegacy(role, o) {
    o = o || {}; const r = ROLE[role] || ROLE.guard, g = new T.Group(), p = {}, mats = [];
    const M = function (c, e) { const m = new T.MeshLambertMaterial({ color: c, emissive: e || 0x0a2c44, flatShading: true }); mats.push(m); m.userData.be = e || 0x0a2c44; return m; }, A = M(o.col || r.c), D = M(0x5a88a8), K = M(0xdff6ff, 0x2a88c8), Cr = gl(o.crys || r.k, 0.95);
    p.body = new T.Group(); p.body.position.y = 1.0; g.add(p.body); const bw = r.w * (o.bw || 1), bh = r.h * (o.bh || 1);
    mk('box', A, 1.0 * bw, 1.0 * bh, 0.62 * bw, 0, 0.9 * bh, 0, p.body); mk('box', D, 0.72 * bw, 0.5, 0.5 * bw, 0, 0.2, 0, p.body); mk('oct', Cr, 0.2, 0.3 * bh, 0.12, 0, 1.0 * bh, 0.34 * bw, p.body);
    p.cape = new T.Group(); p.cape.position.set(0, 1.5 * bh, -0.34 * bw); p.body.add(p.cape); if (role === 'king' || role === 'elder') mk('box', M(o.cape || (role === 'king' ? 0x2a4aa8 : 0x6a5aa8), 0x101040), 1.2 * bw, 1.9 * bh, 0.08, 0, -0.9 * bh, -0.04, p.cape);
    [-1, 1].forEach(function (s) { mk('oct', K, 0.3 * bw, 0.42, 0.3, s * 0.62 * bw, 1.38 * bh, 0, p.body); if (role !== 'worker') mk('cone', K, 0.1, 0.5 + (o.spike || 0), 0.1, s * 0.62 * bw, 1.82 * bh, 0, p.body); });
    p.head = new T.Group(); p.head.position.set(0, 1.72 * bh, 0.05); p.body.add(p.head); mk('box', A, 0.5, 0.46, 0.46, 0, 0, 0, p.head);
    mk('box', gl(0xffffff, 0.95), 0.11, 0.05, 0.03, -0.12, 0.04, 0.24, p.head); mk('box', gl(0xffffff, 0.95), 0.11, 0.05, 0.03, 0.12, 0.04, 0.24, p.head);
    if (role === 'elder') mk('box', M(0xf0f8ff), 0.36, 0.5, 0.12, 0, -0.38, 0.2, p.head);
    if (role === 'guard' || role === 'brute') { mk('box', M(0x4a6a88), 0.58, 0.2, 0.52, 0, 0.28, 0, p.head); mk('cone', K, 0.07, 0.35, 0.07, 0, 0.5, 0, p.head); }
    if (role === 'king') { for (let i = 0; i < 7; i++) { const a = (i / 7 - 0.5) * 2.4; mk('cone', Cr, 0.09, 0.45 + (i === 3 ? 0.35 : 0), 0.09, Math.sin(a) * 0.3, 0.34, Math.cos(a) * 0.05, p.head).rotation.z = -a * 0.4; } mk('box', M(0xe6b84a, 0x4a3608), 0.56, 0.1, 0.5, 0, 0.26, 0, p.head); }
    if (role === 'merchant') mk('box', M(0xd0a040), 0.7, 0.18, 0.6, 0, 0.3, 0, p.head);
    [-1, 1].forEach(function (s) {
      const arm = new T.Group(); arm.position.set(s * 0.68 * bw, 1.32 * bh, 0); p.body.add(arm); mk('box', A, 0.3, 0.9, 0.3, 0, -0.45, 0, arm); mk('box', D, 0.4, 0.4, 0.4, 0, -1.0, 0, arm); p[s < 0 ? 'armL' : 'armR'] = arm;
      const leg = new T.Group(); leg.position.set(s * 0.26 * bw, 0.15, 0); g.add(leg); mk('box', A, 0.34, 0.85, 0.36, 0, 0.1, 0, leg); mk('box', D, 0.4, 0.2, 0.5, 0, -0.35, 0.06, leg); p[s < 0 ? 'legL' : 'legR'] = leg; });
    if (role === 'guard') { const sp = new T.Group(); sp.position.set(0, -0.9, 0.1); p.armR.add(sp); mk('cyl', M(0x6a4a30), 0.04, 3.2, 0.04, 0, 0.6, 0.3, sp); mk('cone', K, 0.1, 0.5, 0.1, 0, 2.3, 0.3, sp); p.spear = sp; }
    if (role === 'smith') mk('box', M(0x4a4a58), 0.4, 0.35, 0.5, 0, -1.2, 0.1, p.armR);
    if (role === 'king') { const sc = new T.Group(); sc.position.set(0, -1.0, 0.1); p.armR.add(sc); mk('cyl', M(0xe6b84a, 0x4a3608), 0.05, 4.4, 0.05, 0, 1.0, 0.3, sc); mk('oct', Cr, 0.28, 0.4, 0.28, 0, 3.4, 0.3, sc); p.scepter = sc; }
    const aura = mk('oct', gl(o.crys || r.k, 0.1), 1.5, 2.4, 1.5, 0, 1.8, 0, p.body); p.aura = aura;
    g.scale.setScalar((o.s || 1) * 1.0); return { group: g, mats: mats, parts: p };
  }
  function mkGolem(role, o) { return (J.Golem29 && J.Golem29.build) ? J.Golem29.build(role, o, mkGolemLegacy) : mkGolemLegacy(role, o); }   // V2.9: model baru per tipe (golem29.js)
  Q.mkGolem = mkGolem;
  /* animator generik utk figur/boss: m.ks = 'sit'|'fall'|'lie'|'rise'|null; m.walk (0..1), m.cast */
  function animFig(f, dt, st) { if (J.Golem29 && f.parts && f.parts.type && J.Golem29.animate(f, dt, st)) return; return animFigLegacy(f, dt, st); }
  function animFigLegacy(f, dt, st) {
    const p = f.parts, t = performance.now() / 1000, k = Math.min(1, dt * 8), lerp = function (a, b) { return a + (b - a) * k; }, sit = st.ks === 'sit' ? 1 : 0, fall = st.ks === 'fall' || st.ks === 'lie' ? 1 : 0;
    f.ph = (f.ph || 0) + dt * (st.walk ? 8 : 2); const w = st.walk ? 1 : 0, rc = st.recoil || 0;
    p.legL.rotation.x = lerp(p.legL.rotation.x, sit ? -1.5 : Math.sin(f.ph) * 0.65 * w); p.legR.rotation.x = lerp(p.legR.rotation.x, sit ? -1.5 : -Math.sin(f.ph) * 0.65 * w);
    p.body.position.y = lerp(p.body.position.y, (sit ? 0.55 : 1.0 + Math.abs(Math.sin(f.ph)) * 0.08 * w) + Math.sin(t * 1.6) * 0.025, 1);
    p.body.rotation.x = lerp(p.body.rotation.x, (sit ? -0.08 : 0) + w * 0.08 - rc * 0.5 + (st.lean || 0), 1); p.body.rotation.z = lerp(p.body.rotation.z, Math.sin(t * 0.9) * 0.025, 1);
    const up = st.cast ? -2.5 : sit ? -0.9 : st.arms !== undefined ? st.arms : -Math.sin(f.ph) * 0.5 * w;
    p.armL.rotation.x = lerp(p.armL.rotation.x, sit ? -1.0 : st.armL !== undefined ? st.armL : (st.cast ? up : -Math.sin(f.ph) * 0.5 * w * -1 + Math.sin(t * 1.3) * 0.06)); p.armR.rotation.x = lerp(p.armR.rotation.x, sit ? -1.15 : st.armR !== undefined ? st.armR : (st.cast ? up : Math.sin(f.ph) * 0.5 * w + Math.sin(t * 1.1) * 0.06));
    p.armL.rotation.z = lerp(p.armL.rotation.z, sit ? 0.25 : 0.12); p.armR.rotation.z = lerp(p.armR.rotation.z, sit ? -0.25 : -0.12);
    p.head.rotation.y = lerp(p.head.rotation.y, (st.look !== undefined ? st.look : Math.sin(t * 0.55) * (sit ? 0.45 : 0.2)), 0.6); p.head.rotation.x = lerp(p.head.rotation.x, st.headX !== undefined ? st.headX : Math.sin(t * 0.8) * 0.05 - rc * 0.3, 0.6);
    if (p.cape) p.cape.rotation.x = 0.08 + Math.sin(t * 2) * 0.05 + w * 0.2; if (p.aura) { p.aura.rotation.y += dt * 0.8; p.aura.material.opacity = 0.08 + (st.cast ? 0.14 : 0) + (st.aura || 0); }
    f.group.rotation.x = lerp(f.group.rotation.x, fall ? -1.45 : 0, 0.4); if (st.ks === 'fall' || st.ks === 'lie') f.group.position.y = (f.baseY || 0) + (st.ks === 'lie' ? 0.5 : 0);
  }
  /* boss/monster: animator via S.animate */
  const BIDS = ['sb_glaciox', 'sb_gl_f1', 'sb_gl_f2', 'sb_gl_f3', 'sb_icekingboss'];
  const an0 = S.animate; S.animate = function (m, dt) {
    if (BIDS.indexOf(m.def.id) < 0 || !m.parts || !m.parts.body) return an0.apply(this, arguments);
    const sb = m.sb || {}, hp = m.hp; if (m._hp !== undefined && hp < m._hp - 1) m.recoil = 0.3; m._hp = hp; m.recoil = Math.max(0, (m.recoil || 0) - dt);
    const c = sb.cast, st = { walk: !!m.moving && !c, cast: !!c && !!(c.a && c.a.arms), recoil: m.recoil * 2, ks: m.ks, aura: 0.05 * (sb.phase || 1) };
    if (c && c.a) { if (c.a.armL !== undefined) st.armL = c.a.armL; if (c.a.armR !== undefined) st.armR = c.a.armR; if (c.a.lean !== undefined) st.lean = c.a.lean; if (c.a.headX !== undefined) st.headX = c.a.headX; }
    if (c && c.a) { ['foreL', 'foreR', 'twist', 'swing', 'armSpread'].forEach(function (q) { if (c.a[q] !== undefined) st[q] = c.a[q]; }); if (typeof c.a.pose === 'function') c.a.pose(st, sb.castT || 0); }
    st.run = m.running ? 1 : 0; const af = m._af || (m._af = { parts: m.parts, group: m.group, baseY: 0, onStep: function (sd, sc) { const P = PP(); if (hyp(P.x - m.pos.x, P.z - m.pos.z) < 34) { S.shake(Math.min(0.1, 0.02 * sc), 0.1); } if (VF() && sc > 1.4) { VF().burst(m.pos.x + Math.sin(m.heading) * 0.6, m.pos.y + 0.2, m.pos.z + Math.cos(m.heading) * 0.6, { n: 3, speed: 2.2, life: 0.5, s0: 0.6, s1: 0.05, c0: 0xdff6ff, c1: 0x7aa0b8 }); } }, onCollapse: function () { if (m.onCollapse) m.onCollapse(); } });
    animFig(af, dt, st); m.aph = (m.aph || 0) + dt * (st.walk ? 8 : 2);
    if (m.def.id === 'sb_icekingboss' && ['fall', 'lie', 'collapse', 'rise'].indexOf(m.ks) < 0) m.group.rotation.x = 0;
  };

  /* ================= DEFINISI BOSS ================= */
  const bossBuild = function (role, o) { return function () { const f = mkGolem(role, o); f.group.scale.setScalar(1.0); return { group: f.group, mats: f.mats, parts: f.parts }; }; };
  S.BOSSES.glaciox = { name: 'GLACIOX', title: 'BOSS GOLEM · LEMBAH BEKU', base: 'golem', custom: true, kind: 'icegolem', build: bossBuild('brute', { type: 'ice', crys: 0x5ab8ff, spike: 0.6 }), scale: 2.0, hp: 8200, dmg: 36, range: 7, tint: 0x7ad8ff, bar: 0x5ab8ff, exp: 2600, gold: [600, 900], phases: [0.6, 0.3], armor: 0.1,
    mod: { speed: 1.0, atkCd: 0.9, windup: 0.8, cd: 0.9 }, ult: 'ig_quake', kit: [['ig_quake', 'ig_spear'], ['ig_quake', 'ig_spear', 'ig_charge', 'ig_breath'], ['ig_quake', 'ig_charge', 'ig_breath', 'ig_storm', 'ig_spear']] };
  [['gl_f1', 'GOLEM TEMPUR', 2600, 28, 1.75, ['ig_slash', 'ig_guard', 'ig_quake', 'ig_spear']], ['gl_f2', 'GOLEM BARA', 4300, 32, 1.95, ['ig_lavaslam', 'ig_ember', 'ig_firedash', 'ig_quake']], ['gl_f3', 'GOLEM KAMPIUN', 6600, 38, 2.2, ['ig_crystals', 'ig_wave', 'ig_frostnova', 'ig_charge', 'ig_spear']]].forEach(function (d, i) {
    S.BOSSES[d[0]] = { name: d[1], title: 'PETARUNG COLOSSEUM', base: 'golem', custom: true, kind: 'icegolem', build: bossBuild('brute', { type: ['tempur', 'bara', 'kampiun'][i], crys: [0x7ad8ff, 0xffa84a, 0xc888ff][i], col: [0x88aac4, 0x9a9ab4, 0x7a90b0][i], spike: i * 0.5 }), scale: d[4], hp: d[2], dmg: d[3], range: 6.5, tint: 0x7ad8ff, bar: 0x5ab8ff, exp: 900 * (i + 1), gold: [200, 300], phases: [0.5], armor: 0.05, mod: { speed: 1.0, atkCd: 1.0, windup: 0.9, cd: 1.0 }, ult: d[5][0], kit: [d[5], d[5].concat(['ig_spear'])] };
  });
  S.BOSSES.icekingboss = { name: 'ICE GOLEM KING', title: 'RAJA GOLEM ES · UJIAN KEKUATAN', base: 'golem', custom: true, kind: 'icegolem', build: bossBuild('king', { crys: 0x7ad8ff, spike: 0.8 }), scale: 2.1, hp: 21000, dmg: 50, range: 8, tint: 0x7ad8ff, bar: 0x9fe8ff, exp: 9000, gold: [2500, 3500], phases: [0.66, 0.33], armor: 0.12,
    mod: { speed: 1.0, atkCd: 0.75, windup: 0.8, cd: 0.8 }, ult: 'ig_royal',
    kit: [['ig_breath', 'ig_quake', 'ig_spear', 'ig_slash'], ['ig_breath', 'ig_quake', 'ig_grab', 'ig_ground', 'ig_charge', 'ig_spear', 'ig_slash', 'ig_crystals', 'ig_wave'], ['ig_breath', 'ig_quake', 'ig_grab', 'ig_ground', 'ig_storm', 'ig_charge', 'ig_orbs', 'ig_spear', 'ig_slash', 'ig_crystals', 'ig_wave', 'ig_frostnova', 'ig_royal']] };
  const bp0 = S.bossPhase; S.bossPhase = function (m, ph) {
    bp0.apply(this, arguments);
    if (m.bossId === 'icekingboss') { const B = m.def.sb, k = ph === 2 ? 1.22 : 1.45, tgt = B.scale * k, s0 = m.group.scale.x; let t = 0; m.radius *= (tgt / s0); S.snd('roar'); S.shake(0.5, 1.2);
      say('ICE GOLEM KING', ph === 2 ? 'Kau melukai mahkotaku... RASAKAN DINGINNYA ABADI!' : 'CUKUP! Tubuh ini... akan melampaui es itu sendiri!', 3.6); VF().flash('#9fe8ff', 0.3, 0.6);
      const gr = function (dt) { t += dt; const e = Math.min(1, t / 1.2); m.group.scale.setScalar(s0 + (tgt - s0) * e); if (e >= 1 || m.dead) return true; return false; }; S.SK.fx(gr); m.def.dmg = Math.round(m.def.dmg * 1.18); m.def.sb.mod.speed *= 1.1; Q.arenaFrost(ph); }
    if (m.bossId === 'glaciox') { say('GLACIOX', 'GRAAARH! Es ini milik KAMI!', 2.6); }
  };
  /* ---------------- helpers serangan ---------------- */
  const aimA = function (m) { const p = PP(); return Math.atan2(p.x - m.pos.x, p.z - m.pos.z); };
  const arenaCenter = function () { return Q.arenaOn ? I.arena : { x: m0().pos.x, z: m0().pos.z }; };
  const m0 = function () { return Q.boss || Q.fight[0]; };
  const hit2 = function (m, x, z, r, mul, fz) { const p = PP(); if (hyp(p.x - x, p.z - z) < r && p.y < gy(p.x, p.z) + 2.4) { dmgP(m.def.dmg * mul); if (fz) BZ.freezePlayer(fz); return true; } return false; };
  const shatter = function (x, z, n) { VF().burst(x, gy(x, z) + 0.6, z, { n: n || 14, speed: 9, life: 0.7, s0: 0.9, s1: 0.05, c0: 0xdff6ff, c1: 0x5ab8ff, g: 8 }); };
  const crackAt = function (x, z, R) { const g = new T.Group(), mt = new T.MeshBasicMaterial({ color: 0x06202e, transparent: true, opacity: 0.8, depthWrite: false }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + rnd(-0.2, 0.2), L = R * rnd(0.6, 1); mk('box', mt, 0.3, 0.05, L, Math.sin(a) * L / 2, 0, Math.cos(a) * L / 2, g).rotation.y = a; } g.position.set(x, gy(x, z) + 0.1, z); B2.add(g, 4); };
  ATT.ig_breath = function (m, B) {
    const a0 = aimA(m), x = m.pos.x, z = m.pos.z, L = 16; tele('rect', x, z, L, a0, 1.3, { width: 9 }); let ti = 0;
    return { dur: 3.0, arms: false, headX: -0.5, start: function () { S.snd('roar'); }, tick: function (k, dt, tt) { m.heading = a0;
      if (tt > 1.3 && tt < 2.6) { for (let i = 0; i < 3; i++) { const d = rnd(1, L), aa = a0 + rnd(-0.3, 0.3) * (0.3 + d / L); VF().emit({ x: m.pos.x + Math.sin(aa) * d, y: m.pos.y + 3.2, z: m.pos.z + Math.cos(aa) * d, vx: Math.sin(aa) * 8, vy: 0.2, vz: Math.cos(aa) * 8, life: 0.5, s0: 0.8, s1: 2.2, c0: 0xdff6ff, c1: 0x5ab8ff, add: true, a0: 0.5 }); }
        if (tt > ti) { ti = tt + 0.35; const p = PP(), dx = p.x - m.pos.x, dz = p.z - m.pos.z, d = hyp(dx, dz) || 1, c = (dx * Math.sin(a0) + dz * Math.cos(a0)) / d; if (d < L && c > 0.84 && Math.abs(dx * Math.cos(a0) - dz * Math.sin(a0)) < 4.6) { dmgP(m.def.dmg * 0.4); if (!Q.frzT || Q.frzT < tt - 3) { Q.frzT = tt; BZ.freezePlayer(3, 'Terkena Frozen Breath!'); } } } } } };
  };
  ATT.ig_quake = function (m, B) {
    const x = m.pos.x, z = m.pos.z; tele('circle', x, z, 9, 0, 1.1); let w = 0;
    return { dur: 3.0, arms: true, armL: -2.8, armR: -2.8, start: function () { S.snd('rumble'); }, tick: function (k, dt, tt) {
      if (tt >= 1.1 && w === 0) { w = 1; S.snd('boom'); S.shake(0.6, 0.9); crackAt(x, z, 11); VF().burst(x, gy(x, z) + 1, z, { n: 40, speed: 12, life: 1.0, s0: 1.3, s1: 0.05, c0: 0xdff6ff, c1: 0x5ab8ff, g: 8 }); hit2(m, x, z, 9, 0.9, 0); }
      if (tt >= 1.1 && w >= 1) { const rr = 4 + (tt - 1.1) * 12; if (w === 1 || (w === 2 && tt > 1.7) || (w === 3 && tt > 2.3)) { w++; VF().ringWave(x, z, rr - 3, rr + 3, 0x9fe8ff, 0.6); const p = PP(); const d = hyp(p.x - x, p.z - z); if (d > rr - 2 && d < rr + 2.4 && p.y < gy(p.x, p.z) + 1.4) { dmgP(m.def.dmg * 0.55); BZ.slowPlayer(2.5, 0.6); } shatter(x + Math.cos(tt * 9) * rr, z + Math.sin(tt * 9) * rr, 10); } } } };
  };
  ATT.ig_grab = function (m, B) {
    const p0 = PP(), tx = p0.x, tz = p0.z, R0 = 5; tele('circle', tx, tz, R0, 0, 1.4); let st = 0, P = C().Player;
    return { dur: 4.2, arms: true, armL: -1.4, armR: -1.4, lean: 0.3, start: function () { S.snd('roar'); }, tick: function (k, dt, tt) {
      m.heading = Math.atan2(tx - m.pos.x, tz - m.pos.z);
      if (st === 0 && tt >= 1.4) { const p = PP(); if (hyp(p.x - tx, p.z - tz) < R0 && p.y < gy(p.x, p.z) + 2.4 && !C().Stats.dead) { st = 1; P.locked = true; P.frozenT = 0; S.snd('whoosh'); say('ICE GOLEM KING', 'Hancur!', 1.6); } else { st = 9; say('ICE GOLEM KING', 'Menghindar, ya...', 1.8); m.stunT = 1.6; } }
      if (st === 1) { const u = Math.min(1, (tt - 1.4) / 0.7); P.pos.set(m.pos.x + Math.sin(m.heading) * 3.6, gy(m.pos.x, m.pos.z) + 1 + 6 * u, m.pos.z + Math.cos(m.heading) * 3.6); P.vy = 0; P.model.position.copy(P.pos); if (u >= 1) { st = 2; } }
      if (st === 2) { const u = Math.min(1, (tt - 2.1) / 0.2); const gx = P.pos.x, gz = P.pos.z; P.pos.y = Math.max(gy(gx, gz), P.pos.y - 60 * dt); P.model.position.copy(P.pos); if (P.pos.y <= gy(gx, gz) + 0.05) { st = 3; S.snd('boom'); S.shake(0.8, 1.0); crackAt(gx, gz, 8); shatter(gx, gz, 30); VF().ringWave(gx, gz, 1, 9, 0x9fe8ff, 0.6); dmgP(m.def.dmg * 2.2); P.locked = false; P.grounded = true; BZ.slowPlayer(2, 0.5); } }
    }, cleanup: function () { if (st === 1 || st === 2) { P.locked = false; P.grounded = true; P.pos.y = gy(P.pos.x, P.pos.z); } } };
  };
  ATT.ig_storm = function (m, B) {
    const pts = [], c = m.sb.phase >= 3 ? 12 : 9, P0 = PP(); for (let i = 0; i < c; i++) { const a = rnd(0, TAU), d = i < 3 ? rnd(0, 3) : rnd(3, 14), x = P0.x + Math.cos(a) * d, z = P0.z + Math.sin(a) * d; if (gy(x, z) < 1) continue; const t = 0.9 + i * 0.32; tele('circle', x, z, 3.4, 0, t); pts.push({ x: x, z: z, t: t }); }
    return { dur: 1.2 + c * 0.32 + 0.8, arms: true, armL: -2.9, armR: -2.9, start: function () { S.snd('rumble'); }, tick: function (k, dt, tt) { pts.forEach(function (o) { if (!o.h && tt >= o.t) { o.h = 1; const s = new T.Mesh(GEO.cone, gl(0xcff4ff, 0.9)); s.scale.set(0.8, 4, 0.8); s.rotation.x = Math.PI; s.position.set(o.x, gy(o.x, o.z) + 2, o.z); B2.add(s, 0.3); shatter(o.x, o.z, 12); VF().ringWave(o.x, o.z, 0.3, 3.4, 0x9fe8ff, 0.4); S.shake(0.15, 0.25); hit2(m, o.x, o.z, 3.4, 0.8, 0); BZ.slowPlayer && hyp(PP().x - o.x, PP().z - o.z) < 3.4 && BZ.slowPlayer(2, 0.6); } }); } };
  };
  ATT.ig_ground = function (m, B) {
    const arena = Q.arenaOn ? I.arena : { x: m.pos.x, z: m.pos.z, rIn: 18 }, pts = [], P0 = PP();
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + rnd(0, 1), d = i === 0 ? 0 : rnd(5, arena.rIn - 4), x = (i === 0 ? P0.x : arena.x + Math.cos(a) * d), z = (i === 0 ? P0.z : arena.z + Math.sin(a) * d); tele('circle', x, z, 6, 0, 1.2); pts.push({ x: x, z: z }); }
    return { dur: 2.4, arms: true, armL: -0.4, armR: -0.4, lean: 0.35, start: function () { S.snd('rumble'); }, tick: function (k, dt, tt) { if (tt >= 1.2 && !pts.done) { pts.done = 1; S.snd('trans'); pts.forEach(function (o) { const d = new T.Mesh(GEO.cyl, new T.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.45, depthWrite: false })); d.scale.set(6, 0.06, 6); d.position.set(o.x, gy(o.x, o.z) + 0.14, o.z); G().scene.add(d); Q.patches.push({ x: o.x, z: o.z, r: 6, t: 9, mesh: d }); VF().ringWave(o.x, o.z, 1, 6, 0x9fe8ff, 0.5); }); } } };
  };
  ATT.ig_spear = function (m, B) {
    const a0 = aimA(m), n = 5, sp = []; for (let i = 0; i < n; i++) { const a = a0 + (i - 2) * 0.22; tele('rect', m.pos.x, m.pos.z, 20, a, 1.2 + i * 0.1, { width: 2.6 }); sp.push({ a: a, t: 1.2 + i * 0.1 }); }
    return { dur: 2.6, arms: true, armL: -1.6, armR: -1.6, start: function () { S.snd('whoosh'); }, tick: function (k, dt, tt) { sp.forEach(function (o) { if (!o.h && tt >= o.t) { o.h = 1; for (let d = 2; d < 20; d += 3.5) { const x = m.pos.x + Math.sin(o.a) * d, z = m.pos.z + Math.cos(o.a) * d, c = new T.Mesh(GEO.cone, gl(0xcff4ff, 0.9)); c.scale.set(0.5, 3.2, 0.5); c.position.set(x, gy(x, z) + 1.4, z); B2.add(c, 0.4); } const p = PP(), dx = p.x - m.pos.x, dz = p.z - m.pos.z, along = dx * Math.sin(o.a) + dz * Math.cos(o.a), side = Math.abs(dx * Math.cos(o.a) - dz * Math.sin(o.a)); if (along > 0 && along < 20 && side < 1.7 && p.y < gy(p.x, p.z) + 2.2) { dmgP(m.def.dmg * 0.8); BZ.slowPlayer(2, 0.55); } S.snd('hit'); } }); } };
  };
  ATT.ig_charge = function (m, B) {
    const a0 = aimA(m), x0 = m.pos.x, z0 = m.pos.z, L = 22; tele('rect', x0, z0, L, a0, 1.2, { width: 5 }); let mv = 0;
    return { dur: 2.8, arms: true, armL: -0.5, armR: -0.5, lean: 0.5, start: function () { S.snd('roar'); }, tick: function (k, dt, tt) { m.heading = a0; if (tt >= 1.2 && mv < L) { const st = Math.min(L - mv, 40 * dt); mv += st; m.pos.x += Math.sin(a0) * st; m.pos.z += Math.cos(a0) * st; m.group.position.set(m.pos.x, gy(m.pos.x, m.pos.z), m.pos.z); S.shake(0.1, 0.15); if (Math.random() < 0.7) VF().burst(m.pos.x, m.pos.y + 0.5, m.pos.z, { n: 3, speed: 4, life: 0.5, s0: 0.8, s1: 0.05, c0: 0xdff6ff, c1: 0x5ab8ff }); if (!k.h && hit2(m, m.pos.x, m.pos.z, 4.2, 1.2, 0)) k.h = 1; } if (mv >= L && !m.stunDone) { m.stunDone = 1; m.stunT = 1.6; } } , cleanup: function () { m.stunDone = 0; } };
  };
  ATT.ig_orbs = function (m, B) {
    const orbs = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; const o = new T.Mesh(GEO.oct, gl(0x9fe8ff, 0.9)); o.scale.set(0.8, 1.1, 0.8); o.position.set(m.pos.x + Math.cos(a) * 4, gy(m.pos.x, m.pos.z) + 4, m.pos.z + Math.sin(a) * 4); G().scene.add(o); orbs.push({ o: o, a: a, v: 0, life: 6 }); }
    return { dur: 5.6, arms: true, armL: -2.4, armR: -2.4, start: function () { S.snd('li_charge'); }, tick: function (k, dt, tt) { const p = PP(); orbs.forEach(function (b, i) { if (b.dead) return; if (tt < 1.2 + i * 0.15) { const a = b.a + tt * 2; b.o.position.set(m.pos.x + Math.cos(a) * 4, m.pos.y + 4.5, m.pos.z + Math.sin(a) * 4); return; } const dx = p.x - b.o.position.x, dz = p.z - b.o.position.z, dy = p.y + 1.2 - b.o.position.y, d = hyp(dx, dz, dy) || 1; b.v = Math.min(11, b.v + dt * 7); b.o.position.x += dx / d * b.v * dt * 0.8; b.o.position.z += dz / d * b.v * dt * 0.8; b.o.position.y += dy / d * b.v * dt * 0.8; b.o.rotation.y += dt * 6; if (d < 1.4) { b.dead = 1; dmgP(m.def.dmg * 0.55); BZ.slowPlayer(2, 0.55); shatter(p.x, p.z, 10); G().scene.remove(b.o); b.o.material.dispose(); } }); }, cleanup: function () { orbs.forEach(function (b) { if (!b.dead) { G().scene.remove(b.o); b.o.material.dispose(); } }); } };
  };
  /* ================= V2.9.0: SERANGAN PER KELAS GOLEM =================
     Tempur: ig_slash (combo 3 tebasan pedang besar), ig_guard (bertahan -75% lalu serangan balik)
     Bara  : ig_ember (rentetan bola api), ig_lavaslam (hantaman + kolam lava menetap), ig_firedash (terjang api)
     Es/Kampiun: ig_crystals (kristal meletus berurutan), ig_wave (gelombang kejut: lompat!), ig_frostnova (AoE memperlambat)
     Raja: ig_royal (ultimate eksklusif: Titah Es Abadi) */
  const slashFx = function (m, a, big) { const o = new T.Mesh(GEO.box, gl(0xcff4ff, 0.8)); o.scale.set(big ? 11 : 8, 0.12, 0.9); o.position.set(m.pos.x + Math.sin(a) * 4, m.pos.y + 2.2, m.pos.z + Math.cos(a) * 4); o.rotation.y = a + Math.PI / 2; o.rotation.z = rnd(-0.5, 0.5); B2.add(o, 0.22); VF().burst(m.pos.x + Math.sin(a) * 5, m.pos.y + 1.8, m.pos.z + Math.cos(a) * 5, { n: 12, speed: 8, life: 0.5, s0: 0.7, s1: 0.04, c0: 0xffffff, c1: 0x7ad8ff }); };
  ATT.ig_slash = function (m, B) {
    const big = m.bossId === 'icekingboss', T0 = [1.0, 1.7, 2.4], R = big ? 6.4 : 4.6, F = big ? 5.5 : 4; let tt0 = 0, a0 = aimA(m); const ho = [0, 0, 0];
    return { dur: 3.3, arms: true, lean: 0.12, start: function () { S.snd('whoosh'); a0 = aimA(m); [0, 1, 2].forEach(function (i) { tele('circle', m.pos.x + Math.sin(a0) * F, m.pos.z + Math.cos(a0) * F, R * 2, 0, T0[i] - 0.05 + 0.0); }); },
      pose: function (st) { const i = tt0 < T0[0] + 0.25 ? 0 : tt0 < T0[1] + 0.25 ? 1 : 2, base = T0[i], u = (tt0 - (base - 0.6)) / 0.6; const dir = i % 2 ? -1 : 1; if (u < 1) { st.armR = -2.9 * Math.max(0, u); st.foreR = -0.4; st.swing = 0.4 + 0.3 * u; st.twist = -0.5 * dir * Math.max(0, u); st.armL = -1.0 * Math.max(0, u); } else { const v = Math.min(1, (tt0 - base) / 0.18); st.armR = -2.9 + 3.4 * v; st.foreR = -0.2; st.swing = 0.7 + 1.0 * v; st.twist = (-0.5 + 1.0 * v) * dir; st.armL = -1.0 + 0.8 * v; st.lean = 0.3 * v; } },
      tick: function (k, dt, tt) { tt0 = tt; m.heading = a0 + Math.sin(tt * 0.0) * 0; T0.forEach(function (t, i) { if (!ho[i] && tt >= t) { ho[i] = 1; a0 = aimA(m); m.heading = a0; m.pos.x += Math.sin(a0) * 1.6; m.pos.z += Math.cos(a0) * 1.6; m.group.position.set(m.pos.x, gy(m.pos.x, m.pos.z), m.pos.z); S.snd('whoosh'); S.shake(0.2, 0.2); slashFx(m, a0, big); hit2(m, m.pos.x + Math.sin(a0) * F, m.pos.z + Math.cos(a0) * F, R, big ? 0.85 : 0.65, i === 2 ? 1.2 : 0); } }); } };
  };
  ATT.ig_guard = function (m, B) {
    let tt0 = 0, done = 0; const a0 = aimA(m);
    return { dur: 3.4, arms: true, start: function () { S.snd('trans'); m.guardT = 2.2; say(m.def.name, 'Coba tembus bajaku!', 1.6); }, cleanup: function () { m.guardT = 0; },
      pose: function (st) { if (tt0 < 2.2) { st.armL = -1.7; st.armR = -1.5; st.foreL = -0.9; st.foreR = -0.9; st.swing = -1.5; st.lean = -0.1; st.aura = 0.2; } else { const v = Math.min(1, (tt0 - 2.2) / 0.25); st.armR = -2.9 + 3.4 * v; st.swing = 0.6 + v; st.twist = -0.6 + 1.2 * v; st.armL = -0.6; } },
      tick: function (k, dt, tt) { tt0 = tt; if (tt < 2.2) { m.heading = aimA(m); if (Math.random() < 0.4) VF().burst(m.pos.x, m.pos.y + 2.5, m.pos.z, { n: 2, speed: 4, life: 0.4, s0: 0.5, s1: 0.04, c0: 0xffffff, c1: 0x7ad8ff }); } else if (!done) { done = 1; m.guardT = 0; const a = aimA(m); m.heading = a; slashFx(m, a, true); S.snd('boom'); S.shake(0.4, 0.4); VF().ringWave(m.pos.x, m.pos.z, 1, 10, 0x9fe8ff, 0.5); hit2(m, m.pos.x, m.pos.z, 9, 1.2, 0.8); } } };
  };
  const hurtG = R.Monsters.hurt; R.Monsters.hurt = function (m, d) { if (m && m.guardT > 0 && typeof d === 'number') { arguments[1] = d * 0.25; VF().burst(m.pos.x, m.pos.y + 2.4, m.pos.z, { n: 4, speed: 5, life: 0.3, s0: 0.5, s1: 0.04, c0: 0xffffff, c1: 0xffd070 }); } return hurtG.apply(this, arguments); };
  /* ---- Bara ---- */
  const fireM = function () { return gl(0xff7a1a, 0.95); };
  ATT.ig_ember = function (m, B) {
    const N = 5, bl = []; let fired = 0, tt0 = 0; const a0 = aimA(m);
    return { dur: 3.6, arms: true, armL: -2.4, armR: -2.4, headX: -0.3, start: function () { S.snd('roar'); tele('rect', m.pos.x, m.pos.z, 22, a0, 1.0, { width: 3 }); },
      tick: function (k, dt, tt) { tt0 = tt; m.heading = aimA(m);
        while (fired < N && tt >= 1.0 + fired * 0.38) { fired++; const a = aimA(m) + (fired - 3) * 0.1, o = new T.Mesh(GEO.oct, fireM()); o.scale.set(0.9, 1.0, 0.9); o.position.set(m.pos.x + Math.sin(a) * 2.5, m.pos.y + 3.4, m.pos.z + Math.cos(a) * 2.5); G().scene.add(o); bl.push({ o: o, vx: Math.sin(a) * 20, vz: Math.cos(a) * 20, life: 2.4 }); S.snd('whoosh'); }
        const p = PP(); bl.forEach(function (b) { if (b.dead) return; b.life -= dt; b.o.position.x += b.vx * dt; b.o.position.z += b.vz * dt; b.o.position.y += (gy(b.o.position.x, b.o.position.z) + 1.5 - b.o.position.y) * Math.min(1, dt * 4); b.o.rotation.y += dt * 9; if (Math.random() < 0.8) VF().burst(b.o.position.x, b.o.position.y, b.o.position.z, { n: 1, speed: 1, life: 0.4, s0: 0.6, s1: 0.03, c0: 0xffc040, c1: 0xff4a10 });
          if (hyp(p.x - b.o.position.x, p.z - b.o.position.z) < 1.7 && Math.abs(p.y + 1 - b.o.position.y) < 2.4) { b.dead = 1; dmgP(m.def.dmg * 0.5); VF().burst(b.o.position.x, b.o.position.y, b.o.position.z, { n: 20, speed: 8, life: 0.6, s0: 1, s1: 0.04, c0: 0xffc040, c1: 0xff3a08 }); S.shake(0.15, 0.2); }
          if (b.life <= 0 || b.dead) { b.dead = 1; G().scene.remove(b.o); b.o.material.dispose(); } }); },
      cleanup: function () { bl.forEach(function (b) { if (!b.dead) { b.dead = 1; G().scene.remove(b.o); b.o.material.dispose(); } }); } };
  };
  const lavaPool = function (m, x, z, r, life, mul) {   // kolam lava menetap: melukai pemain yang berdiri di dalamnya
    const d = new T.Mesh(GEO.cyl, new T.MeshBasicMaterial({ color: 0xff5a10, transparent: true, opacity: 0.6, blending: T.AdditiveBlending, depthWrite: false })); d.scale.set(r, 0.05, r); d.position.set(x, gy(x, z) + 0.12, z); G().scene.add(d); let t = 0, tk = 0;
    S.SK.fx(function (dt) { t += dt; tk -= dt; d.material.opacity = 0.5 + 0.15 * Math.sin(t * 8); if (Math.random() < 0.5) VF().burst(x + rnd(-r, r) * 0.8, gy(x, z) + 0.3, z + rnd(-r, r) * 0.8, { n: 1, speed: 3, life: 0.6, s0: 0.5, s1: 0.03, c0: 0xffc040, c1: 0xff3a08 }); const p = PP();
      if (tk <= 0 && hyp(p.x - x, p.z - z) < r && p.y < gy(x, z) + 1.4) { tk = 0.5; dmgP(m.def.dmg * mul); } if (t >= life || m.dead) { G().scene.remove(d); d.material.dispose(); return true; } return false; });
  };
  ATT.ig_lavaslam = function (m, B) {
    const a0 = aimA(m), sx = m.pos.x + Math.sin(a0) * 5, sz = m.pos.z + Math.cos(a0) * 5; let tt0 = 0, did = 0; tele('circle', sx, sz, 14, 0, 1.3);
    return { dur: 2.8, arms: true, pose: function (st) { const u = Math.min(1, tt0 / 1.2); if (tt0 < 1.3) { st.armL = st.armR = -2.9 * u; st.foreL = st.foreR = -0.3; st.lean = -0.25 * u; } else { const v = Math.min(1, (tt0 - 1.3) / 0.15); st.armL = st.armR = -2.9 + 3.6 * v; st.lean = -0.25 + 0.75 * v; } },
      start: function () { S.snd('rumble'); }, tick: function (k, dt, tt) { tt0 = tt; m.heading = a0; if (!did && tt >= 1.38) { did = 1; S.snd('boom'); S.shake(0.7, 0.9); VF().ringWave(sx, sz, 1, 9, 0xff7a1a, 0.6); VF().burst(sx, gy(sx, sz) + 1, sz, { n: 50, speed: 12, life: 1, s0: 1.4, s1: 0.05, c0: 0xffc040, c1: 0xff3a08, g: 6 }); hit2(m, sx, sz, 7, 1.1, 0); lavaPool(m, sx, sz, 4.8, 6, 0.16); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + rnd(0, 1), d = 8 + rnd(0, 3); lavaPool(m, sx + Math.cos(a) * d, sz + Math.sin(a) * d, 2.2, 4, 0.12); } } } };
  };
  ATT.ig_firedash = function (m, B) {
    const a0 = aimA(m), x0 = m.pos.x, z0 = m.pos.z, L = 24; tele('rect', x0, z0, L, a0, 1.1, { width: 5.5 }); let mv = 0, hitd = 0, tr = 0;
    return { dur: 2.7, arms: true, armL: -0.4, armR: -0.4, lean: 0.55, start: function () { S.snd('roar'); }, tick: function (k, dt, tt) { m.heading = a0; if (tt >= 1.1 && mv < L) { const st = Math.min(L - mv, 44 * dt); mv += st; m.pos.x += Math.sin(a0) * st; m.pos.z += Math.cos(a0) * st; m.group.position.set(m.pos.x, gy(m.pos.x, m.pos.z), m.pos.z); S.shake(0.12, 0.15); VF().burst(m.pos.x, m.pos.y + 0.6, m.pos.z, { n: 4, speed: 5, life: 0.6, s0: 1.1, s1: 0.04, c0: 0xffc040, c1: 0xff3a08 }); tr -= dt; if (tr <= 0) { tr = 0.18; lavaPool(m, m.pos.x - Math.sin(a0) * 2, m.pos.z - Math.cos(a0) * 2, 1.9, 3, 0.1); }
      if (!hitd && hit2(m, m.pos.x, m.pos.z, 3.2, 1.15, 0)) hitd = 1; } } };
  };
  /* ---- Kampiun / Es ---- */
  ATT.ig_crystals = function (m, B) {
    const a0 = aimA(m), pts = []; for (let i = 0; i < 8; i++) { const d = 3 + i * 2.7, x = m.pos.x + Math.sin(a0) * d, z = m.pos.z + Math.cos(a0) * d, t = 1.1 + i * 0.16; tele('circle', x, z, 5.4, 0, t); pts.push({ x: x, z: z, t: t }); }
    return { dur: 3.4, arms: true, armL: -2.2, armR: -2.2, start: function () { S.snd('rumble'); }, tick: function (k, dt, tt) { m.heading = a0; pts.forEach(function (o) { if (!o.h && tt >= o.t) { o.h = 1; const c = new T.Mesh(GEO.cone, gl(0xc888ff, 0.9)); c.scale.set(1.0, 5, 1.0); c.position.set(o.x, gy(o.x, o.z) + 2.4, o.z); B2.add(c, 0.8); const c2 = new T.Mesh(GEO.cone, gl(0xdff6ff, 0.8)); c2.scale.set(0.6, 3.4, 0.6); c2.position.set(o.x + 0.7, gy(o.x, o.z) + 1.6, o.z); c2.rotation.z = -0.3; B2.add(c2, 0.8); shatter(o.x, o.z, 10); S.shake(0.1, 0.12); hit2(m, o.x, o.z, 2.7, 0.7, 0.6); } }); } };
  };
  ATT.ig_wave = function (m, B) {
    const x = m.pos.x, z = m.pos.z, R = 22; let rad = 0, started = 0, hitd = 0; tele('circle', x, z, 7, 0, 1.2);
    return { dur: 3.2, arms: true, pose: function (st) { st.armL = st.armR = -2.8; st.foreL = st.foreR = -0.3; st.lean = -0.2; }, start: function () { S.snd('rumble'); say(m.def.name, 'Lompat, kalau bisa!', 1.6); },
      tick: function (k, dt, tt) { if (tt >= 1.2 && !started) { started = 1; S.snd('boom'); S.shake(0.6, 0.8); VF().ringWave(x, z, 1, R, 0x9fe8ff, 1.3); } if (started && rad < R) { rad += 17 * dt; const p = PP(), d = hyp(p.x - x, p.z - z); if (!hitd && Math.abs(d - rad) < 1.6 && p.y < gy(p.x, p.z) + 1.2) { hitd = 1; dmgP(m.def.dmg * 0.85); BZ.slowPlayer(2, 0.55); } if (Math.random() < 0.6) { const a = rnd(0, TAU); shatter(x + Math.cos(a) * rad, z + Math.sin(a) * rad, 4); } } } };
  };
  ATT.ig_frostnova = function (m, B) {
    const x = m.pos.x, z = m.pos.z; let did = 0; tele('circle', x, z, 24, 0, 1.4);
    return { dur: 2.8, arms: true, pose: function (st) { st.armL = st.armR = -2.9; st.armSpread = 0.9; st.lean = -0.15; }, start: function () { S.snd('trans'); }, tick: function (k, dt, tt) { if (!did && tt >= 1.4) { did = 1; S.snd('boom'); S.shake(0.5, 0.6); VF().ringWave(x, z, 1, 12, 0x9fe8ff, 0.7); VF().burst(x, m.pos.y + 1, z, { n: 40, speed: 12, life: 0.9, s0: 1.2, s1: 0.05, c0: 0xdff6ff, c1: 0x5ab8ff }); if (hit2(m, x, z, 12, 0.6, 0)) { BZ.slowPlayer(5, 0.4); S.toast && S.toast('Terkena Frost Nova: melambat!', 'warn'); } } } };
  };
  /* ---- Raja: TITAH ES ABADI (ultimate eksklusif) ---- */
  ATT.ig_royal = function (m, B) {
    const ar = arenaCenter(), RA = Q.arenaOn ? I.arena.rIn - 2 : 20, vols = [[1.8, 8], [2.9, 10], [4.0, 12]]; let tt0 = 0, nova = 0; const sw = new T.Mesh(GEO.oct, gl(0x9fe8ff, 0.5)); sw.scale.set(4, 6, 4); sw.position.set(m.pos.x, m.pos.y + 9, m.pos.z); G().scene.add(sw);
    vols.forEach(function (v, vi) { v.pts = []; for (let i = 0; i < v[1]; i++) { const P0 = PP(), a = rnd(0, TAU), d = i < 3 ? rnd(0, 4) : rnd(4, RA), x = i < 3 ? P0.x + Math.cos(a) * d : ar.x + Math.cos(a) * d, z = i < 3 ? P0.z + Math.sin(a) * d : ar.z + Math.sin(a) * d; v.pts.push({ x: x, z: z, t: v[0] }); } });
    return { dur: 7.6, arms: true, pose: function (st) { const u = Math.min(1, tt0 / 1.2); st.armL = st.armR = -2.9 * u; st.swing = 2.6 * u; st.lean = -0.3 * u; st.aura = 0.25; },
      start: function () { S.snd('roar'); S.shake(0.5, 1.4); say('ICE GOLEM KING', 'TITAH ES ABADI! Bersujudlah!', 2.6); VF().flash('#cfeeff', 0.3, 0.6); vols.forEach(function (v) { v.pts.forEach(function (o) { tele('circle', o.x, o.z, 8, 0, v[0]); }); }); },
      tick: function (k, dt, tt) { tt0 = tt; sw.rotation.y += dt * 3; sw.position.set(m.pos.x, m.pos.y + 9 + Math.sin(tt * 3) * 0.4, m.pos.z); sw.scale.setScalar(1 + Math.min(1, tt / 2) * 0.8); m.heading = aimA(m);
        vols.forEach(function (v) { v.pts.forEach(function (o) { if (!o.h && tt >= o.t) { o.h = 1; const c = new T.Mesh(GEO.cone, gl(0xcff4ff, 0.9)); c.scale.set(2.2, 9, 2.2); c.position.set(o.x, gy(o.x, o.z) + 4, o.z); B2.add(c, 0.6); shatter(o.x, o.z, 14); hit2(m, o.x, o.z, 4, 0.8, 0.5); } }); });
        if (!nova && tt >= 5.3) { nova = 1; S.snd('boom'); S.shake(0.9, 1.2); VF().flash('#cfeeff', 0.4, 0.7); VF().ringWave(m.pos.x, m.pos.z, 2, 30, 0x9fe8ff, 1.4); } if (nova && nova < 40) { nova += 17 * dt; const p = PP(), d = hyp(p.x - m.pos.x, p.z - m.pos.z); if (!ATT.ig_royal.h && Math.abs(d - (nova - 1)) < 1.8 && p.y < gy(p.x, p.z) + 1.3) { ATT.ig_royal.h = 1; dmgP(m.def.dmg * 1.4); BZ.freezePlayer(2.2, 'Titah Es Abadi membekukanmu!'); } } },
      cleanup: function () { ATT.ig_royal.h = 0; G().scene.remove(sw); sw.material.dispose(); } };
  };
  /* ---- cold meter: frozen ground & slow membeku seiring waktu ---- */
  let overlay = null;
  function coldTick(dt) {
    const P = C().Player, p = P.pos; let inP = false;
    for (let i = Q.patches.length - 1; i >= 0; i--) { const q = Q.patches[i]; q.t -= dt; q.mesh.material.opacity = 0.45 * Math.min(1, q.t / 1.5); if (q.t <= 0) { G().scene.remove(q.mesh); q.mesh.material.dispose(); Q.patches.splice(i, 1); continue; } if (hyp(p.x - q.x, p.z - q.z) < q.r && p.y < gy(p.x, p.z) + 1.0) inP = true; }
    if (inP) { Q.cold = Math.min(1.05, Q.cold + dt * 0.42); BZ.slowPlayer(0.3, 1 - 0.55 * Math.min(1, Q.cold)); } else Q.cold = Math.max(0, Q.cold - dt * 0.35);
    if (Q.cold >= 1 && !(P.frozenT > 0)) { BZ.freezePlayer(2, 'Tubuhmu membeku!'); Q.cold = 0.35; }
    if (!overlay) { overlay = document.createElement('div'); overlay.id = 'iceCold23'; overlay.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40;opacity:0;background:radial-gradient(ellipse at center,rgba(150,220,255,0) 35%,rgba(120,200,255,.65) 100%)'; document.body.appendChild(overlay); }
    overlay.style.opacity = String(Math.min(0.9, Q.cold * 0.95 + (P.frozenT > 0 ? 0.3 : 0)));
  }
  Q.arenaFrost = function (ph) { if (!Q.arenaOn) return; const a = I.arena; for (let i = 0; i < 4 * ph; i++) { const ang = rnd(0, TAU), d = rnd(2, a.rIn - 2); VF().burst(a.x + Math.cos(ang) * d, gy(a.x, a.z) + 0.5, a.z + Math.sin(ang) * d, { n: 6, speed: 5, life: 0.8, s0: 0.8, s1: 0.04, c0: 0xdff6ff, c1: 0x5ab8ff }); } };


  /* ---- bersihkan pohon/batu lama (instance) di area bangunan: dipindah/dihapus, bukan disembunyikan di dalam bangunan ---- */
  const W2p = function () { return J.World2 && J.World2.pos && J.World2.pos.primitive; };
  Q.cleared = [];
  Q.clearNature = function (cx, cz, R) {
    let n = 0; const key = cx + ',' + cz + ',' + R; if (Q.cleared.indexOf(key) < 0) Q.cleared.push(key);
    const nuke = function (a, cnt) { for (let i = 0; i < cnt; i++) { const k = i * 16, x = a[k + 12], z = a[k + 14]; if (hyp(x - cx, z - cz) < R && a[k] !== 0) { for (const j of [0, 1, 2, 4, 5, 6, 8, 9, 10]) a[k + j] = 0; n++; } } };
    const tr = (J.Trees17 && J.Trees17.meshes) || []; G().scene.children.forEach(function (o) { if (!o.isInstancedMesh || o.userData.v23) return; const gt = o.geometry.type; if (tr.indexOf(o) < 0 && !((gt === 'CylinderGeometry' || gt === 'ConeGeometry') && o.count > 100) && !(gt === 'IcosahedronGeometry' && o.count > 50)) return;
      const en = J.RD && J.RD.inst && J.RD.inst.find(function (e) { return e.o === o; }); if (en) nuke(en.src, en.n); nuke(o.instanceMatrix.array, o.count); o.instanceMatrix.needsUpdate = true; });
    const cl = G().colliders; for (let i = cl.length - 1; i >= 0; i--) { const c = cl[i]; if (c.v23 || c.q23 || c.r === undefined || Object.keys(c).length > 3) continue; if (hyp(c.x - cx, c.z - cz) < R && c.r < 3.5) cl.splice(i, 1); }
    if (J.RD) J.RD.px = 1e9; return n;
  };
  /* ================= PETUNJUK MISI (panel sendiri) ================= */
  let objEl = null; const OBJ = { 1: ['Kalahkan penjaga gerbang Kerajaan Golem Es', 'gate'], 4: ['Kalahkan Boss Golem Glaciox dan pengikutnya', 'boss'], 5: ['Kembali ke Kerajaan Golem Es', 'plaza'], 6: ['Bertahan di Colosseum: kalahkan Golem Tempur', 'arena'], 7: ['Hadapi ICE GOLEM KING', 'arena'] };
  function setObj() { const o = OBJ[Q.ph]; if (!objEl) { objEl = document.createElement('div'); objEl.id = 'iceObj23'; objEl.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:30;padding:6px 14px;border-radius:10px;background:rgba(10,30,50,.75);border:1px solid #7fd8ff;color:#dff6ff;font:600 13px system-ui;pointer-events:none;display:none;text-align:center'; document.body.appendChild(objEl); } if (!o) { objEl.style.display = 'none'; return; } Q.objText = o[0]; objEl.style.display = 'block'; objEl.textContent = '❄ ' + o[0]; }
  function objTick() { if (!objEl || !OBJ[Q.ph]) return; const t = OBJ[Q.ph][1], P = PP(); let x, z; if (t === 'gate') { x = I.gate.x; z = I.gate.z; } else if (t === 'boss' && Q.site) { x = Q.site.x; z = Q.site.z; } else if (t === 'plaza') { x = I.K.x; z = I.K.z; } else if (t === 'arena') { x = I.arena.x; z = I.arena.z; } if (x === undefined) return; objEl.textContent = '❄ ' + OBJ[Q.ph][0] + ' · ' + Math.round(hyp(P.x - x, P.z - z)) + ' m'; }

  /* ================= SITUS BOSS GLACIOX (Lembah Beku, luar tembok) ================= */
  function findSite() {
    const K = I.K, c = { x: 0, z: -420 }; let best = null;
    for (let r = 80; r <= 150 && !best; r += 6) for (let a = 0; a < TAU; a += 0.2) { const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r; if (hyp(x - K.x, z - K.z) < 130 || hyp(x - 72, z + 384) < 45 || hyp(x + 92, z + 366) < 40) continue; const h = gy(x, z); if (h < 2.5) continue; let ok = true; for (let d = 0; d < TAU && ok; d += 0.8) if (Math.abs(gy(x + Math.cos(d) * 22, z + Math.sin(d) * 22) - h) > 2.5) ok = false; if (ok) { best = { x: x, z: z, y: h }; break; } }
    return best;
  }
  function buildSite() {
    const s = Q.site = findSite() || { x: 40, z: -340, y: gy(40, -340) }; Q.clearNature(s.x, s.z, 30); const g = new T.Group(); g.name = 'IceQuest23'; g.position.set(s.x, 0, s.z); G().scene.add(g); Q.siteG = g; const mi = new T.MeshLambertMaterial({ color: 0xcfeaf6, emissive: 0x0a2c44, flatShading: true }), mg = gl(0x9fe8ff, 0.9);
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = 24 + (i % 2) * 2, h = 7 + (i % 3) * 3.5, x = Math.cos(a) * r, z = Math.sin(a) * r; mk('cone', mi, 2.2, h, 2.2, x, gy(s.x + x, s.z + z) + h / 2 - 0.3, z, g); mk('cone', mg, 0.5, 2.2, 0.5, x, gy(s.x + x, s.z + z) + h + 0.8, z, g); const c = { x: s.x + x, z: s.z + z, r: 2.0, q23: true }; G().colliders.push(c); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.5, x = Math.cos(a) * 11, z = Math.sin(a) * 11; mk('box', mi, 1.6, 4 + (i % 2) * 2, 1.6, x, gy(s.x + x, s.z + z) + 2.4, z, g).rotation.y = a; G().colliders.push({ x: s.x + x, z: s.z + z, r: 1.3, q23: true }); }
    mk('cyl', new T.MeshBasicMaterial({ color: 0x7ab8d8, transparent: true, opacity: 0.35, depthWrite: false }), 20, 0.05, 20, 0, gy(s.x, s.z) + 0.12, 0, g);
  }
  /* ================= SPAWN: penjaga, boss, pengikut, golem tempur ================= */
  const MT = function () { return C().MONSTER_TYPES.golem; };
  function guardDef(i) { return Object.assign({}, MT(), { id: 'ig_guard', name: 'Prajurit Golem Es', hp: 620, dmg: 24, exp: 260, gold: [30, 60], loot: [], respawn: 1e9, leash: 70, detect: 26, tint: 0x9fd8f0, speed: 1.6, chaseSpeed: 3.0 }); }
  function spawnGuards() {
    if (Q.guards.length) return; const g = I.gate, pts = [[14, -9], [14, 9], [10, 0], [22, -15], [22, 15], [4, -16], [4, 16], [30, 0]];
    pts.forEach(function (p, i) { const m = R.Monsters.spawn(guardDef(i), g.x + p[0], g.z + p[1]); if (m) { m.group.scale.setScalar(1.15); m.radius *= 1.15; m.home = { x: g.x + p[0], z: g.z + p[1] }; Q.guards.push(m); } });
  }
  const alive = function (a) { return a.filter(function (m) { return m && !m.dead; }); };
  function followerDef(i) { return Object.assign({}, MT(), { id: 'ig_follow', name: 'Pengikut Glaciox', hp: 760, dmg: 28, exp: 320, gold: [30, 60], loot: [], respawn: 1e9, leash: 80, detect: 36, tint: 0x6ab8f0, speed: 1.8, chaseSpeed: 3.2 }); }
  function spawnBossSite() {
    if (Q.boss && !Q.boss.dead) return; if (!Q.site) buildSite(); const s = Q.site; Q.boss = S.spawnBoss('glaciox', { x: s.x, z: s.z }, 'ice23', { lv: 14 }); Q.followers = [];
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, m = R.Monsters.spawn(followerDef(i), s.x + Math.cos(a) * 9, s.z + Math.sin(a) * 9); if (m) { m.group.scale.setScalar(1.25); m.radius *= 1.25; Q.followers.push(m); } }
    say('GLACIOX', 'Utusan Raja? Es ini akan menguburmu!', 3.2);
  }
  Q.fight = [];
  function spawnWave(n) {
    const a = I.arena, defs = [['gl_f1', 'gl_f1'], ['gl_f2', 'gl_f2'], ['gl_f3', 'gl_f2']][n - 1]; Q.fight = [];
    defs.forEach(function (id, i) { const ang = Math.PI + (i - (defs.length - 1) / 2) * 0.9, m = S.spawnBoss(id, { x: a.x + Math.cos(ang) * 8, z: a.z + Math.sin(ang) * 8 }, 'ice23w', { lv: 14 }); if (m) Q.fight.push(m); });
    C().UI.banner('GELOMBANG ' + n + ' / 3'); say('RAJA GOLEM', ['Tunjukkan taringmu, manusia.', 'Mereka yang tersisa lebih kuat. Bertahanlah.', 'Kampiunku... hancurkan dia!'][n - 1], 3.4);
  }

  /* ================= RAJA DI TAHTA (figur) ================= */
  function buildKing() { if (Q.king) return; const f = mkGolem('king', { s: 1.7 }); f.group.position.set(I.throne.x, I.throne.y, I.throne.z - 0.2); f.group.rotation.y = 0; G().scene.add(f.group); f.ks = 'sit'; Q.king = f; Q.kingState = { ks: 'sit' }; }
  function kingTick(dt) { const f = Q.king; if (!f || !f.group.visible) return; const st = Q.kingState; const P = PP(); st.look = Math.max(-0.7, Math.min(0.7, Math.atan2(P.x - f.group.position.x, P.z - f.group.position.z) * 0.0 + Math.sin(performance.now() / 2400) * 0.3)); animFig(f, dt, st); if (!f.baseY) f.baseY = f.group.position.y; }
  /* ================= ACTORS (penjaga sinematik) ================= */
  function actor(role, x, z, o) { const f = mkGolem(role, o || {}); f.group.position.set(x, gy(x, z), z); G().scene.add(f.group); f.st = { walk: 0 }; f.tx = x; f.tz = z; f.sp = 0; Q.actors.push(f); return f; }
  function actorTick(dt) { for (let i = Q.actors.length - 1; i >= 0; i--) { const f = Q.actors[i], g = f.group; if (f.gone) { G().scene.remove(g); g.traverse(function (c) { if (c.material) c.material.dispose(); }); Q.actors.splice(i, 1); continue; } const dx = f.tx - g.position.x, dz = f.tz - g.position.z, d = hyp(dx, dz); f.st.walk = d > 0.3 && f.sp > 0 ? 1 : 0; if (d > 0.2 && f.sp > 0) { const s = Math.min(d, f.sp * dt); g.position.x += dx / d * s; g.position.z += dz / d * s; g.rotation.y = Math.atan2(dx, dz); } const fl = f.floorY; g.position.y = fl !== undefined ? fl : gy(g.position.x, g.position.z); f.baseY = g.position.y; animFig(f, dt, f.st); } }
  function clearActors() { Q.actors.forEach(function (f) { f.gone = true; }); }

  /* ================= SINEMATIK ================= */
  const P0 = function () { return PP(); };
  const camP = function (dx, dy, dz, ly) { return function () { const p = P0(); return [p.x + dx, p.y + dy, p.z + dz]; }; };
  const lookP = function (ly) { return function () { const p = P0(); return [p.x, p.y + (ly || 1.4), p.z]; }; };
  function walkPath(pts, speed, onDone, tick) { const P = C().Player; let i = 0; const f = function (dt) { if (!Cine.on && !Q.walkForce) return true; const t = pts[i]; const dx = t[0] - P.pos.x, dz = t[1] - P.pos.z, d = hyp(dx, dz); if (d < 0.6) { i++; if (i >= pts.length) { onDone && onDone(); return true; } return false; } const s = Math.min(d, speed * dt); P.pos.x += dx / d * s; P.pos.z += dz / d * s; P.heading = Math.atan2(dx, dz); P.pos.y = gy(P.pos.x, P.pos.z); P.model.position.copy(P.pos); P.model.rotation.y = P.heading; P.vy = 0; P.state = 'Jalan'; if (tick) tick(dt, i); return false; }; S.SK.fx(f); }
  function startCapture() {
    if (Q.act) return; Q.act = 'cap'; phase(2); const P = C().Player, g = I.gate, K = I.K; P.locked = true; clearActors(); C().Stats.iframe = 60;
    const gx = g.out + 4, gz = g.z, ring = [];
    const p0 = P.pos; P.pos.x = gx; P.pos.z = gz; P.pos.y = gy(gx, gz); P.heading = Math.PI / 2 * -1 + Math.PI; P.model.position.copy(P.pos);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, f = actor('guard', gx + Math.cos(a) * 34, gz + Math.sin(a) * 34, { s: 1.25 }); f.ia = a; f.sp = 11; ring.push(f); f.tx = gx + Math.cos(a) * 4.2; f.tz = gz + Math.sin(a) * 4.2; }
    const shots = [{ d: 3.5, a: [gx + 14, P.pos.y + 9, gz + 14], b: [gx + 8, P.pos.y + 5, gz + 9], la: [gx, P.pos.y + 1, gz], fov: 58 }, { d: 3.5, a: function () { return [gx + 6, P.pos.y + 2.4, gz - 6]; }, la: function () { return [gx, P.pos.y + 1.6, gz]; }, fov: 62 }, { d: 4.5, a: camP(9, 4, 9), b: camP(-5, 3, 11), la: lookP(2), fov: 56 },
      { d: 5, a: camP(-12, 5, -3), b: camP(-12, 5, 8), la: lookP(2), fov: 55 }, { d: 5, a: camP(-10, 6, 12), b: camP(10, 5, 12), la: lookP(2), fov: 55 }, { d: 5.5, a: camP(-8, 4, 9), b: camP(-6, 3, -9), la: lookP(2), fov: 56 }];
    const total = 23.5, ev = [{ t: 0.4, fn: function () { say('PRAJURIT', 'Masih ada yang lolos?! Panggil semua pasukan!', 2.6); } }, { t: 2.6, fn: function () { say('', '(Ratusan langkah berat menggema di balik tembok...)', 2.4); S.shake(0.2, 1.2); } }, { t: 4.2, fn: function () { say('KAPTEN GOLEM', 'Tangkap penyusup itu! Bawa ke penjara!', 2.8); ring.forEach(function (f) { f.tx = gx + Math.cos(f.ia) * 2.4; f.tz = gz + Math.sin(f.ia) * 2.4; }); } },
      { t: 6.4, fn: function () { say('', 'Kau dikepung... dan ditangkap.', 2.4); P.model.rotation.x = 0.35; I.doors.gate.set(true); S.snd('rumble'); } },
      { t: 8.2, fn: function () { P.model.rotation.x = 0; const path = [[g.out - 2, g.z], [g.inn, g.z], [K.x + 22, K.z], [K.x + 6, K.z - 10], [K.x, K.z - 20], [K.x, K.z - 36], [K.x, K.z - 52], [K.x - 14, K.z - 62], [K.x - 14, K.z - 76], [K.x - 4, K.z - 83], [I.cell.x, I.cell.z + 0.2]];
          const hand = ring.slice(0, 2), esc = ring.slice(2); let it = 0; I.doors.cell.set(true); walkPath(path, 13, function () { I.doors.cell.set(false); S.snd('boom'); say('PRAJURIT', '*GRRANG*', 1.6); }, function (dt) { hand.forEach(function (f, k) { f.floorY = undefined; f.tx = P.pos.x + (k ? 2.2 : -2.2); f.tz = P.pos.z + 0.6; f.sp = 14; }); esc.forEach(function (f, k) { f.tx = P.pos.x - Math.sin(P.heading) * (3 + k * 1.6); f.tz = P.pos.z - Math.cos(P.heading) * (3 + k * 1.6); f.sp = 14; }); }); } },
      { t: 25, fn: function () { S.fade && S.fade(true); } }];
    // shot waktu penjara/lorong menyesuaikan (kamera mengikuti pemain)
    Cine.play(shots, ev, function () { endCapture(); });
  }
  function endCapture() {
    const P = C().Player; S.fade && S.fade(true); clearActors(); P.model.rotation.x = 0; const c = I.cell; P.pos.set(c.x, I.Y0 + 3, c.z); P.model.position.copy(P.pos); P.heading = Math.PI; P.locked = true; I.doors.cell.set(false); I.doors.cell.k = 0;
    phase(3); Q.act = null; setTimeout(function () { startWake(); }, 1800);
  }
  function startWake() {
    if (Q.act) return; Q.act = 'wake'; const P = C().Player, K = I.K, c = I.cell; S.fade && S.fade(false); P.locked = true; buildKing(); Q.kingState.ks = 'sit'; P.pos.set(c.x, I.Y0 + 3, c.z); P.model.position.copy(P.pos); P.heading = 0; P.model.rotation.y = 0;
    const kz = K.z - 82, g1 = actor('guard', K.x - 6, kz - 4, { s: 1.25 }), g2 = actor('guard', K.x + 6, kz - 4, { s: 1.25 }); g1.floorY = g2.floorY = I.Y0 + 3; const th = I.throne;
    const shots = [{ d: 3.0, a: [c.x + 4, I.Y0 + 5.6, c.z - 3.6], la: [c.x, I.Y0 + 4.2, c.z + 0.5], fov: 55 }, { d: 4.5, a: [c.x - 3, I.Y0 + 6, K.z - 80], b: [c.x + 3, I.Y0 + 6, K.z - 84], la: [c.x, I.Y0 + 4.5, c.z], fov: 55 }, { d: 9, a: camP(7, 4, 9), b: camP(-6, 4, 5), la: lookP(2), fov: 54 }, { d: 4, a: [th.x - 9, th.y + 5, th.z + 14], b: [th.x - 4, th.y + 4, th.z + 10], la: [th.x, th.y + 4, th.z], fov: 50 },
      { d: 6.5, a: [th.x + 6, th.y + 2.5, th.z + 8], b: [th.x + 3, th.y + 3.5, th.z + 6], la: [th.x, th.y + 4.2, th.z], fov: 46 }, { d: 7.5, a: [th.x - 5, th.y + 3, th.z + 8], b: [th.x - 2, th.y + 3, th.z + 6], la: [th.x, th.y + 4.4, th.z], fov: 44 }, { d: 5, a: [th.x, th.y + 14, th.z + 18], b: [th.x, th.y + 9, th.z + 11], la: [th.x, th.y + 3, th.z], fov: 55 }];
    const ev = [{ t: 0.8, fn: function () { P.model.rotation.x = 0; say('PRAJURIT', 'Bangun, penyusup. Raja ingin melihatmu.', 2.6); I.doors.cell.set(true); g1.tx = c.x - 2; g1.tz = c.z + 2.6; g1.sp = 5; } },
      { t: 3.2, fn: function () { walkPath([[K.x, K.z - 82], [K.x, K.z - 66], [K.x, K.z - 58]], 5.8, null, function () { g1.tx = P.pos.x - 2.3; g1.tz = P.pos.z - 0.5; g1.sp = 9; g2.tx = P.pos.x + 2.3; g2.tz = P.pos.z - 0.5; g2.sp = 9; }); } },
      { t: 12.2, fn: function () { Q.kingState.look = 0; say('RAJA GOLEM ES', 'Jadi kau yang menumbangkan penjagaku... Dengan tangan sekecil itu.', 3.4); } },
      { t: 15.6, fn: function () { say('RAJA GOLEM ES', 'Di luar tembokku, Glaciox dan pengikutnya merusak es suci kami. Pasukanku tak mampu menghentikannya.', 4.4); } },
      { t: 20.2, fn: function () { say('RAJA GOLEM ES', 'Hancurkan mereka semua. Lakukan itu, dan buktikan bahwa kau lebih dari seorang penyusup.', 4.4); } },
      { t: 24.8, fn: function () { say('RAJA GOLEM ES', 'Gagal... dan es akan menjadi nisanmu. Pergi.', 3.0); S.snd('rumble'); } }];
    Cine.play(shots, ev, function () { endWake(); });
  }
  function endWake() {
    const P = C().Player, K = I.K; clearActors(); P.locked = false; P.pos.set(K.x, I.Y0 + 3, K.z - 56); P.model.position.copy(P.pos); phase(4); Q.act = null; flag('ice_open', 1); I.doors.gate.set(true); C().Stats.iframe = 2; if (J.CameraRig) J.CameraRig.first = true; C().UI.banner('MISI: Kalahkan Boss Golem Glaciox'); try { S.fade && S.fade(false); } catch (e) { }
  }
  /* kembali -> escort ke colosseum */
  function startToArena() {
    if (Q.act) return; Q.act = 'toarena'; const P = C().Player, K = I.K, a = I.arena; P.locked = true; clearActors(); const g1 = actor('guard', P.pos.x + 3, P.pos.z + 3, { s: 1.25 }), g2 = actor('guard', P.pos.x - 3, P.pos.z + 3, { s: 1.25 });
    const shots = [{ d: 4, a: camP(8, 4, 8), b: camP(4, 3, 10), la: lookP(2), fov: 55 }, { d: 9, a: camP(-9, 5, 6), b: camP(-6, 5, -8), la: lookP(2), fov: 56 }, { d: 6, a: [a.x + 30, I.Y0 + 14, a.z - 12], b: [a.x + 22, I.Y0 + 10, a.z - 6], la: [a.x, I.Y0 + 2, a.z], fov: 60 }];
    const ev = [{ t: 0.3, fn: function () { say('RAJA GOLEM ES', '(suara menggema) Kau kembali, tikus es. Boss itu sudah tumbang... Sekarang, UJIAN KEKUATAN.', 4.4); } }, { t: 4.6, fn: function () { walkPath([[K.x - 16, K.z + 24], [a.x + I.arena.rOut + 4, a.z], [a.x + 8, a.z]], 8, null, function () { [g1, g2].forEach(function (f, k) { f.tx = P.pos.x + 2.5 + k; f.tz = P.pos.z + (k ? 2 : -2); f.sp = 12; }); }); } }, { t: 15.4, fn: function () { say('RAJA GOLEM ES', 'Di colosseum ini, hanya yang kuat yang bertahan.', 3); } }];
    Cine.play(shots, ev, function () { clearActors(); P.locked = false; if (J.CameraRig) J.CameraRig.first = true; Q.act = null; phase(6); Q.wave = 0; });
  }
  /* raja turun ke arena */
  function startKingEntrance() {
    if (Q.act) return; Q.act = 'kingin'; const P = C().Player, a = I.arena, th = I.throne; P.locked = true; C().Stats.iframe = 40; const f = Q.king || (buildKing(), Q.king); const rh = Q.kingState; rh.ks = 'sit';
    const sx = a.x + I.arena.rOut + 3, sz = a.z, m = S.spawnBoss('icekingboss', { x: sx, z: sz }, 'ice23k', { lv: 15 }); Q.kingBoss = m; m.stunT = 999; m.sb.t = 999; m.sb.riseT = 999; m.riseT = 999; m.group.visible = false; S.hideBar(); S.bossM = null; m.label.style.display = 'none';
    const shots = [{ d: 4.5, a: [th.x + 8, th.y + 3, th.z + 12], b: [th.x + 4, th.y + 4.5, th.z + 8], la: [th.x, th.y + 4, th.z], fov: 52 }, { d: 5, a: [a.x - 8, I.Y0 + 3, a.z + 10], b: [a.x - 8, I.Y0 + 4, a.z + 8], la: function () { return [m.pos.x, m.pos.y + 4, m.pos.z]; }, fov: 58 }, { d: 7, a: [a.x - 12, I.Y0 + 2.4, a.z + 4], b: [a.x - 12, I.Y0 + 3.2, a.z - 2], la: function () { return [m.pos.x, m.pos.y + 4.5, m.pos.z]; }, fov: 62 }, { d: 5, a: [a.x + 5, I.Y0 + 3, a.z - 12], b: [a.x + 2, I.Y0 + 7, a.z - 12], la: function () { return [m.pos.x, m.pos.y + 4.5, m.pos.z]; }, fov: 56 }];
    let step = 0; const ev = [{ t: 0.4, fn: function () { rh.ks = 'sit'; say('RAJA GOLEM ES', 'Cukup bermain-main. AKU yang akan menguji dirimu.', 3.2); } }, { t: 2.2, fn: function () { rh.ks = null; rh.walk = 0; } },
      { t: 4.2, fn: function () { f.group.visible = false; m.group.visible = true; m.group.position.set(sx, gy(sx, sz), sz); m.moving = true; S.snd('roar'); VF().flash('#cfeeff', 0.2, 0.4); } }, { t: 20, fn: function () { } }];
    const walkSys = function (dt) { if (!Cine.on) { return true; } if (Cine.t < 4.2 || Cine.t > 10.5) { if (Cine.t > 10.5) m.moving = false; return false; } const tx = a.x + 4, ds = m.pos.x - tx; if (ds > 0.2) { m.pos.x -= Math.min(ds, 6 * dt); m.pos.y = gy(m.pos.x, m.pos.z); m.group.position.copy(m.pos); m.heading = -Math.PI / 2; m.group.rotation.y = m.heading; step += dt; if (step > 0.55) { step = 0; S.shake(0.35, 0.3); VF().ringWave(m.pos.x, m.pos.z, 1, 7, 0x9fe8ff, 0.4); S.snd('boom'); } } else m.moving = false; return false; }; S.SK.fx(walkSys);
    ev.push({ t: 11, fn: function () { m.moving = false; m.heading = -Math.PI / 2; say('ICE GOLEM KING', 'Aku Raja Golem Es. Jangan harap bisa bertahan sampai pagi.', 3.4); S.snd('roar'); S.shake(0.5, 1.0); VF().ringWave(m.pos.x, m.pos.z, 1, 18, 0x9fe8ff, 0.8); } });
    Cine.play(shots, ev, function () { Q.act = null; P.locked = false; C().Stats.iframe = 2; if (J.CameraRig) J.CameraRig.first = true; const k = Q.kingBoss; k.stunT = 0; k.sb.t = 1.8; k.sb.riseT = 0; k.riseT = 0; k.label.style.display = ''; S.bossM = k; S.updBar && S.updBar(k); Q.arenaOn = true; phase(7); Q.king.group.visible = false; if (S.music) S.music('tense'); C().UI.banner('ICE GOLEM KING'); });
  }
  /* raja kalah (tidak mati) */
  Q.kingDown = function (m) {
    if (Q.act === 'down') return; Q.act = 'down'; const P = C().Player; B2.clearAttack(m); m.stunT = 9999; m.sb.t = 9999; m.sb.force = null; m.hp = 1; S.hideBar(); S.bossM = null; Q.patches.forEach(function (q) { q.t = Math.min(q.t, 1.2); }); Q.cold = 0; P.frozenT = 0; P.locked = true; C().Stats.iframe = 60;
    const a = I.arena, s0 = m.group.scale.x, sN = 1.7, y = m.group.position.y; if (S.music) S.music(null); m.moving = false; BZ.reset && 0; if (BZ.golem) { /* tetap */ }
    const shots = [{ d: 4, a: function () { return [m.pos.x + 12, m.pos.y + 6, m.pos.z + 14]; }, b: function () { return [m.pos.x + 9, m.pos.y + 4, m.pos.z + 11]; }, la: function () { return [m.pos.x, m.pos.y + 5, m.pos.z]; }, fov: 54 }, { d: 6, a: function () { return [m.pos.x - 8, m.pos.y + 2.5, m.pos.z + 9]; }, la: function () { return [m.pos.x, m.pos.y + 2, m.pos.z]; }, fov: 50 }, { d: 8, a: function () { return [m.pos.x + 7, m.pos.y + 3, m.pos.z + 8]; }, b: function () { return [m.pos.x + 5, m.pos.y + 2.2, m.pos.z + 6]; }, la: function () { return [m.pos.x, m.pos.y + 2.6, m.pos.z]; }, fov: 46 }, { d: 6, a: function () { return [m.pos.x - 6, m.pos.y + 4, m.pos.z + 12]; }, la: function () { return [m.pos.x, m.pos.y + 3, m.pos.z]; }, fov: 48 }];
    const ev = [{ t: 0.1, fn: function () { say('ICE GOLEM KING', 'Mustahil... tubuhku... membeku dari dalam...', 3); S.snd('roar'); S.shake(0.5, 1.2); VF().flash('#cfeeff', 0.25, 0.6); m.ks = 'stagger'; } },
      { t: 2.9, fn: function () { m.ks = 'kneel'; S.snd('rumble'); S.shake(0.4, 1.0); say('ICE GOLEM KING', '...', 1.4); VF().burst(m.pos.x, m.pos.y + 1, m.pos.z, { n: 22, speed: 5, life: 1.0, s0: 1.0, s1: 0.05, c0: 0xdff6ff, c1: 0x5ab8ff, g: 3 }); } },
      { t: 6.2, fn: function () { m.onCollapse = function () { S.snd('boom'); S.shake(1.1, 1.6); VF().flash('#cfeeff', 0.3, 0.7); VF().ringWave(m.pos.x, m.pos.z, 1, 22, 0x9fe8ff, 1.1); VF().ringWave(m.pos.x, m.pos.z, 0.5, 12, 0xffffff, 0.7); for (let q = 0; q < 6; q++) { const aa = q / 6 * TAU; VF().burst(m.pos.x + Math.cos(aa) * 4, m.pos.y + 1.2, m.pos.z + Math.sin(aa) * 4, { n: 24, speed: 11, life: 1.4, s0: 1.4, s1: 0.06, c0: 0xdff6ff, c1: 0x5ab8ff, g: 9 }); } VF().burst(m.pos.x, m.pos.y + 3, m.pos.z, { n: 80, speed: 15, life: 1.6, s0: 1.6, s1: 0.06, c0: 0xffffff, c1: 0x7ad8ff, g: 6 }); for (let q = 0; q < 14; q++) { const aa = rnd(0, TAU), dd = rnd(2, 9), x = m.pos.x + Math.cos(aa) * dd, z = m.pos.z + Math.sin(aa) * dd, c = new T.Mesh(GEO.cone, new T.MeshLambertMaterial({ color: 0xdff6ff, emissive: 0x2a88c8, flatShading: true })); c.scale.set(0.4, rnd(1, 2.6), 0.4); c.position.set(x, gy(x, z) + 0.6, z); c.rotation.set(rnd(-0.6, 0.6), 0, rnd(-0.6, 0.6)); B2.add(c, 7); } crackAt(m.pos.x, m.pos.z, 12); }; m.ks = 'collapse'; S.snd('roar'); } },
      { t: 5.6, fn: function () { say('', '(Es di sekeliling perlahan mereda... tubuh raksasa itu menyusut.)', 3.4); } },
      { t: 9.0, fn: function () { m.ks = 'rise'; Q.rising = true; } }, { t: 11.6, fn: function () { say('RAJA GOLEM ES', 'Kau kuat, nak... Kau pantas mendapatkan kekuatan sakti ini.', 4.4); } }];
    let t = 0; S.SK.fx(function (dt) { if (!Cine.on || m.dead) return true; t += dt; if (t > 7.2 && t < 9.0) { const e = Math.min(1, (t - 7.2) / 1.8), sc = s0 + (sN - s0) * e; m.group.scale.setScalar(sc); } if (t >= 9.0 && t < 11.5) { const e = Math.min(1, (t - 9) / 2.3); m.group.rotation.x = 1.42 * (1 - e) * (1 - e); m.group.position.y = gy(m.pos.x, m.pos.z) + 0.45 * sN * (1 - e); if (e >= 1) m.ks = null; } return false; });
    Cine.play(shots, ev, function () { gift(m); });
  }
  function gift(m) {
    /* cinematic pemberian Blizzard */
    const P = C().Player; m.group.scale.setScalar(1.7); m.group.rotation.x = 0; m.group.position.y = gy(m.pos.x, m.pos.z); m.ks = null; Cine.play([{ d: 3.5, a: function () { return [m.pos.x + 7, m.pos.y + 3.5, m.pos.z + 9]; }, la: function () { return [m.pos.x, m.pos.y + 3.6, m.pos.z]; }, fov: 46 }, { d: 5.5, a: function () { return [P.pos.x - 6, P.pos.y + 2.4, P.pos.z + 7]; }, b: function () { return [P.pos.x - 4, P.pos.y + 2, P.pos.z + 5]; }, la: function () { return [P.pos.x, P.pos.y + 1.7, P.pos.z]; }, fov: 50 }, { d: 4, a: function () { return [P.pos.x + 5, P.pos.y + 8, P.pos.z + 9]; }, b: function () { return [P.pos.x + 7, P.pos.y + 12, P.pos.z + 13]; }, la: function () { return [P.pos.x, P.pos.y + 2, P.pos.z]; }, fov: 56 }],
      [{ t: 0.4, fn: function () { say('RAJA GOLEM ES', 'Terimalah... BLIZZARD, es yang menolak untuk tunduk.', 3.4); S.snd('rumble'); } },
       { t: 3.4, fn: function () { m.ks = null; const o = new T.Mesh(GEO.oct, gl(0xbfeaff, 0.95)); o.scale.set(0.7, 1.0, 0.7); const s = new T.Vector3(m.pos.x, m.pos.y + 6, m.pos.z); o.position.copy(s); G().scene.add(o); let u = 0; S.SK.fx(function (dt) { u += dt; const e = Math.min(1, u / 2.2), p = PP(); o.position.set(s.x + (p.x - s.x) * e, s.y + (p.y + 1.4 - s.y) * e + Math.sin(e * Math.PI) * 3, s.z + (p.z - s.z) * e); o.rotation.y += dt * 6; if (Math.random() < 0.9) VF().emit({ x: o.position.x, y: o.position.y, z: o.position.z, vx: 0, vy: 0.5, vz: 0, life: 0.5, s0: 0.5, s1: 0.04, c0: 0xdff6ff, c1: 0x5ab8ff, add: true, a0: 0.7 }); if (e >= 1) { G().scene.remove(o); o.material.dispose(); return true; } return false; }); } },
       { t: 5.8, fn: function () { VF().flash('#cfeeff', 0.5, 0.9); S.snd('trans'); S.shake(0.4, 1.0); VF().ringWave(P.pos.x, P.pos.z, 1, 16, 0x9fe8ff, 1.0); VF().burst(P.pos.x, P.pos.y + 1.4, P.pos.z, { n: 80, speed: 14, life: 1.3, s0: 1.5, s1: 0.05, c0: 0xffffff, c1: 0x5ab8ff }); if (!S.st.el.blizzard) S.grantElement('blizzard'); else C().Combat.setElement('blizzard', true); C().UI.banner('ELEMEN BLIZZARD DIPEROLEH'); S.toast && S.toast('Elemen legendaris BLIZZARD kini ada di inventory. Ice biasa tetap tersedia.'); } },
       { t: 8.2, fn: function () { say('RAJA GOLEM ES', 'Gunakan dengan bijak. Kerajaanku berhutang padamu.', 3.4); } }],
      function () { P.locked = false; C().Stats.iframe = 3; S.removeBoss(m); Q.kingBoss = null; Q.arenaOn = false; if (Q.king) { Q.king.group.visible = true; Q.kingState.ks = 'sit'; } phase(9); flag('ice_done', 1); Q.act = null; if (J.CameraRig) J.CameraRig.first = true; setObj(); });
  }
  /* ================= HURT WRAPPER: raja tidak boleh mati ================= */
  const hurt0 = R.Monsters.hurt; R.Monsters.hurt = function (m) {
    if (m && m.bossId === 'icekingboss' && !m.dead && Q.act !== 'down') { const SH = 1e8; m.hp += SH; const r = hurt0.apply(this, arguments); m.hp -= SH; if (m.hp <= 1) { m.hp = 1; Q.kingDown(m); } return r; }
    if (m && m.bossId === 'icekingboss' && Q.act === 'down') return 0; return hurt0.apply(this, arguments);
  };
  const bd0 = S.bossDefeated; S.bossDefeated = function (m, q, o) { if (m.bossId === 'icekingboss') return; return bd0.apply(this, arguments); };
  /* ================= TICK UTAMA ================= */
  Q.reset = function () { Q.guards.forEach(function (m) { if (m && !m.dead) S.removeMon && S.removeMon(m); }); Q.guards = []; };
  let tt = 0, bootD = false, sceneR = 0;
  S.registerSys = null;
  G().register({ name: 'quest23', update: function (dt) {
    if (!I.built || !C().Player) return; tt += dt; Q.cn = (Q.cn || 0) - dt; if (Q.cn <= 0) { Q.cn = 4; if (hyp(PP().x - I.K.x, PP().z - I.K.z) < 260) { Q.clearNature(I.K.x, I.K.z, 106); if (Q.site) Q.clearNature(Q.site.x, Q.site.z, 30); }
      const pv = W2p(); if (pv && hyp(PP().x - pv.x, PP().z - pv.z) < 200) Q.clearNature(pv.x, pv.z, 33); } coldTick(dt); kingTick(dt); actorTick(dt); objTick();
    if (!bootD) { bootD = true; buildKing(); Q.ph = S.st.flags.ice_ph || 0; if (Q.ph >= 4) I.doors.gate.set(true), I.doors.gate.k = 1; if (Q.ph === 9) { Q.kingState.ks = 'sit'; } if (Q.ph === 2 || Q.ph === 3) { Q.ph = 1; } setObj(); if (!Q.site && Q.ph >= 4 && Q.ph < 9) buildSite(); }
    if (Q.act || C().Stats.dead || Cine.on) return; if (tt < 0.5) return; const P = PP(), g = I.gate;
    if (Q.ph === 0) { if (hyp(P.x - g.x, P.z - g.z) < 95 && P.y > -1) { phase(1); C().UI.banner('KERAJAAN GOLEM ES — Gerbang dijaga!'); spawnGuards(); say('PRAJURIT', 'Berhenti! Kerajaan Golem Es tertutup bagi orang asing!', 3.2); } }
    else if (Q.ph === 1) { if (hyp(P.x - g.x, P.z - g.z) < 110 && !Q.guards.length) spawnGuards(); if (Q.guards.length && alive(Q.guards).length === 0 && !Q.capT) { Q.capT = 1.6; } if (Q.capT) { Q.capT -= dt; if (Q.capT <= 0) { Q.capT = 0; startCapture(); } } }
    else if (Q.ph === 4) { if (!Q.site) buildSite(); const s = Q.site; if (s && hyp(P.x - s.x, P.z - s.z) < 90 && !Q.boss) spawnBossSite(); if (Q.boss && Q.boss.dead && alive(Q.followers || []).length === 0) { phase(5); C().UI.banner('BOSS GOLEM TUMBANG — Kembali ke kerajaan'); } if (Q.boss && !Q.boss.dead && hyp(P.x - Q.boss.pos.x, P.z - Q.boss.pos.z) > 160) { /* menjauh jauh: boss reset ke situs */ } }
    else if (Q.ph === 5) { if (hyp(P.x - I.K.x, P.z - I.K.z) < 32) startToArena(); }
    else if (Q.ph === 6) { const a = I.arena; if (hyp(P.x - a.x, P.z - a.z) < a.rIn - 1) { if (Q.wave === 0) { Q.wave = 1; Q.arenaOn = true; spawnWave(1); } else if (Q.fight.length && alive(Q.fight).length === 0 && !Q.wT) { Q.wT = 3; } } if (Q.wT) { Q.wT -= dt; if (Q.wT <= 0) { Q.wT = 0; if (Q.wave >= 3) { Q.fight = []; startKingEntrance(); } else { Q.wave++; spawnWave(Q.wave); } } } if (Q.wave > 0 && hyp(P.x - a.x, P.z - a.z) > a.rOut + 12) { /* kabur: ulang gelombang */ Q.fight.forEach(function (m) { if (!m.dead) S.removeBoss(m); }); Q.fight = []; Q.wave = 0; Q.arenaOn = false; } }
    else if (Q.ph === 7) { const k = Q.kingBoss, a = I.arena; if (!k || k.dead) { phase(6); Q.wave = 3; } else if (hyp(P.x - a.x, P.z - a.z) > a.rOut + 14) { S.removeBoss(k); Q.kingBoss = null; Q.arenaOn = false; phase(6); Q.wave = 3; Q.fight = []; Q.wT = 1; Q.act = null; } }
    /* kembali dari kematian di arena */
    if (Q.ph === 7 && Q.kingBoss && Q.kingBoss.hp > 1 && Q.kingBoss.hp < Q.kingBoss.maxHp * 0.999) Q.kingBoss.hp = Math.min(Q.kingBoss.maxHp, Q.kingBoss.hp + 0);
  } });
  /* dialog raja setelah selesai (interaksi) */
  try { S.addInter({ id: 'ice_king23', label: 'BICARA', x: function () { return I.throne.x; }, z: function () { return I.throne.z + 3; }, r: 6, when: function () { return Q.ph === 9; }, fn: function () { say('RAJA GOLEM ES', 'Blizzard adalah es yang tidak mau tunduk. Seperti dirimu.', 4); } }); } catch (e) { console.warn('ice_king inter', e); }
  Q.startKingEntrance = startKingEntrance; Q.startToArena = startToArena; Q.startCapture = startCapture;
  Q.state = function () { return { ph: Q.ph, act: Q.act, wave: Q.wave, guards: alive(Q.guards).length, followers: alive(Q.followers || []).length, site: Q.site, cold: Q.cold }; };
})(0);
