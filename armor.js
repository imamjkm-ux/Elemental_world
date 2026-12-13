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

  /* ---- Palet & desain khusus 15 Fusion (V1.0) ---- */
  const FA = {
    plasma:     { m: 0x2e1830, l: 0xff6fd0, em: 0x7a1a60, g: 0xffe0a8, p: [0xff6fd0, 0xffe9a8], pt: 'spark' },
    uap:        { m: 0xc4d0d6, l: 0xffffff, em: 0x2a3a44, g: 0xffb070, p: [0xf2f6f8, 0xffb070], pt: 'smoke' },
    uapbeku:    { m: 0x9ad8f0, l: 0xffffff, em: 0x3a6a88, g: 0xffb890, p: [0xa8ecff, 0xffc890], pt: 'ember' },
    magma:      { m: 0x2a1812, l: 0xff6a1a, em: 0x7a2a08, g: 0xff7a20, p: [0xff7a20, 0xffc14a], pt: 'ember', magma: true },
    bara:       { m: 0x5a3a2a, l: 0xffa23a, em: 0x6a2a0a, g: 0xffb050, p: [0xffa23a, 0xb8b0a0], pt: 'ember' },
    kabutbeku:  { m: 0xb8e0f4, l: 0xffffff, em: 0x2a5a88, g: 0xd8f4ff, p: [0xeaf8ff, 0x9fd8ff], pt: 'smoke', ice: true },
    badai:      { m: 0x24408a, l: 0xfff07a, em: 0x1a2a6a, g: 0x9fd0ff, p: [0xfff07a, 0x9fd0ff], pt: 'drop' },
    lumpur:     { m: 0x6a4a2a, l: 0x9a7242, em: 0x1a1008, g: 0x9a7242, p: [0x7a5530, 0x9a7242], pt: 'drop', rock: true },
    topan:      { m: 0x2aa0b0, l: 0xe4fffb, em: 0x0a4a58, g: 0xcffbff, p: [0xcffbff, 0x3fd0d8], pt: 'bubble' },
    kristal:    { m: 0xa8d4ff, l: 0xe8d8ff, em: 0x5a6ac8, g: 0xd8b8ff, p: [0xcfeaff, 0xd8b8ff], pt: 'spark', ice: true },
    saljubadai: { m: 0xf0f8ff, l: 0xcfeaff, em: 0x4a6a88, g: 0xe6f4ff, p: [0xffffff, 0xcfeaff], pt: 'ember', ice: true },
    magnet:     { m: 0x6a7488, l: 0x5ccaff, em: 0x1a3a58, g: 0x5ccaff, p: [0x5ccaff, 0xb2c0d6], pt: 'spark', metal: true },
    stormspark: { m: 0x2a5a4a, l: 0xb8ffe8, em: 0x1a4a3a, g: 0xfff07a, p: [0xb8ffe8, 0xfff07a], pt: 'spark' },
    debu:       { m: 0xb89458, l: 0xf0d89a, em: 0x1a1008, g: 0xf0d89a, p: [0xd9b46c, 0xf0d89a], pt: 'smoke', rock: true },
    aurora:     { m: 0x6a5ac8, l: 0xffffff, em: 0x3a3a98, g: 0x7dffd0, p: [0x7dffd0, 0xc88aff, 0x7da8ff, 0xff8ad8], pt: 'glow', ice: true }
  };
  function fusionMats(key) {
    const v = VFX(), d = FA[key], M = {};
    let tx;
    if (d.magma) { M.main = v.lit(0xffffff, v.magmaTex(false), { roughness: 0.7, emissive: 0xffffff, emissiveMap: v.magmaTex(true), emissiveIntensity: 0.8 }); M.trim = v.lit(0x2a1a16, v.rockTex(0x4a342c), { roughness: 0.9 }); }
    else if (d.ice) { M.main = v.lit(d.m, v.tex('ice'), { roughness: 0.2, metalness: 0.1, emissive: d.em, emissiveIntensity: 0.55, transparent: key === 'kabutbeku', opacity: key === 'kabutbeku' ? 0.82 : 1 }); M.trim = v.lit(d.l, v.tex('ice'), { roughness: 0.3, emissive: d.em, emissiveIntensity: 0.4 }); }
    else if (d.rock) { M.main = v.lit(0xffffff, v.rockTex(d.m), { roughness: 1 }); M.trim = v.lit(0xffffff, v.rockTex(new T.Color(d.m).multiplyScalar(0.55).getHex()), { roughness: 1 }); }
    else { M.main = v.lit(0xffffff, v.plateTex(d.m, d.l), { roughness: d.metal ? 0.3 : 0.45, metalness: d.metal ? 0.8 : 0.35, emissive: d.em, emissiveIntensity: 0.55 }); M.trim = v.lit(0xffffff, v.plateTex(new T.Color(d.m).multiplyScalar(0.5).getHex(), d.l), { roughness: 0.55, metalness: 0.3 }); }
    M.glow = v.mat(d.g, 0.85, null, true);
    return M;
  }
  /* bagian khas tiap Fusion: bentuk berbeda, bukan sekadar ganti warna */
  function fusionParts(key, ctx) {
    const part = ctx.part, B = ctx.B, M = ctx.M, G = ctx.G, arm = ctx.arm, sides = ctx.sides, newPivot = ctx.newPivot, wings = ctx.wings;
    const helm = () => part(B.body, G.box, M.trim, 0, 2.02, -0.02, 0.56, 0.24, 0.56);
    const core = (s) => part(B.body, G.octa, M.glow, 0, 1.3, 0.27, 0.11 * (s || 1), 0.16 * (s || 1), 0.08);
    helm();
    switch (key) {
      case 'plasma':
        sides.forEach(s => { part(B.body, G.cone4, M.glow, s * 0.16, 2.4, 0, 0.06, 0.6, 0.06, 0, 0, -s * 0.5); part(arm(s), G.cone4, M.glow, s * 0.14, 0.32, 0, 0.07, 0.55, 0.07, 0, 0, -s * 0.4); part(arm(s), G.torus, M.glow, 0, -0.35, 0, 0.3, 0.3, 0.3, Math.PI / 2, 0, 0); });
        [-1, 1].forEach(s => { part(B.body, G.box, M.glow, s * 0.18, 1.5, 0.27, 0.05, 0.4, 0.04, 0, 0, s * 0.5); part(B.body, G.box, M.glow, s * 0.1, 1.1, 0.27, 0.05, 0.35, 0.04, 0, 0, -s * 0.5); });
        part(B.body, G.cone4, M.glow, 0, 1.4, -0.45, 0.08, 1.1, 0.08, -0.2, 0, 0); core(1.3); break;
      case 'uap':
        sides.forEach(s => { part(B.body, G.cyl, M.trim, s * 0.22, 1.4, -0.38, 0.1, 0.55, 0.1); part(B.body, G.cone8, M.glow, s * 0.22, 1.95, -0.38, 0.09, 0.2, 0.09); part(arm(s), G.sphere, M.main, s * 0.07, 0.05, 0, 0.3, 0.24, 0.3); part(arm(s), G.torus, M.glow, 0, -0.12, 0, 0.3, 0.3, 0.3, Math.PI / 2, 0, 0); });
        part(B.body, G.torus, M.glow, 0, 1.0, 0, 0.62, 0.62, 0.62, Math.PI / 2, 0, 0); core(); break;
      case 'uapbeku':
        [-2, -1, 0, 1, 2].forEach(i => part(B.body, G.octa, M.main, i * 0.12, 2.25 + (2 - Math.abs(i)) * 0.08, -0.04, 0.07, 0.36, 0.07, 0, 0, -i * 0.12));
        sides.forEach(s => { part(arm(s), G.octa, M.main, s * 0.12, 0.12, 0, 0.14, 0.4, 0.14, 0, 0, -s * 0.3); part(arm(s), G.cone6, M.glow, s * 0.2, -0.1, 0, 0.07, 0.3, 0.07, 0, 0, -s * 0.9); part(B.body, G.cone6, M.glow, s * 0.3, 1.5, -0.36, 0.08, 0.6, 0.08, -0.4, 0, -s * 0.5); });
        core(1.2); break;
      case 'magma':
        sides.forEach(s => { part(arm(s), G.dodeca, M.main, s * 0.12, 0.08, 0, 0.46, 0.38, 0.46); part(arm(s), G.dodeca, M.trim, 0, -0.62, 0, 0.32, 0.3, 0.32); part(arm(s), G.cone6, M.glow, s * 0.2, 0.4, 0, 0.1, 0.4, 0.1, 0, 0, -s * 0.5); });
        [-0.28, 0, 0.28].forEach(x => part(B.body, G.box, M.glow, x, 1.3, 0.27, 0.05, 0.5, 0.03, 0, 0, x * 1.5));
        part(B.body, G.dodeca, M.main, 0, 1.2, -0.38, 0.5, 0.5, 0.2); core(1.2); break;
      case 'bara':
        sides.forEach(s => { const wp = newPivot(B.body, s * 0.2, 1.5, -0.3); wp.rotation.y = s * 0.5; wings.push({ g: wp, s: s }); for (let i = 0; i < 4; i++) { const f = new T.Mesh(G.cone4, i % 2 ? M.glow : M.main); f.scale.set(0.07, 0.9 - i * 0.12, 0.2); f.position.set(s * (0.26 + i * 0.12), 0.2 - i * 0.14, 0); f.rotation.z = -s * (1.2 + i * 0.1); wp.add(f); } part(arm(s), G.cone6, M.glow, s * 0.16, 0.3, 0, 0.09, 0.5, 0.09, 0, 0, -s * 0.5); part(arm(s), G.sphere, M.trim, s * 0.07, 0.04, 0, 0.26, 0.2, 0.26); });
        [-0.15, 0, 0.15].forEach((x, i) => part(B.body, G.cone6, M.glow, x, 2.3 + (i === 1 ? 0.15 : 0), -0.04, 0.1, 0.5, 0.1, 0, 0, -x * 1.2)); core(); break;
      case 'kabutbeku':
        sides.forEach(s => { part(arm(s), G.sphere, M.main, s * 0.08, 0.06, 0, 0.34, 0.28, 0.34); part(B.body, G.sphere, M.main, s * 0.34, 1.75, 0, 0.2, 0.16, 0.2); part(arm(s), G.octa, M.glow, 0, -0.7, 0.02, 0.09, 0.26, 0.09, Math.PI, 0, 0); });
        part(B.body, G.torus, M.glow, 0, 1.0, 0, 0.7, 0.7, 0.7, Math.PI / 2, 0, 0); [-0.2, 0.2].forEach(x => part(B.body, G.octa, M.main, x, 1.5, -0.38, 0.1, 0.55, 0.1, -0.4, 0, -x)); core(); break;
      case 'badai':
        sides.forEach(s => { part(arm(s), G.sphere, M.main, s * 0.1, 0.06, 0, 0.34, 0.28, 0.34); part(arm(s), G.box, M.glow, s * 0.14, -0.2, 0.02, 0.04, 0.4, 0.04, 0, 0, s * 0.4); part(B.body, G.cone4, M.glow, s * 0.3, 2.2, 0, 0.06, 0.45, 0.06, 0, 0, -s * 0.7); });
        [-1, 1].forEach(s => { part(B.body, G.box, M.glow, s * 0.2, 1.55, 0.27, 0.05, 0.4, 0.04, 0, 0, s * 0.5); part(B.body, G.box, M.glow, s * 0.12, 1.15, 0.27, 0.05, 0.35, 0.04, 0, 0, -s * 0.5); part(B.body, G.cone4, M.main, s * 0.3, 1.4, -0.36, 0.07, 0.7, 0.28, -0.5, 0, s * 0.45); }); core(1.2); break;
      case 'lumpur':
        sides.forEach(s => { part(arm(s), G.dodeca, M.main, s * 0.1, 0.05, 0, 0.42, 0.34, 0.42); part(arm(s), G.sphere, M.trim, 0, -0.62, 0, 0.34, 0.28, 0.34); part(B.body, G.sphere, M.trim, s * 0.28, 1.0, 0.1, 0.18, 0.14, 0.18); });
        [-0.25, 0.25].forEach((x, i) => part(B.body, G.dodeca, M.main, x, 1.2 + i * 0.25, -0.38, 0.26, 0.28, 0.22)); part(B.body, G.sphere, M.trim, 0, 2.15, 0, 0.3, 0.2, 0.3); core(0.8); break;
      case 'topan':
        sides.forEach(s => { part(arm(s), G.torus, M.glow, s * 0.05, 0.02, 0, 0.42, 0.42, 0.42, Math.PI / 2, 0, 0); part(arm(s), G.sphere, M.main, s * 0.07, 0.06, 0, 0.26, 0.2, 0.26); part(B.body, G.cone4, M.main, s * 0.3, 2.1, 0, 0.05, 0.4, 0.2, 0, 0, -s * 1.1); });
        part(B.body, G.torus, M.glow, 0, 1.3, 0, 0.78, 0.78, 0.78, Math.PI / 2, 0, 0); part(B.body, G.torus, M.glow, 0, 1.7, 0, 0.62, 0.62, 0.62, Math.PI / 2 + 0.2, 0, 0); core(); break;
      case 'kristal':
        [-2, -1, 0, 1, 2].forEach(i => part(B.body, G.octa, M.main, i * 0.12, 2.25 + (2 - Math.abs(i)) * 0.08, -0.04, 0.08, 0.34, 0.08, 0, 0, -i * 0.14));
        sides.forEach(s => { [0, 1, 2].forEach(i => part(arm(s), G.octa, M.main, s * (0.12 + i * 0.07), 0.2 - i * 0.12, 0, 0.1, 0.4 - i * 0.07, 0.1, 0, 0, -s * (0.3 + i * 0.35))); part(arm(s), G.octa, M.glow, 0, -0.6, 0.02, 0.12, 0.3, 0.12, Math.PI, 0, 0); });
        [-1, 1].forEach(s => [0, 1, 2].forEach(i => part(B.body, G.octa, M.main, s * (0.18 + i * 0.12), 1.65 - i * 0.22, -0.36, 0.09, 0.6 - i * 0.1, 0.09, -0.5, 0, -s * (0.4 + i * 0.25)))); core(1.3); break;
      case 'saljubadai':
        sides.forEach(s => { part(arm(s), G.sphere, M.main, s * 0.1, 0.07, 0, 0.38, 0.3, 0.38); part(B.body, G.cone4, M.trim, s * 0.2, 0.9, 0.2, 0.08, 0.45, 0.08, Math.PI, 0, 0); part(arm(s), G.octa, M.glow, s * 0.2, -0.1, 0.05, 0.07, 0.3, 0.07, 0, 0, -s * 1.0); });
        part(B.body, G.sphere, M.main, 0, 1.8, -0.1, 0.45, 0.25, 0.4); [-0.2, 0, 0.2].forEach(x => part(B.body, G.cone4, M.trim, x, 2.25, 0.2, 0.06, 0.35, 0.06, 0.3, 0, 0)); core(); break;
      case 'magnet':
        sides.forEach(s => { part(arm(s), G.torus, M.glow, 0, -0.1, 0, 0.36, 0.36, 0.36, Math.PI / 2, 0, 0); part(arm(s), G.box, M.trim, s * 0.1, 0.1, 0, 0.3, 0.2, 0.3); part(B.body, G.torus, M.glow, s * 0.28, 1.9, 0, 0.28, 0.28, 0.28, 0, Math.PI / 2, 0); });
        part(B.body, G.torus, M.glow, 0, 1.3, 0, 0.7, 0.7, 0.7, Math.PI / 2, 0, 0); [-1, 1].forEach(s => part(B.body, G.box, M.trim, s * 0.18, 2.3, -0.05, 0.1, 0.4, 0.1)); core(1.2); break;
      case 'stormspark':
        sides.forEach(s => { const wp = newPivot(B.body, s * 0.2, 1.5, -0.3); wp.rotation.y = s * 0.45; wings.push({ g: wp, s: s }); for (let i = 0; i < 3; i++) { const f = new T.Mesh(G.cone4, i % 2 ? M.glow : M.main); f.scale.set(0.06, 0.85 - i * 0.14, 0.18); f.position.set(s * (0.26 + i * 0.13), 0.15 - i * 0.12, 0); f.rotation.z = -s * (1.1 + i * 0.12); wp.add(f); } part(arm(s), G.cone4, M.glow, s * 0.14, 0.3, 0, 0.06, 0.5, 0.06, 0, 0, -s * 0.4); part(B.body, G.cone4, M.glow, s * 0.3, 2.2, -0.02, 0.06, 0.4, 0.06, 0, 0, -s * 0.6); });
        [-1, 1].forEach(s => { part(B.body, G.box, M.glow, s * 0.2, 1.5, 0.27, 0.05, 0.4, 0.04, 0, 0, s * 0.5); }); core(1.2); break;
      case 'debu':
        sides.forEach(s => { part(arm(s), G.dodeca, M.main, s * 0.1, 0.05, 0, 0.4, 0.3, 0.4); part(arm(s), G.cone6, M.trim, 0, -0.65, 0.02, 0.2, 0.3, 0.2, Math.PI, 0, 0); });
        part(B.body, G.cone8, M.trim, 0, 1.15, -0.4, 0.5, 1.1, 0.14, 0.15, 0, 0); part(B.body, G.cone8, M.main, 0, 1.55, -0.35, 0.4, 0.8, 0.12, 0.05, 0, 0); part(B.body, G.box, M.trim, 0, 1.85, 0.05, 0.9, 0.12, 0.6); core(0.8); break;
      case 'aurora':
        [-2, -1, 0, 1, 2].forEach(i => part(B.body, G.octa, M.main, i * 0.12, 2.25 + (2 - Math.abs(i)) * 0.1, -0.04, 0.07, 0.4, 0.07, 0, 0, -i * 0.14));
        part(B.body, G.torus, M.glow, 0, 2.55, -0.05, 0.38, 0.38, 0.38, Math.PI / 2, 0, 0);
        sides.forEach(s => { part(arm(s), G.octa, M.main, s * 0.12, 0.15, 0, 0.14, 0.42, 0.14, 0, 0, -s * 0.4); part(arm(s), G.cone4, M.glow, s * 0.2, 0.0, 0, 0.05, 0.4, 0.05, 0, 0, -s * 1.0); part(B.body, G.octa, M.glow, s * 0.3, 1.6, -0.38, 0.08, 0.6, 0.08, -0.5, 0, -s * 0.5); });
        core(1.4); break;
      default: core();
    }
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
      const v = VFX(), G = v.G, B = this.bones(), theme = themeOf(id), fk = theme === 'fusion' && J.Fusion ? J.Fusion.keyOf(id) : null, M = fk ? fusionMats(fk) : materials(theme, color);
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
      } else if (fk) {
        fusionParts(fk, { part: part, B: B, M: M, G: G, arm: arm, sides: sides, newPivot: newPivot, wings: wings });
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

      return { id: id, theme: theme, fk: fk, pivots: pivots, mats: mats, wings: wings, aura: aura, state: 'in', t: 0, color: color };
    },

    destroy: function (a) {
      if (!a) return;
      const parents = new Set();
      a.pivots.forEach(pv => { if (pv.parent) pv.parent.remove(pv); pv.traverse(n => { /* geometri bersama tidak dibuang */ }); });
      if (a.aura) { if (a.aura.parent) a.aura.parent.remove(a.aura); }
      a.mats.forEach(m => { if (m && m.dispose) m.dispose(); });
      a.dead = true;
    },

    /* efek transformasi: energi Fusion berkumpul, cincin, suara */
    transformFx: function (id, color) {
      const v = VFX(), P = Player.pos, fk = J.Fusion && J.Fusion.keyOf(id); if (!v || !P) return;
      const f = fk && FA[fk], c0 = f ? f.p[0] : color, c1 = f ? f.p[f.p.length - 1] : color;
      v.ringWave(P.x, P.z, 0.4, 3.4, c0, 0.7, { opacity: 0.8 }); v.ringWave(P.x, P.z, 0.2, 2.2, c1, 0.5, { opacity: 0.7 });
      for (let i = 0; i < 18; i++) { const a = Math.random() * 6.28, r = 2.6 + Math.random(), hh = 0.2 + Math.random() * 2; v.emit({ x: P.x + Math.cos(a) * r, y: P.y + hh, z: P.z + Math.sin(a) * r, vx: -Math.cos(a) * 4.5, vz: -Math.sin(a) * 4.5, vy: 0.4, life: 0.6, s0: 0.35, s1: 0.05, c0: i % 2 ? c0 : c1, tex: f ? f.pt === 'smoke' ? 'glow' : f.pt : 'glow' }); }
      if (fk && J.Fusion) J.Fusion.snd(fk, 'cast', 0.9);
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
          if (q) { this.cur = this.build(q.id, q.color); this.cur.pivots.forEach(pv => pv.scale.setScalar(0.001)); this.transformFx(q.id, q.color); }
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
        else if (a.fk && FA[a.fk]) { const f = FA[a.fk]; v.emit({ x: ax, y: wp.y + h, z: az, vx: (Math.random() - 0.5), vy: a.fk === 'saljubadai' || a.fk === 'kristal' ? -0.3 : 0.7, life: 0.9, s0: 0.16, s1: 0.04, c0: f.p[(Math.random() * f.p.length) | 0], tex: f.pt, add: f.pt !== 'smoke' && f.pt !== 'drop', a0: 0.7 }); }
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
