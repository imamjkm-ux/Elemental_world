/* world17.js - V1.7.0: siklus siang-malam, papan peringatan area monster, pohon fantasi, Pulau Langit baru. */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE; if (!J || !T || !J.Game || !J.Game.scene) return;
  const G = J.Game, scene = G.scene, TAU = Math.PI * 2, hyp = Math.hypot;
  const H = function (x, z) { return G.heightAt(x, z); };
  let seed = 98765; const rnd = function () { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const rr = function (a, b) { return a + rnd() * (b - a); };
  const W2 = function () { return J.World2; };
  const VF = function () { return J.VFX; };
  const PP = function () { return J.Story && J.Story.C && J.Story.C.Player ? J.Story.C.Player.pos : null; };

  /* ================= 1. SIKLUS SIANG-MALAM ================= */
  const PAL = { home: [0x9bc9e5, 0x83b8d8], forest: [0x8fc59a, 0x527d65], reef: [0x83d4d0, 0x397f91], snow: [0xb8d9eb, 0x668ca8], volcano: [0xe49a70, 0x694b4d], sky: [0x9bbce8, 0x426da5] };
  const N = J.Night = { hour: 9, cycle: 960, freeze: false, f: 0, dark: 0, lamps: [], posts: [], on: true };
  const tmpA = new T.Color(), tmpB = new T.Color(), NIGHT_BG = new T.Color(0x010208), NIGHT_FOG = new T.Color(0x03050c), NIGHT_SKY = new T.Color(0x040612);
  function nightFactor(h) {
    if (h >= 7 && h <= 17.5) return 0;
    if (h > 17.5 && h < 20.5) { const u = (h - 17.5) / 3; return u * u * (3 - 2 * u); }
    if (h >= 20.5 || h <= 4.5) return 1;
    const u = 1 - (h - 4.5) / 2.5; return u * u * (3 - 2 * u);
  }
  const DAYSEC = 720;
  N.setHour = function (h) { N.hour = ((h % 24) + 24) % 24; N.fh = N.hour; if (J.Living) J.Living.t = N.hour / 24 * DAYSEC; };
  const glowTex = (function () { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  let hemi = null, hemi0 = 0.52, sun0 = 0.62; const MV = new T.Vector3(), sunCol0 = new T.Color(0xffe2bd), hemiSky0 = new T.Color(0xb8cbd8), hemiGnd0 = new T.Color(0x263626);
  let stars = null, moon = null, lampPts = null, lampLights = [], lampT = 0, dirMoon = null;
  const inhab = [{ x: 0, z: 0, R: 60 }, { x: -345, z: 36, R: 60 }, { x: -40, z: -455, R: 112 }, { x: 420, z: -690, R: 60 }, { x: 492, z: -86, R: 50 }];
  N.inhabited = function (x, z) { for (let i = 0; i < inhab.length; i++) if (hyp(x - inhab[i].x, z - inhab[i].z) < inhab[i].R + 25) return true; return false; };
  function addPost(x, z, col) { const y = H(x, z); if (y < -1) return; N.posts.push({ x: x, y: y + 2.3, z: z, c: col }); }
  function buildNightRoot() {
    const n = 900, pos = new Float32Array(n * 3), colA = new Float32Array(n * 3), cc = new T.Color();
    for (let i = 0; i < n; i++) { const u = rnd() * 0.97 + 0.03, a = rnd() * TAU, r = 4700, s = Math.sqrt(1 - u * u); pos[i * 3] = Math.cos(a) * s * r; pos[i * 3 + 1] = u * r; pos[i * 3 + 2] = Math.sin(a) * s * r; cc.setHSL(rnd() < 0.7 ? 0.6 : 0.1, 0.4, 0.75 + rnd() * 0.25); colA[i * 3] = cc.r; colA[i * 3 + 1] = cc.g; colA[i * 3 + 2] = cc.b; }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(pos, 3)); sg.setAttribute('color', new T.BufferAttribute(colA, 3));
    stars = new T.Points(sg, new T.PointsMaterial({ size: 2.6, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false })); stars.renderOrder = -1; stars.frustumCulled = false; scene.add(stars);
    moon = new T.Mesh(new T.SphereGeometry(110, 14, 10), new T.MeshBasicMaterial({ color: 0xdfe8ff, fog: false, transparent: true, opacity: 0 })); moon.renderOrder = -1; moon.frustumCulled = false; scene.add(moon);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0x9fb8ff, transparent: true, opacity: 0.5, depthWrite: false, fog: false, blending: T.AdditiveBlending })); halo.scale.set(900, 900, 1); moon.add(halo); moon.userData.halo = halo;
    dirMoon = new T.DirectionalLight(0x6f86d8, 0); dirMoon.userData.w2 = true; scene.add(dirMoon); scene.add(dirMoon.target);
    for (let i = 0; i < 3; i++) { const l = new T.PointLight(0xffa850, 0, 34, 2); l.userData.w2 = true; scene.add(l); lampLights.push(l); }
  }
  function buildLamps() {
    [[-16, -13], [-16, 13], [16, -13], [16, 13], [-23, 0], [23, 0]].forEach(function (s) { const y = H(s[0], s[1]); N.lamps.push({ x: s[0], y: y + 2.1, z: s[1] + 3.3, c: 0xffc070, s: 1.6 }); [-1.65, 1.65].forEach(function (wx) { N.lamps.push({ x: s[0] + wx, y: y + 2, z: s[1] + 2.75, c: 0xffd890, s: 1.1 }); }); });
    [[-9, -9], [9, -9], [-9, 9], [9, 9], [0, -16], [0, 18], [-30, 0], [30, 0]].forEach(function (p) { addPost(p[0], p[1], 0xffb050); });
    [[-345, 36, 24, 9, 0xff8a30], [-40, -455, 34, 10, 0x9adfff], [420, -690, 36, 10, 0xffe080], [492, -86, 26, 7, 0xff4a20]].forEach(function (q) { for (let i = 0; i < q[3]; i++) { const a = i / q[3] * TAU; addPost(q[0] + Math.cos(a) * q[2], q[1] + Math.sin(a) * q[2], q[4]); } });
    N.posts.forEach(function (p) { N.lamps.push({ x: p.x, y: p.y + 0.9, z: p.z, c: p.c, s: 3.4 }); });
    const post = new T.InstancedMesh(new T.CylinderGeometry(0.08, 0.1, 2.4, 6), new T.MeshLambertMaterial({ color: 0x4a3524 }), N.posts.length), cup = new T.InstancedMesh(new T.OctahedronGeometry(0.22, 0), new T.MeshBasicMaterial({ color: 0xffffff }), N.posts.length), d = new T.Object3D(), cc = new T.Color();
    N.posts.forEach(function (p, i) { d.position.set(p.x, p.y - 1.15, p.z); d.updateMatrix(); post.setMatrixAt(i, d.matrix); d.position.set(p.x, p.y + 0.2, p.z); d.updateMatrix(); cup.setMatrixAt(i, d.matrix); cc.setHex(p.c); cup.setColorAt(i, cc); });
    post.userData.rdInst = cup.userData.rdInst = true; scene.add(post, cup);
    const n = N.lamps.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    N.lamps.forEach(function (l, i) { pos[i * 3] = l.x; pos[i * 3 + 1] = l.y; pos[i * 3 + 2] = l.z; cc.setHex(l.c); col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b; });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
    lampPts = new T.Points(g, new T.PointsMaterial({ size: 3.2, sizeAttenuation: true, vertexColors: true, map: glowTex, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); lampPts.frustumCulled = false; scene.add(lampPts);
  }
  function findHemi() { scene.children.forEach(function (o) { if (o.isHemisphereLight && !hemi) { hemi = o; hemi0 = o.intensity; hemiSky0.copy(o.color); hemiGnd0.copy(o.groundColor); } }); if (G.sun) { sun0 = G.sun.intensity; sunCol0.copy(G.sun.color); } }
  function skipNight(P) {
    const S = J.Story, B2 = S && S.B2; if (B2 && (B2.envT || B2.envBack)) return true;
    if ((P.x > 1800 || P.x < -1800 || P.z > 1800 || P.z < -1800) && P.y < 40) return true;
    return false;
  }
  let lastSkip = false;
  function nightTick(dt) {
    const P = PP(); if (!P) return; if (!hemi) findHemi(); if (!stars) { buildNightRoot(); buildLamps(); }
    if (J.Living && J.Living.hour) { if (N.freeze && N.fh !== undefined) J.Living.t = N.fh / 24 * DAYSEC; N.hour = J.Living.hour(); } else if (!N.freeze && N.on) N.hour = (N.hour + dt * 24 / N.cycle) % 24;
    if (skipNight(P)) { lastSkip = true; stars.visible = false; moon.visible = false; lampPts.material.opacity = 0; lampLights.forEach(function (l) { l.intensity = 0; }); dirMoon.intensity = 0; return; }
    if (lastSkip) { lastSkip = false; stars.visible = moon.visible = true; }
    const f = nightFactor(N.hour); N.f = f; const inh = N.inhabited(P.x, P.z), dk = f * (inh ? 0.8 : 1.0); N.dark = dk;
    const pal = PAL[(J.World && J.World.currentBiome) || 'home'] || PAL.home;
    if (scene.background && scene.background.copy) { tmpA.setHex(pal[1]); scene.background.copy(tmpA.lerp(NIGHT_BG, f)); }
    if (scene.fog) { tmpA.setHex(pal[1]); scene.fog.color.copy(tmpA.lerp(NIGHT_FOG, f)); }
    if (J.World && J.World.sky && J.World.sky.material) { tmpB.setHex(pal[0]); J.World.sky.material.color.copy(tmpB.lerp(NIGHT_SKY, f)); }
    const ang = (N.hour - 6) / 12 * Math.PI, cam = G.camera.position;
    if (J.World && J.World.sun) { const sd = J.World.sunDir; if (sd) sd.set(Math.cos(ang) * 0.85, Math.sin(ang) * 0.9 + 0.02, 0.3).normalize().multiplyScalar(3200); J.World.sun.visible = f < 0.92 && Math.sin(ang) > -0.05; }
    stars.position.copy(cam); stars.material.opacity = Math.max(0, (f - 0.35) / 0.65) * 0.95;
    moon.position.copy(cam).add(MV.set(-0.55, 0.62, -0.35).normalize().multiplyScalar(4300)); moon.material.opacity = Math.min(1, f * 1.4); moon.userData.halo.material.opacity = 0.45 * f;
    if (hemi) { hemi.intensity = hemi0 * (1 - 0.88 * dk) + 0.05 * f; hemi.color.copy(hemiSky0).lerp(tmpA.setHex(0x3a4a8a), dk * 0.8); hemi.groundColor.copy(hemiGnd0).lerp(tmpA.setHex(0x0a0e22), dk * 0.8); }
    if (G.sun) { G.sun.intensity = sun0 * (1 - f * 0.97); G.sun.color.copy(sunCol0).lerp(tmpA.setHex(0xff8a4a), f < 0.6 ? f : 0.2); }
    dirMoon.intensity = 0.34 * f * (inh ? 1.15 : 0.85); dirMoon.position.set(P.x - 40, P.y + 90, P.z - 30); dirMoon.target.position.set(P.x, P.y, P.z);
    const lamp = Math.max(0, Math.min(1, (f - 0.12) / 0.5)), now = performance.now(); lampPts.material.opacity = lamp * (0.85 + 0.15 * Math.sin(now * 0.011));
    lampT -= dt; if (lampT <= 0) { lampT = 0.4; const arr = N.posts.map(function (p) { return { p: p, d: hyp(p.x - P.x, p.z - P.z) }; }).filter(function (o) { return o.d < 60; }).sort(function (a, b) { return a.d - b.d; }); lampLights.forEach(function (l, i) { const o = arr[i]; l.userData.tg = o ? o.p : null; if (o) l.color.setHex(o.p.c); }); }
    lampLights.forEach(function (l) { const tg = l.userData.tg; if (tg) { l.position.set(tg.x, tg.y + 0.6, tg.z); l.intensity = lamp * (1.35 + 0.25 * Math.sin(now * 0.013 + tg.x)); } else l.intensity = 0; });
  }

  /* ================= 2. PAPAN PERINGATAN ================= */
  const Signs = J.Signs = { list: [], built: false };
  const STYLE = { 'DILARANG MASUK': ['#7a0c14', '#ffd6d6', 0xff2030], 'WILAYAH BERBAHAYA': ['#8a4a08', '#fff0c8', 0xff9a20], 'AREA MONSTER ELITE': ['#4a1a78', '#eedcff', 0xb06aff], 'AREA BOSS': ['#1a1a1a', '#ffd24a', 0xffd24a] };
  function signTex(text, st) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = st[0]; x.fillRect(0, 0, 256, 128); x.strokeStyle = st[1]; x.lineWidth = 6; x.strokeRect(5, 5, 246, 118);
    x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(0, 12 + i * 14); x.lineTo(256, 12 + i * 14 + (i % 2 ? 4 : -4)); x.stroke(); }
    x.fillStyle = st[1]; x.font = 'bold 30px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const w = text.split(' '); if (w.length > 2) { x.fillText(w.slice(0, 2).join(' '), 128, 46); x.fillText(w.slice(2).join(' '), 128, 84); } else { x.font = 'bold 34px sans-serif'; x.fillText(w[0], 128, 46); x.fillText(w[1] || '', 128, 86); }
    x.font = '22px sans-serif'; x.fillText(text === 'AREA BOSS' ? '\u2620 \u2620 \u2620' : '\u26A0', 128, 112);
    return new T.CanvasTexture(c);
  }
  const _sigMat = {};
  Signs.make = function (x, z, text, rot) {
    const st = STYLE[text] || STYLE['WILAYAH BERBAHAYA'], y = H(x, z); if (y < -1) return null;
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = rot || 0; scene.add(g);
    const wood = new T.MeshLambertMaterial({ color: 0x4a3322 }); const mat = _sigMat[text] || (_sigMat[text] = new T.MeshLambertMaterial({ map: signTex(text, st), emissive: st[2], emissiveIntensity: 0.12 }));
    [-1.15, 1.15].forEach(function (sx) { const p = new T.Mesh(new T.CylinderGeometry(0.09, 0.12, 3.1, 6), wood); p.position.set(sx, 1.55, 0); g.add(p); });
    const b = new T.Mesh(new T.BoxGeometry(2.9, 1.45, 0.14), mat); b.position.set(0, 2.45, 0.02); g.add(b);
    const fr = new T.Mesh(new T.BoxGeometry(3.05, 1.6, 0.1), wood); fr.position.set(0, 2.45, -0.06); g.add(fr);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: st[2], transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending })); sp.scale.set(2.6, 2.6, 1); sp.position.set(0, 3.45, 0); g.add(sp);
    const e = { g: g, x: x, z: z, text: text, lamp: sp }; Signs.list.push(e);
    const r = rot || 0; G.colliders.push({ x: x + Math.cos(r) * 1.15, z: z - Math.sin(r) * 1.15, r: 0.3 }, { x: x - Math.cos(r) * 1.15, z: z + Math.sin(r) * 1.15, r: 0.3 });
    return e;
  };
  Signs.build = function () {
    if (Signs.built) return; const CH = J.Chunks; if (!CH || !CH.recs) return; Signs.built = true;
    const TN = ['', 'WILAYAH BERBAHAYA', 'AREA MONSTER ELITE', 'DILARANG MASUK'];
    J.Config.islands.forEach(function (is) {
      if (is.id === 'home') return;
      const sp = is.spawn ? { x: is.x + is.spawn.dx, z: is.z + is.spawn.dz } : { x: is.x, z: is.z };
      const rec = CH.recs.find(function (r) { return r.def && r.def.id === 'boss_' + is.id; }); if (!rec) return;
      const bx = rec.x !== undefined ? rec.x : rec.def.x, bz = rec.z !== undefined ? rec.z : rec.def.z, L = hyp(bx - sp.x, bz - sp.z); if (!L || isNaN(L)) return;
      const ux = (bx - sp.x) / L, uz = (bz - sp.z) / L, rot = Math.atan2(ux, uz) + Math.PI; let prev = J.Caste ? J.Caste.tierAt(sp.x, sp.z) : 0;
      for (let d = 6; d < L - 24; d += 4) { const x = sp.x + ux * d, z = sp.z + uz * d, t = J.Caste ? J.Caste.tierAt(x, z) : 0; if (t > prev && t >= 1 && t <= 3) { prev = t; Signs.make(x - uz * 5, z + ux * 5, TN[t], rot); Signs.make(x + uz * 5, z - ux * 5, TN[t], rot); } }
      const x = bx - ux * 22, z = bz - uz * 22; Signs.make(x - uz * 5, z + ux * 5, 'AREA BOSS', rot); Signs.make(x + uz * 5, z - ux * 5, 'AREA BOSS', rot);
    });
  };
  function signTick() { const t = performance.now() * 0.004; for (let i = 0; i < Signs.list.length; i++) Signs.list[i].lamp.material.opacity = 0.4 + 0.25 * Math.sin(t + i); }

  /* ================= 3. POHON FANTASI ================= */
  function paint(g, hex) { const n = g.attributes.position.count, c = new T.Color(hex), arr = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = 0.88 + 0.24 * ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1; arr[i * 3] = c.r * k; arr[i * 3 + 1] = c.g * k; arr[i * 3 + 2] = c.b * k; } g.setAttribute('color', new T.BufferAttribute(arr, 3)); return g; }
  function limb(a, b, r0, r1, col, seg) { const dir = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = dir.length(); const g = new T.CylinderGeometry(r1, r0, L, seg || 6, 1); g.translate(0, L / 2, 0); g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()))); g.translate(a[0], a[1], a[2]); return paint(g, col); }
  function blob(x, y, z, sx, sy, sz, col, det) { const g = new T.IcosahedronGeometry(1, det || 0); g.scale(sx, sy, sz); g.rotateY(x * 3.1 + z); g.translate(x, y, z); return paint(g, col); }
  function merge(list) {
    let nv = 0; list.forEach(function (g) { if (g.index) g = g.toNonIndexed(); nv += g.attributes.position.count; });
    const pos = new Float32Array(nv * 3), col = new Float32Array(nv * 3); let o = 0;
    list.forEach(function (g) { const ng = g.index ? g.toNonIndexed() : g; pos.set(ng.attributes.position.array, o * 3); col.set(ng.attributes.color.array, o * 3); o += ng.attributes.position.count; });
    const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(pos, 3)); r.setAttribute('color', new T.BufferAttribute(col, 3)); r.computeVertexNormals(); return r;
  }
  const TREE = {};
  TREE.giant = function () {
    const p = [], bark = 0x5a3d26, bark2 = 0x6e4c30; const tr = new T.CylinderGeometry(1.5, 2.5, 16, 9, 3); tr.translate(0, 8, 0); p.push(paint(tr, bark));
    const fl = new T.CylinderGeometry(2.6, 3.7, 2.2, 9, 1); fl.translate(0, 1.1, 0); p.push(paint(fl, bark2));
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + rr(-0.2, 0.2), L = rr(5.5, 8); p.push(limb([Math.cos(a) * 1.8, 2.6, Math.sin(a) * 1.8], [Math.cos(a) * L * 0.55, 0.5, Math.sin(a) * L * 0.55], 0.95, 0.55, bark2, 5)); p.push(limb([Math.cos(a) * L * 0.55, 0.5, Math.sin(a) * L * 0.55], [Math.cos(a + 0.12) * L, -0.45, Math.sin(a + 0.12) * L], 0.55, 0.15, bark2, 5)); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + rr(-0.3, 0.3), len = rr(6, 9), y0 = 11 + rr(0, 3), e = [Math.cos(a) * len, y0 + rr(3, 5), Math.sin(a) * len]; p.push(limb([0, y0, 0], e, 0.75, 0.3, bark, 6)); p.push(blob(e[0], e[1] + 1.2, e[2], 4.6, 3.2, 4.6, [0x2d6a30, 0x3a7a34, 0x4a8a3a][i % 3], 1)); p.push(blob(e[0] * 0.55, e[1] + 0.4, e[2] * 0.55, 3.6, 2.6, 3.6, 0x2a6a2c, 0)); }
    p.push(blob(0, 19, 0, 6.5, 4, 6.5, 0x2e7433, 1)); p.push(blob(2, 17, 1.5, 4.2, 3, 4.2, 0x3b8238, 0)); return merge(p);
  };
  TREE.twisted = function () {
    const p = [], bark = 0x4a3a2c; let a = [0, 0, 0];
    for (let i = 0; i < 5; i++) { const b = [a[0] + Math.sin(i * 1.3) * 1.6, a[1] + 3, a[2] + Math.cos(i * 1.7) * 1.4]; p.push(limb(a, b, 1.1 - i * 0.12, 0.95 - i * 0.12, bark, 6)); a = b; }
    p.push(limb([0, 0.6, 0], [3.4, -0.3, 1.4], 0.8, 0.12, bark, 5)); p.push(limb([0, 0.6, 0], [-2.8, -0.3, -2.4], 0.8, 0.12, bark, 5)); p.push(limb([0, 0.6, 0], [0.4, -0.3, -3.6], 0.7, 0.12, bark, 5));
    for (let i = 0; i < 5; i++) { const ang = i / 5 * TAU, e = [a[0] + Math.cos(ang) * 6, a[1] + 1 + (i % 2), a[2] + Math.sin(ang) * 6]; p.push(limb(a, e, 0.45, 0.18, bark, 5)); p.push(blob(e[0], e[1] + 0.6, e[2], 3.6, 1.5, 3.6, [0x6a8a2a, 0x7a9a30, 0x5a7a28][i % 3], 0)); }
    p.push(blob(a[0], a[1] + 1.4, a[2], 5.5, 1.9, 5.5, 0x6f9230, 1)); return merge(p);
  };
  TREE.willow = function () {
    const p = [], bark = 0x5e4a36; const t = new T.CylinderGeometry(0.7, 1.2, 6, 7, 1); t.translate(0, 3, 0); p.push(paint(t, bark));
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; p.push(limb([0, 5, 0], [Math.cos(a) * 3, 7.4, Math.sin(a) * 3], 0.4, 0.16, bark, 5)); }
    p.push(blob(0, 8, 0, 4.4, 1.8, 4.4, 0x5aa04a, 1));
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + rr(-0.15, 0.15), r = rr(3, 4.6), g = new T.ConeGeometry(0.34, rr(5, 7), 4); g.rotateX(Math.PI); g.translate(Math.cos(a) * r, 5, Math.sin(a) * r); p.push(paint(g, [0x6ab45a, 0x7cc46a, 0x58a048][i % 3])); }
    return merge(p);
  };
  TREE.glow = function () {
    const p = [], stem = 0xd8d0c0; const t = new T.CylinderGeometry(0.9, 1.5, 8, 8, 1); t.translate(0, 4, 0); p.push(paint(t, stem));
    [[0, 9, 0, 5.2, 0x2fd6c0], [3.6, 6.2, 1.2, 2.9, 0x6a8aff], [-3.2, 5.4, -1.6, 2.6, 0x9a6aff], [0.8, 4, 3.6, 2.0, 0x3ae0a0]].forEach(function (c) { const g = new T.SphereGeometry(c[3], 9, 5, 0, TAU, 0, Math.PI / 2); g.scale(1, 0.55, 1); g.translate(c[0], c[1], c[2]); p.push(paint(g, c[4])); p.push(limb([c[0] * 0.2, c[1] - 3.6, c[2] * 0.2], [c[0], c[1] - 0.1, c[2]], 0.28, 0.2, stem, 5)); });
    return merge(p);
  };
  TREE.baobab = function () {
    const p = [], bark = 0x8a6a48; const t = new T.CylinderGeometry(1.7, 2.7, 9, 9, 1); t.translate(0, 4.5, 0); p.push(paint(t, bark));
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, e = [Math.cos(a) * 4.2, 13 + (i % 2) * 1.4, Math.sin(a) * 4.2]; p.push(limb([0, 8.2, 0], e, 0.5, 0.2, bark, 5)); p.push(blob(e[0], e[1] + 0.8, e[2], 2.8, 1.3, 2.8, 0x6c9a3a, 0)); }
    p.push(blob(0, 11, 0, 4, 1.6, 4, 0x5f8f34, 1)); return merge(p);
  };
  TREE.spire = function () {
    const p = [], bark = 0x4e3a2a; const t = new T.CylinderGeometry(0.45, 0.85, 4, 6, 1); t.translate(0, 2, 0); p.push(paint(t, bark));
    for (let i = 0; i < 6; i++) { const r = 4.2 - i * 0.62, g = new T.ConeGeometry(r, 3.8, 7); g.translate(0, 4 + i * 2.2, 0); p.push(paint(g, i % 2 ? 0x2e6a50 : 0x3a7a5a)); const sn = new T.ConeGeometry(r * 0.82, 1.5, 7); sn.translate(0, 5.4 + i * 2.2, 0); p.push(paint(sn, 0xe8f2f6)); }
    return merge(p);
  };
  const COLR = { giant: 2.4, twisted: 1.2, willow: 1.1, glow: 1.4, baobab: 2.5, spire: 0.9 };
  function distSeg(px, pz, a, b) { const ax = b[0] - a[0], az = b[1] - a[1], L2 = ax * ax + az * az || 1; let u = ((px - a[0]) * ax + (pz - a[1]) * az) / L2; u = u < 0 ? 0 : u > 1 ? 1 : u; return hyp(px - a[0] - ax * u, pz - a[1] - az * u); }
  const Trees = J.Trees17 = { meshes: [], count: 0, byType: {}, paths: [] };
  Trees.build = function () {
    if (Trees.built) return; Trees.built = true; const isl = {}; J.Config.islands.forEach(function (i) { isl[i.id] = i; });
    const CH = J.Chunks, bossOf = function (id) { const r = CH && CH.recs && CH.recs.find(function (q) { return q.def && q.def.id === 'boss_' + id; }); return r ? [r.x !== undefined ? r.x : r.def.x, r.z !== undefined ? r.z : r.def.z] : [isl[id].x, isl[id].z]; };
    const spawnOf = function (id) { const i = isl[id]; return i.spawn ? [i.x + i.spawn.dx, i.z + i.spawn.dz] : [i.x, i.z]; };
    const F = isl.forest, FB = bossOf('forest'), FS = spawnOf('forest'), paths = Trees.paths = [[FS, FB], [FS, [F.x, F.z]], [[F.x, F.z], FB], [FS, [F.x - 70, F.z + 60]], [[F.x, F.z], [F.x + 50, F.z + 90]]];
    const mats = { std: new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), glow: new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: 0x1a6a60 }) };
    const specs = [
      { t: 'giant', isl: 'forest', n: 85, sc: [0.95, 1.7], gap: 11, path: 8 }, { t: 'twisted', isl: 'forest', n: 50, sc: [0.9, 1.5], gap: 8, path: 6 },
      { t: 'willow', isl: 'forest', n: 34, sc: [0.9, 1.4], gap: 8, path: 6, lowOnly: true }, { t: 'glow', isl: 'forest', n: 26, sc: [0.8, 1.5], gap: 9, path: 7, mat: 'glow' },
      { t: 'baobab', isl: 'home', n: 8, sc: [0.9, 1.3], gap: 14, edge: true }, { t: 'twisted', isl: 'home', n: 10, sc: [0.8, 1.2], gap: 10, edge: true },
      { t: 'spire', isl: 'snow', n: 46, sc: [0.9, 1.7], gap: 9 }, { t: 'willow', isl: 'reef', n: 16, sc: [0.8, 1.2], gap: 9, lowOnly: true }
    ];
    const taken = [];
    specs.forEach(function (sp) {
      const is = isl[sp.isl]; if (!is) return; const geo = TREE[sp.t](), pts = [], sPt = spawnOf(sp.isl); let tries = 0;
      while (pts.length < sp.n && tries < sp.n * 40) {
        tries++; const a = rnd() * TAU, r = Math.sqrt(rnd()) * is.radius * 0.88, x = is.x + Math.cos(a) * r, z = is.z + Math.sin(a) * r, y = H(x, z);
        if (y < 1.3 || y > 14) continue; if (hyp(x - sPt[0], z - sPt[1]) < 24) continue; if (sp.isl === 'home' && hyp(x, z) < 70) continue;
        if (sp.lowOnly && y > 4.5) continue; if (sp.edge && r < is.radius * 0.45) continue;
        if (sp.isl === 'forest') { let bad = false; for (let k = 0; k < paths.length; k++) if (distSeg(x, z, paths[k][0], paths[k][1]) < sp.path) { bad = true; break; } if (bad) continue; if (hyp(x - FB[0], z - FB[1]) < 20) continue; const dn = 0.5 + 0.5 * Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017 - 0.6); if (rnd() > 0.2 + dn * 0.95) continue; }
        const wp = J.World2 && J.World2.pos; if (wp) { let near = false; for (const k in wp) { const q = wp[k]; if (q && q.x !== undefined && hyp(x - q.x, z - q.z) < 14) { near = true; break; } } if (near) continue; }
        const s = rr(sp.sc[0], sp.sc[1]); let ok = true; for (let k = 0; k < taken.length; k++) { const q = taken[k]; if (hyp(q.x - x, q.z - z) < sp.gap * 0.5 + q.g * 0.5) { ok = false; break; } } if (!ok) continue;
        pts.push({ x: x, z: z, y: y, s: s, ry: rnd() * TAU }); taken.push({ x: x, z: z, g: sp.gap * s });
      }
      if (!pts.length) return; const m = new T.InstancedMesh(geo, mats[sp.mat || 'std'], pts.length), d = new T.Object3D(), c = new T.Color();
      pts.forEach(function (q, i) { d.position.set(q.x, q.y - 0.25, q.z); d.rotation.set(0, q.ry, 0); d.scale.setScalar(q.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); const l = 0.78 + rnd() * 0.3; c.setRGB(l, l, l); m.setColorAt(i, c); G.colliders.push({ x: q.x, z: q.z, r: COLR[sp.t] * q.s * (sp.t === 'giant' ? 0.9 : 0.75) }); });
      m.userData.rdInst = true; m.userData.shadowRole = 'castHigh'; scene.add(m); Trees.meshes.push(m); Trees.count += pts.length; Trees.byType[sp.isl + ':' + sp.t] = pts.length;
    });
    const is = isl.forest, bush = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), 220), rock = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), 70), d = new T.Object3D(), c = new T.Color(); let nb = 0, nr = 0;
    for (let i = 0; i < 1200 && (nb < 220 || nr < 70); i++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * is.radius * 0.9, x = is.x + Math.cos(a) * r, z = is.z + Math.sin(a) * r, y = H(x, z); if (y < 1.2 || y > 14) continue; let bad = false; for (let k = 0; k < paths.length; k++) if (distSeg(x, z, paths[k][0], paths[k][1]) < 3.2) { bad = true; break; } if (bad) continue;
      if (rnd() < 0.7 && nb < 220) { const s = rr(0.7, 1.6); d.position.set(x, y + s * 0.4, z); d.scale.set(s * 1.3, s * 0.85, s * 1.3); d.rotation.set(0, rnd() * 3, 0); d.updateMatrix(); bush.setMatrixAt(nb, d.matrix); c.setHSL(0.27 + rnd() * 0.08, 0.5, 0.2 + rnd() * 0.12); bush.setColorAt(nb++, c); }
      else if (nr < 70) { const s = rr(0.8, 2.6); d.position.set(x, y + s * 0.3, z); d.scale.set(s, s * rr(0.6, 1), s * 0.9); d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3); d.updateMatrix(); rock.setMatrixAt(nr, d.matrix); c.setHSL(0.1, 0.05, 0.35 + rnd() * 0.2); rock.setColorAt(nr++, c); if (s > 1.6) G.colliders.push({ x: x, z: z, r: s * 0.8 }); } }
    bush.count = nb; rock.count = nr; bush.userData.rdInst = rock.userData.rdInst = true; scene.add(bush, rock); Trees.meshes.push(bush, rock); Trees.bushes = nb; Trees.rocks = nr;
  };

  /* ================= 4. PULAU LANGIT BARU ================= */
  const Sky = J.Sky17 = { built: false, chunks: [], t: 0 };
  function hang(x, z, R, topY, depth, mat) {
    const g = new T.ConeGeometry(R, depth, 14, 5, false), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > -depth / 2 + 0.6 && y < depth / 2 - 0.6) { const k = 0.8 + rnd() * 0.4; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } p.setY(i, y + (rnd() - 0.5) * 2.2); }
    g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.rotation.x = Math.PI; m.position.set(x, topY - depth / 2, z); scene.add(m); return m;
  }
  function ropeBridge(a, b, w, h1, h2) {
    const L = hyp(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 1.1), ang = Math.atan2(b[0] - a[0], b[1] - a[1]), wood = new T.MeshLambertMaterial({ color: 0x8a6a44 }), rope = new T.MeshLambertMaterial({ color: 0xb09a70 });
    const pl = new T.InstancedMesh(new T.BoxGeometry(w, 0.18, 0.9), wood, n), d = new T.Object3D(), gb = new T.Group(); scene.add(gb);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; d.position.set(a[0] + (b[0] - a[0]) * t, h1 + (h2 - h1) * t - 0.14, a[1] + (b[1] - a[1]) * t); d.rotation.set(0, ang, 0); d.updateMatrix(); pl.setMatrixAt(i, d.matrix); }
    pl.userData.rdInst = true; gb.add(pl);
    [-1, 1].forEach(function (s) { const ox = Math.cos(ang) * (w / 2 + 0.1) * s, oz = -Math.sin(ang) * (w / 2 + 0.1) * s;
      for (let k = 0; k <= Math.max(1, Math.floor(L / 6)); k++) { const t = k / Math.max(1, Math.floor(L / 6)), pst = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 1.4, 5), wood); pst.position.set(a[0] + (b[0] - a[0]) * t + ox, h1 + (h2 - h1) * t + 0.55, a[1] + (b[1] - a[1]) * t + oz); gb.add(pst); const lp = new T.Mesh(new T.OctahedronGeometry(0.14, 0), new T.MeshBasicMaterial({ color: 0xaee0ff })); lp.position.set(pst.position.x, pst.position.y + 0.8, pst.position.z); gb.add(lp); }
      const rl = new T.Mesh(new T.BoxGeometry(0.07, 0.07, L), rope); rl.position.set((a[0] + b[0]) / 2 + ox, (h1 + h2) / 2 + 0.9, (a[1] + b[1]) / 2 + oz); rl.rotation.order = 'YXZ'; rl.rotation.y = ang; rl.rotation.x = -Math.atan2(h2 - h1, L); gb.add(rl); });
    return gb;
  }
  Sky.build = function () {
    if (Sky.built) return; Sky.built = true; const F = J.Config.features, SK = { x: 420, z: -420 }, TX = W2().TX;
    const rockM = new T.MeshLambertMaterial({ map: TX.rock, color: 0xd0c4b0, emissive: 0x3a3228, flatShading: true });
    F.filter(function (f) { return f.id === 'sky_d' || f.id === 'sky_e'; }).forEach(function (f) {
      hang(f.x, f.z, f.r + 4, f.h - 3, 30, rockM); const g = new T.Group(); g.position.set(f.x, H(f.x, f.z), f.z); scene.add(g);
      const cr = new T.Mesh(new T.OctahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0xcfe8ff, emissive: 0x3a7aaa, flatShading: true })); cr.scale.set(0.9, 2.4, 0.9); cr.position.set(0, 3.4, 0); g.add(cr); Sky.chunks.push({ o: cr, y: 3.4, ph: rnd() * 6, spin: 1 });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = new T.Mesh(new T.CylinderGeometry(0.5, 0.6, 5, 7), new T.MeshLambertMaterial({ map: TX.marble })); c.position.set(Math.cos(a) * (f.r - 3), 2.5, Math.sin(a) * (f.r - 3)); g.add(c); G.colliders.push({ x: f.x + Math.cos(a) * (f.r - 3), z: f.z + Math.sin(a) * (f.r - 3), r: 0.7 }); }
      const ring = new T.Mesh(new T.TorusGeometry(f.r - 3, 0.12, 6, 36), new T.MeshBasicMaterial({ color: 0xaee0ff, transparent: true, opacity: 0.6 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.4; g.add(ring);
    });
    F.filter(function (f) { return f.id === 'br_d' || f.id === 'br_e'; }).forEach(function (f) { ropeBridge([f.x1, f.z1], [f.x2, f.z2], f.w, f.h1, f.h2); });
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * TAU + rr(-0.15, 0.15), r = rr(150, 260), x = SK.x + Math.cos(a) * r, z = SK.z + Math.sin(a) * r, y = rr(40, 95), s = rr(4, 11), gg = new T.Group(); gg.position.set(x, y, z); scene.add(gg);
      gg.add(new T.Mesh(new T.CylinderGeometry(s, s * 0.9, 1.6, 8), new T.MeshLambertMaterial({ color: 0x6aa860, flatShading: true })));
      const bt = new T.Mesh(new T.ConeGeometry(s * 0.92, s * 1.9, 8), rockM); bt.rotation.x = Math.PI; bt.position.y = -0.8 - s * 0.95; gg.add(bt);
      if (i % 2 === 0) { const cr = new T.Mesh(new T.OctahedronGeometry(1, 0), new T.MeshBasicMaterial({ color: 0xaee0ff, transparent: true, opacity: 0.85 })); cr.scale.set(0.7, 2.2, 0.7); cr.position.y = 2.4; gg.add(cr); }
      for (let k = 0; k < 4; k++) { const v = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, rr(3, 7), 4), new T.MeshLambertMaterial({ color: 0x3a8a3a })); const aa = rnd() * TAU; v.position.set(Math.cos(aa) * s * 0.85, -2.5, Math.sin(aa) * s * 0.85); gg.add(v); }
      Sky.chunks.push({ o: gg, y: y, ph: rnd() * 6, amp: rr(0.6, 1.6), spin: rr(-0.1, 0.1) });
    }
    const n = 90, cl = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, depthWrite: false }), n), d = new T.Object3D();
    for (let i = 0; i < n; i++) { const a = rnd() * TAU, r = rr(60, 330), s = rr(8, 20); d.position.set(SK.x + Math.cos(a) * r, rr(-6, 28) + (i % 3 === 0 ? 10 : 36), SK.z + Math.sin(a) * r); d.scale.set(s * 1.7, s * 0.55, s * 1.2); d.rotation.set(0, rnd() * 3, 0); d.updateMatrix(); cl.setMatrixAt(i, d.matrix); }
    cl.userData.rdInst = cl.userData.rdSkip = true; scene.add(cl); Sky.clouds = cl;
    for (let i = 0; i < 6; i++) { const a = rnd() * TAU, r = rr(20, 90), sh = new T.Mesh(new T.CylinderGeometry(3, 8, 70, 8, 1, true), new T.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.07, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending })); sh.position.set(SK.x + Math.cos(a) * r, 95, SK.z + Math.sin(a) * r); sh.rotation.z = 0.2; scene.add(sh); Sky.chunks.push({ o: sh, shaft: 1, mat: sh.material, spin: 0.02 }); }
  };
  let windT = 0;
  function skyTick(dt, P) {
    Sky.t += dt;
    Sky.chunks.forEach(function (c) { if (c.shaft) { c.mat.opacity = 0.05 + 0.03 * Math.sin(Sky.t * 0.6 + c.o.position.x); c.o.rotation.y += c.spin * dt; return; } if (c.amp) c.o.position.y = c.y + Math.sin(Sky.t * 0.7 + c.ph) * c.amp; else c.o.position.y = c.y + Math.sin(Sky.t * 1.3 + c.ph) * 0.25; c.o.rotation.y += dt * (c.spin || 0); });
    if (Sky.clouds) Sky.clouds.rotation.y += dt * 0.004;
    if (VF() && VF().emit && hyp(P.x - 420, P.z + 420) < 320 && P.y > 35) { windT -= dt; if (windT <= 0) { windT = (J.Quality && J.Quality.settings && J.Quality.settings.quality === 'low') ? 0.5 : 0.18; const a = rnd() * TAU, r = rr(8, 36); VF().emit({ x: P.x + Math.cos(a) * r, y: P.y + rr(-3, 6), z: P.z + Math.sin(a) * r, vx: rr(2, 4), vy: rr(-0.2, 0.4), vz: rr(-0.6, 0.6), life: 2.6, s0: 0.5, s1: 0.1, c0: 0xffffff, c1: 0xcfe8ff, add: true, a0: 0.35, drag: 0.2 }); } }
  }

  /* ================= registrasi ================= */
  let built = false, bt = 0;
  const sys = { name: 'world17', update: function (dt) {
    try {
      nightTick(dt); signTick();
      const P = PP(); if (!P) return;
      if (!built) { bt += dt; const wr = W2(); if (wr && wr.ready && J.Chunks && J.Chunks.recs && J.Chunks.recs.length && bt > 0.3) { built = true; try { Trees.build(); } catch (e) { console.warn('trees17', e); } try { Signs.build(); } catch (e) { console.warn('signs17', e); } try { Sky.build(); } catch (e) { console.warn('sky17', e); } } }
      if (Sky.built) skyTick(dt, P);
    } catch (e) { if (!sys.err) { sys.err = 1; sys.msg = e.message + ' | ' + (e.stack || '').split('\n')[1]; console.warn('world17', e); } }
  } };
  J.Game.register(sys);
})();
