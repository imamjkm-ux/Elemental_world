/* achievements24.js - V2.4.0: Achievement + Rank DIHITUNG dari data progres nyata (tanpa achievement/rank karangan).
   Modul UMD: dipakai klien (window.JKM.Ach) DAN backend (backend_functions_lib_achievements.js adalah salinan identik).
   Aturan: tiap achievement punya syarat eksplisit pada field payload save (level, bosses, story.el, story.ended ...). Tidak ada sistem ranking online. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else { root.JKM = root.JKM || {}; root.JKM.Ach = factory(); } })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const MAX_LEVEL = 30;
  const num = function (v, d) { v = Number(v); return isFinite(v) ? v : d; };
  const RANKS = [ // berdasarkan LEVEL TERTINGGI yang pernah dicapai akun (level game maks 30)
    { id: 'legendary', name: 'Legendary', min: 30, color: '#ffb02e', icon: '🔥' },
    { id: 'master', name: 'Master', min: 25, color: '#c78bff', icon: '💠' },
    { id: 'elite', name: 'Elite', min: 20, color: '#5ad1ff', icon: '⚔' },
    { id: 'warrior', name: 'Warrior', min: 10, color: '#7be08a', icon: '🛡' },
    { id: 'novice', name: 'Novice', min: 1, color: '#c9d3e0', icon: '🌱' }];
  const owned = function (p) { const o = {}; (p && p.story && p.story.el || {}); const st = (p && p.story) || {}; Object.keys(st.el || {}).forEach(function (k) { if (st.el[k]) o[k] = 1; }); return o; };
  const defeated = function (p) { return Array.isArray(p && p.bosses) ? p.bosses.length : 0; };
  const DEFS = [
    { id: 'first_blood', name: 'Pemburu Boss', desc: 'Kalahkan boss pulau pertamamu.', icon: '🗡', test: function (p) { return defeated(p) >= 1; } },
    { id: 'boss_slayer', name: 'Boss Slayer', desc: 'Kalahkan 4 boss pulau.', icon: '☠', test: function (p) { return defeated(p) >= 4; } },
    { id: 'lv10', name: 'Prajurit Elemen', desc: 'Capai level 10.', icon: '🛡', test: function (p) { return num(p.level, 1) >= 10; } },
    { id: 'lv20', name: 'Pejuang Elit', desc: 'Capai level 20.', icon: '⚔', test: function (p) { return num(p.level, 1) >= 20; } },
    { id: 'lv30', name: 'Legendary Warrior', desc: 'Capai level maksimum (30).', icon: '🔥', test: function (p) { return num(p.level, 1) >= MAX_LEVEL; } },
    { id: 'duality', name: 'Penyatu Cahaya & Bayangan', desc: 'Peroleh elemen Duality.', icon: '☯', test: function (p) { return !!owned(p).duality; } },
    { id: 'avoltra', name: 'Pewaris Avoltra', desc: 'Peroleh elemen Avoltra.', icon: '⚡', test: function (p) { return !!owned(p).avoltra; } },
    { id: 'blizzard', name: 'Penguasa Blizzard', desc: 'Peroleh elemen legendaris Blizzard.', icon: '❄', test: function (p) { return !!owned(p).blizzard; } },
    { id: 'fusion', name: 'Alkemis Fusion', desc: 'Buka sedikitnya 3 Fusion.', icon: '🔮', test: function (p) { return Array.isArray(p.fusions) && p.fusions.length >= 3; } },
    { id: 'story_done', name: 'Story Completion', desc: 'Selesaikan seluruh Story Mode (Bab 8).', icon: '📖', test: function (p) { return !!(p.story && p.story.ended); } }
  ];
  function derive(payload) {
    const p = payload && typeof payload === 'object' ? payload : {}, ids = [];
    DEFS.forEach(function (d) { try { if (d.test(p)) ids.push(d.id); } catch (e) { } });
    return { level: Math.max(1, Math.min(MAX_LEVEL, Math.floor(num(p.level, 1)))), ach: ids, element: typeof p.element === 'string' ? p.element.slice(0, 40) : 'fire', title: p.story && typeof p.story.title === 'string' ? p.story.title.slice(0, 40) : '' };
  }
  function rankOf(maxLevel) { const l = num(maxLevel, 1); for (let i = 0; i < RANKS.length; i++) if (l >= RANKS[i].min) return RANKS[i]; return RANKS[RANKS.length - 1]; }
  return { MAX_LEVEL: MAX_LEVEL, RANKS: RANKS, DEFS: DEFS.map(function (d) { return { id: d.id, name: d.name, desc: d.desc, icon: d.icon }; }), derive: derive, rankOf: rankOf, _tests: DEFS };
});
