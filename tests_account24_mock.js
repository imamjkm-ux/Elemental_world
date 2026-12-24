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
    B.call = function (name, args) { return srv('fn', [name, args || {}]); };
    ['bootstrapAccount', 'claimPlayerId', 'resetProgress', 'syncSummary'].forEach(function (n) { B[{ bootstrapAccount: 'bootstrap', claimPlayerId: 'claimId', resetProgress: 'resetProgress', syncSummary: 'syncSummary' }[n]] = function () { return B.call(n); }; });
    B.getUser = function () { return srv('fs.getUser'); }; B.getSave = function () { return srv('fs.getSave'); }; B.putSave = function (g, s, d) { return srv('fs.putSave', [g, s, d]); };
    return B;
  };
})();
