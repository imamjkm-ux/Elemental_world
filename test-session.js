'use strict';
/* Tes logika SESI TUNGGAL + SAVE di server (handlers.js asli, Firestore PALSU in-memory). BUKAN Firebase asli. Jalankan: node test-session.js */
const assert = require('assert'), crypto = require('crypto'), fakeDb = require('./test-fakedb'), { makeHandlers } = require('./server-handlers');
let T = 1e12; const db = fakeDb(), H = makeHandlers({ db, crypto, ownerEmail: 'imamjkm@gmail.com', ownerSetupHash: 'x', now: () => T, minSaveGapMs: 2000 });
const ctx = (uid, mail, v) => ({ uid, token: { email: mail || uid + '@x.com', email_verified: v !== false, auth_time: Math.floor(T / 1000) } });
const fail = async (p, re, what) => { try { await p; } catch (e) { assert(re.test(e.message + ' ' + e.code), what + ' -> pesan salah: ' + e.message); return e; } assert.fail(what + ' seharusnya ditolak'); };
const save = (u, tok, over) => H.saveCloud(ctx(u), Object.assign({ sessionToken: tok, gen: 1, savedAt: T, data: JSON.stringify({ level: 5, gold: 10, pad: 'x'.repeat(30) }), baseRev: 0, device: 'uji' }, over || {}));
(async () => {
  const U = 'uidA';
  await fail(H.bootstrapAccount(ctx(U), {}), /SESSION_NONE/, 'bootstrap tanpa sesi');
  // 0. tanpa sesi semua operasi ditolak
  await fail(H.claimPlayerId(ctx(U), {}), /SESSION_NONE/, 'claimPlayerId tanpa sesi');
  await fail(save(U, undefined), /SESSION_NONE|permission/, 'save tanpa token');
  await fail(H.startSession(ctx(U, null, false), {}), /terverifikasi|precondition/, 'startSession email belum verifikasi');
  console.log('OK tanpa sesi / belum verifikasi ditolak');
  // 1. HP A login
  const a = await H.startSession(ctx(U), { label: 'HP A' }); assert(a.ok && a.token.length === 64 && a.ver === 1 && !a.tookOver);
  await H.bootstrapAccount(ctx(U), { sessionToken: a.token });
  const id = await H.claimPlayerId(ctx(U), { sessionToken: a.token }); assert(/^JKM-\d{6}$/.test(id.jkmId));
  let r = await save(U, a.token); assert(r.ok && r.rev === 1);
  // token tidak disimpan polos; publicSession tanpa token/hash
  const raw = JSON.stringify([...db._m.entries()]); assert(!raw.includes(a.token), 'token polos tersimpan di DB'); const pub = db._m.get('publicSession/' + U); assert.deepStrictEqual(Object.keys(pub).sort(), ['at', 'label', 'ver']);
  console.log('OK HP A login, ID', id.jkmId, ', save rev1; token tidak tersimpan polos');
  // 2. ifFree tidak menendang sesi aktif
  const free = await H.startSession(ctx(U), { ifFree: true, label: 'HP B' }); assert.strictEqual(free.ok, false); assert(free.needTakeover); assert.strictEqual(free.label, 'HP A');
  assert((await H.heartbeat(ctx(U), { sessionToken: a.token })).ok, 'HP A masih aktif');
  console.log('OK ifFree: sesi aktif tidak diganggu');
  // 3. HP B login (ambil alih)
  T += 1000; const b = await H.startSession(ctx(U), { label: 'HP B' }); assert(b.ok && b.tookOver && b.ver === 2 && b.token !== a.token);
  assert.strictEqual(db._m.get('publicSession/' + U).ver, 2);
  // 4. HP A kehilangan semua akses
  await fail(H.heartbeat(ctx(U), { sessionToken: a.token }), /SESSION_REPLACED/, 'heartbeat HP A');
  await fail(save(U, a.token, { baseRev: 1, savedAt: T + 1 }), /SESSION_REPLACED/, 'save HP A');
  await fail(H.syncSummary(ctx(U), { sessionToken: a.token }), /SESSION_REPLACED/, 'syncSummary HP A');
  await fail(H.resetProgress(ctx(U), { sessionToken: a.token }), /SESSION_REPLACED/, 'resetProgress HP A');
  await fail(H.updateProfile(ctx(U), { sessionToken: a.token, name: 'Hack', avatar: 'wolf' }), /SESSION_REPLACED/, 'updateProfile HP A');
  await fail(H.getPublicProfile(ctx(U), { sessionToken: a.token, jkmId: id.jkmId }), /SESSION_REPLACED/, 'getPublicProfile HP A');
  await fail(H.getCloudSave(ctx(U), { sessionToken: a.token }), /SESSION_REPLACED/, 'getCloudSave HP A');
  const endOld = await H.endSession(ctx(U), { sessionToken: a.token }); assert(endOld.already); assert((await H.heartbeat(ctx(U), { sessionToken: b.token })).ok, 'logout HP A tidak boleh mengakhiri sesi HP B');
  console.log('OK HP A ditolak di 7 operasi; logout lama tidak mematikan sesi baru');
  // 5. HP B bisa menyimpan; progres bisa dipulihkan
  T += 3000; r = await save(U, b.token, { baseRev: 1, data: JSON.stringify({ level: 9, gold: 99, pad: 'y'.repeat(30) }), savedAt: T }); assert(r.ok && r.rev === 2);
  const got = await H.getCloudSave(ctx(U), { sessionToken: b.token }); assert.strictEqual(JSON.parse(got.data).level, 9); assert.strictEqual(got.rev, 2);
  console.log('OK HP B menyimpan & memulihkan (rev 2, level 9)');
  // 6. versi: baseRev usang -> konflik; force menimpa
  T += 3000; r = await save(U, b.token, { baseRev: 1 }); assert.strictEqual(r.conflict, true); assert.strictEqual(r.rev, 2); assert.strictEqual(JSON.parse(db._m.get('saves/' + U).data).level, 9, 'konflik tidak boleh menimpa');
  r = await save(U, b.token, { baseRev: 1, force: true, data: JSON.stringify({ level: 10, pad: 'z'.repeat(30) }) }); assert(r.ok && r.rev === 3);
  console.log('OK konflik versi terdeteksi, force eksplisit saja yang menimpa');
  // 7. data kosong / rusak / besar / rate
  T += 3000; for (const [d, re] of [['', /tidak valid/], ['{}', /tidak valid|kosong/], [JSON.stringify({ gold: 1, pad: 'x'.repeat(40) }), /kosong|tidak lengkap/], ['bukan json bukan json bukan', /JSON/], ['x'.repeat(700000), /tidak valid/]]) await fail(save(U, b.token, { baseRev: 3, data: d }), re, 'data jelek: ' + d.slice(0, 12));
  await fail(save(U, b.token, { baseRev: 3, gen: 7 }), /GEN_MISMATCH/, 'gen salah');
  r = await save(U, b.token, { baseRev: 3 }); assert(r.ok); await fail(save(U, b.token, { baseRev: 4 }), /RATE/, 'terlalu sering');
  console.log('OK data kosong/rusak/oversize/gen salah/rate-limit ditolak');
  // 8. kedaluwarsa
  T += 31 * 24 * 3600 * 1000; await fail(H.heartbeat(ctx(U), { sessionToken: b.token }), /SESSION_EXPIRED/, 'sesi kedaluwarsa');
  const c = await H.startSession(ctx(U), { ifFree: true, label: 'HP C' }); assert(c.ok && !c.tookOver, 'sesi kadaluarsa bukan sesi aktif');
  // 9. logout sendiri -> sesi bebas
  assert((await H.endSession(ctx(U), { sessionToken: c.token })).ok); await fail(H.heartbeat(ctx(U), { sessionToken: c.token }), /SESSION_/, 'setelah logout');
  console.log('OK kedaluwarsa & logout');
  // 10. balapan: 6 perangkat login bersamaan -> tepat 1 token valid, ver naik berurutan
  const V = 'uidB'; const toks = await Promise.all(Array.from({ length: 6 }, (_, i) => H.startSession(ctx(V), { label: 'D' + i })));
  const vers = toks.map(t => t.ver).sort(); assert.deepStrictEqual(vers, [1, 2, 3, 4, 5, 6]); let valid = 0; for (const t of toks) { try { await H.heartbeat(ctx(V), { sessionToken: t.token }); valid++; } catch (e) { } } assert.strictEqual(valid, 1, 'harus tepat 1 sesi valid, dapat ' + valid);
  // dan login + save bersamaan: save sesi lama yang berlomba dengan takeover tidak boleh lolos sesudah takeover
  const w = await H.startSession(ctx(V), {}); const [rs, rt] = await Promise.allSettled([H.saveCloud(ctx(V), { sessionToken: w.token, gen: 1, savedAt: T, data: JSON.stringify({ level: 3, pad: 'p'.repeat(30) }), baseRev: 0 }), H.startSession(ctx(V), { label: 'baru' })]);
  assert.strictEqual(rt.status, 'fulfilled'); const after = await H.heartbeat(ctx(V), { sessionToken: rt.value.token }); assert(after.ok);
  await fail(H.saveCloud(ctx(V), { sessionToken: w.token, gen: 1, savedAt: T, data: JSON.stringify({ level: 4, pad: 'q'.repeat(30) }), baseRev: 1 }), /SESSION_REPLACED/, 'save sesi lama sesudah takeover');
  console.log('OK balapan 6 login: tepat 1 sesi valid; save lama sesudah takeover ditolak (transaksi diserialisasi seperti Firestore)');
  // 11. akun A & B terpisah
  await fail(save(V, b.token), /SESSION_REPLACED|SESSION_NONE/, 'token akun lain'); 
  console.log('SEMUA TES SESI SERVER LULUS (Firestore palsu, bukan Firebase asli)');
})().catch(e => { console.error('GAGAL', e.stack); process.exit(1); });
