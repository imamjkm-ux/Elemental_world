/* account24.js - V2.4.0: Akun email + verifikasi, JKM Player ID, Cloud Save berbasis UID, Reset Game Progress tersinkron.
   Backend: Firebase Auth + Firestore + Cloud Functions (lihat backend/). Tanpa konfigurasi -> game tetap berjalan lokal seperti sebelumnya.
   Sistem simpan LOKAL lama TIDAK dihapus: ia tetap menjadi cache/cadangan sampai Owner memutuskan setelah Cloud Save terbukti di produksi. */
(function () {
  'use strict';
  const J = window.JKM = window.JKM || {}, A = J.Account = { state: 'init', user: null, jkmId: null, gen: 1, status: '', log: [] };
  const LS = { profile: 'jkm_elemental_profile_v1', aux: ['jkm_yogi_v1', 'jkm_world2_v1', 'jkm_zeus17', 'jkm_cg17'], settings: ['jkm_hud_v1'], meta: 'jkm_cloud_meta_v1' };
  const g = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, s = function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }, r = function (k) { try { localStorage.removeItem(k); } catch (e) { } };
  const $ = function (id) { return document.getElementById(id); };
  const note = function (m) { A.log.push(m); if (A.log.length > 60) A.log.shift(); };
  /* ========== Backend: Firebase (nyata) ========== */
  function FirebaseBackend(cfg) {
    const B = { name: 'firebase' }; let fb, auth, fs, fn;
    const load = function (src) { return new Promise(function (ok, no) { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = function () { no(new Error('Gagal memuat ' + src)); }; document.head.appendChild(e); }); };
    B.init = async function () {
      const v = '10.12.2', base = 'https://www.gstatic.com/firebasejs/' + v + '/firebase-';
      if (!window.firebase) { await load(base + 'app-compat.js'); await Promise.all([load(base + 'auth-compat.js'), load(base + 'firestore-compat.js'), load(base + 'functions-compat.js')]); }
      fb = window.firebase; if (!fb.apps.length) fb.initializeApp(cfg); auth = fb.auth(); fs = fb.firestore(); fn = fb.app().functions(cfg.functionsRegion || 'asia-southeast2');
      auth.useDeviceLanguage && auth.useDeviceLanguage();
    };
    B.onAuth = function (cb) { auth.onAuthStateChanged(function (u) { cb(u ? { uid: u.uid, email: u.email, verified: u.emailVerified, provider: (u.providerData[0] || {}).providerId } : null); }); };
    const cu = function () { return auth.currentUser; };
    B.signUp = async function (e, p) { const c = await auth.createUserWithEmailAndPassword(e, p); await c.user.sendEmailVerification(); };
    B.signIn = function (e, p) { return auth.signInWithEmailAndPassword(e, p); };
    B.google = function () { return auth.signInWithPopup(new fb.auth.GoogleAuthProvider()); };
    B.signOut = function () { return auth.signOut(); };
    B.sendVerify = function () { return cu().sendEmailVerification(); };
    B.reload = async function () { await cu().reload(); await cu().getIdToken(true); const u = cu(); return { uid: u.uid, email: u.email, verified: u.emailVerified }; };
    B.sendReset = function (e) { return auth.sendPasswordResetEmail(e); };
    B.changeEmail = async function (ne, pw) { const u = cu(), cred = fb.auth.EmailAuthProvider.credential(u.email, pw); await u.reauthenticateWithCredential(cred); await u.verifyBeforeUpdateEmail(ne); };
    const call = function (n) { return B.call(n); };
    B.call = async function (n, a) { a = Object.assign({}, a || {}); if (n !== 'startSession' && A.sess && A.sess.token) a.sessionToken = A.sess.token; const r2 = await fn.httpsCallable(n)(a); return r2.data; };   // token sesi otomatis ikut; tidak pernah ditampilkan di UI
    B.bootstrap = function () { return call('bootstrapAccount'); }; B.claimId = function () { return call('claimPlayerId'); }; B.resetProgress = function () { return call('resetProgress'); }; B.syncSummary = function () { return call('syncSummary'); };
    B.getUser = async function () { const d = await fs.doc('users/' + cu().uid).get(); return d.exists ? d.data() : null; };
    B.getSave = async function () { const d = await fs.doc('saves/' + cu().uid).get(); return d.exists ? d.data() : null; };
    B.startSession = function (ifFree, label) { return B.call('startSession', { ifFree: !!ifFree, label: label }); }; B.heartbeat = function () { return B.call('heartbeat'); }; B.endSession = function () { return B.call('endSession'); };
    B.watchSession = function (cb) { return fs.doc('publicSession/' + cu().uid).onSnapshot(function (d) { cb(d.exists ? d.data() : null); }, function () { }); };
    B.saveCloud = function (gen, savedAt, data, baseRev, force) { return B.call('saveCloud', { gen: gen, savedAt: savedAt, data: data, baseRev: baseRev, force: !!force, device: A.deviceLabel() }); };   // satu-satunya jalan menulis save: server memeriksa sesi
    return B;
  }
  const ERR = { 'auth/email-already-in-use': 'Email ini sudah terdaftar. Silakan masuk atau pulihkan password.', 'auth/invalid-email': 'Format email tidak valid.', 'auth/weak-password': 'Password minimal 8 karakter.', 'auth/wrong-password': 'Email atau password salah.', 'auth/user-not-found': 'Email atau password salah.', 'auth/invalid-credential': 'Email atau password salah.', 'auth/too-many-requests': 'Terlalu banyak percobaan. Tunggu beberapa menit.', 'auth/network-request-failed': 'Tidak ada koneksi internet.', 'auth/popup-closed-by-user': 'Masuk dengan Google dibatalkan.', 'auth/requires-recent-login': 'Masuk ulang dulu untuk tindakan ini.' };
  const msg = function (e) { return ERR[e && e.code] || (e && e.message) || 'Terjadi kesalahan.'; };
  /* ========== data lokal <-> cloud ========== */
  function localPayload() {
    const raw = g(LS.profile); if (!raw) return null; let p; try { p = JSON.parse(raw); } catch (e) { return null; }
    p._aux = {}; LS.aux.forEach(function (k) { const v = g(k); if (v !== null) p._aux[k] = v; }); p._settings = {}; LS.settings.forEach(function (k) { const v = g(k); if (v !== null) p._settings[k] = v; });
    const q = J.Quality && J.Quality.KEY && g(J.Quality.KEY); if (q) p._settings.quality = q; return p;
  }
  function applyPayload(p) {   // tulis ke localStorage (sebelum reload)
    const aux = p._aux || {}, st = p._settings || {}; const copy = Object.assign({}, p); delete copy._aux; delete copy._settings;
    LS.aux.forEach(function (k) { if (aux[k] !== undefined) s(k, aux[k]); else r(k); }); LS.settings.forEach(function (k) { if (st[k] !== undefined) s(k, st[k]); });
    if (st.quality && J.Quality && J.Quality.KEY) s(J.Quality.KEY, st.quality); s(LS.profile, JSON.stringify(copy));
  }
  const clearLocalProgress = function () { r(LS.profile); LS.aux.forEach(r); };
  const meta = function () { try { return JSON.parse(g(LS.meta) || 'null') || {}; } catch (e) { return {}; } };
  const setMeta = function (m) { s(LS.meta, JSON.stringify(Object.assign(meta(), m))); };
  /* ========== SINGLE ACTIVE SESSION (V2.8.0) ========== */
  const SKEY = 'jkm_sess_v1', DKEY = 'jkm_dev_v1';
  A.sess = null; A.online = typeof navigator === 'undefined' ? true : navigator.onLine !== false; A.notice = ''; A.hold = false; A.rev = 0; A.takeLabel = '';
  A.deviceLabel = function () { let t = g(DKEY); if (!t) { t = Math.random().toString(36).slice(2, 5).toUpperCase(); s(DKEY, t); } const ua = navigator.userAgent || '', k = /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : 'PC'; return k + ' · ' + t; };
  const isSessErr = function (e) { return /SESSION_/.test((e && e.message) || ''); };
  const isNetErr = function (e) { const m = ((e && (e.message || '')) + ' ' + ((e && e.code) || '')).toLowerCase(); return !A.online || /unavailable|network|failed to fetch|offline|deadline|timeout/.test(m); };
  const loadSess = function (uid) { try { const o = JSON.parse(g(SKEY) || 'null'); return o && o.uid === uid && o.token ? o : null; } catch (e) { return null; } };
  const dropSess = function () { r(SKEY); A.sess = null; stopWatch(); };
  let unwatch = null, beatT = 0;
  function stopWatch() { if (unwatch) { try { unwatch(); } catch (e) { } unwatch = null; } clearInterval(beatT); beatT = 0; }
  function startWatch() {
    stopWatch(); if (!B || !A.sess) return;
    try { unwatch = B.watchSession(function (d) { if (d && A.sess && d.ver > A.sess.ver) onReplaced('Akunmu baru saja masuk di perangkat lain (' + (d.label || 'perangkat lain') + ').'); }); } catch (e) { note('watch gagal ' + e.message); }
    beatT = setInterval(function () { A.beat(); }, 90000);
  }
  A.beat = async function () {   // heartbeat: memperpanjang sesi & mendeteksi sesi yang sudah digantikan
    if (!B || !A.sess || A.state === 'replaced' || !A.online) return false;
    try { const h = await B.heartbeat(); if (A.sess) A.sess.ver = h.ver; return true; } catch (e) { if (isSessErr(e)) onReplaced(/EXPIRED/.test(e.message) ? 'Sesi berakhir. Silakan masuk lagi.' : 'Akunmu digunakan di perangkat lain.'); return false; }
  };
  async function onReplaced(text) {   // sesi lama: berhenti memakai akun, kembali ke layar login. Progres LOKAL tidak dihapus.
    if (A.state === 'replaced') return; note('sesi digantikan'); const st = A.state; A.state = 'replaced'; A.notice = text; A.status = ''; clearTimeout(pushT); dropSess(); A.jkmId = null;
    try { if (B) await B.signOut(); } catch (e) { } A.user = null; A.state = 'loggedout'; open(); render(); netBadge();
  }
  A.onReplaced = onReplaced;
  async function establish(u, explicit) {   // true = sesi aktif milik perangkat ini
    const st = loadSess(u.uid);
    if (st) { A.sess = st; try { const h = await B.heartbeat(); A.sess.ver = h.ver; return true; } catch (e) { if (isSessErr(e)) { dropSess(); } else throw e; } }
    const res = await B.startSession(!explicit, A.deviceLabel());
    if (res.ok) { A.sess = { token: res.token, ver: res.ver }; s(SKEY, JSON.stringify({ uid: u.uid, token: res.token, ver: res.ver })); return true; }
    A.takeLabel = res.label || 'perangkat lain'; return false;
  }
  function netBadge() {
    let b = $('jkmNet'); if (!b) { b = document.createElement('div'); b.id = 'jkmNet'; b.style.cssText = 'position:fixed;left:50%;top:4px;transform:translateX(-50%);z-index:9700;padding:3px 12px;border-radius:99px;font:800 11px system-ui;pointer-events:none;display:none'; document.body.appendChild(b); }
    const logged = A.user && (A.state === 'ready' || A.state === 'ready-offline');
    if (!A.online && A.user) { b.textContent = '● OFFLINE — progres tersimpan di perangkat'; b.style.cssText += ';display:block;background:#4a2a12;color:#ffd08a;border:1px solid #c98a3a'; } else if (A.state === 'ready-offline' && logged) { b.textContent = '● Cloud belum tersambung'; b.style.cssText += ';display:block;background:#4a2a12;color:#ffd08a;border:1px solid #c98a3a'; } else b.style.display = 'none';
  }
  window.addEventListener('offline', function () { A.online = false; A.status = 'Offline — progres tersimpan di perangkat, akan disinkronkan otomatis.'; netBadge(); render(); });
  window.addEventListener('online', async function () {
    A.online = true; netBadge(); if (!B || !A.user || !A.user.verified) return; if (A.state === 'ready-offline') return afterVerified(A.user);
    if (A.state === 'ready') { const ok = await A.beat(); if (ok && A.pending) A.push(); } render();
  });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && A.state === 'ready') A.beat(); });
  /* ========== sinkronisasi ========== */
  let pushT = 0, pushing = false, B = null;
  A.push = async function (force) {
    if (!B || A.state !== 'ready' || pushing || A.reloading) return false; if (A.hold && !force) return false; const p = localPayload(); if (!p) return false;
    if (!A.online) { A.pending = true; A.status = 'Offline — tersimpan di perangkat, akan disinkronkan saat online.'; render(); return false; }
    pushing = true;
    try {
      p.savedAt = p.savedAt || Date.now(); const res = await B.saveCloud(A.gen, p.savedAt, JSON.stringify(p), A.rev, force === 'force');
      if (res && res.conflict) { A.status = 'Konflik: cloud berisi versi lain.'; render(); pushing = false; return resolveConflict(); }
      A.rev = res.rev; A.hold = false; A.pending = false; A.dirtyMark = false; setMeta({ uid: A.user.uid, gen: A.gen, syncedAt: Date.now(), savedAt: p.savedAt, rev: A.rev, dirty: false }); A.lastSync = Date.now(); A.status = 'Tersinkron ' + new Date().toLocaleTimeString(); note('push ok rev ' + A.rev); B.syncSummary().catch(function () { }); render(); return true;
    } catch (e) {
      if (isSessErr(e)) { pushing = false; onReplaced(/EXPIRED/.test(e.message) ? 'Sesi berakhir. Silakan masuk lagi.' : 'Akunmu digunakan di perangkat lain. Progres di perangkat ini TIDAK dikirim ke cloud.'); return false; }
      if (isNetErr(e)) { A.pending = true; A.status = 'Offline — tersimpan di perangkat, akan disinkronkan saat online.'; note('push offline'); render(); return false; }
      if (/GEN_MISMATCH/.test(e.message || '')) { try { const u = await B.getUser(); if (u) A.gen = u.gen; } catch (x) { } }
      if (/RATE/.test(e.message || '')) { A.pending = true; setTimeout(function () { A.push(); }, 4000); return false; }
      A.status = 'Gagal sinkron: ' + msg(e); note('push gagal ' + (e.code || e.message)); render(); return false;
    } finally { pushing = false; }
  };
  async function resolveConflict() {
    const cloud = await B.getSave(), lp = localPayload(); if (!cloud || !cloud.data) return A.push('force'); const ch = await choose(lp, cloud);
    if (ch === 'cloud') { s('jkm_backup_local_' + Date.now(), g(LS.profile) || ''); applyPayload(JSON.parse(cloud.data)); A.rev = cloud.rev || 0; setMeta({ uid: A.user.uid, gen: A.gen, syncedAt: Date.now(), savedAt: cloud.savedAt, rev: A.rev, dirty: false }); reloadSoon('Progres cloud dimuat'); return false; }
    A.rev = cloud.rev || 0; return A.push('force');
  }
  const schedulePush = function () { if (A.state !== 'ready') return; clearTimeout(pushT); pushT = setTimeout(function () { A.push(); }, 15000); };
  async function afterVerified(u) {
    A.state = 'syncing'; A.status = 'Menyiapkan akun…'; render(); if (J.rpg && J.rpg.Stats && !A.hooked) hook();
    try {
      const okS = await establish(u, A._explicit); A._explicit = false; if (!okS) { A.state = 'needsession'; A.status = ''; netBadge(); render(); return; } A.notice = ''; startWatch();
      await B.bootstrap(); let ud = await B.getUser(); if (!ud || !ud.jkmId) { await B.claimId(); ud = await B.getUser(); }
      A.jkmId = ud.jkmId; A.gen = ud.gen || 1; A.profile = ud;
      const cloud = await B.getSave(); A.rev = cloud ? (cloud.rev || 0) : 0; const m = meta(), lp = localPayload(), push0 = { v: !!m.dirty }, hasCloud = !!(cloud && cloud.data && cloud.gen === A.gen), same = m.uid === u.uid;
      if (same && m.gen !== undefined && m.gen < A.gen) { /* reset terjadi di perangkat lain: buang progres lokal lama */ clearLocalProgress(); setMeta({ gen: A.gen }); if (hasCloud) { applyPayload(JSON.parse(cloud.data)); setMeta({ uid: u.uid, gen: A.gen, syncedAt: Date.now(), savedAt: cloud.savedAt, rev: cloud.rev || 0, dirty: false }); return reloadSoon('Progres diperbarui dari cloud'); } return reloadSoon('Progres direset dari perangkat lain'); }
      if (hasCloud && (!lp || (!same && lp))) {
        if (!lp) { applyPayload(JSON.parse(cloud.data)); setMeta({ uid: u.uid, gen: A.gen, syncedAt: Date.now(), savedAt: cloud.savedAt, rev: cloud.rev || 0, dirty: false }); return reloadSoon('Progres akun dipulihkan dari cloud'); }
        const ch = await choose(lp, cloud); if (ch !== 'cloud') push0.v = true; if (ch === 'cloud') { s('jkm_backup_local_' + Date.now(), g(LS.profile) || ''); applyPayload(JSON.parse(cloud.data)); setMeta({ uid: u.uid, gen: A.gen, syncedAt: Date.now(), savedAt: cloud.savedAt, rev: cloud.rev || 0, dirty: false }); return reloadSoon('Progres dimuat dari cloud'); }
      } else if (hasCloud && same && lp && ((cloud.rev || 0) !== (m.rev || 0) || (cloud.savedAt || 0) > (lp.savedAt || 0) + 1000)) {
        if (m.dirty && (cloud.rev || 0) !== (m.rev || 0)) { const ch2 = await choose(lp, cloud); if (ch2 !== 'cloud') push0.v = true; if (ch2 === 'cloud') { s('jkm_backup_local_' + Date.now(), g(LS.profile) || ''); applyPayload(JSON.parse(cloud.data)); setMeta({ uid: u.uid, gen: A.gen, syncedAt: Date.now(), savedAt: cloud.savedAt, rev: cloud.rev || 0, dirty: false }); return reloadSoon('Progres cloud dimuat'); } }
        else { applyPayload(JSON.parse(cloud.data)); setMeta({ gen: A.gen, syncedAt: Date.now(), savedAt: cloud.savedAt, rev: cloud.rev || 0, dirty: false }); return reloadSoon('Progres lebih baru dari perangkat lain dimuat'); } }
      A.rev = cloud ? (cloud.rev || 0) : 0; A.state = 'ready'; setMeta({ uid: u.uid, gen: A.gen, rev: A.rev });
      if (lp && !hasCloud) {   // belum ada Cloud Save: MIGRASI progres lokal hanya setelah konfirmasi pemain; data lokal tidak dihapus
        const yes = await confirmMigrate(lp); if (!yes) { A.hold = true; A.status = 'Progres lokal belum diunggah (kamu memilih nanti). Tekan Sinkronkan kapan saja.'; }
        else { await A.push(true); }
      } else if (lp && push0.v) await A.push(); else A.status = lp ? 'Tersinkron. Progres tersimpan otomatis.' : 'Akun siap. Progres akan tersimpan otomatis.';
      note('ready ' + A.jkmId);
    } catch (e) { A.state = 'ready-offline'; A.status = 'Cloud tidak tersedia: ' + msg(e); note('afterVerified gagal ' + (e.code || e.message)); }
    render(); if (J.rpg && J.rpg.Stats && !A.hooked) hook();
  }
  function reloadSoon(t) { A.reloading = true; clearTimeout(pushT); A.status = t + ' — memuat ulang…'; render(); if (window.__JKM_NO_RELOAD) { A.reloaded = true; A.reloading = false; A.state = 'ready'; return; } setTimeout(function () { location.reload(); }, 900); }
  function confirmMigrate(lp) {
    return new Promise(function (ok) {
      const d = document.createElement('div'); d.className = 'acc-ov'; d.style.zIndex = 9600; d.innerHTML = '<div class="acc-card"><h3>Pindahkan progres ke akun?</h3><p style="font-size:14px;line-height:1.5">Akun ini belum punya Cloud Save. Perangkat ini punya progres <b>Lv ' + esc(lp.level || 1) + '</b>. Unggah agar aman & bisa dimainkan di perangkat lain? Progres lokal TIDAK dihapus.</p><div class="acc-row"><button class="acc-b" data-v="y">Unggah progres</button><button class="acc-b alt" data-v="n">Nanti</button></div></div>';
      document.body.appendChild(d); d.addEventListener('click', function (e) { const v = e.target.getAttribute && e.target.getAttribute('data-v'); if (v) { d.remove(); ok(v === 'y'); } });
    });
  }
  A.confirmMigrate = confirmMigrate;
  function choose(lp, cloud) {
    return new Promise(function (ok) {
      const d = document.createElement('div'); d.className = 'acc-ov'; d.innerHTML = '<div class="acc-card"><h3>Dua progres ditemukan</h3><p>Perangkat ini punya progres lokal, dan akunmu punya progres di cloud. Pilih yang dipakai (yang tidak dipilih dicadangkan, tidak langsung dihapus).</p><div class="acc-two"><div><b>Lokal</b><br>Lv ' + (lp.level || 1) + '<br>' + new Date(lp.savedAt || 0).toLocaleString() + '</div><div><b>Cloud</b><br>Lv ' + ((function () { try { return JSON.parse(cloud.data).level; } catch (e) { return 1; } })()) + '<br>' + new Date(cloud.savedAt || 0).toLocaleString() + '</div></div><button class="acc-b" data-v="cloud">Pakai Cloud</button> <button class="acc-b alt" data-v="local">Pakai Lokal (timpa cloud)</button></div>';
      document.body.appendChild(d); d.addEventListener('click', function (e) { const v = e.target.getAttribute && e.target.getAttribute('data-v'); if (v) { d.remove(); ok(v); } });
    });
  }
  /* ========== hook ke game ========== */
  function hook() {
    A.hooked = true; const St = J.rpg.Stats, sv = St.saveLocal;
    St.saveLocal = function () { if (A.reloading) return true; const ok = sv.apply(this, arguments); if (ok) { if (!A.dirtyMark) { A.dirtyMark = true; setMeta({ dirty: true }); } schedulePush(); } return ok; };
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && A.state === 'ready') A.push(); });
    window.addEventListener('pagehide', function () { if (A.state === 'ready') A.push(); });
    const rg = J.resetGame; J.resetGame = async function () {
      if (A.state === 'ready' && B) { try { toast('Mereset progres di cloud…'); const res = await B.resetProgress(); A.gen = res.gen; setMeta({ uid: A.user.uid, gen: res.gen }); } catch (e) { toast('Reset dibatalkan: ' + msg(e)); return; } }
      return rg.apply(this, arguments);
    };
  }
  /* ========== UI fantasi ========== */
  const CSS = '.acc-ov{position:fixed;inset:0;z-index:9500;background:radial-gradient(ellipse at 50% 20%,rgba(40,70,140,.55),rgba(4,8,20,.92));display:flex;align-items:center;justify-content:center;padding:12px;font-family:system-ui,sans-serif;color:#e8f0ff;overflow:auto}' +
    '.acc-card{width:min(440px,100%);max-height:94vh;overflow:auto;background:linear-gradient(170deg,#142347,#0a1226);border:1.5px solid #c9a24a;border-radius:16px;box-shadow:0 0 0 3px #0a1226,0 0 0 4px #5a4a22,0 18px 50px #000a,inset 0 0 40px #2a4a9a22;padding:18px 18px 16px;position:relative}' +
    '.acc-card h2{margin:0 0 2px;font:900 22px Georgia,serif;letter-spacing:.06em;color:#ffe08a;text-shadow:0 0 14px #ffb02e66}.acc-card h3{margin:0 0 8px;color:#ffe08a;font-family:Georgia,serif}.acc-sub{font-size:12px;color:#9fb4dd;margin-bottom:12px}' +
    '.acc-x{position:absolute;right:10px;top:8px;background:none;border:0;color:#9fb4dd;font-size:22px;cursor:pointer}.acc-tabs{display:flex;gap:6px;margin-bottom:12px}.acc-tabs button{flex:1;padding:9px;border-radius:9px;border:1px solid #3a4f86;background:#0e1a38;color:#b7c8ee;font-weight:700;cursor:pointer}.acc-tabs button.on{background:linear-gradient(#e6b84a,#b8862a);color:#1a1204;border-color:#ffe08a}' +
    '.acc-card label{display:block;font-size:12px;color:#9fb4dd;margin:8px 0 3px}.acc-card input{width:100%;box-sizing:border-box;padding:11px 12px;border-radius:9px;border:1px solid #3a4f86;background:#08112a;color:#fff;font-size:15px;outline:none}.acc-card input:focus{border-color:#ffe08a;box-shadow:0 0 0 2px #ffe08a33}' +
    '.acc-b{margin-top:12px;padding:11px 14px;border-radius:10px;border:1px solid #ffe08a;background:linear-gradient(#e6b84a,#b8862a);color:#1a1204;font:800 14px system-ui;cursor:pointer;width:100%}.acc-b.alt{background:#0e1a38;color:#cfe0ff;border-color:#3a4f86}.acc-b.dan{background:linear-gradient(#a83232,#6a1818);color:#fff;border-color:#ff8a8a}.acc-b:disabled{opacity:.5}' +
    '.acc-err{margin-top:10px;font-size:13px;color:#ffb0b0;min-height:16px}.acc-ok{color:#9ff0b0}.acc-id{font:900 30px Georgia,serif;letter-spacing:.12em;color:#fff;text-shadow:0 0 18px #5ad1ff;background:#08112a;border:1px solid #3a4f86;border-radius:12px;padding:10px;text-align:center;margin:8px 0}' +
    '.acc-row{display:flex;gap:8px}.acc-row .acc-b{margin-top:8px}.acc-pill{display:inline-block;padding:3px 10px;border-radius:99px;font-size:12px;font-weight:800}.acc-pill.ok{background:#124a2a;color:#8ff0aa;border:1px solid #2a8a4a}.acc-pill.wa{background:#4a3a12;color:#ffd77a;border:1px solid #8a6a22}' +
    '.acc-two{display:flex;gap:8px}.acc-two>div{flex:1;background:#08112a;border:1px solid #3a4f86;border-radius:10px;padding:10px;font-size:13px}.acc-hr{height:1px;background:linear-gradient(90deg,transparent,#c9a24a88,transparent);margin:12px 0}.acc-g{display:flex;align-items:center;justify-content:center;gap:8px;background:#fff;color:#222;border-color:#ddd}';
  let panel = null, tab = 'in', busy = false, errMsg = '', okMsg = '';
  function toast(t) { try { if (J.rpg && J.rpg.UI && J.rpg.UI.toast) J.rpg.UI.toast(t); } catch (e) { } note('toast ' + t); }
  function open() { if (!panel) { panel = document.createElement('div'); panel.className = 'acc-ov'; panel.style.display = 'none'; document.body.appendChild(panel); panel.addEventListener('click', onClick); } panel.style.display = 'flex'; render(); }
  function close() { if (panel) panel.style.display = 'none'; }
  A.open = open; A.close = close;
  function render() {
    try { netBadge(); } catch (e) { }
    if (!panel || panel.style.display === 'none') return; const st = A.state, u = A.user; let h = '<div class="acc-card"><button class="acc-x" data-a="close">×</button>';
    if (st === 'noconfig') h += '<h2>AKUN JKM</h2><div class="acc-sub">Backend belum dikonfigurasi</div><p style="font-size:14px;line-height:1.5">Fitur akun & Cloud Save butuh project Firebase milik Owner. Sampai itu dikonfigurasi, game tetap berjalan seperti biasa dan progres disimpan di perangkat ini.</p><p style="font-size:12px;color:#9fb4dd">Owner: ikuti <b>backend/SETUP.md</b>, lalu isi <b>firebase-config.js</b>.</p>';
    else if (st === 'init') h += '<h2>AKUN JKM</h2><div class="acc-sub">Menghubungkan…</div>';
    else if (!u) {
      h += (A.notice ? '<div style="background:#4a1a1a;border:1px solid #ff8a8a;border-radius:10px;padding:10px;margin-bottom:10px;font-size:13px;line-height:1.45"><b>⚠ Sesi dihentikan</b><br>' + esc(A.notice) + '</div>' : '') + '<h2>AKUN JKM</h2><div class="acc-sub">Simpan progres di cloud & mainkan di perangkat mana pun</div><div class="acc-tabs"><button data-a="tab" data-t="in" class="' + (tab === 'in' ? 'on' : '') + '">Masuk</button><button data-a="tab" data-t="up" class="' + (tab === 'up' ? 'on' : '') + '">Daftar</button></div>' +
        '<label>Email</label><input id="accE" type="email" autocomplete="email" placeholder="nama@email.com"><label>Password JKM' + (tab === 'up' ? ' (buat sendiri, min. 8 karakter)' : '') + '</label><input id="accP" type="password" autocomplete="' + (tab === 'up' ? 'new-password' : 'current-password') + '">' + (tab === 'up' ? '<label>Ulangi password</label><input id="accP2" type="password" autocomplete="new-password"><div class="acc-sub" style="margin-top:6px">Jangan pakai password Gmail aslimu. Ini password khusus akun JKM.</div>' : '') +
        '<button class="acc-b" data-a="' + (tab === 'in' ? 'login' : 'signup') + '"' + (busy ? ' disabled' : '') + '>' + (tab === 'in' ? 'MASUK' : 'DAFTAR & KIRIM VERIFIKASI') + '</button>' + (tab === 'in' ? '<button class="acc-b alt" data-a="forgot">Lupa password</button>' : '') + '<button class="acc-b acc-g" data-a="google">G&nbsp; Lanjut dengan Google</button>';
    } else if (st === 'needsession') h += '<h2>AKUN SEDANG AKTIF</h2><div class="acc-sub">' + esc(u.email) + '</div><p style="font-size:14px;line-height:1.5">Akun ini sedang dimainkan di <b>' + esc(A.takeLabel) + '</b>. Satu akun hanya boleh aktif di satu perangkat. Jika kamu lanjut di sini, perangkat itu akan keluar otomatis.</p><button class="acc-b" data-a="takeover">Mainkan di perangkat ini</button><button class="acc-b alt" data-a="logout">Keluar</button>';
    else if (!u.verified) h += '<h2>VERIFIKASI EMAIL</h2><div class="acc-sub">' + esc(u.email) + '</div><p style="font-size:14px;line-height:1.5">Kami mengirim tautan verifikasi ke emailmu. Buka tautannya, lalu tekan tombol di bawah. Akun baru resmi dan JKM Player ID dibuat setelah email terverifikasi.</p><button class="acc-b" data-a="checkv">SAYA SUDAH VERIFIKASI</button><button class="acc-b alt" data-a="resend">Kirim ulang email</button><button class="acc-b alt" data-a="logout">Keluar</button>';
    else {
      const lv = (function () { try { return (JSON.parse(g(LS.profile)) || {}).level || 1; } catch (e) { return 1; } })(), rk = J.Ach ? J.Ach.rankOf(Math.max(lv, (A.profile && A.profile.maxLevel) || 1)) : null;
      h += '<h2>PROFIL PETUALANG</h2><div class="acc-sub"><span class="acc-pill ok">✔ Email terverifikasi</span> ' + (rk ? '<span class="acc-pill" style="background:#0e1a38;border:1px solid ' + rk.color + ';color:' + rk.color + '">' + rk.icon + ' ' + rk.name + '</span>' : '') + '</div>' +
        '<label>JKM PLAYER ID (permanen)</label><div class="acc-id" id="accId">' + (A.jkmId ? esc(A.jkmId) : '…') + '</div><div class="acc-row"><button class="acc-b alt" data-a="copy">📋 Salin ID</button></div>' +
        '<label>Email (hanya kamu yang melihat)</label><div style="font-size:14px">' + esc(u.email) + '</div><div class="acc-hr"></div><div class="acc-sub">' + esc((A.online ? '🟢 Online' : '🔴 Offline') + ' · Sesi aktif di perangkat ini · ' + (A.status || '')) + '</div>' +
        '<div class="acc-row"><button class="acc-b" data-a="sync">☁ Sinkronkan</button><button class="acc-b alt" data-a="logout">Keluar</button></div><div class="acc-row"><button class="acc-b alt" data-a="chpw">Ganti password</button><button class="acc-b alt" data-a="chmail">Ganti email</button></div><div class="acc-hr"></div><button class="acc-b dan" data-a="reset">⚠ RESET GAME PROGRESS</button><div class="acc-sub" style="margin-top:6px">Mengulang game dari awal. Akun, ID, dan email tidak berubah.</div>';
    }
    h += '<div class="acc-err ' + (okMsg ? 'acc-ok' : '') + '" id="accMsg">' + esc(okMsg || errMsg) + '</div></div>'; panel.innerHTML = h; (A.onRender || []).forEach(function (f) { try { f(panel, A); } catch (e) { note('onRender ' + e.message); } });
  }
  const esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  const say = function (e, o) { errMsg = o ? '' : (e || ''); okMsg = o ? e : ''; const m = $('accMsg'); if (m) { m.textContent = e || ''; m.className = 'acc-err ' + (o ? 'acc-ok' : ''); } };
  async function run(fn) { if (busy) return; busy = true; say(''); try { await fn(); } catch (e) { A._explicit = false; say(msg(e)); note('err ' + (e.code || e.message)); } busy = false; render(); }
  function onClick(ev) {
    const a = ev.target.getAttribute && ev.target.getAttribute('data-a'); if (!a) return; const val = function (id) { const e = $(id); return e ? e.value.trim() : ''; };
    if (a === 'close') return close(); if (a === 'tab') { tab = ev.target.getAttribute('data-t'); errMsg = okMsg = ''; return render(); }
    if (a === 'login') return run(async function () { A._explicit = true; await B.signIn(val('accE'), $('accP').value); });
    if (a === 'signup') return run(async function () { A._explicit = true; const p = $('accP').value; if (p.length < 8) throw { code: 'auth/weak-password' }; if (p !== $('accP2').value) throw { message: 'Password tidak sama.' }; await B.signUp(val('accE'), p); say('Akun dibuat. Cek emailmu untuk verifikasi.', true); });
    if (a === 'google') return run(function () { A._explicit = true; return B.google(); });
    if (a === 'forgot') return run(async function () { const e = val('accE'); if (!e) throw { message: 'Isi email dulu.' }; await B.sendReset(e); say('Jika email terdaftar, tautan pemulihan sudah dikirim.', true); });
    if (a === 'resend') return run(async function () { await B.sendVerify(); say('Email verifikasi dikirim ulang.', true); });
    if (a === 'checkv') return run(async function () { const u = await B.reload(); A.user = u; if (u.verified) { A._explicit = true; afterVerified(u); } else throw { message: 'Email belum terverifikasi. Buka tautan di emailmu dulu.' }; });
    if (a === 'takeover') { A._explicit = true; return run(async function () { await afterVerified(A.user); }); }
    if (a === 'logout') return run(async function () { try { await A.push(); } catch (e) { } try { if (A.sess) await B.endSession(); } catch (e) { } dropSess(); A.notice = ''; A.hold = false; await B.signOut(); });
    if (a === 'sync') return run(async function () { const ok = await A.push(true); say(ok ? 'Tersinkron.' : 'Sinkron gagal.', ok); });
    if (a === 'copy') { const t = A.jkmId || ''; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { say('ID disalin: ' + t, true); }, function () { const r2 = document.createRange(); r2.selectNode($('accId')); getSelection().removeAllRanges(); getSelection().addRange(r2); say('Tekan Salin pada menu browser.'); }); return; }
    if (a === 'chpw') return run(async function () { await B.sendReset(A.user.email); say('Tautan ganti password dikirim ke emailmu.', true); });
    if (a === 'chmail') { const ne = prompt('Email baru:'); if (!ne) return; const pw = prompt('Password JKM-mu (untuk konfirmasi):'); if (!pw) return; return run(async function () { await B.changeEmail(ne.trim(), pw); say('Tautan verifikasi dikirim ke email baru. ID pemain tidak berubah.', true); }); }
    if (a === 'reset') { const d = document.createElement('div'); d.className = 'acc-ov'; d.style.zIndex = 9600; d.innerHTML = '<div class="acc-card"><h3>Reset Game Progress?</h3><p style="font-size:14px;line-height:1.5">Level, EXP, gold, inventory, elemen, skill, quest, story dan boss akan <b>dihapus</b> dan game mulai dari awal. Akun, email, password, JKM Player ID, dan badge tidak berubah. Sebuah cadangan disimpan di cloud.</p><label>Ketik RESET untuk konfirmasi</label><input id="accRst"><div class="acc-row"><button class="acc-b dan" data-r="y">Reset</button><button class="acc-b alt" data-r="n">Batal</button></div></div>'; document.body.appendChild(d); d.addEventListener('click', function (e) { const v = e.target.getAttribute && e.target.getAttribute('data-r'); if (v === 'n') d.remove(); if (v === 'y') { if ($('accRst').value.trim() !== 'RESET') return; d.remove(); close(); J.resetGame(); } }); }
  }
  /* ========== boot ========== */
  function addButton() {
    if ($('menuAccount')) return; const ref = $('menuSettings'); if (!ref) return; const b = document.createElement('button'); b.id = 'menuAccount'; b.type = 'button'; b.className = 'secondary-menu'; b.textContent = '👤 AKUN & CLOUD SAVE'; ref.parentNode.insertBefore(b, ref); b.addEventListener('click', open);
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  }
  async function boot() {
    addButton(); const cfg = window.JKM_FIREBASE, mock = /[?&]mock=1/.test(location.search) && (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || location.protocol === 'file:' || /[?&]debug/.test(location.search));
    try {
      if (mock) { await new Promise(function (ok, no) { const e = document.createElement('script'); e.src = 'account-mock.js'; e.onload = ok; e.onerror = no; document.head.appendChild(e); }); B = J.MockBackend(); }
      else if (cfg && cfg.apiKey) B = FirebaseBackend(cfg); else { A.state = 'noconfig'; return; }
      await B.init(); A.backend = B.name; A.state = 'loggedout';
      B.onAuth(function (u) { A.user = u; if (!u) { A.state = 'loggedout'; A.jkmId = null; render(); return; } if (!u.verified) { A.state = 'unverified'; render(); return; } afterVerified(u); });
    } catch (e) { A.state = 'noconfig'; A.status = 'Gagal memuat layanan akun: ' + msg(e); note('boot gagal ' + e.message); }
    render();
  }
  A._B = function () { return B; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
