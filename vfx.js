/* ==========================================================
   JKM: ELEMENTAL WORLD - V0.9.0  |  vfx.js
   Pustaka efek visual bersama (dimuat setelah game.js, sebelum rpg.js):

     - Tekstur prosedural (api, batu, magma, air, es, kayu, sisik, angin, retakan, telegraph)
     - Partikel sprite berpool (batas tetap, tidak ada kebocoran memori)
     - Pecahan batu berpool (debris)
     - Decal tanah yang mengikuti kontur terrain (retakan, telegraph, cincin gelombang)
     - Petir bercabang dan melengkung (ribbon, satu draw call per sambaran)
     - Efek mesh sementara yang otomatis dibersihkan (VFX.add)
     - Kilatan layar (dibatasi, tidak membuat layar terlalu putih)

   Semua tekstur dibuat malas (saat pertama dipakai) agar loading awal ringan.
   ========================================================== */
'use strict';
(function () {
  const J = window.JKM;
  if (!J || typeof THREE === 'undefined') return;
  const T = THREE, Game = J.Game;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = J.util.clamp;
  const TAU = Math.PI * 2;

  /* ------------------------------------------------------
     Noise tileable (agar tekstur berulang tanpa sambungan terlihat)
     ------------------------------------------------------ */
  function hash(x, y, gx, gy, s) {
    x = ((x % gx) + gx) % gx; y = ((y % gy) + gy) % gy;
    let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s | 0, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }
  function vnoise(u, v, gx, gy, s) {
    const x = u * gx, y = v * gy, ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy, gx, gy, s), b = hash(ix + 1, iy, gx, gy, s), c = hash(ix, iy + 1, gx, gy, s), d = hash(ix + 1, iy + 1, gx, gy, s);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  }
  function fbm(u, v, gx, gy, oct, s) {
    let t = 0, amp = 0.5, tot = 0;
    for (let i = 0; i < oct; i++) { t += vnoise(u, v, gx << i, gy << i, s + i * 17) * amp; tot += amp; amp *= 0.5; }
    return t / tot;
  }

  /* ------------------------------------------------------
     Pembuat tekstur
     ------------------------------------------------------ */
  const texCache = {};
  function finish(canvas, repeat) {
    const t = new T.CanvasTexture(canvas);
    if (T.sRGBEncoding !== undefined) t.encoding = T.sRGBEncoding;
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; }
    t.anisotropy = 1;
    t.needsUpdate = true;
    return t;
  }
  function newCanvas(size) { const c = document.createElement('canvas'); c.width = c.height = size; return c; }
  function pixelTex(size, fn, repeat) {
    const c = newCanvas(size), ctx = c.getContext('2d'), img = ctx.createImageData(size, size), d = img.data;
    const out = [0, 0, 0, 255];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      out[0] = out[1] = out[2] = 0; out[3] = 255;
      fn(x / size, y / size, out);
      const o = (y * size + x) * 4;
      d[o] = out[0]; d[o + 1] = out[1]; d[o + 2] = out[2]; d[o + 3] = out[3];
    }
    ctx.putImageData(img, 0, 0);
    return finish(c, repeat);
  }
  function radial(size, stops) {
    const c = newCanvas(size), ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
    return finish(c);
  }
  const mixc = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  const TEX = {
    glow: () => radial(64, [[0, 'rgba(255,255,255,1)'], [0.28, 'rgba(255,255,255,.65)'], [1, 'rgba(255,255,255,0)']]),
    ember: () => radial(32, [[0, 'rgba(255,255,255,1)'], [0.45, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]),
    smoke: () => pixelTex(64, (u, v, o) => {
      const dx = u - 0.5, dy = v - 0.5, r = Math.sqrt(dx * dx + dy * dy) * 2;
      const n = fbm(u, v, 3, 3, 3, 11);
      o[0] = o[1] = o[2] = 255; o[3] = Math.round(255 * clamp((1 - r * r) * (0.35 + n * 0.9), 0, 1) * 0.85);
    }),
    spark: () => { const c = newCanvas(64), x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 28);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(32, 2); x.lineTo(32, 62); x.moveTo(2, 32); x.lineTo(62, 32); x.stroke(); return finish(c); },
    bubble: () => { const c = newCanvas(64), x = c.getContext('2d');
      const g = x.createRadialGradient(32, 32, 14, 32, 32, 30); g.addColorStop(0, 'rgba(180,235,255,.06)'); g.addColorStop(1, 'rgba(200,245,255,.5)');
      x.fillStyle = g; x.beginPath(); x.arc(32, 32, 29, 0, TAU); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 2.5; x.beginPath(); x.arc(32, 32, 28, 0, TAU); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 3; x.beginPath(); x.arc(32, 32, 19, Math.PI * 1.15, Math.PI * 1.6); x.stroke(); return finish(c); },
    drop: () => { const c = newCanvas(32), x = c.getContext('2d'); const g = x.createRadialGradient(16, 18, 1, 16, 18, 13);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(210,240,255,.85)'); g.addColorStop(1, 'rgba(160,215,255,0)');
      x.fillStyle = g; x.beginPath(); x.moveTo(16, 2); x.quadraticCurveTo(28, 18, 16, 29); x.quadraticCurveTo(4, 18, 16, 2); x.fill(); return finish(c); },
    leaf: () => { const c = newCanvas(32), x = c.getContext('2d');
      x.fillStyle = '#4fa83e'; x.beginPath(); x.moveTo(4, 16); x.quadraticCurveTo(16, 2, 28, 16); x.quadraticCurveTo(16, 30, 4, 16); x.fill();
      x.strokeStyle = '#2d6b25'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(4, 16); x.lineTo(28, 16); x.stroke(); return finish(c); },
    shard: () => { const c = newCanvas(32), x = c.getContext('2d');
      const g = x.createLinearGradient(0, 0, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(170,225,255,.85)');
      x.fillStyle = g; x.beginPath(); x.moveTo(16, 1); x.lineTo(27, 24); x.lineTo(16, 31); x.lineTo(5, 22); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 1; x.stroke(); return finish(c); },
    flame: () => pixelTex(64, (u, v, o) => {
      const dx = (u - 0.5) / 0.34, dy = (v - 0.58) / 0.5, n = fbm(u, v, 4, 4, 3, 5);
      const d = Math.sqrt(dx * dx + dy * dy * (v < 0.58 ? 0.55 : 1)) + (n - 0.5) * 0.5;
      const a = clamp(1 - d, 0, 1), heat = clamp(a * 1.3 - (1 - v) * 0.2, 0, 1);
      o[0] = 255; o[1] = Math.round(mixc(80, 245, heat)); o[2] = Math.round(mixc(10, 150, heat * heat)); o[3] = Math.round(255 * Math.pow(a, 0.8));
    }),
    streak: () => { const c = newCanvas(64), x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 64, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 26, 64, 12); return finish(c); },
    scorch: () => radial(64, [[0, 'rgba(10,8,6,.85)'], [0.5, 'rgba(20,14,10,.5)'], [1, 'rgba(20,14,10,0)']]),
    cloud: () => pixelTex(128, (u, v, o) => {
      const dx = u - 0.5, dy = v - 0.5, r = Math.sqrt(dx * dx + dy * dy) * 2, n = fbm(u, v, 3, 3, 4, 23);
      const a = clamp((1 - r) * 1.5, 0, 1) * (0.25 + n * 1.1);
      const sh = 70 + n * 60; o[0] = sh; o[1] = sh + 4; o[2] = sh + 18; o[3] = Math.round(255 * clamp(a, 0, 1));
    }),
    fire: () => pixelTex(128, (u, v, o) => {
      const n = fbm(u, v, 4, 4, 4, 3), n2 = fbm(u + 0.3, v, 8, 8, 3, 9);
      const h = clamp(n * 0.7 + n2 * 0.5, 0, 1), a = ss(0.28, 0.75, h);
      o[0] = 255; o[1] = Math.round(mixc(60, 235, h)); o[2] = Math.round(mixc(5, 120, h * h)); o[3] = Math.round(255 * a);
    }, true),
    water: () => pixelTex(128, (u, v, o) => {
      const n = fbm(u, v, 4, 4, 3, 31), r = Math.abs(fbm(u * 1, v * 1, 6, 6, 2, 41) - 0.5) * 2;
      const line = 1 - ss(0.0, 0.16, r);
      o[0] = Math.round(mixc(30, 190, line)); o[1] = Math.round(mixc(120 + n * 50, 245, line)); o[2] = Math.round(mixc(200, 255, line));
      o[3] = Math.round(mixc(150 + n * 60, 245, line));
    }, true),
    ice: () => pixelTex(128, (u, v, o) => {
      const n = fbm(u, v, 3, 3, 3, 51), r = Math.abs(fbm(u, v, 5, 5, 3, 61) - 0.5) * 2, line = 1 - ss(0.0, 0.1, r);
      o[0] = Math.round(mixc(150 + n * 40, 255, line)); o[1] = Math.round(mixc(205 + n * 30, 255, line)); o[2] = 255; o[3] = 235;
    }, true),
    wind: () => pixelTex(128, (u, v, o) => {
      const n = fbm(u, v, 2, 14, 3, 71), a = ss(0.5, 0.78, n) * (0.55 + 0.45 * Math.sin(v * TAU * 3));
      o[0] = o[1] = 255; o[2] = 255; o[3] = Math.round(255 * clamp(a, 0, 1));
    }, true),
    bark: () => pixelTex(128, (u, v, o) => {
      const n = fbm(u, v, 5, 1, 4, 81), n2 = fbm(u, v, 12, 3, 2, 91), moss = ss(0.58, 0.72, fbm(u, v, 3, 3, 3, 101));
      const groove = ss(0.38, 0.2, n2) * 0.45;
      let r = 105 + n * 70 - groove * 90, g = 70 + n * 45 - groove * 60, b = 42 + n * 25 - groove * 35;
      r = mixc(r, 62, moss); g = mixc(g, 120, moss); b = mixc(b, 46, moss);
      o[0] = r; o[1] = g; o[2] = b;
    }, true),
    scale: () => pixelTex(128, (u, v, o) => {
      const rows = 8, rv = v * rows, row = Math.floor(rv), cu = u * rows + (row % 2) * 0.5;
      const fx = cu - Math.floor(cu) - 0.5, fy = rv - row - 0.5, d = Math.sqrt(fx * fx + (fy * 1.1) * (fy * 1.1));
      const edge = ss(0.34, 0.52, d), hi = ss(0.35, 0.0, d + fy * 0.3);
      o[0] = mixc(20 + hi * 70, 8, edge); o[1] = mixc(120 + hi * 90, 45, edge); o[2] = mixc(150 + hi * 80, 70, edge);
    }, true),
    crack: () => { const c = newCanvas(256), x = c.getContext('2d');
      const g = x.createRadialGradient(128, 128, 5, 128, 128, 126); g.addColorStop(0, 'rgba(60,40,22,.55)'); g.addColorStop(1, 'rgba(60,40,22,0)');
      x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.lineCap = 'round';
      const ray = function (a, len, w, depth) {
        let px = 128, py = 128, ang = a;
        for (let i = 0; i < 9; i++) { const l = len / 9; ang += rand(-0.38, 0.38); const nx = px + Math.cos(ang) * l, ny = py + Math.sin(ang) * l;
          x.strokeStyle = 'rgba(22,13,6,.96)'; x.lineWidth = Math.max(1, w * (1 - i / 11)); x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke();
          x.strokeStyle = 'rgba(255,150,50,.35)'; x.lineWidth = Math.max(0.6, w * 0.3 * (1 - i / 11)); x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke();
          if (depth > 0 && i > 1 && Math.random() < 0.4) ray(ang + (Math.random() < 0.5 ? 1 : -1) * rand(0.5, 1.0), len * 0.45, w * 0.5, depth - 1);
          px = nx; py = ny; }
      };
      for (let i = 0; i < 9; i++) ray(i / 9 * TAU + rand(-0.2, 0.2), rand(95, 124), 6.5, 1);
      return finish(c); },
    frost: () => { const c = newCanvas(256), x = c.getContext('2d');
      const g = x.createRadialGradient(128, 128, 5, 128, 128, 126); g.addColorStop(0, 'rgba(210,245,255,.6)'); g.addColorStop(0.7, 'rgba(160,220,255,.25)'); g.addColorStop(1, 'rgba(160,220,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.lineCap = 'round';
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, L = i % 2 ? 80 : 118; x.strokeStyle = 'rgba(235,250,255,.85)'; x.lineWidth = i % 2 ? 2 : 3;
        x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(a) * L, 128 + Math.sin(a) * L); x.stroke();
        for (let k = 1; k < 4; k++) { const px = 128 + Math.cos(a) * L * k / 4, py = 128 + Math.sin(a) * L * k / 4;
          x.lineWidth = 1.4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a + 0.8) * 16, py + Math.sin(a + 0.8) * 16);
          x.moveTo(px, py); x.lineTo(px + Math.cos(a - 0.8) * 16, py + Math.sin(a - 0.8) * 16); x.stroke(); } }
      return finish(c); },
    ringwave: () => radial(128, [[0, 'rgba(255,255,255,0)'], [0.62, 'rgba(255,255,255,0)'], [0.84, 'rgba(255,255,255,.85)'], [0.93, 'rgba(255,255,255,.3)'], [1, 'rgba(255,255,255,0)']]),
    tgCircle: () => { const c = newCanvas(128), x = c.getContext('2d');
      x.fillStyle = 'rgba(255,60,40,.20)'; x.beginPath(); x.arc(64, 64, 60, 0, TAU); x.fill();
      x.strokeStyle = 'rgba(255,200,170,.95)'; x.lineWidth = 4; x.beginPath(); x.arc(64, 64, 58, 0, TAU); x.stroke();
      x.lineWidth = 2; x.beginPath(); x.arc(64, 64, 40, 0, TAU); x.stroke(); return finish(c); },
    tgFill: () => radial(128, [[0, 'rgba(255,90,60,.55)'], [0.9, 'rgba(255,60,40,.38)'], [1, 'rgba(255,60,40,0)']]),
    tgRect: () => { const c = newCanvas(64), x = c.getContext('2d');
      x.fillStyle = 'rgba(255,60,40,.22)'; x.fillRect(2, 0, 60, 64);
      x.strokeStyle = 'rgba(255,200,170,.95)'; x.lineWidth = 3; x.strokeRect(3, -2, 58, 70);
      x.strokeStyle = 'rgba(255,160,130,.6)'; x.lineWidth = 2;
      for (let i = 0; i < 4; i++) { const y = 56 - i * 16; x.beginPath(); x.moveTo(10, y + 6); x.lineTo(32, y - 6); x.lineTo(54, y + 6); x.stroke(); } return finish(c); },
    tgCone: () => { const c = newCanvas(128), x = c.getContext('2d');
      x.fillStyle = 'rgba(255,60,40,.22)'; x.beginPath(); x.moveTo(64, 128); x.lineTo(2, 0); x.lineTo(126, 0); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(255,200,170,.95)'; x.lineWidth = 3; x.stroke(); return finish(c); }
  };

  /* Tekstur bertema yang dicache dengan kunci warna. */
  function rockTex(hex) {
    const key = 'rock' + hex; if (texCache[key]) return texCache[key];
    const R = (hex >> 16) & 255, G = (hex >> 8) & 255, B = hex & 255;
    return (texCache[key] = pixelTex(128, (u, v, o) => {
      const n = fbm(u, v, 4, 4, 4, 7), r = Math.abs(fbm(u, v, 5, 5, 3, 19) - 0.5) * 2, crack = 1 - ss(0.0, 0.07, r), s = 0.55 + n * 0.8;
      o[0] = R * s * (1 - crack * 0.6); o[1] = G * s * (1 - crack * 0.6); o[2] = B * s * (1 - crack * 0.6);
    }, true));
  }
  function magmaTex(glowOnly) {
    const key = 'magma' + (glowOnly ? 'G' : 'B'); if (texCache[key]) return texCache[key];
    return (texCache[key] = pixelTex(128, (u, v, o) => {
      const n = fbm(u, v, 4, 4, 4, 13), r = Math.abs(fbm(u, v, 4, 4, 3, 29) - 0.5) * 2, c = 1 - ss(0.0, 0.1, r);
      if (glowOnly) { o[0] = 255 * c; o[1] = (90 + 110 * c) * c; o[2] = 20 * c; }
      else { const s = 0.35 + n * 0.55; o[0] = mixc(58 * s + 16, 255, c); o[1] = mixc(44 * s + 10, 140, c); o[2] = mixc(42 * s + 8, 30, c); }
    }, true));
  }
  function plateTex(hex, line) {
    const key = 'plate' + hex + line; if (texCache[key]) return texCache[key];
    const R = (hex >> 16) & 255, G = (hex >> 8) & 255, B = hex & 255, L = line || 0xffd36b, LR = (L >> 16) & 255, LG = (L >> 8) & 255, LB = L & 255;
    return (texCache[key] = pixelTex(128, (u, v, o) => {
      const n = fbm(u, v, 4, 4, 3, 37), s = 0.7 + n * 0.5;
      const gx = Math.abs(((u * 4) % 1) - 0.5), gy = Math.abs(((v * 4) % 1) - 0.5), edge = ss(0.46, 0.5, Math.max(gx, gy));
      const trace = (ss(0.02, 0.0, Math.abs(((u * 8 + v * 3) % 1) - 0.5) - 0.47)) * 0.9;
      o[0] = mixc(R * s, LR, Math.max(edge * 0.5, trace)); o[1] = mixc(G * s, LG, Math.max(edge * 0.5, trace)); o[2] = mixc(B * s, LB, Math.max(edge * 0.5, trace));
    }, true));
  }

  /* ------------------------------------------------------
     Geometri bersama (tidak pernah di-dispose)
     ------------------------------------------------------ */
  const G = {
    sphere: new T.SphereGeometry(1, 12, 9), ico: new T.IcosahedronGeometry(1, 1), icoLow: new T.IcosahedronGeometry(1, 0),
    box: new T.BoxGeometry(1, 1, 1), cone4: new T.ConeGeometry(1, 1, 4), cone6: new T.ConeGeometry(1, 1, 6), cone8: new T.ConeGeometry(1, 1, 8),
    cyl: new T.CylinderGeometry(1, 1, 1, 8, 1), cylOpen: new T.CylinderGeometry(1, 1, 1, 18, 1, true),
    octa: new T.OctahedronGeometry(1, 0), dodeca: new T.DodecahedronGeometry(1, 0), plane: new T.PlaneGeometry(1, 1), torus: new T.TorusGeometry(1, 0.12, 6, 24)
  };
  Object.keys(G).forEach(k => { G[k].userData.shared = true; });

  /* ------------------------------------------------------
     VFX utama
     ------------------------------------------------------ */
  const VFX = {
    G: G, TEX: TEX, rockTex: rockTex, magmaTex: magmaTex, plateTex: plateTex, fbm: fbm,
    fxList: [], particles: [], free: [], debris: [], freeDebris: [], root: null, flashEl: null, flashA: 0, flashT: 0, ready: false,

    tex: function (name) { return texCache[name] || (texCache[name] = TEX[name]()); },

    q: function () { return J.Quality && J.Quality.cur ? J.Quality.cur().particles : 1; },
    sfx: function (name, v) { const A = J.rpg && J.rpg.Audio; if (A && A.sfx) A.sfx(name, v); },
    shake: function (amp, dur) { if (J.CameraRig) J.CameraRig.shake(amp, dur); },

    /* material mesh transparan siap pakai */
    mat: function (color, opacity, texName, additive, extra) {
      const m = new T.MeshBasicMaterial({ color: color, transparent: true, opacity: opacity == null ? 1 : opacity, depthWrite: false, side: T.DoubleSide });
      if (texName) m.map = typeof texName === 'string' ? this.tex(texName) : texName;
      if (additive) m.blending = T.AdditiveBlending;
      if (extra) Object.assign(m, extra);
      return m;
    },
    lit: function (color, map, extra) {
      return new T.MeshStandardMaterial(Object.assign({ color: color, map: map || null, roughness: 0.85, metalness: 0.05 }, extra || {}));
    },

    init: function (game) {
      this.root = new T.Group(); this.root.name = 'VFXParticles';
      game.scene.add(this.root);
      const max = 170, map = this.tex('glow');
      for (let i = 0; i < max; i++) {
        const spr = new T.Sprite(new T.SpriteMaterial({ map: map, transparent: true, depthWrite: false, opacity: 0 }));
        spr.visible = false; spr.frustumCulled = false;
        this.root.add(spr);
        this.free.push({ spr: spr, on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 1, t: 0, s0: 1, s1: 1, a0: 1, g: 0, drag: 0, spin: 0, c0: 0, c1: -1 });
      }
      // pecahan batu (mesh kecil) untuk gempa/ledakan
      const rmat = new T.MeshLambertMaterial({ color: 0x8a7a68, flatShading: true });
      rmat.userData.shared = true; this.debrisMat = rmat;
      for (let i = 0; i < 36; i++) {
        const m = new T.Mesh(G.dodeca, rmat); m.visible = false; m.frustumCulled = false;
        this.root.add(m); this.freeDebris.push({ m: m, vx: 0, vy: 0, vz: 0, life: 0, t: 0, spin: 0, s: 1, bounce: 0 });
      }
      // kilatan layar (dibatasi supaya layar tidak terlalu putih)
      const f = document.createElement('div');
      f.id = 'screenFlash';
      f.style.cssText = 'position:fixed;inset:0;z-index:22;pointer-events:none;opacity:0;background:#fff;mix-blend-mode:screen';
      document.body.appendChild(f); this.flashEl = f;
      this.ready = true;
    },

    flash: function (color, amount, dur) {
      if (!this.flashEl) return;
      amount = Math.min(0.32, amount || 0.2);
      if (amount < this.flashA * (this.flashT > 0 ? this.flashT / (this.flashDur || 1) : 0)) return;
      this.flashEl.style.background = color || '#fff';
      this.flashA = amount; this.flashDur = Math.max(0.05, dur || 0.2); this.flashT = this.flashDur;
    },

    /* ---------- partikel sprite berpool ---------- */
    emit: function (o) {
      const p = this.free.pop(); if (!p) return false;
      p.on = true; p.t = 0; p.life = o.life || 0.6;
      p.x = o.x; p.y = o.y; p.z = o.z; p.vx = o.vx || 0; p.vy = o.vy || 0; p.vz = o.vz || 0;
      p.s0 = o.s0 == null ? 0.5 : o.s0; p.s1 = o.s1 == null ? p.s0 : o.s1; p.a0 = o.a0 == null ? 1 : o.a0;
      p.g = o.g || 0; p.drag = o.drag || 0; p.spin = o.spin || 0; p.c0 = o.c0 == null ? 0xffffff : o.c0; p.c1 = o.c1 == null ? -1 : o.c1;
      p.pop = o.pop || 0;
      const m = p.spr.material;
      m.map = this.tex(o.tex || 'glow'); m.color.setHex(p.c0);
      m.blending = o.add === false ? T.NormalBlending : T.AdditiveBlending;
      m.opacity = 0; m.rotation = o.rot || 0;
      p.spr.position.set(p.x, p.y, p.z); p.spr.scale.setScalar(p.s0); p.spr.visible = true;
      this.particles.push(p);
      return true;
    },
    /* n partikel, jumlah disesuaikan dengan pengaturan grafis */
    emitN: function (n, fn) {
      n = Math.max(1, Math.round(n * this.q()));
      for (let i = 0; i < n; i++) fn(i, n);
    },
    /* semburan radial praktis */
    burst: function (x, y, z, o) {
      const n = o.n || 10, sp = o.speed || 5;
      this.emitN(n, (i) => {
        const a = Math.random() * TAU, e = rand(o.elevMin == null ? 0.1 : o.elevMin, o.elevMax == null ? 1.0 : o.elevMax), s = sp * rand(0.5, 1.1);
        this.emit({ x: x + rand(-0.2, 0.2), y: y, z: z + rand(-0.2, 0.2), vx: Math.cos(a) * s, vy: e * s, vz: Math.sin(a) * s,
          life: (o.life || 0.7) * rand(0.7, 1.2), s0: o.s0 || 0.5, s1: o.s1 == null ? 0.05 : o.s1, c0: o.c0, c1: o.c1, tex: o.tex || 'glow',
          g: o.g == null ? 8 : o.g, drag: o.drag == null ? 0.6 : o.drag, add: o.add, a0: o.a0, spin: o.spin });
      });
    },

    /* ---------- pecahan batu ---------- */
    debrisBurst: function (x, y, z, n, speed, color, size) {
      n = Math.max(2, Math.round(n * this.q()));
      this.debrisMat.color.setHex(color == null ? 0x8a7a68 : color);
      for (let i = 0; i < n; i++) {
        const d = this.freeDebris.pop(); if (!d) break;
        const a = Math.random() * TAU, s = speed * rand(0.4, 1);
        d.vx = Math.cos(a) * s; d.vz = Math.sin(a) * s; d.vy = rand(0.55, 1.2) * speed;
        d.life = rand(1.1, 1.8); d.t = 0; d.s = (size || 0.3) * rand(0.6, 1.3); d.spin = rand(-8, 8); d.bounce = 0;
        d.m.position.set(x + rand(-0.5, 0.5), y, z + rand(-0.5, 0.5)); d.m.scale.setScalar(d.s); d.m.visible = true;
        d.m.rotation.set(rand(0, 6), rand(0, 6), rand(0, 6));
        this.debris.push(d);
      }
    },

    /* ---------- efek mesh sementara ---------- */
    add: function (obj, life, fn, onEnd) {
      Game.scene.add(obj);
      const rec = { o: obj, life: Math.max(0.01, life), t: 0, fn: fn, onEnd: onEnd, dead: false };
      this.fxList.push(rec);
      return rec;
    },
    disposeTree: function (o) {
      o.traverse(function (n) {
        if (n.geometry && !(n.geometry.userData && n.geometry.userData.shared)) n.geometry.dispose();
        const m = n.material;
        if (m) (Array.isArray(m) ? m : [m]).forEach(function (mm) { if (!(mm.userData && mm.userData.shared)) mm.dispose(); });
      });
    },
    kill: function (rec) { rec.t = rec.life; },

    /* ---------- decal tanah yang mengikuti kontur ---------- */
    decal: function (x, z, w, l, rot, texName, color, opacity, o) {
      o = o || {};
      const seg = o.seg || 10, lift = o.lift == null ? 0.22 : o.lift, anchor = !!o.anchorStart;
      const pos = new Float32Array((seg + 1) * (seg + 1) * 3), uv = new Float32Array((seg + 1) * (seg + 1) * 2), idx = [];
      const sr = Math.sin(rot), cr = Math.cos(rot);
      for (let j = 0; j <= seg; j++) for (let i = 0; i <= seg; i++) {
        const lx = (i / seg - 0.5) * w, lz = anchor ? (j / seg) * l : (j / seg - 0.5) * l, k = j * (seg + 1) + i;
        // rotasi y: (lx,lz) -> dunia
        const wx = x + lx * cr + lz * sr, wz = z - lx * sr + lz * cr;
        pos[k * 3] = lx; pos[k * 3 + 1] = Game.heightAt(wx, wz) + lift; pos[k * 3 + 2] = lz;
        uv[k * 2] = i / seg; uv[k * 2 + 1] = j / seg;
        if (i < seg && j < seg) { const a = k, b = k + 1, c = k + seg + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx);
      const m = this.mat(color == null ? 0xffffff : color, opacity == null ? 1 : opacity, texName, !!o.additive);
      m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2;
      const mesh = new T.Mesh(g, m);
      mesh.position.set(x, 0, z); mesh.rotation.y = rot; mesh.renderOrder = 2; mesh.frustumCulled = false;
      return mesh;
    },
    /* cincin gelombang yang membesar dan memudar */
    ringWave: function (x, z, r0, r1, color, life, o) {
      o = o || {};
      const d = this.decal(x, z, 2, 2, 0, 'ringwave', color, o.opacity == null ? 0.9 : o.opacity, { seg: 14, additive: o.additive !== false, lift: o.lift });
      const op = o.opacity == null ? 0.9 : o.opacity;
      return this.add(d, life, function (m, k) { const r = r0 + (r1 - r0) * (1 - Math.pow(1 - k, 2)); m.scale.set(r, 1, r); m.material.opacity = op * (1 - k); });
    },
    /* decal diam (retakan, bekas sambaran) yang memudar di akhir */
    stamp: function (x, z, r, texName, color, life, opacity, rot, o) {
      const d = this.decal(x, z, r * 2, r * 2, rot || 0, texName, color, 0, Object.assign({ seg: 12 }, o || {}));
      const op = opacity == null ? 0.9 : opacity;
      return this.add(d, life, function (m, k) { m.material.opacity = op * (k < 0.08 ? k / 0.08 : (k > 0.7 ? (1 - k) / 0.3 : 1)); });
    },
    /* penanda serangan musuh: 'circle' | 'rect' | 'cone' */
    telegraph: function (kind, x, z, size, rot, life, o) {
      o = o || {};
      let d, f = null;
      if (kind === 'circle') { d = this.decal(x, z, size * 2, size * 2, 0, 'tgCircle', 0xffffff, 0.9, { seg: 14 }); f = this.decal(x, z, size * 2, size * 2, 0, 'tgFill', 0xffffff, 0.8, { seg: 14, lift: 0.26 }); }
      else if (kind === 'rect') { d = this.decal(x, z, o.width || 3, size, rot, 'tgRect', 0xffffff, 0.9, { seg: 12, anchorStart: true }); }
      else { const half = o.half || 0.6, wd = 2 * size * Math.sin(half); d = this.decal(x, z, wd, size, rot, 'tgCone', 0xffffff, 0.9, { seg: 12, anchorStart: true }); }
      const g = new T.Group(); g.add(d); if (f) { f.scale.set(0.05, 1, 0.05); g.add(f); }
      return this.add(g, life, function (grp, k, dt, t) {
        d.material.opacity = 0.55 + 0.35 * Math.sin(t * 22);
        if (f) { const s = 0.05 + 0.95 * k; f.scale.set(s, 1, s); f.material.opacity = 0.8 * (k < 0.9 ? 1 : (1 - k) * 10); }
      });
    },

    /* ---------- petir bercabang & melengkung ---------- */
    jag: function (a, b, n, jit) {
      const pts = [], dir = new T.Vector3().subVectors(b, a), len = dir.length(); dir.normalize();
      const up = Math.abs(dir.y) > 0.95 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
      const n1 = new T.Vector3().crossVectors(dir, up).normalize(), n2 = new T.Vector3().crossVectors(dir, n1).normalize();
      let o1 = 0, o2 = 0;
      for (let i = 0; i <= n; i++) {
        const t = i / n, env = Math.sin(Math.PI * Math.min(1, t * 1.05)) * jit;
        o1 += rand(-1, 1) * jit * 0.55; o2 += rand(-1, 1) * jit * 0.55;
        o1 = clamp(o1, -jit * 1.6, jit * 1.6); o2 = clamp(o2, -jit * 1.6, jit * 1.6);
        const p = new T.Vector3().copy(a).addScaledVector(dir, len * t);
        if (i > 0 && i < n) p.addScaledVector(n1, o1 * (env / (jit || 1))).addScaledVector(n2, o2 * (env / (jit || 1)));
        pts.push(p);
      }
      return pts;
    },
    ribbonInto: function (pos, idx, pts, w0, w1) {
      const nP = pts.length;
      for (let i = 0; i < nP - 1; i++) {
        const p0 = pts[i], p1 = pts[i + 1], d = new T.Vector3().subVectors(p1, p0).normalize();
        const up = Math.abs(d.y) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0);
        const n1 = new T.Vector3().crossVectors(d, up).normalize(), n2 = new T.Vector3().crossVectors(d, n1).normalize();
        const wa = w0 + (w1 - w0) * (i / (nP - 1)), wb = w0 + (w1 - w0) * ((i + 1) / (nP - 1));
        [n1, n2].forEach(function (nn) {
          const base = pos.length / 3;
          pos.push(p0.x - nn.x * wa, p0.y - nn.y * wa, p0.z - nn.z * wa, p0.x + nn.x * wa, p0.y + nn.y * wa, p0.z + nn.z * wa,
            p1.x - nn.x * wb, p1.y - nn.y * wb, p1.z - nn.z * wb, p1.x + nn.x * wb, p1.y + nn.y * wb, p1.z + nn.z * wb);
          idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
        });
      }
    },
    /* satu sambaran: jalur utama melengkung + cabang kecil. o: {color, width, segs, jit, branches, life} */
    bolt: function (a, b, o) {
      o = o || {};
      const w = o.width || 0.14, segs = o.segs || 9, jit = o.jit == null ? Math.max(0.5, a.distanceTo(b) * 0.07) : o.jit;
      const main = this.jag(a, b, segs, jit);
      const posH = [], idxH = [], posC = [], idxC = [];
      this.ribbonInto(posH, idxH, main, w * 1.9, w * 1.4); this.ribbonInto(posC, idxC, main, w * 0.55, w * 0.4);
      const nb = o.branches == null ? 3 : o.branches;
      for (let i = 0; i < nb; i++) {
        const si = 1 + Math.floor(Math.random() * (main.length - 3)), s = main[si];
        const dir = new T.Vector3().subVectors(b, a).normalize();
        dir.x += rand(-0.9, 0.9); dir.z += rand(-0.9, 0.9); dir.y += rand(-0.2, 0.2) - 0.25; dir.normalize();
        const len = a.distanceTo(b) * rand(0.14, 0.3), e = new T.Vector3().copy(s).addScaledVector(dir, len);
        const br = this.jag(s, e, 4, jit * 0.4);
        this.ribbonInto(posH, idxH, br, w * 1.0, w * 0.4); this.ribbonInto(posC, idxC, br, w * 0.3, w * 0.12);
        if (Math.random() < 0.45) { // sub-cabang
          const s2 = br[2], e2 = new T.Vector3().copy(s2).add(new T.Vector3(rand(-1, 1), rand(-0.6, 0.1), rand(-1, 1)).normalize().multiplyScalar(len * 0.5));
          const br2 = this.jag(s2, e2, 3, jit * 0.25); this.ribbonInto(posH, idxH, br2, w * 0.6, w * 0.2);
        }
      }
      const mk = function (pos, idx, color, op, add) {
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx);
        const m = new T.MeshBasicMaterial({ color: color, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide, fog: false });
        if (add) m.blending = T.AdditiveBlending;
        const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; return mesh;
      };
      const grp = new T.Group(), halo = mk(posH, idxH, o.color == null ? 0x9fc8ff : o.color, 0.7, true), core = mk(posC, idxC, 0xffffff, 1, false);
      grp.add(halo, core);
      const life = o.life || 0.32;
      return this.add(grp, life, function (g, k) {
        const fl = (Math.random() < 0.35 && k < 0.7) ? 0.45 : 1;   // kedip alami
        halo.material.opacity = 0.7 * (1 - k) * fl; core.material.opacity = Math.min(1, (1 - k * 0.9) * (fl > 0.9 ? 1 : 0.5));
      });
    },

    update: function (dt) {
      /* partikel */
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i]; p.t += dt;
        if (p.t >= p.life) { p.on = false; p.spr.visible = false; p.spr.material.opacity = 0; this.particles.splice(i, 1); this.free.push(p); continue; }
        const k = p.t / p.life;
        if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; p.vz *= f; }
        p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const m = p.spr.material;
        m.opacity = p.a0 * (k < 0.12 ? k / 0.12 : 1 - (k - 0.12) / 0.88);
        if (p.c1 >= 0) m.color.setHex(p.c0).lerp(this._c.setHex(p.c1), k);
        if (p.spin) m.rotation += p.spin * dt;
        p.spr.position.set(p.x, p.y, p.z);
        p.spr.scale.setScalar(Math.max(0.01, p.s0 + (p.s1 - p.s0) * (p.pop ? Math.min(1, k * 3) : k)));
      }
      /* pecahan */
      for (let i = this.debris.length - 1; i >= 0; i--) {
        const d = this.debris[i], p = d.m.position; d.t += dt;
        d.vy -= 20 * dt; p.x += d.vx * dt; p.y += d.vy * dt; p.z += d.vz * dt;
        d.m.rotation.x += d.spin * dt; d.m.rotation.z += d.spin * 0.6 * dt;
        const gy = Game.heightAt(p.x, p.z) + d.s * 0.4;
        if (p.y < gy) { p.y = gy; d.vy = Math.abs(d.vy) * 0.3; d.vx *= 0.6; d.vz *= 0.6; d.bounce++; if (d.bounce > 2) { d.vy = 0; d.vx = d.vz = 0; d.spin = 0; } }
        const k = d.t / d.life; if (k > 0.75) d.m.scale.setScalar(Math.max(0.001, d.s * (1 - (k - 0.75) / 0.25)));
        if (d.t >= d.life) { d.m.visible = false; this.debris.splice(i, 1); this.freeDebris.push(d); }
      }
      /* efek mesh */
      for (let i = this.fxList.length - 1; i >= 0; i--) {
        const f = this.fxList[i]; f.t += dt;
        const k = Math.min(1, f.t / f.life);
        if (f.fn) { try { f.fn(f.o, k, dt, f.t); } catch (e) { console.error('[VFX]', e); f.t = f.life; } }
        if (f.t >= f.life) {
          Game.scene.remove(f.o); this.disposeTree(f.o);
          if (f.onEnd) { try { f.onEnd(); } catch (e) { console.error('[VFX]', e); } }
          this.fxList.splice(i, 1);
        }
      }
      /* kilatan layar */
      if (this.flashEl) {
        if (this.flashT > 0) { this.flashT = Math.max(0, this.flashT - dt); this.flashEl.style.opacity = (this.flashA * (this.flashT / this.flashDur)).toFixed(3); }
        else if (this.flashEl.style.opacity !== '0') this.flashEl.style.opacity = '0';
      }
    },

    /* pembersihan total (ganti mode / arena berhenti) */
    clearAll: function () {
      for (const f of this.fxList) { Game.scene.remove(f.o); this.disposeTree(f.o); }
      this.fxList.length = 0;
      for (const p of this.particles) { p.on = false; p.spr.visible = false; this.free.push(p); }
      this.particles.length = 0;
      for (const d of this.debris) { d.m.visible = false; this.freeDebris.push(d); }
      this.debris.length = 0;
    },

    stats: function () { return { fx: this.fxList.length, particles: this.particles.length, debris: this.debris.length, poolFree: this.free.length }; }
  };
  VFX._c = new T.Color();

  J.VFX = VFX;
})();
