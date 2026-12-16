/* ============================================================
   JKM: Elemental World — Dynamic Chunk Loading (V1.2.2)
   Hanya untuk Overworld. Arena & monster cerita (story) tidak disentuh.

   Konsep:
   - Dunia dibagi grid chunk (CFG.size, berpusat di kelipatan size, sehingga
     pusat pulau di (0,0), (±420,0), (0,±420), (420,-420) tepat di pusat chunk).
   - Setiap monster Overworld adalah "record" (data tetap: def, home, hp, dead,
     respawnAt, rewarded, fase boss). Record tinggal di chunk-nya.
   - Hanya chunk yang dekat pemain yang "loaded": record-nya direalisasikan
     menjadi mob (mesh + AI) dan masuk ke Monsters.list. Chunk jauh di-unload:
     status disimpan ke record, mob dilepas dari scene (pool / dispose).
   - Histeresis: aktif bila jarak <= activateRadius, nonaktif bila > deactivateRadius.
   ============================================================ */
(function () {
  'use strict';
  const J = window.JKM; if (!J) return;

  const CFG = {
    size: 140,               // sisi chunk (m). 420 (jarak antarpulau) = 3 chunk, jadi pusat pulau = pusat chunk
    activateRadius: 95,      // chunk dimuat bila jarak pemain ke tepi chunk <= nilai ini
    deactivateRadius: 150,   // chunk dibuang bila jarak > nilai ini (harus > activateRadius)
    pinFactor: 1.6,          // chunk dengan monster yang sedang bertarung ditahan sampai jarak <= deactivateRadius * pinFactor
    interval: 0.25,          // detik antar pemeriksaan chunk (bukan per frame)
    realizeBudget: 3,        // maks. monster dibuat per pemeriksaan (tidak ada lonjakan)
    spawnDelay: 0.6,         // jeda (detik) setelah chunk dimuat sebelum monster muncul
    spawnSafe: 16,           // monster tidak dibuat bila lebih dekat dari ini ke pemain
    viewSafe: 45,            // dan tidak dibuat di depan kamera bila lebih dekat dari ini
    poolMax: 6,              // maks. mob menganggur per kunci pool
    respawnClear: 12         // respawn hanya bila pemain lebih jauh dari ini (sama dengan sistem lama)
  };

  const Chunks = {
    cfg: CFG,
    chunks: new Map(),       // id -> chunk
    recs: [],
    pool: new Map(),         // poolKey -> [built]
    pending: [],             // mob mati yang selesai animasi, siap dilepas
    C: null, acc: 0, ready_: true, debugOn: false, dbgEl: null, dbgT: 0, now: 0,
    stats: { created: 0, reused: 0, released: 0, disposed: 0, unloads: 0, loads: 0, maxTickMs: 0, maxRealizeMs: 0, realizeN: 0, realizeMsSum: 0 },
    _v: null,

    bind: function (ctx) { this.C = ctx; },

    /* ---------- koordinat ---------- */
    cxOf: function (x) { return Math.round(x / CFG.size); },
    chunkId: function (cx, cz) { return 'C' + cx + '_' + cz; },
    getChunk: function (cx, cz, create) {
      const id = this.chunkId(cx, cz); let c = this.chunks.get(id);
      if (!c && create) {
        const mx = cx * CFG.size, mz = cz * CFG.size;
        let isl = null; try { isl = J.World.nearestIsland(mx, mz).island.id; } catch (e) { }
        c = { id: id, cx: cx, cz: cz, x0: mx - CFG.size / 2, x1: mx + CFG.size / 2, z0: mz - CFG.size / 2, z1: mz + CFG.size / 2,
          island: isl, recs: [], loaded: false, active: false, loadedAt: 0 };
        this.chunks.set(id, c);
      }
      return c || null;
    },
    rectDist: function (c, x, z) {
      const dx = Math.max(c.x0 - x, 0, x - c.x1), dz = Math.max(c.z0 - z, 0, z - c.z1);
      return Math.hypot(dx, dz);
    },

    /* ---------- registrasi record (dipanggil Monsters.init) ---------- */
    add: function (o) {
      const rec = { id: 'r' + this.recs.length, kind: o.kind || 'plain', def: o.def, home: { x: o.x, z: o.z }, x: o.x, z: o.z,
        hp: o.def.hp, dead: false, rewarded: false, respawnAt: 0, mob: null, setup: o.setup || null, poolKey: o.poolKey || null,
        bossPhase: 1, chunk: null };
      let safe = true;
      try { const h = J.Game.heightAt(o.x, o.z); const base = (J.World.nearestIsland(o.x, o.z).island.baseHeight) || 0; safe = (h - base) > 1.0; } catch (e) { }
      if (!safe) console.warn('[Chunks] titik spawn tidak aman:', o.def.name, o.x, o.z);
      const c = this.getChunk(this.cxOf(o.x), this.cxOf(o.z), true);
      rec.chunk = c; c.recs.push(rec); this.recs.push(rec);
      return rec;
    },

    /* ---------- pooling ---------- */
    _snapshot: function (b) {
      const snap = new Map(), mats = new Map();
      b.group.traverse(function (o) {
        snap.set(o, { p: o.position.clone(), r: o.rotation.clone(), s: o.scale.clone(), v: o.visible });
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (mm) {
          if (!mats.has(mm)) mats.set(mm, { c: mm.color ? mm.color.getHex() : null, e: mm.emissive ? mm.emissive.getHex() : null, o: mm.opacity, t: mm.transparent });
        });
      });
      b._snap = snap; b._msnap = mats;
    },
    _restore: function (b) {
      if (!b._snap) return;
      const extra = [];
      b.group.traverse(function (o) { if (o !== b.group && !b._snap.has(o)) extra.push(o); });
      for (const o of extra) { if (o.parent) o.parent.remove(o); if (J.VFX && J.VFX.disposeTree) J.VFX.disposeTree(o); }
      b._snap.forEach(function (s, o) { o.position.copy(s.p); o.rotation.copy(s.r); o.scale.copy(s.s); o.visible = s.v; });
      b._msnap.forEach(function (s, mm) {
        if (s.c != null && mm.color) mm.color.setHex(s.c);
        if (s.e != null && mm.emissive) mm.emissive.setHex(s.e);
        mm.opacity = s.o; mm.transparent = s.t;
      });
      b.group.visible = true;
    },
    _acquire: function (rec) {
      const arr = rec.poolKey && this.pool.get(rec.poolKey);
      if (arr && arr.length) { this.stats.reused++; return arr.pop(); }
      return null;
    },
    _dispose: function (b) {
      const C = this.C;
      if (b.group.parent) b.group.parent.remove(b.group);
      if (J.VFX && J.VFX.disposeTree) J.VFX.disposeTree(b.group);
      if (b.label && b.label.parentNode) b.label.remove();
      this.stats.disposed++;
    },

    /* ---------- realisasi / pelepasan ---------- */
    realize: function (rec) {
      const M = this.C.Monsters; if (rec.mob) return rec.mob;
      const t0 = performance.now();
      let built = this._acquire(rec);
      const m = M.spawn(rec.def, rec.x, rec.z, built);
      if (!built) { this.stats.created++; if (rec.poolKey) this._snapshot(m._built); }
      m.rec = rec; rec.mob = m; m.home = { x: rec.home.x, z: rec.home.z };
      m.maxHp = rec.def.hp; m.hp = Math.max(1, Math.min(rec.hp, m.maxHp));
      if (rec.setup) { try { rec.setup(m); } catch (e) { console.error('[Chunks] setup', e); } }
      if (rec.kind === 'boss' && rec.bossPhase > 1 && J.Bosses && J.Bosses.enterPhase) { try { J.Bosses.enterPhase(m, rec.bossPhase, false); } catch (e) { } }
      const dtm = performance.now() - t0, S = this.stats; S.realizeN++; S.realizeMsSum += dtm; if (dtm > S.maxRealizeMs) S.maxRealizeMs = dtm;
      return m;
    },
    release: function (m) {
      const rec = m.rec, M = this.C.Monsters; if (!rec || m.released) return;
      // simpan kondisi
      rec.x = m.pos.x; rec.z = m.pos.z; rec.hp = m.dead ? 0 : Math.max(1, m.hp);
      if (rec.kind === 'boss') rec.bossPhase = (m.bs && m.bs.phase) || 1;
      rec.dead = !!m.dead;          // boss yang sudah hidup lagi tidak lagi ditandai mati
      // bersihkan referensi
      if (J.Skills && J.Skills.unshell) { try { J.Skills.unshell(m, false); } catch (e) { } }
      if (J.Bosses && J.Bosses.cur === m) { J.Bosses.cur = null; J.Bosses.shown = false; if (J.Bosses.bar) J.Bosses.bar.classList.remove('show'); }
      m.released = true; m.status = {}; m.cast = null; m.dead = true;
      const i = M.list.indexOf(m); if (i >= 0) M.list.splice(i, 1);
      rec.mob = null;
      const b = m._built;
      if (rec.poolKey && b) {
        this._restore(b);
        if (b.group.parent) b.group.parent.remove(b.group);
        if (b.label) { b.label.style.display = 'none'; }
        const arr = this.pool.get(rec.poolKey) || []; this.pool.set(rec.poolKey, arr);
        if (arr.length < CFG.poolMax) { arr.push(b); this.stats.released++; } else this._dispose(b);
      } else if (b) this._dispose(b);
      m._built = null; m.parts = null; m.mats = null; m.group = null; m.label = null; m.bar = null;
    },

    /* dipanggil oleh Monsters.kill: tandai agar reward tidak bisa terulang */
    onKill: function (m) {
      const rec = m.rec; if (!rec) return;
      rec.dead = true; rec.rewarded = true; rec.hp = 0;
      rec.respawnAt = (J.Game.time || 0) + (rec.def.respawn || 30);
    },
    /* dipanggil Monsters.updateDead saat animasi mati selesai (bukan boss) */
    onDeadDone: function (m) { if (m.rec && !m.released && this.pending.indexOf(m) < 0) this.pending.push(m); },

    /* ---------- loop utama ---------- */
    update: function (dt) {
      const C = this.C; if (!C) return;
      if (C.Arena && C.Arena.active) return;          // Overworld dibekukan selama Arena; Arena memakai sistem lamanya
      this.now = J.Game.time || 0;
      while (this.pending.length) this.release(this.pending.pop());
      this.acc += dt; if (this.acc >= CFG.interval) { this.acc = 0; this.tick(false); }
      if (this.debugOn) { this.dbgT -= dt; if (this.dbgT <= 0) { this.dbgT = 0.4; this.renderDebug(); } }
    },

    inView: function (x, y, z) {
      const cam = J.Game.camera; if (!cam) return false;
      if (!this._v) this._v = new THREE.Vector3();
      this._v.set(x, y, z).project(cam);
      return this._v.z < 1 && Math.abs(this._v.x) < 1.2 && Math.abs(this._v.y) < 1.2;
    },

    tick: function (force) {
      const t0 = performance.now();
      this._tick(force);
      const d = performance.now() - t0; if (!force && d > this.stats.maxTickMs) this.stats.maxTickMs = d;
    },
    _tick: function (force) {
      const C = this.C, P = C.Player.pos, now = this.now;
      this.getChunk(this.cxOf(P.x), this.cxOf(P.z), true);       // chunk pemain selalu ada
      // 1) aktifkan / nonaktifkan chunk (histeresis)
      this.chunks.forEach((c) => {
        const d = this.rectDist(c, P.x, P.z);
        if (!c.loaded) {
          if (d <= CFG.activateRadius) { c.loaded = true; c.active = true; c.loadedAt = now; this.stats.loads++; }
        } else {
          const pin = c.recs.some(function (r) { const m = r.mob; return m && !m.dead && !m.released && (m.state === 'chase' || m.state === 'windup' || m.state === 'cast' || m.aggroT > 0 || m.riseT > 0); });
          const lim = pin ? CFG.deactivateRadius * CFG.pinFactor : CFG.deactivateRadius;
          if (d > lim) { this.unloadChunk(c); }
        }
      });
      // 2) realisasi monster di chunk aktif (dibatasi budget)
      let budget = force ? 1e9 : CFG.realizeBudget;
      this.chunks.forEach((c) => {
        if (!c.loaded || budget <= 0) return;
        const delayed = !force && (now - c.loadedAt) < CFG.spawnDelay;
        for (const r of c.recs) {
          if (budget <= 0) break;
          if (r.mob) continue;
          if (r.dead) {
            if (r.kind === 'boss') { /* boss dihidupkan kembali oleh sistem respawn boss lama */ }
            else if (now >= r.respawnAt && Math.hypot(P.x - r.home.x, P.z - r.home.z) > CFG.respawnClear) { r.dead = false; r.rewarded = false; r.hp = r.def.hp; r.x = r.home.x; r.z = r.home.z; }
            else continue;
          }
          if (delayed) continue;
          const d = Math.hypot(P.x - r.x, P.z - r.z);
          if (d < CFG.spawnSafe) continue;
          if (!force && d < CFG.viewSafe) { const y = J.Game.heightAt(r.x, r.z) + 1.5; if (this.inView(r.x, y, r.z)) continue; }
          try { this.realize(r); budget--; } catch (e) { console.error('[Chunks] realize gagal', e); }
        }
      });
    },

    unloadChunk: function (c) {
      for (const r of c.recs) { if (r.mob) this.release(r.mob); }
      c.loaded = false; c.active = false; this.stats.unloads++;
    },

    /* teleportasi / boot / keluar Arena: sinkron, dilindungi layar loading */
    forceUpdate: function () {
      const C = this.C; if (!C) return;
      this.now = J.Game.time || 0;
      for (const p of C.Monsters.projs) { J.Game.scene.remove(p.mesh); if (p.mesh.material && p.mesh.material.dispose) p.mesh.material.dispose(); }
      C.Monsters.projs.length = 0;
      this.ready_ = false;
      this.chunks.forEach((c) => { if (c.loaded && this.rectDist(c, C.Player.pos.x, C.Player.pos.z) > CFG.deactivateRadius) this.unloadChunk(c); });
      this.tick(true);
      this.ready_ = true;
    },
    ready: function () { return this.ready_; },

    /* ---------- statistik & debug ---------- */
    counts: function () {
      const C = this.C; let loaded = 0, live = 0, deadRec = 0, inactiveAlive = 0, liveBoss = 0;
      this.chunks.forEach(function (c) { if (c.loaded) loaded++; });
      for (const r of this.recs) { if (r.mob && !r.mob.dead) { live++; if (r.kind === 'boss') liveBoss++; } else if (r.dead) deadRec++; else inactiveAlive++; }
      let poolN = 0; this.pool.forEach(function (a) { poolN += a.length; });
      let npc = 0; try { const P = C.Player.pos; for (const n of J.rpg.NPCs.list) if (Math.hypot(n.pos.x - P.x, n.pos.z - P.z) <= CFG.deactivateRadius) npc++; } catch (e) { }
      return { totalRecs: this.recs.length, chunksKnown: this.chunks.size, chunksLoaded: loaded, monstersActive: live, monstersInactive: inactiveAlive, monstersDead: deadRec, pooled: poolN, npcActive: npc,
        sceneMonsters: C.Monsters.list.filter(function (m) { return !m.arenaEnemy; }).length };
    },
    setDebug: function (on) {
      this.debugOn = !!on;
      if (on && !this.dbgEl) {
        const d = document.createElement('div'); d.id = 'chunkDebug';
        d.style.cssText = 'position:fixed;left:6px;top:6px;z-index:9999;pointer-events:none;font:10px/1.35 monospace;color:#bfffd0;background:rgba(0,0,0,.55);padding:4px 6px;border-radius:4px;white-space:pre;max-width:60vw';
        document.body.appendChild(d); this.dbgEl = d;
      }
      if (this.dbgEl) this.dbgEl.style.display = on ? 'block' : 'none';
      try { localStorage.setItem('jkm_chunk_debug', on ? '1' : '0'); } catch (e) { }
    },
    renderDebug: function () {
      if (!this.dbgEl) return; const P = this.C.Player.pos, k = this.counts();
      const ids = []; this.chunks.forEach(function (c) { if (c.loaded) ids.push(c.id); });
      this.dbgEl.textContent = 'pos ' + P.x.toFixed(0) + ',' + P.z.toFixed(0) + ' | chunk ' + this.chunkId(this.cxOf(P.x), this.cxOf(P.z)) + '\n' +
        'chunk loaded ' + k.chunksLoaded + ' [' + ids.join(' ') + ']\n' +
        'monster aktif ' + k.monstersActive + ' | tdk aktif ' + k.monstersInactive + ' | mati ' + k.monstersDead + '\n' +
        'pool ' + k.pooled + ' | NPC aktif ' + k.npcActive;
    },
    initDebugHooks: function () {
      const self = this; let taps = [];
      let on = false; try { on = /[?&]debug\b/.test(location.search) || localStorage.getItem('jkm_chunk_debug') === '1'; } catch (e) { }
      if (on) this.setDebug(true);
      window.addEventListener('keydown', function (e) { if (e.key === 'F3') { e.preventDefault(); self.setDebug(!self.debugOn); } });
      window.addEventListener('pointerdown', function (e) {       // 5 ketukan cepat di pojok kiri atas
        if (e.clientX > 70 || e.clientY > 70) { taps = []; return; }
        const t = performance.now(); taps = taps.filter(function (x) { return t - x < 2500; }); taps.push(t);
        if (taps.length >= 5) { taps = []; self.setDebug(!self.debugOn); }
      }, true);
    }
  };

  J.Chunks = Chunks;
})();
