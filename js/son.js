/* Son : ambiance de fond (son/ambiance.mp3, composée pour ce site) et petits bruits du bureau, fabriqués à la volée.
   Un navigateur n'autorise le son qu'après un premier clic : tout démarre donc à ce moment-là. */
window.Son = (() => {
  const lire = (o, k, d) => { try { const v = o()[k]; return v === undefined ? d : v; } catch (_) { return d; } };
  const ecrire = (o, k, v) => { try { o()[k] = v; } catch (_) {} };
  const loc = () => localStorage, ses = () => sessionStorage;
  let actif = lire(loc, 'son', 'oui') === 'oui', volume = +lire(loc, 'volume', .5), lance = false, ctx = null, niveau = 0, but = 0, ramper = 0;
  const suivi = [];
  const musique = new Audio(); musique.preload = 'none'; musique.loop = true; musique.src = 'son/ambiance.mp3';

  const regler = () => musique.volume = Math.max(0, Math.min(1, niveau * volume));
  const fondu = (v, ms) => { but = v; clearInterval(ramper); const pas = (v - niveau) / Math.max(1, ms / 40); ramper = setInterval(() => { niveau += pas; if ((pas >= 0 && niveau >= but) || (pas < 0 && niveau <= but)) { niveau = but; clearInterval(ramper); if (!but) musique.pause(); } regler(); }, 40); };
  const contexte = () => { if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); } if (ctx.state === 'suspended') ctx.resume(); return ctx; };

  async function demarrer() {
    if (lance || !actif) return;
    lance = true; contexte();
    const reprise = +lire(ses, 'musique', 0), premiere = !lire(ses, 'sonLance', '');
    niveau = 0; regler();
    if (reprise && musique.readyState < 1) musique.addEventListener('loadedmetadata', () => { try { musique.currentTime = reprise; } catch (_) {} }, { once: true });
    try { await musique.play(); } catch (_) { lance = false; return; }
    if (!actif || document.hidden) return musique.pause();
    ecrire(ses, 'sonLance', '1');
    if (premiere) { const o = new Audio('son/ouverture.mp3'); o.volume = volume * .8; o.play().catch(() => {}); }
    fondu(1, premiere ? 5000 : 900);
  }
  const geste = () => demarrer();
  ['pointerdown', 'click', 'keydown'].forEach(t => addEventListener(t, geste, true));
  if (lire(ses, 'sonLance', '')) demarrer();
  const garder = () => { if (musique.currentTime) ecrire(ses, 'musique', musique.currentTime); };
  addEventListener('pagehide', () => { garder(); musique.pause(); });
  addEventListener('pageshow', e => { if (e.persisted && lance && actif) musique.play().catch(() => {}); });
  document.addEventListener('visibilitychange', () => { if (!lance || !actif) return; if (document.hidden) { garder(); clearInterval(ramper); musique.pause(); } else musique.play().then(() => fondu(1, 700)).catch(() => {}); });

  /* bruitages */
  const note = (f, t, d, v, f2, forme = 'sine') => { const c = contexte(); if (!c) return; const o = c.createOscillator(), g = c.createGain(), a = c.currentTime + t; o.type = forme; o.frequency.setValueAtTime(f, a); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a + d * .7); g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v * volume), a + .006); g.gain.exponentialRampToValueAtTime(.0001, a + d); o.connect(g).connect(c.destination); o.start(a); o.stop(a + d + .02); };
  const souffle = (t, d, v, f) => { const c = contexte(); if (!c) return; const n = c.sampleRate * d | 0, b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; const s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .8; g.gain.value = v * volume; s.connect(q).connect(g).connect(c.destination); s.start(c.currentTime + t); };
  const B = {
    clic: () => { souffle(0, .022, .5, 2600); note(1500, 0, .03, .05); },
    bulle: r => { const f = 1150 - Math.min(50, r || 20) * 14; note(f * .7, 0, .1, .22, f * 1.7); souffle(0, .03, .22, 3200); },
    souffler: () => note(300 + Math.random() * 260, 0, .11, .07, 760 + Math.random() * 300),
    manger: () => { note(240, 0, .07, .16, 420); note(330, .07, .08, .12, 560); },
    miettes: () => { for (let i = 0; i < 4; i++) note(900 + Math.random() * 700, i * .035, .05, .05, 700); },
    reduire: () => { note(880, 0, .16, .09, 520); note(587, .07, .22, .07); },
    ouvrir: () => { note(587, 0, .16, .08, 880); note(1175, .08, .26, .06); },
    ancrer: () => { note(784, 0, .2, .07); note(1175, .05, .3, .05); },
    avis: () => { note(1109, 0, .5, .08); note(1480, .12, .7, .07); }
  };
  const jouer = (n, x) => { if (actif && lire(ses, 'sonLance', '')) B[n](x); };
  const prevenir = () => suivi.forEach(f => f(actif, volume));

  return {
    jouer,
    suivre: f => { suivi.push(f); f(actif, volume); },
    basculer: () => { actif = !actif; ecrire(loc, 'son', actif ? 'oui' : 'non'); if (!actif) fondu(0, 250); else if (lance) { musique.play().then(() => fondu(1, 700)).catch(() => lance = false); } else demarrer(); prevenir(); },
    regler: v => { volume = v; ecrire(loc, 'volume', v); if (!actif && v > 0) { window.Son.basculer(); return; } regler(); prevenir(); },
    etat: () => ({ actif, lance, volume, niveau, joue: !musique.paused, temps: musique.currentTime })
  };
})();
