/* skills18.js - V1.8.0 Update besar Shadow / Light / Duality:
   Shadow: Naga Bayangan (Skill 3 mode Entity) + Meteor / Laser / Dive; Light: Supernova freeze + damage berkala;
   Duality: Clone (S1), Pillar Slash (S2), Sky Slash (S3), LIGHTDARK (ult, 2 boss sekutu + buff BRUTAL). */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, S = J.Story;
  if (!S || !S.SK || !S.SK.U2) { console.warn('skills18: prasyarat belum siap'); return; }
  const SK = S.SK, U = SK.U, U2 = SK.U2, H = S.H, B2 = S.B2, DEFS = SK.DEFS, hyp = Math.hypot, TAU = Math.PI * 2, rnd = H.rnd, glow = H.glow, mesh = H.mesh;
  const VF = function () { return J.VFX; }, Cx = function () { return S.C; }, PL = function () { return S.C.Player; }, GM = function () { return J.Game; };
  const emit = U.emit, snd = U.snd, hit = U.hit, near = U.near, isBoss = U.isBoss, pp = U.pp, gy = U.gy, fwd = U.fwd, face = U.face, toast = U.toast;
  const V3 = new T.Vector3();
  const gmm = function (kind, color, op, sx, sy, sz, x, y, z, life) { return SK.add(mesh(kind, glow(color, op), sx, sy, sz, x, y, z), life); };
  const fade = function (o, life, op0) { let t = 0; SK.fx(function (dt) { t += dt; if (!o.parent) return true; o.material.opacity = (op0 != null ? op0 : 0.9) * Math.max(0, 1 - t / life); return t >= life; }); };
  const ease = function (k) { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  const shk = function (a, d) { try { S.shake(a, d); } catch (e) { } };
  const canvasTexC = {};
  function ctex(key, w, h, fn) { if (canvasTexC[key]) return canvasTexC[key]; const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return canvasTexC[key] = t; }
  function runeTex(key, c1, c2) {   // pola portal / lingkaran sihir
    return ctex(key, 256, 256, function (x, w, h) {
      x.clearRect(0, 0, w, h); const g = x.createRadialGradient(128, 128, 10, 128, 128, 126); g.addColorStop(0, c2 + 'cc'); g.addColorStop(0.7, c2 + '44'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 126, 0, TAU); x.fill();
      x.strokeStyle = c1; x.shadowColor = c1; x.shadowBlur = 8; [120, 104, 66].forEach(function (r, i) { x.lineWidth = i === 1 ? 5 : 2.5; x.beginPath(); x.arc(128, 128, r, 0, TAU); x.stroke(); }); x.lineWidth = 2;
      for (let i = 0; i < 36; i++) { const a = i / 36 * TAU, r1 = 106, r2 = 118 - (i % 3) * 3; x.beginPath(); x.moveTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1); x.lineTo(128 + Math.cos(a) * r2, 128 + Math.sin(a) * r2); x.stroke(); }
      for (let k = 0; k < 2; k++) { x.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * TAU * (k ? 1 : 1) + k * Math.PI / 6, px = 128 + Math.cos(a) * 66, py = 128 + Math.sin(a) * 66; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x.beginPath(); x.arc(128 + Math.cos(a) * 85, 128 + Math.sin(a) * 85, 7, 0, TAU); x.stroke(); }
    });
  }
  function streamTex(key, c1, c2) {   // pita energi vertikal
    return ctex(key, 64, 256, function (x, w, h) {
      const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, c1); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 14; i++) { const px = rnd(8, w - 8), py = rnd(0, h), l = rnd(30, 90), gg = x.createLinearGradient(0, py, 0, py + l); gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(0.5, c2); gg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gg; x.fillRect(px - 2, py, 4, l); }
    });
  }
  const discMat = function (tex, op) { return new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }); };
  function flatDisc(tex, r, x, y, z, op, life) { const m = new T.Mesh(new T.CircleGeometry(r, 40), discMat(tex, op)); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); return SK.add(m, life); }
  function cracks(x, z, R, color, life) {
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + rnd(-0.2, 0.2), L = R * rnd(0.5, 1), m = mesh('box', glow(color, 0.95), 0.22, 0.05, L, x + Math.sin(a) * L / 2, gy(x, z) + 0.14, z + Math.cos(a) * L / 2); m.rotation.y = a; SK.add(m, life); fade(m, life, 0.95); }
  }
  const crescentGeo = function (r, arc, th) { return new T.RingGeometry(r - th, r, 24, 1, -arc / 2, arc); };
  function slashArc(x, y, z, ang, color, r, th, life, tilt) {
    const g = new T.Group(), m = new T.Mesh(crescentGeo(r, 2.4, th), new T.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); m.rotation.x = -Math.PI / 2 + (tilt || 0); g.add(m); g.position.set(x, y, z); g.rotation.y = ang - Math.PI / 2; SK.add(g, life + 0.1); let t = 0;
    SK.fx(function (dt) { t += dt; g.scale.setScalar(0.6 + t / life * 0.9); m.material.opacity = 0.95 * Math.max(0, 1 - t / life); return t >= life; }); return g;
  }
  function disposeTree(o) { o.traverse(function (c) { if (c.material) { (Array.isArray(c.material) ? c.material : [c.material]).forEach(function (m) { m.dispose(); }); } }); }

  /* =====================================================================
     SHADOW - NAGA BAYANGAN (Skill 3 mode Entity) + 3 kemampuan naga
     ===================================================================== */
  const DSC = 0.5, DUR = 24;
  SK.mCh = 0;
  const _mv = new T.Vector3();
  /* V2.1.0: titik mulut = ujung moncong NYATA di ruang lokal kepala (moncong z=2.85, y=-0.3), dihitung dari matriks dunia model naga (bukan offset tebakan) */
  function mouth(D) { const g = D.g, hd = g.userData && g.userData.head; if (!hd) { const h = PL().heading, s = D.sc * 8.2; return { x: g.position.x + Math.sin(h) * s, y: g.position.y, z: g.position.z + Math.cos(h) * s }; } g.updateMatrixWorld(true); _mv.set(0, -0.3, 2.9); hd.localToWorld(_mv); return { x: _mv.x, y: _mv.y, z: _mv.z }; }
  function dragonTransform() {
    if (SK.dragon || SK.entityFx) { if (SK.entityFx) toast('Tunggu ultimate naga selesai', 'warn'); return false; }
    const P = PL(), p = pp(), St = Cx().Stats; St.iframe = Math.max(St.iframe, 3.2); P.locked = true;
    SK.entRem = SK.modeT; SK.mode = 'dragon'; SK.modeT = DUR; SK.modeMax = DUR; SK.mCh = 0; SK.dragonOp = 1;
    const g = U2.buildDragonFull(); g.userData.anim(0, null); g.rotation.order = 'YXZ'; g.scale.setScalar(0.001); g.position.set(p.x, p.y, p.z); SK.add(g, 9999);
    const wings = g.userData.wings; wings.forEach(function (w) { w.scale.setScalar(0.01); });
    const D = SK.dragon = { g: g, sc: DSC, alt: 2, altBase: 8, busy: null, tf: true, t: 0, free: null, el: 0, anim: 0, wings: wings };
    snd('abyss'); Cx().UI.banner('NAGA BAYANGAN'); VF().flash('#1a0838', 0.4, 0.5);
    const ring = flatDisc(runeTex('rt_sh', '#b06aff', '#2a0a5a'), 6, p.x, gy(p.x, p.z) + 0.2, p.z, 0.0, 3.4);
    const col = gmm('cyl', 0x7a2cff, 0.0, 2.2, 14, 2.2, p.x, p.y + 7, p.z, 3.4), core = gmm('sph', 0x050208, 0.0, 1, 1, 1, p.x, p.y + 1.2, p.z, 3.4); let t = 0, roared = false;
    const f = SK.fx(function (dt) {
      t += dt; if (SK.dragon !== D) return true; const q = pp(); P.locked = t < 2.7;
      if (t < 1.2) {        // 1-2: aura hitam-ungu keluar, energi berkumpul
        ring.material.opacity = 0.9 * ease(t / 0.5); ring.rotation.z += dt * 2; ring.position.set(q.x, gy(q.x, q.z) + 0.2, q.z);
        for (let i = 0; i < 5; i++) { const a = rnd(0, TAU), r = rnd(4, 6.5); emit(q.x + Math.cos(a) * r, q.y + rnd(0.2, 3), q.z + Math.sin(a) * r, { vx: -Math.cos(a) * 7, vz: -Math.sin(a) * 7, vy: 1, c0: Math.random() < 0.5 ? 0xb06aff : 0x1a0a2a, c1: 0x000000, s0: 0.8, life: 0.75 }); }
        SK.dragonOp = 1 - t / 1.2 * 0.5; col.material.opacity = 0.35 * ease(t / 1.2);
      } else if (t < 2.0) { // 3: selimut asap & energi bayangan
        const k = (t - 1.2) / 0.8; core.material.opacity = 0.95 * ease(k * 1.5); core.scale.set(1.2 + k * 1.6, 2.2 + k * 1.2, 1.2 + k * 1.6); core.position.set(q.x, q.y + 1.5, q.z); SK.dragonOp = 0.5 * (1 - k); col.position.set(q.x, q.y + 7, q.z);
        for (let i = 0; i < 3; i++) emit(q.x + rnd(-1.2, 1.2), q.y + rnd(0, 3), q.z + rnd(-1.2, 1.2), { vy: 2.5, c0: 0x2a0a5a, c1: 0x000000, s0: 1.8, life: 0.8, add: false });
        shk(0.12 + k * 0.2, 0.1);
      } else if (t < 2.7) { // 4-5: berubah bentuk, sayap terbuka, mata menyala
        if (!roared) { roared = true; snd('sh_roar'); VF().flash('#9a4cff', 0.5, 0.35); shk(0.6, 0.9); VF().ringWave(q.x, q.z, 1, 14, 0x9a4cff, 0.8); VF().ringWave(q.x, q.z, 1, 9, 0xff4fd8, 0.6); VF().burst(q.x, q.y + 2, q.z, { n: 60, speed: 14, life: 1.0, s0: 2, s1: 0.1, c0: 0xb06aff, c1: 0x000000 }); }
        const k = ease((t - 2.0) / 0.7); g.scale.setScalar(Math.max(0.001, DSC * k)); wings.forEach(function (w) { w.scale.setScalar(Math.max(0.01, k)); }); core.material.opacity = 0.95 * (1 - k); col.material.opacity = 0.35 * (1 - k); SK.dragonOp = 0;
        for (let i = 0; i < 3; i++) emit(q.x + rnd(-2, 2), q.y + rnd(0.5, 4), q.z + rnd(-2, 2), { vy: 1, c0: 0xb06aff, c1: 0x000000, s0: 1.4, life: 0.8 });
      } else { D.tf = false; P.locked = false; SK.dragonOp = 0; g.scale.setScalar(DSC); wings.forEach(function (w) { w.scale.setScalar(1); }); toast('Naga Bayangan: Meteor · Laser · Dive', 'good'); return true; }
      return false;
    }); f.cleanup = function () { P.locked = false; };
    return true;
  }
  const DALT = 8;
  function dragonTick(dt) {
    const D = SK.dragon, P = PL();
    /* kamera: naik + mundur saat mode naga agar bentuk naga terlihat; kembali normal saat selesai */
    const on = !!(D && SK.mode === 'dragon' && !D.tf), kk = Math.min(1, dt * 2.5);
    P.camLift = (P.camLift || 0) + ((on ? 5.0 : 0) - (P.camLift || 0)) * kk; P.camDistAdd = (P.camDistAdd || 0) + ((on ? 10 : 0) - (P.camDistAdd || 0)) * kk;
    if (!D) return;
    if (SK.mode !== 'dragon') return;
    D.el += dt; const spd = P.speed || 0; D.anim += dt * (D.busy === 'dive' ? 2.4 : 1) * (1 + Math.min(1.2, spd * 0.12));
    const q = D.free || P.pos;
    /* ketinggian: dasar terrain dilihat ke depan + penghalang besar (bangunan/batu) => naga terbang di atasnya, tidak menembus */
    const hdg = D.hd != null ? D.hd : P.heading, ax = q.x + Math.sin(hdg) * 9, az = q.z + Math.cos(hdg) * 9, gnd = Math.max(gy(q.x, q.z), gy(ax, az));
    D.gys = D.gys === undefined ? gnd : D.gys + (gnd - D.gys) * Math.min(1, dt * 3);
    D.obT = (D.obT || 0) - dt; if (D.obT <= 0) { D.obT = 0.2; let tall = 0; const cs = GM().colliders; for (let i = 0; i < cs.length; i++) { const c = cs[i]; if (c.r >= 1.6 && Math.abs(c.x - q.x) < 14 && Math.abs(c.z - q.z) < 14 && hyp(c.x - q.x, c.z - q.z) < c.r + 9) { tall = 1; break; } } D.obHi = tall; }
    if (!D.busy) D.altBase = DALT + (D.obHi ? 6 : 0), D.alt += (D.altBase - D.alt) * Math.min(1, dt * 2.2);
    const bob = Math.sin(D.el * 2.4) * 0.5, y0 = (D.free ? D.free.y : D.gys);
    D.g.position.set(q.x, Math.max(y0 + 1.5, y0 + D.alt + bob), q.z);
    const prevHd = D.lastHd === undefined ? hdg : D.lastHd; let dH = Math.atan2(Math.sin(hdg - prevHd), Math.cos(hdg - prevHd)); D.lastHd = hdg; D.g.rotation.y = hdg;
    if (D.busy !== 'dive') {  /* miring saat belok + condong saat naik/turun (sebelumnya kaku) */
      const yr = dH / Math.max(dt, 1e-3), vy = D.lastY === undefined ? 0 : (D.g.position.y - D.lastY) / Math.max(dt, 1e-3);
      D.bank = (D.bank || 0) + ((-Math.max(-0.5, Math.min(0.5, yr * 0.22))) - (D.bank || 0)) * Math.min(1, dt * 4); D.pit = (D.pit || 0) + ((0.06 - Math.max(-0.3, Math.min(0.3, vy * 0.04))) - (D.pit || 0)) * Math.min(1, dt * 4);
      D.g.rotation.z = D.bank; D.g.rotation.x = D.pit;
    }
    D.lastY = D.g.position.y;
    D.g.userData.anim(D.anim, D.mouthOpen); D.wings.forEach(function (w) { if (D.tf) return; });
    if (!D.tf) { P.boostT = Math.max(P.boostT || 0, 0.2); P.boostF = Math.max(P.boostF || 1, 1.25); }
    if (Math.random() < 0.7) emit(D.g.position.x + rnd(-3, 3) * D.sc * 2, D.g.position.y + rnd(0, 2), D.g.position.z + rnd(-3, 3) * D.sc * 2, { c0: 0x9a4cff, c1: 0x000000, s0: 0.8, life: 0.6, vy: 0.8 });
    if (SK.mCh >= 3 && (SK.cd['shadow:dragon:s1'] || 0) <= 0) SK.mCh = 0;   // seri meteor ulang setelah cooldown 8 detik
  }
  function boom(x, y, z, R, col) {
    VF().ringWave(x, z, 1, R, col, 0.7); VF().ringWave(x, z, 1, R * 0.6, 0xff4fd8, 0.5);
    VF().burst(x, y, z, { n: 50, speed: 13, life: 0.9, s0: 1.6, s1: 0.1, c0: 0xff4fd8, c1: 0x2a0a5a });
    for (let i = 0; i < 7; i++) emit(x + rnd(-R * 0.4, R * 0.4), y + rnd(0, 1.5), z + rnd(-R * 0.4, R * 0.4), { vy: rnd(2, 4), c0: 0x2a0a5a, c1: 0x000000, s0: 2.6, life: 1.3, add: false });
    snd('meteor_hit'); shk(0.4, 0.5);
  }
  function dMeteor() {
    const D = SK.dragon; if (!D || D.tf || D.busy === 'dive') return false;
    const P = PL(), a = U.aimDir(), f = a.t ? U.aimDir() : fwd(); face(f); D.hd = Math.atan2(f.x, f.z); snd('sh_hole'); SK.mCh++;
    const mo = mouth(D); let tx, tz; if (a.t) { tx = a.t.pos.x; tz = a.t.pos.z; } else { tx = mo.x + f.x * 26; tz = mo.z + f.z * 26; }
    const dd = hyp(tx - mo.x, tz - mo.z); if (dd > 44) { tx = mo.x + (tx - mo.x) / dd * 44; tz = mo.z + (tz - mo.z) / dd * 44; }
    const ball = new T.Group(); ball.add(mesh('sph', glow(0x050208, 0.98), 1.5, 1.5, 1.5, 0, 0, 0)); ball.add(mesh('sph', glow(0x9a4cff, 0.45), 2.3, 2.3, 2.3, 0, 0, 0)); const r1 = mesh('torus', glow(0xff4fd8, 0.8), 2.2, 2.2, 2.2, 0, 0, 0), r2 = mesh('torus', glow(0xb06aff, 0.7), 2.8, 2.8, 2.8, 0, 0, 0); r2.rotation.x = 1.2; ball.add(r1, r2); ball.position.set(mo.x, mo.y, mo.z); ball.scale.setScalar(0.1); SK.add(ball, 8);
    const sx = mo.x, sy = mo.y, sz = mo.z, ty = gy(tx, tz) + 1.2; let t = 0, flying = false, done = false; const L = Math.max(1, hyp(tx - sx, tz - sz)), dur = Math.max(0.45, L / 34);
    D.mouthOpen = 0.9; setTimeout(function () { if (SK.dragon === D) D.mouthOpen = null; }, 520);
    VF().burst(mo.x, mo.y, mo.z, { n: 14, speed: 5, life: 0.5, s0: 1, s1: 0.05, c0: 0xb06aff, c1: 0x000000 });
    SK.fx(function (dt) {
      t += dt; if (SK.mode !== 'dragon' && !flying) { SK.kill(ball); return true; }
      if (!flying) { const m2 = SK.dragon ? mouth(SK.dragon) : mo; ball.position.set(m2.x, m2.y, m2.z); ball.scale.setScalar(0.1 + 0.9 * ease(t / 0.45)); r1.rotation.z += dt * 9; r2.rotation.z -= dt * 7; emit(m2.x + rnd(-1.5, 1.5), m2.y + rnd(-1, 1), m2.z + rnd(-1.5, 1.5), { vx: (m2.x - ball.position.x) * 3, c0: 0xb06aff, c1: 0x000000, s0: 0.6, life: 0.4 }); if (t >= 0.45) { flying = true; t = 0; ball.userData.s = { x: ball.position.x, y: ball.position.y, z: ball.position.z }; } return false; }
      const k = Math.min(1, t / dur), s = ball.userData.s; ball.position.set(s.x + (tx - s.x) * k, s.y + (ty - s.y) * k * k + Math.sin(k * Math.PI) * 2, s.z + (tz - s.z) * k); ball.rotation.y += dt * 6; r1.rotation.z += dt * 12; r2.rotation.z -= dt * 9;
      emit(ball.position.x, ball.position.y, ball.position.z, { c0: 0x7a2cff, c1: 0x000000, s0: 1.4, life: 0.5 }); emit(ball.position.x, ball.position.y, ball.position.z, { c0: 0x2a0a5a, c1: 0x000000, s0: 1.8, life: 0.8, add: false });
      let hitEarly = false; if (k > 0.1) U.mons().forEach(function (m) { if (!hitEarly && hyp(m.pos.x - ball.position.x, m.pos.z - ball.position.z) < 2.6 + (m.radius || 0.6) && Math.abs(m.pos.y + 1 - ball.position.y) < 5) hitEarly = true; });
      if (k >= 1 || hitEarly) {
        const x = ball.position.x, z = ball.position.z, y = Math.max(ball.position.y, gy(x, z) + 1); SK.kill(ball); boom(x, y, z, 11, 0x9a4cff);
        const sc = gmm('disc', 0x1a0a2a, 0.8, 7, 7, 7, x, gy(x, z) + 0.12, z, 1.6); sc.rotation.x = -Math.PI / 2; fade(sc, 1.5, 0.8); cracks(x, z, 7, 0x9a4cff, 1.6);
        near(x, z, 9).forEach(function (m) { if (isBoss(m)) hit(m, 3.4, 'shadow', { knock: 3 }, { x: x, z: z }); else hit(m, 4.5, 'shadow', { knock: 9, slow: { t: 2, f: 0.6 } }, { x: x, z: z }); });
        return true;
      } return false;
    });
    return true;
  }
  function dLaser() {
    const D = SK.dragon; if (!D || D.tf || D.busy) return false; D.busy = 'laser'; const P = PL();
    snd('sh_hole'); const mo0 = mouth(D); let t = 0, ht = 0, ang = P.heading, helix = [];
    const L = 40, root = new T.Group(), hold = new T.Group(), cg = new T.Group(); cg.rotation.x = Math.PI / 2; hold.add(cg); root.add(hold);
    const layers = [[5.2, 0x5a1aff, 0.38], [3.4, 0x9a4cff, 0.55], [2.0, 0x050208, 0.92], [1.1, 0xff4fd8, 0.95], [0.5, 0xffffff, 0.9]].map(function (c) { const m = mesh('cyl', glow(c[1], c[2]), c[0], 1, c[0], 0, 0.5, 0, cg); if (c[1] === 0x050208) m.material.blending = T.NormalBlending; return m; });
    for (let i = 0; i < 7; i++) { const r = mesh('torus', glow(i % 2 ? 0xff4fd8 : 0xb06aff, 0.7), 4.5, 4.5, 0.6, 0, 0, 0); root.add(r); helix.push(r); }
    root.visible = false; SK.add(root, 14); const charge = new T.Group(); charge.add(mesh('sph', glow(0x050208, 0.95), 1, 1, 1, 0, 0, 0)); charge.add(mesh('sph', glow(0xb06aff, 0.5), 1.5, 1.5, 1.5, 0, 0, 0)); charge.add(mesh('torus', glow(0xff4fd8, 0.8), 1.8, 1.8, 0.3, 0, 0, 0)); SK.add(charge, 14);
    const hits = { t: 0 }; D.mouthOpen = 1.0;
    const f = SK.fx(function (dt) {
      t += dt; if (SK.mode !== 'dragon' || SK.dragon !== D) { cleanup(); return true; }
      const mo = mouth(D), a = U.aimDir(), want = Math.atan2(a.x, a.z); let dA = Math.atan2(Math.sin(want - ang), Math.cos(want - ang)); ang += Math.max(-2.4 * dt, Math.min(2.4 * dt, dA)); D.hd = ang; P.heading = ang; if (P.model) P.model.rotation.y = ang;
      if (t < 0.95) { charge.position.set(mo.x, mo.y, mo.z); const k = ease(t / 0.95); charge.scale.setScalar(0.3 + k * 2.6); charge.rotation.y += dt * 10; for (let i = 0; i < 3; i++) { const aa = rnd(0, TAU), r = rnd(4, 7); emit(mo.x + Math.cos(aa) * r, mo.y + rnd(-2, 2), mo.z + Math.sin(aa) * r, { vx: -Math.cos(aa) * 9, vz: -Math.sin(aa) * 9, c0: 0xb06aff, c1: 0x000000, s0: 0.7, life: 0.55 }); } if (t < 0.05) snd('li_laser_charge'); return false; }
      if (!root.visible) { root.visible = true; snd('li_laser'); VF().flash('#7a2cff', 0.25, 0.3); shk(0.35, 0.7); }
      const ft = t - 0.95; ht += dt; const dx = Math.sin(ang), dz = Math.cos(ang), ex = mo.x + dx * L, ez = mo.z + dz * L, ey = Math.max(gy(ex, ez) + 1, mo.y - 3);
      charge.position.set(mo.x, mo.y, mo.z); charge.scale.setScalar(2.4 + Math.sin(ft * 30) * 0.2); const open = ease(ft / 0.25) * (ft > 7.4 ? Math.max(0, (8 - ft) / 0.6) : 1);
      root.position.set(mo.x, mo.y, mo.z); hold.lookAt(ex, ey, ez); hold.position.set(0, 0, 0); hold.updateMatrixWorld(); const Ld = hyp(ex - mo.x, ey - mo.y, ez - mo.z); cg.position.z = Ld / 2; layers.forEach(function (m, i) { const w = [5.2, 3.4, 2.0, 1.1, 0.5][i] * open * (1 + Math.sin(ft * 28 + i * 2) * 0.08); m.scale.set(w, Ld, w); });
      helix.forEach(function (r, i) { const u = ((ft * 0.9 + i / helix.length) % 1), px = mo.x + (ex - mo.x) * u, py = mo.y + (ey - mo.y) * u, pz = mo.z + (ez - mo.z) * u; r.position.set(px - mo.x, py - mo.y, pz - mo.z); r.rotation.set(Math.PI / 2 + (ey - mo.y) * 0.01, ang, 0); r.scale.set(4.2 * open * (0.7 + u * 0.4), 4.2 * open * (0.7 + u * 0.4), 0.6); r.rotation.z += ft; });
      for (let i = 0; i < 4; i++) { const u = Math.random(); emit(mo.x + (ex - mo.x) * u + rnd(-2, 2), mo.y + (ey - mo.y) * u + rnd(-2, 2), mo.z + (ez - mo.z) * u + rnd(-2, 2), { c0: Math.random() < 0.5 ? 0xb06aff : 0xff4fd8, c1: 0x000000, s0: 1.0, life: 0.5 }); }
      emit(ex + rnd(-2, 2), gy(ex, ez) + 0.5, ez + rnd(-2, 2), { vy: 5, c0: 0xff4fd8, c1: 0x2a0a5a, s0: 1.4, life: 0.6 }); shk(0.07, 0.1);
      hits.t -= dt; if (hits.t <= 0) { hits.t = 0.25; VF().ringWave(ex, ez, 0.5, 4.5, 0x9a4cff, 0.35);
        U.mons().forEach(function (m) { const sx = ex - mo.x, sz = ez - mo.z, ll = sx * sx + sz * sz, u = Math.max(0, Math.min(1, ((m.pos.x - mo.x) * sx + (m.pos.z - mo.z) * sz) / ll)), d = hyp(m.pos.x - mo.x - sx * u, m.pos.z - mo.z - sz * u); if (d < 3.6 + (m.radius || 0.6)) hit(m, isBoss(m) ? 0.9 : 1.5, 'shadow', { slow: { t: 0.8, f: 0.6 } }, { x: mo.x, z: mo.z }); }); }
      if (ft >= 8) { cleanup(); snd('hole_end'); return true; }
      return false;
    });
    function cleanup() { if (root.parent) SK.kill(root); if (charge.parent) SK.kill(charge); if (SK.dragon === D) { D.busy = null; D.hd = null; D.mouthOpen = null; } }
    f.cleanup = cleanup; return true;
  }
  function dDive() {
    const D = SK.dragon; if (!D || D.tf || D.busy) return false; D.busy = 'dive'; const P = PL(), p = pp(), G = GM(), a = U.aimDir(); let tx, tz;
    if (a.t) { tx = a.t.pos.x; tz = a.t.pos.z; } else { const f = fwd(); tx = p.x + f.x * 14; tz = p.z + f.z * 14; }
    const d0 = hyp(tx - p.x, tz - p.z); if (d0 > 26) { tx = p.x + (tx - p.x) / d0 * 26; tz = p.z + (tz - p.z) / d0 * 26; } if (gy(tx, tz) < 1) { tx = p.x; tz = p.z; }
    P.locked = true; Cx().Stats.iframe = Math.max(Cx().Stats.iframe, 4.5); const sx = p.x, sz = p.z; D.free = { x: sx, y: gy(sx, sz), z: sz }; D.hd = Math.atan2(tx - sx, tz - sz); face({ x: Math.sin(D.hd), z: Math.cos(D.hd) });
    snd('sh_roar'); VF().ringWave(sx, sz, 1, 8, 0x9a4cff, 0.6); let t = 0, locked = false, impacted = false, ring = null, ringIn = null; const own = !G.camOverride, cam = G.camera; let ct = new T.Vector3(cam.position.x, cam.position.y, cam.position.z), cl = new T.Vector3();
    if (own) G.camOverride = function (dt) { if (!SK.dragon || SK.dragon !== D || !D.busy) return false; const gp = D.g.position, k = Math.min(1, dt * 3.5); const bx = gp.x - Math.sin(D.hd) * 22, bz = gp.z - Math.cos(D.hd) * 22, by = (impacted ? gy(tx, tz) + 7 : Math.max(gp.y + 5, gy(bx, bz) + 6)); ct.set(bx, by, bz); cam.position.lerp(ct, k); cl.set(gp.x, gp.y + 2, gp.z); cam.lookAt(cl); return true; };
    const f = SK.fx(function (dt) {
      t += dt; if (SK.mode !== 'dragon' || SK.dragon !== D) { cleanup(); return true; }
      const fr = D.free;
      if (t < 1.15) { const k = ease(t / 1.15); D.alt = 2 + 36 * k; fr.x = sx + (tx - sx) * k * 0.7; fr.z = sz + (tz - sz) * k * 0.7; fr.y = gy(fr.x, fr.z); D.anim += dt * 2; for (let i = 0; i < 3; i++) emit(fr.x + rnd(-4, 4), D.g.position.y - 2, fr.z + rnd(-4, 4), { vy: -4, c0: 0x9a4cff, c1: 0x000000, s0: 1.6, life: 0.7 }); if (t < 0.05) { VF().burst(sx, fr.y + 1, sz, { n: 40, speed: 12, life: 0.8, s0: 2, s1: 0.1, c0: 0x2a0a5a, c1: 0x9a4cff }); shk(0.3, 0.5); } }
      else if (t < 2.1) { if (!locked) { locked = true; snd('sh_hole'); VF().telegraph && VF().telegraph('circle', tx, tz, 12, 0, 1.0); ring = flatDisc(runeTex('rt_sh', '#b06aff', '#2a0a5a'), 8, tx, gy(tx, tz) + 0.25, tz, 0.9, 1.4); ringIn = flatDisc(runeTex('rt_sh2', '#ff4fd8', '#5a1aff'), 4.5, tx, gy(tx, tz) + 0.28, tz, 0.9, 1.4); }
        const k = (t - 1.15) / 0.95; fr.x += (tx - fr.x) * Math.min(1, dt * 5); fr.z += (tz - fr.z) * Math.min(1, dt * 5); fr.y = gy(fr.x, fr.z); D.hd = Math.atan2(tx - fr.x, tz - fr.z + 0.001) ; D.alt = 38 + Math.sin(t * 6) * 0.6; if (ring) { ring.rotation.z += dt * 3; ringIn.rotation.z -= dt * 4; ring.scale.setScalar(1.1 - k * 0.3); } D.g.rotation.x = 0; if (Math.random() < 0.6) emit(tx + rnd(-8, 8), gy(tx, tz) + 0.4, tz + rnd(-8, 8), { vy: 3, c0: 0xff4fd8, c1: 0x2a0a5a, s0: 0.8, life: 0.7 }); }
      else if (t < 2.5) { const k = (t - 2.1) / 0.4; D.alt = 38 * (1 - k * k); fr.x = tx; fr.z = tz; fr.y = gy(tx, tz); D.g.rotation.x = Math.min(1.1, k * 1.5); D.anim += dt * 4; emit(D.g.position.x, D.g.position.y + 2, D.g.position.z, { c0: 0xb06aff, c1: 0x000000, s0: 2.2, life: 0.6 }); emit(D.g.position.x, D.g.position.y + 1, D.g.position.z, { c0: 0x2a0a5a, c1: 0x000000, s0: 2.6, life: 0.9, add: false }); }
      else if (!impacted) {
        impacted = true; D.alt = 0; D.g.rotation.x = 0.25; fr.x = tx; fr.z = tz; fr.y = gy(tx, tz); P.pos.x = tx; P.pos.z = tz; P.pos.y = gy(tx, tz); if (P.resolveCollisions) P.resolveCollisions(G); P.vy = 0;
        boom(tx, gy(tx, tz) + 1, tz, 18, 0x9a4cff); VF().ringWave(tx, tz, 1, 26, 0x5a1aff, 0.9); VF().ringWave(tx, tz, 1, 14, 0xff4fd8, 0.6); VF().flash('#7a2cff', 0.35, 0.4); shk(0.9, 0.9); snd('boom');
        cracks(tx, tz, 16, 0x9a4cff, 4); cracks(tx, tz, 11, 0xff4fd8, 3.5); const sc = gmm('disc', 0x0a0414, 0.85, 12, 12, 12, tx, gy(tx, tz) + 0.1, tz, 4.5); sc.rotation.x = -Math.PI / 2; fade(sc, 4, 0.85);
        const done = new Set(); near(tx, tz, 15).forEach(function (m) { if (done.has(m)) return; done.add(m); hit(m, isBoss(m) ? 5 : 6.5, 'shadow', { knock: isBoss(m) ? 5 : 15, stun: 0.6 }, { x: tx, z: tz }); });
        for (let i = 0; i < 4; i++) setTimeout(function () { if (SK.dragon === D) VF().ringWave(tx, tz, 2, 12 + i * 5, i % 2 ? 0xff4fd8 : 0x9a4cff, 0.6); }, i * 140);
      }
      if (impacted && t >= 3.4) { cleanup(); SK.modeT = 0; return true; }
      return false;
    });
    function cleanup() { P.locked = false; if (own && G.camOverride) G.camOverride = null; if (SK.dragon === D) { D.busy = null; D.free = null; D.hd = null; D.g.rotation.x = 0; } }
    f.cleanup = cleanup; return true;
  }
  const DRAG = {
    s1: { n: 'Meteor', get cd() { return SK.mCh >= 3 ? 8 : 0.7; }, mp: 0, fn: dMeteor },
    s2: { n: 'Naga Laser', cd: 18, mp: 0, fn: dLaser },
    s3: { n: 'Dragon Dive', cd: 12, mp: 0, fn: dDive }, ult: null, ult2: null
  };
  Object.defineProperty(DRAG.s1, 'n', { get: function () { return 'Meteor ' + Math.max(0, 3 - SK.mCh) + '/3'; } });
  DEFS.shadow.dragon = DRAG;
  DEFS.shadow.entity.s3 = { n: 'Naga Bayangan', cd: 39, mp: 0, fn: dragonTransform };
  function leaveDragon() {
    const D = SK.dragon, P = PL(); SK.dragon = null; SK.dragonOp = null; SK.mCh = 0; P.locked = false; if (GM().camOverride && D && D.busy) GM().camOverride = null;
    if (D) { const q = D.g.position; VF().burst(q.x, q.y + 2, q.z, { n: 50, speed: 10, life: 1, s0: 2.2, s1: 0.1, c0: 0x2a0a5a, c1: 0x9a4cff }); VF().ringWave(q.x, q.z, 1, 8, 0x9a4cff, 0.6); for (let i = 0; i < 6; i++) emit(q.x + rnd(-3, 3), q.y + rnd(0, 4), q.z + rnd(-3, 3), { vy: 2, c0: 0x1a0a2a, c1: 0x000000, s0: 3, life: 1.2, add: false }); SK.kill(D.g); }
    const q2 = pp(); VF().burst(q2.x, q2.y + 1, q2.z, { n: 30, speed: 7, life: 0.8, s0: 1.2, s1: 0.1, c0: 0xb06aff, c1: 0x000000 }); snd('poof');
  }

  /* =====================================================================
     LIGHT - SUPERNOVA: pilar cahaya, FREEZE nyata + damage berkala
     ===================================================================== */
  const frozenMap = new Map();
  function freezeOn(m) {
    if (frozenMap.has(m)) return frozenMap.get(m);
    const rec = { be: m.mats.map(function (mt) { return mt.userData.be || 0; }), ring: null, bt: 0 };
    m.mats.forEach(function (mt) { mt.userData.be = 0x8a6a18; });
    const ring = new T.Mesh(new T.TorusGeometry(1, 0.06, 6, 28), new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false })); const lock = new T.Mesh(new T.CylinderGeometry(0.7, 0.7, 1, 14, 1, true), new T.MeshBasicMaterial({ color: 0xffd35a, transparent: true, opacity: 0.28, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
    ring.rotation.x = Math.PI / 2; const grp = new T.Group(); grp.add(ring); grp.add(lock); GM().scene.add(grp); rec.ring = grp; rec.r = ring; rec.l = lock; frozenMap.set(m, rec);
    if (m.state === 'windup' || m.state === 'cast') { m.state = 'chase'; m.cast = null; m.windT = 0; }
    return rec;
  }
  function freezeOff(m) {
    const rec = frozenMap.get(m); if (!rec) return; frozenMap.delete(m);
    if (m.mats) m.mats.forEach(function (mt, i) { mt.userData.be = rec.be[i] || 0; });
    if (!m.dead && !(m.freezeT > 0)) m.stunT = 0;
    if (rec.ring) { if (rec.ring.parent) rec.ring.parent.remove(rec.ring); disposeTree(rec.ring); }
  }
  function freezeAll() { Array.from(frozenMap.keys()).forEach(freezeOff); }
  function pillar(tex) {
    const g = new T.Group();
    const outer = new T.Mesh(new T.CylinderGeometry(1.0, 1.5, 36, 16, 1, true), new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.26, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, color: 0xffb02a })); outer.position.y = 18; g.add(outer);
    const core = mesh('cyl', glow(0xffc040, 0.4), 0.3, 36, 0.3, 0, 18, 0, g);
    const rings = []; for (let i = 0; i < 4; i++) { const r = mesh('torus', glow(0xffe08a, 0.7), 2.1 - i * 0.12, 2.1 - i * 0.12, 0.22, 0, 3 + i * 8, 0, g); r.rotation.x = Math.PI / 2; rings.push(r); }
    const base = new T.Mesh(new T.CircleGeometry(3.6, 32), discMat(runeTex('rt_li', '#ffe08a', '#ffd35a'), 0.6)); base.rotation.x = -Math.PI / 2; base.position.y = 0.2; g.add(base);
    const flare = mesh('sph', glow(0xffd25a, 0.35), 2.2, 0.9, 2.2, 0, 36, 0, g); g.userData = { outer: outer, rings: rings, base: base, flare: flare, tex: tex }; return g;
  }
  function liSupernova() {
    const dur = 16, P = PL(), p = pp(), cx = p.x, cz = p.z, R = 11; U.startMode('supernova', dur); snd('li_nova'); Cx().UI.banner('SUPERNOVA LIGHT');
    B2.env(0xf0cf86, 0xf0d596, 130, 520); B2.overlay('radial-gradient(ellipse at center, rgba(255,220,140,0) 55%, rgba(255,190,80,.2) 100%)', 1); VF().flash('#ffd98a', 0.18, 0.4); shk(0.3, 0.7);
    const tex = streamTex('st_li', 'rgba(255,214,120,0.9)', '#fff6d0'), pil = [];
    for (let i = 0; i < 6; i++) { const t2 = tex.clone(); t2.needsUpdate = true; t2.wrapS = t2.wrapT = T.RepeatWrapping; const g = pillar(t2); g.userData.ph = i / 6 * TAU; GM().scene.add(g); pil.push(g); }
    const disc = new T.Mesh(new T.CircleGeometry(R + 4, 56), discMat(runeTex('rt_li', '#ffe08a', '#ffd35a'), 0.0)); disc.rotation.x = -Math.PI / 2; disc.position.set(cx, gy(cx, cz) + 0.25, cz); GM().scene.add(disc);
    const disc2 = new T.Mesh(new T.RingGeometry(3, 5, 40), discMat(runeTex('rt_li2', '#ffffff', '#ffe08a'), 0.0)); disc2.rotation.x = -Math.PI / 2; disc2.position.set(cx, gy(cx, cz) + 0.3, cz); GM().scene.add(disc2);
    VF().ringWave(cx, cz, 1, 18, 0xffe08a, 0.9); let t = 0, dmgT = 0.6, ccT = 0, sp = 0;
    const f = SK.pillarFx = SK.fx(function (dt) {
      t += dt; const ramp = Math.min(1, t / 1.0), out = t > dur - 1 ? Math.max(0, dur - t) : 1; disc.rotation.z += dt * 0.4; disc2.rotation.z -= dt * 0.9; disc.material.opacity = 0.5 * ramp * out; disc2.material.opacity = 0.4 * ramp * out;
      pil.forEach(function (g, i) { const a = g.userData.ph + t * 0.8, r = R * ramp, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; g.position.set(x, gy(x, z), z); g.scale.set(out, Math.max(0.001, ramp * out), out); g.userData.tex.offset.y -= dt * 1.4; g.userData.base.rotation.z += dt * 1.2;
        g.userData.rings.forEach(function (r2, j) { r2.rotation.z += dt * (1.5 + j * 0.5); r2.position.y = 3 + j * 8 + Math.sin(t * 2 + j) * 0.5; });
        for (let k = 0; k < 2; k++) { const ph = t * 3 + k * 3.1 + i, orr = 2.6; emit(x + Math.cos(ph) * orr, gy(x, z) + 1 + ((t * 4 + k * 5 + i) % 14), z + Math.sin(ph) * orr, { c0: 0xffe08a, c1: 0xfff6d0, s0: 0.4, life: 0.5, vy: 1 }); }
        if (Math.random() < dt * 22) { const dx = cx - x, dz = cz - z, d = hyp(dx, dz) || 1; emit(x, gy(x, z) + 0.8, z, { vx: dx / d * 6, vz: dz / d * 6, c0: 0xffd35a, c1: 0xffffff, s0: 0.55, life: 1.4 }); } });
      // pusat Supernova: cahaya mengalir menuju titik tengah
      if (Math.random() < dt * 14) emit(cx + rnd(-2, 2), gy(cx, cz) + rnd(0.5, 6), cz + rnd(-2, 2), { vy: 3, c0: 0xffffff, c1: 0xffd35a, s0: 0.7, life: 0.9 });
      const live = near(cx, cz, R + 4);
      live.forEach(function (m) {
        const rec = freezeOn(m); rec.ring.position.set(m.pos.x, m.pos.y + 0.15, m.pos.z); const sc = (m.radius || 0.7) * 1.4 + 0.4; rec.r.scale.setScalar(sc); rec.l.scale.set(sc, 3.2 * (m.def.bossScale || 1), sc); rec.l.position.y = 1.6; rec.r.rotation.z += dt * 2;
        if (!isBoss(m)) { m.stunT = Math.max(m.stunT || 0, 0.3); if (m.kb) m.kb.set(0, 0, 0); } else if (ccT <= 0) { Cx().Monsters.applyCC(m, 'stun', 0.6); }
        if (Math.random() < dt * 4) emit(m.pos.x + rnd(-1, 1), m.pos.y + rnd(0.3, 2.5), m.pos.z + rnd(-1, 1), { c0: 0xffe08a, c1: 0xffffff, s0: 0.4, life: 0.6, vy: 1.2 });
      });
      if (ccT <= 0) ccT = 0.5; else ccT -= dt;
      Array.from(frozenMap.keys()).forEach(function (m) { if (m.dead || m.released || live.indexOf(m) < 0) freezeOff(m); });   // keluar area / mati -> dilepas
      dmgT -= dt; if (dmgT <= 0 && t < dur - 0.6) {   // damage berkala bertahap
        dmgT = 1.0; VF().ringWave(cx, cz, 1, R + 5, 0xffe08a, 0.6); shk(0.08, 0.15);
        live.forEach(function (m) { if (isBoss(m)) hit(m, 1.3, 'light', null, { x: cx, z: cz }); else hit(m, 0, 'light', null, { x: cx, z: cz }, Math.max(8, Math.round(m.maxHp * 0.085))); VF().burst(m.pos.x, m.pos.y + 1.4, m.pos.z, { n: 8, speed: 4, life: 0.5, s0: 0.7, s1: 0.04, c0: 0xffe08a, c1: 0xffffff }); });
      }
      if (SK.mode !== 'supernova' || t >= dur) { cleanup(); return true; }
      return false;
    });
    function cleanup() { freezeAll(); pil.forEach(function (g) { if (g.parent) g.parent.remove(g); disposeTree(g); }); [disc, disc2].forEach(function (o) { if (o.parent) o.parent.remove(o); disposeTree(o); }); }
    f.cleanup = cleanup;
  }
  DEFS.light[''].ult.fn = liSupernova;

  /* =====================================================================
     DUALITY - Clone / Pillar Slash / Sky Slash / LIGHTDARK + BRUTAL
     ===================================================================== */
  const slash0 = DEFS.duality[''].s1.fn, dayNightDef = DEFS.duality[''].ult;
  SK.cloneCd = 0; SK.clone = null;
  function makeClone() {
    const P = PL(); if (!P.model) return null; const c = P.model.clone(true), mts = [], kill = []; let i = 0;
    c.traverse(function (n) { if (n.userData && n.userData.fxPart) kill.push(n); if (n.isMesh) { const gold = (i++ % 2) === 0, mt = new T.MeshLambertMaterial({ color: gold ? 0xfff0c0 : 0x1a0a30, emissive: gold ? 0x8a6a20 : 0x5a1aff, transparent: true, opacity: 0.0, depthWrite: false }); n.material = mt; n.castShadow = false; mts.push(mt); } });
    kill.forEach(function (n) { if (n.parent) n.parent.remove(n); }); c.rotation.x = 0; return { g: c, mts: mts };
  }
  function spawnClone() {
    if (SK.clone || SK.cloneCd > 0) return false; const P = PL(), p = pp(), cl = makeClone(); if (!cl) return false;
    const a = P.heading + 1.4, x = p.x + Math.sin(a) * 2.2, z = p.z + Math.cos(a) * 2.2; cl.g.position.set(x, gy(x, z), z); cl.g.rotation.y = P.heading; cl.g.scale.copy(P.model.scale).multiplyScalar(0.3); GM().scene.add(cl.g);
    const C = SK.clone = { g: cl.g, mts: cl.mts, t: 0, life: 9, atk: 0.8, x: x, z: z, sc: P.model.scale.x, tg: null };
    SK.cloneCd = 10; snd('sh_clone'); VF().ringWave(x, z, 0.5, 4, 0xffe08a, 0.5); VF().ringWave(x, z, 0.5, 3, 0x9a4cff, 0.6);
    const col = gmm('cyl', 0xffe08a, 0.6, 1.4, 9, 1.4, x, gy(x, z) + 4.5, z, 0.6), col2 = gmm('cyl', 0x7a2cff, 0.5, 2.0, 7, 2.0, x, gy(x, z) + 3.5, z, 0.6); fade(col, 0.5, 0.6); fade(col2, 0.55, 0.5);
    VF().burst(x, gy(x, z) + 1, z, { n: 26, speed: 6, life: 0.8, s0: 1, s1: 0.05, c0: 0xffe08a, c1: 0x7a2cff }); return true;
  }
  function endClone(C) { if (!C) return; VF().burst(C.g.position.x, C.g.position.y + 1, C.g.position.z, { n: 20, speed: 5, life: 0.7, s0: 1, s1: 0.05, c0: 0x9a4cff, c1: 0xffe08a }); if (C.g.parent) C.g.parent.remove(C.g); C.mts.forEach(function (m) { m.dispose(); }); if (SK.clone === C) SK.clone = null; }
  function cloneTick(dt) {
    if (SK.cloneCd > 0) SK.cloneCd -= dt; const C = SK.clone, P = PL(); if (!C) return; C.t += dt; C.atk -= dt;
    const k = ease(C.t / 0.6), out = C.t > C.life - 0.8 ? Math.max(0, (C.life - C.t) / 0.8) : 1; C.mts.forEach(function (m, i) { m.opacity = 0.78 * k * out; if (i % 2 === 0) m.emissive.setHex(0x8a6a20 + (Math.sin(C.t * 6) > 0 ? 0x101000 : 0)); });
    C.g.scale.setScalar(C.sc * (0.3 + 0.7 * k)); let tg = C.tg; if (!tg || tg.dead || hyp(tg.pos.x - P.pos.x, tg.pos.z - P.pos.z) > 28) { tg = C.tg = U.nearest(P.pos.x, P.pos.z, 22); }
    let gx, gz, sp = 9;
    if (tg) { const d = hyp(tg.pos.x - C.x, tg.pos.z - C.z) || 1; gx = tg.pos.x - (tg.pos.x - C.x) / d * 2.2; gz = tg.pos.z - (tg.pos.z - C.z) / d * 2.2; C.g.rotation.y = Math.atan2(tg.pos.x - C.x, tg.pos.z - C.z); } else { const a = P.heading + 1.4; gx = P.pos.x + Math.sin(a) * 2.4; gz = P.pos.z + Math.cos(a) * 2.4; C.g.rotation.y = P.heading; sp = 7; }
    const dx = gx - C.x, dz = gz - C.z, dd = hyp(dx, dz); if (dd > 0.2) { const st = Math.min(dd, sp * dt); C.x += dx / dd * st; C.z += dz / dd * st; } C.g.position.set(C.x, gy(C.x, C.z) + Math.sin(C.t * 3) * 0.1, C.z);
    if (dd > 40) { C.x = P.pos.x; C.z = P.pos.z; }
    if (Math.random() < 0.5) emit(C.x + rnd(-0.4, 0.4), C.g.position.y + rnd(0.2, 2), C.z + rnd(-0.4, 0.4), { c0: Math.random() < 0.5 ? 0xffe08a : 0x9a4cff, c1: 0x000000, s0: 0.35, life: 0.5, vy: 1 });
    if (tg && C.atk <= 0 && hyp(tg.pos.x - C.x, tg.pos.z - C.z) < 3.6) {
      C.atk = 0.75; const left = Math.random() < 0.5, ang = Math.atan2(tg.pos.x - C.x, tg.pos.z - C.z); snd(left ? 'sh_claw' : 'li_flash'); slashArc(C.x + Math.sin(ang) * 1.4, C.g.position.y + 1.3, C.z + Math.cos(ang) * 1.4, ang, left ? 0x9a4cff : 0xffe08a, 2.5, 0.5, 0.22, left ? 0.5 : -0.5);
      hit(tg, isBoss(tg) ? 1.0 : 1.6, left ? 'shadow' : 'light', { knock: 1.2 }, { x: C.x, z: C.z }); VF().burst(tg.pos.x, tg.pos.y + 1.3, tg.pos.z, { n: 10, speed: 5, life: 0.4, s0: 0.8, s1: 0.05, c0: left ? 0x9a4cff : 0xffe08a, c1: 0xffffff });
    }
    if (C.t >= C.life) endClone(C);
  }
  function dClone() {
    const r = slash0(); const ok = spawnClone(); if (!ok && SK.cloneCd > 0 && !SK.clone) { /* clone masih cooldown: hanya tebasan */ }
    return r === false ? false : true;
  }
  function dPillar() {
    const P = PL(), p = pp(), a = U.aimDir(), f = a.t ? a : fwd(); face(f); snd('li_flash'); let tx, tz; if (a.t) { tx = a.t.pos.x; tz = a.t.pos.z; } else { tx = p.x + f.x * 10; tz = p.z + f.z * 10; } const d0 = hyp(tx - p.x, tz - p.z); if (d0 > 22) { tx = p.x + (tx - p.x) / d0 * 22; tz = p.z + (tz - p.z) / d0 * 22; }
    const ang = Math.atan2(f.x, f.z); slashArc(p.x + f.x * 1.6, p.y + 1.4, p.z + f.z * 1.6, ang, 0xffe08a, 3.4, 0.7, 0.3, 0.3); slashArc(p.x + f.x * 1.6, p.y + 1.35, p.z + f.z * 1.6, ang, 0x7a2cff, 3.0, 0.45, 0.34, -0.3);
    VF().burst(p.x + f.x * 1.5, p.y + 1.4, p.z + f.z * 1.5, { n: 16, speed: 7, life: 0.5, s0: 0.9, s1: 0.05, c0: 0xffe08a, c1: 0x7a2cff });
    const gh = gy(tx, tz), mk = flatDisc(runeTex('rt_dual', '#ffe08a', '#7a2cff'), 5.5, tx, gh + 0.25, tz, 0.8, 1.1); fade(mk, 1.0, 0.8); VF().telegraph && VF().telegraph('circle', tx, tz, 11, 0, 0.55);
    let t = 0, fell = false; const pil = new T.Group(); const core = mesh('cyl', glow(0xfff0b0, 0.95), 1.6, 40, 1.6, 0, 20, 0, pil), sh = mesh('cyl', glow(0x7a2cff, 0.5), 2.8, 40, 2.8, 0, 20, 0, pil); pil.position.set(tx, gh + 44, tz); pil.visible = false; SK.add(pil, 3);
    SK.fx(function (dt) {
      t += dt; if (t < 0.35) return false; if (!fell) { fell = true; pil.visible = true; snd('li_nova'); }
      const k = Math.min(1, (t - 0.35) / 0.18); pil.position.y = gh + 44 * (1 - k * k) - 0 ; core.scale.x = core.scale.z = 1.6 * (0.8 + Math.sin(t * 40) * 0.1); emit(tx + rnd(-1, 1), gh + 2 + rnd(0, 20) * (1 - k), tz + rnd(-1, 1), { c0: 0xffe08a, c1: 0x7a2cff, s0: 0.8, life: 0.4 });
      if (k >= 1) {
        VF().ringWave(tx, tz, 1, 12, 0xffe08a, 0.7); VF().ringWave(tx, tz, 1, 8, 0x7a2cff, 0.6); VF().burst(tx, gh + 1, tz, { n: 40, speed: 11, life: 0.8, s0: 1.4, s1: 0.08, c0: 0xffe08a, c1: 0x5a1aff }); VF().burst(tx, gh + 1, tz, { n: 20, speed: 8, life: 0.8, s0: 1.2, s1: 0.08, c0: 0x2a0a5a, c1: 0x000000, add: false }); shk(0.35, 0.4); snd('boom'); cracks(tx, tz, 7, 0xffe08a, 1.5);
        near(tx, tz, 6).forEach(function (m) { hit(m, isBoss(m) ? 3.2 : 4.2, 'light', { knock: 3, slow: { t: 2, f: 0.6 } }, { x: tx, z: tz }); });
        SK.kill(pil); const ring2 = gmm('cyl', 0xffe08a, 0.5, 5, 12, 5, tx, gh + 6, tz, 0.5); fade(ring2, 0.45, 0.5); return true;
      } return false;
    });
    return true;
  }
  function dSky() {
    const P = PL(), p = pp(), G = GM(), a = U.aimDir(); let tx, tz; if (a.t) { tx = a.t.pos.x; tz = a.t.pos.z; } else { const f = fwd(); tx = p.x + f.x * 7; tz = p.z + f.z * 7; } const d0 = hyp(tx - p.x, tz - p.z); if (d0 > 14) { tx = p.x + (tx - p.x) / d0 * 14; tz = p.z + (tz - p.z) / d0 * 14; } if (gy(tx, tz) < 1) { tx = p.x; tz = p.z; }
    P.locked = true; Cx().Stats.iframe = Math.max(Cx().Stats.iframe, 3); const sx = p.x, sz = p.z, sy = p.y, hd = Math.atan2(tx - sx, tz - sz); face({ x: Math.sin(hd), z: Math.cos(hd) }); snd('sh_clone');
    const disc = flatDisc(runeTex('rt_dual', '#ffe08a', '#7a2cff'), 4.5, sx, gy(sx, sz) + 0.25, sz, 0.9, 1.2); fade(disc, 1.1, 0.9); let t = 0, phase = 0, slashed = false; const done = new Set(); const own = !G.camOverride, cam = G.camera, ct = new T.Vector3(), cl = new T.Vector3();
    if (own) G.camOverride = function (dt) { if (!SK.sky) return false; const q = P.pos, k = Math.min(1, dt * 3); ct.set(q.x - Math.sin(hd) * 13, q.y + 5.5, q.z - Math.cos(hd) * 13); cam.position.lerp(ct, k); cl.set(q.x, q.y + 1.5, q.z); cam.lookAt(cl); return true; };
    SK.sky = true;
    const f = SK.fx(function (dt) {
      t += dt; const q = P.pos;
      if (t < 0.6) { for (let i = 0; i < 4; i++) { const aa = rnd(0, TAU), r = rnd(2.5, 4); emit(q.x + Math.cos(aa) * r, q.y + rnd(0.2, 2.6), q.z + Math.sin(aa) * r, { vx: -Math.cos(aa) * 6, vz: -Math.sin(aa) * 6, c0: i % 2 ? 0xffe08a : 0x7a2cff, c1: 0xffffff, s0: 0.6, life: 0.5 }); } P.pos.y = sy; return false; }   // kumpulkan energi
      if (t < 1.2) { const k = ease((t - 0.6) / 0.6); P.pos.y = sy + 11 * k; P.vy = 0; if (t - dt < 0.6) { snd('li_flash'); VF().burst(q.x, q.y, q.z, { n: 24, speed: 8, life: 0.6, s0: 1.2, s1: 0.05, c0: 0xffe08a, c1: 0x7a2cff }); VF().ringWave(q.x, q.z, 0.5, 5, 0xffe08a, 0.5); }
        P.pos.x = sx + (tx - sx) * k * 0.5; P.pos.z = sz + (tz - sz) * k * 0.5; emit(q.x, q.y, q.z, { c0: 0xffe08a, c1: 0x7a2cff, s0: 1.2, life: 0.6 }); return false; }
      if (t < 1.5) { P.vy = 0; if (!slashed) { slashed = true; snd('sh_roar'); const cx = q.x, cz = q.z; slashArc(cx, q.y + 1.5, cz, hd, 0xffe08a, 5.2, 1.0, 0.4, 0.9); slashArc(cx, q.y + 1.5, cz, hd + 0.4, 0x7a2cff, 5.0, 0.8, 0.45, -0.9); slashArc(cx, q.y + 1.3, cz, hd - 0.3, 0xffffff, 3.8, 0.4, 0.35, 0.2); VF().flash('#ffe6a0', 0.2, 0.25); shk(0.25, 0.3); }
        P.pos.x += (tx - P.pos.x) * Math.min(1, dt * 2); P.pos.z += (tz - P.pos.z) * Math.min(1, dt * 2); return false; }
      if (t < 1.8) { const k = (t - 1.5) / 0.3, gh = gy(P.pos.x, P.pos.z); P.pos.y = sy + 11 + (gh - sy - 11) * k * k; P.pos.x += (tx - P.pos.x) * Math.min(1, dt * 8); P.pos.z += (tz - P.pos.z) * Math.min(1, dt * 8); emit(q.x, q.y + 1, q.z, { c0: 0xffe08a, c1: 0x7a2cff, s0: 1.6, life: 0.5 }); return false; }
      if (phase === 0) { phase = 1;
        P.pos.x = tx; P.pos.z = tz; P.pos.y = gy(tx, tz); P.vy = 0; if (P.resolveCollisions) P.resolveCollisions(G); const lx = P.pos.x, lz = P.pos.z, gh = gy(lx, lz);
        VF().ringWave(lx, lz, 1, 22, 0xffe08a, 0.8); VF().ringWave(lx, lz, 1, 16, 0x7a2cff, 0.8); VF().ringWave(lx, lz, 1, 10, 0xffffff, 0.5); VF().burst(lx, gh + 1, lz, { n: 40, speed: 14, life: 1.0, s0: 1.6, s1: 0.08, c0: 0xffe08a, c1: 0xffffff }); VF().burst(lx, gh + 1, lz, { n: 40, speed: 14, life: 1.0, s0: 1.6, s1: 0.08, c0: 0x7a2cff, c1: 0x000000 });
        cracks(lx, lz, 13, 0xffe08a, 3.5); cracks(lx, lz, 10, 0x7a2cff, 3); VF().flash('#fff0c0', 0.25, 0.3); shk(0.8, 0.8); snd('boom'); snd('meteor_hit');
        const l1 = gmm('cyl', 0xffe08a, 0.55, 6, 20, 6, lx, gh + 10, lz, 0.6), l2 = gmm('cyl', 0x7a2cff, 0.5, 8, 18, 8, lx, gh + 9, lz, 0.6); fade(l1, 0.55, 0.55); fade(l2, 0.55, 0.5);
        near(lx, lz, 12).forEach(function (m) { if (done.has(m)) return; done.add(m); if (isBoss(m)) hit(m, 0, 'duality', { knock: 3 }, { x: lx, z: lz }, 5000); else hit(m, 0, 'duality', { knock: 6 }, { x: lx, z: lz }, m.maxHp + 99); });   // satu kali per target
        for (let i = 0; i < 3; i++) setTimeout(function () { VF().ringWave(lx, lz, 2, 10 + i * 4, i % 2 ? 0x7a2cff : 0xffe08a, 0.5); }, i * 120);
      }
      if (t >= 2.4) { cleanup(); return true; } return false;
    });
    function cleanup() { P.locked = false; SK.sky = false; if (own && G.camOverride) G.camOverride = null; const q = P.pos, gh = gy(q.x, q.z); if (q.y > gh + 0.2) q.y = gh; P.vy = 0; }
    f.cleanup = cleanup; return true;
  }
  DEFS.duality[''].s1 = { n: 'Clone', cd: 2.5, mp: 10, fn: dClone };
  DEFS.duality[''].s2 = { n: 'Pillar Slash', cd: 8, mp: 14, fn: dPillar };
  DEFS.duality[''].s3 = { n: 'Sky Slash', cd: 24, mp: 20, fn: dSky };
  DEFS.duality[''].ult2 = { n: dayNightDef.n, cd: 60, mp: dayNightDef.mp, fn: dayNightDef.fn };

  /* ---------- LIGHTDARK ---------- */
  const LDUR = 26; SK.ld = null; SK.brutal = null;
  function portalMesh(gold) {
    const c1 = gold ? '#ffe08a' : '#b06aff', c2 = gold ? '#ffd35a' : '#5a1aff', g = new T.Group();
    const disc = new T.Mesh(new T.CircleGeometry(6.2, 48), discMat(runeTex(gold ? 'rt_pg' : 'rt_ps', c1, c2), 0.95)); g.add(disc);
    const inner = new T.Mesh(new T.CircleGeometry(4.6, 40), new T.MeshBasicMaterial({ color: gold ? 0xfff2c0 : 0x08020f, transparent: true, opacity: gold ? 0.55 : 0.92, side: T.DoubleSide, depthWrite: false })); inner.position.z = 0.05; g.add(inner);
    const r1 = new T.Mesh(new T.TorusGeometry(6.4, 0.32, 8, 56), new T.MeshBasicMaterial({ color: gold ? 0xffe08a : 0x9a4cff, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false })); g.add(r1);
    const r2 = new T.Mesh(new T.TorusGeometry(5.2, 0.14, 6, 48), new T.MeshBasicMaterial({ color: gold ? 0xffffff : 0xff4fd8, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false })); g.add(r2);
    const sp = []; for (let i = 0; i < 8; i++) { const s = mesh('octa', glow(gold ? 0xffe08a : 0xb06aff, 0.85), 0.22, 0.9, 0.22, 0, 0, 0, g); s.userData.a = i / 8 * TAU; sp.push(s); }
    g.userData = { disc: disc, r1: r1, r2: r2, sp: sp, inner: inner, gold: gold }; return g;
  }
  function portalTick(g, dt, open) {
    const u = g.userData; g.scale.setScalar(Math.max(0.001, open)); u.disc.rotation.z += dt * (u.gold ? 0.8 : -0.8); u.r1.rotation.z += dt * 0.5; u.r2.rotation.z -= dt * 1.2;
    u.sp.forEach(function (s) { s.userData.a += dt * 1.4; s.position.set(Math.cos(s.userData.a) * 6.9, Math.sin(s.userData.a) * 6.9, 0); s.rotation.z = s.userData.a; });
    if (open > 0.5 && Math.random() < dt * 25) { const a = rnd(0, TAU), r = rnd(1, 6); V3.set(Math.cos(a) * r, Math.sin(a) * r, 0); g.localToWorld(V3); emit(V3.x, V3.y, V3.z, { c0: u.gold ? 0xffe08a : 0x9a4cff, c1: u.gold ? 0xffffff : 0x000000, s0: 0.7, life: 0.8, vy: -1 }); }
  }
  function buildAlly(kind) {
    const def = S.BOSSES[kind === 'light' ? 'radiant' : 'voidwarden'], r = def.build(), g = r.group; r.mats.forEach(function (m) { m.transparent = true; m.opacity = 0; m.depthWrite = false; });
    const wrap = new T.Group(); wrap.add(g); const sc = 1.3; g.scale.setScalar(sc); GM().scene.add(wrap);
    return { kind: kind, wrap: wrap, g: g, mats: r.mats, parts: r.parts || {}, x: 0, z: 0, y: 0, state: 'emerge', t: 0, atk: 1.2, skc: 4 + (kind === 'light' ? 0 : 1.5), tg: null, tgT: 0, pose: 0, ph: rnd(0, 6), faceA: 0, sc: sc, gone: false, mv: 0, lunge: 0 };
  }
  function allyFade(A, op) { A.mats.forEach(function (m) { m.opacity = op; }); }
  function summonLD() {
    const P = PL(), p = pp(), St = Cx().Stats; U.startMode('lightdark', LDUR); P.locked = true; St.iframe = Math.max(St.iframe, 3); const hd = P.heading, rx = Math.cos(hd), rz = -Math.sin(hd), fx = Math.sin(hd), fz = Math.cos(hd);
    snd('abyss'); Cx().UI.banner('LIGHTDARK'); VF().flash('#fff0c0', 0.25, 0.4); toast('LIGHTDARK: Boss Cahaya & Bayangan menjadi sekutu', 'good');
    const cx = p.x, cz = p.z, base = gy(cx, cz), LD = SK.ld = { t: 0, cx: cx, cz: cz, allies: [], exiting: false, pg: null, ps: null, circ: null };
    LD.circ = flatDisc(runeTex('rt_dual', '#ffe08a', '#7a2cff'), 9, cx, base + 0.25, cz, 0.0, 9999); LD.circ.userData.keep = true;
    const mk = function (gold, side) { const g = portalMesh(gold); g.position.set(cx + rx * side * 15 + fx * 5, base + 17, cz + rz * side * 15 + fz * 5); g.lookAt(cx, base + 6, cz); g.scale.setScalar(0.001); GM().scene.add(g); return g; };
    LD.pg = mk(true, -1); LD.ps = mk(false, 1);
    // BRUTAL aktif bersama ultimate
    startBrutal(LDUR);
    LD.lightA = buildAlly('light'); LD.shadowA = buildAlly('shadow'); LD.allies = [LD.lightA, LD.shadowA];
    const f = SK.fx(function (dt) {
      const L = SK.ld; if (!L) return true; L.t += dt; const t = L.t, q = pp();
      if (t < 1.8) { P.locked = true; const arm = P.parts && P.parts.armR, arm2 = P.parts && P.parts.armL; if (arm) arm.rotation.x = -2.6 * ease(t / 0.5); if (arm2) arm2.rotation.x = -2.6 * ease(t / 0.5); } else if (P.locked && t < 2.4) P.locked = false;
      L.circ.material.opacity = Math.min(0.85, t * 1.2) * (L.exiting ? Math.max(0, SK.modeT / 1.5) : 1); L.circ.rotation.z += dt * 0.5; L.circ.position.set(L.cx, gy(L.cx, L.cz) + 0.25, L.cz);
      if (t < 2.0) for (let i = 0; i < 4; i++) { const aa = rnd(0, TAU), r = rnd(3, 7); emit(q.x + Math.cos(aa) * r, q.y + rnd(0.2, 3), q.z + Math.sin(aa) * r, { vx: -Math.cos(aa) * 6, vz: -Math.sin(aa) * 6, vy: 2, c0: i % 2 ? 0xffe08a : 0x7a2cff, c1: 0xffffff, s0: 0.6, life: 0.6 });}
      const openG = ease((t - 0.8) / 1.0), openS = ease((t - 1.0) / 1.0), closing = L.exiting ? Math.max(0, SK.modeT / 1.2) : 1; portalTick(L.pg, dt, Math.min(openG, closing)); portalTick(L.ps, dt, Math.min(openS, closing));
      if (t > 0.8 && t < 1.0) { snd('trans'); shk(0.25, 0.5); } if (t > 1.0 && t < 1.05) VF().flash('#7a2cff', 0.15, 0.3);
      L.allies.forEach(function (A, i) { if (A.gone) return; const por = i === 0 ? L.pg : L.ps;
        if (A.state === 'emerge') { const st = 2.0 + i * 0.3; if (t < st) { A.wrap.visible = false; return; } A.wrap.visible = true; const k = Math.min(1, (t - st) / 1.1);
          if (A.t === 0) { A.t = 0.001; A.px = por.position.x; A.py = por.position.y; A.pz = por.position.z; A.tx = cx + (i === 0 ? -1 : 1) * rx * 5 + fx * 4; A.tz = cz + (i === 0 ? -1 : 1) * rz * 5 + fz * 4; snd(i === 0 ? 'li_nova' : 'sh_roar'); VF().burst(A.px, A.py, A.pz, { n: 30, speed: 9, life: 0.8, s0: 1.4, s1: 0.06, c0: i === 0 ? 0xffe08a : 0x9a4cff, c1: i === 0 ? 0xffffff : 0x000000 }); }
          A.x = A.px + (A.tx - A.px) * k; A.z = A.pz + (A.tz - A.pz) * k; A.y = A.py + (gy(A.tx, A.tz) - A.py) * k * k; allyFade(A, Math.min(0.97, k * 2)); A.wrap.scale.setScalar(0.4 + 0.6 * ease(k)); A.wrap.position.set(A.x, A.y, A.z); A.faceA = Math.atan2(cx - A.x, cz - A.z); A.wrap.rotation.y = A.faceA;
          emit(A.x, A.y + 3, A.z, { c0: i === 0 ? 0xffe08a : 0x9a4cff, c1: 0xffffff, s0: 1.3, life: 0.5 }); if (k >= 1) { A.state = 'idle'; A.t = 0; allyFade(A, 1); A.mats.forEach(function (m) { m.transparent = false; m.depthWrite = true; m.needsUpdate = true; }); const gh = gy(A.x, A.z); A.y = gh; VF().ringWave(A.x, A.z, 1, 14, i === 0 ? 0xffe08a : 0x9a4cff, 0.8); VF().ringWave(A.x, A.z, 1, 8, 0xffffff, 0.5); VF().burst(A.x, gh + 1, A.z, { n: 40, speed: 12, life: 0.9, s0: 1.6, s1: 0.08, c0: i === 0 ? 0xffe08a : 0x9a4cff, c1: i === 0 ? 0xffffff : 0x000000 }); shk(0.5, 0.6); snd('boom'); }
          return; }
        allyTick(A, dt, L, i); });
      if (!L.exiting && SK.modeT < 2.6 && SK.mode === 'lightdark') { L.exiting = true; L.exT = 0; snd('trans'); }
      if (L.exiting) { L.exT += dt; L.allies.forEach(function (A) { if (A.gone || A.state === 'emerge') return; A.state = 'leave'; const k = Math.min(1, L.exT / 1.3), por = A === L.lightA ? L.pg : L.ps; A.x += (por.position.x - A.x) * dt * 2; A.z += (por.position.z - A.z) * dt * 2; A.y += (por.position.y - A.y) * dt * 3.2; A.wrap.position.set(A.x, A.y, A.z); A.wrap.scale.setScalar(Math.max(0.05, 1 - k * 0.8)); A.mats.forEach(function (m) { m.transparent = true; m.opacity = 1 - k; }); emit(A.x, A.y + 2, A.z, { c0: A === L.lightA ? 0xffe08a : 0x9a4cff, c1: 0xffffff, s0: 1, life: 0.5 }); if (k >= 1) { A.gone = true; A.wrap.visible = false; } }); }
      if (SK.mode !== 'lightdark') { endLD(); return true; } return false;
    }); f.cleanup = endLD;
    return true;
  }
  function allyTick(A, dt, L, idx) {
    const P = PL(), gold = A.kind === 'light'; A.t += dt; A.atk -= dt; A.skc -= dt; A.tgT -= dt; A.ph += dt;
    if (A.tgT <= 0 || !A.tg || A.tg.dead || A.tg.released) { A.tgT = 0.5; let best = null, bd = 30; U.mons().forEach(function (m) { const d = hyp(m.pos.x - A.x, m.pos.z - A.z) + (isBoss(m) ? -4 : 0); if (d < bd && hyp(m.pos.x - P.pos.x, m.pos.z - P.pos.z) < 36) { bd = d; best = m; } }); A.tg = best; }
    const tg = A.tg, rng = gold ? 13 : 4.6, side = gold ? -1 : 1, hd = P.heading; let gx, gz, speed = 10, moving = false;
    if (tg) { const d = hyp(tg.pos.x - A.x, tg.pos.z - A.z) || 1; A.faceA = Math.atan2(tg.pos.x - A.x, tg.pos.z - A.z); if (d > rng - 1) { gx = tg.pos.x - (tg.pos.x - A.x) / d * (rng - 2); gz = tg.pos.z - (tg.pos.z - A.z) / d * (rng - 2); } else { gx = A.x; gz = A.z; } speed = 12; }
    else { gx = P.pos.x + Math.cos(hd) * side * 5 - Math.sin(hd) * 4; gz = P.pos.z - Math.sin(hd) * side * 5 - Math.cos(hd) * 4; const dp = hyp(gx - A.x, gz - A.z); if (dp < 1.2) { gx = A.x; gz = A.z; } A.faceA = dp > 1.5 ? Math.atan2(gx - A.x, gz - A.z) : Math.atan2(P.pos.x - A.x, P.pos.z - A.z); speed = Math.min(16, 7 + dp * 0.8); }
    const dx = gx - A.x, dz = gz - A.z, dd = hyp(dx, dz); if (dd > 0.4 && A.state !== 'skill') { const st = Math.min(dd, speed * dt); const nx = A.x + dx / dd * st, nz = A.z + dz / dd * st; if (gy(nx, nz) > 1) { A.x = nx; A.z = nz; } moving = true; }
    if (hyp(P.pos.x - A.x, P.pos.z - A.z) > 48) { A.x = P.pos.x + 3; A.z = P.pos.z + 3; VF().burst(A.x, gy(A.x, A.z) + 2, A.z, { n: 20, speed: 6, life: 0.6, s0: 1, s1: 0.05, c0: gold ? 0xffe08a : 0x9a4cff, c1: 0xffffff }); }
    A.y = gy(A.x, A.z); const bob = Math.sin(A.ph * (moving ? 7 : 2.2)) * (moving ? 0.25 : 0.12); let lean = moving ? 0.18 : 0, lu = 0;
    // serangan biasa
    if (A.state === 'idle' && tg && A.atk <= 0) {
      const d = hyp(tg.pos.x - A.x, tg.pos.z - A.z);
      if (d < rng + 1) { A.state = 'attack'; A.t = 0; A.dealt = false; A.atk = gold ? 1.5 : 1.3; A.faceA = Math.atan2(tg.pos.x - A.x, tg.pos.z - A.z); } }
    if (A.state === 'attack') { const k = A.t / 0.55; lu = Math.sin(Math.min(1, k) * Math.PI); lean = 0.25 + lu * 0.35;
      if (!A.dealt && A.t >= 0.28) { A.dealt = true; if (gold) { snd('li_spear'); const f = { x: Math.sin(A.faceA), z: Math.cos(A.faceA) }; U.proj({ x: A.x + f.x * 2, z: A.z + f.z * 2, y: A.y + 3.2, dx: f.x, dz: f.z, v: 32, life: 0.8, r: 1.4, color: 0xffd35a, size: 0.5, mul: 3.0, el: 'light', trail: true, color2: 0xffffff, pierce: true, shape: 'cone', sk: { knock: 2 } }); VF().burst(A.x + f.x * 2, A.y + 3.2, A.z + f.z * 2, { n: 14, speed: 7, life: 0.4, s0: 0.9, s1: 0.05, c0: 0xffe08a, c1: 0xffffff }); }
        else { snd('sh_claw'); const ang = A.faceA; slashArc(A.x + Math.sin(ang) * 2.4, A.y + 2.2, A.z + Math.cos(ang) * 2.4, ang, 0x9a4cff, 4, 0.8, 0.28, 0.4); near(A.x + Math.sin(ang) * 2, A.z + Math.cos(ang) * 2, 4.2).forEach(function (m) { hit(m, isBoss(m) ? 2.4 : 3.2, 'shadow', { knock: 3, slow: { t: 1.5, f: 0.6 } }, { x: A.x, z: A.z }); }); VF().burst(A.x + Math.sin(ang) * 2.5, A.y + 2, A.z + Math.cos(ang) * 2.5, { n: 14, speed: 7, life: 0.4, s0: 0.9, s1: 0.05, c0: 0x9a4cff, c1: 0xff4fd8 }); } }
      if (A.t >= 0.6) { A.state = 'idle'; A.t = 0; } }
    // skill khusus
    if ((A.state === 'idle') && tg && A.skc <= 0 && hyp(tg.pos.x - A.x, tg.pos.z - A.z) < 22) { A.state = 'skill'; A.t = 0; A.sd = false; A.skc = gold ? 7 : 8; A.sx = tg.pos.x; A.sz = tg.pos.z; snd(gold ? 'li_charge' : 'sh_hole');
      if (gold) { VF().telegraph && VF().telegraph('circle', A.sx, A.sz, 12, 0, 1.0); const mk = flatDisc(runeTex('rt_pg', '#ffe08a', '#ffd35a'), 6, A.sx, gy(A.sx, A.sz) + 0.25, A.sz, 0.9, 1.1); fade(mk, 1.0, 0.9); } else { VF().telegraph && VF().telegraph('circle', A.x, A.z, 16, 0, 0.9); } }
    if (A.state === 'skill') { lu = Math.min(1, A.t / 0.5); lean = -0.2; A.wrap.position.y = 0; const T0 = gold ? 1.0 : 0.9;
      emit(A.x + rnd(-2, 2), A.y + rnd(1, 6), A.z + rnd(-2, 2), { c0: gold ? 0xffe08a : 0x9a4cff, c1: 0xffffff, s0: 0.8, life: 0.6, vy: 2 });
      if (!A.sd && A.t >= T0) { A.sd = true;
        if (gold) { const x = A.sx, z = A.sz, gh = gy(x, z), pil = gmm('cyl', 0xfff0b0, 0.9, 2.4, 40, 2.4, x, gh + 20, z, 0.6), sh = gmm('cyl', 0xffd35a, 0.45, 4.2, 40, 4.2, x, gh + 20, z, 0.6); fade(pil, 0.5, 0.9); fade(sh, 0.5, 0.45); snd('li_nova'); VF().ringWave(x, z, 1, 14, 0xffe08a, 0.7); VF().burst(x, gh + 1, z, { n: 40, speed: 11, life: 0.8, s0: 1.4, s1: 0.08, c0: 0xffe08a, c1: 0xffffff }); shk(0.3, 0.4); near(x, z, 6.5).forEach(function (m) { hit(m, isBoss(m) ? 4 : 5.5, 'light', { knock: 4 }, { x: x, z: z }); }); }
        else { const x = A.x, z = A.z; snd('sh_roar'); VF().ringWave(x, z, 1, 15, 0x9a4cff, 0.7); VF().ringWave(x, z, 1, 9, 0xff4fd8, 0.6); VF().burst(x, A.y + 1.5, z, { n: 40, speed: 12, life: 0.9, s0: 1.8, s1: 0.1, c0: 0x9a4cff, c1: 0x000000 }); shk(0.35, 0.5); near(x, z, 8).forEach(function (m) { hit(m, isBoss(m) ? 3.6 : 5, 'shadow', { knock: -5 }, { x: x, z: z }); }); } }
      if (A.t >= T0 + 0.6) { A.state = 'idle'; A.t = 0; } }
    // pose & animasi (idle / jalan / serang / skill)
    A.wrap.position.set(A.x, A.y + bob + (A.state === 'skill' ? 1.2 * lu : 0), A.z); let dA = Math.atan2(Math.sin(A.faceA - A.wrap.rotation.y), Math.cos(A.faceA - A.wrap.rotation.y)); A.wrap.rotation.y += dA * Math.min(1, dt * 8); A.wrap.rotation.x = lean * (A.state === 'attack' ? 1 : 0.6); A.wrap.scale.setScalar(1 + (A.state === 'skill' ? 0.06 * lu : 0));
    const pr = A.parts; if (pr.wingL) { pr.wingL.rotation.z = 0.6 + Math.sin(A.ph * 4) * 0.2; pr.wingR.rotation.z = -0.6 - Math.sin(A.ph * 4) * 0.2; } if (pr.orb) pr.orb.rotation.y += dt * 2; if (pr.ring1) pr.ring1.rotation.z += dt * 1.5; if (pr.crown) pr.crown.rotation.y += dt * 0.8;
    if (pr.armL && pr.armR) { pr.armL.rotation.x = A.state === 'skill' ? -2.2 * lu : (A.state === 'attack' ? -1.5 * lu : (moving ? Math.sin(A.ph * 7) * 0.5 : Math.sin(A.ph * 2) * 0.08)); pr.armR.rotation.x = A.state === 'skill' ? -2.2 * lu : (A.state === 'attack' ? -1.5 * lu : (moving ? -Math.sin(A.ph * 7) * 0.5 : -Math.sin(A.ph * 2) * 0.08)); }
    if (pr.shFlame) pr.shFlame.forEach(function (w, i) { w.scale.y = 1 + 0.15 * Math.sin(A.ph * 5 + i); });
    if (Math.random() < dt * 8) emit(A.x + rnd(-1.5, 1.5), A.y + rnd(0.5, 5), A.z + rnd(-1.5, 1.5), { c0: gold ? 0xffe08a : 0x9a4cff, c1: gold ? 0xffffff : 0x000000, s0: 0.5, life: 0.7, vy: 1 });
    // benang aura penghubung Cahaya-Bayangan
    if (idx === 0 && L.shadowA && !L.shadowA.gone && !A.gone && Math.random() < dt * 20) { const u = Math.random(), b = L.shadowA; emit(A.x + (b.x - A.x) * u, A.y + 3 + (b.y - A.y) * u + Math.sin(u * 3.14) * 1.2, A.z + (b.z - A.z) * u, { c0: u < 0.5 ? 0xffe08a : 0x9a4cff, c1: 0xffffff, s0: 0.45, life: 0.5 }); }
  }
  function endLD() {
    const L = SK.ld; if (!L) return; SK.ld = null; const P = PL(); P.locked = false;
    L.allies.forEach(function (A) { if (A.wrap.parent) A.wrap.parent.remove(A.wrap); disposeTree(A.wrap); });
    [L.pg, L.ps].forEach(function (g) { if (g.parent) g.parent.remove(g); disposeTree(g); }); if (L.circ.parent) SK.kill(L.circ);
    const q = pp(); VF().ringWave(q.x, q.z, 1, 7, 0xffe08a, 0.5); stopBrutal();
  }
  DEFS.duality.lightdark = { s1: DEFS.duality[''].s1, s2: DEFS.duality[''].s2, s3: DEFS.duality[''].s3, ult: null, ult2: null };
  DEFS.duality.daynight.ult2 = null; DEFS.duality[''].ult = { n: 'LIGHTDARK', cd: 3, mp: 45, fn: summonLD };

  /* ---------- BRUTAL ---------- */
  let badge = null;
  function startBrutal(dur) {
    stopBrutal(); const P = PL(), g = new T.Group(); g.userData.fxPart = true;
    const a1 = new T.Mesh(new T.CylinderGeometry(0.9, 1.15, 2.6, 18, 1, true), new T.MeshBasicMaterial({ color: 0xffd35a, transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })), a2 = new T.Mesh(new T.CylinderGeometry(1.1, 0.8, 2.8, 18, 1, true), new T.MeshBasicMaterial({ color: 0x7a2cff, transparent: true, opacity: 0.26, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); a1.position.y = a2.position.y = 1.3; g.add(a1, a2);
    const rg = new T.Mesh(new T.TorusGeometry(0.9, 0.04, 6, 30), new T.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false })); rg.rotation.x = Math.PI / 2; g.add(rg);
    if (P.model) P.model.add(g); SK.brutal = { t: dur, max: dur, g: g, a1: a1, a2: a2, rg: rg, lastHp: Cx().Stats.hp, foot: 0, v: new T.Vector3() };
    if (!badge) { badge = document.createElement('div'); badge.id = 'brutalBadge'; badge.style.cssText = 'position:fixed;top:92px;left:50%;transform:translateX(-50%);z-index:30;pointer-events:none;padding:4px 14px 6px;border-radius:14px;font:700 13px/1.2 system-ui,sans-serif;color:#fff;text-align:center;background:linear-gradient(90deg,rgba(255,200,80,.85),rgba(90,26,200,.85));box-shadow:0 0 14px rgba(255,210,100,.7),0 0 22px rgba(122,44,255,.6);letter-spacing:1px;display:none'; badge.innerHTML = '<div id="brutalTx">BRUTAL</div><div style="height:4px;margin-top:3px;background:rgba(0,0,0,.45);border-radius:3px;overflow:hidden"><div id="brutalBar" style="height:100%;width:100%;background:#fff3c0"></div></div><div style="font:600 10px system-ui;opacity:.9;margin-top:2px">ATK SPD ↑ · MOVE SPD ↑ · DEF ↑</div>'; document.body.appendChild(badge); }
    badge.style.display = '';
  }
  function stopBrutal() { const B = SK.brutal; if (!B) { if (badge) badge.style.display = 'none'; return; } SK.brutal = null; if (B.g.parent) B.g.parent.remove(B.g); disposeTree(B.g); if (badge) badge.style.display = 'none'; PL().boostT = Math.min(PL().boostT || 0, 0.05); }
  function brutalTick(dt) {
    const B = SK.brutal; if (!B) return; const P = PL(), St = Cx().Stats, t = performance.now() / 1000; B.t -= dt; if (B.t <= 0 || St.dead) { stopBrutal(); return; }
    B.a1.rotation.y += dt * 2.2; B.a2.rotation.y -= dt * 3; B.rg.position.y = 0.2 + (t * 0.8 % 1) * 2.2; B.rg.material.opacity = 0.8 * (1 - (t * 0.8 % 1));
    // 1) attack speed: cooldown serangan dasar berjalan 1.6x lebih cepat
    const Co = Cx().Combat; for (const k in Co.cd) { if (/:basic$/.test(k) && Co.cd[k] > 0) Co.cd[k] = Math.max(0, Co.cd[k] - dt * 0.6); } if (SK.cd.basic > 0) SK.cd.basic = Math.max(0, SK.cd.basic - dt * 0.6);
    // 2) movement speed
    P.boostT = Math.max(P.boostT || 0, 0.2); P.boostF = Math.max(P.boostF || 1, 1.4);
    const p = P.pos, sp = P.speed || 0; if (Math.random() < dt * 14) emit(p.x + rnd(-0.6, 0.6), p.y + rnd(0.2, 2.2), p.z + rnd(-0.6, 0.6), { c0: Math.random() < 0.5 ? 0xffe08a : 0x9a4cff, c1: 0xffffff, s0: 0.4, life: 0.8, vy: 1.2 });
    B.foot -= dt; if (sp > 2 && B.foot <= 0) { B.foot = 0.07; const sd = Math.random() < 0.5 ? 1 : -1, hd = P.heading; emit(p.x + Math.cos(hd) * 0.3 * sd, p.y + 0.12, p.z - Math.sin(hd) * 0.3 * sd, { c0: sd > 0 ? 0xffe08a : 0x7a2cff, c1: 0xffffff, s0: 0.7, life: 0.5 }); emit(p.x - Math.sin(hd) * 0.5, p.y + 0.08, p.z - Math.cos(hd) * 0.5, { c0: 0x2a0a5a, c1: 0x000000, s0: 0.9, life: 0.7, add: false }); }
    if (P.parts && P.attackT > 0 && Math.random() < 0.8) { const h = P.parts.armR; if (h && h.getWorldPosition) { h.getWorldPosition(B.v); emit(B.v.x, B.v.y - 0.5, B.v.z, { c0: Math.random() < 0.5 ? 0xffe08a : 0xb06aff, c1: 0xffffff, s0: 0.7, life: 0.35 }); } }
    if (St.hp < B.lastHp - 0.5) { VF().ringWave(p.x, p.z, 0.5, 3.2, 0xffe08a, 0.35); VF().ringWave(p.x, p.z, 0.5, 2.4, 0x9a4cff, 0.4); VF().burst(p.x, p.y + 1.2, p.z, { n: 14, speed: 6, life: 0.45, s0: 0.8, s1: 0.04, c0: 0xffe08a, c1: 0x7a2cff }); }
    B.lastHp = St.hp; if (badge) { const bar = document.getElementById('brutalBar'), tx = document.getElementById('brutalTx'); if (bar) bar.style.width = (B.t / B.max * 100).toFixed(1) + '%'; if (tx) tx.textContent = 'BRUTAL  ' + Math.ceil(B.t) + 's'; }
  }
  let effHooked = false; function hookDef() { if (effHooked) return; effHooked = true; const St = Cx().Stats, eff0 = St.effDef; St.effDef = function () { return eff0.call(this) * (SK.brutal ? 1.7 : 1); }; }

  /* ---------- hook mode / loop ---------- */
  const mEnd0 = SK.onModeEnd;
  SK.onModeEnd = function (m) {
    if (mEnd0) mEnd0(m);
    if (m === 'dragon') {
      const rem = (SK.entRem || 0) - (SK.dragon ? SK.dragon.el : 0); leaveDragon();
      if (rem > 2.5 && !Cx().Stats.dead && !SK.hard18 && Cx().Combat.element === 'shadow') { SK.mode = 'entity'; SK.modeT = rem; SK.modeMax = Math.max(rem, 1); toast('Kembali ke bentuk Shadow Entity', 'good'); }
      else { B2.envRestore(); B2.overlay(null); SK.cd['shadow::ult'] = Math.max(SK.cd['shadow::ult'] || 0, 37); }
    }
    if (m === 'entity' && SK.dragon) leaveDragon();
    if (m === 'lightdark') { SK.cd['duality::ult'] = Math.max(SK.cd['duality::ult'] || 0, 70); endLD(); }
    if (m === 'daynight') SK.cd['duality::ult2'] = Math.max(SK.cd['duality::ult2'] || 0, 60);
    if (m === 'supernova') freezeAll();
  };
  const cast0 = SK.cast; SK.cast = function (slot) {
    if (SK.mode === 'dragon' && slot === 'basic') { const mm = SK.mode; SK.mode = 'entity'; let r; try { r = cast0(slot); } finally { SK.mode = mm; } return r; }
    return cast0(slot);
  };
  const wu = S.worldUpdate; S.worldUpdate = function (dt) { wu(dt); try { hookDef(); dragonTick(dt); cloneTick(dt); brutalTick(dt); } catch (e) { if (!SK.err18) { SK.err18 = e.message + ' | ' + (e.stack || '').split('\n')[1]; console.warn('skills18', e); } } };
  const ea = SK.endAll; SK.endAll = function () {
    SK.hard18 = true; try { ea(); } finally { SK.hard18 = false; } try { if (SK.dragon) leaveDragon(); if (GM().camOverride && (SK.sky || !SK.dragon)) { /* kamera skill dilepas oleh cleanup fx */ } endLD(); stopBrutal(); endClone(SK.clone); freezeAll(); SK.sky = false; PL().locked = false; } catch (e) { console.warn('endAll18', e); }
  };
  SK.v18 = { frozen: frozenMap, spawnClone: spawnClone, startBrutal: startBrutal };
  J.Skills18 = SK.v18;
})();
