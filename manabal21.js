/* ==========================================================================
   manabal21.js  (V2.2.0)  —  Manajemen & balancing MANA elemen legendaris
   Light, Shadow, Avoltra, Duality.

   Prinsip:
   1. SATU tabel biaya (TABLE di bawah), dalam % MAX MANA -> biaya ikut naik saat level naik,
      sehingga skill tidak jadi "gratis" di level tinggi. Ultimate = Combat.ULT_MANA_PCT (80%).
   2. Biaya dipasang ke `def.mp` setiap skill (SK.DEFS) sebagai getter. Pengecekan "mana cukup",
      pemotongan mana, dan label tombol semuanya membaca nilai yang sama -> tidak ada dua sumber biaya.
      Pemotongan mana tetap hanya SATU kali, di SK.cast (story_skills.js).
   3. Regenerasi diatur di sini (jeda setelah memakai skill, pemulihan lambat setelah Ultimate,
      lebih lambat saat sedang dalam mode transformasi).
   4. Umpan balik: "-N MP" melayang, indikator mana tak cukup, efek MANA HABIS, status regen di HUD.
   Tidak mengubah damage, cooldown, animasi, atau efek skill.
   ========================================================================== */
(function () {
  'use strict';
  const J = window.JKM;
  if (!J || !J.Story || !J.Story.SK || !J.rpg || !J.Story.SK.DEFS) { console.warn('[ManaBal] dependensi belum siap; modul dilewati'); return; }
  const S = J.Story, SK = S.SK, R = J.rpg, St = R.Stats, Co = R.Combat;

  /* persen MAX MANA per elemen > mode > slot. Mode '' = bentuk dasar. */
  const TABLE = {
    light: {
      '':        { s1: 0.16, s2: 0.18, s3: 0.24, ult: 'ULT', ult2: 'ULT' },   // Spear / Prism Dash / Radiant Shield (perlindungan) / Supernova / Divine Light
      supernova: { s1: 0.08, s2: 0.09, s3: 0.12 },                             // dalam mode: setengah harga (hadiah mode, bukan gratis)
      divine:    { s1: 0.14, s2: 0.18, ult: 0.40 }                              // Cincin / Vortex / Divine Judgment (finisher area luas)
    },
    shadow: {
      '':     { s1: 0.16, s2: 0.30, s3: 0.20, ult: 'ULT' },                    // Claw / Devouring Shadow / Smoke / Shadow Entity (transformasi)
      entity: { s1: 0.12, s2: 0.18, s3: 0.45, ult: 0.40 },                      // 3 Entitas / Shadow Dragon area / Naga Bayangan (transformasi naga) / Shadow Dragon ult
      dragon: { s1: 0.06, s2: 0.25, s3: 0.15 }                                  // Meteor (per peluru) / Naga Laser / Dragon Dive
    },
    avoltra: {
      '': { s1: 0.16, s2: 0.24, s3: 0.36, ult: 'ULT' }                          // Dash / Thunder Descent / Storm Domain (area, mahal) / Divine Impact
    },
    duality: {
      '':        { s1: 0.18, s2: 0.26, s3: 0.36, ult: 'ULT', ult2: 'ULT' },     // Clone / Pillar Slash / Sky Slash / LIGHTDARK / Day & Night
      daynight:  { s1: 0.12, s2: 0.16, s3: 0.20 },
      lightdark: { s1: 0.18, s2: 0.26, s3: 0.36 }                               // memakai objek skill yang SAMA dengan bentuk dasar (tidak ada diskon)
    }
  };
  const FALLBACK = 0.20;   // skill baru yang belum ada di tabel tetap berbiaya (tidak pernah gratis)

  const M = J.ManaBal = {
    TABLE: TABLE,
    cfg: { baseDelay: 0.6, delayPerFrac: 5, ultFrac: 0.6, ultDelay: 4.5, ultSlowT: 7, ultSlowMul: 0.5, modeMul: 0.6 },
    delay: 0, slowT: 0, last: St.mp, ultT: 0,
    pct: function (el, mode, slot) {
      const e = TABLE[el], m = e && e[mode || ''], v = m && m[slot];
      if (v === undefined) return FALLBACK;
      return v === 'ULT' ? Co.ULT_MANA_PCT : v;
    },
    cost: function (el, mode, slot) { return Math.max(1, Math.round(St.maxMp * this.pct(el, mode, slot))); },
    /* daftar biaya terkini, dipakai audit/tes */
    list: function () {
      const out = [];
      Object.keys(TABLE).forEach(function (el) {
        const D = SK.DEFS[el]; if (!D) return;
        Object.keys(D).forEach(function (md) { Object.keys(D[md]).forEach(function (sl) { const d = D[md][sl]; if (d) out.push({ el: el, mode: md, slot: sl, name: d.n, cd: d.cd, mp: d.mp }); }); });
      });
      return out;
    },
    /* ---- pemasangan biaya ke definisi skill ---- */
    install: function () {
      let n = 0;
      Object.keys(TABLE).forEach(function (el) {
        const D = SK.DEFS[el]; if (!D) return;
        Object.keys(D).forEach(function (md) {
          const grp = D[md]; if (!grp) return;
          Object.keys(grp).forEach(function (sl) {
            const d = grp[sl]; if (!d || d.__mb) return;
            Object.defineProperty(d, '__mb', { value: 1, enumerable: false });
            Object.defineProperty(d, 'mp', { configurable: true, enumerable: true, get: function () { return M.cost(el, md, sl); } });
            n++;
          });
        });
        // cermin untuk tampilan lama (ELEMENTS[el].s1/s2/ult.mana) agar tidak ada dua angka berbeda
        const E = R.ELEMENTS[el];
        if (E) ['s1', 's2', 'ult'].forEach(function (sl) { const o = E[sl]; if (o && !o.__mb) { Object.defineProperty(o, '__mb', { value: 1, enumerable: false }); Object.defineProperty(o, 'mana', { configurable: true, enumerable: true, get: function () { return M.cost(el, '', sl); } }); } });
      });
      return n;
    },
    /* ---- regenerasi ---- */
    onSpend: function (spent) {
      const f = spent / Math.max(1, St.maxMp), c = this.cfg;
      this.delay = Math.max(this.delay, c.baseDelay + c.delayPerFrac * f);
      if (f >= c.ultFrac) { this.delay = Math.max(this.delay, c.ultDelay); this.slowT = c.ultSlowT; this.ultT = c.ultDelay + c.ultSlowT; }
      // umpan balik
      try {
        if (R.Labels && J.Player && J.Player.pos) R.Labels.floater(J.Player.pos, 2.6, '-' + Math.round(spent) + ' MP', 'mana');
        const mp = document.getElementById('mpFill'); if (mp) { mp.classList.remove('spend'); void mp.offsetWidth; mp.classList.add('spend'); }
      } catch (e) { }
      if (St.mp <= 1.5 && spent > 3) this.emptyFx();
    },
    regenMul: function (dt) {
      let mul = 1;
      if (this.delay > 0) { this.delay -= dt; return 0; }
      if (this.slowT > 0) { this.slowT -= dt; mul *= this.cfg.ultSlowMul; }
      if (SK.mode) mul *= this.cfg.modeMul;       // sedang dalam transformasi: pulih lebih lambat
      return mul;
    },
    emptyFx: function () {
      try {
        const mp = document.getElementById('mpFill'), bar = mp && mp.parentNode;
        if (bar) { bar.classList.remove('empty'); void bar.offsetWidth; bar.classList.add('empty'); }
        if (R.UI && R.UI.toast) R.UI.toast('MANA HABIS!', 'warn');
        if (J.VFX && J.VFX.flash) J.VFX.flash('#ff4a5a', 0.16, 0.35);
      } catch (e) { }
    }
  };

  /* ---- bungkus Stats.update: deteksi pengeluaran mana (semua sumber) + atur regenerasi ---- */
  const u0 = St.update;
  St.update = function (dt) {
    if (this.dead) { M.last = this.mp; M.delay = M.slowT = 0; return u0.call(this, dt); }
    const spent = M.last - this.mp;
    if (spent > 0.5) M.onSpend(spent);
    const before = this.mp;
    u0.call(this, dt);                                  // regenerasi bawaan (+ bonus Fusion)
    const gain = this.mp - before;
    if (gain > 0) this.mp = before + gain * M.regenMul(dt); else if (M.delay > 0) M.delay -= dt;
    M.last = this.mp;
    M.ultT = Math.max(0, M.ultT - dt);
    M.hud(dt);
  };

  /* ---- HUD: status regenerasi di samping angka MP ---- */
  let regEl = null, hudT = 0;
  M.hud = function (dt) {
    hudT -= dt; if (hudT > 0) return; hudT = 0.2;
    if (!regEl) { const t = document.getElementById('mpText'); if (!t || !t.parentNode) return; regEl = document.createElement('small'); regEl.id = 'mpRegen'; t.parentNode.appendChild(regEl); }
    let txt, cls = '';
    if (St.mp >= St.maxMp - 0.01) txt = 'penuh';
    else if (M.delay > 0) { txt = 'jeda ' + Math.ceil(M.delay) + 's'; cls = 'wait'; }
    else {
      const rate = (3.5 + St.level * 0.25) * (M.slowT > 0 ? M.cfg.ultSlowMul : 1) * (SK.mode ? M.cfg.modeMul : 1);
      txt = '+' + rate.toFixed(1) + '/s'; if (M.slowT > 0 || SK.mode) cls = 'slow';
    }
    if (regEl._t !== txt || regEl._c !== cls) { regEl.textContent = txt; regEl.className = cls; regEl._t = txt; regEl._c = cls; }
  };

  /* ---- indikator "mana tidak cukup" untuk SEMUA tombol (s3 & ult2 sebelumnya tidak punya) ---- */
  const nm0 = R.UI.noMana;
  R.UI.noMana = function (slot) {
    const idMap = { s1: 'btnSkill1', s2: 'btnSkill2', s3: 'btnSkill3', ult: 'btnUlt', ult2: 'btnUlt2' };
    const b = document.getElementById(idMap[slot]);
    if (b) { b.classList.remove('nomana'); void b.offsetWidth; b.classList.add('nomana'); setTimeout(function () { b.classList.remove('nomana'); }, 450); }
    const mp = document.getElementById('mpFill'); if (mp && mp.parentNode) { mp.parentNode.classList.remove('low'); void mp.parentNode.offsetWidth; mp.parentNode.classList.add('low'); setTimeout(function () { mp.parentNode.classList.remove('low'); }, 600); }
    if (!b && nm0) return nm0.apply(this, arguments);
  };

  /* pasang sekarang; ulangi berkala bila ada skrip lain mengganti definisi skill belakangan */
  M.install();
  const wu = S.worldUpdate; let chk = 0;
  S.worldUpdate = function (dt) { wu(dt); chk -= dt; if (chk <= 0) { chk = 1.5; M.install(); } };
})();
