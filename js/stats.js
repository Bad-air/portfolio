/* Compteur de visites GoatCounter : sans cookie, sans donnée personnelle, chiffres visibles seulement par le propriétaire.
   Pages : une visite par personne. Boutons : chaque clic compte.
   COMPTE vide = éteint. Il ne compte rien en local.
   ?moi à la fin de l'adresse : ne plus compter ce navigateur.
   ?test à la fin de l'adresse : ouvre la fenêtre de contrôle, qui montre chaque envoi en direct. */
(() => {
  const COMPTE = 'bader-portfolio';
  try { if (/[?&]moi\b/.test(location.search)) localStorage.setItem('skipgc', 't'); } catch (_) {}
  if (!COMPTE || !/\.github\.io$/.test(location.hostname)) return;
  let test = /[?&]test\b/.test(location.search);
  try { if (test) sessionStorage.setItem('stats-test', '1'); else test = sessionStorage.getItem('stats-test') === '1'; } catch (_) {}

  let attente = [], bloque = false, noter = null;
  const partir = o => {
    if (!noter) { try { goatcounter.count(o); } catch (_) {} return; }
    const fin = noter(o); if (bloque) { fin('bloqué', false); return; }
    fetch(goatcounter.url(o), { method: 'POST', keepalive: true }).then(r => r.ok ? fin('envoyé', true) : fin(r.status === 429 ? 'trop rapide' : 'refusé (' + r.status + ')', false), () => fin('bloqué', false));
  };
  const envoyer = o => { if (attente) attente.push(o); else partir(o); };
  const vider = () => { const a = attente || []; attente = null; a.forEach(partir); };
  const page = verrou => { const f = Page.fichier.replace('.html', ''); envoyer({ path: f === 'index' ? (verrou ? 'bienvenue' : 'accueil') : f, title: verrou ? 'Écran Bienvenue' : document.title }); };
  window.Stats = { page };

  const s = document.createElement('script');
  s.async = true; s.src = 'https://gc.zgo.at/count.js';
  s.dataset.goatcounter = 'https://' + COMPTE + '.goatcounter.com/count';
  s.dataset.goatcounterSettings = '{"no_onload":true}';
  s.onload = vider; s.onerror = () => { bloque = true; if (noter) vider(); };
  document.head.append(s);

  /* clics : un nom clair pour les liens utiles, sinon le texte du bouton */
  const nomme = b => {
    const h = b.getAttribute('href') || '';
    if (/CV\.pdf/i.test(h)) return 'cv'; if (/linkedin\.com/.test(h)) return 'linkedin'; if (/^mailto:/.test(h)) return 'email'; if (/^tel:/.test(h)) return 'telephone';
    if (/\.pdf$/i.test(h)) return 'doc-' + h.split('/').pop();
    return (b.getAttribute('aria-label') || b.textContent || b.title || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\d+\s*%/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('a[href],button'); if (!b || b.closest('.stats-test')) return;
    const nom = nomme(b); if (nom) envoyer({ path: 'clic-' + nom, title: 'Clic : ' + nom.replace(/-/g, ' '), event: true, no_session: true });
  }, true);

  /* fenêtre de contrôle, seulement avec ?test */
  if (!test) return;
  const el = (t, style, texte) => { const x = document.createElement(t); x.style.cssText = style; if (texte) x.textContent = texte; return x; };
  const f = el('section', 'position:fixed;top:12px;right:12px;z-index:2147483000;width:min(310px,calc(100vw - 24px));padding:0 7px 7px;border:1px solid #1b3a5c;border-radius:7px;background:linear-gradient(#cfe4f7,#9cc3e6);box-shadow:0 0 0 1px #ffffffa0 inset,0 6px 22px #0008;font:14px/1.4 "Segoe UI",sans-serif;color:#111');
  f.className = 'stats-test'; f.setAttribute('aria-label', 'Contrôle du compteur');
  const barre = el('div', 'display:flex;align-items:center;justify-content:space-between;height:32px'), fermer = el('button', 'width:44px;height:22px;border:1px solid #5a1a12;border-radius:0 0 4px 4px;align-self:flex-start;background:linear-gradient(#e9a598,#c9402c 50%,#b02a18);color:#fff;font:bold 13px/1 "Segoe UI",sans-serif;cursor:pointer', '✕');
  fermer.type = 'button'; fermer.setAttribute('aria-label', 'Fermer le contrôle');
  const corps = el('div', 'background:#fff;border:1px solid #6b8cae;padding:9px 11px'), resume = el('p', 'margin:0 0 6px;font-weight:600', 'Clique sur les boutons du site.');
  const liste = el('ol', 'list-style:none;margin:0;padding:0;max-height:190px;overflow:auto'); resume.setAttribute('role', 'status');
  barre.append(el('span', 'padding-left:3px', 'Contrôle du compteur'), fermer); corps.append(resume, liste); f.append(barre, corps);
  let ok = 0, non = 0;
  noter = o => {
    const li = el('li', 'display:flex;justify-content:space-between;gap:10px;padding:3px 0;border-top:1px solid #e3e9f0'), etat = el('span', 'color:#555;white-space:nowrap', 'envoi…');
    li.append(el('span', 'overflow-wrap:anywhere', (o.event ? 'Bouton : ' : 'Page : ') + o.path.replace(/^clic-/, '')), etat); liste.prepend(li); while (liste.children.length > 40) liste.lastChild.remove();
    return (texte, bien) => {
      etat.textContent = (bien ? '✓ ' : '✗ ') + texte; etat.style.color = bien ? '#1c6b12' : '#b01c0c'; bien ? ok++ : non++;
      resume.textContent = non && !ok ? 'Bloqué : ton navigateur a un bloqueur de pub.' : ok + (ok > 1 ? ' envois reçus' : ' envoi reçu') + (non ? ', ' + non + ' raté' + (non > 1 ? 's' : '') : '. Le compteur marche.');
    };
  };
  fermer.onclick = () => { try { sessionStorage.removeItem('stats-test'); } catch (_) {} noter = null; f.remove(); };
  const poser = () => document.body.append(f); if (document.body) poser(); else addEventListener('DOMContentLoaded', poser);
})();
