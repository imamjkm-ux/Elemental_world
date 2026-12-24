/* blizzard23.js - V2.3.0: Elemen legendaris BLIZZARD (upgrade Ice; Ice biasa tetap ada). Ice Bow, 3 skill, ultimate Golem Transformation,
   bentuk Golem (4 skill sendiri) + sistem freeze/slow pemain (dipakai Ice Golem King). Pola sama dengan Avoltra (SK.DEFS + S.st.el + S._ORDER). */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, S = J.Story, R = J.rpg;
  if (!S || !S.SK || !S.SK.U || !R) { console.warn('blizzard23: prasyarat belum siap'); return; }
  const SK = S.SK, U = SK.U, hyp = Math.hypot, TAU = Math.PI * 2, H = S.H;
  const VF = function () { return J.VFX; }, GM = function () { return J.Game; }, PL = function () { return S.C.Player; };
  const gy = U.gy, emit = U.emit, near = U.near, hit = U.hit, toast = U.toast, isBoss = U.isBoss, snd = U.snd;
  const C1 = 0x7fd8ff, C2 = 0x2a88c8, C3 = 0xbfeaff;
  const rnd = function (a, b) { return a + Math.random() * (b - a); };
  const B = J.Blizzard = { golem: null, instinctT: 0, rainT: 0, busy: false, cdTag: 'blizzard', arrows: [], pool: [], stats: { shot: 0, rainHits: 0 } };
  const GEO = { cyl: new T.CylinderGeometry(1, 1, 1, 6), cone: new T.ConeGeometry(1, 1, 6), oct: new T.OctahedronGeometry(1, 0), box: new T.BoxGeometry(1, 1, 1), sph: new T.SphereGeometry(1, 10, 8), tor: new T.TorusGeometry(1, 0.1, 6, 20) };
  const glowM = function (c, op) { return new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false }); };
  const iceM = function (c, e) { return new T.MeshLambertMaterial({ color: c, emissive: e || 0x0a3048, flatShading: true }); };
  const mk = function (g, m, sx, sy, sz, x, y, z, p) { const o = new T.Mesh(GEO[g], m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); if (p) p.add(o); return o; };
  function disposeTree(o) { o.traverse(function (c) { if (c.material) c.material.dispose(); }); }
  function fxObj(o, life, onTick) { GM().scene.add(o); let t = 0; SK.fx(function (dt) { t += dt; if (onTick) onTick(t / life, t, dt); if (t >= life) { if (o.parent) o.parent.remove(o); disposeTree(o); return true; } return false; }); return o; }

  /* ================= FREEZE / SLOW PEMAIN (dipakai juga oleh boss es) ================= */
  const FZ = B.freeze = { shell: null, slowT: 0 };
  B.freezePlayer = function (t, msg) {
    const P = PL(), St = S.C.Stats; if (St.dead) return;
    P.frozenT = Math.max(P.frozenT || 0, t); P.locked = true;
    if (!FZ.shell) { const g = new T.Group(); mk('oct', new T.MeshLambertMaterial({ color: 0xaee8ff, emissive: 0x2a88c8, transparent: true, opacity: 0.55, flatShading: true }), 0.95, 1.35, 0.95, 0, 0, 0, g); FZ.shell = g; g.visible = false; GM().scene.add(g); }
    FZ.shell.visible = true; snd('trans'); toast(msg || 'Membeku!', 'warn');
    VF().burst(P.pos.x, P.pos.y + 1, P.pos.z, { n: 18, speed: 6, life: 0.6, s0: 0.8, s1: 0.05, c0: C3, c1: C2 });
  };
  B.slowPlayer = function (t, f) { const P = PL(); P.slowT = Math.max(P.slowT || 0, t); P.slowF = Math.min(P.slowF && P.slowT > 0 ? P.slowF : 1, f); };
  function freezeTick(dt) {
    const P = PL(); if (!P) return;
    if (P.frozenT > 0) { P.frozenT -= dt; P.locked = true; if (FZ.shell) { FZ.shell.position.set(P.pos.x, P.pos.y + 1.0, P.pos.z); FZ.shell.rotation.y += dt; } if (S.C.Stats.dead) P.frozenT = 0; if (P.frozenT <= 0) { P.frozenT = 0; if (FZ.shell) FZ.shell.visible = false; VF().burst(P.pos.x, P.pos.y + 1, P.pos.z, { n: 22, speed: 7, life: 0.5, s0: 0.9, s1: 0.05, c0: C3, c1: C2 }); } }
    else if (FZ.shell && FZ.shell.visible) FZ.shell.visible = false;
  }

  /* ================= ICE BOW + PANAH ================= */
  let bow = null, bowT = 0, bowDraw = 0;
  function buildBow() {
    const g = new T.Group(), m1 = iceM(C3, 0x1a6a98), m2 = iceM(0x6ac0f0, 0x0a4a78);
    for (let i = 0; i < 9; i++) {    // busur melengkung dari bilah es (segmen berurutan)
      const a = (i / 8 - 0.5) * 2.1, y = Math.sin(a) * 0.62, z = (1 - Math.cos(a)) * 0.34, s = mk('box', i % 2 ? m2 : m1, 0.07, 0.2, 0.07, 0, y, -z, g); s.rotation.x = a * 0.78;
    }
    mk('oct', m1, 0.07, 0.14, 0.07, 0, 0.74, -0.34 * (1 - Math.cos(1.05)) , g); mk('oct', m1, 0.07, 0.14, 0.07, 0, -0.74, -0.34 * (1 - Math.cos(1.05)), g);
    mk('oct', glowM(C1, 0.9), 0.09, 0.13, 0.09, 0, 0, 0, g);                // kristal pegangan
    g.userData.str = mk('cyl', new T.MeshBasicMaterial({ color: 0xe8f8ff }), 0.008, 1.3, 0.008, 0, 0, -0.3, g);
    g.userData.nock = mk('cone', glowM(C3, 0.9), 0.04, 0.08, 0.04, 0, 0, -0.3, g);
    return g;
  }
  function ensureBow() {
    const P = PL(); if (!P || !P.parts || !P.parts.armL) return;
    if (!bow) { bow = buildBow(); bow.position.set(0, -0.62, 0.3); bow.rotation.set(0.2, 0, 0); }
    const want = S.C.Combat.element === 'blizzard' && !B.golem;
    if (want && bow.parent !== P.parts.armL) P.parts.armL.add(bow);
    if (!want && bow.parent) bow.parent.remove(bow);
  }
  function arrowObj(big, col) {
    const k = big ? 1 : 0, g = new T.Group();
    mk('cyl', iceM(0xdff6ff, 0x2a88c8), 0.03 + k * 0.07, 1.3 + k * 1.9, 0.03 + k * 0.07, 0, 0, 0, g).rotation.x = Math.PI / 2;
    mk('cone', glowM(col, 0.95), 0.07 + k * 0.17, 0.3 + k * 0.7, 0.07 + k * 0.17, 0, 0, (0.65 + k * 0.95), g).rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) { const f = mk('box', glowM(C1, 0.8), 0.01, 0.16 + k * 0.2, 0.3 + k * 0.4, 0, 0, -(0.55 + k * 0.9), g); f.rotation.z = i * TAU / 3; }
    if (big) { mk('cyl', glowM(C1, 0.28), 0.34, 4.6, 0.34, 0, 0, -0.2, g).rotation.x = Math.PI / 2; }
    g.userData.big = big; return g;
  }
  function getArrow(big, col) {
    const key = big ? 'b' : 's'; for (let i = 0; i < B.pool.length; i++) { const o = B.pool[i]; if (o.userData.kind === key) { B.pool.splice(i, 1); o.visible = true; return o; } }
    const o = arrowObj(big, col); o.userData.kind = key; GM().scene.add(o); return o;
  }
  /* proyektil panah: {x,y,z,dx,dz,dy,v,life,mul,sk,pierce,big,onHit} */
  B.shoot = function (o) {
    const g = getArrow(o.big, o.col || C1); o.g = g; o.t = 0; o.hs = new Set(); g.position.set(o.x, o.y, o.z); g.lookAt(o.x + o.dx, o.y + (o.dy || 0), o.z + o.dz); B.arrows.push(o); B.stats.shot++; return o;
  };
  function shardBurst(x, y, z, big) { VF().burst(x, y, z, { n: big ? 14 : 7, speed: big ? 8 : 5, life: 0.5, s0: big ? 0.8 : 0.5, s1: 0.04, c0: C3, c1: C2, g: 6 }); }
  function arrowTick(dt) {
    for (let i = B.arrows.length - 1; i >= 0; i--) {
      const a = B.arrows[i]; a.t += dt; let done = a.t >= a.life;
      a.x += a.dx * a.v * dt; a.z += a.dz * a.v * dt; a.y += (a.dy || 0) * a.v * dt; a.g.position.set(a.x, a.y, a.z);
      if (Math.random() < 0.5) emit(a.x, a.y, a.z, { c0: C1, c1: C2, s0: a.big ? 0.5 : 0.28, life: 0.3 });
      if (a.y < gy(a.x, a.z) + 0.1) { done = true; shardBurst(a.x, a.y, a.z, a.big); }
      else {
        const list = U.mons ? U.mons() : [];
        for (let k = 0; k < list.length; k++) {
          const m = list[k]; if (a.hs.has(m)) continue; if (hyp(m.pos.x - a.x, m.pos.z - a.z) > (a.big ? 1.6 : 1.0) + (m.radius || 0.6) || Math.abs((m.pos.y + (m.radius || 0.6)) - a.y) > 4.5 + (m.radius || 0.6)) continue;
          a.hs.add(m); hit(m, a.mul, 'ice', a.sk, { x: a.x - a.dx, z: a.z - a.dz }); shardBurst(a.x, a.y, a.z, a.big); snd('hit'); if (a.onHit) a.onHit(m, a);
          if (!a.pierce) { done = true; break; }
        }
      }
      if (done) { a.g.visible = false; B.pool.push(a.g); B.arrows.splice(i, 1); }
    }
  }
  function aimVec() {   // arah tembak (horizontal + sedikit vertikal ke target)
    const P = PL(), d = U.aimDir(), f = U.fwd(), x = d.t ? d.x : f.x, z = d.t ? d.z : f.z, l = hyp(x, z) || 1; let dy = 0;
    if (d.t) { const dx = d.t.pos.x - P.pos.x, dz = d.t.pos.z - P.pos.z, dd = hyp(dx, dz) || 1; dy = (d.t.pos.y + (d.t.radius || 0.6) - (P.pos.y + 1.3)) / dd; dy = Math.max(-0.4, Math.min(0.4, dy)); }
    return { x: x / l, z: z / l, dy: dy, t: d.t };
  }

  /* ---------- BASIC: Ice Bow ---------- */
  function basic() {
    if ((SK.cd['blizzard::basic'] || 0) > 0) return true;
    const inst = B.instinctT > 0; SK.cd['blizzard::basic'] = inst ? 0.17 : 0.4;
    const P = PL(), a = aimVec(); U.face({ x: a.x, z: a.z }); P.attackT = 0.3; bowDraw = 1; snd('whoosh');
    B.shoot({ x: P.pos.x + a.x * 0.8, y: P.pos.y + 1.3, z: P.pos.z + a.z * 0.8, dx: a.x, dz: a.z, dy: a.dy, v: inst ? 56 : 46, life: 0.55, mul: inst ? 1.9 : 1.05, big: inst,
      sk: inst ? { freeze: 2, slow: { t: 2.5, f: 0.5 } } : { slow: { t: 1.4, f: 0.78 } }, col: inst ? 0x9fe8ff : C1 });
    return true;
  }
  /* ---------- S1: Frozen Piercer ---------- */
  function piercer() {
    const P = PL(), a = aimVec(); U.face({ x: a.x, z: a.z }); snd('li_charge'); P.attackT = 0.5; bowDraw = 1.6;
    emit(P.pos.x + a.x, P.pos.y + 1.3, P.pos.z + a.z, { c0: C1, c1: C2, s0: 1.2, life: 0.4 });
    setTimeout(function () { const q = PL().pos; snd('boom'); S.shake(0.15, 0.25);
      B.shoot({ x: q.x + a.x * 0.8, y: q.y + 1.3, z: q.z + a.z * 0.8, dx: a.x, dz: a.z, dy: a.dy, v: 62, life: 0.75, mul: 4.2, big: true, pierce: true, sk: { slow: { t: 3, f: 0.55 } }, col: 0x9fe8ff,
        onHit: function (m, ar) { VF().ringWave(m.pos.x, m.pos.z, 0.4, 3, C1, 0.35); } }); }, 180);
    return 8;
  }
  /* ---------- S2: Blizzard Rain (7 dtk, pooled instanced) ---------- */
  const RN = { mesh: null, n: 80, st: [], dummy: new T.Object3D() };
  function ensureRain() {
    if (RN.mesh) return; const g = new T.ConeGeometry(0.11, 2.6, 5); g.rotateX(Math.PI); g.translate(0, 1.3, 0);
    RN.mesh = new T.InstancedMesh(g, glowM(0xaee8ff, 0.9), RN.n); RN.mesh.frustumCulled = false; RN.mesh.visible = false; GM().scene.add(RN.mesh);
    for (let i = 0; i < RN.n; i++) { RN.st.push({ on: false, x: 0, y: -999, z: 0, vy: 0 }); RN.dummy.position.set(0, -999, 0); RN.dummy.updateMatrix(); RN.mesh.setMatrixAt(i, RN.dummy.matrix); }
  }
  function rain() {
    if (B.rainT > 0) return false; ensureRain();
    const P = PL(), a = aimVec(), tg = a.t || U.prio(P.pos.x + a.x * 8, P.pos.z + a.z * 8, 22);
    let cx = tg ? tg.pos.x : P.pos.x + a.x * 11, cz = tg ? tg.pos.z : P.pos.z + a.z * 11; if (gy(cx, cz) < 0.4) { cx = P.pos.x; cz = P.pos.z; }
    B.rainT = 7; B.rain = { x: cx, z: cz, R: 13, acc: 0, dmgAcc: 0 }; P.attackT = 0.5; snd('rumble'); S.shake(0.12, 0.5);
    const disc = mk('cyl', glowM(C2, 0.16), 13, 0.05, 13, cx, gy(cx, cz) + 0.12, cz); fxObj(disc, 7, function (k) { disc.material.opacity = 0.16 * (1 - k * 0.5) * (0.7 + 0.3 * Math.sin(k * 60)); });
    const cl = mk('cyl', glowM(0x4a7aa8, 0.35), 15, 1.2, 15, cx, gy(cx, cz) + 34, cz); fxObj(cl, 7, function (k) { cl.material.opacity = 0.35 * Math.min(1, k * 8) * (1 - Math.max(0, k - 0.85) * 6.6); });   // awan badai
    return 35 > 0 ? 18 : 18;
  }
  function rainTick(dt) {
    if (!RN.mesh) return; let any = false;
    if (B.rainT > 0) {
      B.rainT -= dt; const r = B.rain; r.acc += dt; r.dmgAcc += dt;
      while (r.acc >= 0.05) {      // ~20 anak panah/dtk x 7 dtk = 140 panah (daur ulang 80 slot)
        r.acc -= 0.05; const s = RN.st.find(function (q) { return !q.on; }); if (!s) break; const a = rnd(0, TAU), d = Math.sqrt(Math.random()) * r.R;
        s.on = true; s.x = r.x + Math.cos(a) * d; s.z = r.z + Math.sin(a) * d; s.y = gy(s.x, s.z) + 34 + rnd(0, 8); s.vy = -(60 + rnd(0, 18)); s.gy = gy(s.x, s.z);
      }
    }
    for (let i = 0; i < RN.n; i++) {
      const s = RN.st[i]; if (!s.on) continue; any = true; s.y += s.vy * dt;
      if (s.y <= s.gy + 0.2) {
        s.on = false; B.stats.rainHits++; RN.dummy.position.set(0, -999, 0); RN.dummy.updateMatrix(); RN.mesh.setMatrixAt(i, RN.dummy.matrix);
        if (B.stats.rainHits % 3 === 0) shardBurst(s.x, s.gy + 0.3, s.z, false);
        near(s.x, s.z, 1.7).forEach(function (m) { hit(m, 0.5, 'ice', { slow: { t: 2.2, f: 0.55 } }, { x: s.x, z: s.z }); });
      } else { RN.dummy.position.set(s.x, s.y, s.z); RN.dummy.updateMatrix(); RN.mesh.setMatrixAt(i, RN.dummy.matrix); }
    }
    RN.mesh.visible = any || B.rainT > 0; RN.mesh.instanceMatrix.needsUpdate = true;
  }
  /* ---------- S3: Frozen Instinct ---------- */
  function instinct() {
    const P = PL(); B.instinctT = 5; P.boostT = 5; P.boostF = 1.3; P.attackT = 0.4; snd('trans'); S.shake(0.1, 0.4);
    VF().ringWave(P.pos.x, P.pos.z, 0.5, 5, C1, 0.5); VF().burst(P.pos.x, P.pos.y + 1, P.pos.z, { n: 26, speed: 6, life: 0.7, s0: 0.9, s1: 0.05, c0: C3, c1: C2 });
    toast('FROZEN INSTINCT: kecepatan naik, panah membekukan 2 dtk', 'good');
    const aura = mk('sph', glowM(C1, 0.18), 1.0, 1.5, 1.0, 0, 0.95, 0); PL().model.add(aura); B.aura = aura;
    return B.instCd();
  }
  B.instCd = function () { return (S.C.Stats.level || 1) >= 20 ? 10 : 20; };

  /* ================= GOLEM BLIZZARD ================= */
  function buildGolem() {
    const g = new T.Group(), p = {}, A = iceM(0xaee4f4, 0x1a6a98), D = iceM(0x6ab0d8, 0x0a3a60), Cm = iceM(0xdff6ff, 0x2a88c8);
    p.body = new T.Group(); g.add(p.body); p.body.position.y = 1.0;
    mk('box', A, 1.0, 1.0, 0.62, 0, 0.9, 0, p.body); mk('box', D, 0.72, 0.5, 0.5, 0, 0.2, 0, p.body); mk('oct', glowM(C1, 0.95), 0.2, 0.3, 0.12, 0, 1.0, 0.34, p.body);
    [-1, 1].forEach(function (s) { mk('oct', Cm, 0.3, 0.42, 0.3, s * 0.62, 1.38, 0, p.body); mk('cone', Cm, 0.1, 0.5, 0.1, s * 0.62, 1.82, 0, p.body); });
    p.head = new T.Group(); p.head.position.set(0, 1.72, 0.05); p.body.add(p.head); mk('box', A, 0.5, 0.46, 0.46, 0, 0, 0, p.head);
    mk('box', glowM(0xffffff, 0.9), 0.11, 0.05, 0.03, -0.12, 0.04, 0.24, p.head); mk('box', glowM(0xffffff, 0.9), 0.11, 0.05, 0.03, 0.12, 0.04, 0.24, p.head); mk('cone', Cm, 0.07, 0.4, 0.07, 0, 0.42, 0, p.head);
    [-1, 1].forEach(function (s) {
      const arm = new T.Group(); arm.position.set(s * 0.68, 1.32, 0); p.body.add(arm); mk('box', A, 0.3, 0.9, 0.3, 0, -0.45, 0, arm); mk('box', D, 0.4, 0.4, 0.4, 0, -1.0, 0, arm); mk('cone', Cm, 0.08, 0.35, 0.08, 0, -1.3, 0.1, arm).rotation.x = Math.PI;
      p[s < 0 ? 'armL' : 'armR'] = arm;
      const leg = new T.Group(); leg.position.set(s * 0.26, 0.15, 0); g.add(leg); mk('box', A, 0.34, 0.85, 0.36, 0, 0.1, 0, leg); mk('box', D, 0.4, 0.2, 0.5, 0, -0.35, 0.06, leg); p[s < 0 ? 'legL' : 'legR'] = leg;
    });
    g.scale.setScalar(1.85); g.userData.p = p; return g;
  }
  const GL = B.GL = { g: null, t: 0, ax: 0, az: 0, pose: 0, poseT: 0, busy: false };
  function golemOn() {
    const P = PL(); const g = buildGolem(); GM().scene.add(g); B.golem = GL.g = g; GL.t = 0; GL.pose = 0; GL.busy = false; GL.ax = P.pos.x; GL.az = P.pos.z; g.position.copy(P.pos); g.rotation.y = P.heading;
    P.model.visible = false; if (bow && bow.parent) bow.parent.remove(bow);
  }
  function golemOff(why) {
    const P = PL(), g = B.golem; if (!g) return; B.golem = GL.g = null; GL.busy = false; if (g.parent) g.parent.remove(g); disposeTree(g);
    P.model.visible = true; P.model.rotation.x = 0; P.locked = false; P.grounded = true;
    VF().burst(P.pos.x, P.pos.y + 1.6, P.pos.z, { n: 34, speed: 9, life: 0.8, s0: 1.2, s1: 0.05, c0: C3, c1: C2 }); VF().ringWave(P.pos.x, P.pos.z, 0.5, 6, C1, 0.5);
  }
  function golemTick(dt) {
    const g = B.golem; if (!g) return; const P = PL(), p = g.userData.p; GL.t += dt;
    P.model.visible = false;
    if (!GL.busy) { g.position.set(P.pos.x, P.pos.y, P.pos.z); g.rotation.y = P.heading; }
    const sp = hyp(P.pos.x - GL.ax, P.pos.z - GL.az) / Math.max(dt, 1e-3); GL.ax = P.pos.x; GL.az = P.pos.z; const w = Math.min(1, sp / 6), ph = GL.t * 7;
    if (GL.pose === 0) {
      p.legL.rotation.x = Math.sin(ph) * 0.7 * w; p.legR.rotation.x = -Math.sin(ph) * 0.7 * w; p.armL.rotation.x = -Math.sin(ph) * 0.5 * w; p.armR.rotation.x = Math.sin(ph) * 0.5 * w;
      p.body.position.y = 1.0 + Math.abs(Math.sin(ph)) * 0.08 * w + Math.sin(GL.t * 2) * 0.02; p.head.rotation.y = Math.sin(GL.t * 0.8) * 0.2; p.body.rotation.x = 0;
    }
    if (g.userData.clamp) { /* tidak dipakai */ }
    if (Math.random() < dt * 8) emit(P.pos.x + rnd(-0.8, 0.8), P.pos.y + rnd(0.2, 3.2), P.pos.z + rnd(-0.8, 0.8), { c0: C3, c1: C2, s0: 0.3, life: 0.6, vy: 0.5 });
  }
  /* pose helper berbasis waktu: fn(k) memodifikasi p; durasi dtk */
  function pose(dur, fn, done) { const g = B.golem; if (!g) return; GL.pose = 1; let t = 0; SK.fx(function (dt) { if (!B.golem || B.golem !== g) return true; t += dt; fn(Math.min(1, t / dur), g.userData.p, t); if (t >= dur) { GL.pose = 0; if (done) done(); return true; } return false; }); }

  function golemStart() {
    const P = PL(), G = GM(); if (B.golem || B.busy) return false; B.busy = true; P.locked = true; P.attackT = 0.5; S.C.Stats.iframe = Math.max(S.C.Stats.iframe, 2.2);
    snd('rumble'); S.shake(0.3, 1.0); VF().flash('#bfeaff', 0.25, 0.5);
    const cx = P.pos.x, cz = P.pos.z, cy = P.pos.y; let t = 0, swapped = false; const fov0 = G.camera.fov;
    const cr = new T.Group(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; mk('cone', glowM(C3, 0.9), 0.35, 2.4 + rnd(0, 1.5), 0.35, Math.cos(a) * 1.6, 1.0, Math.sin(a) * 1.6, cr).rotation.z = Math.cos(a) * 0.7; }
    cr.position.set(cx, cy, cz); fxObj(cr, 1.1, function (k) { cr.scale.setScalar(0.5 + k * 1.1); cr.rotation.y += 0.12; cr.children.forEach(function (c) { c.material.opacity = 0.9 * (1 - k * k); }); });
    SK.fx(function (dt) {
      t += dt; const k = t / 1.0; G.camera.fov = fov0 - Math.sin(Math.min(1, k) * Math.PI) * 9; G.camera.updateProjectionMatrix();
      if (Math.random() < 0.9) emit(cx + rnd(-1.2, 1.2), cy + rnd(0, 2.4), cz + rnd(-1.2, 1.2), { c0: C3, c1: C2, s0: 0.7, life: 0.6, vy: 2 });
      if (!swapped && t >= 0.55) { swapped = true; golemOn(); const g = B.golem, s = g.scale.x; g.scale.setScalar(0.4); GL.grow = 0; snd('boom'); S.shake(0.4, 0.6); VF().ringWave(cx, cz, 1, 14, C1, 0.7); VF().burst(cx, cy + 1.5, cz, { n: 46, speed: 12, life: 0.9, s0: 1.4, s1: 0.06, c0: C3, c1: C2 }); GL.sc = s; }
      if (swapped && B.golem) { GL.grow += dt; B.golem.scale.setScalar(Math.min(GL.sc, 0.4 + (GL.sc - 0.4) * Math.min(1, GL.grow / 0.4))); }
      if (t >= 1.0) { G.camera.fov = fov0; G.camera.updateProjectionMatrix(); B.busy = false; P.locked = false; if (B.golem) B.golem.scale.setScalar(GL.sc); return true; } return false;
    });
    /* pusaran es: membekukan musuh 4 dtk */
    setTimeout(function () {
      const q = PL().pos, vx = new T.Group(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; mk('oct', glowM(C3, 0.85), 0.35, 0.9, 0.35, Math.cos(a) * 3, 0.9 + (i % 3) * 0.8, Math.sin(a) * 3, vx); }
      vx.position.set(q.x, q.y, q.z); fxObj(vx, 1.6, function (k, tt, dt) { vx.rotation.y += dt * 9; vx.scale.setScalar(1 + k * 3.2); vx.children.forEach(function (c) { c.material.opacity = 0.85 * (1 - k); }); });
      VF().ringWave(q.x, q.z, 1.5, 13, C1, 0.9);
      near(q.x, q.z, 13).forEach(function (m) { hit(m, 1.4, 'ice', { freeze: 4, slow: { t: 5, f: 0.4 } }, q); });
    }, 600);
    startGolemMode(); return 35;
  }
  function startGolemMode() { U.startMode('golem', 30); }
  SK.onModeEnd = (function (prev) { return function (m) { if (m === 'golem') golemOff(); if (prev) prev(m); }; })(SK.onModeEnd);

  /* ---- Golem S1: Frozen Breath (cone, freeze 4 dtk) ---- */
  function gBreath() {
    const P = PL(), g = B.golem, p = g.userData.p; if (GL.busy) return false; GL.busy = true; const a = aimVec(); U.face({ x: a.x, z: a.z }); P.locked = true; snd('roar');
    const ang = Math.atan2(a.x, a.z), R0 = 13, HALF = 0.62; let t = 0, ticks = 0; const done = [];
    pose(2.0, function (k, q, tt) { q.head.rotation.x = k < 0.3 ? -0.5 * (k / 0.3) : -0.5 + 0.3; q.body.rotation.x = -0.25 * Math.sin(Math.min(1, k * 2) * Math.PI / 1.4); q.armL.rotation.x = -0.4; q.armR.rotation.x = -0.4; g.rotation.y = ang; }, function () { GL.busy = false; P.locked = false; });
    SK.fx(function (dt) {
      t += dt; if (t < 0.5) return false; const q = PL().pos;
      for (let i = 0; i < 3; i++) { const d = rnd(1, R0), aa = ang + rnd(-HALF, HALF) * Math.min(1, 0.35 + d / R0); emit(q.x + Math.sin(aa) * d, q.y + 1.9 - d * 0.04, q.z + Math.cos(aa) * d, { c0: C3, c1: C2, s0: 0.5 + d * 0.07, s1: 1.4, life: 0.5, vx: Math.sin(aa) * 8, vz: Math.cos(aa) * 8, vy: 0.4 }); }
      if ((t - 0.5) / 0.3 > ticks) { ticks++; near(q.x, q.z, R0).forEach(function (m) { const dx = m.pos.x - q.x, dz = m.pos.z - q.z, d = hyp(dx, dz) || 1, cs = (dx * Math.sin(ang) + dz * Math.cos(ang)) / d; if (cs > Math.cos(HALF)) { hit(m, 0.9, 'ice', { freeze: 4, slow: { t: 5, f: 0.4 } }, q); if (done.indexOf(m) < 0) done.push(m); } }); }
      return t >= 1.6;
    });
    return 9;
  }
  /* ---- Golem S2: Glacial Impact (lompat + hantam tanah) ---- */
  function crack(x, z, R, n) {
    const y = gy(x, z) + 0.1, g = new T.Group(), m = new T.MeshBasicMaterial({ color: 0x06202e, transparent: true, opacity: 0.8, depthWrite: false });
    for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-0.2, 0.2), L = R * rnd(0.6, 1.0); const s = mk('box', m, 0.28, 0.05, L, Math.sin(a) * L / 2, 0, Math.cos(a) * L / 2, g); s.rotation.y = a; }
    g.position.set(x, y, z); fxObj(g, 5, function (k) { m.opacity = 0.8 * (1 - Math.max(0, k - 0.6) * 2.5); });
    for (let i = 0; i < 9; i++) { const a = rnd(0, TAU), d = rnd(1.5, R); const sh = mk('cone', iceM(C3, 0x2a88c8), 0.35, rnd(0.9, 2.2), 0.35, x + Math.cos(a) * d, gy(x + Math.cos(a) * d, z + Math.sin(a) * d) + 0.4, z + Math.sin(a) * d); sh.rotation.set(rnd(-0.4, 0.4), 0, rnd(-0.4, 0.4)); fxObj(sh, 4, function (k) { sh.position.y -= 0.002; sh.scale.y = 1 - Math.max(0, k - 0.7) * 3; }); }
  }
  function gImpact() {
    const P = PL(), g = B.golem, p = g.userData.p; if (GL.busy) return false; GL.busy = true; const a = aimVec(); U.face({ x: a.x, z: a.z });
    const tg = a.t || U.prio(P.pos.x + a.x * 6, P.pos.z + a.z * 6, 12); let tx = tg ? tg.pos.x : P.pos.x + a.x * 7, tz = tg ? tg.pos.z : P.pos.z + a.z * 7; if (gy(tx, tz) < 0.4) { tx = P.pos.x; tz = P.pos.z; }
    const sx = P.pos.x, sz = P.pos.z, sy = P.pos.y, peak = Math.max(sy, gy(tx, tz)) + 8; P.locked = true; P.grounded = false; S.C.Stats.iframe = Math.max(S.C.Stats.iframe, 1.3); snd('whoosh');
    const G = GM(), fov0 = G.camera.fov; let t = 0, ph = 0;
    SK.fx(function (dt) {
      t += dt; const q = PL();
      if (ph === 0) { const k = Math.min(1, t / 0.55), e = k * (2 - k); q.pos.x = sx + (tx - sx) * e * 0.85; q.pos.z = sz + (tz - sz) * e * 0.85; q.pos.y = sy + (peak - sy) * Math.sin(k * Math.PI / 2); q.vy = 0; q.grounded = false;
        p.armL.rotation.x = p.armR.rotation.x = -2.6 * k; p.body.rotation.x = 0.1; G.camera.fov = fov0 + 6 * k; G.camera.updateProjectionMatrix(); GL.pose = 1; if (k >= 1) { ph = 1; t = 0; } }
      else if (ph === 1) { q.pos.y = peak; q.vy = 0; q.grounded = false; p.armL.rotation.x = p.armR.rotation.x = -2.9; if (t >= 0.18) { ph = 2; t = 0; } }
      else { const ty = gy(tx, tz); q.pos.x += (tx - q.pos.x) * Math.min(1, dt * 12); q.pos.z += (tz - q.pos.z) * Math.min(1, dt * 12); q.pos.y -= 70 * dt; q.vy = 0; p.armL.rotation.x = p.armR.rotation.x = -2.9 + Math.min(1, t * 6) * 3.4; p.body.rotation.x = 0.35;
        if (q.pos.y <= ty + 0.1) { q.pos.y = ty; q.vy = 0; q.grounded = true; q.locked = false; GL.busy = false; GL.pose = 0; G.camera.fov = fov0; G.camera.updateProjectionMatrix();
          snd('boom'); S.shake(0.55, 0.9); crack(tx, tz, 11, 11); VF().ringWave(tx, tz, 1, 12, C1, 0.6); VF().ringWave(tx, tz, 0.5, 7, C3, 0.45); VF().burst(tx, ty + 1, tz, { n: 40, speed: 12, life: 0.9, s0: 1.3, s1: 0.05, c0: C3, c1: C2, g: 8 }); VF().burst(tx, ty + 0.4, tz, { n: 18, speed: 6, life: 0.8, s0: 0.9, s1: 0.05, c0: 0x6a7a88, c1: 0x2a3238 });
          near(tx, tz, 9).forEach(function (m) { hit(m, 4.8, 'ice', { slow: { t: 3, f: 0.5 }, stun: 0.6 }, { x: tx, z: tz }); }); return true; } }
      return false;
    });
    return 8;
  }
  /* ---- Golem S3: Titan Slam (monster biasa = 1 tangan, boss = 2 tangan) ---- */
  function gTitan() {
    const P = PL(), g = B.golem, p = g.userData.p; if (GL.busy) return false; const a = aimVec();
    const m = a.t || U.prio(P.pos.x + a.x * 4, P.pos.z + a.z * 4, 9); if (!m || hyp(m.pos.x - P.pos.x, m.pos.z - P.pos.z) > 9) { toast('Tidak ada musuh dalam jangkauan Titan Slam', 'warn'); return false; }
    const boss = isBoss(m); GL.busy = true; P.locked = true; U.face({ x: m.pos.x - P.pos.x, z: m.pos.z - P.pos.z }); snd('roar');
    const ang = Math.atan2(m.pos.x - P.pos.x, m.pos.z - P.pos.z); g.rotation.y = ang; m.stunT = Math.max(m.stunT || 0, 3); m.ccLock = Math.max(m.ccLock || 0, 6);
    const y0 = m.group.position.y, hold = { x: P.pos.x + Math.sin(ang) * (boss ? 3.4 : 2.2), z: P.pos.z + Math.cos(ang) * (boss ? 3.4 : 2.2) }; let lift = 0;
    const tgt = m; const place = function () { if (tgt.dead) return; tgt.pos.x = hold.x; tgt.pos.z = hold.z; tgt.group.position.set(hold.x, gy(hold.x, hold.z) + lift, hold.z); };
    const total = boss ? 2.6 : 1.9; let slam = false;
    pose(total, function (k, q, tt) {
      g.rotation.y = ang;
      if (tt < 0.6) { const u = tt / 0.6; q.armR.rotation.x = -1.2 * u; if (boss) q.armL.rotation.x = -1.2 * u; q.body.rotation.x = 0.3 * u; const mx = m.pos.x, mz = m.pos.z; m.pos.x += (hold.x - mx) * Math.min(1, 12 * 0.016); m.pos.z += (hold.z - mz) * Math.min(1, 12 * 0.016); place(); }
      else if (tt < (boss ? 1.5 : 1.1)) { const u = (tt - 0.6) / (boss ? 0.9 : 0.5); lift = (boss ? 5.5 : 3.6) * Math.min(1, u); q.armR.rotation.x = -1.2 - 1.7 * Math.min(1, u); if (boss) q.armL.rotation.x = -1.2 - 1.7 * Math.min(1, u); q.body.rotation.x = 0.3 - 0.45 * Math.min(1, u); place(); }
      else if (!slam) { const u = Math.min(1, (tt - (boss ? 1.5 : 1.1)) / 0.18); lift = Math.max(0, (boss ? 5.5 : 3.6) * (1 - u)); q.armR.rotation.x = -2.9 + 3.6 * u; if (boss) q.armL.rotation.x = -2.9 + 3.6 * u; q.body.rotation.x = -0.15 + 0.6 * u; place();
        if (u >= 1) { slam = true; const hx = hold.x, hz = hold.z, hy = gy(hx, hz); snd('boom'); S.shake(boss ? 0.8 : 0.45, boss ? 1.2 : 0.8);
          crater(hx, hz, boss ? 5.2 : 3.2); crack(hx, hz, boss ? 14 : 8, boss ? 14 : 9); VF().ringWave(hx, hz, 1, boss ? 17 : 10, C1, 0.7); VF().burst(hx, hy + 1, hz, { n: boss ? 60 : 34, speed: boss ? 14 : 10, life: 1.0, s0: 1.5, s1: 0.06, c0: C3, c1: C2, g: 9 }); VF().burst(hx, hy + 0.4, hz, { n: 22, speed: 7, life: 0.9, s0: 1, s1: 0.05, c0: 0x6a7a88, c1: 0x2a3238 });
          if (!tgt.dead) { if (boss) { hit(tgt, 8.5, 'ice', { slow: { t: 3, f: 0.6 } }, { x: P.pos.x, z: P.pos.z }); } else hit(tgt, 7, 'ice', { freeze: 1.5 }, { x: P.pos.x, z: P.pos.z }); }
          near(hx, hz, boss ? 11 : 6).forEach(function (o) { if (o !== tgt) hit(o, boss ? 3.5 : 2.4, 'ice', { stun: 0.8 }, { x: hx, z: hz }); }); } }
    }, function () { lift = 0; GL.busy = false; P.locked = false; });
    return 10;
  }
  function crater(x, z, R) {   // lubang benturan: cakram gelap + bibir batu es (dibersihkan setelah beberapa detik)
    const y = gy(x, z) + 0.06, g = new T.Group(); mk('cyl', new T.MeshBasicMaterial({ color: 0x03121c, transparent: true, opacity: 0.92, depthWrite: false }), R, 0.04, R, 0, 0, 0, g);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; mk('box', iceM(0x9ad0e8, 0x1a5a88), 0.9, rnd(0.4, 0.9), 0.7, Math.cos(a) * R, 0.2, Math.sin(a) * R, g).rotation.y = -a; }
    g.position.set(x, y, z); fxObj(g, 6, function (k) { g.position.y = y - Math.max(0, k - 0.8) * 1.4; g.children[0].material.opacity = 0.92 * (1 - Math.max(0, k - 0.75) * 4); });
  }
  /* ---- Golem Ult: Absolute Zero Prison ---- */
  function gAbsolute() {
    const P = PL(), g = B.golem, p = g.userData.p; if (GL.busy) return false; GL.busy = true; P.locked = true; S.C.Stats.iframe = Math.max(S.C.Stats.iframe, 4.5);
    const cx = P.pos.x, cz = P.pos.z, R = 17; snd('rumble'); S.shake(0.3, 1.2); toast('ABSOLUTE ZERO PRISON', 'good'); S.C.UI.banner && S.C.UI.banner('ABSOLUTE ZERO PRISON');
    const wall = new T.Group(), N = 26, ws = [];
    for (let i = 0; i < N; i++) { const a = i / N * TAU, h = 9 + (i % 3) * 3.5, s = mk('cone', iceM(0xcff4ff, 0x2a88c8), 2.1, h, 2.1, Math.cos(a) * R, gy(cx + Math.cos(a) * R, cz + Math.sin(a) * R) - cx * 0 - P.pos.y - h, Math.sin(a) * R, wall); s.userData.h = h; s.userData.y0 = gy(cx + Math.cos(a) * R, cz + Math.sin(a) * R) - P.pos.y; ws.push(s); }
    wall.position.set(cx, P.pos.y, cz); GM().scene.add(wall); const orb = mk('oct', glowM(C3, 0.9), 0.5, 0.7, 0.5, 0, 0, 0); orb.position.set(cx, P.pos.y + 3.6, cz); GM().scene.add(orb);
    const inside = near(cx, cz, R).filter(function (m) { return true; });
    inside.forEach(function (m) { m.stunT = Math.max(m.stunT || 0, 3.2); });
    let t = 0, boom = false; const G = GM(), fov0 = G.camera.fov;
    pose(4.0, function (k, q, tt) { q.armL.rotation.x = q.armR.rotation.x = -2.6 + Math.sin(tt * 3) * 0.1; q.body.rotation.x = -0.2; q.head.rotation.x = -0.4; });
    SK.fx(function (dt) {
      t += dt;
      ws.forEach(function (s, i) { const k = Math.min(1, Math.max(0, (t - i * 0.025) / 0.9)); s.position.y = s.userData.y0 - s.userData.h + s.userData.h * (1 - Math.pow(1 - k, 3)) * 1.0 + s.userData.h / 2 * 0; });
      const gk = Math.min(1, t / 2.6); orb.scale.setScalar(0.5 + gk * 3.2); orb.rotation.y += dt * 4; orb.position.set(cx, PL().pos.y + 3.6 + gk * 1.2, cz); G.camera.fov = fov0 - gk * 5; G.camera.updateProjectionMatrix();
      if (Math.random() < 0.7) { const a = rnd(0, TAU); emit(cx + Math.cos(a) * R * 0.9, PL().pos.y + rnd(0.5, 5), cz + Math.sin(a) * R * 0.9, { c0: C3, c1: C2, s0: 0.5, life: 0.8, vx: -Math.cos(a) * 9, vz: -Math.sin(a) * 9 }); }
      inside.forEach(function (m) { if (!m.dead && m.freezeT !== undefined && !(m.freezeT > 0) && t > 0.9 && !m._azf) { m._azf = 1; hit(m, 0.3, 'ice', { freeze: 3 }, { x: cx, z: cz }); } });
      if (!boom && t >= 3.0) { boom = true; snd('boom'); S.shake(0.8, 1.2); VF().flash('#cfeeff', 0.45, 0.6); VF().ringWave(cx, cz, 2, R + 6, C1, 1.0); VF().ringWave(cx, cz, 1, R, C3, 0.8); VF().burst(cx, PL().pos.y + 2, cz, { n: 80, speed: 16, life: 1.2, s0: 1.8, s1: 0.06, c0: C3, c1: C2, g: 4 });
        inside.forEach(function (m) { m._azf = 0; if (m.dead) return; if (isBoss(m)) { hit(m, 1, 'ice', null, { x: cx, z: cz }, Math.round(Math.min(m.maxHp * 0.14, 1e7)) + 400); m.freezeT = 6; m.stunT = Math.max(m.stunT || 0, 6); m.ccLock = Math.max(m.ccLock || 0, 12); if (J.Skills && J.Skills.shell) J.Skills.shell(m, 6); VF().burst(m.pos.x, m.pos.y + 3, m.pos.z, { n: 30, speed: 9, life: 0.9, s0: 1.4, s1: 0.06, c0: C3, c1: C2 }); }
          else { hit(m, 1, 'ice', null, { x: cx, z: cz }, Math.round(m.hp + m.maxHp + 50)); } });
        P.locked = false; endGolemSoon(); }
      if (t >= 4.2) { G.camera.fov = fov0; G.camera.updateProjectionMatrix(); GM().scene.remove(wall); disposeTree(wall); GM().scene.remove(orb); orb.material.dispose(); return true; }
      if (t > 3.2) { wall.children.forEach(function (s) { s.position.y -= dt * 7; }); orb.visible = false; }
      return false;
    });
    return 35;
  }
  function endGolemSoon() { GL.busy = false; if (SK.mode === 'golem') { SK.modeT = 0.01; } else golemOff(); }

  /* ================= DEFINISI & REGISTRASI ================= */
  const DEFS = SK.DEFS, Co = R.Combat;
  DEFS.blizzard = {
    '': { s1: { n: 'Frozen Piercer', cd: 8, mp: 14, fn: piercer }, s2: { n: 'Blizzard Rain', cd: 18, mp: 24, fn: rain }, s3: { n: 'Frozen Instinct', cd: 20, mp: 16, fn: instinct },
      ult: { n: 'Golem Transform', cd: 35, get mp() { return Co.ultCost(); }, fn: golemStart } },
    golem: { s1: { n: 'Frozen Breath', cd: 9, mp: 0, fn: gBreath }, s2: { n: 'Glacial Impact', cd: 8, mp: 0, fn: gImpact }, s3: { n: 'Titan Slam', cd: 10, mp: 0, fn: gTitan }, ult: { n: 'Absolute Zero', cd: 35, mp: 0, fn: gAbsolute }, ult2: null }
  };
  R.ELEMENTS.blizzard = { id: 'blizzard', name: 'Blizzard', color: C1, css: '#7fd8ff',
    basic: { name: 'Ice Bow', type: 'proj', mul: 1.05, speed: 46, size: 0.3, range: 20, cd: 0.4, mana: 0 },
    s1: { name: 'Frozen Piercer', type: 'proj', mul: 4.2, speed: 60, size: 0.5, range: 40, cd: 8, mana: 14, story: true },
    s2: { name: 'Blizzard Rain', type: 'proj', mul: 1, speed: 40, size: 0.4, range: 20, cd: 18, mana: 24, story: true },
    ult: { name: 'Golem Transform', type: 'aoe', at: 'self', radius: 12, mul: 1, delay: 0.5, cd: 35, mana: 40, story: true } };
  const cast0 = SK.cast; SK.cast = function (slot) {
    const Cm = S.C.Combat; if (Cm.element !== 'blizzard') return cast0(slot);
    const St = S.C.Stats, gm = !!B.golem && SK.mode === 'golem';
    if (!gm && B.golem) golemOff();
    if (slot === 'basic') { if (gm || B.busy || (GL.busy)) return true; return basic(); }
    const set = gm ? DEFS.blizzard.golem : DEFS.blizzard[''], df = set[slot]; if (!df) return true;
    if (B.busy || (gm && GL.busy)) return true;
    const k = 'blizzard:' + (gm ? 'golem' : '') + ':' + slot; if ((SK.cd[k] || 0) > 0) return true;
    if (!gm && slot === 's2' && B.rainT > 0) return true;
    if (St.mp < df.mp) { toast('Mana tidak cukup', 'warn'); S.C.UI.noMana && S.C.UI.noMana(slot); return true; }
    const r = df.fn(); if (r === false) return true;
    St.mp -= df.mp; PL().attackT = 0.3; const cd = typeof r === 'number' ? r : df.cd; SK.cd[k] = cd;
    if (!gm && slot === 'ult') SK.cd['blizzard::ult'] = 35;
    if (gm && slot === 'ult') SK.cd['blizzard::ult'] = Math.max(SK.cd['blizzard::ult'] || 0, 35);
    return true;
  };
  /* cooldown s3 mengikuti level secara otomatis (tampilan tombol) */
  const ui0 = SK.ui; SK.ui = function (e, s) { if (S.C.Combat.element === 'blizzard') DEFS.blizzard[''].s3.cd = B.instCd(); return ui0.call(SK, e, s); };

  const wu = S.worldUpdate; S.worldUpdate = function (dt) {
    wu(dt); freezeTick(dt); ensureBow(); arrowTick(dt); rainTick(dt); golemTick(dt);
    if (B.instinctT > 0) { B.instinctT -= dt; if (B.instinctT <= 0) { B.instinctT = 0; if (B.aura && B.aura.parent) { B.aura.parent.remove(B.aura); B.aura.material.dispose(); B.aura = null; } } }
    if (bowDraw > 0) bowDraw = Math.max(0, bowDraw - dt * 3.5);
    if (bow && bow.parent && bow.userData) { const u = bow.userData, pull = Math.sin(Math.min(1, bowDraw) * Math.PI) * 0.45; u.str.position.z = -0.3 - pull; u.nock.position.z = -0.3 - pull; u.str.scale.y = 1.3 + pull * 0.4; const P = PL(); if (P.attackT > 0 || bowDraw > 0) { P.parts.armL.rotation.x = -1.5; P.parts.armR.rotation.x = -1.2 - pull * 0.8; } }
    if (S.C.Combat.element !== 'blizzard' && B.golem) { SK.modeT = 0.01; }
  };
  B.reset = function () { B.busy = false; B.rainT = 0; B.instinctT = 0; B.arrows.forEach(function (a) { a.g.visible = false; B.pool.push(a.g); }); B.arrows.length = 0; if (B.golem) golemOff(); const P = PL(); if (P) { P.frozenT = 0; P.locked = false; } };
  const se0 = S.C.Combat.setElement; S.C.Combat.setElement = function (id, fromUser) { if ((B.busy || GL.busy) && fromUser) { toast('Tidak bisa ganti elemen saat skill Blizzard aktif', 'warn'); return; } const r = se0.apply(this, arguments); if (S.C.Combat.element !== 'blizzard' && B.golem) { SK.modeT = 0.01; } return r; };
  B.give = function () { if (!S.st.el.blizzard) S.grantElement('blizzard'); else S.C.Combat.setElement('blizzard', true); };
  const ul0 = S.unlockEls; S.unlockEls = function () { ul0.apply(this, arguments); if (S._ORDER && S.st && S.st.el && S.st.el.blizzard && S._ORDER.indexOf('blizzard') < 0) S._ORDER.push('blizzard'); };
  try { S.unlockEls(); } catch (e) { }
})();
