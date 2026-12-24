/* Bureau : fenêtres qu'on déplace, étire, ancre, agrandit et réduit ; volume ; menu du clic droit. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  let f, barre, client, tache, cle, bR, bA, bF, libre = null; /* libre : rectangle d'avant l'agrandissement ou l'ancrage */
  const bas = 42, MINL = 330, MINH = 210;
  const grand = matchMedia('(min-width:821px)'), calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fichier = () => (window.Page && Page.fichier) || location.pathname.split('/').pop() || 'index.html', borne = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- position et taille ---------- */
  const mettre = r => { f.classList.add('posee'); for (const k of 'xylh') f.style.setProperty('--' + k, r[k] + 'px'); };
  const cadre = () => { const r = f.getBoundingClientRect(); return { x: r.left, y: r.top, l: r.width, h: r.height }; };
  const garder = () => { try { sessionStorage[cle] = JSON.stringify({ max: f.classList.contains('max'), r: f.classList.contains('posee') ? cadre() : null, libre }); } catch (_) {} };
  const tenir = r => { const l = Math.min(r.l, innerWidth), h = Math.min(r.h, innerHeight - bas); return { l, h, x: borne(r.x, 90 - l, innerWidth - 90), y: borne(r.y, 0, innerHeight - bas - 30) }; };
  const nommer = () => { const o = f.classList.contains('max'); bA.setAttribute('aria-label', o ? 'Taille normale' : 'Agrandir la fenêtre'); bA.classList.toggle('restaurer', o); };
  const glisse = () => { f.classList.add('glisse'); setTimeout(() => f.classList.remove('glisse'), 260); };

  const agrandir = () => {
    if (!grand.matches) return; glisse();
    if (f.classList.contains('max')) { f.classList.remove('max'); if (libre) mettre(tenir(libre)); libre = null; Son.jouer('reduire'); }
    else { if (f.classList.contains('posee') && !libre) libre = cadre(); f.classList.add('max'); Son.jouer('ouvrir'); }
    nommer(); garder();
  };

  /* ---------- réduire dans la barre des tâches, et rouvrir ---------- */
  let anim = null;
  const vol = () => { const a = f.getBoundingClientRect(), b = tache.getBoundingClientRect(); return `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.12)`; };
  const reduire = () => { if (f.hidden) return; Son.jouer('reduire'); const moi = f, fin = () => { if (f !== moi) return; /* page changée entre-temps */ f.hidden = true; document.body.classList.add('bureau-vu'); tache.focus({ preventScroll: true }); }; if (calme) return fin(); anim = f.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: vol() }], { duration: 230, easing: 'cubic-bezier(.4,0,1,.8)' }); anim.onfinish = fin; };
  const rouvrir = () => { if (!f.hidden) return; f.hidden = false; document.body.classList.remove('bureau-vu'); Son.jouer('ouvrir'); if (!calme) f.animate([{ opacity: 0, transform: vol() }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' }); client.focus({ preventScroll: true }); };
  const bureau = () => f.hidden ? rouvrir() : reduire();
  $('.taches nav').addEventListener('click', e => { if (e.ctrlKey || e.metaKey || !e.target.closest('a.ici')) return; const ici = tache.getAttribute('href') === fichier(); if (f.hidden) { e.preventDefault(); rouvrir(); } else if (ici) { e.preventDefault(); reduire(); } });
  const apercu = $('.voir-bureau'); apercu.onclick = bureau;
  apercu.onpointerenter = () => document.body.classList.add('transparent'); apercu.onpointerleave = () => document.body.classList.remove('transparent');

  /* ---------- déplacer, avec ancrage sur les bords comme Windows 7 ---------- */
  const fantome = document.createElement('div'); fantome.className = 'fantome'; fantome.hidden = true; document.body.append(fantome);
  const zone = (x, y) => { const H = innerHeight - bas, m = innerWidth / 2; return y < 6 ? { x: 0, y: 0, l: innerWidth, h: H, max: 1 } : x < 8 ? { x: 0, y: 0, l: m, h: H } : x > innerWidth - 8 ? { x: m, y: 0, l: m, h: H } : null; };
  const deplacer = poignee => poignee && poignee.addEventListener('pointerdown', e => {
    if (!grand.matches || e.button || e.target.closest('button,a,.adresse')) return;
    const x0 = e.clientX, y0 = e.clientY; let r = cadre(), bouge = false, cible = null; e.preventDefault(); poignee.setPointerCapture(e.pointerId);
    const suivre = v => {
      if (!bouge) { if (Math.hypot(v.clientX - x0, v.clientY - y0) < 5) return; bouge = true; f.classList.add('en-main');
        if (f.classList.contains('max') || libre) { const p = libre || { l: Math.min(1000, innerWidth * .7), h: (innerHeight - bas) * .75 }, part = (x0 - r.x) / r.l; f.classList.remove('max'); r = { l: p.l, h: p.h, x: x0 - p.l * part, y: r.y }; libre = null; nommer(); } }
      mettre(tenir({ ...r, x: r.x + v.clientX - x0, y: r.y + v.clientY - y0 }));
      cible = zone(v.clientX, v.clientY); fantome.hidden = !cible; if (cible) fantome.style.cssText = `left:${cible.x + 6}px;top:${cible.y + 6}px;width:${cible.l - 12}px;height:${cible.h - 12}px`;
    };
    const lacher = () => { poignee.removeEventListener('pointermove', suivre); poignee.removeEventListener('pointerup', lacher); poignee.removeEventListener('pointercancel', lacher); f.classList.remove('en-main'); fantome.hidden = true; if (!bouge) return; if (cible) { glisse(); libre = { ...cadre(), x: r.x, y: Math.max(20, r.y) }; if (cible.max) f.classList.add('max'); else mettre(cible); nommer(); Son.jouer('ancrer'); } garder(); };
    poignee.addEventListener('pointermove', suivre); poignee.addEventListener('pointerup', lacher); poignee.addEventListener('pointercancel', lacher);
  });

  /* ---------- étirer par les bords et les coins ---------- */
  const border = () => { for (const d of ['n', 's', 'e', 'o', 'ne', 'no', 'se', 'so']) {
    const b = document.createElement('i'); b.className = 'bord ' + d; f.append(b);
    b.addEventListener('pointerdown', e => {
      if (e.button) return; e.preventDefault(); b.setPointerCapture(e.pointerId); const r = cadre(), x0 = e.clientX, y0 = e.clientY; f.classList.add('en-main'); libre = null;
      const suivre = v => { const n = { ...r }, dx = v.clientX - x0, dy = v.clientY - y0;
        if (d.includes('e')) n.l = borne(r.l + dx, MINL, innerWidth - r.x); if (d.includes('s')) n.h = borne(r.h + dy, MINH, innerHeight - bas - r.y);
        if (d.includes('o')) { n.l = borne(r.l - dx, MINL, r.x + r.l); n.x = r.x + r.l - n.l; } if (d.includes('n')) { n.h = borne(r.h - dy, MINH, r.y + r.h); n.y = r.y + r.h - n.h; } mettre(n); };
      const lacher = () => { b.removeEventListener('pointermove', suivre); b.removeEventListener('pointerup', lacher); b.removeEventListener('pointercancel', lacher); f.classList.remove('en-main'); garder(); };
      b.addEventListener('pointermove', suivre); b.addEventListener('pointerup', lacher); b.addEventListener('pointercancel', lacher);
    });
  } };
  addEventListener('resize', () => { if (grand.matches && !f.hidden && f.classList.contains('posee') && !f.classList.contains('max')) mettre(tenir(cadre())); });

  /* la page défile dans la fenêtre : clavier et molette marchent aussi depuis le fond d'écran */
  /* branche la fenêtre de la page affichée */
  const monter = () => {
    f = $('.fen'); barre = $('.barre-titre', f); client = $('.client', f); tache = $('.taches nav a.ici'); cle = 'fen:' + fichier(); libre = null;
    bR = $('.reduire', f); bA = $('.agrandir-f', f); bF = $('.fermer', f);
    try { const s = JSON.parse(sessionStorage[cle] || 'null'); if (s && grand.matches) { if (s.max) f.classList.add('max'); else if (s.r) mettre(tenir(s.r)); libre = s.libre; } } catch (_) {}
    nommer(); bR.onclick = reduire; bA.onclick = agrandir; bF.onclick = () => { const p = $('.prec', f); if (p) Page.aller(p.getAttribute('href')); else reduire(); };
    barre.addEventListener('dblclick', e => { if (!e.target.closest('button')) agrandir(); });
    deplacer(barre); deplacer($('.barre-adresse', f)); border();
    client.tabIndex = -1; if (grand.matches && !/^#(?!p=)/.test(location.hash)) client.focus({ preventScroll: true });
  };
  window.Page = Object.assign(window.Page || {}, { monter }); monter();
  addEventListener('wheel', e => { if (grand.matches && !f.hidden && !e.ctrlKey && !e.target.closest('.fen,.demarrer,dialog,.volume')) client.scrollBy({ top: e.deltaY }); }, { passive: true });

  /* ---------- volume ---------- */
  const hp = $('.son'), pan = $('.volume'), curseur = $('input', pan), muet = $('button', pan);
  Son.suivre((a, v) => { hp.classList.toggle('muet', !a || !v); hp.title = a ? 'Volume : ' + Math.round(v * 100) + ' %' : 'Volume : son coupé'; hp.setAttribute('aria-label', hp.title); curseur.value = a ? Math.round(v * 100) : 0; $('output', pan).textContent = a ? Math.round(v * 100) : 'Coupé'; muet.classList.toggle('muet', !a); muet.setAttribute('aria-label', a ? 'Couper le son' : 'Remettre le son'); });
  const ouvrirVol = o => { pan.hidden = !o; hp.setAttribute('aria-expanded', o); if (o) { $('.bulle').hidden = true; curseur.focus(); } };
  hp.onclick = () => ouvrirVol(pan.hidden); muet.onclick = () => Son.basculer(); curseur.oninput = () => Son.regler(curseur.value / 100);
  curseur.onchange = () => Son.jouer('avis');
  document.addEventListener('pointerdown', e => { if (!pan.hidden && !e.target.closest('.volume,.son')) ouvrirVol(false); });

  /* ---------- clic droit sur le fond d'écran ---------- */
  const menu = document.createElement('div'); menu.className = 'menu-bureau'; menu.setAttribute('role', 'menu'); menu.hidden = true; document.body.append(menu);
  const fermerMenu = () => menu.hidden = true, hors = '.fen,.taches,.demarrer,dialog,.bulle,.volume,.menu-bureau,.v-carte';
  document.addEventListener('contextmenu', e => {
    if (e.target.closest(hors)) return; e.preventDefault(); const A = window.Aquarium, x = e.clientX, y = e.clientY, son = Son.etat().actif;
    const L = [...(A ? [['Nourrir les poissons', () => A.nourrir(x, y)], ['Souffler des bulles', () => A.bulles(x, y)], ['Ajouter un poisson', () => A.ajouter(x, y), !A.place()], 0] : []), [son ? 'Couper le son' : 'Remettre le son', () => Son.basculer()], ...(document.documentElement.classList.contains('verrouille') ? [] : [[f.hidden ? 'Rouvrir la fenêtre' : 'Afficher le Bureau', bureau]])];
    menu.replaceChildren(...L.map(l => { if (!l) return document.createElement('hr'); const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.textContent = l[0]; b.disabled = !!l[2]; b.onclick = () => { fermerMenu(); l[1](); }; return b; }));
    menu.hidden = false; menu.style.left = Math.min(x, innerWidth - menu.offsetWidth - 6) + 'px'; menu.style.top = Math.min(y, innerHeight - bas - menu.offsetHeight - 4) + 'px'; $('button', menu).focus({ preventScroll: true });
  });
  menu.addEventListener('keydown', e => { const b = $$('button:not([disabled])', menu), i = b.indexOf(document.activeElement); if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); b[(i + (e.key === 'ArrowDown' ? 1 : b.length - 1)) % b.length].focus(); } });
  document.addEventListener('pointerdown', e => { if (!menu.hidden && !menu.contains(e.target)) fermerMenu(); });
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!menu.hidden) fermerMenu(); if (!pan.hidden) { ouvrirVol(false); hp.focus(); } });

  /* bruit de clic */
  document.addEventListener('pointerdown', e => { if (!e.button && e.target.closest('a,button:not(.ctl button),.n')) Son.jouer('clic'); });
})();
