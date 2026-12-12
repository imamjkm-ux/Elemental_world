/* ==========================================================
   JKM: ELEMENTAL WORLD  -  effects.js  (V0.9.0)
   Pembuat visual: tekstur kanvas, proyektil, petir bercabang,
   meteor, naga air, golem, tornado, perisai batu, es, dan model boss.
   Dimuat SETELAH game.js dan SEBELUM rpg.js. Tidak menyimpan state game:
   hanya membuat objek THREE dan fungsi animasinya (userData.tick).
   ========================================================== */
'use strict';
(function () {
  const J = window.JKM;
  if (!J || !window.THREE) { console.error('effects.js: game.js / THREE belum dimuat'); return; }
  const T = THREE, V = {};
  const UP = new T.Vector3(0, 1, 0);
  const rnd = function (a, b) { return a + Math.random() * (b - a); };
  const clamp01 = function (x) { return x < 0 ? 0 : x > 1 ? 1 : x; };
  function lcg(seed) { let s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function q() { return J.Quality ? J.Quality.cur().particles : 1; }

  /* ---------- tekstur kanvas (dibuat sekali, dipakai ulang) ---------- */
  const cache = {};
  function tex(key, size, draw, repeat) {
    if (cache[key]) return cache[key];
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d'); draw(x, size, lcg(key.length * 977 + size));
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping;
    if (repeat) t.repeat.set(repeat, repeat);
    cache[key] = t; return t;
  }
  function crackList(size) {
    const r = lcg(4242), list = [];
    for (let i = 0; i < 9; i++) {
      let x = r() * size, y = r() * size; const pts = [[x, y]];
      for (let k = 0; k < 5; k++) { x += (r() - 0.5) * size * 0.35; y += (r() - 0.2) * size * 0.22; pts.push([x, y]); }
      list.push(pts);
    }
    return list;
  }
  V.tex = {
    flame: function () { return tex('flame', 128, function (x, s, r) {
      const g = x.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
      g.addColorStop(0, '#fff4b8'); g.addColorStop(0.35, '#ffb02e'); g.addColorStop(0.7, '#e0430f'); g.addColorStop(1, '#4a1409');
      x.fillStyle = g; x.fillRect(0, 0, s, s); x.lineWidth = 3;
      for (let i = 0; i < 26; i++) { x.strokeStyle = i % 2 ? 'rgba(255,220,120,0.55)' : 'rgba(150,30,5,0.5)'; const a = r() * s, b = r() * s; x.beginPath(); x.moveTo(a, b + 18); x.quadraticCurveTo(a - 10, b, a + 4, b - 16); x.stroke(); }
    }); },
    rock: function () { return tex('rock', 128, function (x, s, r) {
      x.fillStyle = '#6d675f'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 260; i++) { const v = 70 + Math.floor(r() * 80); x.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 10) + ')'; x.fillRect(r() * s, r() * s, 2 + r() * 6, 2 + r() * 5); }
      x.strokeStyle = 'rgba(25,20,16,0.8)'; x.lineWidth = 2;
      crackList(s).forEach(function (p) { x.beginPath(); p.forEach(function (pt, i) { if (i) x.lineTo(pt[0], pt[1]); else x.moveTo(pt[0], pt[1]); }); x.stroke(); });
    }); },
    crackGlow: function () { return tex('crackGlow', 128, function (x, s) {
      x.fillStyle = '#000'; x.fillRect(0, 0, s, s); x.strokeStyle = '#ff7a20'; x.lineWidth = 3.5;
      crackList(s).forEach(function (p) { x.beginPath(); p.forEach(function (pt, i) { if (i) x.lineTo(pt[0], pt[1]); else x.moveTo(pt[0], pt[1]); }); x.stroke(); });
    }); },
    scales: function () { return tex('scales', 128, function (x, s) {
      x.fillStyle = '#1f78a8'; x.fillRect(0, 0, s, s); x.lineWidth = 2;
      for (let row = 0; row < 9; row++) for (let col = 0; col < 9; col++) {
        const cx = col * 16 + (row % 2) * 8, cy = row * 14;
        x.strokeStyle = 'rgba(190,245,255,0.55)'; x.fillStyle = 'rgba(' + (40 + row * 5) + ',' + (150 + col * 4) + ',210,0.55)';
        x.beginPath(); x.arc(cx, cy, 9, 0, Math.PI); x.fill(); x.stroke();
      }
    }); },
    wave: function () { return tex('wave', 128, function (x, s) {
      x.fillStyle = '#2f8fd0'; x.fillRect(0, 0, s, s); x.lineWidth = 3; x.strokeStyle = 'rgba(210,248,255,0.7)';
      for (let y = 10; y < s; y += 18) { x.beginPath(); for (let px = 0; px <= s; px += 8) { const yy = y + Math.sin(px / s * Math.PI * 4 + y) * 5; if (px) x.lineTo(px, yy); else x.moveTo(px, yy); } x.stroke(); }
    }); },
    ice: function () { return tex('ice', 128, function (x, s, r) {
      x.fillStyle = '#9fd9f0'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 18; i++) { x.fillStyle = 'rgba(' + (200 + Math.floor(r() * 50)) + ',245,255,' + (0.18 + r() * 0.3) + ')'; x.beginPath(); x.moveTo(r() * s, r() * s); x.lineTo(r() * s, r() * s); x.lineTo(r() * s, r() * s); x.fill(); }
      x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 1.5; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(r() * s, 0); x.lineTo(r() * s, s); x.stroke(); }
    }); },
    bark: function () { return tex('bark', 128, function (x, s, r) {
      x.fillStyle = '#5b4028'; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 40; i++) { const v = 40 + Math.floor(r() * 60); x.fillStyle = 'rgb(' + (v + 25) + ',' + (v + 5) + ',' + (v - 10) + ')'; x.fillRect(r() * s, 0, 2 + r() * 4, s * (0.4 + r() * 0.6)); }
      x.fillStyle = 'rgba(70,120,50,0.45)'; for (let i = 0; i < 14; i++) x.fillRect(r() * s, r() * s, 6 + r() * 10, 4 + r() * 6);
    }); },
    wind: function () { return tex('wind', 128, function (x, s, r) {
      x.clearRect(0, 0, s, s); x.lineWidth = 4;
      for (let i = 0; i < 16; i++) { x.strokeStyle = 'rgba(235,255,248,' + (0.25 + r() * 0.5) + ')'; const y = r() * s; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(s * 0.3, y - 14, s * 0.6, y + 14, s, y); x.stroke(); }
    }); },
    metal: function () { return tex('metal', 64, function (x, s, r) {
      x.fillStyle = '#c9a63e'; x.fillRect(0, 0, s, s); x.strokeStyle = 'rgba(70,50,10,0.55)'; x.lineWidth = 2;
      for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(0, i * 11 + r() * 4); x.lineTo(s, i * 11 + r() * 4); x.stroke(); }
    }); }
  };

  const mb = function (c, o, map) {
    const t = o !== undefined && o < 1;
    return new T.MeshBasicMaterial({ color: c, transparent: t, opacity: o === undefined ? 1 : o, depthWrite: !t, map: map || null, side: T.DoubleSide });
  };
  const std = function (c, e, map, extra) {
    const m = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.88, metalness: 0.06, flatShading: true, map: map || null }, extra || {}));
    if (e !== undefined && e !== null) { m.emissive = new T.Color(e); }
    return m;
  };
  const boxGeo = new T.BoxGeometry(1, 1, 1);
  const sphGeo = new T.SphereGeometry(1, 10, 8);
  boxGeo.userData.keep = true; sphGeo.userData.keep = true;   // geometri bersama tidak boleh dibuang

  /* ---------- PROYEKTIL ---------- */
  V.fireball = function (size) {
    const g = new T.Group(), flames = [];
    const core = new T.Mesh(new T.IcosahedronGeometry(size, 1), new T.MeshBasicMaterial({ map: V.tex.flame() }));
    const hot = new T.Mesh(sphGeo, mb(0xfff2b0, 1)); hot.scale.setScalar(size * 0.55);
    const halo = new T.Mesh(sphGeo, mb(0xff5a1a, 0.22)); halo.scale.setScalar(size * 1.9);
    g.add(core, hot, halo);
    for (let i = 0; i < 4; i++) {
      const c = new T.Mesh(new T.ConeGeometry(size * (0.78 - i * 0.12), size * (2.6 + i * 0.9), 7, 1, true), mb(i === 0 ? 0xff9a28 : i === 1 ? 0xff5a10 : i === 2 ? 0xd2300a : 0x7a1808, 0.62 - i * 0.1));
      c.rotation.x = -Math.PI / 2; c.rotation.z = i * 0.9; c.position.z = -size * (1.1 + i * 0.55);
      g.add(c); flames.push(c);
    }
    let t = 0;
    g.userData.tick = function (dt) { t += dt; core.rotation.y += dt * 6; core.rotation.x += dt * 3; flames.forEach(function (f, i) { const s = 1 + 0.2 * Math.sin(t * 22 + i * 1.7); f.scale.set(s, 1 + 0.18 * Math.sin(t * 17 + i), s); f.rotation.y += dt * 9; }); };
    return g;
  };
  V.waterShot = function (size) {
    const g = new T.Group();
    const body = new T.Mesh(sphGeo, mb(0x3ba7ff, 0.78, V.tex.wave())); body.scale.set(size, size, size * 1.7);
    const shell = new T.Mesh(sphGeo, mb(0xbdeeff, 0.28)); shell.scale.set(size * 1.55, size * 1.55, size * 2.4);
    const ring = new T.Mesh(new T.TorusGeometry(size * 1.3, size * 0.12, 6, 18), mb(0xe4fbff, 0.7)); ring.rotation.x = 0;
    g.add(body, shell, ring);
    const bubbles = [];
    for (let i = 0; i < 5; i++) { const b = new T.Mesh(sphGeo, mb(0xdff7ff, 0.65)); b.scale.setScalar(size * (0.16 + (i % 3) * 0.06)); g.add(b); bubbles.push(b); }
    let t = 0;
    g.userData.tick = function (dt) { t += dt; body.material.map.offset.x -= dt * 1.4; ring.rotation.z += dt * 7; ring.position.z = Math.sin(t * 9) * size * 0.9;
      bubbles.forEach(function (b, i) { const a = t * 3 + i * 1.26; b.position.set(Math.cos(a) * size * 1.2, Math.sin(a) * size * 1.2, Math.sin(t * 4 + i) * size * 1.1); }); };
    return g;
  };
  V.iceArrow = function () {
    const g = new T.Group();
    const ice = std(0xcdf3ff, 0x2a86b0, V.tex.ice(), { roughness: 0.25, metalness: 0.25 });
    const shaft = new T.Mesh(new T.CylinderGeometry(0.05, 0.07, 1.5, 6), ice); shaft.rotation.x = Math.PI / 2;
    const tip = new T.Mesh(new T.ConeGeometry(0.16, 0.55, 5), ice); tip.rotation.x = Math.PI / 2; tip.position.z = 1.0;
    g.add(shaft, tip);
    for (let i = 0; i < 3; i++) { const f = new T.Mesh(boxGeo, ice); f.scale.set(0.02, 0.3, 0.38); f.position.z = -0.65; f.rotation.z = i * Math.PI / 3; g.add(f); }
    for (let i = 0; i < 4; i++) { const c = new T.Mesh(new T.OctahedronGeometry(0.1, 0), ice); c.position.set(Math.cos(i * 1.57) * 0.14, Math.sin(i * 1.57) * 0.14, 0.2 - i * 0.3); g.add(c); }
    const aura = new T.Mesh(sphGeo, mb(0x9feaff, 0.2)); aura.scale.set(0.5, 0.5, 1.2); g.add(aura);
    g.userData.tick = function (dt) { g.rotation.z += dt * 5; };
    return g;
  };
  V.windSlash = function (size) {
    const g = new T.Group();
    const c = new T.Mesh(new T.TorusGeometry(size * 2.2, size * 0.28, 5, 18, Math.PI * 0.8), mb(0xcffff0, 0.8)); c.rotation.z = Math.PI * 0.6; c.rotation.y = Math.PI / 2; g.add(c);
    const d = new T.Mesh(sphGeo, mb(0x8fe3b8, 0.5)); d.scale.setScalar(size * 0.8); g.add(d);
    g.userData.tick = function (dt) { c.rotation.x += dt * 8; };
    return g;
  };
  V.boltShot = function (size) {
    const g = new T.Group();
    const core = new T.Mesh(new T.OctahedronGeometry(size * 1.3, 0), mb(0xfff7a8, 1));
    const halo = new T.Mesh(sphGeo, mb(0xffe14a, 0.3)); halo.scale.setScalar(size * 2.4);
    g.add(core, halo);
    g.userData.tick = function (dt) { core.rotation.x += dt * 13; core.rotation.y += dt * 11; halo.scale.setScalar(size * (2.1 + Math.random() * 0.7)); };
    return g;
  };
  V.stoneShot = function (size) {
    const g = new T.Group(), m = new T.Mesh(new T.DodecahedronGeometry(size * 1.4, 0), std(0x9a8460, 0x1a1208, V.tex.rock()));
    g.add(m); g.userData.tick = function (dt) { m.rotation.x += dt * 7; m.rotation.y += dt * 5; }; return g;
  };

  /* ---------- PETIR BERCABANG ---------- */
  function seg(p, q2, w, mat) {
    const m = new T.Mesh(boxGeo, mat); m.position.copy(p).add(q2).multiplyScalar(0.5);
    m.scale.set(w, w, Math.max(0.001, p.distanceTo(q2))); m.lookAt(q2); return m;
  }
  function jag(a, b, disp, iters) {
    let pts = [a.clone(), b.clone()];
    for (let it = 0; it < iters; it++) {
      const n = [], d = disp / Math.pow(1.9, it);
      for (let i = 0; i < pts.length - 1; i++) {
        const m = pts[i].clone().add(pts[i + 1]).multiplyScalar(0.5);
        m.x += (Math.random() - 0.5) * 2 * d; m.y += (Math.random() - 0.5) * d; m.z += (Math.random() - 0.5) * 2 * d;
        n.push(pts[i], m);
      }
      n.push(pts[pts.length - 1]); pts = n;
    }
    return pts;
  }
  V.forkedBolt = function (a, b, color, width) {
    width = width || 0.1;
    const g = new T.Group(), glow = mb(color, 0.4), core = mb(0xffffff, 1);
    glow.userData.o = 0.4; core.userData.o = 1; g.userData.mats = [glow, core];
    const len = a.distanceTo(b), pts = jag(a, b, Math.min(1.8, len * 0.13), len > 8 ? 4 : 3);
    const add = function (list, w) { for (let i = 0; i < list.length - 1; i++) { g.add(seg(list[i], list[i + 1], w * 2.6, glow)); g.add(seg(list[i], list[i + 1], w, core)); } };
    add(pts, width);
    const nb = Math.max(1, Math.round(3 * q()));
    for (let k = 0; k < nb && pts.length > 6; k++) {
      const i = 2 + Math.floor(Math.random() * (pts.length - 4)), s = pts[i];
      const dir = new T.Vector3(rnd(-1, 1), rnd(-0.9, -0.1), rnd(-1, 1)).normalize().multiplyScalar(len * rnd(0.12, 0.26));
      add(jag(s, s.clone().add(dir), 0.5, 2), width * 0.55);
    }
    return g;
  };

  /* ---------- METEOR ---------- */
  V.meteor = function () {
    const g = new T.Group();
    const geo = new T.IcosahedronGeometry(1, 2), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), n = 1 + 0.2 * Math.sin(x * 3.1 + y * 2.3) * Math.cos(z * 2.7 + y * 1.1); pos.setXYZ(i, x * n, y * n, z * n); }
    geo.computeVertexNormals();
    const rockMat = std(0x8a7a6c, 0xff6a1a, V.tex.rock(), { emissiveMap: V.tex.crackGlow(), emissiveIntensity: 1.25, roughness: 0.95 });
    const rock = new T.Mesh(geo, rockMat); rock.scale.set(1.5, 1.6, 1.4); g.add(rock);
    for (let i = 0; i < 6; i++) { const h = new T.Mesh(new T.IcosahedronGeometry(0.34, 0), mb(0xffa040, 1)); const a = i * 1.9; h.position.set(Math.cos(a) * 1.2, Math.sin(a * 1.3) * 1.1, Math.sin(a) * 1.2); g.add(h); }
    for (let i = 0; i < 9; i++) { const sh = new T.Mesh(new T.DodecahedronGeometry(0.24 + (i % 3) * 0.1, 0), rockMat); const a = i * 2.399; sh.position.set(Math.cos(a) * 1.75, Math.sin(a * 1.7) * 1.2, Math.sin(a) * 1.75); sh.rotation.set(a, a * 0.7, 0); g.add(sh); }
    const flames = [];
    for (let i = 0; i < 3; i++) { const c = new T.Mesh(new T.ConeGeometry(1.35 - i * 0.28, 4.6 + i * 1.6, 8, 1, true), mb(i === 0 ? 0xff7a20 : i === 1 ? 0xff4a10 : 0xaa2008, 0.62 - i * 0.12)); c.position.y = 2.6 + i * 0.7; g.add(c); flames.push(c); }
    const halo = new T.Mesh(sphGeo, mb(0xff4b16, 0.3)); halo.scale.setScalar(2.9); g.add(halo);
    let t = 0;
    g.userData.tick = function (dt) { t += dt; rock.rotation.y += dt * 1.2; flames.forEach(function (f, i) { const s = 1 + 0.16 * Math.sin(t * 20 + i * 2); f.scale.set(s, 1 + 0.12 * Math.sin(t * 15 + i), s); }); };
    return g;
  };

  /* ---------- NAGA AIR ---------- */
  V.dragon = function () {
    const root = new T.Group();
    const body = std(0x38b8e8, 0x0a3b66, V.tex.scales(), { roughness: 0.4, metalness: 0.2, flatShading: false });
    const fin = std(0x1b6fa0, 0x07304f), horn = std(0xe8f6ff, 0x203040), bone = mb(0xf6fdff, 1), eye = mb(0xffe45a, 1);
    const glow = mb(0x9beeff, 0.32);
    const N = 18, segs = [];
    for (let i = 0; i < N; i++) {
      const r = Math.max(0.26, 0.98 - i * 0.045), m = new T.Mesh(new T.SphereGeometry(r, 12, 9), body);
      if (i < N - 2) { const f = new T.Mesh(new T.ConeGeometry(r * 0.4, r * 1.15, 5), fin); f.position.y = r * 0.95; f.rotation.x = -0.25; m.add(f); }
      if (i % 3 === 1) { const gl = new T.Mesh(sphGeo, glow); gl.scale.setScalar(r * 1.25); m.add(gl); }
      root.add(m); segs.push(m);
    }
    const tail = new T.Mesh(new T.ConeGeometry(0.3, 1.6, 6), fin); tail.rotation.x = -Math.PI / 2; segs[N - 1].add(tail); tail.position.z = -0.9;
    const head = new T.Group();
    const skull = new T.Mesh(new T.SphereGeometry(1.0, 14, 10), body); skull.scale.set(1.1, 0.85, 1.25); head.add(skull);
    const snout = new T.Mesh(new T.ConeGeometry(0.55, 1.3, 7), body); snout.rotation.x = Math.PI / 2; snout.position.set(0, -0.12, 1.45); head.add(snout);
    const jaw = new T.Mesh(boxGeo, body); jaw.scale.set(0.8, 0.22, 1.5); jaw.position.set(0, -0.55, 1.0); head.add(jaw);
    for (let i = 0; i < 6; i++) { const t2 = new T.Mesh(new T.ConeGeometry(0.07, 0.3, 4), bone); t2.rotation.x = Math.PI; t2.position.set((i % 2 ? 1 : -1) * 0.3, -0.3, 0.7 + Math.floor(i / 2) * 0.45); head.add(t2); }
    for (const s of [-1, 1]) {
      const h = new T.Mesh(new T.ConeGeometry(0.2, 1.3, 6), horn); h.position.set(s * 0.5, 0.95, -0.15); h.rotation.x = -0.8; h.rotation.z = s * -0.3; head.add(h);
      const e = new T.Mesh(sphGeo, eye); e.scale.setScalar(0.14); e.position.set(s * 0.58, 0.3, 0.75); head.add(e);
      const w = new T.Mesh(new T.CylinderGeometry(0.03, 0.08, 1.5, 5), glow); w.position.set(s * 0.8, -0.1, 1.3); w.rotation.z = s * 0.9; w.rotation.x = 0.5; head.add(w);
      const mane = new T.Mesh(new T.ConeGeometry(0.5, 1.2, 5), fin); mane.position.set(s * 0.95, 0.35, -0.6); mane.rotation.z = s * -1.2; head.add(mane);
    }
    root.add(head);
    const hp = new T.Vector3(), tmp = new T.Vector3(), prev = new T.Vector3();
    root.userData.follow = function (pathFn, t, lag) {
      pathFn(t, hp); tmp.copy(hp); pathFn(t - 0.04, prev);
      head.position.copy(hp); head.lookAt(tmp.x + (hp.x - prev.x), tmp.y + (hp.y - prev.y), tmp.z + (hp.z - prev.z));
      let before = hp.clone();
      for (let i = 0; i < N; i++) {
        pathFn(t - (i + 1) * lag, tmp); segs[i].position.copy(tmp);
        segs[i].lookAt(before); before = tmp.clone();
        segs[i].visible = true;
      }
    };
    root.userData.parts = { head: head, segs: segs };
    return root;
  };

  /* ---------- GOLEM TANAH ---------- */
  V.golemBig = function () {
    const g = new T.Group(), mats = [];
    const rock = std(0xb09a78, 0x000000, V.tex.rock()), dark = std(0x7d6c52, 0x000000, V.tex.rock()), moss = std(0x5f8a3e, 0x000000);
    const crack = mb(0xffa030, 1), eye = mb(0xffd24a, 1);
    mats.push(rock, dark, moss, crack, eye);
    const box = function (w, h, d, m, x, y, z, parent) { const b = new T.Mesh(boxGeo, m); b.scale.set(w, h, d); b.position.set(x, y, z); (parent || g).add(b); return b; };
    const dode = function (r, m, x, y, z, parent) { const b = new T.Mesh(new T.DodecahedronGeometry(r, 0), m); b.position.set(x, y, z); (parent || g).add(b); return b; };
    box(1.9, 1.7, 1.2, rock, 0, 2.7, 0); box(1.3, 0.8, 0.9, dark, 0, 1.65, 0);
    dode(0.62, rock, 0, 2.9, 0.62); dode(0.5, dark, -0.7, 2.2, 0.55); dode(0.5, dark, 0.7, 2.2, 0.55);
    for (let i = 0; i < 3; i++) box(0.07, 1.2, 0.05, crack, -0.5 + i * 0.5, 2.7, 0.62).rotation.z = 0.4 - i * 0.35;
    dode(0.8, rock, -1.25, 3.5, 0); dode(0.8, rock, 1.25, 3.5, 0); dode(0.4, moss, -1.3, 4.0, 0.1); dode(0.4, moss, 1.3, 4.0, 0.1);
    for (let i = 0; i < 3; i++) dode(0.55 + i * 0.1, dark, -0.6 + i * 0.6, 3.4 + i * 0.2, -0.8);
    const head = new T.Group(); head.position.set(0, 4.05, 0.05); g.add(head);
    box(0.95, 0.85, 0.85, rock, 0, 0, 0, head); box(1.0, 0.2, 0.2, dark, 0, 0.22, 0.45, head); box(0.7, 0.25, 0.5, dark, 0, -0.5, 0.15, head);
    box(0.2, 0.12, 0.08, eye, -0.22, 0.05, 0.44, head); box(0.2, 0.12, 0.08, eye, 0.22, 0.05, 0.44, head);
    const mk = function (x, y, w, h) { const p = new T.Group(); p.position.set(x, y, 0); g.add(p); box(w, h, w, rock, 0, -h / 2, 0, p); return p; };
    const armL = mk(-1.45, 3.3, 0.7, 1.7), armR = mk(1.45, 3.3, 0.7, 1.7);
    box(1.0, 1.0, 1.0, dark, 0, -1.9, 0, armL); box(1.0, 1.0, 1.0, dark, 0, -1.9, 0, armR);
    box(0.06, 0.9, 0.05, crack, 0.36, -0.9, 0.2, armL); box(0.06, 0.9, 0.05, crack, -0.36, -0.9, 0.2, armR);
    const legL = mk(-0.6, 1.55, 0.85, 1.55), legR = mk(0.6, 1.55, 0.85, 1.55);
    box(1.1, 0.35, 1.3, dark, 0, -1.55, 0.15, legL); box(1.1, 0.35, 1.3, dark, 0, -1.55, 0.15, legR);
    g.userData.parts = { armL: armL, armR: armR, legL: legL, legR: legR, head: head };
    g.userData.mats = mats;
    return g;
  };
  // Animasi berkumpul: tiap bagian terbang dari posisi acak lalu menyusun tubuh.
  V.beginAssemble = function (g, dur) {
    const items = g.children.map(function (c, i) {
      return { o: c, pos: c.position.clone(), rot: c.rotation.clone(), off: new T.Vector3(rnd(-7, 7), rnd(3, 11), rnd(-7, 7)), spin: new T.Vector3(rnd(-4, 4), rnd(-4, 4), rnd(-4, 4)), idx: i };
    });
    g.userData.assemble = { t: 0, dur: dur, items: items };
  };
  V.stepAssemble = function (g, dt) {
    const a = g.userData.assemble; if (!a) return true;
    a.t += dt;
    const n = a.items.length;
    for (const it of a.items) {
      const k = clamp01((a.t / a.dur) * 1.35 - (it.idx / n) * 0.35), e = k * k * (3 - 2 * k), r = 1 - e;
      it.o.position.set(it.pos.x + it.off.x * r, it.pos.y + it.off.y * r, it.pos.z + it.off.z * r);
      it.o.rotation.set(it.rot.x + it.spin.x * r, it.rot.y + it.spin.y * r, it.rot.z + it.spin.z * r);
    }
    if (a.t >= a.dur) { for (const it of a.items) { it.o.position.copy(it.pos); it.o.rotation.copy(it.rot); } g.userData.assemble = null; return true; }
    return false;
  };

  /* ---------- TORNADO ---------- */
  V.tornado = function (R) {
    const g = new T.Group(), layers = [], debris = [];
    const wt = V.tex.wind();
    for (let i = 0; i < 6; i++) {
      const rb = 0.5 + i * 0.62 * (R / 4), rt = rb + 0.62 * (R / 4), h = 2.4;
      const m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, 18, 1, true), mb(i % 2 ? 0xdafff0 : 0x9df5d0, 0.42, wt));
      m.position.y = i * 2.15 + h / 2; g.add(m); layers.push({ m: m, sp: (i % 2 ? -1 : 1) * (5 + i * 0.8) });
    }
    const leaf = new T.PlaneGeometry(0.42, 0.24);
    for (let i = 0; i < 30; i++) {
      const isLeaf = i % 3 !== 0;
      const m = new T.Mesh(isLeaf ? leaf : new T.IcosahedronGeometry(0.11, 0), isLeaf ? mb(i % 2 ? 0x6cbf4a : 0x9bcf5a, 1) : mb(0xb9a07a, 0.85));
      g.add(m); debris.push({ m: m, a: rnd(0, 6.28), h: rnd(0.4, 12), sp: rnd(2.5, 5), spin: rnd(2, 8) });
    }
    g.userData.tick = function (dt) {
      layers.forEach(function (l) { l.m.rotation.y += l.sp * dt; });
      debris.forEach(function (d) {
        d.a += d.sp * dt; d.h += dt * 0.7; if (d.h > 12.5) d.h = 0.4;
        const r = 0.7 + d.h * R * 0.13;
        d.m.position.set(Math.cos(d.a) * r, d.h, Math.sin(d.a) * r); d.m.rotation.x += d.spin * dt; d.m.rotation.y += d.spin * dt * 0.7;
      });
    };
    return g;
  };

  /* ---------- PERISAI BATU ---------- */
  V.earthShield = function () {
    const g = new T.Group(), slabs = [];
    const rock = std(0x9a8460, 0x120c06, V.tex.rock()), dark = std(0x6e5c40, 0x0a0704, V.tex.rock());
    const mk = function (w, h, d, mat, ang, rad, delay, tilt) {
      const geo = new T.BoxGeometry(w, h, d); geo.translate(0, h / 2, 0);
      const m = new T.Mesh(geo, mat); m.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad); m.rotation.y = -ang + Math.PI / 2; m.rotation.x = tilt || 0;
      g.add(m); slabs.push({ m: m, delay: delay, h: h });
    };
    for (let i = 0; i < 8; i++) mk(1.05, 1.8, 0.45, rock, i * Math.PI / 4, 1.7, i * 0.05, 0.06);
    for (let i = 0; i < 8; i++) mk(0.8, 1.15, 0.38, dark, i * Math.PI / 4 + Math.PI / 8, 2.2, 0.25 + i * 0.04, -0.08);
    const inner = new T.Group(); g.add(inner);
    for (let i = 0; i < 4; i++) { const r = new T.Mesh(new T.DodecahedronGeometry(0.26, 0), rock); const a = i * Math.PI / 2; r.position.set(Math.cos(a) * 1.25, 1.1 + (i % 2) * 0.5, Math.sin(a) * 1.25); inner.add(r); }
    g.userData.slabs = slabs; g.userData.mats = [rock, dark];
    g.userData.pose = function (t, remain, total) {
      const rise = clamp01(t / 0.7), fall = clamp01(remain / 0.7);
      slabs.forEach(function (s) { const k = Math.min(clamp01((t - s.delay) / 0.45), fall); const e = k * k * (3 - 2 * k); s.m.scale.y = Math.max(0.001, e); s.m.visible = e > 0.01; });
      inner.rotation.y += 0.04; inner.position.y = Math.sin(t * 3) * 0.08;
    };
    return g;
  };

  /* ---------- ES ---------- */
  V.iceMat = function () { return std(0xcdf3ff, 0x2a86b0, V.tex.ice(), { roughness: 0.25, metalness: 0.2, transparent: true, opacity: 0.86 }); };
  V.iceSpike = function (h, r, mat) {
    const g = new T.Group(), geo = new T.ConeGeometry(r, h, 5); geo.translate(0, h / 2, 0);
    g.add(new T.Mesh(geo, mat));
    const s2 = new T.Mesh(new T.ConeGeometry(r * 0.6, h * 0.65, 5).translate(0, h * 0.325, 0), mat); s2.position.set(r * 0.9, 0, r * 0.3); s2.rotation.z = -0.35; g.add(s2);
    return g;
  };
  V.iceShell = function (rad, h) {
    const g = new T.Group(), mat = V.iceMat();
    const body = new T.Mesh(new T.IcosahedronGeometry(1, 1), mat); body.scale.set(rad, h * 0.55, rad); body.position.y = h * 0.5; g.add(body);
    for (let i = 0; i < 7; i++) { const a = i * 0.9, sp = V.iceSpike(h * (0.35 + (i % 3) * 0.12), rad * 0.16, mat); sp.position.set(Math.cos(a) * rad * 0.8, 0, Math.sin(a) * rad * 0.8); sp.rotation.z = Math.cos(a) * 0.35; sp.rotation.x = Math.sin(a) * 0.35; g.add(sp); }
    g.userData.mat = mat; return g;
  };

  /* ---------- BOSS ---------- */
  function giant(main, dark, o) {
    o = o || {};
    const g = new T.Group();
    const box = function (w, h, d, m, x, y, z, p) { const b = new T.Mesh(boxGeo, m); b.scale.set(w, h, d); b.position.set(x, y, z); (p || g).add(b); return b; };
    const dode = function (r, m, x, y, z, p) { const b = new T.Mesh(new T.DodecahedronGeometry(r, 0), m); b.position.set(x, y, z); (p || g).add(b); return b; };
    const torso = new T.Group(); g.add(torso);
    box(2.1, 2.1, 1.4, main, 0, 2.7, 0, torso); box(1.5, 0.9, 1.1, dark, 0, 1.6, 0, torso);
    dode(0.8, main, -1.3, 3.5, 0, torso); dode(0.8, main, 1.3, 3.5, 0, torso);
    const head = new T.Group(); head.position.set(0, 4.2, 0.05); g.add(head);
    box(1.0, 0.95, 0.95, main, 0, 0, 0, head); box(1.1, 0.22, 0.2, dark, 0, 0.26, 0.5, head);
    const mk = function (x, y, w, h) { const p = new T.Group(); p.position.set(x, y, 0); g.add(p); box(w, h, w, main, 0, -h / 2, 0, p); return p; };
    const armL = mk(-1.5, 3.35, 0.72, 1.75), armR = mk(1.5, 3.35, 0.72, 1.75);
    box(1.05, 1.05, 1.05, dark, 0, -1.95, 0, armL); box(1.05, 1.05, 1.05, dark, 0, -1.95, 0, armR);
    const legL = mk(-0.62, 1.6, 0.9, 1.6), legR = mk(0.62, 1.6, 0.9, 1.6);
    box(1.15, 0.38, 1.35, dark, 0, -1.6, 0.15, legL); box(1.15, 0.38, 1.35, dark, 0, -1.6, 0.15, legR);
    return { g: g, torso: torso, head: head, armL: armL, armR: armR, legL: legL, legR: legR, box: box, dode: dode };
  }
  V.boss = function (theme) {
    const mats = [], parts = {};
    const L = function (c, e, map, extra) { const m = std(c, e || 0, map, extra); m.userData.be = e || 0; mats.push(m); return m; };
    let root, ex = {};
    const eyes = function (h, color, y, z) { for (const s of [-1, 1]) { const e = new T.Mesh(boxGeo, mb(color, 1)); e.scale.set(0.22, 0.13, 0.08); e.position.set(s * 0.25, y, z); h.add(e); } };
    if (theme === 'water') {
      const g = new T.Group(); root = g;
      const body = L(0x2a9fd0, 0x08304f, V.tex.scales(), { roughness: 0.4, flatShading: false }), fin = L(0x185f8c, 0x06243c), horn = L(0xe8f6ff, 0x203040), glow = mb(0x9beeff, 0.3);
      const segs = [];
      for (let i = 0; i < 14; i++) {
        const r = Math.max(0.5, 1.7 - i * 0.09), m = new T.Mesh(new T.SphereGeometry(r, 12, 9), body);
        m.position.set(0, Math.max(r * 0.8, 3.4 - i * 0.55), -i * 1.2);
        if (i < 12) { const f = new T.Mesh(new T.ConeGeometry(r * 0.4, r * 1.3, 5), fin); f.position.y = r * 0.95; f.rotation.x = -0.2; m.add(f); }
        if (i % 3 === 1) { const gl = new T.Mesh(sphGeo, glow); gl.scale.setScalar(r * 1.25); m.add(gl); }
        g.add(m); segs.push({ m: m, y0: m.position.y, x0: 0 });
      }
      const tail = new T.Mesh(new T.ConeGeometry(0.6, 3, 6), fin); tail.rotation.x = -Math.PI / 2; tail.position.set(0, 0.6, -16.6); g.add(tail); parts.tail = tail;
      const head = new T.Group(); head.position.set(0, 4.3, 1.3);
      const skull = new T.Mesh(new T.SphereGeometry(1.7, 14, 10), body); skull.scale.set(1.1, 0.85, 1.3); head.add(skull);
      const snout = new T.Mesh(new T.ConeGeometry(0.95, 2.4, 7), body); snout.rotation.x = Math.PI / 2; snout.position.set(0, -0.2, 2.6); head.add(snout);
      const jaw = new T.Mesh(boxGeo, body); jaw.scale.set(1.4, 0.35, 2.5); jaw.position.set(0, -0.95, 1.9); head.add(jaw); parts.jaw = jaw;
      for (const s of [-1, 1]) {
        const h = new T.Mesh(new T.ConeGeometry(0.34, 2.3, 6), horn); h.position.set(s * 0.9, 1.6, -0.3); h.rotation.x = -0.8; h.rotation.z = s * -0.3; head.add(h);
        const e = new T.Mesh(sphGeo, mb(0xffe45a, 1)); e.scale.setScalar(0.25); e.position.set(s * 1.0, 0.5, 1.3); head.add(e);
        const mane = new T.Mesh(new T.ConeGeometry(0.9, 2.2, 5), fin); mane.position.set(s * 1.6, 0.6, -1.0); mane.rotation.z = s * -1.2; head.add(mane);
      }
      g.add(head); parts.head = head; parts.segs = segs; parts.serpent = true;
    } else {
      let G;
      if (theme === 'nature') {
        const bark = L(0x7a5a38, 0x0c0804, V.tex.bark()), moss = L(0x4f7d35, 0x06100a);
        G = giant(bark, moss); const leaf = L(0x3f9a45, 0x06200a), root2 = L(0x5a3d22, 0x0a0603);
        for (let i = 0; i < 7; i++) { const a = i * 0.9; const l = new T.Mesh(new T.IcosahedronGeometry(0.42, 0), leaf); l.position.set(Math.cos(a) * 0.6, 0.62 + (i % 2) * 0.15, Math.sin(a) * 0.55); G.head.add(l); }
        for (const s of [-1, 1]) G.dode(0.55, leaf, s * 1.35, 4.15, 0.1, G.torso);
        const roots = [];
        for (let i = 0; i < 6; i++) { const r = new T.Group(); r.position.set((i - 2.5) * 0.4, 2.0, -0.8); const c1 = new T.Mesh(new T.CylinderGeometry(0.1, 0.22, 2.2, 6), root2); c1.position.y = -1.1; r.add(c1); const c2 = new T.Mesh(new T.CylinderGeometry(0.05, 0.1, 1.5, 5), root2); c2.position.set(0.5, -2.3, -0.3); c2.rotation.z = 0.7; r.add(c2); r.rotation.x = -0.7 - (i % 3) * 0.15; r.rotation.z = (i - 2.5) * 0.18; G.g.add(r); roots.push({ g: r, rx: r.rotation.x, rz: r.rotation.z }); }
        const core = new T.Mesh(sphGeo, mb(0x8fff5a, 0.9)); core.scale.setScalar(0.28); core.position.set(0, 2.8, 0.72); G.g.add(core); parts.core = core; parts.roots = roots;
        eyes(G.head, 0xb6ff7a, 0.05, 0.5);
      } else if (theme === 'forest') {
        const wood = L(0x3d2b1a, 0x050302, V.tex.bark()), green = L(0x2a5a30, 0x04120a);
        G = giant(wood, green); const leaf = L(0x2f7a3a, 0x05200c), vine = L(0x2c5a25, 0x040c04);
        for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const b = new T.Mesh(new T.CylinderGeometry(0.05, 0.12, 1.2 + i * 0.4, 5), wood); b.position.set(s * (0.45 + i * 0.28), 0.7 + i * 0.35, -0.1); b.rotation.z = s * -(0.4 + i * 0.35); G.head.add(b); }
        for (let i = 0; i < 9; i++) { const l = new T.Mesh(new T.IcosahedronGeometry(0.5 + (i % 3) * 0.12, 0), leaf); const a = i * 0.7; l.position.set(Math.cos(a) * 1.3, 3.2 + (i % 4) * 0.35, Math.sin(a) * 1.0 - 0.2); G.g.add(l); }
        for (const arm of [G.armL, G.armR]) for (let i = 0; i < 3; i++) { const v = new T.Mesh(new T.CylinderGeometry(0.04, 0.06, 1.6, 4), vine); v.position.set((i - 1) * 0.28, -1.6, 0.35); arm.add(v); }
        const roots = [];
        for (let i = 0; i < 8; i++) { const a = i * 0.785, r = new T.Group(); r.position.set(Math.cos(a) * 1.4, 0, Math.sin(a) * 1.4); const c = new T.Mesh(new T.ConeGeometry(0.28, 1.8, 5), wood); c.position.y = 0.4; r.add(c); r.rotation.z = Math.cos(a) * 0.5; r.rotation.x = Math.sin(a) * 0.5; G.g.add(r); roots.push({ g: r, rx: r.rotation.x, rz: r.rotation.z }); }
        parts.roots = roots; eyes(G.head, 0xffe07a, 0.05, 0.5);
      } else if (theme === 'ice') {
        const ice = L(0xa8dcf0, 0x1a4a66, V.tex.ice(), { roughness: 0.3, metalness: 0.2 }), dk = L(0x5a92b8, 0x0a2236, V.tex.ice());
        G = giant(ice, dk); const cr = L(0xd8f6ff, 0x3a9cc8, V.tex.ice(), { roughness: 0.2 });
        const crystals = [];
        for (let i = 0; i < 8; i++) { const sp = V.iceSpike(1.6 + (i % 3) * 0.8, 0.28, cr); sp.position.set((i - 3.5) * 0.42, 3.3, -0.75); sp.rotation.x = -0.5 - (i % 2) * 0.2; sp.rotation.z = (i - 3.5) * 0.1; G.g.add(sp); crystals.push(sp); }
        for (const s of [-1, 1]) { const sp = V.iceSpike(2.1, 0.42, cr); sp.position.set(s * 1.4, 3.8, 0); sp.rotation.z = s * -0.45; G.g.add(sp); }
        const frost = new T.Mesh(sphGeo, mb(0xbdeeff, 0.12)); frost.scale.set(2.8, 3.4, 2.4); frost.position.y = 2.7; G.g.add(frost); parts.frost = frost; parts.crystals = crystals;
        eyes(G.head, 0x9ff2ff, 0.05, 0.5);
      } else if (theme === 'fire') {
        const magma = L(0x3a2b24, 0xff6a1a, V.tex.rock(), { emissiveMap: V.tex.crackGlow(), emissiveIntensity: 1.1 }), dk = L(0x241a16, 0x8a2a08, V.tex.rock(), { emissiveMap: V.tex.crackGlow(), emissiveIntensity: 0.9 });
        G = giant(magma, dk); const hornM = L(0x1a1210, 0x000000);
        for (const s of [-1, 1]) { const h = new T.Mesh(new T.ConeGeometry(0.22, 1.5, 6), hornM); h.position.set(s * 0.45, 0.85, -0.05); h.rotation.z = s * -0.5; G.head.add(h); const sp = new T.Mesh(new T.ConeGeometry(0.4, 1.3, 5), magma); sp.position.set(s * 1.35, 4.1, 0); sp.rotation.z = s * -0.35; G.g.add(sp); }
        const flames = [];
        for (let i = 0; i < 5; i++) { const f = new T.Mesh(new T.ConeGeometry(0.3, 1.1, 6), mb(i % 2 ? 0xff8a20 : 0xff5a10, 0.8)); f.position.set((i - 2) * 0.3, 0.75, -0.3); G.head.add(f); flames.push(f); }
        const core = new T.Mesh(sphGeo, mb(0xffb040, 0.95)); core.scale.setScalar(0.3); core.position.set(0, 2.8, 0.74); G.g.add(core); parts.core = core; parts.flames = flames;
        eyes(G.head, 0xffe45a, 0.05, 0.52);
      } else { // storm
        const gold = L(0xd9b84a, 0x2a1e04, V.tex.metal(), { metalness: 0.55, roughness: 0.4 }), steel = L(0x3a4260, 0x080a14, null, { metalness: 0.45 });
        G = giant(gold, steel); const rings = [];
        for (let i = 0; i < 2; i++) { const r = new T.Mesh(new T.TorusGeometry(1.9 + i * 0.55, 0.07, 6, 28), mb(0xfff27a, 0.8)); r.position.y = 2.6 + i * 0.7; r.rotation.x = Math.PI / 2 + (i ? 0.4 : -0.3); G.g.add(r); rings.push(r); }
        for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const w = new T.Mesh(new T.ConeGeometry(0.28, 3.2 - i, 4), mb(0xfff7a8, 0.75)); w.scale.z = 0.25; w.position.set(s * (1.2 + i * 0.5), 3.6 - i * 0.7, -0.9); w.rotation.z = s * (-1.0 - i * 0.3); G.g.add(w); }
        const core = new T.Mesh(sphGeo, mb(0xfffbd0, 0.95)); core.scale.setScalar(0.34); core.position.set(0, 2.8, 0.76); G.g.add(core); parts.core = core; parts.rings = rings;
        eyes(G.head, 0xffffff, 0.05, 0.52); parts.hover = true;
      }
      root = G.g; parts.armL = G.armL; parts.armR = G.armR; parts.legL = G.legL; parts.legR = G.legR; parts.head = G.head; parts.torso = G.torso;
    }
    root.userData.theme = theme;
    return { group: root, mats: mats, parts: parts, theme: theme };
  };
  // Animasi khas tiap boss (di luar ayunan tangan/kaki yang diurus rpg.js).
  V.bossTick = function (m, dt, time, windup) {
    const p = m.parts, th = m.def.theme; if (!p) return;
    if (p.serpent) {
      p.segs.forEach(function (s, i) { s.m.position.x = Math.sin(time * 2.2 - i * 0.6) * 0.55 * (i / 14 + 0.2); s.m.position.y = s.y0 + Math.sin(time * 1.6 - i * 0.5) * 0.12; });
      p.head.rotation.x = windup ? -0.55 : Math.sin(time * 1.4) * 0.05; p.head.position.y = 4.3 + Math.sin(time * 1.6) * 0.12;
      if (p.jaw) p.jaw.rotation.x = windup ? 0.45 : 0.05 + Math.sin(time * 2) * 0.03;
      if (p.tail) p.tail.rotation.z = Math.sin(time * 2.2 - 14 * 0.6) * 0.5;
      return;
    }
    if (p.torso) { p.torso.scale.y = 1 + 0.02 * Math.sin(time * 2); p.head.rotation.x = windup ? -0.35 : 0.04 * Math.sin(time * 1.5); }
    if (p.roots) p.roots.forEach(function (r, i) { r.g.rotation.z = r.rz + Math.sin(time * 1.6 + i) * 0.12; r.g.rotation.x = r.rx + Math.cos(time * 1.3 + i) * 0.06; });
    if (p.flames) p.flames.forEach(function (f, i) { const s = 1 + 0.25 * Math.sin(time * 14 + i * 1.7); f.scale.set(s, 1 + 0.3 * Math.sin(time * 11 + i), s); });
    if (p.rings) p.rings.forEach(function (r, i) { r.rotation.z += dt * (i ? -3.2 : 4.1); });
    if (p.frost) p.frost.rotation.y += dt * 0.6;
    if (p.core) { const s = 0.3 + 0.07 * Math.sin(time * 5); p.core.scale.setScalar(windup ? s * 1.9 : s); }
    if (p.hover) { const y = 0.7 + Math.sin(time * 2) * 0.22; m.group.children.forEach(function (c) { c.position.y += 0; }); m.hoverY = y; }
  };

  V.seg = seg; V.boxGeo = boxGeo; V.sphGeo = sphGeo; V.rnd = rnd;
  J.Visuals = V;
})();
