/* skybound27.js - V2.7.0: batas tak terlihat di tepi Pulau Langit (dan pulau-pulau kerajaan Zeus).
   Aturan: di wilayah langit (x 250..620, z -790..-240) dan ketinggian > 30, pemain tidak boleh melangkah ke titik yang TANPA tanah di bawahnya
   (tanah di titik itu lebih rendah >7 m dari kaki pemain). Langkah ditolak per sumbu (bisa menyusur tepi), kecepatan dipotong, tanpa dinding terlihat.
   Jembatan/satelit punya tanah => tetap bisa dilewati. Teleport (lompatan >12 m dalam satu frame) diterima sebagai posisi aman baru.
   Penyelamat: bila tetap terjatuh (y < 20 di wilayah langit) pemain dikembalikan ke posisi aman terakhir. Dimatikan saat Admin Fly aktif. */
(function boot27s(n) {
  'use strict';
  const J = window.JKM; if (!(J && J.Game && J.Game.register && J.Story && J.Story.C && J.Story.C.Player)) { if ((n || 0) < 600) setTimeout(function () { boot27s((n || 0) + 1); }, 100); return; }
  const G = J.Game, P = J.Story.C.Player, B = J.SkyBound27 = { clamps: 0, rescues: 0, safe: null, last: null };
  const inZone = function (x, z) { return x > 250 && x < 620 && z > -790 && z < -240; };
  const supported = function (x, z, y) { return G.heightAt(x, z) > y - 7; };
  G.register({ name: 'skybound27', update: function () {
    const p = P.pos; if (J.Admin && J.Admin.state && (J.Admin.state.fly || J.Admin.state.noclip)) { B.last = null; return; }
    if (!inZone(p.x, p.z) || p.y < -20) { B.last = null; return; }
    if (B.last) { const jump = Math.hypot(p.x - B.last.x, p.z - B.last.z); if (jump > 12) { B.last = null; B.safe = null; } }
    if (p.y > 30 && supported(p.x, p.z, p.y)) { B.safe = { x: p.x, y: p.y, z: p.z }; }
    if (p.y > 30 && !supported(p.x, p.z, p.y) && B.last) {
      /* langkah baru tanpa tanah: coba hanya sumbu X, lalu hanya sumbu Z, selain itu kembali ke titik sebelumnya */
      const l = B.last; let nx = l.x, nz = l.z;
      if (supported(p.x, l.z, p.y)) nx = p.x; else if (supported(l.x, p.z, p.y)) nz = p.z;
      p.x = nx; p.z = nz; if (P.vel) { P.vel.x = 0; P.vel.z = 0; } B.clamps++;
    } else if (p.y < 20 && B.safe) { p.x = B.safe.x; p.y = B.safe.y + 0.5; p.z = B.safe.z; P.vy = 0; B.rescues++; }
    B.last = { x: p.x, z: p.z };
  } });
})();
