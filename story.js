/* =========================================================
   JKM: ELEMENTAL WORLD V1.2.1 - THE LOST DUALITY (Story Mode)
   story.js = MESIN: status cerita, quest, dialog, tracker, quest log, simpan.
   Modul lain: story_world.js (dunia/boss/elemen), story_cut.js (cutscene),
   story_data.js (isi 8 chapter). Semua lewat window.JKM.Story.
   ========================================================= */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE;
  const S = J.Story = J.Story || {};
  let C = null;

  /* ---------- status (disimpan) ---------- */
  function fresh() { return { v: 1, ch: 0, prologue: false, q: {}, flags: {}, found: {}, el: {}, title: '', cos: {}, pass: {}, portals: {}, track: null, ended: false, kills: 0, cuts: {} }; }
  S.st = fresh();
  S.QUESTS = []; S.qdef = {};
  S.rt = {};            // runtime objektif (tidak disimpan)
  S.inter = [];         // objek interaksi dunia
  S.nearInter = null;
  S.ready = false;

  S.bind = function (c) { C = c; S.C = c; };
  const $ = function (id) { return document.getElementById(id); };
  const hyp = Math.hypot;
  function save() { try { C && C.Stats.saveLocal(); } catch (e) { } }
  S.save = save;

  /* ---------- simpan / muat ---------- */
  S.exportSave = function () {
    const s = S.st;
    return { v: 1, ch: s.ch, prologue: !!s.prologue, q: s.q, flags: s.flags, found: s.found, el: s.el, title: s.title, cos: s.cos, pass: s.pass, portals: s.portals, track: s.track, ended: !!s.ended, kills: s.kills, cuts: s.cuts };
  };
  S.sanitize = function (d) {
    const out = fresh(); if (!d || typeof d !== 'object') return out;
    const id = function (k) { return typeof k === 'string' && /^[a-z0-9_]{1,40}$/.test(k); };
    out.ch = Math.max(0, Math.min(9, Math.floor(Number(d.ch)) || 0)); out.prologue = !!d.prologue; out.ended = !!d.ended;
    out.kills = Math.max(0, Math.min(1e7, Math.floor(Number(d.kills)) || 0));
    if (d.q && typeof d.q === 'object') Object.keys(d.q).slice(0, 200).forEach(function (k) {
      const q = d.q[k]; if (!id(k) || !q || (q.s !== 'active' && q.s !== 'done')) return;
      out.q[k] = { s: q.s, i: Math.max(0, Math.min(40, Math.floor(Number(q.i)) || 0)), p: Array.isArray(q.p) ? q.p.slice(0, 40).map(function (n) { return Math.max(0, Math.min(100000, Math.floor(Number(n)) || 0)); }) : [], tk: Array.isArray(q.tk) ? q.tk.filter(id).slice(0, 40) : [] };
    });
    ['flags', 'found', 'el', 'cos', 'pass', 'portals', 'cuts'].forEach(function (g) { if (d[g] && typeof d[g] === 'object') Object.keys(d[g]).slice(0, 200).forEach(function (k) { if (id(k) && d[g][k]) out[g][k] = d[g][k] === true ? true : (Number(d[g][k]) || true); }); });
    out.title = typeof d.title === 'string' ? d.title.replace(/[<>&"']/g, '').slice(0, 40) : '';
    out.track = id(d.track) ? d.track : null;
    return out;
  };
  S.load = function (d) { S.st = S.sanitize(d); };

  /* ---------- definisi quest ---------- */
  S.addQuest = function (d) {
    d.req = d.req || []; d.obj = d.obj || []; d.type = d.type || 'main'; d.reward = d.reward || {}; d.ch = d.ch == null ? 0 : d.ch;
    S.QUESTS.push(d); S.qdef[d.id] = d;
  };
  S.isDone = function (id) { const q = S.st.q[id]; return !!(q && q.s === 'done'); };
  S.isActive = function (id) { const q = S.st.q[id]; return !!(q && q.s === 'active'); };
  S.flag = function (k, v) { if (v === undefined) return !!S.st.flags[k]; S.st.flags[k] = v ? true : 0; if (!v) delete S.st.flags[k]; save(); };
  S.avail = function (d) {
    if (S.st.q[d.id]) return false;
    if (d.ch && d.ch > S.st.ch + 1 && d.type === 'main') return false;
    if (d.id === 'c1_find' && !S.st.flags.eldric_called) return false;   /* V2.1.0: dipicu cutscene panggilan Eldric */
    for (const r of d.req) if (!S.isDone(r)) return false;
    if (d.cond && !d.cond()) return false;
    if (d.post && !S.st.ended) return false;
    return true;
  };

  /* ---------- skrip dialog bertahap ---------- */
  S.script = function (lines, done, who) {
    let i = 0;
    const step = function () {
      const l = lines[i];
      if (!l) { if (done) done(); return null; }
      i++; const last = i >= lines.length;
      if (l.f) { try { l.f(); } catch (e) { console.warn(e); } }
      const node = { text: l.t, who: l.w || who, mood: l.m, choices: [] };
      if (l.ch) {
        l.ch.forEach(function (c) {
          node.choices.push({ label: c.l, run: function () { if (c.f) c.f(); if (c.go) return S.script(c.go, done, who); if (c.end) { if (done) done(); return null; } return step(); } });
        });
      } else node.choices.push({ label: last ? 'Selesai ▶' : 'Lanjut ▶', run: step });
      return node;
    };
    return step();
  };
  /* dialog khusus (tanpa NPC dunia) - dipakai cutscene/bisikan */
  S.talkNode = null;

  /* ---------- NPC ---------- */
  S.wrapNPC = function (npc) {
    if (npc._sw) return; npc._sw = true;
    const orig = npc.dialog, om = npc.marker;
    npc.dialog = function () { return S.npcNode(npc, orig); };
    npc.marker = function () { return S.markerFor(npc.id) || (om ? om.call(npc) : ''); };
  };
  S.curObj = function (q) { const d = S.qdef[q.id]; return d ? d.obj[q.i] : null; };
  S.actives = function () { const a = []; for (const k in S.st.q) { const q = S.st.q[k]; if (q.s === 'active' && S.qdef[k]) { q.id = k; a.push(q); } } return a; };
  S.markerFor = function (npcId) {
    for (const q of S.actives()) { const o = S.curObj(q); if (o && o.k === 'talk' && o.npc === npcId) return '❓'; }
    for (const d of S.QUESTS) if (d.giver === npcId && !d.auto && S.avail(d)) return '❗';
    return '';
  };
  S.npcNode = function (npc, orig) {
    // 1) objektif bicara yang sedang menunggu NPC ini
    for (const q of S.actives()) {
      const o = S.curObj(q);
      if (o && o.k === 'talk' && o.npc === npc.id && (!o.cond || o.cond())) {
        S.face(npc);
        return S.script(o.say || [{ w: npc.name, t: '...' }], function () { S.advance(q.id); }, npc.name);
      }
    }
    // 2) dialog bawaan + tawaran quest
    let node = orig ? orig() : { text: '...', choices: [{ label: 'Pergi', run: function () { return null; } }] };
    node = Object.assign({}, node); node.choices = (node.choices || []).slice();
    const extra = [];
    for (const d of S.QUESTS) {
      if (d.giver === npc.id && !d.auto && S.avail(d)) extra.push({ label: '❗ ' + d.name, run: function () { return S.offerNode(d, npc); } });
    }
    for (const q of S.actives()) {
      const d = S.qdef[q.id];
      if (d.giver === npc.id && !d.auto) extra.push({ label: '📜 Kabar misi: ' + d.name, run: function () { const o = S.curObj(q); return { text: (d.remind || 'Teruskan tugasmu.') + ' (Sekarang: ' + (o ? S.objText(q, o) : '-') + ')', who: npc.name, choices: [{ label: 'Baik ▶', run: function () { return null; } }] }; } });
    }
    if (npc.sline && !extra.length) { const sl = npc.sline(); if (sl) node.text = sl; }
    node.choices = extra.concat(node.choices);
    S.face(npc);
    return node;
  };
  S.offerNode = function (d, npc) {
    const lines = (d.offer || [{ t: d.desc }]).slice();
    const last = lines.pop();
    const pre = lines.length ? S.script(lines, null, npc.name) : null;
    const fin = { text: last.t, who: last.w || npc.name, mood: last.m, choices: [{ label: '✔ Terima misi', run: function () { S.start(d.id); return null; } }, { label: 'Nanti saja', run: function () { return null; } }] };
    if (!pre) return fin;
    // rangkaian: baris awal, lalu tawaran
    let i = 0; const all = lines.concat([]);
    const step = function () { const l = all[i++]; if (!l) return fin; return { text: l.t, who: l.w || npc.name, mood: l.m, choices: [{ label: 'Lanjut ▶', run: step }] }; };
    return step();
  };
  S.face = function (npc) { npc.faceT = 6; };
  /* animasi NPC cerita (bukan Living) */
  S.animNPC = function (n, dt) {
    const m = n.model; if (!m || !n.story) return;
    const pp = C.Player.pos, d = hyp(pp.x - n.pos.x, pp.z - n.pos.z);
    n.faceT = Math.max(0, (n.faceT || 0) - dt);
    if (d < 9 || n.faceT > 0) { const want = Math.atan2(pp.x - n.pos.x, pp.z - n.pos.z); let df = want - n.heading; while (df > Math.PI) df -= 6.283; while (df < -Math.PI) df += 6.283; n.heading += df * Math.min(1, dt * 5); }
    m.group.rotation.y = n.heading;
    const t = performance.now() / 1000 + n.phase, talk = C.NPCs && C.NPCs.near === n && C.UI.modal === 'dialog';
    const r = m;
    if (m.root) m.root.position.y = Math.sin(t * 1.6) * 0.012;
    const aR = r.armR, aL = r.armL;
    if (aR && aR.rotation) aR.rotation.x = talk ? -0.9 + Math.sin(t * 5) * 0.35 : Math.sin(t * 1.3) * 0.05;
    if (aL && aL.rotation) aL.rotation.x = talk ? -0.4 + Math.sin(t * 4 + 1) * 0.2 : -Math.sin(t * 1.3) * 0.05;
    if (r.head && r.head.rotation) r.head.rotation.x = talk ? 0.12 + Math.sin(t * 3) * 0.06 : 0;
  };

  /* ---------- quest: mulai / progres / selesai ---------- */
  S.objText = function (q, o) {
    const p = q.p[q.i] || 0, n = o.n || 1;
    return o.text + (n > 1 ? ' (' + Math.min(p, n) + '/' + n + ')' : ' (' + (p >= 1 ? 1 : 0) + '/1)');
  };
  S.start = function (id, silent) {
    const d = S.qdef[id]; if (!d || S.st.q[id]) return false;
    S.st.q[id] = { s: 'active', i: 0, p: d.obj.map(function () { return 0; }), tk: [] };
    S.st.q[id].id = id;
    if (!S.st.track || !S.isActive(S.st.track) || d.type === 'main') S.st.track = id;
    if (d.onStart) { try { d.onStart(); } catch (e) { console.warn(e); } }
    if (!silent && C) { C.UI.banner((d.type === 'main' ? 'MISI UTAMA: ' : d.type === 'side' ? 'MISI TAMBAHAN: ' : d.type === 'explore' ? 'EKSPLORASI: ' : d.type === 'trial' ? 'UJIAN GUARDIAN: ' : d.type === 'combat' ? 'MISI TEMPUR: ' : 'MISI: ') + d.name); if (C.Audio) C.Audio.sfx('charge', 0.5); }
    S.enter(S.st.q[id]);
    save(); S.refreshLog();
    return true;
  };
  S.enter = function (q) {
    const d = S.qdef[q.id], o = d.obj[q.i]; if (!o) return;
    S.rt[q.id + ':' + q.i] = { born: C.Game.time };
    const k = S.K[o.k]; if (o.enter) { try { o.enter(q); } catch (e) { console.warn(e); } }
    if (k && k.enter) k.enter(q, o, S.rt[q.id + ':' + q.i]);
    if (C) C.UI.toast('▶ ' + o.text, 'good');
  };
  S.leave = function (q) {
    const d = S.qdef[q.id], o = d.obj[q.i]; if (!o) return;
    const k = S.K[o.k]; if (k && k.exit) k.exit(q, o, S.rt[q.id + ':' + q.i]);
    delete S.rt[q.id + ':' + q.i];
  };
  S.advance = function (id) {
    const q = S.st.q[id]; if (!q || q.s !== 'active') return;
    const d = S.qdef[id], o = d.obj[q.i];
    S.leave(q);
    if (o && o.done) { try { o.done(q); } catch (e) { console.warn(e); } }
    q.i++;
    if (q.i >= d.obj.length) S.finish(id); else { S.enter(q); save(); S.refreshLog(); }
  };
  S.addProg = function (q, n) {
    const d = S.qdef[q.id], o = d.obj[q.i]; if (!o) return;
    q.p[q.i] = Math.min(o.n || 1, (q.p[q.i] || 0) + (n == null ? 1 : n));
    if (q.p[q.i] >= (o.n || 1)) S.advance(q.id); else { C.UI.toast(S.objText(q, o), 'good'); save(); S.refreshLog(); }
  };
  S.finish = function (id) {
    const q = S.st.q[id], d = S.qdef[id]; if (!q || q.s === 'done') return;
    q.s = 'done'; q.i = d.obj.length;
    S.giveReward(d.reward, d);
    if (S.st.track === id) S.st.track = null;
    C.UI.banner('✔ MISI SELESAI: ' + d.name);
    if (C.Audio) C.Audio.sfx('charge', 0.6);
    if (d.onDone) { try { d.onDone(); } catch (e) { console.warn(e); } }
    S.pickTrack();
    save(); S.refreshLog();
  };
  S.pickTrack = function () {
    if (S.st.track && S.isActive(S.st.track)) return;
    const a = S.actives(); const m = a.find(function (q) { return S.qdef[q.id].type === 'main'; }) || a[0];
    S.st.track = m ? m.id : null;
  };
  S.giveReward = function (r, d) {
    const parts = [];
    if (r.exp) { C.Stats.addExp(r.exp); parts.push('+' + r.exp + ' EXP'); }
    if (r.gold) { C.Inventory.add('gold', r.gold); parts.push('+' + r.gold + ' Gold'); }
    if (r.shard) { C.Inventory.add('shard', r.shard); parts.push('+' + r.shard + ' Elemental Shard'); }
    if (r.items) Object.keys(r.items).forEach(function (k) { C.Inventory.add(k, r.items[k]); parts.push('+' + r.items[k] + ' ' + (C.ITEM_DEFS[k] ? C.ITEM_DEFS[k].name : k)); });
    if (r.title) { S.st.title = r.title; parts.push('Gelar: ' + r.title); }
    if (r.cos) { S.st.cos[r.cos] = true; parts.push('Kosmetik: ' + (S.COS[r.cos] || r.cos)); }
    if (r.pass) { S.st.pass[r.pass] = true; parts.push('Akses ' + r.pass); }
    if (r.skillNote) parts.push(r.skillNote);
    if (parts.length) C.UI.toast('Hadiah: ' + parts.join(' · '), 'good');
  };
  S.COS = { halo: 'Halo Nexus', cape: 'Aura Penjaga', crown: 'Mahkota Duality' };
  S.rewardText = function (r) {
    const p = [];
    if (r.exp) p.push(r.exp + ' EXP'); if (r.gold) p.push(r.gold + ' Gold'); if (r.shard) p.push(r.shard + ' Elemental Shard');
    if (r.items) Object.keys(r.items).forEach(function (k) { p.push(r.items[k] + '× ' + (C.ITEM_DEFS[k] ? C.ITEM_DEFS[k].name : k)); });
    if (r.title) p.push('Gelar "' + r.title + '"'); if (r.cos) p.push('Kosmetik ' + (S.COS[r.cos] || r.cos)); if (r.pass) p.push('Akses ' + r.pass); if (r.skillNote) p.push(r.skillNote);
    return p.join(' · ') || '-';
  };

  /* ---------- jenis objektif ---------- */
  const K = S.K = {};
  K.talk = { enter: function () { } };
  K.goto = {
    tick: function (q, o) {
      const p = S.sitePos(o.at); if (!p) return;
      if (S.realmOf(C.Player.pos) !== (p.realm || null)) return;
      if (hyp(C.Player.pos.x - p.x, C.Player.pos.z - p.z) <= (o.r || 6)) { S.addProg(q, 1); }
    }
  };
  K.kill = {
    onKill: function (q, o, m) {
      if (m.sq) return;
      if (o.mon && o.mon !== 'any' && m.def.id !== o.mon && m.def.base !== o.mon) return;
      if (o.island && S.islandOf(m.pos) !== o.island) return;
      S.addProg(q, 1);
    }
  };
  K.wave = {
    enter: function (q, o, r) { r.mons = []; r.spawned = false; },
    exit: function (q, o, r) { S.clearMons(r.mons); },
    tick: function (q, o, r, dt) {
      const p = S.sitePos(o.at); if (!p) return;
      const pp = C.Player.pos, here = S.realmOf(pp) === (p.realm || null), d = here ? hyp(pp.x - p.x, pp.z - p.z) : 1e9;
      r.mons = r.mons.filter(function (m) { return !m.dead || m.deathT > 0; });
      const alive = r.mons.filter(function (m) { return !m.dead; }).length;
      if (!r.spawned && d < (o.trigger || 70) && !C.Stats.dead) {
        r.spawned = true; const need = (o.n || 1) - (q.p[q.i] || 0);
        r.mons = S.spawnWave(o, p, need, q.id + ':' + q.i);
        if (o.say) S.bark(o.say[0], o.say[1]);
      }
      if (r.spawned && (C.Stats.dead || d > (o.leave || 160))) { S.clearMons(r.mons); r.mons = []; r.spawned = false; }
      if (r.spawned && o.waves && alive === 0 && r.mons.length === 0 && (q.p[q.i] || 0) < (o.n || 1)) r.spawned = false;
    },
    onKill: function (q, o, m, r) { if (m.sq !== q.id + ':' + q.i) return; S.addProg(q, 1); }
  };
  K.collect = {
    enter: function (q, o, r) {
      r.items = [];
      const got = q.tk || (q.tk = []);
      (o.pts || []).forEach(function (sid, idx) { if (got.indexOf(sid) >= 0) return; const p = S.sitePos(sid); if (p) r.items.push(S.makePickup(sid, p, o)); });
    },
    exit: function (q, o, r) { (r.items || []).forEach(S.removePickup); r.items = []; },
    tick: function (q, o, r, dt) {
      const pp = C.Player.pos;
      for (const it of r.items) {
        if (it.gone) continue;
        const here = S.realmOf(pp) === (it.p.realm || null);
        it.mesh.visible = here; if (!here) continue;
        it.mesh.rotation.y += dt * 2; it.mesh.position.y = it.p.y + 1.1 + Math.sin(performance.now() / 400 + it.p.x) * 0.2;
        if (hyp(pp.x - it.p.x, pp.z - it.p.z) < Math.max(o.pr || 0, 3.8)) {
          it.gone = true; S.removePickup(it); (q.tk || (q.tk = [])).push(it.id);
          S.pickupFx(it.p, o.color || 0x8fe0ff);
          if (o.note && o.note[it.id]) S.readNote(o.note[it.id], it.id);
          if (o.found) S.st.found[it.id] = true;
          S.addProg(q, 1); return;
        }
      }
    }
  };
  K.activate = {
    enter: function (q, o, r) {
      const p = S.sitePos(o.at); if (!p) return;
      r.id = q.id + ':' + q.i;
      S.addInter({ id: r.id, x: p.x, z: p.z, realm: p.realm || null, r: o.ir || 4, label: o.label || 'AKTIFKAN', fn: function () {
        if (o.needEl && C.Combat.element !== o.needEl) { C.UI.toast(o.hint || ('Simbol menolak. Gunakan elemen ' + (C.ELEMENTS[o.needEl] ? C.ELEMENTS[o.needEl].name : o.needEl) + '.'), 'warn'); S.shake(0.1, 0.2); return; }
        if (o.act) o.act(q); S.activateFx(p, o.color || 0xffe08a); S.addProg(q, 1);
      } });
    },
    exit: function (q, o, r) { S.removeInter(r.id); }
  };
  K.boss = {
    enter: function (q, o, r) { r.m = null; r.dead = false; },
    exit: function (q, o, r) { if (r.m) S.removeBoss(r.m); r.m = null; },
    tick: function (q, o, r, dt) {
      const p = S.sitePos(o.at); if (!p) return;
      const pp = C.Player.pos, here = S.realmOf(pp) === (p.realm || null), d = here ? hyp(pp.x - p.x, pp.z - p.z) : 1e9;
      if (r.m && (C.Stats.dead || d > (o.leave || 170))) { S.removeBoss(r.m); r.m = null; return; }
      if (!r.m && !C.Stats.dead && d < (o.trigger || 55) && !S.busy()) { r.m = S.spawnBoss(o.boss, p, q.id + ':' + q.i, o); }
    },
    onKill: function (q, o, m) { if (m.sq !== q.id + ':' + q.i) return; const r = S.rt[q.id + ':' + q.i]; if (r) r.m = null; S.bossDefeated(m, q, o); S.addProg(q, 1); }
  };
  K.bosskill = {
    enter: function (q, o) { if (C.Stats.defeatedBosses && C.Stats.defeatedBosses[o.id]) { C.UI.toast('Penjaga ini sudah kamu kalahkan.', 'good'); setTimeout(function () { S.addProg(q, 1); }, 50); } },
    onKill: function (q, o, m) { if (m.def.id === o.id) S.addProg(q, 1); }
  };
  K.follow = {
    enter: function (q, o, r) { r.i = 0; r.wait = 0; const n = C.NPCs.byId(o.npc); r.npc = n; S.setStatic(n, true); },
    exit: function (q, o, r) { if (r.npc && o.end) { const e = S.sitePos(o.end); if (e) S.placeNPC(r.npc, e.x, e.z); } },
    tick: function (q, o, r, dt) {
      const n = r.npc; if (!n) return; const pp = C.Player.pos;
      const path = o.path, tgt = S.sitePos(path[r.i]); if (!tgt) return;
      const dp = hyp(pp.x - n.pos.x, pp.z - n.pos.z);
      if (dp > (o.gap || 11)) { r.wait += dt; if (r.wait > 1.2 && !r.warned) { r.warned = true; S.bark(n.name, 'Jangan jauh-jauh, ikuti aku!'); } return; }
      r.warned = false; r.wait = 0;
      const dx = tgt.x - n.pos.x, dz = tgt.z - n.pos.z, d = hyp(dx, dz);
      if (d < (r.i >= path.length - 1 ? 5 : 2.5)) { r.i++; if (r.i >= path.length) { if (dp < (o.near || 9)) S.addProg(q, 1); else r.i = path.length - 1; } return; }
      const sp = 3.3 * dt; S.moveNPC(n, dx / d * sp, dz / d * sp); n.heading = Math.atan2(dx, dz); n.walking = true;
    }
  };
  K.hold = {
    enter: function (q, o, r) { r.t = 0; r.mons = []; r.nextW = 0; },
    exit: function (q, o, r) { S.clearMons(r.mons); },
    tick: function (q, o, r, dt) {
      const p = S.sitePos(o.at); if (!p) return; const pp = C.Player.pos;
      const here = S.realmOf(pp) === (p.realm || null), d = here ? hyp(pp.x - p.x, pp.z - p.z) : 1e9;
      r.inside = d < (o.r || 22);
      if (C.Stats.dead) { S.clearMons(r.mons); r.mons = []; q.p[q.i] = 0; r.t = 0; return; }
      if (!r.inside) { if (!r.warn || C.Game.time - r.warn > 4) { r.warn = C.Game.time; C.UI.toast('Kembali ke kuil! Perisainya melemah.', 'warn'); } return; }
      r.t += dt; q.p[q.i] = Math.floor(r.t);
      r.mons = r.mons.filter(function (m) { return !m.dead; });
      r.nextW -= dt;
      if (r.nextW <= 0 && r.mons.length < 6) { r.nextW = o.every || 14; r.mons = r.mons.concat(S.spawnWave({ kinds: o.kinds, ring: 20, lv: o.lv, name: o.mname, tint: o.tint }, p, o.perWave || 3, null)); }
      if (r.t >= o.n) { S.clearMons(r.mons); S.addProg(q, o.n); }
    }
  };
  K.cut = { enter: function (q, o) { S.cutscene(o.id, function () { S.advance(q.id); }); } };
  K.wait = { tick: function (q, o, r, dt) { r.t = (r.t || 0) + dt; if (r.t >= (o.secs || 1)) S.advance(q.id); } };
  K.flag = { enter: function (q, o) { setTimeout(function () { S.advance(q.id); }, 30); } };
  K.realm = { tick: function (q, o) { if (S.realmOf(C.Player.pos) === o.id) S.advance(q.id); } };

  /* ---------- update per frame ---------- */
  let acc = 0, uiAcc = 0;
  S.update = function (dt) {
    if (S.tickHook) { try { S.tickHook(dt); } catch (e) { console.warn(e); } }
    if (!S.ready || !C) return;
    dt = Math.min(dt, 0.1);
    S.worldUpdate && S.worldUpdate(dt);
    S.cutUpdate && S.cutUpdate(dt);
    if (C.Arena.active) { S.nearInter = null; return; }
    // NPC cerita
    for (const n of C.NPCs.list) if (n.story) S.animNPC(n, dt);
    const fresh = [];
    for (const q of S.actives()) {
      const d = S.qdef[q.id], o = d.obj[q.i]; if (!o) { S.finish(q.id); continue; }
      const k = K[o.k]; if (k && k.tick && !S.busy()) { try { k.tick(q, o, S.rt[q.id + ':' + q.i] || (S.rt[q.id + ':' + q.i] = {}), dt); } catch (e) { console.warn('tick', q.id, e); } }
    }
    acc += dt;
    if (acc > 0.4) {
      acc = 0;
      for (const d of S.QUESTS) if (d.auto && S.avail(d) && !S.busy()) S.start(d.id);
      S.pickTrack();
    }
    S.updateNear();
    uiAcc += dt; if (uiAcc > 0.15) { uiAcc = 0; S.uiTick(); }
    S.beaconUpdate(dt);
  };
  S.onKill = function (m) {
    if (m.arenaEnemy) return;
    if (!m.sq && !m.def.story) S.st.kills++;
    for (const q of S.actives()) {
      const d = S.qdef[q.id], o = d.obj[q.i]; if (!o) continue;
      const k = K[o.k]; if (k && k.onKill) { try { k.onKill(q, o, m, S.rt[q.id + ':' + q.i]); } catch (e) { console.warn(e); } }
    }
    if (S.onKillHook) S.onKillHook(m);
  };

  /* ---------- interaksi dunia ---------- */
  S.addInter = function (o) { S.removeInter(o.id); S.inter.push(o); };
  S.removeInter = function (id) { S.inter = S.inter.filter(function (x) { return x.id !== id; }); };
  S.updateNear = function () {
    const pp = C.Player.pos, rl = S.realmOf(pp); let best = null, bd = 1e9;
    for (const it of S.inter) {
      if ((it.realm || null) !== rl || (it.on && !it.on())) continue;
      const d = hyp(pp.x - it.x, pp.z - it.z); if (d < it.r && d < bd) { bd = d; best = it; }
    }
    S.nearInter = best; S.nearD = bd;
  };
  S.interact = function () {
    if (!S.nearInter || C.UI.modal || C.Stats.dead || S.busy()) return false;
    const npc = C.NPCs.near;
    if (npc && hyp(C.Player.pos.x - npc.pos.x, C.Player.pos.z - npc.pos.z) < S.nearD) return false;
    try { S.nearInter.fn(); } catch (e) { console.warn(e); }
    return true;
  };

  /* ---------- tracker & arah ---------- */
  S.target = function (q) {
    const d = S.qdef[q.id], o = d.obj[q.i]; if (!o) return null;
    const r = S.rt[q.id + ':' + q.i] || {};
    let p = null;
    if (o.k === 'talk') { const n = C.NPCs.byId(o.npc); if (n) p = { x: n.pos.x, z: n.pos.z, realm: S.realmOf(n.pos) }; }
    else if (o.k === 'collect') { const it = (r.items || []).find(function (i) { return !i.gone; }); if (it) p = it.p; }
    else if (o.k === 'follow') { const n = r.npc; if (n) p = { x: n.pos.x, z: n.pos.z, realm: null }; }
    else if (o.k === 'kill' || o.k === 'bosskill') p = o.at ? S.sitePos(o.at) : null;
    else if (o.at) p = S.sitePos(o.at);
    return p;
  };
  S.tracker = function () {
    if (!S.ready) return null;
    const id = S.st.track; const q = id && S.st.q[id]; if (!q || q.s !== 'active') return null;
    q.id = id; const d = S.qdef[id], o = d.obj[q.i]; if (!o) return null;
    const t = S.target(q); let dist = '';
    if (t) { const here = S.realmOf(C.Player.pos) === (t.realm || null); dist = here ? Math.round(hyp(C.Player.pos.x - t.x, C.Player.pos.z - t.z)) + ' m' : (t.realm ? 'di ' + S.realmName(t.realm) : 'beda wilayah'); }
    const p = q.p[q.i] || 0, n = o.n || 1;
    return { name: (d.type === 'main' ? '★ ' : '') + d.name, desc: o.text, prog: (n > 1 ? Math.min(p, n) + '/' + n + ' · ' : '') + (dist || ('Langkah ' + (q.i + 1) + '/' + d.obj.length)), target: t };
  };
  let dirEl = null;
  S.uiTick = function () {
    if (!dirEl) { dirEl = document.createElement('div'); dirEl.id = 'storyDir'; dirEl.innerHTML = '<i>➤</i><span></span>'; const qp = $('questPanel'); if (qp) qp.appendChild(dirEl); }
    const tr = S.tracker();
    if (!tr || !tr.target || S.busy()) { dirEl.style.display = 'none'; return; }
    const t = tr.target, pp = C.Player.pos;
    if (S.realmOf(pp) !== (t.realm || null)) { dirEl.style.display = 'none'; return; }
    dirEl.style.display = 'flex';
    const yaw = C.Game.camState ? C.Game.camState.yaw : 0, fx = -Math.sin(yaw), fz = -Math.cos(yaw), dx = t.x - pp.x, dz = t.z - pp.z;
    const ang = Math.atan2(dx * (-fz) + dz * fx, dx * fx + dz * fz);
    dirEl.firstChild.style.transform = 'rotate(' + ang.toFixed(2) + 'rad)';
    dirEl.lastChild.textContent = Math.round(hyp(dx, dz)) + ' m';
    // penanda di panel
    const qp = $('questPanel'); if (qp) qp.classList.toggle('story-on', true);
  };

  /* ---------- Quest Log ---------- */
  let logEl = null, logTab = 'main', logSel = null;
  const TABS = [['main', 'Utama'], ['side', 'Tambahan'], ['explore', 'Jelajah'], ['combat', 'Tempur'], ['trial', 'Ujian'], ['done', 'Selesai']];
  function buildLog() {
    logEl = document.createElement('div'); logEl.id = 'storyLog'; logEl.className = 'modal-card';
    logEl.innerHTML = '<header class="sl-h"><div><div class="sl-k">THE LOST DUALITY</div><h2>BUKU MISI</h2><small id="slSub"></small></div><button id="slClose" type="button">✕</button></header><div class="sl-tabs" id="slTabs"></div><div class="sl-body"><div id="slList" class="sl-list"></div><div id="slDet" class="sl-det"></div></div>';
    document.getElementById('hud').appendChild(logEl);
    logEl.addEventListener('click', function (e) { if (performance.now() - (S._ot || 0) < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
    $('slClose').addEventListener('click', function () { S.closeLog(); });
    const tb = $('slTabs');
    TABS.forEach(function (t) { const b = document.createElement('button'); b.type = 'button'; b.dataset.t = t[0]; b.textContent = t[1]; b.addEventListener('click', function () { logTab = t[0]; logSel = null; S.refreshLog(); }); tb.appendChild(b); });
  }
  S.openLog = function () {
    if (C.Stats.dead || C.UI.modal || S.busy() || C.Arena.active) return;
    if (!logEl) buildLog();
    S._ot = performance.now(); C.UI.setModal('storylog'); logEl.style.display = 'flex'; S.refreshLog();
  };
  S.closeLog = function () { if (logEl) logEl.style.display = 'none'; if (C.UI.modal === 'storylog') C.UI.setModal(null); };
  S.statusOf = function (d) { const q = S.st.q[d.id]; return q ? q.s : (S.avail(d) ? 'available' : 'locked'); };
  S.refreshLog = function () {
    if (!logEl || logEl.style.display === 'none') return;
    const list = $('slList'), det = $('slDet'); list.innerHTML = '';
    $('slSub').textContent = 'Bab ' + (S.st.ch || 0) + '/8 · ' + (S.st.title ? 'Gelar: ' + S.st.title : 'Belum bergelar');
    $('slTabs').querySelectorAll('button').forEach(function (b) { b.classList.toggle('sel', b.dataset.t === logTab); });
    const items = S.QUESTS.filter(function (d) {
      const st = S.statusOf(d);
      if (logTab === 'done') return st === 'done';
      if (st === 'done' || st === 'locked') return false;
      if (st === 'available' && d.auto) return false;
      if (d.type === 'main' || d.type === 'post') return logTab === 'main' && true;
      return d.type === logTab;
    });
    if (logTab === 'main') {
      // quest desa lama (Tetua Arga) tetap terlihat
      const old = C.Quests.list || [];
      old.forEach(function (oq, i) { if (oq.state === 'locked') return; const d = oq.def; items.push({ id: 'old' + i, name: d.name, type: 'side', old: oq, desc: d.desc, obj: [], reward: {}, giver: 'elder' }); });
    }
    if (!logSel || !items.find(function (x) { return x.id === logSel; })) logSel = items.length ? items[0].id : null;
    if (!items.length) list.innerHTML = '<div class="sl-empty">Belum ada misi di kategori ini.</div>';
    items.forEach(function (d) {
      const st = d.old ? (d.old.state === 'done' ? 'done' : 'active') : S.statusOf(d), b = document.createElement('button'); b.type = 'button';
      b.className = 'sl-item' + (d.id === logSel ? ' sel' : '') + (st === 'done' ? ' done' : '') + (d.id === S.st.track ? ' trk' : '');
      b.innerHTML = '<b>' + (d.id === S.st.track ? '📍 ' : '') + d.name + '</b><small>' + (st === 'done' ? 'Selesai ✔' : st === 'active' ? 'Aktif' : 'Tersedia — bicara dengan ' + S.npcName(d.giver)) + '</small>';
      b.addEventListener('click', function () { logSel = d.id; S.refreshLog(); });
      list.appendChild(b);
    });
    const d = items.find(function (x) { return x.id === logSel; });
    if (!d) { det.innerHTML = '<div class="sl-empty">Pilih misi untuk melihat detail.</div>'; return; }
    const q = S.st.q[d.id], st = d.old ? (d.old.state === 'done' ? 'done' : 'active') : S.statusOf(d);
    let h = '<h3>' + d.name + '</h3><div class="sl-meta">' + ({ main: 'Misi Utama', side: 'Misi Tambahan', explore: 'Eksplorasi', combat: 'Tempur', trial: 'Ujian Guardian', post: 'Pasca-Cerita' }[d.type] || '') + (d.ch ? ' · Bab ' + d.ch : '') + ' · Pemberi: ' + S.npcName(d.giver) + (d.lvl ? ' · Rekomendasi Lv ' + d.lvl : '') + '</div><p>' + (d.desc || '') + '</p>';
    if (d.loc) h += '<div class="sl-loc">📍 ' + d.loc + '</div>';
    if (d.old) h += '<div class="sl-ob">' + (d.old.state === 'done' ? '✔ Selesai' : '◻ Progres ' + d.old.progress) + '</div>';
    else { h += '<div class="sl-sec">Tujuan</div>'; d.obj.forEach(function (o, i) { const cur = q && st === 'active' ? q.i : (st === 'done' ? 99 : -1); const done = i < cur, now = i === cur; h += '<div class="sl-ob' + (done ? ' ok' : now ? ' now' : '') + '">' + (done ? '✔ ' : now ? '▶ ' : '◻ ') + (now && q ? S.objText(Object.assign({ id: d.id }, q), o) : o.text + ((o.n || 1) > 1 ? ' (' + (done ? (o.n || 1) : 0) + '/' + o.n + ')' : '')) + '</div>'; }); }
    h += '<div class="sl-sec">Hadiah</div><div class="sl-rw">' + S.rewardText(d.reward || {}) + '</div>';
    if (st === 'active' && !d.old) h += '<button type="button" id="slTrack" class="sl-btn">' + (S.st.track === d.id ? '📍 Sedang dilacak' : '📍 Lacak misi ini') + '</button>';
    det.innerHTML = h;
    const tb = $('slTrack'); if (tb) tb.addEventListener('click', function () { S.st.track = d.id; save(); S.refreshLog(); });
  };
  S.npcName = function (id) { if (!id || id === 'auto') return 'Perjalanan'; const n = C && C.NPCs.byId(id); return n ? n.name : (S.NAMES && S.NAMES[id]) || id; };

  /* ---------- utilitas ---------- */
  S.busy = function () { return !!(S.cut && S.cut.active); };
  S.bark = function (who, text, secs) {
    let el = $('storyBark'); if (!el) { el = document.createElement('div'); el.id = 'storyBark'; document.getElementById('hud').appendChild(el); }
    el.innerHTML = '<b>' + who + '</b> ' + text; el.classList.add('on'); clearTimeout(S._barkT); S._barkT = setTimeout(function () { el.classList.remove('on'); }, (secs || 3.4) * 1000);
  };
  S.shake = function (a, d) { if (J.CameraRig) J.CameraRig.shake(a, d); };
  S.readNote = function (n, id) {
    const node = { text: n.t, who: n.w || 'Catatan Kuno', mood: 'membaca', choices: [{ label: 'Tutup', run: function () { return null; } }] };
    S.noteOpen = true; C.Dialog.npc = { name: n.w || 'Catatan Kuno', role: 'Peninggalan' }; C.Dialog.show(node); C.UI.setModal('dialog');
  };
  S.islandOf = function (p) { const r = J.World.nearestIsland(p.x, p.z); return r && r.island ? r.island.id : ''; };
  S.islandPass = function (id) { return !!S.st.pass[id]; };

  /* ---------- init ---------- */
  S.init = function () {
    S.ready = true;
    S.installUI();
    if (S.buildWorld) S.buildWorld();
    // pasang hook kill
    const M = C.Monsters, ok = M.kill;
    M.kill = function (m) { const was = m.dead; ok.call(M, m); if (!was && m.dead) { try { S.onKill(m); } catch (e) { console.warn(e); } } };
    for (const n of C.NPCs.list) if (!n.story) S.wrapNPC(n);
    window.addEventListener('keydown', function (e) { if (e.code === 'Escape' && C.UI.modal === 'storylog') { S.closeLog(); return; } if (e.code === 'KeyL' && !e.repeat) { if (C.UI.modal === 'storylog') S.closeLog(); else S.openLog(); } });
    const qp = $('questPanel'); if (qp) { qp.style.pointerEvents = 'auto'; qp.addEventListener('pointerdown', function (e) { e.preventDefault(); S.openLog(); }); }
    if (S.postInit) S.postInit();
  };
  S.installUI = function () {
    if ($('storyCss')) return;
    const st = document.createElement('style'); st.id = 'storyCss';
    st.textContent = [
      '#storyDir{display:none;align-items:center;gap:6px;margin-top:4px;font-weight:800;color:#8fe0ff}#storyDir i{display:inline-block;font-style:normal;font-size:16px;color:#ffe08a;text-shadow:0 0 8px #ffb52e}',
      '#questPanel.story-on{border-color:rgba(255,224,138,.5)!important}#questPanel b{cursor:pointer}',
      '#storyLog{display:none;position:absolute;z-index:40;inset:max(10px,env(safe-area-inset-top)) 10px 10px 10px;transform:none;width:min(calc(100vw - 20px),760px);max-width:none;max-height:none;height:auto;margin:0 auto;box-sizing:border-box;flex-direction:column;padding:12px;pointer-events:auto;overflow:hidden;background:linear-gradient(160deg,rgba(10,20,40,.96),rgba(22,12,40,.96));border:1px solid rgba(255,224,138,.55);border-radius:16px;color:#e8f1ff;font:13px system-ui}',
      '#storyLog .sl-h{display:flex;justify-content:space-between;align-items:flex-start}#storyLog h2{margin:0;font-size:18px;letter-spacing:.12em}#storyLog .sl-k{font-size:9px;letter-spacing:.3em;color:#ffe08a;font-weight:900}#storyLog small{opacity:.8}',
      '#slClose{pointer-events:auto;background:#2a1830;color:#fff;border:1px solid #ffffff55;border-radius:10px;width:40px;height:40px;font-size:16px}',
      '.sl-tabs{display:flex;gap:5px;margin:8px 0;overflow-x:auto;flex:none}.sl-tabs button{flex:none;padding:7px 11px;border-radius:9px;border:1px solid #ffffff33;background:#12233a;color:#cfe4ff;font-weight:800;font-size:11px;pointer-events:auto}.sl-tabs button.sel{background:linear-gradient(145deg,#ffd35a,#d98a1f);color:#1b1206}',
      '.sl-body{display:flex;gap:10px;flex:1;min-height:0}.sl-list{width:42%;overflow-y:auto;display:flex;flex-direction:column;gap:5px}.sl-det{flex:1;overflow-y:auto;padding:4px 8px;background:#0a142680;border-radius:10px}',
      '.sl-item{pointer-events:auto;text-align:left;padding:8px 9px;border-radius:9px;border:1px solid #ffffff22;background:#101e33;color:#e8f1ff}.sl-item small{display:block;opacity:.75;margin-top:2px}.sl-item.sel{border-color:#ffd35a;background:#1d2e4a}.sl-item.done b{opacity:.65}.sl-item.trk{box-shadow:inset 3px 0 #ffd35a}',
      '.sl-det h3{margin:6px 0 2px;color:#ffe08a}.sl-meta{font-size:10px;opacity:.75}.sl-sec{margin:9px 0 3px;font-size:10px;letter-spacing:.2em;color:#8fe0ff;font-weight:900}.sl-ob{padding:3px 0;opacity:.75}.sl-ob.ok{color:#9fe0a8;opacity:.9}.sl-ob.now{color:#fff;opacity:1;font-weight:800}.sl-rw{color:#ffe08a}.sl-loc{margin:4px 0;color:#9fd8ff}',
      '.sl-btn{pointer-events:auto;margin-top:10px;padding:10px 14px;border-radius:10px;border:1px solid #ffd35a88;background:#1d2e4a;color:#ffe08a;font-weight:900}.sl-empty{opacity:.6;padding:12px}',
      '@media(max-height:430px){#storyLog{inset:4px 8px 4px 8px;width:min(calc(100vw - 16px),760px);padding:8px}.sl-tabs{margin:4px 0}}',
      '#storyBark{position:absolute;z-index:31;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 150px);transform:translateX(-50%);max-width:min(80vw,520px);padding:8px 14px;border-radius:12px;background:rgba(8,14,30,.88);border:1px solid #ffe08a88;color:#fff;font:13px system-ui;opacity:0;transition:opacity .25s;pointer-events:none;text-align:center}#storyBark.on{opacity:1}#storyBark b{color:#ffe08a;margin-right:4px}',
      '#sFade{position:fixed;inset:0;z-index:60;background:#000;opacity:0;pointer-events:none;transition:opacity .5s}#sFade.on{opacity:1;pointer-events:auto}',
      'body.cutscene #hud>*:not(#cutUI):not(#sFade):not(#storyBark){visibility:hidden!important}',
      '#cutUI{position:fixed;inset:0;z-index:50;display:none;pointer-events:none}#cutUI.on{display:block}#cutUI .bar{position:absolute;left:0;right:0;height:11vh;background:#000}#cutUI .top{top:0}#cutUI .bot{bottom:0}',
      '#cutSub{position:absolute;left:50%;bottom:12vh;transform:translateX(-50%);width:min(86vw,720px);text-align:center;color:#fff;font:600 15px/1.45 system-ui;text-shadow:0 2px 6px #000,0 0 14px #000}#cutSub b{display:block;color:#ffe08a;letter-spacing:.14em;font-size:12px;margin-bottom:2px}',
      '#cutSkip{position:absolute;right:max(14px,env(safe-area-inset-right));top:max(14px,env(safe-area-inset-top));pointer-events:auto;padding:9px 14px;border-radius:10px;border:1px solid #ffffff88;background:#0009;color:#fff;font:800 12px system-ui;letter-spacing:.1em}',
      '#cutTitle{position:absolute;left:0;right:0;top:36%;text-align:center;color:#ffe9b0;font:900 clamp(24px,7vw,56px) system-ui;letter-spacing:.22em;text-shadow:0 0 30px #ffb52e,0 4px 10px #000;opacity:0;transition:opacity 1.2s}#cutTitle small{display:block;font-size:clamp(11px,2.6vw,18px);letter-spacing:.3em;margin-top:10px;color:#cfe4ff}#cutTitle.on{opacity:1}',
      '#sBar{position:absolute;z-index:17;top:calc(env(safe-area-inset-top,0px) + 8px);left:50%;transform:translateX(-50%);width:min(46vw,420px);padding:6px 10px;border-radius:10px;background:rgba(8,12,28,.78);border:1px solid #b07aff;color:#fff;font:700 12px system-ui;display:none;pointer-events:none}#sBar .t{font-size:8px;letter-spacing:.22em;color:#ffb347;font-weight:900}#sBar .f{height:10px;border-radius:6px;background:#06101a;overflow:hidden;margin:3px 0;border:1px solid #fff3}#sBar .f i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#6a2cff,#d04bff)}',
      '@media(max-width:520px){#sBar{width:calc(100vw - 150px);top:calc(env(safe-area-inset-top,0px) + 64px)}}'
    ].join('\n');
    document.head.appendChild(st);
  };
})();
