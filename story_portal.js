/* story_portal.js - V1.3.0 Portal dimensi: Outer Ring, Energy Rings, Portal Core (shader animasi), Dimensional Rift, 3 identitas (Shadow/Light/Void). */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, S = J.Story;
  if (!S || !S.H) return;
  const H = S.H, TAU = H.TAU, rnd = H.rnd, mesh = H.mesh, glow = H.glow, hyp = Math.hypot;
  const snd = function (n) { if (S.snd) S.snd(n); };
  /* id realm -> identitas visual */
  const ID = {
    moon: { name: 'shadow', c1: 0x050010, c2: 0x7a2cff, c3: 0xff4fd8, ring: 0x7a2cff, ring2: 0xb06aff, mode: 0, spark: 0x9a5cff, back: 0x1a0a2a, rune: '#b06aff', stone: 0x1a1228 },
    light: { name: 'light', c1: 0xffffff, c2: 0xffe08a, c3: 0xffffff, ring: 0xffd35a, ring2: 0xffffff, mode: 1, spark: 0xffe9a0, back: 0xf4f0e0, rune: '#ffd35a', stone: 0xe8e2d0 },
    eclipse: { name: 'void', c1: 0x000008, c2: 0x3a5cff, c3: 0xa05aff, ring: 0x5a7aff, ring2: 0xa05aff, mode: 2, spark: 0x9ab8ff, back: 0x0a0a22, rune: '#8aa8ff', stone: 0x14142e }
  };
  const live = [];   // portal aktif (untuk update)
  let runeTex = {};
  function rune(col) {
    if (runeTex[col]) return runeTex[col]; const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d');
    x.fillStyle = 'rgba(0,0,0,0)'; x.clearRect(0, 0, 512, 64); x.strokeStyle = col; x.fillStyle = col; x.lineWidth = 3; x.shadowColor = col; x.shadowBlur = 6;
    for (let i = 0; i < 16; i++) { const px = i * 32 + 16; x.beginPath(); const k = i % 4; if (k === 0) { x.moveTo(px - 8, 12); x.lineTo(px + 8, 52); x.moveTo(px + 8, 12); x.lineTo(px - 8, 52); } else if (k === 1) { x.arc(px, 32, 14, 0, TAU); x.moveTo(px, 18); x.lineTo(px, 46); } else if (k === 2) { x.moveTo(px - 10, 50); x.lineTo(px, 12); x.lineTo(px + 10, 50); x.moveTo(px - 6, 36); x.lineTo(px + 6, 36); } else { x.rect(px - 9, 16, 18, 32); x.moveTo(px - 9, 16); x.lineTo(px + 9, 48); } x.stroke(); }
    const tx = new T.CanvasTexture(c); tx.wrapS = T.RepeatWrapping; tx.repeat.set(2, 1); return runeTex[col] = tx;
  }
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
  const FS = 'varying vec2 vUv; uniform float t; uniform float k; uniform float mode; uniform vec3 c1; uniform vec3 c2; uniform vec3 c3;' +
    'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }' +
    'void main(){ vec2 p = vUv - 0.5; float r = length(p) * 2.0; float a = atan(p.y, p.x); if (r > 1.0) discard;' +
    ' float sp = t * (1.0 + k * 2.5); float w = sin(a * 3.0 + r * 9.0 - sp * 2.2) + sin(a * 5.0 - r * 6.0 + sp * 1.6) * 0.7 + sin(r * 22.0 - sp * 4.0) * 0.5;' +
    ' float wv = w * 0.5 + 0.5; vec3 col = mix(c1, c2, wv); col = mix(col, c3, smoothstep(0.55, 1.0, sin(a * 2.0 + sp + r * 4.0) * 0.5 + 0.5) * 0.6);' +
    ' float core = 1.0 - smoothstep(0.0, 0.5, r); if (mode < 0.5) col = mix(col, c1, core * 0.8); else if (mode < 1.5) col = mix(col, vec3(1.0), core * (0.7 + 0.3 * sin(t * 3.0))); else { col = mix(col, c1, core * 0.9); vec2 g = floor((vUv + vec2(sp * 0.01, 0.0)) * 60.0); float s = step(0.985, h(g)); col += vec3(0.7, 0.8, 1.0) * s * (1.0 - core); }' +
    ' float edge = smoothstep(1.0, 0.82, r); float al = edge * (0.62 + 0.3 * wv + k * 0.25); gl_FragColor = vec4(col * (1.0 + k * 0.6), al); }';

  S.portalBuild = function (id, st, color, p) {
    const I = ID[id] || ID.moon, G = S.C.Game, scene = G.scene;
    const g = new T.Group(); g.position.set(p.x, p.y + 0.2, p.z); g.visible = false; const cy = 3.6;
    const stone = H.mat(I.stone, I.ring & 0x181818);
    /* tiang batu kuno */
    [-1, 1].forEach(function (s) { mesh('box', stone, 0.7, 7.6, 0.7, s * 3.7, 3.8, 0, g); mesh('box', stone, 1.0, 0.5, 1.0, s * 3.7, 0.25, 0, g); mesh('octa', glow(I.ring, 0.9), 0.28, 0.5, 0.28, s * 3.7, 7.8, 0, g); });
    /* 1. Outer Ring: cincin bertekstur rune kuno, berputar pelan */
    const ow = new T.Mesh(new T.RingGeometry(3.0, 3.6, 48, 1), new T.MeshBasicMaterial({ map: rune(I.rune), transparent: true, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, color: 0xffffff }));
    ow.position.y = cy; g.add(ow);
    const ob = new T.Mesh(new T.TorusGeometry(3.3, 0.16, 8, 48), I.mode === 1 ? H.mat(0xf6e3a0, 0x6a4a10) : H.mat(I.stone, I.ring & 0x202020)); ob.position.y = cy; g.add(ob);
    const ob2 = new T.Mesh(new T.TorusGeometry(3.62, 0.07, 6, 48), glow(I.ring, 0.9)); ob2.position.y = cy; g.add(ob2);
    /* 2. Energy Rings: arah/kecepatan beda */
    const er = []; for (let i = 0; i < 3; i++) { const r = new T.Mesh(new T.TorusGeometry(2.5 - i * 0.28, 0.05 + i * 0.01, 6, 40), glow(i % 2 ? I.ring2 : I.ring, 0.8)); r.position.y = cy; r.rotation.set(i * 0.6, i * 0.9, 0); g.add(r); er.push(r); }
    const orbs = []; for (let i = 0; i < 5; i++) { const o = mesh('sph', glow(i % 2 ? I.ring2 : I.ring, 0.95), 0.2, 0.2, 0.2, 0, cy, 0, g); orbs.push(o); }
    if (I.mode === 1) { for (let i = 0; i < 2; i++) { const hr = new T.Mesh(new T.TorusGeometry(4.0 + i * 0.5, 0.03, 4, 56), glow(0xfff2b0, 0.7)); hr.position.y = cy; g.add(hr); er.push(hr); } }
    /* 3. Portal Core: permukaan bergelombang (shader) */
    const U = { t: { value: 0 }, k: { value: 0 }, mode: { value: I.mode }, c1: { value: new T.Color(I.c1) }, c2: { value: new T.Color(I.c2) }, c3: { value: new T.Color(I.c3) } };
    const core = new T.Mesh(new T.CircleGeometry(2.9, 40), new T.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, side: T.DoubleSide, depthWrite: false })); core.position.set(0, cy, 0.02); g.add(core);
    /* 4. Dimensional Rift: retakan menjalar keluar dari cincin */
    const pts = [], tips = []; const nC = I.mode === 2 ? 14 : 10;
    for (let i = 0; i < nC; i++) { let a = i / nC * TAU + rnd(-0.1, 0.1), r = 3.6, x = Math.cos(a) * r, y = Math.sin(a) * r; const len = rnd(0.9, 2.1), seg = 5; for (let k = 0; k < seg; k++) { a += rnd(-0.35, 0.35); const nr = r + len / seg, nx = Math.cos(a) * nr, ny = Math.sin(a) * nr; pts.push(x, y, 0, nx, ny, 0); x = nx; y = ny; r = nr; if (rnd(0, 1) < 0.25) { pts.push(x, y, 0, x + rnd(-0.5, 0.5), y + rnd(-0.5, 0.5), 0); } } tips.push([x, y]); }
    const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    const cr = new T.LineSegments(cg, new T.LineBasicMaterial({ color: I.mode === 0 ? 0x1a0030 : I.mode === 1 ? 0xffffff : 0x6a8cff, transparent: true, opacity: 0.9, blending: I.mode === 0 ? T.NormalBlending : T.AdditiveBlending, depthWrite: false })); cr.position.y = cy; g.add(cr);
    const cr2 = new T.LineSegments(cg, new T.LineBasicMaterial({ color: I.ring, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false })); cr2.position.set(0, cy, 0.03); cr2.scale.setScalar(1.02); g.add(cr2);
    /* partikel: masuk ke inti / gelombang keluar / retakan */
    const N = 84, pos = new Float32Array(N * 3), colA = new Float32Array(N * 3), pd = []; const bc = new T.Color(I.spark);
    for (let i = 0; i < N; i++) pd.push({ a: rnd(0, TAU), r: rnd(0.4, 6), kind: i % 3, v: rnd(1.2, 2.6), life: rnd(0, 1), tip: Math.floor(rnd(0, tips.length)) });
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3)); pg.setAttribute('color', new T.BufferAttribute(colA, 3));
    const ps = new T.Points(pg, new T.PointsMaterial({ size: I.mode === 1 ? 0.34 : 0.28, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true })); ps.position.y = cy; ps.frustumCulled = false; g.add(ps);
    /* asap hitam (Shadow) / bintang (Void) */
    let sm = null, smd = []; if (I.mode === 0 || I.mode === 2) {
      const M = I.mode === 0 ? 26 : 70, sp2 = new Float32Array(M * 3); for (let i = 0; i < M; i++) smd.push({ x: rnd(-3.5, 3.5), y: rnd(-1, 4), z: rnd(-1, 1.5), v: rnd(0.3, 0.9), o: rnd(0, 1) });
      const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp2, 3));
      sm = new T.Points(sg, new T.PointsMaterial({ size: I.mode === 0 ? 1.7 : 0.22, color: I.mode === 0 ? 0x0a0016 : 0xcfe0ff, transparent: true, opacity: I.mode === 0 ? 0.55 : 0.95, depthWrite: false, blending: I.mode === 0 ? T.NormalBlending : T.AdditiveBlending })); sm.position.y = cy - 3; sm.frustumCulled = false; g.add(sm);
    }
    /* api hitam kecil (Shadow) */
    const flames = []; if (I.mode === 0) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, f = mesh('cone', glow(0x2a0a5a, 0.85), 0.22, 0.9, 0.22, Math.cos(a) * 3.75, cy + Math.sin(a) * 3.75, 0, g); f.rotation.z = a - Math.PI / 2; flames.push(f); }
    scene.add(g);
    const o = { g: g, r1: ob, r2: er[0], sw: core, st: st, id: id, I: I, U: U, ow: ow, er: er, orbs: orbs, cr: cr, cr2: cr2, ps: ps, pd: pd, pos: pos, colA: colA, bc: bc, sm: sm, smd: smd, flames: flames, tips: tips, cy: cy, k: 0, kt: 0, t: Math.random() * 10, near: false, nearT: 0, base: p };
    S.props[id] = o; live.push(o);
    S.addInter({ id: 'portal_' + id, x: p.x, z: p.z, r: 5, realm: null, label: 'MASUK GERBANG', on: function () { return !!S.st.portals[id]; }, fn: function () { S.enterRealm(id); } });
  };

  function upd(o, dt) {
    const P = S.C.Player.pos, d = hyp(P.x - o.base.x, P.z - o.base.z); if (!o.g.visible || d > 95) return;
    o.t += dt; const prox = Math.max(0, Math.min(1, 1 - (d - 6) / 20)); o.kt = (o.act ? 1 : prox * 0.7); o.k += (o.kt - o.k) * Math.min(1, dt * 3); const k = o.k, I = o.I;
    o.U.t.value = o.t; o.U.k.value = k;
    o.ow.rotation.z += dt * 0.12 * (1 + k); o.er.forEach(function (r, i) { const s = (i % 2 ? -1 : 1) * (0.7 + i * 0.5) * (1 + k * 1.8); r.rotation.z += dt * s; r.rotation.x += dt * 0.25 * s; });
    o.orbs.forEach(function (b, i) { const a = o.t * (1.4 + i * 0.3) * (1 + k) + i * 1.3, r = 2.9 + Math.sin(o.t + i) * 0.35; b.position.set(Math.cos(a) * r, o.cy + Math.sin(a) * r, Math.sin(a * 2) * 0.35); b.scale.setScalar(0.16 + Math.sin(o.t * 5 + i) * 0.05 + k * 0.08); });
    const pulse = 0.75 + Math.sin(o.t * 2.2) * 0.25; o.cr2.material.opacity = (0.35 + 0.4 * pulse) * (1 + k * 0.5); o.cr.material.opacity = 0.7 + 0.3 * Math.sin(o.t * 3);
    if (I.mode === 2) { const wob = 1 + Math.sin(o.t * 1.7) * 0.03 + k * 0.04; o.sw.scale.set(wob, 1 / wob, 1); }
    o.flames.forEach(function (f, i) { f.scale.y = 0.9 + Math.sin(o.t * 9 + i * 2) * 0.35 + k * 0.4; });
    // partikel
    const pos = o.pos, col = o.colA, bc = o.bc;
    for (let i = 0; i < o.pd.length; i++) {
      const q = o.pd[i]; q.life += dt * q.v * (0.5 + k); let x, y, z = 0, f;
      if (q.kind === 0) { // terhisap masuk
        if (q.life > 1) { q.life = 0; q.a = rnd(0, TAU); q.r = rnd(4, 6.5); } const r = q.r * (1 - q.life), a = q.a + q.life * 3; x = Math.cos(a) * r; y = Math.sin(a) * r; z = (1 - q.life) * rnd(0.2, 0.4) * 2; f = Math.sin(q.life * Math.PI);
      } else if (q.kind === 1) { // gelombang keluar
        if (q.life > 1) { q.life = 0; q.a = rnd(0, TAU); } const r = 0.5 + q.life * 5.5; x = Math.cos(q.a) * r; y = Math.sin(q.a) * r; z = q.life * 1.8; f = 1 - q.life;
      } else { // dari retakan
        if (q.life > 1) { q.life = 0; q.tip = Math.floor(rnd(0, o.tips.length)); } const t0 = o.tips[q.tip]; x = t0[0] + rnd(-0.05, 0.05); y = t0[1] + q.life * (I.mode === 1 ? 1.2 : 0.8) + rnd(-0.03, 0.03); z = q.life * 0.8; f = 1 - q.life;
      }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; const m = f * (0.55 + k * 0.45); col[i * 3] = bc.r * m; col[i * 3 + 1] = bc.g * m; col[i * 3 + 2] = bc.b * m;
    }
    o.ps.geometry.attributes.position.needsUpdate = true; o.ps.geometry.attributes.color.needsUpdate = true;
    if (o.sm) { const sp = o.sm.geometry.attributes.position.array; for (let i = 0; i < o.smd.length; i++) { const s = o.smd[i]; s.o += dt * s.v; if (s.o > 1) { s.o = 0; s.x = rnd(-3.5, 3.5); s.z = rnd(-1, 1.5); } sp[i * 3] = s.x + (I.mode === 2 ? Math.sin(o.t + i) * 0.2 : 0); sp[i * 3 + 1] = s.o * (I.mode === 0 ? 5 : 7); sp[i * 3 + 2] = s.z; } o.sm.geometry.attributes.position.needsUpdate = true; if (I.mode === 2) o.sm.rotation.z = Math.sin(o.t * 0.2) * 0.1; }
    // pendekatan: suara portal
    if (d < 16 && !o.near) { o.near = true; snd('portal_near'); } if (d > 24) o.near = false; if (d < 14) { o.nearT -= dt; if (o.nearT <= 0) { o.nearT = 5.5; snd('portal_near'); } }
  }

  const wu = S.worldUpdate; S.worldUpdate = function (dt) { wu(dt); for (let i = 0; i < live.length; i++) upd(live[i], dt); };

  /* animasi saat dibuka */
  const op0 = S.openPortal; S.openPortal = function (id) { const was = !!S.st.portals[id]; op0(id); const o = S.props[id]; if (o && !was) { snd('portal_open'); const b = o.base, V = J.VFX; V.ringWave(b.x, b.z, 1, 14, o.I.ring, 1.2); V.burst(b.x, b.y + 3.6, b.z, { n: 40, speed: 9, life: 1.1, s0: 1.2, s1: 0.1, c0: o.I.ring, c1: 0xffffff }); o.act = true; o.k = 1; setTimeout(function () { o.act = false; }, 1600); } };

  /* urutan aktivasi + satu kali teleport */
  const en0 = S.enterRealm; S.entering = false;
  S.enterRealm = function (id) {
    if (S.entering || S.busy()) return; const o = S.props[id]; if (!o) { en0(id); return; }
    S.entering = true; const b = o.base, V = J.VFX, I = o.I; o.act = true; snd('portal_enter'); S.shake(0.12, 1.1);
    /* 1) cahaya terang  2) energi berkumpul  3) permukaan berputar cepat  4) distorsi dimensi  5) transisi halus */
    const ov = I.mode === 1 ? 'radial-gradient(circle,rgba(255,250,220,.9),rgba(255,226,140,.3) 60%,rgba(0,0,0,0))' : I.mode === 0 ? 'radial-gradient(circle,rgba(60,10,120,.85),rgba(10,0,30,.3) 60%,rgba(0,0,0,0))' : 'radial-gradient(circle,rgba(40,60,255,.8),rgba(30,0,70,.35) 60%,rgba(0,0,0,0))';
    if (S.B2) S.B2.overlay(ov, 0.9); let t = 0, ring = 0;
    const iv = setInterval(function () { t += 0.1; ring -= 0.1; if (ring <= 0) { ring = 0.3; V.ringWave(b.x, b.z, 9 - t * 3.5 + 1, 1, I.ring, 0.45); } V.burst(b.x, b.y + 3.6, b.z, { n: 3, speed: 2, life: 0.6, s0: 0.7, s1: 0.05, c0: I.ring, c1: 0xffffff }); const cv = document.querySelector('canvas'); if (cv) cv.style.filter = 'hue-rotate(' + Math.sin(t * 9) * 18 + 'deg) blur(' + (t * 0.8).toFixed(1) + 'px)'; }, 100);
    setTimeout(function () {
      clearInterval(iv); const cv = document.querySelector('canvas'); if (cv) cv.style.filter = ''; V.flash(I.mode === 1 ? '#ffffff' : I.mode === 0 ? '#7a2cff' : '#4a6aff', 0.55, 0.5);
      en0(id);
      setTimeout(function () { if (S.B2) S.B2.overlay(null); o.act = false; S.entering = false; }, 1700);
    }, 1300);
  };
  /* keluar realm juga halus & sekali */
  const ex0 = S.exitRealm; S.exitRealm = function (id) { if (S.entering) return; S.entering = true; snd('portal_enter'); ex0(id); setTimeout(function () { S.entering = false; }, 1500); };
})();
