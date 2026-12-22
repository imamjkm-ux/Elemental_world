/* story_cut.js - mesin cutscene sinematik, musik prosedural, panggung Great Eclipse,
   9 cutscene wajib, dialog/fase boss. */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, S = J.Story;
  const hyp = Math.hypot, TAU = Math.PI * 2;
  const C_ = function () { return S.C; };
  const VF = function () { return J.VFX; };
  S.cut = { active: false }; S.cutQueue = [];
  const CUTS = S.CUTS = {};
  S.defCut = function (id, o) { CUTS[id] = o; };
  const $ = function (id) { return document.getElementById(id); };
  const lerp = function (a, b, k) { return a + (b - a) * k; };
  const ease = function (k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; };

  /* ---------- musik prosedural ---------- */
  const MOODS = {
    calm: { ch: [[220, 277, 330], [196, 247, 294], [220, 262, 330], [174, 220, 262]], arp: 0, gain: 0.05 },
    tense: { ch: [[110, 131, 165], [104, 123, 156], [98, 117, 147], [104, 123, 156]], arp: 0.45, gain: 0.06 },
    epic: { ch: [[110, 165, 220, 277], [123, 185, 247, 311], [98, 147, 196, 247], [110, 165, 220, 277]], arp: 0.22, gain: 0.075 },
    dark: { ch: [[82, 98, 123], [77, 92, 116], [82, 98, 123], [73, 87, 110]], arp: 0.8, gain: 0.06 },
    light: { ch: [[262, 330, 392], [294, 370, 440], [262, 330, 392], [247, 311, 370]], arp: 0.35, gain: 0.05 }
  };
  let mTimer = null, mood = null, mStep = 0, mMaster = null;
  S.music = function (name) {
    const A = S.C && S.C.Audio; if (!A || !A.ctx) { if (name && A && A.unlock) A.unlock(); if (!A || !A.ctx) { mood = name; return; } }
    if (name === mood && mTimer) return; mood = name;
    clearInterval(mTimer); mTimer = null;
    if (mMaster) { const g = mMaster; try { g.gain.setTargetAtTime(0.0001, A.ctx.currentTime, 0.6); } catch (e) { } setTimeout(function () { try { g.disconnect(); } catch (e) { } }, 2500); mMaster = null; }
    if (!name || !MOODS[name]) return;
    const M = MOODS[name]; mMaster = A.ctx.createGain(); mMaster.gain.value = 0.0001; mMaster.connect(A.musicGain); mMaster.gain.setTargetAtTime(1, A.ctx.currentTime, 0.8);
    mStep = 0;
    const tone = function (f, t0, dur, type, lv) { const o = A.ctx.createOscillator(), g = A.ctx.createGain(), fl = A.ctx.createBiquadFilter(); o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = 1800; g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(lv, t0 + dur * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(fl); fl.connect(g); g.connect(mMaster); o.start(t0); o.stop(t0 + dur + 0.05); };
    const step = function () {
      if (!mMaster || !A.ctx) return; const t0 = A.ctx.currentTime + 0.05, ch = M.ch[Math.floor(mStep / 4) % M.ch.length];
      if (mStep % 4 === 0) ch.forEach(function (f, i) { tone(f, t0, 4.6, i ? 'sine' : 'triangle', M.gain); });
      if (M.arp) tone(ch[mStep % ch.length] * 2, t0, 1.2, 'sine', M.gain * 0.7);
      mStep++;
    };
    step(); mTimer = setInterval(step, name === 'epic' ? 700 : 1100);
  };
  S.chime = function (base) { const A = S.C.Audio; if (!A || !A.unlock()) return; const c = A.ctx, n = c.currentTime; [1, 1.25, 1.5, 2, 2.5].forEach(function (m, i) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = (base || 330) * m; g.gain.setValueAtTime(0.0001, n + i * 0.12); g.gain.exponentialRampToValueAtTime(0.18, n + i * 0.12 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, n + i * 0.12 + 1.4); o.connect(g); g.connect(A.sfxGain); o.start(n + i * 0.12); o.stop(n + i * 0.12 + 1.5); }); };

  /* ---------- panggung Great Eclipse ---------- */
  const ST = new T.Vector3(4000, 300, 0);
  let stage = null;
  function hum(look, id, scale, glowC) {
    const m = J.Living.build(look, id); m.group.scale.setScalar(scale || 1);
    if (glowC != null) m.group.traverse(function (o) { if (o.material && o.material.emissive) o.material.emissive.setHex(glowC); });
    return m;
  }
  function basic(c, op) { return new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op == null ? 1 : op, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }); }
  function buildStage() {
    if (stage) return stage; const g = new T.Group(); g.position.copy(ST);
    const P = function (k, m, sx, sy, sz, x, y, z) { const o = new T.Mesh(({ cyl: new T.CylinderGeometry(1, 1, 1, 24), sph: new T.SphereGeometry(1, 20, 14), octa: new T.OctahedronGeometry(1, 0), tor: new T.TorusGeometry(1, 0.06, 8, 40), pl: new T.CircleGeometry(1, 32) })[k], m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); g.add(o); return o; };
    P('cyl', new T.MeshLambertMaterial({ color: 0x4a4a5e, emissive: 0x0a0a18 }), 70, 2, 70, 0, -1, 0);
    P('tor', basic(0x8fb8ff, 0.5), 30, 30, 30, 0, 0.1, -50).rotation.x = Math.PI / 2; P('tor', basic(0xffd35a, 0.4), 44, 44, 44, 0, 0.12, -50).rotation.x = Math.PI / 2;
    const s = { g: g };
    s.nexus = P('octa', new T.MeshLambertMaterial({ color: 0xbfe0ff, emissive: 0x6aa0ff, flatShading: true }), 5, 9, 5, 0, 12, -60);
    s.nexusGlow = P('octa', basic(0x8fc0ff, 0.35), 7, 11.5, 7, 0, 12, -60); s.nexusRing = P('tor', basic(0xbfe0ff, 0.7), 9, 9, 9, 0, 12, -60);
    s.sun = P('pl', new T.MeshBasicMaterial({ color: 0xfff2b0, fog: false }), 30, 30, 1, 0, 70, -170); s.corona = P('tor', basic(0xffc86a, 0), 35, 35, 35, 0, 70, -169); s.corona2 = P('tor', basic(0xff4a8a, 0), 41, 41, 41, 0, 70, -168);
    s.dark = P('pl', new T.MeshBasicMaterial({ color: 0x000000, fog: false }), 30.5, 30.5, 1, -80, 70, -168);
    s.solara = hum({ shirt: 0xfff0b0, pants: 0xffe08a, hair: 0xfff6d0, hairStyle: 'long', skin: 0xfff0d8, robe: true, crown: true, mood: 'smile' }, 'solara', 2.2, 0xd0a030); s.solara.group.position.set(-20, 6, -44); g.add(s.solara.group);
    s.umbra = hum({ shirt: 0x2a1850, pants: 0x1a1030, hair: 0x120a22, hairStyle: 'long', skin: 0xa8a0c0, robe: true, hat: 'hood', mood: 'flat' }, 'umbra', 2.2, 0x5a2aa0); s.umbra.group.position.set(20, 6, -44); g.add(s.umbra.group);
    s.ser = hum({ shirt: 0xf0e6c0, pants: 0xe0d8b8, hair: 0xe8d8a0, hairStyle: 'long', skin: 0xf6dcc4, plate: true, pads: true, cape: true, tool: 'spear', mood: 'smile' }, 'ser', 1.25); s.ser.group.position.set(-9, 0, -24); g.add(s.ser.group);
    s.noc = hum({ shirt: 0x1a1226, pants: 0x120a1e, hair: 0x2a2a3a, hairStyle: 'long', skin: 0xb8b0c0, plate: true, pads: true, cape: true, tool: 'sword', serious: true, mood: 'flat' }, 'noc', 1.25); s.noc.group.position.set(9, 0, -24); g.add(s.noc.group);
    s.vey = S.BOSSES.veyrath.build(); s.vey.group.scale.setScalar(1.6); s.vey.group.position.set(0, 0, -112); s.vey.group.visible = false; g.add(s.vey.group);
    s.tie1 = P('cyl', basic(0xffe08a, 0.5), 0.35, 40, 0.35, -10, 12, -44); s.tie2 = P('cyl', basic(0xaa6aff, 0.5), 0.35, 40, 0.35, 10, 12, -44); s.tie1.rotation.z = s.tie2.rotation.z = Math.PI / 2; s.tie1.position.x = -10; s.tie2.position.x = 10;
    s.shards = []; for (let i = 0; i < 18; i++) { const o = P('octa', new T.MeshLambertMaterial({ color: 0xbfe0ff, emissive: 0x6aa0ff, flatShading: true }), 0.6, 1.2, 0.6, 0, 12, -60); o.visible = false; s.shards.push({ o: o, v: new T.Vector3(Math.random() * 2 - 1, Math.random() * 1.2, Math.random() - 0.7).multiplyScalar(14 + Math.random() * 18) }); }
    s.shock = P('tor', basic(0xffffff, 0), 1, 1, 1, 0, 3, -60); s.shock.rotation.x = Math.PI / 2;
    g.visible = false; S.C.Game.scene.add(g); stage = s; return s;
  }
  S.stageAnim = function (t, name) {
    const s = stage; if (!s) return; const T_ = performance.now() / 1000;
    s.nexus.rotation.y += 0.01; s.nexusRing.rotation.z += 0.02; s.nexus.position.y = s.nexusGlow.position.y = s.nexusRing.position.y = 12 + Math.sin(T_ * 1.2) * 0.6;
    s.solara.group.position.y = 6 + Math.sin(T_ * 1.3) * 0.5; s.umbra.group.position.y = 6 + Math.cos(T_ * 1.3) * 0.5;
    [s.solara, s.umbra, s.ser, s.noc].forEach(function (h, i) { if (h.armR) h.armR.rotation.x = -0.6 + Math.sin(T_ * 1.5 + i) * 0.2; if (h.armL) h.armL.rotation.x = -0.6 + Math.cos(T_ * 1.5 + i) * 0.2; });
    const v = s.vey; if (v.group.visible && v.parts) { v.parts.crown.rotation.y += 0.03; v.parts.ring1.rotation.x += 0.04; v.parts.ring2.rotation.y += 0.03; }
    const ph = S.cut.stage || {};
    if (ph.eclipse != null) { const k = Math.max(0, Math.min(1, ph.eclipse)); s.dark.position.x = lerp(-80, 0, ease(k)); s.corona.material.opacity = k > 0.85 ? 0.9 : 0; s.corona2.material.opacity = k > 0.9 ? 0.7 : 0; s.sun.material.color.setHex(k > 0.85 ? 0xffb050 : 0xfff2b0); }
    if (ph.discord) { s.tie1.material.color.setHex(0xff3a3a); s.tie2.material.color.setHex(0xff3a3a); s.tie1.scale.y = s.tie2.scale.y = 40 + Math.sin(T_ * 30) * 4; }
    if (ph.shatter != null) { const k = ph.shatter; s.nexus.visible = s.nexusGlow.visible = s.nexusRing.visible = k <= 0; s.shards.forEach(function (sh) { sh.o.visible = k > 0; if (k > 0) { sh.o.position.set(sh.v.x * k * 1.0, 12 + sh.v.y * k - 4 * k * k * 6, -60 + sh.v.z * k); sh.o.rotation.x += 0.08; sh.o.rotation.y += 0.06; } }); s.shock.material.opacity = k > 0 && k < 1.2 ? 0.8 * (1 - k / 1.2) : 0; s.shock.scale.setScalar(1 + k * 70); }
  };

  /* ---------- cutscene: inti ---------- */
  let ui = null, subEl, whoEl, titleEl, skipEl;
  function buildUI() {
    if (ui) return; ui = document.createElement('div'); ui.id = 'cutUI';
    ui.innerHTML = '<div class="bar top"></div><div class="bar bot"></div><div id="cutTitle"></div><div id="cutSub"></div><button id="cutSkip" type="button">LEWATI ▶▶</button>';
    document.body.appendChild(ui); subEl = $('cutSub'); titleEl = $('cutTitle'); skipEl = $('cutSkip');
    skipEl.addEventListener('click', function () { S.endCut(true); }); skipEl.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    window.addEventListener('keydown', function (e) { if (S.cut.active && (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter')) S.endCut(true); });
  }
  const vec = function (a) { return new T.Vector3(a[0], a[1], a[2]); };
  function origin(o) {
    const C = S.C, P = C.Player;
    if (!o || o === 'p') return { p: new T.Vector3(P.pos.x, P.pos.y, P.pos.z), h: P.heading || 0 };
    if (o === 's') return { p: ST.clone(), h: 0 };
    if (o === 'm') { const m = S.bossM || S.cut.lastBoss; return m ? { p: m.pos.clone(), h: m.heading } : { p: P.pos.clone(), h: 0 }; }
    if (o.indexOf('n:') === 0) { const n = C.NPCs.byId(o.slice(2)); return n ? { p: n.pos.clone(), h: n.heading } : { p: P.pos.clone(), h: 0 }; }
    if (o.indexOf('sp:') === 0) { const q = S.sitePos(o.slice(3)); return q ? { p: new T.Vector3(q.x, q.y, q.z), h: 0 } : { p: P.pos.clone(), h: 0 }; }
    return { p: P.pos.clone(), h: 0 };
  }
  function rot(v, h) { const s = Math.sin(h), c = Math.cos(h); return new T.Vector3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c); }
  const camV = new T.Vector3(), lookV = new T.Vector3();
  function camPose(sh, k) {
    const o = origin(sh.o), cam = sh.cam || {}, e = ease(k), useRot = sh.o !== 's' && sh.o !== undefined || sh.o === undefined;
    if (cam.orb) {
      const a = lerp(cam.orb.a0, cam.orb.a1, k), r = lerp(cam.orb.r0 == null ? cam.orb.r : cam.orb.r0, cam.orb.r, e), h = lerp(cam.orb.h0 == null ? cam.orb.h : cam.orb.h0, cam.orb.h, e);
      camV.set(o.p.x + Math.sin(a) * r, o.p.y + h, o.p.z + Math.cos(a) * r); lookV.set(o.p.x, o.p.y + (cam.orb.lh == null ? 1.4 : cam.orb.lh), o.p.z); return;
    }
    const a = vec(cam.a || [0, 3, 8]), b = vec(cam.b || cam.a || [0, 3, 8]), la = vec(cam.la || [0, 1.6, 0]), lb = vec(cam.lb || cam.la || [0, 1.6, 0]);
    const p = a.clone().lerp(b, e), l = la.clone().lerp(lb, e);
    if (useRot) { p.copy(rot(p, o.h)); l.copy(rot(l, o.h)); }
    camV.copy(o.p).add(p); lookV.copy(o.p).add(l);
  }
  S.cutscene = function (id, done) {
    const def = CUTS[id]; if (!def) { if (done) done(); return; }
    if (S.cut.active) { S.cutQueue.push([id, done]); return; }
    const C = S.C; if (C.UI.modal) { if (C.UI.modal === 'storylog') S.closeLog(); else C.UI.setModal(null); }
    buildUI(); const cu = S.cut; Object.assign(cu, { active: true, id: id, def: def, t: 0, i: -1, done: done, total: def.shots.reduce(function (a, s) { return a + s.d; }, 0), stage: {}, aura: !!def.aura, lastBoss: S.bossM });
    document.body.classList.add('cutscene'); ui.classList.add('on'); subEl.innerHTML = ''; titleEl.classList.remove('on'); titleEl.innerHTML = '';
    if (def.stage) { const s = buildStage(); s.g.visible = true; const sc = C.Game.scene; cu.sv = { bg: sc.background && sc.background.getHex(), fc: sc.fog && sc.fog.color.getHex(), fn: sc.fog && sc.fog.near, ff: sc.fog && sc.fog.far }; if (sc.background && sc.background.setHex) sc.background.setHex(0x0a0e28); if (sc.fog) { sc.fog.color.setHex(0x141a3c); sc.fog.near = 200; sc.fog.far = 900; } s.vey.group.visible = false; s.shards.forEach(function (x) { x.o.visible = false; }); s.nexus.visible = s.nexusGlow.visible = s.nexusRing.visible = true; s.dark.position.x = -80; s.corona.material.opacity = 0; s.corona2.material.opacity = 0; }
    if (def.mood) S.music(def.mood);
    if (def.hidePlayer && C.Player.model) { cu.ph = true; C.Player.model.visible = false; }
    C.Game.camOverride = S.camOverride; C.Input && (C.Input.attackHeld = false);
    S.freezeMons(true);
    clearTimeout(cu.wd); cu.wd = setTimeout(function () { if (S.cut.active && S.cut.id === id) S.endCut(false); }, (cu.total + 6) * 1000);
    if (def.start) { try { def.start(); } catch (e) { console.warn(e); } }
  };
  S.freezeMons = function (on) { for (const m of S.C.Monsters.list) { if (!m.dead && (m.def.story || m.sq != null)) { if (on) { m._st = m.stunT; m.stunT = 999; } else if (m._st != null) { m.stunT = 0; m._st = null; } } } };
  S.camOverride = function (dt) {
    const cu = S.cut; if (!cu.active) return false; const G = S.C.Game;
    const sh = cu.def.shots[Math.max(0, cu.i)]; if (!sh) return false;
    camPose(sh, Math.min(1, cu.st / sh.d));
    G.camera.position.copy(camV); G.camera.lookAt(lookV); if (sh.fov && G.camera.fov !== sh.fov) { G.camera.fov = sh.fov; G.camera.updateProjectionMatrix(); }
    return true;
  };
  S.cutUpdate = function (dt) {
    const cu = S.cut; if (!cu.active) { if (S.cutQueue.length && !S.C.UI.modal && !S.C.Stats.dead) { const q = S.cutQueue.shift(); S.cutscene(q[0], q[1]); } return; }
    try {
      cu.t += dt; let acc = 0, idx = cu.def.shots.length - 1;
      for (let i = 0; i < cu.def.shots.length; i++) { if (cu.t < acc + cu.def.shots[i].d) { idx = i; break; } acc += cu.def.shots[i].d; }
      cu.st = cu.t - acc;
      if (cu.t >= cu.total) { S.endCut(false); return; }
      if (idx !== cu.i) { cu.i = idx; const sh = cu.def.shots[idx]; if (sh.sub) subEl.innerHTML = '<b>' + sh.sub[0] + '</b>' + sh.sub[1]; else if (!sh.keepSub) subEl.innerHTML = ''; if (sh.title) { titleEl.innerHTML = sh.title; titleEl.classList.add('on'); } else titleEl.classList.remove('on'); if (sh.sfx && S.C.Audio) sh.sfx.split(',').forEach(function (n) { S.C.Audio.sfx(n, 0.9); }); if (sh.on) sh.on(cu); if (sh.shake) S.shake(sh.shake, 0.8); if (sh.flash) VF().flash(sh.flash, 0.3, 0.5); }
      const sh = cu.def.shots[cu.i]; if (sh.each) sh.each(Math.min(1, cu.st / sh.d), dt, cu);
      if (cu.def.stage) S.stageAnim(cu.t);
      S.C.Stats.iframe = 2;
    } catch (e) { console.warn('cutscene error', e); S.endCut(false); }
  };
  S.endCut = function (skipped) {
    const cu = S.cut; if (!cu.active) return; cu.active = false; clearTimeout(cu.wd);
    const C = S.C, G = C.Game;
    try { if (cu.def.fin) cu.def.fin(skipped); } catch (e) { console.warn(e); }
    /* V2.0: model sementara cutscene (mis. Veyrath 'veyrath_appear') dulu TIDAK dihapus -> replika kaku di arena. */
    try { if (cu.tmp && cu.tmp.group) { const tg = cu.tmp.group; if (tg.parent) tg.parent.remove(tg); tg.traverse(function (o) { if (o.geometry && o.geometry.userData && o.geometry.userData.own === false) return; if (o.geometry) { try { o.geometry.dispose(); } catch (e) { } } }); } cu.tmp = null; } catch (e) { console.warn(e); }
    document.body.classList.remove('cutscene'); if (ui) { ui.classList.remove('on'); titleEl.classList.remove('on'); }
    if (cu.def.stage && stage) { stage.g.visible = false; const sc = G.scene; if (cu.sv && sc.background && cu.sv.bg != null) sc.background.setHex(cu.sv.bg); if (sc.fog && cu.sv && cu.sv.fc != null) { sc.fog.color.setHex(cu.sv.fc); sc.fog.near = cu.sv.fn; sc.fog.far = cu.sv.ff; } S.syncEnv(true); }
    if (cu.ph && C.Player.model) C.Player.model.visible = true;
    G.camOverride = null; if (J.CameraRig) J.CameraRig.first = true; if (G.camera.fov !== 62 && G.camera.userData.fov0) { G.camera.fov = G.camera.userData.fov0; G.camera.updateProjectionMatrix(); }
    S.freezeMons(false);
    const d = cu.done; cu.done = null;
    if (!(S.C.Combat.element in S.C.ELEMENTS)) S.C.Combat.setElement('fire');
    if (d) { try { d(); } catch (e) { console.warn(e); } }
    S.save();
  };
  /* kartu judul bab (tanpa mengunci kontrol) */
  S.chapterCard = function (n, title, sub) {
    buildUI(); const el = titleEl; if (S.cut.active) return;
    const box = document.createElement('div'); box.id = 'chCard'; box.style.cssText = 'position:fixed;left:0;right:0;top:30%;z-index:35;text-align:center;pointer-events:none;color:#ffe9b0;font:900 clamp(20px,5.5vw,40px) system-ui;letter-spacing:.2em;text-shadow:0 0 26px #ffb52e,0 3px 8px #000;opacity:0;transition:opacity 1s';
    box.innerHTML = '<div style="font-size:.38em;letter-spacing:.4em;color:#cfe4ff">BAB ' + n + '</div>' + title + '<div style="font-size:.36em;letter-spacing:.2em;margin-top:8px;color:#cfe4ff;font-weight:600">' + (sub || '') + '</div>';
    document.body.appendChild(box); requestAnimationFrame(function () { box.style.opacity = 1; }); setTimeout(function () { box.style.opacity = 0; }, 3600); setTimeout(function () { box.remove(); }, 4800);
    if (S.C.Audio) S.chime(260);
  };

  /* ---------- efek bantu ---------- */
  function spiral(color, up, r, n) { const P = S.C.Player.pos, v = VF(); for (let i = 0; i < n; i++) { const a = Math.random() * TAU; v.emit({ x: P.x + Math.cos(a) * r, y: P.y + 0.2, z: P.z + Math.sin(a) * r, vx: -Math.sin(a) * 2, vz: Math.cos(a) * 2, vy: up * (0.6 + Math.random()), life: 1.2, s0: 0.5, s1: 0.04, c0: color, c1: 0xffffff }); } }
  function pillar(color) { const P = S.C.Player.pos, v = VF(); v.burst(P.x, P.y + 0.5, P.z, { n: 50, speed: 9, life: 1.2, s0: 1.2, s1: 0.05, c0: color, c1: 0xffffff }); v.ringWave(P.x, P.z, 1, 14, color, 1.2); v.flash('#fff', 0.28, 0.5); S.shake(0.25, 0.8); }
  const L = function (w, t) { return [w, t]; };

  /* ---------- 9 cutscene wajib ---------- */
  S.defCut('prologue', { stage: true, mood: 'calm', hidePlayer: true, shots: [
    { d: 6, cam: { a: [0, 30, 60], b: [0, 18, 20], la: [0, 12, -60], lb: [0, 12, -60] }, o: 's', sub: L('NARATOR', 'Dahulu kala, dunia Aetheria hidup dalam keseimbangan, dijaga oleh Eternal Nexus, jantung seluruh elemen.'), title: '' },
    { d: 6, o: 's', cam: { a: [-34, 6, -10], b: [-10, 9, -26], la: [-20, 8, -44], lb: [-20, 8, -44] }, sub: L('NARATOR', 'Dua kekuatan tertinggi menjaganya. Solara, penjaga cahaya, kehidupan, dan harapan.'), sfx: 'charge', on: function () { S.chime(392); } },
    { d: 5, o: 's', cam: { a: [34, 6, -10], b: [10, 9, -26], la: [20, 8, -44], lb: [20, 8, -44] }, sub: L('NARATOR', 'Dan Umbra, penjaga kegelapan, rahasia, dan keseimbangan dunia.'), mood: 'dark', on: function () { S.music('dark'); } },
    { d: 5, o: 's', cam: { a: [0, 12, -10], b: [0, 14, -26], la: [0, 12, -50], lb: [0, 12, -50] }, sub: L('NARATOR', 'Keduanya bukan musuh. Mereka dua sisi dari satu kekuatan yang sama.'), on: function () { S.music('calm'); } },
    { d: 5, o: 's', cam: { a: [0, 3, 10], b: [0, 4, -8], la: [0, 3, -24], lb: [0, 3, -24] }, sub: L('NARATOR', 'Para kesatria legendaris, Seraphiel dan Nocthar, bersumpah melindungi keseimbangan itu.') },
    { d: 6, o: 's', cam: { a: [0, 20, -40], b: [0, 14, -70], la: [0, 14, -112], lb: [0, 16, -112] }, sub: L('NARATOR', 'Namun Veyrath, makhluk kehampaan, menginginkan Eternal Nexus. Ia membisikkan kecurigaan di antara kedua penjaga.'), shake: 0.15, sfx: 'rumble', mood: 'tense',
      on: function () { S.music('tense'); stage.vey.group.visible = true; stage.vey.group.position.y = -10; }, each: function (k) { stage.vey.group.position.y = lerp(-10, 12, ease(k)); S.cut.stage.discord = k > 0.4; } },
    { d: 6, o: 's', cam: { a: [0, 12, 30], b: [0, 40, 10], la: [0, 50, -170], lb: [0, 66, -170] }, sub: L('NARATOR', 'Cahaya dan bayangan saling menyerang. Gerhana Agung pun tiba, menelan matahari.'), sfx: 'rumble', each: function (k) { S.cut.stage.eclipse = k; S.cut.stage.discord = true; } },
    { d: 6, o: 's', cam: { a: [0, 20, 40], b: [0, 14, 18], la: [0, 12, -60], lb: [0, 12, -60] }, sub: L('NARATOR', 'Eternal Nexus hancur berkeping-keping. Pulau kehilangan energinya, monster mengamuk, para Guardian menghilang.'), flash: '#fff', shake: 0.4, sfx: 'boom,crack', mood: 'epic', on: function () { S.music('epic'); S.cut.stage.eclipse = 1; }, each: function (k) { S.cut.stage.shatter = k * 1.6; } },
    { d: 5, o: 's', cam: { a: [0, 8, 24], b: [0, 6, 6], la: [0, 5, -24], lb: [0, 5, -30] }, sub: L('NARATOR', 'Seraphiel dan Nocthar berusaha menghentikannya... lalu lenyap bersama bencana itu.'), each: function (k) { stage.ser.group.position.z = lerp(-24, -50, k); stage.noc.group.position.z = lerp(-24, -50, k); S.cut.stage.shatter = 1.6; } },
    { d: 6, o: 's', cam: { a: [0, 40, 40], b: [0, 60, 80], la: [0, 10, -60], lb: [0, 10, -60] }, sub: L('NARATOR', 'Ribuan tahun kemudian, seorang pengelana tanpa sengaja tersambung dengan kekuatan yang telah hilang...'), mood: 'calm', on: function () { S.music('calm'); } },
    { d: 6, o: 's', cam: { a: [0, 50, 90], b: [0, 50, 90], la: [0, 50, -100], lb: [0, 50, -100] }, title: 'THE LOST DUALITY<small>Dunia Aetheria — Kisah Dimulai</small>', sub: ['', ''], sfx: 'charge', on: function () { S.chime(262); } }
  ], fin: function () { S.st.prologue = true; S.st.cuts.prologue = true; } });

  S.defCut('wake', { mood: 'calm', aura: true, shots: [
    { d: 5, o: 'p', cam: { a: [3, 1, 4], b: [1.4, 1.4, 3], la: [0, 1.2, 0], lb: [0, 1.6, 0] }, sub: L('???', 'Bangunlah... energi itu memanggilmu, Pengelana.'), sfx: 'charge', each: function () { spiral(0x8fe0ff, 2, 1.4, 2); } },
    { d: 5, o: 'p', cam: { orb: { a0: 0, a1: 3.2, r: 4.2, h: 2, lh: 1.4 } }, sub: L('SUARA ELDRIC', 'Aku merasakan gelombang itu dari kejauhan. Kau membawa sesuatu yang telah lama hilang.'), on: function () { pillar(0x8fe0ff); S.chime(330); } },
    { d: 4, o: 'p', cam: { a: [0, 14, 12], b: [0, 22, 24], la: [0, 1, 0], lb: [0, 2, 0] }, sub: L('SUARA ELDRIC', 'Temui aku di hutan kecil di utara. Cepat... sebelum energi itu menarik yang lain.') }
  ], fin: function () { S.st.cuts.wake = true; } });

  /* V2.1.0: Eldric memanggil pemain setelah misi dasar selesai / level 10 (menggantikan 'wake' di awal permainan) */
  function eldricBeam(k) { const n = S.C.NPCs.byId('eldric'), v = VF(); if (!n || !v) return; if (Math.random() < 0.5) v.emit({ x: n.pos.x + (Math.random() - 0.5) * 1.2, y: n.pos.y + 0.3, z: n.pos.z + (Math.random() - 0.5) * 1.2, vx: 0, vy: 6 + Math.random() * 4, vz: 0, life: 1.4, s0: 0.5, s1: 0.05, c0: 0x8fe0ff, c1: 0x3a6aff }); if (n.model && n.model.rig && n.model.rig.armR) n.model.rig.armR.rotation.x = -2.6 * Math.min(1, k * 3); }
  S.defCut('eldric_call', { mood: 'calm', aura: true, shots: [
    { d: 4, o: 'p', cam: { a: [3, 1.2, 4], b: [1.6, 1.5, 3], la: [0, 1.2, 0], lb: [0, 1.6, 0] }, sub: L('???', 'Pengelana... kau sudah cukup kuat sekarang. Dengarkan aku.'), sfx: 'charge', each: function () { spiral(0x8fe0ff, 2, 1.4, 2); } },
    { d: 5, o: 'n:eldric', cam: { orb: { a0: 0.6, a1: 1.6, r: 7, h: 2.6, lh: 2.2 } }, sub: L('ELDRIC', 'Di hutan kecil utara, ada sesuatu yang harus kau ketahui. Nexus bergetar karenamu.'), on: function () { S.chime(330); }, each: function (k) { eldricBeam(k); } },
    { d: 4, o: 'p', cam: { orb: { a0: 0, a1: 2.4, r: 4.2, h: 2, lh: 1.4 } }, sub: L('ELDRIC', 'Ikuti cahaya biru itu. Aku menunggumu... jangan terlalu lama.'), on: function () { pillar(0x8fe0ff); } }
  ], fin: function () { S.st.cuts.eldric_call = true; } });

  S.defCut('elemental_rise', { mood: 'epic', aura: true, shots: [
    { d: 5, o: 'p', cam: { orb: { a0: 0, a1: 2.4, r: 5, h: 1.8, lh: 1.4 } }, sub: L('LYRA', 'Lihat... keenam elemen berputar mengelilingimu. Mereka mengenali darahmu!'), each: function () { const cols = [0xff5a2a, 0x3ba7ff, 0xb08a4a, 0x8fe3b8, 0xffe14a, 0x8fe0ff]; spiral(cols[(Math.random() * 6) | 0], 1.5, 1.6, 3); } },
    { d: 5, o: 'p', cam: { orb: { a0: 2.4, a1: 5, r: 3, r0: 5, h: 1.2, h0: 1.8, lh: 1.6 } }, sub: L('LYRA', 'Energi elemenmu naik! Pertahananmu juga menguat.'), on: function () { pillar(0xffffff); S.chime(392); }, shake: 0.2, each: function () { spiral(0xffffff, 3, 1.0, 3); } },
    { d: 3, o: 'p', cam: { a: [0, 2, 6], b: [0, 3, 8], la: [0, 2.6, 0], lb: [0, 3.4, 0] }, sub: L('LYRA', 'Elemen barumu menanti di Kuil Kuno. Ayo!') }
  ], fin: function () { const St = S.C.Stats; St.addExp(150); S.C.UI.toast('Kebangkitan Elemen: +150 EXP', 'good'); S.st.cuts.rise = true; } });

  S.defCut('guardian_meet', { mood: 'tense', shots: [
    { d: 5, o: 'sp:f_sanct', cam: { a: [0, 4, 22], b: [0, 6, 12], la: [0, 5, 0], lb: [0, 8, 0] }, sub: L('SUARA KUNO', 'Siapa... yang membangunkan penjaga batu ini...?'), sfx: 'rumble', shake: 0.15, on: function () { if (S.props.statue) S.props.statue.wake(); } },
    { d: 5, o: 'sp:f_sanct', cam: { a: [8, 3, 10], b: [4, 4, 6], la: [0, 6, 0], lb: [0, 8, 0] }, sub: L('GUARDIAN AETHON', 'Pembawa keseimbangan... atau pembawa kehancuran? Buktikan lewat ujianku.'), flash: '#fff', sfx: 'roar' },
    { d: 3, o: 'p', cam: { a: [0, 2, -4], b: [0, 2.2, -6], la: [0, 1.5, 6], lb: [0, 1.8, 10] }, sub: L('ELDRIC', 'Hadapi ia, Nak. Itulah cara Guardian menguji hati.') }
  ], fin: function () { S.st.cuts.guardian = true; } });

  function awaken(id, color, other, name, line1, line2, npc) {
    S.defCut(id + '_awaken', { mood: id === 'shadow' ? 'dark' : 'light', aura: true, shots: [
      { d: 5, o: 'n:' + npc, cam: { a: [2, 1.6, 5], b: [0.6, 1.8, 3], la: [0, 1.6, 0], lb: [0, 1.8, 0] }, sub: L(name, line1) },
      { d: 4, o: 'p', cam: { orb: { a0: 0, a1: 2, r: 5, h: 2, lh: 1.4 } }, sub: L(name, line2), each: function () { spiral(color, 1.2, 1.6, 4); spiral(other, 0.5, 1.2, 1); } },
      { d: 4, o: 'p', cam: { orb: { a0: 2, a1: 4.4, r0: 5, r: 3.2, h0: 2, h: 1.0, lh: 1.7 } }, sub: L('', ''), sfx: 'charge,boom', on: function () { pillar(color); S.chime(id === 'light' ? 523 : 196); S.grantElement(id); }, each: function () { spiral(color, 3, 1.0, 5); } },
      { d: 4, o: 'p', cam: { a: [0, 1.8, 4.4], b: [0, 2.2, 3.6], la: [0, 1.5, 0], lb: [0, 2.2, 0] }, sub: L('SISTEM', 'Elemen ' + (id === 'light' ? 'CAHAYA' : 'BAYANGAN') + ' telah bangkit! Pilih lewat bar elemen.'), each: function () { spiral(color, 2, 0.9, 2); } }
    ], fin: function () { if (!S.st.el[id]) S.grantElement(id); S.st.cuts[id] = true; } });
  }
  awaken('shadow', 0x7a2cff, 0x2a0a5a, 'NOCTHAR', 'Bayangan bukan kegelapan yang harus dibasmi. Ia adalah tempat cahaya beristirahat.', 'Terimalah warisan Umbra. Biarkan bayangan menjadi sayapmu.', 'nocthar');
  awaken('light', 0xffd35a, 0xffffff, 'SERAPHIEL', 'Cahaya sejati tak membakar. Ia menerangi tanpa menghapus bayangan.', 'Terimalah warisan Solara. Biarkan cahaya menjadi perisaimu.', 'seraphiel');

  S.defCut('veyrath_appear', { mood: 'tense', shots: [
    { d: 4, o: 'sp:e_altar', cam: { a: [0, 5, 18], b: [0, 6, 10], la: [0, 4, 0], lb: [0, 4, 0] }, sub: L('SISTEM', 'Eternal Nexus menyala kembali... dan sesuatu merespons dari kehampaan.'), sfx: 'rumble', shake: 0.2, on: function () { const o = S.props.altar; if (o) o.setOn(true); S.st.flags.altar_on = true; } },
    { d: 5, o: 'sp:e_mid', cam: { a: [0, 4, 26], b: [0, 12, 16], la: [0, 8, -4], lb: [0, 12, -4] }, sub: L('VEYRATH', 'Akhirnya... penjaga terakhir datang menyerahkan Nexus kepadaku.'), flash: '#a0f', sfx: 'roar,boom', mood: 'epic', on: function (cu) { const T_ = S.BOSSES.veyrath.build(); cu.tmp = T_; T_.group.scale.setScalar(2.0); const p = S.sitePos('e_mid'); T_.group.position.set(p.x, p.y - 12, p.z - 4); S.C.Game.scene.add(T_.group); S.music('epic'); }, each: function (k, dt, cu) { if (!cu.tmp) return; const p = S.sitePos('e_mid'); cu.tmp.group.position.y = lerp(p.y - 12, p.y, ease(k)); cu.tmp.parts.crown.rotation.y += 0.05; cu.tmp.parts.ring1.rotation.x += 0.05; } },
    { d: 5, o: 'sp:e_mid', cam: { a: [-6, 3, 12], b: [-2, 4, 8], la: [0, 6, -4], lb: [0, 8, -4] }, sub: L('VEYRATH', 'Cahaya dan bayangan hanyalah budak keseimbangan. Aku akan menghapus keduanya!'), shake: 0.25, each: function (k, dt, cu) { if (cu.tmp) cu.tmp.parts.crown.rotation.y += 0.06; } },
    { d: 3, o: 'p', cam: { a: [0, 2, -4], b: [0, 2.2, -6], la: [0, 1.6, 8], lb: [0, 2.6, 14] }, sub: L('KAMU', 'Keseimbangan bukan rantai. Ia adalah rumah. Aku akan menjaganya!') }
  ], fin: function () { const x = S.cut.shots; if (S._tmpVey) { } } });

  S.defCut('duality', { mood: 'epic', aura: true, shots: [
    { d: 4, o: 'p', cam: { a: [0, 1.4, 5], b: [0, 1.0, 3.2], la: [0, 1, 0], lb: [0, 1.4, 0] }, sub: L('KAMU', '...Aku tak akan menyerah. Tidak di sini!'), shake: 0.2, sfx: 'rumble' },
    { d: 5, o: 'p', cam: { orb: { a0: 0, a1: 3, r: 6, h: 3, lh: 2 } }, sub: L('SERAPHIEL & NOCTHAR', 'Pengelana... terimalah kami berdua. Cahaya dan bayangan, menyatu dalam dirimu!'), each: function () { spiral(0xffd35a, 2, 1.6, 3); spiral(0x7a2cff, 2, 1.6, 3); } },
    { d: 4, o: 'p', cam: { orb: { a0: 3, a1: 5.4, r0: 6, r: 3.5, h0: 3, h: 1.2, lh: 2.2 } }, sub: L('', ''), flash: '#fff', sfx: 'charge,boom', on: function () { pillar(0xe0b8ff); S.chime(440); S.grantElement('duality'); S.st.cos.crown = true; }, each: function () { spiral(0xffd35a, 3, 1, 4); spiral(0x7a2cff, 3, 1.3, 4); } },
    { d: 4, o: 'p', cam: { a: [0, 1.6, 5], b: [0, 2.4, 4], la: [0, 1.6, 0], lb: [0, 2.6, 0] }, sub: L('SISTEM', 'DUALITY AWAKENING! Kekuatan cahaya dan bayangan menyatu.'), each: function () { spiral(0xe0b8ff, 2, 1, 3); } }
  ], fin: function () { const St = S.C.Stats; if (!S.st.el.duality) S.grantElement('duality'); S.st.cos.crown = true; St.hp = St.maxHp; St.mp = St.maxMp; S.st.cuts.duality = true; } });

  S.defCut('ending', { stage: false, mood: 'light', aura: true, shots: [
    { d: 6, o: 'sp:nexus', cam: { a: [0, 6, 22], b: [0, 14, 14], la: [0, 6, 0], lb: [0, 16, 0] }, sub: L('NARATOR', 'Eternal Nexus bersinar kembali. Keseimbangan Aetheria pulih.'), flash: '#fff', sfx: 'charge,boom', on: function () { S.chime(392); if (S.props.nexus) S.props.nexus.setHealed(true); S.st.flags.nexus_healed = true; }, each: function () { const p = S.sitePos('nexus'); VF().emit({ x: p.x + (Math.random() - 0.5) * 3, y: p.y + 3, z: p.z + (Math.random() - 0.5) * 3, vy: 8, life: 2, s0: 0.9, s1: 0.1, c0: 0xffe9a0, c1: 0xffffff }); } },
    { d: 5, o: 'sp:nexus', cam: { a: [0, 40, 60], b: [0, 90, 120], la: [0, 10, 0], lb: [0, 0, 80] }, sub: L('NARATOR', 'Pulau-pulau mulai pulih, dan monster-monster kembali tenang.'), mood: 'calm', on: function () { S.music('calm'); } },
    { d: 4, o: 'n:eldric', cam: { a: [1.4, 1.6, 3], b: [0.6, 1.7, 2.2], la: [0, 1.6, 0], lb: [0, 1.7, 0] }, sub: L('ELDRIC', 'Aku telah menunggu ribuan tahun untuk melihat hari ini. Terima kasih, Nak.') },
    { d: 4, o: 'n:lyras', cam: { a: [1.4, 1.6, 3], b: [0.6, 1.7, 2.2], la: [0, 1.6, 0], lb: [0, 1.7, 0] }, sub: L('LYRA', 'Semua data bergetar selaras! Aku akan mencatat kisah ini selamanya!') },
    { d: 4, o: 'n:kaelen', cam: { a: [1.4, 1.6, 3], b: [0.6, 1.7, 2.2], la: [0, 1.6, 0], lb: [0, 1.7, 0] }, sub: L('KAELEN', '...Kau menang. Aku akan berdiri di sisimu bila kegelapan datang lagi.') },
    { d: 5, o: 'p', cam: { orb: { a0: 0, a1: 2.5, r: 5, h: 2.2, lh: 1.6 } }, sub: L('SERAPHIEL & NOCTHAR', 'Kami mengakuimu, Penjaga Duality. Jagalah keseimbangan itu.'), each: function () { spiral(0xffd35a, 1.5, 1.4, 2); spiral(0x7a2cff, 1.5, 1.4, 2); } },
    { d: 7, o: 'sp:nexus', cam: { a: [0, 30, 70], b: [0, 60, 110], la: [0, 20, 0], lb: [0, 40, 0] }, title: 'THE LOST DUALITY<small>THE BALANCE HAS BEEN RESTORED.</small>', sub: ['', ''], on: function () { S.chime(262); } }
  ], fin: function () { S.st.ended = true; S.st.cuts.ending = true; S.st.cos.halo = true; if (S.onEnding) S.onEnding(); } });

  /* ---------- dialog & fase boss ---------- */
  const LINES = {
    veyrath: { spawn: 'Kalian tak akan mengembalikan keseimbangan yang sudah hancur!', death: 'Mustahil... kehampaan... tak boleh... padam...', p2: 'Rasakan kehampaan yang sebenarnya!', p3: 'CAHAYA... BAYANGAN... KUHANCURKAN KEDUANYA!' },
    voidwarden: { spawn: 'Kehampaan menjaga rahasia bayangan. Mundur!', death: 'Bayangan... mengakuimu.' },
    radiant: { spawn: 'Hanya hati yang jernih boleh menyentuh cahaya ini.', death: 'Cahaya... memilihmu.' },
    ancient: { spawn: 'Buktikan dirimu, pembawa keseimbangan!', death: 'Kau... layak. Catatan itu milikmu.' },
    gatekeeper: { spawn: 'Gerbang ini tak akan terbuka bagi yang lemah.', death: 'Gerbang... terbuka...' },
    lostguard: { spawn: 'Energi... terlalu... liar... mundur!', death: 'Terima kasih... aku bebas.' },
    warden: { spawn: 'GRRRR...', death: '...' }, shadecl: { spawn: 'Aku adalah gema kehampaan!', death: 'Gema pun... memudar.' }
  };
  S.bossLine = function (id, evt) { const l = LINES[id] && LINES[id][evt]; if (l) S.bark(S.BOSSES[id].name, l, 3.6); };
  S.bossPhase = function (m, ph) {
    const B = m.def.sb, p = m.pos; S.shake(0.35, 0.8); VF().ringWave(p.x, p.z, 2, 24, B.tint, 1.0); VF().flash('#fff', 0.2, 0.3); if (S.C.Audio) S.C.Audio.sfx('roar', 0.9);
    if (m.bossId === 'veyrath') {
      m.sb.riseT = ph === 2 ? 2.5 : 8; m.riseT = m.sb.riseT; S.bossLine('veyrath', ph === 2 ? 'p2' : 'p3');
      if (ph === 2) { S.arenaShift(); m.mats.forEach(function (mt) { if (mt.emissive) { mt.emissive.setHex(0x500a20); mt.userData.be = 0x500a20; } }); }
      if (ph === 3) { setTimeout(function () { if (S.bossM === m && !m.dead) { S.cutscene('duality', function () { m.sb.riseT = 1.5; m.riseT = 1.5; }); } }, 900); }
    } else if (B.title) { S.bark(B.name, ph === 2 ? 'Kau lebih kuat dari dugaanku!' : 'Aku belum selesai!'); }
    if (ph >= 2 && m.hp < m.maxHp) { m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.02); }
  };
  S.arenaShift = function () {
    const R = S.REALMS.eclipse, g = S.realmG.eclipse, v = VF(); if (!g) return;
    const ring = new T.Mesh(new T.TorusGeometry(R.R - 6, 0.5, 8, 60), new T.MeshBasicMaterial({ color: 0xff3a6a, transparent: true, opacity: 0.8, blending: T.AdditiveBlending })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.3; g.add(ring); S.arenaRing = ring;
    S.zones = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, x = R.cx + Math.cos(a) * 36, z = R.cz + Math.sin(a) * 36; S.zones.push({ x: x, z: z, r: 5, t: 0, life: 60 }); v.telegraph('circle', x, z, 5, 0, 2); }
    S.C.UI.toast('Kehampaan menyebar! Hindari zona merah.', 'warn');
  };
  S.zoneTick = function (dt) {
    if (!S.zones || !S.zones.length) return; const P = S.C.Player.pos, v = VF();
    for (let i = S.zones.length - 1; i >= 0; i--) { const z = S.zones[i]; z.life -= dt; z.t -= dt; if (z.t <= 0) { z.t = 0.35; v.emit({ x: z.x + (Math.random() - 0.5) * z.r, y: 14.5, z: z.z + (Math.random() - 0.5) * z.r, vy: 4, life: 1, s0: 1, s1: 0.1, c0: 0xff3a6a, c1: 0x7a1aff }); if (z.hit == null) z.hit = 0; if (hyp(P.x - z.x, P.z - z.z) < z.r && !S.C.Stats.dead) { z.hit++; S.C.Stats.hurt(8 + S.C.Stats.level); } } if (z.life <= 0) S.zones.splice(i, 1); }
  };
  const cu0 = S.cutUpdate; S.cutUpdate = function (dt) { cu0(dt); try { S.zoneTick(dt); } catch (e) { } if (S.arenaRing) S.arenaRing.rotation.z += dt * 0.4; };
})();
