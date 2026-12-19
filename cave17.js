/* cave17.js - V1.7.0: Amethyst Cave lebih besar & berpendar + CRYSTAL GOLEM (penjaga kunci Zeus). Mekanisme kunci TIDAK diubah. */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, S = J.Story, W2 = J.World2, R = J.rpg;
  if (!S || !W2 || !R || !W2.pos || !W2.pos.keySpot) { console.warn('cave17: prasyarat belum siap'); return; }
  const H = S.H, hyp = Math.hypot, TAU = Math.PI * 2, rnd = H.rnd, mat = H.mat, glow = H.glow, mesh = H.mesh;
  const VF = function () { return J.VFX; }, G = J.Game, C = function () { return S.C; };
  const PP = function () { return C().Player.pos; }, gy = function (x, z) { return G.heightAt(x, z); };
  const PUR = 0xc27aff, PINK = 0xff7ae8, KEY = 'jkm_cg17';
  const CG = J.CrystalGolem = { m: null, dead: false, spawned: false, cd: 1.5, cast: null, st: { shards: 0, spikes: 0 } };
  try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) CG.dead = !!d.dead; } catch (e) { }
  const saveCG = function () { try { localStorage.setItem(KEY, JSON.stringify({ dead: CG.dead })); } catch (e) { } };
  const tele = function (k, x, z, s, rot, life, o) { VF().telegraph(k, x, z, s, rot, life, o); };
  const dmgP = function (n) { if (!C().Stats.dead) S.dmgPlayer ? S.dmgPlayer(Math.max(1, Math.round(n))) : C().Stats.hurt(n); };
  const snd = function (n) { try { S.snd(n); } catch (e) { } };

  /* ---------- model: golem kristal raksasa (faset ungu/merah muda, inti terang) ---------- */
  function buildCG() {
    const g = new T.Group(), mats = [], parts = {};
    const M = function (c, e) { const m = new T.MeshLambertMaterial({ color: c, emissive: e, flatShading: true }); mats.push(m); m.userData.be = 1; return m; };
    const A = M(0x9a4ad8, 0x4a1a88), B = M(0xc27aff, 0x6a2ab8), D = M(0x5a2a8a, 0x2a0a50), P = M(0xff8ae8, 0x9a2a88);
    const body = new T.Group(); g.add(body); parts.body = body;
    parts.legL = new T.Group(); parts.legL.position.set(-0.8, 1.6, 0); body.add(parts.legL); parts.legR = new T.Group(); parts.legR.position.set(0.8, 1.6, 0); body.add(parts.legR);
    [parts.legL, parts.legR].forEach(function (l) { mesh('octa', D, 0.7, 1.1, 0.7, 0, -0.6, 0, l); mesh('octa', A, 0.85, 0.7, 0.85, 0, -1.3, 0.1, l); mesh('cone', B, 0.3, 0.8, 0.3, 0, -1.55, 0.5, l).rotation.x = 1.4; });
    mesh('octa', A, 1.7, 1.9, 1.2, 0, 3.0, 0, body); mesh('octa', D, 1.35, 0.9, 1.0, 0, 1.9, 0, body);
    mesh('octa', B, 0.85, 1.3, 0.55, 0, 3.1, 0.55, body);                                              // pelat dada
    parts.core = mesh('sph', glow(0xffd0ff, 0.95), 0.5, 0.5, 0.5, 0, 3.1, 0.82, body); parts.coreH = mesh('sph', glow(PINK, 0.35), 1.1, 1.1, 1.1, 0, 3.1, 0.82, body);
    parts.head = mesh('octa', B, 0.62, 0.78, 0.62, 0, 4.8, 0.1, body); mesh('octa', P, 0.9, 0.18, 0.5, 0, 5.4, 0.05, body);
    mesh('box', glow(0xffffff, 1), 0.34, 0.08, 0.05, -0.2, 4.85, 0.62, body); mesh('box', glow(0xffffff, 1), 0.34, 0.08, 0.05, 0.2, 4.85, 0.62, body);
    [-1, 1].forEach(function (s) { mesh('octa', B, 0.9, 0.75, 0.9, s * 1.55, 4.1, 0, body); mesh('cone', P, 0.25, 1.1, 0.25, s * 1.7, 4.9, -0.1, body).rotation.z = -s * 0.3; });   // bahu + duri
    parts.armL = new T.Group(); parts.armL.position.set(-1.8, 3.9, 0); body.add(parts.armL); parts.armR = new T.Group(); parts.armR.position.set(1.8, 3.9, 0); body.add(parts.armR);
    [parts.armL, parts.armR].forEach(function (a) { mesh('octa', A, 0.55, 1.25, 0.55, 0, -1.1, 0, a); mesh('octa', B, 0.8, 0.9, 0.8, 0, -2.4, 0.1, a); for (let i = 0; i < 3; i++) mesh('cone', P, 0.14, 0.7, 0.14, (i - 1) * 0.3, -3.1, 0.2, a).rotation.x = Math.PI; });
    for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3; mesh('cone', i % 2 ? B : P, 0.28, 1.2 + (i % 3) * 0.5, 0.28, Math.sin(a) * 1.4, 4 - Math.abs(a) * 0.6, -0.8, body).rotation.set(-0.6, 0, -a * 0.5); }  // duri punggung
    parts.ring = mesh('torus', glow(PUR, 0.5), 2.6, 2.6, 2.6, 0, 3.1, 0, body); parts.ring.rotation.x = Math.PI / 2;
    return { group: g, mats: mats, parts: parts };
  }
  function cgDef() {
    const k = S.lvScale(Math.max(C().Stats.level, 12)) * 0.55 + 0.45, base = R.MONSTER_TYPES.golem;
    return Object.assign({}, base, { id: 'crystal_golem', name: 'CRYSTAL GOLEM', boss: false, cgBoss: true, bossTitle: 'PENJAGA KUNCI ZEUS', build: buildCG, hp: Math.round(5200 * k), dmg: Math.round(34 * (0.85 + Math.max(C().Stats.level, 12) * 0.04)), exp: 1400, gold: [260, 380], loot: [{ id: 'core', chance: 1, min: 2, max: 3 }, { id: 'stone', chance: 1, min: 3, max: 5 }], weak: 'lightning', resist: '', detect: 34, leash: 70, patrol: 2, speed: 2, chaseSpeed: 4.4, range: 5.2, atkCd: 2.2, windup: 0.85, radius: 2.2, hover: 0, labelY: 7.4, respawn: 1e9, def: 0.12, ccRes: 0.7, noTier: true, crystalgolem: 1 });
  }
  function spawnCG() {
    if (CG.spawned || CG.dead || W2.state.key || W2.state.gate) return; CG.spawned = true;
    const k = W2.pos.keySpot, x = k.x + 7, z = k.z + 6, m = R.Monsters.spawn(cgDef(), x, z); m.group.scale.setScalar(1.35); m.radius = 2.7; m.def.labelY = 9.5; m.home = { x: x, z: z }; m.state = 'patrol'; CG.m = m; m.cg = { rage: false };
    if (m.label) { m.label.classList.add('boss-label'); m.label.innerHTML = '<div class="mweak boss-tag">\u2605 PENJAGA KUNCI ZEUS \u2605</div><div class="mname">CRYSTAL GOLEM</div>'; }
  }

  /* ---------- perilaku: serangan dasar (hentakan area) + animasi ---------- */
  const M0 = C().Monsters, strike0 = M0.strike, anim0 = M0.animate, kill0 = M0.kill;
  M0.strike = function (m) {
    if (!m.def.crystalgolem) return strike0.apply(this, arguments);
    const p = PP(), d = hyp(p.x - m.pos.x, p.z - m.pos.z); m.slamT = 0.45; const fx = m.pos.x + Math.sin(m.heading) * 3.2, fz = m.pos.z + Math.cos(m.heading) * 3.2;
    VF().ringWave(fx, fz, 0.5, 7, PUR, 0.4); VF().burst(fx, gy(fx, fz) + 0.5, fz, { n: 22, speed: 8, life: 0.6, s0: 0.8, s1: 0.04, c0: PUR, c1: 0xffffff }); S.shake(0.2, 0.3); snd('boom');
    if (hyp(p.x - fx, p.z - fz) < 7 && p.y < gy(p.x, p.z) + 2.5) dmgP(m.def.dmg);
  };
  M0.animate = function (m, dt) {
    if (!m.def.crystalgolem) return anim0.apply(this, arguments);
    m.phase += dt * (m.moving ? 6 : 1.5); const p = m.parts, s = Math.sin(m.phase), w = m.state === 'windup' || (CG.cast && CG.cast.pose === 'raise'), sl = m.slamT > 0, k = Math.min(1, dt * 12), t = performance.now() / 1000;
    const sw = m.moving ? s * 0.5 : 0; p.legL.rotation.x = sw; p.legR.rotation.x = -sw; p.body.position.y = Math.abs(sw) * 0.2 + Math.sin(t * 1.6) * 0.06;
    const aT = w ? -2.7 : sl ? 0.9 : -sw * 0.5;
    p.armL.rotation.x += (aT - p.armL.rotation.x) * k; p.armR.rotation.x += (aT - p.armR.rotation.x) * k;
    p.core.scale.setScalar(0.5 + 0.12 * Math.sin(t * 4) + (m.cg && m.cg.rage ? 0.25 : 0)); p.coreH.material.opacity = 0.3 + 0.2 * Math.sin(t * 3) + (CG.cast ? 0.3 : 0); p.ring.rotation.z += dt * (m.cg && m.cg.rage ? 3 : 1.2);
  };
  M0.kill = function (m) {
    if (m && m.def && m.def.crystalgolem) { CG.dead = true; saveCG(); CG.cast = null; const x = m.pos.x, z = m.pos.z; for (let i = 0; i < 4; i++) { VF().burst(x + Math.cos(i * 1.6) * 2, gy(x, z) + 2 + i, z + Math.sin(i * 1.6) * 2, { n: 28, speed: 9, life: 1.1, s0: 1.1, s1: 0.04, c0: PINK, c1: 0xffffff }); } VF().ringWave(x, z, 1, 16, PUR, 0.8); VF().flash('#e0b8ff', 0.3, 0.5); S.shake(0.4, 0.6); try { C().UI.toast('Crystal Golem hancur! Jalan ke kunci terbuka.', 'good'); C().UI.banner('CRYSTAL GOLEM DIKALAHKAN'); } catch (e) { } }
    return kill0.apply(this, arguments);
  };

  /* ---------- skill khusus: shards (kipas 7 peluru), spikes (jalur kristal), quake (loncat hentak), prism (4 balok), nova (cincin) ---------- */
  const aimA = function (m) { const p = PP(); return Math.atan2(p.x - m.pos.x, p.z - m.pos.z); };
  const A = {};
  A.shards = function (m) { const a0 = aimA(m), n = m.cg.rage ? 9 : 7; tele('rect', m.pos.x, m.pos.z, 22, a0, 0.9, { width: 2.4 }); m.heading = a0;
    return { dur: 1.6, pose: 'raise', tick: function (t) { if (!this.f && t > 0.9) { this.f = 1; snd('li_flash'); for (let i = 0; i < n; i++) S.shootP({ pos: { x: m.pos.x, z: m.pos.z } }, a0 + (i - (n - 1) / 2) * 0.16, 17, m.def.dmg * 0.55, PUR, 0.55); VF().burst(m.pos.x, m.pos.y + 4, m.pos.z, { n: 18, speed: 8, life: 0.5, s0: 0.7, s1: 0.04, c0: PUR, c1: PINK }); } } }; };
  A.spikes = function (m) { const a0 = aimA(m), pts = []; for (let i = 1; i <= 9; i++) { const x = m.pos.x + Math.sin(a0) * i * 3.2, z = m.pos.z + Math.cos(a0) * i * 3.2; if (gy(x, z) < 1) break; pts.push({ x: x, z: z, t: 0.7 + i * 0.12 }); tele('circle', x, z, 1.7, 0, 0.7 + i * 0.12); } m.heading = a0;
    return { dur: 0.7 + 10 * 0.12 + 0.5, pose: 'raise', tick: function (t) { pts.forEach(function (o) { if (!o.h && t >= o.t) { o.h = 1; const y = gy(o.x, o.z), sp = mesh('cone', glow(PUR, 0.9), 0.7, 3.6, 0.7, o.x, y + 1.8, o.z); G.scene.add(sp); S.B2.add(sp, 0.45); VF().burst(o.x, y + 0.5, o.z, { n: 10, speed: 5, life: 0.4, s0: 0.6, s1: 0.04, c0: PUR, c1: 0xffffff }); snd('boom'); const p = PP(); if (hyp(p.x - o.x, p.z - o.z) < 1.9 && p.y < y + 2.2) dmgP(m.def.dmg * 0.9); } }); } }; };
  A.quake = function (m) { const p = PP(), tx = p.x, tz = p.z; tele('circle', tx, tz, 9, 0, 1.4); let ph = 0;
    return { dur: 2.6, pose: 'raise', tick: function (t, dt) { if (t < 1.4) { m.pos.x += (tx - m.pos.x) * Math.min(1, dt * 2.4); m.pos.z += (tz - m.pos.z) * Math.min(1, dt * 2.4); m.pos.y = gy(m.pos.x, m.pos.z) + Math.sin(Math.min(1, t / 1.4) * Math.PI) * 5; } else if (!ph) { ph = 1; m.pos.y = gy(m.pos.x, m.pos.z); snd('boom'); S.shake(0.5, 0.6); VF().ringWave(tx, tz, 1, 15, PUR, 0.7); VF().burst(tx, gy(tx, tz) + 1, tz, { n: 40, speed: 12, life: 0.8, s0: 1.2, s1: 0.05, c0: PUR, c1: 0xffffff }); const q = PP(); if (hyp(q.x - tx, q.z - tz) < 9 && q.y < gy(q.x, q.z) + 2.5) { dmgP(m.def.dmg * 1.5); if (J.Zeus && J.Zeus.pushPlayer) J.Zeus.pushPlayer(tx, tz, 3.5); } } } }; };
  A.prism = function (m) { const N = 4, ang0 = rnd() * TAU, prs = []; for (let i = 0; i < N; i++) { const o = mesh('octa', glow(PINK, 0.95), 0.5, 1.2, 0.5, 0, 0, 0); G.scene.add(o); prs.push(o); }
    const cl = function () { prs.forEach(function (o) { if (o.parent) o.parent.remove(o); o.material.dispose(); }); };
    return { dur: 4.2, pose: 'raise', cleanup: cl, end: cl, tick: function (t) { prs.forEach(function (o, i) { const a = ang0 + i / N * TAU + t * 0.9, r = 9; o.position.set(m.pos.x + Math.cos(a) * r, gy(m.pos.x, m.pos.z) + 2.5, m.pos.z + Math.sin(a) * r); o.rotation.y += 0.1;
      if (t > 1.2 && t < 3.6) { const p = PP(); if (hyp(p.x - o.position.x, p.z - o.position.z) < 1.6 && !o.hit) { /* balok tipis di tanah menyapu */ } const bx = o.position.x - m.pos.x, bz = o.position.z - m.pos.z, L = hyp(bx, bz); const px = p.x - m.pos.x, pz = p.z - m.pos.z, u = (px * bx + pz * bz) / (L * L), dd = Math.abs(px * bz - pz * bx) / L; if (u > 0 && u < 1.05 && dd < 1.3) { o.hit = (o.hit || 0) + 1; if (o.hit % 14 === 1) dmgP(m.def.dmg * 0.35); } }
      if (Math.random() < 0.5) VF().emit({ x: m.pos.x + (o.position.x - m.pos.x) * Math.random(), y: gy(m.pos.x, m.pos.z) + 1.2, z: m.pos.z + (o.position.z - m.pos.z) * Math.random(), life: 0.3, s0: 0.5, s1: 0.04, c0: PINK, c1: 0xffffff, tex: 'glow' }); }); } }; };
  A.nova = function (m) { const cx = m.pos.x, cz = m.pos.z; tele('circle', cx, cz, 6, 0, 0.9); let w = 0;
    return { dur: 3.0, pose: 'raise', tick: function (t) { [1.0, 1.8].forEach(function (t0, i) { if (t >= t0 && w === i) { w = i + 1; snd('boom'); S.shake(0.4, 0.5); VF().ringWave(cx, cz, 1, 24, PUR, 0.6); const p = PP(), d = hyp(p.x - cx, p.z - cz); /* harus melompat: kena bila menapak tanah */ if (d < 24 && d > 2 && p.y < gy(p.x, p.z) + 0.9) dmgP(m.def.dmg * 1.1); } }); } }; };
  function pick(m) { const f = m.hp / m.maxHp, list = ['shards', 'spikes', 'quake']; if (f < 0.6) list.push('prism', 'spikes'); if (f < 0.3) list.push('nova', 'prism'); let n = list[Math.floor(Math.random() * list.length)]; if (n === CG.last) n = list[Math.floor(Math.random() * list.length)]; CG.last = n; return n; }
  let bar = null;
  function barTick(m, show) {
    if (!bar) { const st = document.createElement('style'); st.textContent = '#cgBar{position:fixed;top:calc(env(safe-area-inset-top,0px) + 30px);left:50%;transform:translateX(-50%);width:min(52vw,420px);z-index:13;display:none;pointer-events:none;font:700 11px/14px system-ui,sans-serif;color:#f1dcff;text-align:center;text-shadow:0 1px 3px #000}#cgBar i{display:block;height:9px;margin-top:2px;border-radius:5px;background:rgba(20,8,40,.7);border:1px solid #c27aff;overflow:hidden}#cgBar b{display:block;height:100%;width:100%;background:linear-gradient(90deg,#8a3ad8,#ff7ae8)}'; document.head.appendChild(st); bar = document.createElement('div'); bar.id = 'cgBar'; bar.innerHTML = '<span>CRYSTAL GOLEM \u00b7 PENJAGA KUNCI ZEUS</span><i><b></b></i>'; document.body.appendChild(bar); }
    bar.style.display = show ? 'block' : 'none'; if (show && m) bar.querySelector('b').style.width = Math.max(0, m.hp / m.maxHp * 100).toFixed(1) + '%';
  }
  function cgTick(dt) {
    const P = PP(), m = CG.m;
    if (!CG.spawned && !CG.dead && hyp(P.x - W2.pos.amethyst.x, P.z - W2.pos.amethyst.z) < 125) spawnCG();
    { const dd = m ? hyp(P.x - m.pos.x, P.z - m.pos.z) : 999; barTick(m, !!m && !m.dead && !CG.dead && dd < 45 && !C().Stats.dead); }
    if (!m || m.dead || CG.dead) { if (CG.cast && CG.cast.a.cleanup) { try { CG.cast.a.cleanup(); } catch (e) { } } CG.cast = null; return; }
    if (!m.cg.rage && m.hp < m.maxHp * 0.3) { m.cg.rage = true; try { C().UI.banner('CRYSTAL GOLEM MENGAMUK'); } catch (e) { } snd('roar'); VF().ringWave(m.pos.x, m.pos.z, 1, 14, PINK, 0.6); m.def.chaseSpeed *= 1.25; }
    const d = hyp(P.x - m.pos.x, P.z - m.pos.z); if (C().Stats.dead) { CG.cast = null; return; }
    if (CG.cast) { const c = CG.cast; m.stunT = Math.max(m.stunT, 0.1); c.t += dt; try { c.a.tick(c.t, dt); } catch (e) { } if (c.t >= c.a.dur) { try { c.a.end && c.a.end(); } catch (e) { } CG.cast = null; CG.cd = m.cg.rage ? 1.6 : 2.6; m.pos.y = gy(m.pos.x, m.pos.z); } return; }
    if (d < 34) { CG.cd -= dt; if (CG.cd <= 0 && m.state !== 'windup') { const n = pick(m); CG.cast = { name: n, a: A[n](m), t: 0 }; snd('roar'); } }
  }
  /* ---------- cahaya amethyst: dua lampu pooled mengikuti gugus kristal terdekat ---------- */
  let lights = [], lt = 0;
  function crystalLights(dt) {
    const P = PP(); if (!lights.length) { for (let i = 0; i < 2; i++) { const l = new T.PointLight(PUR, 0, 38, 2); l.userData.w2 = true; G.scene.add(l); lights.push(l); } }
    const A0 = W2.pos.amethyst, inside = hyp(P.x - A0.x, P.z - A0.z) < 118;
    lt -= dt; if (lt <= 0) { lt = 0.35; const I = W2.interiors && W2.interiors.amethyst; if (I && inside) { const pool = I.walk.filter(function (w) { return hyp(w[0] + A0.x - P.x, w[1] + A0.z - P.z) < 30; }); lights.forEach(function (l, i) { const w = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null; l.userData.tg = w ? { x: w[0] + A0.x, z: w[1] + A0.z } : null; }); } }
    lights.forEach(function (l, i) { const tg = l.userData.tg; if (inside && tg) { l.position.x += (tg.x - l.position.x) * Math.min(1, dt * 2); l.position.z += (tg.z - l.position.z) * Math.min(1, dt * 2); l.position.y = 14 + 3; l.intensity = 1.4 + 0.3 * Math.sin(performance.now() * 0.003 + i * 2); l.color.setHex(i ? PINK : PUR); } else l.intensity = 0; });
  }
  const sys = { name: 'cave17', update: function (dt) { try { cgTick(dt); crystalLights(dt); } catch (e) { if (!sys.err) { sys.err = 1; sys.msg = e.message + ' | ' + (e.stack || '').split('\n')[1]; console.warn('cave17', e); } } } };
  J.Game.register(sys);
  CG.A = A;
})();
