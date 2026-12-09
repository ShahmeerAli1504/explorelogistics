/* Explore Logistics Inc — animated lanes map (home page hero + "Where we run")
   Lanes radiate from Reno. Edit LANES to change which cities are drawn. */
(() => {
  const LANES = ['Clackamas, OR', 'Fairfield, CA', 'Los Angeles, CA', 'Las Vegas, NV', 'Salt Lake City, UT', 'Phoenix, AZ',
    'Houston, TX', 'San Antonio, TX', 'Omaha, NE', 'Des Moines, IA', 'Kansas City, MO', 'Chicago, IL', 'Cincinnati, OH',
    'Nashville, TN', 'Atlanta, GA', 'Charlotte, NC', 'Newark, NJ'];
  const INSPECTED = ['NV', 'AZ', 'CA', 'IL', 'MO', 'NE', 'GA', 'IA', 'NJ', 'NC', 'TN', 'UT'];

  const C = (window.EX_CITIES || []).map(c => ({ name: `${c[0]}, ${c[1]}`, st: c[1], lat: c[2], lon: c[3] }));
  if (!C.length) return;
  const byName = new Map(C.map(c => [c.name, c]));
  const rad = d => d * Math.PI / 180;
  const proj = (lat, lon) => { const l = lon + 96; return [l * Math.cos(rad(lat)), -lat + 0.0016 * l * l]; };
  const P = C.map(c => proj(c.lat, c.lon)), xs = P.map(p => p[0]), ys = P.map(p => p[1]);
  const bx = [Math.min(...xs), Math.max(...xs)], by = [Math.min(...ys), Math.max(...ys)];
  const W = 1000, H = 600, pad = 50;
  const k = Math.min((W - pad * 2) / (bx[1] - bx[0]), (H - pad * 2) / (by[1] - by[0]));
  const ox = (W - (bx[1] - bx[0]) * k) / 2, oy = (H - (by[1] - by[0]) * k) / 2;
  const XY = c => { const p = proj(c.lat, c.lon); return [ox + (p[0] - bx[0]) * k, oy + (p[1] - by[0]) * k]; };
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (tag, a, parent) => { const n = document.createElementNS(NS, tag); for (const x in a) n.setAttribute(x, a[x]); parent.appendChild(n); return n; };
  const reno = byName.get('Reno, NV'), [rx, ry] = XY(reno);
  const curve = (b) => { const [x2, y2] = XY(b); const d = Math.hypot(x2 - rx, y2 - ry); return `M${rx},${ry} Q${(rx + x2) / 2},${(ry + y2) / 2 - d * .2} ${x2},${y2}`; };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('[data-lanes-map]').forEach(svg => {
    const hero = svg.dataset.lanesMap === 'hero';
    if (hero) { svg.setAttribute('viewBox', '-520 -60 1540 720'); svg.setAttribute('preserveAspectRatio', 'xMaxYMid meet'); }
    const grid = mk('g', { class: 'map-grid' }, svg);
    for (let i = 1; i < 10; i++) mk('line', { x1: -400, x2: 1100, y1: i * H / 10, y2: i * H / 10 }, grid);
    for (let i = -6; i < 16; i++) mk('line', { y1: -40, y2: 700, x1: i * W / 16, x2: i * W / 16 }, grid);
    C.forEach(c => { const [x, y] = XY(c); mk('circle', { cx: x, cy: y, r: 3.2, class: 'map-city' + (INSPECTED.includes(c.st) ? ' on' : '') }, svg); });
    const paths = {};
    LANES.forEach(n => { const b = byName.get(n); if (b) paths[n] = mk('path', { d: curve(b), class: 'map-lane' }, svg); });
    mk('circle', { cx: rx, cy: ry, r: 9, class: 'map-pulse' }, svg);
    mk('circle', { cx: rx, cy: ry, r: 7, class: 'map-home' }, svg);
    const lbl = hero ? null : mk('text', { x: rx - 16, y: ry + 5, 'text-anchor': 'end', class: 'map-label' }, svg); if (lbl) lbl.textContent = 'Reno';
    const truck = mk('circle', { r: 6, class: 'map-truck' }, svg);
    const dest = mk('text', { class: 'map-label', style: hero ? 'display:none' : '' }, svg);

    let hot = hero ? null : 'Clackamas, OR', t0 = performance.now(), order = Object.keys(paths), idx = 0;
    const setHot = n => {
      Object.entries(paths).forEach(([k2, p]) => p.classList.toggle('hot', k2 === n));
      hot = n; t0 = performance.now();
      const b = byName.get(n); if (!b) return; const [x, y] = XY(b);
      const right = x < W - 200; dest.setAttribute('x', right ? x + 14 : x - 14); dest.setAttribute('y', y - 10); dest.setAttribute('text-anchor', right ? 'start' : 'end'); dest.textContent = n.split(',')[0];
    };
    if (hero) setHot(order[0]); else setHot(hot);
    const tick = now => {
      const p = paths[hot]; if (p) {
        const len = p.getTotalLength(), dur = Math.max(2200, len * 7), t = Math.min(1, (now - t0) / dur);
        const pt = p.getPointAtLength(len * (t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2));
        truck.setAttribute('cx', pt.x); truck.setAttribute('cy', pt.y);
        if (t >= 1 && now - t0 > dur + 900) { if (hero) { idx = (idx + 1) % order.length; setHot(order[idx]); } else t0 = now; }
      }
      requestAnimationFrame(tick);
    };
    if (!still) requestAnimationFrame(tick); else { const p = paths[hot]; if (p) { const e = p.getPointAtLength(p.getTotalLength()); truck.setAttribute('cx', e.x); truck.setAttribute('cy', e.y); } }

    if (!hero) {
      const btn = document.getElementById('laneQuote');
      document.querySelectorAll('[data-hot]').forEach(b => b.addEventListener('click', () => {
        document.querySelectorAll('[data-hot]').forEach(x => x.classList.toggle('is-on', x === b));
        setHot(b.dataset.hot);
        if (btn) btn.href = `estimator.html?f=${encodeURIComponent('Reno, NV')}&t=${encodeURIComponent(b.dataset.hot)}`;
      }));
    }
  });
})();
