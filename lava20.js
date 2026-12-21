/* lava20.js - V2.0.0: aliran lava mengikuti kontur gunung. Satu mesh (1 draw call), shader animasi ringan, ember hemat. */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE; if (!J || !T) return;
  const L = J.Lava20 = { built: false, flows: [], samples: [], mesh: null, mat: null, t: 0 };
  let seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function rr(a, b) { return a + (b - a) * rnd(); }
  const C0 = new T.Color(0xe8a020), C1 = new T.Color(0xd9480f), C2 = new T.Color(0x8a1c08), C3 = new T.Color(0x3a1408);
  function ramp(t, out) { if (t < 0.3) out.copy(C0).lerp(C1, t / 0.3); else if (t < 0.7) out.copy(C1).lerp(C2, (t - 0.3) / 0.4); else out.copy(C2).lerp(C3, (t - 0.7) / 0.3); return out; }

  L.build = function (V, CR, scene, W2) {
    if (L.built) return; L.built = true; const H = J.Game.heightAt; seed = 7;
    const pos = [], col = [], uv = [], idx = [], tmp = new T.Color();
    /* sumber: tepi kawah + retakan di lereng */
    const srcs = [];
    [0.4, 1.7, 2.9, 4.1, 5.3].forEach(function (a) { const rd = CR * 1.12; srcs.push({ x: V.x + Math.cos(a) * rd, z: V.z + Math.sin(a) * rd, n: 64, w: 1.7, a: a }); });
    [0.9, 3.5, 5.0].forEach(function (a) { const rd = rr(44, 56); srcs.push({ x: V.x + Math.cos(a) * rd, z: V.z + Math.sin(a) * rd, n: 26, w: 1.0, a: a, fis: true }); });
    function trace(s, depth) {
      const pts = []; let x = s.x, z = s.z, dir = s.dir === undefined ? null : s.dir, mean = rr(-1, 1);
      for (let k = 0; k < s.n; k++) {
        const y = H(x, z); if (y < 1.7 && k > 3) break;
        pts.push([x, z]);
        const e = 1.6, gx = (H(x + e, z) - H(x - e, z)) / (2 * e), gz = (H(x, z + e) - H(x, z - e)) / (2 * e);
        let dx = -gx, dz = -gz, l = Math.hypot(dx, dz);
        if (l < 0.02) { dx = Math.cos(s.a || 0); dz = Math.sin(s.a || 0); l = 1; }
        dx /= l; dz /= l;
        /* inersia + meander sinus agar tidak lurus */
        if (dir) { dx = dir[0] * 0.55 + dx * 0.45; dz = dir[1] * 0.55 + dz * 0.45; const m = Math.hypot(dx, dz); dx /= m; dz /= m; }
        const wob = Math.sin(k * 0.45 + mean * 3) * 0.28; const cx = dx * Math.cos(wob) - dz * Math.sin(wob), cz = dx * Math.sin(wob) + dz * Math.cos(wob);
        dir = [cx, cz]; x += cx * 2.1; z += cz * 2.1;
        if (depth < 1 && k === Math.floor(s.n * 0.45) && !s.fis) { const br = { x: x, z: z, n: Math.floor(s.n * 0.5), w: s.w * 0.6, a: s.a, dir: [cx * Math.cos(0.7) - cz * Math.sin(0.7), cx * Math.sin(0.7) + cz * Math.cos(0.7)] }; trace(br, depth + 1); }
      }
      if (pts.length < 4) return;
      const base = pos.length / 3, N = pts.length;
      for (let k = 0; k < N; k++) {
        const p = pts[k], q = pts[Math.min(N - 1, k + 1)], o = pts[Math.max(0, k - 1)];
        let tx = q[0] - o[0], tz = q[1] - o[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        const t = k / (N - 1), w = Math.max(0.5, (s.w * (0.8 + Math.min(1, k / 10) * 0.9)) * (1 - t * 0.45) + Math.sin(k * 1.3) * 0.18);
        for (let side = -1; side <= 1; side += 2) {
          const px = p[0] - tz * w * side, pz = p[1] + tx * w * side;
          pos.push(px, H(px, pz) + 0.2, pz);
          ramp(t, tmp); const edge = 0.55; col.push(tmp.r * (side ? 1 : edge), tmp.g, tmp.b);
          uv.push(side, k * 2.1);
        }
        L.samples.push({ x: p[0], z: p[1], r: w * 0.85, y: H(p[0], p[1]) + 0.2 });
      }
      for (let k = 0; k < N - 1; k++) { const a = base + k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      L.flows.push({ n: N, x: pts[0][0], z: pts[0][1] });
    }
    srcs.forEach(function (s) { trace(s, 0); });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeBoundingSphere();
    const mat = L.mat = new T.ShaderMaterial({
      uniforms: { uT: { value: 0 } }, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: 'varying vec3 vC; varying vec2 vU; void main(){ vC=color; vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform float uT; varying vec3 vC; varying vec2 vU; void main(){ float n=sin(vU.y*0.7-uT*1.4+sin(vU.x*2.6+vU.y*0.25)*1.6)*0.5+0.5; float n2=sin(vU.y*1.9+uT*0.9+vU.x*4.0)*0.5+0.5; float glow=0.78+0.28*n+0.12*n2; glow*=1.0-0.4*vU.x*vU.x; vec3 c=vC*glow; c=min(c,vec3(0.96,0.72,0.28)); gl_FragColor=vec4(c,1.0); }'
    });
    const m = L.mesh = new T.Mesh(g, mat); m.name = 'LavaFlows20'; m.frustumCulled = true; m.userData.noShadow = true; scene.add(m);
    L.samples.forEach(function (s) { W2.lava.push(s); });
    if (J.Game && J.Game.register) J.Game.register({ name: 'lava20', update: function (dt) { L.t += dt; mat.uniforms.uT.value = L.t; emberTick(dt, V); } });
  };
  let eT = 0;
  function emberTick(dt, V) {
    const pl = J.Story && J.Story.C && J.Story.C.Player, p = pl && pl.pos, v = J.VFX; if (!p || !v || !L.samples.length) return;
    if (Math.hypot(p.x - V.x, p.z - V.z) > 170) return;
    const low = J.Quality && J.Quality.settings.quality === 'low';
    eT -= dt; if (eT > 0) return; eT = low ? 0.7 : 0.32;
    const s = L.samples[Math.floor(rnd() * L.samples.length)];
    v.emit({ x: s.x + rr(-1, 1), y: s.y + 0.3, z: s.z + rr(-1, 1), vx: rr(-0.5, 0.5), vy: rr(1.5, 3.5), vz: rr(-0.5, 0.5), life: 1.8, s0: 0.22, s1: 0.04, c0: 0xff9a30, c1: 0x7a1a08, add: true, a0: 0.7, drag: 0.4 });
    if (!low && rnd() < 0.5) v.emit({ x: s.x, y: s.y + 0.8, z: s.z, vx: rr(-0.2, 0.2), vy: rr(1.2, 2), vz: rr(-0.2, 0.2), life: 3, s0: 1.2, s1: 3.2, c0: 0xc8541c, c1: 0x6a3a28, add: false, a0: 0.1, drag: 0.6 });
  }
})();
/* world2m membangun Volcano sebelum file ini dimuat: bangun sekali saat Volcano sudah ada. */
(function () {
  const J = window.JKM; if (!J || !J.Game || !J.Game.register) return;
  J.Game.register({ name: 'lava20boot', update: function () {
    const L = J.Lava20, W2 = J.World2; if (!L || L.built || !W2 || !W2.volCore || !J.Game.scene) return;
    L.build({ x: 435, z: -10 }, 26, J.Game.scene, W2);
  } });
})();
