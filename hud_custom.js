/* JKM V1.6.0 - Custom HUD (tata letak, ukuran, transparansi tombol). Tidak mengubah logika tombol:
   hanya memakai properti CSS translate / scale / filter pada elemen yang sudah ada. */
(function () {
  'use strict';
  const J = window.JKM = window.JKM || {};
  const KEY = 'jkm_hud_v1';
  const $ = (id) => document.getElementById(id);
  const IDS = ['joy', 'btnJump', 'btnAttack', 'btnSkill1', 'btnSkill2', 'btnSkill3', 'btnUlt', 'btnUlt2', 'btnBag', 'btnMap', 'btnMode', 'btnCam', 'btnSettingsHud', 'btnInteract', 'elemBar'];
  const NAMES = { joy: 'JOYSTICK', btnJump: 'LOMPAT', btnAttack: 'ATK', btnSkill1: 'SKILL 1', btnSkill2: 'SKILL 2', btnSkill3: 'SKILL 3', btnUlt: 'ULT', btnUlt2: 'ULT 2 (U2)', btnBag: 'TAS', btnMap: 'PETA', btnMode: 'MODE', btnCam: 'KAMERA', btnSettingsHud: 'PENGATURAN', btnInteract: 'BICARA', elemBar: 'BAR ELEMEN' };
  const COMBAT = ['btnAttack', 'btnSkill1', 'btnSkill2', 'btnSkill3', 'btnUlt', 'btnUlt2', 'btnJump'];
  const SMALL = ['btnBag', 'btnMap', 'btnMode', 'btnCam', 'btnSettingsHud'];
  const MIN_TOUCH = 40;            // px, ukuran sentuh minimum yang aman
  const SUPPORTED = !!(window.CSS && CSS.supports && CSS.supports('translate', '1px') && CSS.supports('scale', '1'));

  let cfg = load();                // {preset, custom:{id:{fx,fy,s,a}}}
  let editing = false, work = null, snap = null, sel = null;

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (d && typeof d === 'object') return sanitize(d);
    } catch (e) { }
    return { preset: 'default', custom: {} };
  }
  function sanitize(d) {
    const o = { preset: ['default', 'compact', 'custom'].indexOf(d.preset) >= 0 ? d.preset : 'default', custom: {} };
    const num = (v, lo, hi) => (typeof v === 'number' && isFinite(v)) ? Math.min(hi, Math.max(lo, v)) : undefined;
    IDS.forEach(function (id) {
      const c = d.custom && d.custom[id]; if (!c) return;
      const e = {}; const fx = num(c.fx, 0, 1), fy = num(c.fy, 0, 1), s = num(c.s, 0.4, 2), a = num(c.a, 0.15, 1);
      if (fx !== undefined && fy !== undefined) { e.fx = fx; e.fy = fy; }
      if (s !== undefined) e.s = s; if (a !== undefined) e.a = a;
      o.custom[id] = e;
    });
    return o;
  }
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); return true; } catch (e) { return false; } }
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const cur = () => editing ? work : cfg;

  /* ---------- elemen & pengukuran ---------- */
  function el(id) { return id === 'joy' ? $('joyBase') : $(id); }
  function nat(e) {          // kotak asli (tanpa translate/scale kustom)
    const t = e.style.translate, s = e.style.scale;
    e.style.translate = 'none'; e.style.scale = 'none';
    const r = e.getBoundingClientRect();
    e.style.translate = t; e.style.scale = s;
    return r;
  }
  function limits(r) {
    const vw = innerWidth, vh = innerHeight;
    const smin = Math.min(1, Math.max(0.55, MIN_TOUCH / Math.max(1, Math.min(r.width, r.height))));
    const smax = Math.max(1, Math.min(1.8, vw * 0.96 / Math.max(1, r.width), vh * 0.96 / Math.max(1, r.height)));
    return { smin: smin, smax: smax };
  }
  function neutral(c) { return !c || (c.fx === undefined && (c.s === undefined || c.s === 1) && (c.a === undefined || c.a >= 0.999)); }

  /* posisi/ukuran efektif satu elemen menurut preset */
  function effective(id, r, st) {
    if (st.preset === 'custom') return st.custom[id] || null;
    if (st.preset === 'compact') {
      if (id === 'joy' || id === 'elemBar') return { s: 0.88 };
      if (SMALL.indexOf(id) >= 0) return { s: 0.85 };
      if (id === 'btnInteract') return null;
      const m = compactCache[id]; if (m) return { fx: m.x, fy: m.y, s: 0.84 };
    }
    return null;
  }
  let compactCache = {};
  function computeCompact() {
    document.body.classList.add('hud-measure'); try { computeCompact2(); } finally { document.body.classList.remove('hud-measure'); }
  }
  function computeCompact2() {
    compactCache = {}; const vw = innerWidth, vh = innerHeight; const pts = [];
    COMBAT.forEach(function (id) {
      const e = el(id); if (!e) return; const r = nat(e); if (r.width < 2) return;
      pts.push({ id: id, x: r.left + r.width / 2, y: r.top + r.height / 2 });
    });
    if (!pts.length) return;
    const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length, cy = pts.reduce((a, p) => a + p.y, 0) / pts.length;
    pts.forEach(function (p) { compactCache[p.id] = { x: (p.x + (cx - p.x) * 0.22) / vw, y: (p.y + (cy - p.y) * 0.22) / vh }; });
  }

  function applyOne(id, st) {
    const e = el(id); if (!e) return;
    if (id === 'joy' && e.classList.contains('active')) return;
    const c = effective(id, null, st);
    if (neutral(c)) { e.style.translate = ''; e.style.scale = ''; setAlpha(e, 1); if (id === 'joy') joyZone(null, 1); return; }
    const r = nat(e), vw = innerWidth, vh = innerHeight;
    const s0 = c.s === undefined ? 1 : c.s;
    if (r.width < 2) {      // tersembunyi: pakai posisi mentah, dihitung ulang saat tampil
      e.style.translate = ''; e.style.scale = s0 === 1 ? '' : String(s0); setAlpha(e, c.a === undefined ? 1 : c.a); return;
    }
    const L = limits(r), s = Math.min(L.smax, Math.max(L.smin, s0));
    const w = r.width * s, h = r.height * s, ncx = r.left + r.width / 2, ncy = r.top + r.height / 2;
    let tx = c.fx !== undefined ? c.fx * vw : ncx, ty = c.fy !== undefined ? c.fy * vh : ncy;
    tx = Math.min(vw - w / 2, Math.max(w / 2, tx)); ty = Math.min(vh - h / 2, Math.max(h / 2, ty));
    let dx = tx - ncx, dy = ty - ncy;
    e.style.scale = Math.abs(s - 1) < 0.005 ? '' : s.toFixed(3);
    e.style.translate = (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) ? '' : dx.toFixed(1) + 'px ' + dy.toFixed(1) + 'px';
    if (e.style.scale) {   // elemen yang punya transform sendiri (joystick, bar, BICARA) bergeser saat di-scale: koreksi satu kali
      const r2 = e.getBoundingClientRect();
      const ex = tx - (r2.left + r2.width / 2), ey = ty - (r2.top + r2.height / 2);
      if (Math.abs(ex) > 0.5 || Math.abs(ey) > 0.5) { dx += ex; dy += ey; e.style.translate = dx.toFixed(1) + 'px ' + dy.toFixed(1) + 'px'; }
    }
    setAlpha(e, c.a === undefined ? 1 : c.a);
    if (id === 'joy') joyZone(c.fx !== undefined ? { x: tx, y: ty } : null, s);
  }
  function setAlpha(e, a) {
    if (a >= 0.999) { e.removeAttribute('data-ha'); e.style.removeProperty('--ha'); }
    else { e.setAttribute('data-ha', ''); e.style.setProperty('--ha', a.toFixed(2)); }
  }
  function joyZone(ctr, s) {
    window.JKM_JOYS = s || 1;
    const z = $('joyZone'); if (!z) return;
    if (!ctr) { z.style.left = z.style.top = z.style.bottom = z.style.width = z.style.height = ''; return; }
    const vw = innerWidth, vh = innerHeight, w = vw * 0.5, h = vh * 0.65;
    z.style.width = w + 'px'; z.style.height = h + 'px'; z.style.bottom = 'auto';
    z.style.left = Math.min(vw - w, Math.max(0, ctr.x - w / 2)) + 'px';
    z.style.top = Math.min(vh - h, Math.max(0, ctr.y - h / 2)) + 'px';
  }
  function applyAll(st) {
    st = st || cur();
    if (!SUPPORTED) return;
    if (st.preset === 'compact') computeCompact();
    IDS.forEach(function (id) { applyOne(id, st); });
    if (editing) markOverlaps();
  }

  /* ---------- CSS ---------- */
  const css = document.createElement('style');
  css.textContent =
    '[data-ha]{filter:opacity(var(--ha,1))!important}[data-ha]:active{filter:opacity(var(--ha,1)) brightness(1.25)!important}' +
    'body.hud-measure #btnSkill3,body.hud-measure #btnUlt2,body.hud-measure #btnInteract,body.hud-editing #btnSkill3,body.hud-editing #btnUlt2,body.hud-editing #btnInteract{display:flex!important}' +
    'body.hud-editing #hud *{animation:none!important;transition:none!important}' +
    '#hudEdit{position:fixed;inset:0;z-index:70;touch-action:none;user-select:none;-webkit-user-select:none}' +
    '#hudEditFrame{position:absolute;inset:2px;border:2px dashed #ffd24a99;border-radius:6px;pointer-events:none;box-shadow:inset 0 0 0 1px #0008}' +
    '#hudEditLayer{position:absolute;inset:0;background:rgba(0,0,0,.18);touch-action:none}' +
    '#hudEditPanel{position:absolute;left:50%;transform:translateX(-50%);width:min(96vw,600px);background:rgba(10,22,36,.93);border:1px solid #e8bd6388;border-radius:12px;padding:7px 9px;color:#f4ead6;font:700 11px/1.3 system-ui,sans-serif;box-shadow:0 6px 24px #000a;touch-action:auto;display:flex;flex-direction:column;gap:5px}' +
    '#hudEditPanel.top{top:max(6px,env(safe-area-inset-top,0px))}#hudEditPanel.bot{bottom:max(6px,env(safe-area-inset-bottom,0px))}' +
    '#hudEditPanel .row{display:flex;gap:5px;align-items:center;flex-wrap:wrap}#hudEditPanel .row>*{flex:0 0 auto}' +
    '#hudEditPanel button{padding:7px 10px;border-radius:8px;border:1px solid #ffffff40;background:#ffffff14;color:#fff;font:800 11px system-ui,sans-serif;min-height:32px}' +
    '#hudEditPanel button.on{background:linear-gradient(180deg,#f2d27a,#e9b34b);color:#17212a;border-color:#fff8}' +
    '#hudEditPanel button.sv{background:#2e9b5a}#hudEditPanel button.cn{background:#a24a2a}#hudEditPanel button.rs{background:#7a3a3a}' +
    '#hudEditPanel input[type=range]{width:110px;min-height:24px}#hudEditPanel .sl{display:flex;align-items:center;gap:4px}#hudEditPanel .sl small{min-width:34px;text-align:right}' +
    '#hudEditPanel .nm{color:#ffd24a;font-size:12px;flex:1 1 auto;min-width:90px}#hudEditPanel .wn{color:#ff8a7a;flex:1 1 100%}' +
    'body.hud-editing .hud-el{outline:1px dotted #ffffffaa;outline-offset:2px}' +
    'body.hud-editing .hud-sel{outline:3px solid #ffd24a!important;outline-offset:3px;box-shadow:0 0 0 6px #ffd24a33,0 0 18px #ffd24a!important}' +
    'body.hud-editing .hud-ov{outline:3px solid #ff4a3a!important}' +
    'body.hud-editing #hud{opacity:1!important;visibility:visible!important}';
  document.head.appendChild(css);

  /* ---------- mode edit ---------- */
  let root = null, panel = null, drag = null, pointerId = null;

  function build() {
    root = document.createElement('div'); root.id = 'hudEdit';
    root.innerHTML = '<div id="hudEditLayer"></div><div id="hudEditFrame"></div>' +
      '<div id="hudEditPanel" class="top">' +
      '<div class="row"><span class="nm" id="heName">Pilih tombol, lalu geser</span><button data-p="default">DEFAULT</button><button data-p="compact">COMPACT</button><button data-p="custom">CUSTOM</button></div>' +
      '<div class="row"><label class="sl">Ukuran <input id="heSize" type="range" min="0.5" max="1.8" step="0.02" value="1"><small id="heSizeT">100%</small></label>' +
      '<button id="heSizeR">Reset ukuran</button>' +
      '<label class="sl">Transparan <input id="heAlpha" type="range" min="0.2" max="1" step="0.05" value="1"><small id="heAlphaT">100%</small></label></div>' +
      '<div class="row"><button class="sv" id="heSave">SIMPAN</button><button class="cn" id="heCancel">BATAL</button><button class="rs" id="heReset">RESET DEFAULT</button><button id="heFlip" title="Pindah panel atas/bawah">⇅</button></div>' +
      '<div class="wn" id="heWarn" style="display:none"></div></div>';
    document.body.appendChild(root);
    panel = $('hudEditPanel');
    const layer = $('hudEditLayer');
    layer.addEventListener('pointerdown', onDown);
    layer.addEventListener('pointermove', onMove);
    layer.addEventListener('pointerup', onUp);
    layer.addEventListener('pointercancel', onUp);
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    panel.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => setPreset(b.getAttribute('data-p'))));
    $('heSize').addEventListener('input', (e) => setProp('s', Number(e.target.value)));
    $('heAlpha').addEventListener('input', (e) => setProp('a', Number(e.target.value)));
    $('heSizeR').addEventListener('click', () => { if (sel) { setProp('s', 1); syncPanel(); } });
    $('heSave').addEventListener('click', () => end(true));
    $('heCancel').addEventListener('click', () => end(false));
    $('heReset').addEventListener('click', () => { work = { preset: 'default', custom: {} }; applyAll(); syncPanel(); });
    $('heFlip').addEventListener('click', () => { panel.classList.toggle('top'); panel.classList.toggle('bot'); });
  }

  function visibleIds() { return IDS.filter((id) => { const e = el(id); return e && e.getBoundingClientRect().width > 1; }); }
  function pick(x, y) {
    let best = null, ba = 1e12;
    visibleIds().forEach(function (id) {
      const r = el(id).getBoundingClientRect();
      if (x >= r.left - 4 && x <= r.right + 4 && y >= r.top - 4 && y <= r.bottom + 4) { const a = r.width * r.height; if (a < ba) { ba = a; best = id; } }
    });
    return best;
  }
  function select(id) {
    sel = id;
    IDS.forEach((i) => { const e = el(i); if (e) { e.classList.toggle('hud-sel', i === id); } });
    syncPanel();
    if (id) {   // jangan biarkan panel menutupi tombol terpilih
      const r = el(id).getBoundingClientRect(), p = panel.getBoundingClientRect();
      if (!(r.right < p.left || r.left > p.right || r.bottom < p.top || r.top > p.bottom)) { panel.classList.toggle('top'); panel.classList.toggle('bot'); }
    }
  }
  function syncPanel() {
    $('heName').textContent = sel ? 'Dipilih: ' + NAMES[sel] : 'Pilih tombol, lalu geser';
    panel.querySelectorAll('[data-p]').forEach((b) => b.classList.toggle('on', b.getAttribute('data-p') === work.preset));
    const sz = $('heSize'), al = $('heAlpha'); sz.disabled = al.disabled = $('heSizeR').disabled = !sel;
    if (sel) {
      const r = nat(el(sel)), L = limits(r), c = effective(sel, null, work) || {};
      sz.min = L.smin.toFixed(2); sz.max = L.smax.toFixed(2);
      const s = Math.min(L.smax, Math.max(L.smin, c.s === undefined ? 1 : c.s)); sz.value = s;
      const a = c.a === undefined ? 1 : c.a; al.value = a;
      $('heSizeT').textContent = Math.round(s * 100) + '%'; $('heAlphaT').textContent = Math.round(a * 100) + '%';
    }
  }
  function ensureCustom() {   // dari preset lain -> CUSTOM (membekukan posisi compact)
    if (work.preset === 'custom') return;
    const c = {};
    if (work.preset === 'compact') {
      IDS.forEach(function (id) {
        const e = el(id); if (!e) return; const r = e.getBoundingClientRect(); if (r.width < 2) return;
        const o = effective(id, null, work); if (!o) return;
        c[id] = { fx: (r.left + r.width / 2) / innerWidth, fy: (r.top + r.height / 2) / innerHeight, s: o.s };
      });
    }
    work.preset = 'custom'; work.custom = c;
  }
  function entry(id) { ensureCustom(); return work.custom[id] || (work.custom[id] = {}); }
  function setPreset(p) {
    if (p === 'custom' && work.preset !== 'custom') { work.preset = 'custom'; }
    else if (p !== 'custom') { work.preset = p; }
    applyAll(); syncPanel();
  }
  function setProp(k, v) {
    if (!sel) return; const c = entry(sel); c[k] = v;
    applyOne(sel, work); markOverlaps(); syncPanel();
  }
  function centerOf(id) { const r = el(id).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }

  function onDown(e) {
    if (pointerId !== null) return;
    e.preventDefault();
    const id = pick(e.clientX, e.clientY);
    if (!id) { return; }
    pointerId = e.pointerId; e.currentTarget.setPointerCapture(e.pointerId);
    select(id);
    const c = centerOf(id);
    drag = { id: id, ox: e.clientX - c.x, oy: e.clientY - c.y, moved: false, sx: e.clientX, sy: e.clientY, prev: clone(work) };
  }
  function onMove(e) {
    if (!drag || e.pointerId !== pointerId) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 4) return;   // ketukan biasa tidak menggeser
    if (!drag.moved) { drag.moved = true; ensureCustom(); }
    const c = entry(drag.id);
    c.fx = Math.min(1, Math.max(0, (e.clientX - drag.ox) / innerWidth));
    c.fy = Math.min(1, Math.max(0, (e.clientY - drag.oy) / innerHeight));
    applyOne(drag.id, work); markOverlaps();
  }
  function onUp(e) {
    if (!drag || e.pointerId !== pointerId) return;
    const d = drag; drag = null; pointerId = null;
    if (d.moved) { resolveOverlap(d.id); markOverlaps(); }
  }

  /* ---------- tumpang tindih ---------- */
  function rects() { const o = {}; visibleIds().forEach((id) => { o[id] = el(id).getBoundingClientRect(); }); return o; }
  const hit = (a, b) => !(a.right <= b.left + 1 || a.left >= b.right - 1 || a.bottom <= b.top + 1 || a.top >= b.bottom - 1);
  let baseOv = {};   // pasangan yang sudah tumpang tindih pada tata letak bawaan (bukan salah pemain)
  const pk = (a, b) => a < b ? a + '|' + b : b + '|' + a;
  function overlapsOf(id, R) { const o = []; Object.keys(R).forEach((k) => { if (k !== id && k !== 'joy' && id !== 'joy' && !baseOv[pk(id, k)] && hit(R[id], R[k])) o.push(k); }); return o; }
  function computeBase() {
    baseOv = {}; const R0 = rects();
    const saved = work; work = { preset: 'default', custom: {} }; applyAll(work); const R = rects(); work = saved;
    const ks = Object.keys(R); for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) if (hit(R[ks[i]], R[ks[j]])) baseOv[pk(ks[i], ks[j])] = 1;
    applyAll(work);
  }
  function resolveOverlap(id) {
    if (id === 'btnInteract') return;
    let R = rects(); if (!R[id] || !overlapsOf(id, R).length) return;
    const c = entry(id), base = centerOf(id), vw = innerWidth, vh = innerHeight;
    for (let rad = 8; rad <= 200; rad += 8) {
      for (let k = 0; k < 16; k++) {
        const ang = k * Math.PI / 8, x = base.x + Math.cos(ang) * rad, y = base.y + Math.sin(ang) * rad;
        c.fx = Math.min(1, Math.max(0, x / vw)); c.fy = Math.min(1, Math.max(0, y / vh));
        applyOne(id, work); R = rects();
        if (R[id] && !overlapsOf(id, R).length) return;
      }
    }
    c.fx = base.x / vw; c.fy = base.y / vh; applyOne(id, work);   // tidak ada ruang kosong: biarkan, tampilkan peringatan
  }
  function markOverlaps() {
    const R = rects(); let n = 0; const pairs = {};
    IDS.forEach((id) => { const e = el(id); if (e) e.classList.remove('hud-ov'); });
    Object.keys(R).forEach(function (a) { overlapsOf(a, R).forEach(function (b) { if (a === 'btnInteract' || b === 'btnInteract') return; pairs[a] = pairs[b] = 1; }); });
    Object.keys(pairs).forEach((id) => { el(id).classList.add('hud-ov'); n++; });
    const w = $('heWarn'); if (!w) return;
    w.style.display = n ? '' : 'none'; w.textContent = n ? '⚠ ' + n + ' tombol saling menumpuk (garis merah). Geser agar tidak tumpang tindih.' : '';
  }

  /* ---------- masuk / keluar ---------- */
  const blockKeys = (e) => { if (editing && !(e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName))) { e.stopImmediatePropagation(); e.preventDefault(); } };
  let hudWasActive = false;
  function start() {
    if (editing) return;
    if (!SUPPORTED) { alert('Browser ini belum mendukung Custom HUD (butuh Chrome/WebView 104+).'); return; }
    try { J.Story && J.Story.SK && J.Story.SK.initUI && J.Story.SK.initUI(); } catch (e) { }
    editing = true; work = clone(cfg); snap = clone(cfg); sel = null;
    hudWasActive = $('hud').classList.contains('active');
    ['mainMenu', 'modeMenu', 'pauseMenu', 'arenaMenu', 'settingsMenu'].forEach((i) => $(i) && $(i).classList.add('hidden'));
    $('hud').classList.add('active');
    document.body.classList.add('hud-editing');
    if (!root) build();
    root.style.display = '';
    IDS.forEach((id) => { const e = el(id); if (e) e.classList.add('hud-el'); });
    window.addEventListener('keydown', blockKeys, true); window.addEventListener('keyup', blockKeys, true);
    computeBase(); applyAll(); select(null); syncPanel(); markOverlaps();
  }
  function end(save) {
    if (!editing) return;
    if (save) { cfg = sanitize(work); persist(); }
    editing = false; work = null;
    window.removeEventListener('keydown', blockKeys, true); window.removeEventListener('keyup', blockKeys, true);
    document.body.classList.remove('hud-editing');
    IDS.forEach((id) => { const e = el(id); if (e) e.classList.remove('hud-el', 'hud-sel', 'hud-ov'); });
    root.style.display = 'none';
    applyAll(cfg); syncSelect();
    if (!hudWasActive) $('hud').classList.remove('active');
    const sm = $('settingsMenu'); if (sm) sm.classList.remove('hidden');
    const st = $('settingsStatus'); if (st) st.textContent = save ? 'Tata letak HUD tersimpan.' : 'Perubahan HUD dibatalkan.';
  }

  /* ---------- pengaturan ---------- */
  function syncSelect() { const s = $('hudPreset'); if (s) s.value = cfg.preset; }
  function bind() {
    const b = $('hudCustomBtn'); if (b) b.addEventListener('click', start);
    const s = $('hudPreset');
    if (s) { s.value = cfg.preset; s.addEventListener('change', () => { cfg.preset = s.value; persist(); applyAll(cfg); }); }
  }

  /* ---------- sinkron layout (rotasi, resize, HUD tampil, tombol muncul) ---------- */
  let rt = 0;
  function relayout() { clearTimeout(rt); rt = setTimeout(() => { applyAll(); if (editing && sel) syncPanel(); }, 80); }
  window.addEventListener('resize', relayout);
  window.addEventListener('orientationchange', relayout);
  try { new MutationObserver(() => { if ($('hud').classList.contains('active')) relayout(); }).observe($('hud'), { attributes: true, attributeFilter: ['class'] }); } catch (e) { }
  /* tombol Skill 3 / U2 muncul-hilang mengikuti elemen: hitung ulang hanya saat status tampilnya berubah */
  const lastVis = {};
  function watchBtn(id) {
    const e = $(id); if (!e || lastVis[id] !== undefined) return; lastVis[id] = e.style.display !== 'none';
    try { new MutationObserver(() => { const v = e.style.display !== 'none'; if (v !== lastVis[id]) { lastVis[id] = v; relayout(); } }).observe(e, { attributes: true, attributeFilter: ['style'] }); } catch (x) { }
  }
  const poll = setInterval(() => { watchBtn('btnSkill3'); watchBtn('btnUlt2'); if (lastVis.btnSkill3 !== undefined && lastVis.btnUlt2 !== undefined) clearInterval(poll); }, 1000);

  J.HUD = { cfg: () => cfg, start: start, end: end, applyAll: applyAll, ids: IDS, setPresetSaved: (p) => { cfg.preset = p; persist(); applyAll(cfg); syncSelect(); }, state: () => ({ editing: editing, work: work, sel: sel }), key: KEY, supported: SUPPORTED, _test: { select: select, setProp: setProp, setPreset: setPreset } };

  function init() { bind(); applyAll(cfg); setTimeout(() => applyAll(cfg), 800); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
