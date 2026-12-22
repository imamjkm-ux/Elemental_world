/* v14_core.js - V1.4.0: Render Distance, Reset Game, NPC Yogi (ksatria pendamping). Tidak mengubah sistem lama. */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE; if (!J || !T) return;
  const $ = function (id) { return document.getElementById(id); };

  /* ================= RENDER DISTANCE ================= */
  const RD = J.RD = {
    levels: { low: { label: 'Rendah', m: 0.6, cull: 85 }, medium: { label: 'Sedang', m: 1, cull: 150 }, high: { label: 'Tinggi', m: 1.5, cull: 240 }, ultra: { label: 'Ultra', m: 2.2, cull: 420 } },
    level: 'medium', inst: [], px: 1e9, pz: 1e9, acc: 0, fogBase: null, ready: false, shown: 0, total: 0,
    cur: function () { return this.levels[this.level] || this.levels.medium; },
    scan: function () {
      const G = J.Game; if (!G || !G.scene) return;
      const have = this.inst.map(function (e) { return e.o; });
      G.scene.children.forEach(function (o) {
        if (!o.isInstancedMesh || o.userData.rdSkip || have.indexOf(o) >= 0) return;
        const n = o.count, src = new Float32Array(o.instanceMatrix.array.slice(0, n * 16));
        const col = o.instanceColor ? new Float32Array(o.instanceColor.array.slice(0, n * 3)) : null;
        RD.inst.push({ o: o, n: n, src: src, col: col });
      });
      this.ready = true; this.px = 1e9;
    },
    set: function (name, silent) {
      if (!this.levels[name]) name = 'medium';
      this.level = name;
      if (J.Quality) { J.Quality.settings.renderDist = name; if (!silent) J.Quality.saveSettings(); }
      const c = this.cur(), CH = J.Chunks;
      if (CH && CH.cfg) { CH.cfg.activateRadius = 95 * c.m; CH.cfg.deactivateRadius = Math.max(150 * c.m, 95 * c.m + 40); }
      const f = J.Game && J.Game.scene && J.Game.scene.fog;
      if (f) { if (!this.fogBase) this.fogBase = { n: f.near, f: f.far }; }
      this.px = 1e9; // paksa susun ulang
    },
    rebuild: function (x, z) {
      const R = this.cur().cull, R2 = R * R; let shown = 0, total = 0;
      /* V2.0: kerucut pandang kamera (frustum manual untuk instance) */
      let fx = 0, fz = 0, cone = false; const cam = J.Game && J.Game.camera;
      if (cam) { const d = new T.Vector3(); cam.getWorldDirection(d); const l = Math.hypot(d.x, d.z); if (l > 0.3) { fx = d.x / l; fz = d.z / l; cone = true; this.fx = fx; this.fz = fz; } }
      const CX = cam ? cam.position.x : x, CZ = cam ? cam.position.z : z;
      this.inst.forEach(function (it) {
        const m = it.o.instanceMatrix.array, c = it.o.instanceColor ? it.o.instanceColor.array : null; let k = 0;
        for (let i = 0; i < it.n; i++) {
          const dx = it.src[i * 16 + 12] - x, dz = it.src[i * 16 + 14] - z;
          const d2 = dx * dx + dz * dz; if (d2 > R2) continue;
          if (cone && d2 > 900) { const ex = it.src[i * 16 + 12] - CX, ez = it.src[i * 16 + 14] - CZ, el = Math.sqrt(ex * ex + ez * ez) || 1; if ((ex * fx + ez * fz) / el < 0.2 - 14 / el) continue; }
          for (let j = 0; j < 16; j++) m[k * 16 + j] = it.src[i * 16 + j];
          if (c && it.col) { c[k * 3] = it.col[i * 3]; c[k * 3 + 1] = it.col[i * 3 + 1]; c[k * 3 + 2] = it.col[i * 3 + 2]; }
          k++;
        }
        it.o.count = k; it.o.instanceMatrix.needsUpdate = true; if (it.o.instanceColor) it.o.instanceColor.needsUpdate = true;
        shown += k; total += it.n;
      });
      this.shown = shown; this.total = total;
    },
    update: function (dt) {
      if (!J.Game || !J.Game.scene) return;
      if (!this.ready) { if (J.Quality && J.Quality.settings.renderDist) this.set(J.Quality.settings.renderDist, true); else this.set('medium', true); this.scan(); }
      this.acc += dt; if (this.acc < 0.25) return; this.acc = 0;
      const P = J.rpg && J.rpg.Stats && J.Game.Player ? null : null, pl = (J.Story && J.Story.C && J.Story.C.Player);
      const pos = pl && pl.pos; if (!pos) return;
      const cam = J.Game.camera; let turned = false;
      if (cam && this.fx !== undefined) { const d = new T.Vector3(); cam.getWorldDirection(d); const l = Math.hypot(d.x, d.z) || 1; turned = (d.x / l) * this.fx + (d.z / l) * this.fz < 0.94; }
      if (!turned && Math.hypot(pos.x - this.px, pos.z - this.pz) < 4) return;
      this.px = pos.x; this.pz = pos.z; this.rebuild(pos.x, pos.z);
    }
  };

  function injectUI() {
    const q = $('qualitySelect'); if (!q || $('renderDistSelect')) return;
    const lab = document.createElement('label'); lab.className = 'menu-label'; lab.setAttribute('for', 'renderDistSelect'); lab.textContent = 'JARAK RENDER';
    const sel = document.createElement('select'); sel.id = 'renderDistSelect'; sel.className = 'menu-select';
    sel.innerHTML = '<option value="low">Rendah (hemat baterai)</option><option value="medium">Sedang</option><option value="high">Tinggi</option><option value="ultra">Ultra (jauh, berat)</option>';
    q.insertAdjacentElement('afterend', sel); q.insertAdjacentElement('afterend', lab); // lab sebelum sel
    sel.value = (J.Quality && J.Quality.settings.renderDist) || 'medium';
    sel.addEventListener('change', function () { RD.set(sel.value); const s = $('settingsStatus'); if (s) s.textContent = 'Jarak render ' + RD.cur().label + ' diterapkan dan disimpan.'; });
    /* tombol Reset Game */
    const warn = document.createElement('div'); warn.style.cssText = 'margin-top:14px';
    warn.innerHTML = '<label class="menu-label">DATA PERMAINAN</label><button id="resetGameBtn" type="button" class="menu-select" style="width:100%;border-color:#ff5a6a;color:#ff9aa4;text-align:center;font-weight:700">RESET GAME</button>';
    const st = $('settingsStatus'); if (st) st.parentNode.insertBefore(warn, st); else q.parentNode.appendChild(warn);
    const ov = document.createElement('div'); ov.id = 'resetConfirm';
    ov.style.cssText = 'position:fixed;inset:0;z-index:100000;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.7)';
    ov.innerHTML = '<div style="max-width:340px;background:#10141f;border:1px solid #ff5a6a;border-radius:14px;padding:18px;color:#e8ecf5;font:14px/1.5 sans-serif;text-align:center"><b style="font-size:16px;color:#ff9aa4">RESET GAME?</b><p>Level, Fusion, misi, cerita, item dan semua progres akan dihapus dan kamu mulai dari awal seperti pemain baru. Pengaturan grafis dan kontrol tidak dihapus.</p><div style="display:flex;gap:10px;justify-content:center"><button id="resetNo" type="button" style="padding:10px 22px;border-radius:10px;border:1px solid #567;background:#1c2436;color:#fff">BATAL</button><button id="resetYes" type="button" style="padding:10px 22px;border-radius:10px;border:0;background:#d6384a;color:#fff;font-weight:700">RESET</button></div></div>';
    document.body.appendChild(ov);
    $('resetGameBtn').addEventListener('click', function () { ov.style.display = 'flex'; });
    $('resetNo').addEventListener('click', function () { ov.style.display = 'none'; });
    $('resetYes').addEventListener('click', function () { J.resetGame(); });
  }
  J.resetGame = function () {
    try { if (J.rpg && J.rpg.Stats) J.rpg.Stats.importing = true; } catch (e) { }
    try { localStorage.removeItem('jkm_elemental_profile_v1'); localStorage.removeItem('jkm_yogi_v1'); localStorage.removeItem('jkm_world2_v1'); localStorage.removeItem('jkm_zeus17'); localStorage.removeItem('jkm_cg17'); } catch (e) { }
    try { if (J.Quality) J.Quality.saveSettings(); } catch (e) { }
    J.resetDone = true;
    if (window.__JKM_NO_RELOAD) return;
    location.reload();
  };
  /* Quality.loadSettings tidak mengenal renderDist: baca langsung dari penyimpanan */
  function loadRD() {
    try { const d = JSON.parse(localStorage.getItem(J.Quality.KEY) || '{}'); if (d && RD.levels[d.renderDist]) J.Quality.settings.renderDist = d.renderDist; } catch (e) { }
  }

  /* ================= NPC YOGI ================= */
  const Y = J.Yogi = { npc: null, mode: 'guard', hp: 300, max: 300, down: false, atkT: 0, hitT: 0, st: 'idle', blockT: 0, swingT: 0, acc: 0, home: { x: -4, z: 12 }, hurtAcc: 0, fleeing: false, sword: null, shield: null };
  function saveY() { try { localStorage.setItem('jkm_yogi_v1', JSON.stringify({ mode: Y.mode, hp: Y.hp, down: Y.down })); } catch (e) { } }
  function loadY() { try { const d = JSON.parse(localStorage.getItem('jkm_yogi_v1') || 'null'); if (d) { if (['guard', 'follow', 'stay'].indexOf(d.mode) >= 0) Y.mode = d.mode; Y.hp = Math.max(1, Math.min(Y.max, +d.hp || Y.max)); Y.down = !!d.down; if (Y.down) Y.hp = 0; } } catch (e) { } }
  function mat(c, e) { return new T.MeshLambertMaterial({ color: c, flatShading: true, emissive: e || 0x000000 }); }
  function bx(w, h, d, m, x, y, z, p) { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); p.add(o); return o; }
  function gear(n) {
    const m = n.model, steel = mat(0xb8c2d0), dark = mat(0x4a5568), gold = mat(0xd8b04a, 0x332200), blue = mat(0x2a4a9a);
    if (m.armR) { const sw = new T.Group(); bx(0.1, 1.5, 0.05, steel, 0, 0.8, 0, sw); bx(0.34, 0.08, 0.1, gold, 0, 0.0, 0, sw); bx(0.08, 0.3, 0.08, dark, 0, -0.18, 0, sw); sw.position.set(0, -0.85, 0.3); sw.rotation.x = Math.PI / 2 - 0.15; m.armR.add(sw); Y.sword = sw; }
    if (m.armL) { const sh = new T.Group(); bx(0.12, 0.85, 0.7, blue, 0, 0, 0, sh); bx(0.14, 0.7, 0.08, gold, 0, 0, 0, sh); bx(0.14, 0.08, 0.56, gold, 0, 0, 0, sh); sh.position.set(-0.22, -0.7, 0.05); m.armL.add(sh); Y.shield = sh; }
    if (m.head) { bx(0.62, 0.3, 0.62, steel, 0, 0.3, 0, m.head); bx(0.1, 0.26, 0.1, mat(0xcc2a2a), 0, 0.58, 0, m.head); }
    Y.fx = new T.Mesh(new T.RingGeometry(0.2, 0.32, 20), new T.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
    Y.fx.visible = false; J.Game.scene.add(Y.fx);
  }
  function dlgRoot() {
    const n = Y.npc;
    if (Y.down) {
      const has = J.rpg.Inventory.count('potion') > 0;
      return { text: 'Yogi tergeletak lemah... Ramuan herbal dari desa bisa membangunkannya.', choices: [
        { label: has ? 'Beri Ramuan Herbal (-1 Ramuan HP)' : 'Aku belum punya ramuan', run: function () { if (!has) return null; J.rpg.Inventory.add('potion', -1); Y.down = false; Y.hp = Y.max; Y.mode = 'guard'; n.model.group.rotation.z = 0; saveY(); J.rpg.UI.toast('Yogi bangkit kembali!', 'good'); return { text: 'Terima kasih... Pedangku siap lagi. Aku menjaga desa dulu sampai kau memanggilku.', choices: [{ label: 'Baik' }] }; } },
        { label: 'Nanti' }] };
    }
    const c = [
      { label: '1. IKUT BERTARUNG', run: function () { Y.mode = 'follow'; Y.fleeing = false; saveY(); return { text: 'Siap! Pedang dan perisaiku bersamamu. Ayo kita tebas monster-monster itu!', choices: [{ label: 'Ayo' }] }; } },
      { label: '2. aku akan pergi', run: function () { Y.mode = 'stay'; saveY(); return { text: 'Baik. Aku berjaga-jaga di sekitar pulau ini. Hati-hati di luar sana.', choices: [{ label: 'Terima kasih' }] }; } },
      { label: '3. JAGA DESA', run: function () { Y.mode = 'guard'; saveY(); return { text: 'Serahkan desa padaku. Tak ada monster yang akan lewat selama aku berdiri.', choices: [{ label: 'Percayakan' }] }; } }
    ];
    return { text: 'Aku Yogi, ksatria penjaga desa ini. HP ' + Math.round(Y.hp) + '/' + Y.max + '. Apa rencanamu?', choices: c };
  }
  function create() {
    const N = J.rpg.NPCs;
    const d = { id: 'yogi', name: 'Yogi', role: 'Ksatria Desa', x: Y.home.x, z: Y.home.z,
      look: { shirt: 0x8a94a8, pants: 0x3a4252, hair: 0x2a1a10, pads: 0xb8c2d0, belt: 0xd8b04a, cape: 0x2a4a9a },
      sched: 'villager', story: true, marker: function () { return '⚔'; }, dialog: dlgRoot };
    const n = N.add(d); n.L = null; n.yogi = true; n.story = true; n.static = true; Y.npc = n; Y.home = { x: n.pos.x, z: n.pos.z };
    gear(n); loadY();
    if (Y.down) n.model.group.rotation.z = -Math.PI / 2 * 0.98;
    n.label.style.display = '';
  }
  function hostile(m) { return m && !m.dead && !m.released && !(m.riseT > 0) && !m.friendly && !(m.def && (m.def.ally || m.def.npc)); }
  function stepTo(n, tx, tz, sp, dt, stopD) {
    const dx = tx - n.pos.x, dz = tz - n.pos.z, d = Math.hypot(dx, dz);
    if (d <= stopD) return d;
    const s = Math.min(sp * dt, d - stopD); let nx = n.pos.x + dx / d * s, nz = n.pos.z + dz / d * s;
    const cols = J.Game.colliders;
    for (let i = 0; i < cols.length; i++) { const c = cols[i]; if (c === n.col || c.npc) continue; const ox = nx - c.x, oz = nz - c.z, dd = Math.hypot(ox, oz), rr = (c.r || 1) + 0.55; if (dd < rr && dd > 0.001) { nx = c.x + ox / dd * rr; nz = c.z + oz / dd * rr; } }
    const h = J.Game.heightAt(nx, nz);
    if (h < 0.9) { // jangan masuk air
      return d;
    }
    n.pos.set(nx, h, nz); n.col.x = nx; n.col.z = nz; n.heading = Math.atan2(dx, dz);
    return d;
  }
  function pose(n, t, moving, atk, blk, dt) {
    const m = n.model, g = m.group; g.position.copy(n.pos); g.rotation.y = n.heading;
    const w = performance.now() / 150;
    if (moving) { m.legL.rotation.x = Math.sin(w) * 0.6; m.legR.rotation.x = -Math.sin(w) * 0.6; }
    else { m.legL.rotation.x *= 0.8; m.legR.rotation.x *= 0.8; }
    if (atk > 0) { const k = 1 - atk / 0.35; m.armR.rotation.x = -2.2 + k * 2.6; m.armR.rotation.z = 0; }
    else { m.armR.rotation.x = moving ? -Math.sin(w) * 0.4 : -0.3 + Math.sin(performance.now() / 600) * 0.03; }
    if (blk > 0) { m.armL.rotation.x = -1.35; } else m.armL.rotation.x = moving ? Math.sin(w) * 0.4 : 0;
  }
  function yHome(n) { const H = J.Game.heightAt(Y.home.x, Y.home.z); n.pos.set(Y.home.x, H, Y.home.z); if (n.col) { n.col.x = n.pos.x; n.col.z = n.pos.z; } n.model.group.scale.setScalar(1); n.model.group.position.copy(n.pos); Y.vanT = 0; Y.retT = 0; Y.stk = null; Y.wp = null; Y.returned = (Y.returned || 0) + 1; }
  /* true = masih dalam perjalanan pulang (Update berhenti). Teleport aman: langsung bila di luar pandangan/jauh dari pemain, kalau tidak melebur 0,7 dtk lebih dulu. */
  function returnHome(n, P, dt, R) {
    const g = n.model.group; Y.st = 'return';
    if (Y.vanT > 0) { Y.vanT -= dt; g.scale.setScalar(Math.max(0.02, Y.vanT / 0.7)); if (Y.vanT <= 0) { yHome(n); R.UI && R.UI.toast('Yogi kembali berjaga di Desa Utama', 'good'); } return true; }
    Y.retT = (Y.retT || 0) + dt;
    const v = n.pos.clone().project(J.Game.camera), seen = v.z < 1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15, far = Math.hypot(P.pos.x - n.pos.x, P.pos.z - n.pos.z) > 40;
    if (!seen || far) { yHome(n); return true; }
    if (Y.retT > 4) { Y.vanT = 0.7; const V = J.VFX; if (V && V.burst) V.burst(n.pos.x, n.pos.y + 1.2, n.pos.z, { n: 10, speed: 2, life: 0.6, s0: 0.5, s1: 0.05, c0: 0xffe9a0, c1: 0x8a94a8 }); }
    pose(n, 0, false, 0, 0, dt); return true;
  }
  Y.update = function (dt) {
    const R = J.rpg; if (!R || !R.NPCs || !R.NPCs.list.length || !J.Story || !J.Story.C) return;
    if (!Y.npc) { try { create(); } catch (e) { console.warn('Yogi gagal dibuat', e); Y.update = function () { }; } return; }
    const n = Y.npc, P = J.Story.C.Player, now = performance.now() / 1000;
    if (R.Arena && R.Arena.active) { n.model.group.visible = false; if (n.col) n.col.r = 0; return; } else if (!n.model.group.visible) { n.model.group.visible = true; n.col.r = 0.55; }
    if (R.Stats.dead) { /* pemain mati: Yogi pulang ke desa */ }
    n.model.group.visible = true;
    Y.atkT = Math.max(0, Y.atkT - dt); Y.swingT = Math.max(0, Y.swingT - dt); Y.blockT = Math.max(0, Y.blockT - dt); Y.hitT = Math.max(0, Y.hitT - dt);
    if (Y.down) { n.model.group.position.copy(n.pos); n.model.group.rotation.z = -1.5; return; }
    n.model.group.rotation.z = 0;
    /* V2.1.0: kembali ke Desa Utama bila bukan mode 'follow' tetapi berada di pulau lain (sebelumnya jalan lurus ke laut dan tersangkut di pantai) */
    if (Y.mode !== 'follow' && (Y.vanT > 0 || Math.hypot(n.pos.x - Y.home.x, n.pos.z - Y.home.z) > 280)) { if (returnHome(n, P, dt, R)) return; }
    const mons = R.Monsters.list, mon = []; for (let i = 0; i < mons.length; i++) if (hostile(mons[i])) mon.push(mons[i]);
    /* menerima serangan monster di dekatnya */
    Y.hurtAcc += dt;
    if (!J.Target && Y.hurtAcc > 1.3) {
      Y.hurtAcc = 0;
      for (const m of mon) {
        if (!(m.state === 'chase' || m.state === 'attack' || m.aggroT > 0)) continue;
        if (Math.hypot(m.pos.x - n.pos.x, m.pos.z - n.pos.z) > 2.6) continue;
        if (Math.hypot(m.pos.x - P.pos.x, m.pos.z - P.pos.z) < 2.2) continue; // monster sedang menyerang pemain
        let dmg = (m.def.dmg || 8) * (m.def.boss || m.def.sb ? 0.9 : 0.5); if (Y.blockT > 0) dmg *= 0.3;
        Y.hp -= dmg; Y.blockT = 0.5; R.UI && R.Labels && 0; break;
      }
      if (Y.hp <= 0) { Y.hp = 0; Y.down = true; Y.mode = 'guard'; saveY(); R.UI.toast('Yogi tumbang! Beri ramuan herbal di desa.', 'warn'); return; }
    }
    const pl = Math.hypot(P.pos.x - n.pos.x, P.pos.z - n.pos.z);
    const lowHp = Y.hp < Y.max * 0.3;
    if (lowHp && Y.mode === 'follow') { Y.mode = 'guard'; Y.fleeing = true; saveY(); R.UI.toast('Yogi terluka dan mundur ke desa', 'warn'); }
    /* pilih target */
    let tgt = null, td = 1e9; const ax = Y.mode === 'follow' ? P.pos : n.pos, rad = Y.mode === 'follow' ? 13 : (Y.mode === 'guard' ? 11 : 9);
    if (!(Y.fleeing && lowHp)) for (const m of mon) {
      if (Y.mode === 'guard' && Math.hypot(m.pos.x - Y.home.x, m.pos.z - Y.home.z) > 26) continue;
      const d = Math.hypot(m.pos.x - ax.x, m.pos.z - ax.z); if (d < rad && d < td) { td = d; tgt = m; }
    }
    let moving = false;
    if (tgt) {
      const d = stepTo(n, tgt.pos.x, tgt.pos.z, 6.2, dt, 1.7); moving = d > 1.9;
      n.heading = Math.atan2(tgt.pos.x - n.pos.x, tgt.pos.z - n.pos.z);
      if (d <= 2.2 && Y.atkT <= 0) {
        Y.atkT = 1.0; Y.swingT = 0.35;
        const lv = R.Stats.level || 1, big = tgt.def.boss || tgt.def.sb, dmg = Math.round((14 + lv * 4) * (big ? 0.8 : 1));
        R.Monsters.hurt(tgt, { amount: dmg }, 'neutral', null, n.pos);
        const V = J.VFX; if (V) { V.burst && V.burst(tgt.pos.x, tgt.pos.y + 1.2, tgt.pos.z, { n: 8, speed: 4, life: 0.35, s0: 0.5, s1: 0.05, c0: 0xffffff, c1: 0xffd070 }); }
        if (J.rpg.Audio && J.rpg.Audio.sfx) try { J.rpg.Audio.sfx('hit', 0.4); } catch (e) { }
      }
      if (td < 4 && Y.blockT <= 0 && tgt.state === 'chase' && Math.random() < dt * 1.2) Y.blockT = 0.8;
      Y.st = 'fight';
    } else if (Y.mode === 'follow') {
      const d = stepTo(n, P.pos.x - Math.sin(P.heading || 0) * 2.2 + 1.4, P.pos.z - Math.cos(P.heading || 0) * 2.2, pl > 10 ? 9 : 5.2, dt, 2.6); moving = d > 2.8;
      if (pl > 45) { n.pos.set(P.pos.x + 2, J.Game.heightAt(P.pos.x + 2, P.pos.z), P.pos.z); n.col.x = n.pos.x; n.col.z = n.pos.z; }
      Y.st = 'follow';
    } else if (Y.mode === 'guard') {
      const d = stepTo(n, Y.home.x, Y.home.z, Y.fleeing ? 8 : 4, dt, 0.8); moving = d > 1; Y.st = 'guard';
      if (d <= 1.2 && Y.fleeing) Y.fleeing = false;
      if (Y.hp < Y.max && d <= 1.5) Y.hp = Math.min(Y.max, Y.hp + dt * 2); // pulih perlahan di desa
    } else { // stay: berkeliaran di sekitar pulau awal
      Y.wT = (Y.wT || 0) - dt; if (Y.wT <= 0 || !Y.wp) { Y.wT = 4 + Math.random() * 4; Y.wp = { x: Y.home.x + (Math.random() - 0.5) * 60, z: Y.home.z + (Math.random() - 0.5) * 60 }; }
      const d = stepTo(n, Y.wp.x, Y.wp.z, 2.2, dt, 0.8); moving = d > 1; if (d <= 1.0) Y.wT = Math.min(Y.wT, 1.5); Y.st = 'stay';
    }
    /* deteksi macet: bergerak tapi tidak maju 3 dtk saat jauh dari rumah -> pulang (teleport aman) */
    if (moving && Y.mode !== 'follow' && !tgt) { Y.stk = Y.stk || { x: n.pos.x, z: n.pos.z, t: 0 }; Y.stk.t += dt; if (Y.stk.t > 3) { const mv = Math.hypot(n.pos.x - Y.stk.x, n.pos.z - Y.stk.z); Y.stk = null; if (mv < 0.5 && Math.hypot(n.pos.x - Y.home.x, n.pos.z - Y.home.z) > 3) { Y.vanT = 0.7; Y.stuckFix = (Y.stuckFix || 0) + 1; } } } else Y.stk = null;
    pose(n, now, moving, Y.swingT, Y.blockT, dt);
    if (Y.fx) { const on = Y.swingT > 0; Y.fx.visible = on; if (on) { Y.fx.material.opacity = Y.swingT / 0.35; Y.fx.position.set(n.pos.x + Math.sin(n.heading) * 1.3, n.pos.y + 1.3, n.pos.z + Math.cos(n.heading) * 1.3); Y.fx.rotation.set(0, n.heading, Y.swingT * 12); Y.fx.scale.setScalar(2.5 - Y.swingT * 3); } }
    Y.acc += dt; if (Y.acc > 5) { Y.acc = 0; saveY(); }
  };

  /* ================= registrasi ================= */
  const sys = { name: 'v14core', update: function (dt) { try { RD.update(dt); Y.update(dt); } catch (e) { if (!sys.err) { sys.err = 1; console.warn('v14core', e); } } } };
  J.Game.register(sys);
  document.addEventListener('DOMContentLoaded', function () { loadRD(); injectUI(); });
  if (document.readyState !== 'loading') { loadRD(); injectUI(); }
  window.addEventListener('pagehide', function () { saveY(); });
})();
