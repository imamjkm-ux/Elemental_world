/* ==========================================================
   JKM: ELEMENTAL WORLD - V1.2.0  |  arena2.js
   Pulau Arena (terpisah dari dunia utama) + lawan AI ahli.
   - Arena fantasi: lantai simbol sihir, tribun, pilar, kristal, langit khusus
   - 4 tipe lawan: Elemental Beginner / Fighter / Expert / Champion
   - 4 tingkat kesulitan: Mudah / Normal / Sulit / Sangat Sulit
   - AI memakai 6 elemen dasar + Fusion yang "dibuka" (tiap tipe berbeda),
     pindah elemen/Fusion (memakai mana seperti pemain), skill & ultimate
     bertelegraph, dash menghindar, menjaga jarak saat HP rendah, menjauhi
     area ultimate pemain, menghukum pemain setelah ultimate, combo.
   - Adil: lawan punya mana, cooldown, waktu reaksi, hanya membaca posisi
     pemain yang terlihat (kecepatan terukur), semua serangan punya telegraph.
   - Menyimpan & memulihkan posisi/HP/mana/elemen pemain saat keluar.
   ========================================================== */
'use strict';
(function () {
  const J = window.JKM;
  if (!J || typeof THREE === 'undefined') return;
  const T = THREE, TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = J.util.clamp;
  const V = () => J.VFX;
  const A = {};
  J.Arena2 = A;
  let C = null;                          // {Monsters,Combat,Stats,Player,UI,Arena}
  const AX = 3700, AZ = -3200, R = 46, FLOOR = 14;   // V1.9: dipisah dari Goa Karang (2600,2600)
  A.AX = AX; A.AZ = AZ; A.R = R; A.FLOOR = FLOOR;
  A.bind = function (ctx) { C = ctx; };
  const inside = (x, z) => Math.hypot(x - AX, z - AZ) < R + 4;

  /* ---------- tinggi tanah: lantai arena di tengah, jurang di luar ---------- */
  let wrapped = false;
  function wrapHeight() {
    if (wrapped) return; wrapped = true;
    const G = J.Game, orig = G.heightAt;
    G.heightAt = function (x, z) {
      const d = Math.hypot(x - AX, z - AZ);
      if (d < R + 6) return d < R ? FLOOR : -3;
      return orig.call(G, x, z);
    };
    A._origH = orig;
  }

  /* =====================================================
     DUNIA ARENA
     ===================================================== */
  let world = null;
  function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); return t; }
  const ELCOL = { fire: '#ff6a2a', water: '#4fb8ff', earth: '#c49a5a', wind: '#b8ffe8', lightning: '#ffe85a', ice: '#bfeaff' };
  function buildWorld() {
    if (world) return world;
    const g = new T.Group(); g.position.set(AX, 0, AZ);
    const mat = (c, o) => new T.MeshLambertMaterial(Object.assign({ color: c, flatShading: true }, o || {}));
    const basic = (c, op, add) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op == null ? 1 : op, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending, side: T.DoubleSide });
    // lantai dengan lingkaran sihir
    const ft = canvasTex(512, 512, function (x, w, h) {
      x.fillStyle = '#22264a'; x.fillRect(0, 0, w, h); const cx = w / 2;
      const grd = x.createRadialGradient(cx, cx, 10, cx, cx, cx); grd.addColorStop(0, '#3a3f78'); grd.addColorStop(1, '#171a38'); x.fillStyle = grd; x.beginPath(); x.arc(cx, cx, cx, 0, TAU); x.fill();
      x.lineWidth = 4; [0.94, 0.78, 0.5, 0.2].forEach(function (r, i) { x.strokeStyle = i % 2 ? 'rgba(160,200,255,.8)' : 'rgba(255,220,150,.85)'; x.beginPath(); x.arc(cx, cx, r * cx, 0, TAU); x.stroke(); });
      const ks = Object.keys(ELCOL);
      ks.forEach(function (k, i) { const a = i / 6 * TAU - Math.PI / 2, px = cx + Math.cos(a) * cx * 0.64, py = cx + Math.sin(a) * cx * 0.64; x.fillStyle = ELCOL[k]; x.globalAlpha = 0.85; x.beginPath(); x.arc(px, py, 20, 0, TAU); x.fill(); x.globalAlpha = 1; x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(px, py, 28, 0, TAU); x.stroke(); });
      x.strokeStyle = 'rgba(255,230,170,.8)'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU - Math.PI / 2; x.lineTo(cx + Math.cos(a) * cx * 0.64, cx + Math.sin(a) * cx * 0.64); } x.closePath(); x.stroke();
      x.beginPath(); for (let i = 0; i < 6; i++) { const a = (i + 0.5) / 6 * TAU - Math.PI / 2; x.lineTo(cx + Math.cos(a) * cx * 0.5, cx + Math.sin(a) * cx * 0.5); } x.closePath(); x.stroke();
    });
    const floor = new T.Mesh(new T.CylinderGeometry(R, R + 1, 2, 48), [mat(0x2a2e58), new T.MeshLambertMaterial({ map: ft }), mat(0x1c1f40)]);
    floor.position.y = FLOOR - 1; g.add(floor);
    const rim = new T.Mesh(new T.TorusGeometry(R, 0.45, 6, 64).rotateX(Math.PI / 2), basic(0xffd98a, 0.95, true)); rim.position.y = FLOOR + 0.1; g.add(rim);
    // tribun bertingkat (3 cincin)
    for (let i = 0; i < 3; i++) {
      const r0 = R + 3 + i * 6, h = 3.2 + i * 3.4;
      const wall = new T.Mesh(new T.CylinderGeometry(r0 + 6, r0, h, 40, 1, true), mat(0x3a3f70 + i * 0x101010)); wall.position.y = FLOOR + h / 2 - 0.5; g.add(wall);
      const seat = new T.Mesh(new T.RingGeometry(r0, r0 + 6, 40).rotateX(-Math.PI / 2), mat(0x20244a)); seat.position.y = FLOOR + h - 0.45; g.add(seat);
      const glow = new T.Mesh(new T.TorusGeometry(r0 + 0.1, 0.18, 4, 64).rotateX(Math.PI / 2), basic([0x6fd0ff, 0xc88aff, 0xffd98a][i], 0.9, true)); glow.position.y = FLOOR + h - 0.2; g.add(glow);
      // penonton (kotak kecil) agar tribun terasa hidup
      for (let k = 0; k < 26; k++) { const a = k / 26 * TAU + i * 0.2, rr = r0 + 2 + (k % 3) * 1.4; const p = new T.Mesh(new T.BoxGeometry(0.7, 1.2, 0.6), mat([0xe8c07a, 0x7ab8e8, 0xe87a9a, 0x9ae87a][(k + i) % 4])); p.position.set(Math.cos(a) * rr, FLOOR + h + 0.1, Math.sin(a) * rr); p.rotation.y = -a + Math.PI / 2; g.add(p); }
    }
    // pilar + kristal elemen melayang
    const crystals = [];
    const ks = Object.keys(ELCOL);
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU, px = Math.cos(a) * (R - 2), pz = Math.sin(a) * (R - 2);
      const col = new T.Mesh(new T.CylinderGeometry(1.1, 1.5, 12, 8), mat(0x4a4f88)); col.position.set(px, FLOOR + 6, pz); g.add(col);
      const cap = new T.Mesh(new T.OctahedronGeometry(1.2), basic(parseInt(ELCOL[ks[i % 6]].slice(1), 16), 0.95, true)); cap.position.set(px, FLOOR + 13, pz); g.add(cap); crystals.push(cap);
      const halo = new T.Sprite(new T.SpriteMaterial({ map: J.VFX.tex('glow'), color: parseInt(ELCOL[ks[i % 6]].slice(1), 16), blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 })); halo.scale.setScalar(7); halo.position.copy(cap.position); g.add(halo);
    }
    // 6 kristal besar di tengah arena sebagai "menara elemen" kecil di tepi lantai
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU - Math.PI / 2, c = parseInt(ELCOL[ks[i]].slice(1), 16); const cr = new T.Mesh(new T.OctahedronGeometry(1.6), basic(c, 0.9, true)); cr.scale.y = 1.8; cr.position.set(Math.cos(a) * (R - 8), FLOOR + 3.2, Math.sin(a) * (R - 8)); g.add(cr); crystals.push(cr); }
    // titik muncul (dua panggung kecil)
    [[-1, 0x4fb8ff], [1, 0xff6a6a]].forEach(function (s) { const p = new T.Mesh(new T.CylinderGeometry(3.6, 3.8, 0.4, 20), basic(s[1], 0.55, true)); p.position.set(s[0] * 24, FLOOR + 0.2, 0); g.add(p); });
    // langit khusus: kubah bintang + pita aurora
    const skyTex = canvasTex(512, 256, function (x, w, h) {
      const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#05061a'); gr.addColorStop(0.55, '#241a58'); gr.addColorStop(1, '#a8559a'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.3 + Math.random() * 0.7) + ')'; x.fillRect(Math.random() * w, Math.random() * h * 0.7, 1.4, 1.4); }
    });
    const dome = new T.Mesh(new T.SphereGeometry(420, 24, 14), new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide, fog: false, depthWrite: false })); dome.position.y = 0; g.add(dome);
    const rib = [];
    for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.PlaneGeometry(260, 44, 12, 1), basic([0x6fffd0, 0xb08aff, 0x6fb8ff][i], 0.28, true)); m.position.set(0, 120 + i * 26, -160 - i * 40); m.rotation.y = i * 0.5; g.add(m); rib.push(m); }
    const moon = new T.Mesh(new T.SphereGeometry(26, 16, 12), new T.MeshBasicMaterial({ color: 0xfff1c8, fog: false })); moon.position.set(-160, 190, -300); g.add(moon);
    g.visible = false; J.Game.scene.add(g);
    world = { group: g, crystals: crystals, rib: rib, t: 0 };
    return world;
  }
  function animWorld(dt) {
    if (!world || !world.group.visible) return; world.t += dt;
    world.crystals.forEach(function (c, i) { c.rotation.y += dt * (0.8 + (i % 3) * 0.3); c.position.y += Math.sin(world.t * 1.5 + i) * dt * 0.4; });
    world.rib.forEach(function (m, i) { m.position.x = Math.sin(world.t * 0.07 + i) * 30; m.material.opacity = 0.2 + 0.12 * Math.sin(world.t * 0.6 + i * 2); });
  }

  /* =====================================================
     DATA AI: tipe lawan, kesulitan, elemen
     ===================================================== */
  const CORE2EL = { fireblaze: 'fire', tidalheart: 'water', terracore: 'earth', windcrest: 'wind', lightning: 'lightning', frostheart: 'ice' };
  const ELNAME = { fire: 'Api', water: 'Air', earth: 'Tanah', wind: 'Angin', lightning: 'Petir', ice: 'Es' };
  const ELHEX = { fire: 0xff6a2a, water: 0x4fb8ff, earth: 0xc49a5a, wind: 0xb8ffe8, lightning: 0xffe85a, ice: 0xbfeaff };
  const BEATS = { fire: 'ice', water: 'fire', earth: 'lightning', lightning: 'water', ice: 'wind', wind: 'earth' };   // kunci mengalahkan nilai
  const COUNTER = {}; Object.keys(BEATS).forEach(function (k) { COUNTER[BEATS[k]] = k; });
  A.ARCH = {
    beginner: { name: 'Elemental Beginner', hpK: 38, dmg: 0.6, pref: 9, speed: 3.2, chase: 3.8, els: ['fire', 'water', 'earth'], fus: [], switchCd: 0, dodge: 0, abilities: ['basic', 's1'], rare: 's2', ult: false, retreat: false, punish: false, combo: false, avoid: false, tint: 0x8fd6a8, style: 'robe' },
    fighter:  { name: 'Elemental Fighter', hpK: 62, dmg: 0.95, pref: 3.2, speed: 3.8, chase: 5.2, els: ['fire', 'earth', 'wind', 'ice'], fus: [], switchCd: 14, dodge: 0.5, abilities: ['basic', 's1', 's2'], ult: true, retreat: false, punish: true, combo: false, avoid: false, tint: 0xe8955a, style: 'armor' },
    expert:   { name: 'Elemental Expert', hpK: 90, dmg: 1.1, pref: 11, speed: 3.9, chase: 5.0, els: ['fire', 'water', 'earth', 'wind', 'lightning', 'ice'], fus: ['plasma', 'uap', 'kabutbeku', 'stormspark'], switchCd: 9, dodge: 0.8, abilities: ['basic', 's1', 's2'], ult: true, retreat: true, punish: true, combo: true, avoid: true, tint: 0x9a8aff, style: 'mage' },
    champion: { name: 'Elemental Champion', hpK: 125, dmg: 1.25, pref: 8, speed: 4.2, chase: 5.6, els: ['fire', 'water', 'earth', 'wind', 'lightning', 'ice'], fus: 'all', switchCd: 7, dodge: 1.0, abilities: ['basic', 's1', 's2'], ult: true, retreat: true, punish: true, combo: true, avoid: true, tint: 0xffd25a, style: 'champ' }
  };
  A.DIFF = {
    easy:    { name: 'Mudah', hp: 0.75, dmg: 0.7, react: 0.75, dodge: 0.25, lead: 0.0, gcd: 1.9, mana: 0.7 },
    normal:  { name: 'Normal', hp: 1.0, dmg: 1.0, react: 0.5, dodge: 0.55, lead: 0.25, gcd: 1.3, mana: 1.0 },
    hard:    { name: 'Sulit', hp: 1.3, dmg: 1.2, react: 0.34, dodge: 0.8, lead: 0.55, gcd: 0.95, mana: 1.2 },
    extreme: { name: 'Sangat Sulit', hp: 1.7, dmg: 1.45, react: 0.22, dodge: 0.95, lead: 0.8, gcd: 0.7, mana: 1.4 }
  };

  /* =====================================================
     MODEL PETARUNG (humanoid prosedural, tiap tipe berbeda)
     ===================================================== */
  function buildFighter(arch) {
    const g = new T.Group(), mats = [], accent = [];
    const mk = (c, em) => { const m = new T.MeshLambertMaterial({ color: c, flatShading: true }); if (em) { m.emissive = new T.Color(em); m.userData.be = em; } mats.push(m); return m; };
    const acc = () => { const m = new T.MeshLambertMaterial({ color: arch.tint, flatShading: true, emissive: new T.Color(arch.tint).multiplyScalar(0.35) }); m.userData.be = m.emissive.getHex(); mats.push(m); accent.push(m); return m; };
    const box = (w, h, d, m, x, y, z, par) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); (par || g).add(o); return o; };
    const skin = mk(0xe7bd94), dark = mk(0x2a3046), cloth = mk(arch.style === 'armor' ? 0x6a3a2a : arch.style === 'champ' ? 0xf4f0e0 : 0x30386a);
    const piv = (x, y, z) => { const p = new T.Group(); p.position.set(x, y, z); g.add(p); return p; };
    const legL = piv(-0.2, 0.8, 0), legR = piv(0.2, 0.8, 0), armL = piv(-0.5, 1.75, 0), armR = piv(0.5, 1.75, 0);
    box(0.26, 0.8, 0.3, dark, 0, -0.4, 0, legL); box(0.26, 0.8, 0.3, dark, 0, -0.4, 0, legR);
    box(0.22, 0.75, 0.24, arch.style === 'armor' ? acc() : cloth, 0, -0.36, 0, armL); box(0.22, 0.75, 0.24, arch.style === 'armor' ? acc() : cloth, 0, -0.36, 0, armR);
    box(0.2, 0.2, 0.2, skin, 0, -0.78, 0, armL); box(0.2, 0.2, 0.2, skin, 0, -0.78, 0, armR);
    box(0.7, 0.95, 0.4, cloth, 0, 1.3, 0);
    box(0.74, 0.16, 0.44, acc(), 0, 0.88, 0);
    const head = new T.Mesh(new T.BoxGeometry(0.44, 0.44, 0.44), skin); head.position.set(0, 2.05, 0); g.add(head);
    box(0.36, 0.08, 0.02, acc(), 0, 2.08, 0.23);
    if (arch.style === 'robe') { const rb = new T.Mesh(new T.ConeGeometry(0.62, 1.2, 8, 1, true), cloth); rb.position.y = 0.7; g.add(rb); const hat = new T.Mesh(new T.ConeGeometry(0.34, 0.6, 8), acc()); hat.position.y = 2.5; g.add(hat); }
    if (arch.style === 'armor') { box(0.4, 0.3, 0.5, acc(), -0.56, 1.9, 0); box(0.4, 0.3, 0.5, acc(), 0.56, 1.9, 0); box(0.5, 0.18, 0.5, acc(), 0, 2.36, 0); const sw = box(0.1, 1.5, 0.22, mk(0xcfd8e8, 0x223344), 0, -1.1, 0.2, armR); sw.rotation.x = 0.1; }
    if (arch.style === 'mage') { const rb = new T.Mesh(new T.ConeGeometry(0.7, 1.4, 8, 1, true), cloth); rb.position.y = 0.7; g.add(rb); const staff = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.4, 6), mk(0x6a4a2a)); staff.position.set(0.05, -0.6, 0.15); armR.add(staff); const orb = new T.Mesh(new T.IcosahedronGeometry(0.2, 0), acc()); orb.position.set(0.05, 0.62, 0.15); armR.add(orb); g.userData.orbs = []; for (let i = 0; i < 3; i++) { const o = new T.Mesh(new T.OctahedronGeometry(0.16), acc()); g.add(o); g.userData.orbs.push(o); } }
    if (arch.style === 'champ') {
      const cape = new T.Mesh(new T.PlaneGeometry(1.0, 1.7, 1, 3), new T.MeshLambertMaterial({ color: 0xb02a3a, side: T.DoubleSide })); cape.position.set(0, 1.25, -0.28); cape.rotation.x = 0.12; g.add(cape); g.userData.cape = cape; mats.push(cape.material);
      box(0.5, 0.35, 0.5, acc(), -0.6, 1.95, 0); box(0.5, 0.35, 0.5, acc(), 0.6, 1.95, 0);
      for (let i = 0; i < 5; i++) { const s = new T.Mesh(new T.ConeGeometry(0.07, 0.3, 4), acc()); s.position.set(-0.2 + i * 0.1, 2.42, 0); g.add(s); }
      const halo = new T.Mesh(new T.TorusGeometry(0.5, 0.04, 6, 20).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffe08a })); halo.position.y = 2.95; g.add(halo); g.userData.halo = halo;
      const sw = box(0.14, 1.7, 0.26, mk(0xfff0c0, 0x886622), 0, -1.2, 0.2, armR); sw.rotation.x = 0.1;
    }
    // cincin aura dan orb elemen
    const aura = new T.Mesh(new T.RingGeometry(0.9, 1.25, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: arch.tint, transparent: true, opacity: 0.8, side: T.DoubleSide, depthWrite: false })); aura.position.y = 0.06; g.add(aura);
    const gl = new T.Sprite(new T.SpriteMaterial({ map: J.VFX.tex('glow'), color: arch.tint, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 })); gl.scale.setScalar(4.2); gl.position.y = 1.3; g.add(gl);
    g.userData.aura = aura; g.userData.glow = gl; g.userData.accent = accent;
    return { group: g, mats: mats, parts: { legL: legL, legR: legR, armL: armL, armR: armR, head: head } };
  }
  function tintFighter(m, hex) {
    const u = m.group.userData; u.accent.forEach(function (a) { a.color.setHex(hex); a.emissive.setHex(new T.Color(hex).multiplyScalar(0.4).getHex()); a.userData.be = a.emissive.getHex(); });
    u.aura.material.color.setHex(hex); u.glow.material.color.setHex(hex);
  }

  /* =====================================================
     Proyektil lawan + zona ancaman pemain
     ===================================================== */
  const projs = [];
  const pZones = [];                      // zona ultimate pemain yang terlihat
  A.pUltAt = -99; A.pZones = pZones;
  function hurtP(m, f, extra) {
    const S = C.Stats; if (S.dead || S.iframe > 0) return false;
    if (m.blindT > 0 && Math.random() < 0.5) return false;
    S.hurt(Math.max(1, Math.round(S.maxHp * f * m.ai.dmgK)));
    if (extra && extra.slow) C.Player.applySlow(extra.slow.t, extra.slow.f);
    if (extra && extra.push) { const P = C.Player.pos, dx = P.x - extra.push.x, dz = P.z - extra.push.z, d = Math.hypot(dx, dz) || 1, nx = P.x + dx / d * extra.push.k, nz = P.z + dz / d * extra.push.k; if (J.Game.heightAt(nx, nz) > 0.6) { P.x = nx; P.z = nz; } }
    return true;
  }
  const geoS = new T.SphereGeometry(1, 8, 6);
  function shootP(m, dir, col, f, extra, speed, size) {
    const g = new T.Group(), core = new T.Mesh(geoS, new T.MeshBasicMaterial({ color: col })); core.scale.setScalar(size || 0.4); g.add(core);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: V().tex('glow'), color: col, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 })); sp.scale.setScalar((size || 0.4) * 5); g.add(sp);
    g.position.set(m.pos.x + dir.x * 0.9, m.pos.y + 1.5, m.pos.z + dir.z * 0.9); J.Game.scene.add(g);
    projs.push({ g: g, m: m, x: g.position.x, z: g.position.z, dx: dir.x, dz: dir.z, speed: speed || 17, life: 2.2, f: f, extra: extra, col: col });
  }
  function updateProjs(dt) {
    const P = C.Player.pos;
    for (let i = projs.length - 1; i >= 0; i--) {
      const p = projs[i]; p.x += p.dx * p.speed * dt; p.z += p.dz * p.speed * dt; p.life -= dt;
      p.g.position.set(p.x, J.Game.heightAt(p.x, p.z) + 1.5, p.z);
      let done = p.life <= 0 || !inside(p.x, p.z);
      if (!C.Stats.dead && Math.hypot(p.x - P.x, p.z - P.z) < 1.0) { hurtP(p.m, p.f, p.extra); V().burst(p.x, p.g.position.y, p.z, { n: 10, speed: 5, life: 0.4, s0: 0.4, s1: 0.05, c0: p.col, tex: 'spark' }); done = true; }
      if (done) { J.Game.scene.remove(p.g); p.g.children[0].material.dispose(); p.g.children[1].material.dispose(); projs.splice(i, 1); }
    }
  }
  /* dipanggil Combat.cast: zona ultimate pemain terlihat oleh AI */
  A.onPlayerCast = function (slot, el, sk, aim) {
    if (!C || !C.Arena.active) return;
    A.pCastAt = J.Game.time;
    if (slot === 'ult') {
      const P = C.Player.pos, rad = (sk.radius || 9) + 2.5, ctr = sk.at === 'self' ? { x: P.x, z: P.z } : (aim && aim.target ? { x: aim.target.pos.x, z: aim.target.pos.z } : { x: P.x + aim.dir.x * 7, z: P.z + aim.dir.z * 7 });
      pZones.push({ x: ctr.x, z: ctr.z, r: rad, from: J.Game.time, until: J.Game.time + (sk.delay || 0.8) + 5 });
      A.pUltAt = J.Game.time;
    }
  };

  /* =====================================================
     KEMAMPUAN AI (template per keluarga elemen)
     ===================================================== */
  const lineDir = (m, tx, tz) => { const dx = tx - m.pos.x, dz = tz - m.pos.z, d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d, d: d }; };
  const after = (t, fn) => J.Skills.after(t, fn);
  const inRectP = (ox, oz, dx, dz, len, w) => { const P = C.Player.pos, px = P.x - ox, pz = P.z - oz, al = px * dx + pz * dz, lat = Math.abs(-px * dz + pz * dx); return al > -0.5 && al < len && lat < w / 2 + 0.5; };
  const inCircP = (x, z, r) => Math.hypot(C.Player.pos.x - x, C.Player.pos.z - z) <= r + 0.5;
  const inConeP = (ox, oz, dx, dz, len, half) => { const P = C.Player.pos, px = P.x - ox, pz = P.z - oz, d = Math.hypot(px, pz); if (d > len) return false; if (d < 1.2) return true; return Math.acos(clamp((px * dx + pz * dz) / d, -1, 1)) <= half; };
  const EXTRA = { fire: { }, water: { slow: { t: 2, f: 0.65 } }, earth: { }, wind: { }, lightning: { slow: { t: 0.8, f: 0.55 } }, ice: { slow: { t: 2.5, f: 0.5 } } };
  const mergeEx = (a, b) => Object.assign({}, a || {}, b || {});
  function burstAt(x, z, col, big) { const y = J.Game.heightAt(x, z), v = V(); v.burst(x, y + 0.6, z, { n: big ? 26 : 14, speed: big ? 12 : 7, life: 0.7, s0: big ? 1.3 : 0.7, s1: 0.1, c0: col, tex: 'glow', g: -2 }); v.ringWave(x, z, 0.5, big ? 9 : 4, col, 0.6, { opacity: 0.85 }); }

  /* tiap kemampuan: {name, cd, mana, wind, range, tag, fire(m, tgt, ctx)} ; ctx.col warna, ctx.ex status */
  const KIT = {
    basic: function (m, ctx) {
      const el = ctx.el;
      if (m.ai.arch.style === 'armor' || (m.ai.arch.style === 'champ' && lineDir(m, C.Player.pos.x, C.Player.pos.z).d < 5)) {
        return { name: 'Tebasan ' + ELNAME[el], cd: 0.7, mana: 0, wind: 0.42, range: 3.8, tag: 'melee', go: function (m) { const d = lineDir(m, C.Player.pos.x, C.Player.pos.z); V().telegraph('cone', m.pos.x, m.pos.z, 3.8, Math.atan2(d.x, d.z) - 0, 0.42, { half: 0.7 }); return function () { if (inConeP(m.pos.x, m.pos.z, d.x, d.z, 3.8, 0.8)) hurtP(m, 0.06, mergeEx(ctx.ex, {})); burstAt(m.pos.x + d.x * 2, m.pos.z + d.z * 2, ctx.col, false); V().sfx('hit', 0.6); }; } };
      }
      return { name: 'Bidik ' + ELNAME[el], cd: 0.9, mana: 0, wind: 0.3, range: 24, tag: 'ranged', go: function (m, tgt) { const d = lineDir(m, tgt.x, tgt.z); return function () { shootP(m, d, ctx.col, 0.045, ctx.ex, 17, 0.4); V().sfx('zap', 0.35); }; } };
    },
    s1: function (m, ctx) {      // tombak / garis (telegraph persegi)
      const el = ctx.el, len = 20, w = 3.2;
      return { name: ctx.names ? ctx.names[0] : 'Tombak ' + ELNAME[el], cd: 5, mana: 14, wind: 0.75, range: 22, tag: 'line', go: function (m, tgt) {
        const d = lineDir(m, tgt.x, tgt.z), ox = m.pos.x, oz = m.pos.z; V().telegraph('rect', ox, oz, len, Math.atan2(d.x, d.z), 0.75, { width: w });
        return function () {
          for (let i = 1; i <= 8; i++) { const k = i; after(i * 0.03, function () { burstAt(ox + d.x * k * 2.5, oz + d.z * k * 2.5, ctx.col, false); }); }
          if (el === 'lightning' || ctx.fusion) { const a = new T.Vector3(ox, m.pos.y + 1.5, oz), b = new T.Vector3(ox + d.x * len, m.pos.y + 1.5, oz + d.z * len); V().bolt(a, b, { color: ctx.col }); }
          V().sfx(el === 'lightning' ? 'thunder' : 'whoosh', 0.7); V().shake(0.1, 0.2);
          if (inRectP(ox, oz, d.x, d.z, len, w)) hurtP(m, 0.11, ctx.ex);
        }; } };
    },
    s2: function (m, ctx) {      // kontrol / mobilitas
      const el = ctx.el, nm = ctx.names ? ctx.names[1] : null;
      if (el === 'fire' || el === 'earth') return { name: nm || (el === 'fire' ? 'Tebasan Terjang' : 'Hantam Bumi'), cd: 7, mana: 16, wind: 0.5, range: 15, tag: 'dive', go: function (m, tgt) {
        const d = lineDir(m, tgt.x, tgt.z), dist = Math.min(d.d, 11); V().telegraph('circle', m.pos.x + d.x * dist, m.pos.z + d.z * dist, 4.2, 0, 0.5);
        return function () { const nx = m.pos.x + d.x * dist, nz = m.pos.z + d.z * dist; dashTo(m, nx, nz, 0.18); after(0.2, function () { burstAt(m.pos.x, m.pos.z, ctx.col, true); V().sfx('boom', 0.7); V().shake(0.3, 0.3); if (inCircP(m.pos.x, m.pos.z, 4.2)) hurtP(m, 0.1, mergeEx(ctx.ex, { push: { x: m.pos.x, z: m.pos.z, k: 2.5 } })); }); }; } };
      if (el === 'water' || el === 'ice') return { name: nm || (el === 'water' ? 'Gelombang Pasang' : 'Nova Beku'), cd: 8, mana: 16, wind: 0.65, range: 9, tag: 'nova', go: function (m) {
        const R0 = 8; V().telegraph('circle', m.pos.x, m.pos.z, R0, 0, 0.65);
        return function () { V().ringWave(m.pos.x, m.pos.z, 0.5, R0, ctx.col, 0.7, { opacity: 0.9 }); burstAt(m.pos.x, m.pos.z, ctx.col, true); V().sfx('splash', 0.7); if (inCircP(m.pos.x, m.pos.z, R0)) hurtP(m, 0.085, mergeEx(ctx.ex, { slow: { t: 2.8, f: 0.5 } })); shieldUp(m, 2.2, ctx.col); }; } };
      if (el === 'wind') return { name: nm || 'Embusan Angin', cd: 6, mana: 14, wind: 0.4, range: 12, tag: 'evade', go: function (m, tgt) {
        const d = lineDir(m, tgt.x, tgt.z); V().telegraph('cone', m.pos.x, m.pos.z, 8, Math.atan2(d.x, d.z), 0.4, { half: 0.6 });
        return function () { burstAt(m.pos.x + d.x * 3, m.pos.z + d.z * 3, ctx.col, false); if (inConeP(m.pos.x, m.pos.z, d.x, d.z, 8, 0.7)) hurtP(m, 0.06, mergeEx(ctx.ex, { push: { x: m.pos.x, z: m.pos.z, k: 6 } })); dashTo(m, m.pos.x - d.x * 7, m.pos.z - d.z * 7, 0.2); V().sfx('whoosh', 0.7); }; } };
      return { name: nm || 'Kedip Petir', cd: 7, mana: 16, wind: 0.35, range: 20, tag: 'blink', go: function (m, tgt) {         // lightning: berpindah ke samping pemain lalu menyambar
        const d = lineDir(m, tgt.x, tgt.z), sx = tgt.x + d.z * 5, sz = tgt.z - d.x * 5; V().telegraph('circle', sx, sz, 1.4, 0, 0.35);
        return function () { burstAt(m.pos.x, m.pos.z, ctx.col, false); const nx = clamp(sx, AX - R + 3, AX + R - 3), nz = clamp(sz, AZ - R + 3, AZ + R - 3); if (Math.hypot(nx - AX, nz - AZ) < R - 3) { m.pos.x = nx; m.pos.z = nz; } burstAt(m.pos.x, m.pos.z, ctx.col, false); V().sfx('zap', 0.8); const P = C.Player.pos; V().bolt(new T.Vector3(m.pos.x, m.pos.y + 1.6, m.pos.z), new T.Vector3(P.x, P.y + 1, P.z), { color: ctx.col }); if (Math.hypot(P.x - m.pos.x, P.z - m.pos.z) < 8) hurtP(m, 0.07, ctx.ex); }; } };
    },
    ult: function (m, ctx) {     // ledakan area bertelegraph panjang, bisa dihindari
      const el = ctx.el, big = !!ctx.fusion, R0 = big ? 12 : 9.5;
      return { name: ctx.names ? ctx.names[2] : 'Ultimate ' + ELNAME[el], cd: big ? 30 : 26, mana: big ? 50 : 40, wind: 1.5, range: 26, tag: 'ult', go: function (m, tgt, brain) {
        const lead = brain.diff.lead, P = C.Player.pos, vx = brain.pvx * 0.9 * lead, vz = brain.pvz * 0.9 * lead;
        const cx = clamp(tgt.x + vx, AX - R + 4, AX + R - 4), cz = clamp(tgt.z + vz, AZ - R + 4, AZ + R - 4);
        V().telegraph('circle', cx, cz, R0, 0, 1.5); V().sfx('charge', 0.8); castGlow(m, ctx.col, 1.5);
        return function () {
          const y = J.Game.heightAt(cx, cz), v = V(); v.flash('#' + ctx.col.toString(16).padStart(6, '0'), 0.14, 0.3); v.shake(0.5, 0.6); v.sfx('boom', 0.9);
          v.burst(cx, y + 1, cz, { n: 34, speed: 14, life: 0.9, s0: 1.6, s1: 0.1, c0: ctx.col, c1: ctx.col2 || ctx.col, tex: 'glow', g: -3 }); v.ringWave(cx, cz, 0.5, R0 + 1, ctx.col, 0.8, { opacity: 0.95 }); v.ringWave(cx, cz, 0.3, R0 * 0.6, 0xffffff, 0.6, { opacity: 0.6 });
          for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; after(i * 0.05, function () { v.bolt(new T.Vector3(cx, y + 14, cz), new T.Vector3(cx + Math.cos(a) * R0 * 0.7, y, cz + Math.sin(a) * R0 * 0.7), { color: ctx.col }); }); }
          if (inCircP(cx, cz, R0)) hurtP(m, 0.22, mergeEx(ctx.ex, { slow: { t: 2, f: 0.6 } }));
          if (big) { let n = 0; J.Skills.job(function (dt) { n += dt; if (Math.floor(n / 0.5) !== Math.floor((n - dt) / 0.5) && inCircP(cx, cz, R0 * 0.8)) hurtP(m, 0.03, { slow: { t: 0.6, f: 0.7 } }); if (Math.random() < dt * 25) v.emit({ x: cx + rand(-R0, R0) * 0.7, y: y + 0.4, z: cz + rand(-R0, R0) * 0.7, vy: 3, life: 0.6, s0: 0.5, s1: 0.05, c0: ctx.col, tex: 'glow', add: true }); return n >= 3; }); }
        }; } };
    }
  };
  function castGlow(m, col, t) { const gl = m.group.userData.glow; if (gl) { gl.material.opacity = 1; m.ai.glowT = t; } }
  function shieldUp(m, t, col) { m.aiShield = t; V().ringWave(m.pos.x, m.pos.z, 0.5, 2.5, col, 0.5, { opacity: 0.7 }); }
  function dashTo(m, tx, tz, dur) {
    // perpindahan cepat (dash) pada petarung, tetap di dalam arena
    const sx = m.pos.x, sz = m.pos.z; tx = clamp(tx, AX - R + 3, AX + R - 3); tz = clamp(tz, AZ - R + 3, AZ + R - 3);
    if (Math.hypot(tx - AX, tz - AZ) > R - 3) { const a = Math.atan2(tz - AZ, tx - AX); tx = AX + Math.cos(a) * (R - 3); tz = AZ + Math.sin(a) * (R - 3); }
    let t = 0; V().burst(sx, m.pos.y + 1, sz, { n: 10, speed: 5, life: 0.4, s0: 0.5, s1: 0.05, c0: 0xffffff, tex: 'glow' });
    m.dashing = true;
    J.Skills.job(function (dt) { t += dt; const k = Math.min(1, t / dur); m.pos.x = sx + (tx - sx) * k; m.pos.z = sz + (tz - sz) * k; if (Math.random() < 0.7) V().emit({ x: m.pos.x, y: m.pos.y + 1, z: m.pos.z, life: 0.3, s0: 0.6, s1: 0.05, c0: m.ai.colNow || 0xffffff, tex: 'glow', add: true }); if (k >= 1) { m.dashing = false; return true; } return false; });
  }

  /* =====================================================
     OTAK AI
     ===================================================== */
  function fusionInfo(key) {
    const F = J.Fusion, d = F.DATA[key], pr = F.pairOf(key) || [];
    return { key: key, name: d.name, col: d.color, col2: d.a, sk: d.sk, els: pr.map(function (c) { return CORE2EL[c] || c; }) };
  }
  function kitFor(m, id) {          // id: 'fire' | 'fusion:plasma'
    const ai = m.ai;
    if (id.indexOf('fusion:') === 0) {
      const f = fusionInfo(id.slice(7)), a = f.els[0] || 'fire', b = f.els[1] || a;
      const ex = mergeEx(EXTRA[a], EXTRA[b]); const names = [f.sk[0][0], f.sk[1][0], f.sk[2][0]];
      return { id: id, col: f.col, col2: f.col2, label: f.name, els: [a, b], ctx1: { el: a, col: f.col, col2: f.col2, ex: ex, fusion: true, names: names }, ctx2: { el: b, col: f.col, col2: f.col2, ex: ex, fusion: true, names: names }, ctx: { el: a, col: f.col, col2: f.col2, ex: ex, fusion: true, names: names }, fusion: true };
    }
    const ctx = { el: id, col: ELHEX[id], ex: EXTRA[id] };
    return { id: id, col: ELHEX[id], label: ELNAME[id], els: [id], ctx: ctx, ctx1: ctx, ctx2: ctx, fusion: false };
  }
  function makeAbilities(m, kit) {
    const b = KIT.basic(m, kit.ctx1), s1 = KIT.s1(m, kit.ctx1), s2 = KIT.s2(m, kit.ctx2), ul = KIT.ult(m, Object.assign({}, kit.ctx, { el: kit.fusion ? kit.els[(Math.random() * 2) | 0] : kit.ctx.el }));
    return { basic: b, s1: s1, s2: s2, ult: ul };
  }
  function setForm(m, id, fromSwitch) {
    const ai = m.ai, kit = kitFor(m, id); ai.kit = kit; ai.ab = makeAbilities(m, kit); ai.colNow = kit.col; ai.formId = id;
    tintFighter(m, kit.col);
    const nm = m.label && m.label.querySelector('.mname'); if (nm) nm.textContent = ai.arch.name + ' · ' + kit.label;
    const wk = m.label && m.label.querySelector('.mweak:not(.boss-tag)'); if (wk) wk.textContent = kit.fusion ? 'Fusion' : 'Elemen ' + ELNAME[id];
    m.def.element = kit.els[0];
    if (fromSwitch) { V().ringWave(m.pos.x, m.pos.z, 0.5, 5, kit.col, 0.6, { opacity: 0.9 }); V().burst(m.pos.x, m.pos.y + 1, m.pos.z, { n: 20, speed: 6, life: 0.7, s0: 0.7, s1: 0.05, c0: kit.col, tex: 'glow', g: 1 }); V().sfx('charge', 0.5); }
    A.updateHud(true);
  }
  function chooseForm(m) {
    const ai = m.ai, a = ai.arch, pe = C.Combat.element || 'fire', pk = String(pe).indexOf('fusion_') === 0 ? (CORE2EL[(/^fusion_([a-z]+)_/.exec(pe) || [])[1]] || 'fire') : pe;
    const want = COUNTER[pk] || a.els[0];
    const pool = a.els.slice();
    // Fusion hanya jika mana cukup (seperti pemain: mana turun ke 1)
    let fus = a.fus === 'all' ? J.Fusion.KEYS.slice() : a.fus.slice();
    const canFusion = fus.length && ai.mp >= Math.max(30, ai.maxMp * 0.35) && (ai.formId.indexOf('fusion:') !== 0);
    if (canFusion && Math.random() < 0.5) {
      const good = fus.filter(function (k) { return fusionInfo(k).els.indexOf(want) >= 0; }); const pick = (good.length ? good : fus)[(Math.random() * (good.length || fus.length)) | 0];
      ai.mp = 1; setForm(m, 'fusion:' + pick, true); V().sfx('manadrain', 0.7); return;
    }
    const id = pool.indexOf(want) >= 0 ? want : pool[(Math.random() * pool.length) | 0];
    if (id !== ai.formId) setForm(m, id, true);
  }

  A.makeFighter = function (archKey, diffKey) {
    const arch = A.ARCH[archKey] || A.ARCH.fighter, diff = A.DIFF[diffKey] || A.DIFF.normal, S = C.Stats;
    const hp = Math.round(S.atk * arch.hpK * diff.hp);
    const def = { id: 'arena_' + archKey, name: arch.name, build: function () { return buildFighter(arch); }, hp: hp, dmg: 1, speed: arch.speed, chaseSpeed: arch.chase, detect: 200, range: 3, atkCd: 99, windup: 9, leash: 500, patrol: 0, radius: 0.7, hover: 0, labelY: 2.9, respawn: 99999, exp: 0, gold: [0, 0], loot: [], arenaAI: true, weak: 'none', resist: 'none', element: arch.els[0] };
    const x = AX + 24, z = AZ;
    const m = C.Monsters.spawn(def, x, z); m.arenaEnemy = true; m.heading = -Math.PI / 2; m.home = { x: x, z: z };
    const dm = diff.dmg * arch.dmg;
    m.ai = { arch: arch, archKey: archKey, diff: diff, dmgK: dm, mp: 100, maxMp: 100, regen: 5 * diff.mana, cds: { basic: 0, s1: 0, s2: 0, ult: 0 }, gcd: 1.5, dodgeCd: 0, switchT: arch.switchCd ? rand(4, arch.switchCd) : 1e9, busy: 0, castId: 0, strafe: Math.random() < 0.5 ? 1 : -1, strafeT: rand(1, 2.5), seen: 0, pvx: 0, pvz: 0, lastP: null, queue: [], stunNext: 0, glowT: 0, formId: '', mode: 'approach', modeT: 0, retreating: false, punishT: 0, tAlive: 0 };
    setForm(m, arch.els[(Math.random() * arch.els.length) | 0], false);
    m.aiShield = 0;
    const pk = (A.forcePattern) || ['aggressive', 'defensive', 'tactical', 'combo'][(Math.random() * 4) | 0];
    A.setPattern(m, pk);
    return m;
  };


  /* ===== V1.9 POLA AI: Aggressive / Defensive / Tactical / Combo ===== */
  A.PATTERNS = {
    aggressive: { name: 'Aggressive', pref: -4, dodge: 0.85, dashIn: 13, dashOut: 0, ultP: 0.45, ultMp: 70, offGuard: true, combo: false, retreat: false },
    defensive:  { name: 'Defensive',  pref: +4, dodge: 1.3,  dashIn: 0,  dashOut: 5.5, ultP: 0.2, ultMp: 95, offGuard: false, combo: false, retreat: true },
    tactical:   { name: 'Tactical',   pref: 0,  dodge: 1.15, dashIn: 18, dashOut: 4,   ultP: 0.1, ultMp: 100, offGuard: true, combo: false, retreat: true },
    combo:      { name: 'Combo',      pref: -2, dodge: 1.0,  dashIn: 15, dashOut: 0,   ultP: 0.3, ultMp: 80, offGuard: true, combo: true, retreat: false }
  };
  A.setPattern = function (m, key) {
    const ai = m.ai, P = A.PATTERNS[key] || A.PATTERNS.tactical;
    ai.patKey = A.PATTERNS[key] ? key : 'tactical'; ai.pat = P; ai.dashCd = 0; ai.stuckT = 0; ai.lastPos = { x: m.pos.x, z: m.pos.z };
    const base = ai.arch0 || (ai.arch0 = ai.arch);
    ai.arch = Object.assign({}, base, { pref: Math.max(3, base.pref + P.pref), dodge: Math.min(0.95, base.dodge * P.dodge), combo: P.combo || base.combo, retreat: P.retreat || base.retreat, punish: base.punish || P.offGuard });
  };

  function canUse(m, key) { const ai = m.ai, ab = ai.ab[key]; return ab && ai.cds[key] <= 0 && ai.mp >= ab.mana; }
  function startCast(m, key, tgt) {
    const ai = m.ai, ab = ai.ab[key]; if (!ab) return false;
    const fire = ab.go(m, tgt, ai); const id = ++ai.castId;
    ai.busy = ab.wind + 0.12; ai.cds[key] = ab.cd * (key === 'ult' ? 1 : 1) * (ai.diff === A.DIFF.easy ? 1.3 : 1); ai.mp -= ab.mana; ai.gcd = ai.diff.gcd * (key === 'basic' ? 0.5 : 1) + rand(0, 0.25);
    ai.casting = key; V().sfx('whoosh', 0.2);
    after(ab.wind, function () { if (m.dead || ai.castId !== id || m.stunT > 0 || C.Stats.dead) { return; } try { fire(); } catch (e) { console.error('[Arena2 cast]', e); } });
    return true;
  }
  function inZone(x, z) { const t = J.Game.time; for (const q of pZones) if (t < q.until && Math.hypot(x - q.x, z - q.z) < q.r) return q; return null; }
  function zoneEscape(m, q) { const dx = m.pos.x - q.x, dz = m.pos.z - q.z, d = Math.hypot(dx, dz) || 1; return { x: dx / d, z: dz / d }; }
  function incomingProj(m) {
    const pr = C.Combat.projs; if (!pr) return null;
    for (const p of pr) { const px = m.pos.x - p.x, pz = m.pos.z - p.z, al = px * p.dx + pz * p.dz, lat = Math.abs(-px * p.dz + pz * p.dx); if (al > 0 && al < 11 && lat < 1.8) return p; }
    return null;
  }

  /* dipanggil oleh Monsters.update menggantikan AI monster biasa */
  A.think = function (m, dt) {
    const ai = m.ai, S = C.Stats, P = C.Player.pos;
    ai.tAlive += dt;
    for (const k in ai.cds) ai.cds[k] = Math.max(0, ai.cds[k] - dt);
    ai.gcd = Math.max(0, ai.gcd - dt); ai.dodgeCd = Math.max(0, ai.dodgeCd - dt); ai.switchT -= dt;
    ai.mp = Math.min(ai.maxMp, ai.mp + ai.regen * dt * (ai.formId.indexOf('fusion:') === 0 ? 1.4 : 1));
    if (m.aiShield > 0) m.aiShield -= dt;
    if (ai.glowT > 0) { ai.glowT -= dt; const gl = m.group.userData.glow; if (gl) gl.material.opacity = 0.5 + 0.5 * Math.min(1, ai.glowT); }
    if (C.Arena.countdown > 0 || C.Arena.finished || S.dead) { m.moving = false; return; }
    // kecepatan pemain diukur dari posisi terlihat (tanpa pengetahuan lebih)
    if (ai.lastP) { const k = Math.min(1, dt * 6); ai.pvx += ((P.x - ai.lastP.x) / Math.max(dt, 1e-3) - ai.pvx) * k; ai.pvz += ((P.z - ai.lastP.z) / Math.max(dt, 1e-3) - ai.pvz) * k; }
    ai.lastP = { x: P.x, z: P.z };
    const dx = P.x - m.pos.x, dz = P.z - m.pos.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d;
    C.Monsters.face(m, dx, dz, dt);
    const sl = Math.max(0.3, (m.status.slow ? m.status.slow.f : 1) * (m.fSlow || 1));
    const a = ai.arch, hpR = m.hp / m.maxHp;
    // zona ultimate lama dibersihkan
    for (let i = pZones.length - 1; i >= 0; i--) if (J.Game.time > pZones[i].until) pZones.splice(i, 1);
    if (m.dashing) return;
    // ---- sedang casting: boleh bergerak pelan, tidak mulai aksi baru ----
    if (ai.busy > 0) { ai.busy -= dt; if (ai.casting === 'basic' || ai.casting === 's1') { /* bergeser sedikit saat membidik */ C.Monsters.step(m, -nz * ai.strafe, nx * ai.strafe, a.speed * 0.4 * sl, dt); } return; }
    // ---- reaksi terhadap ancaman (setelah waktu reaksi) ----
    let threat = a.avoid ? inZone(m.pos.x, m.pos.z) : null, proj = a.dodge > 0 ? incomingProj(m) : null;
    if (threat || proj) ai.seen += dt; else ai.seen = Math.max(0, ai.seen - dt * 2);
    if (ai.seen > ai.diff.react) {
      if (threat) {                                              // keluar dari area ultimate pemain
        const e = zoneEscape(m, threat);
        if (ai.dodgeCd <= 0 && Math.random() < ai.diff.dodge) { ai.dodgeCd = 3.5; dashTo(m, m.pos.x + e.x * 14, m.pos.z + e.z * 14, 0.2); }
        else C.Monsters.step(m, e.x, e.z, a.chase * 1.1 * sl, dt);
        m.moving = true; return;
      }
      if (proj && ai.dodgeCd <= 0 && Math.random() < a.dodge * ai.diff.dodge) {
        ai.dodgeCd = 3.2 + rand(0, 1.5); ai.seen = 0; const side = Math.random() < 0.5 ? 1 : -1; dashTo(m, m.pos.x + (-proj.dz) * side * 7, m.pos.z + proj.dx * side * 7, 0.18); return;
      }
    }
    // ---- pindah elemen / Fusion ----
    if (a.switchCd && ai.switchT <= 0 && ai.gcd <= 0) { ai.switchT = a.switchCd * rand(0.8, 1.3); chooseForm(m); ai.gcd = 0.5; }
    // ---- mode gerak ----
    const sinceUlt = J.Game.time - A.pUltAt;
    const sinceCast = J.Game.time - (A.pCastAt || -99);
    const punish = a.punish && ((sinceUlt > 0.6 && sinceUlt < 3.5) || (ai.pat && ai.pat.offGuard && sinceCast > 0.35 && sinceCast < 1.0)) && !inZone(m.pos.x, m.pos.z);
    const low = hpR < 0.3 && a.retreat;
    let want = a.pref;
    if (low) want = 17; else if (punish) want = Math.min(a.pref, 5);
    if (a.style === 'champ' && !low && !punish) want = ai.mp > 60 ? 6 : 12;
    ai.strafeT -= dt; if (ai.strafeT <= 0) { ai.strafeT = rand(1.2, 2.8); ai.strafe = Math.random() < 0.5 ? -ai.strafe : ai.strafe; }
    let mx = 0, mz = 0, spd = a.speed;
    if (d > want + 2) { mx = nx; mz = nz; spd = a.chase; }
    else if (d < want - 2) { mx = -nx; mz = -nz; spd = a.speed * 1.1; }
    else { mx = -nz * ai.strafe; mz = nx * ai.strafe; spd = a.speed * 0.7; }
    // jangan menabrak tepi arena
    const ex = m.pos.x - AX, ez = m.pos.z - AZ, er = Math.hypot(ex, ez);
    if (er > R - 6) { mx -= ex / er * 1.5; mz -= ez / er * 1.5; }
    const ml = Math.hypot(mx, mz) || 1; C.Monsters.step(m, mx / ml, mz / ml, spd * sl, dt);
    // ---- aksi ----
    if (ai.gcd > 0 || m.stunT > 0) return;
    const pTgt = { x: P.x + ai.pvx * 0.25 * ai.diff.lead, z: P.z + ai.pvz * 0.25 * ai.diff.lead };
    const q = ai.queue.shift();
    if (q && canUse(m, q) && d < ai.ab[q].range) { startCast(m, q, pTgt); return; }
    const pStun = false, openness = (C.Stats.dead ? 0 : 1) + (punish ? 2 : 0);
    const opts = [];
    if (a.ult && canUse(m, 'ult') && d < ai.ab.ult.range && (punish || hpR < 0.6 || Math.random() < (ai.pat ? ai.pat.ultP : 0.35) || ai.mp > (ai.pat ? ai.pat.ultMp : 85))) opts.push(['ult', 5 + (punish ? 6 : 0)]);
    if (a.abilities.indexOf('s2') >= 0 && canUse(m, 's2') && d < ai.ab.s2.range && !low) opts.push(['s2', 3]);
    if (a.rare && canUse(m, 's2') && Math.random() < 0.15 && d < ai.ab.s2.range) opts.push(['s2', 1]);
    if (canUse(m, 's1') && d < ai.ab.s1.range) opts.push(['s1', 4]);
    if (canUse(m, 'basic') && d < ai.ab.basic.range) opts.push(['basic', 2.5]);
    if (!opts.length) return;
    let tot = 0; opts.forEach(function (o) { tot += o[1]; }); let r = Math.random() * tot, pick = opts[0][0]; for (const o of opts) { r -= o[1]; if (r <= 0) { pick = o[0]; break; } }
    // jeda "membaca" sebelum aksi pertama agar pemain tidak langsung dihajar
    if (ai.tAlive < ai.diff.react + 0.4) return;
    startCast(m, pick, pTgt);
    if (a.combo) { if (pick === 's2') ai.queue.push('s1', 'ult'); else if (pick === 's1') ai.queue.push('basic', 's2'); else if (pick === 'ult') ai.queue.push('basic'); }
  };


  /* lapisan navigasi/dash/anti-macet V1.9 di atas otak dasar */
  const think0 = A.think;
  A.think = function (m, dt) {
    const ai = m.ai, P = C.Player.pos;
    if (ai && ai.pat && !m.dashing && !C.Stats.dead && !C.Arena.finished && C.Arena.countdown <= 0 && !(m.stunT > 0)) {
      ai.dashCd = Math.max(0, ai.dashCd - dt);
      const dx = P.x - m.pos.x, dz = P.z - m.pos.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d, pt = ai.pat;
      // anti-macet: bergerak tapi tidak berpindah (tepi arena / terhimpit)
      const mv = Math.hypot(m.pos.x - ai.lastPos.x, m.pos.z - ai.lastPos.z);
      if (ai.busy <= 0 && d > 3.5) { if (mv < dt * 0.6) ai.stuckT += dt; else ai.stuckT = Math.max(0, ai.stuckT - dt * 2); } else ai.stuckT = 0;
      ai.lastPos.x = m.pos.x; ai.lastPos.z = m.pos.z;
      if (ai.stuckT > 0.8) { ai.stuckT = 0; ai.stuckN = (ai.stuckN | 0) + 1; ai.strafe = -ai.strafe; dashTo(m, AX + (m.pos.x - AX) * 0.55 - nz * ai.strafe * 6, AZ + (m.pos.z - AZ) * 0.55 + nx * ai.strafe * 6, 0.25); return; }
      if (ai.busy <= 0 && ai.dashCd <= 0 && ai.tAlive > ai.diff.react + 0.6) {
        if (pt.dashIn && d > pt.dashIn) { ai.dashCd = 4 + rand(0, 2); ai.nDashIn = (ai.nDashIn | 0) + 1; dashTo(m, m.pos.x + nx * 8, m.pos.z + nz * 8, 0.22); return; }
        if (pt.dashOut && d < pt.dashOut && Math.random() < 0.5 * ai.diff.dodge) { ai.dashCd = 4.5 + rand(0, 2); ai.nDashOut = (ai.nDashOut | 0) + 1; dashTo(m, m.pos.x - nx * 9 - nz * ai.strafe * 3, m.pos.z - nz * 9 + nx * ai.strafe * 3, 0.22); return; }
      }
    }
    return think0(m, dt);
  };

  A.animate = function (m, dt) {
    const p = m.parts, ai = m.ai, u = m.group.userData, s = Math.sin(m.phase), sl = (m.status.slow ? m.status.slow.f : 1);
    const cast = ai && ai.busy > 0;
    const sw = m.moving ? s * 0.6 : 0; p.legL.rotation.x = sw; p.legR.rotation.x = -sw;
    p.armL.rotation.x = cast ? -2.2 : -sw * 0.7; p.armR.rotation.x = cast ? -2.4 : (m.moving ? sw * 0.7 : 0.05 * s);
    m.group.children[0] && (u.aura.rotation.y += dt * 1.5);
    u.aura.material.opacity = 0.55 + 0.25 * Math.sin(m.phase * 1.2);
    if (u.orbs) u.orbs.forEach(function (o, i) { const a = Game_t() * 1.6 + i * TAU / 3; o.position.set(Math.cos(a) * 0.9, 1.9 + Math.sin(a * 2) * 0.2, Math.sin(a) * 0.9); o.rotation.y += dt * 3; });
    if (u.cape) { u.cape.rotation.x = 0.12 + (m.moving ? 0.35 : 0.05 * s); }
    if (u.halo) u.halo.rotation.y += dt * 2;
    // perisai
    if (m.aiShield > 0) { if (!m.shieldMesh) { const sm = new T.Mesh(new T.SphereGeometry(1.6, 12, 8), new T.MeshBasicMaterial({ color: ai.colNow, transparent: true, opacity: 0.3, depthWrite: false, blending: T.AdditiveBlending })); sm.position.y = 1.3; m.group.add(sm); m.shieldMesh = sm; } m.shieldMesh.material.color.setHex(ai.colNow); m.shieldMesh.visible = true; }
    else if (m.shieldMesh) m.shieldMesh.visible = false;
  };
  const Game_t = () => J.Game.time;

  /* =====================================================
     ALUR PERTANDINGAN + HUD
     ===================================================== */
  let hud = null, saved = null, state = { opp: 'fighter', diff: 'normal' };
  function el(tag, id, html, cls) { const e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
  function buildHud() {
    if (hud) return hud;
    const css = document.createElement('style');
    css.textContent = '#arenaHud{position:fixed;top:calc(env(safe-area-inset-top,0px) + 8px);left:50%;transform:translateX(-50%);z-index:30;display:none;gap:10px;align-items:center;width:min(440px,50vw);pointer-events:none}' +
      '#arenaHud.on{display:flex}.ah-side{flex:1;min-width:0}.ah-side b{display:block;font:700 11px/1.2 system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ah-side.e{text-align:right}.ah-side small{font:600 10px system-ui;color:#bfe3ff}' +
      '.ah-bar{height:9px;margin-top:3px;border-radius:5px;background:rgba(10,14,34,.6);border:1px solid rgba(160,200,255,.45);overflow:hidden}.ah-bar i{display:block;height:100%;width:100%;background:linear-gradient(90deg,#3ee08a,#b8ff6a);transition:width .25s}.ah-side.e .ah-bar i{background:linear-gradient(90deg,#ff5a6a,#ffb35a);float:right}.ah-bar.mp{height:5px}.ah-bar.mp i{background:linear-gradient(90deg,#4fb8ff,#9a8aff)}' +
      '#ahVS{font:900 15px system-ui;color:#ffd98a;text-shadow:0 0 8px #ff9a3a}' +
      '#arenaCount{position:fixed;inset:0;display:none;align-items:center;justify-content:center;z-index:40;font:900 clamp(64px,18vw,140px) system-ui;color:#fff;text-shadow:0 0 24px #8fd0ff,0 0 60px #6a8aff;pointer-events:none}#arenaCount.on{display:flex}' +
      '#arenaResult{position:fixed;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;z-index:45;background:rgba(6,8,24,.72);backdrop-filter:blur(4px);gap:10px;text-align:center;color:#fff;font-family:system-ui}#arenaResult.on{display:flex}#arenaResult h2{font:900 clamp(30px,8vw,56px) system-ui;margin:0;text-shadow:0 0 20px currentColor}#arenaResult p{margin:0 18px;max-width:420px;color:#cfe3ff}#arenaResult .row{display:flex;gap:10px;margin-top:8px}' +
      '#arenaResult button,#arenaExit{pointer-events:auto;font:700 13px system-ui;color:#fff;padding:12px 18px;border-radius:12px;border:1px solid rgba(170,210,255,.7);background:linear-gradient(135deg,rgba(30,50,110,.9),rgba(90,40,130,.9));touch-action:manipulation}' +
      '#arenaExit{position:fixed;top:calc(env(safe-area-inset-top,0px) + 8px);right:10px;z-index:31;padding:8px 12px;font-size:11px;display:none}#arenaExit.on{display:block}';
    document.head.appendChild(css);
    hud = el('div', 'arenaHud', '<div class="ah-side p"><b id="ahPN">Kamu</b><div class="ah-bar"><i id="ahPHp"></i></div><div class="ah-bar mp"><i id="ahPMp"></i></div></div><div id="ahVS">VS</div><div class="ah-side e"><b id="ahEN">Lawan</b><div class="ah-bar"><i id="ahEHp"></i></div><div class="ah-bar mp"><i id="ahEMp"></i></div><small id="ahEEl"></small></div>');
    document.body.appendChild(hud);
    document.body.appendChild(el('div', 'arenaCount'));
    const rs = el('div', 'arenaResult', '<h2 id="arRT"></h2><p id="arRP"></p><div class="row"><button id="arRetry" type="button">ULANGI</button><button id="arLeave" type="button">KELUAR ARENA</button></div>'); document.body.appendChild(rs);
    const ex = el('button', 'arenaExit', '⎋ KELUAR'); ex.type = 'button'; document.body.appendChild(ex);
    const leave = function () { leaveToWorld(); };
    ex.addEventListener('click', leave); document.getElementById('arLeave').addEventListener('click', leave);
    document.getElementById('arRetry').addEventListener('click', function () { A.start(state.opp, state.diff); });
    return hud;
  }
  function leaveToWorld() { if (window.JKM_showGame) window.JKM_showGame('open'); else C.Arena.clear(); }
  A.updateHud = function (force) {
    if (!hud || !C || !C.Arena.active) return;
    const S = C.Stats, m = A.enemy, $ = function (i) { return document.getElementById(i); };
    $('ahPHp').style.width = clamp(S.hp / S.maxHp * 100, 0, 100) + '%'; $('ahPMp').style.width = clamp(S.mp / S.maxMp * 100, 0, 100) + '%';
    if (m && m.ai) { $('ahEHp').style.width = clamp(m.hp / m.maxHp * 100, 0, 100) + '%'; $('ahEMp').style.width = clamp(m.ai.mp / m.ai.maxMp * 100, 0, 100) + '%'; if (force || A._nm !== m.ai.formId) { A._nm = m.ai.formId; $('ahEN').textContent = m.ai.arch.name; $('ahEEl').textContent = (m.ai.kit.fusion ? 'Fusion ' : 'Elemen ') + m.ai.kit.label + ' · ' + m.ai.diff.name; } }
    $('ahPN').textContent = S.profileName || 'Kamu';
  };

  function countdown(n, done) {
    const c = document.getElementById('arenaCount'); c.classList.add('on');
    const tick = function (i) { if (!C.Arena.active) { c.classList.remove('on'); return; } if (i === 0) { c.textContent = 'FIGHT!'; C.Arena.countdown = 0; V().sfx('boom', 0.5); setTimeout(function () { c.classList.remove('on'); }, 700); done && done(); return; } c.textContent = String(i); V().sfx('hit', 0.6); C.Arena.countdown = i; setTimeout(function () { tick(i - 1); }, 800); };
    tick(n);
  }
  A.start = function (archKey, diffKey) {
    if (!C) return false;
    state.opp = archKey || 'fighter'; state.diff = diffKey || 'normal';
    const Ar = C.Arena, S = C.Stats, Pl = C.Player;
    const wasActive = Ar.active; if (wasActive) Ar.clearFight();
    wrapHeight(); buildWorld(); buildHud();
    if (!wasActive) {
      saved = { x: Pl.pos.x, z: Pl.pos.z, heading: Pl.heading, hp: S.hp, mp: S.mp, dead: S.dead, element: C.Combat.element, bg: J.Game.scene.background && J.Game.scene.background.getHex(), fogC: J.Game.scene.fog && J.Game.scene.fog.color.getHex(), fogN: J.Game.scene.fog && J.Game.scene.fog.near, fogF: J.Game.scene.fog && J.Game.scene.fog.far, biome: J.World && J.World.currentBiome, cd: Object.assign({}, C.Combat.cd) };
      if (S.dead) { S.respawn(); saved.hp = S.maxHp; saved.mp = S.maxMp; saved.dead = false; saved.x = Pl.pos.x; saved.z = Pl.pos.z; }
      if (J.rpg.UI && J.rpg.UI.modal) J.rpg.UI.setModal(null);
    }
    Ar.active = true; Ar.finished = false; Ar.countdown = 4; Ar.elapsed = 0;
    world.group.visible = true;
    const sc = J.Game.scene; if (sc.background && sc.background.setHex) sc.background.setHex(0x120c34); if (sc.fog) { sc.fog.color.setHex(0x2a1e5a); sc.fog.near = 120; sc.fog.far = 520; }
    S.hp = S.maxHp; S.mp = S.maxMp; S.dead = false; S.iframe = 1; C.UI.showDeath && C.UI.showDeath(false);
    for (const k in C.Combat.cd) C.Combat.cd[k] = 0; if (J.Fusion && J.Fusion.clear) J.Fusion.clear();
    Pl.pos.set(AX - 24, FLOOR, AZ); Pl.vy = 0; Pl.grounded = true; Pl.heading = Math.PI / 2; Pl.model.position.copy(Pl.pos); Pl.model.rotation.y = Pl.heading;
    if (J.Game.camState) { J.Game.camState.yaw = Math.PI / 2 + Math.PI; }
    pZones.length = 0; A.pUltAt = -99; A.enemy = A.makeFighter(state.opp, state.diff); Ar.enemies.push(A.enemy);
    document.getElementById('arenaHud').classList.add('on'); document.getElementById('arenaExit').classList.add('on'); document.getElementById('arenaResult').classList.remove('on');
    A.updateHud(true);
    countdown(3);
    return true;
  };
  A.finish = function (win) {
    const Ar = C.Arena; if (Ar.finished) return; Ar.finished = true;
    const rs = document.getElementById('arenaResult'); document.getElementById('arRT').textContent = win ? 'KEMENANGAN!' : 'KEKALAHAN'; document.getElementById('arRT').style.color = win ? '#8fff9a' : '#ff7a7a';
    document.getElementById('arRP').textContent = (win ? 'Kamu mengalahkan ' : 'Kamu dikalahkan oleh ') + A.ARCH[state.opp].name + ' (' + A.DIFF[state.diff].name + ') dalam ' + Math.ceil(Ar.elapsed) + ' detik. Progres, inventori, dan posisi dunia tidak berubah.';
    setTimeout(function () { if (Ar.active) rs.classList.add('on'); }, 900);
    if (J.rpg.Audio) J.rpg.Audio.effect && J.rpg.Audio.sfx(win ? 'boom' : 'rumble', 0.7);
    C.UI.toast(win ? 'MENANG!' : 'KALAH', win ? 'good' : 'warn');
  };
  A.onPlayerDown = function () { A.finish(false); };
  A.update = function (dt) {
    animWorld(dt);
    const Ar = C && C.Arena; if (!Ar || !Ar.active) return;
    updateProjs(dt);
    if (!Ar.finished && Ar.countdown <= 0) Ar.elapsed += dt;
    A.updateHud();
    if (!Ar.finished && A.enemy && A.enemy.dead) A.finish(true);
    // pemain jatuh keluar arena (tidak mungkin normal, pengaman)
    const P = C.Player.pos; if (Math.hypot(P.x - AX, P.z - AZ) > R + 2) { const a = Math.atan2(P.z - AZ, P.x - AX); P.x = AX + Math.cos(a) * (R - 2); P.z = AZ + Math.sin(a) * (R - 2); }
  };
  /* bersihkan pertarungan (tanpa meninggalkan arena) */
  A.clearFight = function () {
    for (let i = projs.length - 1; i >= 0; i--) { J.Game.scene.remove(projs[i].g); projs.splice(i, 1); }
    pZones.length = 0; A.enemy = null;
  };
  /* keluar: pulihkan lokasi, HP, mana, elemen, langit */
  A.exit = function () {
    A.clearFight();
    ['arenaHud', 'arenaExit', 'arenaResult', 'arenaCount'].forEach(function (i) { const e = document.getElementById(i); if (e) e.classList.remove('on'); });
    if (world) world.group.visible = false;
    if (saved && C) {
      const Pl = C.Player, S = C.Stats, sc = J.Game.scene;
      Pl.pos.set(saved.x, J.Game.heightAt(saved.x, saved.z), saved.z); Pl.vy = 0; Pl.grounded = true; Pl.heading = saved.heading; Pl.model.position.copy(Pl.pos); Pl.model.rotation.y = Pl.heading;
      S.dead = false; S.hp = Math.max(1, Math.min(S.maxHp, saved.hp)); S.mp = Math.min(S.maxMp, saved.mp); S.iframe = 1.5;
      if (saved.bg != null && sc.background) sc.background.setHex(saved.bg); if (sc.fog && saved.fogC != null) { sc.fog.color.setHex(saved.fogC); sc.fog.near = saved.fogN; sc.fog.far = saved.fogF; }
      if (J.World && saved.biome) J.World.setBiome(saved.biome);
      if (saved.element && saved.element !== C.Combat.element) { try { C.Combat.setElement(saved.element, false); } catch (e) { } }
      for (const k in C.Combat.cd) C.Combat.cd[k] = 0;
      if (J.Fusion && J.Fusion.clear) J.Fusion.clear();
      if (J.Game.camState) { /* arah kamera dibiarkan */ }
    }
    saved = null;
  };
})();
