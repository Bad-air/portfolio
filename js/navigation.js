/* Navigation sans rechargement : seule la fenêtre change, la musique et les poissons continuent.
   Le contenu vient de js/pages.js, ce qui marche aussi en ouvrant index.html par double-clic. */
(() => {
  const local = location.protocol === 'file:', nom = u => (new URL(u, document.baseURI).pathname.split('/').pop() || 'index.html');
  const lire = () => { const m = /^#p=([\w-]+\.html)(?:~(.+))?$/.exec(location.hash); return m ? [m[1], m[2] || ''] : [nom(location.href), location.hash.slice(1)]; };
  let ici = nom(location.href);
  /* index.html seul : écran de verrouillage ; index.html#bureau : la fenêtre d'accueil */
  const racine = document.documentElement, verrou = document.getElementById('verrou'), etat = (f, a) => f + (f === 'index.html' && !a ? ' verrou' : '');
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches; let vue = etat(...lire());
  const cadenas = o => {
    const avant = racine.classList.contains('verrouille'); racine.classList.toggle('verrouille', o); verrou.classList.remove('entre');
    if (o && !avant) document.querySelector('.v-entrer').focus({ preventScroll: true });
  };
  const montrer = (fichier, ancre) => {
    const p = window.PAGES[fichier]; if (!p) return false;
    ici = window.Page.fichier = fichier; vue = etat(fichier, ancre); cadenas(vue.endsWith(' verrou')); document.title = p.t; document.getElementById('contenu').innerHTML = p.h;
    document.body.classList.toggle('accueil', fichier === 'index.html'); document.body.classList.remove('bureau-vu', 'transparent');
    document.querySelectorAll('.taches nav a').forEach(a => { const o = a.getAttribute('href') === p.a + '.html'; a.classList.toggle('ici', o); if (o) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    scrollTo({ top: 0, behavior: 'instant' }); Page.monter(); Page.contenu(); Page.film();
    if (ancre && fichier !== 'index.html') { const e = document.getElementById(decodeURIComponent(ancre)); if (e) e.scrollIntoView(); }
    if (window.Stats) Stats.page(vue.endsWith(' verrou'));
    return true;
  };
  const aller = u => {
    const url = new URL(u, document.baseURI), f = nom(url.href), ancre = f === 'index.html' ? 'bureau' : url.hash.slice(1);
    if (!window.PAGES || !PAGES[f]) { location.href = url.href; return; }
    pousser(f, ancre);
  };
  const pousser = (f, ancre) => { history.pushState(null, '', local ? '#p=' + f + (ancre ? '~' + ancre : '') : f + (ancre ? '#' + ancre : '')); montrer(f, ancre); };
  const verrouiller = () => { if (!vue.endsWith(' verrou')) { Son.jouer('reduire'); pousser('index.html', ''); } };
  const entrer = () => { if (verrou.classList.contains('entre')) return; verrou.classList.add('entre'); setTimeout(() => { if (verrou.classList.contains('entre')) aller('index.html'); }, calme ? 0 : 1250); };
  window.Page = Object.assign(window.Page || {}, { aller, verrouiller, fichier: ici });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]'); if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download')) return;
    if (a.hasAttribute('data-verrou')) { e.preventDefault(); verrouiller(); return; } if (a.classList.contains('v-entrer')) { e.preventDefault(); entrer(); return; }
    const h = a.getAttribute('href'); if (/^#/.test(h)) { if (!local) return; e.preventDefault(); const x = document.getElementById(h.slice(1)); if (x) x.scrollIntoView(); return; }
    if (/^[a-z]+:/i.test(h) || !/\.html(#|$)/.test(h)) return; e.preventDefault(); aller(h);
  });
  addEventListener('popstate', () => { const [f, a] = lire(); if (f !== ici || etat(f, a) !== vue) montrer(f, a); });
  addEventListener('keydown', e => { if (e.key === 'Enter' && vue.endsWith(' verrou') && !e.target.closest('a,button')) entrer(); });
  const [f, a] = lire(); if (f !== ici) addEventListener('DOMContentLoaded', () => montrer(f, a)); else if (window.Stats) Stats.page(vue.endsWith(' verrou'));
})();
