'use strict';
/* Tes keamanan Owner/Admin/Profil dengan Firestore PALSU (logika backend nyata, bukan Firebase asli). */
const assert = require('assert'), crypto = require('crypto'); const fakeDb = require('./backend_test_fakedb'); const { makeHandlers } = require('./backend_functions_lib_handlers');
const CODE = 'kode-setup-rahasia-uji', HASH = crypto.createHash('sha256').update(CODE).digest('hex'), OWNER = 'imamjkm@gmail.com'; let T = 1e12;
const ctx = (uid, mail, v, at) => ({ uid, token: { email: mail, email_verified: v !== false, auth_time: Math.floor((at || T) / 1000) } });
const expect = async (p, re) => { try { await p; } catch (e) { assert(re.test(String(e.code + ' ' + e.message)), 'pesan tak cocok: ' + e.code + ' ' + e.message); return; } assert.fail('seharusnya ditolak'); };
(async () => {
  const db = fakeDb(), H = makeHandlers({ db, crypto, ownerEmail: OWNER, ownerSetupHash: HASH, now: () => T });
  for (const [u, m] of [['own', OWNER], ['bob', 'bob@x.com'], ['eve', 'eve@x.com']]) { await H.bootstrapAccount(ctx(u, m)); await H.claimPlayerId(ctx(u, m)); }
  // 23-24,27: email saja tidak cukup; pemain biasa tidak bisa jadi owner
  await expect(H.initOwner(ctx('eve', OWNER), { setupCode: 'tebakan' }), /permission-denied/);        // email owner saja (tanpa kode rahasia) tidak cukup
  await expect(H.initOwner(ctx('bob', 'bob@x.com'), { setupCode: CODE }), /permission-denied/);
  await expect(H.initOwner(ctx('own', OWNER, false), { setupCode: CODE }), /terverifikasi|precondition/);
  await expect(H.initOwner(ctx('own', OWNER), { setupCode: 'salah' }), /permission-denied/);
  await expect(H.initOwner(ctx('own', OWNER), {}), /permission-denied/);
  assert.strictEqual(db._m.get('users/own').role, 'player'); console.log('OK owner tak bisa diinisialisasi tanpa kode/verifikasi/email resmi');
  const r = await H.initOwner(ctx('own', OWNER), { setupCode: CODE }); assert(r.ok && !r.already); assert.strictEqual(db._m.get('users/own').role, 'owner'); assert.strictEqual(db._m.get('system/owner').uid, 'own');
  assert((await H.initOwner(ctx('own', OWNER), { setupCode: CODE })).already);                      // idempoten utk owner sama
  await expect(H.initOwner(ctx('eve', OWNER), { setupCode: CODE }), /already-exists/);             // satu kali: UID lain ditolak
  console.log('OK init owner sekali, UID lain ditolak setelahnya');
  // admin password
  assert.deepStrictEqual((await H.ownerStatus(ctx('own', OWNER))).adminPasswordSet, false);
  await expect(H.ownerSetAdminPassword(ctx('bob', 'bob@x.com'), { password: 'password-panjang-1' }), /permission-denied/);
  await expect(H.ownerSetAdminPassword(ctx('own', OWNER), { password: 'pendek' }), /invalid-argument/);
  await H.ownerSetAdminPassword(ctx('own', OWNER), { password: 'AdminPw-Rahasia-123' });
  const sec = JSON.stringify(db._m.get('system/ownerSecret')); assert(!sec.includes('AdminPw-Rahasia-123') && /"hash":"[0-9a-f]{128}"/.test(sec)); console.log('OK admin password di-hash (scrypt+salt), tidak plaintext');
  await expect(H.ownerSetAdminPassword(ctx('own', OWNER), { password: 'GantiBaru-12345', oldPassword: 'salah' }), /permission-denied/);
  // login admin
  await expect(H.adminCommand(ctx('own', OWNER), { cmd: 'god', args: { on: true }, token: 'x' }), /permission-denied/);   // tanpa sesi
  await expect(H.ownerAdminLogin(ctx('bob', 'bob@x.com'), { password: 'AdminPw-Rahasia-123' }), /permission-denied/);      // non-owner walau password benar
  for (let i = 1; i <= 4; i++) { const x = await H.ownerAdminLogin(ctx('own', OWNER), { password: 'salah' + i }); assert(!x.ok && x.remaining === 5 - i); }
  const x5 = await H.ownerAdminLogin(ctx('own', OWNER), { password: 'salah5' }); assert(!x5.ok);
  await expect(H.ownerAdminLogin(ctx('own', OWNER), { password: 'AdminPw-Rahasia-123' }), /resource-exhausted/); console.log('OK 5x salah => dikunci walau password benar');
  T += 301000; const lg = await H.ownerAdminLogin(ctx('own', OWNER), { password: 'AdminPw-Rahasia-123' }); assert(lg.ok && lg.token.length === 64);
  assert(!JSON.stringify(db._m.get('adminSessions/own')).includes(lg.token)); console.log('OK jeda berakhir, login berhasil, token tidak disimpan plaintext');
  // perintah
  const c1 = await H.adminCommand(ctx('own', OWNER), { cmd: 'setLevel', args: { level: 999 }, token: lg.token }); assert.strictEqual(c1.args.level, 30);
  await expect(H.adminCommand(ctx('own', OWNER), { cmd: 'rm_rf', args: {}, token: lg.token }), /invalid-argument/);
  await expect(H.adminCommand(ctx('own', OWNER), { cmd: 'god', args: {}, token: 'tokensalah' }), /permission-denied/);
  await expect(H.adminCommand(ctx('bob', 'bob@x.com'), { cmd: 'god', args: {}, token: lg.token }), /permission-denied/);
  const logs = [...db._m.keys()].filter(k => k.startsWith('adminLog/')).map(k => JSON.stringify(db._m.get(k))).join('\n'); assert(!/AdminPw|salah\d|password/i.test(logs.replace(/admin_pw_/g, ''))); assert(/cmd:setLevel/.test(logs)); console.log('OK perintah divalidasi/dinormalkan, dicatat tanpa password');
  T += 1900000; await expect(H.adminCommand(ctx('own', OWNER), { cmd: 'god', args: {}, token: lg.token }), /sesi/i); console.log('OK sesi kedaluwarsa 30 menit');
  // reset password admin
  await expect(H.ownerResetAdminPassword(ctx('own', OWNER, true, T - 3600000), { setupCode: CODE, password: 'BaruLagi-Pass-99' }), /sesi harus baru|Masuk ulang/); await expect(H.ownerResetAdminPassword(ctx('own', OWNER), { setupCode: 'x', password: 'BaruLagi-Pass-99' }), /permission-denied/);
  await H.ownerResetAdminPassword(ctx('own', OWNER), { setupCode: CODE, password: 'BaruLagi-Pass-99' }); assert((await H.ownerAdminLogin(ctx('own', OWNER), { password: 'BaruLagi-Pass-99' })).ok); console.log('OK pemulihan password admin');
  // reset progres tidak menghapus owner
  db._m.set('saves/own', { gen: 1, savedAt: 1, v: 1, data: JSON.stringify({ level: 5 }) }); await H.resetProgress(ctx('own', OWNER)); assert.strictEqual(db._m.get('users/own').role, 'owner'); assert.strictEqual(db._m.get('system/owner').uid, 'own'); console.log('OK reset progres tidak menghapus role OWNER');
  // profil publik
  await H.updateProfile(ctx('bob', 'bob@x.com'), { name: ' <b>Bob</b> ', avatar: 'wolf', privacy: { joined: true } }); await expect(H.updateProfile(ctx('bob', 'bob@x.com'), { name: 'Bob', avatar: 'hacker' }), /invalid/);
  db._m.set('saves/bob', { gen: 1, savedAt: 1, v: 1, data: JSON.stringify({ level: 22, element: 'ice', bosses: ['a'], story: { el: { blizzard: 1 } } }) }); await H.syncSummary(ctx('bob', 'bob@x.com'));
  const pb = await H.getPublicProfile(ctx('eve', 'eve@x.com'), { jkmId: db._m.get('users/bob').jkmId }); console.log('profil bob:', JSON.stringify(pb));
  assert(!/[<>]/.test(pb.name)); assert.strictEqual(pb.level, 22); assert.strictEqual(pb.joined, null); assert.strictEqual(pb.owner, false); assert(pb.achievements.indexOf('blizzard') >= 0 && pb.achievements.indexOf('first_blood') >= 0); assert.strictEqual(pb.rank, 'elite');
  const flat = JSON.stringify(pb); assert(!/bob@x\.com|"uid"|email|token|"bob"/.test(flat) , 'bocor: ' + flat); console.log('OK profil publik: field aman saja, privasi (joined) dihormati, sanitasi nama');
  const po = await H.getPublicProfile(ctx('eve', 'eve@x.com'), { jkmId: db._m.get('users/own').jkmId }); assert.strictEqual(po.owner, true); assert.strictEqual((await H.getPublicProfile(ctx('own', OWNER), { jkmId: db._m.get('users/eve').jkmId })).owner, false);
  // pemalsuan: pemain biasa menulis role/owner langsung -> ditolak Rules; di level handler role hanya berubah lewat initOwner. Simulasikan: bob 'mengaku' owner di data tapi system/owner bukan dia.
  db._m.set('users/bob', Object.assign({}, db._m.get('users/bob'), { role: 'owner' })); assert.strictEqual((await H.getPublicProfile(ctx('eve', 'eve@x.com'), { jkmId: db._m.get('users/bob').jkmId })).owner, false); await expect(H.ownerAdminLogin(ctx('bob', 'bob@x.com'), { password: 'BaruLagi-Pass-99' }), /permission-denied/);
  await expect(H.getPublicProfile(ctx('eve', 'eve@x.com'), { jkmId: 'JKM-000000' }), /not-found/); await expect(H.getPublicProfile(ctx('eve', 'eve@x.com'), { jkmId: 'abc' }), /invalid-argument/);
  console.log('OK badge Owner dari system/owner (role palsu di data tidak cukup); badge tetap setelah reset'); console.log('SEMUA TES OWNER/PROFIL LULUS');
})().catch(e => { console.error('GAGAL', e); process.exit(1); });
