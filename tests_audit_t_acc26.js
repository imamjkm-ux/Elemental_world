const { launch } = require('./tests_audit_harness'); const assert = require('assert'); const createServer = require('./tests_server_sim');
const server = createServer({}); const Q = '?debug=1&mock=1'; const CODE = 'KODE-SETUP-UJI';
const sv = (n, uid, a) => server.call(n, uid, a);
async function dev(name, fn) {
  const { browser, page, errors } = await launch(__dirname, { query: Q, viewport: { width: 900, height: 640 }, pre: p => p.exposeFunction('__srv', (n, u, a) => server.call(n, u, a)) });
  const ev = (f, a) => page.evaluate(f, a), W = ms => page.waitForTimeout(ms);
  await page.waitForFunction(() => JKM.Account && (JKM.Account.state === 'loggedout' || JKM.Account.state === 'noconfig'), null, { timeout: 60000 });
  await ev(() => { window.__JKM_NO_RELOAD = true; });
  try { await fn({ page, ev, W }); } finally { /* tutup */ }
  const e = [...new Set(errors)].filter(x => !/accounts.google|403|TUNNEL|fonts/.test(x)); console.log(`[${name}] jsErrors:`, e.length ? e : 'none'); await browser.close(); assert.strictEqual(e.length, 0); }
const login = async (c, email, pw, up) => { await c.ev(() => JKM.Account.open()); if (up) await c.page.click('[data-a=tab][data-t=up]'); await c.page.fill('#accE', email); await c.page.fill('#accP', pw); if (up) await c.page.fill('#accP2', pw); await c.page.click(up ? '[data-a=signup]' : '[data-a=login]'); await c.W(1200); };
const verify = async (c, email) => { await sv('_verify', '', [email]); await c.page.click('[data-a=checkv]'); await c.W(2500); };
let ownerId, pId;
(async () => {
  await dev('Owner: init + admin password + login + perintah', async c => {
    await login(c, 'imamjkm@gmail.com', 'rahasiaOwner1', true); await verify(c, 'imamjkm@gmail.com'); ownerId = await c.ev(() => JKM.Account.jkmId); console.log('Owner ID', ownerId);
    await c.W(800); assert(await c.page.$('#accAdm'), 'tombol inisialisasi harus muncul'); const t0 = await c.ev(() => document.getElementById('accAdm').textContent); console.log('tombol:', t0); assert(/Inisialisasi/.test(t0));
    await c.page.click('#accAdm'); await c.W(800);
    await c.page.fill('#adCode', 'SALAH-KODE'); await c.page.click('[data-a=init]'); await c.W(800); const m1 = await c.ev(() => document.getElementById('adMsg').textContent); console.log('kode salah ->', m1); assert(/ditolak|salah|Akses/i.test(m1));
    await c.page.fill('#adCode', CODE); await c.page.click('[data-a=init]'); await c.W(1000); assert(await c.page.$('#adP1'), 'harus minta buat Admin Password');
    await c.page.fill('#adP1', 'pendek'); await c.page.fill('#adP2', 'pendek'); await c.page.click('[data-a=setpw]'); await c.W(500); console.log('pw pendek ->', await c.ev(() => document.getElementById('adMsg').textContent));
    await c.page.fill('#adP1', 'PasswordAdminku-2026'); await c.page.fill('#adP2', 'PasswordAdminku-2026'); await c.page.click('[data-a=setpw]'); await c.W(1000); assert(await c.page.$('#adPw'));
    await c.page.fill('#adPw', 'salah-salah-salah'); await c.page.click('[data-a=login]'); await c.W(800); console.log('login salah ->', await c.ev(() => document.getElementById('adMsg').textContent)); assert(await c.page.$('#adPw'));
    await c.page.fill('#adPw', 'PasswordAdminku-2026'); await c.page.click('[data-a=login]'); await c.W(1000); assert(await c.page.$('#adLeft'), 'panel admin harus terbuka');
    await c.page.screenshot({ path: 'shots26/admin_player.png' });
    // masuk game lalu jalankan perintah lewat UI/D.run (backend dulu)
    await c.ev(() => JKM.Admin.close()); await c.page.click('#menuPlay'); await c.W(3000); await c.ev(() => JKM.Admin.open()); await c.W(1000);
    await c.page.fill('#adLv', '17'); await c.page.click('[data-a=lv]'); await c.W(600); await c.page.fill('#adGd', '4321'); await c.page.click('[data-a=gold]'); await c.W(600);
    let r = await c.ev(() => ({ lv: JKM.rpg.Stats.level, gold: JKM.rpg.Inventory.items.gold })); console.log('setelah admin:', r); assert.strictEqual(r.lv, 17); assert.strictEqual(r.gold, 4321);
    await c.page.click('[data-a=tg][data-c=god]'); await c.W(600); await c.ev(() => { JKM.rpg.Stats.hp = 1; }); await c.W(500); assert(await c.ev(() => JKM.rpg.Stats.hp) > 1, 'god harus memulihkan HP');
    await c.page.click('[data-a=tg][data-c=god]'); await c.W(300);
    await c.page.click('[data-a=tg][data-c=noclip]'); await c.W(500); assert(await c.ev(() => JKM.Admin.state.noclip)); await c.page.click('[data-a=tg][data-c=noclip]'); await c.W(300); assert(!(await c.ev(() => JKM.Admin.state.noclip)));
    await c.page.fill('#adSp', '2'); await c.page.click('[data-a=speed]'); await c.W(500); console.log('runSpeed', await c.ev(() => JKM.Config.player.runSpeed)); await c.page.fill('#adSp', '1'); await c.page.click('[data-a=speed]'); await c.W(300);
    await c.page.click('[data-a=tab][data-t=world]'); await c.page.fill('#adX', '30'); await c.page.fill('#adZ', '30'); await c.page.click('[data-a=tp]'); await c.W(2500); console.log('pos', await c.ev(() => [JKM.Story.C.Player.pos.x | 0, JKM.Story.C.Player.pos.z | 0]));
    await c.page.screenshot({ path: 'shots26/admin_world.png' });
    // perintah tanpa token / token palsu ditolak oleh backend
    const bad = await c.ev(async () => { try { await JKM.Account._B().call('adminCommand', { cmd: 'setGold', args: { gold: 1 }, token: 'palsu' }); return 'DITERIMA'; } catch (e) { return e.code; } }); console.log('token palsu ->', bad); assert.strictEqual(bad, 'permission-denied');
    const unk = await c.ev(async () => { try { await JKM.Account._B().call('adminCommand', { cmd: 'hapusSemua', token: JKM.Admin.session.token }); return 'DITERIMA'; } catch (e) { return e.code; } }); assert.strictEqual(unk, 'invalid-argument');
    // tidak ada rahasia di storage / DOM
    const leak = await c.ev(() => { const all = JSON.stringify(Object.assign({}, localStorage)) + JSON.stringify(Object.assign({}, sessionStorage)); return /PasswordAdminku|KODE-SETUP|token/i.test(all) || /PasswordAdminku|KODE-SETUP/.test(document.documentElement.outerHTML.replace(/<input[^>]*>/g, '')); }); assert(!leak, 'rahasia bocor di storage'); console.log('tidak ada password/kode/token di localStorage/sessionStorage');
    await c.page.click('.ad-card [data-a=logout]'); await c.W(800); assert(await c.page.$('#adPw'));
    const afterLogout = await c.ev(async () => { try { await JKM.Account._B().call('adminCommand', { cmd: 'fillMana', args: {}, token: 'x' }); return 'OK'; } catch (e) { return e.code; } }); assert.strictEqual(afterLogout, 'permission-denied');
    // log admin: tanpa password
    const log = await sv('_db', '', []); const txt = log.v; assert(!/PasswordAdminku|KODE-SETUP|salah-salah/.test(txt), 'log/db memuat password'); console.log('admin log entries:', (txt.match(/adminLog\//g) || []).length);
    // profil sendiri: edit
    await c.ev(() => { JKM.Admin.close(); JKM.Profile.open(JKM.Account.jkmId); }); await c.W(1200); await c.page.screenshot({ path: 'shots26/profile_owner.png' });
    assert(await c.ev(() => !!document.querySelector('.pf-owner')), 'badge Owner harus tampil');
    await c.page.click('[data-a=edit]'); await c.page.fill('#pfName', '<b>Imam</b> "Raja"'); await c.page.click('[data-a=av][data-v=dragon]'); await c.page.click('#pfH_joined'); await c.page.click('[data-a=save]'); await c.W(1200);
    const nm = await c.ev(() => document.querySelector('.pf-name').textContent); console.log('nama tersimpan:', nm); assert(!/[<>"]/.test(nm)); assert(await c.ev(() => /Tanggal bergabung disembunyikan/.test(document.body.innerText)));
    await c.page.screenshot({ path: 'shots26/profile_owner2.png' });
  });
  await dev('Pemain biasa: tak ada admin, lihat profil Owner, tak bisa jadi Owner', async c => {
    await login(c, 'pemain@test.com', 'passwordku88', true); await verify(c, 'pemain@test.com'); pId = await c.ev(() => JKM.Account.jkmId); await c.W(800);
    assert(!(await c.page.$('#accAdm')), 'pemain biasa tidak boleh punya tombol admin');
    const r = await c.ev(async () => { const B = JKM.Account._B(), o = {}; for (const [k, a] of [['init', ['initOwner', { setupCode: 'KODE-SETUP-UJI' }]], ['login', ['ownerAdminLogin', { password: 'apapun12345' }]], ['cmd', ['adminCommand', { cmd: 'setGold', args: { gold: 9 }, token: 'x' }]], ['setpw', ['ownerSetAdminPassword', { password: 'PasswordBaru-12345' }]]]) { try { await B.call(a[0], a[1]); o[k] = 'DITERIMA'; } catch (e) { o[k] = e.code; } } return o; }); console.log('pemain biasa:', r); Object.values(r).forEach(v => assert(v === 'permission-denied' || v === 'failed-precondition', v));
    await c.ev(() => { JKM.Account.close(); JKM.Profile.open(); }); await c.page.fill('#pfQ', ownerId); await c.page.click('[data-a=look]'); await c.W(1200);
    assert(await c.ev(() => !!document.querySelector('.pf-owner')), 'badge owner terlihat di profil orang lain'); const txt = await c.ev(() => document.querySelector('.pf-card').innerText); console.log('profil owner dilihat orang lain:', txt.replace(/\n+/g, ' | ').slice(0, 260)); assert(!/@|uid_|imamjkm/i.test(txt)); assert(/Tanggal bergabung disembunyikan/.test(txt));
    await c.page.screenshot({ path: 'shots26/profile_other_view_owner.png' });
    await c.page.fill('#pfQ', 'JKM-000000'); await c.page.click('[data-a=look]'); await c.W(800); assert(/tidak ditemukan/.test(await c.ev(() => document.getElementById('pfMsg').textContent)));
    await c.page.fill('#pfQ', 'bukan-id'); await c.page.click('[data-a=look]'); await c.W(800); console.log('id salah ->', await c.ev(() => document.getElementById('pfMsg').textContent));
    await c.page.click('[data-a=mine]'); await c.W(1200); assert(!(await c.ev(() => !!document.querySelector('.pf-owner'))), 'pemain biasa tidak boleh punya badge'); assert(await c.ev(() => document.querySelectorAll('.pf-a.lock').length) === 10, 'semua achievement terkunci');
    // privasi: sembunyikan level+ach
    await c.page.click('[data-a=edit]'); await c.page.click('#pfH_level'); await c.page.click('#pfH_ach'); await c.page.click('[data-a=save]'); await c.W(1200); await c.page.screenshot({ path: 'shots26/profile_player_private.png' });
    const p = await sv('fn', 'x', ['getPublicProfile', { jkmId: pId }]); assert.strictEqual(p.ok, false);   // tanpa login ditolak
  });
  await dev('Pemain dgn progres: achievement showcase', async c => {
    await login(c, 'pemain@test.com', 'passwordku88'); await c.W(2500); await c.ev(() => JKM.Account.close()); await c.page.click('#menuPlay'); await c.W(2500);
    await c.ev(() => { const St = JKM.rpg.Stats; St.level = 22; St.saveLocal(); }); assert.strictEqual(await c.ev(() => JKM.Account.push(true)), true); await c.W(800);
    await c.ev(() => JKM.Account._B().call('updateProfile', { name: 'Petualang Uji', avatar: 'wolf', privacy: {} })); await c.ev(() => JKM.Profile.open()); await c.page.click('[data-a=mine]'); await c.W(1200);
    const earned = await c.ev(() => [...document.querySelectorAll('.pf-a:not(.lock) b')].map(e => e.textContent)); console.log('achievement diperoleh (Lv22):', earned); assert(earned.includes('Prajurit Elemen') && earned.includes('Pejuang Elit') && !earned.includes('Legendary Warrior')); assert(await c.ev(() => /Elite/.test(document.querySelector('.pf-card').innerText)));
    await c.page.screenshot({ path: 'shots26/profile_showcase.png' });
  });
  await dev('Owner: reset progres tidak menghapus badge', async c => {
    await login(c, 'imamjkm@gmail.com', 'rahasiaOwner1'); await c.W(2500); await c.ev(() => JKM.Account.close());
    await c.ev(() => JKM.Account._B().call('resetProgress')); await c.W(500);
    const pr = await c.ev(async (id) => (await JKM.Account._B().call('getPublicProfile', { jkmId: id })), ownerId); console.log('profil owner setelah reset:', JSON.stringify(pr)); assert.strictEqual(pr.owner, true); assert.strictEqual(pr.jkmId, ownerId); assert(!('email' in pr) && !('uid' in pr));
    const st = await c.ev(() => JKM.Account._B().call('ownerStatus')); assert.strictEqual(st.isOwner, true); assert.strictEqual(st.adminPasswordSet, true);
  });
  await sv('_advance', '', [0]);
  console.log('SEMUA TES V2.5.0 (SIMULASI) LULUS');
})().catch(e => { console.error('GAGAL', e.message, e.stack.split('\n')[1]); process.exit(1); });
