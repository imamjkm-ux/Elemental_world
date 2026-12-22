/* arenabal21.js - V2.1.0: Arena Damage Multiplier. Hanya berlaku pada musuh Arena (m.arenaEnemy && Arena.active), semua mode (1v1/2v2/3v3).
   Open World tidak tersentuh: Monsters.hurt memanggil scale() hanya untuk musuh arena. */
(function () {
  'use strict';
  const J = window.JKM; if (!J) return;
  const TBL = {
    shadow:  { basic: 0.75, s1: 0.80, s2: 0.30, s3: 0.70, ult: 0.55, ult2: 0.55, dragon: 0.45 },
    light:   { basic: 0.80, s1: 0.70, s2: 0.70, s3: 0.80, ult: 0.55, ult2: 0.50, dragon: 0.50 },
    duality: { basic: 0.80, s1: 0.70, s2: 0.65, s3: 0.75, ult: 0.50, ult2: 0.50, dragon: 0.50 }
  };
  const CAP = { basic: 0.12, s1: 0.18, s2: 0.22, s3: 0.20, ult: 0.40, ult2: 0.40 };      // batas 1 hit sebagai fraksi HP maks musuh
  const B = J.ArenaBalance = { TBL: TBL, CAP: CAP, log: [], on: true };
  B.slotNow = function () { const SK = J.StorySkills || (J.Story && J.Story.SK); if (!SK || !SK.lastAt) return 'basic'; const age = performance.now() / 1000 - SK.lastAt, sl = SK.lastSlot || 'basic'; return age < ((sl === 'ult' || sl === 'ult2') ? 9 : 3.5) ? sl : 'basic'; };
  B.scale = function (amount, m, element) {
    if (!B.on) return amount; const t = TBL[element]; if (!t) return amount;
    const sl = B.slotNow(), SK = J.StorySkills || (J.Story && J.Story.SK), dr = SK && (SK.dragon || SK.mode === 'entity') && element === 'shadow';
    let mul = dr ? t.dragon : (t[sl] !== undefined ? t[sl] : 0.8), out = Math.max(1, Math.round(amount * mul));
    const cap = (CAP[sl] || 0.15) * (m.maxHp || 1e9); if (out > cap) out = Math.max(1, Math.round(cap));
    if (B.log.length < 400) B.log.push([element, sl, amount, out]);
    return out;
  };
})();
