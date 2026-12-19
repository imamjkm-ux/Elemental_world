/* folk17.js - V1.7.0: (a) warga Ice Kingdom = GOLEM ES sungguhan (besar, bongkahan es, inti bercahaya) + Raja Golem raksasa bermahkota es;
   (b) penduduk Primitive Village menjadi MUSUH (orang asing = diserang): mengejar, menyerang, saling membantu, tanpa dialog. */
(function () {
  'use strict';
  const J = window.JKM, T = window.THREE, S = J.Story, W2 = J.World2, R = J.rpg;
  if (!S || !W2 || !R || !W2.Folk || !J.Living) { console.warn('folk17: prasyarat belum siap'); return; }
  const H = S.H, hyp = Math.hypot, TAU = Math.PI * 2, G = J.Game;
  const VF = function () { return J.VFX; }, C = function () { return S.C; };
  const gy = function (x, z) { return G.heightAt(x, z); };
  const F = W2.Folk;

  /* ================= 1. ICE GOLEM ================= */
  const hashS = function (s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
  function pr(id) { let s = Math.floor(hashS(id) * 4294967296) >>> 0 || 1; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function icoM(geo, sx, sy, sz, x, y, z, mat, par, rx, ry, rz) { const m = new T.Mesh(geo, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); if (rx !== undefined) m.rotation.set(rx, ry || 0, rz || 0); par.add(m); return m; }
  const GEO = { ico: new T.IcosahedronGeometry(1, 0), oct: new T.OctahedronGeometry(1, 0), cone: new T.ConeGeometry(1, 1, 5), box: new T.BoxGeometry(1, 1, 1) };
  function golemModel(id, o) {
    const r = pr(id), TX = W2.TX, king = !!o.king, tints = king ? [0xb8e4ff, 0x8ac8f4, 0xdff6ff] : [[0xaee4f4, 0x86c8e4, 0xcff4ff], [0x9fd8ee, 0x72b6dc, 0xbfeaff], [0xc4ecf6, 0x98d4ea, 0xe4faff]][Math.floor(r() * 3)];
    const M = function (c, e, op) { return new T.MeshLambertMaterial({ map: TX.ice, color: c, emissive: e, flatShading: true, transparent: !!op, opacity: op || 1 }); };
    const A = M(tints[0], 0x0c3a54), B = M(tints[1], 0x08304a), Cm = M(tints[2], 0x1a5a7a), D = M(0x5a8ab0, 0x082038), GOLD = new T.MeshLambertMaterial({ color: 0xffd860, emissive: 0x6a4a08, flatShading: true });
    const glowM = function (c, op) { return new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false }); };
    const wd = 0.9 + r() * 0.3, ht = 0.92 + r() * 0.2, sh = 0.85 + r() * 0.45;     // variasi bentuk tubuh per golem
    const root = new T.Group(), body = new T.Group(), head = new T.Group(); root.add(body); body.position.y = 1.55;
    const legs = [-1, 1].map(function (s) { const hip = new T.Group(); hip.position.set(s * 0.5 * wd, 1.55, 0); root.add(hip);
      icoM(GEO.ico, 0.5 * wd, 0.62, 0.5 * wd, 0, -0.5, 0, A, hip, r(), r(), r()); icoM(GEO.ico, 0.56 * wd, 0.55, 0.6 * wd, 0, -1.1, 0.05, B, hip, r(), r(), r()); icoM(GEO.box, 0.7 * wd, 0.3, 0.95 * wd, 0, -1.48, 0.15, D, hip); icoM(GEO.cone, 0.12, 0.4, 0.12, s * 0.25, -1.45, 0.62, Cm, hip, Math.PI / 2, 0, 0); return hip; });
    // torso: bongkahan es besar bertumpuk
    icoM(GEO.ico, 0.95 * wd, 0.8 * ht, 0.75 * wd, 0, 0.55, 0, A, body, r(), r(), r()); icoM(GEO.ico, 1.12 * wd * sh * 0.9, 0.78 * ht, 0.82, 0, 1.25, 0, B, body, r() * 0.4, r(), r() * 0.4);
    icoM(GEO.oct, 0.55, 0.62, 0.3, 0, 1.2, 0.62, Cm, body);                                      // pelat dada kristal
    const core = icoM(GEO.ico, 0.26, 0.26, 0.26, 0, 1.2, 0.8, new T.MeshBasicMaterial({ color: king ? 0xffffff : 0xcff8ff }), body), coreH = icoM(GEO.ico, 0.62, 0.62, 0.62, 0, 1.2, 0.8, glowM(king ? 0x8ad8ff : 0x6ad0ff, 0.38), body);
    // bahu besar + duri
    [-1, 1].forEach(function (s) { icoM(GEO.ico, 0.62 * sh, 0.55 * sh, 0.6 * sh, s * (1.2 * wd + 0.2), 1.75, 0, Cm, body, r(), r(), r()); for (let i = 0; i < 2 + (r() * 2 | 0); i++) icoM(GEO.cone, 0.14, 0.7 + r() * 0.6, 0.14, s * (1.15 * wd + 0.25 + i * 0.16), 2.2 + i * 0.18, (i - 0.5) * 0.2, A, body, 0, 0, -s * (0.2 + i * 0.2)); });
    // kepala golem: ico bersegi + mata bercahaya + alis + tanduk es
    head.position.set(0, 2.45, 0.08); body.add(head); icoM(GEO.ico, 0.52, 0.5, 0.5, 0, 0, 0, A, head, 0.2, r() * 0.5, 0); icoM(GEO.box, 0.62, 0.12, 0.2, 0, 0.14, 0.36, D, head);
    icoM(GEO.box, 0.16, 0.08, 0.06, -0.2, 0.04, 0.47, glowM(king ? 0xffffff : 0x9af4ff, 1), head); icoM(GEO.box, 0.16, 0.08, 0.06, 0.2, 0.04, 0.47, glowM(king ? 0xffffff : 0x9af4ff, 1), head);
    icoM(GEO.cone, 0.09, 0.5, 0.09, 0, -0.45, 0.28, Cm, head, Math.PI, 0, 0);                    // dagu es (stalaktit)
    if (!king) [-1, 1].forEach(function (s) { icoM(GEO.cone, 0.1, 0.5 + r() * 0.3, 0.1, s * 0.34, 0.5, 0, Cm, head, 0, 0, -s * 0.45); });
    // lengan: bongkahan bertingkat + kepalan besar
    const arms = [-1, 1].map(function (s) { const sho = new T.Group(); sho.position.set(s * (1.2 * wd + 0.15), 1.7, 0); body.add(sho);
      icoM(GEO.ico, 0.42, 0.72, 0.42, 0, -0.65, 0, A, sho, r(), r(), r()); const elb = new T.Group(); elb.position.y = -1.3; sho.add(elb);
      icoM(GEO.ico, 0.52, 0.6, 0.52, 0, -0.5, 0.1, B, elb, r(), r(), r()); icoM(GEO.ico, 0.62, 0.55, 0.62, 0, -1.2, 0.15, Cm, elb, r(), r(), r()); for (let i = 0; i < 3; i++) icoM(GEO.cone, 0.1, 0.4, 0.1, (i - 1) * 0.28, -1.65, 0.3, A, elb, Math.PI, 0, 0); return { sho: sho, elb: elb }; });
    // paku es di punggung
    for (let i = 0; i < 5 + (king ? 4 : 0); i++) { const a = -0.9 + i * (1.8 / (4 + (king ? 4 : 0))); icoM(GEO.cone, 0.2, 0.9 + r() * 0.9 + (king ? 0.6 : 0), 0.2, Math.sin(a) * 0.9, 1.6 + Math.cos(a) * 0.5, -0.65, i % 2 ? Cm : A, body, -0.7, 0, -a * 0.5); }
    // ---- perlengkapan berdasar peran ----
    const gear = o.gear, handR = arms[1].elb, handL = arms[0].elb;
    if (gear === 'spear' || gear === 'guard') { const sp = new T.Group(); icoM(GEO.box, 0.09, 3.6, 0.09, 0, 0, 0, new T.MeshLambertMaterial({ color: 0x5a4a3a }), sp); icoM(GEO.cone, 0.22, 0.9, 0.22, 0, 2.1, 0, Cm, sp); sp.position.set(0, -1.5, 0.45); sp.rotation.x = Math.PI / 2 - 0.1; handR.add(sp); icoM(GEO.box, 0.14, 1.5, 1.1, 0, -1.0, 0.1, D, handL).position.x = -0.35; }
    if (gear === 'hammer') { const hm = new T.Group(); icoM(GEO.box, 0.1, 1.8, 0.1, 0, 0, 0, new T.MeshLambertMaterial({ color: 0x5a4a3a }), hm); icoM(GEO.ico, 0.5, 0.4, 0.4, 0, 1.0, 0, D, hm); hm.position.set(0, -1.5, 0.4); hm.rotation.x = Math.PI / 2; handR.add(hm); }
    if (gear === 'staff') { const st = new T.Group(); icoM(GEO.box, 0.08, 3.4, 0.08, 0, 0, 0, new T.MeshLambertMaterial({ color: 0x7a5a3a }), st); icoM(GEO.oct, 0.3, 0.45, 0.3, 0, 1.9, 0, glowM(0x9ff0ff, 0.9), st); st.position.set(0, -1.2, 0.3); handR.add(st); }
    const out = { group: root, root: root, body: body, head: head, armL: arms[0].sho, armR: arms[1].sho, elbL: arms[0].elb, elbR: arms[1].elb, legL: legs[0], legR: legs[1], kneeL: new T.Group(), kneeR: new T.Group(), core: core, coreH: coreH, isGolem: true };
    if (king) {
      // mahkota es 9 menara + pita emas, pauldron emas, jubah es, aura kerajaan
      const cr = new T.Group(); cr.position.set(0, 0.46, 0); head.add(cr); icoM(GEO.box, 0.62, 0.16, 0.62, 0, 0, 0, GOLD, cr);
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, h = 0.7 + (i % 2) * 0.5 + (i === 0 ? 0.5 : 0); icoM(GEO.cone, 0.1, h, 0.1, Math.sin(a) * 0.36, h / 2 + 0.06, Math.cos(a) * 0.36, Cm, cr); }
      icoM(GEO.oct, 0.14, 0.2, 0.14, 0, 0.3, 0.4, glowM(0xffd860, 1), cr);
      [-1, 1].forEach(function (s) { icoM(GEO.ico, 0.5, 0.18, 0.5, s * (1.2 * wd + 0.2), 2.05, 0, GOLD, body); });
      const cape = new T.Group(); cape.position.set(0, 2.0, -0.7); body.add(cape); icoM(GEO.box, 2.2, 2.8, 0.1, 0, -1.2, 0, new T.MeshLambertMaterial({ color: 0x24509a, emissive: 0x0a1a48, flatShading: true }), cape); icoM(GEO.box, 2.2, 0.16, 0.13, 0, -2.6, 0, GOLD, cape);
      out.aura = icoM(GEO.ico, 2.8, 3.4, 2.8, 0, 1.6, 0, glowM(0x6ac8ff, 0.12), body); out.ring = new T.Mesh(new T.TorusGeometry(2.6, 0.06, 6, 40), glowM(0xbfe8ff, 0.55)); out.ring.rotation.x = Math.PI / 2; out.ring.position.y = 0.1; root.add(out.ring);
      out.shards = []; for (let i = 0; i < 7; i++) { const s = icoM(GEO.oct, 0.16, 0.42, 0.16, 0, 0, 0, glowM(0xcff4ff, 0.85), root); out.shards.push(s); }
    }
    return out;
  }
  const ROLE = { ice_king: { king: 1 }, ice_elder: { gear: 'staff', k: 1.15 }, ice_gate1: { gear: 'guard', k: 1.2 }, ice_gate2: { gear: 'guard', k: 1.2 }, ice_pal0: { gear: 'guard', k: 1.28 }, ice_pal1: { gear: 'guard', k: 1.28 }, ice_smith: { gear: 'hammer', k: 1.18 }, ice_hunter: { gear: 'spear', k: 1.1 }, ice_cook: { k: 1.3 }, ice_chat2: { k: 1.2 } };
  const IG = J.IceGolems = { list: [], done: false, t: 0 };
  function golemize(f) {
    const n = f.n, m = n.model, g = m.group, id = f.d.id, role = ROLE[id] || {}, king = !!role.king;
    for (let i = 0; i < g.children.length; i++) g.children[i].visible = false;
    const gm = golemModel(id, { king: king, gear: role.gear });
    g.add(gm.group); m.root = gm.root; m.body = gm.body; m.head = gm.head; m.armL = gm.armL; m.armR = gm.armR; m.elbL = gm.elbL; m.elbR = gm.elbR; m.legL = gm.legL; m.legR = gm.legR; m.kneeL = gm.kneeL; m.kneeR = gm.kneeR; m.cape = null; m.golem = gm;
    const isKid = /kid/.test(id), sc = king ? 2.7 : isKid ? 0.92 : Math.max(1.0, (f.d.scale || 1.1) * (role.k || 1)) * 1.0;
    g.scale.setScalar(sc); if (n.col) n.col.r = (king ? 1.9 : 0.85) * sc * 0.75; n.golemScale = sc;
    if (king) { f.d.sitY = -1.7; }
    IG.list.push(f);
  }
  function iceTick(dt) {
    const P = C().Player.pos, t = performance.now() / 1000;
    for (let i = 0; i < IG.list.length; i++) {
      const f = IG.list[i], gm = f.n.model.golem; if (!gm) continue; if (hyp(P.x - f.n.pos.x, P.z - f.n.pos.z) > 90) continue;
      gm.core.scale.setScalar(0.26 + 0.05 * Math.sin(t * 3 + i)); gm.coreH.material.opacity = 0.3 + 0.12 * Math.sin(t * 2.2 + i);
      if (gm.aura) { gm.aura.material.opacity = 0.1 + 0.05 * Math.sin(t * 1.6); gm.ring.rotation.z += dt * 0.6; gm.ring.scale.setScalar(1 + 0.04 * Math.sin(t * 2)); gm.shards.forEach(function (s, k) { const a = t * 0.8 + k / gm.shards.length * TAU; s.position.set(Math.cos(a) * 3.2, 2.2 + Math.sin(t * 1.5 + k) * 0.8, Math.sin(a) * 3.2); s.rotation.y += dt * 2; }); if (Math.random() < dt * 8 && VF() && VF().emit) { const k = f.n.golemScale; VF().emit({ x: f.n.pos.x + (Math.random() - 0.5) * 6, y: f.n.pos.y + 1 + Math.random() * 6, z: f.n.pos.z + (Math.random() - 0.5) * 6, vx: 0, vy: 0.6, vz: 0, life: 1.8, s0: 0.35, s1: 0.03, c0: 0xcff4ff, c1: 0x6ad0ff, add: true, a0: 0.8 }); } }
    }
  }

  /* ================= 2. PRIMITIVE VILLAGE: MUSUH ================= */
  const PV = J.PrimVillage = { list: [], done: false, aggroAll: 0 };
  const PROLES = { pv_chief: { name: 'Tamba', title: 'Kepala Suku', hp: 950, dmg: 18, range: 3.6, chase: 5.2, atkCd: 1.7, sc: 1.18, w: 'club', chief: 1 }, pv_hunter0: { name: 'Rangka', title: 'Pemburu', hp: 420, dmg: 15, range: 4.6, chase: 6.4, atkCd: 1.3, sc: 1.05, w: 'spear' }, pv_hunter1: { name: 'Lira', title: 'Pemburu', hp: 400, dmg: 14, range: 4.6, chase: 6.8, atkCd: 1.2, sc: 1.0, w: 'spear' },
    pv_tower: { name: 'Sora', title: 'Pemanah Menara', hp: 340, dmg: 13, range: 19, chase: 4.6, atkCd: 1.9, sc: 1.0, w: 'bow', ranged: true }, pv_shaman: { name: 'Wira', title: 'Dukun Perang', hp: 380, dmg: 14, range: 15, chase: 4.4, atkCd: 2.1, sc: 1.0, w: 'orb', ranged: true, healer: 1 },
    pv_cook: { name: 'Ndari', title: 'Juru Masak Murka', hp: 360, dmg: 12, range: 3.0, chase: 5.0, atkCd: 1.4, sc: 1.0, w: 'ladle' }, pv_craft: { name: 'Boka', title: 'Pengrajin', hp: 400, dmg: 14, range: 3.2, chase: 5.0, atkCd: 1.5, sc: 1.05, w: 'club' }, pv_elder: { name: 'Nenek Ruwi', title: 'Tetua Suku', hp: 320, dmg: 11, range: 12, chase: 3.6, atkCd: 2.4, sc: 1.0, w: 'orb', ranged: true, healer: 1 } };
  const lvK = function () { return S.lvScale(Math.max(C().Stats.level, 6)) * 0.55 + 0.45; };
  function pvDef(id, f) {
    const r = PROLES[id], base = R.MONSTER_TYPES.golem, k = lvK(), look = Object.assign({}, f.d.look || {});
    return Object.assign({}, base, { id: id, name: r.name, bossTitle: r.title, pvillager: id, hp: Math.round(r.hp * k * 0.5), dmg: Math.round(r.dmg * (0.9 + Math.max(C().Stats.level, 6) * 0.05)), exp: 70, gold: [20, 50], loot: [{ id: 'stone', chance: 0.5, min: 1, max: 2 }], weak: 'fire', resist: '',
      radius: 0.7 * r.sc, detect: 26, leash: 70, patrol: 2, speed: 2.4, chaseSpeed: r.chase, range: r.range, ranged: !!r.ranged, atkCd: r.atkCd, windup: 0.5, hover: 0, labelY: 3.0 * r.sc, respawn: 150, def: 0.02, ccRes: 0.2, noTier: true,
      build: function () { const mdl = J.Living.build(look, id), g = mdl.group; g.scale.setScalar(r.sc); const hand = mdl.armR, wm = new T.MeshLambertMaterial({ color: 0x6a4a2a }), bone = new T.MeshLambertMaterial({ color: 0xcfc8b0 });
        const add = function (geo, mm, x, y, z, rx) { const q = new T.Mesh(geo, mm); q.position.set(x, y, z); if (rx) q.rotation.x = rx; hand.add(q); return q; };
        if (r.w === 'spear') { add(new T.CylinderGeometry(0.04, 0.04, 2.3, 5), wm, 0, -1.0, 0.3, Math.PI / 2 - 0.1); add(new T.ConeGeometry(0.1, 0.4, 5), bone, 0, -1.0, 1.45, Math.PI / 2); }
        else if (r.w === 'club') { add(new T.CylinderGeometry(0.06, 0.11, 1.2, 6), wm, 0, -1.1, 0.35, Math.PI / 2 - 0.3); add(new T.SphereGeometry(0.2, 6, 5), wm, 0, -1.3, 0.85); }
        else if (r.w === 'bow') { const b = add(new T.TorusGeometry(0.55, 0.035, 4, 10, Math.PI), wm, 0, -1.1, 0.3); b.rotation.set(0, Math.PI / 2, 0); }
        else if (r.w === 'orb') { add(new T.CylinderGeometry(0.035, 0.035, 1.8, 5), wm, 0, -1.0, 0.3, Math.PI / 2 - 0.1); add(new T.SphereGeometry(0.2, 8, 6), new T.MeshBasicMaterial({ color: id === 'pv_shaman' ? 0x6aff9a : 0xffb060 }), 0, -1.0, 1.25); }
        else add(new T.CylinderGeometry(0.04, 0.07, 0.7, 5), wm, 0, -1.0, 0.3, Math.PI / 2 - 0.2);
        if (r.chief) { const cm = new T.MeshBasicMaterial({ color: 0xff3a2a }); for (let i = 0; i < 5; i++) { const fe = new T.Mesh(new T.BoxGeometry(0.07, 0.6, 0.03), new T.MeshBasicMaterial({ color: [0xe83a2a, 0xffd23a, 0x2a9ad8, 0xe83a2a, 0xffd23a][i] })); fe.position.set(-0.3 + i * 0.15, 0.55, -0.25); fe.rotation.z = (i - 2) * 0.22; mdl.head.add(fe); } }
        return { group: g, mats: [], parts: { body: mdl.body, head: mdl.head, legL: mdl.legL, legR: mdl.legR, armL: mdl.armL, armR: mdl.armR } }; } });
  }
  function hideFolk(f) { const n = f.n; n.model.group.visible = false; f.d.noBody = true; if (n.col) n.col.r = 0; n.pos.y = -300; if (n.label) n.label.style.display = 'none'; const i = F.list.indexOf(f); if (i >= 0) F.list.splice(i, 1); const nl = C().NPCs.list, j = nl.indexOf(n); if (j >= 0) nl.splice(j, 1); }
  function convertPrimitives() {
    const list = F.list.filter(function (f) { return f.d && /^pv_/.test(f.d.id); }); if (!list.length) return false;
    list.forEach(function (f) {
      const id = f.d.id; if (/kid/.test(id)) { const nl = C().NPCs.list, j = nl.indexOf(f.n); if (j >= 0) nl.splice(j, 1); if (f.n.label) f.n.label.style.display = 'none'; return; }   // anak-anak: sipil, tak bisa diajak bicara
      if (!PROLES[id]) return; const x = f.n.pos.x, z = f.n.pos.z; hideFolk(f);
      const m = R.Monsters.spawn(pvDef(id, f), x, z); m.home = { x: x, z: z }; m.state = 'patrol'; m.pv = PROLES[id]; m.pvHeal = 4; m.pvCry = 6; PV.list.push(m);
      if (m.label) m.label.classList.add('boss-label');
    });
    PV.done = true; return true;
  }
  const M0 = C().Monsters, hurt0 = M0.hurt;
  M0.hurt = function (m, d, elId, sk, src) { const r = hurt0.apply(this, arguments); if (m && m.def && m.def.pvillager && !m.dead) PV.aggroAll = 14; return r; };
  function pvTick(dt) {
    if (!PV.done) return; const P = C().Player.pos, alive = PV.list.filter(function (m) { return !m.dead && !m.released; });
    PV.aggroAll = Math.max(0, PV.aggroAll - dt); let engaged = PV.aggroAll > 0;
    for (let i = 0; i < alive.length && !engaged; i++) { const s = alive[i].state; if ((s === 'chase' || s === 'windup') && !C().Stats.dead) engaged = true; }
    if (engaged && !C().Stats.dead) alive.forEach(function (m) { const d = hyp(P.x - m.pos.x, P.z - m.pos.z); if (d < 70 && m.state !== 'chase' && m.state !== 'windup' && m.stunT <= 0) { m.state = 'chase'; m.aggroT = Math.max(m.aggroT || 0, 14); } });   // saling membantu
    alive.forEach(function (m) {
      if (m.pv.healer) { m.pvHeal -= dt; if (m.pvHeal <= 0 && (m.state === 'chase' || m.state === 'windup')) { m.pvHeal = 9; const al = alive.filter(function (o) { return o !== m && o.hp < o.maxHp * 0.7 && hyp(o.pos.x - m.pos.x, o.pos.z - m.pos.z) < 18; }).sort(function (a, b) { return a.hp / a.maxHp - b.hp / b.maxHp; })[0]; if (al) { al.hp = Math.min(al.maxHp, al.hp + al.maxHp * 0.3); VF().ringWave(al.pos.x, al.pos.z, 0.3, 3, 0x6aff9a, 0.5); VF().burst(al.pos.x, al.pos.y + 1.5, al.pos.z, { n: 12, speed: 3, life: 0.7, s0: 0.5, s1: 0.04, c0: 0x6aff9a, c1: 0xffffff }); } } }
      if (m.pv.chief) { m.pvCry -= dt; if (m.pvCry <= 0 && (m.state === 'chase' || m.state === 'windup')) { m.pvCry = 16; VF().ringWave(m.pos.x, m.pos.z, 0.5, 12, 0xff8a30, 0.6); try { S.bark('Tamba', 'Usir si orang asing!', 2.6); } catch (e) { } alive.forEach(function (o) { o.dmgMul = 1.25; o.pvBuffT = 7; }); }
      }
      if (m.pvBuffT > 0) { m.pvBuffT -= dt; if (m.pvBuffT <= 0) m.dmgMul = 1; }
    });
  }
  const sys = { name: 'folk17', update: function (dt) { try {
    IG.t += dt; if (!IG.done && IG.t > 0.5) { const ice = F.list.filter(function (f) { return f.d && /^ice_/.test(f.d.id); }); if (ice.length) { ice.forEach(golemize); IG.done = true; } }
    if (!PV.done && IG.t > 0.5) { if (!convertPrimitives() && IG.t > 30) PV.done = true; }
    iceTick(dt); pvTick(dt);
  } catch (e) { if (!sys.err) { sys.err = 1; sys.msg = e.message + ' | ' + (e.stack || '').split('\n')[1]; console.warn('folk17', e); } } } };
  J.Game.register(sys);
})();
