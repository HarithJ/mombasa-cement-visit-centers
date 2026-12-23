// Getting there, as an animated infographic on the map. Two ways in:
//   Fly:   a plane comes in to Malindi, a car picks you up there, and drives the road inland to Galana Farm.
//   Drive: a car drives the coast road from Mombasa up to Malindi, then the road inland to Galana Farm.
// Each leg's road draws itself under the moving plane or car (the map's own OpenStreetMap routes), the matching
// step in the list lights up, a time and distance chip appears, and the journey loops. Tabs switch between the two.
(() => {
  const root = document.querySelector('[data-kroute]');
  const svg = document.querySelector('[data-map] .map-svg');
  if (!root || !svg) return;
  // Text comes from the server's catalogue in the site language (route.* in lang/).
  const text = JSON.parse(document.querySelector('#site-text').textContent).text;
  const NS = 'http://www.w3.org/2000/svg';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coast = svg.querySelector('.map-route-coast'), farm = svg.querySelector('.map-route-farm');
  svg.closest('.map-card')?.classList.add('k-live');
  const el = (tag, attrs = {}, parent = svg) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent.append(n); return n; };

  // the flight: in from the west (from Nairobi's direction) to Malindi Airport
  const flight = el('path', { class: 'map-flight', d: 'M-60 700 Q 260 230 826 236', pathLength: 1 });
  svg.insertBefore(flight, coast);
  // time and distance chips, one per leg
  // Each pill is as wide as its words, which differ by language.
  const chip = (x, y, label) => { const g = el('g', { class: 'kr-chip', transform: `translate(${x} ${y})` }); const rect = el('rect', { y: -22, height: 44, rx: 22 }, g), words = el('text', { x: 0, y: 8, 'text-anchor': 'middle' }, g); words.textContent = label; const fit = () => { const w = Math.max(120, words.getComputedTextLength() + 36); rect.setAttribute('x', -w / 2); rect.setAttribute('width', w); }; fit(); document.fonts?.ready.then(fit); return g; };
  const chips = { flight: chip(330, 420, text['route.flight']), coast: chip(640, 660, text['route.coast']), farm: chip(470, 180, text['route.farm']) };
  // the plane and the car: white badges with an icon, the plane turning to face its way
  const badge = (cls, icon) => {
    const g = el('g', { class: `kr-mover ${cls}` });
    el('circle', { r: 26 }, g);
    const i = el('g', { class: 'kr-mover-ic' }, g);
    el('path', { d: icon, transform: 'translate(-15 -15) scale(1.25)' }, i);
    return { g, i };
  };
  const plane = badge('kr-plane', 'M2.5 13.5 21 7.5c1-.3 1.6.9.7 1.4L5.6 17.6 3 16.8l2.2-1.6-2.7-1.7ZM9 11.2 7.3 5.5l2-.6 4.6 4.5');
  const car = badge('kr-car', 'M3 16v-3.5l2-5A2 2 0 0 1 6.9 6h10.2a2 2 0 0 1 1.9 1.5l2 5V16H3ZM3 16v2.5h3V16M18 16v2.5h3V16M3 12.5h18');
  const pickup = el('text', { class: 'kr-pickup', x: 826, y: 300, 'text-anchor': 'middle' }); pickup.textContent = text['route.pickup'];

  const len = new Map([[flight, flight.getTotalLength()], [coast, coast.getTotalLength()], [farm, farm.getTotalLength()]]);
  function along(path, p) { const L = len.get(path), a = path.getPointAtLength(Math.max(0, Math.min(1, p)) * L), b = path.getPointAtLength(Math.min(1, p + 0.01) * L); return { x: a.x, y: a.y, ang: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI }; }
  const draw = (path, p) => { path.style.strokeDasharray = '1'; path.style.strokeDashoffset = String(1 - Math.max(0, Math.min(1, p))); };
  const place = (m, pt, turn) => { m.g.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`); m.i.setAttribute('transform', turn ? `rotate(${(pt.ang + 20).toFixed(1)})` : ''); };
  const show = (n, on) => n.classList.toggle('is-on', on);

  // each journey: legs, each with a road, a duration in seconds, the mover and its step in the list
  const JOURNEYS = {
    fly: [
      { path: flight, t: 3.2, mover: plane, step: 0, chip: 'flight', turn: true },
      { pause: 1.1, step: 1, pickup: true },
      { path: farm, t: 4.6, mover: car, step: 2, chip: 'farm' },
      { pause: 2.2, step: 2 },
    ],
    drive: [
      { path: coast, t: 5, mover: car, step: 0, chip: 'coast' },
      { pause: 0.6, step: 0 },
      { path: farm, t: 4.6, mover: car, step: 1, chip: 'farm' },
      { pause: 2.2, step: 2 },
    ],
  };
  const total = (j) => j.reduce((s, l) => s + (l.t || l.pause), 0);
  let mode = 'fly', t0 = performance.now(), visible = false;

  function render(now) {
    const j = JOURNEYS[mode];
    let t = reduced ? total(j) - 0.001 : ((now - t0) / 1000) % total(j);
    // reset, then replay the journey up to time t
    [flight, coast, farm].forEach((p) => draw(p, 0));
    Object.values(chips).forEach((c) => show(c, false));
    show(plane.g, false); show(car.g, false); show(pickup, false);
    flight.classList.toggle('is-active', mode === 'fly'); coast.classList.toggle('is-dim', mode === 'fly');
    let step = 0;
    for (const leg of j) {
      const d = leg.t || leg.pause, p = Math.min(1, t / d);
      step = leg.step;
      if (leg.path) {
        draw(leg.path, p);
        show(leg.mover.g, true); place(leg.mover, along(leg.path, p), leg.turn);
        if (p >= 1) show(chips[leg.chip], true);
      } else {
        const last = j[j.indexOf(leg) - 1];
        if (leg.pickup) { show(car.g, true); place(car, { x: 826, y: 236 }, false); show(pickup, true); }
        else if (last?.mover) { show(last.mover.g, true); place(last.mover, along(last.path, 1), last.turn); }
      }
      if (t < d) break;
      t -= d;
    }
    root.querySelectorAll(`[data-steps="${mode}"] [data-step]`).forEach((li) => li.classList.toggle('is-on', Number(li.dataset.step) === step));
    if (visible && !reduced) requestAnimationFrame(render);
  }

  root.querySelectorAll('[role=tab]').forEach((tab) => tab.addEventListener('click', () => {
    mode = tab.dataset.mode;
    root.querySelectorAll('[role=tab]').forEach((b) => b.setAttribute('aria-selected', String(b === tab)));
    root.querySelectorAll('[data-steps]').forEach((ol) => (ol.hidden = ol.dataset.steps !== mode));
    t0 = performance.now(); render(t0);
  }));
  new IntersectionObserver(([e]) => { const was = visible; visible = e.isIntersecting; if (visible && !was) { t0 = performance.now(); requestAnimationFrame(render); } }, { threshold: 0.25 }).observe(svg);
  render(performance.now());
})();
