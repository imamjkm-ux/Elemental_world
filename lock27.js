/* lock27.js - V2.7.0: kunci kontrol saat cinematic.
   Temuan tes: saat cinematic gerakan sudah terkunci, tetapi tombol serangan/skill/ultimate masih bisa menembak (MP & cooldown terpakai).
   Perbaikan: Combat.cast ditolak selama cutscene aktif (S.busy / S.cut.active) dan tombol tahan-serang dilepas.
   Pengaman anti-kunci-permanen: bila satu cutscene aktif > 420 detik, dipaksa selesai (S.endCut) sehingga kontrol selalu pulih. Kontrol otomatis pulih begitu cutscene selesai. */
(function boot27l(n) {
  'use strict';
  const J = window.JKM; if (!(J && J.Story && J.Story.cut && J.rpg && J.rpg.Combat && J.rpg.Combat.cast && J.Game && J.Game.register)) { if ((n || 0) < 600) setTimeout(function () { boot27l((n || 0) + 1); }, 100); return; }
  const S = J.Story, C = J.rpg.Combat, L = J.Lock27 = { blocked: 0, forced: 0, since: 0 };
  if (!C._lock27) { C._lock27 = true; const c0 = C.cast; C.cast = function () { if (S.cut && S.cut.active) { L.blocked++; try { J.rpg.Input.attackHeld = false; } catch (e) { } return false; } return c0.apply(this, arguments); }; }
  J.Game.register({ name: 'lock27', update: function () {
    if (S.cut && S.cut.active) { try { J.rpg.Input.attackHeld = false; } catch (e) { } const now = performance.now(); if (!L.since) L.since = now; if (now - L.since > 420000) { L.forced++; L.since = 0; try { S.endCut(true); } catch (e) { console.warn('lock27', e.message); } } } else L.since = 0;
  } });
})();
