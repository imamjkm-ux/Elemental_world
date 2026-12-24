'use strict';
/* TEST-ONLY (Node): server simulasi = logika backend ASLI (handlers.js) + Firestore palsu + Auth palsu + emulasi firestore.rules utk saves/users.
   Dipasang ke halaman lewat page.exposeFunction('__srv', ...). BUKAN Firebase asli. */
const crypto = require('crypto'), fakeDb = require('./tests_fakedb'), { makeHandlers } = require('./tests_lib_handlers');
module.exports = function createServer(opts) {
  opts = opts || {}; const db = fakeDb(), acc = new Map(); let T = Date.now(); const clock = () => T;
  const H = makeHandlers({ db: db, crypto: crypto, ownerEmail: 'imamjkm@gmail.com', ownerSetupHash: crypto.createHash('sha256').update(opts.setupCode || 'KODE-SETUP-UJI').digest('hex'), now: clock });
  const err = (code, m) => { const e = new Error(m || code); e.code = code; throw e; };
  const byUid = uid => [...acc.values()].find(a => a.uid === uid);
  const ctxOf = uid => { const a = byUid(uid); if (!a) err('unauthenticated'); return { uid: uid, token: { email: a.email, email_verified: !!a.verified, auth_time: Math.floor(clock() / 1000) } }; };
  const user = a => a ? { uid: a.uid, email: a.email, verified: !!a.verified } : null;
  const pwh = p => crypto.createHash('sha256').update('pw:' + p).digest('hex');
  const api = {
    'auth.signUp': async (_, [e, p]) => { e = e.toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(e)) err('auth/invalid-email'); if (p.length < 8) err('auth/weak-password'); if (acc.has(e)) err('auth/email-already-in-use'); const a = { uid: 'uid_' + crypto.randomBytes(6).toString('hex'), email: e, pw: pwh(p), verified: false }; acc.set(e, a); return user(a); },
    'auth.signIn': async (_, [e, p]) => { const a = acc.get(String(e).toLowerCase()); if (!a || a.pw !== pwh(p)) err('auth/invalid-credential'); return user(a); },
    'auth.user': async (uid) => user(byUid(uid)),
    'auth.changeEmail': async (uid, [ne, pw]) => { const a = byUid(uid); if (a.pw !== pwh(pw)) err('auth/wrong-password'); ne = ne.toLowerCase(); if (acc.has(ne)) err('auth/email-already-in-use'); acc.delete(a.email); a.email = ne; a.verified = false; acc.set(ne, a); const u = db._m.get('users/' + a.uid); if (u) u.email = ne; return user(a); },
    '_verify': async (_, [e]) => { const a = acc.get(e.toLowerCase()); if (a) a.verified = true; return !!a; },
    '_advance': async (_, [ms]) => { T += ms; return T; },
    '_db': async () => JSON.stringify([...db._m.entries()]),
    /* firestore + rules emulasi */
    'fs.getUser': async (uid) => { const d = db._m.get('users/' + uid); return d ? JSON.parse(JSON.stringify(d)) : null; },
    'fs.getSave': async (uid) => { const d = db._m.get('saves/' + uid); return d ? JSON.parse(JSON.stringify(d)) : null; },
    'fs.putSave': async (uid, [gen, savedAt, data]) => { const c = ctxOf(uid); if (!c.token.email_verified) err('permission-denied', 'permission-denied (belum verifikasi)'); const u = db._m.get('users/' + uid); if (!u || gen !== u.gen || typeof data !== 'string' || data.length >= 600000 || !Number.isInteger(savedAt)) err('permission-denied', 'permission-denied'); db._m.set('saves/' + uid, { gen, savedAt, v: 1, data }); return true; },
    'fs.direct': async (uid, [path]) => { err('permission-denied', 'permission-denied (rules: ' + path + ')'); },   // klien tidak boleh baca/tulis koleksi lain
    'fn': async (uid, [name, args]) => { if (!H[name] || ['HttpErr', 'AVATARS', 'MAX_SAVE'].includes(name)) err('not-found'); try { return await H[name](ctxOf(uid), args || {}); } catch (e) { const x = new Error(e.message); x.code = e.code; throw x; } }
  };
  return { call: async (name, uid, args) => { try { return { ok: true, v: await api[name](uid, args) }; } catch (e) { return { ok: false, code: e.code || 'internal', message: e.message }; } }, db: db };
};
