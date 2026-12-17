/* story_boss2.js - V1.3.0 Boss Overhaul: infrastruktur (efek, audio sintetis, musik boss, lingkungan),
   tekstur prosedural, model & animasi Shadow / Light / Void, transformasi fase, penguatan statistik. */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, S = J.Story;
  if (!S || !S.H) return;
  const H = S.H, hyp = Math.hypot, TAU = Math.PI * 2, rnd = H.rnd, mat = H.mat, glow = H.glow, mesh = H.mesh;
  const VF = function () { return J.VFX; };
  const B2 = S.B2 = {};

  /* ---------- daftar efek (satu loop, dibersihkan otomatis) ---------- */
  const fxl = [];
  B2.fx = function (fn, tag) { fn.tag = tag || null; fxl.push(fn); return fn; };
  B2.fxUpdate = function (dt) { for (let i = fxl.length - 1; i >= 0; i--) { let done = true; try { done = fxl[i](dt); } catch (e) { console.warn('fx', e); } if (done) fxl.splice(i, 1); } };
  B2.clearFx = function () {
    for (let i = fxl.length - 1; i >= 0; i--) { const f = fxl[i]; try { if (f.cleanup) f.cleanup(); } catch (e) { } }
    fxl.length = 0; B2.envRestore(); B2.overlay(null); B2.setGrav(0);
    (B2.objs || []).slice().forEach(function (o) { B2.kill(o); }); B2.objs = [];
    (B2.clones || []).forEach(function (c) { if (c && !c.dead) S.removeMon(c); }); B2.clones = [];
  };
  /* objek 3D sementara (otomatis dibuang) */
  B2.objs = [];
  B2.add = function (o, life) { J.Game.scene.add(o); o.userData.life = life == null ? 99 : life; B2.objs.push(o); return o; };
  B2.kill = function (o) {
    if (o.parent) o.parent.remove(o);
    o.traverse(function (c) { if (c.material && !c.material.userData.shared) { if (c.material.map && c.material.map.userData && c.material.map.userData.own) c.material.map.dispose(); c.material.dispose(); } if (c.geometry && c.geometry.userData && c.geometry.userData.own) c.geometry.dispose(); });
    const i = B2.objs.indexOf(o); if (i >= 0) B2.objs.splice(i, 1);
  };
  B2.objTick = function (dt) { for (let i = B2.objs.length - 1; i >= 0; i--) { const o = B2.objs[i]; o.userData.life -= dt; if (o.userData.life <= 0) B2.kill(o); } };

  /* ---------- lingkungan (langit/kabut) sementara ---------- */
  let envBak = null;
  B2.env = function (bg, fog, near, far) {
    const sc = J.Game.scene; if (!envBak) envBak = { bg: sc.background && sc.background.getHex ? sc.background.getHex() : null, fc: sc.fog ? sc.fog.color.getHex() : null, fn: sc.fog ? sc.fog.near : 0, ff: sc.fog ? sc.fog.far : 0 };
    B2.envT = { bg: bg, fog: fog, near: near, far: far };
  };
  B2.envRestore = function () { B2.envT = null; B2.envBack = !!envBak; };
  B2.envTick = function (dt) {
    const sc = J.Game.scene, k = Math.min(1, dt * 1.6); let tg = B2.envT;
    if (!tg && B2.envBack && envBak) {   // kembali ke realm/dunia saat ini
      const r = S.REALMS[S.realmOf(S.C.Player.pos)]; tg = r ? { bg: r.bg, fog: r.fog, near: r.fogN, far: r.fogF } : { bg: envBak.bg, fog: envBak.fc, near: envBak.fn, far: envBak.ff };
    }
    if (!tg) return;
    if (sc.background && sc.background.lerp) sc.background.lerp(new T.Color(tg.bg), k);
    if (sc.fog) { sc.fog.color.lerp(new T.Color(tg.fog), k); sc.fog.near += (tg.near - sc.fog.near) * k; sc.fog.far += (tg.far - sc.fog.far) * k; }
    if (!B2.envT && Math.abs(sc.fog.far - tg.far) < 2) { B2.envBack = false; envBak = null; if (S.syncEnv) S.syncEnv(true); }
  };

  /* ---------- gravitasi rendah / overlay layar ---------- */
  B2.setGrav = function (v) { B2.grav = v; };
  let ov = null;
  B2.overlay = function (css, op) {
    if (!ov) { ov = document.createElement('div'); ov.id = 'bossOv'; ov.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:6;opacity:0;transition:opacity .6s;'; document.body.appendChild(ov); }
    if (!css) { ov.style.opacity = 0; return; } ov.style.background = css; ov.style.opacity = op == null ? 1 : op;
  };

  /* ---------- audio sintetis (identitas suara per boss) ---------- */
  let nbuf = null; const lastS = {};
  const AU = function () { const a = S.C && S.C.Audio; return a && a.unlock && a.unlock() ? a : null; };
  function nz(a, dur, f0, f1, q, type, lvl, delay) {
    const c = a.ctx, now = c.currentTime + (delay || 0);
    if (!nbuf) { const n = c.sampleRate * 1.5, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; nbuf = b; }
    const s = c.createBufferSource(); s.buffer = nbuf; const f = c.createBiquadFilter(); f.type = type || 'lowpass'; f.Q.value = q || 1; f.frequency.setValueAtTime(f0, now); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, lvl), now + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    s.connect(f); f.connect(g); g.connect(a.sfxGain); s.start(now); s.stop(now + dur + 0.05);
  }
  function tn(a, f0, f1, dur, type, lvl, delay) {
    const c = a.ctx, now = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, now); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), now + dur);
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, lvl), now + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, now + dur); o.connect(g); g.connect(a.sfxGain); o.start(now); o.stop(now + dur + 0.05);
  }
  const SND = {
    sh_roar: function (a) { tn(a, 90, 38, 1.3, 'sawtooth', 0.34); tn(a, 140, 55, 1.2, 'square', 0.14, 0.05); nz(a, 1.1, 900, 120, 1, 'lowpass', 0.3); tn(a, 520, 180, 0.9, 'sawtooth', 0.06, 0.1); },
    sh_claw: function (a) { nz(a, 0.35, 5000, 700, 2, 'bandpass', 0.35); nz(a, 0.25, 2500, 300, 1, 'highpass', 0.2, 0.08); tn(a, 300, 80, 0.2, 'sawtooth', 0.12); },
    sh_prison: function (a) { tn(a, 60, 110, 1.2, 'sine', 0.4); nz(a, 1.2, 300, 1200, 2, 'bandpass', 0.25); tn(a, 220, 440, 0.8, 'triangle', 0.1, 0.3); },
    sh_clone: function (a) { nz(a, 0.5, 400, 3000, 1, 'bandpass', 0.3); tn(a, 200, 600, 0.35, 'sine', 0.2); tn(a, 160, 480, 0.35, 'sine', 0.2, 0.12); },
    poof: function (a) { nz(a, 0.45, 1800, 150, 0.8, 'lowpass', 0.3); tn(a, 300, 60, 0.3, 'sine', 0.2); },
    sh_hole: function (a) { tn(a, 500, 45, 2.4, 'sine', 0.4); nz(a, 2.4, 2500, 90, 1.5, 'bandpass', 0.3); tn(a, 80, 40, 2.4, 'sawtooth', 0.12); },
    sh_hole_end: function (a) { nz(a, 1.0, 900, 40, 0.8, 'lowpass', 0.9); tn(a, 70, 25, 0.9, 'sine', 0.6); },
    meteor: function (a) { tn(a, 1500, 150, 1.0, 'sawtooth', 0.12); nz(a, 1.0, 4000, 300, 1, 'bandpass', 0.2); },
    meteor_hit: function (a) { nz(a, 1.0, 800, 40, 0.8, 'lowpass', 0.8); tn(a, 110, 30, 0.7, 'sine', 0.6); },
    abyss: function (a) { tn(a, 50, 30, 3.0, 'sawtooth', 0.28); tn(a, 75, 45, 3.0, 'sine', 0.35); nz(a, 3.0, 700, 100, 1, 'lowpass', 0.4); tn(a, 880, 220, 2.5, 'sine', 0.05, 0.3); },
    hand: function (a) { nz(a, 0.4, 600, 100, 1, 'lowpass', 0.4); tn(a, 120, 60, 0.3, 'triangle', 0.25); },
    li_laser_charge: function (a) { tn(a, 300, 2400, 1.1, 'sawtooth', 0.14); tn(a, 600, 4800, 1.1, 'sine', 0.1); },
    li_laser: function (a) { tn(a, 1900, 1500, 0.8, 'sawtooth', 0.2); tn(a, 3800, 3000, 0.8, 'sine', 0.1); nz(a, 0.8, 7000, 2500, 1, 'highpass', 0.25); },
    li_rain: function (a) { tn(a, 2400, 1200, 0.25, 'sine', 0.13); tn(a, 3200, 1800, 0.2, 'sine', 0.08, 0.05); },
    li_flash: function (a) { nz(a, 0.3, 8000, 1000, 1, 'highpass', 0.35); tn(a, 1800, 400, 0.25, 'square', 0.1); },
    li_charge: function (a) { tn(a, 150, 1400, 1.6, 'triangle', 0.25); nz(a, 1.6, 400, 6000, 1.5, 'bandpass', 0.18); },
    li_boom: function (a) { nz(a, 1.1, 5000, 200, 0.8, 'lowpass', 0.7); tn(a, 880, 220, 0.9, 'sine', 0.3); tn(a, 1320, 330, 0.9, 'sine', 0.2); tn(a, 100, 30, 0.8, 'sine', 0.5); },
    li_spear: function (a) { nz(a, 0.35, 6000, 900, 2, 'bandpass', 0.3); tn(a, 1400, 300, 0.3, 'triangle', 0.14); },
    li_nova: function (a) { tn(a, 100, 2000, 3.2, 'sawtooth', 0.2); nz(a, 3.2, 200, 7000, 1.2, 'bandpass', 0.25); tn(a, 2000, 4000, 3.0, 'sine', 0.08); },
    li_nova_boom: function (a) { nz(a, 1.6, 6000, 60, 0.7, 'lowpass', 1.0); tn(a, 523, 130, 1.4, 'sine', 0.4); tn(a, 784, 196, 1.4, 'sine', 0.3); tn(a, 70, 24, 1.2, 'sine', 0.6); },
    vo_hum: function (a) { tn(a, 55, 52, 2.5, 'sine', 0.35); tn(a, 57, 54, 2.5, 'sine', 0.3); tn(a, 440, 330, 2.0, 'sine', 0.05); },
    vo_rift: function (a) { nz(a, 0.5, 9000, 600, 1.5, 'bandpass', 0.35); tn(a, 1200, 90, 0.5, 'sawtooth', 0.14); nz(a, 0.3, 400, 80, 1, 'lowpass', 0.4, 0.1); },
    vo_grav: function (a) { tn(a, 300, 40, 2.6, 'sine', 0.4); tn(a, 304, 42, 2.6, 'sine', 0.3); nz(a, 2.6, 1500, 80, 1.2, 'bandpass', 0.2); },
    vo_portal: function (a) { tn(a, 200, 1600, 0.6, 'sine', 0.2); tn(a, 1600, 400, 0.5, 'triangle', 0.14, 0.4); nz(a, 0.7, 500, 5000, 1.5, 'bandpass', 0.2); },
    vo_warp: function (a) { tn(a, 700, 80, 0.45, 'sawtooth', 0.12); tn(a, 80, 700, 0.45, 'sine', 0.1, 0.1); nz(a, 0.5, 5000, 500, 2, 'bandpass', 0.2); },
    vo_orb: function (a) { tn(a, 160, 400, 0.5, 'sine', 0.2); tn(a, 164, 410, 0.5, 'sine', 0.2); },
    vo_null: function (a) { tn(a, 45, 28, 3.4, 'sawtooth', 0.26); tn(a, 48, 30, 3.4, 'sine', 0.4); nz(a, 3.4, 200, 6000, 1, 'bandpass', 0.18); tn(a, 33, 20, 3.0, 'sine', 0.5, 0.4); },
    trans: function (a) { tn(a, 80, 640, 1.4, 'sawtooth', 0.2); nz(a, 1.4, 300, 5000, 1, 'bandpass', 0.3); tn(a, 640, 90, 0.9, 'triangle', 0.18, 1.2); nz(a, 0.8, 900, 50, 0.8, 'lowpass', 0.6, 1.3); },
    portal_open: function (a) { [330, 440, 554, 660, 880].forEach(function (f, i) { tn(a, f, f * 1.01, 0.8, 'sine', 0.12, i * 0.09); }); nz(a, 1.2, 300, 4000, 1, 'bandpass', 0.2); tn(a, 70, 140, 1.0, 'sine', 0.3); },
    portal_enter: function (a) { tn(a, 200, 2400, 1.1, 'sawtooth', 0.14); nz(a, 1.1, 400, 7000, 1.2, 'bandpass', 0.3); tn(a, 2400, 100, 0.7, 'sine', 0.2, 0.9); },
    portal_near: function (a) { tn(a, 440, 660, 0.5, 'sine', 0.08); tn(a, 660, 880, 0.5, 'sine', 0.06, 0.12); },
    hurtboss: function (a) { nz(a, 0.12, 2200, 300, 1, 'bandpass', 0.22); tn(a, 180, 70, 0.12, 'triangle', 0.14); }
  };
  S.snd = function (name, vol) {
    const f = SND[name]; if (!f) return; const a = AU(); if (!a) return; const now = a.ctx.currentTime; if (now - (lastS[name] || 0) < 0.07) return; lastS[name] = now;
    try { if (vol != null && vol < 1) { const sg = a.sfxGain, g0 = sg.gain.value; f(a); } else f(a); } catch (e) { }
  };

  /* ---------- musik boss ---------- */
  const BM = { shadow: { bass: [55, 55, 41.2, 49], lead: [220, 261.6, 207.7], bpm: 92, type: 'sawtooth' }, light: { bass: [65.4, 87.3, 98, 73.4], lead: [523, 659, 784, 698], bpm: 132, type: 'triangle' }, void: { bass: [43.7, 43.7, 36.7, 38.9], lead: [293.7, 349.2, 466, 311], bpm: 78, type: 'sine' } };
  let bmT = null, bmG = null, bmStep = 0, bmKind = null;
  B2.music = function (kind, intens) {
    const a = AU(); clearInterval(bmT); bmT = null;
    if (bmG && a) { const g = bmG; try { g.gain.setTargetAtTime(0.0001, a.ctx.currentTime, 0.4); } catch (e) { } setTimeout(function () { try { g.disconnect(); } catch (e) { } }, 1600); }
    bmG = null; bmKind = kind; if (!kind || !a || !BM[kind]) return;
    const M = BM[kind], c = a.ctx; bmG = c.createGain(); bmG.gain.value = 0.0001; bmG.connect(a.musicGain); bmG.gain.setTargetAtTime(0.9, c.currentTime, 0.5); bmStep = 0;
    const note = function (f, t0, d, type, lv) { const o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter(); o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = kind === 'light' ? 3200 : 1400; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(lv, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d); o.connect(fl); fl.connect(g); g.connect(bmG); o.start(t0); o.stop(t0 + d + 0.05); };
    const beat = 60 / M.bpm / 2;
    bmT = setInterval(function () {
      if (!bmG || !c) return; const ph = (B2.musicPhase || 1), t0 = c.currentTime + 0.03, i = bmStep++, b = M.bass[Math.floor(i / 8) % M.bass.length];
      if (i % 2 === 0) note(b, t0, beat * 1.8, 'sawtooth', 0.16 + ph * 0.03);
      if (ph >= 2 && i % 4 === 2) note(b * 2, t0, beat, 'square', 0.05);
      if (ph >= 2 && i % 2 === 1) note(M.lead[(i >> 1) % M.lead.length], t0, beat * 1.4, M.type, 0.06);
      if (ph >= 3) { note(M.lead[(i * 3) % M.lead.length] * 2, t0, beat * 0.7, M.type, 0.045); if (i % 4 === 0) note(b / 2, t0, beat * 3, 'sine', 0.25); }
    }, beat * 1000);
  };

  /* ---------- tekstur prosedural ---------- */
  const texC = {};
  function ctex(name, w, h, fn) {
    if (texC[name]) return texC[name]; const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.userData = { shared: true }; return (texC[name] = t);
  }
  function cracks(x, w, h, col, n, wd) {
    x.strokeStyle = col; x.lineWidth = wd; x.shadowColor = col; x.shadowBlur = 6;
    for (let i = 0; i < n; i++) { let px = Math.random() * w, py = Math.random() * h; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 7; k++) { px += (Math.random() - 0.5) * 38; py += (Math.random() - 0.3) * 30; x.lineTo(px, py); } x.stroke(); }
    x.shadowBlur = 0;
  }
  const TEX = {
    shadow: function () { return ctex('shadow', 128, 128, function (x, w, h) { x.fillStyle = '#0a0512'; x.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { const g = x.createRadialGradient(Math.random() * w, Math.random() * h, 0, 0, 0, 30); const px = Math.random() * w, py = Math.random() * h, r = 12 + Math.random() * 30, gr = x.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, 'rgba(60,20,110,.55)'); gr.addColorStop(1, 'rgba(10,5,18,0)'); x.fillStyle = gr; x.fillRect(px - r, py - r, r * 2, r * 2); } cracks(x, w, h, '#a24dff', 9, 1.6); cracks(x, w, h, '#ff4fd8', 3, 1); }); },
    light: function () { return ctex('light', 128, 128, function (x, w, h) { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.5, '#ffd35a'); g.addColorStop(1, '#fff'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { x.beginPath(); const px = Math.random() * w, py = Math.random() * h; x.moveTo(px, py); x.lineTo(px + (Math.random() - 0.5) * 60, py + (Math.random() - 0.5) * 60); x.lineTo(px + (Math.random() - 0.5) * 60, py + (Math.random() - 0.5) * 60); x.closePath(); x.fillStyle = 'rgba(255,' + (200 + Math.random() * 55 | 0) + ',' + (90 + Math.random() * 120 | 0) + ',' + (0.25 + Math.random() * 0.35) + ')'; x.fill(); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1; x.stroke(); } }); },
    void: function () { return ctex('void', 128, 128, function (x, w, h) { x.fillStyle = '#04030c'; x.fillRect(0, 0, w, h); const cols = ['rgba(90,40,200,.5)', 'rgba(30,60,200,.45)', 'rgba(150,40,180,.4)']; for (let i = 0; i < 16; i++) { const px = Math.random() * w, py = Math.random() * h, r = 18 + Math.random() * 40, gr = x.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, cols[i % 3]); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(px - r, py - r, r * 2, r * 2); } for (let i = 0; i < 70; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.4 + Math.random() * 0.6) + ')'; const s = Math.random() < 0.1 ? 2 : 1; x.fillRect(Math.random() * w, Math.random() * h, s, s); } cracks(x, w, h, '#6a8cff', 3, 1.2); }); },
    feather: function () { return ctex('feather', 64, 128, function (x, w, h) { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.6, 'rgba(255,216,110,.8)'); g.addColorStop(1, 'rgba(255,200,80,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(w / 2, 0); x.quadraticCurveTo(w, h * 0.35, w * 0.7, h); x.lineTo(w * 0.3, h); x.quadraticCurveTo(0, h * 0.35, w / 2, 0); x.fill(); x.strokeStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.moveTo(w / 2, 4); x.lineTo(w / 2, h); x.stroke(); }); }
  };
  B2.TEX = TEX;
  const tmat = function (tex, em, extra) { return new T.MeshLambertMaterial(Object.assign({ map: tex, color: 0xffffff, emissive: em, flatShading: true }, extra || {})); };

  /* ---------- model boss ---------- */
  function M(list, m) { list.push(m); m.userData.be = m.emissive ? m.emissive.getHex() : 0; m.userData.shared = false; return m; }
  function limb(parent, len, r, mt, x, y, z) { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); mesh('cyl', mt, r, len / 2, r, 0, -len / 2, 0, g); return g; }
  function aura(parent, color, r, op) { const s = new T.Mesh(new T.SphereGeometry(1, 12, 10), new T.MeshBasicMaterial({ color: color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, side: T.BackSide })); s.scale.setScalar(r); parent.add(s); return s; }

  function buildShadow() {
    const g = new T.Group(), mats = [], parts = {}, tx = TEX.shadow();
    const dark = function () { return M(mats, tmat(tx, 0x1a0836)); };
    const body = new T.Group(); g.add(body); parts.body = body;
    mesh('cone', dark(), 1.7, 2.1, 1.7, 0, 1.6, 0, body).rotation.x = 3.14159 * 0;     // jubah
    mesh('box', dark(), 1.7, 2.1, 1.0, 0, 3.4, 0, body); mesh('box', M(mats, tmat(tx, 0x401070)), 1.1, 1.1, 0.12, 0, 3.5, 0.52, body);   // dada + inti
    const core = mesh('sph', glow(0xb050ff, 0.9), 0.32, 0.32, 0.32, 0, 3.5, 0.62, body); parts.core = core;
    const head = mesh('sph', dark(), 0.7, 0.8, 0.66, 0, 5.15, 0, body); parts.head = head;
    parts.eyes = new T.Group(); head.add(parts.eyes); parts.eyes.scale.set(1.4, 1.25, 1.5);
    [-0.3, 0.3].forEach(function (x) { const e = mesh('box', glow(0xff3aee, 1), 0.28, 0.07, 0.05, x, 0.12, 0.62, parts.eyes); e.rotation.z = x > 0 ? -0.3 : 0.3; });
    [-1, 1].forEach(function (s) { const h = mesh('cone', dark(), 0.16, 1.0, 0.16, s * 0.55, 0.85, -0.1, head); h.rotation.z = -s * 0.6; });
    parts.formHorn = new T.Group(); head.add(parts.formHorn); parts.formHorn.visible = false; [-1, 1].forEach(function (s) { const h = mesh('cone', M(mats, tmat(tx, 0x601aa0)), 0.2, 1.5, 0.2, s * 0.35, 1.3, -0.2, parts.formHorn); h.rotation.z = -s * 0.25; });
    [-1, 1].forEach(function (s) { const sh = mesh('octa', M(mats, tmat(tx, 0x401070)), 0.7, 0.55, 0.7, s * 1.25, 4.25, 0, body); parts.shL = parts.shL || sh; });
    parts.armL = limb(body, 2.8, 0.26, dark(), -1.45, 4.2, 0.1); parts.armR = limb(body, 2.8, 0.26, dark(), 1.45, 4.2, 0.1);
    [parts.armL, parts.armR].forEach(function (a) { for (let i = 0; i < 4; i++) { const c = mesh('cone', glow(0xc27aff, 0.95), 0.07, 0.75, 0.07, (i - 1.5) * 0.14, -3.05, 0.04, a); c.rotation.x = 3.1; c.rotation.z = (i - 1.5) * 0.14; } mesh('sph', dark(), 0.34, 0.34, 0.34, 0, -2.85, 0, a); });
    parts.tend = []; for (let i = 0; i < 7; i++) { const t = new T.Group(); const a0 = i / 7 * TAU; t.position.set(Math.cos(a0) * 0.6, 3.6, -0.5 - Math.sin(a0) * 0.2); t.userData.a0 = a0; let par = t; for (let k = 0; k < 5; k++) { const s = new T.Group(); s.position.y = -0.0; par.add(s); mesh('cone', M(mats, tmat(tx, 0x25093f)), 0.2 - k * 0.025, 0.55, 0.2 - k * 0.025, 0, -0.55 * (k + 0.5), -0.15 * k, s); par = s; t.userData['s' + k] = s; } body.add(t); parts.tend.push(t); }
    parts.ring1 = mesh('torus', glow(0x7a2cff, 0.7), 1.9, 1.9, 1.9, 0, 3.0, 0, body); parts.ring1.rotation.x = Math.PI / 2; parts.ring2 = mesh('torus', glow(0x2a0a5a, 0.8), 2.5, 2.5, 2.5, 0, 3.0, 0, body); parts.ring2.rotation.x = Math.PI / 2.4;
    parts.aura = aura(body, 0x5a1aff, 3.4, 0.14); parts.aura.position.y = 3.2;
    return { group: g, mats: mats, parts: parts };
  }
  function buildLight() {
    const g = new T.Group(), mats = [], parts = {}, tx = TEX.light();
    const gold = function (e) { return M(mats, tmat(tx, e == null ? 0x806018 : e)); };
    const body = new T.Group(); g.add(body); parts.body = body;
    mesh('octa', gold(), 1.1, 1.7, 0.8, 0, 3.2, 0, body); mesh('cone', gold(0x604810), 0.8, 2.2, 0.7, 0, 1.2, 0, body).rotation.x = Math.PI;
    parts.core = mesh('octa', glow(0xffffff, 0.95), 0.4, 0.55, 0.3, 0, 3.3, 0.5, body);
    const head = mesh('octa', gold(0xa08020), 0.55, 0.65, 0.5, 0, 5.0, 0, body); parts.head = head; mesh('box', glow(0xffffff, 1), 0.5, 0.06, 0.05, 0, 0.08, 0.5, head);
    parts.halo = mesh('torus', glow(0xfff0a0, 0.95), 0.95, 0.95, 0.95, 0, 6.0, 0, body); parts.halo.rotation.x = Math.PI / 2;
    parts.halo2 = mesh('torus', glow(0xffffff, 0.7), 1.35, 1.35, 1.35, 0, 6.0, 0, body); parts.halo2.rotation.x = Math.PI / 2; parts.halo2.visible = false;
    parts.armL = limb(body, 2.4, 0.22, gold(), -1.1, 4.1, 0.1); parts.armR = limb(body, 2.4, 0.22, gold(), 1.1, 4.1, 0.1);
    [parts.armL, parts.armR].forEach(function (a) { const sp = mesh('cone', glow(0xfff2b0, 0.95), 0.12, 1.6, 0.12, 0, -2.9, 0.2, a); sp.rotation.x = Math.PI / 2 + 0.05; });
    const ft = TEX.feather();
    const wing = function (s) { const w = new T.Group(); w.position.set(s * 0.7, 4.0, -0.5); for (let i = 0; i < 5; i++) { const f = new T.Mesh(new T.PlaneGeometry(1.1, 3.2 - i * 0.35), new T.MeshBasicMaterial({ map: ft, transparent: true, side: T.DoubleSide, blending: T.AdditiveBlending, depthWrite: false })); f.material.userData.shared = false; f.geometry.userData = { own: true }; f.position.set(s * (0.9 + i * 0.7), 0.5 - i * 0.2, 0); f.rotation.z = -s * (0.5 + i * 0.12); w.add(f); } body.add(w); return w; };
    parts.wingL = wing(-1); parts.wingR = wing(1);
    parts.wing2 = new T.Group(); body.add(parts.wing2); parts.wing2.visible = false; [-1, 1].forEach(function (s) { const w = wing(s); body.remove(w); w.position.y = 3.2; w.scale.setScalar(0.8); w.rotation.z = s * 0.5; parts.wing2.add(w); });
    parts.orbit = new T.Group(); parts.orbit.position.y = 3.4; body.add(parts.orbit); for (let i = 0; i < 6; i++) { const o = mesh('octa', glow(0xffe08a, 0.95), 0.2, 0.5, 0.2, Math.cos(i / 6 * TAU) * 2.2, 0, Math.sin(i / 6 * TAU) * 2.2, parts.orbit); o.rotation.z = 0.5; }
    parts.aura = aura(body, 0xffe27a, 3.2, 0.14); parts.aura.position.y = 3.2;
    return { group: g, mats: mats, parts: parts };
  }
  function buildVoid() {
    const g = new T.Group(), mats = [], parts = {}, tx = TEX.void();
    const body = new T.Group(); g.add(body); parts.body = body;
    parts.core = mesh('sph', M(mats, tmat(tx, 0x10083a)), 1.7, 1.7, 1.7, 0, 4.2, 0, body);
    parts.maw = mesh('sph', new T.MeshBasicMaterial({ color: 0x000000 }), 0.8, 0.8, 0.8, 0, 4.2, 1.3, body); parts.mawRim = mesh('torus', glow(0x8a6aff, 0.9), 0.85, 0.85, 0.85, 0, 4.2, 1.45, body);
    [-1, 1].forEach(function (s) { const e = mesh('sph', glow(0x9ad0ff, 1), 0.2, 0.2, 0.2, s * 0.8, 5.0, 1.2, body); });
    parts.r1 = mesh('torus', M(mats, tmat(tx, 0x201060)), 3.0, 3.0, 3.0, 0, 4.2, 0, body); parts.r1.rotation.x = Math.PI / 2.2;
    parts.r2 = mesh('torus', glow(0x6a4aff, 0.7), 3.5, 3.5, 3.5, 0, 4.2, 0, body); parts.r2.rotation.y = 1.0;
    parts.r3 = mesh('torus', glow(0x3a8aff, 0.6), 4.0, 4.0, 4.0, 0, 4.2, 0, body); parts.r3.rotation.x = 0.4; parts.r3.visible = false;
    parts.shards = new T.Group(); parts.shards.position.y = 4.2; body.add(parts.shards); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = 2.6 + (i % 3) * 0.5; const s = mesh('octa', M(mats, tmat(tx, 0x30208a)), 0.28, 0.7, 0.28, Math.cos(a) * r, Math.sin(i * 1.7) * 0.9, Math.sin(a) * r, parts.shards); s.rotation.set(i, i * 2, 0); }
    parts.armL = limb(body, 2.2, 0.18, M(mats, tmat(tx, 0x201060)), -1.9, 4.8, 0.2); parts.armR = limb(body, 2.2, 0.18, M(mats, tmat(tx, 0x201060)), 1.9, 4.8, 0.2);
    [parts.armL, parts.armR].forEach(function (a) { mesh('octa', glow(0x7aa0ff, 0.9), 0.3, 0.45, 0.3, 0, -2.3, 0, a); });
    parts.rifts = new T.Group(); body.add(parts.rifts); for (let i = 0; i < 4; i++) { const f = mesh('plane', glow(i % 2 ? 0x6a8cff : 0xa05aff, 0.7), 0.12, 2.2 + i * 0.3, 1, Math.cos(i * 1.6) * 2.4, 3.6 + i * 0.3, Math.sin(i * 1.6) * 2.4, parts.rifts); f.rotation.set(0, i * 1.6 + 1.2, (i - 1.5) * 0.4); }
    parts.aura = aura(body, 0x3a2aff, 3.6, 0.12); parts.aura.position.y = 4.0;
    return { group: g, mats: mats, parts: parts };
  }
  B2.builders = { shadow: buildShadow, light: buildLight, void: buildVoid };

  /* ---------- animasi boss ---------- */
  const lerp = function (a, b, k) { return a + (b - a) * Math.min(1, k); };
  B2.animate = function (m, dt) {
    const p = m.parts, sb = m.sb, B = m.def.sb, t = performance.now() / 1000, k = B.kind; if (!p || !p.body) return false;
    sb.hf = Math.max(0, (sb.hf || 0) - dt); const ph = sb.phase, cast = !!sb.cast, ult = sb.ult > 0, tr = sb.riseT > 0, mv = m.moving ? 1 : 0;
    if (sb.ult > 0) sb.ult -= dt; const sp = 1 + (ph - 1) * 0.35;
    let by = 0, lean = mv * 0.14, spread = 0, raise = cast ? -2.5 : 0, sc = 1 + (ph - 1) * 0.07;
    if (ult) { by += 1.6 + Math.sin(t * 3) * 0.2; raise = -2.9; spread = 0.9; sc *= 1.12; }
    if (tr) { sc *= 1.08 + Math.sin(t * 40) * 0.03; p.body.position.x = Math.sin(t * 55) * 0.12; } else p.body.position.x = 0;
    if (sb.fly) by += 3.2 + Math.sin(t * 2.4) * 0.35;
    if (k === 'shadow') {
      by += Math.sin(t * 1.6) * 0.18 + mv * Math.sin(t * 9) * 0.06; lean += cast ? -0.12 : 0;
      p.armL.rotation.x = lerp(p.armL.rotation.x, raise + Math.sin(t * 2) * 0.12 + mv * Math.sin(t * 7) * 0.25, dt * 12); p.armR.rotation.x = lerp(p.armR.rotation.x, raise + Math.cos(t * 2) * 0.12 - mv * Math.sin(t * 7) * 0.25, dt * 12);
      p.armL.rotation.z = lerp(p.armL.rotation.z, 0.1 + spread, dt * 8); p.armR.rotation.z = lerp(p.armR.rotation.z, -0.1 - spread, dt * 8);
      p.tend.forEach(function (td, i) { const a = t * (1.2 + ph * 0.5) + i * 0.9; td.rotation.z = Math.sin(a) * 0.5 + (i / 7 - 0.5) * 1.3; td.rotation.x = 0.4 + Math.cos(a * 0.8) * 0.3 + (cast ? 0.5 : 0); for (let q = 0; q < 5; q++) td.userData['s' + q].rotation.z = Math.sin(a + q * 0.6) * 0.35; });
      p.ring1.rotation.z += dt * (1.5 + ph); p.ring2.rotation.z -= dt * (1 + ph * 0.7); p.core.scale.setScalar(0.32 + (cast ? 0.2 : 0) + Math.sin(t * 5) * 0.05); p.aura.scale.setScalar((3.4 + ph * 0.5 + (ult ? 1.5 : 0)) * (1 + Math.sin(t * 2) * 0.04)); p.eyes.visible = true; p.eyes.scale.x = 1.4 + (ph >= 3 ? 0.5 : 0);
      p.formHorn.visible = ph >= 3; p.shL.visible = true;
    } else if (k === 'light') {
      by += Math.sin(t * 2.2) * 0.22; const fl = Math.sin(t * (mv ? 7 : 2.6) * sp) * (0.28 + (cast ? 0.22 : 0) + (ult ? 0.25 : 0));
      p.wingL.rotation.y = 0.35 + fl; p.wingR.rotation.y = -0.35 - fl; p.wingL.rotation.z = 0.15; p.wingR.rotation.z = -0.15; p.wing2.visible = ph >= 3; if (ph >= 3) { p.wing2.rotation.y = Math.sin(t * 2.3) * 0.2; }
      p.armL.rotation.x = lerp(p.armL.rotation.x, raise + Math.sin(t * 2.2) * 0.1, dt * 14); p.armR.rotation.x = lerp(p.armR.rotation.x, raise - Math.sin(t * 2.2) * 0.1, dt * 14); p.armL.rotation.z = lerp(p.armL.rotation.z, 0.12 + spread, dt * 8); p.armR.rotation.z = lerp(p.armR.rotation.z, -0.12 - spread, dt * 8);
      p.halo.rotation.z += dt * 1.4; p.halo2.visible = ph >= 3; p.halo2.rotation.z -= dt * 2; p.orbit.rotation.y += dt * (1.2 + ph * 0.8 + (cast ? 2 : 0)); p.core.scale.set(0.4 + (cast ? 0.3 : 0), 0.55 + (cast ? 0.3 : 0), 0.3); p.aura.scale.setScalar((3.2 + ph * 0.4 + (ult ? 2 : 0)) * (1 + Math.sin(t * 3) * 0.05));
    } else if (k === 'void') {
      by += Math.sin(t * 1.2) * 0.3; p.r1.rotation.z += dt * (0.8 + ph * 0.4); p.r2.rotation.x += dt * (1.1 + ph * 0.5); p.r3.visible = ph >= 2; p.r3.rotation.y -= dt * 1.4; p.shards.rotation.y += dt * (0.5 + ph * 0.5 + (cast ? 1.5 : 0)); p.shards.children.forEach(function (s, i) { s.position.y = Math.sin(t * 1.5 + i) * 0.9; s.rotation.x += dt; });
      p.armL.rotation.x = lerp(p.armL.rotation.x, raise * 0.8 + Math.sin(t * 1.7) * 0.15, dt * 10); p.armR.rotation.x = lerp(p.armR.rotation.x, raise * 0.8 - Math.sin(t * 1.7) * 0.15, dt * 10); p.armL.rotation.z = lerp(p.armL.rotation.z, 0.2 + spread, dt * 8); p.armR.rotation.z = lerp(p.armR.rotation.z, -0.2 - spread, dt * 8);
      p.core.rotation.y += dt * 0.4; p.mawRim.rotation.z += dt * 2; const ms = 0.8 + (cast ? 0.35 : 0) + Math.sin(t * 3) * 0.06; p.maw.scale.setScalar(ms); p.mawRim.scale.setScalar(ms + 0.05); p.rifts.rotation.y += dt * 0.5; p.aura.scale.setScalar((3.6 + ph * 0.6 + (ult ? 2 : 0)) * (1 + Math.sin(t * 2.4) * 0.05));
      if (sb.blink > 0) { sb.blink -= dt; const f = sb.blink > 0.25 ? (sb.blink - 0.25) / 0.25 : 1 - sb.blink / 0.25; sc *= Math.max(0.02, f); }
    }
    p.body.position.y = lerp(p.body.position.y, by, dt * 6); p.body.rotation.x = lerp(p.body.rotation.x, lean - (sb.hf > 0 ? 0.22 : 0), dt * 14);
    const cs = p.body.scale.x; p.body.scale.setScalar(lerp(cs, sc, dt * 6));
    // hentakan terkena serangan: kilatan emissive singkat
    if (sb.hf > 0 && m.mats) m.mats.forEach(function (mt) { if (mt.emissive && mt.userData.hbase == null) { mt.userData.hbase = mt.emissive.getHex(); mt.emissive.setHex(0xffffff); } });
    else if (m.mats) m.mats.forEach(function (mt) { if (mt.emissive && mt.userData.hbase != null) { mt.emissive.setHex(mt.userData.hbase); mt.userData.hbase = null; } });
    return true;
  };
  const an0 = S.animate; S.animate = function (m, dt) { if (m.def.sb && m.def.sb.kind && m.sb && B2.animate(m, dt)) return; an0(m, dt); };

  /* ---------- penguatan statistik, hit, armor ---------- */
  S.bossInit = function (m, B) {
    const d = m.def; if (B.mod) { d.speed *= B.mod.speed || 1; d.atkCd *= B.mod.atkCd || 1; d.windup *= B.mod.windup || 1; d.detect = B.mod.detect || d.detect; d.range = B.mod.range || d.range; }
    m.sb.cd = 0; m.sb.clones = []; if (B.kind) { B2.musicPhase = 1; B2.music(B.kind); B.musicOn = true; if (S.snd) S.snd(B.kind === 'shadow' ? 'sh_roar' : B.kind === 'light' ? 'li_boom' : 'vo_hum'); }
    if (B.kind) { const p = m.pos, v = VF(); v.ringWave(p.x, p.z, 1, 18, B.tint, 1.1); v.burst(p.x, p.y + 3, p.z, { n: 40, speed: 9, life: 1.2, s0: 1.2, s1: 0.1, c0: B.tint, c1: 0xffffff }); }
  };
  const bp0 = S.bossPhase;
  S.bossPhase = function (m, ph) {
    bp0(m, ph); const B = m.def.sb, sb = m.sb, p = m.pos; B2.musicPhase = ph;
    sb.riseT = Math.max(sb.riseT, ph === 2 ? 2.4 : 3.2); m.riseT = sb.riseT; sb.ult = 0; if (B.kind) {
      B2.clearAttack(m); S.snd('trans'); if (B.kind === 'light') S.snd('li_boom'); VF().ringWave(p.x, p.z, 2, 30, B.tint, 1.4); VF().ringWave(p.x, p.z, 1, 18, 0xffffff, 0.9); VF().flash(B.kind === 'shadow' ? '#6a1aff' : B.kind === 'light' ? '#fff3c0' : '#5a6aff', 0.3, 0.5);
      for (let i = 0; i < 3; i++) setTimeout(function () { if (!m.dead && S.bossM === m) { VF().burst(m.pos.x, m.pos.y + 3, m.pos.z, { n: 30, speed: 12, life: 1.0, s0: 1.4, s1: 0.1, c0: B.tint, c1: 0xffffff }); } }, i * 500);
      S.C.UI.banner(B.name.toUpperCase() + (ph === 2 ? ' — ENRAGED' : ' — FINAL FORM'));
      if (B.kind === 'light' && ph === 2) sb.fly = true;
      sb.force = ph === 3 ? B.ult : null; sb.t = 2.2;
      if (m.def.speed) m.def.speed *= ph === 2 ? 1.18 : 1.15; m.def.atkCd *= 0.85;
    } else if (B.kit && B.kit[ph - 1] && B.kit[ph - 1].length) { B2.clearAttack(m); }
  };
  B2.clearAttack = function (m) { const sb = m.sb; if (sb && sb.cast && sb.cast.a && sb.cast.a.cleanup) { try { sb.cast.a.cleanup(); } catch (e) { } } if (sb) sb.cast = null; };
  /* armor / veil / kilat hit */
  B2.install = function () {
    const Mo = S.C.Monsters; if (Mo._b2) return; Mo._b2 = true; const h0 = Mo.hurt;
    Mo.hurt = function (m, d, elId, sk, src) {
      if (m && m.def && m.def.sb && m.sb && d) {
        const B = m.def.sb; if (d.fixed) { const df = m.def.def || 0; if (df > 0 && df < 0.95) d = Object.assign({}, d, { amount: Math.round(d.amount / (1 - df)) }); } else if (B.armor) d = Object.assign({}, d, { amount: Math.max(1, Math.round(d.amount * (1 - B.armor))) });
        if (m.sb.veil > 0) d = Object.assign({}, d, { amount: Math.max(1, Math.round(d.amount * 0.12)) });
        if (m.riseT <= 0) { m.sb.hf = 0.14; if (B.kind) S.snd('hurtboss'); }
      }
      return h0.call(this, m, d, elId, sk, src);
    };
  };
  /* bersihkan saat boss hilang */
  const rb0 = S.removeBoss; S.removeBoss = function (m) { B2.cleanBoss(m); rb0(m); };
  const bd0 = S.bossDefeated; S.bossDefeated = function (m, q, o) { B2.cleanBoss(m); bd0(m, q, o); };
  B2.cleanBoss = function (m) { B2.clearFx(); if (m && m.def && m.def.sb && m.def.sb.kind) { B2.music(null); } };

  /* ---------- update global ---------- */
  const wu0 = S.worldUpdate; S.worldUpdate = function (dt) {
    wu0(dt); if (!B2.ready) { B2.ready = true; B2.install(); }
    B2.fxUpdate(dt); B2.objTick(dt); B2.envTick(dt);
    if (B2.grav) { const P = S.C.Player; if (!P.grounded) P.vy += B2.grav * dt; }
    if (!S.bossM && B2.live) { B2.live = false; B2.clearFx(); B2.music(null); } else if (S.bossM) B2.live = true;
  };
})();
