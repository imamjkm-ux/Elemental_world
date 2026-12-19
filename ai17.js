/* ai17.js - V1.7.0: AI target terdekat (pemain / Yogi / sekutu), sistem kasta monster, resistensi boss per elemen,
   kekebalan lava elemen Api. Dimuat setelah rpg.js. */
(function () {
  'use strict';
  const J = window.JKM, R = J.rpg; if (!R || !R.Monsters) return;
  const T = window.THREE, hyp = Math.hypot, M = R.Monsters, Stats = R.Stats, Combat = R.Combat;

  /* ================= 1. TARGET TERDEKAT ================= */
  const Tg = J.Target = { list: [] };
  /* sekutu: {id, pos:{x,z}, valid():bool, hurt(dmg, src), radius} */
  Tg.register = function (t) { if (Tg.list.indexOf(t) < 0) Tg.list.push(t); return t; };
  Tg.cur = function (m) { return m._tg || null; };
  Tg.pickFor = function (m, dt, pp) {
    m._tgT = (m._tgT || 0) - dt;
    const cur = m._tg;
    if (cur && (!cur.valid() || m.dead)) { m._tg = null; m._tgT = 0; }
    if (m._tgT > 0) return m._tg ? m._tg.pos : pp;
    m._tgT = 0.28 + Math.random() * 0.12;                       // dijadwalkan acak agar beban merata
    const reach = Math.max(m.def.detect * 1.6, 26);
    const dPl = Stats.dead ? 1e9 : hyp(pp.x - m.pos.x, pp.z - m.pos.z);
    let best = null, bd = dPl;
    for (let i = 0; i < Tg.list.length; i++) {
      const t = Tg.list[i]; if (!t.valid()) continue;
      const d = hyp(t.pos.x - m.pos.x, t.pos.z - m.pos.z) - (t.radius || 0);
      if (d < reach && d < bd) { bd = d; best = t; }
    }
    if (best) {
      if (!cur || cur === best) m._tg = best;
      else { const dc = hyp(cur.pos.x - m.pos.x, cur.pos.z - m.pos.z); if (bd < dc * 0.75) m._tg = best; }   // histeresis: tidak berpindah-pindah
    } else if (cur) {
      const dc = hyp(cur.pos.x - m.pos.x, cur.pos.z - m.pos.z);
      if (dc > reach * 1.15 || dPl < dc * 0.7) m._tg = null;
    }
    return m._tg ? m._tg.pos : pp;
  };
  Tg.strike = function (m) {
    const t = m._tg; if (!t || !t.valid()) return false;
    const D = m.def, d = hyp(t.pos.x - m.pos.x, t.pos.z - m.pos.z) - (t.radius || 0), dmg = D.dmg * (m.dmgMul || 1);
    if (D.id === 'imp' && d > D.range) { return false; }
    const FX = R.FX; if (d <= D.range + 1.2) { t.hurt(dmg, m); if (FX) FX.burst({ x: t.pos.x, y: t.pos.y != null ? t.pos.y + 1 : m.pos.y + 1, z: t.pos.z }, 0xff735f, 6, 3, 0.4); }
    m.slamT = 0.4; return true;
  };
  /* Yogi sebagai target */
  function regYogi() {
    const Y = J.Yogi; if (!Y || Tg._y) return !!Tg._y;
    const tgt = { id: 'yogi', radius: 0.5,
      get pos() { return Y.npc ? Y.npc.pos : { x: 0, y: 0, z: 0 }; },
      valid: function () { return !!(Y.npc && !Y.down && Y.hp > 0 && !(R.Arena && R.Arena.active)); },
      hurt: function (dmg, src) {
        if (!this.valid()) return; if (Y.blockT > 0) dmg *= 0.3; Y.blockT = Math.max(Y.blockT, 0.4);
        Y.hp -= dmg;
        if (R.Labels && Y.npc) R.Labels.floater(Y.npc.pos, 2.4, String(Math.round(dmg)), 'hit');
        if (Y.hp <= 0) { Y.hp = 0; Y.down = true; Y.mode = 'guard'; try { localStorage.setItem('jkm_yogi_v1', JSON.stringify({ mode: Y.mode, hp: 0, down: true })); } catch (e) { } R.UI.toast('Yogi tumbang! Beri ramuan herbal di desa.', 'warn'); (M.list || []).forEach(function (x) { if (x._tg === tgt) x._tg = null; }); }
      } };
    Tg._y = Tg.register(tgt); return true;
  }

  /* ================= 2. KASTA MONSTER ================= */
  const TIERS = [
    { id: 'normal', n: '', hp: 1, dmg: 1, exp: 1, gold: 1, sc: 1, det: 1, spd: 1, cd: 1, col: 0 },
    { id: 'elite', n: 'ELITE', hp: 1.8, dmg: 1.25, exp: 2.2, gold: 1.8, sc: 1.12, det: 1.15, spd: 1.04, cd: 0.95, col: 0xff9a3a },
    { id: 'veteran', n: 'VETERAN', hp: 2.8, dmg: 1.55, exp: 3.6, gold: 3, sc: 1.22, det: 1.25, spd: 1.1, cd: 0.88, col: 0xb06aff },
    { id: 'champion', n: 'CHAMPION', hp: 4.5, dmg: 2.0, exp: 6.5, gold: 5.5, sc: 1.38, det: 1.4, spd: 1.18, cd: 0.78, col: 0xffd24a }
  ];
  const Caste = J.Caste = { TIERS: TIERS, count: [0, 0, 0, 0] };
  /* tingkat bahaya dasar tiap pulau (0..4) */
  const DL = { home: 0.0, forest: 0.7, reef: 1.0, snow: 1.5, volcano: 2.2, sky: 2.8 };
  Caste.tierAt = function (x, z) {
    const C = J.Config; if (!C) return 0;
    if (hyp(x - 2600, z - 2600) < 120) return 2;         // Amethyst Cave: veteran
    if (hyp(x - 3100, z - 2600) < 120) return 1;
    let best = null, bd = 1e9;
    for (const is of C.islands) { const d = hyp(x - is.x, z - is.z); if (d < is.radius * 1.25 && d < bd) { bd = d; best = is; } }
    if (!best) return 0;
    const sp = best.spawn ? { x: best.x + best.spawn.dx, z: best.z + best.spawn.dz } : { x: best.x, z: best.z };
    const ring = Math.min(1, hyp(x - sp.x, z - sp.z) / (best.radius * 1.15));      // jauh dari titik tiba = lebih berbahaya
    const v = (DL[best.id] || 0) * 0.85 + ring * 1.35;
    return Math.max(0, Math.min(3, Math.floor(v)));
  };
  function ringOf(m) {
    let r = null; for (let i = 0; i < m.group.children.length; i++) { if (m.group.children[i].userData.tier17) { r = m.group.children[i]; break; } }
    if (!r && T) { r = new T.Mesh(new T.TorusGeometry(1, 0.06, 6, 28), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })); r.rotation.x = Math.PI / 2; r.userData.tier17 = 1; r.userData.fxPart = true; m.group.add(r); }
    return r;
  }
  Caste.apply = function (m) {
    const D = m.def; if (!D || D.boss || D.story || D.minion || D.arenaAI || D.noTier || D.sb || m.arenaEnemy) return;
    const t = Caste.tierAt(m.pos.x, m.pos.z), TI = TIERS[t];
    const g = m.group; if (g.userData.s17 == null) g.userData.s17 = g.scale.x; const base = g.userData.s17;
    m.mats.forEach(function (mt) {   // simpan warna asli (model bisa dipakai ulang dari pool)
      if (mt.userData.c17 == null && mt.color) { mt.userData.c17 = mt.color.getHex(); mt.userData.e17 = mt.userData.be || 0; }
      if (mt.userData.c17 != null) { mt.color.setHex(mt.userData.c17); mt.userData.be = mt.userData.e17; }
    });
    const rg = ringOf(m); if (rg) rg.visible = false;
    m.tier = t; m.dmgMul = TI.dmg; Caste.count[t]++;
    if (D.baseName == null) D.baseName = D.name;
    const base0 = D.baseName;
    if (t === 0) { g.scale.setScalar(base); const nm = m.label && m.label.querySelector('.mname'); if (nm) nm.textContent = base0; if (m.label) m.label.className = m.label.className.replace(/\btier\d\b/g, '').trim(); return; }
    m.def = Object.assign({}, D, { hp: Math.round(D.hp * TI.hp), exp: Math.round(D.exp * TI.exp), gold: [Math.round(D.gold[0] * TI.gold), Math.round(D.gold[1] * TI.gold)], detect: D.detect * TI.det, chaseSpeed: D.chaseSpeed * TI.spd, atkCd: D.atkCd * TI.cd, tierName: TI.n, loot: D.loot.map(function (l) { return Object.assign({}, l, { chance: Math.min(1, l.chance * (1 + t * 0.15)), max: l.max + (t >= 3 ? 1 : 0) }); }) });
    m.hp = m.maxHp = m.def.hp; g.scale.setScalar(base * TI.sc); m.radius = D.radius * TI.sc;
    m.mats.forEach(function (mt) { if (mt.color) { mt.color.lerp(new T.Color(TI.col), 0.28); } mt.userData.be = (new T.Color(TI.col)).multiplyScalar(0.22).getHex(); });
    if (rg) { rg.visible = true; rg.material.color.setHex(TI.col); rg.scale.setScalar(D.radius * 1.5 + 0.3); rg.position.y = 0.08; }
    if (m.label) { const nm = m.label.querySelector('.mname'); if (nm) nm.innerHTML = '<span style="color:#' + TI.col.toString(16).padStart(6, '0') + ';font-size:.8em">[' + TI.n + ']</span> ' + base0; m.label.className = m.label.className.replace(/\btier\d\b/g, '').trim() + ' tier' + t; }
  };
  const sp0 = M.spawn; M.spawn = function () { const m = sp0.apply(this, arguments); try { Caste.apply(m); } catch (e) { if (!Caste._e) { Caste._e = 1; console.warn('caste', e); } } return m; };
  try { M.list.slice().forEach(Caste.apply); } catch (e) { console.warn('caste init', e); }   // monster yang sudah terbentuk sebelum modul ini
  /* perilaku: veteran/champion memanggil bala bantuan & mengamuk saat HP rendah */
  let cT = 0;
  function casteTick(dt) {
    cT -= dt; if (cT > 0) return; cT = 0.3; const L = M.list;
    for (let i = 0; i < L.length; i++) {
      const m = L[i]; if (m.dead || !m.tier) continue;
      if (m.tier >= 2 && m.aggroT > 6 && !m._call) { m._call = 1; for (let j = 0; j < L.length; j++) { const o = L[j]; if (o !== m && !o.dead && !o.def.boss && o.state === 'patrol' && hyp(o.pos.x - m.pos.x, o.pos.z - m.pos.z) < 16) { o.aggroT = 8; o.state = 'chase'; } } }
      if (m._call && m.aggroT <= 0) m._call = 0;
      if (m.tier >= 2 && m.hp < m.maxHp * 0.35) { if (!m._rage) { m._rage = 1; m.fSlow = 1.25; m.dmgMul *= 1.2; if (R.Labels) R.Labels.floater(m.pos, m.def.labelY, 'MENGAMUK!', 'crit'); } } else if (m._rage && m.hp > m.maxHp * 0.5) { m._rage = 0; m.fSlow = 1; m.dmgMul /= 1.2; }
    }
  }

  /* ================= 3. RESISTENSI BOSS ================= */
  const IMM = { boss_home: 'earth', boss_forest: 'wind', boss_reef: 'water', boss_snow: 'ice', boss_volcano: 'fire', boss_sky: 'lightning', sb_zeus: 'lightning', sb_zeus_boss: 'lightning' };
  const FAM = { avoltra: 'lightning' };
  const fam = (e) => FAM[e] || e;
  J.Resist = { map: IMM, immuneTo: function (m, el) { const im = IMM[m.def.id]; if (!im || !el) return false; return String(el).split(/[+,]/).some(function (p) { return fam(p) === im; }); } };
  const h0 = M.hurt; M.hurt = function (m, d, elId, sk, src) {
    if (m && m.def && (m.def.boss || m.def.sb) && J.Resist.immuneTo(m, elId)) {
      if (m.dead || m.released || m.riseT > 0) return;
      m.aggroT = 8; if (m.state === 'patrol' || m.state === 'return') m.state = 'chase';
      if (R.Labels) R.Labels.floater(m.pos, m.def.labelY - 0.4, 'KEBAL', 'resist');
      if (R.FX) R.FX.burst({ x: m.pos.x, y: m.pos.y + 1.5, z: m.pos.z }, 0xffffff, 4, 3, 0.3);
      return;
    }
    return h0.call(this, m, d, elId, sk, src);
  };

  /* ================= 4. KEKEBALAN LAVA ================= */
  J.Immune = {
    fire: function () { return Combat && Combat.element === 'fire'; },      // diperiksa tiap tick: langsung ikut ganti elemen
    lavaKill: function () { if (Stats.dead) return; Stats.iframe = 0; Stats.hurt(Math.max(99999, Stats.maxHp * 20)); if (R.UI) R.UI.toast('Kamu terbakar lava! Gunakan elemen Api untuk kebal.', 'warn'); }
  };

  /* ================= registrasi ================= */
  const sys = { name: 'ai17', update: function (dt) { try { if (!Tg._y) regYogi(); casteTick(dt); } catch (e) { if (!sys.err) { sys.err = 1; console.warn('ai17', e); } } } };
  J.Game.register(sys);
  regYogi();
})();
