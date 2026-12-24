const { launch } = require('./tests_audit_harness');
const pts = JSON.parse(process.argv[2]);
(async () => {
  const { browser, page } = await launch(__dirname, { query: '?debug=1', viewport: { width: 900, height: 600 } });
  await page.click('#menuPlay'); await page.waitForTimeout(4000);
  const r = await page.evaluate((pts) => {
    const G = JKM.Game, T = THREE, res = [], bb = new T.Box3(), ct = new T.Vector3(), sz = new T.Vector3(); G.scene.updateMatrixWorld(true);
    const chain = o => { const a = []; while (o && o !== G.scene) { a.push((o.name || o.type) + (o.userData && Object.keys(o.userData).length ? '{' + Object.keys(o.userData).join(',') + '}' : '')); o = o.parent; } return a.join('<'); };
    for (const [px, pz, rad] of pts) {
      const found = {}, near = G.colliders.filter(c => Math.hypot(c.x - px, c.z - pz) < rad + c.r).map(c => Object.keys(c).filter(k => !'xzr'.includes(k)).join('/') + ':' + c.r.toFixed(1));
      G.scene.traverse(o => { if (!o.isMesh || !o.visible) return; const geo = o.geometry; if (!geo.boundingBox) geo.computeBoundingBox(); const m = new T.Matrix4(); const test = (mm) => { bb.copy(geo.boundingBox).applyMatrix4(mm); bb.getCenter(ct); bb.getSize(sz); if (Math.hypot(ct.x - px, ct.z - pz) < rad) { const k = chain(o) + '|' + geo.type + '|' + (o.material.color ? o.material.color.getHexString() : ''); found[k] = (found[k] || 0) + 1; } }; if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); test(m.clone().premultiply(o.matrixWorld)); } } else test(o.matrixWorld); });
      res.push({ at: [px, pz], colliders: near.slice(0, 6), meshes: Object.entries(found).slice(0, 8) });
    } return res; }, pts);
  console.log(JSON.stringify(r, null, 1)); await browser.close();
})();
