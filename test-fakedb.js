'use strict';
/* transaksi diserialisasi (meniru isolasi serializable Firestore: transaksi yang bentrok dicoba ulang) */
function fakeDb() { let chain = Promise.resolve(); const m = new Map(); const ref = function (p) { return { path: p, get: async function () { return snap(p); } }; }; const snap = function (p) { return { exists: m.has(p), data: function () { return JSON.parse(JSON.stringify(m.get(p))); } }; };
  return { _m: m, doc: ref, runTransaction: function (fn) { const r = chain.then(function () { return tx1(fn); }); chain = r.catch(function () { }); return r; } }; async function tx1(fn) { const w = []; const tx = { get: async function (r) { return snap(r.path); }, set: function (r, d) { w.push(['s', r.path, d]); }, update: function (r, d) { w.push(['u', r.path, d]); } }; const out = await fn(tx); w.forEach(function (x) { if (x[0] === 's') m.set(x[1], x[2]); else { if (!m.has(x[1])) throw new Error('update missing'); m.set(x[1], Object.assign({}, m.get(x[1]), x[2])); } }); return out; }
}
module.exports = fakeDb;
