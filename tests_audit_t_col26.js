const { launch } = require('./tests_audit_harness'); const assert = require('assert');
(async () => {
  const { browser, page, errors } = await launch(__dirname, { query: '?debug=1', viewport: { width: 700, height: 420 } });
  const ev = (f, a) => page.evaluate(f, a); await page.click('#menuPlay'); await page.waitForTimeout(15000); await ev(() => { JKM.Story.busy = () => false; }); await page.waitForTimeout(500);
  const info = await ev(() => { const G = JKM.Game, C = JKM.Collision26, P = JKM.Story.C.Player, pr = JKM.Config.player.radius; const c26 = G.colliders.filter(c => c.c26);
    const isl = JKM.Config.islands, near = (x, z) => isl.reduce((b, k) => Math.hypot(x - k.x, z - k.z) < Math.hypot(x - b.x, z - b.z) ? k : b).id;
    // 1) titik penting tidak boleh tertutup collider baru
    const pts = []; isl.forEach(i => { if (i.spawn) pts.push(['spawn_' + i.id, i.x + i.spawn.dx, i.z + i.spawn.dz]); else pts.push(['spawn_' + i.id, i.x, i.z]); }); (JKM.rpg.NPCs.list || []).forEach((n, i) => { if (n.pos) pts.push(['npc' + i, n.pos.x, n.pos.z]); }); pts.push(['player', P.pos.x, P.pos.z]); G.scene.traverse(o => { if (o.isMesh && o.geometry && /^(Torus|Ring)Geometry$/.test(o.geometry.type) && o.visible) { const v = new THREE.Vector3(); o.getWorldPosition(v); pts.push(['ring', v.x, v.z]); } });
    const bad = []; pts.forEach(p => c26.forEach(c => { if (Math.hypot(p[1] - c.x, p[2] - c.z) < c.r + pr + 0.3) bad.push([p[0], Math.round(c.x), Math.round(c.z), c.r]); }));
    return { n: c26.length, pts: pts.length, bad, byIsl: c26.reduce((o, c) => (o[near(c.x, c.z)] = (o[near(c.x, c.z)] || 0) + 1, o), {}), scans: C.scans }; });
  console.log('collider baru:', info.n, JSON.stringify(info.byIsl), '| titik penting dicek:', info.pts, '| bentrok:', JSON.stringify(info.bad)); assert.strictEqual(info.bad.length, 0);
  // 2) probe jalan nyata di engine: lari menuju collider
  const probe = async (idx, remove) => ev(async ([idx, remove]) => {
    const G = JKM.Game, P = JKM.Story.C.Player, I = JKM.Game.input, pr = JKM.Config.player.radius, cs = G.colliders.filter(c => c.c26), c = cs[idx % cs.length]; if (remove) G.colliders.splice(G.colliders.indexOf(c), 1);
    let ang = null; for (let k = 0; k < 16 && ang === null; k++) { const a = k / 16 * Math.PI * 2; let ok = true; for (let d = 1; d <= 7; d += 0.5) { const x = c.x + Math.cos(a) * (c.r + d), z = c.z + Math.sin(a) * (c.r + d); if (G.colliders.some(o => o !== c && Math.hypot(o.x - x, o.z - z) < o.r + pr + 0.2) || G.heightAt(x, z) < 0.2 || Math.abs(G.heightAt(x, z) - G.heightAt(c.x, c.z)) > 2.5) { ok = false; break; } } if (ok) ang = a; }
    if (ang === null) return { skip: true };
    const sx = c.x + Math.cos(ang) * (c.r + 6), sz = c.z + Math.sin(ang) * (c.r + 6); P.pos.set(sx, G.heightAt(sx, sz), sz); P.vy = 0; P.grounded = true; P.locked = false;
    G.camState.yaw = Math.atan2(-(c.x - sx), -(c.z - sz)); let minD = 1e9; const t0 = performance.now(); I.keys.KeyW = true; I.keys.ShiftLeft = true;
    await new Promise(res => { const iv = setInterval(() => { minD = Math.min(minD, Math.hypot(P.pos.x - c.x, P.pos.z - c.z)); if (performance.now() - t0 > 3200) { clearInterval(iv); res(); } }, 16); });
    I.keys.KeyW = false; I.keys.ShiftLeft = false; const moved = Math.hypot(P.pos.x - sx, P.pos.z - sz); return { minD: +minD.toFixed(2), need: +(c.r + pr).toFixed(2), moved: +moved.toFixed(1), at: [Math.round(c.x), Math.round(c.z)] }; }, [idx, remove]);
  const res = []; for (const i of [0, 7, 15, 22, 30, 38, 45, 52, 60]) { const r = await probe(i, false); res.push(r); console.log('probe', i, JSON.stringify(r)); if (!r.skip) assert(r.moved > 3, 'pemain tidak bergerak: probe tidak valid'); assert(r.minD >= r.need - 0.12, 'menembus collider!'); await ev(() => { JKM.rpg.Stats.hp = JKM.rpg.Stats.maxHp; }); }
  const ok = res.filter(r => !r.skip).length; console.log('probe dengan hasil:', ok); assert(ok >= 5);
  const ctl = await probe(3, true); console.log('KONTROL (collider dilepas):', JSON.stringify(ctl)); if (!ctl.skip) assert(ctl.minD < ctl.need - 0.5, 'kontrol: tanpa collider pemain harusnya menembus');
  const e = [...new Set(errors)].filter(x => !/accounts.google|403|TUNNEL|fonts/.test(x)); console.log('jsErrors:', e.length ? e : 'none'); await browser.close(); console.log('TES COLLISION26 LULUS');
})().catch(e => { console.error('GAGAL', e.message); process.exit(1); });
