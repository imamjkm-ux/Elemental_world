/* water20.js - V2.0.0: efek sungai (aliran animasi, busa tepi, riak renang), batu & alang-alang di tepi. Ringan: 1 mesh pita per sungai + 2 InstancedMesh. */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE; if (!J || !T) return;
  const W = J.Water20 = { built: false, meshes: [], t: 0, rivers: [] };
  let seed = 11; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  const WorldRef = function () { return J.Game; };
  W.inWater = function (x, z) { const G = J.Game; return G.heightAt(x, z) < -0.45 && !!W.info(x, z); };
  W.info = function (x, z) { return W.cfg ? W.cfg.riverInfo(x, z) : null; };

  function build(scene) {
    const G = J.Game, cfg = W.cfg; W.built = true; const rv = cfg.rivers(); const H = G.heightAt;
    const dummy = new T.Object3D(), rocks = [], reeds = [];
    const mat = W.mat = new T.ShaderMaterial({
      uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uT: { value: 0 } }]), transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
      vertexShader: 'varying vec2 vU;\n#include <fog_pars_vertex>\nvoid main(){ vU=uv; vec4 mvPosition=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: 'uniform float uT; varying vec2 vU;\n#include <fog_pars_fragment>\nvoid main(){ float e=abs(vU.x); float f=sin(vU.y*0.55-uT*1.7+sin(vU.x*5.0+vU.y*0.2)*1.3)*0.5+0.5; float g=sin(vU.y*1.3-uT*2.6+vU.x*7.0)*0.5+0.5; vec3 deep=vec3(0.10,0.42,0.62); vec3 lite=vec3(0.36,0.72,0.84); vec3 c=mix(deep,lite,0.25+0.3*f+0.12*g); float foam=smoothstep(0.72,0.98,e)*(0.6+0.4*f); c=mix(c,vec3(0.78,0.88,0.9),foam*0.55); float a=mix(0.42,0.72,e)+foam*0.15; gl_FragColor=vec4(c,a);\n#include <fog_fragment>\n}'
    });
    rv.forEach(function (r) {
      const pos = [], uv = [], idx = [], s = r.s; let len = 0;
      for (let k = 0; k < s.length; k++) {
        const p = s[k], q = s[Math.min(s.length - 1, k + 1)], o = s[Math.max(0, k - 1)]; let tx = q[0] - o[0], tz = q[1] - o[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        if (k) len += Math.hypot(p[0] - s[k - 1][0], p[1] - s[k - 1][1]);
        const hw = p[2] + 2.2; for (let sd = -1; sd <= 1; sd += 2) { pos.push(p[0] - tz * hw * sd, 0.1, p[1] + tx * hw * sd); uv.push(sd, len); }
      }
      for (let k = 0; k < s.length - 1; k++) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
      const m = new T.Mesh(g, mat); m.name = 'River20_' + r.id; m.renderOrder = 2; scene.add(m); W.meshes.push(m); W.rivers.push({ id: r.id, len: len });
      /* batu & alang-alang di tepi (di luar alur renang) */
      for (let k = 1; k < s.length - 1; k += 1) {
        const p = s[k], q = s[k + 1], o = s[k - 1]; let tx = q[0] - o[0], tz = q[1] - o[1]; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        for (let sd = -1; sd <= 1; sd += 2) {
          const hw = p[2] + 0.35;
          if (rnd() < 0.45) { const off = hw + 1.4 + rnd() * 2.6, x = p[0] - tz * off * sd, z = p[1] + tx * off * sd, y = H(x, z); if (y > 0.1) { const sc = 0.5 + rnd() * 1.1; rocks.push([x, y + sc * 0.18, z, sc, rnd() * 6]); } }
          if (rnd() < 0.8) { const off = hw + 0.5 + rnd() * 1.6, x = p[0] - tz * off * sd + (rnd() - 0.5), z = p[1] + tx * off * sd + (rnd() - 0.5), y = H(x, z); if (y > 0.05) reeds.push([x, y, z, 0.7 + rnd() * 0.9, rnd() * 6]); }
        }
      }
    });
    function inst(geo, color, list, name, flat) {
      if (!list.length) return; const m = new T.InstancedMesh(geo, new T.MeshLambertMaterial({ color: color, flatShading: flat }), list.length), c = new T.Color();
      list.forEach(function (q, i) { dummy.position.set(q[0], q[1], q[2]); dummy.rotation.set(0, q[4], 0); dummy.scale.set(q[3], q[3] * (name === 'reed' ? 1.6 : 0.7), q[3]); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); c.setHSL(name === 'reed' ? 0.25 : 0.1, name === 'reed' ? 0.45 : 0.04, 0.28 + rnd() * 0.16); m.setColorAt(i, c); });
      m.name = 'River20_' + name; m.userData.shadowRole = 'none'; scene.add(m); W.meshes.push(m);
    }
    inst(new T.IcosahedronGeometry(1, 0), 0x777770, rocks, 'rock', true);
    const rg = new T.ConeGeometry(0.12, 1.2, 4); rg.translate(0, 0.6, 0); inst(rg, 0x5d8f3c, reeds, 'reed', false);
    /* tabrakan kecil untuk batu tepi */
    rocks.forEach(function (q) { G.colliders.push({ x: q[0], z: q[2], r: q[3] * 0.8 }); });
    W.stats = { rocks: rocks.length, reeds: reeds.length };
  }
  let fxT = 0; W.last = null;
  W.splash = function (x, z, k) { const v = J.VFX; if (!v) return; for (let i = 0; i < 6; i++) v.emit({ x: x + (rnd() - 0.5), y: 0.15, z: z + (rnd() - 0.5), vx: (rnd() - 0.5) * 2.2, vy: 2 + rnd() * 2.2, vz: (rnd() - 0.5) * 2.2, life: 0.7, s0: 0.22 * k, s1: 0.05, c0: 0xbfe4f2, c1: 0x6fb4d0, add: false, a0: 0.7, drag: 0.5 }); };
  W.swimFx = function (dt, p, speed) { fxT -= dt; if (fxT > 0) return; fxT = speed > 0 ? 0.14 : 0.5; const v = J.VFX; if (!v) return; v.emit({ x: p.x + (rnd() - 0.5) * 0.6, y: 0.12, z: p.z + (rnd() - 0.5) * 0.6, vx: (rnd() - 0.5) * 0.6, vy: 0.4, vz: (rnd() - 0.5) * 0.6, life: 0.9, s0: 0.5, s1: 1.4, c0: 0xcfeaf4, c1: 0x7fbcd4, add: false, a0: 0.25, drag: 1 }); };
  /* V2.3.0: efek dash renang - gelembung, cincin air, jejak percikan, badan condong ke depan */
  let dfx = 0;
  W.dashFx = function (dt, p, dir) {
    const P = J.Story && J.Story.C && J.Story.C.Player; if (P && P.model) { P.model.rotation.order = 'YXZ'; P.model.rotation.y = Math.atan2(dir.x, dir.z); P.model.rotation.x = 1.05; }
    dfx -= dt; if (dfx > 0) return; dfx = 0.03; const v = J.VFX; if (!v) return;
    for (let i = 0; i < 2; i++) v.emit({ x: p.x - dir.x * (0.4 + rnd()) + (rnd() - 0.5) * 0.8, y: 0.1 + rnd() * 0.2, z: p.z - dir.z * (0.4 + rnd()) + (rnd() - 0.5) * 0.8, vx: (rnd() - 0.5) * 1.2 - dir.x * 2, vy: 1 + rnd() * 1.4, vz: (rnd() - 0.5) * 1.2 - dir.z * 2, life: 0.6, s0: 0.16, s1: 0.04, c0: 0xe4f6ff, c1: 0x9fd0e4, add: false, a0: 0.8, drag: 0.6 });
    v.emit({ x: p.x - dir.x * 0.8, y: 0.12, z: p.z - dir.z * 0.8, vx: 0, vy: 0.1, vz: 0, life: 0.55, s0: 0.8, s1: 3.0, c0: 0xcfeaf4, c1: 0x7fbcd4, add: false, a0: 0.3, drag: 1 });
  };
  if (J.Game && J.Game.register) J.Game.register({ name: 'water20', update: function (dt) {
    const sc = J.Game.scene; if (!sc || !J.World || !J.World.riverInfo) return;
    if (!W.built) { W.cfg = J.World; build(sc); }
    W.t += dt; W.mat.uniforms.uT.value = W.t;
  } });
})();
