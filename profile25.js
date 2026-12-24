/* profile25.js - V2.5.0: Profil publik (cari via JKM ID), Achievement Showcase, Rank badge, badge 👑 JKM OWNER ADMIN, edit profil + privasi.
   Semua data berasal dari backend (getPublicProfile) - hanya field aman: tanpa email/UID/token/save. Badge Owner dihitung backend dari system/owner. */
(function () {
  'use strict';
  const J = window.JKM = window.JKM || {}, A = J.Account; if (!A) return; const P = J.Profile = {};
  const AV = { flame: '🔥', wave: '🌊', stone: '🪨', gale: '🌪', bolt: '⚡', frost: '❄', light: '✨', shadow: '🌑', dragon: '🐉', wolf: '🐺', owl: '🦉', knight: '🛡' };
  const EL = { fire: 'Api', water: 'Air', earth: 'Tanah', wind: 'Angin', lightning: 'Petir', ice: 'Es', blizzard: 'Blizzard' };
  const esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  const CSS = '.pf-ov{position:fixed;inset:0;z-index:9550;background:radial-gradient(ellipse at 50% 15%,rgba(60,50,120,.6),rgba(4,6,18,.95));display:flex;align-items:flex-start;justify-content:center;padding:12px;overflow:auto;font-family:system-ui,sans-serif;color:#e8f0ff}' +
    '.pf-card{width:min(480px,100%);background:linear-gradient(170deg,#16254d,#090f22);border:1.5px solid #c9a24a;border-radius:18px;box-shadow:0 0 0 3px #090f22,0 0 0 4px #5a4a22,0 18px 50px #000b;position:relative;overflow:hidden;margin:auto}' +
    '.pf-top{padding:18px 16px 12px;background:radial-gradient(circle at 20% 0,#3a5acd55,transparent 60%),linear-gradient(#1c2f66,#16254d);text-align:center}.pf-x{position:absolute;right:10px;top:6px;background:none;border:0;color:#b7c8ee;font-size:24px;cursor:pointer;z-index:2}' +
    '.pf-av{width:84px;height:84px;border-radius:50%;margin:0 auto 8px;display:flex;align-items:center;justify-content:center;font-size:44px;background:radial-gradient(circle,#243a7a,#0a1330);border:3px solid #c9a24a;box-shadow:0 0 22px #5ad1ff55,inset 0 0 18px #000a}' +
    '.pf-name{font:900 22px Georgia,serif;color:#fff}.pf-id{display:inline-block;margin-top:4px;padding:3px 12px;border-radius:99px;background:#08112a;border:1px solid #3a4f86;font:800 13px monospace;letter-spacing:.12em;color:#9fe8ff}' +
    '.pf-badges{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:10px}.pf-rank{padding:4px 12px;border-radius:99px;font:800 12px system-ui;background:#0e1a38;border:1px solid}' +
    '.pf-owner{padding:5px 14px;border-radius:99px;font:900 13px Georgia,serif;letter-spacing:.06em;color:#2a1a00;background:linear-gradient(100deg,#b8862a,#ffe9a0 35%,#ffd24a 50%,#fff2c0 65%,#b8862a);background-size:220% 100%;animation:pfShine 3.2s linear infinite;border:1px solid #fff0b0;box-shadow:0 0 16px #ffc83a99,0 0 2px #fff}@keyframes pfShine{to{background-position:-220% 0}}' +
    '.pf-body{padding:12px 16px 16px}.pf-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}.pf-stat{background:#08112a;border:1px solid #2a3a6a;border-radius:10px;padding:8px 4px;text-align:center}.pf-stat b{display:block;font:900 18px Georgia,serif;color:#ffe08a}.pf-stat span{font-size:11px;color:#9fb4dd}' +
    '.pf-h{font:800 13px system-ui;letter-spacing:.1em;color:#ffe08a;margin:12px 0 6px;text-transform:uppercase}.pf-ach{display:grid;grid-template-columns:repeat(2,1fr);gap:7px}.pf-a{display:flex;gap:8px;align-items:center;padding:8px;border-radius:10px;background:linear-gradient(#1a2c5e,#0f1a3c);border:1px solid #c9a24a88}.pf-a i{font-style:normal;font-size:24px}.pf-a b{display:block;font-size:12.5px}.pf-a span{font-size:10.5px;color:#a9bde6}' +
    '.pf-a.lock{filter:grayscale(1);opacity:.45;border-color:#3a4f86}.pf-in{display:flex;gap:6px;margin-bottom:8px}.pf-in input,.pf-card input[type=text]{flex:1;padding:10px;border-radius:9px;border:1px solid #3a4f86;background:#08112a;color:#fff;font-size:15px;box-sizing:border-box;width:100%}' +
    '.pf-b{padding:10px 14px;border-radius:10px;border:1px solid #ffe08a;background:linear-gradient(#e6b84a,#b8862a);color:#1a1204;font:800 14px system-ui;cursor:pointer}.pf-b.alt{background:#0e1a38;color:#cfe0ff;border-color:#3a4f86}.pf-msg{font-size:13px;color:#ffb0b0;min-height:16px;margin:6px 0}.pf-msg.ok{color:#9ff0b0}' +
    '.pf-avs{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin:6px 0}.pf-avs button{font-size:24px;padding:6px;border-radius:10px;border:1px solid #3a4f86;background:#0e1a38;cursor:pointer}.pf-avs button.on{border-color:#ffe08a;background:#2a3a6a}.pf-chk{display:flex;gap:8px;align-items:center;font-size:13px;margin:5px 0}';
  let ov = null, cur = null, prof = null;
  const B = function () { return A._B(); };
  function ensure() { if (ov) return; const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); ov = document.createElement('div'); ov.className = 'pf-ov'; ov.style.display = 'none'; document.body.appendChild(ov); ov.addEventListener('click', onClick); }
  P.open = function (jkmId) { ensure(); ov.style.display = 'flex'; cur = null; render(); if (jkmId) { const e = ov.querySelector('#pfQ'); if (e) e.value = jkmId; look(jkmId); } };
  P.close = function () { if (ov) ov.style.display = 'none'; };
  function view(p) {
    const R = J.Ach.RANKS.find(function (r) { return r.id === p.rank; }) || J.Ach.RANKS[4], earned = p.achievements || [];
    let h = '<div class="pf-top"><div class="pf-av">' + (AV[p.avatar] || '🔥') + '</div><div class="pf-name">' + esc(p.name) + '</div><div class="pf-id">' + esc(p.jkmId) + '</div><div class="pf-badges">' + (p.owner ? '<span class="pf-owner" title="Pemilik resmi JKM Elemental World">👑 JKM OWNER ADMIN</span>' : '') + '<span class="pf-rank" style="color:' + R.color + ';border-color:' + R.color + '">' + R.icon + ' ' + R.name + '</span>' + (p.title ? '<span class="pf-rank" style="color:#ffe08a;border-color:#8a6a22">✦ ' + esc(p.title) + '</span>' : '') + '</div></div><div class="pf-body">' +
      '<div class="pf-stats"><div class="pf-stat"><b>' + (p.level == null ? '🔒' : p.level) + '</b><span>Level</span></div><div class="pf-stat"><b>' + (p.element == null ? '🔒' : esc(EL[p.element] || p.element)) + '</b><span>Elemen</span></div><div class="pf-stat"><b>' + (p.achievements == null ? '🔒' : earned.length + '/' + J.Ach.DEFS.length) + '</b><span>Achievement</span></div></div>' +
      '<div class="pf-h">Achievement Showcase</div>';
    if (p.achievements == null) h += '<div class="pf-msg">Pemain ini menyembunyikan achievement.</div>'; else h += '<div class="pf-ach">' + J.Ach.DEFS.map(function (d) { const ok = earned.indexOf(d.id) >= 0; return '<div class="pf-a ' + (ok ? '' : 'lock') + '"><i>' + (ok ? d.icon : '🔒') + '</i><div><b>' + esc(d.name) + '</b><span>' + esc(d.desc) + '</span></div></div>'; }).join('') + '</div>';
    h += '<div class="pf-msg" style="color:#9fb4dd;margin-top:10px">' + (p.joined ? 'Bergabung: ' + new Date(p.joined).toLocaleDateString() : (p.hidden && p.hidden.joined ? 'Tanggal bergabung disembunyikan' : '')) + '</div>';
    if (p.isSelf) h += '<button class="pf-b alt" data-a="edit" style="width:100%">✎ Ubah profil & privasi</button>'; return h + '</div>';
  }
  function editView() {
    const p = prof || { name: '', avatar: 'flame', hidden: {} }; return '<div class="pf-top"><div class="pf-name">Ubah Profil</div></div><div class="pf-body"><label style="font-size:12px;color:#9fb4dd">Nama pemain (2–20 karakter)</label><input type="text" id="pfName" maxlength="20" value="' + esc(p.name) + '"><div class="pf-h">Avatar</div><div class="pf-avs">' + Object.keys(AV).map(function (k) { return '<button data-a="av" data-v="' + k + '" class="' + (k === p.avatar ? 'on' : '') + '">' + AV[k] + '</button>'; }).join('') + '</div><div class="pf-h">Privasi (sembunyikan dari profil publik)</div>' +
      [['level', 'Level'], ['element', 'Elemen'], ['ach', 'Achievement'], ['joined', 'Tanggal bergabung']].map(function (x) { return '<label class="pf-chk"><input type="checkbox" id="pfH_' + x[0] + '"' + ((p.hidden || {})[x[0]] ? ' checked' : '') + '> ' + x[1] + '</label>'; }).join('') + '<div class="pf-msg" id="pfMsg"></div><div class="pf-in"><button class="pf-b" data-a="save">Simpan</button><button class="pf-b alt" data-a="back">Kembali</button></div></div>';
  }
  let mode = 'view', avSel = 'flame';
  function render() {
    let h = '<div class="pf-card"><button class="pf-x" data-a="close">×</button>';
    if (mode === 'edit') h += editView();
    else { h += '<div class="pf-top" style="padding-bottom:6px"><div class="pf-name" style="font-size:18px">PROFIL PETUALANG</div></div><div class="pf-body" style="padding-bottom:0"><div class="pf-in"><input type="text" id="pfQ" placeholder="JKM-123456" maxlength="10" autocomplete="off"><button class="pf-b" data-a="look">Cari</button></div><div class="pf-in"><button class="pf-b alt" data-a="mine" style="width:100%">Profil saya</button></div><div class="pf-msg" id="pfMsg"></div></div>' + (cur ? view(cur) : '<div class="pf-body" style="color:#9fb4dd;font-size:13px">Masukkan JKM Player ID pemain lain untuk melihat profil publiknya. Email dan data pribadi tidak pernah ditampilkan.</div>'); }
    ov.querySelector && (ov.innerHTML = h + '</div>');
  }
  const msg = function (t, ok) { const m = ov.querySelector('#pfMsg'); if (m) { m.textContent = t || ''; m.className = 'pf-msg' + (ok ? ' ok' : ''); } };
  async function look(id) { msg('Mencari…', true); try { cur = await B().call('getPublicProfile', { jkmId: id }); if (cur.isSelf) prof = cur; mode = 'view'; render(); const q = ov.querySelector('#pfQ'); if (q) q.value = id; } catch (e) { cur = null; render(); const q = ov.querySelector('#pfQ'); if (q) q.value = id; msg(e.code === 'not-found' || /tidak ditemukan/.test(e.message) ? 'Pemain tidak ditemukan.' : (e.message || 'Gagal.')); } }
  async function onClick(ev) {
    const a = ev.target.getAttribute && ev.target.getAttribute('data-a'); if (!a) return;
    if (a === 'close') return P.close(); if (a === 'look') return look(ov.querySelector('#pfQ').value.trim()); if (a === 'mine') return look(A.jkmId);
    if (a === 'edit') { mode = 'edit'; avSel = (prof && prof.avatar) || 'flame'; return render(); } if (a === 'back') { mode = 'view'; return render(); }
    if (a === 'av') { avSel = ev.target.getAttribute('data-v'); ov.querySelectorAll('.pf-avs button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-v') === avSel); }); return; }
    if (a === 'save') { const g = function (k) { return !!ov.querySelector('#pfH_' + k).checked; }; try { await B().call('updateProfile', { name: ov.querySelector('#pfName').value, avatar: avSel, privacy: { level: g('level'), element: g('element'), ach: g('ach'), joined: g('joined') } }); mode = 'view'; await look(A.jkmId); msg('Profil disimpan.', true); } catch (e) { msg(e.message || 'Gagal menyimpan.'); } }
  }
  (A.onRender = A.onRender || []).push(function (panel) {
    if (A.state !== 'ready' || !A.jkmId) return; const box = panel.querySelector('.acc-card'), sub = box && box.querySelector('.acc-hr'); if (!box || box.querySelector('#accProf')) return;
    const b = document.createElement('button'); b.id = 'accProf'; b.className = 'acc-b alt'; b.textContent = '🪪 Profil publik & cari pemain'; b.onclick = function () { A.close(); P.open(A.jkmId); }; sub.parentNode.insertBefore(b, sub);
  });
})();
