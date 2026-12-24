/* ==========================================================
   JKM: ELEMENTAL WORLD  -  V0.8.0 (SAVE V3 + EKSPOR/IMPOR + GRAFIS)
   Dimuat SETELAH game.js. Memakai objek window.JKM dari game.js
   dan menambahkan sistem baru lewat Game.register():

     Stats      HP, MP, ATK, DEF, EXP, level, mati/bangkit
     Quests     3 misi berurutan
     NPCs       4 NPC + dialog
     Monsters   slime, monster api, monster batu (AI + loot)
     Combat     6 elemen, basic attack, skill, ultimate, efek
     FX         efek visual ringan (cincin, ledakan, petir)
     UI         HUD, tombol, dialog, inventory
     Labels     nama NPC, bar HP monster, angka damage

   Dunia, karakter, joystick, dan kamera tetap dari game.js.
   ========================================================== */
'use strict';

(function () {

  const J = window.JKM;
  if (!J) { console.error('game.js belum dimuat'); return; }

  const Game = J.Game, Config = J.Config, Input = J.Input, Player = J.Player;
  const clamp = J.util.clamp, smooth = J.util.smooth, lerpAngle = J.util.lerpAngle;
  const $ = (id) => document.getElementById(id);
  const rand = (a, b) => a + Math.random() * (b - a);
  const MAX_LEVEL = 30;
  const SAVE_KEY = 'jkm_elemental_profile_v1';
  const CORE_IDS = ['fireblaze', 'tidalheart', 'terracore', 'windcrest', 'lightning', 'frostheart'];
  const BASE_ITEM_IDS = ['gold', 'core', 'fire', 'stone', 'forestBloom', 'iceShard', 'magmaCore', 'coralPearl', 'skyCrystal', 'fireblaze', 'tidalheart', 'terracore', 'windcrest', 'lightning', 'frostheart', 'potion', 'shard', 'nexusFragment', 'zeusKey'];
  function parseFusionId(id) {
    const m = /^fusion_([a-z]+)_([a-z]+)$/.exec(String(id));
    if (!m || m[1] >= m[2] || CORE_IDS.indexOf(m[1]) < 0 || CORE_IDS.indexOf(m[2]) < 0) return null;
    return [m[1], m[2]];
  }

  /* Geometri bersama untuk efek (hemat memori) */
  const geo = {
    ring: new THREE.RingGeometry(0.8, 1, 32).rotateX(-Math.PI / 2),
    sphere: new THREE.IcosahedronGeometry(1, 0),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 5, 1, false),
    cylOpen: new THREE.CylinderGeometry(1, 1, 1, 8, 1, true)
  };
  const UP = new THREE.Vector3(0, 1, 0);

  /* ========================================================
     DATA: ELEMEN
     type: proj (peluru), aoe (area), heal, buff, dash, chain
     mul = pengali damage terhadap ATK pemain
     ======================================================== */
  const ORDER = ['fire', 'water', 'earth', 'wind', 'lightning', 'ice'];

  const ELEMENTS = {
    fire: {
      id: 'fire', name: 'Api', color: 0xff5a2a, css: '#ff5a2a',
      basic: { name: 'Percik', type: 'proj', mul: 1.0, speed: 22, size: 0.3, range: 16, cd: 0.45, mana: 0 },
      s1: { name: 'Fireball', type: 'proj', mul: 2.0, speed: 17, size: 0.8, range: 20, cd: 4, mana: 12, explode: 3.6, burn: { t: 3, dps: 0.25 } },
      s2: { name: 'Komet Api', type: 'proj', mul: 2.6, speed: 15, size: 0.7, range: 18, cd: 6, mana: 18, explode: 3.2, burn: { t: 2, dps: 0.2 } },
      ult: { name: 'Meteor Apocalypse', type: 'aoe', at: 'target', radius: 11, mul: 5.6, delay: 4.4, cd: 30, mana: 40, burn: { t: 4, dps: 0.3 }, destroy: true }
    },
    water: {
      id: 'water', name: 'Air', color: 0x3ba7ff, css: '#3ba7ff',
      basic: { name: 'Tembak', type: 'proj', mul: 0.9, speed: 22, size: 0.3, range: 16, cd: 0.4, mana: 0 },
      s1: { name: 'Gelombang', type: 'proj', mul: 1.8, speed: 14, size: 0.9, range: 17, cd: 4, mana: 12, pierce: true, slow: { t: 3, f: 0.5 } },
      s2: { name: 'Penyembuh', type: 'heal', pct: 0.35, cd: 10, mana: 20 },
      ult: { name: 'Water Dragon', type: 'aoe', at: 'target', radius: 8, mul: 5.4, delay: 0.75, cd: 28, mana: 40, knock: 7, slow: { t: 4, f: 0.5 }, destroy: true }
    },
    earth: {
      id: 'earth', name: 'Tanah', color: 0xb08a4a, css: '#b08a4a',
      basic: { name: 'Pukulan Batu', type: 'melee', mul: 1.25, range: 2.8, cd: 0.58, mana: 0 },
      s1: { name: 'Earth Crack', type: 'aoe', at: 'self', radius: 6.5, mul: 2.0, delay: 0.2, cd: 6, mana: 12, stun: 1.5 },
      s2: { name: 'Earth Shield', type: 'buff', defMul: 1.8, t: 8, cd: 14, mana: 16 },
      ult: { name: 'Living Golem', type: 'aoe', at: 'target', radius: 8, mul: 5.8, delay: 1.0, cd: 30, mana: 40, stun: 2, drop: true, destroy: true }
    },
    wind: {
      id: 'wind', name: 'Angin', color: 0x8fe3b8, css: '#8fe3b8',
      basic: { name: 'Tebasan', type: 'proj', mul: 0.9, speed: 28, size: 0.3, range: 15, cd: 0.35, mana: 0 },
      s1: { name: 'Wind Dash', type: 'dash', dist: 9, mul: 1.8, cd: 3.5, mana: 10 },
      s2: { name: 'Pusaran', type: 'aoe', at: 'target', radius: 4, mul: 1.6, delay: 0.25, cd: 6, mana: 14, knock: -4 },
      ult: { name: 'Cataclysm Tornado', type: 'aoe', at: 'target', radius: 10, mul: 1.65, ticks: 7, interval: 0.35, delay: 0.2, cd: 28, mana: 40, knock: 4, destroy: true }
    },
    lightning: {
      id: 'lightning', name: 'Petir', color: 0xffe14a, css: '#ffe14a',
      basic: { name: 'Kilat', type: 'proj', mul: 1.0, speed: 36, size: 0.25, range: 18, cd: 0.4, mana: 0 },
      s1: { name: 'Lightning Dash', type: 'dash', dist: 10, mul: 1.7, stun: 0.6, cd: 4, mana: 10 },
      s2: { name: 'Lightning Strike', type: 'aoe', at: 'target', radius: 3.6, mul: 3.2, delay: 0.45, cd: 6, mana: 16, stun: 1, bolt: true },
      ult: { name: 'Thunderstorm', type: 'aoe', at: 'target', radius: 10, mul: 1.85, ticks: 7, interval: 0.32, delay: 0.2, cd: 30, mana: 40, bolt: true, destroy: true }
    },
    ice: {
      id: 'ice', name: 'Es', color: 0x8fe0ff, css: '#8fe0ff',
      basic: { name: 'Pecahan', type: 'proj', mul: 1.0, speed: 24, size: 0.3, range: 16, cd: 0.45, mana: 0, slow: { t: 1.5, f: 0.7 } },
      s1: { name: 'Ice Arrow', type: 'proj', mul: 2.0, speed: 28, size: 0.45, range: 20, cd: 4, mana: 10, slow: { t: 3, f: 0.5 } },
      s2: { name: 'Ice Freeze', type: 'aoe', at: 'self', radius: 5.5, mul: 1.6, delay: 0.2, cd: 8, mana: 16, stun: 3 },
      ult: { name: 'Ice Storm', type: 'aoe', at: 'self', radius: 12, mul: 4.2, delay: 0.45, cd: 30, mana: 40, stun: 4, destroy: true }
    }
  };

  /* ========================================================
     DATA: ITEM
     ======================================================== */
  try { if (J.Story) J.Story.defineElements(ELEMENTS, ORDER); } catch (e) { console.warn('Story elemen', e); }
  const ITEM_DEFS = {
    gold: { name: 'Gold', desc: 'Mata uang pulau.', color: '#f2b53c' },
    zeusKey: { name: 'Kunci Gerbang Zeus', desc: 'Kunci emas bertatah petir dari Amethyst Cave. Membuka Gerbang Zeus di Pulau Langit.', color: '#ffd860' },
    core: { name: 'Monster Core', desc: 'Inti energi monster. Laku dijual (5 Gold).', color: '#9be37a', sell: 5 },
    fire: { name: 'Fire Crystal', desc: 'Kristal panas dari monster api. Dijual 20 Gold.', color: '#ff7a3a', sell: 20 },
    stone: { name: 'Earth Stone', desc: 'Batu bertenaga dari golem. Dijual 15 Gold.', color: '#c9a468', sell: 15 },
    forestBloom: { name: 'Bunga Rimba', desc: 'Bunga langka dari Pulau Hutan. Dijual 12 Gold.', color: '#72d77e', sell: 12 },
    iceShard: { name: 'Pecahan Es', desc: 'Kristal dingin dari Pulau Salju. Dijual 18 Gold.', color: '#9de8ff', sell: 18 },
    magmaCore: { name: 'Inti Magma', desc: 'Inti panas dari Pulau Vulkanik. Dijual 25 Gold.', color: '#ff8150', sell: 25 },
    coralPearl: { name: 'Mutiara Karang', desc: 'Mutiara dari Pulau Karang. Dijual 20 Gold.', color: '#72d8d0', sell: 20 },
    skyCrystal: { name: 'Kristal Aether', desc: 'Kristal langka dari penjaga Pulau Langit. Dijual 30 Gold.', color: '#c5b5ff', sell: 30 },
    fireblaze: { name: 'Fireblaze', desc: 'Inti Boss Api. Dapat digabung dengan inti boss elemen lain.', color: '#ff5a2a', bossCore: true },
    tidalheart: { name: 'Tidalheart', desc: 'Inti Boss Air. Dapat digabung dengan inti boss elemen lain.', color: '#3ba7ff', bossCore: true },
    terracore: { name: 'Terracore', desc: 'Inti Boss Tanah. Dapat digabung dengan inti boss elemen lain.', color: '#b08a4a', bossCore: true },
    windcrest: { name: 'Windcrest', desc: 'Inti Boss Angin. Dapat digabung dengan inti boss elemen lain.', color: '#8fe3b8', bossCore: true },
    lightning: { name: 'Lightning', desc: 'Inti Boss Petir. Dapat digabung dengan inti boss elemen lain.', color: '#ffe14a', bossCore: true },
    frostheart: { name: 'Frostheart', desc: 'Inti Boss Es. Dapat digabung dengan inti boss elemen lain.', color: '#8fe0ff', bossCore: true },
    potion: { name: 'Ramuan HP', desc: 'Memulihkan 60 HP.', color: '#ff6b8a', usable: true },
    shard: { name: 'Elemental Shard', desc: 'Pecahan energi elemen dari kisah Eternal Nexus.', color: '#9ad7ff' },
    nexusFragment: { name: 'Pecahan Eternal Nexus', desc: 'Pecahan kristal Nexus yang bergetar hangat.', color: '#e0b8ff' }
  };
  const ITEM_ORDER = ['gold', 'core', 'fire', 'stone', 'forestBloom', 'iceShard', 'magmaCore', 'coralPearl', 'skyCrystal', 'fireblaze', 'tidalheart', 'terracore', 'windcrest', 'lightning', 'frostheart', 'potion', 'shard', 'nexusFragment', 'zeusKey'];
  const POTION_PRICE = 25;

  /* ========================================================
     INVENTORY
     ======================================================== */
  const Inventory = {
    items: { gold: 0, core: 0, fire: 0, stone: 0, forestBloom: 0, iceShard: 0, magmaCore: 0, coralPearl: 0, skyCrystal: 0, fireblaze: 0, tidalheart: 0, terracore: 0, windcrest: 0, lightning: 0, frostheart: 0, potion: 0 , shard: 0, nexusFragment: 0 },

    add: function (id, n) {
      this.items[id] = (this.items[id] || 0) + n;
      if (UI.ready && UI.modal === 'inventory') UI.renderInventory();
    },
    count: function (id) { return this.items[id] || 0; },
    // Membuat elemen fusion (deterministik). Dipakai fuse() dan saat memuat save.
    makeFusion: function (a, b) {
      const names={fireblaze:['Api','fire',0xff5a2a],tidalheart:['Air','water',0x3ba7ff],terracore:['Tanah','earth',0xb08a4a],windcrest:['Angin','wind',0x8fe3b8],lightning:['Petir','lightning',0xffe14a],frostheart:['Es','ice',0x8fe0ff]};
      if(!names[a]||!names[b]||a===b)return null;
      const ids=[a,b].sort(), id='fusion_'+ids.join('_');
      if(ELEMENTS[id])return id;
      const A=names[a],B=names[b],pair=[A[0],B[0]].sort(),comboName=pair.join(' + ');
      const fkey=J.Fusion&&J.Fusion.keyOf(id);
      let fusedName,color;
      if(fkey){ELEMENTS[id]=J.Fusion.build(id,fkey);fusedName=ELEMENTS[id].name;color=ELEMENTS[id].color;}
      else{color=((A[2]&0xfefefe)+(B[2]&0xfefefe))>>1;fusedName=comboName+' Fusion';
      ELEMENTS[id]={id:id,name:fusedName,color:color,css:'#'+color.toString(16).padStart(6,'0'),
        basic:{name:'Serangan '+fusedName,type:'proj',mul:1.25,speed:25,size:.36,range:17,cd:.42,mana:0},
        s1:{name:'Ledakan '+fusedName,type:'aoe',at:'target',radius:5,mul:2.5,delay:.25,cd:5,mana:12,stun:.45},
        s2:{name:'Gelombang '+fusedName,type:'proj',mul:2.8,speed:18,size:.62,range:18,cd:8,mana:18,pierce:true,slow:{t:2,f:.65}},
        ult:{name:'Fusion Cataclysm',type:'aoe',at:'target',radius:10,mul:6.2,delay:.5,cd:32,mana:48,stun:1.2,destroy:true}};}
      ITEM_DEFS[id]={name:fusedName+' Core',desc:'Inti fusion '+comboName+'. Gunakan tombol elemen baru untuk memakai kekuatan gabungan.',color:ELEMENTS[id].css};
      if(!ITEM_ORDER.includes(id))ITEM_ORDER.push(id);
      if(!ORDER.includes(id))ORDER.push(id);
      if(UI.ready&&UI.renderPicker)UI.renderPicker();
      return id;
    },
    /* ===== V1.2.3: Fusion Aktif (maks 3) + Tas Fusion =====
       Sumber kebenaran:
       - dimiliki  = fusion_* di ORDER (sistem lama, tidak diubah; tetap disimpan di save `fusions`)
       - aktif     = Inventory.fusionActive (maks 3, urutan = slot; disimpan di save `fusionActive`)
       - tas       = dimiliki yang tidak aktif (dihitung, tidak disimpan terpisah -> tak mungkin duplikat/hilang) */
    FUSION_SLOTS: 3,
    fusionActive: [],
    fusionOwned: function () { return ORDER.filter(function (id) { return id.indexOf('fusion_') === 0; }); },
    // Rapikan: buang id tak dimiliki/duplikat, potong ke 3, lalu isi slot kosong dari fusion dimiliki (hanya jika memang ada).
    normalizeFusions: function () {
      const own = this.fusionOwned(), seen = {}, out = [];
      (this.fusionActive || []).forEach(function (id) { if (own.indexOf(id) >= 0 && !seen[id] && out.length < Inventory.FUSION_SLOTS) { seen[id] = 1; out.push(id); } });
      for (let i = 0; i < own.length && out.length < this.FUSION_SLOTS; i++) { if (!seen[own[i]]) { seen[own[i]] = 1; out.push(own[i]); } }
      this.fusionActive = out;
      return out;
    },
    isActiveFusion: function (id) { return this.normalizeFusions().indexOf(id) >= 0; },
    fusionBag: function () { const a = this.normalizeFusions(); return this.fusionOwned().filter(function (id) { return a.indexOf(id) < 0; }); },
    // Pemeriksaan integritas (dipakai tes): tidak ada duplikat, tidak ada yang hilang, aktif <= 3.
    fusionAudit: function () {
      const own = this.fusionOwned(), a = this.normalizeFusions(), bag = this.fusionBag(), all = a.concat(bag);
      const uniq = all.filter(function (x, i) { return all.indexOf(x) === i; });
      return { owned: own.length, active: a.length, bag: bag.length, ok: a.length <= this.FUSION_SLOTS && uniq.length === all.length && all.length === own.length && own.every(function (x) { return all.indexOf(x) >= 0; }) };
    },
    // Info tampilan: nama, rarity (dari tingkat boss penghasil kedua inti), deskripsi.
    fusionInfo: function (id) {
      const el = ELEMENTS[id], pr = parseFusionId(id); if (!el || !pr) return null;
      const TIER = { terracore: 0, windcrest: 1, tidalheart: 2, frostheart: 3, fireblaze: 4, lightning: 5 };
      const NAME = { fireblaze: 'Api', tidalheart: 'Air', terracore: 'Tanah', windcrest: 'Angin', lightning: 'Petir', frostheart: 'Es' };
      const sum = TIER[pr[0]] + TIER[pr[1]];
      const r = sum <= 3 ? ['Rare', '#6fb7ff'] : sum <= 6 ? ['Epic', '#c58bff'] : sum <= 8 ? ['Legendary', '#ffb347'] : ['Mythic', '#ff6f9c'];
      return { id: id, name: el.name, color: el.css, rarity: r[0], rarityColor: r[1], pair: NAME[pr[0]] + ' + ' + NAME[pr[1]],
        desc: 'Gabungan ' + NAME[pr[0]] + ' + ' + NAME[pr[1]] + '. Skill: ' + el.s1.name + ' · ' + el.s2.name + ' · Ultimate ' + el.ult.name + '.' };
    },
    // Tukar: slot aktif `slot` (0-2) <-> Fusion `bagId` dari tas. Atomik: semua validasi dulu, baru ubah state.
    swapFusion: function (slot, bagId) {
      if (Stats.dead || Arena.active) { UI.toast('Tidak bisa mengganti Fusion saat ini', 'warn'); return false; }
      const act = this.normalizeFusions(), own = this.fusionOwned();
      if (own.indexOf(bagId) < 0) { UI.toast('Fusion tidak dimiliki', 'warn'); return false; }
      if (act.indexOf(bagId) >= 0) { UI.toast('Fusion itu sudah aktif', 'warn'); return false; }
      if (!(slot >= 0 && slot < this.FUSION_SLOTS) || slot >= act.length) { UI.toast('Pilih slot Fusion aktif yang akan diganti', 'warn'); return false; }
      const old = act[slot], next = act.slice(); next[slot] = bagId;
      this.fusionActive = next;                       // old otomatis kembali ke tas (dihitung dari dimiliki - aktif)
      if (Combat && Combat.element === old) Combat.setElement(bagId, true);   // sedang memakai yang dikeluarkan -> pindah ke penggantinya (fusion->fusion: tanpa biaya, aturan lama)
      Stats.saveLocal();
      if (UI.ready) { UI.renderPicker(); UI.renderFusionBag && UI.renderFusionBag(); }
      UI.toast(ELEMENTS[bagId].name + ' dipasang; ' + ELEMENTS[old].name + ' masuk Tas Fusion', 'good');
      return true;
    },
    fuse: function (a,b) {
      // Hanya dua inti boss berbeda yang valid; validasi dilakukan sebelum item disentuh.
      if(CORE_IDS.indexOf(a)<0||CORE_IDS.indexOf(b)<0||a===b){UI.toast('Pilih dua inti boss yang berbeda','warn');return false;}
      if(this.count(a)<1||this.count(b)<1){UI.toast('Kamu belum memiliki kedua inti boss','warn');return false;}
      const fid='fusion_'+[a,b].sort().join('_');
      if(ELEMENTS[fid]){UI.toast('Fusion ini sudah terbuka','warn');return false;}
      const id=this.makeFusion(a,b); if(!id)return false;
      const fusedName=ELEMENTS[id].name;
      this.items[a]--;this.items[b]--;
      this.items[id]=(this.items[id]||0)+1;
      const wasActive = this.normalizeFusions().indexOf(id) >= 0;   // masih ada slot kosong -> langsung aktif; jika penuh -> Tas Fusion
      if(UI.ready){
        UI.renderPicker();
        UI.renderInventory();
      }
      Stats.saveLocal();
      UI.toast('Fusion terbuka: '+fusedName+(wasActive?' (slot aktif)':' (masuk Tas Fusion, 3 slot aktif penuh)')+'!','good');
      return true;
    },
    use: function (id) {
      if (id !== 'potion' || this.items.potion <= 0) return;
      if (Stats.dead) return;
      if (Stats.hp >= Stats.maxHp) { UI.toast('HP sudah penuh', 'warn'); return; }
      this.items.potion--;
      Stats.heal(60);
      UI.toast('Ramuan HP dipakai', 'good');
      UI.renderInventory();
    }
  };

  /* ========================================================
     STATS: HP, MP, EXP, level
     ======================================================== */
  const Stats = {
    level: 1, exp: 0, expNext: 50,
    hp: 100, maxHp: 100, mp: 60, maxMp: 60,
    atk: 12, def: 5, crit: 0.08,
    dead: false, iframe: 0, lastHurt: -99,

    init: function () {
      this.recalc();
      this.hp = this.maxHp;
      this.mp = this.maxMp;
      this.defeatedBosses = {}; this.pendingQuests = null; this.lastPos = null; this.importing = false;
      this.loadLocal();
      this.saveClock = 0;
      this.applySavedPosition();
      if (!this._hooked) {   // simpan saat aplikasi ditutup / pindah ke latar belakang
        this._hooked = true;
        document.addEventListener('visibilitychange', function () { if (document.hidden) Stats.saveLocal(); });
        window.addEventListener('pagehide', function () { Stats.saveLocal(); });
      }
    },
    applySavedPosition: function () {
      const p = this.lastPos; if (!p) return;
      try {
        const spot = findFreeSpot(p.x, p.z, 0.8);
        if (Game.heightAt(spot.x, spot.z) < Config.walkableMin) return;
        Player.pos.set(spot.x, Game.heightAt(spot.x, spot.z), spot.z);
        if (Player.model) Player.model.position.copy(Player.pos);
        if (J.World && J.World.nearestIsland && J.World.setBiome) { const n = J.World.nearestIsland(spot.x, spot.z); if (n.ratio < 1.3) J.World.setBiome(n.island.id); }
      } catch (e) { console.warn('Posisi tersimpan tidak dipakai:', e); }
    },
    currentSavePos: function () {
      if (this.dead || Arena.active || !Player || !Player.pos) return null;
      if (J.Story && J.Story.ready && J.Story.realmOf(Player.pos)) return null;
      const x = Player.pos.x, z = Player.pos.z;
      return (Number.isFinite(x) && Number.isFinite(z)) ? { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 } : null;
    },
    buildPayload: function () {
      const pos = this.currentSavePos(); if (pos) this.lastPos = pos;
      const defeated = this.defeatedBosses || {};
      const p = {
        version: 3, story: (J.Story && J.Story.exportSave) ? J.Story.exportSave() : null, profileName: this.profileName || 'Petualang JKM',
        level: this.level, exp: this.exp, hp: Math.round(this.hp), mp: Math.round(this.mp),
        items: Object.assign({}, Inventory.items),
        element: Combat && ELEMENTS[Combat.element] ? Combat.element : 'fire',
        fusions: ORDER.filter(function (id) { return id.indexOf('fusion_') === 0; }),
        fusionActive: Inventory.normalizeFusions().slice(),
        bosses: Object.keys(defeated).filter(function (k) { return defeated[k]; }),
        bossDefeats: (J.Bosses && J.Bosses.exportDefeats) ? J.Bosses.exportDefeats() : {},
        quests: Quests.list && Quests.list.length ? Quests.list.map(function (q) { return { state: q.state, progress: q.progress }; }) : (this.pendingQuests || []),
        savedAt: Date.now()
      };
      if (this.lastPos) p.pos = { x: this.lastPos.x, z: this.lastPos.z };
      return p;
    },
    saveLocal: function () {
      if (this.importing) return false;   // jangan menimpa data yang baru diimpor
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.buildPayload())); return true; }
      catch (e) { console.warn('Gagal menyimpan progres:', e); return false; }
    },
    // Memeriksa data mentah. Mengembalikan teks error, atau '' jika bentuknya layak.
    validateData: function (d) {
      if (!d || typeof d !== 'object' || Array.isArray(d)) return 'Isi file bukan data progres JKM.';
      if (d.version !== 1 && d.version !== 2 && d.version !== 3) return 'Versi data tidak dikenali.';
      if (!Number.isFinite(Number(d.level))) return 'Data level tidak valid.';
      if (d.items !== undefined && (typeof d.items !== 'object' || d.items === null)) return 'Data inventory tidak valid.';
      return '';
    },
    // Menghasilkan data bersih berskema tetap; semua angka dibatasi, semua id disaring.
    sanitizeData: function (d) {
      const num = function (v, lo, hi, def) { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def; };
      const out = { version: 3 };
      out.profileName = (typeof d.profileName === 'string' ? d.profileName.replace(/[<>&"']/g, '').trim().slice(0, 24) : '') || 'Petualang JKM';
      out.level = Math.floor(num(d.level, 1, MAX_LEVEL, 1));
      out.exp = Math.floor(num(d.exp, 0, 1e9, 0));
      out.hp = Math.floor(num(d.hp, 0, 1e6, 0)); out.mp = Math.floor(num(d.mp, 0, 1e6, 0));
      const fus = [];
      const addF = function (id) { if (parseFusionId(id) && fus.indexOf(id) < 0) fus.push(id); };
      if (Array.isArray(d.fusions)) d.fusions.forEach(addF);
      if (d.fusionElements && typeof d.fusionElements === 'object') Object.keys(d.fusionElements).forEach(addF);
      out.fusions = fus;
      out.fusionActive = [];   // save lama tidak punya field ini -> diisi otomatis saat dimuat
      if (Array.isArray(d.fusionActive)) d.fusionActive.forEach(function (id) { if (typeof id === 'string' && fus.indexOf(id) >= 0 && out.fusionActive.indexOf(id) < 0 && out.fusionActive.length < 3) out.fusionActive.push(id); });
      out.story = (J.Story && J.Story.sanitize) ? J.Story.sanitize(d.story) : null;
      out.items = {};
      if (d.items && typeof d.items === 'object') Object.keys(d.items).forEach(function (k) {
        if (BASE_ITEM_IDS.indexOf(k) < 0 && fus.indexOf(k) < 0) return;
        const v = Number(d.items[k]); if (Number.isFinite(v)) out.items[k] = Math.floor(Math.max(0, Math.min(1e9, v)));
      });
      out.element = (typeof d.element === 'string' && (['fire', 'water', 'earth', 'wind', 'lightning', 'ice'].indexOf(d.element) >= 0 || fus.indexOf(d.element) >= 0 || (['shadow','light','duality','avoltra','blizzard'].indexOf(d.element) >= 0 && out.story && out.story.el && out.story.el[d.element]))) ? d.element : 'fire';
      out.bossDefeats = {};
      if (d.bossDefeats && typeof d.bossDefeats === 'object') Object.keys(d.bossDefeats).forEach(function (k) { const t = Number(d.bossDefeats[k]); if (/^[a-z]{1,16}$/.test(k) && Number.isFinite(t) && t > 0) out.bossDefeats[k] = t; });
      out.bosses = [];
      if (Array.isArray(d.bosses)) d.bosses.forEach(function (b) { if (typeof b === 'string' && /^boss_[a-z]{1,16}$/.test(b) && out.bosses.indexOf(b) < 0 && out.bosses.length < 12) out.bosses.push(b); });
      out.quests = [];
      if (Array.isArray(d.quests)) d.quests.slice(0, 12).forEach(function (q) {
        const ok = q && ['locked', 'available', 'active', 'ready', 'done'].indexOf(q.state) >= 0;
        out.quests.push(ok ? { state: q.state, progress: Math.floor(num(q.progress, 0, 1000, 0)) } : null);
      });
      if (d.pos && typeof d.pos === 'object' && Number.isFinite(Number(d.pos.x)) && Number.isFinite(Number(d.pos.z))) {
        out.pos = { x: num(d.pos.x, -2000, 2000, 0), z: num(d.pos.z, -2000, 2000, 0) };
      }
      return out;
    },
    applyClean: function (c) {
      this.profileName = c.profileName;
      if (J.Story && J.Story.load) { J.Story.load(c.story); J.Story.unlockEls(); }
      this.level = c.level; this.recalc();
      this.exp = Math.min(this.expNext - 1, c.exp);
      this.hp = c.hp > 0 ? Math.min(this.maxHp, Math.max(1, c.hp)) : this.maxHp;
      this.mp = c.mp > 0 ? Math.min(this.maxMp, c.mp) : this.maxMp;
      Inventory.fusionActive = [];
      c.fusions.forEach(function (id) { const p = parseFusionId(id); if (p) Inventory.makeFusion(p[0], p[1]); });
      // Slot aktif: pakai yang tersimpan; save lama -> elemen fusion yang sedang dipakai lebih dulu, sisanya urut terbuka.
      Inventory.fusionActive = c.fusionActive.length ? c.fusionActive.slice() : (c.element && c.element.indexOf('fusion_') === 0 && c.fusions.indexOf(c.element) >= 0 ? [c.element] : []);
      Inventory.normalizeFusions();
      Object.keys(c.items).forEach(function (k) { if (k in Inventory.items || ELEMENTS[k]) Inventory.items[k] = c.items[k]; });
      this.savedElement = ELEMENTS[c.element] && (c.element.indexOf('fusion_') !== 0 || Inventory.isActiveFusion(c.element)) ? c.element : 'fire';
      this.defeatedBosses = {}; c.bosses.forEach(function (b) { Stats.defeatedBosses[b] = true; });
      if (J.Bosses && J.Bosses.loadDefeats) J.Bosses.loadDefeats(c.bossDefeats);
      this.pendingQuests = c.quests;
      this.lastPos = c.pos ? { x: c.pos.x, z: c.pos.z } : null;
    },
    loadLocal: function () {
      try {
        const raw = localStorage.getItem(SAVE_KEY); if (!raw) return false;
        const d = JSON.parse(raw); if (this.validateData(d)) return false;
        this.applyClean(this.sanitizeData(d)); return true;
      } catch (e) { console.warn('Gagal memuat progres:', e); return false; }
    },
    exportString: function () {
      const st = J.Quality ? J.Quality.settings : null;
      return JSON.stringify({ game: 'JKM_ELEMENTAL_WORLD', format: 2, exportedAt: new Date().toISOString(), data: this.buildPayload(), settings: st ? { quality: st.quality, camera: st.camera, music: st.music, sfx: st.sfx } : undefined }, null, 1);
    },
    // Tahap 1: periksa data TANPA menulis apa pun. Mengembalikan ringkasan untuk konfirmasi pemain.
    inspectImport: function (text) {
      if (typeof text !== 'string' || !text.trim()) return { ok: false, msg: 'Kolom masih kosong. Tempel data cadangan atau pilih file cadangan.' };
      if (text.length > 300000) return { ok: false, msg: 'Data terlalu besar, sepertinya bukan file cadangan JKM.' };
      let obj; try { obj = JSON.parse(text); } catch (e) { return { ok: false, msg: 'Data bukan format yang benar. Pastikan seluruh teks cadangan ikut tertempel, dari tanda { sampai }.' }; }
      if (!obj || typeof obj !== 'object') return { ok: false, msg: 'Isi data tidak dikenali.' };
      const d = obj.game === 'JKM_ELEMENTAL_WORLD' && obj.data ? obj.data : obj;
      const err = this.validateData(d); if (err) return { ok: false, msg: 'Data tidak cocok dengan game ini: ' + err };
      const clean = this.sanitizeData(d);
      return { ok: true, clean: clean, settings: obj.settings, name: clean.profileName, level: clean.level, exp: clean.exp, gold: (clean.items && clean.items.gold) || 0 };
    },
    // Tahap 2: tulis ke penyimpanan setelah pemain mengonfirmasi. Halaman harus dimuat ulang setelahnya.
    commitImport: function (res) {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(res.clean));
        const st = res.settings;
        if (st && typeof st === 'object' && J.Quality) {
          const num = (v, lo, hi, def) => { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : def; };
          const cur = J.Quality.settings;
          localStorage.setItem(J.Quality.KEY, JSON.stringify({ quality: J.Quality.levels[st.quality] ? st.quality : cur.quality, camera: num(st.camera, 0.001, 0.02, cur.camera), music: num(st.music, 0, 1, cur.music), sfx: num(st.sfx, 0, 1, cur.sfx) }));
        }
      } catch (e) { return { ok: false, msg: 'Gagal menulis ke penyimpanan perangkat (penyimpanan penuh atau diblokir).' }; }
      this.importing = true;
      return { ok: true, name: res.clean.profileName, level: res.clean.level };
    },
    importString: function (text) {
      const r = this.inspectImport(text); if (!r.ok) return r; return this.commitImport(r);
    },

    recalc: function () {
      const l = this.level - 1;
      this.maxHp = 100 + l * 18;
      this.maxMp = 60 + l * 8;
      this.atk = 12 + l * 3;
      this.def = 5 + l * 1.5;
      this.crit = Math.min(0.3, 0.08 + l * 0.005);
      /* V2.1.0: kurva EXP progresif (Lv1-10 tetap seperti lama, lalu makin berat; Lv30 tetap maksimum) */
      this.expNext = Math.round((50 + l * 40) * (l <= 10 ? 1 : 1 + 0.09 * Math.pow(l - 10, 1.55)) / 10) * 10;
    },

    effDef: function () { return this.def * (Combat.buff ? Combat.buff.defMul : 1); },

    /* V2.1.0: EXP monster: makin tinggi level makin kecil untuk monster biasa + penalti farming cepat (boss tidak dikurangi) */
    killLog: [],
    expFor: function (m) {
      const base = m.def.exp || 0; if (m.def.boss || m.def.sb) return base;
      const now = (J && J.Game ? J.Game.time : 0) || performance.now() / 1000; this.killLog = this.killLog.filter(function (t) { return now - t < 90; }); this.killLog.push(now);
      const lv = this.level, mulLv = lv <= 10 ? 1 : Math.max(0.25, 1 - 0.045 * (lv - 10)), k = this.killLog.length, mulFarm = k > 25 ? 0.35 : k > 12 ? 0.6 : 1;
      return Math.max(1, Math.round(base * mulLv * mulFarm));
    },
    addExp: function (n) {
      if (this.level >= MAX_LEVEL) return;
      this.exp += n;
      let up = false;
      while (this.exp >= this.expNext && this.level < MAX_LEVEL) {
        this.exp -= this.expNext;
        this.level++;
        this.recalc();
        up = true;
      }
      if (this.level >= MAX_LEVEL) this.exp = 0;
      if (up) {
        this.hp = this.maxHp;
        this.mp = this.maxMp;
        UI.banner('LEVEL UP!  Lv ' + this.level);
        UI.toast('HP, MP, ATK, DEF naik. HP dan MP pulih penuh.', 'good');
        FX.ring(Player.pos, 4.5, 0xffe14a, 0.9, 'expand');
        FX.burst(Player.pos, 0xffe14a, 16, 6, 0.9);
      }
    },

    heal: function (n) {
      const before = this.hp;
      this.hp = Math.min(this.maxHp, this.hp + n);
      const real = Math.round(this.hp - before);
      if (real > 0) Labels.floater(Player.pos, 2.3, '+' + real, 'heal');
    },

    hurt: function (raw) {
      if (this.dead || this.iframe > 0) return;
      const amt = Math.max(1, Math.round(raw * 20 / (20 + this.effDef())));
      this.hp -= amt;
      if(AudioManager)AudioManager.effect('hit');
      this.iframe = 0.35;
      this.lastHurt = Game.time;
      UI.flash();
      Labels.floater(Player.pos, 2.3, '-' + amt, 'hurt');
      if (this.hp <= 0) { this.hp = 0; this.die(); }
    },

    die: function () {
      if (Arena.active) { this.hp = 0; this.dead = true; Combat.dash = null; Input.attackHeld = false; if (J.Arena2) J.Arena2.onPlayerDown(); return; }
      this.dead = true;
      Combat.dash = null;
      Input.attackHeld = false;
      UI.showDeath(true);
    },

    respawn: function () {
      this.dead = false;
      this.hp = this.maxHp;
      this.mp = this.maxMp;
      this.iframe = 1;
      Player.pos.set(0, Game.heightAt(0, 0), 0);
      Player.vy = 0;
      Player.grounded = true;
      UI.showDeath(false);
      FX.ring(Player.pos, 3, 0x9be37a, 0.8, 'expand');
    },

    update: function (dt) {
      this.iframe = Math.max(0, this.iframe - dt);
      if (this.dead) return;
      this.mp = Math.min(this.maxMp, this.mp + (3.5 + this.level * 0.25) * (Combat && ELEMENTS[Combat.element] && Combat.element.indexOf('fusion_') === 0 ? 1.8 : 1) * dt);
      if (Game.time - this.lastHurt > 6) {
        this.hp = Math.min(this.maxHp, this.hp + this.maxHp * 0.008 * dt);
      }
    }
  };

  /* ========================================================
     FX: efek visual ringan (tanpa partikel berat)
     ======================================================== */
  const FX = {
    list: [],

    mat: function (color, opacity) {
      return new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: opacity, depthWrite: false, side: THREE.DoubleSide });
    },

    add: function (obj, life, fn) {
      Game.scene.add(obj);
      this.list.push({ o: obj, life: life, t: 0, fn: fn });
    },

    update: function (dt) {
      for (let i = this.list.length - 1; i >= 0; i--) {
        const f = this.list[i];
        f.t += dt;
        const k = Math.min(1, f.t / f.life);
        f.fn(f.o, k, dt);
        if (f.t >= f.life) {
          Game.scene.remove(f.o);
          f.o.traverse(function (n) { if (n.material) n.material.dispose(); });
          this.list.splice(i, 1);
        }
      }
    },

    ring: function (pos, radius, color, life, mode) {
      const m = new THREE.Mesh(geo.ring, this.mat(color, 0.8));
      m.position.set(pos.x, Game.heightAt(pos.x, pos.z) + 0.2, pos.z);
      this.add(m, life, function (o, k) {
        if (mode === 'telegraph') {
          o.scale.setScalar(radius);
          o.material.opacity = 0.4 + 0.25 * Math.sin(k * 40);
        } else {
          o.scale.setScalar(radius * (0.15 + 0.85 * k));
          o.material.opacity = 0.85 * (1 - k);
        }
      });
    },

    burst: function (pos, color, n, speed, life) {
      n = Math.max(2, Math.round(n * (J.Quality ? J.Quality.cur().particles : 1)));
      const g = new THREE.Group();
      const mat = this.mat(color, 1);
      g.position.set(pos.x, pos.y + 0.9, pos.z);
      for (let i = 0; i < n; i++) {
        const p = new THREE.Mesh(geo.sphere, mat);
        p.scale.setScalar(0.18);
        p.userData.v = new THREE.Vector3(rand(-1, 1), rand(0.2, 1.4), rand(-1, 1)).normalize().multiplyScalar(speed * rand(0.5, 1));
        g.add(p);
      }
      this.add(g, life, function (o, k, dt) {
        for (const c of o.children) {
          c.position.addScaledVector(c.userData.v, dt);
          c.userData.v.y -= 10 * dt;
          c.scale.setScalar(0.18 * (1 - k));
        }
        mat.opacity = 1 - k;
      });
    },

    pillar: function (pos, color, life, height, radius) {
      const gy = Game.heightAt(pos.x, pos.z);
      const m = new THREE.Mesh(geo.cylOpen, this.mat(color, 0.9));
      m.position.set(pos.x, gy + height / 2, pos.z);
      m.scale.set(radius, height, radius);
      this.add(m, life, function (o, k) {
        o.material.opacity = 0.9 * (1 - k);
        o.scale.x = o.scale.z = radius * (1 - 0.6 * k);
      });
    },

    bolt: function (a, b, color, life) {
      const g = new THREE.Group();
      const mat = this.mat(color, 1);
      let prev = a.clone();
      const SEG = 4;
      for (let i = 1; i <= SEG; i++) {
        const next = i === SEG ? b.clone() : new THREE.Vector3().lerpVectors(a, b, i / SEG).add(new THREE.Vector3(rand(-0.5, 0.5), rand(-0.4, 0.4), rand(-0.5, 0.5)));
        const dir = new THREE.Vector3().subVectors(next, prev);
        const len = dir.length();
        if (len > 0.001) {
          const m = new THREE.Mesh(geo.cyl, mat);
          m.position.copy(prev).addScaledVector(dir, 0.5);
          m.quaternion.setFromUnitVectors(UP, dir.normalize());
          m.scale.set(0.09, len, 0.09);
          g.add(m);
        }
        prev = next;
      }
      this.add(g, life, function (o, k) { mat.opacity = 1 - k; });
    },

    drop: function (pos, delay, color) {
      const gy = Game.heightAt(pos.x, pos.z);
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: color, flatShading: true }));
      m.scale.setScalar(2.2);
      this.add(m, Math.max(0.1, delay), function (o, k) {
        o.position.set(pos.x, gy + 1.2 + 18 * (1 - k) * (1 - k), pos.z);
        o.rotation.x += 0.1;
      });
    }
  };

  /* ========================================================
     PHYSICS LITE + DESTRUCTIBLE BLOCKS
     Bukan engine rigid-body penuh: gravitasi, pantulan, dan
     pecahan kubus sederhana yang ramah performa HP.
     ======================================================== */
  const Physics = {
    blocks: [], debris: [], materials: [],
    init: function () {
      const zones = [
        { x: 0, z: 420, color: 0x55b9b0 },
        { x: 0, z: -420, color: 0xc9e8f4 },
        { x: 420, z: 0, color: 0x9d5b42 },
        { x: 420, z: -420, color: 0xb8a8e8 }
      ];
      zones.forEach((zone, zi) => {
        const mat = new THREE.MeshLambertMaterial({ color: zone.color, flatShading: true });
        this.materials.push(mat);
        for (let i = 0; i < 9; i++) {
          const x = zone.x + ((i % 3) - 1) * 4.2 + rand(-0.5,0.5);
          const z = zone.z + (Math.floor(i / 3) - 1) * 4.2 + rand(-0.5,0.5);
          const y = Game.heightAt(x,z);
          if (y < 0) continue;
          const size = 0.9 + rand(0,0.45);
          const mesh = new THREE.Mesh(new THREE.BoxGeometry(size,size,size), mat);
          mesh.position.set(x,y+size*0.5,z);
          mesh.rotation.y = rand(0,Math.PI);
          mesh.userData.baseSize = size;
          Game.scene.add(mesh);
          this.blocks.push({ mesh, x, z, y, size, active: true, material: mat });
        }
      });
    },
    breakAt: function (center, radius, force) {
      let broken = 0;
      for (let i=this.blocks.length-1;i>=0;i--) {
        const b=this.blocks[i];
        if (!b.active || Math.hypot(b.x-center.x,b.z-center.z)>radius) continue;
        b.active=false; Game.scene.remove(b.mesh);
        const count=3;
        for(let n=0;n<count;n++) {
          if(this.debris.length>=90) break;
          const size=b.size*(0.22+Math.random()*0.16);
          const piece=new THREE.Mesh(new THREE.BoxGeometry(size,size,size),b.material);
          piece.position.copy(b.mesh.position);
          piece.rotation.set(rand(0,6.28),rand(0,6.28),rand(0,6.28));
          Game.scene.add(piece);
          this.debris.push({
            mesh:piece, vx:rand(-1,1)*(force||7), vy:rand(2,5)+(force||7)*0.18,
            vz:rand(-1,1)*(force||7), spin:rand(-5,5), life:2.4, bounce:0
          });
        }
        broken++;
      }
      return broken;
    },
    update: function (dt) {
      for(let i=this.debris.length-1;i>=0;i--) {
        const d=this.debris[i], p=d.mesh.position;
        d.life-=dt; d.vy-=18*dt;
        p.x+=d.vx*dt; p.y+=d.vy*dt; p.z+=d.vz*dt;
        d.mesh.rotation.x+=d.spin*dt; d.mesh.rotation.y+=d.spin*0.7*dt;
        const ground=Game.heightAt(p.x,p.z)+0.12;
        if(p.y<ground) {
          p.y=ground; d.vy=Math.abs(d.vy)*0.28; d.vx*=0.72; d.vz*=0.72;
          d.bounce++;
          if(Math.abs(d.vy)<1.1 || d.bounce>3) d.vy=0;
        }
        if(d.life<=0) {
          Game.scene.remove(d.mesh);
          if(d.mesh.geometry)d.mesh.geometry.dispose();
          this.debris.splice(i,1);
        }
      }
    }
  };

  /* ========================================================
     LABELS: nama NPC, bar HP monster, angka damage melayang
     ======================================================== */
  const Labels = {
    layer: null, v: new THREE.Vector3(), floaters: [],

    init: function () { this.layer = $('labels'); },

    make: function (cls, html) {
      const d = document.createElement('div');
      d.className = 'wl ' + cls;
      d.innerHTML = html;
      this.layer.appendChild(d);
      return d;
    },

    place: function (el, x, y, z) {
      this.v.set(x, y, z).project(Game.camera);
      if (this.v.z > 1 || this.v.z < -1) { el.style.display = 'none'; return false; }
      const sx = (this.v.x * 0.5 + 0.5) * window.innerWidth;
      const sy = (-this.v.y * 0.5 + 0.5) * window.innerHeight;
      el.style.display = 'block';
      el.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px) translate(-50%,-100%)';
      return true;
    },

    floater: function (pos, yOff, text, cls) {
      const el = this.make('fl ' + cls, text);
      this.floaters.push({ el: el, x: pos.x + rand(-0.3, 0.3), y: pos.y + yOff, z: pos.z + rand(-0.3, 0.3), t: 0 });
      if (this.floaters.length > 30) { const old = this.floaters.shift(); old.el.remove(); }
    },

    refresh: function (dt) {
      // NPC
      for (const n of NPCs.list) {
        const d = Math.hypot(n.pos.x - Player.pos.x, n.pos.z - Player.pos.z);
        if (d > 24) { n.label.style.display = 'none'; continue; }
        const mk = n.marker ? n.marker() : '';
        if (n._mk !== mk) { n.qm.textContent = mk; n._mk = mk; }
        this.place(n.label, n.pos.x, n.pos.y + 2.9, n.pos.z);
      }
      // Monster
      for (const m of Monsters.list) {
        const d = Math.hypot(m.pos.x - Player.pos.x, m.pos.z - Player.pos.z);
        if (m.dead || d > 22) { m.label.style.display = 'none'; continue; }
        const pct = Math.max(0, m.hp / m.maxHp * 100).toFixed(0) + '%';
        if (m._pct !== pct) { m.bar.style.width = pct; m._pct = pct; }
        this.place(m.label, m.pos.x, m.pos.y + m.def.labelY, m.pos.z);
      }
      // Angka damage
      for (let i = this.floaters.length - 1; i >= 0; i--) {
        const f = this.floaters[i];
        f.t += dt;
        f.y += dt * 1.4;
        if (f.t > 0.95) { f.el.remove(); this.floaters.splice(i, 1); continue; }
        if (this.place(f.el, f.x, f.y, f.z)) f.el.style.opacity = String(1 - f.t * f.t);
      }
    }
  };

  /* ========================================================
     QUEST
     ======================================================== */
  const QUEST_DEFS = [
    {
      id: 'talk', name: 'Salam dari Penduduk', kind: 'talk', target: 'mira', need: 1,
      desc: 'Temui Mira, penduduk desa, dan sampaikan salam dari Tetua Arga.',
      exp: 30, items: { gold: 10 },
      offer: 'Selamat datang, anak muda. Pulau ini sedang tidak tenang, tapi sebelum bertarung, kenalilah penduduknya.\nMaukah kau menyampaikan salamku kepada Mira?',
      accept: 'Terima kasih. Mira tinggal di sekitar desa ini. Cari namanya di atas kepalanya.',
      remind: 'Mira masih menunggu salamku. Cari penduduk bernama Mira di sekitar desa.',
      ready: 'Mira sudah menceritakannya padaku. Kau anak yang sopan. Terimalah hadiah kecil ini.'
    },
    {
      id: 'slime', name: 'Basmi Slime', kind: 'kill', target: 'slime', need: 3,
      desc: 'Kalahkan 3 Slime yang merusak ladang desa.',
      exp: 60, items: { gold: 25, potion: 1 },
      offer: 'Sekarang kau sudah kenal desa kami. Ada masalah lain: slime merusak ladang di luar desa.\nTolong kalahkan 3 slime. Slime lemah terhadap Api.',
      accept: 'Bagus! Slime berkeliaran di sekitar desa. Gunakan elemen Api, mereka tidak tahan panas.',
      remind: 'Slime-slime itu masih berkeliaran. Kalahkan 3 ekor, lalu kembali padaku.',
      ready: 'Ladang kami aman lagi berkat dirimu. Ini upahmu, dan sebotol ramuan untuk perjalanan.'
    },
    {
      id: 'fire', name: 'Api di Perbukitan', kind: 'kill', target: 'imp', need: 1,
      desc: 'Kalahkan Ember Imp, monster api yang berkeliaran jauh dari desa.',
      exp: 120, items: { gold: 50, fire: 1 },
      offer: 'Ada yang lebih berbahaya: Ember Imp, monster api, menyebarkan panas dari perbukitan jauh dari desa.\nIa menembakkan bola api. Elemen Es atau Air akan sangat membantu.',
      accept: 'Hati-hati. Jaga jarak dan jangan sampai HP-mu habis. Ramuan bisa dibeli di Pak Dago.',
      remind: 'Ember Imp masih membakar perbukitan. Kalahkan satu ekor lalu kembali.',
      ready: 'Kau mengalahkan monster api itu! Pulau ini aman berkatmu. Terimalah hadiah terbesarku.'
    }
  ];

  const Quests = {
    list: [],

    init: function () {
      this.list = QUEST_DEFS.map(function (d, i) { return { def: d, state: i === 0 ? 'available' : 'locked', progress: 0 }; });
      const saved = Stats.pendingQuests;
      if (Array.isArray(saved)) this.list.forEach(function (q, i) {
        const s = saved[i]; if (!s) return;
        q.state = s.state; q.progress = Math.min(s.progress, q.def.need || s.progress);
      });
    },

    current: function () { return this.list.find(function (q) { return q.state !== 'done'; }) || null; },
    get: function (id) { return this.list.find(function (q) { return q.def.id === id; }); },

    start: function (id) {
      const q = this.get(id);
      if (!q || q.state !== 'available') return;
      q.state = 'active';
      q.progress = 0;
      UI.toast('Misi diterima: ' + q.def.name, 'quest');
    },

    progressQuest: function (q, n) {
      q.progress = Math.min(q.def.need, q.progress + n);
      if (q.progress >= q.def.need) {
        q.state = 'ready';
        UI.toast('Misi selesai! Kembali ke Tetua Arga', 'quest');
      } else {
        UI.toast(q.def.name + ': ' + q.progress + '/' + q.def.need, 'quest');
      }
    },

    onKill: function (typeId) {
      for (const q of this.list) {
        if (q.state === 'active' && q.def.kind === 'kill' && q.def.target === typeId) this.progressQuest(q, 1);
      }
    },

    onTalk: function (npcId) {
      for (const q of this.list) {
        if (q.state === 'active' && q.def.kind === 'talk' && q.def.target === npcId) this.progressQuest(q, 1);
      }
    },

    complete: function (id) {
      const q = this.get(id);
      if (!q || q.state !== 'ready') return '';
      q.state = 'done';
      const parts = ['+' + q.def.exp + ' EXP'];
      for (const k in q.def.items) {
        Inventory.add(k, q.def.items[k]);
        parts.push('+' + q.def.items[k] + ' ' + ITEM_DEFS[k].name);
      }
      Stats.addExp(q.def.exp);
      const i = this.list.indexOf(q);
      if (this.list[i + 1]) this.list[i + 1].state = 'available';
      UI.toast('Misi tuntas: ' + q.def.name, 'quest');
      return 'Hadiah: ' + parts.join(', ');
    },

    // Teks untuk quest tracker
    tracker: function () {
      const q = this.current();
      if (!q) return { name: 'Semua misi selesai', desc: 'Jelajahi pulau dan berburu monster untuk EXP.', prog: '' };
      if (q.state === 'available') return { name: q.def.name, desc: 'Misi baru tersedia. Bicara dengan Tetua Arga.', prog: '' };
      if (q.state === 'ready') return { name: q.def.name, desc: 'Misi selesai. Kembali ke Tetua Arga untuk hadiah.', prog: q.progress + '/' + q.def.need };
      let prog = q.progress + '/' + q.def.need;
      if (q.def.kind === 'kill') {
        let best = -1;
        for (const m of Monsters.list) {
          if (m.dead || m.def.id !== q.def.target) continue;
          const d = Math.hypot(m.pos.x - Player.pos.x, m.pos.z - Player.pos.z);
          if (best < 0 || d < best) best = d;
        }
        if (best >= 0) prog += '  (terdekat ' + Math.round(best) + ' m)';
      } else if (q.def.kind === 'talk') {
        const n = NPCs.byId(q.def.target);
        if (n) prog += '  (' + n.name + ' ' + Math.round(Math.hypot(n.pos.x - Player.pos.x, n.pos.z - Player.pos.z)) + ' m)';
      }
      return { name: q.def.name, desc: q.def.desc, prog: prog };
    }
  };

  /* ========================================================
     Penempatan: cari titik datar yang bebas dari pohon/batu
     ======================================================== */
  function findFreeSpot(x, z, clear) {
    for (let r = 0; r <= 24; r += 2) {
      const steps = r === 0 ? 1 : 10;
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        const h = Game.heightAt(px, pz) - ((J.World.nearestIsland(px, pz).island.baseHeight) || 0);   // relatif terhadap dasar pulau (Pulau Langit ada di ketinggian ~55)
        if (h < 1.3 || h > 10) continue;
        let ok = true;
        for (const c of Game.colliders) {
          if (Math.hypot(c.x - px, c.z - pz) < c.r + clear) { ok = false; break; }
        }
        if (ok) return { x: px, z: pz };
      }
    }
    return { x: x, z: z };
  }

  /* ========================================================
     MODEL HUMANOID untuk NPC (low poly)
     ======================================================== */
  function humanoid(o) {
    const lam = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
    const bx = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); return b; };
    const skin = lam(o.skin || 0xf0c8a0), shirt = lam(o.shirt), pants = lam(o.pants || 0x4a4036), hair = lam(o.hair || 0x3a2a1a), dark = lam(0x111111);
    const g = new THREE.Group(); let legL = null, legR = null;
    const body = new THREE.Group();
    g.add(body);
    body.add(bx(0.76, 0.9, 0.42, shirt, 0, 1.15, 0));
    body.add(bx(0.48, 0.48, 0.48, skin, 0, 1.86, 0));
    body.add(bx(0.07, 0.07, 0.04, dark, -0.1, 1.9, 0.25));
    body.add(bx(0.07, 0.07, 0.04, dark, 0.1, 1.9, 0.25));
    if (o.hat !== 'helmet' && o.hat !== 'straw' && o.hat !== 'wizard') body.add(bx(0.52, 0.16, 0.52, hair, 0, 2.14, -0.02));
    if (o.beard) body.add(bx(0.4, 0.34, 0.12, lam(0xeeeeee), 0, 1.58, 0.22));
    if (o.hat === 'helmet') {
      body.add(bx(0.56, 0.24, 0.56, lam(0x8e949c), 0, 2.15, 0));
      body.add(bx(0.1, 0.3, 0.4, lam(0xc83a3a), 0, 2.38, -0.05));
    }
    if (o.hat === 'straw') {
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.06, 8), lam(0xd9b45a)); brim.position.set(0, 2.12, 0); body.add(brim);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.26, 8), lam(0xd9b45a)); top.position.set(0, 2.27, 0); body.add(top);
    }
    if (o.hat === 'wizard') {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.8, 6), lam(0x6a4aa8)); cone.position.set(0, 2.5, 0); body.add(cone);
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.05, 8), lam(0x6a4aa8)); brim.position.set(0, 2.12, 0); body.add(brim);
    }
    if (o.skirt) g.add(bx(0.95, 0.55, 0.6, shirt, 0, 0.62, 0));
    else {
      legL = new THREE.Group(); legL.position.set(-0.18, 0.76, 0); legL.add(bx(0.28, 0.75, 0.3, pants, 0, -0.38, 0)); g.add(legL);
      legR = new THREE.Group(); legR.position.set(0.18, 0.76, 0); legR.add(bx(0.28, 0.75, 0.3, pants, 0, -0.38, 0)); g.add(legR);
    }
    if (o.scarf) body.add(bx(0.82, 0.16, 0.5, lam(o.scarf), 0, 1.66, 0));
    if (o.apron) body.add(bx(0.6, 0.7, 0.05, lam(o.apron), 0, 1.0, 0.24));
    if (o.belt) body.add(bx(0.8, 0.1, 0.46, lam(o.belt), 0, 0.78, 0));
    if (o.pads) { body.add(bx(0.36, 0.2, 0.4, lam(o.pads), -0.52, 1.64, 0)); body.add(bx(0.36, 0.2, 0.4, lam(o.pads), 0.52, 1.64, 0)); }
    if (o.goggles) { body.add(bx(0.5, 0.12, 0.06, lam(0x3a3a4a), 0, 2.0, 0.26)); body.add(bx(0.14, 0.12, 0.05, lam(0x7be7ff), -0.12, 2.0, 0.3)); body.add(bx(0.14, 0.12, 0.05, lam(0x7be7ff), 0.12, 2.0, 0.3)); }
    if (o.longHair) body.add(bx(0.5, 0.9, 0.12, hair, 0, 1.6, -0.3));
    if (o.crown) { for (let i = 0; i < 4; i++) body.add(bx(0.08, 0.2, 0.08, lam(0xffd84a), -0.18 + i * 0.12, 2.32, 0)); }
    if (o.orbs) { const ob = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: o.orbs })); ob.position.set(0.7, 2.0, 0); g.add(ob); g.userData.orb = ob; }
    const armL = new THREE.Group(); armL.position.set(-0.5, 1.52, 0); armL.add(bx(0.22, 0.72, 0.24, skin, 0, -0.36, 0)); g.add(armL);
    const armR = new THREE.Group(); armR.position.set(0.5, 1.52, 0); armR.add(bx(0.22, 0.72, 0.24, skin, 0, -0.36, 0)); g.add(armR);
    if (o.staff) {
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 5), lam(0x6b4a2f)); staff.position.set(0, -0.6, 0.15); armR.add(staff);
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 0), new THREE.MeshBasicMaterial({ color: 0x7be7ff })); orb.position.set(0, 0.65, 0.15); armR.add(orb);
      armR.rotation.x = -0.3;
    }
    if (o.spear) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.8, 5), lam(0x6b4a2f)); sp.position.set(0.05, -0.2, 0.1); armR.add(sp);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.4, 5), lam(0xcfd6dc)); tip.position.set(0.05, 1.35, 0.1); armR.add(tip);
    }
    if (o.backpack) body.add(bx(0.55, 0.7, 0.35, lam(0x7a4a22), 0, 1.2, -0.38));
    if (o.cape) body.add(bx(0.7, 1.0, 0.08, lam(o.cape), 0, 1.1, -0.26));
    if (o.book) armL.add(bx(0.3, 0.05, 0.4, lam(0x8a3a2a), 0, -0.7, 0.2));
    if (o.hammer) { const hm = bx(0.4, 0.3, 0.3, lam(0x8e949c), 0, 0.6, 0.1); armR.add(bx(0.07, 1.2, 0.07, lam(0x6b4a2f), 0, 0, 0.1), hm); }
    return { group: g, armL: armL, armR: armR, body: body, legL: legL, legR: legR };
  }

  /* ========================================================
     DIALOG NPC (data-driven: node = {text, choices:[{label, run}]})
     ======================================================== */
  const MIRA_TALK = [
    'Hai! Aku Mira. Tekan tombol elemen di bagian bawah layar untuk berganti kekuatan. Setiap monster punya kelemahan elemen, lihat tulisan "Lemah" di atas kepalanya.',
    'Slime benci panas, tapi bagus kalau kau juga membawa Ramuan HP. Pak Dago menjualnya.',
    'Di hutan jauh dari sini ada golem batu. Katanya Air atau Angin bisa mengikis tubuhnya.',
    'Kalau mana habis, jangan panik. Mana pulih sendiri, dan serangan biasa tidak memakai mana.'
  ];
  let miraIdx = 0;
  let guardLastHeal = -999;

  function closeNode(text) { return { text: text, choices: [{ label: 'Tutup' }] }; }

  const ISLAND_LBL = { home: 'Pulau Awal', forest: 'Pulau Hutan', reef: 'Pulau Karang', snow: 'Pulau Salju', volcano: 'Pulau Gunung Api', sky: 'Pulau Langit' };
  const INFO = {
    pulau: function () { return 'Ada 6 pulau: Awal (tempat kita), Hutan, Karang, Salju, Gunung Api, dan Langit. Tiap pulau punya monster, anak buah boss, dan satu boss penjaga. Peta ada di tombol PETA.'; },
    monster: function () { return 'Setiap pulau dijaga 6 anak buah boss: 4 Normal, 1 Elite, 1 Guardian. Lihat tulisan "Lemah" di atas kepala mereka lalu pilih elemen yang tepat. Elite dan Guardian jauh lebih kuat dan punya skill khusus.'; },
    boss: function () { const o = []; const D = J.Bosses && J.Bosses.DEFS; if (D) for (const k in D) o.push((ISLAND_LBL[k] || k) + ': ' + D[k].title); return 'Boss punya 3 fase dan makin ganas tiap fase. Mereka bangkit lagi setelah 5 menit. Daftar penguasa: ' + o.join('; ') + '.'; },
    fusion: function () { return 'Fusion lahir dari menggabungkan 2 Inti elemen di menu TAS. Pindah dari elemen dasar ke Fusion menyedot mana hingga tersisa 1, jadi isi mana dulu (minimal sekitar 35%). Fusion yang belum dibuka terkunci di tab FUSION.'; },
    tips: function () { return 'Tips: hindari lingkaran/garis merah di tanah, itu tanda serangan. Dash/berpindah arah memutus kejaran. Pakai ultimate saat musuh berkumpul. Aktifkan bidik (+) di Pengaturan untuk serangan lurus yang akurat.'; }
  };
  function infoMenu(text, back) {
    return { text: text, choices: [
      { label: 'Tentang pulau', run: function () { return infoMenu(INFO.pulau()); } },
      { label: 'Monster', run: function () { return infoMenu(INFO.monster()); } },
      { label: 'Boss', run: function () { return infoMenu(INFO.boss()); } },
      { label: 'Fusion', run: function () { return infoMenu(INFO.fusion()); } },
      { label: 'Tips bertarung', run: function () { return infoMenu(INFO.tips()); } },
      { label: 'Tutup' }
    ] };
  }
  const NPC_DEFS = [
    {
      id: 'elder', name: 'Tetua Arga', role: 'Pemberi Quest', x: 9, z: 6,
      look: { shirt: 0x6a4aa8, pants: 0x4a3a6a, hair: 0xeeeeee, beard: true, hat: 'wizard', staff: true, scarf: 0xd9b45a, belt: 0x3a2a1a, book: true },
      marker: function () {
        const q = Quests.current();
        if (!q) return '';
        return q.state === 'available' ? '!' : (q.state === 'ready' ? '?' : '');
      },
      dialog: function () {
        const q = Quests.current();
        if (!q) return closeNode('Kau sudah membantu desa ini lebih dari yang kuharapkan, Pahlawan Elemen. Terus berlatih dan jelajahi pulau ini!');
        if (q.state === 'available') {
          return {
            text: q.def.offer,
            choices: [
              { label: 'Terima Misi', run: function () { Quests.start(q.def.id); return closeNode(q.def.accept); } },
              { label: 'Nanti saja' }
            ]
          };
        }
        if (q.state === 'active') return closeNode(q.def.remind);
        return {
          text: q.def.ready,
          choices: [{
            label: 'Terima Hadiah',
            run: function () {
              const res = Quests.complete(q.def.id);
              const next = Quests.current();
              return closeNode(res + (next ? '\n\nAku punya misi lain untukmu. Bicara lagi denganku.' : '\n\nSemua misiku sudah selesai. Terima kasih, Pahlawan.'));
            }
          }]
        };
      }
    },
    {
      id: 'mira', name: 'Mira', role: 'Penduduk', x: 5, z: -9,
      look: { shirt: 0x4aa86a, hair: 0x7a3a1a, skirt: true, longHair: true, apron: 0xf4f0e0, scarf: 0xffd84a },
      marker: function () {
        const q = Quests.get('talk');
        return q && q.state === 'active' ? '!' : '';
      },
      dialog: function () {
        const q = Quests.get('talk');
        if (q && q.state === 'active') {
          Quests.onTalk('mira');
          return closeNode('Oh, Tetua Arga mengirim salam? Sampaikan salamku kembali padanya! Dia orang baik, tapi suka sekali memberi tugas.');
        }
        const t = MIRA_TALK[miraIdx % MIRA_TALK.length];
        miraIdx++;
        return closeNode(t);
      }
    },
    {
      id: 'bram', name: 'Kapten Bram', role: 'Penjaga', x: -9, z: 7,
      look: { shirt: 0x6b7480, pants: 0x3a3f48, hat: 'helmet', spear: true, cape: 0xc83a3a, pads: 0x8e949c, belt: 0x3a2a1a },
      marker: function () { return ''; },
      dialog: function () {
        const self = this;
        return {
          text: 'Aku Kapten Bram, penjaga desa. Slime ada di sekitar desa, monster api di perbukitan jauh, dan golem batu di sisi lain pulau. Jangan lupa mengatur elemenmu sebelum bertarung.',
          choices: [
            {
              label: 'Minta Pemulihan',
              run: function () {
                if (Game.time - guardLastHeal < 20) return closeNode('Kau baru saja kupulihkan. Tunggu sebentar lagi.');
                guardLastHeal = Game.time;
                Stats.hp = Stats.maxHp; Stats.mp = Stats.maxMp;
                FX.ring(Player.pos, 3, 0x6ee07a, 0.8, 'expand');
                return closeNode('Berdirilah tegak. HP dan MP-mu sudah pulih penuh.');
              }
            },
            { label: 'Tutup' }
          ]
        };
      }
    },
    {
      id: 'dago', name: 'Pak Dago', role: 'Pedagang', x: -8, z: -9,
      look: { shirt: 0xd9822a, pants: 0x4a3a2a, hat: 'straw', backpack: true, apron: 0x8a5a2a, hammer: true },
      marker: function () { return ''; },
      dialog: function () { return merchantMenu('Selamat datang! Aku membeli hasil buruan dan menjual ramuan. Apa yang kau butuhkan?'); }
    },
    {
      id: 'orin', name: 'Orin si Pemandu', role: 'Pemandu Pulau', x: 12, z: -6,
      look: { shirt: 0x2a8aa8, pants: 0x2a3a4a, hair: 0x222a33, longHair: true, goggles: true, scarf: 0xff7a3a, book: true, belt: 0x3a2a1a },
      marker: function () { return ''; },
      dialog: function () { return infoMenu('Halo, aku Orin. Aku mencatat semua tentang dunia ini. Mau tahu apa?'); }
    },
    {
      id: 'lyra', name: 'Lyra Sang Juara', role: 'Penjaga Arena', x: 0, z: -14,
      look: { shirt: 0xf4f0e0, pants: 0x5a3a8a, hair: 0xffd25a, crown: true, cape: 0xb02a3a, pads: 0xffd84a, belt: 0xffd84a, orbs: 0xffd25a },
      marker: function () { return '⚔'; },
      dialog: function () {
        return { text: 'Selamat datang di gerbang Arena! Di sana kau bisa menantang petarung elemen: Beginner, Fighter, Expert, hingga Champion. Posisi dan progres duniamu aman, kau akan kembali ke sini setelah selesai.',
          choices: [ { label: 'Masuk Arena', run: function () { setTimeout(function () { if (window.JKM_openArena) window.JKM_openArena(); }, 50); return null; } }, { label: 'Nanti saja' } ] };
      }
    }
  ];

  function merchantMenu(text) {
    let total = 0;
    for (const id in ITEM_DEFS) if (ITEM_DEFS[id].sell) total += ITEM_DEFS[id].sell * Inventory.count(id);
    return {
      text: text + '\n\nGold-mu: ' + Inventory.count('gold') + '  |  Ramuan: ' + Inventory.count('potion'),
      choices: [
        {
          label: 'Jual semua loot (+' + total + ' Gold)',
          run: function () {
            if (total <= 0) return merchantMenu('Kau belum membawa loot yang bisa kujual. Kalahkan monster dulu!');
            for (const id in ITEM_DEFS) {
              if (ITEM_DEFS[id].sell) { Inventory.items[id] = 0; }
            }
            Inventory.add('gold', total);
            UI.toast('+' + total + ' Gold', 'good');
            return merchantMenu('Transaksi bagus! Aku membayar ' + total + ' Gold.');
          }
        },
        {
          label: 'Beli Ramuan HP (' + POTION_PRICE + ' Gold)',
          run: function () {
            if (Inventory.count('gold') < POTION_PRICE) return merchantMenu('Gold-mu belum cukup untuk membeli ramuan.');
            Inventory.items.gold -= POTION_PRICE;
            Inventory.add('potion', 1);
            UI.toast('Membeli Ramuan HP', 'good');
            return merchantMenu('Satu ramuan untukmu. Pakai lewat menu TAS.');
          }
        },
        { label: 'Tutup' }
      ]
    };
  }

  /* ========================================================
     SISTEM NPC
     ======================================================== */
  const NPCs = {
    list: [], near: null,

    byId: function (id) { return this.list.find(function (n) { return n.id === id; }); },

    init: function () {
      const LV = J.Living;
      if (LV) LV.bind({ NPCs: this, Player: Player, Stats: Stats, Inventory: Inventory, UI: UI, Combat: Combat, Monsters: Monsters, Quests: Quests, Dialog: Dialog, FX: FX, Arena: Arena, pickSpawn: function (isl) { return UI.pickSpawn(isl); }, findFreeSpot: findFreeSpot });
      if (LV) LV.existingIds = NPC_DEFS.map(function (d) { return d.id; });
      const extra = LV ? LV.init() : [];
      for (const d of NPC_DEFS) this.add(d);
      for (const d of extra) { if (!d.x) { const w = d.work || d.home; d.x = w.x; d.z = w.z; } d.marker = d.marker || function () { return ''; }; d.dialog = d.dialog || (function (def) { return function () { const n = NPCs.byId(def.id); return LV.dialog(n); }; })(d); this.add(d); }
    },

    add: function (d) {
      const LV = J.Living;
      const spot = findFreeSpot(d.x, d.z, 1.8);
      const h = LV ? LV.build(d.look, d.id) : humanoid(d.look);
      const npc = {
        id: d.id, name: d.name, role: d.role, def: d, model: h,
        pos: new THREE.Vector3(spot.x, Game.heightAt(spot.x, spot.z), spot.z),
        heading: Math.PI, phase: Math.random() * 6, marker: d.marker, dialog: d.dialog
      };
      h.group.position.copy(npc.pos);
      Game.scene.add(h.group);
      const col = { x: spot.x, z: spot.z, r: 0.55, npc: true };
      Game.colliders.push(col); npc.col = col;
      npc.label = Labels.make('nlabel', '<div class="nname"><span class="qm"></span>' + d.name + '</div><div class="nrole">' + d.role + '</div>');
      npc.qm = npc.label.querySelector('.qm');
      this.list.push(npc);
      if (LV) LV.attach(npc);
      return npc;
    },

    update: function (dt) {
      if (J.Living) J.Living.update(dt);
      if (Arena.active) { this.near = null; return; }
      const pp = Player.pos;
      let best = null, bd = 3.4;
      for (const n of this.list) {
        const d = Math.hypot(pp.x - n.pos.x, pp.z - n.pos.z);
        if (d < bd) { bd = d; best = n; }
      }
      this.near = best;
    },

    interact: function () {
      if (J.Story && J.Story.ready && J.Story.interact()) return;
      if (!this.near || UI.modal || Stats.dead) return;
      Dialog.open(this.near);
    }
  };

  const Dialog = {
    npc: null,

    open: function (npc) {
      this.npc = npc;
      let node = npc.dialog();
      if (J.Living && J.Living.decorate && npc.L) node = J.Living.decorate(npc, node);
      this.show(node);
      UI.setModal('dialog');
    },

    pages: function (t) {
      const out = []; let cur = '';
      t.split(/(?<=[.!?\n])\s+/).forEach(function (sn) { if ((cur + ' ' + sn).length > 150 && cur) { out.push(cur.trim()); cur = sn; } else cur += ' ' + sn; });
      if (cur.trim()) out.push(cur.trim());
      return out.length ? out : [''];
    },
    show: function (node) {
      const npc = this.npc, self = this;
      $('dlgName').textContent = node.who || npc.name;
      $('dlgRole').textContent = node.who ? (node.mood ? '· ' + node.mood : '') : npc.role;
      const box = $('dlgChoices'), txt = $('dlgText');
      clearInterval(this.tw); box.innerHTML = '';
      const pages = this.pages(node.text); let pi = 0;
      const choices = function () {
        box.innerHTML = '';
        node.choices.forEach(function (c) {
          const b = document.createElement('button');
          b.type = 'button'; b.textContent = c.label;
          b.addEventListener('click', function () {
            const next = c.run ? c.run() : null;
            if (next && next.text) self.show(next); else self.close();
          });
          box.appendChild(b);
        });
      };
      const typePage = function () {
        const full = pages[pi]; let k = 0; txt.textContent = ''; box.innerHTML = '';
        const done = function () { clearInterval(self.tw); txt.textContent = full; self.typing = false; box.innerHTML = ''; if (pi < pages.length - 1) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Lanjut ▶'; b.addEventListener('click', function () { pi++; typePage(); }); box.appendChild(b); } else choices(); };
        self.typing = true; self.skip = done;
        const sk = document.createElement('button'); sk.type = 'button'; sk.textContent = 'Lewati ▶'; sk.addEventListener('click', done); box.appendChild(sk);
        self.tw = setInterval(function () { k += 2; txt.textContent = full.slice(0, k); if (k >= full.length) done(); }, 28);
      };
      txt.onclick = function () { if (self.typing && self.skip) self.skip(); };
      typePage();
    },

    close: function () {
      clearInterval(this.tw); this.typing = false;
      this.npc = null;
      UI.setModal(null);
    }
  };

  /* ========================================================
     MONSTER
     ======================================================== */
  function lam(color, emissive) {
    const m = new THREE.MeshLambertMaterial({ color: color, flatShading: true, emissive: emissive || 0x000000 });
    m.userData.be = emissive || 0x000000;
    return m;
  }
  function mbox(w, h, d, mat, x, y, z) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(x, y, z); return b; }

  function buildSlime() {
    const g = new THREE.Group();
    const mat = lam(0x62d65a, 0x0b2a08), eye = lam(0xffffff);
    const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), mat);
    body.position.y = 0.55;
    g.add(body);
    const pivot = new THREE.Group();   // mata ikut squash tubuh
    pivot.position.y = 0.55;
    pivot.add(mbox(0.14, 0.2, 0.08, eye, -0.25, 0.2, 0.68));
    pivot.add(mbox(0.14, 0.2, 0.08, eye, 0.25, 0.2, 0.68));
    g.add(pivot);
    return { group: g, mats: [mat, eye], parts: { body: body, eyes: pivot } };
  }

  function buildImp() {
    const g = new THREE.Group();
    const skin = lam(0xd9381e, 0x551100), flame = lam(0xffa23a, 0xff6a00), eye = lam(0xffee66, 0xffee66), horn = lam(0x2a1a14);
    const body = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), skin);
    body.position.y = 1.0;
    g.add(body);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 5), flame);
    fl.position.y = 1.85;
    g.add(fl);
    g.add(mbox(0.12, 0.12, 0.06, eye, -0.2, 1.1, 0.52));
    g.add(mbox(0.12, 0.12, 0.06, eye, 0.2, 1.1, 0.52));
    const hl = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.35, 4), horn); hl.position.set(-0.32, 1.55, 0); hl.rotation.z = 0.5; g.add(hl);
    const hr = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.35, 4), horn); hr.position.set(0.32, 1.55, 0); hr.rotation.z = -0.5; g.add(hr);
    g.add(mbox(0.2, 0.5, 0.2, skin, -0.7, 0.9, 0.1));
    g.add(mbox(0.2, 0.5, 0.2, skin, 0.7, 0.9, 0.1));
    return { group: g, mats: [skin, flame, eye, horn], parts: { body: body, flame: fl } };
  }

  function buildGolem() {
    const g = new THREE.Group();
    const rock = lam(0x7a756c), dark = lam(0x5b5750), glow = lam(0xff9a3a, 0xff7a10);
    g.add(mbox(1.3, 1.4, 0.9, rock, 0, 1.9, 0));
    g.add(mbox(0.65, 0.6, 0.6, dark, 0, 2.95, 0.05));
    g.add(mbox(0.14, 0.12, 0.06, glow, -0.17, 3.0, 0.36));
    g.add(mbox(0.14, 0.12, 0.06, glow, 0.17, 3.0, 0.36));
    g.add(mbox(0.5, 0.4, 0.5, dark, -0.85, 2.55, 0));
    g.add(mbox(0.5, 0.4, 0.5, dark, 0.85, 2.55, 0));
    const mkLimb = function (w, h, d, mat, x, y) {
      const p = new THREE.Group(); p.position.set(x, y, 0); p.add(mbox(w, h, d, mat, 0, -h / 2, 0)); g.add(p); return p;
    };
    const armL = mkLimb(0.45, 1.4, 0.45, rock, -1.0, 2.35);
    const armR = mkLimb(0.45, 1.4, 0.45, rock, 1.0, 2.35);
    const legL = mkLimb(0.5, 1.2, 0.5, dark, -0.38, 1.2);
    const legR = mkLimb(0.5, 1.2, 0.5, dark, 0.38, 1.2);
    return { group: g, mats: [rock, dark, glow], parts: { armL: armL, armR: armR, legL: legL, legR: legR } };
  }

  const MONSTER_TYPES = {
    slime: {
      id: 'slime', name: 'Slime', build: buildSlime, hp: 40, dmg: 6, speed: 1.6, chaseSpeed: 3.2,
      detect: 11, range: 1.6, atkCd: 1.6, windup: 0.4, leash: 30, patrol: 6, radius: 0.8, hover: 0, labelY: 1.9,
      exp: 15, respawn: 18, weak: 'fire', resist: 'water',
      loot: [{ id: 'core', chance: 0.7, min: 1, max: 1 }], gold: [2, 5]
    },
    imp: {
      id: 'imp', name: 'Ember Imp', build: buildImp, hp: 90, dmg: 12, speed: 2.2, chaseSpeed: 3.6,
      detect: 14, range: 9, atkCd: 2.2, windup: 0.55, leash: 34, patrol: 7, radius: 0.65, hover: 0.5, labelY: 2.9, ranged: true,
      exp: 60, respawn: 35, weak: 'ice', resist: 'fire',
      loot: [{ id: 'fire', chance: 1, min: 1, max: 1 }, { id: 'core', chance: 0.5, min: 1, max: 1 }], gold: [8, 15]
    },
    golem: {
      id: 'golem', name: 'Golem Batu', build: buildGolem, hp: 180, dmg: 18, speed: 1.3, chaseSpeed: 2.4,
      detect: 11, range: 2.6, atkCd: 2.4, windup: 0.8, leash: 32, patrol: 5, radius: 1.15, hover: 0, labelY: 4.1,
      exp: 90, respawn: 40, weak: 'water', resist: 'lightning',
      loot: [{ id: 'stone', chance: 0.8, min: 1, max: 2 }, { id: 'core', chance: 1, min: 1, max: 1 }], gold: [10, 20]
    }
  };

  // Posisi awal (sudut dalam radian, jarak dari tengah pulau)
  const SPAWNS = [
    ['slime', 0.5, 26], ['slime', 0.85, 30], ['slime', 0.25, 34], ['slime', 1.2, 28], ['slime', -0.25, 31], ['slime', 1.0, 22], ['slime', 0.6, 38],
    ['imp', 2.2, 52], ['imp', 2.5, 56], ['imp', 1.95, 58],
    ['golem', -2.2, 48], ['golem', -2.6, 52], ['golem', -1.85, 56], ['golem', -2.4, 40]
  ];

  const Monsters = {
    list: [], projs: [],
    pgeo: null,

    init: function () {
      if (J.Chunks) J.Chunks.bind({ Monsters: this, Player: Player, Arena: Arena });
      for (const s of SPAWNS) {
        const def = MONSTER_TYPES[s[0]];
        const want = findFreeSpot(Math.cos(s[1]) * (s[2] + 18), Math.sin(s[1]) * (s[2] + 18), def.radius + 1);
        this.reg({ kind: 'plain', def: def, x: want.x, z: want.z, poolKey: 'p:' + def.id });
      }
      const remote = [
        { base:'slime', island:Config.islands[1], dx:28, dz:14, name:'Slime Penjaga Rimba', hp:95, dmg:9, weak:'fire', resist:'water', tint:0x3eaa57, loot:[{id:'forestBloom',chance:.85,min:1,max:2}] },
        { base:'imp', island:Config.islands[3], dx:27, dz:18, name:'Frost Imp', hp:165, dmg:16, weak:'fire', resist:'ice', tint:0x65b9d9, loot:[{id:'iceShard',chance:.9,min:1,max:2}] },
        { base:'golem', island:Config.islands[4], dx:-28, dz:16, name:'Magma Golem', hp:310, dmg:25, weak:'water', resist:'fire', tint:0xb85b3d, loot:[{id:'magmaCore',chance:.9,min:1,max:2}] },
        { base:'slime', island:Config.islands[2], dx:25, dz:-18, name:'Slime Karang', hp:125, dmg:12, weak:'lightning', resist:'water', tint:0x48bdb0, loot:[{id:'coralPearl',chance:.9,min:1,max:2}] },
        { base:'imp', island:Config.islands[5], dx:-24, dz:22, name:'Penjaga Aether', hp:245, dmg:22, weak:'earth', resist:'wind', tint:0xb6a4ff, loot:[{id:'skyCrystal',chance:.95,min:1,max:2}] }
      ];
      for (const r of remote) {
        const base=MONSTER_TYPES[r.base], def=Object.assign({},base,{name:r.name,hp:r.hp,dmg:r.dmg,weak:r.weak,resist:r.resist,loot:r.loot,detect:18,leash:48,patrol:8,exp:base.exp+20,respawn:45});
        const spot=findFreeSpot(r.island.x+r.dx,r.island.z+r.dz,base.radius+1);
        this.reg({ kind: 'plain', def: def, x: spot.x, z: spot.z, poolKey: 'r:' + r.name,
          setup: function (mob) { if (mob.mats[0] && mob.mats[0].color) mob.mats[0].color.setHex(r.tint); mob.biome = r.island.biome; } });
        // V1.2.3: pulau lebih luas -> 4 monster biasa tambahan, tersebar relatif terhadap titik tiba (bukan di zona aman / dekat boss)
        const sp = r.island.spawn;
        if (sp) {
          const sa = Math.atan2(sp.dz, sp.dx), R = r.island.radius;
          [[1.2, 0.5], [-1.2, 0.5], [2.0, 0.4], [-2.0, 0.4]].forEach(function (o) {
            const a = sa + o[0], rr = R * o[1];
            const s2 = findFreeSpot(r.island.x + Math.cos(a) * rr, r.island.z + Math.sin(a) * rr, base.radius + 1);
            if (Math.hypot(s2.x - (r.island.x + sp.dx), s2.z - (r.island.z + sp.dz)) < J.Config.safeRadius + 12) return;   // jangan di zona aman
            this.reg({ kind: 'plain', def: def, x: s2.x, z: s2.z, poolKey: 'r:' + r.name,
              setup: function (mob) { if (mob.mats[0] && mob.mats[0].color) mob.mats[0].color.setHex(r.tint); mob.biome = r.island.biome; } });
          }, this);
        }
      }
      // Satu boss unik di setiap pulau. Boss memakai AI monster yang sama,
      // tetapi model diperbesar, HP/damage tinggi, dan inti boss dijamin jatuh.
      const bosses = [
        { island:Config.islands[0], base:'golem', name:'Verdant Colossus', title:'BOSS PULAU AWAL', dx:72, dz:48, hp:5400, dmg:44, def:0.10, tint:0x70a85b, core:'terracore', weak:'fire', radius:2.5, scale:2.05, exp:850 },
        { island:Config.islands[1], base:'golem', name:'Ancient Root Titan', title:'BOSS PULAU HUTAN', dx:-60, dz:68, hp:7800, dmg:54, def:0.12, tint:0x397c45, core:'windcrest', weak:'fire', radius:2.8, scale:2.25, exp:1100 },
        { island:Config.islands[2], base:'slime', name:'Abyssal Tide Serpent', title:'BOSS PULAU KARANG', dx:61, dz:-68, hp:10800, dmg:62, def:0.14, tint:0x258fbd, core:'tidalheart', weak:'lightning', radius:2.7, scale:2.7, exp:1400 },
        { island:Config.islands[3], base:'golem', name:'Frostbound Behemoth', title:'BOSS PULAU SALJU', dx:-57, dz:70, hp:14500, dmg:72, def:0.16, tint:0x75c9e8, core:'frostheart', weak:'fire', radius:3.0, scale:2.45, exp:1800 },
        { island:Config.islands[4], base:'golem', name:'Inferno Tyrant', title:'BOSS PULAU VULKANIK', dx:61, dz:67, hp:18000, dmg:84, def:0.18, tint:0xc64a28, core:'fireblaze', weak:'water', radius:3.2, scale:2.7, exp:2300 },
        { island:Config.islands[5], base:'imp', name:'Tempest Archon', title:'BOSS PULAU LANGIT', dx:-54, dz:-54, hp:22500, dmg:94, def:0.20, tint:0xffd84a, core:'lightning', weak:'earth', radius:2.8, scale:2.8, exp:3000 }
      ];
      for (const b of bosses) {
        const base=MONSTER_TYPES[b.base];
        const def=Object.assign({},base,{
          id:'boss_'+b.island.id,kind:b.island.id,name:b.name,bossTitle:b.title,hp:b.hp,dmg:b.dmg,def:b.def,ccRes:0.5,
          radius:J.Bosses.DEFS[b.island.id].radius,detect:34,range:J.Bosses.DEFS[b.island.id].range,ranged:false,atkCd:J.Bosses.DEFS[b.island.id].atkCd,windup:0.9,
          build:J.Bosses.build(b.island.id),hover:0,labelY:J.Bosses.DEFS[b.island.id].labelY,
          chaseSpeed:J.Bosses.DEFS[b.island.id].chase,speed:2.0,
          leash:95,patrol:14,weak:b.weak,resist:'',exp:b.exp,respawn:999999,
          gold:[180,360],loot:[{id:b.core,chance:1,min:1,max:1}],
          boss:true,bossScale:J.Bosses.DEFS[b.island.id].scale
        });
        const spot=findFreeSpot(b.island.x+b.dx,b.island.z+b.dz,def.radius+2);
        this.reg({ kind: 'boss', def: def, x: spot.x, z: spot.z, poolKey: 'b:' + def.id,
          setup: function (boss) { boss.biome = b.island.biome; } });
      }
      if (J.Minions) J.Minions.spawnAll(this, findFreeSpot, Config.islands, bosses, (o) => this.reg(o));
      if (J.Chunks) { J.Chunks.initDebugHooks(); J.Chunks.forceUpdate(); }
    },

    /* semua monster Overworld didaftarkan sebagai record chunk (dibuat saat chunk aktif). Tanpa J.Chunks: perilaku lama. */
    reg: function (o) {
      if (J.Chunks && J.Chunks.C) return J.Chunks.add(o);
      const m = this.spawn(o.def, o.x, o.z); if (o.setup) o.setup(m); return m;
    },

    discard: function (m) {
      Game.scene.remove(m.group);
      if (m.label) m.label.remove();
      const i = this.list.indexOf(m); if (i >= 0) this.list.splice(i, 1);
    },

    spawn: function (def, x, z, built) {
      const b = built || def.build();
      const m = {
        def: def, group: b.group, mats: b.mats, parts: b.parts,
        home: { x: x, z: z }, pos: new THREE.Vector3(x, Game.heightAt(x, z), z),
        hp: def.hp, maxHp: def.hp, radius: def.radius,
        state: 'patrol', heading: rand(0, 6.28), phase: rand(0, 6), pause: rand(0.5, 2.5), wTarget: null, walkT: 0,
        atkCd: 1, windT: 0, aggroT: 0, stunT: 0, status: {}, kb: new THREE.Vector3(),
        flash: 0, dead: false, deathT: 0, respawnT: 0, moving: false, slamT: 0
      };
      m._built = b; b.label = b.label || null;
      m.group.position.copy(m.pos);
      if (def.boss && def.bossScale) m.group.scale.setScalar(def.bossScale);
      Game.scene.add(m.group);
      if (J.Quality) J.Quality.tag(m.group);
      if (built && built.label) {      // label dipakai ulang dari pool
        m.label = built.label; m.label.style.display = ''; m.bar = m.label.querySelector('i'); if (m.bar) m.bar.style.width = '100%';
        this.list.push(m); return m;
      }
      const weak = ELEMENTS[def.weak] ? ELEMENTS[def.weak].name : '';
      m.label = Labels.make('mlabel', (def.boss ? '<div class="mweak boss-tag">★ ' + def.bossTitle + ' ★</div>' : '') + '<div class="mname">' + def.name + '</div><div class="mweak">Lemah: ' + weak + '</div><div class="mbar"><i></i></div>');
      m.bar = m.label.querySelector('i');
      if(def.boss) m.label.classList.add('boss-label');
      b.label = m.label;
      this.list.push(m);
      return m;
    },

    /* ----- menerima damage ----- */
    hurt: function (m, d, elId, sk, src) {
      if (m.dead || m.released || m.riseT > 0) return;
      let amount = d.amount, tag = d.crit ? 'crit' : 'hit';
      if (m.def.weak === elId) { amount = Math.round(amount * 1.35); tag = 'weak'; }
      else if (m.def.resist === elId) { amount = Math.max(1, Math.round(amount * 0.7)); tag = 'resist'; }
      if (m.vuln > 0) amount = Math.round(amount * m.vulnF);
      if (m.shellT > 0) amount = Math.max(1, Math.round(amount * 0.4));
      if (m.aiShield > 0) amount = Math.max(1, Math.round(amount * 0.45));
      if (m.def.def) amount = Math.max(1, Math.round(amount * (1 - m.def.def - ((m.bs && m.bs.phase === 3) ? 0.05 : 0))));
      if (m.arenaEnemy && Arena.active && J.ArenaBalance) amount = J.ArenaBalance.scale(amount, m, Combat.element);   /* V2.1.0: hanya di Arena */
      m.hp -= amount;
      if (J.Fusion && J.Fusion.onHurt) J.Fusion.onHurt(m, amount, elId);
      m.flash = 0.12;
      m.aggroT = 8;
      if (m.def.boss && J.Bosses) J.Bosses.onHurt(m);
      if (m.state === 'patrol' || m.state === 'return') m.state = 'chase';
      Labels.floater(m.pos, m.def.labelY - 0.4, amount + (d.crit ? '!' : ''), tag);

      if (sk) {
        if (sk.burn) m.status.burn = { t: sk.burn.t, dmg: sk.burn.dps * Stats.atk, tick: 0.5 };
        if (sk.slow) m.status.slow = { t: sk.slow.t, f: sk.slow.f };
        if (sk.stun) this.applyCC(m, 'stun', sk.stun);
        if (sk.freeze) this.applyCC(m, 'freeze', sk.freeze);
        if (sk.knock && src) {
          let dx = m.pos.x - src.x, dz = m.pos.z - src.z;
          const l = Math.hypot(dx, dz) || 1;
          const sign = sk.knock > 0 ? 1 : -1;
          m.kb.set(dx / l * sign, 0, dz / l * sign).multiplyScalar(Math.abs(sk.knock) * 6);
        }
      }
      if (m.hp <= 0) this.kill(m);
    },

    /* Kontrol (stun/freeze) dengan batas waktu. Boss hampir kebal dan punya jeda kebal sesudahnya. */
    applyCC: function (m, kind, t) {
      if (m.dead || !(t > 0)) return;
      const boss = !!m.def.boss;
      if (boss) { if (m.ccLock > 0) return; const ph = (m.bs && m.bs.phase) || 1; t = Math.min(t, (kind === 'freeze' ? 1.2 : 0.5) * (ph === 3 ? 0.5 : ph === 2 ? 0.75 : 1)); m.ccLock = t + 7; }
      else t = Math.min(t, kind === 'freeze' ? 5 : 4.5);
      m.stunT = Math.max(m.stunT, t);
      if (m.state === 'windup' || m.state === 'cast') { m.state = 'chase'; m.cast = null; }
      if (kind === 'freeze' && J.Skills) J.Skills.shell(m, t);
    },

    dot: function (m, amount) {
      if (m.dead || m.released) return;
      amount = Math.max(1, Math.round(amount));
      m.hp -= amount;
      Labels.floater(m.pos, m.def.labelY - 0.4, String(amount), 'burn');
      if (m.hp <= 0) this.kill(m);
    },

    kill: function (m) {
      if (m.dead || m.released) return;
      m.dead = true;
      if (m.rec && J.Chunks) J.Chunks.onKill(m);
      m.freezeT = 0; if (J.Skills) J.Skills.unshell(m, true);
      if (J.Bosses && m.def.boss) J.Bosses.onDeath(m);
      m.state = 'dead';
      m.deathT = 0.6;
      m.respawnT = m.def.respawn;
      m.status = {};
      m.hp = 0;
      FX.burst(m.pos, 0xffffff, 10, 5, 0.6);
      if (!m.arenaEnemy) {
        const xp = Stats.expFor(m); Stats.addExp(xp);
        Labels.floater(Player.pos, 2.9, '+' + xp + ' EXP', 'exp');
        const gold = Math.round(rand(m.def.gold[0], m.def.gold[1]));
        Inventory.add('gold', gold);
        const got = ['+' + gold + ' Gold'];
        for (const l of m.def.loot) {
          if (Math.random() <= l.chance) {
            const n = Math.round(rand(l.min, l.max));
            Inventory.add(l.id, n);
            got.push('+' + n + ' ' + ITEM_DEFS[l.id].name);
          }
        }
        if(m.def.boss){got.unshift('INTI BOSS '+ITEM_DEFS[m.def.loot[0].id].name);UI.banner('BOSS DIKALAHKAN!');Stats.defeatedBosses[m.def.id]=true;Stats.saveLocal();}
        UI.toast(m.def.name + ' kalah: ' + got.join(', '), 'good');
        Quests.onKill(m.def.id);
      } else {
        Labels.floater(m.pos, m.def.labelY, 'K.O.', 'exp');
      }
    },

    /* ----- gerak di tanah, tidak masuk air, menabrak pohon/batu ----- */
    shift: function (m, dx, dz) {
      const nx = m.pos.x + dx, nz = m.pos.z + dz;
      if (Game.heightAt(nx, nz) > 0.6) { m.pos.x = nx; m.pos.z = nz; }
      const pr = m.radius * 0.6;
      for (const c of Game.colliders) {
        const cx = m.pos.x - c.x, cz = m.pos.z - c.z, min = pr + c.r;
        const d2 = cx * cx + cz * cz;
        if (d2 < min * min) {
          const d = Math.sqrt(d2) || 0.0001;
          m.pos.x = c.x + cx / d * min;
          m.pos.z = c.z + cz / d * min;
        }
      }
    },

    step: function (m, nx, nz, speed, dt) {
      this.shift(m, nx * speed * dt, nz * speed * dt);
      m.moving = true;
    },

    face: function (m, dx, dz, dt) {
      if (dx === 0 && dz === 0) return;
      m.heading = lerpAngle(m.heading, Math.atan2(dx, dz), smooth(dt, 9));
    },

    wander: function (m, dt) {
      m.pause -= dt;
      const D = m.def;
      if (m.wTarget) {
        const dx = m.wTarget.x - m.pos.x, dz = m.wTarget.z - m.pos.z, d = Math.hypot(dx, dz);
        m.walkT -= dt;
        if (d < 0.6 || m.walkT <= 0) { m.wTarget = null; m.pause = rand(1.5, 3.5); }
        else { this.face(m, dx, dz, dt); this.step(m, dx / d, dz / d, D.speed, dt); }
      } else if (m.pause <= 0) {
        const a = rand(0, 6.28), r = rand(2, D.patrol);
        const tx = m.home.x + Math.cos(a) * r, tz = m.home.z + Math.sin(a) * r;
        if (Game.heightAt(tx, tz) > 1.0) { m.wTarget = { x: tx, z: tz }; m.walkT = 7; }
        else m.pause = 0.5;
      }
    },

    /* ----- serangan monster ----- */
    strike: function (m) {
      const D = m.def;
      if (m.blindT > 0 && Math.random() < 0.55) { m.slamT = 0.3; return; }
      if (m.arenaEnemy && Arena.active) {
        let target={kind:'player',pos:Player.pos}, nearest=Math.hypot(Player.pos.x-m.pos.x,Player.pos.z-m.pos.z);
        for(const ally of Arena.allies){if(ally.dead)continue;const d0=Math.hypot(ally.pos.x-m.pos.x,ally.pos.z-m.pos.z);if(d0<nearest&&d0<=D.range+1){nearest=d0;target={kind:'ally',ref:ally,pos:ally.pos};}}
        if(target.kind==='ally'){
          target.ref.hp-=D.dmg;
          if(target.ref.hp<=0){target.ref.dead=true;target.ref.group.visible=false;UI.toast('Rekan tim tumbang!','warn');}
          FX.burst(target.pos,0xff735f,7,3,.4);
        }else{Stats.hurt(D.dmg);FX.burst(Player.pos,0xff735f,6,3,.4);}
        return;
      }
      if (D.boss && J.Bosses) { J.Bosses.basic(m); return; }
      if (D.story && J.Story) { J.Story.strike(m); return; }
      if (D.minion && J.Minions) { J.Minions.strike(m); return; }
      if (m.tgtAlly && J.Target && J.Target.strike(m)) return;
      const pp = Player.pos;
      const dx = pp.x - m.pos.x, dz = pp.z - m.pos.z, d = Math.hypot(dx, dz) || 1;
      if (D.id === 'slime') {
        if (d <= D.range + 0.7) Stats.hurt((D.dmg * (m.dmgMul || 1)));
        FX.burst(m.pos, 0x62d65a, 6, 3, 0.4);
      } else if (D.id === 'imp') {
        this.shoot(m, dx / d, dz / d);
      } else {
        const fx = m.pos.x + Math.sin(m.heading) * 1.9, fz = m.pos.z + Math.cos(m.heading) * 1.9;
        FX.ring({ x: fx, z: fz }, 2.8, 0xc9a468, 0.5, 'expand');
        FX.burst({ x: fx, y: m.pos.y, z: fz }, 0xc9a468, 10, 5, 0.6);
        if (Math.hypot(pp.x - fx, pp.z - fz) < 2.8 + 0.4) Stats.hurt((D.dmg * (m.dmgMul || 1)));
        m.slamT = 0.4;
      }
    },

    shoot: function (m, dx, dz) {
      const mesh = new THREE.Mesh(geo.sphere, new THREE.MeshBasicMaterial({ color: 0xff7a30 }));
      mesh.scale.setScalar(0.3);
      Game.scene.add(mesh);
      this.projs.push({ mesh: mesh, x: m.pos.x + dx * 0.8, z: m.pos.z + dz * 0.8, dx: dx, dz: dz, speed: 11, life: 1.8, dmg: m.def.dmg * (m.dmgMul || 1) });
    },

    /* ----- update tiap frame ----- */
    update: function (dt) {
      const pp = Player.pos;
      if (J.Chunks) J.Chunks.update(dt);
      const playerSafe = !Arena.active && !!(J.World && J.World.inSafeZone && J.World.inSafeZone(pp.x, pp.z));   // zona aman titik tiba

      // peluru monster
      for (let i = this.projs.length - 1; i >= 0; i--) {
        const p = this.projs[i];
        p.x += p.dx * p.speed * dt; p.z += p.dz * p.speed * dt; p.life -= dt;
        p.mesh.position.set(p.x, Game.heightAt(p.x, p.z) + 1.2, p.z);
        let done = p.life <= 0;
        if (!Stats.dead && Math.hypot(p.x - pp.x, p.z - pp.z) < 0.9) { Stats.hurt(p.dmg); FX.burst(p.mesh.position, 0xff7a30, 6, 4, 0.4); done = true; }
        if (done) { Game.scene.remove(p.mesh); p.mesh.material.dispose(); this.projs.splice(i, 1); }
      }

      for (const m of this.list) {
        if (Arena.active && !m.arenaEnemy) continue;
        if (m.dead) { this.updateDead(m, dt); continue; }
        if (Arena.active && Arena.finished) continue;
        const D = m.def, st = m.status;
        m.moving = false;
        m.flash = Math.max(0, m.flash - dt);
        const aSl = Math.max(0.25, (st.slow ? st.slow.f : 1) * (m.fSlow || 1));
        m.atkCd = Math.max(0, m.atkCd - dt * aSl);
        m.aggroT = Math.max(0, m.aggroT - dt);
        m.slamT = Math.max(0, m.slamT - dt);

        // status
        if (st.burn) {
          st.burn.t -= dt; st.burn.tick -= dt;
          if (st.burn.tick <= 0) { st.burn.tick += 0.5; this.dot(m, st.burn.dmg * 0.5); if (m.dead) continue; }
          if (st.burn.t <= 0) delete st.burn;
        }
        if (st.slow) { st.slow.t -= dt; if (st.slow.t <= 0) delete st.slow; }
        m.stunT = Math.max(0, m.stunT - dt);
        if (m.ccLock > 0) m.ccLock -= dt;
        if (m.freezeT > 0) { m.freezeT -= dt; m.stunT = Math.max(m.stunT, 0.05); if (J.Skills) J.Skills.updateShell(m, dt); if (m.freezeT <= 0) { m.freezeT = 0; m.stunT = 0; if (J.Skills) J.Skills.unshell(m, true); } }
        const slowF = (st.slow ? st.slow.f : 1) * (m.speedMul || 1) * (m.fSlow || 1);

        // dorongan (knockback / tarikan)
        if (m.kb.lengthSq() > 0.05) { this.shift(m, m.kb.x * dt, m.kb.z * dt); m.kb.multiplyScalar(Math.exp(-6 * dt)); }

        /* V1.7: target terdekat yang valid (pemain / Yogi / sekutu terdaftar). Boss, story, minion & arena tetap memburu pemain. */
        let TP = pp; m.tgtAlly = null;
        if (!Arena.active && J.Target && !D.boss && !D.story && !D.minion && !D.arenaAI && !D.crystalgolem) { TP = J.Target.pickFor(m, dt, pp); if (TP !== pp) m.tgtAlly = J.Target.cur(m); }
        const dx = TP.x - m.pos.x, dz = TP.z - m.pos.z, dp = Math.hypot(dx, dz) || 0.0001;
        const dPl = TP === pp ? dp : Math.hypot(pp.x - m.pos.x, pp.z - m.pos.z);
        if (!Arena.active && dPl > 105 && m.state === 'patrol') continue;
        // V1.2.3: zona aman titik tiba — monster/boss tidak memulai agro (kecuali sedang diserang: aggroT > 0)
        const safeZ = !Arena.active && playerSafe && !m.def.story && m.aggroT <= 0 && !m.tgtAlly;

        if (m.def.story && J.Story && !m.dead) { try { J.Story.think(m, dp, dt); } catch (e) { console.warn(e); } }
        if (m.stunT <= 0 && m.def.arenaAI && J.Arena2) { J.Arena2.think(m, dt); }
        else if (m.stunT <= 0) {
          if (Stats.dead && !m.tgtAlly && m.state !== 'return') { m.state = 'return'; m.cast = null; }

          if (m.state === 'patrol') {
            if ((!Stats.dead || m.tgtAlly) && !safeZ && (dp < D.detect || (m.aggroT > 0 && dp < 26))) m.state = 'chase';
            else this.wander(m, dt);
          }
          if (m.state === 'chase') {
            const hd = Math.hypot(m.pos.x - m.home.x, m.pos.z - m.home.z);
            if ((Stats.dead && !m.tgtAlly) || safeZ || hd > D.leash || (dp > D.detect * 1.8 && m.aggroT <= 0)) m.state = 'return';
            else {
              this.face(m, dx, dz, dt);
              const want = D.ranged ? D.range - 1 : D.range * 0.85;
              if (D.boss && J.Bosses && J.Bosses.tryCast(m, dp)) { /* boss memulai skill */ }
              else if (dp <= D.range && m.atkCd <= 0) { m.state = 'windup'; m.windT = D.windup; }
              else if (dp > want) this.step(m, dx / dp, dz / dp, D.chaseSpeed * slowF, dt);
              else if (D.ranged && dp < 3.5) this.step(m, -dx / dp, -dz / dp, D.speed * slowF, dt);
            }
          }
          if (m.state === 'windup') {
            this.face(m, dx, dz, dt);
            m.windT -= dt * aSl;
            if (m.windT <= 0) { this.strike(m); m.atkCd = D.atkCd; m.state = 'chase'; }
          }
          if (m.state === 'cast') J.Bosses.castUpdate(m, dt);
          if (m.state === 'return') {
            const hx = m.home.x - m.pos.x, hz = m.home.z - m.pos.z, hd = Math.hypot(hx, hz);
            m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.15 * dt);
            if (hd < 1.2) { m.state = 'patrol'; m.pause = 1; m.wTarget = null; }
            else { this.face(m, hx, hz, dt); this.step(m, hx / hd, hz / hd, D.chaseSpeed * slowF, dt); }
          }
        }

        if (!(m.freezeT > 0)) this.animate(m, dt);
        m.pos.y = Game.heightAt(m.pos.x, m.pos.z);
        m.group.position.set(m.pos.x, m.pos.y + (m.lift || 0) + (m.riseY || 0) + D.hover + (D.id === 'imp' ? Math.sin(Game.time * 3 + m.phase) * 0.12 : 0), m.pos.z);
        m.group.rotation.y = m.heading;
        for (const mt of m.mats) if (mt.emissive) mt.emissive.setHex(m.flash > 0 ? 0x888888 : (m.freezeT > 0 ? 0x1a5a88 : (mt.userData.be || 0)));
      }
    },

    animate: function (m, dt) {
      if (m.def.boss && J.Bosses) { J.Bosses.animate(m, dt); return; }
      m.phase += dt * (m.moving ? 10 : 2.5) * Math.max(0.25, (m.status && m.status.slow ? m.status.slow.f : 1) * (m.fSlow || 1));
      if (m.def.story && J.Story) { J.Story.animate(m, dt); return; }
      if (m.def.minion && J.Minions) { J.Minions.animate(m, dt); return; }
      if (m.def.arenaAI && J.Arena2) { J.Arena2.animate(m, dt); return; }
      const p = m.parts, s = Math.sin(m.phase);
      if (m.def.id === 'slime') {
        const w = m.state === 'windup';
        p.body.scale.set(w ? 1.25 : 1 + 0.08 * s, w ? 0.55 : 0.8 - 0.1 * s, w ? 1.25 : 1 + 0.08 * s);
        p.eyes.scale.y = p.body.scale.y / 0.8;
      } else if (m.def.id === 'imp') {
        p.flame.scale.set(1, (m.state === 'windup' ? 1.9 : 1) + 0.25 * Math.sin(m.phase * 3), 1);
      } else if (p.legL) {
        const swing = m.moving ? s * 0.5 : 0;
        p.legL.rotation.x = swing; p.legR.rotation.x = -swing;
        let arm = -swing * 0.6;
        if (m.state === 'windup') arm = -2.4;
        else if (m.slamT > 0) arm = 0.9;
        p.armL.rotation.x += (arm - p.armL.rotation.x) * smooth(dt, 18);
        p.armR.rotation.x += (arm - p.armR.rotation.x) * smooth(dt, 18);
      }
    },

    updateDead: function (m, dt) {
      if (m.def.boss && J.Bosses) { J.Bosses.updateDead(m, dt); return; }
      if (m.deathT > 0) {
        m.deathT -= dt;
        const k = Math.max(0, m.deathT / 0.6);
        m.group.scale.setScalar(Math.max(0.001, k));
        if (m.deathT <= 0) { m.group.visible = false; if (m.rec && J.Chunks) J.Chunks.onDeadDone(m); }
        return;
      }
      if (m.rec) return;     // monster chunk dikelola J.Chunks (respawn berbasis waktu game)
      m.respawnT -= dt;
      if (m.respawnT <= 0 && Math.hypot(Player.pos.x - m.home.x, Player.pos.z - m.home.z) > 12) {
        m.dead = false; m.hp = m.maxHp; m.state = 'patrol'; m.status = {}; m.stunT = 0; m.kb.set(0, 0, 0);
        m.pos.set(m.home.x, Game.heightAt(m.home.x, m.home.z), m.home.z);
        m.group.scale.setScalar(m.def.bossScale || 1); m.group.visible = true; m.wTarget = null; m.pause = 1; m.atkCd = 1;
      }
    }
  };

  /* ========================================================
     ARENA: pertandingan tim PvE offline dengan rekan bot aktif
     ======================================================== */
  const Arena = {
    active: false, finished: false, countdown: 0, teamSize: 1, difficulty: 'normal',
    allies: [], enemies: [], elapsed: 0, statusEl: null,
    init: function () {
      this.statusEl = document.createElement('div');
      this.statusEl.id = 'arenaStatus';
      this.statusEl.style.display = 'none';
      const hud = $('hud'); if (hud) hud.appendChild(this.statusEl);
    },
    makeAlly: function (index, level) {
      const group = new THREE.Group();
      const armor = new THREE.MeshLambertMaterial({color: index ? 0x3aa6d8 : 0x4c86e8, flatShading:true});
      const skin = new THREE.MeshLambertMaterial({color:0xe7bd94,flatShading:true});
      const dark = new THREE.MeshLambertMaterial({color:0x243447,flatShading:true});
      const addBox = (w,h,d,mat,x,y,z) => { const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat); m.position.set(x,y,z); group.add(m); return m; };
      addBox(.65,.85,.38,armor,0,1.15,0); addBox(.42,.42,.42,skin,0,1.82,0);
      addBox(.48,.14,.48,dark,0,2.1,0); addBox(.24,.72,.27,dark,-.17,.42,0); addBox(.24,.72,.27,dark,.17,.42,0);
      addBox(.2,.68,.22,skin,-.48,1.48,0); addBox(.2,.68,.22,skin,.48,1.48,0);
      const ring = new THREE.Mesh(new THREE.RingGeometry(.65,.85,20).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x48c9ff,transparent:true,opacity:.75,side:THREE.DoubleSide}));
      ring.position.y=.05; group.add(ring);
      Game.scene.add(group);
      const pos=new THREE.Vector3(-3-index*2,Game.heightAt(-3-index*2,2),2+index*1.8); group.position.copy(pos);
      return {group, pos, hp:100+level*8,maxHp:100+level*8,atk:7+level*1.2,cd:0,index,level,dead:false};
    },
    clearFight: function () {
      if (J.Skills) J.Skills.clear();
      for (const a of this.allies) Game.scene.remove(a.group);
      this.allies.length = 0;
      for (const m of Monsters.list) { if (m.arenaEnemy) { Game.scene.remove(m.group); if (m.label) m.label.remove(); } }
      Monsters.list = Monsters.list.filter(m => !m.arenaEnemy);
      for (const p of Monsters.projs) { Game.scene.remove(p.mesh); if (p.mesh.material && p.mesh.material.dispose) p.mesh.material.dispose(); }
      Monsters.projs.length = 0;
      for (const p of Combat.projs) { Game.scene.remove(p.mesh); }
      Combat.projs.length = 0; Combat.timers.length = 0; Combat.cd = {}; Combat.dash = null;
      this.enemies.length = 0;
      if (J.Arena2) J.Arena2.clearFight();
    },
    clear: function () {
      const was = this.active;
      this.clearFight();
      if (this.statusEl) this.statusEl.style.display = 'none';
      this.active = false; this.finished = false; this.countdown = 0;
      if (was && J.Arena2) J.Arena2.exit();
    },
    /* opp: beginner|fighter|expert|champion ; difficulty: easy|normal|hard|extreme */
    start: function (opp, difficulty) {
      if (!J.Arena2) return false;
      if (!/^(beginner|fighter|expert|champion)$/.test(String(opp))) opp = 'fighter';
      return J.Arena2.start(opp, difficulty || 'normal');
    },
    update: function (dt) { if (J.Arena2) J.Arena2.update(dt); }
  };

  /* ========================================================
     AUDIO: musik ambient dan efek suara dengan volume terpisah
     ======================================================== */
  const AudioManager = {
    ctx:null, master:null, musicGain:null, sfxGain:null, oscillators:[], musicOn:false, vol:{music:.35,sfx:.8,master:.9}, BOOST:1.7,
    init:function(){
      const AC=window.AudioContext||window.webkitAudioContext;
      if(!AC)return false;
      if(this.ctx)return true;
      this.ctx=new AC(); this.master=this.ctx.createGain(); this.musicGain=this.ctx.createGain(); this.sfxGain=this.ctx.createGain();
      this.musicGain.gain.value=this.vol.music; this.sfxGain.gain.value=this.vol.sfx;
      this.comp=this.ctx.createDynamicsCompressor(); this.comp.threshold.value=-16; this.comp.knee.value=14; this.comp.ratio.value=5; this.comp.attack.value=.004; this.comp.release.value=.2;
      this.master.gain.value=this.vol.master*this.BOOST;
      this.musicGain.connect(this.master); this.sfxGain.connect(this.master); this.master.connect(this.comp); this.comp.connect(this.ctx.destination);
      return true;
    },
    unlock:function(){if(!this.init())return false;if(this.ctx.state==='suspended')this.ctx.resume();return true;},
    setMasterVolume:function(v){this.vol.master=clamp(Number(v)||0,0,1);if(this.ctx)this.master.gain.setTargetAtTime(this.vol.master*this.BOOST,this.ctx.currentTime,.04);},
    setMusicVolume:function(v){this.vol.music=clamp(Number(v)||0,0,1);if(this.ctx)this.musicGain.gain.setTargetAtTime(this.vol.music,this.ctx.currentTime,.04);},
    setSfxVolume:function(v){this.vol.sfx=clamp(Number(v)||0,0,1);if(this.ctx)this.sfxGain.gain.setTargetAtTime(this.vol.sfx,this.ctx.currentTime,.04);},
    startMusic:function(){
      if(!this.unlock()||this.musicOn)return;
      this.musicOn=true; const notes=[110,164.81,220];
      for(let i=0;i<notes.length;i++){const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type='sine';o.frequency.value=notes[i];g.gain.value=i===0?.16:.055;o.connect(g);g.connect(this.musicGain);o.start();this.oscillators.push({osc:o,gain:g});}
    },
    stopMusic:function(){this.musicOn=false;for(const n of this.oscillators){try{n.osc.stop();}catch(e){}try{n.osc.disconnect();n.gain.disconnect();}catch(e){}}this.oscillators.length=0;},
    noiseBuf:null,
    sfx:function(name,vol){
      if(!this.unlock())return;
      const c=this.ctx,now=c.currentTime,v=(vol==null?1:vol);
      if(!this.noiseBuf){const n=c.sampleRate*1.5,b=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;this.noiseBuf=b;}
      const noise=(dur,f0,f1,q,type,lvl,delay)=>{const s=c.createBufferSource();s.buffer=this.noiseBuf;const f=c.createBiquadFilter();f.type=type||'lowpass';f.frequency.setValueAtTime(f0,now+(delay||0));f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),now+(delay||0)+dur);f.Q.value=q||1;const g=c.createGain();g.gain.setValueAtTime(.0001,now+(delay||0));g.gain.exponentialRampToValueAtTime(Math.max(.0002,lvl*v),now+(delay||0)+Math.min(.03,dur*.2));g.gain.exponentialRampToValueAtTime(.0001,now+(delay||0)+dur);s.connect(f);f.connect(g);g.connect(this.sfxGain);s.start(now+(delay||0));s.stop(now+(delay||0)+dur+.05);};
      const tone=(f0,f1,dur,type,lvl,delay)=>{const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,now+(delay||0));o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),now+(delay||0)+dur);g.gain.setValueAtTime(.0001,now+(delay||0));g.gain.exponentialRampToValueAtTime(Math.max(.0002,lvl*v),now+(delay||0)+.02);g.gain.exponentialRampToValueAtTime(.0001,now+(delay||0)+dur);o.connect(g);g.connect(this.sfxGain);o.start(now+(delay||0));o.stop(now+(delay||0)+dur+.05);};
      this._sfxT=this._sfxT||{};const lastT=this._sfxT[name]||0;if(now-lastT<.06)return;this._sfxT[name]=now;
      switch(name){
        case 'thunder':noise(1.3,900,70,.8,'lowpass',.5);noise(.12,6000,1500,1,'bandpass',.35);tone(70,30,1.0,'sine',.4,.05);break;
        case 'zap':noise(.22,7000,900,2,'bandpass',.3);tone(1400,300,.18,'sawtooth',.12);break;
        case 'splash':noise(.45,3200,500,.7,'lowpass',.35);noise(.25,7000,2500,1,'highpass',.15,.05);break;
        case 'rumble':noise(1.0,260,50,.8,'lowpass',.6);tone(55,32,.9,'sine',.35);break;
        case 'crack':noise(.25,3500,300,1.2,'bandpass',.5);tone(160,60,.18,'triangle',.25);break;
        case 'roar':tone(130,70,.9,'sawtooth',.3);tone(180,60,.9,'square',.12,.05);noise(.8,1500,200,.8,'lowpass',.3);break;
        case 'whoosh':noise(.6,500,3000,1.5,'bandpass',.3);noise(.5,3000,400,1,'bandpass',.18,.2);break;
        case 'boom':noise(1.1,700,40,.8,'lowpass',.8);tone(90,28,.9,'sine',.6);tone(180,50,.3,'triangle',.3);break;
        case 'hit':noise(.14,2500,400,1,'bandpass',.3);tone(220,90,.12,'triangle',.2);break;
        case 'manadrain':tone(900,120,.9,'sine',.35);tone(300,60,.9,'sawtooth',.18,.05);noise(.8,4000,300,1.5,'bandpass',.2);tone(60,40,.5,'sine',.4,.6);break;
        case 'charge':tone(120,520,.7,'sawtooth',.15);noise(.7,300,2500,2,'bandpass',.15);break;
      }
    },
    effect:function(kind, element, slot){
      if(!this.unlock())return;
      // Profil suara khusus untuk tiap elemen dasar dan fusion.
      const id=String(element||'').toLowerCase();
      let family=id;
      if(/fire|api|plasma|magma|bara/.test(id))family='fire';
      else if(/water|air|tide|uap|kabut|topan/.test(id))family='water';
      else if(/earth|tanah|terra|lumpur|kristal|magnet|debu/.test(id))family='earth';
      else if(/wind|angin|storm|badai/.test(id))family='wind';
      else if(/lightning|petir|spark|aurora/.test(id))family='lightning';
      else if(/ice|es|frost|salju/.test(id))family='ice';
      const profiles={
        fire:{f:150,w:'sawtooth',harm:2.4,filter:1800,decay:.72},
        water:{f:520,w:'sine',harm:1.5,filter:2600,decay:1.35},
        earth:{f:105,w:'triangle',harm:1.9,filter:900,decay:.58},
        wind:{f:680,w:'sine',harm:2.1,filter:3400,decay:1.55},
        lightning:{f:920,w:'square',harm:1.35,filter:4800,decay:.42},
        ice:{f:760,w:'triangle',harm:2.8,filter:3800,decay:1.8}
      };
      const p=profiles[family]||{f:440,w:'sine',harm:2,filter:2400,decay:1};
      const isUlt=kind==='ultimate'||slot==='ult';
      const isSwitch=kind==='switch';
      const now=this.ctx.currentTime;
      const duration=isUlt?.72:(kind==='skill'?.28:(kind==='basic'?.12:.2));
      const root=p.f*(isUlt?.72:(kind==='skill'?1.08:(isSwitch?1.35:1)));
      const amp=isUlt?.2:(kind==='skill'?.14:.095);
      const makeTone=(freq,type,level,delay,decay)=>{
        const o=this.ctx.createOscillator(),g=this.ctx.createGain(),f=this.ctx.createBiquadFilter();
        o.type=type; o.frequency.setValueAtTime(Math.max(35,freq),now+delay);
        o.frequency.exponentialRampToValueAtTime(Math.max(35,freq*decay),now+delay+duration);
        f.type='lowpass';f.frequency.setValueAtTime(p.filter,now+delay);f.frequency.exponentialRampToValueAtTime(420,now+delay+duration);
        g.gain.setValueAtTime(.0001,now+delay);g.gain.exponentialRampToValueAtTime(level,now+delay+.014);g.gain.exponentialRampToValueAtTime(.0001,now+delay+duration);
        o.connect(f);f.connect(g);g.connect(this.sfxGain);o.start(now+delay);o.stop(now+delay+duration+.03);
      };
      // Nada utama + harmonik membuat skill dan ultimate terdengar berbeda.
      makeTone(root,p.w,amp,0,isUlt?.28:p.decay);
      makeTone(root*p.harm,isUlt?'sawtooth':p.w,amp*(isUlt?.42:.28),isUlt?.055:.018,isUlt?.48:1.22);
      if(isUlt){
        makeTone(root*.5,'triangle',amp*.62,.12,.38);
        // Tiga nada pendek sebagai aksen akhir ultimate.
        makeTone(root*1.5,p.w,amp*.3,.22,1.65);
      }
    }
  };

  /* ========================================================
     COMBAT: basic attack, skill, ultimate, damage, cooldown
     ======================================================== */
  const projMats = {};
  function projMat(color) {
    if (!projMats[color]) {
      projMats[color] = {
        core: new THREE.MeshBasicMaterial({ color: color }),
        halo: new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.62, depthWrite: false })
      };
    }
    return projMats[color];
  }

  const elementTextures = {};
  function makeElementTexture(id, hex) {
    if (elementTextures[id]) return elementTextures[id];
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const styles = {
      fire: ['#a83d1b', '#30100d'], water: ['#4b9ab7', '#123b61'],
      earth: ['#80613a', '#30251b'], wind: ['#7eaa91', '#254c42'],
      lightning: ['#b49b3c', '#40370f'], ice: ['#83b5c8', '#294b66']
    };
    const pair = styles[id] || ['#8c78a8', '#302844'];
    const base = '#' + hex.toString(16).padStart(6, '0');
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, pair[0]); grad.addColorStop(0.52, base); grad.addColorStop(1, pair[1]);
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 256, 256);
    ctx.save(); ctx.globalAlpha = 0.22; ctx.lineWidth = 2;
    if (id === 'earth') {
      ctx.strokeStyle = '#241b13';
      for (let y = 12; y < 256; y += 28) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(80, y - 5); ctx.lineTo(145, y + 4); ctx.lineTo(256, y - 3); ctx.stroke();
      }
      ctx.globalAlpha = 0.18; ctx.fillStyle = '#d2b27a';
      for (let i = 0; i < 34; i++) { const x = (i * 73) % 256, y = (i * 47) % 256; ctx.fillRect(x, y, 3 + (i % 4), 2 + (i % 3)); }
    } else if (id === 'ice') {
      ctx.strokeStyle = '#e1f6ff';
      for (let i = -256; i < 512; i += 42) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 150, 256); ctx.stroke(); }
    } else if (id === 'water') {
      ctx.strokeStyle = '#d0f5ff';
      for (let y = 14; y < 256; y += 30) {
        ctx.beginPath();
        for (let x = 0; x <= 256; x += 8) { const yy = y + Math.sin((x / 256) * Math.PI * 4 + y) * 5; if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy); }
        ctx.stroke();
      }
    } else if (id === 'fire') {
      ctx.strokeStyle = '#ffd08a';
      for (let i = 0; i < 22; i++) { const x = (i * 61) % 256, y = (i * 97) % 256; ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.quadraticCurveTo(x - 8, y, x + 3, y - 10); ctx.stroke(); }
    } else if (id === 'lightning') {
      ctx.strokeStyle = '#fff0a0';
      for (let i = 0; i < 14; i++) { const x = (i * 83) % 256, y = (i * 59) % 256; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 12); ctx.lineTo(x + 5, y + 17); ctx.lineTo(x, y + 29); ctx.stroke(); }
    } else {
      ctx.strokeStyle = '#d9fff0';
      for (let i = 0; i < 18; i++) { const x = (i * 67) % 256, y = (i * 101) % 256; ctx.beginPath(); ctx.arc(x, y, 8 + (i % 4) * 3, 0.2, Math.PI * 1.55); ctx.stroke(); }
    }
    ctx.restore();
    const image = ctx.getImageData(0, 0, 256, 256);
    let seed = 58321;
    for (let i = 0; i < image.data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const n = ((seed >>> 24) - 128) * 0.10;
      image.data[i] = Math.max(0, Math.min(255, image.data[i] + n));
      image.data[i + 1] = Math.max(0, Math.min(255, image.data[i + 1] + n));
      image.data[i + 2] = Math.max(0, Math.min(255, image.data[i + 2] + n));
    }
    ctx.putImageData(image, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 2);
    if (THREE.sRGBEncoding !== undefined) tex.encoding = THREE.sRGBEncoding;
    if (Game.renderer && Game.renderer.capabilities) tex.anisotropy = Math.min(4, Game.renderer.capabilities.getMaxAnisotropy());
    tex.needsUpdate = true; elementTextures[id] = tex; return tex;
  }

  /* ========================================================
     SUMMON: sekutu Golem Tanah dari ultimate Earth Golem
     ======================================================== */
  const Summons = {
    active: null,
    spawnEarthGolem: function (at) {
      if (J.Skills) return J.Skills.spawnGolem(at);
      if (this.active) {
        Game.scene.remove(this.active.group);
        this.active.mats.forEach(function (m) { if (m && m.dispose) m.dispose(); });
        this.active = null;
      }
      const built = buildGolem();
      const golem = {
        group: built.group, mats: built.mats, parts: built.parts,
        x: at.x, z: at.z, heading: 0, phase: 0,
        life: 26, attackCd: 0.8, moving: false, hitFlash: 0
      };
      golem.group.scale.setScalar(1.22);
      // Retakan bercahaya menandai golem sebagai sekutu pemain.
      for (const mat of golem.mats) {
        if (mat.emissive && mat.emissive.setHex) mat.emissive.setHex(0x49300e);
      }
      golem.group.position.set(golem.x, Game.heightAt(golem.x, golem.z), golem.z);
      Game.scene.add(golem.group);
      this.active = golem;
      UI.toast('Golem Tanah dipanggil! Ia akan menyerang monster di dekatmu selama 26 detik.', 'good');
      if (AudioManager) AudioManager.effect('ultimate', 'earth', 'summon');
    },
    update: function (dt) {
      const g = this.active;
      if (!g) return;
      if (g.assembleT > 0) { J.Skills.golemAssemble(g, dt); return; }
      g.life -= dt;
      g.attackCd = Math.max(0, g.attackCd - dt);
      g.phase += dt * (g.moving ? 8 : 2.4);
      if (g.life <= 0) {
        J.Skills.disposeGolem(g, true);
        this.active = null;
        UI.toast('Golem Tanah kembali menjadi batu.', '');
        return;
      }
      let target = null, nearest = 19;
      for (const m of Monsters.list) {
        if (m.dead || (Arena.active && !m.arenaEnemy)) continue;
        const d = Math.hypot(m.pos.x - g.x, m.pos.z - g.z);
        if (d < nearest) { nearest = d; target = m; }
      }
      let tx, tz, dist;
      if (target) { tx = target.pos.x; tz = target.pos.z; }
      else {
        const backX = -Math.sin(Player.heading || 0) * 2.8;
        const backZ = -Math.cos(Player.heading || 0) * 2.8;
        tx = Player.pos.x + backX; tz = Player.pos.z + backZ;
      }
      const dx = tx - g.x, dz = tz - g.z;
      dist = Math.hypot(dx, dz) || 0.001;
      g.moving = false;
      if (target && dist <= 4.8 && g.attackCd <= 0) {
        g.heading = Math.atan2(dx, dz);
        g.attackCd = 1.65;
        g.parts.armL.rotation.x = -1.9;
        g.parts.armR.rotation.x = -1.9;
        const hitPos = {x:g.x + dx/dist*1.5, y:Game.heightAt(g.x,g.z)+0.3, z:g.z + dz/dist*1.5};
        FX.ring(hitPos,2.8,0xc59b5c,0.38,'expand');
        FX.burst({x:hitPos.x,y:hitPos.y+0.7,z:hitPos.z},0xd2b078,12,4,0.45);
        Monsters.hurt(target,{amount:Math.max(8,Math.round(Stats.atk*1.65)),crit:false},'earth',{stun:0.35},hitPos);
        if (J.Skills) J.Skills.golemSlam(hitPos);
        if (AudioManager) AudioManager.effect('basic','earth','golem-hit');
      } else if (dist > (target ? 3.9 : 2.2)) {
        const speed = target ? 4.2 : 3.4;
        const step = Math.min(dist, speed * dt);
        g.x += dx/dist*step; g.z += dz/dist*step;
        g.heading = Math.atan2(dx,dz); g.moving = true;
      }
      const swing = g.moving ? Math.sin(g.phase)*0.32 : 0;
      g.parts.legL.rotation.x = swing; g.parts.legR.rotation.x = -swing;
      const armPose = target && dist <= 4.8 && g.attackCd > 1.25 ? -1.35 : -swing*0.5;
      g.parts.armL.rotation.x += (armPose-g.parts.armL.rotation.x)*Math.min(1,dt*10);
      g.parts.armR.rotation.x += (armPose-g.parts.armR.rotation.x)*Math.min(1,dt*10);
      g.group.position.set(g.x,Game.heightAt(g.x,g.z),g.z);
      g.group.rotation.y = g.heading;
      if (J.Skills) J.Skills.golemIdle(g, dt);
    }
  };

  const Combat = {
    element: 'fire', cd: {}, timers: [], projs: [], dash: null, buff: null, orb: null, tornado: null,

    init: function () {
      Player.heading = Math.PI;      // menghadap menjauhi kamera saat mulai
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      orb.position.set(0, -0.8, 0.12);
      Player.parts.armR.add(orb);
      this.orb = orb;
      this.setElement(ELEMENTS[Stats.savedElement] ? Stats.savedElement : 'fire');
    },

    buildFusion: function () {
      if (this.fusion) return;
      const root = new THREE.Group();
      const armorMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: makeElementTexture('fire', ELEMENTS.fire.color), metalness: 0.06, roughness: 0.82, emissive: 0x090503, emissiveIntensity: 0.07 });
      const glowMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, depthWrite: false });
      const plate = (w,h,d,x,y,z,mat) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), mat);
        m.position.set(x,y,z); root.add(m); return m;
      };
      // Lapisan armor elemental bergaya fusion: dada, bahu, lengan, kaki, dan mahkota.
      plate(0.78,0.34,0.46,0,1.34,0.015,armorMat);
      plate(0.32,0.25,0.38,-0.48,1.48,0,armorMat);
      plate(0.32,0.25,0.38,0.48,1.48,0,armorMat);
      plate(0.27,0.32,0.29,-0.49,1.12,0,armorMat);
      plate(0.27,0.32,0.29,0.49,1.12,0,armorMat);
      plate(0.34,0.16,0.34,0,2.12,0,armorMat);
      // Dua lingkaran aura yang mengitari tubuh.
      const auraA = new THREE.Mesh(new THREE.TorusGeometry(0.76,0.14,10,36), glowMat);
      auraA.position.y = 1.05; auraA.rotation.x = Math.PI/2; root.add(auraA);
      const auraB = new THREE.Mesh(new THREE.TorusGeometry(0.62,0.11,10,36), glowMat);
      auraB.position.y = 1.72; auraB.rotation.x = Math.PI/2; root.add(auraB);
      // Partikel orbit kecil untuk kesan energi yang terus menyala.
      const sparks = [];
      for (let i=0;i<14;i++) {
        const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.095,1), glowMat);
        root.add(m); sparks.push(m);
      }
      Player.model.add(root);
      this.fusion = { root, armorMat, glowMat, auraA, auraB, sparks, time: 0 };
    },

    fusionNeed: function () { return Math.max(20, Math.round(Stats.maxMp * 0.35)); },
    setElement: function (id, fromUser) {
      if (!ELEMENTS[id]) return;
      if ((id === 'shadow' || id === 'light' || id === 'duality' || id === 'blizzard') && !(J.Story && J.Story.st && J.Story.st.el && J.Story.st.el[id])) return;   // hanya lewat cerita
      const toFu = id.indexOf('fusion_') === 0, fromFu = this.element && this.element.indexOf('fusion_') === 0;
      if (toFu && !Inventory.isActiveFusion(id)) { if (fromUser) UI.toast('Fusion ini ada di Tas Fusion. Pasang ke slot aktif dulu.', 'warn'); return; }   // V1.2.3: hanya 3 Fusion aktif yang bisa dipakai
      if (fromUser && id === this.element) return;
      if (fromUser && toFu && !fromFu) {
        // Fusion menyerap hampir seluruh mana: butuh mana minimal, lalu tersisa 1
        const need = this.fusionNeed();
        if (Stats.mp < need) { UI.toast('Mana tidak cukup untuk Fusion (butuh ' + need + ', punya ' + Math.floor(Stats.mp) + ')', 'warn'); UI.noMana && UI.noMana('ult'); return; }
        Stats.mp = 1; this.manaDrainFx(ELEMENTS[id].color);
      }
      this.element = id;
      this.orb.material.color.setHex(ELEMENTS[id].color);
      document.documentElement.style.setProperty('--ec', ELEMENTS[id].css);
      const color = ELEMENTS[id].color;
      if (UI.ready) UI.refreshSkills();
      // Armor baru menempel ke tulang karakter (lihat armor.js); armor lama dibuang dengan animasi.
      if (J.Armor) J.Armor.set(id, color, !!fromUser);
      if (fromUser) {
        AudioManager.effect('switch', id, 'switch');
        FX.ring(Player.pos, 2.0, color, 0.65, 'expand');
        FX.burst({x:Player.pos.x,y:Player.pos.y+1,z:Player.pos.z}, color, 22, 3.8, 0.8);
        this.elementTransition = { t: 0, duration: 0.72 };
      }
    },

    manaDrainFx: function (color) {
      const v = J.VFX, P = Player.pos; if (!v) return;
      v.sfx('manadrain', 1); v.flash('#7fb8ff', 0.18, 0.3);
      for (let i = 0; i < 28; i++) {
        const a = i / 28 * Math.PI * 2, r = 4 + Math.random() * 2, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r, y = P.y + 0.5 + Math.random() * 2.2;
        v.emit({ x: x, y: y, z: z, vx: -Math.cos(a) * r / 0.7, vz: -Math.sin(a) * r / 0.7, vy: (P.y + 1.2 - y) / 0.7, life: 0.7, s0: 0.5, s1: 0.05, c0: 0x6fb8ff, c1: color, tex: 'glow', add: true, a0: 0.9 });
      }
      v.ringWave(P.x, P.z, 5, 0.5, 0x6fb8ff, 0.7, { opacity: 0.8 });
      const mp = document.getElementById('mpFill'); if (mp) { mp.classList.remove('drain'); void mp.offsetWidth; mp.classList.add('drain'); }
    },

    // Wujud elemental: armor dan siluet berbeda, bukan hanya aura yang berubah warna.
    buildElementForm: function (id, color) {
      if (this.elementForm) {
        Player.model.remove(this.elementForm);
        this.elementForm.traverse(function (o) { if (o.geometry && o.geometry.dispose) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); });
      }
      const root = new THREE.Group(); root.name = 'ElementalForm_' + id;
      const mat = new THREE.MeshStandardMaterial({ color: color, roughness: 0.48, metalness: 0.18, emissive: color, emissiveIntensity: 0.16 });
      const dark = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.42), roughness: 0.78, metalness: 0.08 });
      const add = (geo, material, x, y, z, sx, sy, sz, rz) => { const m = new THREE.Mesh(geo, material); m.position.set(x,y,z); m.scale.set(sx,sy,sz); if(rz)m.rotation.z=rz; root.add(m); return m; };
      // Pelindung dada dan bahu selalu hadir, dengan bentuk spesifik tiap elemen.
      add(new THREE.OctahedronGeometry(0.58, 1), mat, 0, 1.32, 0, 0.78, 0.58, 0.42);
      add(new THREE.BoxGeometry(0.38,0.28,0.42), dark, -0.48,1.48,0,1,1,1);
      add(new THREE.BoxGeometry(0.38,0.28,0.42), dark, 0.48,1.48,0,1,1,1);
      if (id === 'fire') {
        for(let i=0;i<5;i++) add(new THREE.ConeGeometry(0.16,0.58,5), mat, (i-2)*0.2, 2.05+(i%2)*0.12,-0.02,1,1,1,(i-2)*-0.18);
        add(new THREE.ConeGeometry(0.22,0.62,6), dark, 0,0.35,0,1,1,1);
      } else if (id === 'water') {
        for(let i=0;i<3;i++) { add(new THREE.ConeGeometry(0.12,0.8,6),mat,-0.62+i*0.62,1.55,-0.08,1,1,1,Math.PI/2); }
        add(new THREE.TorusGeometry(0.62,0.07,7,24),mat,0,1.12,0,1,1,1,Math.PI/2);
      } else if (id === 'earth') {
        for(let i=0;i<3;i++) add(new THREE.DodecahedronGeometry(0.27,0),dark,(i-1)*0.43,1.85,-0.02,1.1,1.25,0.9);
        add(new THREE.DodecahedronGeometry(0.34,0),mat,0,2.18,0,1.2,0.9,1);
      } else if (id === 'wind') {
        for(let side of [-1,1]) { const wing=add(new THREE.ConeGeometry(0.34,1.15,5),mat,side*0.78,1.58,-0.08,1,1,0.48,side*-0.95); wing.rotation.x=Math.PI/2; }
        add(new THREE.TorusGeometry(0.82,0.045,6,28),mat,0,1.42,0,1,1,1,Math.PI/2);
      } else if (id === 'lightning') {
        for(let side of [-1,1]) { add(new THREE.ConeGeometry(0.13,0.9,4),mat,side*0.36,2.18,-0.02,1,1,1,side*0.45); add(new THREE.BoxGeometry(0.12,0.72,0.12),dark,side*0.65,1.42,0,1,1,1,side*0.35); }
      } else if (id === 'ice') {
        for(let i=0;i<5;i++) add(new THREE.OctahedronGeometry(0.2,0),mat,(i-2)*0.25,2.02+(i%2)*0.16,-0.03,0.8,1.8,0.8);
        add(new THREE.BoxGeometry(0.92,0.12,0.52),dark,0,1.03,0,1,1,1);
      } else {
        // Fusion: dua tanduk kristal dan pelat bahu melebar.
        for(let side of [-1,1]) { add(new THREE.ConeGeometry(0.17,0.72,5),mat,side*0.42,2.12,0,1,1,1,side*0.32); add(new THREE.OctahedronGeometry(0.28,0),dark,side*0.68,1.52,0,1.5,0.8,1); }
      }
      // Lapisan energi tebal: dua sabuk cahaya mengelilingi wujud elemental.
      const auraMat = new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.58, depthWrite: false });
      const beltA = new THREE.Mesh(new THREE.TorusGeometry(0.78,0.105,10,36), auraMat);
      beltA.position.y=1.05; beltA.rotation.x=Math.PI/2; root.add(beltA);
      const beltB = new THREE.Mesh(new THREE.TorusGeometry(0.66,0.075,9,32), auraMat.clone());
      beltB.position.y=1.72; beltB.rotation.x=Math.PI/2; root.add(beltB);
      root.userData.energyBelts=[beltA,beltB];
      root.scale.setScalar(1); Player.model.add(root); this.elementForm=root;
    },

    canAct: function () { return !Stats.dead && !UI.modal && !this.dash && !(Arena.active && (Arena.finished || Arena.countdown > 0)); },

    dmg: function (mul) {
      const crit = Math.random() < Stats.crit;
      const amount = Math.max(1, Math.round(Stats.atk * (Stats.forgeUntil > Game.time ? 1.2 : 1) * mul * rand(0.9, 1.1) * (crit ? 1.6 : 1)));
      return { amount: amount, crit: crit };
    },

    later: function (delay, fn) { this.timers.push({ t: delay, fn: fn }); },

    /* arah bidik: monster terdekat yang diprioritaskan di depan, jika tidak ada pakai arah hadap */
    useCamAim: function () { const q = J.Quality && J.Quality.settings; return !!q && (q.crosshair || q.camMode === 'first'); },
    aim: function () {
      const pp = Player.pos; let h = Player.heading;
      const cam = this.useCamAim();
      if (cam) { const yw = Game.camState.yaw; h = Math.atan2(-Math.sin(yw), -Math.cos(yw)); }
      const fx = Math.sin(h), fz = Math.cos(h);
      let best = null, bs = Infinity;
      for (const m of Monsters.list) {
        if (m.dead || (Arena.active && !m.arenaEnemy)) continue;
        const dx = m.pos.x - pp.x, dz = m.pos.z - pp.z, d = Math.hypot(dx, dz);
        if (d > 18 || d < 0.001) continue;
        if (cam && (dx * fx + dz * fz) / d < 0.9) continue;      // mode bidik: hanya target di dekat tanda bidik (≈25°)
        const score = d - ((dx * fx + dz * fz) / d) * 4;
        if (score < bs) { bs = score; best = m; }
      }
      if (best) {
        const dx = best.pos.x - pp.x, dz = best.pos.z - pp.z, d = Math.hypot(dx, dz);
        return { dir: new THREE.Vector3(dx / d, 0, dz / d), target: best };
      }
      return { dir: new THREE.Vector3(fx, 0, fz), target: null };
    },

    /* V1.2.3: biaya Ultimate = 80% dari MAX MANA (bukan sisa mana), berlaku untuk semua Ultimate pemain. */
    ULT_MANA_PCT: 0.8,
    ultCost: function () { return Math.max(1, Math.round(Stats.maxMp * this.ULT_MANA_PCT)); },
    /* biaya mana efektif sebuah slot (satu-satunya tempat aturan biaya; dipakai cek, potong, dan tampilan) */
    slotCost: function (slot, sk) { return slot === 'ult' ? this.ultCost() : sk.mana; },

    /* slot: 'basic' | 's1' | 's2' | 'ult' */
    cast: function (slot) {
      if (!this.canAct()) return false;
      if (J.Story && J.Story.SK && J.Story.SK.cast(slot)) return true;
      const el = ELEMENTS[this.element], sk = el[slot], key = el.id + ':' + slot;
      if ((this.cd[key] || 0) > 0) return !!(J.Fusion && J.Fusion.recast && J.Fusion.recast(slot, el));
      const cost = this.slotCost(slot, sk);
      if (Stats.mp < cost) { UI.toast(slot === 'ult' ? 'Mana tidak cukup untuk Ultimate (butuh ' + cost + ', punya ' + Math.floor(Stats.mp) + ')' : 'Mana tidak cukup', 'warn'); UI.noMana(slot); return false; }
      const aim = this.aim();
      if (this.useCamAim()) { Player.heading = Math.atan2(aim.dir.x, aim.dir.z); if (Player.model) Player.model.rotation.y = Player.heading; }
      if (sk.type === 'dash' && J.Skills) aim.dir = J.Skills.dashDir(aim);
      if (sk.type === 'chain' && !aim.target) { UI.toast('Tidak ada target di dekat', 'warn'); return false; }

      Stats.mp = Math.max(0, Stats.mp - cost);   // dipotong tepat sekali, setelah semua pengecekan lolos
      if(AudioManager)AudioManager.effect(slot==='basic'?'basic':slot==='ult'?'ultimate':'skill', el.id, slot);
      this.cd[key] = sk.cd;
      Player.heading = Math.atan2(aim.dir.x, aim.dir.z);
      Player.attackT = 0.28;
      if (Arena.active && J.Arena2) J.Arena2.onPlayerCast(slot, el, sk, aim);
      const pp = Player.pos;

      if (slot === 'ult') {
        const center = sk.at === 'self' ? pp.clone() : (aim.target ? aim.target.pos.clone() : pp.clone().addScaledVector(aim.dir, 7));
        this.ultimate(el, sk, center, aim.dir);
        return true;
      }

      if (J.Skills && J.Skills.cast(slot, el, sk, aim)) return true;
      switch (sk.type) {
        case 'proj': this.shoot(el, sk, aim.dir, slot); break;
        case 'melee': this.melee(el, sk, aim.dir); break;
        case 'aoe': {
          const c = sk.at === 'self' ? pp.clone() : (aim.target ? aim.target.pos.clone() : pp.clone().addScaledVector(aim.dir, 5));
          this.aoe(c, sk, el);
          break;
        }
        case 'heal':
          Stats.heal(Math.round(Stats.maxHp * sk.pct));
          FX.ring(pp, 3, el.color, 0.8, 'expand');
          FX.burst(pp, el.color, 14, 4, 0.9);
          break;
        case 'buff':
          this.buff = { t: sk.t, defMul: sk.defMul };
          FX.ring(pp, 2.5, el.color, 0.8, 'expand');
          FX.burst(pp, el.color, 12, 3, 0.8);
          UI.toast('Pertahanan naik ' + Math.round((sk.defMul - 1) * 100) + '% selama ' + sk.t + ' detik', 'good');
          break;
        case 'dash':
          this.dash = { t: 0.2, speed: sk.dist / 0.2, dir: aim.dir.clone(), hit: new Set(), sk: sk, el: el };
          Player.locked = true;
          if (J.Skills) J.Skills.dashStart(el, this.dash);
          break;
        case 'chain': this.chain(el, sk, aim.target); break;
      }
      return true;
    },

    ultimate: function (el, sk, center, dir) {
      const c={x:center.x,y:Game.heightAt(center.x,center.z),z:center.z};
      const self=this, color=el.color;
      UI.banner(el.id.indexOf('fusion_')===0?sk.name.toUpperCase():el.id==='fire'?'METEOR APOCALYPSE':el.id==='water'?'WATER DRAGON':el.id==='earth'?'LIVING EARTH GOLEM':el.id==='wind'?'CATACLYSM TORNADO':el.id==='lightning'?'THUNDERSTORM':'ICE STORM');
      if (J.Skills && J.Skills.ult(el, sk, c, dir)) return;
      FX.ring(c,sk.radius,color,0.8,'telegraph');
      if(el.id==='fire') {
        const g=new THREE.Group();
        const rockMat=FX.mat(0x49352e,1), hotMat=FX.mat(0xff7a20,0.95);
        const core=new THREE.Mesh(new THREE.IcosahedronGeometry(1,2),rockMat); core.scale.set(1.35,1.45,1.28);
        for(let i=0;i<13;i++){const a=i*2.399,r=0.72+(i%3)*0.13;const shard=new THREE.Mesh(new THREE.DodecahedronGeometry(0.28+(i%4)*0.09,0),i%3===0?hotMat:rockMat);shard.position.set(Math.cos(a)*r,Math.sin(a*1.7)*0.9,Math.sin(a)*r);shard.rotation.set(a,a*0.7,a*1.2);g.add(shard);}
        const crack=new THREE.Mesh(new THREE.IcosahedronGeometry(0.94,1),hotMat);crack.scale.set(1.08,1.18,1.05);g.add(crack); core.material=rockMat;
        const halo=new THREE.Mesh(new THREE.SphereGeometry(1.65,10,8),FX.mat(0xff4b16,0.42));
        const tail=new THREE.Mesh(new THREE.ConeGeometry(1.05,3.8,8),FX.mat(0xff6a18,0.8)); tail.rotation.x=Math.PI;
        tail.position.y=2.1; g.add(core,halo,tail);
        g.position.set(c.x,c.y+19,c.z); this._meteor=g;
        FX.add(g,0.95,function(o,k){o.position.y=c.y+19-19*k;o.rotation.y+=0.12;o.scale.setScalar(1+0.12*Math.sin(k*18));});
        this.later(0.9,function(){FX.pillar(c,0xff7a1a,0.65,10,1.4);FX.burst({x:c.x,y:c.y+0.5,z:c.z},0xff8a20,30,9,1);self.aoeHit(c,sk,el,1);});
      } else if(el.id==='water') {
        const g=new THREE.Group(), mat=FX.mat(0x168fca,0.92), glow=FX.mat(0x9beeff,0.9), dark=FX.mat(0x07527f,0.85);
        // Tubuh naga bersegmen dengan sisik, sirip punggung, tanduk, mata, dan kumis.
        for(let i=0;i<11;i++){const r=0.72-i*0.038;const part=new THREE.Mesh(new THREE.SphereGeometry(r,12,9),i%2?glow:mat);part.position.set(0,1.0,-i*0.62);part.scale.set(1,0.82,1.18);g.add(part);
          if(i<9){const fin=new THREE.Mesh(new THREE.ConeGeometry(0.22,0.72,5),dark);fin.position.set(0,1.0+r*0.72,-i*0.62);fin.rotation.x=-0.25;g.add(fin);}}
        const head=new THREE.Mesh(new THREE.SphereGeometry(0.78,14,10),glow);head.position.set(0,1.25,0.95);head.scale.set(1.25,0.82,1.25);g.add(head);
        const snout=new THREE.Mesh(new THREE.ConeGeometry(0.48,1.05,7),mat);snout.position.set(0,1.05,1.72);snout.rotation.x=Math.PI/2;g.add(snout);
        for(const side of [-1,1]){const horn=new THREE.Mesh(new THREE.ConeGeometry(0.18,0.95,6),dark);horn.position.set(side*0.48,1.9,0.72);horn.rotation.z=side*-0.48;g.add(horn);
          const eye=new THREE.Mesh(new THREE.SphereGeometry(0.105,8,6),FX.mat(0xffe66d,1));eye.position.set(side*0.53,1.42,1.25);g.add(eye);
          const whisker=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.07,1.1,5),glow);whisker.position.set(side*0.82,1.12,1.55);whisker.rotation.z=side*0.8;g.add(whisker);
          const fin=new THREE.Mesh(new THREE.ConeGeometry(0.48,1.15,5),dark);fin.position.set(side*0.82,1.45,-0.25);fin.rotation.z=side*Math.PI/2;g.add(fin);}
        g.position.set(c.x,c.y-5,c.z);g.rotation.y=Math.atan2(dir.x,dir.z);
        FX.add(g,1.7,function(o,k){o.position.x=c.x+dir.x*13*k;o.position.z=c.z+dir.z*13*k;o.position.y=c.y-5+Math.sin(k*Math.PI)*10;o.rotation.z=Math.sin(k*12)*0.12;o.scale.setScalar(1+0.12*Math.sin(k*18));});
        FX.ring(c,sk.radius*1.15,0x65dfff,1.0,'expand');
        this.later(0.78,function(){self.aoeHit(c,sk,el,1);});
      } else if(el.id==='earth') {
        // Golem hidup dipanggil setelah hentakan tanah, lalu menjadi sekutu sementara.
        const rise={x:c.x,y:c.y,z:c.z};
        FX.pillar(rise,0xb08a4a,0.8,7,1.5);
        this.later(1.0,function(){
          FX.burst({x:c.x,y:c.y+1,z:c.z},0xd0ad70,28,7,0.9);
          FX.ring(c,sk.radius,0xb08a4a,0.75,'expand');
          self.aoeHit(c,sk,el,1);
          Summons.spawnEarthGolem(c);
        });
      } else if(el.id==='wind') {
        const g=new THREE.Group(), mat=FX.mat(0x9df5d0,0.62);
        for(let i=0;i<6;i++){const h=1.5+i*0.55, r=2.5-i*0.27;const cone=new THREE.Mesh(new THREE.ConeGeometry(r,h,9,1,true),mat);cone.position.y=h*0.5;g.add(cone);}
        for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(1.4+i*0.45,0.09,6,18),FX.mat(0xd8fff0,0.85));ring.position.y=1+i*1.3;ring.rotation.x=Math.PI/2;g.add(ring);}
        g.position.set(c.x,c.y,c.z);
        this.tornado={group:g,center:{x:c.x,y:c.y,z:c.z},time:10,hitCd:0,sk:sk,el:el};
        FX.add(g,10,function(o,k,dt){o.rotation.y+=dt*7.5;o.position.y=c.y+0.25*Math.sin(k*40);});
        UI.toast('Tornado aktif selama 10 detik: menarik lalu melempar musuh!', 'good');
      } else if(el.id==='lightning') {
        for(let i=0;i<24;i++) this.later(0.12+i*0.39,function(){
          const a=rand(0,Math.PI*2),r=Math.sqrt(Math.random())*sk.radius;
          const x=c.x+Math.cos(a)*r,z=c.z+Math.sin(a)*r,p={x:x,y:Game.heightAt(x,z),z:z};
          FX.bolt(new THREE.Vector3(x,p.y+18,z),new THREE.Vector3(x,p.y+0.2,z),0xfff8a0,0.34);
          FX.pillar(p,0xffe14a,0.42,12,0.58);FX.burst({x:p.x,y:p.y+0.2,z:p.z},0xffe14a,10,4.5,0.5);
          self.aoeHit(p,Object.assign({},sk,{radius:2.7,mul:sk.mul*0.22}),el,1);
        });
        this.later(9.55,function(){const y=Game.heightAt(c.x,c.z);FX.bolt(new THREE.Vector3(c.x,y+34,c.z),new THREE.Vector3(c.x,y+0.1,c.z),0xffffff,1.05);FX.pillar(c,0xfff06a,1.2,28,1.4);FX.burst({x:c.x,y:y+0.3,z:c.z},0xffffff,48,13,1.1);self.aoeHit(c,Object.assign({},sk,{radius:sk.radius*1.25,mul:sk.mul*1.4}),el,1);});
      } else if(el.id==='ice') {
        FX.ring(c,sk.radius,0x9feaff,1.25,'expand');
        FX.ring(c,sk.radius*0.72,0xe5fbff,1.0,'expand');
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6,x=c.x+Math.cos(a)*sk.radius*0.82,z=c.z+Math.sin(a)*sk.radius*0.82;
          const p={x,y:Game.heightAt(x,z),z};
          FX.pillar(p,0x9feaff,0.9,3.6,0.42);
        }
        FX.burst({x:c.x,y:c.y+0.2,z:c.z},0xcaf5ff,36,6,1.0);
        this.later(0.42,function(){self.aoeHit(c,Object.assign({},sk,{stun:5}),el,1);});
      } else {
        // Ultimate generic khusus elemental fusion: pusaran warna campuran + ledakan inti.
        const g=new THREE.Group(), core=new THREE.Mesh(new THREE.IcosahedronGeometry(1.5,1),FX.mat(color,0.92));
        const halo=new THREE.Mesh(new THREE.SphereGeometry(2.2,12,9),FX.mat(color,0.24));
        const ring=new THREE.Mesh(new THREE.TorusGeometry(2.7,0.16,8,32),FX.mat(0xffffff,0.8));
        ring.rotation.x=Math.PI/2;g.add(core,halo,ring);g.position.set(c.x,c.y+3,c.z);
        FX.add(g,1.0,function(o,k,dt){o.rotation.y+=dt*4;o.rotation.x+=dt*1.8;o.scale.setScalar(0.7+0.8*Math.sin(k*Math.PI));});
        FX.ring(c,sk.radius,color,1.1,'expand');
        this.later(0.65,function(){FX.burst({x:c.x,y:c.y+0.4,z:c.z},color,38,9,0.9);self.aoeHit(c,sk,el,1);});
      }
      // Pecahan blok hanya untuk ultimate, bukan serangan biasa.
      if (sk.destroy) this.later(el.id==='fire'?0.92:el.id==='earth'?1.02:0.48,function(){Physics.breakAt(c,sk.radius,el.id==='earth'?9:7);});
    },

    melee: function (el, sk, dir) {
      const pp=Player.pos, reach=sk.range||2.8;
      const center={x:pp.x+dir.x*1.25,y:Game.heightAt(pp.x+dir.x*1.25,pp.z+dir.z*1.25)+0.15,z:pp.z+dir.z*1.25};
      FX.ring(center,reach,el.color,.28,'expand');
      FX.burst({x:center.x,y:center.y+0.45,z:center.z},el.color,12,3.4,.32);
      let hit=0;
      for(const m of Monsters.list){
        if(m.dead||(Arena.active&&!m.arenaEnemy))continue;
        const dx=m.pos.x-pp.x,dz=m.pos.z-pp.z,d=Math.hypot(dx,dz);
        if(d>reach+m.radius)continue;
        const facing=(dx*dir.x+dz*dir.z)/Math.max(.001,d);
        if(facing<.18)continue;
        Monsters.hurt(m,this.dmg(sk.mul),el.id,sk,center);hit++;
      }
      if(!hit)FX.ring(center,1.15,0xe0c28a,.22,'expand');
    },

    shoot: function (el, sk, dir, slot) {
      const vis = J.Skills ? J.Skills.projVis(el.id, slot || 'basic', sk, dir) : null;
      let g;
      if (vis) g = vis.mesh;
      else {
        const pm = projMat(el.color);
        g = new THREE.Group();
        const core = new THREE.Mesh(geo.sphere, pm.core); core.scale.setScalar(sk.size);
        const halo = new THREE.Mesh(geo.sphere, pm.halo); halo.scale.setScalar(sk.size * 2.25);
        g.add(core, halo);
      }
      Game.scene.add(g);
      const pp = Player.pos;
      this.projs.push({
        mesh: g, x: pp.x + dir.x * 0.8, z: pp.z + dir.z * 0.8, dx: dir.x, dz: dir.z, vis: vis,
        speed: sk.speed, life: sk.range / sk.speed, sk: sk, el: el, size: sk.size, hit: new Set()
      });
    },

    aoe: function (center, sk, el) {
      const ticks = sk.ticks || 1, itv = sk.interval || 0, delay = sk.delay || 0;
      const total = delay + (ticks - 1) * itv;
      FX.ring(center, sk.radius, el.color, Math.max(0.2, total + 0.05), 'telegraph');
      if (sk.drop) FX.drop(center, delay, el.color);
      const self = this;
      for (let i = 0; i < ticks; i++) this.later(delay + i * itv, function () { self.aoeHit(center, sk, el, ticks); });
    },

    aoeHit: function (center, sk, el, ticks) {
      FX.ring(center, sk.radius, el.color, 0.45, 'expand');
      FX.burst({ x: center.x, y: center.y, z: center.z }, el.color, 10, 7, 0.6);
      if (sk.bolt) {
        if (ticks === 1) FX.pillar(center, el.color, 0.3, 14, 0.4);
        else for (let b = 0; b < 2; b++) {
          const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * sk.radius;
          FX.pillar({ x: center.x + Math.cos(a) * r, z: center.z + Math.sin(a) * r }, el.color, 0.3, 14, 0.35);
        }
      }
      for (const m of Monsters.list) {
        if (m.dead || (Arena.active && !m.arenaEnemy)) continue;
        const d = Math.hypot(m.pos.x - center.x, m.pos.z - center.z) - m.radius;
        if (d > sk.radius) continue;
        Monsters.hurt(m, this.dmg(sk.mul), el.id, sk, center);
      }
    },

    chain: function (el, sk, first) {
      const hit = new Set();
      let cur = first, from = Player.pos.clone(); from.y += 1.3;
      for (let i = 0; i <= sk.jumps && cur; i++) {
        hit.add(cur);
        const to = cur.pos.clone(); to.y += 1.1;
        FX.bolt(from, to, el.color, 0.25);
        Monsters.hurt(cur, this.dmg(sk.mul * Math.pow(0.85, i)), el.id, sk, Player.pos);
        from = to;
        // target berikutnya: monster terdekat yang belum tersambar
        let next = null, nd = 8;
        for (const m of Monsters.list) {
          if (m.dead || (Arena.active && !m.arenaEnemy) || hit.has(m)) continue;
          const d = Math.hypot(m.pos.x - cur.pos.x, m.pos.z - cur.pos.z);
          if (d < nd) { nd = d; next = m; }
        }
        cur = next;
      }
    },

    explode: function (p) {
      const c = { x: p.x, y: Game.heightAt(p.x, p.z), z: p.z };
      if (p.vis && J.Skills) { J.Skills.area(c, p.sk.explode, p.sk.mul * 0.5, { burn: p.sk.burn }, p.el); return; }
      this.aoeHit(c, { radius: p.sk.explode, mul: p.sk.mul * 0.5, burn: p.sk.burn }, p.el, 1);
    },

    update: function (dt) {
      this.saveClock=(this.saveClock||0)+dt; if(this.saveClock>=5){this.saveClock=0;Stats.saveLocal();}
      for (const k in this.cd) if (this.cd[k] > 0) this.cd[k] = Math.max(0, this.cd[k] - dt);
      if (this.elementTransition && this.elementForm) {
        const tr=this.elementTransition; tr.t=Math.min(tr.duration,tr.t+dt);
        const p=tr.t/tr.duration; const eased=1-Math.pow(1-p,3);
        const pulse=Math.sin(p*Math.PI)*0.16;
        this.elementForm.scale.setScalar(Math.max(0.01,eased*(1+pulse)));
        this.elementForm.rotation.y += dt*2.4;
        if(this.elementForm.userData.energyBelts){this.elementForm.userData.energyBelts[0].rotation.z+=dt*2.8;this.elementForm.userData.energyBelts[1].rotation.z-=dt*3.6;}
        if(tr.t>=tr.duration){this.elementForm.scale.setScalar(1);this.elementTransition=null;}
      }

      // Animasi aura fusion untuk semua enam elemen; objek dibuat sekali agar ringan di HP.
      if (this.fusion) {
        const f = this.fusion; f.time += dt;
        f.auraA.rotation.z += dt * 1.25;
        f.auraB.rotation.z -= dt * 1.8;
        f.auraA.material.opacity = 0.22 + 0.12 * (0.5 + 0.5 * Math.sin(f.time * 4));
        f.auraB.material.opacity = 0.18 + 0.14 * (0.5 + 0.5 * Math.sin(f.time * 5 + 1));
        for (let i=0;i<f.sparks.length;i++) {
          const a = f.time * (1.1 + (i%3)*0.25) + i * Math.PI * 2 / f.sparks.length;
          const r = 0.62 + 0.12 * Math.sin(f.time*2+i);
          f.sparks[i].position.set(Math.cos(a)*r, 0.65 + ((i%4)*0.42) + 0.12*Math.sin(f.time*3+i), Math.sin(a)*r);
          const pulse = 0.7 + 0.45 * (0.5 + 0.5*Math.sin(f.time*6+i));
          f.sparks[i].scale.setScalar(pulse);
        }
      }

      if (this.buff) { this.buff.t -= dt; if (this.buff.t <= 0) this.buff = null; }

      for (let i = this.timers.length - 1; i >= 0; i--) {
        const t = this.timers[i];
        t.t -= dt;
        if (t.t <= 0) { this.timers.splice(i, 1); t.fn(); }
      }
      // Tornado Angin aktif 10 detik: menarik target ke pusat, lalu knockback saat akhir.
      if(this.tornado){const tw=this.tornado;tw.time-=dt;tw.hitCd-=dt;tw.group.rotation.y+=dt*7.5;
        for(const m of Monsters.list){if(m.dead||(Arena.active&&!m.arenaEnemy))continue;const dx=tw.center.x-m.pos.x,dz=tw.center.z-m.pos.z,d=Math.hypot(dx,dz);if(d<tw.sk.radius+4&&d>0.05){const bk=m.def.boss?0.25:1;const pull=Math.min(3.8*dt,d*0.22)*bk;m.pos.x+=dx/d*pull;m.pos.z+=dz/d*pull;if(tw.hitCd<=0&&d<tw.sk.radius){Monsters.hurt(m,{amount:Math.max(1,Math.round(Stats.atk*tw.sk.mul*0.10)),crit:false},'wind',{stun:0.12},tw.center);}}}
        if(tw.hitCd<=0)tw.hitCd=0.5;
        if(tw.time<=0){for(const m of Monsters.list){if(m.dead||(Arena.active&&!m.arenaEnemy))continue;const dx=m.pos.x-tw.center.x,dz=m.pos.z-tw.center.z,d=Math.hypot(dx,dz);if(d<tw.sk.radius+3&&d>0.01){const bk2=m.def.boss?0.25:1;m.pos.x+=dx/d*5.5*bk2;m.pos.z+=dz/d*5.5*bk2;}}Game.scene.remove(tw.group);this.tornado=null;}
      }

      if (Input.attackHeld && this.canAct()) this.cast('basic');

      // dash angin
      if (this.dash) {
        const d = this.dash, step = d.speed * dt;
        d.t -= dt;
        /* V2.3.0: sub-step <=0.4 m (anti-tembus tembok saat dash) + dash renang: bergerak di air, tinggi mengikuti permukaan */
        const sw = !!Player.swimming, nsub = Math.max(1, Math.ceil(step / 0.4)), sx = d.dir.x * step / nsub, sz = d.dir.z * step / nsub;
        for (let q = 0; q < nsub; q++) {
          const nx = Player.pos.x + sx, nz = Player.pos.z + sz;
          if (Game.heightAt(nx, nz) > Config.walkableMin || (sw && J.World.riverInfo && J.World.riverInfo(nx, nz) !== null)) { Player.pos.x = nx; Player.pos.z = nz; }
          Player.resolveCollisions(Game);
        }
        const stillW = sw && Game.heightAt(Player.pos.x, Player.pos.z) < -0.45 && J.World.riverInfo && J.World.riverInfo(Player.pos.x, Player.pos.z) !== null;
        if (sw && !stillW) Player.pos.y = Game.heightAt(Player.pos.x, Player.pos.z);
        else if (sw) { Player.pos.y = (J.World.water ? J.World.water.position.y : 0) - 0.95; Player.state = 'Dash Air'; Player.heading = Math.atan2(d.dir.x, d.dir.z); if (J.Water20 && J.Water20.dashFx) J.Water20.dashFx(dt, Player.pos, d.dir); }
        else Player.pos.y = Game.heightAt(Player.pos.x, Player.pos.z);
        Player.model.position.copy(Player.pos);
        Stats.iframe = Math.max(Stats.iframe, 0.15);
        Player.attackT = 0.1;
        if (J.Skills) J.Skills.dashTick(d.el, d, dt); else if (Math.random() < 0.8) FX.burst(Player.pos, d.el.color, 2, 2, 0.3);
        for (const m of Monsters.list) {
          if (m.dead || (Arena.active && !m.arenaEnemy) || d.hit.has(m)) continue;
          if (Math.hypot(m.pos.x - Player.pos.x, m.pos.z - Player.pos.z) < m.radius + 1.0) {
            d.hit.add(m);
            Monsters.hurt(m, this.dmg(d.sk.mul), d.el.id, d.sk, Player.pos);
            FX.burst(m.pos, d.el.color, 8, 5, 0.4);
          }
        }
        if (d.t <= 0) { if (J.Skills) J.Skills.dashEnd(d.el, d); this.dash = null; if (Player.model && Player.model.rotation.x) Player.model.rotation.x = 0; }
      }

      // peluru pemain
      for (let i = this.projs.length - 1; i >= 0; i--) {
        const p = this.projs[i];
        p.x += p.dx * p.speed * dt; p.z += p.dz * p.speed * dt; p.life -= dt;
        p.mesh.position.set(p.x, Game.heightAt(p.x, p.z) + 1.1, p.z);
        if (p.vis) p.vis.tick(p, dt);
        let done = p.life <= 0;
        for (const m of Monsters.list) {
          if (m.dead || (Arena.active && !m.arenaEnemy) || p.hit.has(m)) continue;
          if (Math.hypot(m.pos.x - p.x, m.pos.z - p.z) < m.radius + p.size) {
            p.hit.add(m);
            Monsters.hurt(m, this.dmg(p.sk.mul), p.el.id, p.sk, { x: p.x, z: p.z });
            if (p.vis) { if (!p.sk.explode && p.vis.hit) p.vis.hit(p); } else FX.burst(p.mesh.position, p.el.color, 6, 4, 0.4);
            if (!p.sk.pierce) { done = true; break; }
          }
        }
        if (done) {
          if (p.sk.explode) { if (p.vis && p.vis.hit) p.vis.hit(p); this.explode(p); }
          Game.scene.remove(p.mesh);
          if (p.vis && J.VFX) J.VFX.disposeTree(p.mesh);
          this.projs.splice(i, 1);
        }
      }
    }
  };

  /* ========================================================
     UI: HUD, tombol, modal
     ======================================================== */
  function setText(el, s) { if (el._t !== s) { el.textContent = s; el._t = s; } }

  const UI = {
    ready: false, modal: null, el: {}, invFilter: 'all', selectedItem: 'potion', teleporting: false,

    init: function () {
      const e = this.el;
      ['lvText', 'buffText', 'hpFill', 'hpText', 'mpFill', 'mpText', 'expFill', 'expText',
        'qName', 'qDesc', 'qProg', 'btnInteract', 'btnAttack', 'btnSkill1', 'btnSkill2', 'btnUlt',
        'bnAttack', 'bnSkill1', 'bnSkill2', 'bnUlt', 'dialog', 'inventory', 'invStats', 'invList',
        'toasts', 'banner', 'hurtFlash', 'deathBox', 'fusionBag', 'elemBar', 'btnMap', 'mapPanel', 'mapDestinations', 'travelLoading', 'travelTitle', 'travelSubtitle'].forEach(function (id) { e[id] = $(id); });

      // pemilih elemen: tab ELEMEN (6 dasar) dan tab FUSION (15, yang belum terbuka terkunci)
      this.ebtns = {}; this.pickTab = 'el';
      e.elemBar.innerHTML = '<div class="ptabs"><button type="button" class="ptab sel" data-t="el">ELEMEN</button><button type="button" class="ptab" data-t="fu">FUSION</button></div><div class="plist"></div>';
      const self = this;
      e.elemBar.querySelectorAll('.ptab').forEach(function (tb) { tb.addEventListener('pointerdown', function (ev) { ev.preventDefault(); self.pickTab = tb.dataset.t; self.renderPicker(); }); });
      this.renderPicker();

      // tombol aksi
      const press = function (btn, fn, hold) {
        btn.addEventListener('pointerdown', function (ev) {
          ev.preventDefault();
          btn.classList.add('pressed');
          if (hold) hold(true);
          fn();
        });
        const up = function () { btn.classList.remove('pressed'); if (hold) hold(false); };
        btn.addEventListener('pointerup', up);
        btn.addEventListener('pointercancel', up);
        btn.addEventListener('pointerleave', up);
      };
      press(e.btnAttack, function () { Combat.cast('basic'); }, function (v) { Input.attackHeld = v; });
      press(e.btnSkill1, function () { Combat.cast('s1'); });
      press(e.btnSkill2, function () { Combat.cast('s2'); });
      press(e.btnUlt, function () { Combat.cast('ult'); });
      e.btnInteract.addEventListener('pointerdown', function (ev) { ev.preventDefault(); NPCs.interact(); });
      $('btnBag').addEventListener('pointerdown', function (ev) { ev.preventDefault(); self.toggleInventory(); });
      e.btnMap.addEventListener('pointerdown', function (ev) { ev.preventDefault(); self.toggleMap(); });
      $('mapClose').addEventListener('click', function () { self.setModal(null); });
      $('invClose').addEventListener('click', function () { self.setModal(null); });
      $('fbClose').addEventListener('click', function () { self.setModal(null); });
      $('fbSwap').addEventListener('click', function () { self.doFusionSwap(); });
      $('invTabs').addEventListener('click', function (ev) { const b = ev.target.closest('[data-filter]'); if (!b) return; self.invFilter = b.dataset.filter; self.renderInventory(); });
      $('btnRespawn').addEventListener('click', function () { Stats.respawn(); });

      // keyboard (tes di komputer)
      window.addEventListener('keydown', function (ev) {
        if (ev.repeat) return;
        switch (ev.code) {
          case 'KeyJ': Input.attackHeld = true; Combat.cast('basic'); break;
          case 'Digit1': Combat.cast('s1'); break;
          case 'Digit2': Combat.cast('s2'); break;
          case 'Digit3': Combat.cast('ult'); break;
          case 'KeyE': NPCs.interact(); break;
          case 'KeyI': self.toggleInventory(); break;
          case 'KeyM': self.toggleMap(); break;
          case 'KeyQ': if (!self.modal && !Stats.dead) { const base = ORDER.filter(function (x) { return x.indexOf('fusion_') < 0; }), cur = Combat.element, i = base.indexOf(cur); Combat.setElement(base[(i + 1) % base.length], true); } break;
        }
      });
      window.addEventListener('keyup', function (ev) { if (ev.code === 'KeyJ') Input.attackHeld = false; });

      this.ready = true;
      this.refreshSkills();
    },

    toast: function (text, cls) {
      const d = document.createElement('div');
      d.className = 'toast ' + (cls || '');
      d.textContent = text;
      this.el.toasts.appendChild(d);
      while (this.el.toasts.children.length > 4) this.el.toasts.removeChild(this.el.toasts.firstChild);
      setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 2600);
    },

    banner: function (text) {
      const b = this.el.banner;
      b.textContent = text;
      b.classList.remove('show');
      void b.offsetWidth;
      b.classList.add('show');
    },

    flash: function () {
      const f = this.el.hurtFlash;
      f.classList.remove('on');
      void f.offsetWidth;
      f.classList.add('on');
    },

    renderPicker: function () {
      const bar = this.el && this.el.elemBar; if (!bar) return;
      const list = bar.querySelector('.plist'); if (!list) return;
      const self = this; list.innerHTML = ''; this.ebtns = {};
      bar.querySelectorAll('.ptab').forEach(function (t) { t.classList.toggle('sel', t.dataset.t === self.pickTab); });
      bar.classList.toggle('tab-fu', this.pickTab === 'fu');
      const mk = function (id, name, css, locked, hint) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'ebtn' + (locked ? ' locked' : '') + (id.indexOf('fusion_') === 0 ? ' fu' : '');
        b.textContent = (locked ? '🔒 ' : '') + name; b.style.setProperty('--c', css);
        b.addEventListener('pointerdown', function (ev) { ev.preventDefault(); if (self.modal || Stats.dead) return; if (locked) { self.toast(hint, 'warn'); return; } Combat.setElement(id, true); });
        list.appendChild(b); if (!locked) self.ebtns[id] = b;
      };
      // hanya Fusion yang SUDAH digabung yang ditampilkan; yang belum didapat disembunyikan
      const owned = Inventory.fusionOwned();
      const ftab = bar.querySelector('.ptab[data-t="fu"]'); if (ftab) ftab.style.display = owned.length ? '' : 'none';
      if (!owned.length && this.pickTab === 'fu') { this.pickTab = 'el'; bar.querySelectorAll('.ptab').forEach(function (t) { t.classList.toggle('sel', t.dataset.t === 'el'); }); bar.classList.remove('tab-fu'); }
      if (this.pickTab === 'fu') {
        // V1.2.3: hanya maksimal 3 Fusion aktif yang tampil; sisanya ada di Tas Fusion
        Inventory.normalizeFusions().forEach(function (id) { const inf = Inventory.fusionInfo(id); if (inf) mk(id, inf.name, inf.color, false); });
        const tb = document.createElement('button'); tb.type = 'button'; tb.className = 'ebtn fu bagbtn'; tb.style.setProperty('--c', '#e5b85c');
        tb.textContent = '🎒 TAS (' + Inventory.fusionBag().length + ')';
        tb.addEventListener('pointerdown', function (ev) { ev.preventDefault(); if (self.modal || Stats.dead) return; self.openFusionBag(); });
        list.appendChild(tb);
      } else {
        ORDER.filter(function (id) { return id.indexOf('fusion_') < 0; }).forEach(function (id) { mk(id, ELEMENTS[id].name, ELEMENTS[id].css, false); });
      }
      this.refreshSelected && this.refreshSelected();
      for (const id in this.ebtns) this.ebtns[id].classList.toggle('sel', id === Combat.element);
    },
    /* ===== Menu Tas Fusion (V1.2.3) ===== */
    fbSel: { slot: -1, bag: null }, fbInfo: null,
    openFusionBag: function () { this.fbSel = { slot: -1, bag: null }; this.fbInfo = null; this.setModal('fusionbag'); },
    doFusionSwap: function () {
      const sel = this.fbSel; if (sel.slot < 0 || !sel.bag) return;
      if (Inventory.swapFusion(sel.slot, sel.bag)) { this.fbSel = { slot: -1, bag: null }; this.renderFusionBag(); }
    },
    renderFusionBag: function () {
      if (this.modal !== 'fusionbag') return;
      const self = this, act = Inventory.normalizeFusions(), all = Inventory.fusionOwned();
      const A = $('fbActive'), B = $('fbBag'); A.innerHTML = ''; B.innerHTML = '';
      const sel = this.fbSel;
      if (sel.bag && all.indexOf(sel.bag) < 0) sel.bag = null;
      if (sel.slot >= act.length) sel.slot = -1;
      const card = function (id, cls, badge) {
        const inf = Inventory.fusionInfo(id), b = document.createElement('button');
        b.type = 'button'; b.className = 'fb-card ' + cls; b.style.setProperty('--c', inf.color);
        const bd = document.createElement('span'); bd.className = 'fb-badge'; bd.textContent = badge;
        const nm = document.createElement('b'); nm.className = 'fb-name'; nm.textContent = inf.name;
        const rr = document.createElement('span'); rr.className = 'fb-rar'; rr.style.color = inf.rarityColor; rr.textContent = inf.rarity;
        b.appendChild(bd); b.appendChild(nm); b.appendChild(rr); return b;
      };
      for (let i = 0; i < Inventory.FUSION_SLOTS; i++) {
        const id = act[i];
        if (!id) { const e = document.createElement('div'); e.className = 'fb-card empty'; e.textContent = 'SLOT ' + (i + 1) + ' KOSONG'; A.appendChild(e); continue; }
        const b = card(id, 'active' + (sel.slot === i ? ' sel' : ''), '● AKTIF · SLOT ' + (i + 1));
        b.addEventListener('click', function () { self.fbSel.slot = (self.fbSel.slot === i ? -1 : i); self.fbInfo = id; self.renderFusionBag(); });
        A.appendChild(b);
      }
      all.forEach(function (id) {
        const isAct = act.indexOf(id) >= 0;
        const b = card(id, isAct ? 'inuse' : 'stored' + (sel.bag === id ? ' sel' : ''), isAct ? 'AKTIF' : '🎒 TAS');
        b.addEventListener('click', function () { if (!isAct) self.fbSel.bag = (self.fbSel.bag === id ? null : id); self.fbInfo = id; self.renderFusionBag(); });
        B.appendChild(b);
      });
      if (!all.length) B.innerHTML = '<div class="inv-empty">Belum ada Fusion. Gabungkan dua Inti Boss di TAS PETUALANG.</div>';
      $('fbActiveCount').textContent = act.length + ' / ' + Inventory.FUSION_SLOTS;
      $('fbBagCount').textContent = all.length + ' DIMILIKI · ' + (all.length - act.length) + ' DI TAS';
      const inf = this.fbInfo && all.indexOf(this.fbInfo) >= 0 ? Inventory.fusionInfo(this.fbInfo) : null, D = $('fbDetail');
      if (inf) {
        D.innerHTML = '';
        const h = document.createElement('div'); h.className = 'fb-dname'; h.style.color = inf.color; h.textContent = inf.name;
        const r = document.createElement('span'); r.className = 'fb-drar'; r.style.color = inf.rarityColor; r.style.borderColor = inf.rarityColor; r.textContent = inf.rarity.toUpperCase();
        const st = document.createElement('span'); st.className = 'fb-dstate'; st.textContent = act.indexOf(inf.id) >= 0 ? 'AKTIF (slot ' + (act.indexOf(inf.id) + 1) + ')' : 'DI TAS';
        const p = document.createElement('p'); p.textContent = inf.desc;
        h.appendChild(r); h.appendChild(st); D.appendChild(h); D.appendChild(p);
      } else D.innerHTML = '<p>Ketuk sebuah Fusion untuk melihat nama, rarity, dan deskripsinya.</p>';
      const btn = $('fbSwap'), ok = sel.slot >= 0 && !!sel.bag;
      btn.disabled = !ok;
      btn.textContent = ok ? 'GANTI ' + ELEMENTS[act[sel.slot]].name.toUpperCase() + ' → ' + ELEMENTS[sel.bag].name.toUpperCase() : '1) PILIH SLOT AKTIF  2) PILIH FUSION DARI TAS';
    },
    noMana: function (slot) {
      const map = { s1: 'btnSkill1', s2: 'btnSkill2', ult: 'btnUlt' };
      const b = this.el[map[slot]];
      if (!b) return;
      b.classList.add('nomana');
      setTimeout(function () { b.classList.remove('nomana'); }, 300);
    },

    refreshSkills: function () {
      const el = ELEMENTS[Combat.element];
      this.el.bnAttack.textContent = el.basic.name;
      this.el.bnSkill1.textContent = el.s1.name;
      this.el.bnSkill2.textContent = el.s2.name;
      this.el.bnUlt.textContent = el.ult.name + ' · ' + Combat.ultCost() + ' MP';
      for (const id in this.ebtns) this.ebtns[id].classList.toggle('sel', id === Combat.element);
    },

    showDeath: function (v) { this.el.deathBox.style.display = v ? 'flex' : 'none'; },

    setModal: function (name) {
      this.modal = name;
      this.el.dialog.style.display = name === 'dialog' ? 'block' : 'none';
      this.el.inventory.style.display = name === 'inventory' ? 'block' : 'none';
      this.el.mapPanel.style.display = name === 'map' ? 'block' : 'none';
      this.el.fusionBag.style.display = name === 'fusionbag' ? 'block' : 'none';
      if (name) { Input.attackHeld = false; Player.locked = true; }
      if (name === 'inventory') this.renderInventory();
      if (name === 'map') this.renderMap();
      if (name === 'fusionbag') this.renderFusionBag();
    },

    toggleInventory: function () {
      if (Stats.dead) return;
      if (this.modal === 'inventory') this.setModal(null);
      else if (!this.modal) this.setModal('inventory');
    },

    toggleMap: function () {
      if (Stats.dead || Arena.active) return;
      if (this.modal === 'map') this.setModal(null);
      else if (!this.modal) this.setModal('map');
    },


    /* Titik muncul aman: di dalam pulau, bukan air, tidak menabrak pohon/batu/bangunan.
       (Perbaikan: sebelumnya memakai titik tetap dan ketinggian absolut sehingga gagal di Pulau Langit.) */
    pickSpawn: function (island) {
      const base = island.baseHeight || 0;
      // V1.2.3: pulau dengan `spawn` terkonfigurasi -> tiba di titik aman (jauh dari boss); cari titik bebas terdekat.
      const sp = J.World.spawnPoint(island);
      if (sp) {
        for (let r = 0; r <= 20; r += 2) {
          const steps = r === 0 ? 1 : 12;
          for (let i = 0; i < steps; i++) {
            const a = (i / steps) * Math.PI * 2, x = sp.x + Math.cos(a) * r, z = sp.z + Math.sin(a) * r;
            const h = Game.heightAt(x, z);
            if (!Number.isFinite(h) || !(h - base > 0.8)) continue;
            let ok = true;
            for (const c of Game.colliders) { if (Math.hypot(c.x - x, c.z - z) < c.r + 1.8) { ok = false; break; } }
            if (ok) return { x: x, z: z };
          }
        }
      }
      for (let r = 12; r <= Math.min(60, island.radius * 0.6); r += 4) {
        for (let i = 0; i < 16; i++) {
          const a = Math.PI / 2 + (i / 16) * Math.PI * 2, x = island.x + Math.cos(a) * r, z = island.z + Math.sin(a) * r;
          const h = Game.heightAt(x, z);
          if (!(h - base > 0.8) || !Number.isFinite(h)) continue;
          let ok = true;
          for (const c of Game.colliders) { if (Math.hypot(c.x - x, c.z - z) < c.r + 1.8) { ok = false; break; } }
          if (ok) return { x: x, z: z };
        }
      }
      return { x: island.x, z: island.z + 12 };
    },
    nearestIslandId: function () { return J.World.nearestIsland(Player.pos.x, Player.pos.z).island.id; },

    travelToIsland: function (island) {
      if (this.teleporting || !island || Stats.dead || Arena.active) return;
      const here = J.World.nearestIsland(Player.pos.x, Player.pos.z);
      if (here.island.id === island.id && here.ratio < 0.9) { this.setModal(null); this.toast('Kamu sudah berada di '+island.name,'good'); return; }
      this.teleporting = true;
      this.setModal(null);
      const self = this, done = function () {
        self.el.travelLoading.classList.remove('show');
        self.el.travelLoading.setAttribute('aria-hidden','true');
        self.teleporting = false;
      };
      // Pengaman: layar muat tidak boleh macet selamanya.
      const guard = window.setTimeout(function () { if (self.teleporting) { console.warn('Teleport guard'); done(); } }, 6000);
      try {
        Input.joy.x = Input.joy.y = 0; Input.kb.x = Input.kb.y = 0; Input.move.x = Input.move.y = Input.moveMag = 0; Input.jump = false;
        if (Input.keys) Object.keys(Input.keys).forEach(key => { Input.keys[key] = false; });
        this.el.travelTitle.textContent = 'Menuju '+island.name;
        this.el.travelSubtitle.textContent = 'Menyiapkan wilayah '+(island.biome==='snow'?'bersalju':island.biome==='volcano'?'vulkanik':island.biome==='reef'?'terumbu karang':island.biome==='forest'?'hutan':island.biome==='sky'?'langit':'awal')+'...';
        this.el.travelLoading.classList.add('show');
        this.el.travelLoading.setAttribute('aria-hidden','false');
      } catch (e) { console.error(e); }
      window.setTimeout(() => {
        try {
          if (Combat.dash) { Combat.dash = null; }
          Combat.projs.forEach(p => { Game.scene.remove(p.mesh); if (p.vis && J.VFX) J.VFX.disposeTree(p.mesh); }); Combat.projs.length = 0;
          const sp = this.pickSpawn(island);
          Player.pos.set(sp.x, Game.heightAt(sp.x, sp.z) + 0.15, sp.z);
          Player.model.position.copy(Player.pos);
          Player.vy = 0; Player.grounded = true; Player.heading = 0; Player.locked = false;
          if (J.World) J.World.setBiome(island.id);
          if (J.CameraRig) { J.CameraRig.first = true; }
          if (J.Chunks) J.Chunks.forceUpdate();      // lepas wilayah lama, muat wilayah tujuan (di balik layar loading)
          // Tunggu sampai pulau benar-benar siap: pemain menapak tanah, dan beberapa frame sudah dirender.
          let frames = 0, waited = 0;
          const check = () => {
            waited += 1; frames += 1;
            const ground = Game.heightAt(Player.pos.x, Player.pos.z);
            const ready = Number.isFinite(Player.pos.x + Player.pos.y + Player.pos.z) && Player.grounded && Math.abs(Player.pos.y - ground) < 1.5 && frames >= 4 && (!J.Chunks || J.Chunks.ready());
            if (ready || waited > 90) {
              window.clearTimeout(guard); done();
              this.toast('Tiba di '+island.name,'good');
            } else window.requestAnimationFrame(check);
          };
          window.setTimeout(() => window.requestAnimationFrame(check), 350);
        } catch (e) { console.error('Teleport gagal', e); window.clearTimeout(guard); done(); this.toast('Teleportasi gagal, coba lagi.','warn'); }
      }, 700);
    },

    renderMap: function () {
      const box=this.el.mapDestinations; box.innerHTML='';
      for(const island of Config.islands){
        const unlocked=Stats.level>=island.minLevel||!!(J.Story&&J.Story.islandPass&&J.Story.islandPass(island.id));
        const b=document.createElement('button'); b.type='button'; b.className='map-destination'+(unlocked?'':' locked'); b.disabled=!unlocked;
        const label=island.biome==='grass'?'Padang awal':island.biome==='forest'?'Hutan lebat':island.biome==='reef'?'Karang pesisir':island.biome==='snow'?'Pegunungan es':island.biome==='sky'?'Kepulauan awan':'Kawah vulkanik';
        b.innerHTML='<b>'+island.name+'</b><small>'+label+' · '+(unlocked?'Terbuka':'Terbuka pada Lv '+island.minLevel)+'</small>';
        if(unlocked)b.addEventListener('click',()=>this.travelToIsland(island));
        box.appendChild(b);
      }
    },

    renderInventory: function () {
      const s = Stats, self = this;
      const stats = [
        ['LEVEL', 'Lv. ' + s.level], ['HP', Math.ceil(s.hp) + ' / ' + s.maxHp],
        ['MP', Math.floor(s.mp) + ' / ' + s.maxMp], ['ATK', s.atk],
        ['DEF', Math.round(s.def)], ['KRITIK', Math.round(s.crit * 100) + '%']
      ];
      this.el.invStats.innerHTML = stats.map(function (v) { return '<div class="inv-stat"><small>' + v[0] + '</small><b>' + v[1] + '</b></div>'; }).join('');
      $('invGold').textContent = Inventory.count('gold') + ' G';
      $('invElement').textContent = 'ELEMEN ' + ELEMENTS[Combat.element].name.toUpperCase();

      const categories = {
        gold: 'material', core: 'material', fire: 'material', stone: 'material',
        forestBloom: 'material', iceShard: 'material', magmaCore: 'material', coralPearl: 'material', skyCrystal: 'material', fireblaze:'material', tidalheart:'material', terracore:'material', windcrest:'material', lightning:'material', frostheart:'material',
        potion: 'consumable'
      };
      const icons = { gold: '◈', core: '✧', fire: '🔥', stone: '◆', forestBloom: '🌿', iceShard: '❄', magmaCore: '🌋', coralPearl: '🪸', skyCrystal: '💎', fireblaze:'🔥', tidalheart:'🌊', terracore:'🪨', windcrest:'🌪️', lightning:'⚡', frostheart:'❄️', potion: '🧪' };
      const entries = ITEM_ORDER.filter(function (id) {
        return self.invFilter === 'all' || categories[id] === self.invFilter || (id.indexOf('fusion_')===0 && self.invFilter==='material');
      });
      const list = this.el.invList;
      list.innerHTML = '';
      document.querySelectorAll('.inv-tab').forEach(function (b) { b.classList.toggle('active', b.dataset.filter === self.invFilter); });
      let total = 0;
      entries.forEach(function (id) {
        const def = ITEM_DEFS[id], n = Inventory.count(id); total += n;
        const row = document.createElement('button');
        row.type = 'button'; row.className = 'inv-slot' + (self.selectedItem === id ? ' selected' : '');
        row.innerHTML = '<span class="inv-item-icon">' + (icons[id] || '✦') + '</span><span class="inv-item-name">' + def.name + '</span><span class="inv-item-qty">' + n + '</span>';
        row.addEventListener('click', function () { self.selectedItem = id; self.renderInventory(); });
        list.appendChild(row);
      });
      $('invCount').textContent = entries.length + ' JENIS · ' + total + ' ITEM';
      if (this.invFilter === 'equipment') {
        list.innerHTML = '<div class="inv-empty">Belum ada perlengkapan. Fitur equipment akan tersedia saat sistem senjata dan armor ditambahkan.</div>';
        $('invCount').textContent = 'KOSONG';
      } else if (!entries.length) {
        list.innerHTML = '<div class="inv-empty">Belum ada barang di kategori ini.</div>';
      }

      const id = this.selectedItem, def = ITEM_DEFS[id], qty = Inventory.count(id);
      const detail = $('invDetail');
      if (!def || (self.invFilter !== 'all' && categories[id] !== self.invFilter && !(id.indexOf('fusion_')===0 && self.invFilter==='material'))) {
        detail.innerHTML = '<div class="inv-empty-icon">✦</div><b>Pilih barang</b><p>Ketuk salah satu kotak barang untuk melihat detailnya.</p>';
      } else {
        detail.innerHTML = '<div class="inv-detail-icon">' + (icons[id] || '✦') + '</div><div class="inv-detail-name">' + def.name + '</div><p>' + def.desc + '</p><div class="inv-detail-qty">Jumlah dimiliki <b>' + qty + '</b></div>';
        if (def.usable) {
          const use = document.createElement('button');
          use.type = 'button'; use.className = 'inv-use-btn'; use.textContent = 'GUNAKAN ITEM'; use.disabled = qty <= 0;
          use.addEventListener('click', function () { Inventory.use(id); });
          detail.appendChild(use);
        } else if (def.sell) {
          const note = document.createElement('div'); note.className = 'inv-item-note'; note.textContent = 'Jual item ini ke pedagang Pak Dago.'; detail.appendChild(note);
        } else {
          const note = document.createElement('div'); note.className = 'inv-item-note'; note.textContent = def.bossCore ? 'Inti Boss. Gabungkan dengan inti boss elemen lain untuk membuka elemental fusion.' : 'Item koleksi dan mata uang.'; detail.appendChild(note);
        }
        if (def.bossCore) {
          const coreIds=['fireblaze','tidalheart','terracore','windcrest','lightning','frostheart'];
          const owned=coreIds.filter(function(k){return k!==id && Inventory.count(k)>0;});
          const panel=document.createElement('div'); panel.className='fusion-craft-panel';
          const heading=document.createElement('b'); heading.textContent='FUSION ELEMENTAL'; panel.appendChild(heading);
          const hint=document.createElement('small'); hint.textContent='Pilih inti boss kedua untuk menggabungkan dua elemen.'; panel.appendChild(hint);
          if(!owned.length){const empty=document.createElement('small');empty.textContent='Kalahkan boss elemen lain untuk membuka resep fusion.';panel.appendChild(empty);}
          owned.forEach(function(other){
            const fusedId='fusion_'+[id,other].sort().join('_');
            const btn=document.createElement('button');btn.type='button';btn.className='inv-use-btn';
            btn.textContent='Gabungkan '+ITEM_DEFS[id].name+' + '+ITEM_DEFS[other].name;
            btn.disabled=!!ELEMENTS[fusedId];
            if(btn.disabled)btn.textContent='Fusion '+(ELEMENTS[fusedId].name)+' sudah terbuka';
            btn.addEventListener('click',function(){Inventory.fuse(id,other);});
            panel.appendChild(btn);
          });
          detail.appendChild(panel);
        }
      }
    },

    update: function () {
      const e = this.el, s = Stats;
      Player.locked = !!this.modal || s.dead || !!Combat.dash || this.teleporting || !!(J.Story && J.Story.busy && J.Story.busy()) || (Player.frozenT > 0);

      e.hpFill.style.width = (s.hp / s.maxHp * 100).toFixed(1) + '%';
      e.mpFill.style.width = (s.mp / s.maxMp * 100).toFixed(1) + '%';
      e.expFill.style.width = (s.level >= MAX_LEVEL ? 100 : s.exp / s.expNext * 100).toFixed(1) + '%';
      setText(e.hpText, Math.ceil(s.hp) + '/' + s.maxHp);
      setText(e.mpText, Math.floor(s.mp) + '/' + s.maxMp);
      setText(e.expText, s.level >= MAX_LEVEL ? 'MAX' : s.exp + '/' + s.expNext);
      setText(e.lvText, (s.profileName ? s.profileName.slice(0, 12) + ' · ' : '') + 'Lv ' + s.level + '  ' + ELEMENTS[Combat.element].name);
      setText(e.buffText, Combat.buff ? 'Perisai ' + Math.ceil(Combat.buff.t) + 'd' : '');

      // quest tracker
      const sq = (J.Story && J.Story.tracker) ? J.Story.tracker() : null;
      const q = sq || Quests.tracker();
      setText(e.qName, q.name); setText(e.qDesc, q.desc); setText(e.qProg, q.prog);

      // tombol interaksi
      const sInter = (J.Story && J.Story.ready) ? J.Story.nearInter : null;
      const npcClose = NPCs.near && (!sInter || (J.Story.nearD > (NPCs.near.dist || 0)));
      const show = (NPCs.near || sInter) && !this.modal && !s.dead && !Arena.active && !(J.Story && J.Story.busy());
      e.btnInteract.style.display = show ? 'block' : 'none';
      if (show) setText(e.btnInteract, sInter && !(NPCs.near) ? sInter.label : 'BICARA: ' + NPCs.near.name);

      // cooldown tombol skill
      const el = ELEMENTS[Combat.element];
      const slots = [['s1', e.btnSkill1], ['s2', e.btnSkill2], ['ult', e.btnUlt]];
      const storyUI = J.Story && J.Story.SK && J.Story.SK.ui(e, s);
      if (!storyUI) for (const pair of slots) {
        const sk = el[pair[0]], c = Combat.cd[el.id + ':' + pair[0]] || 0;
        const btn = pair[1], cdEl = btn.querySelector('.cd'), ct = btn.querySelector('.ct');
        cdEl.style.height = (c > 0 ? c / sk.cd * 100 : 0).toFixed(0) + '%';
        setText(ct, c > 0 ? String(Math.ceil(c)) : '');
        btn.style.opacity = (c <= 0 && s.mp < Combat.slotCost(pair[0], sk)) ? '0.55' : '1';
        if (pair[0] === 'ult') setText(e.bnUlt, sk.name + ' · ' + Combat.ultCost() + ' MP');   // biaya ikut MAX MANA (naik saat level up)
      }
      const ca = Combat.cd[el.id + ':basic'] || 0;
      e.btnAttack.style.filter = ca > 0 ? 'brightness(0.8)' : '';
    }
  };

  /* ========================================================
     DAFTAR SISTEM TAMBAHAN (urutan = urutan update)
     ======================================================== */
  try {
    if (J.Arena2) J.Arena2.bind({ Monsters: Monsters, Stats: Stats, Player: Player, UI: UI, Arena: Arena, Combat: Combat });
    J.Bosses.bind({ Monsters: Monsters, Stats: Stats, Player: Player, UI: UI, Arena: Arena, Combat: Combat });
    J.Fusion.bind({ Monsters: Monsters, Combat: Combat, Stats: Stats, Player: Player, UI: UI, Arena: Arena });
    J.Skills.bind({ Monsters: Monsters, Combat: Combat, Stats: Stats, Player: Player, UI: UI, Arena: Arena, Physics: Physics, Summons: Summons, FX: FX, AudioManager: AudioManager });
    J.Story.bind({ Game: Game, Player: Player, Input: Input, ITEM_DEFS: ITEM_DEFS, Dialog: Dialog, ORDER: ORDER, Monsters: Monsters, Stats: Stats, Combat: Combat, Inventory: Inventory, NPCs: NPCs, MONSTER_TYPES: MONSTER_TYPES, Arena: Arena, UI: UI, Audio: AudioManager, ELEMENTS: ELEMENTS, Quests: Quests, Physics: Physics, FX: FX });
    Game.register(J.VFX)
        .register(Stats)
        .register(Labels)      // init saja; update ada di bawah (setelah kamera)
        .register(Quests)
        .register(NPCs)
        .register(Monsters)
        .register({ init: function () { J.Story.init(); }, update: function (dt) { J.Story.update(dt); } })
        .register(Combat)
        .register(Summons)
        .register(J.Skills)
        .register({ update: function (dt) { J.Fusion.update(dt); } })
        .register(J.Armor)
        .register({ init: function () { J.Bosses.initBar(); }, update: function (dt) { J.Bosses.update(dt); } })
        .register(FX)
        .register(Physics)
        .register(UI)
        .register(Arena)
        .register({ update: function (dt) { Labels.refresh(dt); } });   // label diproyeksikan paling akhir, setelah kamera
    J.rpg = { Stats: Stats, Combat: Combat, Monsters: Monsters, NPCs: NPCs, Quests: Quests, Inventory: Inventory, UI: UI, ELEMENTS: ELEMENTS,
      MONSTER_TYPES: MONSTER_TYPES, Arena: Arena, Audio: AudioManager, findFreeSpot: findFreeSpot, FX: FX, Labels: Labels, Physics: Physics, Summons: Summons, startArena: function (opp, difficulty) { return Arena.start(opp, difficulty); },
      stopArena: function () { Arena.clear(); }
    };
    J.boot();
  } catch (err) {
    console.error(err);
    J.showError('Error RPG: ' + (err && err.message ? err.message : err));
  }

})();
