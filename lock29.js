/* lock29.js - V2.9.0: KUNCI INPUT GLOBAL saat aksi / animasi / cinematic.
   Selama kunci aktif: (1) analog/joystick dimatikan (gerak & lompat diabaikan, sentuhan joystick dilepas, area sentuh dinonaktifkan),
   (2) tombol/skill ULTIMATE ditolak & tombolnya diredupkan. Skill biasa tetap bekerja kecuali saat cutscene (lock27).
   Sumber kunci (otomatis tiap frame): cutscene, sinematik Zeus/Ice, dialog (S.busy), Blizzard sedang beraksi (B.busy / golem sedang beranimasi), dragon beraksi,
   serta kunci manual J.Lock29.hold(nama, detik) untuk animasi baru.
   Pemulihan otomatis begitu semua sumber selesai. Anti-kunci-permanen: sumber non-cutscene yang menahan > 45 dtk dipaksa lepas (L.forced++). */
(function boot29(n) {
  'use strict';
  const J = window.JKM; if (!(J && J.Story && J.rpg && J.rpg.Combat && J.rpg.Combat.cast && J.Game && J.Game.register && J.Game.input)) { if ((n || 0) < 600) setTimeout(function () { boot29((n || 0) + 1); }, 100); return; }
  const S = J.Story, Co = J.rpg.Combat, In = J.Game.input, L = J.Lock29 = { on: false, why: '', holds: {}, blockedUlt: 0, forced: 0, since: 0, log: [] };
  const $ = function (id) { return document.getElementById(id); };
  L.hold = function (name, sec) { L.holds[name] = performance.now() + (sec || 1) * 1000; };
  L.release = function (name) { delete L.holds[name]; };
  function sources() {
    const w = [], now = performance.now(), Z = J.Zeus, B = J.Blizzard;
    if (S.cut && S.cut.active) w.push('cutscene'); if (Z && Z.Cine && Z.Cine.on) w.push('cine'); try { if (S.busy && S.busy()) w.push('story'); } catch (e) { }
    if (B && (B.busy || (B.GL && B.GL.busy))) w.push('blizzard'); if (B && B.GL && B.GL.pose === 1 && B.golem) w.push('golem-pose');
    if (J.Skills && J.Skills.dragon && J.Skills.dragon.busy) w.push('dragon'); if (J.Story.SK && J.Story.SK.dragon && J.Story.SK.dragon.busy) w.push('dragon');
    for (const k in L.holds) { if (L.holds[k] > now) w.push('hold:' + k); else delete L.holds[k]; }
    return w;
  }
  const joyZone = function () { return $('joyZone'); };
  function apply(on) {
    const z = joyZone(), b = $('joyBase'), u = $('btnUlt');
    if (on) { In.joy.x = 0; In.joy.y = 0; In.kb.x = 0; In.kb.y = 0; if (In.keys) ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].forEach(function (k) { In.keys[k] = false; }); In.jump = false;
      if (z) { z.style.pointerEvents = 'none'; z.classList.add('lock29'); } if (b) { b.classList.remove('active'); } const kn = $('joyKnob'); if (kn) kn.style.transform = 'translate(-50%, -50%)'; if (u) { u.classList.add('lock29'); u.setAttribute('aria-disabled', 'true'); } try { J.rpg.Input.attackHeld = false; } catch (e) { } }
    else { if (z) { z.style.pointerEvents = ''; z.classList.remove('lock29'); } if (u) { u.classList.remove('lock29'); u.removeAttribute('aria-disabled'); } }
  }
  if (!Co._lock29) { Co._lock29 = true; const c0 = Co.cast; let tt = 0; Co.cast = function (slot) {
    if (L.on && slot === 'ult') { L.blockedUlt++; const t = performance.now(); if (t - tt > 1500) { tt = t; try { J.rpg.UI.toast('Ultimate terkunci saat aksi/animasi', 'warn'); } catch (e) { } } return false; }
    return c0.apply(this, arguments); }; }
  const st = document.createElement('style'); st.textContent = '#btnUlt.lock29{opacity:.32;filter:grayscale(1);pointer-events:none}#joyZone.lock29{outline:0}'; document.head.appendChild(st);
  let tOn = 0;
  J.Game.register({ name: 'lock29', update: function (dt) {
    const w = sources(), now = performance.now(), act = w.length > 0;
    if (act && !L.on) { L.on = true; L.since = now; L.why = w.join(','); apply(true); L.log.push('on:' + L.why); if (L.log.length > 40) L.log.shift(); }
    else if (act) { L.why = w.join(','); const only = w.every(function (x) { return x !== 'cutscene' && x !== 'cine'; }); if (only && now - L.since > 45000) { L.forced++; L.holds = {}; const B = J.Blizzard; try { if (B) { B.busy = false; if (B.GL) { B.GL.busy = false; B.GL.pose = 0; } } } catch (e) { } try { J.rpg.Player.locked = false; } catch (e) { } L.since = now; L.log.push('forced'); } }
    else if (!act && L.on) { L.on = false; L.why = ''; apply(false); L.log.push('off'); }
    if (L.on) { In.joy.x = 0; In.joy.y = 0; }
  } });
})();
