/* admin25.js - V2.5.0: Inisialisasi Owner + Developer Admin.
   Alur: akun login+verified -> backend ownerStatus -> (sekali) initOwner dgn kode setup -> Owner membuat Admin Password sendiri -> login admin
   (token sesi hanya di MEMORI, 30 mnt) -> panel. Setiap aksi: adminCommand di backend (cek owner+sesi, normalisasi argumen, log) LALU efek dijalankan klien.
   Tidak ada password/kode/token yang disimpan di JS, HTML, localStorage. Fitur yang tidak ada di game (Diamond, Cuaca) TIDAK dipalsukan. */
(function () {
  'use strict';
  const J = window.JKM = window.JKM || {}, A = J.Account; if (!A) return; const D = J.Admin = { session: null };
  const esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  const R = function () { return J.rpg; }, S = function () { return J.Story; }, PL = function () { return S().C.Player; };
  const st = { god: false, fly: false, noclip: false, speed: 1, up: 0, base: null, origRes: null, origGrav: null };
  /* ---------- efek di game (hanya dipanggil SETELAH backend menyetujui) ---------- */
  const toast = function (t, k) { try { R().UI.toast(t, k || 'good'); } catch (e) { } };
  function loop() {
    if (!st.god && !st.fly) { st.run = false; return; } st.run = true; const dt = 1 / 60;
    if (st.god) { const s = R().Stats; if (!s.dead) { s.iframe = Math.max(s.iframe, 0.3); s.hp = s.maxHp; } }
    if (st.fly) { const p = PL(); p.vy = 0; p.grounded = false; p.pos.y += st.up * 9 * dt; }
    requestAnimationFrame(loop);
  }
  const kick = function () { if (!st.run) requestAnimationFrame(loop); };
  const keys = {}; addEventListener('keydown', function (e) { if (!st.fly) return; if (e.code === 'KeyE') st.up = 1; if (e.code === 'KeyQ') st.up = -1; }); addEventListener('keyup', function (e) { if (e.code === 'KeyE' || e.code === 'KeyQ') st.up = 0; });
  let flyUI = null; function flyButtons(on) {
    if (on && !flyUI) { flyUI = document.createElement('div'); flyUI.style.cssText = 'position:fixed;right:12px;top:40%;z-index:9400;display:flex;flex-direction:column;gap:10px'; ['▲', '▼'].forEach(function (g, i) { const b = document.createElement('button'); b.textContent = g; b.style.cssText = 'width:54px;height:54px;border-radius:50%;border:2px solid #ffe08a;background:#0e1a38cc;color:#ffe08a;font-size:22px;touch-action:none'; const v = i ? -1 : 1, dn = function (e) { e.preventDefault(); st.up = v; }, up = function () { st.up = 0; }; b.addEventListener('pointerdown', dn); b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up); flyUI.appendChild(b); }); document.body.appendChild(flyUI); }
    if (!on && flyUI) { flyUI.remove(); flyUI = null; st.up = 0; }
  }
  const FX = {
    god: function (a) { st.god = a.on; if (a.on) kick(); toast('God Mode ' + (a.on ? 'AKTIF' : 'mati')); },
    fly: function (a) { st.fly = a.on; flyButtons(a.on); const c = J.Config.player; if (a.on) { st.origGrav = c.gravity; kick(); } else { const p = PL(); p.grounded = false; if (st.origGrav != null) c.gravity = st.origGrav; } toast('Fly ' + (a.on ? 'AKTIF (▲▼ / tombol E,Q)' : 'mati')); },
    noclip: function (a) { const p = PL(); if (a.on && !st.origRes) { st.origRes = p.resolveCollisions; p.resolveCollisions = function () { }; } if (!a.on && st.origRes) { p.resolveCollisions = st.origRes; st.origRes = null; } st.noclip = a.on; toast('Noclip ' + (a.on ? 'AKTIF (tabrakan dinonaktifkan)' : 'mati')); },
    speed: function (a) { const c = J.Config.player; if (!st.base) st.base = { w: c.walkSpeed, r: c.runSpeed }; c.walkSpeed = st.base.w * a.mul; c.runSpeed = st.base.r * a.mul; st.speed = a.mul; toast('Kecepatan x' + a.mul); },
    teleport: function (a) { const f = S().teleport; if (f) f(a.x, a.z, 0); else { PL().pos.x = a.x; PL().pos.z = a.z; } toast('Teleport'); },
    island: function (a) { const isl = J.Config.islands.find(function (i) { return i.id === a.id; }); if (!isl) throw new Error('Pulau tidak ada: ' + a.id); R().UI.travelToIsland(isl); },
    setLevel: function (a) { const s = R().Stats; s.level = a.level; s.exp = 0; s.recalc(); s.hp = s.maxHp; s.mp = s.maxMp; toast('Level ' + a.level); },
    addExp: function (a) { R().Stats.addExp(a.exp); toast('+' + a.exp + ' EXP'); },
    skipLevel: function () { const s = R().Stats; if (s.level >= 30) throw new Error('Sudah level maksimum.'); s.addExp(s.expNext - s.exp); toast('Naik level → ' + s.level); },
    setGold: function (a) { R().Inventory.items.gold = a.gold; toast('Gold = ' + a.gold); },
    giveItem: function (a) { const ID = S().C.ITEM_DEFS; if (!ID || !ID[a.id]) throw new Error('Item tidak dikenal: ' + a.id); R().Inventory.add(a.id, a.n); toast('+' + a.n + ' ' + a.id); },
    grantElement: function (a) { if (a.on) S().grantElement(a.id); else { if (!S().st.el[a.id]) throw new Error('Elemen belum dimiliki.'); delete S().st.el[a.id]; } toast('Elemen ' + a.id + (a.on ? ' diberikan' : ' dicabut')); },
    fillMana: function () { const s = R().Stats; s.mp = s.maxMp; s.hp = s.maxHp; toast('HP & MP penuh'); },
    resetCooldowns: function () { const c = R().Combat; for (const k in c.cd) c.cd[k] = 0; const sk = S().SK; if (sk) for (const k in sk.cd) sk.cd[k] = 0; toast('Cooldown direset'); },
    spawnMonster: function (a) { const t = R().MONSTER_TYPES && R().MONSTER_TYPES[a.id]; if (!t) throw new Error('Monster tidak dikenal: ' + a.id); const p = PL().pos; for (let i = 0; i < a.n; i++) { const g = Math.random() * 6.28; R().Monsters.spawn(t, p.x + Math.cos(g) * 9, p.z + Math.sin(g) * 9); } toast('Monster dipanggil x' + a.n); },
    spawnBoss: function (a) { if (!S().BOSSES || !S().BOSSES[a.id]) throw new Error('Boss tidak dikenal: ' + a.id); const p = PL().pos; S().spawnBoss(a.id, { x: p.x + 14, z: p.z + 14 }, 'admin', { lv: R().Stats.level }); toast('Boss dipanggil: ' + a.id); },
    despawn: function () { let n = 0; (R().Monsters.list || []).slice().forEach(function (m) { if (!m.dead && !(m.def && m.def.boss)) { R().Monsters.kill(m); n++; } }); toast('Monster dihapus: ' + n); },
    setTime: function (a) { const L = J.Living; if (!L) throw new Error('Sistem waktu tidak ada'); L.t = a.hour / 24 * 720; toast('Jam ' + a.hour); },
    storyChapter: function (a) { S().st.ch = a.ch; try { S().applyFlags && S().applyFlags(); } catch (e) { } toast('Bab story = ' + a.ch); },
    iceQuestPhase: function (a) { const q = J.IceQuest; if (!q) throw new Error('Ice Quest tidak ada'); q.ph = a.ph; S().st.flags.ice_ph = a.ph; toast('Fase Ice Quest = ' + a.ph); }
  };
  D.FX = FX; D.state = st;
  async function run(cmd, args) { const B = A._B(); const r = await B.call('adminCommand', { cmd: cmd, args: args, token: D.session && D.session.token }); FX[r.cmd](r.args); return r; }
  D.run = run;
  /* ---------- UI ---------- */
  let ov = null, info = null, tab = 'player', msgT = '', tick = null;
  const CSS = '.ad-ov{position:fixed;inset:0;z-index:9560;background:#040612ee;display:flex;align-items:flex-start;justify-content:center;padding:10px;overflow:auto;color:#e8f0ff;font-family:system-ui,sans-serif}.ad-card{width:min(520px,100%);background:linear-gradient(170deg,#1a2350,#090c1e);border:1.5px solid #ffd24a;border-radius:16px;padding:14px;position:relative;margin:auto;box-shadow:0 0 30px #ffb02e33}.ad-card h2{margin:0 0 6px;font:900 19px Georgia,serif;color:#ffe08a}.ad-card input,.ad-card select{width:100%;box-sizing:border-box;padding:9px;border-radius:8px;border:1px solid #3a4f86;background:#08112a;color:#fff;font-size:14px;margin:3px 0}.ad-x{position:absolute;right:10px;top:4px;background:none;border:0;color:#b7c8ee;font-size:24px;cursor:pointer}.ad-tabs{display:flex;gap:4px;margin:8px 0}.ad-tabs button{flex:1;padding:8px 2px;border-radius:8px;border:1px solid #3a4f86;background:#0e1a38;color:#cfe0ff;font-weight:700;font-size:12px}.ad-tabs button.on{background:#e6b84a;color:#1a1204}.ad-b{padding:9px 10px;border-radius:9px;border:1px solid #ffe08a;background:linear-gradient(#e6b84a,#b8862a);color:#1a1204;font:800 13px system-ui;cursor:pointer;margin:3px 3px 3px 0}.ad-b.alt{background:#0e1a38;color:#cfe0ff;border-color:#3a4f86}.ad-b.on{background:#2a8a4a;color:#fff;border-color:#8ff0aa}.ad-r{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0}.ad-r label{font-size:12px;color:#9fb4dd;min-width:70px}.ad-r input{flex:1;min-width:60px;width:auto}.ad-m{min-height:18px;font-size:13px;color:#ffb0b0;margin:6px 0}.ad-m.ok{color:#9ff0b0}.ad-na{font-size:12px;color:#9fb4dd;border:1px dashed #3a4f86;border-radius:8px;padding:8px;margin:6px 0}';
  function ensure() { if (ov) return; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); ov = document.createElement('div'); ov.className = 'ad-ov'; ov.style.display = 'none'; document.body.appendChild(ov); ov.addEventListener('click', click); }
  const say = function (t, ok) { msgT = t; const m = ov && ov.querySelector('#adMsg'); if (m) { m.textContent = t || ''; m.className = 'ad-m' + (ok ? ' ok' : ''); } };
  const v = function (id) { const e = ov.querySelector('#' + id); return e ? e.value : ''; }, n = function (id) { return parseFloat(v(id)); };
  const row = function (lbl, inner) { return '<div class="ad-r"><label>' + lbl + '</label>' + inner + '</div>'; };
  const tg = function (c, lbl, on) { return '<button class="ad-b alt' + (on ? ' on' : '') + '" data-a="tg" data-c="' + c + '">' + lbl + (on ? ': ON' : ': off') + '</button>'; };
  D.close = function () { if (ov) ov.style.display = 'none'; };
  D.open = async function () {
    ensure(); ov.style.display = 'flex'; msgT = ''; render('<div class="ad-card"><button class="ad-x" data-a="close">×</button><h2>Developer Admin</h2><div class="ad-m ok">Memeriksa…</div></div>');
    try { info = await A._B().call('ownerStatus'); } catch (e) { info = null; render('<div class="ad-card"><button class="ad-x" data-a="close">×</button><h2>Developer Admin</h2><div class="ad-m">' + esc(e.message || 'Backend tidak tersedia') + '</div></div>'); return; } draw();
  };
  function render(h) { ov.innerHTML = h; }
  function left() { return D.session ? Math.max(0, D.session.exp - Date.now()) : 0; }
  function draw() {
    if (!ov || ov.style.display === 'none') return; clearInterval(tick);
    let h = '<div class="ad-card"><button class="ad-x" data-a="close">×</button><h2>👑 Developer Admin</h2>';
    if (!info.isOwner) {
      if (info.canInit) h += '<div class="ad-na">Akun ini memakai email Owner resmi dan belum ada Owner. Masukkan <b>kode setup</b> yang kamu pilih sendiri saat deploy backend. Ini hanya bisa sekali.</div><input type="password" id="adCode" placeholder="Kode setup Owner" autocomplete="off"><button class="ad-b" data-a="init">Inisialisasi Owner</button>';
      else h += '<div class="ad-m">Akses ditolak.</div>';
    } else if (!D.session || left() <= 0) {
      D.session = null;
      if (info.lockedMs > 0) h += '<div class="ad-m">Terkunci sementara karena percobaan gagal. Coba lagi nanti.</div>';
      if (!info.adminPasswordSet) h += '<div class="ad-na">Buat <b>Admin Password</b> milikmu sendiri (min. 10 karakter). Tidak ada password default. Jangan kirim password ini ke siapa pun, termasuk Claude.</div><input type="password" id="adP1" placeholder="Admin Password baru" autocomplete="new-password"><input type="password" id="adP2" placeholder="Ulangi password" autocomplete="new-password"><button class="ad-b" data-a="setpw">Buat Admin Password</button>';
      else h += '<input type="password" id="adPw" placeholder="Admin Password" autocomplete="off"><button class="ad-b" data-a="login">Masuk Admin</button>';
    } else {
      h += '<div style="font-size:12px;color:#9fb4dd">Sesi admin aktif · sisa <b id="adLeft"></b></div><div class="ad-tabs">' + [['player', 'Player'], ['element', 'Elemen'], ['world', 'Dunia'], ['quest', 'Quest']].map(function (t) { return '<button data-a="tab" data-t="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' + panel() + '<button class="ad-b alt" data-a="logout" style="margin-top:8px">Keluar Admin</button>';
      tick = setInterval(function () { const e = ov.querySelector('#adLeft'); if (!D.session || left() <= 0) { clearInterval(tick); D.session = null; draw(); return; } if (e) { const s = Math.ceil(left() / 1000); e.textContent = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); } }, 1000);
    }
    render(h + '<div class="ad-m' + '" id="adMsg">' + esc(msgT) + '</div></div>');
  }
  function panel() {
    const isl = J.Config.islands.map(function (i) { return '<option value="' + i.id + '">' + esc(i.name) + '</option>'; }).join('');
    if (tab === 'player') return tg('god', 'God', st.god) + tg('fly', 'Fly', st.fly) + tg('noclip', 'Noclip', st.noclip) +
      row('Speed x', '<input id="adSp" type="number" step="0.5" min="0.5" max="5" value="' + st.speed + '"><button class="ad-b" data-a="speed">Set</button>') +
      row('Level', '<input id="adLv" type="number" min="1" max="30" value="' + R().Stats.level + '"><button class="ad-b" data-a="lv">Set</button><button class="ad-b alt" data-a="skip">+1 Level</button>') +
      row('EXP', '<input id="adXp" type="number" min="0" value="500"><button class="ad-b" data-a="exp">Tambah</button>') + row('Gold', '<input id="adGd" type="number" min="0" value="1000"><button class="ad-b" data-a="gold">Set</button>') +
      row('Item', '<input id="adIt" placeholder="id item (mis. potion)"><input id="adIn" type="number" value="1" style="max-width:70px"><button class="ad-b" data-a="item">Beri</button>') + '<button class="ad-b alt" data-a="mana">HP & MP penuh</button><button class="ad-b alt" data-a="cd">Reset cooldown</button><div class="ad-na">Diamond: tidak ada di game ini, jadi tidak disediakan.</div>';
    if (tab === 'element') return row('Elemen', '<input id="adEl" placeholder="id elemen (fire, water, ice, blizzard, duality…)"><button class="ad-b" data-a="elon">Beri</button><button class="ad-b alt" data-a="eloff">Cabut</button>');
    if (tab === 'world') return row('Pulau', '<select id="adIsl">' + isl + '</select><button class="ad-b" data-a="isl">Pergi</button>') + row('Teleport', '<input id="adX" type="number" placeholder="X"><input id="adZ" type="number" placeholder="Z"><button class="ad-b" data-a="tp">Go</button>') + row('Jam (0-24)', '<input id="adHr" type="number" min="0" max="24" value="12"><button class="ad-b" data-a="hr">Set</button>') +
      row('Monster', '<input id="adMo" placeholder="id monster (slime, imp…)"><input id="adMn" type="number" value="1" style="max-width:60px"><button class="ad-b" data-a="mon">Panggil</button>') + row('Boss', '<input id="adBo" placeholder="id boss"><button class="ad-b" data-a="boss">Panggil</button>') + '<button class="ad-b alt" data-a="desp">Hapus monster biasa</button><div class="ad-na">Cuaca: sistem cuaca tidak ada di game ini. Kontrol NPC: tidak tersedia.</div>';
    return row('Bab story', '<input id="adCh" type="number" min="0" max="8" value="' + (S().st.ch || 0) + '"><button class="ad-b" data-a="ch">Set</button>') + row('Fase Ice', '<input id="adPh" type="number" min="0" max="9" value="' + ((J.IceQuest && J.IceQuest.ph) || 0) + '"><button class="ad-b" data-a="ph">Set</button>') + '<div class="ad-na">Mengubah bab/fase langsung bisa melewati cutscene. Simpan cadangan dulu.</div>';
  }
  async function act(fn) { say('…', true); try { const r = await fn(); if (r && r.ok === false) say(r.error || 'Gagal.'); else say('OK', true); } catch (e) { say(e.message || 'Gagal.'); } }
  async function click(ev) {
    const t = ev.target, a = t.getAttribute && t.getAttribute('data-a'); if (!a) return; const B = A._B();
    if (a === 'close') return D.close();
    if (a === 'init') return act(async function () { await B.call('initOwner', { setupCode: v('adCode') }); info = await B.call('ownerStatus'); draw(); });
    if (a === 'setpw') return act(async function () { const p = v('adP1'); if (p.length < 10) throw new Error('Minimal 10 karakter.'); if (p !== v('adP2')) throw new Error('Ulangi password tidak sama.'); await B.call('ownerSetAdminPassword', { password: p }); info = await B.call('ownerStatus'); draw(); say('Password dibuat. Silakan masuk.', true); });
    if (a === 'login') return act(async function () { const r = await B.call('ownerAdminLogin', { password: v('adPw') }); if (!r.ok) { info = await B.call('ownerStatus'); draw(); say((r.error || 'Gagal') + (r.remaining != null ? ' (sisa ' + r.remaining + ')' : '')); return { ok: false, error: r.error }; } D.session = { token: r.token, exp: r.exp }; draw(); return { ok: true }; });
    if (a === 'logout') return act(async function () { await B.call('ownerAdminLogout'); D.session = null; info = await B.call('ownerStatus'); draw(); });
    if (a === 'tab') { tab = t.getAttribute('data-t'); return draw(); }
    const M = {
      tg: function () { const c = t.getAttribute('data-c'); return run(c, { on: !st[c] }).then(draw); }, speed: function () { return run('speed', { mul: n('adSp') }); },
      lv: function () { return run('setLevel', { level: n('adLv') }); }, skip: function () { return run('skipLevel', {}); }, exp: function () { return run('addExp', { exp: n('adXp') }); }, gold: function () { return run('setGold', { gold: n('adGd') }); },
      item: function () { return run('giveItem', { id: v('adIt').trim(), n: n('adIn') }); }, mana: function () { return run('fillMana', {}); }, cd: function () { return run('resetCooldowns', {}); },
      elon: function () { return run('grantElement', { id: v('adEl').trim(), on: true }); }, eloff: function () { return run('grantElement', { id: v('adEl').trim(), on: false }); },
      isl: function () { return run('island', { id: v('adIsl') }); }, tp: function () { return run('teleport', { x: n('adX'), z: n('adZ') }); }, hr: function () { return run('setTime', { hour: n('adHr') }); },
      mon: function () { return run('spawnMonster', { id: v('adMo').trim(), n: n('adMn') }); }, boss: function () { return run('spawnBoss', { id: v('adBo').trim() }); }, desp: function () { return run('despawn', {}); },
      ch: function () { return run('storyChapter', { ch: n('adCh') }); }, ph: function () { return run('iceQuestPhase', { ph: n('adPh') }); }
    }; if (M[a]) return act(M[a]);
  }
  /* Tombol hanya muncul kalau backend bilang kamu Owner / calon Owner. (Penyembunyian ini hanya kenyamanan; otorisasi ada di backend.) */
  (A.onRender = A.onRender || []).push(function (panelEl) {
    if (A.state !== 'ready') return; const box = panelEl.querySelector('.acc-card'), hr = box && box.querySelector('.acc-hr'); if (!box || !hr || box.querySelector('#accAdm')) return; const B = A._B(); if (!B || !B.call) return;
    B.call('ownerStatus').then(function (s) { if (!(s.isOwner || s.canInit) || box.querySelector('#accAdm')) return; const b = document.createElement('button'); b.id = 'accAdm'; b.className = 'acc-b alt'; b.textContent = s.isOwner ? '👑 Developer Admin' : '👑 Inisialisasi Owner'; b.onclick = function () { A.close(); D.open(); }; hr.parentNode.insertBefore(b, hr); }).catch(function () { });
  });
  A.onLogout = A.onLogout || []; D.reset = function () { D.session = null; };
})();
