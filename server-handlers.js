'use strict';
/* handlers.js - logika backend JKM (murni, db di-inject agar bisa dites tanpa Firebase).
   Semua fungsi menerima ctx = { uid, token:{email,email_verified,auth_time} } yang berasal dari Firebase Auth (BUKAN dari client body). */
const ach = require('./server-achievements');
const ID_MIN = 100000, ID_MAX = 999999, MAX_TRIES = 40, MAX_SAVE = 600000;

class HttpErr extends Error { constructor(code, msg) { super(msg); this.code = code; } }
function makeHandlers(deps) {
  const db = deps.db, now = deps.now || function () { return Date.now(); }, rnd = deps.randomInt || function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  const U = function (uid) { return db.doc('users/' + uid); }, S = function (uid) { return db.doc('saves/' + uid); };
  function need(ctx, verified) {
    if (!ctx || !ctx.uid) throw new HttpErr('unauthenticated', 'Harus login.');
    if (verified && !(ctx.token && ctx.token.email_verified === true)) throw new HttpErr('failed-precondition', 'Email belum terverifikasi.');
  }
  /* membuat dokumen akun (idempoten). Email diambil dari token Auth, bukan dari client. */
  async function bootstrapAccount(ctx) {
    need(ctx, false);
    return db.runTransaction(async function (tx) {
      const ref = U(ctx.uid), s = await tx.get(ref);
      if (s.exists) { const d = s.data(); if (ctx.token.email && d.email !== String(ctx.token.email).toLowerCase()) tx.update(ref, { email: String(ctx.token.email).toLowerCase() }); return { created: false, gen: d.gen, jkmId: d.jkmId || null }; }
      tx.set(ref, { email: String(ctx.token.email || '').toLowerCase(), createdAt: now(), gen: 1, jkmId: null, role: 'player', maxLevel: 1, permAch: [] });
      return { created: true, gen: 1, jkmId: null };
    });
  }
  /* ID JKM-XXXXXX: 6 digit, unik (dokumen playerIds/{angka} dibuat atomik), permanen, 1 UID = 1 ID. Memeriksa DB dulu (aman bila koneksi putus & dipanggil ulang). */
  async function claimPlayerId(ctx) {
    need(ctx, true);
    const first = await U(ctx.uid).get(); if (first.exists && first.data().jkmId) return { jkmId: first.data().jkmId, created: false };
    for (let i = 0; i < MAX_TRIES; i++) {
      const n = String(rnd(ID_MIN, ID_MAX)), res = await db.runTransaction(async function (tx) {
        const uref = U(ctx.uid), us = await tx.get(uref);
        if (us.exists && us.data().jkmId) return { jkmId: us.data().jkmId, created: false };          // sudah punya (balapan/ulang)
        const iref = db.doc('playerIds/' + n), is = await tx.get(iref); if (is.exists) return null;   // bentrok -> coba angka lain
        const id = 'JKM-' + n;
        tx.set(iref, { uid: ctx.uid, createdAt: now() });
        if (us.exists) tx.update(uref, { jkmId: id, jkmIdAt: now() });
        else tx.set(uref, { email: String(ctx.token.email || '').toLowerCase(), createdAt: now(), gen: 1, jkmId: id, jkmIdAt: now(), role: 'player', maxLevel: 1, permAch: [] });
        return { jkmId: id, created: true };
      });
      if (res) return res;
    }
    throw new HttpErr('resource-exhausted', 'Gagal membuat ID unik, coba lagi.');
  }
  /* Reset Game Progress: hanya progres gameplay. Identitas (email, uid, jkmId, role, createdAt) TIDAK disentuh.
     gen dinaikkan -> save lama dari perangkat lain ditolak oleh rules. Achievement/level tertinggi yang pernah diraih disimpan permanen di akun. */
  async function resetProgress(ctx, args) {
    need(ctx, true);
    return db.runTransaction(async function (tx) {
      if (deps.sessions !== false) { const sx = await tx.get(SS(ctx.uid)); checkTok(sx.exists ? sx.data() : null, args); }   // sesi diperiksa DI DALAM transaksi
      const uref = U(ctx.uid), sref = S(ctx.uid), us = await tx.get(uref), ss = await tx.get(sref);
      if (!us.exists) throw new HttpErr('failed-precondition', 'Akun belum diinisialisasi.');
      const u = us.data(), gen = (u.gen || 1) + 1; let perm = (u.permAch || []).slice(), maxLevel = u.maxLevel || 1;
      if (ss.exists && ss.data().data) {
        try { const p = JSON.parse(ss.data().data), d = ach.derive(p); d.ach.forEach(function (a) { if (perm.indexOf(a) < 0) perm.push(a); }); maxLevel = Math.max(maxLevel, d.level); } catch (e) { }
        tx.set(db.doc('saveBackups/' + ctx.uid + '/items/g' + (u.gen || 1)), { gen: u.gen || 1, savedAt: ss.data().savedAt || 0, data: ss.data().data, backedUpAt: now() });
      }
      tx.update(uref, { gen: gen, resetAt: now(), permAch: perm, maxLevel: maxLevel, pub: { level: 1, element: 'fire', title: '', ach: [] } });
      tx.set(sref, { gen: gen, savedAt: 0, v: 1, data: '' });
      return { gen: gen };
    });
  }
  /* Sinkronisasi ringkasan permanen (level tertinggi + achievement) dari save terbaru. Dipanggil klien setelah menyimpan; nilai dihitung SERVER dari save yang tersimpan, bukan dari klaim client. */
  async function syncSummary(ctx) {
    need(ctx, true);
    return db.runTransaction(async function (tx) {
      const uref = U(ctx.uid), us = await tx.get(uref), ss = await tx.get(S(ctx.uid)); if (!us.exists) throw new HttpErr('failed-precondition', 'Akun belum diinisialisasi.');
      const u = us.data(); if (!ss.exists || !ss.data().data || ss.data().gen !== u.gen) return { ok: false };
      let p; try { p = JSON.parse(ss.data().data); } catch (e) { return { ok: false }; }
      const d = ach.derive(p), perm = (u.permAch || []).slice(); d.ach.forEach(function (a) { if (perm.indexOf(a) < 0) perm.push(a); });
      const upd = { permAch: perm, maxLevel: Math.max(u.maxLevel || 1, d.level), lastSyncAt: now(), pub: { level: d.level, element: d.element, title: d.title, ach: d.ach } };
      tx.update(uref, upd); return { ok: true, maxLevel: upd.maxLevel, ach: perm };
    });
  }

  /* ================= OWNER / ADMIN (V2.5.0) ================= */
  const OWNER_EMAIL = String(deps.ownerEmail || '').toLowerCase(), crypto = deps.crypto, MIN_PW = 10;
  const sha = function (x) { return crypto.createHash('sha256').update(String(x)).digest('hex'); };
  const eq = function (a, b) { a = Buffer.from(String(a)); b = Buffer.from(String(b)); return a.length === b.length && crypto.timingSafeEqual(a, b); };
  const hashPw = function (pw, salt) { return crypto.scryptSync(String(pw), salt, 64).toString('hex'); };
  const SYS_OWNER = 'system/owner', SYS_SECRET = 'system/ownerSecret';
  async function isOwner(ctx) {   // 5 syarat: login, email terverifikasi, UID = Owner UID resmi, role OWNER valid di backend
    if (!ctx || !ctx.uid || !(ctx.token && ctx.token.email_verified === true)) return false;
    const o = await db.doc(SYS_OWNER).get(); if (!o.exists || o.data().uid !== ctx.uid) return false;
    const u = await U(ctx.uid).get(); return u.exists && u.data().role === 'owner';
  }
  async function needOwner(ctx) { need(ctx, true); if (!(await isOwner(ctx))) throw new HttpErr('permission-denied', 'Akses ditolak.'); }
  const audit = function (tx, uid, cmd, info) { const id = now() + '_' + Math.random().toString(36).slice(2, 8); const ref = db.doc('adminLog/' + id); if (tx) tx.set(ref, { uid: uid, cmd: cmd, info: info || null, at: now() }); else return ref.set ? ref.set({ uid: uid, cmd: cmd, info: info || null, at: now() }) : null; };
  const logA = async function (uid, cmd, info) { await db.runTransaction(async function (tx) { audit(tx, uid, cmd, info); }); };
  /* Inisialisasi Owner: SEKALI saja. Syarat: email terverifikasi == OWNER_EMAIL, kode setup rahasia benar (hash di secret backend), system/owner belum ada. */
  async function initOwner(ctx, args) {
    need(ctx, true); if (!OWNER_EMAIL || String(ctx.token.email || '').toLowerCase() !== OWNER_EMAIL) throw new HttpErr('permission-denied', 'Akses ditolak.');
    if (!deps.ownerSetupHash || !eq(sha(args && args.setupCode || ''), deps.ownerSetupHash)) { await logA(ctx.uid, 'owner_init_denied', null); throw new HttpErr('permission-denied', 'Akses ditolak.'); }
    const res = await db.runTransaction(async function (tx) {
      const o = await tx.get(db.doc(SYS_OWNER)); if (o.exists) { if (o.data().uid === ctx.uid) return { ok: true, already: true }; throw new HttpErr('already-exists', 'Owner sudah ditetapkan.'); }
      const us = await tx.get(U(ctx.uid)); if (!us.exists || !us.data().jkmId) throw new HttpErr('failed-precondition', 'Selesaikan pembuatan JKM ID dulu.');
      tx.set(db.doc(SYS_OWNER), { uid: ctx.uid, at: now() }); tx.update(U(ctx.uid), { role: 'owner' }); audit(tx, ctx.uid, 'owner_init', null); return { ok: true, already: false };
    }); return res;
  }
  async function ownerStatus(ctx) {
    need(ctx, false); const o = await db.doc(SYS_OWNER).get(), isO = !!(await isOwner(ctx));
    const candidate = !o.exists && !!ctx.token.email_verified && String(ctx.token.email || '').toLowerCase() === OWNER_EMAIL;
    let pwSet = false, lock = 0; if (isO) { const sc = await db.doc(SYS_SECRET).get(); pwSet = sc.exists; lock = sc.exists ? Math.max(0, (sc.data().lockUntil || 0) - now()) : 0; }
    return { isOwner: isO, canInit: candidate, adminPasswordSet: pwSet, lockedMs: lock };
  }
  const checkPw = function (pw) { if (typeof pw !== 'string' || pw.length < MIN_PW || pw.length > 128) throw new HttpErr('invalid-argument', 'Password admin minimal ' + MIN_PW + ' karakter.'); };
  async function ownerSetAdminPassword(ctx, args) {   // pertama kali: buat; selanjutnya: ganti dengan password lama
    await needOwner(ctx); checkPw(args && args.password);
    return db.runTransaction(async function (tx) {
      const ref = db.doc(SYS_SECRET), sc = await tx.get(ref), salt = crypto.randomBytes(16).toString('hex');
      if (sc.exists) { const d = sc.data(); if ((d.lockUntil || 0) > now()) throw new HttpErr('resource-exhausted', 'Terkunci sementara.'); if (!args.oldPassword || !eq(hashPw(args.oldPassword, d.salt), d.hash)) { tx.update(ref, { fails: (d.fails || 0) + 1, lockUntil: (d.fails || 0) + 1 >= 5 ? now() + 300000 : 0 }); throw new HttpErr('permission-denied', 'Password lama salah.'); } }
      tx.set(ref, { salt: salt, hash: hashPw(args.password, salt), updatedAt: now(), fails: 0, lockUntil: 0, lockLevel: 0 }); audit(tx, ctx.uid, sc.exists ? 'admin_pw_change' : 'admin_pw_create', null); return { ok: true };
    });
  }
  /* Pemulihan password admin: wajib login ulang <5 menit + kode setup rahasia. */
  async function ownerResetAdminPassword(ctx, args) {
    await needOwner(ctx); const at = (ctx.token.auth_time || 0) * 1000; if (!at || now() - at > 300000) throw new HttpErr('failed-precondition', 'Masuk ulang dulu (sesi harus baru).');
    if (!deps.ownerSetupHash || !eq(sha(args && args.setupCode || ''), deps.ownerSetupHash)) { await logA(ctx.uid, 'admin_pw_reset_denied', null); throw new HttpErr('permission-denied', 'Akses ditolak.'); }
    checkPw(args.password); const salt = crypto.randomBytes(16).toString('hex');
    await db.runTransaction(async function (tx) { tx.set(db.doc(SYS_SECRET), { salt: salt, hash: hashPw(args.password, salt), updatedAt: now(), fails: 0, lockUntil: 0, lockLevel: 0 }); audit(tx, ctx.uid, 'admin_pw_reset', null); }); return { ok: true };
  }
  /* Login admin: password benar + 4 syarat lain. Gagal 5x => kunci 5 menit, bertingkat (x2 tiap kunci). Sesi 30 menit, token acak (hanya hash disimpan). */
  async function ownerAdminLogin(ctx, args) {
    await needOwner(ctx);
    return db.runTransaction(async function (tx) {
      const ref = db.doc(SYS_SECRET), sc = await tx.get(ref); if (!sc.exists) throw new HttpErr('failed-precondition', 'Password admin belum dibuat.'); const d = sc.data();
      if ((d.lockUntil || 0) > now()) throw new HttpErr('resource-exhausted', 'Terlalu banyak percobaan. Coba lagi nanti.');
      if (!args || typeof args.password !== 'string' || !eq(hashPw(args.password, d.salt), d.hash)) { const f = (d.fails || 0) + 1, lvl = d.lockLevel || 0, lock = f >= 5; tx.update(ref, { fails: lock ? 0 : f, lockLevel: lock ? lvl + 1 : lvl, lockUntil: lock ? now() + 300000 * Math.pow(2, lvl) : 0 }); audit(tx, ctx.uid, 'admin_login_fail', { fails: f }); return { ok: false, error: 'Password admin salah.', remaining: Math.max(0, 5 - f) }; }
      const token = crypto.randomBytes(32).toString('hex'), exp = now() + 1800000; tx.update(ref, { fails: 0, lockUntil: 0, lockLevel: 0 }); tx.set(db.doc('adminSessions/' + ctx.uid), { h: sha(token), exp: exp }); audit(tx, ctx.uid, 'admin_login', null); return { ok: true, token: token, exp: exp };
    });
  }
  async function ownerAdminLogout(ctx) { await needOwner(ctx); await db.runTransaction(async function (tx) { tx.set(db.doc('adminSessions/' + ctx.uid), { h: '', exp: 0 }); audit(tx, ctx.uid, 'admin_logout', null); }); return { ok: true }; }
  const rng = function (v, a, b, d) { v = Number(v); if (!isFinite(v)) return d; return Math.max(a, Math.min(b, v)); };
  const ID = /^[a-z0-9_]{1,40}$/i;
  const CMDS = {   // allowlist + skema argumen. Backend menormalkan argumen; klien hanya menjalankan hasilnya.
    god: function (a) { return { on: !!a.on }; }, fly: function (a) { return { on: !!a.on }; }, noclip: function (a) { return { on: !!a.on }; }, speed: function (a) { return { mul: rng(a.mul, 0.5, 5, 1) }; },
    teleport: function (a) { return { x: rng(a.x, -9000, 9000, 0), z: rng(a.z, -9000, 9000, 0) }; }, island: function (a) { if (!ID.test(a.id || '')) throw new HttpErr('invalid-argument', 'id pulau'); return { id: a.id }; },
    setLevel: function (a) { return { level: Math.round(rng(a.level, 1, 30, 1)) }; }, addExp: function (a) { return { exp: Math.round(rng(a.exp, 0, 1e6, 0)) }; }, skipLevel: function () { return {}; },
    setGold: function (a) { return { gold: Math.round(rng(a.gold, 0, 1e9, 0)) }; }, giveItem: function (a) { if (!ID.test(a.id || '')) throw new HttpErr('invalid-argument', 'id item'); return { id: a.id, n: Math.round(rng(a.n, 1, 9999, 1)) }; },
    grantElement: function (a) { if (!ID.test(a.id || '')) throw new HttpErr('invalid-argument', 'id elemen'); return { id: a.id, on: a.on !== false }; }, fillMana: function () { return {}; }, resetCooldowns: function () { return {}; },
    spawnMonster: function (a) { if (!ID.test(a.id || '')) throw new HttpErr('invalid-argument', 'id monster'); return { id: a.id, n: Math.round(rng(a.n, 1, 10, 1)) }; }, spawnBoss: function (a) { if (!ID.test(a.id || '')) throw new HttpErr('invalid-argument', 'id boss'); return { id: a.id }; },
    despawn: function () { return {}; }, setTime: function (a) { return { hour: rng(a.hour, 0, 24, 8) }; }, storyChapter: function (a) { return { ch: Math.round(rng(a.ch, 0, 8, 0)) }; }, iceQuestPhase: function (a) { return { ph: Math.round(rng(a.ph, 0, 9, 0)) }; }
  };
  /* Perintah admin: sesi valid + owner valid => dicatat + argumen dinormalkan. (Efeknya dijalankan klien: lihat batasan di SETUP.md) */
  async function adminCommand(ctx, args) {
    await needOwner(ctx); args = args || {}; const f = CMDS[args.cmd]; if (!f) throw new HttpErr('invalid-argument', 'Perintah tidak dikenal.');
    const ss = await db.doc('adminSessions/' + ctx.uid).get(); if (!ss.exists || !ss.data().h || ss.data().exp < now() || !eq(sha(args.token || ''), ss.data().h)) throw new HttpErr('permission-denied', 'Sesi admin tidak valid / berakhir.');
    const norm = f(args.args || {}); await logA(ctx.uid, 'cmd:' + args.cmd, norm); return { ok: true, cmd: args.cmd, args: norm };
  }
  /* ================= PROFIL PUBLIK (V2.5.0) ================= */
  const AVATARS = ['flame', 'wave', 'stone', 'gale', 'bolt', 'frost', 'light', 'shadow', 'dragon', 'wolf', 'owl', 'knight'];
  async function updateProfile(ctx, args) {
    need(ctx, true); args = args || {}; const name = String(args.name == null ? '' : args.name).replace(/[\u0000-\u001f<>"'`&]/g, '').trim().slice(0, 20), pv = args.privacy || {};
    if (name.length < 2) throw new HttpErr('invalid-argument', 'Nama minimal 2 karakter.'); if (AVATARS.indexOf(args.avatar) < 0) throw new HttpErr('invalid-argument', 'Avatar tidak valid.');
    return db.runTransaction(async function (tx) { const ref = U(ctx.uid), us = await tx.get(ref); if (!us.exists) throw new HttpErr('failed-precondition', 'Akun belum diinisialisasi.'); tx.update(ref, { profile: { name: name, avatar: args.avatar, hide: { level: !!pv.level, element: !!pv.element, ach: !!pv.ach, joined: !!pv.joined } } }); return { ok: true }; });
  }
  /* Hanya field AMAN: tidak ada email, uid, token, data save. Badge Owner dihitung di sini dari system/owner + role (bukan dari data client). */
  async function getPublicProfile(ctx, args) {
    need(ctx, false); const n = String(args && args.jkmId || '').toUpperCase().trim(), m = /^JKM-(\d{6})$/.exec(n); if (!m) throw new HttpErr('invalid-argument', 'Format ID: JKM-123456');
    const ix = await db.doc('playerIds/' + m[1]).get(); if (!ix.exists) throw new HttpErr('not-found', 'Pemain tidak ditemukan.');
    const uid = ix.data().uid, us = await U(uid).get(); if (!us.exists) throw new HttpErr('not-found', 'Pemain tidak ditemukan.'); const u = us.data(), pr = u.profile || { name: 'Petualang JKM', avatar: 'flame', hide: {} }, hide = pr.hide || {}, pub = u.pub || {};
    const o = await db.doc(SYS_OWNER).get(), owner = o.exists && o.data().uid === uid && u.role === 'owner', maxLevel = u.maxLevel || 1, rank = ach.rankOf(maxLevel);
    const earned = Array.from(new Set((u.permAch || []).concat(pub.ach || [])));
    return { jkmId: u.jkmId, name: pr.name, avatar: pr.avatar, rank: rank.id, owner: !!owner, title: pub.title || '', level: hide.level ? null : (pub.level || 1), element: hide.element ? null : (pub.element || null), achievements: hide.ach ? null : earned, joined: hide.joined ? null : (u.createdAt || null), hidden: { level: !!hide.level, element: !!hide.element, ach: !!hide.ach, joined: !!hide.joined }, isSelf: ctx.uid === uid };
  }
  /* ================= SINGLE ACTIVE SESSION + CLOUD SAVE SERVER (V2.8.0) =================
     sessions/{uid}       : { h: sha256(token), ver, exp, lastSeen, label, startedAt }  -> HANYA server (rules: tertutup total).
     publicSession/{uid}  : { ver, at, label }  -> klien pemilik boleh MEMBACA (untuk notifikasi "login di perangkat lain"); tanpa token/hash.
     Token = 32 byte acak (hanya hash disimpan). Login baru = transaksi atomik: ver+1 & hash baru -> token lama otomatis tidak valid. */
  const SESS_TTL = deps.sessionTtlMs || 30 * 24 * 3600 * 1000, MIN_SAVE_GAP = deps.minSaveGapMs == null ? 2000 : deps.minSaveGapMs;
  const SS = function (uid) { return db.doc('sessions/' + uid); }, PS = function (uid) { return db.doc('publicSession/' + uid); };
  const label = function (x) { return String(x == null ? '' : x).replace(/[\u0000-\u001f<>"'`&]/g, '').trim().slice(0, 40) || 'Perangkat'; };
  function checkTok(d, args) {   // d = dokumen sessions/{uid} (atau null)
    const t = args && args.sessionToken; if (typeof t !== 'string' || t.length < 32 || t.length > 200) throw new HttpErr('permission-denied', 'SESSION_NONE: Sesi tidak ada. Masuk lagi.');
    if (!d) throw new HttpErr('permission-denied', 'SESSION_NONE: Sesi tidak ada. Masuk lagi.');
    if (!d.h || !eq(sha(t), d.h)) throw new HttpErr('permission-denied', 'SESSION_REPLACED: Akun digunakan di perangkat lain.');
    if ((d.exp || 0) < now()) throw new HttpErr('permission-denied', 'SESSION_EXPIRED: Sesi berakhir. Masuk lagi.');
  }
  async function guard(ctx, args) { need(ctx, false); const s = await SS(ctx.uid).get(); checkTok(s.exists ? s.data() : null, args); }
  /* startSession: ifFree=true -> hanya mengambil sesi bila tidak ada sesi aktif (tidak menendang perangkat lain). ifFree=false -> ambil alih (login baru). */
  async function startSession(ctx, args) {
    need(ctx, true); args = args || {};
    return db.runTransaction(async function (tx) {
      const sref = SS(ctx.uid), cur = await tx.get(sref), d = cur.exists ? cur.data() : null, active = !!(d && d.h && (d.exp || 0) > now());
      if (active && args.ifFree) return { ok: false, needTakeover: true, label: d.label || 'Perangkat lain' };
      const ver = ((d && d.ver) || 0) + 1, token = crypto.randomBytes(32).toString('hex'), lb = label(args.label);
      tx.set(sref, { h: sha(token), ver: ver, exp: now() + SESS_TTL, lastSeen: now(), startedAt: now(), label: lb });
      tx.set(PS(ctx.uid), { ver: ver, at: now(), label: lb });
      return { ok: true, token: token, ver: ver, tookOver: active };
    });
  }
  async function heartbeat(ctx, args) {
    need(ctx, false);
    return db.runTransaction(async function (tx) { const sref = SS(ctx.uid), s = await tx.get(sref), d = s.exists ? s.data() : null; checkTok(d, args); tx.update(sref, { lastSeen: now(), exp: now() + SESS_TTL }); return { ok: true, ver: d.ver }; });
  }
  async function endSession(ctx, args) {   // logout: token yang cocok saja yang boleh mengakhiri; sesi lama tidak bisa mengakhiri sesi baru
    need(ctx, false);
    return db.runTransaction(async function (tx) { const sref = SS(ctx.uid), s = await tx.get(sref), d = s.exists ? s.data() : null; try { checkTok(d, args); } catch (e) { return { ok: true, already: true }; } tx.update(sref, { h: '', exp: 0 }); return { ok: true }; });
  }
  /* saveCloud: SATU-SATUNYA jalan menulis saves/{uid}. Sesi, gen, versi (rev), ukuran, dan "bukan data kosong" diperiksa di DALAM transaksi yang sama dengan penulisan. */
  async function saveCloud(ctx, args) {
    need(ctx, true); args = args || {};
    if (typeof args.data !== 'string' || args.data.length < 20 || args.data.length >= MAX_SAVE) throw new HttpErr('invalid-argument', 'Data save tidak valid.');
    let p; try { p = JSON.parse(args.data); } catch (e) { throw new HttpErr('invalid-argument', 'Data save bukan JSON.'); }
    if (!p || typeof p !== 'object' || Array.isArray(p) || !(Number(p.level) >= 1)) throw new HttpErr('invalid-argument', 'Data save kosong/tidak lengkap ditolak.');
    if (!Number.isInteger(args.gen) || !Number.isInteger(args.savedAt)) throw new HttpErr('invalid-argument', 'Parameter save tidak valid.');
    return db.runTransaction(async function (tx) {
      const ss = await tx.get(SS(ctx.uid)); checkTok(ss.exists ? ss.data() : null, args);
      const us = await tx.get(U(ctx.uid)); if (!us.exists) throw new HttpErr('failed-precondition', 'Akun belum diinisialisasi.');
      if (args.gen !== us.data().gen) throw new HttpErr('failed-precondition', 'GEN_MISMATCH: Progres sudah direset di perangkat lain.');
      const cs = await tx.get(S(ctx.uid)), cur = cs.exists ? cs.data() : null, rev = (cur && cur.rev) || 0;
      if (cur && cur.data && Number(args.baseRev || 0) !== rev && !args.force) return { ok: false, conflict: true, rev: rev, savedAt: cur.savedAt || 0 };
      if (cur && cur.lastWriteAt && now() - cur.lastWriteAt < MIN_SAVE_GAP && !args.force) throw new HttpErr('resource-exhausted', 'RATE: Terlalu sering menyimpan.');
      tx.set(S(ctx.uid), { gen: args.gen, savedAt: args.savedAt, v: 1, data: args.data, device: label(args.device), rev: rev + 1, sver: ss.data().ver, lastWriteAt: now() });
      return { ok: true, rev: rev + 1 };
    });
  }
  async function getCloudSave(ctx, args) { await guard(ctx, args); const s = await S(ctx.uid).get(); return s.exists ? s.data() : null; }
  const API = {
    initOwner: initOwner, ownerStatus: ownerStatus, ownerSetAdminPassword: ownerSetAdminPassword, ownerResetAdminPassword: ownerResetAdminPassword, ownerAdminLogin: ownerAdminLogin, ownerAdminLogout: ownerAdminLogout, adminCommand: adminCommand, updateProfile: updateProfile, getPublicProfile: getPublicProfile, AVATARS: AVATARS, bootstrapAccount: bootstrapAccount, claimPlayerId: claimPlayerId, resetProgress: resetProgress, syncSummary: syncSummary, HttpErr: HttpErr, MAX_SAVE: MAX_SAVE,
    startSession: startSession, heartbeat: heartbeat, endSession: endSession, saveCloud: saveCloud, getCloudSave: getCloudSave
  };
  const OPEN = { startSession: 1, AVATARS: 1 };
  if (deps.sessions === false) return API;   // hanya untuk tes lama; produksi SELALU true
  const out = {}; Object.keys(API).forEach(function (k) {
    const f = API[k]; if (typeof f !== 'function' || OPEN[k] || k === 'saveCloud' || k === 'heartbeat' || k === 'endSession') { out[k] = f; return; }
    out[k] = async function (ctx, args) { await guard(ctx, args); return f(ctx, args); };   // semua operasi akun lain: sesi aktif wajib
  });
  return out;
}
module.exports = { makeHandlers: makeHandlers, HttpErr: HttpErr };
