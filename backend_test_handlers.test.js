'use strict';
/* Tes logika backend dengan Firestore palsu (in-memory) - BUKAN Firebase asli. Jalankan: node backend_test_handlers.test.js */
const assert = require('assert'); const { makeHandlers } = require('./backend_functions_lib_handlers');
const fakeDb = require('./backend_test_fakedb');
const ctx = function (uid, v, mail) { return { uid: uid, token: { email: mail || (uid + '@x.com'), email_verified: v !== false } }; };
(async () => {
  const db = fakeDb(); let seq = [111111, 111111, 222222]; const H = makeHandlers({ db: db, randomInt: function () { return seq.length ? seq.shift() : Math.floor(100000 + Math.random() * 900000); } });
  await assert.rejects(H.claimPlayerId({ token: {} }), /login/); await assert.rejects(H.claimPlayerId(ctx('a', false)), /terverifikasi/);
  await H.bootstrapAccount(ctx('a')); await H.bootstrapAccount(ctx('b'));
  const a1 = await H.claimPlayerId(ctx('a')); assert.strictEqual(a1.jkmId, 'JKM-111111'); assert(/^JKM-\d{6}$/.test(a1.jkmId));
  const a2 = await H.claimPlayerId(ctx('a')); assert.strictEqual(a2.jkmId, 'JKM-111111'); assert.strictEqual(a2.created, false);         // idempoten
  const b1 = await H.claimPlayerId(ctx('b')); assert.strictEqual(b1.jkmId, 'JKM-222222');                                                 // bentrok 111111 -> angka lain
  console.log('OK id unik + bentrok + idempoten');
  // 200 akun paralel: semua unik, format benar
  const db2 = fakeDb(), H2 = makeHandlers({ db: db2 }); const ids = await Promise.all(Array.from({ length: 200 }, async (_, i) => { await H2.bootstrapAccount(ctx('u' + i)); return (await H2.claimPlayerId(ctx('u' + i))).jkmId; }));
  assert.strictEqual(new Set(ids).size, 200); ids.forEach(i => assert(/^JKM-[1-9]\d{5}$/.test(i))); console.log('OK 200 akun paralel unik');
  // reset
  db._m.set('saves/a', { gen: 1, savedAt: 5, v: 1, data: JSON.stringify({ level: 12, bosses: ['x'], story: { el: { duality: 1 } } }) });
  const before = db._m.get('users/a'); const r = await H.resetProgress(ctx('a')); const u = db._m.get('users/a');
  assert.strictEqual(r.gen, 2); assert.strictEqual(u.jkmId, 'JKM-111111'); assert.strictEqual(u.email, before.email); assert.strictEqual(u.role, 'player'); assert.strictEqual(u.createdAt, before.createdAt);
  assert.strictEqual(db._m.get('saves/a').data, ''); assert(db._m.get('saveBackups/a/items/g1').data.length > 5); assert(u.permAch.indexOf('duality') >= 0 && u.maxLevel === 12);
  assert.strictEqual((await H.claimPlayerId(ctx('a'))).jkmId, 'JKM-111111'); console.log('OK reset: ID/email/role tetap, gen naik, backup, achievement permanen');
  db._m.set('saves/a', { gen: 2, savedAt: 9, v: 1, data: JSON.stringify({ level: 30 }) }); const s = await H.syncSummary(ctx('a')); assert.strictEqual(s.maxLevel, 30); console.log('OK syncSummary');
  console.log('SEMUA TES HANDLER LULUS');
})().catch(e => { console.error('GAGAL', e); process.exit(1); });
