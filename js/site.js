/* Aquarium, barre des tâches, menu Démarrer, carte réseau, démonstration EDR et contact. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const attendre = ms => new Promise(r => setTimeout(r, calme() ? 0 : ms));
  const racine = document.documentElement, accueil = () => document.body.classList.contains('accueil');

  /* Le câble se branche, puis Windows annonce la connexion */
  let film = $('#film'); const bulle = $('.bulle'); let tBulle;
  const annoncer = force => { if (!force && (scrollY > 160 || !$('#demarrer').hidden || !$('.volume').hidden)) return; dire('Connecté au réseau', 'Accès Internet'); if (!force && window.Aquarium && !vu()) setTimeout(() => { if ($('#demarrer').hidden && $('.volume').hidden) dire('Le fond d’écran est vivant', 'Cliquez dessus pour nourrir les poissons, ou faites un clic droit.'); }, 5200); };
  const vu = () => { try { const v = sessionStorage.astuce; sessionStorage.astuce = 1; return v; } catch (_) { return true; } };
  const dire = (t, d) => { $('b', bulle).textContent = t; $('span', bulle).textContent = d; bulle.hidden = false; Son.jouer('avis'); clearTimeout(tBulle); tBulle = setTimeout(() => bulle.hidden = true, 6500); };
  const brancher = () => { if (verrouille() || racine.classList.contains('branche')) return; racine.classList.add('branche'); if (accueil()) annoncer(); };
  const verrouille = () => racine.classList.contains('verrouille');
  const jouer = () => { racine.classList.remove('branche'); bulle.hidden = true; const moi = film; film.currentTime = 0; const p = film.play(); if (p) p.catch(() => { if (film !== moi || verrouille()) return; film.poster = 'img/accueil.webp'; brancher(); }); setTimeout(() => { if (film === moi) brancher(); }, 4000); };
  /* le câble attend sur l'écran de verrouillage, et se branche quand on entre ; les autres pages ont le fond seul */
  const filmer = () => {
    if (!accueil()) { if (film) film.remove(); film = null; bulle.hidden = true; racine.classList.add('branche'); return; }
    if (!film) { film = document.createElement('video'); film.id = 'film'; film.muted = film.playsInline = true; film.preload = 'auto'; film.poster = 'img/accueil-debut.webp'; film.innerHTML = '<source src="img/accueil.mp4" type="video/mp4">'; $('.papier').prepend(film); racine.classList.remove('branche'); }
    if (!film.pret) { const v = film; v.pret = true; if (calme()) { v.innerHTML = ''; v.poster = 'img/accueil.webp'; v.load(); } else { v.addEventListener('timeupdate', () => { if (v.currentTime > 1.42) brancher(); }); v.addEventListener('ended', brancher); } }
    if (verrouille()) { bulle.hidden = true; racine.classList.remove('branche'); if (!calme()) { film.pause(); film.currentTime = 0; } }
    else if (!racine.classList.contains('branche')) calme() ? brancher() : jouer();
  };
  filmer();
  $('.reseau').onclick = () => { if (!film || calme()) return annoncer(true); scrollTo({ top: 0 }); setTimeout(jouer, scrollY > 200 ? 500 : 0); };
  bulle.onclick = () => bulle.hidden = true;
  addEventListener('scroll', () => { if (scrollY > 160) bulle.hidden = true; }, { passive: true });

  /* Fond vivant : poissons rendus dans Blender (24 poses de nage) et bulles de savon. Clic : nourrir les poissons ou éclater une bulle. Glisser : souffler des bulles. */
  (() => {
    const cv = $('#aquarium'), cx = cv.getContext('2d'), petit = innerWidth < 821, PX = 450, PY = 300, fige = calme();
    let L = 0, H = 0, z = 1, t0 = 0, souris = null;
    const taille = () => { z = Math.min(devicePixelRatio || 1, 1.5); L = innerWidth; H = innerHeight; cv.width = L * z; cv.height = H * z; };
    const h = (a, b) => a + Math.random() * (b - a);
    /* chaque image est décodée une seule fois, puis gardée prête à dessiner */
    const charger = src => { const o = { c: null }, i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d').drawImage(i, 0, 0); o.c = c; if (fige) peindre(0); }; i.src = src; return o; };
    const planches = {}; ['clown', 'bleu', 'jaune'].forEach(e => planches[e] = charger('img/poisson-' + e + '.webp')); const MAX = petit ? 7 : 14, miettes = [];
    const banc = petit ? ['clown', 'bleu', 'jaune', 'clown'] : ['clown', 'bleu', 'jaune', 'clown', 'bleu', 'clown', 'jaune'];
    const naitre = (e, i, dedans) => { /* un poisson sur trois nage dans sa bulle */ const p = banc.length < 2 ? 1 : i / (banc.length - 1), s = h(-1, 1) < 0 ? -1 : 1, l = (petit ? 74 : 104) + p * (petit ? 60 : 120); return { e, i, p, s, l, x: dedans ? Math.random() : s > 0 ? -.2 : 1.2, y: h(.08, .74), v: h(15, 25) + p * 16, a: h(0, 6), b: h(.25, .5), f: h(0, 24), elan: 0, c: s }; };
    /* le ciel : un avion qui traverse et des mouettes (16 poses de vol) */
    const avion = charger('img/avion.webp'), mouette = charger('img/mouette.webp');
    const envol = () => ({ x: -.15, y: h(.12, .2), v: h(26, 34), t: h(18, 30) }), nuee = Array.from({ length: petit ? 3 : 5 }, (_, i) => ({ dx: i * 46 + h(-10, 10), dy: Math.abs(i - 1) * 24 + h(-8, 8), f: h(0, 16), k: h(.8, 1.15) })); let av = { x: petit ? .3 : .52, y: .17, v: 30, t: 0 }, vol = { x: petit ? .55 : .62, y: .3, a: 0, s: 1 };
    const cieux = dt => {
      if (av.t > 0) av.t -= dt; else { av.x += av.v * dt / L; const l = petit ? 84 : 132, y = (av.y - av.x * .1) * H; if (avion.c) { cx.globalAlpha = .96; cx.drawImage(avion.c, av.x * L - l / 2, y, l, l * avion.c.height / avion.c.width); } if (av.x > 1.15) av = envol(); }
      vol.a += dt; vol.x += vol.s * 24 * dt / L; if (vol.x > 1.2 || vol.x < -.35) { vol.s *= -1; vol.y = h(.16, .34); }
      if (mouette.c) nuee.forEach((m, i) => { const plane = Math.sin(vol.a * .5 + i * 1.7) > .45; m.f = plane && Math.abs(m.f - 1.5) < .6 ? m.f : (m.f + dt * 17 * m.k) % 16; const n = Math.floor(m.f), l = (petit ? 40 : 54) * m.k, x = vol.x * L - vol.s * m.dx, y = vol.y * H + m.dy + Math.sin(vol.a * .7 + i) * 9; cx.save(); cx.globalAlpha = 1; cx.translate(x, y); cx.scale(vol.s, 1); cx.drawImage(mouette.c, (n % 4) * 300, Math.floor(n / 4) * 243, 300, 243, -l / 2, -l * .405, l, l * .81); cx.restore(); });
      cx.globalAlpha = 1;
    };
    let poissons = null; try { poissons = JSON.parse(sessionStorage.poissons); } catch (_) {}
    if (!Array.isArray(poissons) || poissons.length < banc.length || poissons.length > MAX) poissons = banc.map((e, i) => naitre(e, i, true));
    addEventListener('pagehide', () => { try { sessionStorage.poissons = JSON.stringify(poissons); } catch (_) {} });

    /* une bulle : bord irisé, fenêtre de lumière en haut, rebond en bas */
    const bulleImg = document.createElement('canvas'); bulleImg.width = bulleImg.height = 200;
    { const b = bulleImg.getContext('2d'); let g;
      g = b.createRadialGradient(100, 100, 50, 100, 100, 97); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.62, 'rgba(210,238,255,.10)'); g.addColorStop(.9, 'rgba(225,245,255,.42)'); g.addColorStop(.975, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); b.fillStyle = g; b.fillRect(0, 0, 200, 200);
      b.globalCompositeOperation = 'source-atop'; g = b.createConicGradient(.6, 100, 100); [['255,120,190', 0], ['255,225,120', .18], ['120,255,190', .36], ['90,190,255', .56], ['190,130,255', .78], ['255,120,190', 1]].forEach(([k, o]) => g.addColorStop(o, 'rgba(' + k + ',.34)')); b.fillStyle = g; b.fillRect(0, 0, 200, 200); b.globalCompositeOperation = 'source-over';
      b.save(); b.translate(66, 54); b.rotate(-.7); b.filter = 'blur(2px)'; g = b.createLinearGradient(0, -14, 0, 14); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,.25)'); b.fillStyle = g; b.beginPath(); b.ellipse(0, 0, 27, 12, 0, 0, 7); b.fill(); b.restore();
      b.save(); b.filter = 'blur(3px)'; b.strokeStyle = 'rgba(255,255,255,.6)'; b.lineWidth = 5; b.beginPath(); b.arc(100, 100, 80, .45, 1.25); b.stroke(); b.restore(); }
    const souffler = d => { const r = h(0, 1) ** 2 * (petit ? 30 : 46) + 7; return { r, x: Math.random(), y: d ? h(0, 1) : 1.1, v: h(12, 24) + r * .35, a: h(0, 6), k: h(.5, 1.1), o: h(.65, 1), mort: 0 }; };
    const bulles = Array.from({ length: petit ? 8 : 15 }, () => souffler(true));

    const poisson = (p, dt) => {
      const im = planches[p.e].c; p.a += dt * p.b; p.elan = Math.max(0, p.elan - dt * 1.4);
      const y = p.y * H + Math.sin(p.a) * 22 + Math.sin(p.a * .43) * 16, x = p.x * L; let proie = null, dm = 1e9;
      for (const m of miettes) { const q = Math.hypot(m.x - x, m.y - y); if (q < dm) { dm = q; proie = m; } }
      if (!proie && souris && Math.hypot(souris[0] - x, souris[1] - y) < 110 && !p.elan) p.elan = 1.6;
      let v = p.v * (1 + p.elan * 4);
      if (proie) { const dx = proie.x - x, dy = proie.y - y, bouche = p.l * .36; if (Math.abs(dx) > bouche * .8) p.s = Math.sign(dx); v = Math.abs(dx) > bouche * .7 ? p.v * 4.5 : 0; p.y += Math.max(-1, Math.min(1, dy / 60)) * 130 * dt / H; if (Math.abs(dx) < bouche + 10 && Math.abs(dy) < p.l * .14 + 6) { miettes.splice(miettes.indexOf(proie), 1); Son.jouer('manger'); } }
      else if (p.y > .76) p.y -= dt * .04; else if (p.y < .06) p.y += dt * .04;
      p.c = (p.c || p.s) + (p.s - (p.c || p.s)) * Math.min(1, dt * 7);
      p.x += p.s * v * dt / L; p.f = (p.f + dt * (11 + v * .16)) % 24;
      if ((p.s > 0 && p.x * L > L + p.l) || (p.s < 0 && p.x * L < -p.l)) Object.assign(p, naitre(p.e, p.i, false));
      if (!im) return;
      const n = Math.floor(p.f), l = p.l, k = l * PY / PX;
      cx.save(); cx.translate(x, y); cx.rotate(Math.cos(p.a) * .09 * p.s); cx.scale(Math.abs(p.c) < .12 ? .12 * p.s : p.c, 1); cx.globalAlpha = .8 + .2 * p.p; cx.drawImage(im, (n % 6) * PX, Math.floor(n / 6) * PY, PX, PY, -l / 2, -k / 2, l, k); cx.restore();
      if (p.i % 3 === 1) { const r = l * .64, w = 1 + Math.sin(p.a * 2.3) * .02; cx.globalAlpha = 1; cx.drawImage(bulleImg, x - r * w, y - r / w, r * 2 * w, r * 2 / w); }
    };
    const bulleD = (b, i, dt) => {
      b.a += dt * b.k; b.y -= b.v * dt / H; const x = b.x * L + Math.sin(b.a) * (6 + b.r * .3), y = b.y * H;
      if (b.mort) { b.mort += dt * 5; if (b.mort >= 2) { bulles[i] = b.jouet ? null : souffler(false); return; } cx.globalAlpha = 2 - b.mort; cx.strokeStyle = '#fff'; cx.lineWidth = 1.5; for (let q = 0; q < 9; q++) { const a = q * .7, u = b.r * (.75 + b.mort * .35); cx.beginPath(); cx.moveTo(x + Math.cos(a) * u, y + Math.sin(a) * u); cx.lineTo(x + Math.cos(a) * (u + 5), y + Math.sin(a) * (u + 5)); cx.stroke(); } return; }
      if (y < -b.r * 2) { bulles[i] = b.jouet ? null : souffler(false); return; }
      const w = 1 + Math.sin(b.a * 2.3) * .035; cx.globalAlpha = b.o; cx.drawImage(bulleImg, x - b.r * w, y - b.r / w, b.r * 2 * w, b.r * 2 / w);
    };
    const miette = (m, i, dt) => { m.t += dt; m.y += m.v * dt; m.x += Math.sin(m.t * 2 + m.k) * 9 * dt; if (m.y > H - 50 || m.t > 26) { miettes.splice(i, 1); return; } cx.globalAlpha = Math.min(1, (26 - m.t) / 2); cx.fillStyle = m.c; cx.strokeStyle = 'rgba(70,30,0,.55)'; cx.lineWidth = 1; cx.beginPath(); cx.ellipse(m.x, m.y, m.r, m.r * .72, m.k + m.t, 0, 7); cx.fill(); cx.stroke(); };
    const peindre = dt => { cx.setTransform(z, 0, 0, z, 0, 0); cx.clearRect(0, 0, L, H); cieux(dt); const m = poissons.length >> 1; poissons.slice(0, m).forEach(p => poisson(p, dt)); for (let i = bulles.length; i--;) { bulleD(bulles[i], i, dt); if (!bulles[i]) bulles.splice(i, 1); } for (let i = miettes.length; i--;) miette(miettes[i], i, dt); poissons.slice(m).forEach(p => poisson(p, dt)); cx.globalAlpha = 1; };
    const boucle = t => { peindre(Math.min(.05, (t - t0) / 1000 || 0)); t0 = t; requestAnimationFrame(boucle); };
    taille(); addEventListener('resize', () => { taille(); if (fige) peindre(0); });
    if (fige) { peindre(0); return; }
    requestAnimationFrame(boucle);
    const hors = '.fen,.taches,.demarrer,dialog,.bulle,.volume,.menu-bureau,.v-carte';
    const nourrir = (x, y) => { Son.jouer('miettes'); for (let i = 0; i < 6 && miettes.length < 40; i++) miettes.push({ x: x + h(-26, 26), y: y + h(-14, 14), v: h(16, 30), r: h(3, 5), k: h(0, 6), t: 0, c: ['#ffb347', '#ff8a3c', '#ffd76a', '#e8622c'][i % 4] }); };
    const jouet = (x, y, r) => { if (bulles.length < 110) bulles.push({ ...souffler(true), r, x: x / L, y: y / H, a: 0, v: h(26, 46) + r * .4, jouet: 1 }); };
    const eclater = (x, y) => { let n = 0; bulles.forEach(b => { if (!b.mort && Math.hypot(b.x * L + Math.sin(b.a) * (6 + b.r * .3) - x, b.y * H - y) < b.r + 10) { b.mort = .01; n++; Son.jouer('bulle', b.r); } }); return n; };
    window.Aquarium = { nourrir, place: () => poissons.length < MAX, bulles: (x, y) => { for (let i = 0; i < 16; i++) setTimeout(() => { jouet(x + h(-46, 46), y + h(-30, 30), h(7, 34)); if (i % 3 === 0) Son.jouer('souffler'); }, i * 55); }, ajouter: (x, y) => { if (poissons.length >= MAX) return; const p = naitre(['clown', 'bleu', 'jaune'][poissons.length % 3], 1 + 3 * Math.floor(Math.random() * 2), true); p.x = x / L; p.y = y / H; p.a = 0; poissons.push(p); Son.jouer('souffler'); }, etat: () => ({ poissons: poissons.length, miettes: miettes.length, bulles: bulles.length }) };
    /* clic : une bulle éclate, sinon à manger ; glisser à la souris : bulles */
    let appui = null;
    document.addEventListener('pointerdown', e => { appui = !e.button && !e.target.closest(hors) ? { x: e.clientX, y: e.clientY, n: 0, souris: e.pointerType === 'mouse', menu: !!$('.menu-bureau:not([hidden]),.demarrer:not([hidden]),.volume:not([hidden])') } : null; }, true);
    addEventListener('pointermove', e => { if (!appui || !appui.souris) return; if (Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > 24) { appui.x = e.clientX; appui.y = e.clientY; appui.n++; jouet(e.clientX, e.clientY, h(6, 26)); if (appui.n % 3 === 1) Son.jouer('souffler'); } }, { passive: true });
    addEventListener('pointercancel', () => appui = null);
    addEventListener('pointerup', e => { const a = appui; appui = null; if (!a || a.n || a.menu || Math.hypot(e.clientX - a.x, e.clientY - a.y) > 12) return; if (!eclater(e.clientX, e.clientY)) nourrir(e.clientX, e.clientY); });
    addEventListener('pointermove', e => souris = e.pointerType === 'mouse' && !e.target.closest(hors) ? [e.clientX, e.clientY] : null, { passive: true });
  })();

  /* Horloge */
  const h = $('.zone time'), heure = () => { const d = new Date(); h.dateTime = d.toISOString(); h.innerHTML = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + '<br>' + d.toLocaleDateString('fr-FR'); }; heure(); setInterval(heure, 15000);

  /* Barre des tâches : reflet qui suit la souris, */
  const liens = $$('.taches nav a');
  liens.forEach(a => a.addEventListener('pointermove', e => a.style.setProperty('--x', e.offsetX + (e.target === a ? 0 : e.target.offsetLeft - a.offsetLeft) + 'px')));

  /* Menu Démarrer */
  const dem = $('#demarrer'), orbe = $('.orbe'), cherche = $('input[type=search]', dem);
  const filtrer = () => { const q = cherche.value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); let n = 0; $$('li', dem).forEach(li => { const ok = q ? li.textContent.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q) : !li.classList.contains('cache'); li.hidden = !ok; n += ok; }); $('.rien', dem).hidden = n > 0; };
  const demarrer = o => { dem.hidden = !o; bulle.hidden = true; orbe.setAttribute('aria-expanded', o); if (o) { cherche.value = ''; filtrer(); if (matchMedia('(pointer:fine)').matches) cherche.focus(); } };
  orbe.onclick = () => demarrer(dem.hidden); cherche.oninput = filtrer;
  cherche.onkeydown = e => { if (e.key === 'Enter') { const a = $('li:not([hidden]) a', dem); if (a) a.click(); } };
  document.addEventListener('click', e => { if (!dem.hidden && !e.target.closest('.orbe') && (!dem.contains(e.target) || e.target.closest('a'))) demarrer(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !dem.hidden) { demarrer(false); orbe.focus(); } });

  /* Captures agrandies */
  const boite = document.createElement('dialog'); boite.className = 'visionneuse'; boite.innerHTML = '<div class="barre-titre"><span class="nom-f">Visionneuse de photos</span><span class="ctl"><button type="button" class="fermer" aria-label="Fermer"></button></span></div><img alt="">'; document.body.append(boite); boite.onclick = () => boite.close();
  document.addEventListener('click', e => { const a = e.target.closest('.capture'); if (!a || e.ctrlKey || e.metaKey) return; e.preventDefault(); const i = $('img', boite); i.src = a.href; i.alt = $('img', a).alt; boite.showModal(); });

  /* Ce qui dépend de la page affichée */
  const contenu = () => {
  $$('.sources a').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });

  /* Carte du réseau ADA, d'après le schéma de conception */
  if ($('#carte')) {
  const N = {
    dhcp: [90, 78, 'srv-dns-dhcp', '192.168.1.10', 'Windows. Donne les adresses IP (DHCP) et traduit les noms de machines (DNS).'],
    sup: [215, 78, 'srv-supervision', '192.168.1.13', 'Debian avec Nagios. Surveille les services et alerte en cas de problème.'],
    data: [335, 78, 'srv-data', '192.168.1.12', 'Windows avec SQL Server. Stocke les données de l’entreprise.'],
    web: [475, 78, 'srv-web', '192.168.1.11', 'Debian avec Apache et PHP. Placé en DMZ, isolé du réseau interne.'],
    proxy: [590, 78, 'srv-proxy', '', 'pfSense. Filtre les échanges avec Internet.'],
    fw: [335, 178, 'pare-feu', '', 'Sépare le réseau des serveurs, la DMZ et l’accès des agences.'],
    bord: [590, 178, 'routeur Internet', '', 'Relie la DMZ du siège à Internet.'],
    net: [765, 178, 'Internet', '', 'Par là passent les visiteurs du site web.'],
    vpn: [160, 208, 'srv-vpn', '192.168.1.14', 'pfSense avec IPsec. Chiffre les échanges entre les agences et le siège.'],
    tunnel: [335, 298, 'tunnel VPN', '', 'Les données traversent Internet, mais chiffrées.'],
    rma: [245, 388, 'routeur Mâcon', '', 'Porte de sortie de l’agence de Mâcon.'],
    mac: [95, 388, 'poste-Macon1', '', 'Poste de l’agence de Mâcon. C’est d’ici que part le paquet.'],
    rch: [565, 388, 'routeur Chalon', '', 'Porte de sortie de l’agence de Chalon-sur-Saône.'],
    cha: [715, 388, 'poste-Chalon1', '', 'Poste de l’agence de Chalon-sur-Saône.']
  };
  const E = [['dhcp', 'fw'], ['sup', 'fw'], ['data', 'fw'], ['web', 'fw'], ['proxy', 'bord'], ['web', 'proxy'], ['bord', 'net'], ['fw', 'vpn'], ['vpn', 'tunnel'], ['tunnel', 'rma'], ['tunnel', 'rch'], ['rma', 'mac'], ['rch', 'cha']];
  const carte = $('#carte'), info = $('#carte-info'), log = $('#carte-log');
  carte.innerHTML = `<svg viewBox="0 0 850 446" role="group" aria-label="Carte du réseau"><rect class="zone" x="14" y="14" width="666" height="232"/><text class="zt" x="26" y="36">Siège central</text><rect class="zone" x="14" y="334" width="318" height="98"/><text class="zt" x="26" y="426">Agence de Mâcon</text><rect class="zone" x="478" y="334" width="318" height="98"/><text class="zt" x="490" y="426">Agence de Chalon</text>${E.map(([a, b]) => `<path class="fil" data-e="${a}-${b}" d="M${N[a][0]} ${N[a][1]}L${N[b][0]} ${N[b][1]}"/>`).join('')}${Object.entries(N).map(([k, [x, y, n]]) => { const w = n.length * 6.9 + 22; return `<g class="n" data-n="${k}" tabindex="0" role="button" aria-label="${n}"><rect class="f" x="${x - w / 2}" y="${y - 17}" width="${w}" height="34"/><rect class="b" x="${x - w / 2 + 2}" y="${y - 15}" width="${w - 4}" height="14"/><text x="${x}" y="${y + 5}">${n}</text></g>`; }).join('')}<rect class="paquet" x="-9" y="-9" width="18" height="18" rx="9" visibility="hidden"/></svg>`;
  const paquet = $('.paquet', carte); let tour = 0;
  function chemin(a, b) { const v = { [a]: null }, q = [a]; while (q.length) { const n = q.shift(); if (n === b) break; for (const [x, y] of E) { const m = x === n ? y : y === n ? x : 0; if (m && !(m in v)) { v[m] = n; q.push(m); } } } const c = []; for (let n = b; n; n = v[n]) c.unshift(n); return c; }
  async function envoyer(cible) {
    const moi = ++tour, n = N[cible];
    $$('.fil.on', carte).forEach(e => e.classList.remove('on')); $$('.n', carte).forEach(e => e.classList.toggle('ici', e.dataset.n === cible));
    info.innerHTML = '<h3></h3><p></p>'; $('h3', info).textContent = n[2]; $('p', info).textContent = n[4] + (n[3] ? ` Adresse prévue : ${n[3]}.` : '');
    log.textContent = `C:\\>tracert ${n[2]}\n`;
    if (cible === 'mac') { log.textContent += 'Vous êtes déjà sur ce poste.'; paquet.setAttribute('visibility', 'hidden'); return; }
    const c = chemin('mac', cible); paquet.setAttribute('visibility', 'visible');
    for (let i = 1; i < c.length; i++) {
      const a = N[c[i - 1]], b = N[c[i]]; $(`[data-e="${c[i - 1]}-${c[i]}"],[data-e="${c[i]}-${c[i - 1]}"]`, carte).classList.add('on');
      const an = paquet.animate([{ transform: `translate(${a[0]}px,${a[1] - 24}px)` }, { transform: `translate(${b[0]}px,${b[1] - 24}px)` }], { duration: calme() ? 1 : 400, easing: 'ease-in-out', fill: 'forwards' });
      await Promise.race([an.finished.catch(() => {}), new Promise(r => setTimeout(r, 520))]); if (moi !== tour) return; log.textContent += ` ${i}  ${b[2]}\n`;
    }
    log.textContent += `Paquet arrivé en ${c.length - 1} ${c.length > 2 ? 'sauts' : 'saut'}.`;
  }
  carte.addEventListener('click', e => { const n = e.target.closest('.n'); if (n) envoyer(n.dataset.n); });
  carte.addEventListener('keydown', e => { const n = e.target.closest('.n'); if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); envoyer(n.dataset.n); } });
  new IntersectionObserver((v, o) => { if (v.some(e => e.isIntersecting)) { o.disconnect(); envoyer('web'); } }, { threshold: .4 }).observe(carte);
  }

  /* Antivirus ou EDR */
  if ($('#edr')) {
  const F = [['facture.exe', 'Virus déjà connu', 1, 1], ['facture_v2.exe', 'Le même, modifié (polymorphe)', 0, 1], ['script en mémoire', 'Aucun fichier sur le disque (fileless)', 0, 1], ['mise_a_jour.exe', 'Ransomware encore inconnu', 0, 1], ['rapport.docx', 'Document normal', 2, 2]];
  const edr = $('#edr');
  edr.innerHTML = `<p class="boutons"><button class="btn" data-m="2">Analyser avec l’antivirus</button><button class="btn principal" data-m="3">Analyser avec l’EDR</button></p><ul>${F.map(f => `<li><span><b>${f[0]}</b>${f[1]}</span><span class="res">En attente</span></li>`).join('')}</ul><output>Exemple simplifié : cinq éléments, dont quatre menaces.</output>`;
  edr.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; const m = +b.dataset.m, bs = $$('button', edr), li = $$('li', edr), o = $('output', edr);
    bs.forEach(x => x.disabled = true); li.forEach(x => { x.className = ''; $('.res', x).textContent = 'En attente'; }); o.textContent = m === 2 ? 'Comparaison avec les signatures connues…' : 'Observation du comportement…';
    for (let i = 0; i < F.length; i++) { li[i].className = 'scan'; await attendre(440); const r = F[i][m]; li[i].className = r === 1 ? 'bloque' : r ? '' : 'rate'; $('.res', li[i]).textContent = r === 1 ? 'Bloqué' : r ? 'Sain' : 'Non détecté'; }
    o.textContent = m === 2 ? '1 menace bloquée sur 4. Les trois autres n’ont pas de signature connue.' : '4 menaces bloquées sur 4 dans cet exemple, grâce à leur comportement.'; bs.forEach(x => x.disabled = false); b.focus({ preventScroll: true });
  });
  }

  /* Contact : la barre de progression passe au vert, puis la messagerie s'ouvre */
  const form = $('#message');
  if (form) form.onsubmit = async e => { e.preventDefault(); const f = new FormData(form), p = $('.progres'); p.hidden = false; $('#etat').textContent = ''; await attendre(900); p.hidden = true; const qui = (f.get('prenom') + ' ' + f.get('nom')).trim(), objet = 'Message de ' + qui, corps = f.get('texte') + '\n\n' + qui + '\n' + f.get('mail'), E = encodeURIComponent, s = $('.secours'), b = $('button', s);
    $('a', s).href = 'https://mail.google.com/mail/?view=cm&fs=1&to=maarouf.badereddine@gmail.com&su=' + E(objet) + '&body=' + E(corps); s.hidden = false;
    b.onclick = async () => { try { await navigator.clipboard.writeText(corps); b.textContent = 'Message copié'; } catch (_) { b.textContent = 'Copie impossible'; } setTimeout(() => b.textContent = 'Copier le message', 1600); };
    $('#etat').textContent = 'Votre messagerie s’ouvre avec le message prêt : il reste à l’envoyer. Si rien ne s’ouvre :';
    location.href = 'mailto:maarouf.badereddine@gmail.com?subject=' + E(objet) + '&body=' + E(corps); };
  $$('[data-copier]').forEach(b => b.onclick = async () => { const t = 'Copier'; try { await navigator.clipboard.writeText(b.dataset.copier); b.textContent = 'Copié'; } catch (_) { b.textContent = 'À copier à la main'; } setTimeout(() => b.textContent = t, 1600); });
  };
  contenu();
  window.Page = Object.assign(window.Page || {}, { contenu, film: filmer });
})();
