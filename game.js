/* ==========================================================
   JKM: ELEMENTAL WORLD  -  V0.8.0 MULTI-ISLAND WORLD + QUALITY
   Dunia pulau 3D, karakter sementara, kamera third-person,
   joystick virtual, jalan/lari, lompat, HUD.

   Arsitektur: setiap bagian game adalah "sistem" terpisah
   yang didaftarkan lewat Game.register(). Sistem baru
   (Elemental, Combat, Progress, Quest, dst.) nanti cukup
   ditambahkan di bagian "DAFTAR SISTEM" paling bawah tanpa
   mengubah sistem yang sudah ada.

   Sistem punya dua fungsi opsional:
     init(game)         dipanggil sekali saat game dibuat
     update(dt, game)   dipanggil tiap frame (dt dalam detik)
   ========================================================== */
'use strict';

(function () {

  function showError(msg) {
    var loading = document.getElementById('loading');
    if (loading) loading.style.display = 'none';
    var text = document.getElementById('errorText');
    if (text && msg) text.textContent = msg;
    document.getElementById('errorBox').style.display = 'flex';
  }

  if (typeof THREE === 'undefined') { showError(); return; }

  /* ========================================================
     CONFIG - semua angka penting ada di sini
     ======================================================== */
  const Config = {
    seed: 20260101,
    islandRadius: 250,
    meshSize: 1450,
    meshSegments: 270,
    walkableMin: 0.2,
    treeCount: 300,
    rockCount: 150,
    islands: [
      { id: 'home', name: 'Pulau Awal', x: 0, z: 0, radius: 250, minLevel: 1, biome: 'grass' },
      // V1.2.3: pulau tujuan diperluas (105 -> 165, Langit 90 -> 140). `spawn` = titik tiba pemain (offset dari pusat pulau),
      // sengaja di sisi berlawanan dari boss (boss kini ~190 m dari titik tiba). Zona aman = radius Config.safeRadius dari titik tiba.
      { id: 'forest', name: 'Pulau Hutan', x: -420, z: 0, radius: 165, minLevel: 1, biome: 'forest', spawn: { dx: 66, dz: -75 } },
      { id: 'reef', name: 'Pulau Karang', x: 0, z: 420, radius: 165, minLevel: 3, biome: 'reef', spawn: { dx: -66, dz: 73 } },
      { id: 'snow', name: 'Pulau Salju', x: 0, z: -420, radius: 165, minLevel: 5, biome: 'snow', spawn: { dx: 62, dz: -76 } },
      { id: 'volcano', name: 'Pulau Vulkanik', x: 420, z: 0, radius: 165, minLevel: 10, biome: 'volcano', spawn: { dx: -66, dz: -73 } },
      { id: 'sky', name: 'Pulau Langit', x: 420, z: -420, radius: 140, minLevel: 15, biome: 'sky', baseHeight: 55, spawn: { dx: 59, dz: 59 } }
    ],
    /* V1.5.0: fitur medan (gunung, kawah, pad pemukiman, satelit pulau langit, jembatan). Dipakai heightAt SEBELUM objek lain dibuat. */
    features: [
      { t: 'mound', id: 'home_mtn', x: 142, z: 0, r: 52, h: 26, col: 'rock' },
      { t: 'volcano', id: 'volcano', x: 435, z: -10, r: 112, h: 66, cr: 26, cd: 22 },
      { t: 'mound', id: 'ice_mtn', x: -112, z: -392, r: 46, h: 24, col: 'ice' },
      { t: 'mound', id: 'cave_hill', x: 62, z: 476, r: 24, h: 13, col: 'amethyst' },
      { t: 'flat', id: 'primitive', x: -345, z: 36, r: 34, h: 4.6, e: 14 },
      { t: 'flat', id: 'icekingdom', x: -40, z: -455, r: 94, h: 5.2, e: 16 },
      { t: 'flat', id: 'frozenlake', x: 72, z: -384, r: 24, h: 3.2, e: 8, col: 'ice' },
      { t: 'flat', id: 'volruins', x: 492, z: -86, r: 38, h: 5.4, e: 14 },
      { t: 'plat', id: 'sky_a', x: 250, z: -445, r: 18, h: 56, e: 5 },
      { t: 'plat', id: 'sky_b', x: 592, z: -380, r: 18, h: 60, e: 5 },
      { t: 'plat', id: 'sky_c', x: 360, z: -592, r: 20, h: 58, e: 5 },
      { t: 'plat', id: 'zeus', x: 420, z: -652, r: 56, h: 72, e: 5 },
      { t: 'strip', id: 'br_a', x1: 292, z1: -440, x2: 258, z2: -445, w: 5, h1: 53, h2: 56 },
      { t: 'strip', id: 'br_b', x1: 560, z1: -386, x2: 584, z2: -381, w: 5, h1: 52, h2: 60 },
      { t: 'strip', id: 'br_c', x1: 398, z1: -548, x2: 366, z2: -580, w: 5, h1: 52, h2: 58 },
      { t: 'plat', id: 'sky_d', x: 650, z: -472, r: 16, h: 62, e: 5 },
      { t: 'plat', id: 'sky_e', x: 215, z: -350, r: 16, h: 58, e: 5 },
      { t: 'strip', id: 'br_d', x1: 604, z1: -396, x2: 640, z2: -458, w: 5, h1: 60, h2: 62 },
      { t: 'strip', id: 'br_e', x1: 247, z1: -427, x2: 220, z2: -364, w: 5, h1: 56, h2: 58 },
      { t: 'strip', id: 'br_z', x1: 420, z1: -552, x2: 420, z2: -600, w: 8, h1: 52, h2: 72 }
    ],
    safeRadius: 48,            // zona aman di sekitar titik tiba: monster tidak memulai agro di sini
    cloudCount: 9,
    maxPixelRatio: 1.5,        // batas resolusi demi performa HP kelas menengah
    player: {
      radius: 0.45,
      walkSpeed: 3.4,
      runSpeed: 7.6,
      runThreshold: 0.8,       // dorongan joystick minimal untuk berlari
      jumpSpeed: 8,
      gravity: 24,
    },
    camera: {
      fov: 62,
      dist: 8.5,
      height: 1.6,
      minPitch: -0.95,         // negatif = kamera di bawah, pemain melihat ke atas (langit)
      maxPitch: 1.35,
      sens: 0.0055
    }
  };

  /* ========================================================
     UTIL
     ======================================================== */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (dt, k) => 1 - Math.exp(-k * dt);   // faktor lerp tidak tergantung FPS
  function lerpAngle(a, b, t) {
    const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    return a + d * t;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const rng = mulberry32(Config.seed);

  // Noise nilai sederhana untuk bentuk terrain
  function hash2(ix, iz) {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }
  function valueNoise(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const fx = x - ix, fz = z - iz;
    const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
    const a = hash2(ix, iz), b = hash2(ix + 1, iz);
    const c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
    return (a + (b - a) * sx) + ((c + (d - c) * sx) - (a + (b - a) * sx)) * sz;
  }
  function fbm(x, z) {
    let v = 0, amp = 0.5, f = 1;
    for (let i = 0; i < 4; i++) { v += valueNoise(x * f, z * f) * amp; f *= 2; amp *= 0.5; }
    return v / 0.9375;   // 0..1
  }

  /* ========================================================
     GAME - inti: scene, kamera, renderer, loop, daftar sistem
     ======================================================== */
  const Game = {
    scene: null,
    camera: null,
    renderer: null,
    time: 0,
    systems: [],
    colliders: [],                       // lingkaran penghalang {x, z, r}
    camState: { yaw: 0, pitch: 0.45 },   // dibaca Player agar gerak searah kamera
    heightAt: function () { return 0; }, // diisi oleh sistem World

    register: function (system) { this.systems.push(system); return this; },

    errorLog: {},                        // nama sistem -> jumlah error (untuk debugging/pengujian)
    reportError: function (system, err) {
      const key = (system && system.name) || (this.systems.indexOf(system) + '');
      const n = (this.errorLog[key] = (this.errorLog[key] || 0) + 1);
      if (n <= 3) console.error('[JKM] error di sistem ' + key + ':', err);   // jangan banjiri console
    },

    init: function () {
      const canvas = document.getElementById('game');
      this.renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Config.maxPixelRatio));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      // Output lebih bersih dan kontras, tetap dibatasi agar ramah HP.
      if (THREE.ACESFilmicToneMapping !== undefined) { this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 0.78; }
      if (THREE.sRGBEncoding !== undefined) this.renderer.outputEncoding = THREE.sRGBEncoding;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x83b8d8);
      this.scene.fog = new THREE.Fog(0x8fb8ce, 260, 1550);

      this.camera = new THREE.PerspectiveCamera(Config.camera.fov, window.innerWidth / window.innerHeight, 0.1, 9000);

      window.addEventListener('resize', () => this.resize());
      window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 250));

      for (const s of this.systems) if (s.init) s.init(this);
    },

    resize: function () {
      const w = window.innerWidth, h = window.innerHeight;
      this.renderer.setSize(w, h);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    },

    paused: false,
    get input() { return Input; },
    /* Jeda / lanjut. Saat dijeda tidak ada sistem yang diupdate (monster, NPC, cooldown, waktu); input dibersihkan. */
    setPaused: function (v) {
      v = !!v; if (v === this.paused) return;
      this.paused = v;
      Input.joy.x = 0; Input.joy.y = 0; Input.kb.x = 0; Input.kb.y = 0; Input.keys = {};
      Input.lookDX = 0; Input.lookDY = 0; Input.jump = false; Input.move.x = 0; Input.move.y = 0; Input.moveMag = 0;
    },

    start: function () {
      let last = performance.now();
      const loop = (now) => {
        requestAnimationFrame(loop);
        const dt = Math.min((now - last) / 1000, 0.05);   // batasi lonjakan saat lag
        last = now;
        if (this.paused) { this.renderer.render(this.scene, this.camera); return; }   // game dijeda (menu Pengaturan/Mode): dunia membeku
        this.time += dt;
        // Setiap sistem dijalankan terisolasi: error di satu sistem tidak lagi
        // menghentikan sistem lain (penyebab utama bug V0.8.0: error animasi boss
        // membuat Combat/UI/Labels berhenti total).
        for (const s of this.systems) {
          if (!s.update) continue;
          try { s.update(dt, this); }
          catch (err) { this.reportError(s, err); }
        }
        this.renderer.render(this.scene, this.camera);
      };
      requestAnimationFrame(loop);
    }
  };

  /* ========================================================
     SISTEM: INPUT - joystick virtual, geser kamera, tombol, keyboard
     ======================================================== */
  const Input = {
    move: { x: 0, y: 0 },    // x kanan(+), y maju(+), panjang maksimal 1
    moveMag: 0,
    lookDX: 0,
    lookDY: 0,
    jump: false,
    joy: { x: 0, y: 0 },
    kb: { x: 0, y: 0 },
    keys: {},

    init: function () {
      const $ = (id) => document.getElementById(id);
      const zone = $('joyZone'), base = $('joyBase'), knob = $('joyKnob');
      const canvas = $('game'), btnJump = $('btnJump');
      const self = this;
      const JOY_R = 56;

      /* --- Joystick melayang: muncul di titik sentuh --- */
      let joyId = null, cx = 0, cy = 0;

      function setKnob(e) {
        const js = window.JKM_JOYS || 1;   // skala joystick (Custom HUD); 1 = bawaan
        let dx = (e.clientX - cx) / js, dy = (e.clientY - cy) / js;
        const len = Math.hypot(dx, dy);
        if (len > JOY_R) { dx = dx / len * JOY_R; dy = dy / len * JOY_R; }
        knob.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
        self.joy.x = dx / JOY_R;
        self.joy.y = -dy / JOY_R;
      }
      function endJoy(e) {
        if (e.pointerId !== joyId) return;
        joyId = null;
        self.joy.x = 0; self.joy.y = 0;
        knob.style.transform = 'translate(-50%, -50%)';
        base.classList.remove('active');
        base.style.left = ''; base.style.top = ''; base.style.bottom = '';
      }
      zone.addEventListener('pointerdown', function (e) {
        if (joyId !== null) return;
        joyId = e.pointerId;
        zone.setPointerCapture(e.pointerId);
        cx = e.clientX; cy = e.clientY;
        base.style.left = cx + 'px';
        base.style.top = cy + 'px';
        base.style.bottom = 'auto';
        base.classList.add('active');
        setKnob(e);
        e.preventDefault();
      });
      zone.addEventListener('pointermove', function (e) { if (e.pointerId === joyId) setKnob(e); });
      zone.addEventListener('pointerup', endJoy);
      zone.addEventListener('pointercancel', endJoy);

      /* --- Geser di layar (kanan) untuk memutar kamera --- */
      let lookId = null, lx = 0, ly = 0;
      canvas.addEventListener('pointerdown', function (e) {
        if (lookId !== null) return;
        lookId = e.pointerId;
        canvas.setPointerCapture(e.pointerId);
        lx = e.clientX; ly = e.clientY;
      });
      canvas.addEventListener('pointermove', function (e) {
        if (e.pointerId !== lookId) return;
        self.lookDX += e.clientX - lx;
        self.lookDY += e.clientY - ly;
        lx = e.clientX; ly = e.clientY;
      });
      function endLook(e) { if (e.pointerId === lookId) lookId = null; }
      canvas.addEventListener('pointerup', endLook);
      canvas.addEventListener('pointercancel', endLook);

      /* --- Tombol lompat --- */
      btnJump.addEventListener('pointerdown', function (e) {
        self.jump = true;
        btnJump.classList.add('pressed');
        e.preventDefault();
      });
      const releaseJump = function () { btnJump.classList.remove('pressed'); };
      btnJump.addEventListener('pointerup', releaseJump);
      btnJump.addEventListener('pointercancel', releaseJump);
      btnJump.addEventListener('pointerleave', releaseJump);

      /* --- Keyboard (untuk tes di browser komputer) --- */
      window.addEventListener('keydown', function (e) {
        self.keys[e.code] = true;
        if (e.code === 'Space') { self.jump = true; e.preventDefault(); }
      });
      window.addEventListener('keyup', function (e) { self.keys[e.code] = false; });

      document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    },

    update: function () {
      const k = this.keys;
      this.kb.x = ((k.KeyD || k.ArrowRight) ? 1 : 0) - ((k.KeyA || k.ArrowLeft) ? 1 : 0);
      this.kb.y = ((k.KeyW || k.ArrowUp) ? 1 : 0) - ((k.KeyS || k.ArrowDown) ? 1 : 0);
      // Shift = dorong penuh (lari) saat memakai keyboard
      const kbScale = (k.ShiftLeft || k.ShiftRight) ? 1 : 0.6;

      let x = this.joy.x + this.kb.x * kbScale;
      let y = this.joy.y + this.kb.y * kbScale;
      const len = Math.hypot(x, y);
      if (len > 1) { x /= len; y /= len; }
      this.move.x = x; this.move.y = y;
      this.moveMag = Math.min(len, 1);
    }
  };

  /* ========================================================
     SISTEM: WORLD - langit, cahaya, terrain, air, pohon, batu, awan
     ======================================================== */
  const World = {
    water: null, sky: null, sun: null, clouds: [],

    setBiome: function (id) {
      const palette = {
        home: [0x9bc9e5, 0x83b8d8], forest: [0x8fc59a, 0x527d65],
        reef: [0x83d4d0, 0x397f91], snow: [0xb8d9eb, 0x668ca8],
        volcano: [0xe49a70, 0x694b4d], sky: [0x9bbce8, 0x426da5]
      };
      const c=palette[id]||palette.home;
      if(Game.scene&&Game.scene.background&&Game.scene.background.setHex)Game.scene.background.setHex(c[1]);
      if(Game.scene&&Game.scene.fog&&Game.scene.fog.color&&Game.scene.fog.color.setHex)Game.scene.fog.color.setHex(c[1]);
      if(this.sky&&this.sky.material&&this.sky.material.color&&this.sky.material.color.setHex)this.sky.material.color.setHex(c[0]);
      this.currentBiome=id;
    },

    nearestIsland: function (x, z) {
      let best = null, ratio = Infinity;
      for (const island of Config.islands) {
        const d = Math.hypot(x - island.x, z - island.z) / island.radius;
        if (d < ratio) { ratio = d; best = island; }
      }
      return { island: best, ratio: ratio };
    },

    /* titik tiba pemain di sebuah pulau (null untuk pulau tanpa `spawn`) */
    spawnPoint: function (island) {
      return island && island.spawn ? { x: island.x + island.spawn.dx, z: island.z + island.spawn.dz } : null;
    },
    /* true bila (x,z) berada di zona aman titik tiba mana pun */
    inSafeZone: function (x, z) {
      const R = Config.safeRadius;
      for (const isl of Config.islands) {
        if (!isl.spawn) continue;
        if (Math.hypot(x - (isl.x + isl.spawn.dx), z - (isl.z + isl.spawn.dz)) < R) return true;
      }
      return false;
    },

    /* V2.0.0: SUNGAI. Jalur kontrol Catmull-Rom (x,z,setengah lebar). Dipakai heightAt (alur sungai diukir ke terrain, air = bidang laut),
       Player (berenang) dan Water20 (efek aliran). Dihitung sekali dan di-cache. NB: heightAt dipanggil sebagai game.heightAt, jadi pakai World.* */
    riverCtl: [
      { id: 'home_river', bank: 9, pts: [[70, 88, 6.2], [52, 118, 4.2], [28, 142, 3.8], [48, 176, 4.6], [22, 212, 4.0], [34, 262, 5.2]] },
      { id: 'forest_river', bank: 9, pts: [[-455, -180, 4.4], [-490, -125, 3.6], [-525, -85, 5.0], [-535, -30, 3.4], [-520, 25, 4.8], [-535, 75, 3.6], [-505, 125, 4.4], [-470, 172, 5.2]] }
    ],
    _rv: null,
    rivers: function () {
      if (World._rv) return World._rv;
      const out = [];
      World.riverCtl.forEach(function (r) {
        const P = [r.pts[0]].concat(r.pts, [r.pts[r.pts.length - 1]]), s = [];
        for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < 8; k++) {
          const t = k / 8, t2 = t * t, t3 = t2 * t, o = [];
          for (let c = 0; c < 3; c++) o.push(0.5 * ((2 * P[i][c]) + (-P[i - 1][c] + P[i + 1][c]) * t + (2 * P[i - 1][c] - 5 * P[i][c] + 4 * P[i + 1][c] - P[i + 2][c]) * t2 + (-P[i - 1][c] + 3 * P[i][c] - 3 * P[i + 1][c] + P[i + 2][c]) * t3));
          s.push(o);
        }
        s.push(r.pts[r.pts.length - 1].slice());
        let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, mw = 0; s.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); mw = Math.max(mw, p[2]); });
        const pad = mw + r.bank + 2; out.push({ id: r.id, bank: r.bank, s: s, bb: [x0 - pad, x1 + pad, z0 - pad, z1 + pad] });
      });
      return (World._rv = out);
    },
    /* jarak ke garis tengah sungai terdekat: {d, hw, bank} atau null bila di luar zona (hw+bank) */
    riverInfo: function (x, z) {
      const R = World.rivers(); let best = null;
      for (let i = 0; i < R.length; i++) {
        const r = R[i]; if (x < r.bb[0] || x > r.bb[1] || z < r.bb[2] || z > r.bb[3]) continue;
        const s = r.s;
        for (let k = 0; k < s.length - 1; k++) {
          const a = s[k], b = s[k + 1], ax = b[0] - a[0], az = b[1] - a[1], L2 = ax * ax + az * az || 1;
          let u = ((x - a[0]) * ax + (z - a[1]) * az) / L2; u = u < 0 ? 0 : u > 1 ? 1 : u;
          const dx = x - a[0] - ax * u, dz = z - a[1] - az * u, dd = Math.sqrt(dx * dx + dz * dz), hw = a[2] + (b[2] - a[2]) * u + 0.35 * Math.sin((k + u) * 1.7);
          if (dd < hw + r.bank && (!best || dd - hw < best.d - best.hw)) best = { d: dd, hw: hw, bank: r.bank, id: r.id };
        }
      }
      return best;
    },

    currentBiome: 'home',

    heightAt: function (x, z) {
      const near = World.nearestIsland(x, z), d = near.ratio;
      let h;
      if (d > 1.02) h = -3;
      else {
        const f = Math.max(0, 1 - Math.pow(d, 2.4));
        const n = fbm(x * 0.018 + 50, z * 0.018 + 50);
        h = (near.island.baseHeight || 0) + f * (3 + n * 9) - 3 * (1 - f);
      }
      const F = Config.features;
      for (let i = 0; i < F.length; i++) {
        const q = F[i];
        if (q.t === 'strip') {
          const ax = q.x2 - q.x1, az = q.z2 - q.z1, L2 = ax * ax + az * az;
          let u = ((x - q.x1) * ax + (z - q.z1) * az) / L2; u = u < 0 ? 0 : u > 1 ? 1 : u;
          const dd = Math.hypot(x - q.x1 - ax * u, z - q.z1 - az * u), hw = q.w / 2;
          if (dd < hw + 1.2) { const hh = q.h1 + (q.h2 - q.h1) * u; const s = dd < hw ? 1 : 1 - (dd - hw) / 1.2; const v = -3 + (hh + 3) * s; if (v > h) h = v; }
          continue;
        }
        const dx = x - q.x, dz = z - q.z, r = q.r + (q.e || 0);
        if (dx > r || dx < -r || dz > r || dz < -r) continue;
        const dd = Math.sqrt(dx * dx + dz * dz); if (dd >= r) continue;
        if (q.t === 'mound') { if (dd < q.r) { const u = 1 - dd / q.r; h += q.h * u * u * (3 - 2 * u) * (0.9 + 0.1 * fbm(x * 0.05, z * 0.05)); } }
        else if (q.t === 'volcano') {
          // V1.7.0: gunung baru - punggungan & lembah radial, bibir kawah tak beraturan, lantai kawah datar (danau lava)
          if (dd < q.r) {
            const ang = Math.atan2(dz, dx), u = dd / q.r, n1 = fbm(x * 0.03 + 9, z * 0.03);
            const crE = q.cr * (1 + 0.14 * Math.sin(ang * 3 + 1) + 0.07 * Math.sin(ang * 7 + 2));
            const rim = q.h * Math.pow(Math.max(0, 1 - crE / q.r), 1.35);
            let v = q.h * Math.pow(1 - u, 1.35);
            v *= 1 + 0.17 * Math.sin(ang * 6 + n1 * 5) * Math.min(1, u * 2.2) + 0.1 * (n1 - 0.5);
            if (dd < crE) { const k = dd / crE, t = Math.max(0, (k - 0.42) / 0.58); v = rim - q.cd * (1 - t * t * (3 - 2 * t)); }
            h += v;
          }
        }
        else if (q.t === 'flat') { if (h > -2) { const s = dd < q.r ? 1 : 1 - (dd - q.r) / q.e; const t = s * s * (3 - 2 * s); h = h + (q.h - h) * t; } }
        else if (q.t === 'plat') {
          const s = dd < q.r ? 1 : 1 - (dd - q.r) / q.e; const v = -3 + (q.h + 0.35 * Math.sin(x * 0.4) * Math.cos(z * 0.35) + 3) * (s * s * (3 - 2 * s)); if (v > h) h = v;
        }
      }
      /* V2.0.0: ukir alur sungai (dasar di bawah permukaan laut => terisi bidang air) */
      if (h > -0.9) { const ri = World.riverInfo(x, z); if (ri && ri.d < ri.hw + ri.bank) { const sx = ri.d < ri.hw ? 1 : 1 - (ri.d - ri.hw) / ri.bank, t = sx * sx * (3 - 2 * sx), kk = ri.d < ri.hw ? ri.d / ri.hw : 1, bed = -0.9 - 0.75 * (1 - kk * kk); if (h > bed) h = h + (bed - h) * t; } }
      return h;
    },
    featColor: function (x, z, h) {
      const F = Config.features;
      for (let i = 0; i < F.length; i++) {
        const q = F[i]; if (!q.col && q.t !== 'volcano') continue;
        const d = Math.hypot(x - q.x, z - q.z); if (d > q.r) continue;
        const u = d / q.r;
        if (q.t === 'volcano') { const nn = fbm(x * 0.15, z * 0.15); if (d < q.cr * 1.0) return nn > 0.55 ? 0x7a2200 : 0x1c1210; if (u < 0.3) return nn > 0.6 ? 0x5a1c08 : 0x241a18; return u < 0.55 ? (nn > 0.5 ? 0x3a2a26 : 0x2c211f) : u < 0.8 ? (nn > 0.5 ? 0x5a4234 : 0x40302a) : (nn > 0.5 ? 0x6a5a40 : 0x4e402e); }
        if (q.col === 'rock') return u < 0.4 ? 0x8a8d92 : u < 0.7 ? 0x707a64 : 0x5f8a4c;
        if (q.col === 'ice') return u < 0.6 ? 0xeef6fb : 0xc9dfe9;
        if (q.col === 'amethyst') return u < 0.55 ? 0x5c4f78 : 0x6f7f8a;
      }
      return null;
    },

    init: function (game) {
      game.heightAt = this.heightAt;
      this.buildLighting(game);
      this.buildSky(game);
      this.buildTerrain(game);
      this.buildWater(game);
      this.buildTrees(game);
      this.buildRocks(game);
      this.buildVillage(game);
      this.buildBiomeLandmarks(game);
      this.buildRemoteIslands(game);
      this.buildClouds(game);
    },

    buildLighting: function (game) {
      game.scene.add(new THREE.HemisphereLight(0xb8cbd8, 0x263626, 0.52));
      const sun = new THREE.DirectionalLight(0xffe2bd, 0.62);
      sun.position.set(60, 100, 40);
      sun.shadow.camera.near = 1; sun.shadow.camera.far = 320;
      sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.35;
      game.scene.add(sun); game.scene.add(sun.target);
      game.sun = sun;                    // bayangan diatur oleh sistem Quality (Rendah = mati)
    },

    buildSky: function (game) {
      const R = 5200;
      // Segmen tinggi + radius di luar jarak pandang dunia mencegah tepi kubah terlihat terpotong.
      const geo = new THREE.SphereGeometry(R, 48, 32);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const horizon = new THREE.Color(0x83b8d8), top = new THREE.Color(0x245a9a), c = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const t = Math.max(0, pos.getY(i) / R);
        c.copy(horizon).lerp(top, Math.pow(t, 0.6));
        colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      this.sky = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
      this.sky.renderOrder = -2;
      game.scene.add(this.sky);

      this.sun = new THREE.Mesh(new THREE.SphereGeometry(16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff4c2, fog: false }));
      this.sunDir = new THREE.Vector3(0.45, 0.75, 0.3).normalize().multiplyScalar(3200);
      game.scene.add(this.sun);
    },

    makeTerrainTexture: function () {
      // Lapisan detail sangat halus: menjaga warna biome tetap kuat, bukan membuat tanah berbintik putih.
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 512;
      const ctx = canvas.getContext('2d');
      const img = ctx.createImageData(512, 512);
      let seed = 94731;
      for (let i = 0; i < img.data.length; i += 4) {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        const grain = 246 + (seed % 10);
        img.data[i] = grain;
        img.data[i + 1] = grain;
        img.data[i + 2] = grain;
        img.data[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      // Guratan organik jarang dan lembut, tidak memakai noise kontras tinggi.
      ctx.globalAlpha = 0.055;
      ctx.strokeStyle = '#35483b';
      ctx.lineWidth = 2;
      for (let i = 0; i < 34; i++) {
        const x = (i * 97) % 512, y = (i * 151) % 512;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 14, y - 5, x + 34 + (i % 17), y + 4);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(28, 28);
      if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
      // Ambil anisotropy dari renderer yang sudah dibuat; jangan memanggil
      // helper global yang tidak pernah didefinisikan.
      const renderer = Game && Game.renderer;
      const caps = renderer && renderer.capabilities;
      const aniso = caps && typeof caps.getMaxAnisotropy === 'function'
        ? Math.min(4, Math.max(1, caps.getMaxAnisotropy()))
        : 1;
      tex.anisotropy = aniso;
      tex.needsUpdate = true;
      return tex;
    },

    buildTerrain: function (game) {
      const S = Config.meshSize, seg = Config.meshSegments;
      const geo = new THREE.PlaneGeometry(S, S, seg, seg);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      const c = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const h = this.heightAt(pos.getX(i), pos.getZ(i));
        pos.setY(i, h);
        const x = pos.getX(i), z = pos.getZ(i), near = this.nearestIsland(x, z), island = near.island;
        const ri = (h > -1.8 && island.biome !== 'sky') ? World.riverInfo(x, z) : null;
        const fc = h > 0.3 ? this.featColor(x, z, h) : null;
        if (ri && ri.d < ri.hw + ri.bank) { const q = ri.d - ri.hw, nz = fbm(x * 0.3, z * 0.3); c.set(h < -0.35 ? 0x5e5546 : q < 1.5 ? (nz > 0.55 ? 0x8a8478 : 0xb09c78) : q < 4.5 ? (nz > 0.6 ? 0x7a7a72 : 0x5d8a46) : 0x6c9a4c); }
        else if (fc !== null) c.set(fc);
        else if (h < 0) c.set(0x8bbbc4);
        else if (island.biome === 'sky') c.set(h > 60 ? 0xe6f4ff : 0x8bbbd3);
        else if (island.biome === 'snow') c.set(h < 1 ? 0xc8dce2 : (h > 7 ? 0xf0f7fb : 0xa8c6cf));
        else if (island.biome === 'volcano') c.set(h < 1 ? 0x8d624d : (h > 7 ? 0x51464a : 0x9a543a));
        else if (island.biome === 'reef') c.set(h < 1 ? 0x9bd5c8 : (h > 7 ? 0x668d82 : 0x55a99a));
        else if (island.biome === 'forest') c.set(h < 1 ? 0xd5c58d : (h > 7 ? 0x285b36 : 0x397d43));
        else {
          const forest = x < -75 && Math.abs(z) < 125;
          const snow = z < -95 && Math.abs(x) < 125;
          const volcano = x > 95 && Math.abs(z) < 125;
          const coast = z > 105 && Math.abs(x) < 125;
          if (h < 0.9) c.set(coast ? 0xd9c48d : 0xe3d3a0);
          else if (snow) c.set(h > 7 ? 0xdce8ee : 0x9bb9bd);
          else if (volcano) c.set(h > 7 ? 0x62565a : 0x9b5840);
          else if (forest) c.set(h > 6.5 ? 0x315f3b : 0x397a43);
          else if (h < 6.5) c.set(0x438b3c);
          else if (h < 9.5) c.set(0x356b37);
          else c.set(0x8b8d90);
        }
        c.offsetHSL(0, 0, (rng() - 0.5) * 0.035);
        colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      // V1.5.0: tebing curam pulau langit dibuang (ditutup batuan bawah buatan world2) supaya terlihat melayang, bukan pilar.
      (function () {
        const idx = geo.index.array, out = [], skyI = Config.islands[5];
        for (let t = 0; t < idx.length; t += 3) {
          const a = idx[t], b = idx[t + 1], c2 = idx[t + 2];
          const ya = pos.getY(a), yb = pos.getY(b), yc = pos.getY(c2);
          const mx = (pos.getX(a) + pos.getX(b) + pos.getX(c2)) / 3, mz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c2)) / 3;
          const hi = Math.max(ya, yb, yc), lo = Math.min(ya, yb, yc);
          if (hi > 30 && hi - lo > 12 && mx > 200 && mz < -330) continue;   // area langit
          out.push(a, b, c2);
        }
        geo.setIndex(out);
      })();
      geo.computeVertexNormals();
      const terrainTexture = this.makeTerrainTexture();
      const terrainMaterial = new THREE.MeshStandardMaterial({
        vertexColors: true, map: terrainTexture, roughness: 1, metalness: 0
      });
      const terrainMesh = new THREE.Mesh(geo, terrainMaterial);
      terrainMesh.userData.shadowRole = 'receive';
      game.scene.add(terrainMesh);
    },

    buildWater: function (game) {
      const geo = new THREE.PlaneGeometry(2200, 2200);
      geo.rotateX(-Math.PI / 2);
      this.water = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({
        color: 0x2a9fd6, transparent: true, opacity: 0.82, shininess: 70, specular: 0x99ccee
      }));
      game.scene.add(this.water);
    },

    buildTrees: function (game) {
      const trunkGeo = new THREE.CylinderGeometry(0.15, 0.22, 1.6, 5); trunkGeo.translate(0, 0.8, 0);
      const leafAGeo = new THREE.ConeGeometry(1.2, 2.2, 6); leafAGeo.translate(0, 2.2, 0);
      const leafBGeo = new THREE.ConeGeometry(0.9, 1.8, 6); leafBGeo.translate(0, 3.5, 0);
      const N = Config.treeCount;
      const trunks = new THREE.InstancedMesh(trunkGeo, new THREE.MeshLambertMaterial({ color: 0x6b4a2f, flatShading: true }), N);
      const leafA = new THREE.InstancedMesh(leafAGeo, new THREE.MeshLambertMaterial({ flatShading: true }), N);
      const leafB = new THREE.InstancedMesh(leafBGeo, new THREE.MeshLambertMaterial({ flatShading: true }), N);
      trunks.userData.shadowRole = leafA.userData.shadowRole = leafB.userData.shadowRole = 'castHigh';

      const dummy = new THREE.Object3D(), col = new THREE.Color();
      const placed = [];
      let tries = 0;
      while (placed.length < N && tries < N * 12) {
        tries++;
        const zone = rng() < 0.72 ? Config.islands[0] : Config.islands[1];
        const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * zone.radius * 0.9;
        const x = zone.x + Math.cos(a) * r, z = zone.z + Math.sin(a) * r;
        const h = this.heightAt(x, z);
        if (h < 1.3 || h > 8.5) continue;
        if (Math.hypot(x, z) < 6) continue;                    // area aman tempat pemain muncul
        let ok = true;
        for (const p of placed) { if (Math.hypot(p.x - x, p.z - z) < 2.4) { ok = false; break; } }
        if (!ok) continue;
        placed.push({ x: x, z: z, h: h, s: 0.8 + rng() * 0.9, ry: rng() * Math.PI * 2 });
      }
      placed.forEach((p, i) => {
        dummy.position.set(p.x, p.h - 0.1, p.z);
        dummy.rotation.set(0, p.ry, 0);
        dummy.scale.setScalar(p.s);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);
        leafA.setMatrixAt(i, dummy.matrix);
        leafB.setMatrixAt(i, dummy.matrix);
        col.setHSL(0.29 + rng() * 0.06, 0.62, 0.22 + rng() * 0.08);
        leafA.setColorAt(i, col);
        leafB.setColorAt(i, col);
        game.colliders.push({ x: p.x, z: p.z, r: 0.4 * p.s });
      });
      trunks.count = leafA.count = leafB.count = placed.length;
      game.scene.add(trunks, leafA, leafB);
    },

    buildRocks: function (game) {
      const N = Config.rockCount;
      const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ flatShading: true }), N);
      const dummy = new THREE.Object3D(), col = new THREE.Color();
      let n = 0, tries = 0;
      while (n < N && tries < N * 12) {
        tries++;
        const zones = [Config.islands[0], Config.islands[2], Config.islands[3], Config.islands[4]];
        const zone = zones[Math.floor(rng() * zones.length)];
        const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * zone.radius * 0.88;
        const x = zone.x + Math.cos(a) * r, z = zone.z + Math.sin(a) * r;
        const h = this.heightAt(x, z);
        if (h < 0.6 || h > 11) continue;
        if (Math.hypot(x, z) < 5) continue;
        const s = 0.6 + rng() * 1.4;
        dummy.position.set(x, h + s * 0.2, z);
        dummy.rotation.set(rng() * 3, rng() * 3, rng() * 3);
        dummy.scale.set(s, s * 0.7, s * 0.9);
        dummy.updateMatrix();
        mesh.setMatrixAt(n, dummy.matrix);
        col.setHSL(0.6, 0.08, 0.30 + rng() * 0.10);
        mesh.setColorAt(n, col);
        game.colliders.push({ x: x, z: z, r: s * 0.85 });
        n++;
      }
      mesh.count = n;
      game.scene.add(mesh);
    },

    buildVillage: function (game) {
      // Desa aman di sekitar titik awal; monster tetap berada di luar area rumah.
      const ground = new THREE.MeshStandardMaterial({ color: 0x9b8056, roughness: 1 });
      const wallMats = [0xd8c49a, 0xb9c5c4, 0xd2a77c, 0x9eaf9b].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 1 }));
      const roofMats = [0x70463b, 0x455b70, 0x7c5532].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 1 }));
      const road = new THREE.Mesh(new THREE.BoxGeometry(28, 0.12, 5), ground);
      road.position.set(0, this.heightAt(0, 0) + 0.08, 0); game.scene.add(road);
      const cross = new THREE.Mesh(new THREE.BoxGeometry(5, 0.13, 24), ground);
      cross.position.set(0, this.heightAt(0, 0) + 0.09, 0); game.scene.add(cross);
      const spots = [[-16,-13],[-16,13],[16,-13],[16,13],[-23,0],[23,0]];
      for (let i=0;i<spots.length;i++) {
        const x=spots[i][0], z=spots[i][1], y=this.heightAt(x,z);
        const g=new THREE.Group();
        const w=5.5, h=3.4, d=5;
        const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),wallMats[i%wallMats.length]); body.position.y=h/2; g.add(body);
        const roof=new THREE.Mesh(new THREE.ConeGeometry(4.6,2.5,4),roofMats[i%roofMats.length]); roof.position.y=h+1.15; roof.rotation.y=Math.PI/4; g.add(roof);
        const door=new THREE.Mesh(new THREE.BoxGeometry(1,2,0.12),new THREE.MeshStandardMaterial({color:0x503326})); door.position.set(0,1,2.56); g.add(door);
        const winMat=new THREE.MeshStandardMaterial({color:0x8bd5e6, emissive:0x173746});
        for(const wx of [-1.65,1.65]) { const win=new THREE.Mesh(new THREE.BoxGeometry(0.9,0.8,0.12),winMat); win.position.set(wx,2,2.56); g.add(win); }
        g.position.set(x,y,z); game.scene.add(g);
        game.colliders.push({x,z,r:3.8});
      }
      // Lapangan kecil dan sumur desa
      const well=new THREE.Mesh(new THREE.CylinderGeometry(1.15,1.3,0.8,8),new THREE.MeshStandardMaterial({color:0x777f83}));
      well.position.set(0,this.heightAt(0,0)+0.4,10); game.scene.add(well); game.colliders.push({x:0,z:10,r:1.5});
    },

    buildBiomeLandmarks: function (game) {
      // Landmark sederhana sebagai penanda kawasan di pulau besar.
      const makeCone = (x,z,r,h,color) => { const y=this.heightAt(x,z); const m=new THREE.Mesh(new THREE.ConeGeometry(r,h,7),new THREE.MeshLambertMaterial({color:color,flatShading:true})); m.position.set(x,y+h/2,z); game.scene.add(m); game.colliders.push({x,z,r:r*.55}); };
      // Kawah gunung api di timur.
      // Kristal es di utara.
      for(let i=0;i<5;i++){const x=-9+i*4,z=-142+(i%2)*3,y=this.heightAt(x,z);const c=new THREE.Mesh(new THREE.ConeGeometry(2.2,8+(i%3)*2,5),new THREE.MeshLambertMaterial({color:0xbcecff,flatShading:true,emissive:0x183c52}));c.position.set(x,y+4,z);c.rotation.z=(i-2)*.12;game.scene.add(c);game.colliders.push({x,z,r:1.4});}
      // Hutan tua di barat.
      for(let i=0;i<7;i++){const x=-142+(i%3)*5,z=-10+Math.floor(i/3)*6,y=this.heightAt(x,z);const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.45,.7,5,6),new THREE.MeshLambertMaterial({color:0x60452f}));trunk.position.set(x,y+2.5,z);game.scene.add(trunk);const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(3.2,1),new THREE.MeshLambertMaterial({color:0x285c39,flatShading:true}));crown.position.set(x,y+6,z);game.scene.add(crown);game.colliders.push({x,z,r:1.1});}
      // Reruntuhan pesisir selatan.
      for(let i=0;i<4;i++){const x=-7+i*5,z=145,y=this.heightAt(x,z);const pillar=new THREE.Mesh(new THREE.CylinderGeometry(.65,.8,5,5),new THREE.MeshLambertMaterial({color:0x9a8b72}));pillar.position.set(x,y+2.5,z);game.scene.add(pillar);game.colliders.push({x,z,r:.9});}
    },

    buildRemoteIslands: function (game) {
      const portalColors = { forest: 0x63d879, reef: 0x4ce0d0, snow: 0x9be8ff, volcano: 0xff7138, sky: 0xe7f4ff };
      for (const island of Config.islands) {
        if (island.id === 'home') continue;
        const x=island.x, z=island.z, y=this.heightAt(x,z), color=portalColors[island.biome];
        const ring=new THREE.Mesh(new THREE.TorusGeometry(5.2,.35,7,28),new THREE.MeshBasicMaterial({color:color,transparent:true,opacity:.9}));
        ring.rotation.x=Math.PI/2; ring.position.set(x,y+.18,z); game.scene.add(ring);
        for(let i=0;i<4;i++){const a=i*Math.PI/2,px=x+Math.cos(a)*6.2,pz=z+Math.sin(a)*6.2;const pillar=new THREE.Mesh(new THREE.CylinderGeometry(.35,.55,2.4,6),new THREE.MeshLambertMaterial({color:color,emissive:color}));pillar.position.set(px,y+1.2,pz);game.scene.add(pillar);game.colliders.push({x:px,z:pz,r:.55});}
        if(island.biome==='volcano'){ /* V2.0.0: kerucut gunung lama dihapus - gunung baru dibentuk heightAt (features.volcano) */
        } else if(island.biome==='snow'){
          for(let i=0;i<5;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(2,7+(i%3)*2,5),new THREE.MeshLambertMaterial({color:0xc8efff,flatShading:true}));c.position.set(x-14+i*6,y+4,z+17+(i%2)*3);game.scene.add(c);}
        } else if(island.biome==='reef'){
          for(let i=0;i<6;i++){const c=new THREE.Mesh(new THREE.ConeGeometry(1.5,4+(i%3),5),new THREE.MeshLambertMaterial({color:i%2?0xf08d82:0xf2c66d,flatShading:true}));c.position.set(x-15+i*6,y+2,z+18);game.scene.add(c);}
        } else if(island.biome==='sky'){
          for(let i=0;i<6;i++){const c=new THREE.Mesh(new THREE.OctahedronGeometry(2.2+(i%2),0),new THREE.MeshLambertMaterial({color:0xc6efff,emissive:0x315b77,flatShading:true}));c.position.set(x-14+i*5,y+7+(i%3)*2,z+14+(i%2)*5);game.scene.add(c);}
        }
      }
    },

    buildClouds: function (game) {
      const geo = new THREE.IcosahedronGeometry(1, 1);
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
      for (let i = 0; i < Config.cloudCount; i++) {
        const g = new THREE.Group();
        for (let j = 0; j < 3; j++) {
          const m = new THREE.Mesh(geo, mat);
          m.position.set((j - 1) * 9, rng() * 2, rng() * 4);
          m.scale.set(9 + rng() * 5, 4 + rng() * 2, 6 + rng() * 3);
          g.add(m);
        }
        const a = rng() * Math.PI * 2, r = 300 + rng() * 430;
        g.position.set(Math.cos(a) * r, 75 + rng() * 40, Math.sin(a) * r);
        game.scene.add(g);
        this.clouds.push(g);
      }
    },

    islandOf: function (id) { return Config.islands.find(function (i) { return i.id === id; }) || null; },

    update: function (dt, game) {
      // Bioma mengikuti pulau tempat pemain berada (bukan hanya saat teleportasi).
      this.biomeClock = (this.biomeClock || 0) + dt;
      if (this.biomeClock > 0.4 && Player && Player.pos) {
        this.biomeClock = 0;
        const n = this.nearestIsland(Player.pos.x, Player.pos.z);
        if (n.ratio < 1.0 && n.island.id !== this.currentBiome) this.setBiome(n.island.id);
      }
      const cam = game.camera.position;
      this.sky.position.copy(cam);
      this.sun.position.copy(cam).add(this.sunDir);
      this.water.position.y = Math.sin(game.time * 0.8) * 0.05;
      for (const c of this.clouds) {
        c.position.x += dt * 1.5;
        if (c.position.x > 850) c.position.x = -850;
      }
    }
  };

  /* ========================================================
     SISTEM: PLAYER - karakter sementara, gerak bebas, lari, lompat
     (Nanti: elemen, skill, HP, dan combat ditambahkan sebagai
     sistem terpisah yang membaca Player.pos / Player.heading)
     ======================================================== */
  const Player = {
    pos: new THREE.Vector3(0, 0, 0),
    heading: 0,
    vy: 0,
    grounded: true,
    running: false,
    state: 'Diam',
    speed: 0,
    phase: 0,
    parts: {},
    model: null,
    locked: false,           // true saat dialog / mati / dash / teleportasi: input gerak diabaikan
    attackT: 0,              // > 0 selama animasi menyerang (tangan kanan terangkat)
    slowT: 0, slowF: 1, boostT: 0, boostF: 1,      // efek perlambatan (mis. dari boss)

    // Perlambatan sementara. Nilai terkuat menang; durasi selalu terbatas.
    applySlow: function (t, f) {
      if (this.slowT <= 0 || f < this.slowF) this.slowF = f;
      this.slowT = Math.max(this.slowT, Math.min(t, 6));
    },

    init: function (game) {
      this.buildModel();
      game.scene.add(this.model);
      this.pos.set(0, game.heightAt(0, 0), 0);
      this.model.position.copy(this.pos);
    },

    buildModel: function () {
      const mat = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
      const skin = mat(0xf0c8a0), shirt = mat(0x2f7fd8), pants = mat(0x3b3f55), hair = mat(0x2b1d14), dark = mat(0x111111);
      const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };

      const g = new THREE.Group();
      const body = new THREE.Group();          // bagian yang naik-turun saat berjalan
      body.add(box(0.7, 0.85, 0.4, shirt, 0, 1.15, 0));
      body.add(box(0.46, 0.46, 0.46, skin, 0, 1.83, 0));
      body.add(box(0.5, 0.16, 0.5, hair, 0, 2.1, -0.02));
      body.add(box(0.07, 0.07, 0.04, dark, -0.1, 1.86, 0.24));
      body.add(box(0.07, 0.07, 0.04, dark, 0.1, 1.86, 0.24));
      g.add(body);

      const limb = (w, h, d, m, px, py) => {
        const pivot = new THREE.Group();
        pivot.position.set(px, py, 0);
        const mesh = box(w, h, d, m, 0, -h / 2, 0);
        pivot.add(mesh);
        g.add(pivot);
        return pivot;
      };
      this.parts.legL = limb(0.28, 0.75, 0.3, pants, -0.18, 0.75);
      this.parts.legR = limb(0.28, 0.75, 0.3, pants, 0.18, 0.75);
      this.parts.armL = limb(0.22, 0.72, 0.24, skin, -0.48, 1.52);
      this.parts.armR = limb(0.22, 0.72, 0.24, skin, 0.48, 1.52);
      this.parts.body = body;
      this.model = g;
    },

    resolveCollisions: function (game) {
      const pr = Config.player.radius;
      /* V2.2.0: sampai 3 putaran bila koreksi satu collider mendorong ke collider lain (mencegah menembus sudut dinding) */
      for (let it = 0; it < 3; it++) {
        let hit = false;
        for (const c of game.colliders) {
          const dx = this.pos.x - c.x, dz = this.pos.z - c.z;
          const min = pr + c.r;
          const d2 = dx * dx + dz * dz;
          if (d2 < min * min) {
            const d = Math.sqrt(d2) || 0.0001;
            this.pos.x = c.x + dx / d * min;
            this.pos.z = c.z + dz / d * min;
            hit = true;
          }
        }
        if (!hit) break;
      }
    },

    update: function (dt, game) {
      const P = Config.player;
      const m = (this.locked || (window.JKM && window.JKM.Lock29 && window.JKM.Lock29.on)) ? 0 : Input.moveMag;   // V2.9: analog mati saat aksi/animasi
      let dirX = 0, dirZ = 0;
      if (this.attackT > 0) this.attackT = Math.max(0, this.attackT - dt);
      /* V2.0.0: berenang - air sungai lebih dalam dari 0.45 m */
      { const h0 = game.heightAt(this.pos.x, this.pos.z), sw = h0 < -0.45 && World.riverInfo(this.pos.x, this.pos.z) !== null; if (sw !== !!this.swimming) { this.swimming = sw; if (sw) { this.vy = 0; this.grounded = true; } if (window.JKM.Water20 && window.JKM.Water20.splash) window.JKM.Water20.splash(this.pos.x, this.pos.z, sw ? 1.6 : 1); } }
      let slowMul = 1;
      if (this.slowT > 0) { this.slowT -= dt; slowMul = this.slowF; if (this.slowT <= 0) this.slowF = 1; }
      if (this.boostT > 0) { this.boostT -= dt; slowMul = Math.max(slowMul, 1) * this.boostF * (this.slowT > 0 ? this.slowF : 1); if (this.boostT <= 0) this.boostF = 1; }

      /* --- arah gerak relatif terhadap kamera --- */
      if (m > 0.05) {
        const yaw = game.camState.yaw;
        const fx = -Math.sin(yaw), fz = -Math.cos(yaw);   // depan kamera
        const rx = Math.cos(yaw), rz = -Math.sin(yaw);    // kanan kamera
        dirX = fx * Input.move.y + rx * Input.move.x;
        dirZ = fz * Input.move.y + rz * Input.move.x;
        const len = Math.hypot(dirX, dirZ) || 1;
        dirX /= len; dirZ /= len;
      }

      /* --- gerak bebas: tidak memakai stamina / kelelahan --- */
      this.running = m >= P.runThreshold;
      let speed = 0;
      if (m > 0.05) {
        speed = (this.running ? P.runSpeed : P.walkSpeed * clamp(m / P.runThreshold, 0.3, 1)) * slowMul;
      }
      if (this.swimming) speed *= 0.55;
      this.speed = speed;

      /* --- pindah posisi (tidak boleh masuk air, ada slide di tepi) --- */
      if (speed > 0) {
        const px = this.pos.x, pz = this.pos.z;
        const nx = px + dirX * speed * dt, nz = pz + dirZ * speed * dt;
        const ok = (x, z) => { const hh = game.heightAt(x, z); return hh > Config.walkableMin || (hh > -2.2 && World.riverInfo(x, z) !== null); };
        if (ok(nx, nz)) { this.pos.x = nx; this.pos.z = nz; }
        else if (ok(nx, pz)) { this.pos.x = nx; }
        else if (ok(px, nz)) { this.pos.z = nz; }
        this.resolveCollisions(game);
        if (!ok(this.pos.x, this.pos.z)) { this.pos.x = px; this.pos.z = pz; }

        this.heading = lerpAngle(this.heading, Math.atan2(dirX, dirZ), smooth(dt, 14));
      }

      /* --- lompat dan gravitasi --- */
      const gy = game.heightAt(this.pos.x, this.pos.z);
      if (this.swimming) {       /* mengapung: permukaan air - 0.95 (kepala di atas air), tidak berjalan di dasar, tanpa lompat */
        Input.jump = false; const wy = (World.water ? World.water.position.y : 0) - 0.95; this.pos.y += (wy - this.pos.y) * Math.min(1, dt * 8); this.vy = 0; this.grounded = true;
        this.state = speed > 0 ? 'Berenang' : 'Mengapung'; this.phase += dt * (speed > 0 ? 7 : 2.2); this.animate(dt, speed); this.model.position.copy(this.pos); this.model.rotation.y = this.heading; if (window.JKM.Water20 && window.JKM.Water20.swimFx) window.JKM.Water20.swimFx(dt, this.pos, speed); return;
      }
      if (Input.jump && this.grounded && !this.locked && !(window.JKM && window.JKM.Lock29 && window.JKM.Lock29.on)) { this.vy = P.jumpSpeed * (this.boostT > 0 ? 1.18 : 1); this.grounded = false; }
      Input.jump = false;
      if (this.grounded) {
        this.pos.y = gy;
      } else {
        this.vy -= P.gravity * dt;
        this.pos.y += this.vy * dt;
        if (this.pos.y <= gy && this.vy <= 0) { this.pos.y = gy; this.vy = 0; this.grounded = true; }
      }

      /* --- status untuk HUD --- */
      if (!this.grounded) this.state = 'Melompat';
      else if (speed > 0 && this.running) this.state = 'Berlari';
      else if (speed > 0) this.state = 'Berjalan';
      else this.state = 'Diam';

      this.animate(dt, speed);
      this.model.position.copy(this.pos);
      this.model.rotation.y = this.heading;
    },

    animate: function (dt, speed) {
      const p = this.parts;
      const k = smooth(dt, 16);
      let legSwing = 0, armSwing = 0, armTarget = 0, bob = 0;
      if (this.swimming) {   /* gaya bebas: tangan memutar bergantian, kaki menendang, badan condong */
        const sp = speed > 0 ? 1 : 0.25, ph = this.phase;
        p.armL.rotation.x += ((ph % 6.2832) * sp + (1 - sp) * Math.sin(ph) * 0.6 - p.armL.rotation.x) * (sp > 0.5 ? 1 : k); p.armR.rotation.x += (((ph + Math.PI) % 6.2832) * sp + (1 - sp) * Math.sin(ph + 3) * 0.6 - p.armR.rotation.x) * (sp > 0.5 ? 1 : k);
        p.legL.rotation.x += (Math.sin(ph * 2) * 0.5 - p.legL.rotation.x) * k; p.legR.rotation.x += (-Math.sin(ph * 2) * 0.5 - p.legR.rotation.x) * k;
        p.body.rotation.x += ((speed > 0 ? 0.55 : 0.1) - p.body.rotation.x) * k; p.body.position.y += (-0.15 - p.body.position.y) * k; return;
      }
      if (p.body.rotation.x !== 0) p.body.rotation.x += (0 - p.body.rotation.x) * k;

      if (!this.grounded) {
        armTarget = -2.4;                                   // tangan terangkat saat melompat
        p.legL.rotation.x += (0.5 - p.legL.rotation.x) * k;
        p.legR.rotation.x += (-0.3 - p.legR.rotation.x) * k;
        p.armL.rotation.x += (armTarget - p.armL.rotation.x) * k;
        p.armR.rotation.x += ((this.attackT > 0 ? -1.55 : armTarget) - p.armR.rotation.x) * k;
        p.body.position.y += (0 - p.body.position.y) * k;
        return;
      }

      if (speed > 0) {
        this.phase += dt * (this.running ? 13 : 8) * (0.6 + 0.4 * speed / Config.player.runSpeed);
        const amp = this.running ? 0.95 : 0.6;
        legSwing = Math.sin(this.phase) * amp;
        armSwing = -legSwing * 0.9;
        bob = Math.abs(Math.sin(this.phase)) * (this.running ? 0.09 : 0.05);
      }
      p.legL.rotation.x += (legSwing - p.legL.rotation.x) * k;
      p.legR.rotation.x += (-legSwing - p.legR.rotation.x) * k;
      p.armL.rotation.x += (armSwing - p.armL.rotation.x) * k;
      // Animasi menyerang: tangan kanan terangkat ke depan, lalu kembali mengikuti ayunan jalan.
      const armRTarget = this.attackT > 0 ? -1.55 - Math.sin(this.attackT * 14) * 0.18 : -armSwing;
      p.armR.rotation.x += (armRTarget - p.armR.rotation.x) * (this.attackT > 0 ? smooth(dt, 30) : k);
      p.body.position.y += (bob - p.body.position.y) * k;
    }
  };

  /* ========================================================
     SISTEM: CAMERA RIG - kamera third-person yang mengorbit pemain
     ======================================================== */
  const CameraRig = {
    target: new THREE.Vector3(),
    desired: new THREE.Vector3(),
    first: true,

    // Getaran kamera: offset dicabut di awal frame berikutnya sehingga kamera
    // PASTI kembali normal setelah efek selesai (tidak ada drift/akumulasi).
    off: new THREE.Vector3(),
    shakeAmp: 0, shakeT: 0, shakeDur: 1,
    shake: function (amp, dur) {
      amp = Math.min(0.55, amp);
      const remain = this.shakeT > 0 ? this.shakeAmp * (this.shakeT / this.shakeDur) : 0;
      if (amp >= remain) { this.shakeAmp = amp; this.shakeDur = Math.max(0.05, dur); this.shakeT = this.shakeDur; }
    },

    fp: false,
    update: function (dt, game) {
      const C = Config.camera, s = game.camState, QS = Quality.settings;
      game.camera.position.sub(this.off); this.off.set(0, 0, 0);
      if (game.camOverride) { let ov = false; try { ov = game.camOverride(dt); } catch (e) { console.warn('camOverride', e); game.camOverride = null; } if (ov) return; }
      const inv = QS.camInvert ? -1 : 1;
      s.yaw -= Input.lookDX * C.sens;
      if (QS.camVert !== false) s.pitch = clamp(s.pitch + Input.lookDY * C.sens * inv, C.minPitch, C.maxPitch);
      Input.lookDX = 0; Input.lookDY = 0;
      const first = QS.camMode === 'first';
      if (first !== this.fp) { this.fp = first; this.first = true; if (Player.model) Player.model.visible = !first; }
      if (Player.model && Player.model.visible === first) Player.model.visible = !first;
      const cp = Math.cos(s.pitch), sp = Math.sin(s.pitch);

      if (first) {
        // POV: kamera di posisi mata, menghadap searah yaw/pitch, tubuh disembunyikan agar tidak menghalangi
        const eye = Player.pos.y + 1.62;
        this.target.set(Player.pos.x, eye, Player.pos.z);
        game.camera.position.copy(this.target);
        const fx = -Math.sin(s.yaw) * cp, fz = -Math.cos(s.yaw) * cp, fy = -sp;
        game.camera.lookAt(this.target.x + fx, this.target.y + fy, this.target.z + fz);
        Player.heading = Math.atan2(-Math.sin(s.yaw), -Math.cos(s.yaw)); Player.model.rotation.y = Player.heading;
        if (this.shakeT > 0) { this.shakeT = Math.max(0, this.shakeT - dt); const a = this.shakeAmp * Math.pow(this.shakeT / this.shakeDur, 1.3) * 0.5; this.off.set((Math.random() - 0.5) * a, (Math.random() - 0.5) * a, (Math.random() - 0.5) * a); game.camera.position.add(this.off); }
        return;
      }
      const dist = (QS.camDist || C.dist) + (Player.camDistAdd || 0);
      this.target.set(Player.pos.x, Player.pos.y + C.height + (Player.camLift || 0), Player.pos.z);
      this.desired.set(
        this.target.x + Math.sin(s.yaw) * cp * dist,
        this.target.y + sp * dist,
        this.target.z + Math.cos(s.yaw) * cp * dist
      );
      // Tabrakan kamera: telusuri garis target -> kamera, dekatkan bila menembus tanah/air-dangkal
      let f = 1;
      for (let i = 1; i <= 8; i++) {
        const t = i / 8, x = this.target.x + (this.desired.x - this.target.x) * t, z = this.target.z + (this.desired.z - this.target.z) * t, y = this.target.y + (this.desired.y - this.target.y) * t;
        if (y < game.heightAt(x, z) + 0.45 || (window.JKM.CamBlock && window.JKM.CamBlock.length && window.JKM.CamBlock.some(function (fn) { return fn(x, y, z); }))) { f = Math.max(0.12, (i - 1) / 8); break; }
      }
      if (f < 1) this.desired.set(this.target.x + (this.desired.x - this.target.x) * f, this.target.y + (this.desired.y - this.target.y) * f, this.target.z + (this.desired.z - this.target.z) * f);
      const minY = game.heightAt(this.desired.x, this.desired.z) + 0.5;
      if (this.desired.y < minY) this.desired.y = minY;

      if (this.first) { game.camera.position.copy(this.desired); this.first = false; }
      else game.camera.position.lerp(this.desired, smooth(dt, f < 1 ? 30 : 16));
      if (this.shakeT > 0) {
        this.shakeT = Math.max(0, this.shakeT - dt);
        const a = this.shakeAmp * Math.pow(this.shakeT / this.shakeDur, 1.3);
        this.off.set((Math.random() - 0.5) * 2 * a, (Math.random() - 0.5) * 2 * a * 0.8, (Math.random() - 0.5) * 2 * a);
        game.camera.position.add(this.off);
      }
      game.camera.lookAt(this.target);
    }
  };

  /* ========================================================
     SISTEM: HUD - status, FPS, koordinat
     ======================================================== */
  const HUD = {
    status: null, info: null,
    frames: 0, acc: 0, fps: 0,

    init: function () {
      this.status = document.getElementById('statusText');
      this.info = document.getElementById('infoText');
    },

    update: function (dt) {
      if (this.status) this.status.textContent = Player.state;

      this.frames++; this.acc += dt;
      if (this.acc >= 0.5) {
        this.fps = Math.round(this.frames / this.acc);
        this.frames = 0; this.acc = 0;
        if (this.info) this.info.textContent = this.fps + ' FPS  |  X ' + Math.round(Player.pos.x) + '  Z ' + Math.round(Player.pos.z);
      }
    }
  };

  /* ========================================================
     SISTEM: QUALITY - grafis Rendah / Sedang / Tinggi + pengaturan tersimpan
     ======================================================== */
  const Quality = {
    KEY: 'jkm_elemental_settings_v1',
    levels: {
      low:    { label: 'Rendah', ratio: 0.75, shadow: false, shadowSize: 0,    shadowRange: 0,  particles: 0.45, treeShadow: false },
      medium: { label: 'Sedang', ratio: 1,    shadow: true,  shadowSize: 1024, shadowRange: 34, particles: 0.75, treeShadow: false },
      high:   { label: 'Tinggi', ratio: 1.5,  shadow: true,  shadowSize: 2048, shadowRange: 48, particles: 1,    treeShadow: true  }
    },
    level: 'medium',
    settings: { quality: 'medium', camera: 0.0055, music: 0.35, sfx: 0.8, master: 0.9, camMode: 'third', camDist: 8.5, camVert: true, camInvert: false, crosshair: false, crossSize: 1, crossAlpha: 0.85 },
    game: null,

    cur: function () { return this.levels[this.level] || this.levels.medium; },

    loadSettings: function () {
      try {
        const raw = localStorage.getItem(this.KEY); if (!raw) return;
        const d = JSON.parse(raw); if (!d || typeof d !== 'object') return;
        const num = function (v, lo, hi, def) { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def; };
        if (typeof d.quality === 'string' && this.levels[d.quality]) this.settings.quality = d.quality;
        this.settings.camera = num(d.camera, 0.001, 0.02, this.settings.camera);
        this.settings.music = num(d.music, 0, 1, this.settings.music);
        this.settings.sfx = num(d.sfx, 0, 1, this.settings.sfx);
        this.settings.master = num(d.master, 0, 1, this.settings.master);
        this.settings.camDist = num(d.camDist, 4, 14, this.settings.camDist);
        this.settings.crossSize = num(d.crossSize, 0.6, 2, this.settings.crossSize);
        this.settings.crossAlpha = num(d.crossAlpha, 0.2, 1, this.settings.crossAlpha);
        if (d.camMode === 'first' || d.camMode === 'third') this.settings.camMode = d.camMode;
        this.settings.camVert = d.camVert !== false; this.settings.camInvert = d.camInvert === true; this.settings.crosshair = d.crosshair === true;
      } catch (e) { console.warn('Pengaturan tidak terbaca:', e); }
    },
    saveSettings: function () {
      try { localStorage.setItem(this.KEY, JSON.stringify(this.settings)); return true; } catch (e) { return false; }
    },

    init: function (game) {
      this.game = game;
      this.loadSettings();
      Config.camera.sens = this.settings.camera;
      // Hanya mesh badan pemain yang bayangannya dibuat; efek elemental (glow) tidak.
      if (Player.model) Player.model.traverse(function (n) { if (n.isMesh) n.userData.shadowRole = 'cast'; });
      this.set(this.settings.quality, true);
    },

    // Tandai mesh agar ikut bayangan (dipakai monster/NPC saat dibuat).
    tag: function (obj) {
      const on = this.cur().shadow;
      obj.traverse(function (n) { if (n.isMesh) { n.userData.shadowRole = 'cast'; n.castShadow = on; } });
    },

    set: function (name, silent) {
      if (!this.levels[name]) name = 'medium';
      this.level = name; this.settings.quality = name;
      const q = this.cur(), g = this.game, r = g.renderer;
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.ratio));
      r.setSize(window.innerWidth, window.innerHeight);
      const wasOn = r.shadowMap.enabled;
      r.shadowMap.enabled = q.shadow;
      if (THREE.PCFShadowMap !== undefined) r.shadowMap.type = THREE.PCFShadowMap;
      const sun = g.sun;
      if (sun) {
        sun.castShadow = q.shadow;
        if (q.shadow) {
          if (sun.shadow.mapSize.x !== q.shadowSize) {
            sun.shadow.mapSize.set(q.shadowSize, q.shadowSize);
            if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
          }
          const R = q.shadowRange, c = sun.shadow.camera;
          c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.updateProjectionMatrix();
        }
      }
      g.scene.traverse(function (n) {
        const role = n.userData && n.userData.shadowRole; if (!role) return;
        if (role === 'receive') n.receiveShadow = q.shadow;
        else if (role === 'cast') n.castShadow = q.shadow;
        else if (role === 'castHigh') n.castShadow = q.shadow && q.treeShadow;
      });
      if (wasOn !== q.shadow) g.scene.traverse(function (n) {
        if (!n.material) return;
        (Array.isArray(n.material) ? n.material : [n.material]).forEach(function (m) { m.needsUpdate = true; });
      });
      if (!silent) this.saveSettings();
    },

    update: function () {
      const sun = this.game && this.game.sun; if (!sun || !sun.castShadow) return;
      const p = Player.pos;   // jendela bayangan mengikuti pemain
      sun.target.position.set(p.x, p.y, p.z);
      sun.position.set(p.x + 60, p.y + 100, p.z + 40);
      sun.target.updateMatrixWorld();
    }
  };


  /* ========================================================
     DAFTAR SISTEM - urutan = urutan update tiap frame
     Tahap berikutnya (jangan ditambah dulu sebelum tahap 1 stabil):
       Game.register(Elemental)  // elemen & fusion
       Game.register(Combat)     // skill, damage, status effect
       Game.register(Progress)   // EXP, level, unlock
     ======================================================== */
  Game.register(Input)
      .register(World)
      .register(Player)
      .register(Quality)
      .register(CameraRig)
      .register(HUD);


  // API publik untuk lapisan RPG. Game baru dijalankan setelah rpg.js
  // mendaftarkan seluruh sistem tambahannya.
  let booted = false;
  window.JKM = {
    Game: Game,
    Config: Config,
    World: World,
    Input: Input,
    Player: Player,
    Quality: Quality,
    CameraRig: CameraRig,
    util: { clamp: clamp, smooth: smooth, lerpAngle: lerpAngle },
    showError: showError,
    boot: function () {
      if (booted) return;
      booted = true;
      try {
        Game.init();
        Game.start();
        const loading = document.getElementById('loading');
        if (loading) setTimeout(function () { loading.classList.add('hide'); }, 350);
      } catch (err) {
        booted = false;
        console.error(err);
        showError('Terjadi error: ' + (err && err.message ? err.message : err));
      }
    }
  };

})();
