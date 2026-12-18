/* Explore Logistics Inc — shared site behaviour (nav, reveals, toast, copy) */
window.EX = window.EX || {};
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const nav = $('#nav'), burger = $('#burger');

  const onScroll = () => nav && nav.classList.toggle('is-scrolled', scrollY > 20);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  if (burger) {
    const set = open => { document.documentElement.classList.toggle('menu-open', open); document.body.classList.toggle('menu-open', open); burger.setAttribute('aria-expanded', open); burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); };
    burger.addEventListener('click', () => set(!document.body.classList.contains('menu-open')));
    document.querySelectorAll('#mobile a').forEach(a => a.addEventListener('click', () => set(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
  }

  /* reveal on scroll */
  const els = document.querySelectorAll('.rv, [data-bars]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    els.forEach(el => io.observe(el));
  } else els.forEach(el => el.classList.add('is-in'));

  document.querySelectorAll('[data-year]').forEach(n => n.textContent = new Date().getFullYear());

  /* toast + clipboard */
  let t;
  EX.toast = msg => { const n = $('#toast'); if (!n) return; n.textContent = msg; n.classList.add('is-on'); clearTimeout(t); t = setTimeout(() => n.classList.remove('is-on'), 2600); };
  EX.copy = async text => {
    try { await navigator.clipboard.writeText(text); return true; }
    catch { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} ta.remove(); return ok; }
  };
})();
