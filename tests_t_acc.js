const { launch } = require('./tests_audit_harness'); const assert = require('assert'); let DB = '';
const Q = '?debug=1&mock=1';
async function dev(name, fn, pre) {
  const { browser, page, errors } = await launch(__dirname, { query: Q, viewport: { width: 900, height: 600 }, init: pre });
  const ev = (f, a) => page.evaluate(f, a); const W = ms => page.waitForTimeout(ms);
  await page.waitForFunction(() => window.JKM && JKM.Account && JKM.Account.state === 'loggedout' || JKM.Account && JKM.Account.state === 'noconfig', null, { timeout: 60000 });
  await ev((db) => { window.__JKM_NO_RELOAD = true; if (db) JKM.MockDB.import(db); }, DB);
  try { await fn({ page, ev, W }); } finally { DB = await ev(() => JKM.MockDB.export()).catch(() => DB); }
  const e = [...new Set(errors)].filter(x => !/accounts.google|403|TUNNEL|fonts/.test(x)); console.log(`[${name}] jsErrors:`, e.length ? e : 'none'); await browser.close(); return e;
}
const login = async (c, email, pw, up) => { await c.ev(() => JKM.Account.open()); if (up) await c.page.click('[data-a=tab][data-t=up]'); await c.page.fill('#accE', email); await c.page.fill('#accP', pw); if (up) await c.page.fill('#accP2', pw); await c.page.click(up ? '[data-a=signup]' : '[data-a=login]'); await c.W(1200); };
(async () => {
  let id1;
  await dev('A: daftar+verifikasi+ID+simpan', async c => {
    await login(c, 'Pemain1@Test.com', 'rahasia123', true); console.log('state', await c.ev(() => JKM.Account.state));
    assert.strictEqual(await c.ev(() => JKM.Account.state), 'unverified');
    await c.ev(() => JKM.MockDB.verifyEmail('pemain1@test.com')); await c.page.click('[data-a=checkv]'); await c.W(2500);
    id1 = await c.ev(() => JKM.Account.jkmId); console.log('ID', id1, 'state', await c.ev(() => JKM.Account.state)); assert(/^JKM-\d{6}$/.test(id1));
    await c.page.screenshot({ path: 'shots24/acc_profile.png' });
    await c.ev(() => JKM.Account.close()); await c.page.click('#menuPlay'); await c.W(3000);
    await c.ev(() => { const St = JKM.rpg.Stats; JKM.Story.st.flags.eldric_called = true; St.level = 12; St.exp = 77; St.saveLocal(); }); 
    assert.strictEqual(await c.ev(() => JKM.Account.push(true)), true); console.log('push ok'); 
  });
  await dev('A2: duplikat email', async c => { await login(c, 'pemain1@test.com', 'lainlagi123', true); const m = await c.ev(() => document.getElementById('accMsg').textContent); console.log('dup msg:', m); assert(/sudah terdaftar/.test(m)); });
  await dev('B: perangkat baru memuat cloud', async c => {
    await login(c, 'pemain1@test.com', 'rahasia123'); await c.W(2500);
    const r = await c.ev(() => ({ lv: JSON.parse(localStorage.getItem('jkm_elemental_profile_v1') || '{}').level, id: JKM.Account.jkmId, reloaded: JKM.Account.reloaded }));
    console.log('B', r); assert.strictEqual(r.lv, 12); assert.strictEqual(r.id, id1);
    await c.ev(() => JKM.Account.open()); await c.page.click('[data-a=logout]'); await c.W(800); await login(c, 'pemain1@test.com', 'rahasia123'); await c.W(2000);
    assert.strictEqual(await c.ev(() => JKM.Account.jkmId), id1); console.log('ID sama setelah logout/login');
    await c.ev(() => { const St = JKM.rpg.Stats; St.level = 15; St.saveLocal(); }); 
  });
  await dev('C: Reset Game Progress', async c => {
    await login(c, 'pemain1@test.com', 'rahasia123'); await c.W(2500); await c.ev(() => JKM.Account.close());
    await c.page.click('#menuPlay'); await c.W(2500); await c.ev(() => { JKM.Story.st.flags.eldric_called = true; });
    await c.ev(() => JKM.resetGame()); await c.W(2500);
    const r = await c.ev(async () => { const B = JKM.Account._B(); const u = await B.getUser(), sv = await B.getSave(); return { id: u.jkmId, gen: u.gen, role: u.role, email: u.email, saveData: sv.data, saveGen: sv.gen, perm: u.permAch, local: localStorage.getItem('jkm_elemental_profile_v1'), bk: Object.keys(JKM.MockDB.raw().backups[Object.keys(JKM.MockDB.raw().backups)[0]] || {}) }; });
    console.log('C', JSON.stringify(r)); assert.strictEqual(r.id, id1); assert.strictEqual(r.gen, 2); assert.strictEqual(r.saveData, ''); assert.strictEqual(r.role, 'player'); assert(r.bk.length === 1); assert(r.perm.indexOf('lv10') >= 0); assert.strictEqual(r.local, null);
  });
  await dev('D: perangkat lama (stale gen=1) tidak boleh menghidupkan data lama', async c => {
    await c.ev(() => { localStorage.setItem('jkm_elemental_profile_v1', JSON.stringify({ version: 3, level: 12, savedAt: 1 })); const d = JKM.MockDB.raw(); localStorage.setItem('jkm_cloud_meta_v1', JSON.stringify({ uid: Object.values(d.acc)[0].uid, gen: 1 })); });
    await login(c, 'pemain1@test.com', 'rahasia123'); await c.W(2500);
    const r = await c.ev(() => ({ local: localStorage.getItem('jkm_elemental_profile_v1'), reloaded: JKM.Account.reloaded, cloudSave: JKM.MockDB.raw().saves })); console.log('D', JSON.stringify(r).slice(0, 200)); assert.strictEqual(r.local, null);
    // stale push ditolak
    const rej = await c.ev(async () => { try { await JKM.Account._B().putSave(1, Date.now(), '{"level":30}'); return 'DITERIMA'; } catch (e) { return e.code; } }); console.log('save gen lama ->', rej); assert.strictEqual(rej, 'permission-denied');
  });
  await dev('E: akun kedua dapat ID berbeda; belum verifikasi tidak bisa simpan', async c => {
    await login(c, 'pemain2@test.com', 'passwordku88', true); const rej = await c.ev(async () => { try { await JKM.Account._B().putSave(1, 1, '{}'); return 'DITERIMA'; } catch (e) { return e.code; } }); console.log('save belum verifikasi ->', rej); assert.strictEqual(rej, 'failed-precondition');
    await c.ev(() => JKM.MockDB.verifyEmail('pemain2@test.com')); await c.page.click('[data-a=checkv]'); await c.W(2500); const id2 = await c.ev(() => JKM.Account.jkmId); console.log('ID2', id2); assert(/^JKM-\d{6}$/.test(id2) && id2 !== id1);
  });
  console.log('SEMUA TES AKUN (MOCK) LULUS');
})().catch(e => { console.error('GAGAL', e.message); process.exit(1); });
