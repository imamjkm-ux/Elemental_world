/* ==========================================================
   JKM: ELEMENTAL WORLD - V0.9.0  |  armor.js
   Armor elemental yang MENEMPEL ke tulang karakter.

   Perbaikan bug armor (V0.8.0):
     Penyebab lama: armor dipasang sebagai satu grup statis di Player.model
     dan grup itu diputar sendiri (rotation.y += ...) saat transisi tanpa
     pernah dikembalikan -> armor berhenti miring/menghadap arah lain, dan
     pelat lengan/kaki tidak ikut ayunan animasi.

     Sekarang:
       - dada, helm, punggung  -> bone 'body'  (ikut naik-turun saat berjalan)
       - bahu, gauntlet        -> bone 'armL' / 'armR' (ikut ayunan & menyerang)
       - greaves               -> bone 'legL' / 'legR'
       - tidak ada rotasi independen pada grup armor
       - ganti elemen: armor lama menyusut lalu DIBUANG (dispose), armor baru
         muncul dengan animasi materialisasi
   ========================================================== */
'use strict';
(function () {
  const J = window.JKM;
  if (!J || typeof THREE === 'undefined') return;
  const T = THREE, VFX = () => J.VFX, Player = J.Player;

  const IN_TIME = 0.5, OUT_TIME = 0.2;
  const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };

  function themeOf(id) {
    if (id === 'fire' || id === 'water' || id === 'earth' || id === 'wind' || id === 'lightning' || id === 'ice') return id;
    return 'fusion';
  }

  /* Bahan per elemen: tekstur nyata + aksen bercahaya (bukan warna polos). */
  function materials(theme, color) {
    const v = VFX(), M = {};
    const col = new T.Color(color);
    if (theme === 'fire') {
      M.main = v.lit(0xffffff, v.magmaTex(false), { roughness: 0.7, emissive: 0xffffff, emissiveMap: v.magmaTex(true), emissiveIntensity: 0.85 });
      M.trim = v.lit(0x2a1a16, v.rockTex(0x4a342c), { roughness: 0.9 });
      M.glow = v.mat(0xff7a1f, 0.9, null, true);
    } else if (theme === 'water') {
      M.main = v.lit(0xbfeaff, v.tex('scale'), { roughness: 0.35, metalness: 0.25, emissive: 0x0a3a66, emissiveIntensity: 0.5 });
      M.trim = v.lit(0x0e5d93, v.tex('scale'), { roughness: 0.45, metalness: 0.2 });
      M.glow = v.mat(0x8fe9ff, 0.85, null, true);
    } else if (theme === 'earth') {
      M.main = v.lit(0xffffff, v.rockTex(0xa38660), { roughness: 1 });
      M.trim = v.lit(0xffffff, v.rockTex(0x5b4a35), { roughness: 1 });
      M.glow = v.mat(0xffb347, 0.85, null, true);
    } else if (theme === 'wind') {
      M.main = v.lit(0xffffff, v.plateTex(0x7fc8ab, 0xeafff6), { roughness: 0.4, metalness: 0.3, emissive: 0x1a4a3a, emissiveIntensity: 0.35 });
      M.trim = v.lit(0xffffff, v.plateTex(0x3d7f6a, 0xbfffe5), { roughness: 0.5, metalness: 0.2 });
      M.glow = v.mat(0xc9fff0, 0.7, null, true);
    } else if (theme === 'lightning') {
      M.main = v.lit(0xffffff, v.plateTex(0x3a3424, 0xffe14a), { roughness: 0.35, metalness: 0.55, emissive: 0x4a3c00, emissiveIntensity: 0.55 });
      M.trim = v.lit(0xffffff, v.plateTex(0x1e1a12, 0xffd22a), { roughness: 0.5, metalness: 0.4 });
      M.glow = v.mat(0xffee66, 0.95, null, true);
    } else if (theme === 'ice') {
      M.main = v.lit(0xffffff, v.tex('ice'), { roughness: 0.2, metalness: 0.1, emissive: 0x2a6a8a, emissiveIntensity: 0.5 });
      M.trim = v.lit(0xcfeeff, v.tex('ice'), { roughness: 0.3, emissive: 0x143a55, emissiveIntensity: 0.4 });
      M.glow = v.mat(0xd8f6ff, 0.85, null, true);
    } else {
      M.main = v.lit(0xffffff, v.plateTex(col.getHex(), 0xffffff), { roughness: 0.45, metalness: 0.35, emissive: col.getHex(), emissiveIntensity: 0.25 });
      M.trim = v.lit(0xffffff, v.plateTex(col.clone().multiplyScalar(0.45).getHex(), 0xffffff), { roughness: 0.6 });
      M.glow = v.mat(col.getHex(), 0.85, null, true);
    }
    return M;
  }

  const Armor = {
    cur: null,        // { id, theme, root[], mats[], t, state:'in'|'idle'|'out', extras }
    queue: null, time: 0, emberClock: 0,

    bones: function () {
      const p = Player.parts;
      return { body: p.body, armL: p.armL, armR: p.armR, legL: p.legL, legR: p.legR, root: Player.model };
    },

    /* Bangun satu set armor. Mengembalikan daftar pivot yang dapat dianimasikan skalanya. */
    build: function (id, color) {
      const v = VFX(), G = v.G, B = this.bones(), theme = themeOf(id), M = materials(theme, color);
      const pivots = [], mats = Object.keys(M).map(k => M[k]);
      const wings = [];
      // pivot = grup di posisi pusat bagian; skala dianimasikan di sini
      const part = (bone, geo, mat, px, py, pz, sx, sy, sz, rx, ry, rz, group) => {
        const pv = group || new T.Group();
        if (!group) { pv.position.set(px, py, pz); bone.add(pv); pivots.push(pv); }
        const m = new T.Mesh(geo, mat);
        m.scale.set(sx, sy, sz);
        if (group) m.position.set(px, py, pz);
        if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
        pv.add(m);
        return pv;
      };
      const newPivot = (bone, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); bone.add(g); pivots.push(g); return g; };
      const sides = [-1, 1], arm = (s) => (s < 0 ? B.armL : B.armR), leg = (s) => (s < 0 ? B.legL : B.legR);

      /* ---- bagian dasar yang ada di semua elemen ---- */
      // dada & sabuk (ikut bone 'body')
      part(B.body, G.box, M.main, 0, 1.29, 0, 0.82, 0.5, 0.5);
      part(B.body, G.box, M.trim, 0, 0.86, 0, 0.78, 0.13, 0.47);
      // greaves & sepatu (ikut bone kaki)
      sides.forEach(s => {
        part(leg(s), G.box, M.main, 0, -0.42, 0.01, 0.36, 0.34, 0.38);
        part(leg(s), G.box, M.trim, 0, -0.68, 0.03, 0.34, 0.14, 0.44);
      });
      // gauntlet (ikut bone lengan)
      sides.forEach(s => part(arm(s), G.box, M.main, 0, -0.5, 0, 0.3, 0.3, 0.3));

      /* ---- bagian khas elemen ---- */
      if (theme === 'fire') {
        part(B.body, G.box, M.trim, 0, 2.02, -0.02, 0.56, 0.26, 0.56);                      // helm
        [-0.15, 0, 0.15].forEach((x, i) => part(B.body, G.cone6, M.glow, x, 2.32 + (i === 1 ? 0.12 : 0), -0.05, 0.12, 0.5 + (i === 1 ? 0.25 : 0), 0.12, 0, 0, -x * 1.4));
        sides.forEach(s => {
          part(arm(s), G.dodeca, M.trim, s * 0.06, 0.04, 0, 0.3, 0.24, 0.3);
          part(arm(s), G.cone6, M.glow, s * 0.14, 0.3, 0, 0.1, 0.42, 0.1, 0, 0, -s * 0.5);
          part(arm(s), G.cone6, M.glow, 0, -0.74, 0.02, 0.1, 0.3, 0.1, Math.PI, 0, 0);
        });
        [-0.22, 0, 0.22].forEach((x, i) => part(B.body, G.cone6, M.glow, x, 1.35 + (i === 1 ? 0.16 : 0), -0.36, 0.13, 0.62, 0.13, -0.55, 0, -x * 1.2));
        part(B.body, G.octa, M.glow, 0, 1.3, 0.27, 0.12, 0.16, 0.08);
      } else if (theme === 'water') {
        part(B.body, G.box, M.trim, 0, 2.02, -0.02, 0.56, 0.24, 0.56);
        part(B.body, G.cone4, M.main, 0, 2.3, -0.06, 0.07, 0.62, 0.34, -0.35, 0, 0);       // sirip jambul
        sides.forEach(s => {
          part(B.body, G.cone4, M.main, s * 0.31, 2.02, 0, 0.05, 0.4, 0.22, 0, 0, -s * 1.0);
          part(arm(s), G.sphere, M.main, s * 0.07, 0.04, 0, 0.27, 0.22, 0.27);
          part(arm(s), G.cone4, M.main, s * 0.2, -0.45, 0, 0.04, 0.34, 0.2, 0, 0, -s * 1.15);
        });
        [-1, 1].forEach(s => part(B.body, G.cone4, M.main, s * 0.3, 1.35, -0.34, 0.06, 0.78, 0.3, -0.5, 0, s * 0.45));
        part(B.body, G.sphere, M.glow, 0, 1.31, 0.27, 0.1, 0.1, 0.07);
      } else if (theme === 'earth') {
        part(B.body, G.dodeca, M.trim, 0, 2.02, -0.01, 0.34, 0.24, 0.34);
        sides.forEach(s => {
          part(B.body, G.dodeca, M.main, s * 0.22, 2.27, 0, 0.13, 0.28, 0.13, 0, 0, -s * 0.35);
          part(arm(s), G.dodeca, M.main, s * 0.09, 0.05, 0, 0.36, 0.3, 0.36);
          part(arm(s), G.dodeca, M.trim, 0, -0.62, 0, 0.26, 0.24, 0.26);                    // kepalan batu
        });
        [-0.25, 0.25].forEach((x, i) => part(B.body, G.dodeca, M.main, x, 1.2 + i * 0.25, -0.38, 0.22, 0.26, 0.2));
        part(B.body, G.octa, M.glow, 0, 1.3, 0.27, 0.1, 0.13, 0.07);
      } else if (theme === 'wind') {
        part(B.body, G.box, M.trim, 0, 2.0, -0.02, 0.54, 0.2, 0.54);
        sides.forEach(s => {
          part(B.body, G.cone4, M.main, s * 0.34, 2.12, -0.04, 0.06, 0.55, 0.2, -0.25, 0, -s * 1.25);   // sayap helm
          part(arm(s), G.cone4, M.main, s * 0.17, 0.12, 0, 0.05, 0.4, 0.22, 0, 0, -s * 1.05);
          part(arm(s), G.cone4, M.main, s * 0.2, -0.18, 0, 0.04, 0.32, 0.18, 0, 0, -s * 1.2);
          part(arm(s), G.sphere, M.trim, s * 0.07, 0.04, 0, 0.24, 0.18, 0.24);
        });
        // sayap punggung: pivot di pangkal, bilah bulu menjari
        sides.forEach(s => {
          const wp = newPivot(B.body, s * 0.2, 1.45, -0.3); wp.rotation.y = s * 0.45; wings.push({ g: wp, s: s });
          for (let i = 0; i < 4; i++) {
            const f = new T.Mesh(G.cone4, i % 2 ? M.main : M.trim);
            f.scale.set(0.07, 0.95 - i * 0.12, 0.22); f.position.set(s * (0.28 + i * 0.12), 0.2 - i * 0.14, 0); f.rotation.z = -s * (1.25 + i * 0.1); wp.add(f);
          }
        });
        part(B.body, G.octa, M.glow, 0, 1.3, 0.27, 0.1, 0.13, 0.07);
      } else if (theme === 'lightning') {
        part(B.body, G.box, M.trim, 0, 2.02, -0.02, 0.56, 0.24, 0.56);
        sides.forEach(s => {
          part(B.body, G.cone4, M.glow, s * 0.18, 2.36, -0.02, 0.08, 0.55, 0.08, 0, 0, -s * 0.45);
          part(B.body, G.cone4, M.glow, s * 0.32, 2.2, -0.02, 0.06, 0.34, 0.06, 0, 0, s * 0.5);
          part(arm(s), G.octa, M.glow, s * 0.1, 0.1, 0, 0.17, 0.3, 0.17);
          part(arm(s), G.box, M.trim, 0, -0.18, 0, 0.26, 0.1, 0.26);
        });
        [-1, 1].forEach(s => {
          part(B.body, G.box, M.glow, s * 0.28, 1.65, -0.36, 0.07, 0.5, 0.05, 0, 0, s * 0.4);
          part(B.body, G.box, M.glow, s * 0.4, 1.28, -0.36, 0.07, 0.5, 0.05, 0, 0, -s * 0.4);
        });
        part(B.body, G.octa, M.glow, 0, 1.3, 0.27, 0.13, 0.19, 0.09);
      } else if (theme === 'ice') {
        part(B.body, G.box, M.trim, 0, 2.0, -0.02, 0.55, 0.22, 0.55);
        [-2, -1, 0, 1, 2].forEach(i => part(B.body, G.octa, M.main, i * 0.12, 2.22 + (2 - Math.abs(i)) * 0.07, -0.04, 0.07, 0.3 + (2 - Math.abs(i)) * 0.08, 0.07, 0, 0, -i * 0.12));
        sides.forEach(s => {
          part(arm(s), G.octa, M.main, s * 0.1, 0.12, 0, 0.14, 0.38, 0.14, 0, 0, -s * 0.3);
          part(arm(s), G.octa, M.main, s * 0.2, 0.05, 0.05, 0.1, 0.26, 0.1, 0, 0, -s * 0.9);
          part(arm(s), G.octa, M.trim, 0, -0.7, 0.02, 0.1, 0.3, 0.1, Math.PI, 0, 0);
        });
        [-1, 1].forEach(s => [0, 1, 2].forEach(i => part(B.body, G.octa, M.main, s * (0.2 + i * 0.13), 1.55 - i * 0.2, -0.36, 0.07, 0.5 - i * 0.07, 0.07, -0.5, 0, -s * (0.5 + i * 0.25))));
        part(B.body, G.octa, M.glow, 0, 1.3, 0.27, 0.11, 0.17, 0.08);
      } else {
        part(B.body, G.box, M.trim, 0, 2.02, -0.02, 0.56, 0.24, 0.56);
        sides.forEach(s => {
          part(B.body, G.cone6, M.glow, s * 0.22, 2.3, 0, 0.1, 0.58, 0.1, 0, 0, -s * 0.35);
          part(arm(s), G.dodeca, M.main, s * 0.07, 0.04, 0, 0.3, 0.25, 0.3);
          part(arm(s), G.cone6, M.glow, s * 0.18, 0.28, 0, 0.08, 0.34, 0.08, 0, 0, -s * 0.5);
        });
        [-0.2, 0.2].forEach(x => part(B.body, G.cone6, M.glow, x, 1.35, -0.36, 0.11, 0.6, 0.11, -0.55, 0, -x * 1.2));
        part(B.body, G.octa, M.glow, 0, 1.3, 0.27, 0.11, 0.16, 0.08);
      }

      // cincin aura tipis di kaki (menempel ke root, hanya berdenyut, tidak berputar)
      const aura = new T.Mesh(G.plane, v.mat(color, 0.42, 'ringwave', true));
      aura.rotation.x = -Math.PI / 2; aura.position.y = 0.07; aura.scale.setScalar(2.4); B.root.add(aura); mats.push(aura.material);

      return { id: id, theme: theme, pivots: pivots, mats: mats, wings: wings, aura: aura, state: 'in', t: 0, color: color };
    },

    destroy: function (a) {
      if (!a) return;
      const parents = new Set();
      a.pivots.forEach(pv => { if (pv.parent) pv.parent.remove(pv); pv.traverse(n => { /* geometri bersama tidak dibuang */ }); });
      if (a.aura) { if (a.aura.parent) a.aura.parent.remove(a.aura); }
      a.mats.forEach(m => { if (m && m.dispose) m.dispose(); });
      a.dead = true;
    },

    /* Ganti elemen. Armor lama dibuang dengan benar; yang baru muncul dengan animasi. */
    set: function (id, color, animate) {
      if (!Player.model || !Player.parts.body) return;
      if (this.cur && this.cur.id === id && !this.cur.dying) return;
      if (this.cur && animate && !this.cur.dying) {
        this.cur.dying = true; this.cur.state = 'out'; this.cur.t = 0;
        this.queue = { id: id, color: color };       // armor baru dibangun setelah yang lama hilang
        if (this.cur.oldPending) this.cur.oldPending = null;
        return;
      }
      if (this.cur) { this.destroy(this.cur); this.cur = null; }
      this.queue = null;
      this.cur = this.build(id, color);
      if (!animate) { this.cur.state = 'idle'; this.cur.pivots.forEach(pv => pv.scale.setScalar(1)); }
      else this.cur.pivots.forEach(pv => pv.scale.setScalar(0.001));
    },

    update: function (dt) {
      this.time += dt;
      const a = this.cur; if (!a) return;
      if (a.state === 'out') {
        a.t += dt; const k = Math.min(1, a.t / OUT_TIME);
        const s = Math.max(0.001, 1 - k * k);
        a.pivots.forEach(pv => pv.scale.setScalar(s));
        if (a.aura) a.aura.material.opacity = 0.42 * (1 - k);
        if (k >= 1) {
          const q = this.queue; this.queue = null;
          this.destroy(a); this.cur = null;
          if (q) { this.cur = this.build(q.id, q.color); this.cur.pivots.forEach(pv => pv.scale.setScalar(0.001)); }
        }
        return;
      }
      if (a.state === 'in') {
        a.t += dt; const k = Math.min(1, a.t / IN_TIME);
        a.pivots.forEach((pv, i) => {
          const kk = Math.min(1, Math.max(0, (a.t - i * 0.012) / IN_TIME));      // sedikit berurutan: efek materialisasi
          pv.scale.setScalar(Math.max(0.001, easeOutBack(kk)));
        });
        if (k >= 1) { a.state = 'idle'; a.pivots.forEach(pv => pv.scale.setScalar(1)); }
      }
      // idle: denyut aura, kepakan sayap (rotasi lokal kecil), percikan ringan
      if (a.aura) { const p = 0.5 + 0.5 * Math.sin(this.time * 3); a.aura.scale.setScalar(2.3 + p * 0.25); if (a.state === 'idle') a.aura.material.opacity = 0.3 + 0.15 * p; }
      a.wings.forEach(w => { w.g.rotation.z = w.s * Math.sin(this.time * 2.2) * 0.06; });
      this.emberClock -= dt;
      const v = VFX();
      if (this.emberClock <= 0 && v && v.q() > 0.5 && a.state === 'idle') {
        this.emberClock = 0.18 + Math.random() * 0.12;
        const wp = Player.model.position, h = 0.8 + Math.random() * 1.2;
        const ax = wp.x + (Math.random() - 0.5) * 0.7, az = wp.z + (Math.random() - 0.5) * 0.7;
        if (a.theme === 'fire') v.emit({ x: ax, y: wp.y + h, z: az, vy: 1.2, life: 0.9, s0: 0.14, s1: 0.02, c0: 0xffa13a, c1: 0xff3d10, tex: 'ember' });
        else if (a.theme === 'lightning') v.emit({ x: ax, y: wp.y + h, z: az, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5), life: 0.25, s0: 0.28, s1: 0.05, c0: 0xfff6a0, tex: 'spark' });
        else if (a.theme === 'ice') v.emit({ x: ax, y: wp.y + h, z: az, vy: -0.4, life: 1.0, s0: 0.12, s1: 0.03, c0: 0xdff8ff, tex: 'spark' });
        else if (a.theme === 'water') v.emit({ x: ax, y: wp.y + 0.3 + h * 0.5, z: az, vy: 0.5, life: 0.9, s0: 0.14, s1: 0.2, c0: 0xcff5ff, tex: 'bubble', a0: 0.7, add: false });
        else if (a.theme === 'wind') v.emit({ x: ax, y: wp.y + h, z: az, vx: (Math.random() - 0.5), vy: 0.3, life: 0.7, s0: 0.16, s1: 0.05, c0: 0xdffff0, tex: 'glow', a0: 0.6 });
        else if (a.theme === 'earth') v.emit({ x: ax, y: wp.y + 0.2, z: az, vy: 0.3, life: 0.8, s0: 0.2, s1: 0.4, c0: 0xb89a6a, tex: 'smoke', add: false, a0: 0.35 });
      }
    },

    /* untuk pengujian */
    info: function () {
      const a = this.cur; if (!a) return null;
      return { id: a.id, state: a.state, pivots: a.pivots.length, parentsOk: a.pivots.every(pv => !!pv.parent), rotations: a.pivots.map(pv => [pv.rotation.x, pv.rotation.y, pv.rotation.z]) };
    }
  };

  J.Armor = Armor;
})();
