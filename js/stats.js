/* Compteur de visites GoatCounter : sans cookie, sans donnée personnelle, chiffres visibles seulement par le propriétaire.
   Vide = éteint. Il ne compte rien en local.
   Pour ne pas compter ses propres visites : ouvrir le site une fois avec ?moi à la fin de l'adresse. */
(() => {
  const COMPTE = 'bader-portfolio';
  try { if (/[?&]moi\b/.test(location.search)) localStorage.setItem('skipgc', 't'); } catch (_) {}
  if (!COMPTE || !/\.github\.io$/.test(location.hostname)) return;
  let attente = [];
  const envoyer = o => { if (attente) attente.push(o); else try { goatcounter.count(o); } catch (_) {} };
  const page = verrou => { const f = Page.fichier.replace('.html', ''); envoyer({ path: f === 'index' ? (verrou ? 'bienvenue' : 'accueil') : f, title: verrou ? 'Écran Bienvenue' : document.title }); };
  window.Stats = { page };

  const s = document.createElement('script');
  s.async = true; s.src = 'https://gc.zgo.at/count.js';
  s.dataset.goatcounter = 'https://' + COMPTE + '.goatcounter.com/count';
  s.dataset.goatcounterSettings = '{"no_onload":true}';
  s.onload = () => { const a = attente; attente = null; a.forEach(envoyer); };
  document.head.append(s);

  /* clics utiles : CV, LinkedIn, e-mail, téléphone, documents */
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a) return; const h = a.getAttribute('href');
    const nom = /CV\.pdf/i.test(h) ? 'clic-cv' : /linkedin\.com/.test(h) ? 'clic-linkedin' : /^mailto:/.test(h) ? 'clic-email' : /^tel:/.test(h) ? 'clic-telephone' : /\.pdf$/i.test(h) ? 'clic-doc-' + h.split('/').pop() : '';
    if (nom) envoyer({ path: nom, title: nom.replace(/-/g, ' '), event: true });
  }, true);
})();
