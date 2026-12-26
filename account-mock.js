/* TEST-ONLY: klien tipis -> server simulasi Node (window.__srv). BUKAN Firebase, BUKAN keamanan nyata. Hanya dimuat dengan ?mock=1 pada localhost/file/debug. */
(function () {
  'use strict'; const J = window.JKM = window.JKM || {}, SK = 'jkm_mock_sess';
  J.MockBackend = function () {
    const B = { name: 'mock' }; let cb = null; const uid = function () { return localStorage.getItem(SK) || ''; };
    const srv = async function (n, a) { const r = await window.__srv(n, uid(), a || []); if (!r.ok) { const e = new Error(r.message); e.code = r.code; throw e; } return r.v; };
    const fire = async function () { cb && cb(uid() ? await srv('auth.user') : null); };
    B.init = async function () { }; B.onAuth = function (f) { cb = f; setTimeout(fire, 0); };
    B.signUp = async function (e, p) { const u = await srv('auth.signUp', [e, p]); localStorage.setItem(SK, u.uid); fire(); };
    B.signIn = async function (e, p) { const u = await srv('auth.signIn', [e, p]); localStorage.setItem(SK, u.uid); fire(); };
    B.google = async function () { const e = new Error('Google tidak tersedia pada simulasi'); e.code = 'auth/operation-not-supported-in-this-environment'; throw e; };
    B.signOut = async function () { localStorage.removeItem(SK); fire(); }; B.sendVerify = async function () { }; B.sendReset = async function () { };
    B.reload = function () { return srv('auth.user'); }; B.changeEmail = async function (ne, pw) { await srv('auth.changeEmail', [ne, pw]); fire(); };
    const off = function () { if (window.__JKM_OFFLINE) { const e = new Error('network unavailable'); e.code = 'functions/unavailable'; throw e; } };
    B.call = function (name, args) { off(); args = Object.assign({}, args || {}); if (name !== 'startSession' && J.Account && J.Account.sess && J.Account.sess.token) args.sessionToken = J.Account.sess.token; return srv('fn', [name, args]); };
    B.startSession = function (ifFree, label) { return B.call('startSession', { ifFree: !!ifFree, label: label }); }; B.heartbeat = function () { return B.call('heartbeat'); }; B.endSession = function () { return B.call('endSession'); };
    B.saveCloud = function (gen, savedAt, data, baseRev, force) { return B.call('saveCloud', { gen: gen, savedAt: savedAt, data: data, baseRev: baseRev, force: !!force, device: J.Account.deviceLabel() }); };
    B.watchSession = function (cb) { const t = setInterval(function () { if (window.__JKM_OFFLINE) return; srv('fs.getPublic').then(cb, function () { }); }, 400); return function () { clearInterval(t); }; };
    ['bootstrapAccount', 'claimPlayerId', 'resetProgress', 'syncSummary'].forEach(function (n) { B[{ bootstrapAccount: 'bootstrap', claimPlayerId: 'claimId', resetProgress: 'resetProgress', syncSummary: 'syncSummary' }[n]] = function () { return B.call(n); }; });
    B.getUser = function () { off(); return srv('fs.getUser'); }; B.getSave = function () { off(); return srv('fs.getSave'); };
    return B;
  };
})();
