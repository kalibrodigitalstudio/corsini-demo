// Pezzi in comune tra le pagine interne (catalogo, contatti, storia): logo, scorrimento morbido, barra, cursore, titoli che salgono.
import Lenis from 'https://cdn.jsdelivr.net/npm/lenis@1.3.4/+esm';

export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const eio = (k) => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
export const eout = (k) => 1 - Math.pow(1 - k, 3);
const OUT = 'cubic-bezier(.16,1,.3,1)';
export const anim = (el, kf, o) => reduce ? (Object.assign(el.style, kf[kf.length - 1]), { finished: Promise.resolve() }) : el.animate(kf, { fill: 'both', easing: OUT, ...o });

/* il logo vero: scacchiera 4x4 in prospettiva (stessa geometria della home) */
export const CELLS = (() => { const BL = [6, 47.5], BR = [74, 47.5], TR = [122, 14.5], TL = [64, 14.5], ys = [47.5, 39, 30.5, 22.5, 14.5];
  const pt = (u, r) => { const y = ys[r], t = (47.5 - y) / 33, L = BL[0] + (TL[0] - BL[0]) * t, R = BR[0] + (TR[0] - BR[0]) * t; return [L + (R - L) * u - 4, y - 12]; };
  const out = []; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) out.push({ r, c, red: (r + c) % 2 === 0, p: [pt(c / 4, r), pt((c + 1) / 4, r), pt((c + 1) / 4, r + 1), pt(c / 4, r + 1)] });
  return out; })();
const SPARK = '<path class="sp" d="M60 .5 L61 4 M56.5 2.3 L59.6 4.2 M63.8 2 L61.4 4.3 M54 5 L58 5.2"/>';
export const markSVG = () => CELLS.map((k) => `<path class="${k.red ? 'rd' : 'wh'}" d="M${k.p.map((q) => q[0].toFixed(2) + ' ' + q[1].toFixed(2)).join(' L')}Z"/>`).join('') + SPARK;
$$('.mark').forEach((m) => m.innerHTML = markSVG());

/* scorrimento morbido; virtualScroll lo può impostare la pagina (la storia lo usa per il film) */
export let gate = null; export const setGate = (f) => { gate = f; };
export const lenis = new Lenis({ duration: 1.15, smoothWheel: !reduce, virtualScroll: (d) => (gate ? gate(d) : true) });
window.__lenis = lenis;
(function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const id = a.getAttribute('href'); if (id.length < 2 || !$(id)) return; e.preventDefault(); lenis.scrollTo(id, { duration: 1.4, offset: -90 }); }));

/* barra: scura sulle sezioni scure */
const top = $('#top'), dark = () => $$('.dark');
function topState() { const d = dark().some((s) => { const r = s.getBoundingClientRect(); return r.top < 60 && r.bottom > 60; }); top?.classList.toggle('on-dark', d); }
lenis.on('scroll', topState); topState();

/* titoli che salgono riga per riga quando entrano */
export function reveal(root = document) {
  $$('h1 .ln > span, h2 .ln > span', root).forEach((s) => { if (!reduce) s.style.transform = 'translateY(140%)'; });
  $$('h1, h2', root).forEach((h) => { const sp = $$('.ln > span', h); if (!sp.length) return;
    new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); sp.forEach((s, i) => anim(s, [{ transform: 'translateY(140%)' }, { transform: 'none' }], { duration: 1200, delay: 120 + i * 100 })); }, { threshold: .2 }).observe(h); });
  $$('[data-in]', root).forEach((el, i) => { if (!reduce) el.style.opacity = 0;
    new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); anim(el, [{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 1000, delay: (+el.dataset.in || 0) * 90 }); }, { threshold: .1 }).observe(el); });
}

/* cursore: piccola piastrella a scacchi con l'anello che la segue */
(function cursor() { if (!matchMedia('(hover: hover) and (pointer: fine)').matches || reduce) return;
  const c = $('#cur'); if (!c) return; const dot = $('.dot', c), ring = $('.ring', c); document.documentElement.classList.add('has-cur');
  let x = -100, y = -100, rx = x, ry = y, seen = false;
  addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; if (!seen) { seen = true; rx = x; ry = y; } c.classList.remove('gone');
    const t = e.target; c.classList.toggle('on-link', !!t.closest('a, button, input, label')); c.classList.toggle('on-map', !t.closest('a, button') && !!t.closest('#map')); }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => c.classList.add('gone'));
  addEventListener('pointerdown', () => c.classList.add('down')); addEventListener('pointerup', () => c.classList.remove('down'));
  (function f() { rx += (x - rx) * .2; ry += (y - ry) * .2; dot.style.transform = `translate3d(${x}px,${y}px,0)`; ring.style.transform = `translate3d(${rx}px,${ry}px,0)`; requestAnimationFrame(f); })();
})();

/* fotogrammi su canvas: si caricano tutti (prima uno ogni 8), si decodificano prima di usarli, e tra due fotogrammi c'è una dissolvenza */
export const cover = (cv, img, fx = .5, fy = .5) => { const W = cv.width, H = cv.height, s = Math.max(W / img.width, H / img.height), w = img.width * s, h = img.height * s; return [(W - w) * fx, (H - h) * fy, w, h]; };
export class Seq {
  constructor(cv, srcs) {
    this.cv = cv; this.ctx = cv.getContext('2d'); this.srcs = srcs; this.imgs = []; this.bmp = new Map(); this.pend = new Set();
    this.target = 0; this.cur = 0; this.dirty = true; this.loaded = 0; this.dir = 1; this.prev = 0;
    // sui telefoni i fotogrammi decodificati sono più piccoli: meno memoria
    this.rw = innerWidth < 900 ? 960 : 0;
    new ResizeObserver(() => this.fit()).observe(cv); this.fit();
    // prima un fotogramma ogni 16, poi si riempie: si vede subito qualcosa. Nessuna attesa tra uno e l'altro.
    // poi si scaricano prima i fotogrammi dove il film sta andando (non sparsi su tutto il film)
    const N = srcs.length, req = new Uint8Array(N), coarse = []; for (let i = 0; i < N; i += 16) coarse.push(i); coarse.push(N - 1); let ci = 0;
    const pick = () => { while (ci < coarse.length) { const i = coarse[ci++]; if (!req[i]) return i; }
      const c = Math.round(this.target), dir = this.dir || 1;
      for (let d = 0; d < 120; d++) { const i = c + d * dir; if (i >= 0 && i < N && !req[i]) return i; }
      for (let d = 0; d < N; d++) for (const i of [c + d * dir, c - d * dir]) if (i >= 0 && i < N && !req[i]) return i;
      return -1; };
    const next = () => { const i = pick(); if (i < 0) return; req[i] = 1;
      fetch(srcs[i]).then((r) => r.ok ? r.blob() : null).then((b) => { if (b) { this.imgs[i] = b; this.loaded++; this.dirty = true; } next(); }, next); };
    for (let n = 0; n < 6; n++) next();
  }
  // pronto da disegnare (già decodificato) lì o accanto
  has(v) { const i = Math.round(v); return this.bmp.has(i) || this.bmp.has(i - 1) || this.bmp.has(i + 1); }
  fit() { const r = this.cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5); this.cv.width = Math.max(2, Math.round(r.width * d)); this.cv.height = Math.max(2, Math.round(r.height * d)); this.dirty = true; }
  // finestra di fotogrammi pronti: 56 avanti nella direzione del film, 10 dietro
  pump() {
    const c = Math.round(this.cur), N = this.srcs.length, AHEAD = 56, BACK = 10;
    if (Math.abs(this.target - this.cur) > .5) this.dir = this.target > this.cur ? 1 : -1; else if (c !== this.prev) this.dir = c > this.prev ? 1 : -1;
    this.prev = c;
    const lo = Math.max(0, this.dir > 0 ? c - BACK : c - AHEAD), hi = Math.min(N - 1, this.dir > 0 ? c + AHEAD : c + BACK);
    for (const [i, b] of this.bmp) if (i < lo - 8 || i > hi + 8) { b.close && b.close(); this.bmp.delete(i); }
    for (let d = 0; d <= AHEAD && this.pend.size < 4; d++) for (const i of d ? [c + d * this.dir, c - d * this.dir] : [c]) {
      if (this.pend.size >= 4 || i < lo || i > hi || this.bmp.has(i) || this.pend.has(i) || !this.imgs[i]) continue;
      this.pend.add(i);
      const opt = this.rw ? { resizeWidth: this.rw, resizeHeight: Math.round(this.rw * 9 / 16), resizeQuality: 'high' } : undefined;
      createImageBitmap(this.imgs[i], opt).then((b) => { this.pend.delete(i); const cc = Math.round(this.cur); if (Math.abs(i - cc) > AHEAD + 16) { b.close && b.close(); return; } b.__src = this.srcs[i]; this.bmp.set(i, b); this.dirty = true; }, () => this.pend.delete(i));
    }
  }
  // il fotogramma da disegnare: quello pronto più vicino; se nessuno è pronto vicino, l'immagine scaricata più vicina
  near(i) { const N = this.srcs.length; i = Math.max(0, Math.min(N - 1, i));
    for (let d = 0; d <= 6; d++) { if (this.bmp.has(i - d * this.dir)) return this.bmp.get(i - d * this.dir); if (this.bmp.has(i + d * this.dir)) return this.bmp.get(i + d * this.dir); }
    let best = null, bd = 1e9; for (const [k, b] of this.bmp) { const dd = Math.abs(k - i); if (dd < bd) { bd = dd; best = b; } } return best; }
  tick(dt) { this.pump(); const k = reduce ? 1 : 1 - Math.pow(1 - .12, dt / 16.7); this.cur += (this.target - this.cur) * k; if (Math.abs(this.target - this.cur) < .02) this.cur = this.target;
    const key = this.cur.toFixed(2); if (!this.dirty && key === this.key) return; this.key = key; this.dirty = false; this.draw(this.cur); }
  // tra due fotogrammi una dissolvenza, ma solo se tutti e due sono già pronti (niente decodifiche mentre si disegna)
  draw(v) { const i = Math.floor(v), f = v - i, a = this.near(i), b = f > .02 && this.bmp.has(i + 1) && this.bmp.has(i) ? this.bmp.get(i + 1) : null; if (!a) return;
    const c = this.ctx; c.globalAlpha = 1; c.drawImage(a, ...cover(this.cv, a)); if (b && b !== a) { c.globalAlpha = f; c.drawImage(b, ...cover(this.cv, b)); c.globalAlpha = 1; } }
}

/* tendina: dopo il clic su una sezione si chiude, così in alto restano le pagine */
document.querySelectorAll('.top .dd').forEach((dd) => { dd.querySelectorAll('.ddm a').forEach((a) => a.addEventListener('click', () => { a.blur(); dd.classList.add('shut'); })); dd.addEventListener('mouseleave', () => dd.classList.remove('shut')); });
