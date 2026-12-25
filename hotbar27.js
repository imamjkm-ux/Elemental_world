/* hotbar27.js - V2.7.0: elemen cerita (Avoltra, Blizzard, dst.) langsung muncul di hotbar saat login/mulai main.
   Penyebab bug: S.unlockEls() menambah elemen ke ORDER saat save dimuat, tetapi picker (renderPicker) sudah tergambar lebih dulu dan baru digambar ulang
   saat ada pergantian area/menu. Perbaikan: (1) bungkus unlockEls agar menggambar ulang picker, (2) penjaga ringan: bila ORDER berubah, gambar ulang (cek 2x/detik, murah).
   Tidak menyentuh data save/akun. */
(function boot27h(n) {
  'use strict';
  const J = window.JKM; if (!(J && J.Story && J.Story._ORDER && J.rpg && J.rpg.UI)) { if ((n || 0) < 600) setTimeout(function () { boot27h((n || 0) + 1); }, 100); return; }
  const S = J.Story, UI = J.rpg.UI, H = J.Hotbar27 = { renders: 0, last: '' };
  const sig = function () { return S._ORDER.join(',') + '|' + (S.st && S.st.el ? Object.keys(S.st.el).filter(function (k) { return S.st.el[k]; }).join(',') : ''); };
  const redraw = function () { try { if (UI.ready && UI.renderPicker) { UI.renderPicker(); H.renders++; H.last = sig(); } } catch (e) { console.warn('hotbar27', e.message); } };
  if (!S._hb27) { S._hb27 = true; const u0 = S.unlockEls; S.unlockEls = function () { const r = u0.apply(this, arguments); redraw(); return r; }; }
  setInterval(function () { if (UI.ready && sig() !== H.last) redraw(); }, 500); redraw();
})();
