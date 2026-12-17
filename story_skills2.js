/* story_skills2.js - V1.4.0 Rework visual & mekanik skill Shadow / Light / Duality (model detail, tekstur, animasi). */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, S = J.Story;
  if (!S || !S.SK || !S.SK.U) return;
  const SK = S.SK, U = SK.U, H = S.H, B2 = S.B2, hyp = Math.hypot, TAU = H.TAU, rnd = H.rnd, glow = H.glow;
  const VF = function () { return J.VFX; }, Cx = function () { return S.C; }, PL = function () { return S.C.Player; }, GM = function () { return J.Game; };
  const emit = U.emit, snd = U.snd, hit = U.hit, near = U.near, isBoss = U.isBoss, pp = U.pp, gy = U.gy, fwd = U.fwd, face = U.face;
  const U2 = SK.U2 = {};
  const DEFS = SK.DEFS;

  /* ---------- tekstur prosedural (dibagi, di-cache) ---------- */
  const TX = {};
  function canvasTex(key, w, h, fn, rep) {
    if (TX[key]) return TX[key]; const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if (rep) t.repeat.set(rep[0], rep[1]); return TX[key] = t;
  }
  function scaleTex(key, base, line, glowc) {
    return canvasTex(key, 128, 128, function (x, w, h) {
      x.fillStyle = base; x.fillRect(0, 0, w, h);
      for (let j = 0; j < 8; j++) for (let i = -1; i < 8; i++) { const px = i * 16 + (j % 2) * 8, py = j * 16 + 8; x.beginPath(); x.arc(px, py, 9, 0, Math.PI); x.strokeStyle = line; x.lineWidth = 2; x.stroke(); x.fillStyle = 'rgba(255,255,255,0.04)'; x.fill(); }
      x.strokeStyle = glowc; x.globalAlpha = 0.35; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(rnd(0, w), 0); x.lineTo(rnd(0, w), h); x.lineWidth = 1; x.stroke(); } x.globalAlpha = 1;
    }, [2, 2]);
  }
  function energyTex(key, c1, c2) {   // pita energi vertikal (untuk pilar/laser) — offset dianimasikan
    return canvasTex(key, 64, 256, function (x, w, h) {
      const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, c1); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.globalAlpha = 0.9; for (let i = 0; i < 14; i++) { const px = rnd(8, w - 8), py = rnd(0, h), l = rnd(30, 90); const gg = x.createLinearGradient(0, py, 0, py + l); gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(0.5, c2); gg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gg; x.fillRect(px - 2, py, 4, l); }
    });
  }
  function featherTex(key, c1, c2) {
    return canvasTex(key, 64, 160, function (x, w, h) {
      x.clearRect(0, 0, w, h); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, c1); g.addColorStop(1, c2);
      x.fillStyle = g; x.beginPath(); x.moveTo(w / 2, 0); x.bezierCurveTo(w * 1.05, h * 0.18, w * 0.95, h * 0.7, w / 2, h); x.bezierCurveTo(w * 0.05, h * 0.7, -w * 0.05, h * 0.18, w / 2, 0); x.fill();
      x.strokeStyle = 'rgba(255,255,255,0.65)'; x.lineWidth = 2; x.beginPath(); x.moveTo(w / 2, 4); x.lineTo(w / 2, h - 2); x.stroke();
      x.lineWidth = 1; x.globalAlpha = 0.5; for (let i = 8; i < h - 8; i += 7) { x.beginPath(); x.moveTo(w / 2, i); x.lineTo(w * 0.12 + (i / h) * 8, i + 12); x.moveTo(w / 2, i); x.lineTo(w * 0.88 - (i / h) * 8, i + 12); x.stroke(); }
    });
  }
  function circleTex(key, c, c2) {
    return canvasTex(key, 256, 256, function (x, w, h) {
      x.clearRect(0, 0, w, h); x.strokeStyle = c; x.fillStyle = c; x.shadowColor = c; x.shadowBlur = 8; x.lineWidth = 3;
      [118, 100, 70].forEach(function (r, i) { x.beginPath(); x.arc(128, 128, r, 0, TAU); x.lineWidth = i === 1 ? 6 : 2.5; x.stroke(); });
      for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r1 = 102, r2 = 116; x.beginPath(); x.moveTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1); x.lineTo(128 + Math.cos(a + 0.12) * r2, 128 + Math.sin(a + 0.12) * r2); x.stroke(); }
      x.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU * 2; const px = 128 + Math.cos(a) * 68, py = 128 + Math.sin(a) * 68; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
      x.fillStyle = c2; x.globalAlpha = 0.16; x.beginPath(); x.arc(128, 128, 98, 0, TAU); x.fill();
    });
  }
  const lam = function (c, e, map) { return new T.MeshLambertMaterial({ color: c, emissive: e || 0, map: map || null }); };
  const addG = function (kind, m, sx, sy, sz, x, y, z, p) { const o = new T.Mesh(H.geo(kind), m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); if (p) p.add(o); return o; };
  const disposeTree = function (o) { o.traverse(function (c) { if (c.material) { const ms = Array.isArray(c.material) ? c.material : [c.material]; ms.forEach(function (m) { m.dispose(); }); } }); };
  /* objek sementara milik skill2 (dibuang otomatis, tidak ikut clearFx boss) */
  const tmp = [];
  function addTmp(o, life, fn) { GM().scene.add(o); const r = { o: o, life: life, t: 0, fn: fn }; tmp.push(r); return r; }
  function tmpTick(dt) { for (let i = tmp.length - 1; i >= 0; i--) { const r = tmp[i]; r.t += dt; let done = r.t >= r.life; if (r.fn && !done) { try { if (r.fn(r.t, dt, r.o) === true) done = true; } catch (e) { console.warn('tmp', e); done = true; } } if (done) { if (r.o.parent) r.o.parent.remove(r.o); disposeTree(r.o); tmp.splice(i, 1); } } }
  U2.clearTmp = function () { tmp.splice(0).forEach(function (r) { if (r.o.parent) r.o.parent.remove(r.o); disposeTree(r.o); }); };
  const slashPlane = function (color, w, h, tex) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, map: tex || null })); return m; };
  function crescent(color, r, arc, thick) {
    const g = new T.RingGeometry(r - thick, r, 20, 1, -arc / 2, arc); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    return m;
  }
  function streak(x, y, z, dx, dz, len, w, color, life) {   // goresan cahaya/bayangan yang memudar
    const m = slashPlane(color, w, len); m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(dx, dz); m.rotation.x = -Math.PI / 2 * 0 + 0; m.position.set(x, y, z);
    const ang = Math.atan2(dx, dz); m.rotation.set(Math.PI / 2, 0, 0); const g = new T.Group(); g.add(m); g.rotation.y = ang; g.position.set(x, y, z); m.position.set(0, 0, len / 2); m.rotation.set(Math.PI / 2, 0, 0); m.rotation.x = Math.PI / 2; m.rotation.z = 0;
    addTmp(g, life, function (t) { m.material.opacity = 0.9 * (1 - t / life); m.scale.x = 1 - 0.6 * (t / life); });
  }
  function smokePuff(x, y, z, s, a) { emit(x, y, z, { c0: 0x14081f, c1: 0x3a1a6a, s0: s || 1.6, s1: (s || 1.6) * 1.8, life: 0.9, vy: 0.9, add: false, a0: a == null ? 0.55 : a, drag: 1.2 }); }

  /* =====================================================
     MODEL: tangan bayangan (5 jari + cakar)
     ===================================================== */
  function buildHand() {
    const g = new T.Group(), skin = lam(0x0a0614, 0x1a0a38, scaleTex('sc_sh', '#0b0716', '#3a1a7a', '#9a4cff')), gl = glow(0x9a4cff, 0.8), claw = lam(0xd8cfff, 0x3a2a6a);
    addG('box', skin, 1.3, 0.34, 1.35, 0, 0, 0, g);                                   // telapak
    addG('sph', skin, 0.86, 0.5, 0.9, 0, 0, -0.5, g);                                // pangkal tangan
    const wrist = addG('cone', glow(0x7a2cff, 0.7), 0.7, 1.6, 0.7, 0, 0, -1.5, g); wrist.rotation.x = -Math.PI / 2;   // asap pergelangan
    const fingers = [];
    const mk = function (x, z0, lens, rotY, thumb) {
      const root = new T.Group(); root.position.set(x, 0.02, z0); root.rotation.y = rotY; g.add(root); const piv = []; let parent = root;
      lens.forEach(function (L, i) { const p = new T.Group(); p.position.z = i === 0 ? 0 : lens[i - 1]; parent.add(p); const w = 0.3 - i * 0.05; const seg = addG('box', skin, w, w * 0.9, L, 0, 0, L / 2, p); addG('box', gl, w * 0.45, 0.03, L * 0.9, 0, w * 0.46, L / 2, p); addG('sph', skin, w * 0.62, w * 0.6, w * 0.62, 0, 0, 0, p); piv.push(p); parent = p; });
      const last = piv[piv.length - 1], Ll = lens[lens.length - 1]; const cl = addG('cone', claw, 0.12, 0.7, 0.12, 0, 0, Ll + 0.28, last); cl.rotation.x = Math.PI / 2 + 0.25; addG('cone', glow(0x9a4cff, 0.5), 0.17, 0.8, 0.17, 0, 0, Ll + 0.3, last).rotation.x = Math.PI / 2 + 0.25;
      fingers.push({ piv: piv, thumb: !!thumb });
    };
    mk(-0.48, 0.64, [0.62, 0.5, 0.4], 0.06); mk(-0.16, 0.66, [0.74, 0.58, 0.46], 0.02); mk(0.16, 0.66, [0.8, 0.6, 0.48], -0.02); mk(0.48, 0.64, [0.66, 0.5, 0.4], -0.06); mk(0.68, 0.0, [0.6, 0.5], -0.9, true);
    g.userData.curl = function (k) { fingers.forEach(function (f) { f.piv.forEach(function (p, i) { p.rotation.x = k * (f.thumb ? 0.7 : 0.95 + i * 0.25); }); }); };
    g.userData.curl(0); return g;
  }
  U2.buildHand = buildHand;

  /* Skill 1 Shadow: tangan bayangan raksasa muncul dari energi gelap lalu mencakar */
  function shClaw() {
    const d = U.aimDir(), f = d.t ? d : fwd(), p = pp(); face(f); snd('hand');
    const hand = buildHand(); hand.scale.setScalar(0.01); const sx = p.x + f.x * 3, sz = p.z + f.z * 3, sy = p.y + 3.4;
    hand.position.set(sx, sy, sz); hand.rotation.y = Math.atan2(f.x, f.z); hand.rotation.x = 0.0; GM().scene.add(hand);
    const ring = slashPlane(0x7a2cff, 1, 1, circleTex('ct_sh', '#b06aff', '#4a1a9a')); ring.rotation.x = -Math.PI / 2; ring.position.set(sx, sy - 0.6, sz); GM().scene.add(ring);
    VF().burst(sx, sy, sz, { n: 18, speed: 6, life: 0.7, s0: 1.2, s1: 0.1, c0: 0x7a2cff, c1: 0x000000 });
    let t = 0, struck = false; const hitSet = new Set(), ang = Math.atan2(f.x, f.z);
    SK.fx(function (dt) {
      t += dt; let k;
      if (t < 0.4) { k = t / 0.4; const e = 1 - Math.pow(1 - k, 3); hand.scale.setScalar(0.1 + 2.3 * e); hand.userData.curl(0); hand.rotation.z = (1 - e) * 0.8; ring.scale.setScalar(6 * e); ring.material.opacity = 0.9 * (1 - k * 0.3); hand.position.set(p.x + f.x * 3, p.y + 3.4 + Math.sin(t * 20) * 0.1, p.z + f.z * 3); smokePuff(hand.position.x, hand.position.y - 0.5, hand.position.z, 1.5); }
      else if (t < 0.78) { k = (t - 0.4) / 0.38; const e = k * k * (3 - 2 * k); hand.position.set(sx + f.x * 14 * e, gy(sx + f.x * 14 * e, sz + f.z * 14 * e) + 2.4 + (1 - e) * 1.0, sz + f.z * 14 * e); hand.rotation.z = 0; hand.rotation.x = 0.35 * Math.sin(k * Math.PI); hand.userData.curl(Math.max(0, (k - 0.55) / 0.45)); ring.material.opacity *= 0.9;
        emit(hand.position.x, hand.position.y, hand.position.z, { c0: 0x9a4cff, c1: 0x000000, s0: 1.2, life: 0.4 });
        near(hand.position.x, hand.position.z, 3.4).forEach(function (m) { if (hitSet.has(m)) return; hitSet.add(m); hit(m, 3.0, 'shadow', { knock: 5, slow: { t: 3, f: 0.5 } }, { x: hand.position.x - f.x * 2, z: hand.position.z - f.z * 2 });
          for (let i = -1; i <= 1; i += 1) streak(m.pos.x + Math.cos(ang) * i * 0.7, m.pos.y + 1.4, m.pos.z - Math.sin(ang) * i * 0.7, Math.cos(ang) * 0.6 + f.x, -Math.sin(ang) * 0.6 + f.z, 3.2, 0.22, 0xb06aff, 0.35);
          VF().burst(m.pos.x, m.pos.y + 1.3, m.pos.z, { n: 14, speed: 6, life: 0.5, s0: 0.9, s1: 0.05, c0: 0xb06aff, c1: 0x000000 }); snd('sh_claw'); S.shake(0.15, 0.2); }); }
      else if (t < 1.25) { k = (t - 0.78) / 0.47; if (!struck) { struck = true; for (let i = -2; i <= 2; i++) streak(hand.position.x + Math.cos(ang) * i * 0.8, hand.position.y, hand.position.z - Math.sin(ang) * i * 0.8, f.x, f.z, 6, 0.25, 0xb06aff, 0.45); S.shake(0.2, 0.3); }
        hand.scale.setScalar(2.4 * (1 - k * 0.7)); hand.userData.curl(1); ring.material.opacity = 0; smokePuff(hand.position.x + rnd(-1, 1), hand.position.y, hand.position.z + rnd(-1, 1), 1.8); }
      else { VF().burst(hand.position.x, hand.position.y, hand.position.z, { n: 16, speed: 5, life: 0.7, s0: 1.4, s1: 0.1, c0: 0x2a0a5a, c1: 0x7a2cff, add: false }); GM().scene.remove(hand); GM().scene.remove(ring); disposeTree(hand); disposeTree(ring); return true; }
      return false;
    });
  }

  /* =====================================================
     MODEL: monster bayangan pelahap (rahang beranimasi)
     ===================================================== */
  function buildMaw() {
    const g = new T.Group(), skin = lam(0x07040e, 0x1a0a3a, scaleTex('sc_sh', '#0b0716', '#3a1a7a', '#9a4cff')), gl = glow(0xb06aff, 0.85), tooth = lam(0xe8e0ff, 0x4a3a7a), flesh = lam(0x3a0a3a, 0x8a1a6a);
    const body = addG('sph', skin, 1.9, 1.6, 2.3, 0, 1.6, 0, g);
    addG('sph', glow(0x7a2cff, 0.25), 2.5, 2.1, 2.9, 0, 1.6, 0, g);
    for (let i = 0; i < 5; i++) { const sp = addG('cone', skin, 0.28, 1.1, 0.28, 0, 2.9 - i * 0.04, -0.9 + i * 0.45, g); sp.rotation.x = -0.25; addG('cone', gl, 0.12, 0.8, 0.12, 0, 3.0 - i * 0.04, -0.9 + i * 0.45, g).rotation.x = -0.25; }
    const up = new T.Group(); up.position.set(0, 1.9, 1.5); g.add(up); addG('box', skin, 3.1, 0.7, 2.4, 0, 0.35, 0.8, up);
    for (let i = 0; i < 8; i++) { const t = addG('cone', tooth, 0.2, 0.75, 0.2, -1.3 + i * 0.37, -0.15, 1.9 - Math.abs(i - 3.5) * 0.1, up); t.rotation.x = Math.PI; }
    const lo = new T.Group(); lo.position.set(0, 1.55, 1.5); g.add(lo); addG('box', skin, 3.0, 0.55, 2.3, 0, -0.28, 0.8, lo); addG('box', flesh, 2.5, 0.12, 1.9, 0, 0.06, 0.8, lo);   // lidah
    for (let i = 0; i < 7; i++) addG('cone', tooth, 0.2, 0.65, 0.2, -1.1 + i * 0.37, 0.15, 1.85 - Math.abs(i - 3) * 0.1, lo);
    addG('box', flesh, 2.7, 0.1, 2.0, 0, -0.02, 0.8, up).position.y = 0.0;
    [-1, 1].forEach(function (s) { addG('sph', glow(0xff4fd8, 1), 0.26, 0.3, 0.26, s * 0.95, 2.75, 1.7, g); addG('box', skin, 0.8, 0.14, 0.3, s * 0.95, 3.0, 1.7, g).rotation.z = s * -0.35; });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; const tn = addG('cone', glow(0x2a0a5a, 0.8), 0.35, 2.2, 0.35, Math.cos(a) * 1.3, 0.5, Math.sin(a) * 1.3 - 0.7, g); tn.rotation.z = Math.cos(a) * 0.7; tn.rotation.x = Math.sin(a) * 0.7; }
    g.userData.up = up; g.userData.lo = lo; g.userData.body = body; return g;
  }
  U2.buildMaw = buildMaw;
  function shDevour() {
    const p = pp(), f = fwd(), x = p.x + f.x * 5, z = p.z + f.z * 5; face(f); snd('sh_roar');
    const g = buildMaw(); g.position.set(x, gy(x, z), z); g.scale.setScalar(0.01); GM().scene.add(g);
    const ring = slashPlane(0x7a2cff, 1, 1, circleTex('ct_sh', '#b06aff', '#4a1a9a')); ring.rotation.x = -Math.PI / 2; ring.position.set(x, gy(x, z) + 0.15, z); ring.scale.setScalar(9); GM().scene.add(ring);
    VF().ringWave(x, z, 1, 7, 0x7a2cff, 0.8); VF().burst(x, g.position.y + 1, z, { n: 26, speed: 8, life: 0.9, s0: 1.4, s1: 0.1, c0: 0x7a2cff, c1: 0x000000 });
    let t = 0, bite = 0.7, tg = null, biteT = 0; const lvl = Cx().Stats.level;
    SK.fx(function (dt) {
      t += dt; bite -= dt; biteT = Math.max(0, biteT - dt);
      const gs = t < 0.4 ? 1.0 * (1 - Math.pow(1 - t / 0.4, 3)) : (t > 2.6 ? Math.max(0.01, 1 - (t - 2.6) / 0.4) : 1); g.scale.setScalar(Math.max(0.01, gs)); ring.material.opacity = 0.8 * Math.min(1, gs);
      if (t >= 3.0) { VF().burst(g.position.x, g.position.y + 1.5, g.position.z, { n: 24, speed: 6, life: 0.8, s0: 1.6, s1: 0.1, c0: 0x2a0a5a, c1: 0x7a2cff, add: false }); snd('poof'); GM().scene.remove(g); GM().scene.remove(ring); disposeTree(g); disposeTree(ring); return true; }
      if (!tg || tg.dead) tg = U.prio(g.position.x, g.position.z, 40);
      if (tg) { const dx = tg.pos.x - g.position.x, dz = tg.pos.z - g.position.z, d = hyp(dx, dz) || 1; g.rotation.y += (Math.atan2(dx, dz) - g.rotation.y) * Math.min(1, dt * 8); if (d > 3.2) { g.position.x += dx / d * 13 * dt; g.position.z += dz / d * 13 * dt; } g.position.y = gy(g.position.x, g.position.z); ring.position.set(g.position.x, g.position.y + 0.15, g.position.z); }
      const open = biteT > 0 ? 0.9 * Math.sin((1 - biteT / 0.3) * Math.PI) : 0.18 + 0.12 * Math.sin(t * 7);
      g.userData.up.rotation.x = -open; g.userData.lo.rotation.x = open * 0.9; g.userData.body.scale.y = 1.6 + Math.sin(t * 8) * 0.06;
      if (Math.random() < 0.6) emit(g.position.x + rnd(-1.5, 1.5), g.position.y + 0.3, g.position.z + rnd(-1.5, 1.5), { c0: 0x7a2cff, c1: 0x000000, s0: 0.8, life: 0.7, vy: 2 });
      if (bite <= 0 && tg && hyp(tg.pos.x - g.position.x, tg.pos.z - g.position.z) < 4.4) {
        bite = 0.5; biteT = 0.3; snd('sh_claw'); S.shake(0.1, 0.15);
        VF().burst(tg.pos.x, tg.pos.y + 1, tg.pos.z, { n: 16, speed: 6, life: 0.5, s0: 1, s1: 0.05, c0: 0xff4fd8, c1: 0x2a0a5a });
        if (isBoss(tg)) hit(tg, 0, 'shadow', { slow: { t: 1, f: 0.7 } }, g.position, Math.round(170 + lvl * 9));
        else { hit(tg, 0, 'shadow', null, g.position, tg.maxHp + 99); VF().ringWave(tg.pos.x, tg.pos.z, 0.5, 3, 0x7a2cff, 0.4); }
        tg = null;
      }
      return false;
    });
  }

  /* Skill 3 Shadow: berubah menjadi asap hitam keunguan (bukan sekadar transparan) */
  let smokeCloud = null;
  function shSmoke() {
    SK.form = 'shadow'; SK.formT = 5; Cx().Stats.iframe = Math.max(Cx().Stats.iframe, 5); PL().boostT = 5; PL().boostF = 1.55; snd('abyss');
    const p = pp(); VF().burst(p.x, p.y + 1, p.z, { n: 34, speed: 7, life: 1.0, s0: 1.8, s1: 0.2, c0: 0x14081f, c1: 0x6a2aff, add: false });
    VF().ringWave(p.x, p.z, 0.5, 5, 0x7a2cff, 0.6); U.toast('Shadow Smoke: tubuh menjadi asap, tak bisa ditarget 5 detik', 'good');
  }
  function smokeTick(dt) {
    const want = SK.form === 'shadow' || SK.mode === 'entity', P = PL();
    if (SK.form === 'shadow') {
      if (!smokeCloud) { smokeCloud = new T.Group(); smokeCloud.userData.fxPart = true; for (let i = 0; i < 6; i++) { const s = new T.Mesh(H.geo('sph'), new T.MeshBasicMaterial({ color: i % 2 ? 0x2a0a4a : 0x0a0414, transparent: true, opacity: 0.7, depthWrite: false })); s.userData.i = i; smokeCloud.add(s); } P.model.add(smokeCloud); }
      const t = performance.now() / 1000; smokeCloud.children.forEach(function (s) { const i = s.userData.i, a = t * 2 + i * 1.05; s.position.set(Math.cos(a) * 0.55, 0.5 + i * 0.32 + Math.sin(t * 3 + i) * 0.1, Math.sin(a) * 0.55); s.scale.setScalar(0.62 + Math.sin(t * 4 + i) * 0.12); });
      const q = P.pos; smokePuff(q.x + rnd(-0.4, 0.4), q.y + rnd(0.2, 2.0), q.z + rnd(-0.4, 0.4), 1.7, 0.6); if (Math.random() < 0.7) emit(q.x + rnd(-0.5, 0.5), q.y + rnd(0.2, 2.0), q.z + rnd(-0.5, 0.5), { c0: 0x9a4cff, c1: 0x2a0a5a, s0: 0.45, life: 0.8, vy: 1.4 });
    } else if (smokeCloud) { P.model.remove(smokeCloud); disposeTree(smokeCloud); smokeCloud = null; }
  }

  /* =====================================================
     MODEL: kepala naga bayangan & naga penuh
     ===================================================== */
  function dragonMats() {
    return { skin: lam(0x0c0818, 0x1c0a40, scaleTex('sc_dr', '#0d0818', '#4a22a0', '#b06aff')), gl: glow(0xb06aff, 0.85), pink: glow(0xff4fd8, 1), bone: lam(0xe4dcff, 0x4a3a8a), dark: lam(0x05030a, 0x0a0420) };
  }
  function buildDragonHead(M) {
    const h = new T.Group(); const skull = new T.Group(); h.add(skull);
    addG('box', M.skin, 1.9, 1.35, 2.2, 0, 0, 0, skull);                                // tengkorak
    addG('box', M.skin, 1.35, 0.95, 1.9, 0, -0.1, 1.9, skull);                           // moncong
    addG('box', M.dark, 1.5, 0.12, 1.2, 0, 0.5, 1.4, skull);                             // punggung moncong
    [-1, 1].forEach(function (s) {
      addG('sph', M.pink, 0.3, 0.36, 0.3, s * 0.78, 0.35, 0.75, skull); addG('box', M.dark, 0.7, 0.16, 0.5, s * 0.78, 0.7, 0.75, skull).rotation.z = s * -0.4;   // mata + alis
      addG('sph', M.gl, 0.12, 0.12, 0.12, s * 0.28, 0.1, 2.85, skull);                                                                                        // lubang hidung
      let hx = s * 0.7, hy = 0.7, hz = -0.5; for (let i = 0; i < 4; i++) { const c = addG('cone', M.bone, 0.28 - i * 0.05, 1.0, 0.28 - i * 0.05, hx, hy, hz, skull); c.rotation.set(-0.7 - i * 0.18, 0, s * (0.5 + i * 0.12)); hx += s * 0.38; hy += 0.75 - i * 0.1; hz -= 0.5 + i * 0.12; } // tanduk
      for (let i = 0; i < 3; i++) addG('cone', M.bone, 0.14, 0.55, 0.14, s * 1.0, -0.1 + i * 0.15, 0.4 - i * 0.5, skull).rotation.z = s * -1.2;          // duri pipi
      const fin = addG('cone', M.gl, 0.12, 1.4, 0.9, s * 0.4, 0.4, -1.4, skull); fin.rotation.x = -1.2;                                                       // sirip
    });
    for (let i = 0; i < 5; i++) addG('cone', M.dark, 0.2, 0.55, 0.2, 0, 0.8, 1.7 - i * 0.55, skull);                                                          // sisik duri punggung
    const upper = new T.Group(); h.add(upper); for (let i = 0; i < 8; i++) { const t = addG('cone', M.bone, 0.13, 0.55, 0.13, (i % 2 ? 1 : -1) * (0.3 + (i >> 1) * 0.1), -0.65, 1.1 + i * 0.3, upper); t.rotation.x = Math.PI; }
    const jaw = new T.Group(); jaw.position.set(0, -0.55, 0.1); h.add(jaw);
    addG('box', M.skin, 1.5, 0.45, 2.7, 0, -0.1, 1.5, jaw); addG('box', M.dark, 1.1, 0.12, 2.2, 0, 0.14, 1.5, jaw); addG('box', lam(0x4a0a3a, 0x9a1a6a), 1.0, 0.08, 2.0, 0, 0.18, 1.5, jaw);
    for (let i = 0; i < 7; i++) addG('cone', M.bone, 0.13, 0.5, 0.13, (i % 2 ? 1 : -1) * (0.3 + (i >> 1) * 0.1), 0.35, 0.8 + i * 0.32, jaw);
    h.userData.jaw = jaw; h.userData.skull = skull; return h;
  }
  function buildNeck(M, n, r0) {
    const segs = []; const g = new T.Group();
    for (let i = 0; i < n; i++) { const r = r0 * (1 - i / n * 0.4); const s = new T.Group(); addG('sph', M.skin, r, r, r * 1.3, 0, 0, 0, s); addG('cone', M.dark, r * 0.22, r * 0.9, r * 0.22, 0, r * 0.95, 0, s); addG('sph', M.gl, r * 0.2, r * 0.2, r * 0.2, 0, r * 0.1, r * 0.9, s).visible = i % 3 === 0; g.add(s); segs.push(s); }
    return { g: g, segs: segs };
  }
  /* Entity Skill 2: Shadow Dragon (area bayangan luas, kepala naga muncul & melahap) */
  function shDragonArea() {
    const p = pp(), f = fwd(), cx = p.x + f.x * 7, cz = p.z + f.z * 7, R = 13; face(f); snd('sh_roar'); S.shake(0.25, 0.6); const baseY = gy(cx, cz);
    const circle = slashPlane(0x7a2cff, 1, 1, circleTex('ct_sh', '#b06aff', '#4a1a9a')); circle.rotation.x = -Math.PI / 2; circle.position.set(cx, baseY + 0.2, cz); circle.scale.setScalar(0.1); GM().scene.add(circle);
    const dark = new T.Mesh(new T.CircleGeometry(1, 40), new T.MeshBasicMaterial({ color: 0x030108, transparent: true, opacity: 0.0, depthWrite: false })); dark.rotation.x = -Math.PI / 2; dark.position.set(cx, baseY + 0.12, cz); dark.scale.setScalar(R); GM().scene.add(dark);
    const M = dragonMats(), head = buildDragonHead(M), neck = buildNeck(M, 9, 1.5); head.scale.setScalar(1.35); GM().scene.add(head); GM().scene.add(neck.g); head.visible = false; neck.g.visible = false;
    let t = 0, biteT = 0, nextBite = 1.3, tgt = null, lunge = 0, bossHit = false; const eaten = new Set(); const lvl = Cx().Stats.level; const C0 = { x: cx, z: cz };
    VF().ringWave(cx, cz, 1, R, 0x7a2cff, 1.0);
    SK.fx(function (dt) {
      t += dt; const grow = Math.min(1, t / 0.6); circle.scale.setScalar(R * 2.15 * grow); circle.rotation.z += dt * 0.5; circle.material.opacity = 0.9 * (t > 4.6 ? Math.max(0, 1 - (t - 4.6) / 0.6) : 1); dark.material.opacity = 0.55 * grow * (t > 4.6 ? Math.max(0, 1 - (t - 4.6) / 0.6) : 1);
      for (let i = 0; i < 3; i++) { const a = rnd(0, TAU), r = rnd(0, R); emit(cx + Math.cos(a) * r, baseY + 0.4, cz + Math.sin(a) * r, { c0: 0x9a4cff, c1: 0x000000, s0: 0.9, life: 0.9, vy: 2.5 }); }
      near(cx, cz, R).forEach(function (m) { m.status.slow = { t: 0.6, f: 0.45 }; });
      const rise = Math.max(0, Math.min(1, (t - 0.7) / 0.7)), fall = t > 4.4 ? Math.max(0, 1 - (t - 4.4) / 0.6) : 1, hgt = 9 * rise * fall;
      if (rise > 0 && fall > 0) {
        head.visible = neck.g.visible = true; if (!tgt || tgt.dead) tgt = U.prio(cx, cz, R + 2); if (tgt && hyp(tgt.pos.x - cx, tgt.pos.z - cz) > R + 2) tgt = null;
        let hx = cx, hz = cz, hy = baseY + hgt * 0.95 + 1.2; let faceA = head.rotation.y;
        if (lunge > 0) { lunge -= dt; const k = 1 - Math.max(0, lunge) / 0.45; const e = Math.sin(Math.min(1, k) * Math.PI); if (tgt) { hx = cx + (tgt.pos.x - cx) * e * 0.9; hz = cz + (tgt.pos.z - cz) * e * 0.9; hy = baseY + (hgt * 0.95 + 1.2) * (1 - e) + 1.8 * e; faceA = Math.atan2(tgt.pos.x - cx, tgt.pos.z - cz); } }
        else if (tgt) { const sway = Math.sin(t * 1.6) * 1.8; hx = cx + Math.sin(t * 1.3) * 1.2; hz = cz + Math.cos(t * 0.9) * 1.2; faceA = Math.atan2(tgt.pos.x - cx, tgt.pos.z - cz); hy += sway * 0.2; }
        head.position.set(hx, hy, hz); head.rotation.y += (faceA - head.rotation.y) * Math.min(1, dt * 7); head.rotation.x = lunge > 0 ? 0.55 : 0.2 + Math.sin(t * 2) * 0.05;
        const jawOpen = lunge > 0 ? 0.75 * Math.sin(Math.min(1, (1 - lunge / 0.45)) * Math.PI) : 0.2 + 0.1 * Math.sin(t * 5); head.userData.jaw.rotation.x = jawOpen;
        neck.segs.forEach(function (s, i) { const k = i / (neck.segs.length - 1); const nx = cx + (hx - cx) * k * k, nz = cz + (hz - cz) * k * k, ny = baseY + (hy - baseY - 0.6) * Math.pow(k, 0.8) + 0.4; s.position.set(nx + Math.sin(t * 2 + i) * 0.35 * (1 - k), ny, nz + Math.cos(t * 2 + i) * 0.35 * (1 - k)); s.rotation.y = faceA; });
        if (nextBite > 0) nextBite -= dt;
        if (nextBite <= 0 && tgt && lunge <= 0) { lunge = 0.45; nextBite = 0.8; biteT = 0; }
        if (lunge > 0 && lunge < 0.22 && tgt && !eaten.has(tgt)) {
          eaten.add(tgt); snd('sh_claw'); S.shake(0.2, 0.25); VF().burst(tgt.pos.x, tgt.pos.y + 1, tgt.pos.z, { n: 22, speed: 8, life: 0.6, s0: 1.2, s1: 0.05, c0: 0xff4fd8, c1: 0x2a0a5a });
          if (isBoss(tgt)) { if (!bossHit) { bossHit = true; hit(tgt, 0, 'shadow', null, { x: cx, z: cz }, 600); } } else hit(tgt, 0, 'shadow', null, { x: cx, z: cz }, tgt.maxHp + 99); tgt = null;
        }
        if (Math.random() < 0.5) emit(hx + rnd(-1, 1), hy + 0.5, hz + rnd(-1, 1), { c0: 0x9a4cff, c1: 0x1a0a2a, s0: 0.9, life: 0.6 });
      }
      if (t >= 5.0) { VF().burst(cx, baseY + 1, cz, { n: 30, speed: 7, life: 0.9, s0: 1.8, s1: 0.1, c0: 0x2a0a5a, c1: 0x7a2cff, add: false }); [circle, dark, head, neck.g].forEach(function (o) { GM().scene.remove(o); disposeTree(o); }); return true; }
      return false;
    }).cleanup = function () { [circle, dark, head, neck.g].forEach(function (o) { if (o.parent) o.parent.remove(o); disposeTree(o); }); };
  }

  /* Naga penuh untuk Entity Ultimate: kepala, tanduk, sisik, sayap, badan bergelombang */
  function buildDragonFull() {
    const M = dragonMats(), g = new T.Group(), head = buildDragonHead(M); head.scale.setScalar(2.3); head.position.set(0, 0, 8); g.add(head);
    const segs = []; for (let i = 0; i < 18; i++) { const r = 2.4 - i * 0.09; const s = new T.Group(); addG('sph', M.skin, r, r, r * 1.35, 0, 0, 0, s); addG('cone', M.dark, r * 0.2, r * 0.8, r * 0.2, 0, r * 0.95, 0, s); if (i % 2 === 0) addG('cone', M.gl, r * 0.12, r * 0.55, r * 0.12, 0, r * 1.15, 0, s); s.position.set(0, 0, 5.5 - i * 2.3); g.add(s); segs.push(s); }
    const wings = []; [-1, 1].forEach(function (sd) {
      const w = new T.Group(); w.position.set(sd * 2.2, 1.6, 2.5); g.add(w); const mem = glow(0x2a0a5a, 0.62), bone = M.skin;
      const arm = addG('cyl', bone, 0.28, 7.5, 0.28, sd * 3.6, 0.4, 0, w); arm.rotation.z = sd * -1.35;
      const tips = [[sd * 9.5, 3.4, -1.5], [sd * 10.8, 1.4, -4.8], [sd * 9.0, -1.0, -8.0], [sd * 5.2, -1.6, -8.4]];
      tips.forEach(function (tp) { const L = Math.hypot(tp[0], tp[1], tp[2]); const f = addG('cyl', bone, 0.13, L, 0.13, tp[0] / 2, tp[1] / 2, tp[2] / 2, w); f.lookAt(new T.Vector3(tp[0], tp[1], tp[2]).add(w.position)); f.rotateX(Math.PI / 2); addG('cone', M.bone, 0.18, 0.8, 0.18, tp[0], tp[1], tp[2], w).rotation.z = sd * -1.2; });
      const geo = new T.BufferGeometry(), v = []; const pts = [[0, 0, 0]].concat(tips, [[0, -0.4, -6]]); for (let i = 0; i < pts.length - 1; i++) v.push(0, 0, 0, pts[i][0], pts[i][1], pts[i][2], pts[i + 1][0], pts[i + 1][1], pts[i + 1][2]); geo.setAttribute('position', new T.Float32BufferAttribute(v, 3)); const mm = new T.Mesh(geo, mem); w.add(mm); w.userData.sd = sd; wings.push(w);
    });
    g.userData = { head: head, segs: segs, wings: wings, M: M };
    g.userData.anim = function (t, open) {
      segs.forEach(function (s, i) { s.position.x = Math.sin(t * 2.4 - i * 0.55) * (0.4 + i * 0.22); s.position.y = Math.sin(t * 1.9 - i * 0.4) * 0.4; s.rotation.y = Math.cos(t * 2.4 - i * 0.55) * 0.18; });
      wings.forEach(function (w) { w.rotation.z = w.userData.sd * Math.sin(t * 2.6) * 0.38; w.rotation.x = Math.sin(t * 2.6 + 0.6) * 0.12; });
      head.userData.jaw.rotation.x = open == null ? 0.22 + 0.1 * Math.sin(t * 3) : open; head.rotation.x = 0.1 + Math.sin(t * 1.5) * 0.05;
    };
    return g;
  }
  U2.buildDragonFull = buildDragonFull;

  /* =====================================================
     ENTITY: bentuk, tiga entitas, transformasi
     ===================================================== */
  function entityBody(name, hue) {
    const g = new T.Group(), sk = lam(0x08050f, hue, scaleTex('sc_sh', '#0b0716', '#3a1a7a', '#9a4cff')), gl = glow(0xb06aff, 0.9), cl = lam(0x120a22, 0x2a0a5a), eye = glow(0xff4fd8, 1);
    addG('sph', sk, 0.46, 0.5, 0.46, 0, 2.15, 0, g);                                                      // kepala
    const hood = addG('cone', cl, 0.62, 0.95, 0.62, 0, 2.55, -0.05, g); hood.rotation.x = -0.25;           // tudung
    addG('box', eye, 0.1, 0.06, 0.04, -0.13, 2.18, 0.4, g); addG('box', eye, 0.1, 0.06, 0.04, 0.13, 2.18, 0.4, g);
    addG('cyl', sk, 0.12, 0.2, 0.12, 0, 1.9, 0, g);                                                       // leher
    addG('cyl', sk, 0.45, 0.85, 0.34, 0, 1.4, 0, g); addG('cyl', gl, 0.2, 0.4, 0.05, 0, 1.45, 0.3, g);    // torso + inti
    [-1, 1].forEach(function (s) { addG('cone', sk, 0.2, 0.55, 0.2, s * 0.55, 1.95, 0, g).rotation.z = s * -0.5; });   // duri bahu
    const aL = new T.Group(), aR = new T.Group(); aL.position.set(-0.6, 1.8, 0); aR.position.set(0.6, 1.8, 0);
    [aL, aR].forEach(function (a) { addG('box', sk, 0.18, 0.55, 0.18, 0, -0.28, 0, a); const fo = new T.Group(); fo.position.y = -0.56; a.add(fo); addG('box', sk, 0.16, 0.5, 0.16, 0, -0.25, 0, fo); addG('box', sk, 0.2, 0.18, 0.24, 0, -0.56, 0, fo); for (let i = -1; i <= 1; i++) addG('cone', gl, 0.045, 0.28, 0.045, i * 0.065, -0.74, 0.04, fo); a.userData.fo = fo; g.add(a); });
    const blade = addG('box', glow(0xb06aff, 0.95), 0.07, 1.5, 0.2, 0, -1.2, 0.35, aR.userData.fo); addG('box', lam(0x0a0614, 0x2a0a5a), 0.12, 1.4, 0.1, 0, -1.2, 0.35, aR.userData.fo);
    for (let i = 0; i < 3; i++) { const r = addG('cone', cl, 0.7 - i * 0.12, 1.5, 0.5 - i * 0.08, 0, 0.55 - i * 0.05, 0, g); r.rotation.y = i * 0.9; r.rotation.x = Math.PI; r.position.y = 0.75 - i * 0.12; }   // jubah compang-camping
    const aura = addG('torus', glow(0x7a2cff, 0.6), 0.9, 0.9, 0.9, 0, 0.1, 0, g); aura.rotation.x = Math.PI / 2; aura.scale.z = 0.1;
    g.userData = { aL: aL, aR: aR, aura: aura, name: name }; return g;
  }
  function shTrio() {
    const p = pp(); snd('sh_clone'); const NAMES = ['Imam', 'Pikla', 'Yogi'];
    NAMES.forEach(function (nm, i) {
      const a = i / 3 * TAU, x = p.x + Math.cos(a) * 3, z = p.z + Math.sin(a) * 3, g = entityBody(nm, [0x3a1a8a, 0x2a1a6a, 0x4a1a7a][i]); g.position.set(x, gy(x, z), z); g.scale.setScalar(0.01); SK.add(g, 10.6);
      VF().ringWave(x, z, 0.5, 4, 0x7a2cff, 0.6); VF().burst(x, g.position.y + 1, z, { n: 22, speed: 6, life: 0.8, s0: 1.2, s1: 0.05, c0: 0x9a4cff, c1: 0x000000 });
      let t = 0, atk = 0.5 + i * 0.25, sw = 0, tg = null; const lab = document.createElement('div'); lab.style.cssText = 'position:fixed;pointer-events:none;z-index:4;color:#d9b8ff;font:bold 11px sans-serif;text-shadow:0 0 6px #7a2cff;transform:translate(-50%,-100%)'; lab.textContent = nm; document.body.appendChild(lab);
      SK.fx(function (dt) {
        t += dt; atk -= dt; sw = Math.max(0, sw - dt * 3.2); g.scale.setScalar(Math.min(1, t / 0.5) * 1.05);
        if (!tg || tg.dead) tg = U.nearest(g.position.x, g.position.z, 36); const pl = pp(); let gx = pl.x, gz = pl.z, stop = 3.4; if (tg) { gx = tg.pos.x; gz = tg.pos.z; stop = 2.1; }
        const dx = gx - g.position.x, dz = gz - g.position.z, d = hyp(dx, dz) || 1; if (d > stop) { g.position.x += dx / d * 9.5 * dt; g.position.z += dz / d * 9.5 * dt; }
        g.rotation.y += (Math.atan2(dx, dz) - g.rotation.y) * Math.min(1, dt * 10); g.position.y = gy(g.position.x, g.position.z) + 0.15 + Math.sin(t * 3 + i * 2) * 0.12; g.userData.aura.rotation.z += dt * 2;
        g.userData.aR.rotation.x = -1.3 + sw * 2.6; g.userData.aL.rotation.x = Math.sin(t * 6 + i) * 0.35 - 0.2; g.rotation.x = sw * 0.25;
        if (Math.random() < 0.5) emit(g.position.x + rnd(-0.4, 0.4), g.position.y + rnd(0.3, 2), g.position.z + rnd(-0.4, 0.4), { c0: 0x7a2cff, c1: 0x000000, s0: 0.5, life: 0.6, vy: 1.2 });
        if (tg && atk <= 0 && d < 3) { atk = 0.7; sw = 1; snd('sh_claw'); streak(tg.pos.x, tg.pos.y + 1.3, tg.pos.z, Math.sin(g.rotation.y) + 0.4, Math.cos(g.rotation.y), 2.8, 0.2, 0xb06aff, 0.3); VF().burst(tg.pos.x, tg.pos.y + 1.2, tg.pos.z, { n: 10, speed: 5, life: 0.4, s0: 0.8, s1: 0.05, c0: 0xb06aff, c1: 0xffffff }); hit(tg, 1.9, 'shadow', null, g.position); }
        const v = new T.Vector3(g.position.x, g.position.y + 3.2, g.position.z).project(GM().camera); lab.style.left = ((v.x * 0.5 + 0.5) * innerWidth) + 'px'; lab.style.top = ((-v.y * 0.5 + 0.5) * innerHeight) + 'px'; lab.style.display = v.z < 1 ? 'block' : 'none';
        if (t >= 10) { lab.remove(); VF().burst(g.position.x, g.position.y + 1, g.position.z, { n: 20, speed: 5, life: 0.7, s0: 1.4, s1: 0.05, c0: 0x2a0a5a, c1: 0x7a2cff, add: false }); snd('poof'); SK.kill(g); return true; }
        return false;
      }).cleanup = function () { lab.remove(); };
    });
  }

  /* gear entitas pada pemain (tanduk, mata, jubah roh) + animasi transformasi */
  let entGear = null;
  function entityGear(on) {
    const P = PL();
    if (on && !entGear) {
      entGear = new T.Group(); entGear.userData.fxPart = true; const sk = lam(0x08050f, 0x3a1a8a), gl = glow(0xb06aff, 0.9);
      [-1, 1].forEach(function (s) { let hx = s * 0.22, hy = 2.2, hz = 0; for (let i = 0; i < 3; i++) { const c = addG('cone', sk, 0.15 - i * 0.03, 0.55, 0.15 - i * 0.03, hx, hy, hz, entGear); c.rotation.z = s * -(0.4 + i * 0.3); hx += s * 0.2; hy += 0.4; } addG('box', glow(0xff4fd8, 1), 0.1, 0.06, 0.04, s * 0.11, 1.86, 0.25, entGear); addG('cone', gl, 0.14, 1.2, 0.14, s * 0.55, 1.9, -0.1, entGear).rotation.z = s * -0.6; });
      for (let i = 0; i < 3; i++) { const r = addG('cone', glow(0x2a0a5a, 0.65), 0.7 - i * 0.1, 1.6, 0.5, 0, 0.45, -0.1, entGear); r.rotation.x = Math.PI; r.rotation.y = i; }
      const ring = addG('torus', glow(0x7a2cff, 0.8), 0.95, 0.95, 0.95, 0, 0.12, 0, entGear); ring.rotation.x = Math.PI / 2; ring.scale.z = 0.1; entGear.userData.ring = ring; P.model.add(entGear);
    } else if (!on && entGear) { P.model.remove(entGear); disposeTree(entGear); entGear = null; }
    if (entGear) { entGear.userData.ring.rotation.z += 0.05; const q = P.pos; if (Math.random() < 0.8) emit(q.x + rnd(-0.5, 0.5), q.y + rnd(0.2, 2.2), q.z + rnd(-0.5, 0.5), { c0: 0x9a4cff, c1: 0x000000, s0: 0.6, life: 0.7, vy: 1.6 }); if (Math.random() < 0.4) smokePuff(q.x + rnd(-0.5, 0.5), q.y + 0.4, q.z + rnd(-0.5, 0.5), 1.4, 0.4); }
  }
  const shEntity0 = DEFS.shadow[''].ult.fn;
  DEFS.shadow[''].ult.fn = function () {
    shEntity0(); const p = pp(); snd('abyss');
    const col = addG('cyl', glow(0x7a2cff, 0.45), 2.6, 16, 2.6, p.x, p.y + 8, p.z); GM().scene.add(col); const col2 = addG('cyl', glow(0x000000, 0.8), 1.4, 16, 1.4, p.x, p.y + 8, p.z); col2.material.blending = T.NormalBlending; GM().scene.add(col2);
    addTmp(col, 1.6, function (t) { const k = t / 1.6; col.scale.set(2.6 * (1 - k * 0.7), 16, 2.6 * (1 - k * 0.7)); col.material.opacity = 0.45 * (1 - k); col.rotation.y += 0.2; });
    addTmp(col2, 1.6, function (t) { const k = t / 1.6; col2.scale.set(1.4 * (1 - k), 16, 1.4 * (1 - k)); col2.material.opacity = 0.8 * (1 - k); });
    for (let i = 0; i < 4; i++) setTimeout(function () { const q = pp(); VF().ringWave(q.x, q.z, 0.5, 4 + i * 3, i % 2 ? 0xff4fd8 : 0x7a2cff, 0.7); VF().burst(q.x, q.y + 1, q.z, { n: 20, speed: 8, life: 0.9, s0: 1.4, s1: 0.1, c0: 0x9a4cff, c1: 0x000000 }); S.shake(0.15, 0.3); }, i * 220);
  };

  /* =====================================================
     BASIC ATTACK: Shadow / Light / Duality
     ===================================================== */
  function shBasic() {
    if ((SK.cd.basic || 0) > 0) return true; SK.cd.basic = 0.4; const d = U.aimDir(), f = d.t ? d : fwd(), p = pp(); face(f); snd('sh_claw');
    const g = new T.Group(); addG('sph', glow(0x050208, 0.98), 0.5, 0.5, 0.5, 0, 0, 0, g); const r1 = addG('torus', glow(0xb06aff, 0.9), 0.7, 0.7, 0.7, 0, 0, 0, g), r2 = addG('torus', glow(0x7a2cff, 0.7), 0.95, 0.95, 0.95, 0, 0, 0, g); r2.rotation.x = 1.2;
    const pr = U.proj({ x: p.x + f.x * 1.4, z: p.z + f.z * 1.4, y: p.y + 1.4, dx: f.x, dz: f.z, v: 28, life: 0.7, r: 1.2, color: 0x7a2cff, size: 0.1, mul: 1.15, el: 'shadow', trail: true, color2: 0x1a0a2a, sk: { slow: { t: 1.2, f: 0.8 } } });
    pr.m.material.visible = false; pr.m.add(g); pr.m.scale.setScalar(1);
    SK.fx(function (dt) { if (!pr.m.parent) return true; r1.rotation.z += dt * 12; r2.rotation.z -= dt * 9; const q = pr.m.position; smokePuff(q.x, q.y, q.z, 0.8, 0.4); return false; });
    streak(p.x + f.x * 0.5, p.y + 1.4, p.z + f.z * 0.5, f.x, f.z, 3.2, 0.5, 0x7a2cff, 0.25);
    VF().burst(p.x + f.x * 1.2, p.y + 1.4, p.z + f.z * 1.2, { n: 8, speed: 4, life: 0.4, s0: 0.7, s1: 0.05, c0: 0xb06aff, c1: 0x000000 });
    return true;
  }
  function liBasic() {
    if ((SK.cd.basic || 0) > 0) return true; SK.cd.basic = 0.38; const d = U.aimDir(), f = d.t ? d : fwd(), p = pp(); face(f); snd('li_spear');
    const g = new T.Group(); addG('sph', glow(0xffffff, 1), 0.28, 0.28, 0.28, 0, 0, 0, g); addG('sph', glow(0xffd35a, 0.55), 0.6, 0.6, 0.6, 0, 0, 0, g); const st = addG('octa', glow(0xfff2b0, 0.9), 0.18, 0.18, 1.1, 0, 0, 0, g);
    const pr = U.proj({ x: p.x + f.x * 1.4, z: p.z + f.z * 1.4, y: p.y + 1.4, dx: f.x, dz: f.z, v: 34, life: 0.6, r: 1.1, color: 0xffd35a, size: 0.1, mul: 1.15, el: 'light', trail: true, color2: 0xffffff }); pr.m.material.visible = false; pr.m.add(g); pr.m.scale.setScalar(1); g.rotation.y = Math.atan2(f.x, f.z);
    SK.fx(function (dt) { if (!pr.m.parent) return true; st.rotation.z += dt * 14; const q = pr.m.position; if (Math.random() < 0.8) emit(q.x - f.x * 0.6, q.y, q.z - f.z * 0.6, { c0: 0xffe08a, c1: 0xffffff, s0: 0.45, life: 0.35 }); return false; });
    streak(p.x + f.x * 0.6, p.y + 1.4, p.z + f.z * 0.6, f.x, f.z, 3.6, 0.45, 0xffe08a, 0.22);
    VF().burst(p.x + f.x * 1.2, p.y + 1.4, p.z + f.z * 1.2, { n: 8, speed: 5, life: 0.4, s0: 0.6, s1: 0.05, c0: 0xffd35a, c1: 0xffffff });
    return true;
  }
  let swing = 0;
  function dualBasic() {
    if ((SK.cd.basic || 0) > 0) return true; SK.cd.basic = 0.36; const d = U.aimDir(), f = d.t ? d : fwd(), p = pp(); face(f); swing++; const left = swing % 2 === 0; snd(left ? 'sh_claw' : 'li_flash');
    PL().attackT = 0.3; const ang = Math.atan2(f.x, f.z);
    const cr = crescent(left ? 0x9a4cff : 0xb06aff, 2.6, 2.4, 0.5), cr2 = crescent(left ? 0x1a0a2a : 0x2a0a5a, 2.3, 2.2, 0.28); const grp = new T.Group(); grp.add(cr); grp.add(cr2); cr.rotation.x = cr2.rotation.x = -Math.PI / 2 + (left ? 0.5 : -0.5);
    grp.position.set(p.x + f.x * 1.3, p.y + 1.35, p.z + f.z * 1.3); grp.rotation.y = ang + Math.PI / 2 * 0 + (left ? 0.2 : -0.2); grp.rotation.z = left ? 0.25 : -0.25; cr.rotation.z = cr2.rotation.z = 0; grp.rotation.y = ang - Math.PI / 2; GM().scene.add(grp);
    addTmp(grp, 0.22, function (t) { const k = t / 0.22; grp.scale.setScalar(0.7 + k * 0.6); cr.material.opacity = 0.95 * (1 - k); cr2.material.opacity = 0.8 * (1 - k); grp.rotation.x = (left ? 1 : -1) * (k * 0.9 - 0.45); });
    near(p.x + f.x * 1.8, p.z + f.z * 1.8, 2.8).forEach(function (m) { const dx = m.pos.x - p.x, dz = m.pos.z - p.z, da = Math.atan2(dx, dz) - ang, dd = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))); if (dd < 1.15 && hyp(dx, dz) < 4.4) { hit(m, 1.7, left ? 'shadow' : 'light', { knock: 1.5 }, p); VF().burst(m.pos.x, m.pos.y + 1.3, m.pos.z, { n: 10, speed: 5, life: 0.4, s0: 0.8, s1: 0.05, c0: left ? 0x9a4cff : 0xffe08a, c1: 0xffffff }); streak(m.pos.x, m.pos.y + 1.3, m.pos.z, Math.sin(ang + 0.6), Math.cos(ang + 0.6), 2.4, 0.18, left ? 0xb06aff : 0xffe08a, 0.25); } });
    for (let i = 0; i < 6; i++) emit(p.x + f.x * (1 + i * 0.4), p.y + 1.3 + Math.sin(i) * 0.4, p.z + f.z * (1 + i * 0.4), { c0: 0xb06aff, c1: 0x000000, s0: 0.5, life: 0.4 });
    return true;
  }
  const cast0 = SK.cast; SK.cast = function (slot) {
    const el = Cx().Combat.element;
    if (slot === 'basic' && !SK.mode) { if (el === 'shadow') return shBasic(); if (el === 'light') return liBasic(); if (el === 'duality') return dualBasic(); }
    if (slot === 'basic' && SK.mode === 'entity') return shBasic();
    if (slot === 'basic' && SK.mode === 'daynight') return dualBasic();
    return cast0(slot);
  };

  /* =====================================================
     LIGHT: dash, perisai, supernova (6 pilar berputar), divine
     ===================================================== */
  function star(x, y, z, color, life, size) {
    const g = new T.Group(); for (let i = 0; i < 3; i++) { const p = slashPlane(color, size, size * 0.12); p.rotation.z = i * Math.PI / 3; g.add(p); } g.position.set(x, y, z); GM().scene.add(g);
    addTmp(g, life, function (t) { const k = t / life; g.scale.setScalar(0.3 + k * 1.4); g.children.forEach(function (c) { c.material.opacity = 0.95 * (1 - k); }); g.quaternion.copy(GM().camera.quaternion); g.rotateZ(t * 4); });
  }
  const liPrism0 = DEFS.light[''].s2.fn;
  DEFS.light[''].s2.fn = function () {
    const p0 = { x: pp().x, z: pp().z }, d = U.aimDir(), dir = d.t ? d : fwd(); const used = SK.prism ? SK.prism.n : 0;
    if (used >= 3) return false; liPrism0();
    star(p0.x, pp().y + 1.2, p0.z, 0xffffff, 0.4, 5); VF().flash('#fff6c8', 0.28, 0.2); VF().ringWave(p0.x, p0.z, 0.5, 5, 0xffe08a, 0.4);
    VF().burst(p0.x, pp().y + 1.2, p0.z, { n: 24, speed: 10, life: 0.5, s0: 1.2, s1: 0.05, c0: 0xffffff, c1: 0xffd35a });
    let t = 0, last = null; SK.fx(function (dt) {
      t += dt; const q = pp(); if (last) { const dx = q.x - last.x, dz = q.z - last.z, l = hyp(dx, dz); if (l > 0.3) { streak(last.x, q.y + 1.2, last.z, dx, dz, l + 1.2, 0.9, 0xffe08a, 0.45); streak(last.x, q.y + 1.2, last.z, dx, dz, l + 1.2, 0.35, 0xffffff, 0.35); for (let i = 0; i < 3; i++) emit(q.x - dx * i * 0.3, q.y + rnd(0.5, 2), q.z - dz * i * 0.3, { c0: 0xfff2b0, c1: 0xffd35a, s0: 0.6, life: 0.6, tex: 'glow' }); } } last = { x: q.x, z: q.z };
      if (t > 0.3) { star(q.x, q.y + 1.2, q.z, 0xffe08a, 0.4, 4); VF().burst(q.x, q.y + 1.2, q.z, { n: 18, speed: 9, life: 0.5, s0: 1, s1: 0.05, c0: 0xffd35a, c1: 0xffffff }); snd('li_boom'); return true; } return false;
    });
  };
  const liShield0 = DEFS.light[''].s3.fn; let shieldFx = null;
  function buildShield() {
    const g = new T.Group(); g.userData.fxPart = true;
    const dome = new T.Mesh(new T.IcosahedronGeometry(1.9, 1), new T.MeshBasicMaterial({ color: 0xffe08a, wireframe: true, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false })); dome.position.y = 1.2; g.add(dome);
    const inner = addG('sph', glow(0xfff2b0, 0.16), 1.85, 1.85, 1.85, 0, 1.2, 0, g);
    const r1 = new T.Mesh(new T.RingGeometry(1.5, 2.0, 40), new T.MeshBasicMaterial({ map: circleTex('ct_li', '#ffe08a', '#ffd35a'), transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); r1.rotation.x = -Math.PI / 2; r1.position.y = 0.1; r1.scale.setScalar(1.4); g.add(r1);
    const orbit = []; for (let i = 0; i < 6; i++) { const c = addG('octa', glow(i % 2 ? 0xffffff : 0xffd35a, 0.95), 0.12, 0.32, 0.12, 0, 0, 0, g); orbit.push(c); }
    g.userData = { dome: dome, inner: inner, r1: r1, orbit: orbit, fxPart: true }; return g;
  }
  DEFS.light[''].s3.fn = function () {
    liShield0(); if (SK.shMesh) SK.shMesh.material.opacity = 0.0; if (shieldFx) { PL().model.remove(shieldFx); disposeTree(shieldFx); }
    shieldFx = buildShield(); PL().model.add(shieldFx); const p = pp(); star(p.x, p.y + 1.2, p.z, 0xffe08a, 0.5, 5); VF().ringWave(p.x, p.z, 0.5, 4, 0xffe08a, 0.6); VF().burst(p.x, p.y + 1, p.z, { n: 26, speed: 6, life: 0.8, s0: 1, s1: 0.05, c0: 0xffd35a, c1: 0xffffff });
  };
  function shieldTick(dt) {
    if (shieldFx && !(SK.shield > 0)) { PL().model.remove(shieldFx); disposeTree(shieldFx); shieldFx = null; return; } if (!shieldFx) return;
    const t = performance.now() / 1000, u = shieldFx.userData; u.dome.rotation.y += dt * 0.6; u.dome.rotation.x += dt * 0.25; u.dome.material.opacity = 0.3 + (SK.shield / 400) * 0.4 + Math.sin(t * 6) * 0.06; u.r1.rotation.z -= dt * 1.2;
    u.orbit.forEach(function (o, i) { const a = t * 2.2 + i * 1.047; o.position.set(Math.cos(a) * 1.7, 1.2 + Math.sin(t * 3 + i) * 0.8, Math.sin(a) * 1.7); o.rotation.y = a; });
    const q = PL().pos; if (Math.random() < 0.7) emit(q.x + rnd(-1.2, 1.2), q.y + 0.2, q.z + rnd(-1.2, 1.2), { c0: 0xffe08a, c1: 0xffffff, s0: 0.45, life: 0.9, vy: 2.2 });
  }

  /* Supernova: 6 pilar cahaya berputar mengelilingi area, boss beku sementara */
  function pillarMesh(tex) {
    const g = new T.Group();
    const m1 = new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, color: 0xffe9a0 });
    const outer = new T.Mesh(new T.CylinderGeometry(1.5, 1.9, 34, 14, 1, true), m1); outer.position.y = 17; g.add(outer);
    const core = addG('cyl', glow(0xffffff, 0.9), 0.55, 34, 0.55, 0, 17, 0, g);
    const base = new T.Mesh(new T.RingGeometry(1.4, 3.2, 28), new T.MeshBasicMaterial({ map: circleTex('ct_li', '#ffe08a', '#ffd35a'), transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); base.rotation.x = -Math.PI / 2; base.position.y = 0.2; g.add(base);
    const flare = addG('sph', glow(0xfff2b0, 0.6), 2.4, 1.0, 2.4, 0, 34, 0, g); g.userData = { outer: outer, base: base, flare: flare }; return g;
  }
  DEFS.light[''].ult.fn = function () {
    const dur = 16; SK.startModeLocal = true; U.startMode('supernova', dur); snd('li_nova'); Cx().UI.banner('SUPERNOVA LIGHT'); B2.env(0xfff2c0, 0xffefc8, 130, 520); B2.overlay('radial-gradient(ellipse at center, rgba(255,248,210,0) 45%, rgba(255,236,160,.32) 100%)', 1); VF().flash('#fff6c8', 0.5, 0.5); S.shake(0.3, 0.7);
    const p = pp(), cx = p.x, cz = p.z, R = 11, tex = energyTex('et_li', 'rgba(255,226,140,0.9)', '#ffffff'); const pil = [];
    for (let i = 0; i < 6; i++) { const g = pillarMesh(tex.clone()); g.userData.ph = i / 6 * TAU; g.userData.tex = g.userData.outer.material.map; g.userData.tex.needsUpdate = true; g.userData.tex.wrapS = g.userData.tex.wrapT = T.RepeatWrapping; GM().scene.add(g); pil.push(g); }
    VF().ringWave(cx, cz, 1, 16, 0xffe08a, 0.9); VF().ringWave(cx, cz, 1, 11, 0xffffff, 0.7);
    const disc = new T.Mesh(new T.CircleGeometry(R + 4, 48), new T.MeshBasicMaterial({ map: circleTex('ct_li', '#ffe08a', '#ffd35a'), transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); disc.rotation.x = -Math.PI / 2; disc.position.set(cx, gy(cx, cz) + 0.25, cz); GM().scene.add(disc);
    let t = 0, pulse = 1.0; const frozen = new Set();
    SK.pillarFx = SK.fx(function (dt) {
      t += dt; pulse -= dt; const ramp = Math.min(1, t / 1.0), out = t > dur - 1 ? Math.max(0, dur - t) : 1; disc.rotation.z += dt * 0.4; disc.material.opacity = 0.8 * ramp * out;
      pil.forEach(function (g, i) { const a = g.userData.ph + t * 0.95, r = R * ramp; const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; g.position.set(x, gy(x, z), z); g.scale.set(out, ramp * out + 0.001, out); g.userData.tex.offset.y -= dt * 1.5; g.userData.base.rotation.z += dt * 1.5; g.userData.flare.scale.set(2.4 + Math.sin(t * 6 + i) * 0.4, 1.0, 2.4 + Math.sin(t * 6 + i) * 0.4); if (Math.random() < 0.7) emit(x + rnd(-1, 1), g.position.y + rnd(0, 14), z + rnd(-1, 1), { c0: 0xffe08a, c1: 0xffffff, s0: 0.6, life: 0.8, vy: 3 });
        near(x, z, 3.6).forEach(function (m) { if ((m._pl || 0) > t - 0.5) return; m._pl = t; if (isBoss(m)) hit(m, 1.4, 'light', null, { x: x, z: z }); else hit(m, 0, 'light', null, { x: x, z: z }, m.maxHp + 99); }); });
      if (pulse <= 0) { pulse = 1.1; VF().ringWave(cx, cz, 1, R + 6, 0xffe08a, 0.6); near(cx, cz, R + 5).forEach(function (m) { if (isBoss(m)) hit(m, 1.1, 'light', null, { x: cx, z: cz }); else hit(m, 0, 'light', null, { x: cx, z: cz }, m.maxHp + 99); }); }
      near(cx, cz, R + 6).forEach(function (m) { if (isBoss(m)) { m.stunT = Math.max(m.stunT, 0.35); if (m.sb) m.sb.cast = null; frozen.add(m); if (Math.random() < 0.3) emit(m.pos.x + rnd(-2, 2), m.pos.y + rnd(0.5, 6), m.pos.z + rnd(-2, 2), { c0: 0xffffff, c1: 0xffe08a, s0: 0.6, life: 0.6, vy: 1.5 }); } });
      if (SK.mode !== 'supernova' || t >= dur) { frozen.forEach(function (m) { if (!m.dead) { m.stunT = 0; if (m.freezeT > 0) m.freezeT = 0; } }); pil.forEach(function (g) { GM().scene.remove(g); disposeTree(g); }); GM().scene.remove(disc); disposeTree(disc); return true; }
      return false;
    });
    SK.pillarFx.cleanup = function () { pil.forEach(function (g) { if (g.parent) g.parent.remove(g); disposeTree(g); }); if (disc.parent) disc.parent.remove(disc); };
  };

  /* Divine: sayap berbulu, animasi terbang, laser mengalir, ultimate lebih megah */
  function buildWing(sd) {
    const w = new T.Group(); const layers = [{ n: 8, len: 3.6, w: 0.55, y: 0, c1: '#ffffff', c2: '#ffe08a', spread: 1.5 }, { n: 7, len: 2.6, w: 0.5, y: 0.25, c1: '#fffbe8', c2: '#ffd35a', spread: 1.35 }, { n: 7, len: 1.5, w: 0.42, y: 0.45, c1: '#ffffff', c2: '#fff2b0', spread: 1.2 }];
    const arm = addG('cyl', lam(0xf6e3a0, 0x8a6a20), 0.08, 2.4, 0.08, sd * 1.1, 0.5, 0, w); arm.rotation.z = sd * -1.25; w.userData.feathers = [];
    layers.forEach(function (L, li) { const tex = featherTex('ft' + li, L.c1, L.c2);
      for (let i = 0; i < L.n; i++) { const piv = new T.Group(); piv.position.set(sd * (0.25 + i * 0.12), 0.3 + L.y, -0.02 * li); const ang = -0.1 - (i / (L.n - 1)) * L.spread; piv.rotation.z = sd * ang; piv.userData.base = piv.rotation.z; piv.userData.ph = i * 0.18 + li * 0.35;
        const fm = new T.Mesh(new T.PlaneGeometry(L.w, L.len), new T.MeshBasicMaterial({ map: tex, transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, color: 0xffffff })); fm.position.y = -L.len / 2 * 0 + L.len / 2; fm.rotation.z = 0; piv.add(fm); piv.rotation.z = sd * ang + sd * Math.PI / 2 * 0; fm.position.set(0, L.len / 2, 0); piv.rotation.z = sd * (Math.PI / 2 - 0.1 + ang * 0.9 + 0) * -1 + sd * 0; piv.userData.base = piv.rotation.z; w.add(piv); w.userData.feathers.push(piv); } });
    w.userData.s = sd; return w;
  }
  const liDivine0 = DEFS.light[''].ult2.fn;
  DEFS.light[''].ult2.fn = function () {
    liDivine0(); const D = SK.divine; if (!D) return;
    while (D.wings.children.length) { const c = D.wings.children[0]; D.wings.remove(c); disposeTree(c); }
    [-1, 1].forEach(function (sd) { D.wings.add(buildWing(sd)); }); D.wings.position.set(0, 1.45, -0.35);
    const p = pp(); star(p.x, p.y + 1.5, p.z, 0xffffff, 0.8, 8); for (let i = 0; i < 3; i++) setTimeout(function () { const q = pp(); VF().ringWave(q.x, q.z, 0.5, 5 + i * 3, 0xffe08a, 0.7); VF().burst(q.x, q.y + 1.5, q.z, { n: 24, speed: 9, life: 0.9, s0: 1.2, s1: 0.1, c0: 0xffe08a, c1: 0xffffff }); }, i * 200);
  };
  let lean = 0, lastP = null;
  function divineFlyTick(dt) {
    const D = SK.divine, P = PL(); if (!D || SK.mode !== 'divine') { if (P.model && P.model.rotation.x !== 0 && lastP) { P.model.rotation.x = 0; } lastP = null; return; }
    const t = performance.now() / 1000; D.wings.children.forEach(function (w) { const sd = w.userData.s; const flap = Math.sin(t * 7), down = flap > 0 ? flap : flap * 0.6; w.rotation.y = sd * (0.25 + down * 0.35); w.rotation.z = sd * (0.2 + down * 0.45);
      w.userData.feathers.forEach(function (f) { const rip = Math.sin(t * 7 - f.userData.ph * 2.2) * 0.12; f.rotation.z = f.userData.base + sd * rip; }); });
    const q = P.pos; let sp = 0; if (lastP) sp = hyp(q.x - lastP.x, q.z - lastP.z) / Math.max(dt, 1e-3); lastP = { x: q.x, z: q.z };
    const tgt = Math.min(0.75, sp * 0.045); lean += (tgt - lean) * Math.min(1, dt * 6); if (P.model) P.model.rotation.x = lean;
    if (P.parts) { P.parts.legL.rotation.x = 0.25 + lean * 0.9 + Math.sin(t * 5) * 0.08; P.parts.legR.rotation.x = 0.35 + lean * 0.9 + Math.sin(t * 5 + 1) * 0.08; P.parts.armL.rotation.x = -0.5 - lean * 0.6; P.parts.armR.rotation.x = P.attackT > 0 ? P.parts.armR.rotation.x : -0.5 - lean * 0.6; }
    if (P.model) P.model.position.y = P.pos.y + Math.sin(t * 3) * 0.12;
    D.halo[0].position.y = 2.55 + Math.sin(t * 3) * 0.04;
    if (sp > 3 && Math.random() < 0.9) { streak(q.x, q.y + 1.2, q.z, q.x - (lastP ? lastP.x : q.x) + 0.001, 0.001, 3, 0.3, 0xffe08a, 0.3); }
    emit(q.x + rnd(-0.6, 0.6), q.y + rnd(0.3, 2.4), q.z + rnd(-0.6, 0.6), { c0: 0xffe08a, c1: 0xffffff, s0: 0.5, life: 0.7, vy: -0.4 });
  }
  const dvVortex2 = function () {
    const P = PL(), p = P.pos, f = fwd(), d = U.aimDir(), dir = d.t ? d : f; face(dir); snd('li_laser_charge'); S.shake(0.15, 0.8);
    const rings = [0, 1, 2].map(function (i) { return addG('torus', glow(i % 2 ? 0xffffff : 0xffe08a, 0.85), 1, 1, 0.14, 0, 0, 0); }); const core = addG('sph', glow(0xffffff, 0.9), 0.3, 0.3, 0.3, 0, 0, 0); const holder = new T.Group(); rings.forEach(function (r) { holder.add(r); }); holder.add(core); GM().scene.add(holder);
    const tex = energyTex('et_beam', 'rgba(255,226,140,0.95)', '#ffffff').clone(); tex.needsUpdate = true; tex.wrapS = tex.wrapT = T.RepeatWrapping;
    let t = 0, fired = false, beam = null, bt = 0; const stamp = {};
    SK.fx(function (dt) {
      t += dt; const q = pp(), ox = q.x + dir.x * 1.8, oz = q.z + dir.z * 1.8, oy = q.y + 1.7; holder.position.set(ox, oy, oz); holder.rotation.y = Math.atan2(dir.x, dir.z);
      const sc = 0.7 + Math.min(t, 0.9) * 1.6; rings.forEach(function (r, i) { r.scale.set(sc * (1 - i * 0.2), sc * (1 - i * 0.2), 0.14); r.rotation.z += dt * (8 + i * 5) * (i % 2 ? -1 : 1); }); core.scale.setScalar(0.3 + t * 0.7);
      for (let i = 0; i < 3; i++) { const a = rnd(0, TAU), r = rnd(1.5, 3); emit(ox + Math.cos(a) * r * Math.cos(Math.atan2(dir.x, dir.z) + Math.PI / 2), oy + Math.sin(a) * r, oz + Math.cos(a) * 0 + Math.sin(a) * 0 + (-Math.sin(Math.atan2(dir.x, dir.z) + Math.PI / 2)) * Math.cos(a) * r * -1, { c0: 0xffe08a, c1: 0xffffff, s0: 0.5, life: 0.35, vx: (ox - (ox + Math.cos(a) * r)) * 2.5, vy: -Math.sin(a) * r * 2.5 }); }
      if (t >= 0.9 && !fired) {
        fired = true; snd('li_laser'); VF().flash('#fff6c8', 0.25, 0.3); S.shake(0.4, 0.6); beam = new T.Group(); const bm = new T.MeshBasicMaterial({ map: tex, transparent: true, color: 0xffffff, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, opacity: 0.95 });
        const body = new T.Mesh(new T.CylinderGeometry(1.5, 1.2, 48, 16, 1, true), bm); body.rotation.x = Math.PI / 2; body.position.z = 24; beam.add(body); const cr = addG('cyl', glow(0xffffff, 0.95), 0.5, 48, 0.5, 0, 0, 24, beam); cr.rotation.x = Math.PI / 2; const gl2 = addG('cyl', glow(0xffd35a, 0.35), 2.8, 48, 2.8, 0, 0, 24, beam); gl2.rotation.x = Math.PI / 2;
        beam.position.set(ox, oy, oz); beam.rotation.y = Math.atan2(dir.x, dir.z); GM().scene.add(beam); beam.userData.tex = tex;
        VF().ringWave(q.x, q.z, 1, 22, 0xffe08a, 1.0); VF().ringWave(q.x, q.z, 1, 14, 0xffffff, 0.7);
        near(q.x, q.z, 22).forEach(function (m) { hit(m, 2.2, 'light', { knock: 8, stun: 0.8 }, q); });
      }
      if (beam) { bt += dt; tex.offset.y -= dt * 4; const w = 1 + Math.sin(bt * 40) * 0.08; beam.scale.set(w, w, 1); beam.children[0].material.opacity = 0.95 * (1 - bt / 0.8);
        for (let j = 1; j <= 8; j++) { const bx = ox + dir.x * j * 6, bz = oz + dir.z * j * 6; near(bx, bz, 3.4).forEach(function (m) { if (stamp[m.id || m.uid || 'k'] === m) return; const key = m.uid || m.id || (m._k = m._k || Math.random()); if (stamp[key]) return; stamp[key] = 1; hit(m, 4.2, 'light', { stun: 0.5 }, q); star(m.pos.x, m.pos.y + 1.4, m.pos.z, 0xffffff, 0.5, 4); VF().burst(m.pos.x, m.pos.y + 1.4, m.pos.z, { n: 22, speed: 9, life: 0.6, s0: 1.1, s1: 0.05, c0: 0xffe08a, c1: 0xffffff }); VF().ringWave(m.pos.x, m.pos.z, 0.5, 3.5, 0xffe08a, 0.4); }); }
        if (Math.random() < 0.8) emit(ox + dir.x * rnd(2, 40), oy + rnd(-1, 1), oz + dir.z * rnd(2, 40), { c0: 0xffffff, c1: 0xffd35a, s0: 0.5, life: 0.4 });
        if (bt >= 0.8) { GM().scene.remove(beam); disposeTree(beam); beam = null; } }
      if (t >= 1.8) { GM().scene.remove(holder); disposeTree(holder); if (beam) { GM().scene.remove(beam); disposeTree(beam); } return true; } return false;
    });
  };
  DEFS.light.divine.s2.fn = dvVortex2;
  const dvUlt0 = DEFS.light.divine.ult.fn;
  DEFS.light.divine.ult.fn = function () {
    dvUlt0(); const p = pp(); star(p.x, p.y + 2, p.z, 0xffffff, 1.2, 12);
    const rays = new T.Group(); for (let i = 0; i < 12; i++) { const r = slashPlane(0xffe08a, 1.2, 70); r.position.set(0, 35, 0); const h = new T.Group(); h.add(r); r.position.set(0, 35, 0); h.rotation.y = i / 12 * Math.PI; rays.add(h); } rays.position.set(p.x, p.y, p.z); GM().scene.add(rays);
    const halos = [0, 1, 2].map(function (i) { const h = new T.Mesh(new T.RingGeometry(5 + i * 4, 5.6 + i * 4, 48), new T.MeshBasicMaterial({ map: circleTex('ct_li', '#ffe08a', '#ffd35a'), transparent: true, color: 0xffffff, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); h.rotation.x = -Math.PI / 2; h.position.set(p.x, p.y + 20 + i * 3, p.z); GM().scene.add(h); return h; });
    addTmp(rays, 3.6, function (t) { rays.rotation.y += 0.02; rays.children.forEach(function (h) { h.children[0].material.opacity = 0.35 * (1 - t / 3.6); }); });
    halos.forEach(function (h, i) { addTmp(h, 3.6, function (t) { h.rotation.z += 0.03 * (i % 2 ? -1 : 1); h.material.opacity = 0.8 * (1 - t / 3.6); h.position.y += 0.02; }); });
  };

  /* =====================================================
     DUALITY: Sword Slash, Shadow Dash (klon pemain), Shadow Speed, Day and Night
     ===================================================== */
  let slashSide = 0;
  function swordSlash() {
    const d = U.aimDir(), f = d.t ? d : fwd(), p = pp(); face(f); slashSide++; const flip = slashSide % 2 ? 1 : -1; const ang = Math.atan2(f.x, f.z); PL().attackT = 0.35;
    [['shadow', 0, 0x9a4cff, 0x1a0a2a, 2.4], ['light', 0.14, 0xffe08a, 0xffffff, 2.9]].forEach(function (cfg) {
      setTimeout(function () {
        const q = pp(); snd(cfg[0] === 'light' ? 'li_flash' : 'sh_claw'); const grp = new T.Group(), c1 = crescent(cfg[2], 3.4, 2.5, 0.75), c2 = crescent(cfg[3], 3.0, 2.2, 0.32); c1.rotation.x = c2.rotation.x = -Math.PI / 2; grp.add(c1); grp.add(c2);
        grp.position.set(q.x + f.x * 1.4, q.y + 1.3, q.z + f.z * 1.4); grp.rotation.y = ang - Math.PI / 2; grp.rotation.z = flip * 0.6; GM().scene.add(grp);
        const pr = U.proj({ x: q.x + f.x * 1.4, z: q.z + f.z * 1.4, y: q.y + 1.3, dx: f.x, dz: f.z, v: 30, life: 0.55, r: 2.8, color: cfg[2], size: 0.1, mul: cfg[4], el: cfg[0], pierce: true, trail: true, color2: cfg[3], sk: cfg[0] === 'shadow' ? { slow: { t: 2, f: 0.6 } } : null,
          onHit: function (m) { VF().burst(m.pos.x, m.pos.y + 1.3, m.pos.z, { n: 16, speed: 7, life: 0.5, s0: 1, s1: 0.05, c0: cfg[2], c1: 0xffffff }); VF().ringWave(m.pos.x, m.pos.z, 0.4, 3, cfg[2], 0.35); for (let i = -1; i <= 1; i++) streak(m.pos.x, m.pos.y + 1.3 + i * 0.35, m.pos.z, Math.sin(ang + flip * 0.9), Math.cos(ang + flip * 0.9), 2.6, 0.16, cfg[2], 0.3); } });
        pr.m.material.visible = false; SK.fx(function (dt) { if (!pr.m.parent) { GM().scene.remove(grp); disposeTree(grp); return true; } grp.position.copy(pr.m.position); grp.scale.setScalar(1 + (pr.t || 0) * 0.5); c1.material.opacity = Math.max(0, 0.95 - pr.t * 1.4); c2.material.opacity = Math.max(0, 0.9 - pr.t * 1.6); return false; });
      }, cfg[1] * 1000);
    }); VF().ringWave(p.x, p.z, 0.5, 3, 0xb06aff, 0.3);
  }
  /* klon bayangan berbentuk pemain: clone model pemain asli, material hitam keunguan */
  function playerShadow(life, x, z, heading, base) {
    const P = PL(); if (!P.model) return null; const c = P.model.clone(true);
    const mt = new T.MeshLambertMaterial({ color: 0x0a0614, emissive: 0x3a1a8a, transparent: true, opacity: base || 0.55, depthWrite: false });
    const kill = []; c.traverse(function (n) { if (n.isMesh) { n.material = mt; n.castShadow = false; if (n.parent && n.parent.userData && n.parent.userData.fxPart) kill.push(n); } if (n.userData && n.userData.fxPart) kill.push(n); });
    kill.forEach(function (n) { if (n.parent) n.parent.remove(n); }); c.position.set(x, gy(x, z), z); c.rotation.y = heading; c.rotation.x = 0; c.scale.copy(P.model.scale);
    const edge = new T.Group(); c.traverse(function (n) { if (n.isMesh && n.geometry) { const e = new T.Mesh(n.geometry, new T.MeshBasicMaterial({ color: 0xb06aff, transparent: true, opacity: 0.0, blending: T.AdditiveBlending, depthWrite: false, side: T.BackSide })); e.position.copy(n.position); e.rotation.copy(n.rotation); e.scale.copy(n.scale).multiplyScalar(1.12); n.parent.add(e); edge.add(new T.Group()); n.userData.edge = e; } });
    GM().scene.add(c);
    addTmp(c, life, function (t) { const k = t / life; mt.opacity = (base || 0.55) * (1 - k); const cam = GM().camera.position, dd = hyp(cam.x - c.position.x, cam.z - c.position.z), near = dd < 10 ? 1 - dd / 10 : 0; c.traverse(function (n) { if (n.userData && n.userData.edge) n.userData.edge.material.opacity = (0.5 * near + 0.12) * (1 - k); }); c.position.y += 0.4 * 0.016; if (Math.random() < 0.5) emit(c.position.x + rnd(-0.4, 0.4), c.position.y + rnd(0.2, 2), c.position.z + rnd(-0.4, 0.4), { c0: 0x9a4cff, c1: 0x000000, s0: 0.45, life: 0.5, vy: 1.2 }); });
    return c;
  }
  U2.playerShadow = playerShadow;
  function shadowDash() {
    const p = pp(), d = U.aimDir(), dir = d.t ? d : fwd(); face(dir); snd('sh_clone'); const P = PL(); P.locked = true; Cx().Stats.iframe = Math.max(Cx().Stats.iframe, 0.4); SK.dashGhost = 0.35;
    const ang = Math.atan2(dir.x, dir.z); const hitS = new Set(); let t = 0, nextImg = 0, last = { x: p.x, z: p.z };
    VF().burst(p.x, p.y + 1, p.z, { n: 20, speed: 7, life: 0.6, s0: 1.2, s1: 0.05, c0: 0x9a4cff, c1: 0x000000 });
    SK.fx(function (dt) {
      t += dt; const q = P.pos, step = 58 * dt, nx = q.x + dir.x * step, nz = q.z + dir.z * step; if (gy(nx, nz) > 1) { q.x = nx; q.z = nz; } if (P.resolveCollisions) P.resolveCollisions(GM());
      nextImg -= dt; if (nextImg <= 0) { nextImg = 0.06; playerShadow(0.8, q.x - dir.x * 0.6, q.z - dir.z * 0.6, P.heading, 0.55); }
      const dx = q.x - last.x, dz = q.z - last.z, l = hyp(dx, dz); if (l > 0.2) { crescentTrail(last.x, q.y + 1.2, last.z, ang, 0x9a4cff); } last = { x: q.x, z: q.z };
      emit(q.x, q.y + 1, q.z, { c0: 0x7a2cff, c1: 0x000000, s0: 0.9, life: 0.5 });
      near(q.x, q.z, 2.6).forEach(function (m) { if (hitS.has(m)) return; hitS.add(m); hit(m, 2.0, 'shadow', { stun: 0.4 }, q); streak(m.pos.x, m.pos.y + 1.3, m.pos.z, dir.x + 0.5, dir.z, 2.6, 0.2, 0xb06aff, 0.3); VF().burst(m.pos.x, m.pos.y + 1.3, m.pos.z, { n: 12, speed: 6, life: 0.5, s0: 0.9, s1: 0.05, c0: 0xb06aff, c1: 0xffffff }); });
      if (t >= 0.2) { P.locked = false; VF().ringWave(q.x, q.z, 0.5, 4, 0x9a4cff, 0.45); for (let i = 0; i < 3; i++) setTimeout(function () { const r = pp(); playerShadow(0.9, r.x - dir.x * (1.5 + i * 1.5), r.z - dir.z * (1.5 + i * 1.5), P.heading, 0.5); }, 30); return true; }
      return false;
    }).cleanup = function () { P.locked = false; };
  }
  function crescentTrail(x, y, z, ang, color) {   // tebasan pedang yang ditinggalkan di belakang
    const grp = new T.Group(), c = crescent(color, 2.6, 2.2, 0.55); c.rotation.x = -Math.PI / 2; grp.add(c); grp.position.set(x, y, z); grp.rotation.y = ang + Math.PI / 2; grp.rotation.x = 0.4; GM().scene.add(grp);
    addTmp(grp, 0.4, function (t) { c.material.opacity = 0.9 * (1 - t / 0.4); grp.scale.setScalar(1 + t * 1.2); });
  }
  let speedFx = 0;
  function shadowSpeed() {
    const P = PL(); P.boostT = Math.max(P.boostT || 0, 7); P.boostF = 1.8; speedFx = 7; snd('abyss'); const p = pp(); VF().burst(p.x, p.y + 0.5, p.z, { n: 30, speed: 6, life: 0.9, s0: 2, s1: 0.2, c0: 0x14081f, c1: 0x6a2aff, add: false }); VF().ringWave(p.x, p.z, 0.5, 4, 0x7a2cff, 0.5); U.toast('Shadow Speed: kecepatan naik 7 detik', 'good');
  }
  function speedTick(dt) {
    if (speedFx <= 0) return; speedFx -= dt; const P = PL(), q = P.pos; if (P.boostT < 0.2 && speedFx > 0.2) P.boostT = 0.2;
    for (let i = 0; i < 2; i++) smokePuff(q.x + rnd(-0.6, 0.6), q.y + rnd(0.1, 1.2), q.z + rnd(-0.6, 0.6), 1.5, 0.35);
    if (Math.random() < 0.6) emit(q.x + rnd(-0.5, 0.5), q.y + rnd(0.3, 2), q.z + rnd(-0.5, 0.5), { c0: 0x9a4cff, c1: 0x1a0a2a, s0: 0.5, life: 0.7, vy: 1 });
    if (P.speed > 4 && P.parts) { const t = performance.now() / 1000; P.parts.legL.rotation.x += Math.sin(t * 22) * 0.25; P.parts.legR.rotation.x -= Math.sin(t * 22) * 0.25; }
  }

  /* Day and Night: langit/pencahayaan/bintang/bulan/matahari benar-benar berubah */
  const lights = []; let skyG = null;
  function captureLights() { lights.length = 0; GM().scene.traverse(function (o) { if (o.isLight) lights.push({ o: o, i: o.intensity, c: o.color.getHex(), g: o.groundColor ? o.groundColor.getHex() : null }); }); }
  function setLights(k, tint) { lights.forEach(function (l) { l.o.intensity = l.i * k; l.o.color.setHex(l.c).lerp(new T.Color(tint), Math.abs(1 - k) * 0.6); }); }
  function restoreLights() { lights.forEach(function (l) { l.o.intensity = l.i; l.o.color.setHex(l.c); if (l.g != null && l.o.groundColor) l.o.groundColor.setHex(l.g); }); lights.length = 0; }
  function buildSky() {
    const g = new T.Group(); const sg = new T.BufferGeometry(), a = []; for (let i = 0; i < 420; i++) { const th = rnd(0, TAU), ph = Math.acos(rnd(0.05, 1)), r = 190; a.push(r * Math.sin(ph) * Math.cos(th), r * Math.cos(ph), r * Math.sin(ph) * Math.sin(th)); } sg.setAttribute('position', new T.Float32BufferAttribute(a, 3));
    const stars = new T.Points(sg, new T.PointsMaterial({ color: 0xffffff, size: 2.4, transparent: true, opacity: 0, depthWrite: false, fog: false, sizeAttenuation: false })); g.add(stars);
    const moon = new T.Group(); moon.add(new T.Mesh(H.geo('sph'), new T.MeshBasicMaterial({ color: 0xeef2ff, fog: false, transparent: true, opacity: 0 }))); moon.children[0].scale.setScalar(14); const mh = new T.Mesh(new T.CircleGeometry(36, 24), new T.MeshBasicMaterial({ map: circleTex('ct_moon', '#9ab8ff', '#6a8cff'), transparent: true, opacity: 0, fog: false, blending: T.AdditiveBlending, depthWrite: false })); moon.add(mh); moon.userData.halo = mh; g.add(moon);
    const sun = new T.Group(); sun.add(new T.Mesh(H.geo('sph'), new T.MeshBasicMaterial({ color: 0xfff6c8, fog: false, transparent: true, opacity: 0 }))); sun.children[0].scale.setScalar(16); const sh = new T.Mesh(new T.CircleGeometry(60, 24), new T.MeshBasicMaterial({ map: circleTex('ct_sun', '#ffe08a', '#ffd35a'), transparent: true, opacity: 0, fog: false, blending: T.AdditiveBlending, depthWrite: false })); sun.add(sh); sun.userData.halo = sh; g.add(sun);
    g.userData = { stars: stars, moon: moon, sun: sun }; g.traverse(function (o) { o.frustumCulled = false; o.renderOrder = -10; }); return g;
  }
  let dn = null;
  function dayNight() {
    const dur = 32; U.startMode('daynight', dur); snd('abyss'); Cx().UI.banner('DAY AND NIGHT'); VF().flash('#fff', 0.45, 0.5); S.shake(0.3, 1.0); captureLights(); skyG = buildSky(); GM().scene.add(skyG);
    const p = pp(), cx = p.x, cz = p.z, R = 15;
    const half = function (a0, col) { const m = new T.Mesh(new T.CircleGeometry(R, 32, a0, Math.PI), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(cx, gy(cx, cz) + 0.22, cz); GM().scene.add(m); return m; };
    const dh = half(0, 0x5a1aff), lh = half(Math.PI, 0xffd35a); const ring = new T.Mesh(new T.RingGeometry(R - 0.5, R, 48), new T.MeshBasicMaterial({ map: circleTex('ct_dn', '#e0b8ff', '#e0b8ff'), transparent: true, color: 0xffffff, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(cx, gy(cx, cz) + 0.3, cz); GM().scene.add(ring);
    dn = { t: 0, dur: dur, phase: 'dusk', pulse: 1.0, flipped: false, cx: cx, cz: cz, R: R, dh: dh, lh: lh, ring: ring };
    snd('trans'); VF().ringWave(cx, cz, 1, R, 0xe0b8ff, 1.0);
  }
  function dayNightTick(dt) {
    if (!dn) return; const D = dn, P = PL(); D.t += dt; const night = D.t < D.dur / 2; const k = night ? Math.min(1, D.t / 3) : Math.min(1, (D.t - D.dur / 2) / 3); const ph = night ? 'night' : 'day';
    if (ph !== D.phase) { D.phase = ph; if (ph === 'night') { B2.env(0x060a22, 0x0a0e2e, 35, 300); setLights(0.38, 0x4a5aff); B2.overlay('radial-gradient(ellipse at center, rgba(0,0,30,0) 40%, rgba(10,0,40,.35) 100%)', 1); U.toast('MALAM: serangan Shadow diperkuat', 'good'); }
      else { B2.env(0xa8d8ff, 0xd8ecff, 150, 760); setLights(1.18, 0xfff2c0); B2.overlay('radial-gradient(ellipse at center, rgba(255,248,210,0) 50%, rgba(255,236,160,.25) 100%)', 1); U.toast('SIANG: serangan Light diperkuat', 'good'); VF().flash('#fff6c8', 0.3, 0.4); VF().ringWave(D.cx, D.cz, 1, D.R + 6, 0xffe08a, 0.8); near(D.cx, D.cz, D.R + 6).forEach(function (m) { U.hit(m, 3.5, 'light', { stun: 1 }, { x: D.cx, z: D.cz }); }); snd('li_boom'); S.shake(0.3, 0.6); } }
    if (D.t < 0.05 && !D.started) { D.started = true; B2.env(0x1a1030, 0x241838, 80, 380); }
    const sg = skyG; if (sg) { const u = sg.userData, c = GM().camera.position; sg.position.set(c.x, c.y, c.z); const nv = night ? k : 1 - k;
      u.stars.material.opacity = nv; u.moon.children[0].material.opacity = nv; u.moon.userData.halo.material.opacity = nv * 0.8; u.sun.children[0].material.opacity = 1 - nv; u.sun.userData.halo.material.opacity = (1 - nv) * 0.9;
      const ma = (night ? D.t / (D.dur / 2) : 1) * 1.0, ang = night ? 0.4 + D.t * 0.08 : 0.9; u.moon.position.set(Math.cos(ang) * 120, 80 + Math.sin(D.t * 0.1) * 6, Math.sin(ang) * 120); u.moon.lookAt(c.x, c.y, c.z);
      u.sun.position.set(-110, 70 + (night ? -40 : Math.min(40, (D.t - D.dur / 2) * 8)), 90); u.sun.lookAt(c.x, c.y, c.z); u.stars.rotation.y += dt * 0.02; }
    D.dh.material.opacity = (night ? 0.28 : 0.1) * Math.min(1, D.t / 1.5); D.lh.material.opacity = (night ? 0.1 : 0.3) * Math.min(1, D.t / 1.5); D.dh.rotation.z += dt * 0.35; D.lh.rotation.z += dt * 0.35; D.ring.rotation.z -= dt * 0.5;
    const q = P.pos; D.dh.position.set(q.x, gy(q.x, q.z) + 0.22, q.z); D.lh.position.copy(D.dh.position); D.ring.position.set(q.x, gy(q.x, q.z) + 0.3, q.z); D.cx = q.x; D.cz = q.z;
    D.pulse -= dt; if (D.pulse <= 0) { D.pulse = 1.4; const el = night ? 'shadow' : 'light', col = night ? 0x9a4cff : 0xffe08a; VF().ringWave(D.cx, D.cz, 1, D.R, col, 0.6); near(D.cx, D.cz, D.R).forEach(function (m) { U.hit(m, 1.5, el, null, { x: D.cx, z: D.cz }); VF().burst(m.pos.x, m.pos.y + 1.3, m.pos.z, { n: 10, speed: 5, life: 0.5, s0: 0.8, s1: 0.05, c0: col, c1: 0xffffff }); }); snd(night ? 'sh_claw' : 'li_flash'); }
    emit(q.x + rnd(-D.R, D.R), gy(q.x, q.z) + 0.5, q.z + rnd(-D.R, D.R), { c0: night ? 0x9a4cff : 0xffe08a, c1: 0xffffff, s0: 0.7, life: 1.0, vy: 2.5 });
    if (night) { P.boostT = Math.max(P.boostT || 0, 0.2); P.boostF = Math.max(P.boostF || 1, 1.25); } else { const st = Cx().Stats; if (Math.random() < dt * 1.5) st.hp = Math.min(st.maxHp, st.hp + st.maxHp * 0.004); }
  }
  function dayNightEnd() {
    if (!dn) return; [dn.dh, dn.lh, dn.ring].forEach(function (o) { GM().scene.remove(o); disposeTree(o); }); dn = null; if (skyG) { GM().scene.remove(skyG); disposeTree(skyG); skyG = null; }
    restoreLights(); B2.envRestore(); B2.overlay(null); SK.cd['duality::ult'] = Math.max(SK.cd['duality::ult'] || 0, 85);
  }
  SK.onModeEnd = function (m) { if (m === 'daynight') dayNightEnd(); if (m === 'entity') entityGear(false); if (m === 'divine') { const P = PL(); if (P.model) { P.model.rotation.x = 0; } lean = 0; } };

  /* ---------- pendaftaran DEFS ---------- */
  DEFS.shadow[''].s1 = { n: 'Shadow Claw', cd: 5, mp: 10, fn: shClaw };
  DEFS.shadow[''].s2 = { n: 'Devouring Shadow', cd: 12, mp: 20, fn: shDevour };
  DEFS.shadow[''].s3 = { n: 'Shadow Smoke', cd: 10, mp: 12, fn: shSmoke };
  DEFS.shadow.entity.s1 = { n: '3 Entitas', cd: 20, mp: 0, fn: shTrio };
  DEFS.shadow.entity.s2 = { n: 'Shadow Dragon', cd: 10, mp: 0, fn: shDragonArea };
  DEFS.duality[''].s1 = { n: 'Sword Slash', cd: 3, mp: 10, fn: swordSlash };
  DEFS.duality[''].s2 = { n: 'Shadow Dash', cd: 5, mp: 12, fn: shadowDash };
  DEFS.duality[''].s3 = { n: 'Shadow Speed', cd: 12, mp: 12, fn: shadowSpeed };
  DEFS.duality[''].ult = { n: 'Day & Night', cd: 3, mp: 45, fn: dayNight };
  DEFS.duality.daynight = { s1: DEFS.duality[''].s1, s2: DEFS.duality[''].s2, s3: DEFS.duality[''].s3, ult: null };
  delete DEFS.duality.eclipse;

  /* ---------- loop ---------- */
  const wu2 = S.worldUpdate; S.worldUpdate = function (dt) {
    wu2(dt); try { tmpTick(dt); smokeTick(dt); shieldTick(dt); divineFlyTick(dt); speedTick(dt); dayNightTick(dt); entityGear(SK.mode === 'entity'); } catch (e) { console.warn('skills2', e); }
  };
  const ea0 = SK.endAll; SK.endAll = function () { ea0(); U2.clearTmp(); dayNightEnd(); entityGear(false); speedFx = 0; if (smokeCloud) { PL().model.remove(smokeCloud); smokeCloud = null; } if (shieldFx) { PL().model.remove(shieldFx); shieldFx = null; } };
})();
