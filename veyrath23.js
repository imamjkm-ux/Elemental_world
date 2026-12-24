/* veyrath23.js - V2.3.0: tambahan pertarungan akhir Veyrath (di atas boss17/boss19, tidak menimpa):
   1) reaksi saat pemain memakai DUALITY (Light+Shadow) -> 3 dialog persis + mengamuk (lebih besar/cepat/kuat) + hujan void di arena
   2) dialog tambahan tiap fase
   3) kekalahan: bukan mati biasa -> lubang hitam menyedot Veyrath perlahan sampai lenyap, Seraphiel & Nocthar melindungi pemain, sinematik penutup, bisikan misterius. Progres quest tetap lewat alur lama. */
(function boot(n) {
  'use strict';
  const J = window.JKM, T = window.THREE;
  if (!(J && T && J.Story && J.Story.BOSSES && J.Story.BOSSES.veyrath && J.Story.SK && J.Zeus && J.Zeus.Cine && J.Game && J.rpg && J.VFX)) { if ((n || 0) < 900) setTimeout(function () { boot((n || 0) + 1); }, 100); return; }
  const S = J.Story, R = J.rpg, G = function () { return J.Game; }, C = function () { return S.C; }, Cine = J.Zeus.Cine, hyp = Math.hypot, TAU = Math.PI * 2;
  const V = J.Veyrath23 = { enraged: false, busy: false, t: 0, log: [] };
  const cur = function () { const m = S.bossM; return (m && !m.dead && m.bossId === 'veyrath') ? m : null; };
  const say = function (w, t, s) { try { S.bark(w, t, s || 3.4); } catch (e) { } };
  const gl = function (c, o) { return new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }); };
  const gy = function (x, z) { return G().heightAt(x, z); };
  /* ---------- (1) reaksi Duality ---------- */
  function enrage(m) {
    V.enraged = true; V.log.push('enrage'); const P = C().Player;
    const lines = ['HAH?! Mana bisa jir di gabungin?!', 'Akhhh... Tidak mungkin!', 'iyeu mah curang euy huh hasem'];
    lines.forEach(function (l, i) { setTimeout(function () { say('VEYRATH', l, 3.0); if (i === 0) { S.shake && S.shake(0.5, 1.2); J.VFX.flash('#7a2cff', 0.25, 0.6); } if (i === 2) { J.VFX.flash('#ff2a4a', 0.3, 0.8); } }, i * 2300); });
    m.stunT = Math.max(m.stunT || 0, 1.2);
    setTimeout(function () {
      if (m.dead) return; const s0 = m.group.scale.x, tgt = s0 * 1.18; let u = 0; S.SK.fx(function (dt) { u += dt; const e = Math.min(1, u / 1.4); m.group.scale.setScalar(s0 + (tgt - s0) * e); if (e >= 1 || m.dead) return true; });
      m.radius *= 1.18; m.def.dmg = Math.round(m.def.dmg * 1.28); m.def.chaseSpeed = (m.def.chaseSpeed || 3) * 1.22; m.def.speed = (m.def.speed || 2) * 1.2; if (m.def.sb && m.def.sb.mod) { m.def.sb.mod.speed = (m.def.sb.mod.speed || 1) * 1.2; m.def.sb.mod.atkCd = (m.def.sb.mod.atkCd || 1) * 0.8; m.def.sb.mod.cd = (m.def.sb.mod.cd || 1) * 0.8; }
      say('VEYRATH', 'Kalau begitu... AKU TIDAK AKAN MENAHAN DIRI LAGI!', 3.4); S.snd && S.snd('roar'); S.shake && S.shake(0.7, 1.4); J.VFX.ringWave(m.pos.x, m.pos.z, 1, 22, 0xaa44ff, 0.9); V.rainT = 3;
    }, 7200);
  }
  /* hujan void: arena makin intens setelah mengamuk (telegraf dulu, adil) */
  function voidRain(m, dt) {
    V.rainT = (V.rainT === undefined ? 4 : V.rainT) - dt; if (V.rainT > 0) return; V.rainT = 4.2 + Math.random() * 1.6; const P = C().Player.pos;
    for (let i = 0; i < 4; i++) { const a = Math.random() * TAU, d = i === 0 ? 0 : 3 + Math.random() * 9, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d, life = 1.3 + i * 0.2;
      J.VFX.telegraph('circle', x, z, 3.2, 0, life, {});
      setTimeout(function () { if (!cur()) return; J.VFX.burst(x, gy(x, z) + 1, z, { n: 22, speed: 8, life: 0.7, s0: 1.0, s1: 0.05, c0: 0xcc88ff, c1: 0x3a0a6a, g: -2 }); J.VFX.ringWave(x, z, 0.3, 3.2, 0xaa44ff, 0.4); const p = C().Player.pos; if (hyp(p.x - x, p.z - z) < 3.2 && p.y < gy(p.x, p.z) + 2.2 && !C().Stats.dead) S.dmgPlayer(Math.round(m.def.dmg * 0.7)); }, life * 1000); }
  }
  /* ---------- (2) dialog tambahan per fase ---------- */
  const bp0 = S.bossPhase; S.bossPhase = function (m, ph) {
    const r = bp0.apply(this, arguments);
    if (m && m.bossId === 'veyrath') { const L = { 2: ['Menarik... kau bertahan lebih lama dari penjaga-penjaga sebelumnya.', 'Rasakan kegelapan yang sesungguhnya!'], 3: ['Cukup bermain-main. Void ini adalah akhir dari segalanya.', 'Aku adalah kehampaan itu sendiri!'] }[ph]; if (L) L.forEach(function (l, i) { setTimeout(function () { if (!m.dead) say('VEYRATH', l, 3.2); }, 600 + i * 3400); }); }
    return r;
  };
  /* ---------- (3) kekalahan: lubang hitam ---------- */
  const humanoid = function (col, wing, emi) {
    const g = new T.Group(), body = new T.MeshLambertMaterial({ color: col, emissive: emi, flatShading: true }), W = gl(wing, 0.8), M = function (geo, mat, sx, sy, sz, x, y, z, p) { const o = new T.Mesh(geo, mat); o.scale.set(sx, sy, sz); o.position.set(x, y, z); (p || g).add(o); return o; }, bx = new T.BoxGeometry(1, 1, 1);
    M(bx, body, 0.9, 1.5, 0.5, 0, 2.0, 0, g); M(bx, body, 0.6, 0.6, 0.6, 0, 3.3, 0, g); M(bx, body, 0.35, 1.3, 0.35, -0.3, 0.7, 0, g); M(bx, body, 0.35, 1.3, 0.35, 0.3, 0.7, 0, g); M(bx, body, 0.3, 1.2, 0.3, -0.65, 2.1, 0, g); M(bx, body, 0.3, 1.2, 0.3, 0.65, 2.1, 0, g);
    [-1, 1].forEach(function (s) { for (let i = 0; i < 4; i++) { const f = M(bx, W, 0.12, 2.6 - i * 0.3, 0.5, s * (0.9 + i * 0.5), 2.8 - i * 0.25, -0.3, g); f.rotation.z = -s * (0.5 + i * 0.18); } });
    M(new T.OctahedronGeometry(1, 0), gl(wing, 0.35), 2.6, 3.4, 2.6, 0, 2.4, 0, g); g.userData.aura = g.children[g.children.length - 1]; return g;
  };
  function defeatSeq(pos) {
    if (V.busy) return; V.busy = true; V.log.push('defeat'); const P = C().Player, root = new T.Group(); G().scene.add(root);
    const vm = S.BOSSES.veyrath.build(), vg = vm.group; vg.scale.setScalar(1.9); vg.position.set(pos.x, gy(pos.x, pos.z) + 0.2, pos.z); root.add(vg);
    const hole = new T.Group(), core = new T.Mesh(new T.SphereGeometry(1, 20, 14), new T.MeshBasicMaterial({ color: 0x000000 })); hole.add(core);
    const ring1 = new T.Mesh(new T.TorusGeometry(1.7, 0.12, 8, 48), gl(0xb060ff, 0.85)), ring2 = new T.Mesh(new T.TorusGeometry(2.4, 0.08, 8, 48), gl(0xff3a6a, 0.6)); ring1.rotation.x = ring2.rotation.x = Math.PI / 2 - 0.25; hole.add(ring1, ring2); hole.scale.setScalar(0.01); hole.position.set(pos.x - Math.sin(P.heading || 0) * 0 + 0, pos.y !== undefined ? 0 : 0, pos.z); root.add(hole);
    const hx = pos.x, hz = pos.z, hy = gy(pos.x, pos.z) + 7; hole.position.set(hx, hy, hz);
    const dir = new T.Vector3(P.pos.x - pos.x, 0, P.pos.z - pos.z).normalize(), side = new T.Vector3(-dir.z, 0, dir.x);
    const ser = humanoid(0xffffff, 0xfff0a0, 0x555040), noc = humanoid(0x1a1428, 0x9a40ff, 0x180830), shS = new T.Mesh(new T.SphereGeometry(4.2, 18, 12), gl(0xfff0b0, 0.2)), shN = new T.Mesh(new T.SphereGeometry(4.6, 18, 12), gl(0x9a50ff, 0.18));
    ser.visible = noc.visible = shS.visible = shN.visible = false; root.add(ser, noc, shS, shN);
    const place = function (g, p, side2) { g.position.set(p.x + side.x * side2 * 3.6 + dir.x * 1.5, gy(p.x, p.z) + 0.2, p.z + side.z * side2 * 3.6 + dir.z * 1.5); g.lookAt(hx, g.position.y + 2, hz); };
    let t = 0, phase = 0; const shots = [
      { d: 4, a: function () { return [P.pos.x + 7, P.pos.y + 3.2, P.pos.z + 7]; }, b: function () { return [P.pos.x + 5, P.pos.y + 2.8, P.pos.z + 4]; }, la: function () { return [hx, hy - 3, hz]; }, fov: 56 },
      { d: 8, a: function () { return [hx + 14, hy + 3, hz + 14]; }, b: function () { return [hx + 10, hy + 1, hz + 10]; }, la: function () { return [hx, hy - 2, hz]; }, fov: 58 },
      { d: 6, a: function () { return [P.pos.x - dir.x * 8 + side.x * 5, P.pos.y + 3, P.pos.z - dir.z * 8 + side.z * 5]; }, b: function () { return [P.pos.x - dir.x * 6, P.pos.y + 2.4, P.pos.z - dir.z * 6]; }, la: function () { return [P.pos.x + dir.x * 3, P.pos.y + 2.4, P.pos.z + dir.z * 3]; }, fov: 52 },
      { d: 7, a: function () { return [P.pos.x - dir.x * 14, P.pos.y + 6, P.pos.z - dir.z * 14]; }, b: function () { return [P.pos.x - dir.x * 10, P.pos.y + 11, P.pos.z - dir.z * 10]; }, la: function () { return [P.pos.x, P.pos.y + 3, P.pos.z]; }, fov: 58 }];
    const ev = [
      { t: 0.2, fn: function () { say('VEYRATH', 'Tidak... kekuatanku... lenyap?!', 2.8); S.snd && S.snd('roar'); J.VFX.flash('#7a2cff', 0.3, 0.7); } },
      { t: 2.4, fn: function () { phase = 1; say('', '(Udara bergetar. Langit di atas Veyrath retak, membuka sebuah lubang hitam.)', 3.2); S.shake && S.shake(0.5, 6); } },
      { t: 8.0, fn: function () { say('VEYRATH', 'TIDAK! Aku tidak mau... KEMBALI KE KEHAMPAAN!', 3.0); } },
      { t: 10.2, fn: function () { ser.visible = noc.visible = shS.visible = shN.visible = true; place(ser, P.pos, 1); place(noc, P.pos, -1); J.VFX.flash('#ffffff', 0.35, 0.7); J.VFX.ringWave(P.pos.x, P.pos.z, 1, 10, 0xfff0a0, 0.8); say('SERAPHIEL', 'Kami menahan tarikannya. Berdirilah di belakang kami, penjaga Nexus.', 3.6); } },
      { t: 14.0, fn: function () { say('NOCTHAR', 'Kehampaan itu menelan apa yang ia ciptakan sendiri. Biarkan ia pergi.', 3.6); } },
      { t: 17.6, fn: function () { say('SERAPHIEL', 'Cahaya dan Bayangan kembali menyatu. Nexus kini aman.', 3.4); } },
      { t: 20.8, fn: function () { say('', '(Lubang hitam menutup... hening menyelimuti arena.)', 2.6); } }];
    const sys = function (dt) {
      t += dt; const e = Math.max(0, Math.min(1, (t - 2.4) / 6.0)), grow = Math.min(1, Math.max(0, (t - 2.4) / 2.0)), shrink = t > 8 ? Math.max(0, 1 - (t - 8) / 5.5) : 1;
      hole.scale.setScalar(Math.max(0.01, (0.4 + grow * 3.2) * (t > 16 ? Math.max(0, 1 - (t - 16) / 3) : 1))); ring1.rotation.z += dt * 3.2; ring2.rotation.z -= dt * 2.2;
      if (t > 2.4 && t < 14.5) { const k = Math.min(1, (t - 2.4) / 11); vg.position.x += (hx - vg.position.x) * dt * (0.15 + k * 0.7); vg.position.z += (hz - vg.position.z) * dt * (0.15 + k * 0.7); vg.position.y += (hy - vg.position.y) * dt * (0.12 + k * 0.6); vg.rotation.y += dt * (1 + k * 6); vg.rotation.z = Math.sin(t * 9) * 0.2 * k; vg.scale.setScalar(1.9 * (1 - k * 0.97) + 0.05); if (Math.random() < 0.8) J.VFX.emit({ x: vg.position.x + (Math.random() - 0.5) * 2, y: vg.position.y + 1, z: vg.position.z + (Math.random() - 0.5) * 2, vx: (hx - vg.position.x) * 0.6, vy: (hy - vg.position.y) * 0.6, vz: (hz - vg.position.z) * 0.6, life: 0.6, s0: 0.5, s1: 0.04, c0: 0xcc88ff, c1: 0x1a0030, add: true, a0: 0.8 }); }
      if (t >= 14.5) vg.visible = false;
      if (ser.visible) { ser.position.y = gy(ser.position.x, ser.position.z) + 0.2 + Math.sin(t * 2) * 0.15; noc.position.y = gy(noc.position.x, noc.position.z) + 0.2 + Math.sin(t * 2 + 1) * 0.15; shS.position.set(P.pos.x, P.pos.y + 2, P.pos.z); shN.position.copy(shS.position); shS.scale.setScalar(1 + Math.sin(t * 3) * 0.04); shN.scale.setScalar(1.1 + Math.sin(t * 3 + 1) * 0.04); ser.userData.aura.rotation.y += dt; noc.userData.aura.rotation.y -= dt; }
      if (!Cine.on && t > 1) return true; return false;
    };
    S.SK.fx(sys);
    Cine.play(shots, ev, function () {
      /* penutup + bisikan misterius (identitas pembicara tidak ditampilkan) */
      S.SK.fx(function (dt) { return true; });
      setTimeout(function () { J.VFX.flash('#000000', 0.5, 1.2); say('', 'Veyrath, kembali lah... kau belum cukup kuat.', 5.5); S.snd && S.snd('whisper'); }, 600);
      setTimeout(function () {
        G().scene.remove(root); root.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); }); V.busy = false; V.log.push('done');
      }, 7000);
    });
  }
  const bd0 = S.bossDefeated; S.bossDefeated = function (m, q, o) {
    const isV = m && m.bossId === 'veyrath', pos = isV ? { x: m.pos.x, z: m.pos.z } : null; const r = bd0.apply(this, arguments);
    if (isV) { V.enraged = false; V.rainT = undefined; setTimeout(function () { try { defeatSeq(pos); } catch (e) { console.warn('veyrath23 defeat', e); V.busy = false; } }, 500); }
    return r;
  };
  /* sinematik 'ending' lama ditahan sampai urutan kekalahan selesai */
  const cs0 = S.cutscene; S.cutscene = function (id, done) {
    if (id === 'ending' && V.busy) { const self = this, args = arguments; let w = 0; S.SK.fx(function (dt) { if (V.busy) return false; cs0.apply(self, args); return true; }); return; }
    return cs0.apply(this, arguments);
  };
  /* ---------- tick: deteksi Duality ---------- */
  G().register({ name: 'veyrath23', update: function (dt) {
    const m = cur(); if (!m) { if (V.enraged && !S.bossM) { V.enraged = false; V.rainT = undefined; } return; }
    const SKm = S.SK, el = R.Combat && R.Combat.element, dual = el === 'duality' || SKm.mode === 'lightdark' || SKm.mode === 'daynight';
    if (dual && !V.enraged && !V.reacting) { V.reacting = true; enrage(m); setTimeout(function () { V.reacting = false; }, 9000); }
    if (V.enraged && !V.reacting) voidRain(m, dt);
  } });
})(0);
