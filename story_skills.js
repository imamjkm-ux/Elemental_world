/* story_skills.js - V1.3.0 Skill elemen pemain Shadow / Light / Duality (lengkap dengan mode Entity, Supernova, Divine, Eclipse). */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, S = J.Story;
  if (!S || !S.B2) return;
  const B2 = S.B2, H = S.H, hyp = Math.hypot, TAU = H.TAU, rnd = H.rnd, mesh = H.mesh, glow = H.glow;
  const SK = S.SK = { cd: {}, mode: null, modeT: 0, modeMax: 0, charges: 0, chargeT: 0, shield: 0, shieldT: 0, form: null, formT: 0, reactCd: 0, objs: [], fxl: [], ally: [] };
  const Cx = function () { return S.C; }, PL = function () { return S.C.Player; }, VF = function () { return J.VFX; }, GM = function () { return J.Game; };
  const gy = function (x, z) { return GM().heightAt(x, z); };
  const snd = function (n) { if (S.snd) S.snd(n); };
  const toast = function (t, k) { Cx().UI.toast(t, k || 'good'); };
  const emit = function (x, y, z, o) { VF().emit(Object.assign({ x: x, y: y, z: z, life: 0.6, s0: 0.45, s1: 0.04, tex: 'glow' }, o)); };

  /* ---------- objek & efek sementara milik pemain (terpisah dari boss) ---------- */
  SK.add = function (o, life) { GM().scene.add(o); o.userData.life = life; SK.objs.push(o); return o; };
  SK.kill = function (o) {
    if (o.parent) o.parent.remove(o);
    o.traverse(function (c) { if (c.material) c.material.dispose(); });
    const i = SK.objs.indexOf(o); if (i >= 0) SK.objs.splice(i, 1);
  };
  SK.fx = function (fn) { SK.fxl.push(fn); return fn; };
  const gm = function (kind, color, op, sx, sy, sz, x, y, z, life) { return SK.add(mesh(kind, glow(color, op), sx, sy, sz, x, y, z), life); };

  /* ---------- target ---------- */
  const isBoss = function (m) { return !!(m.def.sb || m.def.boss); };
  function mons() { const A = Cx().Arena; return Cx().Monsters.list.filter(function (m) { return !m.dead && !m.released && !(A.active && !m.arenaEnemy) && !(m.riseT > 0); }); }
  function near(x, z, r) { return mons().filter(function (m) { return hyp(m.pos.x - x, m.pos.z - z) < r + (m.radius || 0.6); }); }
  function nearest(x, z, r) { let b = null, bd = r || 1e9; mons().forEach(function (m) { const d = hyp(m.pos.x - x, m.pos.z - z); if (d < bd) { bd = d; b = m; } }); return b; }
  function prio(x, z, r) { const b = mons().filter(function (m) { return isBoss(m) && hyp(m.pos.x - x, m.pos.z - z) < r; })[0]; return b || nearest(x, z, r); }
  function aimDir() { const a = Cx().Combat.aim(); return { x: a.dir.x, z: a.dir.z, t: a.target }; }

  /* ---------- damage + reaksi Light/Shadow ---------- */
  function hit(m, mul, el, sk, src, fixed) {
    if (m.dead) return 0; const Co = Cx().Combat;
    const d = fixed != null ? { amount: fixed, crit: false, fixed: true } : Co.dmg(mul);
    const duo = Co.element === 'duality' || SK.mode === 'daynight';
    if (duo && !fixed) {
      if (el === 'light' && m.shT > 0) { d.amount = Math.round(d.amount * 1.45); react(m, 'PURIFIKASI', 0xffe08a); }
      else if (el === 'shadow' && m.liT > 0) { d.amount = Math.round(d.amount * 1.3); react(m, 'GERHANA', 0xb06aff); if (sk) sk = Object.assign({}, sk, { slow: { t: 2, f: 0.5 } }); else sk = { slow: { t: 2, f: 0.5 } }; }
    }
    if (el === 'shadow') m.shT = 4; if (el === 'light') m.liT = 4;
    Cx().Monsters.hurt(m, d, el, sk, src && src.x != null ? src : PL().pos);
    return d.amount;
  }
  function react(m, name, color) {
    if (SK.reactCd > 0) return; SK.reactCd = 1.0;
    for (const k in SK.cd) SK.cd[k] = Math.max(0, SK.cd[k] * 0.7 - 0.5);     // reset sebagian cooldown
    VF().ringWave(m.pos.x, m.pos.z, 0.5, 4, color, 0.5); VF().burst(m.pos.x, m.pos.y + 1.4, m.pos.z, { n: 20, speed: 8, life: 0.6, s0: 1, s1: 0.05, c0: color, c1: 0xffffff });
    Cx().UI.toast('REAKSI ' + name + '! Cooldown berkurang', 'good'); snd(name === 'PURIFIKASI' ? 'li_flash' : 'sh_clone');
  }

  /* ---------- proyektil pemain ---------- */
  SK.projs = [];
  function proj(o) {   // {x,z,y,dx,dz,v,life,r,color,size,dmg(mul),el,sk,pierce,onHit,homing,fixed,trail}
    const m = new T.Mesh(H.geo(o.shape || 'sph'), glow(o.color, 0.95)); m.scale.set(o.sx || o.size || 0.4, o.sy || o.size || 0.4, o.sz || o.size || 0.4); m.position.set(o.x, o.y, o.z);
    if (o.shape === 'cone' || o.shape === 'cyl') m.rotation.set(Math.PI / 2, Math.atan2(o.dx, o.dz), 0), m.rotation.order = 'YXZ', m.rotation.set(Math.PI / 2, Math.atan2(o.dx, o.dz), 0);
    GM().scene.add(m); o.m = m; o.t = 0; o.hitSet = new Set(); SK.projs.push(o); return o;
  }
  function projTick(dt) {
    for (let i = SK.projs.length - 1; i >= 0; i--) {
      const p = SK.projs[i]; p.t += dt; let done = p.t >= p.life;
      if (p.homing) { const tg = p.tg && !p.tg.dead ? p.tg : (p.tg = nearest(p.x, p.z, 30)); if (tg) { const a = Math.atan2(tg.pos.x - p.x, tg.pos.z - p.z), cur = Math.atan2(p.dx, p.dz), d = Math.atan2(Math.sin(a - cur), Math.cos(a - cur)), n = cur + d * Math.min(1, dt * 6); p.dx = Math.sin(n); p.dz = Math.cos(n); } }
      p.x += p.dx * p.v * dt; p.z += p.dz * p.v * dt; p.m.position.set(p.x, p.y, p.z);
      if (p.m.rotation && p.shape === 'cone') p.m.rotation.y = Math.atan2(p.dx, p.dz);
      if (p.trail && Math.random() < 0.8) emit(p.x, p.y, p.z, { c0: p.color, c1: p.color2 || 0xffffff, s0: 0.4, life: 0.35 });
      if (gy(p.x, p.z) > p.y + 1.5 + 4 && !p.fly) done = true;
      for (const m of mons()) {
        if (p.hitSet.has(m)) continue; if (hyp(m.pos.x - p.x, m.pos.z - p.z) > (p.r || 1.3) + (m.radius || 0.6)) continue;
        p.hitSet.add(m); hit(m, p.mul, p.el, p.sk, { x: p.x - p.dx, z: p.z - p.dz }, p.fixed);
        VF().burst(p.x, p.y, p.z, { n: 8, speed: 5, life: 0.4, s0: 0.7, s1: 0.05, c0: p.color, c1: 0xffffff }); if (p.onHit) p.onHit(m, p);
        if (!p.pierce) { done = true; break; }
      }
      if (done) { if (p.onEnd) p.onEnd(p); GM().scene.remove(p.m); p.m.material.dispose(); SK.projs.splice(i, 1); }
    }
  }

  /* ---------- util pemain ---------- */
  function pp() { return PL().pos; }
  function fwd() { const h = PL().heading; return { x: Math.sin(h), z: Math.cos(h) }; }
  function face(d) { PL().heading = Math.atan2(d.x, d.z); if (PL().model) PL().model.rotation.y = PL().heading; PL().attackT = 0.3; }
  function ringAt(x, z, r, c, life) { VF().ringWave(x, z, 0.5, r, c, life || 0.6); }
  /* ---- Ghost manager (V1.4): transparansi/tint karakter diturunkan dari STATE yang aktif, bukan dari flag manual.
     Jika tidak ada efek Bayang aktif, semua material yang pernah kita ubah dikembalikan (juga untuk material hasil clone armor). ---- */
  const GH = { applied: false, sweepT: 0 };
  function ghostWanted() {
    if (SK.form) return { op: 0.14, tint: 0x2a0a5a };
    if (SK.mode === 'entity') return { op: 0.6, tint: 0x5a1aff };
    if (SK.mode === 'dragon') return { op: SK.dragonOp != null ? SK.dragonOp : 0, tint: 0x2a0a5a };
    if (SK.phase && SK.phase.mode === 'step') return { op: 0.35, tint: 0x2a0a5a };
    if (SK.dashGhost > 0) return { op: 0.5, tint: 0x2a0a5a };
    if (SK.mode === 'divine') return { op: 1, tint: 0x6a5a20 };
    return null;
  }
  function isFx(n) { for (let o = n; o; o = o.parent) { if (o.userData && o.userData.fxPart) return true; if (o === PL().model) break; } return false; }
  function eachMat(fn) { const P = PL(); if (!P.model) return; P.model.traverse(function (n) { if (!n.isMesh || !n.material || isFx(n)) return; const ms = Array.isArray(n.material) ? n.material : [n.material]; ms.forEach(fn); }); }
  function ghostRestore() {
    eachMat(function (mt) { const g = mt.userData && mt.userData.gh; if (!g) return; mt.transparent = g.t; mt.opacity = g.o; mt.depthWrite = g.d; if (mt.emissive && g.e != null) mt.emissive.setHex(g.e); mt.needsUpdate = true; delete mt.userData.gh; });
    PL().model && (PL().model.visible = true); GH.applied = false;
  }
  function ghostApply(w) {
    eachMat(function (mt) {
      if (!mt.userData.gh) mt.userData.gh = { t: mt.transparent, o: mt.opacity, d: mt.depthWrite, e: mt.emissive ? mt.emissive.getHex() : null };
      if (w.op < 1) { mt.transparent = true; mt.opacity = mt.userData.gh.o * w.op; mt.depthWrite = false; } else { mt.opacity = mt.userData.gh.o; mt.transparent = mt.userData.gh.t; mt.depthWrite = mt.userData.gh.d; }
      if (mt.emissive && w.tint != null) mt.emissive.setHex(w.tint);
    }); GH.applied = true;
  }
  function ghostSync(dt) {
    const w = ghostWanted(); if (SK.dashGhost > 0) SK.dashGhost -= dt;
    if (w) { ghostApply(w); GH.sweepT = 0; }
    else { GH.sweepT -= dt; if (GH.applied || GH.sweepT <= 0) { ghostRestore(); GH.sweepT = 1.0; } }
  }
  SK.ghostRestore = ghostRestore;
  function setModel() { } function tintModel() { }   // dipertahankan agar pemanggil lama aman; state diurus ghostSync

  /* ====================== SHADOW ====================== */
  function shHand() {
    const d = aimDir(), f = d.t ? d : fwd(), p = pp(); face(f); snd('hand');
    for (let k = 0; k < 3; k++) (function (k) {
      SK.fx((function () { let t = -k * 0.08; return function (dt) { t += dt; if (t < 0) return false; if (t === dt) { } const dist = 2 + t * 28, x = p.x + f.x * dist, z = p.z + f.z * dist; if (t > 0.5) return true; const y = gy(x, z) + 1.2 + k * 0.3; emit(x, y, z, { c0: 0x7a2cff, c1: 0x1a0a2a, s0: 0.9, life: 0.45 }); return false; }; })());
    })(k);
    const hand = new T.Group(); hand.add(mesh('box', glow(0x120a22, 0.95), 0.7, 0.5, 0.9, 0, 0, 0)); for (let i = 0; i < 4; i++) { const fg = mesh('cone', glow(0x7a2cff, 0.9), 0.14, 0.9, 0.14, (i - 1.5) * 0.18, 0.05, 0.9); fg.rotation.x = Math.PI / 2; hand.add(fg); } hand.add(mesh('sph', glow(0x7a2cff, 0.4), 1.1, 1.1, 1.1, 0, 0, 0));
    const pr = { x: p.x + f.x * 1.5, z: p.z + f.z * 1.5, y: p.y + 1.3, dx: f.x, dz: f.z, v: 30, life: 0.7, r: 1.6, color: 0x7a2cff, size: 0.1, mul: 2.6, el: 'shadow', pierce: true, sk: { knock: 5, slow: { t: 3, f: 0.5 } }, trail: true };
    proj(pr); pr.m.add(hand); pr.m.scale.setScalar(1); pr.m.material.visible = false; pr.m.rotation.y = Math.atan2(f.x, f.z);
  }
  function shDevour() {
    const p = pp(), f = fwd(), x = p.x + f.x * 5, z = p.z + f.z * 5; face(f); snd('sh_roar');
    const g = new T.Group(); g.add(mesh('sph', glow(0x050208, 0.98), 1.8, 1.4, 2.2, 0, 1.2, 0)); g.add(mesh('sph', glow(0x7a2cff, 0.35), 2.4, 1.9, 2.8, 0, 1.2, 0));
    const mouth = mesh('cone', glow(0xff4fd8, 0.9), 0.9, 1.3, 0.9, 0, 1.2, 1.9); mouth.rotation.x = Math.PI / 2; g.add(mouth);
    for (let i = -1; i <= 1; i += 2) g.add(mesh('sph', glow(0xff4fd8, 1), 0.22, 0.22, 0.22, i * 0.6, 1.8, 1.7));
    for (let i = 0; i < 6; i++) { const tn = mesh('cone', glow(0x2a0a5a, 0.8), 0.18, 1.6, 0.18, Math.cos(i) * 1.1, 0.6, Math.sin(i) * 1.1); tn.rotation.z = Math.cos(i); g.add(tn); }
    g.position.set(x, gy(x, z), z); SK.add(g, 9); VF().ringWave(x, z, 1, 6, 0x7a2cff, 0.8); VF().burst(x, g.position.y + 1, z, { n: 20, speed: 6, life: 0.8, s0: 1.2, s1: 0.1, c0: 0x7a2cff, c1: 0x000000 });
    let t = 0, bite = 0, tg = null;
    SK.fx(function (dt) {
      t += dt; bite -= dt; if (t > 8.5) { VF().burst(g.position.x, g.position.y + 1, g.position.z, { n: 20, speed: 5, life: 0.7, s0: 1.2, s1: 0.1, c0: 0x2a0a5a, c1: 0x7a2cff }); snd('poof'); SK.kill(g); return true; }
      if (!tg || tg.dead) tg = nearest(g.position.x, g.position.z, 40);
      const sp = 7.5; if (tg) { const dx = tg.pos.x - g.position.x, dz = tg.pos.z - g.position.z, d = hyp(dx, dz) || 1; g.rotation.y = Math.atan2(dx, dz); if (d > 2.4) { g.position.x += dx / d * sp * dt; g.position.z += dz / d * sp * dt; } g.position.y = gy(g.position.x, g.position.z); }
      g.children[0].scale.y = 1.4 + Math.sin(t * 8) * 0.12; mouth.scale.y = 1.3 + Math.sin(t * 14) * 0.5;
      if (bite <= 0 && tg && hyp(tg.pos.x - g.position.x, tg.pos.z - g.position.z) < 3.6) {
        bite = 0.6; snd('sh_claw'); VF().burst(tg.pos.x, tg.pos.y + 1, tg.pos.z, { n: 14, speed: 5, life: 0.5, s0: 0.9, s1: 0.05, c0: 0x7a2cff, c1: 0xff4fd8 });
        if (isBoss(tg)) { hit(tg, 0, 'shadow', { slow: { t: 1, f: 0.7 } }, g.position, Math.round(220 + Cx().Stats.level * 12)); }
        else { hit(tg, 0, 'shadow', null, g.position, tg.maxHp + 99); VF().ringWave(tg.pos.x, tg.pos.z, 0.5, 3, 0x7a2cff, 0.4); }
        tg = null;
      }
      return false;
    });
  }
  function shForm() {
    SK.form = 'shadow'; SK.formT = 5; Cx().Stats.iframe = Math.max(Cx().Stats.iframe, 5); PL().boostT = 5; PL().boostF = 1.55; snd('abyss'); setModel(false, 0.28); tintModel(true, 0x2a0a5a);
    VF().burst(pp().x, pp().y + 1, pp().z, { n: 30, speed: 6, life: 0.8, s0: 1.2, s1: 0.1, c0: 0x1a0a2a, c1: 0x7a2cff }); toast('Shadow Form: tak bisa ditarget 5 detik', 'good');
  }
  function endForm() { setModel(true); tintModel(false); SK.form = null; snd('poof'); VF().burst(pp().x, pp().y + 1, pp().z, { n: 18, speed: 5, life: 0.6, s0: 1, s1: 0.05, c0: 0x7a2cff, c1: 0x000000 }); }
  function shEntity() {
    startMode('entity', 32); snd('abyss'); Cx().UI.banner('SHADOW ENTITY'); B2.env(0x000000, 0x07020f, 20, 170); B2.overlay('radial-gradient(ellipse at center, rgba(10,0,30,0) 40%, rgba(8,0,24,.6) 100%)', 1); VF().flash('#000', 0.5, 0.5); S.shake(0.3, 0.8);
    Cx().Stats.iframe = Math.max(Cx().Stats.iframe, 1.2); setModel(false, 0.55); tintModel(true, 0x5a1aff); SK.entityUlt = false;
  }
  /* mode Entity */
  const NAMES = ['Imam', 'Pikla', 'Yogi'];
  function allyBody(name, color) {
    const g = new T.Group(); const bm = glow(color, 0.92);
    g.add(mesh('cyl', bm, 0.5, 1.2, 0.4, 0, 1.2, 0)); g.add(mesh('sph', glow(0x0a0414, 0.98), 0.42, 0.42, 0.42, 0, 2.1, 0));
    g.add(mesh('sph', glow(0xff4fd8, 1), 0.08, 0.08, 0.08, -0.14, 2.14, 0.34)); g.add(mesh('sph', glow(0xff4fd8, 1), 0.08, 0.08, 0.08, 0.14, 2.14, 0.34));
    const aL = new T.Group(), aR = new T.Group(); aL.position.set(-0.55, 1.7, 0); aR.position.set(0.55, 1.7, 0);
    aL.add(mesh('box', bm, 0.16, 0.9, 0.16, 0, -0.45, 0)); aR.add(mesh('box', bm, 0.16, 0.9, 0.16, 0, -0.45, 0)); g.add(aL, aR);
    const blade = mesh('box', glow(0xb06aff, 0.95), 0.07, 1.4, 0.2, 0, -0.9, 0.4); aR.add(blade);
    g.add(mesh('cone', glow(0x2a0a5a, 0.7), 0.7, 1.3, 0.7, 0, 0.5, 0)); g.userData.aL = aL; g.userData.aR = aR; g.userData.name = name; return g;
  }
  function shTrio() {
    const p = pp(); snd('sh_clone'); SK.allies = SK.allies || [];
    NAMES.forEach(function (nm, i) {
      const a = i / 3 * TAU, x = p.x + Math.cos(a) * 3, z = p.z + Math.sin(a) * 3, g = allyBody(nm, [0x7a2cff, 0x5a1aff, 0x9a4cff][i]); g.position.set(x, gy(x, z), z); SK.add(g, 10.5);
      VF().burst(x, g.position.y + 1, z, { n: 16, speed: 5, life: 0.7, s0: 1, s1: 0.05, c0: 0x7a2cff, c1: 0x000000 });
      let t = 0, atk = i * 0.25, sw = 0, tg = null; const lab = document.createElement('div'); lab.className = 'mlabel'; lab.style.cssText = 'position:fixed;pointer-events:none;z-index:4;color:#d9b8ff;font:bold 11px sans-serif;text-shadow:0 0 6px #7a2cff;transform:translate(-50%,-100%)'; lab.textContent = nm; document.body.appendChild(lab);
      SK.fx(function (dt) {
        t += dt; atk -= dt; sw = Math.max(0, sw - dt * 3); const done = t >= 10;
        if (!tg || tg.dead) tg = nearest(g.position.x, g.position.z, 35); const pl = pp();
        let gx = pl.x, gz = pl.z, stop = 3.2; if (tg) { gx = tg.pos.x; gz = tg.pos.z; stop = 2.0; }
        const dx = gx - g.position.x, dz = gz - g.position.z, d = hyp(dx, dz) || 1; if (d > stop) { g.position.x += dx / d * 9 * dt; g.position.z += dz / d * 9 * dt; } g.rotation.y = Math.atan2(dx, dz); g.position.y = gy(g.position.x, g.position.z) + Math.sin(t * 6 + i) * 0.12;
        g.userData.aR.rotation.x = -1.2 + sw * 2.4; g.userData.aL.rotation.x = Math.sin(t * 8) * 0.3;
        if (tg && atk <= 0 && d < 2.8) { atk = 0.7; sw = 1; snd('sh_claw'); VF().burst(tg.pos.x, tg.pos.y + 1.2, tg.pos.z, { n: 10, speed: 5, life: 0.4, s0: 0.8, s1: 0.05, c0: 0xb06aff, c1: 0xffffff }); hit(tg, 1.9, 'shadow', null, g.position); }
        const v = new T.Vector3(g.position.x, g.position.y + 2.7, g.position.z).project(GM().camera); lab.style.left = ((v.x * 0.5 + 0.5) * innerWidth) + 'px'; lab.style.top = ((-v.y * 0.5 + 0.5) * innerHeight) + 'px'; lab.style.display = v.z < 1 ? 'block' : 'none';
        if (done) { lab.remove(); VF().burst(g.position.x, g.position.y + 1, g.position.z, { n: 16, speed: 5, life: 0.6, s0: 1, s1: 0.05, c0: 0x2a0a5a, c1: 0x7a2cff }); snd('poof'); SK.kill(g); return true; }
        return false;
      }).cleanup = function () { lab.remove(); };
    });
  }
  function shSeal() {
    const p = pp(), R = 12; snd('sh_prison'); VF().flash('#6a1aff', 0.2, 0.3); S.shake(0.25, 0.5);
    const ring = gm('torus', 0x7a2cff, 0.8, R, R, R, p.x, gy(p.x, p.z) + 0.3, p.z, 5.6); ring.rotation.x = Math.PI / 2; ring.scale.z = 0.1;
    const ring2 = gm('torus', 0xff4fd8, 0.5, R * 0.6, R * 0.6, R * 0.6, p.x, gy(p.x, p.z) + 0.35, p.z, 5.6); ring2.rotation.x = Math.PI / 2; ring2.scale.z = 0.1;
    const cx = p.x, cz = p.z; let t = 0; const bound = new Map();
    SK.fx(function (dt) {
      t += dt; ring.rotation.z += dt; ring2.rotation.z -= dt * 1.6; if (Math.random() < 0.8) { const a = rnd(0, TAU), r = rnd(0, R); emit(cx + Math.cos(a) * r, gy(cx, cz) + 0.4, cz + Math.sin(a) * r, { vy: 2, c0: 0x7a2cff, c1: 0x000000, s0: 0.6 }); }
      if (t < 0.3 || t > 5.3) { if (t > 5.3) { bound.forEach(function (v, m) { m.status && m.status.slow && delete m.status.slow; }); return true; } return false; }
      near(cx, cz, R).forEach(function (m) { if (!bound.has(m)) { bound.set(m, 1); hit(m, 1.4, 'shadow', null, { x: cx, z: cz }); VF().burst(m.pos.x, m.pos.y + 1, m.pos.z, { n: 10, speed: 4, life: 0.5, s0: 0.8, s1: 0.05, c0: 0x7a2cff, c1: 0x000000 }); } m.stunT = Math.max(m.stunT, 0.3); if (m.state === 'windup' || m.state === 'cast') { m.state = 'chase'; m.cast = null; } if (m.sb) m.sb.cast = null; });
      return false;
    });
  }
  /* Entity ultimate: naga bayangan + bola raksasa x3 + laser 11 detik */
  function shDragonUlt() {
    SK.entityUlt = true; const p = pp(), x0 = p.x, z0 = p.z; snd('sh_roar'); VF().flash('#000', 0.5, 0.4); S.shake(0.3, 1.0);
    const P = PL(); P.locked = true; let t = 0, phase = 0, balls = 0, bt = 0, laser = null, lt = 0, dragon = null, tg = null, ang = 0;
    const dr = SK.U2.buildDragonFull(); const wL = dr.userData.wings[0], wR = dr.userData.wings[1]; dr.position.set(x0, gy(x0, z0) + 70, z0); SK.add(dr, 30); dragon = dr;
    const cleanup = function () { P.locked = false; P.boostT = 0; if (dragon && dragon.parent) SK.kill(dragon); if (laser && laser.parent) SK.kill(laser); P.vy = 0; };
    const f = SK.fx(function (dt) {
      t += dt; if (dr.userData.anim) dr.userData.anim(t, t > 3.4 && t < 3.9 ? 0.9 : null); if (SK.mode !== 'entity') { cleanup(); return true; }
      // fase 0: terbang ke langit (0-1.6s) & naga turun (1.6-3.6s)
      if (t < 1.6) { P.pos.y += 22 * dt; P.vy = 0; face(fwd()); emit(P.pos.x, P.pos.y - 0.5, P.pos.z, { c0: 0x7a2cff, c1: 0x000000, s0: 1, life: 0.6 }); }
      else { P.vy = 0; }
      if (t >= 1.2 && t < 3.6) { const k = Math.min(1, (t - 1.2) / 2.4), e = 1 - Math.pow(1 - k, 3); dr.position.y = gy(x0, z0) + 70 - (70 - 26) * e + Math.sin(t * 3) * 0.5; dr.rotation.y = Math.sin(t * 2) * 0.1; if (Math.random() < 0.9) emit(dr.position.x + rnd(-8, 8), dr.position.y, dr.position.z + rnd(-3, 3) - 8, { c0: 0x7a2cff, c1: 0x000000, s0: 1.5, life: 0.8, vy: 2 }); wL.rotation.z = Math.sin(t * 6) * 0.3; wR.rotation.z = -Math.sin(t * 6) * 0.3; if (!phase) { phase = 1; snd('abyss'); S.shake(0.35, 1.6); } }
      if (t >= 3.6) { wL.rotation.z = Math.sin(t * 5) * 0.2; wR.rotation.z = -Math.sin(t * 5) * 0.2; }
      // bola bayangan raksasa x3 (naga menyemburkan) pada 3.6, 4.9, 6.2
      if (balls < 3 && t >= 3.6 + balls * 1.3) {
        balls++; tg = prio(x0, z0, 70) || null; const ox = dr.position.x, oy = dr.position.y, oz = dr.position.z; let tx = tg ? tg.pos.x : x0 + rnd(-10, 10), tz = tg ? tg.pos.z : z0 + 14; if (tg) dr.rotation.y = Math.atan2(tx - ox, tz - oz) * 0.2;
        snd('sh_hole'); const ball = new T.Group(); ball.add(mesh('sph', glow(0x050208, 0.98), 2.6, 2.6, 2.6, 0, 0, 0)); ball.add(mesh('sph', glow(0x9a4cff, 0.5), 3.6, 3.6, 3.6, 0, 0, 0)); ball.add(mesh('torus', glow(0xff4fd8, 0.7), 3.2, 3.2, 3.2, 0, 0, 0)); ball.position.set(ox, oy - 1, oz + 4); SK.add(ball, 5);
        const sx = ball.position.x, sy = ball.position.y, sz = ball.position.z; let bt2 = 0; const mt = tx, mz = tz;
        SK.fx(function (d2) { bt2 += d2; const k = Math.min(1, bt2 / 0.9); ball.position.set(sx + (mt - sx) * k, sy + (gy(mt, mz) + 1.5 - sy) * k * k, sz + (mz - sz) * k); ball.rotation.y += d2 * 6; emit(ball.position.x, ball.position.y, ball.position.z, { c0: 0x7a2cff, c1: 0x000000, s0: 1.2, life: 0.5 });
          if (k >= 1) { SK.kill(ball); VF().ringWave(mt, mz, 1, 11, 0x7a2cff, 0.8); VF().burst(mt, gy(mt, mz) + 1.5, mz, { n: 50, speed: 14, life: 1, s0: 1.5, s1: 0.1, c0: 0xff4fd8, c1: 0x2a0a5a }); snd('meteor_hit'); S.shake(0.4, 0.5); near(mt, mz, 11).forEach(function (m) { if (isBoss(m)) hit(m, 0, 'shadow', null, { x: mt, z: mz }, 700); else hit(m, 0, 'shadow', { knock: 8 }, { x: mt, z: mz }, Math.max(m.maxHp, 400)); }); return true; } return false; });
      }
      // laser bayangan 6 detik (mulai 7.6s)
      if (t >= 7.6 && !laser) {
        lt = 0; snd('li_laser'); S.shake(0.3, 1); laser = new T.Group(); const c = mesh('cyl', glow(0x7a2cff, 0.55), 5.5, 80, 5.5, 0, 0, 0, laser); mesh('cyl', glow(0x000000, 0.95), 3.2, 80, 3.2, 0, 0, 0, laser); mesh('cyl', glow(0xff4fd8, 0.9), 1.1, 80, 1.1, 0, 0, 0, laser); laser.position.set(dr.position.x, dr.position.y, dr.position.z + 4); SK.add(laser, 13); laser.userData.f = 0; B2.overlay('radial-gradient(ellipse at center, rgba(40,0,80,.0) 30%, rgba(20,0,60,.7) 100%)', 1);
      }
      if (laser && t >= 7.6) {
        lt += dt; ang += dt * 0.9; const lt0 = prio(x0, z0, 60), lx = lt0 ? lt0.pos.x + Math.cos(ang * 3) * 2 : x0 + Math.cos(ang) * 10, lz = lt0 ? lt0.pos.z + Math.sin(ang * 3) * 2 : z0 + Math.sin(ang) * 10 + 8; const ox = dr.position.x, oy = dr.position.y, oz = dr.position.z + 4; const dx = lx - ox, dy = gy(lx, lz) - oy, dz = lz - oz, L = Math.sqrt(dx * dx + dy * dy + dz * dz);
        laser.position.set((ox + lx) / 2, (oy + gy(lx, lz)) / 2, (oz + lz) / 2); laser.lookAt(lx, gy(lx, lz), lz); laser.rotateX(Math.PI / 2); laser.scale.set(1, L / 80, 1); laser.children.forEach(function (c, i) { c.scale.x = c.scale.z = [5.5, 3.2, 1.1][i] * (1 + Math.sin(lt * 30 + i) * 0.1); });
        if (Math.random() < 0.9) { VF().burst(lx, gy(lx, lz) + 0.5, lz, { n: 4, speed: 7, life: 0.5, s0: 1, s1: 0.05, c0: 0xff4fd8, c1: 0x000000 }); } for (let q = 0; q < 2; q++) { const u = Math.random(); emit(ox + (lx - ox) * u + rnd(-2, 2), oy + (gy(lx, lz) - oy) * u, oz + (lz - oz) * u + rnd(-2, 2), { c0: 0xb06aff, c1: 0x000000, s0: 1.4, life: 0.55 }); } S.shake(0.08, 0.1);
        // 1000 per detik untuk boss (tick 0.2 s => 200), semua monster biasa tumbang
        SK.lasT = (SK.lasT || 0) - dt; if (SK.lasT <= 0) { SK.lasT = 0.2; near(lx, lz, 14).forEach(function (m) { if (isBoss(m)) hit(m, 0, 'shadow', null, { x: lx, z: lz }, 200); else hit(m, 0, 'shadow', null, { x: lx, z: lz }, m.maxHp + 99); }); }
        if (lt >= 11) { cleanup(); laser = null; snd('hole_end'); SK.fx(function () { return true; }); endModeSoon(1.2); return true; }
      }
      return false;
    }); f.cleanup = cleanup; SK.entityFx = f;
  }
  function endModeSoon(t) { SK.modeT = Math.min(SK.modeT, t); }

  /* ====================== LIGHT ====================== */
  function liSpear() {
    const d = aimDir(), f = d.t ? d : fwd(), p = pp(); face(f); snd('li_spear');
    const pr = proj({ x: p.x + f.x * 1.4, z: p.z + f.z * 1.4, y: p.y + 1.3, dx: f.x, dz: f.z, v: 48, life: 0.7, r: 1.4, color: 0xfff2b0, shape: 'cone', sx: 0.22, sy: 2.2, sz: 0.22, mul: 2.7, el: 'light', pierce: true, trail: true, sk: null,
      onHit: function (m) { m.blindT = Math.max(m.blindT || 0, 2.5); m.status.slow = { t: 2.5, f: 0.8 }; VF().burst(m.pos.x, m.pos.y + 1.8, m.pos.z, { n: 12, speed: 6, life: 0.5, s0: 1, s1: 0.05, c0: 0xffffff, c1: 0xffd35a }); } });
    pr.m.rotation.set(Math.PI / 2, 0, 0); pr.m.rotation.order = 'YXZ'; pr.m.rotation.y = Math.atan2(f.x, f.z); pr.m.rotation.x = Math.PI / 2;
  }
  function liPrism() {
    const p = pp(), f = fwd(), d = aimDir(), dir = d.t ? d : f; if (SK.prism && SK.prism.n >= 3) return; SK.prism = SK.prism || { n: 0, t: 0 }; face(dir);
    // dash menembus musuh sambil meninggalkan jejak yang meledak
    snd('li_flash'); const sx = p.x, sz = p.z; let t = 0, trail = []; const P = PL(); P.locked = true; Cx().Stats.iframe = Math.max(Cx().Stats.iframe, 0.4); const hitS = new Set();
    SK.fx(function (dt) {
      t += dt; const sp = 52; const nx = P.pos.x + dir.x * sp * dt, nz = P.pos.z + dir.z * sp * dt; if (gy(nx, nz) > 1) { P.pos.x = nx; P.pos.z = nz; } if (P.resolveCollisions) P.resolveCollisions(GM());
      trail.push({ x: P.pos.x, z: P.pos.z }); emit(P.pos.x, P.pos.y + 1, P.pos.z, { c0: 0xffe08a, c1: 0xffffff, s0: 1, life: 0.5 }); gm('sph', 0xffe08a, 0.4, 0.9, 0.9, 0.9, P.pos.x, P.pos.y + 1, P.pos.z, 0.3);
      near(P.pos.x, P.pos.z, 2.2).forEach(function (m) { if (!hitS.has(m)) { hitS.add(m); hit(m, 2.2, 'light', { stun: 0.4 }, P.pos); } });
      if (t >= 0.2) { P.locked = false; SK.prism.n++; SK.prism.t = 3; trail.forEach(function (q, i) { if (i % 2) return; setTimeout(function () { VF().burst(q.x, gy(q.x, q.z) + 1, q.z, { n: 6, speed: 4, life: 0.5, s0: 0.9, s1: 0.05, c0: 0xffe08a, c1: 0xffffff }); near(q.x, q.z, 2.4).forEach(function (m) { if (!(m._pe > Cx().Game.time - 0.2)) { m._pe = Cx().Game.time; hit(m, 1.1, 'light', null, q); } }); }, 120 + i * 25); }); ringAt(P.pos.x, P.pos.z, 4, 0xffe08a, 0.5); return true; }
      return false;
    });
    // CD hanya berlaku setelah 3 kali pakai atau 3 detik tanpa dipakai lagi
    if (SK.prism.n + 1 < 3) SK.cd['light::s2'] = 0.4;
  }
  function liShield() {
    SK.shield = 160 + Cx().Stats.level * 22; SK.shieldT = 10; snd('li_charge'); const p = pp(); ringAt(p.x, p.z, 4, 0xffe08a, 0.8);
    if (!SK.shMesh) { SK.shMesh = new T.Mesh(H.geo('sph'), glow(0xffe08a, 0.28)); SK.shMesh.userData.fxPart = true; SK.shMesh.scale.setScalar(1.7); PL().model.add(SK.shMesh); SK.shMesh.position.y = 1.2; }
    SK.shMesh.visible = true; PL().boostT = 6; PL().boostF = 1.25; toast('Radiant Shield: menyerap damage, kecepatan naik', 'good');
  }
  function endShield() { SK.shield = 0; SK.shieldT = 0; if (SK.shMesh) SK.shMesh.visible = false; VF().burst(pp().x, pp().y + 1, pp().z, { n: 16, speed: 5, life: 0.5, s0: 0.8, s1: 0.05, c0: 0xffe08a, c1: 0xffffff }); }
  function liSupernova() {
    startMode('supernova', 22); snd('li_nova'); Cx().UI.banner('SUPERNOVA LIGHT'); B2.env(0xfff2c0, 0xffefc8, 130, 520); B2.overlay('radial-gradient(ellipse at center, rgba(255,248,210,0) 40%, rgba(255,236,160,.4) 100%)', 1); VF().flash('#fff6c8', 0.5, 0.5); S.shake(0.3, 0.6);
    const p = pp(); SK.pillars = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = p.x + Math.cos(a) * 14, z = p.z + Math.sin(a) * 14; if (gy(x, z) < 1) continue; const y = gy(x, z); gm('cyl', 0xfff2b0, 0.4, 1.4, 26, 1.4, x, y + 13, z, 22); gm('cyl', 0xffffff, 0.7, 0.5, 26, 0.5, x, y + 13, z, 22); SK.pillars.push({ x: x, z: z }); }
    let pt = 0; SK.fx(function (dt) { pt += dt; if (SK.mode !== 'supernova') return true; SK.pillars.forEach(function (q) { if (pt % 1.2 < dt) { VF().ringWave(q.x, q.z, 0.5, 3.5, 0xffe08a, 0.5); near(q.x, q.z, 5).forEach(function (m) { hit(m, 1.1, 'light', { knock: 2 }, q); }); } emit(q.x, gy(q.x, q.z) + rnd(0, 8), q.z, { c0: 0xffe08a, c1: 0xffffff, vy: 3, life: 0.8 }); }); return false; });
  }
  function liBeamBasic() {
    if ((SK.cd.basic || 0) > 0) return true; SK.cd.basic = 0.32; const d = aimDir(), f = d.t ? d : fwd(), p = pp(); face(f);
    for (let i = 0; i < 3; i++) setTimeout(function () { if (SK.mode !== 'supernova' && SK.mode !== 'divine') return; const p2 = pp(), t2 = nearest(p2.x, p2.z, 30), g = t2 ? { x: t2.pos.x - p2.x, z: t2.pos.z - p2.z } : fwd(), l = hyp(g.x, g.z) || 1; snd('li_laser'); proj({ x: p2.x + g.x / l * 1.4, z: p2.z + g.z / l * 1.4, y: p2.y + 1.5, dx: g.x / l, dz: g.z / l, v: 60, life: 0.45, r: 1.1, color: 0xfff2b0, shape: 'box', sx: 0.25, sy: 0.25, sz: 3, mul: 1.2, el: 'light', pierce: true, trail: true, homing: true }).m.rotation.y = Math.atan2(g.x, g.z); }, i * 100);
    return true;
  }
  /* DIVINE LIGHT */
  function liDivine() {
    startMode('divine', 36); snd('li_boom'); Cx().UI.banner('DIVINE LIGHT'); VF().flash('#fff6c8', 0.5, 0.6); S.shake(0.3, 0.8); SK.divine = { wings: new T.Group(), halo: null, h: 0 }; SK.divine.wings.userData.fxPart = true;
    const P = PL(), w = SK.divine.wings; for (const s of [-1, 1]) { const wing = new T.Group(); for (let i = 0; i < 6; i++) { const f = mesh('box', glow(i % 2 ? 0xffffff : 0xffe08a, 0.85), 0.2, 1.8 - i * 0.18, 0.04, 0, 0, 0); f.position.set(s * (0.4 + i * 0.32), 0.9 - i * 0.18, 0); f.rotation.z = -s * (0.5 + i * 0.12); wing.add(f); } wing.userData.s = s; w.add(wing); }
    w.position.set(0, 1.5, -0.4); P.model.add(w); const halo = mesh('torus', glow(0xffe08a, 0.95), 0.5, 0.5, 0.5, 0, 2.55, 0); halo.rotation.x = Math.PI / 2; halo.scale.z = 0.12; P.model.add(halo); const halo2 = mesh('torus', glow(0xffffff, 0.8), 0.38, 0.38, 0.38, 0, 2.55, 0); halo2.rotation.x = Math.PI / 2; halo2.scale.z = 0.1; P.model.add(halo2); halo.userData.fxPart = halo2.userData.fxPart = true; SK.divine.halo = [halo, halo2];
    SK.divine.h = 3; tintModel(true, 0x6a5a20); B2.env(0xfff2c0, 0xffefc8, 120, 520); P.boostT = 36; P.boostF = 1.8; SK.divineDark = false;
  }
  function endDivine() { const D = SK.divine; if (D) { PL().model.remove(D.wings); D.halo.forEach(function (h) { PL().model.remove(h); h.material.dispose(); }); D.wings.traverse(function (c) { if (c.material) c.material.dispose(); }); } SK.divine = null; tintModel(false); PL().boostT = 0; PL().boostF = 1; B2.envRestore(); }
  function dvRings() {
    SK.volley = { t: 10, tick: 0 }; snd('li_charge'); toast('Tiga cincin cahaya menembak selama 10 detik', 'good');
    const P = PL(), rings = []; for (let i = 0; i < 3; i++) { const r = new T.Mesh(H.geo('torus'), glow(i % 2 ? 0xffffff : 0xffe08a, 0.9)); r.userData.fxPart = true; r.scale.set(0.9, 0.9, 0.12); P.model.add(r); r.position.set((i - 1) * 1.5, 3.1 + (i === 1 ? 0.5 : 0), -1.3); r.rotation.x = 0; rings.push(r); }
    SK.volley.rings = rings; SK.divine.h = 7;
  }
  function dvVolleyTick(dt) {
    const V = SK.volley; if (!V) return; V.t -= dt; V.tick -= dt; V.rings.forEach(function (r, i) { r.rotation.z += dt * (3 + i); });
    if (V.tick <= 0) { V.tick = 0.16; const p = pp(), tg = nearest(p.x, p.z, 45), f = fwd(); V.rings.forEach(function (r, i) { const wp = new T.Vector3(); r.getWorldPosition(wp); const dx = tg ? tg.pos.x - wp.x : f.x, dz = tg ? tg.pos.z - wp.z : f.z, l = hyp(dx, dz) || 1; if (i === (V.n = ((V.n || 0) + 1) % 3)) { snd('li_spear'); proj({ x: wp.x, z: wp.z, y: wp.y, dx: dx / l, dz: dz / l, v: 55, life: 0.9, r: 1.2, color: 0xfff2b0, size: 0.35, mul: 1.5, el: 'light', trail: true, homing: true, fly: true }); } }); }
    if (V.t <= 0) { V.rings.forEach(function (r) { PL().model.remove(r); r.material.dispose(); }); SK.volley = null; }
  }
  function dvVortex() {
    const P = PL(), p = P.pos, f = fwd(), d = aimDir(), dir = d.t ? d : f; face(dir); snd('li_laser_charge'); S.shake(0.15, 0.8);
    const cx = p.x + dir.x * 1.5, cz = p.z + dir.z * 1.5, cy = p.y + 1.6; const vx = gm('torus', 0xffe08a, 0.9, 1.0, 1.0, 1.0, cx, cy, cz, 1.6), vx2 = gm('torus', 0xffffff, 0.8, 0.6, 0.6, 0.6, cx, cy, cz, 1.6); let t = 0, fired = false;
    SK.fx(function (dt) {
      t += dt; const q = pp(), df = fwd(); const ox = q.x + dir.x * 1.6, oz = q.z + dir.z * 1.6; vx.position.set(ox, q.y + 1.6, oz); vx2.position.copy(vx.position); vx.rotation.set(Math.PI / 2 * 0 + 0, Math.atan2(dir.x, dir.z), t * 10); vx2.rotation.copy(vx.rotation); vx2.rotation.z = -t * 14; const sc = 1 + Math.min(t, 1) * 1.2; vx.scale.setScalar(sc); vx2.scale.setScalar(sc * 0.65);
      for (let i = 0; i < 2; i++) { const a = rnd(0, TAU); emit(ox + Math.cos(a) * 2.5, q.y + 1.6 + Math.sin(a) * 2.5, oz, { c0: 0xffe08a, c1: 0xffffff, s0: 0.5, life: 0.35 }); }
      if (t >= 0.9 && !fired) { fired = true; snd('li_laser'); VF().flash('#fff6c8', 0.25, 0.3); S.shake(0.4, 0.6);
        // sinar panas panjang
        const beam = new T.Group(); mesh('cyl', glow(0xffe08a, 0.8), 1.8, 24, 1.8, 0, 0, 0, beam); mesh('cyl', glow(0xffffff, 0.95), 0.8, 24, 0.8, 0, 0, 0, beam); beam.position.set(ox + dir.x * 24, q.y + 1.6, oz + dir.z * 24); beam.rotation.set(Math.PI / 2, 0, 0); beam.rotation.order = 'YXZ'; beam.rotation.y = Math.atan2(dir.x, dir.z); SK.add(beam, 0.5);
        for (let j = 1; j <= 8; j++) { const bx = ox + dir.x * j * 6, bz = oz + dir.z * j * 6; near(bx, bz, 3.4).forEach(function (m) { if (m._dv !== t) { m._dv = t; hit(m, 4.2, 'light', { stun: 0.5 }, q); } }); }
        // gelombang kejut cahaya raksasa
        VF().ringWave(q.x, q.z, 1, 22, 0xffe08a, 1.0); VF().ringWave(q.x, q.z, 1, 14, 0xffffff, 0.7); near(q.x, q.z, 22).forEach(function (m) { if (m._dv !== t) hit(m, 2.2, 'light', { knock: 8, stun: 0.8 }, q); }); }
      return t >= 1.7;
    });
  }
  function dvUlt() {
    const P = PL(), p = pp(), R = 55; snd('li_nova'); Cx().UI.banner('DIVINE JUDGMENT'); VF().flash('#fff', 0.8, 0.7); S.shake(0.45, 1.2); SK.divine.h = 14; let t = 0, harvested = 0;
    const pil = gm('cyl', 0xfff2b0, 0.5, 8, 80, 8, p.x, p.y + 38, p.z, 3.4), pil2 = gm('cyl', 0xffffff, 0.85, 3, 80, 3, p.x, p.y + 38, p.z, 3.4);
    const sp = []; mons().forEach(function (m) { if (!isBoss(m) && hyp(m.pos.x - p.x, m.pos.z - p.z) < R) sp.push(m); });
    sp.forEach(function (m) { const o = gm('sph', 0xe8f4ff, 0.8, 0.6, 0.9, 0.6, m.pos.x, m.pos.y + 1.5, m.pos.z, 3); o.userData.m = m; o.userData.t = rnd(0, 0.5); });
    near(p.x, p.z, R).forEach(function (m) { if (isBoss(m)) { m.blindT = 30; m.stunT = Math.max(m.stunT, 30); m.freezeT = 30; m.divineT = 30; if (m.sb) { m.sb.cast = null; m.sb.t = 99; } if (J.Skills && J.Skills.shell) J.Skills.shell(m, 30); toast('Boss dibutakan dan dibekukan 30 detik — lalu musnah', 'good'); } });
    SK.fx(function (dt) {
      t += dt; ringAt(p.x, p.z, R * Math.min(1, t / 1.2), 0xffe08a, 0.4);
      SK.objs.forEach(function (o) { const m = o.userData.m; if (!m) return; o.userData.t += dt; if (o.userData.t > 0.6) { const k = Math.min(1, (o.userData.t - 0.6) / 1.2); o.position.x += (p.x - o.position.x) * k * 0.12; o.position.z += (p.z - o.position.z) * k * 0.12; o.position.y += (p.y + 2.5 - o.position.y) * k * 0.12 + dt * 4; if (!m.dead && o.userData.t > 0.9 && !o.userData.k) { o.userData.k = 1; hit(m, 0, 'light', null, p, m.maxHp + 99); harvested++; VF().burst(m.pos.x, m.pos.y + 1.3, m.pos.z, { n: 14, speed: 6, life: 0.7, s0: 1, s1: 0.05, c0: 0xffe08a, c1: 0xffffff }); } } });
      if (t >= 3.4) { Cx().UI.toast('Jiwa dipanen: ' + harvested, 'good'); endModeSoon(1.5); return true; } return false;
    });
    // boss terbekukan mati setelah 30 detik
    near(p.x, p.z, R).forEach(function (m) { if (isBoss(m)) { let bt = 0; SK.fx(function (dt2) { bt += dt2; if (m.dead) return true; if (!(m.freezeT > 0.1) && bt < 29.5) m.freezeT = 30 - bt; m.stunT = Math.max(m.stunT, 0.5); emit(m.pos.x + rnd(-2, 2), m.pos.y + rnd(0.5, 5), m.pos.z + rnd(-2, 2), { c0: 0xffffff, c1: 0xbfe8ff, s0: 0.5, life: 0.6, vy: 2 }); if (bt >= 30) { VF().flash('#fff', 0.5, 0.5); VF().ringWave(m.pos.x, m.pos.z, 1, 12, 0xffe08a, 1); VF().burst(m.pos.x, m.pos.y + 3, m.pos.z, { n: 60, speed: 14, life: 1.2, s0: 1.6, s1: 0.1, c0: 0xffd35a, c1: 0xffffff }); m.riseT = 0; m.blindT = 0; m.freezeT = 0; m.stunT = 0; if (m.sb) m.sb.veil = 0; hit(m, 0, 'light', null, p, m.hp + 99999); return true; } return false; }); } });
    SK.cd['light:divine:ult'] = 120; SK.cd['light::ult2'] = 120;
  }

  /* ====================== DUALITY ====================== */
  function swordMesh(light) {
    const g = new T.Group(); const bl = light ? new T.MeshLambertMaterial({ color: 0xfff6dc, emissive: 0xc8a040, flatShading: true }) : new T.MeshLambertMaterial({ color: 0x1a0a2a, emissive: 0x4a1a9a, flatShading: true });
    const gd = new T.MeshLambertMaterial({ color: light ? 0xd4a73a : 0x3a1a5a, emissive: light ? 0x6a4a10 : 0x1a0a3a, flatShading: true });
    const blade = new T.Mesh(H.geo('box'), bl); blade.scale.set(0.09, 1.25, 0.03); blade.position.y = 0.85; g.add(blade);
    const tip = new T.Mesh(H.geo('cone'), bl); tip.scale.set(0.07, 0.28, 0.03); tip.position.y = 1.62; g.add(tip);
    const edge = new T.Mesh(H.geo('box'), glow(light ? 0xffe08a : 0x9a4cff, 0.55)); edge.scale.set(0.15, 1.3, 0.07); edge.position.y = 0.85; g.add(edge);
    const guard = new T.Mesh(H.geo('box'), gd); guard.scale.set(0.42, 0.07, 0.09); guard.position.y = 0.2; g.add(guard); const hilt = new T.Mesh(H.geo('cyl'), gd); hilt.scale.set(0.04, 0.2, 0.04); hilt.position.y = 0.08; g.add(hilt);
    const pom = new T.Mesh(H.geo('sph'), glow(light ? 0xffffff : 0xb06aff, 0.9)); pom.scale.setScalar(0.07); pom.position.y = -0.04; g.add(pom); g.userData.edge = edge; g.userData.light = light; g.userData.fxPart = true; return g;
  }
  SK.equipSwords = function (on) {
    const P = PL(); if (!P.parts) return;
    if (on && !SK.swords) { const sl = swordMesh(true), ss = swordMesh(false); sl.position.set(0, -0.72, 0.1); sl.rotation.x = Math.PI / 2 + 0.2; ss.position.set(0, -0.72, 0.1); ss.rotation.x = Math.PI / 2 + 0.2; P.parts.armR.add(sl); P.parts.armL.add(ss); SK.swords = { l: sl, s: ss }; }
    if (!on && SK.swords) { P.parts.armR.remove(SK.swords.l); P.parts.armL.remove(SK.swords.s); [SK.swords.l, SK.swords.s].forEach(function (g) { g.traverse(function (c) { if (c.material) c.material.dispose(); }); }); SK.swords = null; }
  };
  function swordTick(dt) {
    const sw = SK.swords; if (!sw) return; const t = performance.now() / 1000;
    sw.l.userData.edge.material.opacity = 0.45 + Math.sin(t * 5) * 0.2; sw.s.userData.edge.material.opacity = 0.45 + Math.cos(t * 4) * 0.2;
    if (Math.random() < 0.35) { const wp = new T.Vector3(); sw.l.getWorldPosition(wp); emit(wp.x + rnd(-0.1, 0.1), wp.y + 0.3 + rnd(0, 0.8), wp.z + rnd(-0.1, 0.1), { c0: 0xffe08a, c1: 0xffffff, s0: 0.2, life: 0.5, vy: 1 }); sw.s.getWorldPosition(wp); emit(wp.x + rnd(-0.1, 0.1), wp.y + 0.3 + rnd(0, 0.8), wp.z + rnd(-0.1, 0.1), { c0: 0x7a2cff, c1: 0x1a0a2a, s0: 0.3, life: 0.6, vy: -0.4 }); }
    const P = PL(); if (P.attackT > 0) { P.parts.armL.rotation.x += ((-1.2 - Math.sin(P.attackT * 16) * 0.5) - P.parts.armL.rotation.x) * Math.min(1, dt * 24); }
  }
  /* Duality Wave: 3 tebasan berbeda (horizontal, diagonal, silang) */
  function dWave() {
    const t0 = SK.chain; const now = performance.now() / 1000;
    if (!SK.waveCh || now > SK.waveT) { SK.waveCh = 0; }
    const n = SK.waveCh, d = aimDir(), f = d.t ? d : fwd(), p = pp(); face(f); SK.waveCh = n + 1; SK.waveT = now + 3;
    const shadowOnly = SK.mode === 'daynight', ang = Math.atan2(f.x, f.z);
    const slash = function (el, offs, tilt, mul, delay) {
      setTimeout(function () {
        const a = ang + offs, c = el === 'light' ? 0xffe08a : 0x9a4cff, c2 = el === 'light' ? 0xffffff : 0x1a0a2a; snd(el === 'light' ? 'li_flash' : 'sh_claw'); const q = pp();
        const pr = proj({ x: q.x + Math.sin(a) * 1.5, z: q.z + Math.cos(a) * 1.5, y: q.y + 1.3, dx: Math.sin(a), dz: Math.cos(a), v: 34, life: 0.55, r: 2.6, color: c, shape: 'box', sx: 3.6, sy: 0.18, sz: 0.4, mul: mul, el: el, pierce: true, trail: true, color2: c2,
          sk: el === 'shadow' ? { slow: { t: 2, f: 0.6 } } : null,
          onHit: function (m) { if (el === 'shadow') { const dx = q.x - m.pos.x, dz = q.z - m.pos.z, l = hyp(dx, dz) || 1; if (!isBoss(m)) { m.pos.x += dx / l * 1.5; m.pos.z += dz / l * 1.5; } } else if (m.shT > 0) { VF().burst(m.pos.x, m.pos.y + 1.4, m.pos.z, { n: 12, speed: 7, life: 0.5, s0: 1, s1: 0.05, c0: 0xffe08a, c1: 0xffffff }); } } });
        pr.m.rotation.order = 'YXZ'; pr.m.rotation.y = a; pr.m.rotation.z = tilt; VF().ringWave(q.x, q.z, 0.5, 2.5, c, 0.3);
      }, delay);
    };
    if (n === 0) { slash(shadowOnly ? 'shadow' : 'shadow', 0, 0, 1.7, 0); slash(shadowOnly ? 'shadow' : 'light', 0, 0, 2.2, 150); }
    else if (n === 1) { slash('shadow', -0.15, 0.7, 1.9, 0); slash(shadowOnly ? 'shadow' : 'light', 0.15, -0.7, 2.4, 130); }
    else { slash('shadow', 0, 0.9, 2.0, 0); slash(shadowOnly ? 'shadow' : 'light', 0, -0.9, 2.6, 90); slash(shadowOnly ? 'shadow' : 'light', 0, 0, 3.0, 220); S.shake(0.15, 0.3); SK.waveCh = 0; }
    return n < 2;    // true => masih ada tebasan lanjutan (cd dipersingkat)
  }
  function dReflect() {
    const p = pp(), f = fwd(), d = aimDir(), dir = d.t ? d : f; const sx = p.x, sz = p.z, tx = p.x + dir.x * 12, tz = p.z + dir.z * 12; snd('li_flash');
    // klon bayangan di tempat lama
    const cl = allyBody('Bayangan', 0x7a2cff); cl.position.set(sx, gy(sx, sz), sz); cl.rotation.y = PL().heading; SK.add(cl, 5); VF().burst(sx, p.y + 1, sz, { n: 20, speed: 6, life: 0.7, s0: 1, s1: 0.05, c0: 0x7a2cff, c1: 0x000000 });
    let ok = gy(tx, tz) > 1; const nx = ok ? tx : p.x + dir.x * 4, nz = ok ? tz : p.z + dir.z * 4;
    // percikan pedang di antara dua posisi
    for (let i = 0; i <= 14; i++) { const k = i / 14; emit(sx + (nx - sx) * k, p.y + 1.2 + Math.sin(k * Math.PI) * 0.8, sz + (nz - sz) * k, { c0: i % 2 ? 0xffe08a : 0xb06aff, c1: 0xffffff, s0: 0.8, life: 0.6 }); }
    PL().pos.x = nx; PL().pos.z = nz; Cx().Stats.iframe = Math.max(Cx().Stats.iframe, 0.5); VF().ringWave(nx, nz, 0.5, 4, 0xffe08a, 0.5); VF().burst(nx, p.y + 1, nz, { n: 20, speed: 7, life: 0.6, s0: 1, s1: 0.05, c0: 0xffe08a, c1: 0xffffff });
    // klon memancing musuh & meledak
    let t = 0, tk = 0; SK.fx(function (dt) { t += dt; tk -= dt; mons().forEach(function (m) { if (!isBoss(m) && hyp(m.pos.x - sx, m.pos.z - sz) < 14) { m.aggroT = 8; } }); cl.position.y = gy(sx, sz) + Math.sin(t * 5) * 0.1; if (t >= 3.2) { snd('li_boom'); ringAt(sx, sz, 6, 0x9a4cff, 0.6); VF().burst(sx, gy(sx, sz) + 1, sz, { n: 30, speed: 9, life: 0.7, s0: 1.2, s1: 0.05, c0: 0x9a4cff, c1: 0xffe08a }); near(sx, sz, 6).forEach(function (m) { hit(m, 2.6, 'shadow', { knock: 4 }, { x: sx, z: sz }); }); SK.kill(cl); return true; } return false; });
    near(nx, nz, 3.5).forEach(function (m) { hit(m, 1.4, 'light', null, { x: nx, z: nz }); });
  }
  function dPhase() {
    if (SK.phase && SK.phase.t > 0) return; const surge = SK.phaseNext === 'surge'; SK.phaseNext = surge ? 'step' : 'surge';
    SK.phase = { mode: surge ? 'surge' : 'step', t: surge ? 7 : 5 };
    if (surge) { snd('li_charge'); toast('Light Surge: damage & crit naik', 'good'); VF().ringWave(pp().x, pp().z, 0.5, 4, 0xffe08a, 0.6); }
    else { snd('abyss'); Cx().Stats.iframe = Math.max(Cx().Stats.iframe, 5); PL().boostT = 5; PL().boostF = 1.5; setModel(false, 0.35); toast('Shadow Step: kebal serangan & lebih cepat', 'good'); VF().burst(pp().x, pp().y + 1, pp().z, { n: 22, speed: 6, life: 0.7, s0: 1, s1: 0.05, c0: 0x7a2cff, c1: 0x000000 }); }
  }
  function phaseEnd() { const ph = SK.phase; if (ph && ph.mode === 'step') setModel(true); SK.phase = null; Cx().Stats.crit = Cx().Stats.crit0 != null ? Cx().Stats.crit0 : Cx().Stats.crit; Cx().Stats.crit0 = null; if (SK.surgeBuff) { Cx().Stats.atkMulSurge = 1; SK.surgeBuff = 0; } }
  /* Eclipse Quality */
  function dEclipse() {
    startMode('daynight', 40); snd('abyss'); Cx().UI.banner('ECLIPSE QUALITY'); VF().flash('#fff', 0.6, 0.6); S.shake(0.35, 1.0);
    B2.env(0x1a1030, 0x241838, 40, 300); B2.overlay('linear-gradient(90deg, rgba(10,0,30,.55) 0%, rgba(10,0,30,.12) 48%, rgba(255,236,170,.14) 52%, rgba(255,230,140,.5) 100%)', 1);
    const p = pp(); const cl = allyBody('Cahaya', 0xffe08a); cl.userData.light = true; cl.children.forEach(function (c) { if (c.material && c.material.color && c.material.color.getHex() === 0x0a0414) c.material.color.setHex(0xfff6dc); }); cl.userData.aR.children[0].material.color.setHex(0xfff6dc);
    const x = p.x + 2.5, z = p.z; cl.position.set(x, gy(x, z), z); SK.add(cl, 41); VF().ringWave(x, z, 1, 10, 0xffe08a, 0.8); VF().burst(x, p.y + 1, z, { n: 40, speed: 9, life: 0.9, s0: 1.3, s1: 0.1, c0: 0xffe08a, c1: 0xffffff }); SK.lightClone = cl;
    // tarikan + ledakan cahaya
    const pm = near(p.x, p.z, 16); pm.forEach(function (m) { if (!isBoss(m)) { const dx = p.x - m.pos.x, dz = p.z - m.pos.z, l = hyp(dx, dz) || 1; m.pos.x += dx / l * Math.min(l - 2, 6); m.pos.z += dz / l * Math.min(l - 2, 6); } }); setTimeout(function () { snd('li_boom'); ringAt(p.x, p.z, 16, 0xffe08a, 0.8); near(p.x, p.z, 16).forEach(function (m) { hit(m, 4.5, 'light', { stun: 1.5, knock: 3 }, p); }); }, 700);
    let at = 0, big = 3, t = 0; SK.fx(function (dt) {
      t += dt; at -= dt; big -= dt; if (SK.mode !== 'daynight' || !cl.parent) { return true; }
      const pl = pp(), tg = nearest(cl.position.x, cl.position.z, 32); let gx = pl.x + 2.5, gz = pl.z, stop = 3;
      if (tg) { gx = tg.pos.x; gz = tg.pos.z; stop = 7; } const dx = gx - cl.position.x, dz = gz - cl.position.z, d = hyp(dx, dz) || 1; if (d > stop) { cl.position.x += dx / d * 11 * dt; cl.position.z += dz / d * 11 * dt; } cl.rotation.y = Math.atan2(dx, dz); cl.position.y = gy(cl.position.x, cl.position.z) + Math.sin(t * 6) * 0.08;
      cl.userData.aR.rotation.x = -1.2 + Math.max(0, at) * 0; if (Math.random() < 0.5) emit(cl.position.x, cl.position.y + 1 + rnd(0, 1.5), cl.position.z, { c0: 0xffe08a, c1: 0xffffff, s0: 0.35, life: 0.5, vy: 1 });
      if (tg && at <= 0) { at = 0.8; snd('li_spear'); const l = hyp(tg.pos.x - cl.position.x, tg.pos.z - cl.position.z) || 1; cl.userData.aR.rotation.x = -2; proj({ x: cl.position.x, z: cl.position.z, y: cl.position.y + 1.7, dx: (tg.pos.x - cl.position.x) / l, dz: (tg.pos.z - cl.position.z) / l, v: 44, life: 0.8, r: 1.2, color: 0xfff2b0, size: 0.4, mul: 1.6, el: 'light', trail: true, homing: true, src: 'clone' }); }
      if (tg && big <= 0) { big = 4; snd('li_nova'); VF().ringWave(tg.pos.x, tg.pos.z, 0.5, 6, 0xffe08a, 0.6); VF().burst(tg.pos.x, tg.pos.y + 1, tg.pos.z, { n: 20, speed: 8, life: 0.7, s0: 1.2, s1: 0.05, c0: 0xffe08a, c1: 0xffffff }); near(tg.pos.x, tg.pos.z, 6).forEach(function (m) { hit(m, 2.8, 'light', null, cl.position); }); }
      return false;
    }).cleanup = function () { if (cl.parent) { VF().burst(cl.position.x, cl.position.y + 1, cl.position.z, { n: 20, speed: 6, life: 0.7, s0: 1, s1: 0.05, c0: 0xffe08a, c1: 0xffffff }); SK.kill(cl); } };
    tintModel(true, 0x30104a);
  }

  /* ====================== mode & dispatch ====================== */
  function startMode(m, dur) { SK.mode = m; SK.modeT = dur; SK.modeMax = dur; }
  function endMode() {
    const m = SK.mode; SK.mode = null; SK.modeT = 0; const Cm = Cx().Combat; if (SK.onModeEnd) { try { SK.onModeEnd(m); } catch (e) { console.warn(e); } }
    if (m === 'entity') { setModel(true); tintModel(false); B2.envRestore(); B2.overlay(null); PL().locked = false; if (SK.entityFx) { SK.entityFx.cleanup && SK.entityFx.cleanup(); SK.fxl.splice(SK.fxl.indexOf(SK.entityFx), 1); SK.entityFx = null; } VF().burst(pp().x, pp().y + 1, pp().z, { n: 30, speed: 7, life: 0.8, s0: 1.2, s1: 0.1, c0: 0x7a2cff, c1: 0x000000 }); SK.cd['shadow::ult'] = Math.max(SK.cd['shadow::ult'] || 0, 37); }
    if (m === 'supernova') { B2.envRestore(); B2.overlay(null); SK.cd['light::ult'] = Math.max(SK.cd['light::ult'] || 0, 45); }
    if (m === 'divine') { endDivine(); B2.overlay(null); if (SK.volley) { SK.volley.t = 0; dvVolleyTick(0.01); } PL().locked = false; }
    if (m === 'daynight') { B2.envRestore(); B2.overlay(null); tintModel(false); SK.cd['duality::ult'] = Math.max(SK.cd['duality::ult'] || 0, 85); }
    if (m) { toast('Mode ' + m + ' berakhir', 'warn'); snd('trans'); }
  }
  SK.endAll = function () { if (SK.mode) endMode(); if (SK.form) endForm(); if (SK.shield) endShield(); if (SK.phase) phaseEnd(); SK.fxl.forEach(function (f) { try { f.cleanup && f.cleanup(); } catch (e) { } }); SK.fxl.length = 0; SK.objs.slice().forEach(SK.kill); SK.projs.forEach(function (p) { GM().scene.remove(p.m); }); SK.projs.length = 0; SK.volley = null; };

  const DEFS = {
    shadow: {
      '': { s1: { n: 'Shadow Hand', cd: 5, mp: 10, fn: shHand }, s2: { n: 'Devourer', cd: 15, mp: 20, fn: shDevour }, s3: { n: 'Shadow Form', cd: 10, mp: 12, fn: shForm }, ult: { n: 'Shadow Entity', cd: 3, mp: 35, fn: shEntity } },
      entity: { s1: { n: '3 Bayangan', cd: 20, mp: 0, fn: shTrio }, s2: { n: 'Segel Gelap', cd: 10, mp: 0, fn: shSeal }, s3: null, ult: { n: 'Shadow Dragon', cd: 999, mp: 0, fn: function () { if (SK.entityUlt) { toast('Ultimate Entity sudah dipakai', 'warn'); return false; } shDragonUlt(); } } }
    },
    light: {
      '': { s1: { n: 'Light Spear', cd: 4, mp: 10, fn: liSpear }, s2: { n: 'Prism Dash', cd: 7, mp: 12, fn: liPrism }, s3: { n: 'Radiant Shield', cd: 14, mp: 14, fn: liShield }, ult: { n: 'Supernova', cd: 3, mp: 35, fn: liSupernova }, ult2: { n: 'Divine Light', cd: 120, mp: 50, fn: liDivine } },
      supernova: { s1: { n: 'Light Spear', cd: 4, mp: 0, fn: liSpear }, s2: { n: 'Prism Dash', cd: 7, mp: 0, fn: liPrism }, s3: { n: 'Radiant Shield', cd: 14, mp: 0, fn: liShield }, ult: null, ult2: null },
      divine: { s1: { n: 'Cincin Cahaya', cd: 16, mp: 0, fn: dvRings }, s2: { n: 'Vortex Suci', cd: 10, mp: 0, fn: dvVortex }, s3: null, ult: { n: 'Divine Judgment', cd: 120, mp: 0, fn: dvUlt }, ult2: null }
    },
    duality: {
      '': { s1: { n: 'Duality Wave', cd: 12, mp: 12, fn: dWave, chain: true }, s2: { n: 'Reflection', cd: 10, mp: 14, fn: dReflect }, s3: { n: 'Phase Balance', cd: 12, mp: 14, fn: dPhase }, ult: { n: 'Eclipse', cd: 3, mp: 45, fn: dEclipse } },
      eclipse: { s1: { n: 'Duality Wave', cd: 8, mp: 0, fn: dWave, chain: true }, s2: { n: 'Reflection', cd: 10, mp: 0, fn: dReflect }, s3: { n: 'Phase Balance', cd: 12, mp: 0, fn: dPhase }, ult: null }
    }
  };
  const ULTCD = { 'shadow::ult': 37, 'light::ult': 45, 'duality::ult': 85 };
  const SLOTS = ['s1', 's2', 's3', 'ult', 'ult2'];
  function curDef(slot) { const el = Cx().Combat.element, D = DEFS[el]; if (!D) return null; const md = D[SK.mode || ''] || D['']; return md[slot] === undefined ? null : md[slot]; }
  SK.has = function (slot) { const D = DEFS[Cx().Combat.element]; if (!D) return false; return !!(D[SK.mode || ''] && D[SK.mode || ''][slot] !== undefined) || !!D[''][slot]; };
  function key(slot) { return Cx().Combat.element + ':' + (SK.mode || '') + ':' + slot; }
  function ckey(slot) { return Cx().Combat.element + ':' + (SK.mode || '') + ':' + slot; }

  SK.cast = function (slot) {
    const el = Cx().Combat.element; if (!DEFS[el]) return false; const Co = Cx().Combat, St = Cx().Stats;
    if (slot === 'basic') { if (SK.mode === 'supernova' || SK.mode === 'divine') return liBeamBasic(); return false; }
    if (SLOTS.indexOf(slot) < 0) return false;
    const df = curDef(slot); if (!df) { if (SK.mode) toast('Tidak tersedia di mode ini', 'warn'); return true; }
    const k = ckey(slot); if (slot === 'ult' && !SK.mode) { /* cd ult dasar */ }
    if ((SK.cd[k] || 0) > 0) { return true; }
    if (St.mp < df.mp) { toast('Mana tidak cukup (butuh ' + df.mp + ', punya ' + Math.floor(St.mp) + ')', 'warn'); Cx().UI.noMana && Cx().UI.noMana(slot); return true; }
    if (SK.mode === 'divine' && SK.divine && slot === 's1' && SK.volley) { return true; }
    SK.lastSlot = slot; SK.lastAt = performance.now() / 1000;
    const r = df.fn(); if (r === false) return true;
    /* V2.1.0: ultimate Cahaya/Bayangan/Duality menguras seluruh mana, tersisa 1 (hanya aktivasi ultimate berbiaya; mode-ult mp:0 tak berubah, tidak ada pengurangan ganda) */
    /* V2.2.0: aturan 'ultimate menguras mana jadi 1' dihapus; semua biaya (termasuk ultimate = 80% MAX MANA) lewat df.mp dari manabal21.js, dipotong tepat sekali di sini */
    St.mp = Math.max(0, St.mp - df.mp); Co.cd = Co.cd || {}; Cx().Player.attackT = 0.3;
    if (df.chain && r === true) SK.cd[k] = 0.35; else SK.cd[k] = ULTCD[k] ? 0 : df.cd; if (df.chain && r !== true) SK.cd[k] = df.cd;
    if (df.chain && r === true) { SK.cdWaveBase = df.cd; }
    // cd ultimate dasar dimulai saat mode berakhir; cegah pemakaian ulang selama mode
    if (ULTCD[k]) SK.cd[k] = 1;
    if (el === 'light' && slot === 'ult2') SK.cd['light::ult'] = Math.max(SK.cd['light::ult'] || 0, 0);
    return true;
  };

  /* ---------- UI tombol ---------- */
  let b3 = null, bU2 = null;
  function mkBtn(id, label, small, cls) { const b = document.createElement('button'); b.id = id; b.type = 'button'; b.className = 'action-btn ' + (cls || ''); b.innerHTML = '<span class="cd"></span><span class="ct"></span><b>' + label + '</b><small>' + small + '</small>'; b.style.display = 'none'; return b; }
  SK.initUI = function () {
    const cc = document.getElementById('combatControls'); if (!cc || b3) return;
    b3 = mkBtn('btnSkill3', '3', 'Skill 3'); bU2 = mkBtn('btnUlt2', 'U2', 'Divine', 'ultimate'); cc.insertBefore(b3, document.getElementById('btnUlt')); cc.insertBefore(bU2, document.getElementById('btnUlt'));
    [[b3, 's3'], [bU2, 'ult2']].forEach(function (pr) { pr[0].addEventListener('pointerdown', function (e) { e.preventDefault(); if (Cx().Stats.dead) return; Cx().Combat.canAct() && SK.cast(pr[1]); }); });
  };
  /* dipanggil dari UI.refresh; true = story menangani tombol */
  SK.ui = function (e, s) {
    const el = Cx().Combat.element, D = DEFS[el]; SK.initUI();
    if (!D) { if (b3) { b3.style.display = 'none'; bU2.style.display = 'none'; } return false; }
    const map = [['s1', e.btnSkill1], ['s2', e.btnSkill2], ['s3', b3], ['ult', e.btnUlt], ['ult2', bU2]];
    map.forEach(function (pr) {
      const slot = pr[0], btn = pr[1]; if (!btn) return; const df = curDef(slot); const base = D[''][slot];
      if (!base) { btn.style.display = 'none'; return; } btn.style.display = '';
      const cdEl = btn.querySelector('.cd'), ct = btn.querySelector('.ct'), sm = btn.querySelector('small');
      if (!df) { btn.style.opacity = '0.3'; cdEl.style.height = '0'; ct.textContent = ''; sm.textContent = '-'; return; }
      const k = ckey(slot), c = SK.cd[k] || 0, mx = (ULTCD[k] && SK.mode) ? 1 : (df.cd || 1);
      sm.textContent = df.n + (df.mp > 0 ? '\n' + df.mp + ' MP' : ''); cdEl.style.height = (c > 0 ? Math.min(100, c / (df.cd < 100 ? df.cd : 120) * 100) : 0).toFixed(0) + '%'; ct.textContent = c > 0.05 ? String(Math.ceil(c)) : '';
      btn.style.opacity = (c <= 0 && s.mp < df.mp) ? '0.55' : '1';
    });
    return true;
  };

  /* ---------- tick ---------- */
  const wu1 = S.worldUpdate; S.worldUpdate = function (dt) {
    wu1(dt); const Co = S.C.Combat, St = S.C.Stats, P = PL();
    for (const k in SK.cd) { if (SK.cd[k] > 0) SK.cd[k] = Math.max(0, SK.cd[k] - dt); }
    SK.reactCd -= dt; const el = Co.element, story = !!DEFS[el];
    // ult dasar: cd dimulai setelah mode selesai; cegah buka tombol saat mode
    if (!SK.mode) { for (const k in ULTCD) { if (SK.cd[k] === 1) SK.cd[k] = 0; } }
    // tick
    projTick(dt); for (let i = SK.fxl.length - 1; i >= 0; i--) { let done = true; try { done = SK.fxl[i](dt); } catch (e) { console.warn('skfx', e); } if (done) SK.fxl.splice(i, 1); }
    for (let i = SK.objs.length - 1; i >= 0; i--) { const o = SK.objs[i]; o.userData.life -= dt; if (o.userData.life <= 0) SK.kill(o); }
    if (SK.form) { SK.formT -= dt; if (SK.formT <= 0) endForm(); }
    if (SK.shield > 0) { SK.shieldT -= dt; if (SK.shMesh) { SK.shMesh.rotation.y += dt * 2; SK.shMesh.material.opacity = 0.18 + SK.shield / 400 * 0.3 + Math.sin(performance.now() / 150) * 0.04; } if (SK.shieldT <= 0 || SK.shield <= 0) endShield(); }
    if (SK.prism && SK.prism.n > 0) { SK.prism.t -= dt; if (SK.prism.n >= 3 || SK.prism.t <= 0) { SK.cd['light::s2'] = Math.max(SK.cd['light::s2'] || 0, 7); SK.prism = null; } }
    if (SK.phase) { SK.phase.t -= dt; if (SK.phase.mode === 'surge') { St.crit = Math.max(St.crit, 0.5); SK.surgeBuff = 1; } if (SK.phase.t <= 0) phaseEnd(); }
    if (SK.mode) { SK.modeT -= dt; if (SK.modeT <= 0 || St.dead || !story) endMode(); else if (SK.mode === 'divine') divineTick(dt); else if (SK.mode === 'entity') { P.boostT = Math.max(P.boostT || 0, 0.2); P.boostF = 1.3; if (Math.random() < 0.5) emit(P.pos.x + rnd(-0.5, 0.5), P.pos.y + rnd(0.2, 2), P.pos.z + rnd(-0.5, 0.5), { c0: 0x7a2cff, c1: 0x000000, s0: 0.6, life: 0.7, vy: 1.5 }); } }
    dvVolleyTick(dt);
    // pedang ganda aktif saat elemen duality (atau mode eclipse)
    SK.equipSwords(el === 'duality');
    swordTick(dt); ghostSync(dt);
    // penanda status shadow/light berkurang
    for (const m of Cx().Monsters.list) { if (m.shT > 0) m.shT -= dt; if (m.liT > 0) m.liT -= dt; if (m.divineT > 0) m.divineT -= dt; }
    if (St.dead && (SK.mode || SK.form || SK.shield)) SK.endAll();
  };
  function divineTick(dt) {
    const P = PL(), D = SK.divine; if (!D) return; const t = performance.now() / 1000;
    D.wings.children.forEach(function (w) { w.rotation.z = w.userData.s * (0.15 + Math.sin(t * 6) * 0.12); w.rotation.y = w.userData.s * 0.3; });
    D.halo[0].rotation.z += dt * 1.5; D.halo[1].rotation.z -= dt * 2;
    // terbang cepat: melayang di ketinggian D.h di atas tanah, lompat = naik, tetap bisa turun dengan menahan
    const gnd = gy(P.pos.x, P.pos.z), tgt = gnd + D.h; P.vy = Math.max(-8, Math.min(14, (tgt - P.pos.y) * 3)); P.grounded = false;
    if (Math.random() < 0.7) emit(P.pos.x + rnd(-0.6, 0.6), P.pos.y + rnd(0.5, 2.4), P.pos.z + rnd(-0.6, 0.6), { c0: 0xffe08a, c1: 0xffffff, s0: 0.45, life: 0.6, vy: -0.5 });
    D.h += ((D.hTarget || D.h) - D.h) * 0; if (D.h > 3) D.h = Math.max(3, D.h - dt * 1.2);
  }

  /* ---------- perisai Radiant menyerap damage ---------- */
  SK.install = function () {
    const St = Cx().Stats; if (St._sk) return; St._sk = true; const h0 = St.hurt;
    St.hurt = function (raw) {
      if (SK.shield > 0 && !this.dead && !(this.iframe > 0)) { const ab = Math.min(SK.shield, raw * 0.6); SK.shield -= ab; raw -= ab; if (SK.shield <= 0) { endShield(); } if (SK.shMesh) VF().burst(pp().x, pp().y + 1.2, pp().z, { n: 6, speed: 4, life: 0.4, s0: 0.6, s1: 0.05, c0: 0xffe08a, c1: 0xffffff });
        if (SK.shield > 0 || true) { const heal = Math.round(ab * 0.15); if (heal > 0) this.heal && this.heal(heal); } }
      return h0.call(this, raw);
    };
    const Co = Cx().Combat, se0 = Co.setElement;
    Co.setElement = function (id, fromUser) { if (id !== this.element && !SK.mode) { SK.form && endForm(); SK.dashGhost = 0; ghostRestore(); }  if (SK.mode && fromUser && id !== this.element) { toast('Tidak bisa ganti elemen saat mode aktif', 'warn'); return; } if (id !== this.element && (SK.form || SK.shield || SK.phase)) { if (SK.form) endForm(); if (SK.shield) endShield(); if (SK.phase) phaseEnd(); } return se0.call(this, id, fromUser); };
  };
  const ini = S.init; S.init = function () { const r = ini.apply(this, arguments); try { SK.install(); SK.initUI(); } catch (e) { console.warn('SK', e); } return r; };
  SK.install2 = SK.install; if (S.ready) { try { SK.install(); SK.initUI(); } catch (e) { } }

  /* ---------- definisi elemen (nama & ikon HUD; slot lain ditangani SK) ---------- */
  const de0 = S.defineElements; S.defineElements = function (ELEMENTS, ORDER) {
    de0.call(this, ELEMENTS, ORDER);
    const set = function (id, o) { Object.assign(ELEMENTS[id], o); };
    ELEMENTS.shadow.s1 = { name: 'Shadow Hand', type: 'proj', mul: 2.6, speed: 30, size: 0.5, range: 20, cd: 5, mana: 10, story: true };
    ELEMENTS.shadow.s2 = { name: 'Devourer', type: 'proj', mul: 1, speed: 20, size: 0.5, range: 10, cd: 15, mana: 20, story: true };
    ELEMENTS.shadow.ult = { name: 'Shadow Entity', type: 'aoe', at: 'self', radius: 6, mul: 1, delay: 0.5, cd: 34, mana: 35, story: true };
    ELEMENTS.light.s1 = { name: 'Light Spear', type: 'proj', mul: 2.7, speed: 48, size: 0.4, range: 24, cd: 4, mana: 10, story: true };
    ELEMENTS.light.s2 = { name: 'Prism Dash', type: 'proj', mul: 2.2, speed: 40, size: 0.4, range: 12, cd: 7, mana: 12, story: true };
    ELEMENTS.light.ult = { name: 'Supernova', type: 'aoe', at: 'self', radius: 8, mul: 1, delay: 0.5, cd: 45, mana: 35, story: true };
    ELEMENTS.duality.s1 = { name: 'Duality Wave', type: 'proj', mul: 2.5, speed: 34, size: 0.5, range: 18, cd: 2.5, mana: 12, story: true };
    ELEMENTS.duality.s2 = { name: 'Reflection', type: 'proj', mul: 1.4, speed: 30, size: 0.4, range: 12, cd: 10, mana: 14, story: true };
    ELEMENTS.duality.ult = { name: 'Eclipse', type: 'aoe', at: 'self', radius: 10, mul: 1, delay: 0.5, cd: 85, mana: 45, story: true };
  };
  SK.DEFS = DEFS; SK.U = { hit: hit, near: near, nearest: nearest, prio: prio, proj: proj, emit: emit, gm: gm, face: face, fwd: fwd, aimDir: aimDir, isBoss: isBoss, mons: mons, ringAt: ringAt, snd: snd, toast: toast, startMode: startMode, endModeSoon: endModeSoon, pp: pp, gy: gy, allyBody: allyBody, swordMesh: swordMesh, react: react, endMode: endMode, ghostRestore: ghostRestore };
})();
