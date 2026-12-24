const { launch } = require('./tests_audit_harness');
(async () => {
  const { browser, page, errors } = await launch(__dirname, { query: '?debug=1', viewport: { width: 900, height: 600 } });
  await page.click('#menuPlay'); await page.waitForTimeout(4000);
  const r = await page.evaluate(() => {
    const J = JKM, G = J.Game, T = THREE, cols = G.colliders, out = { nCols: cols.length, pr: J.Config.player.radius, unc: [], total: 0, inst: 0 };
    const isl = J.Config.islands, islOf = (x, z) => { let b = null, bd = 1e9; for (const i of isl) { const d = Math.hypot(x - i.x, z - i.z) - i.radius; if (d < bd) { bd = d; b = i; } } return b.id; };
    const grid = new Map(), cs = 8; for (const c of cols) { const k = Math.floor(c.x / cs) + ',' + Math.floor(c.z / cs); (grid.get(k) || grid.set(k, []).get(k)).push(c); }
    const covered = (x, z, rad) => { const gx = Math.floor(x / cs), gz = Math.floor(z / cs); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const a = grid.get((gx + i) + ',' + (gz + j)); if (a) for (const c of a) if (Math.hypot(c.x - x, c.z - z) < c.r + rad + 0.6) return true; } return false; };
    const bb = new T.Box3(), sz = new T.Vector3(), ct = new T.Vector3(), seen = [];
    G.scene.updateMatrixWorld(true);
    G.scene.traverse(o => {
      if (!o.visible || !(o.isMesh)) return; { let p = o; while (p && p !== G.scene) { const u = p.userData || {}; if (u.torso || u.core || u.head || u.eyes || u.isNpc || u.npc || u.monster || u.boss) return; p = p.parent; } } if (o.userData && (o.userData.noCol || o.userData.terrain)) return;
      const geo = o.geometry; if (!geo) return; if (!geo.boundingBox) geo.computeBoundingBox();
      const mats = [].concat(o.material || []); if (mats.some(m => m && (m.transparent && m.opacity < 0.5))) return;
      const push = (m4) => { bb.copy(geo.boundingBox).applyMatrix4(m4); bb.getSize(sz); bb.getCenter(ct); out.total++; const w = Math.max(sz.x, sz.z); if (w < 1.3 || sz.y < 1.4 || w > 60) return; if (ct.y - sz.y / 2 > 6 + G.heightAt(ct.x, ct.z)) return; if (sz.y > 0.0 && w / Math.max(sz.y, 0.01) > 6) return; if (Math.hypot(ct.x,ct.z)>1500) return; if (o.geometry.type==='TorusGeometry'||o.geometry.type==='RingGeometry'||o.geometry.type==='CircleGeometry') return; if (!covered(ct.x, ct.z, Math.min(w, 8) * 0.45)) seen.push({ x: Math.round(ct.x), z: Math.round(ct.z), w: +w.toFixed(1), h: +sz.y.toFixed(1), isl: islOf(ct.x, ct.z), n: o.name || (o.parent && o.parent.name) || '', geo: geo.type }); };
      if (o.isInstancedMesh) { const m = new T.Matrix4(); out.inst += o.count; for (let i = 0; i < Math.min(o.count, 4000); i++) { o.getMatrixAt(i, m); push(m.premultiply(o.matrixWorld)); } } else push(o.matrixWorld);
    });
    const by = {}; for (const s of seen) { const k = s.isl + '|' + s.geo + '|' + Math.round(s.x/12)*12 + ',' + Math.round(s.z/12)*12; (by[k] = by[k] || []).push(s); }
    out.unc = Object.entries(by).map(([k, a]) => ({ k, n: a.length, ex: a.slice(0, 3) })).sort((a, b) => b.n - a.n).slice(0, 40); out.uncTotal = seen.length; return out;
  });
  console.log(JSON.stringify(r, null, 0).replace(/\},\{"k"/g, '},\n{"k"')); await browser.close();
})();
