/* golem29.js - V2.9.0: MODEL & ANIMASI GOLEM BARU.
   J.Golem29.build(role, opts) -> { group, mats, parts }   (kaki di y=0, menghadap +Z; nama bagian kompatibel dgn animator lama)
   Tipe (opts.type): tempur (algojo berpedang besar), bara (vulkanik, retakan lava), kampiun (es berlapis emas), ice (Glaciox, brute es),
                     king (Raja Golem Es), guard (prajurit; opts.v 0..3 = 4 variasi). Peran lain (worker/merchant/smith/elder) memakai model lama.
   J.Golem29.animate(f, dt, st): jalan sungguhan (kaki bergantian + lutut, ayunan lengan berlawanan, goyang badan, hentakan kaki berat, transisi halus),
                     pose: sit/fall/lie/rise + stagger/kneel/collapse (kalah), serta override serangan (armL/armR/foreL/foreR/lean/twist/headX/swing). */
(function boot29g(n) {
  'use strict';
  const J = window.JKM; if (!(J && window.THREE)) { if ((n || 0) < 300) setTimeout(function () { boot29g((n || 0) + 1); }, 100); return; }
  const T = window.THREE, TAU = Math.PI * 2, G29 = J.Golem29 = { built: 0, steps: 0, types: ['tempur', 'bara', 'kampiun', 'ice', 'king', 'guard'] };
  const GEO = { box: new T.BoxGeometry(1, 1, 1), cone: new T.ConeGeometry(1, 1, 6), oct: new T.OctahedronGeometry(1, 0), cyl: new T.CylinderGeometry(1, 1, 1, 8), ico: new T.IcosahedronGeometry(1, 0) };
  function mesh(g, m, sx, sy, sz, x, y, z, par, rx, ry, rz) { const o = new T.Mesh(GEO[g], m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0); if (par) par.add(o); return o; }
  const glow = function (c, o) { return new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o == null ? 0.95 : o, blending: T.AdditiveBlending, depthWrite: false }); };
  const grp = function (par, x, y, z) { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); if (par) par.add(g); return g; };
  /* ---------- kerangka humanoid (dipakai semua tipe) ---------- */
  function rig(cfg, mats) {
    const M = function (c, e) { const m = new T.MeshLambertMaterial({ color: c, emissive: e == null ? 0x0a2c44 : e, flatShading: true }); m.userData.be = e == null ? 0x0a2c44 : e; mats.push(m); return m; };
    const A = M(cfg.A, cfg.eA), D = M(cfg.D, cfg.eD), bw = cfg.bw || 1, g = new T.Group(), p = { M: M, A: A, D: D, g: g };
    p.body = grp(g, 0, 1.45, 0); p.body.userData.h0 = 1.45;
    mesh('box', D, 0.95 * bw, 0.34, 0.62, 0, 0.02, 0, p.body); mesh('box', A, 0.78 * bw, 0.46, 0.52, 0, 0.0, 0, p.body);
    p.torso = grp(p.body, 0, 0.2, 0); mesh('box', A, 1.2 * bw, 1.0, 0.74, 0, 0.55, 0, p.torso);
    p.head = grp(p.torso, 0, 1.42, 0.05); mesh('box', cfg.headM || A, 0.5, 0.48, 0.48, 0, 0, 0, p.head); mesh('box', D, 0.3, 0.2, 0.3, 0, -0.32, -0.02, p.torso.parent === p.body ? p.head : p.head);
    [-1, 1].forEach(function (s) {
      const sd = s < 0 ? 'L' : 'R', arm = grp(p.torso, s * (0.64 * bw + 0.12), 1.0, 0); p['arm' + sd] = arm;
      mesh('box', A, 0.3 * (cfg.aw || 1), 0.72, 0.3 * (cfg.aw || 1), 0, -0.36, 0, arm);
      const fore = grp(arm, 0, -0.72, 0); p['fore' + sd] = fore; mesh('box', D, 0.33 * (cfg.aw || 1), 0.6, 0.33 * (cfg.aw || 1), 0, -0.3, 0, fore);
      const hand = grp(fore, 0, -0.66, 0); p['hand' + sd] = hand; mesh('box', cfg.fistM || A, 0.42 * (cfg.fist || 1), 0.4 * (cfg.fist || 1), 0.42 * (cfg.fist || 1), 0, -0.06, 0, hand);
      const leg = grp(g, s * 0.3 * bw, 1.45, 0); p['leg' + sd] = leg; mesh('box', A, 0.42 * bw, 0.8, 0.44, 0, -0.4, 0, leg);
      const shin = grp(leg, 0, -0.8, 0); p['shin' + sd] = shin; mesh('box', D, 0.36 * bw, 0.62, 0.38, 0, -0.3, 0, shin); mesh('box', cfg.footM || A, 0.46 * bw, 0.2, 0.66, 0, -0.58, 0.1, shin);
    });
    p.cape = grp(p.torso, 0, 1.0, -0.42);
    return p;
  }
  const AURA = function (p, c) { p.aura = mesh('oct', glow(c, 0.1), 1.5, 2.4, 1.5, 0, 0.6, 0, p.torso); };
  /* ---------- TEMPUR: algojo ksatria, pedang besar ---------- */
  function tempur(o, mats) {
    const p = rig({ A: 0x7c8aa0, D: 0x2c3646, eA: 0x0c1a2a, eD: 0x060c14, bw: 1.08, fist: 1.1 }, mats), M = p.M, Tm = M(0xb4bccc, 0x1a2230), Rd = M(0x7a1c26, 0x200408), W = glow(0xff5a5a, 0.95), Ic = glow(0x9fe8ff, 0.8), Bl = M(0xcad6e4, 0x30445c);
    mesh('box', Tm, 1.0, 0.78, 0.2, 0, 0.62, 0.42, p.torso); mesh('box', p.D, 0.14, 0.78, 0.22, 0, 0.62, 0.44, p.torso); [-1, 1].forEach(function (s) { mesh('box', Tm, 0.9, 0.14, 0.12, 0, 0.35 + s * 0.0, 0.46, p.torso); });
    mesh('box', Rd, 0.7, 1.1, 0.06, 0, -0.35, 0.46, p.body);   // tabard algojo
    const h = p.head; mesh('box', Tm, 0.62, 0.62, 0.58, 0, 0.02, 0, h); mesh('box', p.D, 0.5, 0.08, 0.04, 0, 0.04, 0.3, h); mesh('box', W, 0.46, 0.05, 0.03, 0, 0.04, 0.315, h); mesh('box', Tm, 0.1, 0.34, 0.66, 0, 0.42, 0, h); mesh('cone', Tm, 0.1, 0.3, 0.1, 0, 0.72, -0.1, h);
    [-1, 1].forEach(function (s) {
      const sh = grp(s < 0 ? p.armL : p.armR, 0, 0.1, 0); mesh('box', Tm, 0.74, 0.18, 0.74, s * 0.12, 0.08, 0, sh); mesh('box', p.D, 0.6, 0.14, 0.6, s * 0.14, 0.22, 0, sh); mesh('cone', Tm, 0.14, 0.5, 0.14, s * 0.3, 0.46, 0, sh, 0, 0, -s * 0.5); mesh('cone', Tm, 0.1, 0.36, 0.1, s * 0.0, 0.42, 0.22, sh, 0.4, 0, 0);
      mesh('box', Tm, 0.4, 0.34, 0.4, 0, -0.3, 0, s < 0 ? p.foreL : p.foreR); mesh('box', Tm, 0.5, 0.2, 0.5, 0, -0.08, 0, s < 0 ? p.shinL.parent === p.legL ? p.legL : p.legL : p.legR);   // gauntlet & lutut
      mesh('box', Tm, 0.46, 0.3, 0.1, 0, -0.62, 0.3, s < 0 ? p.shinL : p.shinR);
    });
    mesh('box', Tm, 0.5, 0.3, 0.6, 0, -0.15, 0.04, p.body); [-1, 1].forEach(function (s) { mesh('box', Tm, 0.24, 0.5, 0.5, s * 0.52, -0.2, 0, p.body); });
    const sw = grp(p.handR, 0, -0.02, 0.1); p.sword = sw; mesh('cyl', M(0x3a2a22), 0.06, 0.9, 0.06, 0, -0.2, 0, sw); mesh('box', Tm, 0.9, 0.12, 0.16, 0, 0.3, 0, sw); mesh('box', Bl, 0.34, 3.4, 0.09, 0, 2.1, 0, sw); mesh('box', Ic, 0.06, 3.3, 0.11, 0.16, 2.1, 0, sw); mesh('box', Ic, 0.06, 3.3, 0.11, -0.16, 2.1, 0, sw); mesh('cone', Bl, 0.34, 0.5, 0.09, 0, 4.0, 0, sw); mesh('oct', glow(0x7ad8ff, 0.9), 0.14, 0.2, 0.14, 0, -0.7, 0, sw);
    sw.rotation.x = -0.35; sw.rotation.z = 0; p.weapon = sw; AURA(p, 0x7ad8ff); return p;
  }
  /* ---------- BARA: vulkanik, retakan lava ---------- */
  function bara(o, mats) {
    const p = rig({ A: 0x3b2b2a, D: 0x1d1413, eA: 0x180804, eD: 0x0c0403, bw: 1.2, aw: 1.25, fist: 1.5, fistM: null }, mats), M = p.M, L = glow(0xff6a1a, 0.95), Lh = glow(0xffc040, 0.95), Rk = M(0x2a1d1c, 0x100604), Rk2 = M(0x4c3836, 0x1c0a06);
    p.lava = []; const lv = function (sx, sy, sz, x, y, z, par, rz) { const m = mesh('box', L, sx, sy, sz, x, y, z, par, 0, 0, rz || 0); p.lava.push(m); return m; };
    lv(0.07, 0.9, 0.04, -0.2, 0.55, 0.38, p.torso, 0.3); lv(0.07, 0.7, 0.04, 0.25, 0.5, 0.38, p.torso, -0.4); lv(0.5, 0.06, 0.04, 0, 0.7, 0.38, p.torso, 0.2); lv(0.06, 0.5, 0.04, 0.05, 0.1, 0.3, p.body, 0.1);
    p.core = mesh('oct', Lh, 0.26, 0.34, 0.2, 0, 0.62, 0.42, p.torso);
    [-1, 1].forEach(function (s) {
      const arm = s < 0 ? p.armL : p.armR, fore = s < 0 ? p.foreL : p.foreR, leg = s < 0 ? p.legL : p.legR, shin = s < 0 ? p.shinL : p.shinR, hand = s < 0 ? p.handL : p.handR;
      mesh('ico', Rk2, 0.62, 0.5, 0.62, s * 0.08, 0.12, 0, arm); mesh('cone', Rk, 0.2, 0.7, 0.2, s * 0.2, 0.52, 0, arm, 0, 0, -s * 0.4); mesh('cone', L, 0.08, 0.5, 0.08, s * 0.3, 0.5, 0.05, arm, 0, 0, -s * 0.5); lv(0.05, 0.5, 0.04, 0.17, -0.3, 0.0, arm); lv(0.05, 0.4, 0.04, 0.17, -0.3, 0.0, fore);
      mesh('ico', Rk2, 0.58, 0.58, 0.58, 0, -0.1, 0, hand); mesh('box', L, 0.5, 0.06, 0.5, 0, -0.04, 0.0, hand); [-1, 0, 1].forEach(function (k) { mesh('cone', Rk, 0.1, 0.22, 0.1, k * 0.16, -0.2, 0.2, hand, Math.PI * 0.55); });
      mesh('ico', Rk2, 0.56, 0.5, 0.56, 0, -0.05, 0.06, leg); lv(0.05, 0.5, 0.04, 0.2, -0.4, 0.22, leg); lv(0.05, 0.4, 0.04, 0.0, -0.3, 0.2, shin);
    });
    const h = p.head; h.position.z = 0.2; h.position.y -= 0.05; mesh('box', Rk2, 0.68, 0.5, 0.6, 0, 0.0, 0.04, h); mesh('cone', Rk, 0.16, 0.6, 0.16, -0.26, 0.5, 0, h, 0, 0, 0.35); mesh('cone', Rk, 0.16, 0.6, 0.16, 0.26, 0.5, 0, h, 0, 0, -0.35); mesh('box', glow(0xffe060, 1), 0.14, 0.07, 0.04, -0.16, 0.06, 0.32, h); mesh('box', glow(0xffe060, 1), 0.14, 0.07, 0.04, 0.16, 0.06, 0.32, h); mesh('box', L, 0.34, 0.06, 0.04, 0, -0.14, 0.32, h);
    p.flames = []; for (let i = 0; i < 6; i++) { const c = mesh('cone', glow(i % 2 ? 0xff7a1a : 0xffb030, 0.7), 0.16, 0.7 + (i % 3) * 0.25, 0.16, (i - 2.5) * 0.12, 0.45, -0.18, h, -0.3); p.flames.push(c); }
    mesh('cone', Rk, 0.34, 0.8, 0.34, 0, 0.95, -0.46, p.torso, -0.5); mesh('cone', Rk, 0.26, 0.6, 0.26, -0.4, 0.85, -0.44, p.torso, -0.4, 0, 0.3); mesh('cone', Rk, 0.26, 0.6, 0.26, 0.4, 0.85, -0.44, p.torso, -0.4, 0, -0.3); AURA(p, 0xff6a1a); return p;
  }
  /* ---------- KAMPIUN & ES: baju es berlapis berhias emas ---------- */
  function kampiun(o, mats) {
    const p = rig({ A: 0x9fc4dc, D: 0x4a7898, eA: 0x123a58, eD: 0x0a2438, bw: 1.15, aw: 1.1 }, mats), M = p.M, Au = M(0xd8a838, 0x4a3408), Ic = M(0xdff6ff, 0x2a88c8), Cr = glow(0xc888ff, 0.95);
    for (let i = 0; i < 3; i++) mesh('box', i % 2 ? Ic : p.A, 1.26 * (1 - i * 0.04), 0.26, 0.2, 0, 0.18 + i * 0.3, 0.42, p.torso); mesh('box', Au, 0.18, 0.9, 0.22, 0, 0.55, 0.44, p.torso); mesh('oct', Cr, 0.2, 0.3, 0.14, 0, 0.62, 0.52, p.torso);
    [-1, 1].forEach(function (s) { const arm = s < 0 ? p.armL : p.armR; for (let i = 0; i < 3; i++) mesh('box', i === 1 ? Au : Ic, 0.8 - i * 0.14, 0.14, 0.7 - i * 0.12, s * (0.1 + i * 0.06), 0.06 + i * 0.12, 0, arm); for (let i = 0; i < 3; i++) mesh('oct', Cr, 0.12, 0.42 + i * 0.12, 0.12, s * (0.2 + i * 0.12), 0.5 + i * 0.12, (i - 1) * 0.18, arm, 0, 0, -s * (0.25 + i * 0.1)); mesh('box', Au, 0.4, 0.1, 0.4, 0, -0.5, 0, s < 0 ? p.foreL : p.foreR); mesh('box', Ic, 0.5, 0.18, 0.5, 0, -0.04, 0.0, s < 0 ? p.legL : p.legR); });
    const h = p.head; mesh('box', Ic, 0.6, 0.12, 0.56, 0, 0.3, 0, h); mesh('cone', Cr, 0.1, 0.55, 0.1, 0, 0.62, 0, h); mesh('cone', Ic, 0.07, 0.4, 0.07, -0.22, 0.5, 0, h, 0, 0, 0.3); mesh('cone', Ic, 0.07, 0.4, 0.07, 0.22, 0.5, 0, h, 0, 0, -0.3); mesh('box', glow(0xe8d0ff, 1), 0.12, 0.06, 0.03, -0.12, 0.04, 0.25, h); mesh('box', glow(0xe8d0ff, 1), 0.12, 0.06, 0.03, 0.12, 0.04, 0.25, h);
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.35; mesh('oct', Cr, 0.14, 0.8 + (i === 2 ? 0.4 : 0), 0.14, Math.sin(a) * 0.5, 1.05 + (i === 2 ? 0.1 : 0), -0.5, p.torso, -0.6, 0, -a * 0.5); }
    const ax = grp(p.handR, 0, 0, 0.1); p.sword = p.weapon = ax; mesh('cyl', M(0x5a4030), 0.07, 1.8, 0.07, 0, 0.3, 0, ax); mesh('box', Ic, 0.08, 0.9, 1.1, 0, 1.3, 0.35, ax); mesh('box', Cr, 0.06, 0.7, 0.9, 0, 1.3, 0.35, ax); mesh('box', Ic, 0.08, 0.9, 1.1, 0, 1.3, -0.35, ax); mesh('cone', Au, 0.14, 0.4, 0.14, 0, 2.3, 0, ax); ax.rotation.x = -0.3; AURA(p, 0xc888ff); return p;
  }
  function ice(o, mats) {   // Glaciox: brute es berduri
    const p = rig({ A: 0x8fb6d0, D: 0x3c6a8a, eA: 0x0f3050, eD: 0x081c30, bw: 1.32, aw: 1.35, fist: 1.5 }, mats), M = p.M, Ic = M(0xdff6ff, 0x2a88c8), Cr = glow(0x5ab8ff, 0.95);
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.2; mesh('oct', Cr, 0.16 + (i % 3) * 0.04, 1.0 + (i % 3) * 0.5, 0.16, Math.sin(a) * 0.75, 0.9 + Math.cos(a) * 0.3, -0.5, p.torso, -0.55, 0, -a * 0.5); }
    [-1, 1].forEach(function (s) { const arm = s < 0 ? p.armL : p.armR; mesh('ico', Ic, 0.75, 0.6, 0.75, s * 0.08, 0.14, 0, arm); for (let i = 0; i < 3; i++) mesh('cone', Ic, 0.14, 0.55 + i * 0.2, 0.14, s * (0.2 + i * 0.12), 0.4 + i * 0.1, (i - 1) * 0.2, arm, 0, 0, -s * (0.3 + i * 0.15)); mesh('cone', Ic, 0.12, 0.4, 0.12, 0, -0.4, 0.2, s < 0 ? p.handL : p.handR, 2.4); mesh('ico', Ic, 0.6, 0.5, 0.55, 0, -0.05, 0.05, s < 0 ? p.legL : p.legR); });
    const h = p.head; h.position.z = 0.16; mesh('box', Ic, 0.66, 0.2, 0.6, 0, 0.1, 0, h); mesh('cone', Ic, 0.14, 0.8, 0.14, -0.28, 0.5, 0, h, 0, 0, 0.4); mesh('cone', Ic, 0.14, 0.8, 0.14, 0.28, 0.5, 0, h, 0, 0, -0.4); mesh('box', glow(0xffffff, 1), 0.14, 0.07, 0.03, -0.14, 0.04, 0.26, h); mesh('box', glow(0xffffff, 1), 0.14, 0.07, 0.03, 0.14, 0.04, 0.26, h); mesh('cone', Ic, 0.5, 0.3, 0.2, 0, -0.3, 0.26, h, Math.PI); AURA(p, 0x5ab8ff); return p;
  }
  /* ---------- RAJA GOLEM ES: rework total ---------- */
  function king(o, mats) {
    const p = rig({ A: 0xcfeaf8, D: 0x5f8fb8, eA: 0x1a5a88, eD: 0x0e3454, bw: 1.2, aw: 1.1, fist: 1.15 }, mats), M = p.M, Au = M(0xe6b84a, 0x5a4408), Ic = M(0xeaf8ff, 0x3a98d8), Bl = M(0x2a4aa8, 0x101c58), Cr = glow(0x7ad8ff, 0.95), Gm = glow(0xff6aa8, 0.95);
    mesh('box', Ic, 1.3, 0.3, 0.84, 0, 1.0, 0, p.torso); mesh('box', Au, 1.34, 0.06, 0.88, 0, 1.17, 0, p.torso);   // gorget
    for (let i = 0; i < 3; i++) { mesh('box', i === 1 ? Au : Ic, 1.3 - i * 0.1, 0.3, 0.22, 0, 0.16 + i * 0.3, 0.44, p.torso); mesh('box', Au, 1.34 - i * 0.1, 0.04, 0.24, 0, 0.32 + i * 0.3, 0.44, p.torso); }
    mesh('oct', Cr, 0.26, 0.4, 0.16, 0, 0.62, 0.58, p.torso); for (let i = 0; i < 5; i++) mesh('box', i % 2 ? Au : Ic, 0.24, 0.5 - Math.abs(i - 2) * 0.04, 0.12, (i - 2) * 0.26, -0.5, 0.34, p.body);   // tassets
    [-1, 1].forEach(function (s) {
      const arm = s < 0 ? p.armL : p.armR; for (let i = 0; i < 4; i++) mesh('box', i % 2 ? Au : Ic, 0.9 - i * 0.14, 0.14, 0.78 - i * 0.1, s * (0.1 + i * 0.05), 0.04 + i * 0.13, 0, arm);
      for (let i = 0; i < 3; i++) mesh('oct', Cr, 0.14, 0.55 + i * 0.22, 0.14, s * (0.18 + i * 0.14), 0.55 + i * 0.1, (i - 1) * 0.2, arm, 0, 0, -s * (0.3 + i * 0.12)); mesh('cone', Au, 0.1, 0.34, 0.1, s * 0.46, 0.2, 0, arm, 0, 0, -s * 1.2);
      const fo = s < 0 ? p.foreL : p.foreR; mesh('box', Au, 0.42, 0.1, 0.42, 0, -0.52, 0, fo); mesh('box', Ic, 0.44, 0.34, 0.44, 0, -0.26, 0, fo); const lg = s < 0 ? p.legL : p.legR, sh = s < 0 ? p.shinL : p.shinR; mesh('box', Ic, 0.5, 0.26, 0.5, 0, -0.04, 0.04, lg); mesh('box', Au, 0.5, 0.05, 0.5, 0, 0.08, 0.04, lg); mesh('box', Ic, 0.42, 0.5, 0.12, 0, -0.3, 0.2, sh); mesh('box', Au, 0.44, 0.05, 0.14, 0, -0.55, 0.2, sh);
    });
    const h = p.head; mesh('box', Ic, 0.58, 0.14, 0.54, 0, 0.3, 0, h); mesh('box', Au, 0.62, 0.1, 0.58, 0, 0.38, 0, h);
    for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 2.6, c = i === 4; mesh('cone', c ? Cr : Ic, c ? 0.12 : 0.09, c ? 0.95 : 0.4 + (i % 2) * 0.12, c ? 0.12 : 0.09, Math.sin(a) * 0.34, 0.5 + (c ? 0.25 : 0), Math.cos(a) * 0.06 - (c ? 0 : 0.06), h, 0, 0, -a * 0.35); }
    mesh('oct', Gm, 0.08, 0.12, 0.08, 0, 0.48, 0.18, h); mesh('box', glow(0xffffff, 1), 0.15, 0.07, 0.03, -0.13, 0.04, 0.25, h); mesh('box', glow(0xffffff, 1), 0.15, 0.07, 0.03, 0.13, 0.04, 0.25, h); mesh('box', glow(0x9fe8ff, 0.45), 0.17, 0.12, 0.02, -0.13, 0.04, 0.26, h); mesh('box', glow(0x9fe8ff, 0.45), 0.17, 0.12, 0.02, 0.13, 0.04, 0.26, h);
    p.halo = grp(p.torso, 0, 1.2, -0.6); for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.4; mesh('oct', Cr, 0.13, 1.1 + (i === 3 ? 0.5 : 0), 0.13, Math.sin(a) * 0.9, 0.5 + Math.cos(a) * 0.3, 0, p.halo, 0, 0, -a * 0.6); }
    const sw = grp(p.handR, 0, -0.02, 0.1); p.scepter = p.sword = p.weapon = sw; mesh('cyl', Au, 0.07, 1.0, 0.07, 0, -0.2, 0, sw); mesh('box', Au, 1.1, 0.14, 0.2, 0, 0.34, 0, sw); mesh('oct', Cr, 0.16, 0.26, 0.16, 0, -0.78, 0, sw); mesh('box', Ic, 0.5, 4.2, 0.1, 0, 2.5, 0, sw); mesh('box', Cr, 0.1, 4.0, 0.12, 0, 2.5, 0, sw); mesh('cone', Ic, 0.5, 0.7, 0.1, 0, 4.9, 0, sw); [-1, 1].forEach(function (s) { mesh('cone', Ic, 0.12, 0.7, 0.1, s * 0.34, 0.9, 0, sw, 0, 0, -s * 0.5); });
    sw.rotation.x = -0.3;
    mesh('box', Bl, 1.5, 2.2, 0.06, 0, -1.0, -0.04, p.cape); mesh('box', Au, 1.54, 0.08, 0.08, 0, -2.1, -0.04, p.cape); mesh('box', Au, 0.08, 2.2, 0.08, -0.77, -1.0, -0.04, p.cape); mesh('box', Au, 0.08, 2.2, 0.08, 0.77, -1.0, -0.04, p.cape); AURA(p, 0x7ad8ff); return p;
  }
  /* ---------- PRAJURIT (4 variasi) ---------- */
  function guard(o, mats) {
    const v = ((o && o.v) || 0) % 4, pal = [[0x9fc8e0, 0x3c6a88, 0xd0504a], [0xaac0d8, 0x44587c, 0xe6b84a], [0x88b4c8, 0x2e5a70, 0x5ad0a0], [0xb8d0e0, 0x56688a, 0xa070e0]][v];
    const p = rig({ A: pal[0], D: pal[1], eA: 0x0e3048, eD: 0x08202e, bw: [1.0, 1.12, 0.94, 1.06][v], aw: 1 }, mats), M = p.M, Tm = M(0xc8dcea, 0x1a3a5a), Cl = M(pal[2], 0x180808), Cr = glow(0x7ad8ff, 0.95), K = M(0xdff6ff, 0x2a88c8);
    mesh('box', Tm, 1.0, 0.5, 0.16, 0, 0.45, 0.42, p.torso); mesh('box', Cl, 0.5, 0.8, 0.05, 0, -0.3, 0.34, p.body); const h = p.head;
    if (v === 0) { mesh('box', Tm, 0.58, 0.26, 0.54, 0, 0.26, 0, h); mesh('box', Cl, 0.1, 0.18, 0.5, 0, 0.5, -0.04, h); mesh('box', p.D, 0.12, 0.34, 0.06, 0, 0.0, 0.26, h); }
    else if (v === 1) { mesh('cone', Tm, 0.4, 0.46, 0.4, 0, 0.45, 0, h); mesh('box', p.D, 0.64, 0.06, 0.62, 0, 0.23, 0, h); mesh('cone', Cl, 0.08, 0.5, 0.08, 0, 0.78, 0, h); }
    else if (v === 2) { mesh('box', Tm, 0.58, 0.3, 0.54, 0, 0.26, 0, h); [-1, 1].forEach(function (s) { mesh('cone', K, 0.09, 0.6, 0.09, s * 0.3, 0.46, 0, h, 0, 0, -s * 0.8); }); }
    else { mesh('box', Tm, 0.56, 0.5, 0.52, 0, 0.1, 0, h); mesh('box', p.D, 0.46, 0.05, 0.03, 0, 0.1, 0.27, h); mesh('box', Cl, 0.4, 0.16, 0.3, 0, 0.5, -0.1, h); }
    mesh('box', glow(0xffffff, 0.95), 0.11, 0.05, 0.03, -0.12, 0.04, 0.25, h); mesh('box', glow(0xffffff, 0.95), 0.11, 0.05, 0.03, 0.12, 0.04, 0.25, h);
    [-1, 1].forEach(function (s) { const arm = s < 0 ? p.armL : p.armR; mesh('box', v === 1 ? Cl : Tm, 0.62, 0.16, 0.6, s * 0.08, 0.08, 0, arm); if (v >= 2) mesh('cone', K, 0.1, 0.4, 0.1, s * 0.2, 0.28, 0, arm, 0, 0, -s * 0.5); mesh('box', Tm, 0.38, 0.14, 0.38, 0, -0.5, 0, s < 0 ? p.foreL : p.foreR); mesh('box', Tm, 0.42, 0.18, 0.44, 0, -0.04, 0.04, s < 0 ? p.legL : p.legR); });
    const sh = grp(p.handL, 0, -0.05, 0.3); p.shield = sh; mesh('cyl', Tm, 0.62, 0.1, 0.62, 0, 0, 0, sh, Math.PI / 2); mesh('oct', Cr, 0.14, 0.2, 0.14, 0, 0, 0.1, sh); mesh('box', Cl, 0.1, 0.9, 0.04, 0, 0, 0.06, sh); sh.rotation.y = 0.1;
    const sp = grp(p.handR, 0, -0.02, 0.1); p.spear = p.weapon = sp; mesh('cyl', M(0x6a4a30), 0.05, 3.6, 0.05, 0, 1.2, 0, sp); mesh('cone', K, 0.12, 0.7, 0.12, 0, 3.2, 0, sp); mesh('box', Cl, 0.04, 0.4, 0.2, 0, 2.7, 0, sp); sp.rotation.x = -0.15; AURA(p, 0x7ad8ff); return p;
  }
  const BUILD = { tempur: tempur, bara: bara, kampiun: kampiun, ice: ice, king: king, guard: guard };
  G29.build = function (role, o, legacy) {
    o = o || {}; const type = o.type || (role === 'king' ? 'king' : role === 'guard' ? 'guard' : role === 'brute' ? 'ice' : null); if (!BUILD[type]) return legacy ? legacy(role, o) : null;
    const mats = [], p = BUILD[type](o, mats); p.g.scale.setScalar((o.s || 1) * 1.0); G29.built++;
    p.g.userData.type = type; p.type = type; return { group: p.g, mats: mats, parts: p, type: type };
  };
  /* ---------- ANIMATOR ---------- */
  const lerp = function (a, b, k) { return a + (b - a) * k; }, clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  G29.animate = function (f, dt, st) {
    const p = f.parts; if (!p || !p.legL || !p.foreL) return false; const t = performance.now() / 1000, k = Math.min(1, dt * 9), ks = st.ks || null, wT = st.walk ? 1 : 0;
    const gs = f.g29 || (f.g29 = { ph: 0, w: 0, step: 0, stomp: 0, kn: 0, col: 0, side: 0, hit: 0 });
    gs.w = lerp(gs.w, wT, Math.min(1, dt * 5)); const w = gs.w, scl = f.group.scale.x || 1;
    const spd = 5.2 + 2.2 * (st.run || 0); gs.ph += dt * spd * (0.25 + 0.75 * w);   // fase gait; berhenti halus saat berdiri
    const ph = gs.ph, sn = Math.sin(ph), cs = Math.cos(ph), h0 = p.body.userData.h0, rc = st.recoil || 0;
    /* hentakan kaki: tiap |sin| mencapai puncak */
    const sd = sn > 0 ? 1 : -1; if (w > 0.5 && Math.abs(sn) > 0.97 && sd !== gs.side) { gs.side = sd; gs.stomp = 1; G29.steps++; if (f.onStep) f.onStep(sd, scl); }
    gs.stomp = Math.max(0, gs.stomp - dt * 4);
    const A = 0.62 * w, knee = function (c) { return Math.max(0, -c) * 1.05 * w; };
    let lx = sn * A, rx = -sn * A, kl = knee(cs), kr = knee(-cs), by = h0 - Math.abs(sn) * 0.1 * w - gs.stomp * 0.07 * Math.min(2, scl) + Math.sin(t * 1.5) * 0.02 * (1 - w);
    let bx = (st.lean || 0) + w * 0.1 - rc * 0.5, bz = -sn * 0.04 * w + Math.sin(t * 0.9) * 0.02, bry = -sn * 0.12 * w + (st.twist || 0);
    let aLx = -sn * 0.55 * w, aRx = sn * 0.55 * w, fLx = -(0.2 + 0.35 * Math.max(0, -sn)) * w - 0.08, fRx = -(0.2 + 0.35 * Math.max(0, sn)) * w - 0.08, hdx = Math.sin(t * 0.8) * 0.05 - rc * 0.3 + w * 0.05, hdy = Math.sin(t * 0.55) * 0.2 * (1 - w * 0.6), grx = 0, gy0 = 0, offy = 0, offz = 0;
    if (st.armL !== undefined) { aLx = st.armL; fLx = st.foreL !== undefined ? st.foreL : -0.3; } if (st.armR !== undefined) { aRx = st.armR; fRx = st.foreR !== undefined ? st.foreR : -0.3; }
    if (st.cast && st.armL === undefined) { aLx = aRx = -2.5; fLx = fRx = -0.2; }
    if (st.headX !== undefined) hdx = st.headX; if (st.look !== undefined) hdy = st.look;
    let kneel = 0, collapse = 0, sit = 0;
    if (ks === 'sit') { sit = 1; lx = rx = -1.5; kl = kr = 1.5; by = h0 - 0.9; aLx = -0.9; aRx = -1.1; fLx = fRx = -0.5; bx = -0.08; hdy = Math.sin(t * 0.55) * 0.45; }
    else if (ks === 'stagger') { const q = Math.sin(t * 5.5); bx = -0.25 + q * 0.14; bz = Math.sin(t * 3.1) * 0.12; by = h0 - 0.1 - Math.abs(q) * 0.05; aLx = -0.4 + Math.sin(t * 4) * 0.9; aRx = -0.4 - Math.sin(t * 4.4) * 0.9; fLx = fRx = -0.5; hdx = -0.4; hdy = Math.sin(t * 2) * 0.3; lx = 0.25; rx = -0.3; kl = 0.35; kr = 0.5; if (p.weapon) p.weapon.rotation.x = lerp(p.weapon.rotation.x, 0.6, k); }
    else if (ks === 'kneel') { kneel = 1; lx = -1.35; kl = 1.5; rx = 0.35; kr = 1.75; by = h0 - 0.95; bx = 0.32; aLx = -0.5; fLx = -0.4; aRx = -0.9; fRx = -0.25; hdx = 0.6; hdy = 0.1 + Math.sin(t * 0.7) * 0.05; bry = -0.15; if (p.weapon) p.weapon.rotation.x = lerp(p.weapon.rotation.x, 1.1, k); }
    else if (ks === 'collapse') { collapse = 1; kneel = 1; lx = -1.0; kl = 1.2; rx = 0.2; kr = 1.4; by = h0 - 1.0; bx = 0.5; aLx = -1.2; aRx = -1.3; fLx = fRx = -0.2; hdx = 0.8; }
    if (ks !== 'stagger' && ks !== 'kneel' && p.weapon && st.swing === undefined) p.weapon.rotation.x = lerp(p.weapon.rotation.x, p.type === 'guard' ? -0.15 : -0.3, Math.min(1, dt * 4));
    if (st.swing !== undefined && p.weapon) p.weapon.rotation.x = st.swing;
    /* terapkan (halus) */
    const L = function (o, key, v, kk) { o.rotation[key] = lerp(o.rotation[key], v, kk || k); };
    L(p.legL, 'x', lx); L(p.legR, 'x', rx); L(p.shinL, 'x', kl); L(p.shinR, 'x', kr); L(p.armL, 'x', aLx); L(p.armR, 'x', aRx); L(p.foreL, 'x', fLx); L(p.foreR, 'x', fRx);
    L(p.armL, 'z', sit ? 0.25 : 0.14 + (st.armSpread || 0)); L(p.armR, 'z', sit ? -0.25 : -0.14 - (st.armSpread || 0));
    p.body.position.y = lerp(p.body.position.y, by, 0.5); p.legL.position.y = p.legR.position.y = p.body.position.y;
    L(p.body, 'x', bx); L(p.body, 'z', bz); L(p.body, 'y', bry, Math.min(1, dt * 6)); L(p.head, 'x', hdx, 0.4); L(p.head, 'y', hdy, 0.4);
    if (p.torso) { p.torso.scale.y = 1 + Math.sin(t * 1.6) * 0.012; } if (p.cape) p.cape.rotation.x = 0.1 + Math.sin(t * 2) * 0.05 + w * 0.25 + (collapse ? 0.5 : 0);
    if (p.aura) { p.aura.rotation.y += dt * 0.8; p.aura.material.opacity = 0.08 + (st.cast ? 0.14 : 0) + (st.aura || 0); }
    if (p.halo) { p.halo.rotation.z = Math.sin(t * 0.7) * 0.05; }
    if (p.lava) { const pu = 0.75 + 0.25 * Math.sin(t * 3 + 1); p.lava.forEach(function (m) { m.material.opacity = pu; }); if (p.core) p.core.scale.setScalar(0.85 + 0.3 * Math.sin(t * 4)); if (p.flames) p.flames.forEach(function (c, i) { c.scale.y = (0.7 + (i % 3) * 0.25) * (0.8 + 0.3 * Math.sin(t * 9 + i * 1.7)); c.rotation.x = -0.3 + Math.sin(t * 6 + i) * 0.12; }); }
    /* rebah ke tanah: sit/fall/lie/rise (lama) + collapse (jatuh ke depan, berat) */
    if (ks === 'fall' || ks === 'lie') { f.group.rotation.x = lerp(f.group.rotation.x, -1.45, 0.4); if (ks === 'lie') f.group.position.y = (f.baseY || 0) + 0.5; }
    else if (ks === 'collapse' || ks === 'down') { gs.col = Math.min(1, gs.col + dt / 0.9); const e = gs.col * gs.col * gs.col; f.group.rotation.x = 1.42 * e; f.group.position.y = (f.baseY || 0) + 0.45 * scl * e; if (gs.col >= 1 && !gs.hit) { gs.hit = 1; if (f.onCollapse) f.onCollapse(); } }
    else if (ks === 'rise') { gs.col = 0; gs.hit = 0; } else { gs.col = 0; gs.hit = 0; f.group.rotation.x = lerp(f.group.rotation.x, 0, 0.4); }
    return true;
  };
})();
