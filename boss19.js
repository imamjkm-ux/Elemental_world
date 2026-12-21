/* boss19.js - V1.9.0: VEYRATH APOCALYPSE.
   - Veyrath 3 fase (Awakening / Colossal / Apocalypse of Shadows): HP, damage, kecepatan, jangkauan naik; tubuh membesar nyata.
   - 4 skill baru: Shadow Dragon, Abyss Black Hole, Dark Destruction Laser, Shadow Meteor. Fase 3: Summoned Corrupted Bosses (boss pulau).
   - Boss Battle Lockdown (J.Lockdown): teleport/portal/travel dikunci selama melawan Boss Cahaya, Bayangan, atau Veyrath.
   Memakai kerangka S.BOSSES / S.ATT / S.B2 / J.VFX. Tidak membuat sistem baru yang bersaing dengan yang lama. */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, S = J.Story;
  if (!S || !S.B2 || !S.ATT || !S.BOSSES || !S.BOSSES.veyrath || !S.ATT.ve_comet) { console.warn('boss19: prasyarat belum siap'); return; }
  const B2 = S.B2, H = S.H, hyp = Math.hypot, TAU = Math.PI * 2, mesh = H.mesh, glow = H.glow, ATT = S.ATT, BS = S.BOSSES;
  const VF = function () { return J.VFX; }, G = J.Game, C = function () { return S.C; };
  const PP = function () { return C().Player.pos; }, gy = function (x, z) { return G.heightAt(x, z); };
  const tele = function (k, x, z, s, rot, life, o) { VF().telegraph(k, x, z, s, rot, life, o); };
  const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const ease = function (k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  const rr = function (a, b) { return a + Math.random() * (b - a); };
  const shake = function (a, d) { try { S.shake(a, d); } catch (e) { } };
  const dmgP = function (n, m) { const St = C().Stats; if (St.dead) return; n = Math.max(1, Math.round(Math.min(n, St.maxHp * 0.34))); S.dmgPlayer ? S.dmgPlayer(n) : St.hurt(n); };
  const add = function (o, life) { return B2.add(o, life); };
  const camNear = function (x, z, r) { const c = G.camera.position; return hyp(c.x - x, c.z - z) < r; };
  const pm = function () { const q = J.Quality; return (q && q.cur && q.cur().particles) || 0.75; };
  const cur = function () { const m = S.bossM; return (m && !m.dead && m.bossId === 'veyrath') ? m : null; };

  /* ---------- bahan bersama (tidak dibuat ulang per skill) ---------- */
  const sh = function (o) { o.userData = o.userData || {}; o.userData.shared = true; o.userData.own = false; return o; };
  const GEO = {
    cylZ: sh(new T.CylinderGeometry(1, 1, 1, 14, 1, true).rotateX(Math.PI / 2)),   // silinder sepanjang +Z, panjang 1
    rock: sh(new T.IcosahedronGeometry(1, 0)), disc: sh(new T.CircleGeometry(1, 28)), sph: sh(new T.SphereGeometry(1, 14, 10)), tor: sh(new T.TorusGeometry(1, 0.06, 6, 36))
  };
  GEO.cylZ.userData.shared = true;
  const MAT = {
    rock: sh(new T.MeshLambertMaterial({ color: 0x14091c, emissive: 0x2a0a4a })),
    flame: sh(new T.MeshBasicMaterial({ color: 0x8a3aff, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false })),
    smoke: sh(new T.MeshBasicMaterial({ color: 0x05010a, transparent: true, opacity: 0.6, depthWrite: false }))
  };
  const bm = function (c, op, add2, back) { return new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false, blending: add2 ? T.AdditiveBlending : T.NormalBlending, side: back ? T.BackSide : T.FrontSide }); };
  const PURP = 0x9a3aff, VIO = 0x5a1aa8, DARK = 0x08020f, MAG = 0xb02a8a;

  /* ---------- suara per skill (WebAudio sintetis) ---------- */
  let nbuf = null;
  function sfx(kind) {
    try {
      const A = C().Audio; if (!A || !A.unlock || !A.unlock() || !A.ctx || !A.sfxGain) return; const c = A.ctx, t = c.currentTime, out = A.sfxGain;
      const osc = function (type, f0, f1, dur, lv, dl, lp) { dl = dl || 0; const o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter(); o.type = type; fl.type = 'lowpass'; fl.frequency.value = lp || 1100; o.frequency.setValueAtTime(f0, t + dl); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dl + dur); g.gain.setValueAtTime(0.0001, t + dl); g.gain.exponentialRampToValueAtTime(lv, t + dl + Math.min(0.12, dur * 0.3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dl + dur); o.connect(fl); fl.connect(g); g.connect(out); o.start(t + dl); o.stop(t + dl + dur + 0.05); };
      const noi = function (dur, f0, f1, lv, dl) { dl = dl || 0; if (!nbuf) { const n = c.sampleRate * 1.5, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; nbuf = b; } const s = c.createBufferSource(), g = c.createGain(), fl = c.createBiquadFilter(); s.buffer = nbuf; s.loop = true; fl.type = 'bandpass'; fl.Q.value = 0.7; fl.frequency.setValueAtTime(f0, t + dl); fl.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dl + dur); g.gain.setValueAtTime(0.0001, t + dl); g.gain.exponentialRampToValueAtTime(lv, t + dl + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + dl + dur); s.connect(fl); fl.connect(g); g.connect(out); s.start(t + dl); s.stop(t + dl + dur + 0.05); };
      if (kind === 'dragon') { osc('sawtooth', 190, 42, 1.7, 0.32); osc('square', 96, 36, 1.7, 0.16, 0.05); noi(1.5, 1000, 180, 0.26); }
      else if (kind === 'dragonbeam') { osc('sawtooth', 72, 58, 2.0, 0.28); osc('sine', 150, 120, 2.0, 0.18); noi(2.0, 2400, 500, 0.2); }
      else if (kind === 'bhwarn') { osc('sine', 64, 30, 1.8, 0.4); osc('triangle', 320, 70, 1.6, 0.12); }
      else if (kind === 'bhloop') { noi(3.2, 900, 90, 0.22); osc('sine', 38, 70, 3.2, 0.3); }
      else if (kind === 'bhend') { osc('sine', 110, 28, 1.0, 0.45); noi(0.9, 400, 60, 0.4); }
      else if (kind === 'lasercharge') { osc('sawtooth', 48, 420, 1.9, 0.2, 0, 1600); noi(1.9, 300, 2800, 0.12); }
      else if (kind === 'laserfire') { osc('sawtooth', 118, 84, 2.2, 0.28); osc('square', 236, 168, 2.2, 0.08); noi(2.2, 3200, 500, 0.22); }
      else if (kind === 'meteorwarn') { osc('sine', 950, 220, 0.9, 0.09); }
      else if (kind === 'meteorhit') { noi(0.6, 700, 60, 0.45); osc('sine', 96, 30, 0.6, 0.5); }
      else if (kind === 'summon') { osc('sawtooth', 55, 110, 2.2, 0.3); osc('square', 82, 164, 2.2, 0.11); noi(2.0, 200, 900, 0.14); }
      else if (kind === 'emerge') { noi(0.8, 600, 90, 0.3); osc('sine', 130, 40, 0.8, 0.4); }
      else if (kind === 'transform') { osc('sawtooth', 40, 220, 2.8, 0.38); noi(2.8, 200, 1800, 0.28); osc('sine', 80, 26, 1.2, 0.55, 2.4); noi(1.0, 800, 70, 0.4, 2.4); }
    } catch (e) { }
  }

  /* =====================================================
     0. STATISTIK VEYRATH (HP / damage / respon / jangkauan)
     ===================================================== */
  const BASE_SCALE = 2.0;
  Object.assign(BS.veyrath, {
    hp: 34000, dmg: 78, scale: BASE_SCALE, range: 8, phases: [0.66, 0.33], ult: 've_supernova', armor: 0.18,
    mod: { speed: 1.35, atkCd: 0.62, windup: 0.7, cd: 0.62 },
    kit: [
      ['shot', 've_comet', 'slam', 've_orbit', 've_dragon', 've_meteor', 've_meteor'],                                                                       // P1 Awakening
      ['ve_comet', 've_constel', 've_nebula', 've_warp', 've_blackhole', 've_darklaser', 've_dragon', 've_meteor', 'slam', 've_legion', 've_supernova'],      // P2 Colossal
      ['ve_comet', 've_constel', 've_nebula', 've_warp', 've_blackhole', 've_darklaser', 've_dragon', 've_meteor', 've_orbit', 've_legion', 've_supernova', 'beam']   // P3 Apocalypse (+ve_summon dipicu khusus)
    ]
  });

  /* =====================================================
     1. SKILL: METEOR BAYANGAN
     ===================================================== */
  ATT.ve_meteor = function (m, B) {
    const ph = m.sb.phase, n = 5 + ph * 2, P = PP(), arr = [], fs = m.group.scale.x / BASE_SCALE;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, r = i < 2 ? rr(0, 2) : rr(4, 14); let x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (gy(x, z) < 1) { x = P.x; z = P.z; }
      const t = 1.0 + i * 0.38; tele('circle', x, z, 5.2, 0, t); arr.push({ x: x, z: z, t: t, f: 0, g: null });
    }
    return {
      dur: 1.0 + n * 0.38 + 0.9,
      start: function () { sfx('meteorwarn'); try { S.bark('VEYRATH', 'Langit pun kuhitamkan!', 2.6); } catch (e) { } },
      tick: function (k, dt, tt) {
        arr.forEach(function (o) {
          const y = gy(o.x, o.z);
          if (!o.f && tt > o.t - 0.62) { o.f = 1; const g = new T.Group(); const rk = new T.Mesh(GEO.rock, MAT.rock); rk.scale.set(2.6, 2.2, 2.6); g.add(rk); const fl = new T.Mesh(new T.ConeGeometry(1, 1, 8), MAT.flame); fl.geometry.userData.own = true; fl.scale.set(2.2, 12, 2.2); fl.position.y = 7; g.add(fl); const sm = new T.Mesh(new T.ConeGeometry(1, 1, 8), MAT.smoke); sm.geometry.userData.own = true; sm.scale.set(3.2, 10, 3.2); sm.position.y = 6; g.add(sm); o.g = add(g, 2); o.g.position.set(o.x - 10, y + 60, o.z); o.g.rotation.z = 0.15; sfx('meteorwarn'); }
          if (o.f === 1) {
            const u = clamp((tt - (o.t - 0.62)) / 0.62, 0, 1); o.g.position.set(o.x - 10 * (1 - u), y + 60 * (1 - u) + 2, o.z); o.g.rotation.y += dt * 4;
            if (camNear(o.x, o.z, 120) && Math.random() < 0.8) VF().emit({ x: o.g.position.x, y: o.g.position.y + 3, z: o.g.position.z, vy: 2, life: 0.6, s0: 1.4, s1: 0.1, c0: 0x3a0a6a, c1: 0x05010a });
            if (u >= 1) {
              o.f = 2; B2.kill(o.g); o.g = null; sfx('meteorhit'); shake(0.4, 0.45);
              VF().ringWave(o.x, o.z, 0.5, 6.5, PURP, 0.5); VF().ringWave(o.x, o.z, 0.3, 4, 0x1a0638, 0.7);
              VF().burst(o.x, y + 1, o.z, { n: Math.round(22 * pm()), speed: 9, life: 0.9, s0: 1.4, s1: 0.1, c0: 0x6a1aff, c1: 0x05010a });
              const p = PP(); if (hyp(p.x - o.x, p.z - o.z) < 5.6 * Math.max(1, fs * 0.6) && !C().Stats.dead) dmgP(m.def.dmg * 0.55, m);
            }
          }
        });
      }
    };
  };

  /* =====================================================
     2. SKILL: SHADOW DRAGON (portal gelap, naga animasi, sinar energi gelap lebar)
     ===================================================== */
  ATT.ve_dragon = function (m, B) {
    const SKk = S.SK, P0 = PP(); let ang = Math.random() * TAU, px = P0.x + Math.cos(ang) * 54, pz = P0.z + Math.sin(ang) * 54;
    if (gy(px, pz) < 1) { px = m.pos.x + Math.cos(ang) * 30; pz = m.pos.z + Math.sin(ang) * 30; if (gy(px, pz) < 1) { px = m.pos.x; pz = m.pos.z - 30; } }
    const base = gy(px, pz), yaw0 = Math.atan2(P0.x - px, P0.z - pz), py = base + 15;
    const portal = new T.Group(); portal.position.set(px, py, pz); portal.rotation.y = yaw0;
    const disc = new T.Mesh(GEO.disc, bm(DARK, 0.92, false)); disc.material.side = T.DoubleSide; portal.add(disc);
    const rings = [0, 1, 2].map(function (i) { const r = new T.Mesh(GEO.tor, bm([PURP, MAG, VIO][i], 0.42, true)); r.scale.setScalar(1 + i * 0.1); portal.add(r); return r; });
    const sp = (function () { const n = 48, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const q = Math.random() * TAU, rd = Math.sqrt(Math.random()); a[i * 3] = Math.cos(q) * rd; a[i * 3 + 1] = Math.sin(q) * rd; a[i * 3 + 2] = 0.05; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); g.userData.own = true; return new T.Points(g, new T.PointsMaterial({ color: 0xc890ff, size: 1.1, transparent: true, opacity: 0.8, depthWrite: false, blending: T.AdditiveBlending })); })(); portal.add(sp);
    portal.scale.setScalar(0.05); add(portal, 12);
    let dr = null; const hov = { x: px + Math.sin(yaw0) * 24, z: pz + Math.cos(yaw0) * 24 };
    if (SKk && SKk.U2 && SKk.U2.buildDragonFull) { dr = SKk.U2.buildDragonFull(); dr.userData.anim(0, null); dr.scale.setScalar(0.05); dr.position.set(px, py, pz); dr.rotation.order = 'YXZ'; add(dr, 12); }
    let roared = false, lockA = 0, locked = false, beamG = null, beamIn = null, beamOut = null, beamHalo = null, glowG = null, orb = null, orbC = null, tk = 0, expT = 0, yawB = yaw0, sfxB = false, tele2 = false;
    const dirOf = function (a) { return { x: Math.sin(a), z: Math.cos(a) }; };
    const mouth = function (a) { const d = dirOf(a); return { x: dr.position.x + d.x * 11, y: dr.position.y - 1.0, z: dr.position.z + d.z * 11 }; };
    const cl = function () { /* semua objek lewat B2.add -> dibersihkan clearFx/objTick */ B2.overlay(null); };
    return {
      dur: 8.4, cleanup: cl, end: cl,
      start: function () { try { S.bark('VEYRATH', 'Bangkitlah, Naga Bayangan!', 3); } catch (e) { } try { C().UI.banner('SHADOW DRAGON'); } catch (e) { } sfx('summon'); },
      tick: function (k, dt, tt) {
        const open = ease(tt / 1.2) * (tt > 6.9 ? Math.max(0, 1 - (tt - 6.9) / 0.6) : 1); portal.scale.setScalar(Math.max(0.05, open) * 15);
        rings[0].rotation.z += dt * 1.6; rings[1].rotation.z -= dt * 2.2; rings[2].rotation.z += dt * 0.9; sp.rotation.z -= dt * 1.2;
        if (camNear(px, pz, 140) && open > 0.5 && Math.random() < dt * 20 * pm()) { const q = Math.random() * TAU; VF().emit({ x: px + Math.cos(q) * 14 * Math.cos(yaw0), y: py + Math.sin(q) * 14, z: pz - Math.cos(q) * 14 * Math.sin(yaw0), life: 0.9, s0: 1.0, s1: 0.1, c0: 0x6a1aff, c1: 0x05010a }); }
        if (!dr) return;
        // 1. muncul dari portal (1.2 - 3.0 s)
        if (tt >= 1.2 && tt < 3.0) { const u = ease((tt - 1.2) / 1.8); dr.position.set(px + (hov.x - px) * u, py + (-1 + 0) * u, pz + (hov.z - pz) * u); dr.scale.setScalar(0.1 + 1.0 * u); dr.rotation.y = yaw0; if (!roared && tt > 2.4) { roared = true; sfx('dragon'); shake(0.45, 0.9); VF().ringWave(hov.x, hov.z, 1, 22, PURP, 0.8); VF().flash('#1a0638', 0.25, 0.4); } }
        else if (tt >= 3.0) dr.position.y = py - 1 + Math.sin(tt * 1.7) * 0.7;
        const jaw = (tt > 2.4 && tt < 3.4) ? 0.95 : (tt > 4.3 && tt < 7.0) ? 1.0 : null; dr.userData.anim(tt * (tt > 3 ? 1 : 0.6), jaw);
        const P = PP();
        // 2. mengisi energi (3.0 - 4.6)
        if (tt > 3.0 && tt < 4.7) {
          const a = Math.atan2(P.x - dr.position.x, P.z - dr.position.z); yawB += clamp(((a - yawB + Math.PI * 3) % TAU) - Math.PI, -1.5 * dt, 1.5 * dt); dr.rotation.y = yawB; const mo = mouth(yawB);
          if (!orb) { orb = add(new T.Mesh(GEO.sph, bm(0x05010a, 0.9, false)), 3); orbC = add(new T.Mesh(GEO.sph, bm(0xa060ff, 0.55, true)), 3); sfx('lasercharge'); }
          const u = (tt - 3.0) / 1.7, r = 0.6 + 3.2 * u; orb.position.set(mo.x, mo.y, mo.z); orb.scale.setScalar(r); orbC.position.copy(orb.position); orbC.scale.setScalar(r * 0.55 * (1 + 0.15 * Math.sin(tt * 30)));
          if (camNear(mo.x, mo.z, 120) && Math.random() < dt * 40 * pm()) { const q = Math.random() * TAU, qq = rr(-1, 1); VF().emit({ x: mo.x + Math.cos(q) * 9, y: mo.y + qq * 6, z: mo.z + Math.sin(q) * 9, vx: -Math.cos(q) * 9, vz: -Math.sin(q) * 9, vy: -qq * 6, life: 0.9, s0: 0.8, s1: 0.1, c0: 0x8a3aff, c1: 0x05010a }); }
          if (!tele2 && tt > 3.9) { tele2 = true; const d = dirOf(yawB); tele('rect', mo.x, mo.z, 58, yawB, 0.9, { width: 9.6 }); }
        }
        // 3. sinar energi gelap lebar (4.7 - 6.9)
        if (tt >= 4.7 && tt < 7.0) {
          if (!locked) { locked = true; sfx('dragonbeam'); VF().flash('#2a0a5a', 0.2, 0.3); shake(0.35, 0.5);
            beamG = add(new T.Group(), 3); beamOut = new T.Mesh(GEO.cylZ, bm(DARK, 0.62, false)); beamHalo = new T.Mesh(GEO.cylZ, bm(0x6a1aff, 0.32, true)); beamIn = new T.Mesh(GEO.cylZ, bm(0xa070ff, 0.8, true)); [beamOut, beamHalo, beamIn].forEach(function (b) { b.position.z = 0.5; beamG.add(b); });
            glowG = add(new T.Mesh(GEO.disc, bm(0x7a2aff, 0.3, true)), 3); glowG.rotation.x = -Math.PI / 2; }
          // menyapu pelan ke arah pemain (bisa dihindari)
          const a = Math.atan2(P.x - dr.position.x, P.z - dr.position.z); yawB += clamp(((a - yawB + Math.PI * 3) % TAU) - Math.PI, -0.3 * dt, 0.3 * dt); dr.rotation.y = yawB;
          const mo = mouth(yawB), d = dirOf(yawB), LEN = 58, ex = mo.x + d.x * LEN, ez = mo.z + d.z * LEN, ey = gy(ex, ez) + 0.6, L = hyp(LEN, mo.y - ey);
          beamG.position.set(mo.x, mo.y, mo.z); beamG.lookAt(ex, ey, ez); beamG.scale.set(1, 1, L); const f = (tt > 6.6 ? Math.max(0.05, 1 - (tt - 6.6) / 0.4) : 1) * (1 + 0.06 * Math.sin(tt * 40));
          beamOut.scale.set(4.8 * f, 4.8 * f, 1); beamHalo.scale.set(5.4 * f, 5.4 * f, 1); beamIn.scale.set(1.9 * f, 1.9 * f, 1); glowG.position.set(ex, ey + 0.2, ez); glowG.scale.setScalar(9 * f);
          if (orb) { orb.scale.setScalar(3.8 + Math.sin(tt * 25) * 0.3); orb.position.set(mo.x, mo.y, mo.z); orbC.position.copy(orb.position); }
          if (camNear(mo.x, mo.z, 130)) { const n = Math.round(3 * pm()); for (let i = 0; i < n; i++) { const s = rr(10, LEN), lat = rr(-4.2, 4.2); VF().emit({ x: mo.x + d.x * s - d.z * lat, y: gy(mo.x + d.x * s, mo.z + d.z * s) + 0.8, z: mo.z + d.z * s + d.x * lat, vy: rr(2, 6), life: 0.7, s0: 1.2, s1: 0.1, c0: Math.random() < 0.5 ? 0x6a1aff : 0x15051f, c1: 0x05010a }); } }
          tk -= dt; if (tk <= 0) { tk = 0.25; const al = (P.x - mo.x) * d.x + (P.z - mo.z) * d.z, lat = Math.abs(-(P.x - mo.x) * d.z + (P.z - mo.z) * d.x); if (al > 4 && al < LEN + 2 && lat < 5.0) dmgP(m.def.dmg * 0.3, m); }
          expT -= dt; if (expT <= 0) { expT = 0.4; const s = rr(14, LEN), ox = mo.x + d.x * s, oz = mo.z + d.z * s; VF().ringWave(ox, oz, 0.4, 5.5, PURP, 0.5); }
        } else if (tt >= 7.0) {          // naga pergi, portal menutup
          const u = ease((tt - 7.0) / 1.2); dr.position.x += Math.sin(yawB) * 30 * dt; dr.position.z += Math.cos(yawB) * 30 * dt; dr.position.y += 8 * dt; dr.scale.setScalar(Math.max(0.02, 1.1 * (1 - u)));
          if (beamG) { B2.kill(beamG); beamG = null; B2.kill(glowG); glowG = null; if (orb) { B2.kill(orb); B2.kill(orbC); orb = null; } }
        }
      }
    };
  };

  /* =====================================================
     3. SKILL: ABYSS BLACK HOLE (peringatan, tarikan gravitasi, distorsi ruang)
     ===================================================== */
  ATT.ve_blackhole = function (m, B) {
    const P0 = PP(); let a = Math.random() * TAU, x = P0.x + Math.cos(a) * rr(12, 18), z = P0.z + Math.sin(a) * rr(12, 18); if (gy(x, z) < 1) { x = P0.x; z = P0.z; }
    const y0 = gy(x, z), R = 26, CORE = 4.0, hy = y0 + 6.5, g = new T.Group(); g.position.set(x, hy, z);
    const core = new T.Mesh(GEO.sph, bm(0x000000, 1, false)); g.add(core);
    const disk1 = new T.Mesh(GEO.tor, bm(PURP, 0.6, true)), disk2 = new T.Mesh(GEO.tor, bm(MAG, 0.45, true)), hor = new T.Mesh(GEO.tor, bm(0xd0a8ff, 0.5, true)); [disk1, disk2, hor].forEach(function (d) { d.rotation.x = Math.PI / 2 - 0.25; g.add(d); });
    const sh1 = new T.Mesh(GEO.sph, bm(0x1a0640, 0.16, false, true)), sh2 = new T.Mesh(GEO.sph, bm(0x3a0a7a, 0.1, true, true)); g.add(sh1, sh2);
    g.scale.setScalar(0.01); add(g, 12); tele('circle', x, z, R, 0, 1.7);
    let tkd = 0, tkp = 0, ended = false, ovT = 0;
    return {
      dur: 9.8, cleanup: function () { B2.overlay(null); },
      end: function () { B2.overlay(null); },
      start: function () { sfx('bhwarn'); try { C().UI.banner('ABYSS BLACK HOLE · LARI KELUAR LINGKARAN!'); } catch (e) { } try { S.bark('VEYRATH', 'Jurang tanpa dasar... telan dia!', 3); } catch (e) { } },
      tick: function (k, dt, tt) {
        const grow = ease((tt - 1.0) / 1.2), shrink = tt > 8.4 ? Math.max(0, 1 - (tt - 8.4) / 0.8) : 1, sc = grow * shrink;
        g.scale.setScalar(Math.max(0.01, 1)); core.scale.setScalar(Math.max(0.01, CORE * sc)); disk1.scale.setScalar(Math.max(0.01, 8 * sc)); disk2.scale.setScalar(Math.max(0.01, 6 * sc)); hor.scale.setScalar(Math.max(0.01, 4.6 * sc));
        sh1.scale.setScalar(Math.max(0.01, (9 + Math.sin(tt * 5) * 1.0) * sc)); sh2.scale.setScalar(Math.max(0.01, (14 + Math.sin(tt * 3.1) * 1.5) * sc));
        disk1.rotation.z += dt * 3.2; disk2.rotation.z -= dt * 4.4; hor.rotation.z += dt * 1.4; g.position.y = hy + Math.sin(tt * 2) * 0.3;
        const P = PP(), dx = x - P.x, dz = z - P.z, d = hyp(dx, dz);
        if (tt > 1.0 && tt < 8.4 && camNear(x, z, 160)) {   // partikel tersedot
          const n = Math.round(4 * pm()); for (let i = 0; i < n; i++) { const q = Math.random() * TAU, r = rr(8, R); VF().emit({ x: x + Math.cos(q) * r, y: y0 + rr(0.5, 9), z: z + Math.sin(q) * r, vx: -Math.cos(q) * r / 0.9, vz: -Math.sin(q) * r / 0.9, vy: (hy - y0 - 2) / 1.8, life: 0.9, s0: 0.7, s1: 0.05, c0: Math.random() < 0.5 ? 0x7a2aff : 0x1a0638, c1: 0x000000 }); }
        }
        if (tt > 1.7 && tt < 8.4 && !C().Stats.dead) {
          tkp -= dt; if (tkp <= 0) { tkp = 0.35; const fr = clamp(1 - d / 10, 0, 1); if (d < 10) { dmgP(m.def.dmg * (0.1 + 0.42 * fr * fr + (d < CORE ? 0.25 : 0)), m); shake(0.12 + 0.2 * fr, 0.2); } }
          if (d < R && d > 1.2) {   // tarikan bertahap: 2 u/s di tepi sampai 6 u/s di dekat (lari pemain 7.6)
            const sp = (2.0 + (1 - d / R) * 4.2) * dt, nx = P.x + dx / d * sp, nz = P.z + dz / d * sp; if (gy(nx, nz) > 1) { P.x = nx; P.z = nz; }
          }
          ovT -= dt; if (ovT <= 0) { ovT = 0.25; const fr = clamp(1 - d / R, 0, 1); B2.overlay('radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 28%, rgba(18,0,40,' + (0.35 + fr * 0.6).toFixed(2) + ') 100%)', 0.25 + fr * 0.75); }
          if (!tkd && tt > 1.8) { tkd = 1; sfx('bhloop'); }
          if (tkd === 1 && tt > 5.0) { tkd = 2; sfx('bhloop'); }
        }
        if (!ended && tt >= 8.4) { ended = true; B2.overlay(null); tele('circle', x, z, 9, 0, 0.8); sfx('bhend'); }
        if (ended && tt >= 9.2 && ended !== 2) { ended = 2; VF().ringWave(x, z, 1, 14, PURP, 0.6); VF().burst(x, hy, z, { n: Math.round(26 * pm()), speed: 12, life: 0.8, s0: 1.4, s1: 0.1, c0: 0x6a1aff, c1: 0x05010a }); shake(0.45, 0.5); const q = PP(); if (hyp(q.x - x, q.z - z) < 9) dmgP(m.def.dmg * 0.6, m); }
      }
    };
  };

  /* =====================================================
     4. SKILL: DARK DESTRUCTION LASER (isi daya, sapuan arena, ledakan di tanah)
     ===================================================== */
  ATT.ve_darklaser = function (m, B) {
    const P0 = PP(), sc = m.group.scale.x, a0 = Math.atan2(P0.x - m.pos.x, P0.z - m.pos.z), D = clamp(hyp(P0.x - m.pos.x, P0.z - m.pos.z), 12 + sc * 1.5, 46), sw = Math.random() < 0.5 ? 1 : -1, SPAN = 0.85;
    const aS = a0 - sw * SPAN, aE = a0 + sw * SPAN, oy = function () { return m.pos.y + 8.7 * m.group.scale.x; };
    const fy = gy(m.pos.x, m.pos.z) + 0.3, amin = Math.min(aS, aE), alen = Math.abs(aE - aS);
    const band = new T.Mesh(new T.RingGeometry(D - 5.5, D + 5.5, 40, 1, amin - Math.PI / 2, alen), bm(0xff3a6a, 0.0, true)); band.geometry.userData.own = true; band.material.side = T.DoubleSide; band.rotation.x = -Math.PI / 2; band.position.set(m.pos.x, fy, m.pos.z); add(band, 12);
    const orb = add(new T.Mesh(GEO.sph, bm(0x03000a, 0.92, false)), 12), orbC = add(new T.Mesh(GEO.sph, bm(0xb070ff, 0.7, true)), 12), orbH = add(new T.Mesh(GEO.sph, bm(0x5a1aa8, 0.22, true, true)), 12);
    let beam = null, bOut = null, bIn = null, bHal = null, gl = null, fired = false, tkd = 0, expT = 0, ang = aS, ovOn = false;
    return {
      dur: 7.6, cleanup: function () { B2.overlay(null); }, end: function () { B2.overlay(null); },
      start: function () { sfx('lasercharge'); try { C().UI.banner('DARK DESTRUCTION LASER'); } catch (e) { } try { S.bark('VEYRATH', 'Hancur dalam kegelapan!', 3); } catch (e) { } },
      tick: function (k, dt, tt) {
        const o = { x: m.pos.x, y: oy(), z: m.pos.z }, sc2 = m.group.scale.x / BASE_SCALE;
        if (tt < 2.0) {   // isi daya
          const u = tt / 2.0, r = (0.8 + 2.6 * u) * sc2; orb.position.set(o.x, o.y + 0.5 * sc2, o.z); orb.scale.setScalar(r); orbC.position.copy(orb.position); orbC.scale.setScalar(r * 0.55 * (1 + 0.15 * Math.sin(tt * 30))); orbH.position.copy(orb.position); orbH.scale.setScalar(r * 1.8);
          band.material.opacity = 0.1 + 0.12 * Math.sin(tt * 14) * u + 0.05;
          if (camNear(o.x, o.z, 140) && Math.random() < dt * 40 * pm()) { const q = Math.random() * TAU; VF().emit({ x: o.x + Math.cos(q) * 14 * sc2, y: o.y + rr(-4, 4), z: o.z + Math.sin(q) * 14 * sc2, vx: -Math.cos(q) * 12 * sc2, vz: -Math.sin(q) * 12 * sc2, life: 1.1, s0: 0.9, s1: 0.1, c0: 0x8a3aff, c1: 0x05010a }); }
          return;
        }
        if (!fired) { fired = true; sfx('laserfire'); VF().flash('#3a0a7a', 0.22, 0.35); shake(0.4, 0.6); band.material.opacity = 0.14;
          beam = add(new T.Group(), 6); bOut = new T.Mesh(GEO.cylZ, bm(0x04000a, 0.88, false)); bHal = new T.Mesh(GEO.cylZ, bm(0x6a1aff, 0.3, true)); bIn = new T.Mesh(GEO.cylZ, bm(0xa860ff, 0.95, true)); [bOut, bHal, bIn].forEach(function (b) { b.position.z = 0.5; beam.add(b); });
          gl = add(new T.Mesh(GEO.disc, bm(0x7a2aff, 0.32, true)), 6); gl.rotation.x = -Math.PI / 2; B2.overlay('rgba(60,10,110,0.12)', 0.4); ovOn = true; }
        const T2 = tt - 2.0, FT = 4.6;   // sapuan 4.6 dtk (kec. impak ~ D*0.37 u/s -> bisa dihindari)
        if (T2 <= FT) {
          ang = aS + (aE - aS) * (T2 / FT); const gx = o.x + Math.sin(ang) * D, gz = o.z + Math.cos(ang) * D, gyy = gy(gx, gz) + 0.5, L = hyp(D, o.y - gyy), f = 1 + 0.07 * Math.sin(tt * 42);
          beam.position.set(o.x, o.y, o.z); beam.lookAt(gx, gyy, gz); beam.scale.set(1, 1, L); bOut.scale.set(2.8 * f * sc2, 2.8 * f * sc2, 1); bHal.scale.set(3.4 * f * sc2, 3.4 * f * sc2, 1); bIn.scale.set(1.2 * f * sc2, 1.2 * f * sc2, 1);
          orb.position.set(o.x, o.y, o.z); orb.scale.setScalar((3.4 + Math.sin(tt * 25) * 0.3) * sc2); orbC.position.copy(orb.position); orbH.position.copy(orb.position);
          gl.position.set(gx, gyy + 0.1, gz); gl.scale.setScalar(8 * (1 + 0.1 * Math.sin(tt * 30)));
          if (camNear(gx, gz, 140)) { const n = Math.round(4 * pm()); for (let i = 0; i < n; i++) VF().emit({ x: gx + rr(-3, 3), y: gyy + rr(0, 2), z: gz + rr(-3, 3), vx: rr(-6, 6), vz: rr(-6, 6), vy: rr(3, 9), life: 0.7, s0: 1.1, s1: 0.1, c0: Math.random() < 0.5 ? 0x8a3aff : 0x15051f, c1: 0x05010a }); }
          tkd -= dt; if (tkd <= 0) { tkd = 0.2; const p = PP(); if (hyp(p.x - gx, p.z - gz) < 4.6) dmgP(m.def.dmg * 0.22, m); }
          expT -= dt; if (expT <= 0) { expT = 0.42; VF().ringWave(gx, gz, 0.5, 8, PURP, 0.5); VF().burst(gx, gyy + 1, gz, { n: Math.round(14 * pm()), speed: 10, life: 0.7, s0: 1.3, s1: 0.1, c0: 0x6a1aff, c1: 0x05010a }); shake(0.18, 0.25); const p = PP(); if (hyp(p.x - gx, p.z - gz) < 7.0) dmgP(m.def.dmg * 0.3, m); }
        } else {   // redup
          const u = clamp((T2 - FT) / 0.6, 0, 1); if (beam) { bOut.scale.multiplyScalar(0.8); bHal.scale.multiplyScalar(0.8); bIn.scale.multiplyScalar(0.8); gl.scale.multiplyScalar(0.85); orb.scale.multiplyScalar(0.92); orbC.scale.multiplyScalar(0.92); orbH.scale.multiplyScalar(0.92); }
          if (ovOn && u > 0.4) { ovOn = false; B2.overlay(null); }
        }
      }
    };
  };

  /* =====================================================
     5. FASE 3: SUMMONED CORRUPTED BOSSES (boss pulau menjadi pasukan Veyrath)
     ===================================================== */
  const V = { summons: [], queue: [], sumCd: 0, fps: 60, ready: false, total: 0 };
  const DARKC = new T.Color(0x1a0830);
  function islandDefs() {
    const out = [], seen = {}, ch = J.Chunks;
    if (ch && ch.recs) ch.recs.forEach(function (r) { if (r.kind === 'boss' && r.def && !seen[r.def.id]) { seen[r.def.id] = 1; out.push(r.def); } });
    return out;
  }
  function capNow() {
    const q = (J.Quality && J.Quality.level) || 'medium'; let n = q === 'low' ? 2 : q === 'medium' ? 4 : 6;
    if ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3) n = Math.min(n, 3);
    if (V.fps < 28) n = Math.min(n, 2); else if (V.fps < 40) n = Math.min(n, 3);
    return n;
  }
  const alive = function () { return V.summons.filter(function (x) { return !x.dead && !x.released; }); };
  function corruptBoss(m) {
    m.mats.forEach(function (mt) {
      if (mt.color) mt.color.lerp(DARKC, 0.5);
      if (mt.emissive) { mt.emissive.setHex(0x2a0a4a); mt.userData.be = 0x2a0a4a; }
    });
    const bb = new T.Box3().setFromObject(m.group), sz = bb.getSize(new T.Vector3()), s = Math.max(0.01, m.group.scale.x), k = 1 / s, h = sz.y * k, hy = (bb.min.y - m.group.position.y) * k + h * 0.78, fr = sz.z * k * 0.42;
    const eg = new T.SphereGeometry(1, 6, 5), em = new T.MeshBasicMaterial({ color: 0xc050ff }); const es = Math.max(0.1, h * 0.045);
    [-1, 1].forEach(function (sd) { const e = new T.Mesh(eg, em); e.scale.setScalar(es); e.position.set(sd * sz.x * k * 0.12, hy, fr); m.group.add(e); });
    const au = new T.Mesh(GEO.sph, bm(0x14042a, 0.3, false, false)), au2 = new T.Mesh(GEO.sph, bm(0x6a1aff, 0.1, true)); [au, au2].forEach(function (a, i) { a.scale.set(sz.x * k * (0.62 + i * 0.05), h * (0.58 + i * 0.04), sz.z * k * (0.62 + i * 0.05)); a.position.set(0, bb.min.y - m.group.position.y > -1 ? h * 0.5 : h * 0.4, 0); m.group.add(a); });
    m.v19c = { eg: eg, em: em, hh: h, s: s };
  }
  function spawnSummon(def0, x, z) {
    const def = Object.assign({}, def0, { id: 'v19s_' + def0.id, hp: Math.round(def0.hp * 0.2), dmg: Math.round(def0.dmg * 0.55), exp: 0, gold: [0, 0], loot: [], detect: 400, leash: 900, patrol: 0, respawn: 1e9 });
    const M = C().Monsters, m = M.spawn(def, x, z); m.arenaEnemy = true; m.v19sum = true; m.state = 'chase'; m.aggroT = 999; m.atkCd = 1.6; m.v19e = 0; m.v19s = def0.bossScale || 1; m.group.scale.setScalar(0.25 * m.v19s);
    corruptBoss(m); if (m.label) m.label.classList.add('boss-label'); V.summons.push(m); V.total++; return m;
  }
  function removeSummon(m, fx) {
    if (!m) return; if (fx) VF().burst(m.pos.x, m.pos.y + 3, m.pos.z, { n: 14, speed: 7, life: 0.7, s0: 1, s1: 0.05, c0: 0x7a2aff, c1: 0x000000 });
    const M = C().Monsters, i = M.list.indexOf(m); if (i >= 0) M.list.splice(i, 1);
    if (m.group && m.group.parent) m.group.parent.remove(m.group); if (m.label && m.label.remove) m.label.remove();
    if (J.Bosses && J.Bosses.cur === m) { J.Bosses.cur = null; J.Bosses.shown = false; if (J.Bosses.bar) J.Bosses.bar.classList.remove('show'); }
    if (m.group) m.group.traverse(function (o) { if (o.geometry) { try { o.geometry.dispose(); } catch (e) { } } if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (mt) { try { mt.dispose(); } catch (e) { } }); } });
    if (m.v19c) { try { m.v19c.eg.dispose(); m.v19c.em.dispose(); } catch (e) { } }
    m.released = true; m.dead = true; const j = V.summons.indexOf(m); if (j >= 0) V.summons.splice(j, 1);
  }
  function clearSummons(fx) { V.summons.slice().forEach(function (m) { removeSummon(m, fx); }); V.summons.length = 0; V.queue = []; }
  /* boss pulau tidak menampilkan bar sendiri di atas bar Veyrath */
  if (J.Bosses && J.Bosses.onHurt) { const oh = J.Bosses.onHurt; J.Bosses.onHurt = function (m) { if (m && m.v19sum) return; return oh.apply(this, arguments); }; }

  ATT.ve_summon = function (m, B) {
    const P0 = PP(), sc = m.group.scale.x; let a = Math.random() * TAU, px = m.pos.x + Math.cos(a) * 24 * sc / BASE_SCALE * 0.8, pz = m.pos.z + Math.sin(a) * 24 * sc / BASE_SCALE * 0.8;
    if (gy(px, pz) < 1) { px = m.pos.x; pz = m.pos.z + 20; }
    const base = gy(px, pz), yaw = Math.atan2(m.pos.x - px, m.pos.z - pz) + Math.PI, py = base + 15, v = m.v19 || {};
    const pt = new T.Group(); pt.position.set(px, py, pz); pt.rotation.y = yaw; const disc = new T.Mesh(GEO.disc, bm(DARK, 0.93, false)); disc.material.side = T.DoubleSide; pt.add(disc);
    const rings = [0, 1, 2, 3].map(function (i) { const r = new T.Mesh(GEO.tor, bm([PURP, MAG, VIO, 0x7a2aff][i], 0.45, true)); r.scale.setScalar(1 + i * 0.08); pt.add(r); return r; });
    pt.scale.setScalar(0.05); add(pt, 22);
    const defs = islandDefs(); if (!V.queue.length && !V.summons.length) V.queue = defs.map(function (d) { return d.id; }); const batches = []; let t0 = 2.4, order = V.queue.slice(); const cap = capNow(); let free = Math.max(0, cap - alive().length);
    let gi = 0; while (order.length && free > 0) { const take = Math.min(order.length, free, gi % 2 === 0 ? 1 : 2); batches.push({ t: t0 + gi * 1.5, ids: order.splice(0, take), done: false }); free -= take; gi++; }
    V.queue = V.queue.filter(function (id) { return !batches.some(function (b) { return b.ids.indexOf(id) >= 0; }); });
    const dur = Math.max(4.5, (batches.length ? batches[batches.length - 1].t : 2.4) + 1.8);
    return {
      dur: dur, cleanup: function () { if (m.v19) m.v19.raise = 0; }, end: function () { if (m.v19) m.v19.raise = 0; V.sumCd = 26; },
      start: function () { if (m.v19) m.v19.raise = 1; sfx('summon'); try { S.bark('VEYRATH', 'Kalian semua... tunduk padaku. BANGKIT, PASUKAN KORUP!', 3.6); } catch (e) { } try { C().UI.banner('VEYRATH MEMANGGIL PASUKAN YANG TERKORUPSI'); } catch (e) { } shake(0.3, 1.0); VF().flash('#1a0638', 0.2, 0.5); },
      tick: function (k, dt, tt) {
        const open = ease(tt / 2.0) * (tt > dur - 1.0 ? Math.max(0, (dur - tt)) : 1); pt.scale.setScalar(Math.max(0.05, open) * 15);
        rings.forEach(function (r, i) { r.rotation.z += dt * (1.2 + i * 0.7) * (i % 2 ? -1 : 1); });
        if (camNear(px, pz, 150) && open > 0.4 && Math.random() < dt * 24 * pm()) { const q = Math.random() * TAU; VF().emit({ x: px + Math.cos(q) * 15 * Math.cos(yaw), y: py + Math.sin(q) * 15, z: pz - Math.cos(q) * 15 * Math.sin(yaw), life: 1.0, s0: 1.1, s1: 0.1, c0: 0x7a2aff, c1: 0x05010a }); }
        batches.forEach(function (b) {
          if (b.done || tt < b.t) return; b.done = true;
          b.ids.forEach(function (id, i) {
            const d0 = defs.filter(function (d) { return d.id === id; })[0]; if (!d0 || C().Stats.dead) return;
            const off = (i - (b.ids.length - 1) / 2) * 9, sx = px + Math.sin(yaw) * 5 + Math.cos(yaw) * off, sz = pz + Math.cos(yaw) * 5 - Math.sin(yaw) * off, ssx = gy(sx, sz) > 1 ? sx : px, ssz = gy(sx, sz) > 1 ? sz : pz;
            const mm = spawnSummon(d0, ssx, ssz); sfx('emerge'); shake(0.25, 0.5); VF().ringWave(ssx, ssz, 0.5, 9, PURP, 0.6); VF().burst(ssx, gy(ssx, ssz) + 2, ssz, { n: Math.round(24 * pm()), speed: 9, life: 0.9, s0: 1.4, s1: 0.1, c0: 0x6a1aff, c1: 0x05010a });
            try { S.bark(d0.name.toUpperCase(), 'Terkorupsi... melayani Veyrath.', 2.2); } catch (e) { }
          });
        });
      }
    };
  };

  function tickSummons(dt, m) {
    const P = PP(); alive().forEach(function (s) {
      if (s.v19e < 1) { s.v19e = Math.min(1, s.v19e + dt / 1.0); s.group.scale.setScalar(s.v19s * (0.25 + 0.75 * ease(s.v19e))); }
      s.aggroT = 999; if (s.state === 'patrol' || s.state === 'idle') s.state = 'chase';
      if (camNear(s.pos.x, s.pos.z, 70) && Math.random() < dt * 5 * pm() && s.v19c) VF().emit({ x: s.pos.x + rr(-1, 1) * s.radius, y: s.pos.y + rr(0.5, 1) * s.v19c.hh * s.v19s, z: s.pos.z + rr(-1, 1) * s.radius, vy: 1.4, life: 0.9, s0: 0.9, s1: 0.05, c0: Math.random() < 0.5 ? 0x5a1aa8 : 0x15051f, c1: 0x05010a });
    });
    V.summons.slice().forEach(function (s) { if (s.dead) { s.v19d = (s.v19d || 0) + dt; if (s.v19d > 2.6) removeSummon(s, true); } });
  }

  /* =====================================================
     6. TRANSFORMASI FASE, AURA, ANIMASI
     ===================================================== */
  function initV(m) {
    const B = m.def.sb, p = m.parts, b = p.body, aura1 = new T.Mesh(GEO.sph, bm(0x090212, 0.2, false, false)), aura2 = new T.Mesh(GEO.sph, bm(0x5a1aa8, 0.06, true));
    aura1.scale.set(4.4, 6.4, 4.4); aura1.position.y = 4.6; aura2.scale.set(3.8, 5.8, 3.8); aura2.position.y = 4.6; b.add(aura1, aura2);
    m.v19 = { aura1: aura1, aura2: aura2, base: BASE_SCALE, r0: m.radius, dmg0: m.def.dmg, rng0: m.def.range, lab0: m.def.labelY, ch0: m.def.chaseSpeed, sp0: m.def.speed, tf: null, raise: 0, rz: 0, ph: 1, trail: 0 };
  }
  function transform(m, ph) {
    const v = m.v19, B = m.def.sb, f = ph === 2 ? 1.7 : 2.2, dur = ph === 2 ? 3.4 : 4.4;
    v.tf = { t: 0, dur: dur, from: m.group.scale.x, to: v.base * f, ph: ph, b: 0, r: 0 }; v.ph = ph;
    m.sb.riseT = 0; m.riseT = 0; m.stunT = 0; m.sb.cast = null; m.sb.t = dur + 0.3; m.sb.veil = 0;
    const dm = ph === 2 ? 1.35 : 1.7; m.def.dmg = Math.round(v.dmg0 * dm); m.def.range = v.rng0 * f; B.scale = v.base * f;
    if (m.def.chaseSpeed) m.def.chaseSpeed = v.ch0 * (ph === 2 ? 1.12 : 1.25); if (m.def.speed) m.def.speed = v.sp0 * (ph === 2 ? 1.12 : 1.25);
    m.def.windup = Math.max(0.4, (m.def.windup || 0.9) * 0.9);
    sfx('transform'); VF().flash('#1a0638', 0.35, 0.6); shake(0.4, dur);
    try { C().UI.banner(ph === 2 ? 'FASE 2 · COLOSSAL VEYRATH' : 'FASE 3 · APOCALYPSE OF SHADOWS'); } catch (e) { }
    B2.musicPhase = ph; try { B2.music('shadow'); } catch (e) { }
    v.aura1.material.opacity = ph === 2 ? 0.27 : 0.34; v.aura2.material.opacity = ph === 2 ? 0.1 : 0.14;
    m.mats.forEach(function (mt) { if (mt.emissive) { mt.emissive.setHex(ph === 2 ? 0x3a0a58 : 0x5a1070); mt.userData.be = mt.emissive.getHex(); } });
    if (ph === 3) { V.queue = []; V.sumCd = 0; m.sb.force = 've_summon'; }
  }
  function tickV(dt, m) {
    const v = m.v19, p = m.parts, B = m.def.sb, t = performance.now() / 1000;
    if (v.tf) {
      const f = v.tf; f.t += dt; const k = clamp(f.t / f.dur, 0, 1), s = f.from + (f.to - f.from) * ease(k) * (1 + 0.05 * Math.sin(k * 26) * (1 - k));
      m.group.scale.setScalar(s); m.radius = v.r0 * s / v.base; m.def.labelY = v.lab0 * s / v.base; m.speedMul = 0.25;
      f.b -= dt; if (f.b <= 0) { f.b = 0.32; VF().burst(m.pos.x + rr(-1, 1) * m.radius, m.pos.y + rr(2, 8) * s / 2, m.pos.z + rr(-1, 1) * m.radius, { n: Math.round(18 * pm()), speed: 10, life: 0.9, s0: 1.5, s1: 0.1, c0: 0x4a1a8a, c1: 0x05010a }); }
      f.r -= dt; if (f.r <= 0) { f.r = 0.9; VF().ringWave(m.pos.x, m.pos.z, 1, 10 + 8 * f.ph * k, PURP, 0.9); shake(0.22 + 0.2 * k, 0.35); }
      if (k >= 1) { v.tf = null; VF().ringWave(m.pos.x, m.pos.z, 2, 36, PURP, 1.0); VF().burst(m.pos.x, m.pos.y + 6, m.pos.z, { n: Math.round(40 * pm()), speed: 14, life: 1.1, s0: 1.6, s1: 0.1, c0: 0x6a1aff, c1: 0x05010a }); shake(0.5, 0.8); sfx('bhend'); m.speedMul = 1; }
    }
    v.aura1.rotation.y += dt * 0.4; v.aura2.rotation.y -= dt * 0.6; const ps = 1 + 0.04 * Math.sin(t * 2.2); v.aura1.scale.set(4.4 * ps, 6.4 * ps, 4.4 * ps);
    if (m.sb.phase >= 2 && camNear(m.pos.x, m.pos.z, 160) && Math.random() < dt * 14 * pm()) { const sc = m.group.scale.x, q = Math.random() * TAU; VF().emit({ x: m.pos.x + Math.cos(q) * m.radius * 1.3, y: m.pos.y + rr(0, 9) * sc * 0.5, z: m.pos.z + Math.sin(q) * m.radius * 1.3, vy: rr(1, 3), life: 1.2, s0: 1.6 * sc * 0.5, s1: 0.1, c0: Math.random() < 0.5 ? 0x4a1a8a : 0x0a0214, c1: 0x05010a }); }
    // tangan terangkat saat memanggil
    const rz = (v.raise ? 1 : 0); v.rz += (rz - v.rz) * Math.min(1, dt * 4); if (v.rz > 0.02) { p.handL.position.y += 3.2 * v.rz; p.handR.position.y += 3.2 * v.rz; p.wingL.rotation.z += 0.5 * v.rz; p.wingR.rotation.z -= 0.5 * v.rz; p.handL.position.x = -2.4 - 0.9 * v.rz; p.handR.position.x = 2.4 + 0.9 * v.rz; } else { p.handL.position.x = -2.4; p.handR.position.x = 2.4; }
  }

  /* =====================================================
     7. KAIT ke dalam S.bossPhase / worldUpdate / spawn / akhir
     ===================================================== */
  const cs0 = S.cutscene; S.cutscene = function (id, done) { if (id === 'duality' && cur()) { if (done) done(); return; } return cs0.apply(this, arguments); };   // sinematik lama membuat boss tak bisa diserang 8 dtk
  const bp1 = S.bossPhase; S.bossPhase = function (m, ph) { const r = bp1.apply(this, arguments); if (m && m.bossId === 'veyrath') { if (!m.v19) initV(m); transform(m, ph); } return r; };
  const sb1 = S.spawnBoss; S.spawnBoss = function (id, p, tag, o) {
    if (id === 'veyrath') { BS.veyrath.scale = BASE_SCALE; clearSummons(false); V.sumCd = 0; }
    const m = sb1.apply(this, arguments);
    if (id === 'veyrath' && m) { initV(m); try { B2.musicPhase = 1; B2.music('shadow'); } catch (e) { } }
    return m;
  };
  function endFight() { clearSummons(true); BS.veyrath.scale = BASE_SCALE; B2.overlay(null); try { B2.music(null); } catch (e) { } }
  const rm1 = S.removeBoss; S.removeBoss = function (m) { const isV = m && m.bossId === 'veyrath'; const r = rm1.apply(this, arguments); if (isV) endFight(); return r; };
  const bd1 = S.bossDefeated; S.bossDefeated = function (m, q, o) { const isV = m && m.bossId === 'veyrath'; const r = bd1.apply(this, arguments); if (isV) endFight(); return r; };
  const an1 = S.animate; S.animate = function (m, dt) { const r = an1.apply(this, arguments); if (m && m.def && m.def.id === 'sb_veyrath' && m.v19 && m.parts && m.parts.handL) { try { tickV(dt, m); } catch (e) { console.warn('boss19 anim', e); } } return r; };
  const wu1 = S.worldUpdate; S.worldUpdate = function (dt) {
    wu1.apply(this, arguments);
    try {
      const St0 = C().Stats, bm0 = S.bossM; if (St0 && St0.dead && bm0 && LK.ids[bm0.bossId] && !bm0.dead) { S.removeBoss(bm0); }   // pemain kalah -> kunci lepas, boss dibersihkan
      if (dt > 0) V.fps += (clamp(1 / dt, 5, 120) - V.fps) * Math.min(1, dt * 0.5);
      const m = cur();
      if (!m) { if (V.summons.length) clearSummons(false); return; }
      if (!m.v19) initV(m);
      V.sumCd = Math.max(0, V.sumCd - dt);
      if (m.sb.phase >= 3 && !m.v19.tf && !m.sb.cast && V.sumCd <= 0 && !m.sb.force) { const need = (V.queue.length > 0 || (!V.summons.length && V.total === 0)); if (need && alive().length < capNow()) { m.sb.force = 've_summon'; m.sb.t = Math.min(m.sb.t, 0.2); V.sumCd = 10; } }
      if (m.sb.phase >= 3 && !V.queue.length && !V.summons.length && V.total > 0 && V.sumCd <= 0) { V.queue = islandDefs().map(function (d) { return d.id; }); }   // gelombang baru bila semua pasukan tumbang
      tickSummons(dt, m);
    } catch (e) { console.warn('boss19 world', e); }
  };

  /* =====================================================
     8. BOSS BATTLE LOCKDOWN
     ===================================================== */
  const LOCK_MSG = 'PERINGATAN: Dimensi terkunci! Selesaikan pertarungan boss sebelum meninggalkan wilayah ini.';
  const LK = { msg: LOCK_MSG, last: -9, blocked: 0, ids: { radiant: 1, voidwarden: 1, veyrath: 1 } };
  LK.active = function () { const m = S.bossM, St = C() && C().Stats; return !!(m && !m.dead && !m.released && LK.ids[m.bossId] && St && !St.dead); };
  LK.boss = function () { return LK.active() ? S.bossM.bossId : null; };
  LK.block = function (what) {
    if (!LK.active()) return false; LK.blocked++; LK.lastWhat = what; const now = performance.now();
    if (now - LK.last > 1500) { LK.last = now; try { C().UI.toast(LOCK_MSG, 'warn'); } catch (e) { } try { C().UI.banner('DIMENSI TERKUNCI'); } catch (e) { } try { S.snd && S.snd('boom'); } catch (e) { } }
    return true;
  };
  const tp1 = S.teleport; S.teleport = function (x, z, yaw, cb) { if (LK.block('teleport')) return; return tp1.apply(this, arguments); };
  const er1 = S.enterRealm; S.enterRealm = function () { if (LK.block('enterRealm')) return; return er1.apply(this, arguments); };
  const xr1 = S.exitRealm; S.exitRealm = function () { if (LK.block('exitRealm')) return; return xr1.apply(this, arguments); };
  (function () { const UI = C().UI; if (UI && UI.travelToIsland) { const t0 = UI.travelToIsland; UI.travelToIsland = function () { if (LK.block('travel')) return; return t0.apply(this, arguments); }; } })();
  (function () { const R = J.rpg; if (R && typeof R.startArena === 'function') { const a0 = R.startArena; R.startArena = function () { if (LK.block('arena')) return false; return a0.apply(this, arguments); }; } })();
  // lencana kecil "terkunci" selama lockdown aktif
  (function () {
    const el = document.createElement('div'); el.id = 'lockBadge'; el.textContent = '🔒 DIMENSI TERKUNCI'; el.style.cssText = 'position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:30;padding:4px 12px;border-radius:12px;background:rgba(30,6,50,.78);border:1px solid #9a3aff;color:#d9b8ff;font:700 12px sans-serif;letter-spacing:1px;pointer-events:none;display:none'; document.body.appendChild(el);
    let acc = 0; const w = S.worldUpdate; S.worldUpdate = function (dt) { const r = w.apply(this, arguments); acc += dt; if (acc > 0.25) { acc = 0; const on = LK.active(); if (el.style.display !== (on ? 'block' : 'none')) el.style.display = on ? 'block' : 'none'; } return r; };
  })();
  J.Lockdown = LK;

  J.Boss19 = { V: V, sfx: sfx, capNow: capNow, clearSummons: clearSummons, islandDefs: islandDefs, BASE_SCALE: BASE_SCALE };
})();
