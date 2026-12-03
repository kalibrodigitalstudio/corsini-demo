// Menu del telefono, comune a tutte le pagine (03/12). Il pannello sta direttamente sotto <body>
// (la barra ha backdrop-filter: dentro di lei un fixed non coprirebbe lo schermo).
// La pagina può esporre window.__lenis (per fermare lo scorrimento) e window.__goto(id) (per le sezioni della home).
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const top = document.getElementById('top');
const onHome = !!document.getElementById('mestiere');
const page = (location.pathname.split('/').pop() || 'home.html').replace('index.html', 'home.html');
const H = (id) => (onHome ? '' : 'home.html') + id;
const ITEMS = [
  [onHome ? '#hero' : 'home.html', 'Home', 'la sala mostre', onHome],
  [H('#mestiere'), 'Come lavoriamo', 'dalla scelta alla posa'],
  ['catalogo.html', 'Catalogo', '130 collezioni', page === 'catalogo.html'],
  [H('#lavori'), 'I lavori', 'case vere'],
  ['storia.html', 'La storia', 'dal 1953', page === 'storia.html'],
  ['contatti.html', 'Contatti', 'passa a trovarci', page === 'contatti.html'],
];
if (top) {
  const b = document.createElement('button');
  b.className = 'burger'; b.type = 'button'; b.setAttribute('aria-label', 'Apri il menu'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'mm');
  b.innerHTML = '<span></span><span></span>';
  top.appendChild(b);

  const NC = 5, mm = document.createElement('div');
  mm.className = 'mm'; mm.id = 'mm'; mm.setAttribute('role', 'dialog'); mm.setAttribute('aria-modal', 'true'); mm.setAttribute('aria-label', 'Menu'); mm.inert = true;
  mm.innerHTML = `<div class="mm-bg">${'<i></i>'.repeat(NC)}</div><div class="mm-in">
    <nav class="mm-nav" aria-label="Menu">${ITEMS.map(([h, t, s, here]) => `<a href="${h}"${here ? ' class="here" aria-current="page"' : ''}><span class="t">${t}</span><em>${s}</em></a>`).join('')}</nav>
    <div class="mm-foot"><a class="btn" href="contatti.html">Richiedi un preventivo <i></i></a>
      <div class="row"><a href="tel:+390307364273">Chiama</a><a href="https://www.google.com/maps/dir/?api=1&destination=Corsini+Ceramiche+Via+per+Calepio+214+Capriolo" target="_blank" rel="noopener">Come arrivare</a></div>
      <p>Via per Calepio 214, Capriolo (BS) · lunedì – sabato<br>8:00 – 12:30 e 14:00 – 19:30</p></div></div>`;
  document.body.appendChild(mm);
  const cols = [...mm.querySelectorAll('.mm-bg i')], links = [...mm.querySelectorAll('.mm-nav a')], foot = mm.querySelector('.mm-foot');
  const setCs = () => mm.style.setProperty('--cs', `${innerWidth / NC / 2}px`); setCs(); addEventListener('resize', setCs);
  const ease = 'cubic-bezier(.16,1,.3,1)', eio = 'cubic-bezier(.7,0,.2,1)';
  let open = false, busy = null;
  const anim = (el, kf, o) => el.animate(kf, { fill: 'both', ...o });
  function show() {
    open = true; mm.classList.add('on'); mm.inert = false; mm.removeAttribute('aria-hidden'); top.classList.add('mm-open');
    b.setAttribute('aria-expanded', 'true'); b.setAttribute('aria-label', 'Chiudi il menu');
    document.documentElement.classList.add('mm-lock'); window.__lenis?.stop();
    if (reduce) { anim(mm, [{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); cols.forEach((c) => c.style.transform = 'none'); return; }
    mm.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    cols.forEach((c, k) => anim(c, [{ transform: 'translateY(calc(-100% - var(--cs)))' }, { transform: 'translateY(0)' }], { duration: 760, delay: Math.abs(k - (NC - 1) / 2) * 55, easing: eio }));
    links.forEach((a, k) => { const t = a.children; anim(t[0], [{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 900, delay: 360 + k * 50, easing: ease });
      anim(t[1], [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 460 + k * 50, easing: ease }); });
    anim(foot, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 800, delay: 640, easing: ease });
    setTimeout(() => open && links[0].focus({ preventScroll: true }), 420);
  }
  function hide(then) {
    if (!open) { then?.(); return; } open = false; top.classList.remove('mm-open');
    b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', 'Apri il menu');
    const done = () => { mm.classList.remove('on'); mm.inert = true; document.documentElement.classList.remove('mm-lock'); window.__lenis?.start(); then?.(); };
    if (reduce) { done(); return; }
    links.forEach((a) => [...a.children].forEach((s) => anim(s, [{ opacity: 1 }, { opacity: 0 }], { duration: 180 })));
    anim(foot, [{ opacity: 1 }, { opacity: 0 }], { duration: 180 });
    Promise.all(cols.map((c, k) => anim(c, [{ transform: 'translateY(0)' }, { transform: 'translateY(calc(-100% - var(--cs)))' }], { duration: 560, delay: 120 + Math.abs(k - (NC - 1) / 2) * 40, easing: eio }).finished)).then(done);
  }
  b.addEventListener('click', () => { if (open) { hide(); b.focus(); } else show(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { hide(); b.focus(); } });
  links.forEach((a) => a.addEventListener('click', (e) => {
    const h = a.getAttribute('href');
    if (h.startsWith('#')) { e.preventDefault(); hide(() => (window.__goto ? window.__goto(h) : document.querySelector(h)?.scrollIntoView())); return; }
    if (a.classList.contains('here')) { e.preventDefault(); hide(); return; }
  }));
  // se si allarga la finestra oltre il telefono il menu si chiude
  matchMedia('(max-width: 960px)').addEventListener('change', (e) => { if (!e.matches && open) hide(); });
}
