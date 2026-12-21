/* tracker20.js - V2.0.0: Quest Tracker baru. Sadar-pulau, jalur A* (hindari laut/lereng curam/penghalang), panah mengikuti jalur,
   beacon 3D di tujuan, bar progres. Disembunyikan otomatis saat misi selesai. Membungkus S.uiTick (tidak mengganti data misi). */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE; if (!J || !T) return;
  const S0 = function () { return J.Story; }, G = function () { return J.Game; };
  const hyp = Math.hypot;
  const NAMES = { home: 'Pulau Utama', forest: 'Pulau Hutan', reef: 'Pulau Karang', snow: 'Pulau Salju', volcano: 'Pulau Vulkanik', sky: 'Pulau Langit' };
  const ISL = [['home', 0, 0, 250], ['forest', -420, 0, 165], ['reef', 0, 420, 165], ['snow', 0, -420, 165], ['volcano', 420, 0, 165], ['sky', 420, -420, 140]];
  function isl(x, z) { for (let i = 0; i < ISL.length; i++) { const q = ISL[i]; if (hyp(x - q[1], z - q[2]) < q[3] + 45) return q[0]; } return null; }
  const TK = J.Tracker20 = { path: null, key: '', t: 0, last: null, info: {}, find: findPath, islandOf: isl };

  /* ---------- A* 8 m grid ---------- */
  const CS = 6;
  function blockedAt(x, z) {
    const g = G(), h = g.heightAt(x, z); if (h < 0.15) return true;
    const e = 3, s = Math.max(Math.abs(g.heightAt(x + e, z) - h), Math.abs(g.heightAt(x, z + e) - h)) / e; if (s > 0.95) return true;
    const cs = g.colliders; for (let i = 0; i < cs.length; i++) { const c = cs[i]; if (c.r > 0.9) { const dx = x - c.x, dz = z - c.z, m = c.r + 1.2; if (dx * dx + dz * dz < m * m) return true; } }
    if (J.Water20 && J.Water20.inWater && J.Water20.inWater(x, z)) return false; /* sungai boleh diseberangi (berenang) */
    return false;
  }
  function findPath(ax, az, bx, bz) {
    const minx = Math.min(ax, bx) - 70, maxx = Math.max(ax, bx) + 70, minz = Math.min(az, bz) - 70, maxz = Math.max(az, bz) + 70;
    const W = Math.ceil((maxx - minx) / CS), Hh = Math.ceil((maxz - minz) / CS); if (W * Hh > 22000) return null;
    const idx = function (i, j) { return j * W + i; }, cell = function (x, z) { return [Math.min(W - 1, Math.max(0, Math.floor((x - minx) / CS))), Math.min(Hh - 1, Math.max(0, Math.floor((z - minz) / CS)))]; };
    const wx = function (i) { return minx + (i + 0.5) * CS; }, wz = function (j) { return minz + (j + 0.5) * CS; };
    const s = cell(ax, az), e = cell(bx, bz), gS = new Float32Array(W * Hh).fill(1e9), from = new Int32Array(W * Hh).fill(-1), blk = new Int8Array(W * Hh);
    const isB = function (i, j) { const k = idx(i, j); if (!blk[k]) blk[k] = blockedAt(wx(i), wz(j)) ? 2 : 1; return blk[k] === 2; };
    const open = [[0, s[0], s[1]]]; gS[idx(s[0], s[1])] = 0; let it = 0, found = false;
    while (open.length && it++ < 9000) {
      let bi = 0; for (let q = 1; q < open.length; q++) if (open[q][0] < open[bi][0]) bi = q; const cur = open.splice(bi, 1)[0], ci = cur[1], cj = cur[2];
      if (ci === e[0] && cj === e[1]) { found = true; break; }
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ni = ci + di, nj = cj + dj; if (ni < 0 || nj < 0 || ni >= W || nj >= Hh) continue;
        if ((ni !== e[0] || nj !== e[1]) && isB(ni, nj)) continue; if (di && dj && (isB(ci + di, cj) || isB(ci, cj + dj))) continue;
        const ng = gS[idx(ci, cj)] + (di && dj ? 1.414 : 1); if (ng < gS[idx(ni, nj)]) { gS[idx(ni, nj)] = ng; from[idx(ni, nj)] = idx(ci, cj); open.push([ng + hyp(ni - e[0], nj - e[1]), ni, nj]); }
      }
    }
    if (!found) return null;
    const pts = []; let k = idx(e[0], e[1]); while (k >= 0) { pts.push([wx(k % W), wz(Math.floor(k / W))]); k = from[k]; } pts.reverse(); pts[pts.length - 1] = [bx, bz]; return pts;
  }

  /* ---------- UI ---------- */
  let bar = null, hint = null, beacon = null;
  function ensureUI() {
    const qp = document.getElementById('questPanel'); if (!qp || bar) return;
    bar = document.createElement('div'); bar.id = 'qt20bar'; bar.innerHTML = '<i></i>'; hint = document.createElement('div'); hint.id = 'qt20hint';
    qp.appendChild(bar); qp.appendChild(hint);
    const st = document.createElement('style'); st.textContent = '#qt20bar{height:5px;border-radius:4px;background:rgba(255,255,255,.12);margin-top:6px;overflow:hidden}#qt20bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#c88a2a,#ffe08a);transition:width .4s}#qt20hint{font-size:11px;color:#bcd4e8;margin-top:3px;display:none}#qt20hint.on{display:block}#questPanel{background:linear-gradient(160deg,rgba(24,18,40,.82),rgba(14,30,48,.82))!important;border:1px solid rgba(255,224,138,.35)!important;box-shadow:0 0 14px rgba(120,80,200,.25)}#storyDir i{transition:transform .15s}'; document.head.appendChild(st);
  }
  function ensureBeacon() {
    if (beacon) return beacon; const g = new T.CylinderGeometry(0.7, 0.7, 40, 10, 1, true), m = new T.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false });
    beacon = new T.Mesh(g, m); beacon.name = 'QuestBeacon20'; beacon.userData.noCull = true; beacon.visible = false; beacon.frustumCulled = false; G().scene.add(beacon); return beacon;
  }
  function update(dt) {
    const S = S0(); if (!S || !S.ready || !G().scene) return; ensureUI(); TK.t += dt;
    const tr = S.tracker && S.tracker(); const P = J.Player && J.Player.pos;
    if (!tr || !tr.target || !P || (S.busy && S.busy())) { if (beacon) beacon.visible = false; if (hint) hint.classList.remove('on'); TK.info = {}; TK.path = null; return; }
    const t = tr.target; const qd = S.st.q[S.st.track], d = S.qdef[S.st.track], o = d && d.obj[qd.i];
    if (bar) { const tot = d.obj.length; bar.firstChild.style.width = Math.min(100, ((qd.i + ((qd.p[qd.i] || 0) / ((o && o.n) || 1))) / tot) * 100).toFixed(0) + '%'; }
    const sameRealm = S.realmOf(P) === (t.realm || null);
    const pi = isl(P.x, P.z), ti = isl(t.x, t.z); const sameIsl = sameRealm && !t.realm && pi === ti;
    let msg = '', next = [t.x, t.z], straight = hyp(t.x - P.x, t.z - P.z);
    TK.info = { island: ti, here: pi, sameIsl: sameIsl, dist: Math.round(straight), type: o && o.k };
    if (!sameRealm) msg = 'Tujuan di ' + (t.realm ? S.realmName(t.realm) : 'dimensi lain') + ' — masuk lewat portal/gerbang.';
    else if (pi !== ti) msg = 'Tujuan di ' + (NAMES[ti] || 'laut lepas') + (pi ? ' — buka PETA lalu pindah pulau.' : ' — menyeberanglah.');
    else {
      TK.t2 = (TK.t2 || 0) - dt; const key = (S.st.track + ':' + qd.i);
      if (TK.t2 <= 0 || key !== TK.key) { TK.t2 = 1.5; TK.key = key; TK.path = findPath(P.x, P.z, t.x, t.z); }
      if (TK.path) { let k = 0; for (let i = TK.path.length - 1; i >= 0; i--) { if (hyp(TK.path[i][0] - P.x, TK.path[i][1] - P.z) > 9) { k = i; break; } } /* titik terjauh yang bukan di bawah kaki, tetapi ambil yang dekat jalur: */
        let best = 0; for (let i = 0; i < TK.path.length; i++) { if (hyp(TK.path[i][0] - P.x, TK.path[i][1] - P.z) < 12 + i * 0) best = i; } const nx = TK.path[Math.min(TK.path.length - 1, best + 2)]; next = nx;
        let len = 0; for (let i = 1; i < TK.path.length; i++) len += hyp(TK.path[i][0] - TK.path[i - 1][0], TK.path[i][1] - TK.path[i - 1][1]);
        if (len > straight * 1.25 && straight > 25) msg = 'Ada penghalang — ikuti panah, jalur memutar (±' + Math.round(len) + ' m).';
      }
    }
    TK.next = next;
    if (hint) { hint.textContent = msg; hint.classList.toggle('on', !!msg); }
    const el = document.getElementById('storyDir');
    if (el && sameIsl) { const cs = G().camState, yaw = cs ? cs.yaw : 0, fx = -Math.sin(yaw), fz = -Math.cos(yaw), dx = next[0] - P.x, dz = next[1] - P.z; const ang = Math.atan2(dx * (-fz) + dz * fx, dx * fx + dz * fz); el.firstChild.style.transform = 'rotate(' + ang.toFixed(2) + 'rad)'; }
    else if (el && !sameIsl) el.style.display = 'none';
    const b = ensureBeacon(); if (sameIsl && straight > 6) { b.visible = true; const y = G().heightAt(t.x, t.z); b.position.set(t.x, y + 20, t.z); const boss = o && (o.k === 'bosskill'), npc = o && o.k === 'talk'; b.material.color.setHex(boss ? 0xff5a4a : npc ? 0x7fd0ff : 0xffd36a); b.material.opacity = 0.18 + 0.06 * Math.sin(TK.t * 3); } else b.visible = false;
  }
  if (G() && G().register) G().register({ name: 'tracker20', update: update });
})();
