/* avoltra.js - V1.7.0: Elemen legendaris AVOLTRA (petir merah). Basic + 3 skill + Ultimate. Memakai infrastruktur SK (Shadow/Light/Duality). */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, S = J.Story, R = J.rpg;
  if (!S || !S.SK || !S.SK.U || !R) return;
  const SK = S.SK, U = SK.U, H = S.H, hyp = Math.hypot, TAU = Math.PI * 2, rnd = H.rnd, glow = H.glow, mesh = H.mesh;
  const VF = function () { return J.VFX; }, GM = function () { return J.Game; }, PL = function () { return S.C.Player; };
  const gy = U.gy, emit = U.emit, near = U.near, hit = U.hit, toast = U.toast, isBoss = U.isBoss;
  const RED = 0xff2a38, RED2 = 0xff5a2a, DEEP = 0x9a0a1a, EMB = 0xff7a3a;     // tidak ada putih murni agar tidak overexposed
  const A = S.AV = { cd: 0, n: 0, win: 0, doms: [], busy: false };

  /* ---------- util ---------- */
  function tmp(o, life, onTick) {       // objek sementara + dispose lengkap (geometry bersama tidak dibuang)
    GM().scene.add(o); let t = 0;
    SK.fx(function (dt) { t += dt; if (onTick) onTick(t / life, t); if (t >= life) { if (o.parent) o.parent.remove(o); o.traverse(function (c) { if (c.material) c.material.dispose(); if (c.geometry && c.geometry.userData.own) c.geometry.dispose(); }); return true; } return false; });
    return o;
  }
  /* sambaran petir bergerigi dari a ke b (segmen kotak bercahaya, tidak putih) */
  function bolt(a, b, o) {
    o = o || {}; const col = o.color || RED, th = o.th || 0.22, n = o.n || 8, life = o.life || 0.28, jit = o.jit == null ? 1.3 : o.jit;
    const g = new T.Group(), m1 = glow(col, 0.95), m2 = glow(DEEP, 0.5);
    let px = a.x, py = a.y, pz = a.z;
    for (let i = 1; i <= n; i++) {
      const k = i / n, last = i === n;
      const x = a.x + (b.x - a.x) * k + (last ? 0 : rnd(-jit, jit)), y = a.y + (b.y - a.y) * k + (last ? 0 : rnd(-jit * 0.5, jit * 0.5)), z = a.z + (b.z - a.z) * k + (last ? 0 : rnd(-jit, jit));
      const len = hyp(x - px, y - py, z - pz) || 0.01;
      const s = mesh('box', m1, th, th, len, (px + x) / 2, (py + y) / 2, (pz + z) / 2); s.lookAt(x, y, z); g.add(s);
      const s2 = mesh('box', m2, th * 2.6, th * 2.6, len, (px + x) / 2, (py + y) / 2, (pz + z) / 2); s2.lookAt(x, y, z); g.add(s2);
      if (!o.noPart && i % 2 === 0) emit(x, y, z, { c0: col, c1: DEEP, s0: 0.5, s1: 0.05, life: 0.35 });
      px = x; py = y; pz = z;
    }
    tmp(g, life, function (k) { m1.opacity = 0.95 * (1 - k); m2.opacity = 0.5 * (1 - k); });
    return g;
  }
  function pillar(x, z, h, r, life) {  // sambaran vertikal tebal
    const y0 = gy(x, z), g = new T.Group(), m1 = glow(RED, 0.9), m2 = glow(DEEP, 0.45), m3 = glow(RED2, 0.5);
    g.add(mesh('cyl', m1, r * 0.45, h, r * 0.45, x, y0 + h / 2, z)); g.add(mesh('cyl', m2, r * 1.2, h, r * 1.2, x, y0 + h / 2, z)); g.add(mesh('cyl', m3, r * 2.2, h * 0.6, r * 2.2, x, y0 + h * 0.3, z));
    tmp(g, life, function (k) { const f = 1 - k; m1.opacity = 0.9 * f; m2.opacity = 0.45 * f; m3.opacity = 0.5 * f; g.scale.set(1 + k * 0.5, 1, 1 + k * 0.5); g.position.x = x * (-k * 0.5); g.position.z = z * (-k * 0.5); });
    return g;
  }
  function discAt(x, z, r, life, col) { const m = glow(col || DEEP, 0.5), d = mesh('cyl', m, r, 0.12, r, x, gy(x, z) + 0.1, z); tmp(d, life, function (k) { m.opacity = 0.5 * (1 - k); }); }
  function dirInput() {   // arah dash dari joystick (relatif kamera); null jika tidak ada input
    const I = GM().input, G = GM(); if (!I || I.moveMag < 0.2) return null;
    const yaw = G.camState.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    let x = fx * I.move.y + rx * I.move.x, z = fz * I.move.y + rz * I.move.x; const l = hyp(x, z) || 1; return { x: x / l, z: z / l };
  }
  function aimOrFwd() { const d = U.aimDir(); if (d.t) return d; return U.fwd(); }
  function direct(m, amount) {   // damage tetap ke boss (menembus pengurangan defense), aman terhadap HP
    if (!m || m.dead || m.released) return 0; const M = S.C.Monsters;
    if (J.Resist && J.Resist.immuneTo(m, 'avoltra')) { R.Labels && R.Labels.floater(m.pos, m.def.labelY - 0.4, 'KEBAL', 'resist'); return 0; }
    m.hp = Math.max(0, m.hp - amount); m.flash = 0.15; m.aggroT = 8; if (m.state === 'patrol' || m.state === 'return') m.state = 'chase';
    R.Labels && R.Labels.floater(m.pos, m.def.labelY - 0.4, String(amount), 'crit');
    if (J.Fusion && J.Fusion.onHurt) try { J.Fusion.onHurt(m, amount, 'avoltra'); } catch (e) { }
    if (m.def.boss && J.Bosses && J.Bosses.onHurt) try { J.Bosses.onHurt(m); } catch (e) { }
    if (m.hp <= 0) M.kill(m); return amount;
  }
  /* efek gosong sementara (tidak mengubah material permanen) */
  function char(m, dur) {
    if (!m || m.dead) return; const St = S.C.Stats;
    m.status.burn = { t: dur, dmg: Math.max(1, St.atk * 0.3), tick: 0.5 };
    if (m._av5) { m._av5.t = dur; return; }
    const saved = []; m.mats.forEach(function (mt) { if (mt.color) { saved.push([mt, mt.color.getHex(), mt.userData.be || 0]); mt.color.setHex(0x161212); mt.userData.be = 0x3a1006; } });
    const st = m._av5 = { t: dur }; let em = 0;
    SK.fx(function (dt) {
      st.t -= dt; em -= dt; if (em <= 0 && !m.dead && m.group.visible) { em = 0.09; emit(m.pos.x + rnd(-1, 1) * m.radius * 0.5, m.pos.y + rnd(0.5, 3), m.pos.z + rnd(-1, 1) * m.radius * 0.5, { c0: 0x2a1a16, c1: 0x000000, s0: 0.6, s1: 1.4, vy: 1.6, life: 0.9 }); if (Math.random() < 0.5) emit(m.pos.x + rnd(-1, 1), m.pos.y + rnd(0.5, 3), m.pos.z + rnd(-1, 1), { c0: EMB, c1: DEEP, s0: 0.25, s1: 0.02, vy: 2, life: 0.5 }); }
      if (st.t <= 0 || m.released) { saved.forEach(function (s) { s[0].color.setHex(s[1]); s[0].userData.be = s[2]; }); m._av5 = null; return true; }
      return false;
    });
  }
  A.char = char; A.direct = direct; A.bolt = bolt;

  /* ---------- BASIC ATTACK: Kilat Merah ---------- */
  function basic() {
    if ((SK.cd.avBasic || 0) > 0) return true; SK.cd.avBasic = 0.3;
    const p = U.pp(), d = aimOrFwd(); U.face(d); const x0 = p.x + d.x * 1.2, z0 = p.z + d.z * 1.2, y0 = p.y + 1.3;
    U.snd('li_flash');
    const tg = d.t || U.nearest(p.x + d.x * 6, p.z + d.z * 6, 9);
    if (tg && hyp(tg.pos.x - p.x, tg.pos.z - p.z) < 16) {     // sambaran langsung ke target + percikan
      const e = { x: tg.pos.x, y: tg.pos.y + 1.4, z: tg.pos.z }; bolt({ x: x0, y: y0, z: z0 }, e, { th: 0.13, n: 6, jit: 0.7, life: 0.16 });
      hit(tg, 1.35, 'avoltra', { stun: 0.1 }, p); VF().burst(e.x, e.y, e.z, { n: 9, speed: 5, life: 0.35, s0: 0.6, s1: 0.04, c0: RED, c1: DEEP });
    } else {
      U.proj({ x: x0, y: y0, z: z0, dx: d.x, dz: d.z, v: 46, life: 0.4, r: 1.3, color: RED, size: 0.3, mul: 1.35, el: 'avoltra', trail: true, color2: DEEP });
      bolt({ x: x0, y: y0, z: z0 }, { x: x0 + d.x * 7, y: y0, z: z0 + d.z * 7 }, { th: 0.1, n: 5, jit: 0.5, life: 0.12 });
    }
    return true;
  }

  /* ---------- SKILL 1: AVOLTRA DASH (3x berantai) ---------- */
  function dash() {
    const P = PL(), p = P.pos; if (A.busy) return false;
    if (A.dashGuard > 0) return false;
    const d = dirInput() || (function () { const a = aimOrFwd(); return { x: a.x, z: a.z }; })();
    A.busy = true; A.dashGuard = 0.2; U.face(d); U.snd('li_flash');
    const dist = 11, T0 = 0.16, sp = dist / T0; let t = 0; P.locked = true; S.C.Stats.iframe = Math.max(S.C.Stats.iframe, 0.3);
    const hs = new Set(), last = { x: p.x, z: p.z };
    SK.fx(function (dt) {
      t += dt; const nx = P.pos.x + d.x * sp * dt, nz = P.pos.z + d.z * sp * dt;
      if (gy(nx, nz) > 0.4 && Math.abs(gy(nx, nz) - gy(P.pos.x, P.pos.z)) < 3.2) { P.pos.x = nx; P.pos.z = nz; }
      if (P.resolveCollisions) P.resolveCollisions(GM());
      // jejak petir merah yang tertinggal
      if (hyp(P.pos.x - last.x, P.pos.z - last.z) > 1.1) { bolt({ x: last.x, y: gy(last.x, last.z) + 0.9, z: last.z }, { x: P.pos.x, y: P.pos.y + 1.0, z: P.pos.z }, { th: 0.12, n: 3, jit: 0.45, life: 0.6, noPart: true }); emit(P.pos.x, P.pos.y + 1, P.pos.z, { c0: RED, c1: DEEP, s0: 0.8, life: 0.5 }); last.x = P.pos.x; last.z = P.pos.z; }
      near(P.pos.x, P.pos.z, 2.0).forEach(function (m) { if (!hs.has(m)) { hs.add(m); hit(m, 1.7, 'avoltra', { stun: 0.35 }, P.pos); VF().burst(m.pos.x, m.pos.y + 1.2, m.pos.z, { n: 8, speed: 5, life: 0.35, s0: 0.7, s1: 0.04, c0: RED, c1: DEEP }); } });
      if (t >= T0) { P.locked = false; A.busy = false; return true; } return false;
    });
    A.n++; A.win = 2.6;                      // jendela rangkaian: 2.6 dtk untuk dash berikutnya
    if (A.n >= 3) { A.n = 0; A.win = 0; return 6.7; }        // setelah dash ke-3: cooldown 6.7 dtk
    return 0.25;                                              // jeda antar dash
  }

  /* ---------- SKILL 2: THUNDER DESCENT ---------- */
  function descent() {
    const P = PL(), p = P.pos; if (A.busy) return false;
    const d0 = aimOrFwd(), tg = d0.t || U.prio(p.x + d0.x * 8, p.z + d0.z * 8, 14);
    let tx, tz; if (tg) { tx = tg.pos.x; tz = tg.pos.z; } else { tx = p.x + d0.x * 11; tz = p.z + d0.z * 11; }
    if (gy(tx, tz) < 0.4) { tx = p.x; tz = p.z; }
    A.busy = true; U.face({ x: tx - p.x, z: tz - p.z }); U.snd('li_charge'); P.locked = true; P.grounded = false; S.C.Stats.iframe = Math.max(S.C.Stats.iframe, 1.1);
    const sx = p.x, sz = p.z, sy = p.y, peak = Math.max(sy, gy(tx, tz)) + 9; let t = 0, phase = 0, spear = null;
    VF().telegraph && VF().telegraph('circle', tx, tz, 6.5, 0, 0.9);
    SK.fx(function (dt) {
      t += dt;
      if (phase === 0) {          // lompat melengkung menuju musuh
        const k = Math.min(1, t / 0.42), e = k * (2 - k);
        P.pos.x = sx + (tx - sx) * e * 0.9; P.pos.z = sz + (tz - sz) * e * 0.9; P.pos.y = sy + (peak - sy) * Math.sin(k * Math.PI / 2); P.vy = 0; P.grounded = false;
        emit(P.pos.x, P.pos.y + 1, P.pos.z, { c0: RED, c1: DEEP, s0: 0.6, life: 0.4 });
        if (k >= 1) { phase = 1; t = 0; spear = new T.Group(); const mm = glow(RED, 0.9); spear.add(mesh('cone', mm, 0.55, 5.5, 0.55, 0, 2.6, 0)); spear.add(mesh('cyl', glow(DEEP, 0.5), 1.1, 5, 1.1, 0, 4.5, 0)); spear.rotation.x = Math.PI; GM().scene.add(spear); spear.userData.m = mm; U.snd('li_laser'); }
      } else if (phase === 1) {   // menahan sepersekian detik, tombak petir terbentuk di bawah kaki
        P.pos.y = peak; P.vy = 0; P.grounded = false; spear.position.set(P.pos.x, P.pos.y - 5.2, P.pos.z); emit(P.pos.x + rnd(-0.8, 0.8), P.pos.y + rnd(-1, 1), P.pos.z + rnd(-0.8, 0.8), { c0: RED, c1: DEEP, s0: 0.45, life: 0.3 });
        if (t >= 0.16) { phase = 2; t = 0; }
      } else {                    // menukik menusuk
        const ty = gy(tx, tz); P.pos.x += (tx - P.pos.x) * Math.min(1, dt * 14); P.pos.z += (tz - P.pos.z) * Math.min(1, dt * 14); P.pos.y -= 85 * dt; P.vy = 0; spear.position.set(P.pos.x, P.pos.y - 5.2, P.pos.z);
        bolt({ x: P.pos.x, y: P.pos.y + 6, z: P.pos.z }, { x: P.pos.x, y: P.pos.y, z: P.pos.z }, { th: 0.18, n: 4, jit: 0.5, life: 0.12, noPart: true });
        if (P.pos.y <= ty + 0.1) {
          P.pos.y = ty; P.vy = 0; P.grounded = true; P.locked = false; A.busy = false; GM().scene.remove(spear); spear.traverse(function (c) { if (c.material) c.material.dispose(); });
          pillar(tx, tz, 46, 1.6, 0.55); pillar(tx + 1.6, tz - 1, 30, 0.7, 0.4); pillar(tx - 1.4, tz + 1.2, 34, 0.7, 0.4);
          VF().ringWave(tx, tz, 1, 8.5, RED, 0.5); VF().ringWave(tx, tz, 0.5, 5, RED2, 0.4); VF().burst(tx, ty + 1, tz, { n: 34, speed: 11, life: 0.8, s0: 1.3, s1: 0.05, c0: RED, c1: DEEP }); VF().burst(tx, ty + 0.4, tz, { n: 20, speed: 7, life: 0.7, s0: 0.9, s1: 0.05, c0: 0x5a3a2a, c1: 0x1a1210 });
          for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, r = rnd(5, 8); bolt({ x: tx, y: ty + 0.6, z: tz }, { x: tx + Math.cos(a) * r, y: ty + 0.6, z: tz + Math.sin(a) * r }, { th: 0.16, n: 6, jit: 0.9, life: 0.35 }); }
          discAt(tx, tz, 6, 2.2); S.shake(0.34, 0.5); VF().flash('#ff2030', 0.16, 0.22); U.snd('li_boom');
          near(tx, tz, 7).forEach(function (m) { hit(m, 4.2, 'avoltra', { stun: 0.9, knock: 4 }, { x: tx, z: tz }); });
          return true;
        }
      }
      if (S.C.Stats.dead) { P.locked = false; A.busy = false; if (spear) GM().scene.remove(spear); return true; }
      return false;
    });
    return true;
  }

  /* ---------- SKILL 3: AVOLTRA STORM DOMAIN ---------- */
  const DR = 13;
  function domain() {
    const P = PL(), p = P.pos; if (A.busy || A.dom) return false;
    const cx = p.x, cz = p.z, gyc = gy(cx, cz); A.busy = true; A.dom = true; U.snd('li_nova'); U.face(U.fwd());
    VF().flash('#ff1a2a', 0.14, 0.25); S.shake(0.2, 0.4);
    const ring = mesh('torus', glow(RED, 0.8), DR, DR, DR, cx, gyc + 0.3, cz); ring.rotation.x = Math.PI / 2; ring.scale.z = 0.12;
    const dome = mesh('sph', glow(DEEP, 0.12), DR, DR * 0.8, DR, cx, gyc, cz);
    const pil = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; pil.push(mesh('cyl', glow(RED, 0.55), 0.35, 24, 0.35, cx + Math.cos(a) * DR, gyc + 12, cz + Math.sin(a) * DR)); }
    GM().scene.add(ring); GM().scene.add(dome); pil.forEach(function (o) { GM().scene.add(o); });
    const caught = new Set(); U.near(cx, cz, DR + 6).forEach(function (m) { caught.add(m); });
    let t = 0, hitT = 0, tgtM = null, from = { x: cx, z: cz }, to = { x: cx, z: cz }, seg = 0, segT = 0.1;
    P.locked = true; S.C.Stats.iframe = 5.2; const slashes = [];
    SK.fx(function (dt) {
      t += dt; hitT -= dt; segT += dt;
      ring.rotation.z += dt * 2; dome.material.opacity = 0.1 + 0.05 * Math.sin(t * 9); ring.material.opacity = 0.7 + 0.2 * Math.sin(t * 14);
      pil.forEach(function (o, i) { o.material.opacity = 0.35 + 0.3 * Math.abs(Math.sin(t * 8 + i)); });
      if (Math.random() < dt * 9) { const a = rnd(0, TAU); bolt({ x: cx + Math.cos(a) * DR, y: gyc + 20, z: cz + Math.sin(a) * DR }, { x: cx + Math.cos(a) * DR * rnd(0.3, 1), y: gyc + 0.5, z: cz + Math.sin(a) * DR * rnd(0.3, 1) }, { th: 0.12, n: 6, jit: 1.2, life: 0.22, noPart: true }); }
      // musuh tidak bisa keluar: dijepit ke dalam lingkaran (termasuk dorongan/knockback)
      U.mons().forEach(function (m) {
        const dx = m.pos.x - cx, dz = m.pos.z - cz, d = hyp(dx, dz);
        if (!caught.has(m) && d < DR) caught.add(m);
        if (caught.has(m) && d > DR - 0.8) { const k = (DR - 0.8) / (d || 1); m.pos.x = cx + dx * k; m.pos.z = cz + dz * k; if (m.kb) m.kb.set(0, 0, 0); }
      });
      // pemain: tebasan bertubi-tubi yang memantul antar musuh / dinding area
      P.locked = true; P.grounded = true; S.C.Stats.iframe = Math.max(S.C.Stats.iframe, 0.3);
      if (segT >= 0.1) {
        segT = 0; from = { x: P.pos.x, z: P.pos.z };
        const inZone = U.mons().filter(function (m) { return caught.has(m) && hyp(m.pos.x - cx, m.pos.z - cz) < DR; });
        let tg = inZone.length ? inZone[Math.floor(Math.random() * inZone.length)] : null;
        if (tg) { const a = Math.atan2(tg.pos.x - from.x, tg.pos.z - from.z); to = { x: tg.pos.x - Math.sin(a) * 1.6, z: tg.pos.z - Math.cos(a) * 1.6 }; }
        else { const a = rnd(0, TAU), r = rnd(3, DR - 2); to = { x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r }; }
        const dd = hyp(to.x - cx, to.z - cz); if (dd > DR - 1.5) { to.x = cx + (to.x - cx) / dd * (DR - 1.5); to.z = cz + (to.z - cz) / dd * (DR - 1.5); }   // pantulan di dalam batas
        A._tgt = tg; A._seg = { from: from, to: to }; A._k = 0;
        const e = tg ? { x: tg.pos.x, y: tg.pos.y + 1.2, z: tg.pos.z } : { x: to.x, y: gy(to.x, to.z) + 1, z: to.z };
        bolt({ x: from.x, y: P.pos.y + 1.1, z: from.z }, e, { th: 0.14, n: 5, jit: 0.8, life: 0.22 });
        if (tg) { const mul = isBoss(tg) ? 0.45 : 0.75; hit(tg, mul, 'avoltra', null, P.pos); VF().burst(e.x, e.y, e.z, { n: 8, speed: 6, life: 0.3, s0: 0.7, s1: 0.04, c0: RED, c1: DEEP }); U.snd('li_flash'); }
        U.face({ x: to.x - from.x, z: to.z - from.z });
      }
      if (A._seg) { A._k = Math.min(1, A._k + dt / 0.09); const k = A._k; P.pos.x = A._seg.from.x + (A._seg.to.x - A._seg.from.x) * k; P.pos.z = A._seg.from.z + (A._seg.to.z - A._seg.from.z) * k; P.pos.y = gy(P.pos.x, P.pos.z) + Math.sin(k * Math.PI) * 0.8; emit(P.pos.x, P.pos.y + 1, P.pos.z, { c0: RED, c1: DEEP, s0: 0.55, life: 0.3 }); }
      if (t >= 5 || S.C.Stats.dead) {
        A._seg = null; P.locked = false; A.busy = false; A.dom = false; P.pos.y = gy(P.pos.x, P.pos.z); P.grounded = true;
        [ring, dome].concat(pil).forEach(function (o) { GM().scene.remove(o); if (o.material) o.material.dispose(); });
        VF().ringWave(cx, cz, 2, DR + 3, RED, 0.6); VF().burst(P.pos.x, P.pos.y + 1, P.pos.z, { n: 20, speed: 8, life: 0.5, s0: 0.9, s1: 0.04, c0: RED, c1: DEEP });
        near(cx, cz, DR).forEach(function (m) { hit(m, 2.0, 'avoltra', { stun: 0.6 }, { x: cx, z: cz }); });
        return true;
      } return false;
    });
    return 8;    // cooldown 8 dtk dihitung dari awal pemakaian (domain berlangsung 5 dtk)
  }

  /* ---------- ULTIMATE: AVOLTRA DIVINE IMPACT ---------- */
  function ult() {
    const P = PL(), p = P.pos; if (A.busy) return false;
    const d0 = aimOrFwd(), tg = d0.t || U.prio(p.x + d0.x * 6, p.z + d0.z * 6, 20);
    let tx, tz; if (tg) { tx = tg.pos.x; tz = tg.pos.z; } else { tx = p.x + d0.x * 6; tz = p.z + d0.z * 6; } if (gy(tx, tz) < 0.4) { tx = p.x; tz = p.z; }
    A.busy = true; U.face({ x: tx - p.x, z: tz - p.z }); U.snd('li_charge'); P.locked = true; P.grounded = false; S.C.Stats.iframe = 3;
    const sx = p.x, sz = p.z, sy = p.y, top = Math.max(sy, gy(tx, tz)) + 34; let t = 0, ph = 0; const camBak = null;
    S.C.UI.banner('AVOLTRA DIVINE IMPACT'); VF().flash('#ff1a2a', 0.2, 0.3);
    VF().telegraph && VF().telegraph('circle', tx, tz, 22, 0, 1.4);
    SK.fx(function (dt) {
      t += dt;
      if (ph === 0) {            // dash ke atas (kamera mengikuti pemain)
        const k = Math.min(1, t / 0.55), e = 1 - (1 - k) * (1 - k);
        P.pos.x = sx + (tx - sx) * e * 0.5; P.pos.z = sz + (tz - sz) * e * 0.5; P.pos.y = sy + (top - sy) * e; P.vy = 0; P.grounded = false;
        emit(P.pos.x, P.pos.y, P.pos.z, { c0: RED, c1: DEEP, s0: 1.1, life: 0.55 }); if (Math.random() < 0.7) bolt({ x: P.pos.x, y: P.pos.y - 1, z: P.pos.z }, { x: P.pos.x + rnd(-2, 2), y: P.pos.y - rnd(5, 12), z: P.pos.z + rnd(-2, 2) }, { th: 0.15, n: 4, jit: 1, life: 0.2, noPart: true });
        if (k >= 1) { ph = 1; t = 0; }
      } else if (ph === 1) {      // menggantung & mengumpulkan energi
        P.pos.y = top; P.vy = 0; const k = t / 0.35; S.shake(0.08 + k * 0.1, 0.1);
        emit(P.pos.x + rnd(-3, 3), P.pos.y + rnd(-2, 3), P.pos.z + rnd(-3, 3), { c0: RED, c1: DEEP, s0: 0.5, s1: 0.04, life: 0.5, vx: 0, vy: 0 });
        VF().ringWave(P.pos.x, P.pos.z, 0.5, 3 + k * 3, RED, 0.2);
        if (t >= 0.35) { ph = 2; t = 0; U.snd('li_laser'); }
      } else {                    // terjun seperti sambaran petir
        const ty = gy(tx, tz); P.pos.x += (tx - P.pos.x) * Math.min(1, dt * 9); P.pos.z += (tz - P.pos.z) * Math.min(1, dt * 9); P.pos.y -= 150 * dt; P.vy = 0;
        bolt({ x: P.pos.x, y: P.pos.y + 14, z: P.pos.z }, { x: P.pos.x, y: P.pos.y, z: P.pos.z }, { th: 0.28, n: 5, jit: 0.7, life: 0.14, noPart: true }); emit(P.pos.x, P.pos.y, P.pos.z, { c0: RED, c1: DEEP, s0: 1.4, life: 0.4 });
        if (P.pos.y <= ty + 0.1) {
          P.pos.y = ty; P.vy = 0; P.grounded = true; P.locked = false; A.busy = false; impact(tx, tz, ty); return true;
        }
      }
      if (S.C.Stats.dead) { P.locked = false; A.busy = false; return true; } return false;
    });
    return true;
  }
  function impact(x, z, y) {
    const RAD = 24; U.snd('li_boom'); S.shake(0.6, 1.0);
    VF().flash('#ff1020', 0.45, 0.5); if (S.B2 && S.B2.overlay) { S.B2.overlay('radial-gradient(ellipse at center, rgba(255,30,40,.0) 30%, rgba(160,0,20,.45) 100%)', 1); setTimeout(function () { S.B2.overlay(null); }, 650); }
    pillar(x, z, 70, 3.6, 0.8); pillar(x, z, 40, 6.4, 0.5);
    VF().ringWave(x, z, 1, RAD, RED, 0.9); VF().ringWave(x, z, 0.5, RAD * 0.6, RED2, 0.7); VF().ringWave(x, z, 0.5, RAD * 1.2, DEEP, 1.1);
    VF().burst(x, y + 1.5, z, { n: 70, speed: 17, life: 1.1, s0: 1.8, s1: 0.06, c0: RED, c1: DEEP }); VF().burst(x, y + 0.5, z, { n: 40, speed: 10, life: 1.0, s0: 1.2, s1: 0.08, c0: 0x4a3224, c1: 0x120c0a });
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + rnd(-0.1, 0.1), r = rnd(14, RAD); setTimeout(function () { bolt({ x: x, y: y + 0.8, z: z }, { x: x + Math.cos(a) * r, y: gy(x + Math.cos(a) * r, z + Math.sin(a) * r) + 0.8, z: z + Math.sin(a) * r }, { th: 0.24, n: 9, jit: 1.5, life: 0.5 }); }, i * 18); }
    discAt(x, z, 9, 4, 0x2a0608); discAt(x, z, 14, 3, DEEP);
    for (let i = 0; i < 16; i++) { const a = rnd(0, TAU), r = rnd(3, 16), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; VF().burst(px, gy(px, pz) + 0.5, pz, { n: 5, speed: 6, life: 0.7, s0: 0.7, s1: 0.05, c0: 0x5a4636, c1: 0x1e1814 }); }
    let killed = 0;
    near(x, z, RAD).forEach(function (m) {
      if (isBoss(m)) { direct(m, 1000); char(m, 5); VF().burst(m.pos.x, m.pos.y + 2, m.pos.z, { n: 24, speed: 8, life: 0.8, s0: 1.2, s1: 0.05, c0: RED, c1: DEEP }); }
      else { hit(m, 1, 'avoltra', null, { x: x, z: z }, Math.round(m.maxHp * 3 + 60)); killed++; }
    });
    if (killed) toast('Avoltra Divine Impact: ' + killed + ' monster tumbang', 'good');
  }

  /* ---------- definisi & registrasi ---------- */
  const DEFS = SK.DEFS, Co = R.Combat;
  DEFS.avoltra = { '': {
    s1: { n: 'Avoltra Dash', cd: 6.7, mp: 12, fn: dash }, s2: { n: 'Thunder Descent', cd: 6, mp: 16, fn: descent }, s3: { n: 'Storm Domain', cd: 8, mp: 22, fn: domain },
    ult: { n: 'Divine Impact', cd: 32, get mp() { return Co.ultCost(); }, fn: ult } } };
  R.ELEMENTS.avoltra = { id: 'avoltra', name: 'Avoltra', color: RED, css: '#ff3a48',
    basic: { name: 'Kilat Merah', type: 'proj', mul: 1.35, speed: 46, size: 0.3, range: 16, cd: 0.3, mana: 0 },
    s1: { name: 'Avoltra Dash', type: 'proj', mul: 1.7, speed: 40, size: 0.4, range: 11, cd: 6.7, mana: 12, story: true },
    s2: { name: 'Thunder Descent', type: 'proj', mul: 4.2, speed: 40, size: 0.4, range: 11, cd: 6, mana: 16, story: true },
    ult: { name: 'Divine Impact', type: 'aoe', at: 'self', radius: 24, mul: 1, delay: 0.5, cd: 32, mana: 40, story: true } };
  const KC = { s1: 's1', s2: 's2', s3: 's3', ult: 'ult' };
  const cast0 = SK.cast; SK.cast = function (slot) {
    const Cm = S.C.Combat; if (Cm.element !== 'avoltra') return cast0(slot);
    if (slot === 'basic') return basic();
    const df = DEFS.avoltra[''][slot]; if (!df) return true;
    const k = 'avoltra::' + slot, St = S.C.Stats;
    if ((SK.cd[k] || 0) > 0) return true;
    if (A.busy && slot !== 's1') return true;
    if (St.mp < df.mp) { toast('Mana tidak cukup (butuh ' + df.mp + ', punya ' + Math.floor(St.mp) + ')', 'warn'); S.C.UI.noMana && S.C.UI.noMana(slot); return true; }
    const r = df.fn(); if (r === false) return true;
    St.mp -= df.mp; PL().attackT = 0.3;
    SK.cd[k] = typeof r === 'number' ? r : df.cd;
    if (slot === 'ult') SK.cd[k] = 32;
    return true;
  };
  /* Dash berantai: jeda dash 0.25 dtk; jika tidak dilanjutkan dalam jendela 2.6 dtk, cooldown penuh berlaku */
  const wu = S.worldUpdate; S.worldUpdate = function (dt) {
    wu(dt);
    if (A.dashGuard > 0) A.dashGuard -= dt;
    if (A.win > 0) { A.win -= dt; if (A.win <= 0 && A.n > 0) { A.n = 0; SK.cd['avoltra::s1'] = Math.max(SK.cd['avoltra::s1'] || 0, 6.7); } }
    if (S.C.Combat.element === 'avoltra') {   // aura merah (hemat: ~11 partikel/dtk)
      A.auraT = (A.auraT || 0) - dt; if (A.auraT <= 0) { A.auraT = 0.09; const P = PL().pos, a = Math.random() * TAU; emit(P.x + Math.cos(a) * 0.7, P.y + rnd(0.1, 1.9), P.z + Math.sin(a) * 0.7, { c0: RED, c1: DEEP, s0: 0.32, vy: 0.9, life: 0.7 }); if (Math.random() < 0.25) bolt({ x: P.x, y: P.y + rnd(0.3, 1.8), z: P.z }, { x: P.x + rnd(-1.2, 1.2), y: P.y + rnd(0.3, 2), z: P.z + rnd(-1.2, 1.2) }, { th: 0.05, n: 3, jit: 0.3, life: 0.1, noPart: true }); }
    }
  };
  /* pembersihan paksa (ganti elemen / mati / reset) */
  A.reset = function () { A.busy = false; A.dom = false; A.n = 0; A.win = 0; A._seg = null; const P = PL(); if (P) P.locked = false; };
  const se0 = S.C.Combat.setElement; S.C.Combat.setElement = function (id, fromUser) { if (A.busy && fromUser) { toast('Tidak bisa ganti elemen saat skill Avoltra aktif', 'warn'); return; } return se0.apply(this, arguments); };
  /* kepemilikan: S.st.el.avoltra */
  const ul0 = S.unlockEls; S.unlockEls = function () { ul0.apply(this, arguments); if (S._ORDER && S.st && S.st.el && S.st.el.avoltra && S._ORDER.indexOf('avoltra') < 0) S._ORDER.push('avoltra'); };
  try { S.unlockEls(); } catch (e) { }
})();
