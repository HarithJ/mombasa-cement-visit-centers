// Visit Galana / Education: one level + one county drive everything on the page.
(async () => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const LEVELS = ['beginner', 'intermediate', 'advanced'], G = window.EDU_GUIDES;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nf = new Intl.NumberFormat('en-KE'), n0 = (v) => nf.format(Math.round(v)), n1 = (v) => nf.format(Math.round(v * 10) / 10);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sum = (a) => a.reduce((x, y) => x + (y || 0), 0), avg = (a) => sum(a) / a.length;
  const LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const big = (v) => (v >= 1e9 ? `${n1(v / 1e9)} billion` : v >= 1e7 ? `${n1(v / 1e6)} million` : n0(v));
  const S = { level: null, county: null, metric: 'rain', tab: 'grow', all: false, trend: null };

  // The header follows the page; the menu stays put.
  const header = $('[data-site-header]');
  addEventListener('scroll', () => header.classList.toggle('is-scrolled', scrollY > 40), { passive: true });

  let D;
  try { const r = await fetch(document.body.dataset.data); if (!r.ok) throw 0; D = await r.json(); }
  catch { $('.gate-ask').textContent = 'The county data did not load. Please refresh the page.'; return; }
  const C = D.counties, ids = Object.keys(C), name = (k) => D.crops[k].name;

  /* ---------- plain words for numbers ---------- */
  const year = (c) => sum(c.r), warm = (c) => avg(c.t);
  const rainWord = (v) => (v < 500 ? 'Very little rain' : v < 800 ? 'Little rain' : v < 1200 ? 'Fair rain' : v < 1800 ? 'Good rain' : 'A lot of rain');
  const heatWord = (v) => (v < 18 ? 'Cool' : v < 22 ? 'Mild' : v < 26 ? 'Warm' : 'Hot');
  const phWord = (v) => (v < 5.5 ? 'Sour soil' : v < 6 ? 'Slightly sour' : v <= 7.3 ? 'Balanced soil' : 'Chalky soil');
  // Bags an acre over all five years: one bad (or provisional) year should not decide a budget
  const bagsAcre = (g) => { let a = 0, p = 0; for (let i = 0; g && i < 10; i += 2) if (g[i] && g[i + 1] != null) { a += g[i]; p += g[i + 1]; } return a ? p / a * 1000 / 90 / 2.471 : null; };
  const tAcre = (g) => (g && g[8] ? g[9] / g[8] / 2.471 : null);
  const nat = (k) => { let a = 0, p = 0; ids.forEach((i) => { const g = C[i].grown[k]; if (g) { a += g[8] || 0; p += g[9] || 0; } }); return p / a / 2.471; };
  // Months when planting starts: the long rains and, where they are strong enough, the short rains
  const seasons = (c) => {
    const L = c.r[2] + c.r[3] + c.r[4], O = c.r[9] + c.r[10] + c.r[11], out = [];
    if (L >= 180) out.push(c.r[2] >= 90 ? 2 : 3);
    if (O >= 200 && warm(c) >= 18.5) out.push(c.r[9] >= 90 ? 9 : 10);
    if (!out.length) out.push(O > L ? 10 : 2);
    return O > L * 1.1 && out.length > 1 ? out.reverse() : out;
  };
  const plant = (c) => seasons(c).map((m) => LONG[m]).join(' and ');

  /* ---------- the measures the map and the comparison share ---------- */
  const M = {
    rain: { t: 'Rain', u: 'mm a year', f: year, d: n0, l: LEVELS, note: 'Average rain in a year, 2016 to 2025.' },
    temp: { t: 'Heat', u: '°C', f: warm, d: n1, l: LEVELS, note: 'Average temperature through the year.' },
    maize: { t: 'Maize harvest', u: 'tonnes', f: (c) => c.grown.maize?.[9] ?? null, d: n0, l: LEVELS, note: 'Maize harvested in 2024.' },
    yield: { t: 'Maize per acre', u: 'bags an acre', f: (c) => bagsAcre(c.grown.maize), d: n1, l: ['intermediate', 'advanced'], note: '90 kg bags from one acre, average of 2020 to 2024.' },
    ph: { t: 'Soil pH', u: 'pH', f: (c) => c.soil.phh2o, d: (v) => v.toFixed(1), l: ['intermediate', 'advanced'], note: 'Below 5.5 is too sour for maize. 6 to 7 suits most crops.' },
    om: { t: 'Soil life', u: '% organic matter', f: (c) => c.soil.om, d: n1, l: LEVELS, note: 'Organic matter in the top 15 cm. More is better.' },
    clay: { t: 'Clay', u: '%', f: (c) => c.soil.clay, d: n1, l: ['advanced'], note: 'Clay in the top 15 cm. High clay holds water but drains slowly.' },
    sun: { t: 'Sunshine', u: 'kWh/m² a day', f: (c) => c.sun.sun, d: (v) => v.toFixed(2), l: ['advanced'], note: 'Average solar energy on flat ground.' },
    solar: { t: 'Solar needed', u: 'kW of panels', f: (c) => c.cold.kw, d: n1, l: ['intermediate', 'advanced'], note: 'Panels for one 5-tonne cold room, our estimate. Less is cheaper.', low: true },
  };
  const ramp = (m) => { // five equal groups of counties
    const v = ids.map((i) => M[m].f(C[i])).filter((x) => x != null).sort((a, b) => a - b);
    return [1, 2, 3, 4].map((k) => v[Math.floor(v.length * k / 5)]);
  };
  const step = (v, q) => (v == null ? 'none' : q.filter((x) => v >= x).length);

  /* ---------- map ---------- */
  const map = $('[data-map]'), tip = $('[data-tip]'), ring = $('[data-ring]'), stage = $('[data-stage]');
  const shapes = Object.fromEntries($$('[data-county]', map).map((p) => [p.dataset.county, p]));
  const VIEW = { all: [0, -40, 830, 1026], west: [5, 385, 270, 330], central: [225, 440, 260, 318], coast: [440, 640, 290, 355] };
  let view = VIEW.all, raf = 0;
  function zoom(key) {
    const from = view, to = VIEW[key], t0 = performance.now(); cancelAnimationFrame(raf);
    $$('[data-zoom]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.zoom === key));
    map.classList.toggle('is-near', key !== 'all');
    const tick = (t) => {
      const k = still ? 1 : Math.min(1, (t - t0) / 650), e = 1 - (1 - k) ** 3;
      view = from.map((a, i) => a + (to[i] - a) * e); map.setAttribute('viewBox', view.map((x) => x.toFixed(1)).join(' '));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    tick(t0);
  }
  $$('[data-zoom]').forEach((b) => b.addEventListener('click', () => zoom(b.dataset.zoom)));
  function showTip(id, x, y) {
    const m = M[S.metric], v = m.f(C[id]), b = stage.getBoundingClientRect();
    tip.innerHTML = `<b>${esc(C[id].name)}</b><span>${v == null ? 'No record' : `${m.d(v)} ${m.u}`}</span>`; tip.hidden = false;
    tip.style.left = `${Math.min(Math.max(x - b.left, 80), b.width - 80)}px`; tip.style.top = `${Math.max(y - b.top - 14, 50)}px`;
  }
  map.addEventListener('pointermove', (e) => { const id = e.target.dataset?.county; if (id && e.pointerType === 'mouse') showTip(id, e.clientX, e.clientY); else tip.hidden = true; });
  map.addEventListener('pointerleave', () => { tip.hidden = true; });
  map.addEventListener('focusin', (e) => { const id = e.target.dataset?.county; if (id && e.target.matches(':focus-visible')) { const b = e.target.getBoundingClientRect(); showTip(id, b.x + b.width / 2, b.y); } });
  map.addEventListener('focusout', () => { tip.hidden = true; });
  map.addEventListener('click', (e) => { if (e.target.dataset?.county) pick(e.target.dataset.county, true); });
  map.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.county) { e.preventDefault(); pick(e.target.dataset.county, true); } });
  const find = $('[data-find]'); find.addEventListener('change', () => { if (find.value) pick(find.value, true); });

  function paint() {
    const m = M[S.metric], q = ramp(S.metric);
    ids.forEach((i) => { shapes[i].setAttribute('class', `s${step(m.f(C[i]), q)}`); shapes[i].setAttribute('aria-pressed', i === S.county); });
    ring.setAttribute('d', S.county ? shapes[S.county].getAttribute('d') : '');
    const v = ids.map((i) => m.f(C[i])).filter((x) => x != null);
    $('[data-legend]').innerHTML = `<span>${m.d(Math.min(...v))}</span><i class="s0"></i><i class="s1"></i><i class="s2"></i><i class="s3"></i><i class="s4"></i><span>${m.d(Math.max(...v))} ${m.u}</span>`;
    $$('[data-metrics]').forEach((w) => {
      w.innerHTML = Object.entries(M).filter(([, x]) => x.l.includes(S.level)).map(([k, x]) => `<button type="button" data-metric="${k}" aria-pressed="${k === S.metric}">${x.t}</button>`).join('');
    });
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-metric]'); if (!b) return;
    const w = b.parentNode; S.metric = b.dataset.metric; paint(); compare(); $(`[data-metric="${S.metric}"]`, w).focus({ preventScroll: true });
  });

  /* ---------- small charts: one measure each, values on hover and for screen readers ---------- */
  function columns(vals, unit, label, hi = [], dec = n0) {
    const W = 560, H = 190, b = 160, max = Math.max(...vals) * 1.12, w = W / 12;
    return `<figure class="ch"><figcaption>${label}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}: ${vals.map((v, i) => `${D.months[i]} ${dec(v)}`).join(', ')}"><path class="ch-base" d="M0 ${b}H${W}"/>${vals.map((v, i) => {
      const h = Math.max(2, v / max * (b - 18)), x = i * w + 7, y = b - h, bw = w - 14, r = Math.min(4, h);
      return `<g class="ch-col${hi.includes(i) ? ' is-hi' : ''}"><rect class="ch-hit" x="${i * w}" y="0" width="${w}" height="${H}"/><path d="M${x} ${b}V${y + r}q0-${r} ${r}-${r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${b}Z"/><text class="ch-v" x="${x + bw / 2}" y="${y - 6}">${dec(v)}</text><text class="ch-m" x="${x + bw / 2}" y="${b + 20}">${D.months[i]}</text></g>`;
    }).join('')}</svg><p class="ch-u">${unit}</p></figure>`;
  }
  function line(vals, labels, unit, label, { dec = n0, zero = true, dots = true } = {}) {
    const W = 560, H = 200, L = 56, R = 14, T = 20, B = 168, ok = vals.map((v, i) => [i, v]).filter(([, v]) => v != null);
    const hi = Math.max(...ok.map((p) => p[1])), lo0 = Math.min(...ok.map((p) => p[1])), lo = zero ? 0 : lo0 - (hi - lo0) * .25 - .01, top = hi + (hi - lo) * .1;
    const X = (i) => L + i * (W - L - R) / Math.max(1, vals.length - 1), Y = (v) => B - (v - lo) / (top - lo) * (B - T);
    const every = Math.ceil(vals.length / 7), end = ok.at(-1);
    return `<figure class="ch"><figcaption>${label}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}: ${ok.map(([i, v]) => `${labels[i]} ${dec(v)}`).join(', ')}">${[0, .5, 1].map((k) => { const v = lo + (hi - lo) * k; return `<path class="ch-grid" d="M${L} ${Y(v)}H${W - R}"/><text class="ch-y" x="${L - 8}" y="${Y(v) + 4}">${dec(v)}</text>`; }).join('')}<path class="ch-line" d="${ok.map(([i, v], k) => `${k ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('')}"/>${ok.map(([i, v]) => {
      const hw = (W - L - R) / vals.length, a = X(i) > W - 90 ? 'end' : X(i) < L + 60 ? 'start' : 'middle';
      return `<g class="ch-pt${i === end[0] ? ' is-end' : ''}${dots ? '' : ' no-dot'}"><rect class="ch-hit" x="${X(i) - hw / 2}" y="0" width="${hw}" height="${H}"/><circle cx="${X(i)}" cy="${Y(v)}" r="4.5"/><text class="ch-v a-${a}" x="${X(i)}" y="${Y(v) - 11}">${esc(labels[i])}: ${dec(v)}</text></g>`;
    }).join('')}${labels.map((t, i) => (i % every === 0 || i === labels.length - 1 && i % every > every / 2 ? `<text class="ch-m" x="${X(i)}" y="${B + 22}">${esc(t)}</text>` : '')).join('')}</svg><p class="ch-u">${unit}</p></figure>`;
  }
  const meter = (label, pct, note = '') => `<li class="mt"><span>${label}</span><svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect class="mt-b" width="100" height="8"/><rect class="mt-f" width="${pct}" height="8"/></svg><b>${pct}%</b>${note ? `<em>${note}</em>` : ''}</li>`;
  const table = (head, rows) => `<div class="tb" tabindex="0" role="region" aria-label="${esc(head[0])} table"><table><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x, i) => (i ? `<td>${x}</td>` : `<th scope="row">${x}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;

  /* ---------- county panel ---------- */
  const WHY = { rain: 'rain', heat: 'temperature', soil: 'soil pH' };
  const when = (c, k) => (c.fit[k]?.[2] == null ? 'start of the rains' : LONG[c.fit[k][2]]);
  function growTab(c, L) {
    const grown = c.top.slice(0, 3).map((k) => name(k).toLowerCase()), first = c.top[0];
    const risky = c.risky;
    const card = (k) => `<li class="crop"><h4>${name(k)}</h4><p>${G[k][0]}</p><dl><div><dt>Plant</dt><dd>${when(c, k)}</dd></div><div><dt>Ready in</dt><dd>${G[k][2]}</dd></div>${L === 'beginner' ? '' : `<div><dt>Spacing</dt><dd>${G[k][1]}</dd></div>`}<div><dt>Sell to</dt><dd>${G[k][3]}</dd></div></dl></li>`;
    const warn = risky.length ? `<p class="flag-note"><b>Careful with ${risky.map((k) => name(k).toLowerCase()).join(' and ')}.</b> ${risky.length > 1 ? 'They are' : 'It is'} among the most planted crops here, but ${WHY[c.fit[risky[0]][3]]} is often against ${risky.length > 1 ? 'them' : 'it'}${c.fit[risky[0]][3] === 'rain' ? ' without irrigation' : ''}. Tougher crops are safer.</p>` : '';
    const herd = c.herd ? `<p class="soft">Much of this county is dry grazing land. Goats, sheep, cattle${year(c) < 700 ? ' and camels' : ''} matter as much as crops.</p>` : '';
    const best = c.best.length ? `<ul class="crops">${c.best.slice(0, L === 'beginner' ? 3 : 4).map(card).join('')}</ul>` : '<p>Rain alone is too little for most crops here. Grow with irrigation, or keep animals.</p>';
    const irr = c.irr.length ? `<p class="soft"><b>If you have water to irrigate:</b> ${c.irr.map((k) => name(k).toLowerCase()).join(', ')}.</p>` : '';
    if (L === 'beginner') return `<h3>Best to grow here</h3>${best}${warn}${irr}<h3>What everyone else grows</h3><p>Mostly ${grown.join(', ')}.</p>${c.alt.length ? `<h3>Try something different</h3><ul class="tags">${c.alt.slice(0, 5).map((k) => `<li>${name(k)}</li>`).join('')}</ul><p class="soft">These suit the weather and soil here, and fewer farmers sell them.</p>` : ''}${herd}`;
    const rows = c.top.map((k) => { const g = c.grown[k], y = tAcre(g), N = nat(k); return [name(k), n0(g[8] * 2.471), k === 'maize' ? `${n1(y * 1000 / 90)} bags` : `${y < .1 ? n0(y * 1000) + ' kg' : n1(y) + ' t'}`, `${y >= N ? '▲' : '▼'} ${n0(Math.abs(y / N - 1) * 100)}%`]; });
    const alts = c.alt.length ? `<h3>Alternatives to what everyone grows</h3><ul class="mts">${c.alt.map((k) => meter(name(k), c.fit[k][0], D.farmKg[k] ? `farm value about KSh ${n0(D.farmKg[k])} a kg` : G[k][3])).join('')}</ul>` : '';
    const also = c.also.length ? `<p class="soft"><b>Also grown here:</b> ${c.also.map((k) => name(k).toLowerCase()).join(', ')}.</p>` : '';
    if (L === 'intermediate') return `<h3>Best to grow here</h3>${best}${warn}${irr}<h3>What farmers grew in 2024</h3>${table(['Crop', 'Acres', 'From one acre', 'Against Kenya'], rows)}${also}${alts}${herd}`;
    S.trend = c.grown[S.trend] ? S.trend : first; const g = c.grown[S.trend], yrs = ['2020', '2021', '2022', '2023', '2024'];
    const fit = Object.entries(c.fit).sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1]);
    return `<h3>Five-year record</h3><div class="chips chips-light chips-s" role="group" aria-label="Crop">${c.top.map((k) => `<button type="button" data-trend="${k}" aria-pressed="${k === S.trend}">${name(k)}</button>`).join('')}</div>
      ${line([1, 3, 5, 7, 9].map((i) => g[i]), yrs, 'tonnes', `${name(S.trend)} harvest`)}
      ${table(['Year', 'Hectares', 'Tonnes', 't/ha'], yrs.map((y, i) => [y, g[i * 2] == null ? '–' : n0(g[i * 2]), g[i * 2 + 1] == null ? '–' : n0(g[i * 2 + 1]), g[i * 2] ? (g[i * 2 + 1] / g[i * 2]).toFixed(2) : '–']))}${warn}${also}
      <h3>Crop match</h3><p class="soft">How well rain, temperature and pH meet each crop’s needs. Limited by the weakest of the three.</p>
      ${table(['Crop', 'Rain-fed', 'Irrigated', 'Weakest point', 'Plant', 'Spacing'], fit.filter(([, f]) => f[1] > 0).map(([k, f]) => [name(k), `${f[0]}%`, `${f[1]}%`, f[0] === 100 ? 'none' : WHY[f[3]], f[2] == null ? 'tree or perennial' : D.months[f[2]], G[k][1]]))}${herd}`;
  }
  function phAdvice(p, L) {
    if (p < 5.5) return ['Too sour', L === 'beginner' ? 'Most crops struggle. Test it, then spread farm lime before you plant. Tea and some sweet potatoes don’t mind.' : 'Maize and beans lose yield below 5.5. Lime at about 0.8 tonnes an acre, mixed into the top 15 cm before planting. Avoid DAP every season. Tea is happy here.'];
    if (p < 6) return ['A little sour', L === 'beginner' ? 'Most crops will grow. Add manure, and test every two or three years.' : 'Workable for most crops. Use CAN rather than ammonium-heavy fertiliser, add manure, and re-test every two to three years.'];
    if (p <= 7.3) return ['Just right', L === 'beginner' ? 'Good for most crops. Keep it that way with manure and changing crops.' : 'Nutrients are easiest for plants to take up here. Keep organic matter up and rotate.'];
    return ['Chalky', L === 'beginner' ? 'Do not add lime. Manure and compost help. Choose tough crops like sorghum.' : 'Never lime. Iron, zinc and phosphorus get locked up, so use manure, compost and foliar zinc if leaves turn pale. Check for salt where you irrigate. Choose sorghum, cowpeas or dates.'];
  }
  const scale = (p, lo, hi) => { const X = (v) => (v - 4) / 5 * 560; return `<svg class="phs" viewBox="0 0 560 54" role="img" aria-label="pH ${p} on a scale from 4 to 9">${[4, 5.5, 6, 7.3].map((a, i) => { const b = [5.5, 6, 7.3, 9][i]; return `<rect class="ph${i}" x="${X(a) + 1}" y="22" width="${X(b) - X(a) - 2}" height="12"/>`; }).join('')}${lo ? `<path class="phr" d="M${X(lo)} 40v6H${X(hi)}v-6"/>` : ''}<path class="phm" d="M${X(p)} 20l-8-13h16Z"/></svg>`; };
  function soilTab(c, L) {
    const s = c.soil, [w, a] = phAdvice(s.phh2o, L), clayey = s.clay >= 40, sandy = s.sand >= 50;
    const tex = clayey ? 'Heavy clay soil. It holds water well but gets sticky, so don’t work it when wet, and raise the beds.' : sandy ? 'Loose, sandy soil. Water runs through fast, so add plenty of manure and mulch, and feed little and often.' : 'A mixed, loamy soil. Easy to work and good at holding water.';
    const om = s.om < 2.5 ? 'Low. Manure, compost and mulch will make the biggest difference here.' : s.om < 5 ? 'Fair. Keep adding manure and leave stalks on the field.' : 'Good. Protect it: don’t burn, and don’t leave it bare.';
    if (L === 'beginner') return `<h3>${phWord(s.phh2o)}</h3>${scale(s.phh2o)}<p>${a}</p><h3>What it feels like</h3><p>${tex}</p><h3>Food in the soil</h3><p>${om}</p><p class="soft">This is the county’s average. Test your own field to be sure.</p>`;
    const adv = L === 'advanced';
    return `<h3>pH ${s.phh2o.toFixed(1)}: ${w.toLowerCase()}</h3>${scale(s.phh2o, s.phlo, s.phhi)}<p class="soft">Most of the county lies between ${s.phlo.toFixed(1)} and ${s.phhi.toFixed(1)}.</p><p>${a}</p>
      <h3>Organic matter ${n1(s.om)}%</h3><p>${om}</p><h3>Texture: ${s.texture}</h3><p>${tex}</p>
      ${adv ? table(['Measure', 'County average'], [['Clay', `${s.clay}%`], ['Silt', `${n1(100 - s.clay - s.sand)}%`], ['Sand', `${s.sand}%`], ['Organic carbon', `${n1(s.om / 1.724 * 10)} g/kg`], ['pH in water, 10th to 90th percentile', `${s.phlo} to ${s.phhi}`], ['Lime to try first, if your test is under 5.5', '2 t/ha (0.8 t an acre)']]) : ''}
      <h3>A rotation for here</h3><p>${rotation(c)}</p><p class="soft">Modelled averages for the top 15 cm. A soil test on your own field always wins.</p>`;
  }
  function rotation(c) {
    const pickOf = (list) => list.map((k) => [k, c.fit[k][0]]).sort((a, b) => b[1] - a[1])[0][0];
    const r = [pickOf(['maize', 'sorghum', 'pearlmillet', 'millet']), pickOf(['beans', 'cowpeas', 'greengrams', 'pigeonpeas']), pickOf(['potatoes', 'sweetpotatoes', 'onions', 'cassava', 'sesame'])];
    return `${r.map((k) => name(k)).join(' → ')} → a cover crop such as dolichos, then start again.`;
  }
  function rainTab(c, L) {
    const y = year(c), pl = seasons(c);
    let h = `<h3>${rainWord(y)}, ${heatWord(warm(c)).toLowerCase()} weather</h3><p>Plant at the start of the rains: <b>${plant(c)}</b>. The green bars are the planting months.</p>${columns(c.r, 'mm of rain', 'Rain each month', pl)}`;
    if (L !== 'beginner') h += line(c.t, D.months, '°C', 'Average temperature', { dec: n1, zero: false }) + `<p>Rain changes a lot: <b>${n0(c.dryYear[1])} mm</b> in ${c.dryYear[0]}, the driest of the last ten years, and <b>${n0(c.wetYear[1])} mm</b> in ${c.wetYear[0]}, the wettest.</p>`;
    if (L === 'advanced') h += table(['Month', ...D.months], [['Rain, mm', ...c.r.map(n0)], ['Mean °C', ...c.t.map(n1)]]) + `<p class="soft">Sunshine averages ${c.sun.sun} kWh/m² a day, ${c.sun.low} in the darkest month. Average humidity ${c.sun.rh}%.</p>`;
    return h + '<p class="soft">Check the Kenya Met forecast before you plant. Seasons can start late.</p>';
  }
  const lastPrice = () => { for (const y of Object.keys(D.price).reverse()) for (let m = 11; m >= 0; m--) if (D.price[y][m]) return [D.price[y][m], m, y]; };
  function sellTab(c, L) {
    const [p, m, y] = lastPrice(), hiM = D.season.indexOf(Math.max(...D.season)), loM = D.season.indexOf(Math.min(...D.season)), own = c.markets.includes(c.town) ? c.markets : [c.town, ...c.markets];
    const yrs = Object.keys(D.price), ya = yrs.map((k) => { const v = D.price[k].filter(Boolean); return v.length ? Math.round(avg(v)) : null; });
    let h = `<h3>Where to supply</h3><ol class="route">${own.map((t, i) => `<li><b>${t}</b><span>${i ? 'bigger market' : 'nearest town market'}</span></li>`).join('')}</ol>
      <h3>When to sell maize</h3><p>Prices are usually highest around <b>${LONG[hiM]}</b> and lowest around <b>${LONG[loM]}</b>. If you can store it dry and safe, wait.</p>`;
    if (L === 'beginner') return `${h}<p class="big-n">KSh ${n0(p)}<span>for a 90 kg bag, wholesale, ${LONG[m]} ${y}</span></p><p class="soft">Farm-gate prices are lower. Ask three buyers before you sell.</p>`;
    h += columns(D.season.map((v) => Math.round(v * 100)), `100 = the year’s average, ${D.seasonYears} years of prices`, 'Maize price through the year', [hiM]);
    h += `<h3>Maize prices since 2006</h3>${line(ya, yrs, 'KSh for a 90 kg bag, wholesale, average of the year', 'Average price each year')}<p>Latest: <b>KSh ${n0(p)}</b> in ${LONG[m]} ${y}.</p>`;
    const now = new Date().getMonth(), lastAvg = ya.at(-1);
    h += `<h3>What to expect</h3><p>If next year follows the usual pattern from ${y}’s average of KSh ${n0(lastAvg)}, a bag would be near <b>KSh ${n0(lastAvg * D.season[hiM])}</b> in ${LONG[hiM]} and <b>KSh ${n0(lastAvg * D.season[loM])}</b> in ${LONG[loM]}. Drought and imports can break the pattern.</p>`;
    if (L === 'advanced') h += table(['Year', ...D.months], yrs.slice().reverse().map((k) => [k, ...D.price[k].map((v) => (v ? n0(v) : '–'))]));
    return h;
  }
  function coldTab(c, L) {
    const per = ['potatoes', 'sweetpotatoes'].reduce((a, k) => a + (c.grown[k]?.[9] || 0), 0), rank = ids.slice().sort((a, b) => C[a].cold.kw - C[b].cold.kw).indexOf(S.county) + 1;
    let h = `<h3>A 5-tonne solar cold room in ${esc(c.name)}</h3><div class="kit"><div><b>${c.cold.kw} kW</b><span>solar panels</span></div><div><b>${n0(c.cold.kwh)} kWh</b><span>battery or ice for a day without sun</span></div><div><b>about KSh 3.9 million</b><span>typical price, US$30,000</span></div></div>
      <p>${rank <= 12 ? 'This is one of the cheapest counties to cool: mild weather means fewer panels.' : rank > 35 ? 'Hot days mean more panels and batteries here, so share one room between many farmers.' : 'An average-sized kit works here.'} It ranks ${rank} of 47 for the smallest kit.</p><p>Best for tomatoes, kale, milk, fruit and fish. Dry grain needs a dry store, not a cold one.</p>`;
    if (L !== 'beginner') h += `<h3>What it could save</h3><p>Filled once a week, one room handles 260 tonnes a year. Cutting losses from 30% to 2% would save <b>about 73 tonnes</b> of food.</p>${per ? `<p>${esc(c.name)} grew ${n0(per)} tonnes of potatoes and sweet potatoes in 2024. If 30% is lost, that is ${n0(per * .3)} tonnes.</p>` : ''}`;
    if (L === 'advanced') h += table(['Sizing step', 'Value'], [['Reference kit', '5 kW at 5.5 sun-hours'], ['Darkest month here', `${c.sun.low} sun-hours`], ['Heat to remove against reference', `${n0(c.cold.kwh / 27.5 * 100)}%`], ['Panels', `${c.cold.kw} kW`], ['Energy a day', `${n0(c.cold.kwh)} kWh`]]);
    return h + '<p class="soft">Sizes are our estimate. Get a quote from a supplier before you buy.</p>';
  }
  const TABS = { grow: ['Grow', growTab], soil: ['Soil', soilTab], rain: ['Weather', rainTab], sell: ['Sell', sellTab], cold: ['Cold room', coldTab] };
  const panel = $('[data-panel]');
  function county() {
    const c = C[S.county], L = S.level;
    if (!c) {
      panel.innerHTML = `<div class="cp-empty"><p class="cp-k">Start here</p><h2>Which county is yours?</h2><p>Touch it on the map or choose it from the list. Not sure? Try one of these.</p><div class="chips chips-light">${['nakuru', 'kilifi', 'uasin-gishu', 'kitui', 'turkana'].map((i) => `<button type="button" data-go="${i}">${C[i].name}</button>`).join('')}</div></div>`; return;
    }
    const f = L === 'beginner' ? [[rainWord(year(c)), 'each year'], [heatWord(warm(c)), 'most of the year'], [phWord(c.soil.phh2o), 'on average'], [plant(c), 'time to plant']]
      : [[`${n0(year(c))} mm`, 'rain a year'], [`${n1(warm(c))} °C`, 'average'], [`pH ${c.soil.phh2o.toFixed(1)}`, c.soil.texture], [plant(c), 'planting starts']];
    panel.innerHTML = `<header class="cp-head"><p class="cp-k">${c.region} · main town ${c.town}</p><h2>${esc(c.name)}</h2><div class="cp-nav"><button type="button" data-step="-1" aria-label="Previous county">←</button><button type="button" data-step="1" aria-label="Next county">→</button></div></header>
      <ul class="cp-facts">${f.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ul>
      <div class="cp-tabs" role="tablist" aria-label="${esc(c.name)}">${Object.entries(TABS).map(([k, [t]]) => `<button type="button" role="tab" id="tab-${k}" aria-controls="cp-body" aria-selected="${k === S.tab}" tabindex="${k === S.tab ? 0 : -1}" data-tab="${k}">${t}</button>`).join('')}</div>
      <div class="cp-body" id="cp-body" role="tabpanel" aria-labelledby="tab-${S.tab}">${TABS[S.tab][1](c, L)}</div>`;
  }
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.go) return pick(d.go, true);
    if (d.step) { pick(ids[(ids.indexOf(S.county) + +d.step + ids.length) % ids.length]); return $(`[data-step="${d.step}"]`, panel).focus({ preventScroll: true }); }
    if (d.tab) { S.tab = d.tab; county(); return $(`[data-tab="${d.tab}"]`, panel).focus({ preventScroll: true }); }
    if (d.trend) { S.trend = d.trend; county(); $(`[data-trend="${d.trend}"]`, panel).focus({ preventScroll: true }); }
  });
  panel.addEventListener('keydown', (e) => {
    if (!e.target.dataset.tab || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const k = Object.keys(TABS); S.tab = k[(k.indexOf(S.tab) + (e.key === 'ArrowRight' ? 1 : -1) + k.length) % k.length]; county(); $(`[data-tab="${S.tab}"]`, panel).focus({ preventScroll: true });
  });

  /* ---------- compare all 47 ---------- */
  function compare() {
    const m = M[S.metric], v = ids.map((i) => [i, m.f(C[i])]).filter((x) => x[1] != null).sort((a, b) => (m.low ? a[1] - b[1] : b[1] - a[1])), max = Math.max(...v.map((x) => x[1]));
    let show = S.all ? v : v.slice(0, 10); if (S.county && !show.some((x) => x[0] === S.county)) { const own = v.find((x) => x[0] === S.county); if (own) show = [...show, own]; }
    $('[data-comp-note]').textContent = m.note;
    $('[data-bars]').innerHTML = show.map(([i, x]) => `<button type="button" class="bar${i === S.county ? ' is-you' : ''}" data-go="${i}"><span class="bar-n">${v.findIndex((q) => q[0] === i) + 1}</span><span class="bar-t">${esc(C[i].name)}</span><svg viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true"><rect width="${Math.max(.6, x / max * 100)}" height="10"/></svg><b>${m.d(x)} <small>${m.u}</small></b></button>`).join('');
    const more = $('[data-bars-more]'); more.textContent = S.all ? 'Show the top 10' : 'Show all 47'; more.setAttribute('aria-expanded', S.all);
    if (!$('[data-table]').hidden) fullTable();
  }
  const COLS = () => Object.entries(M).filter(([, x]) => x.l.includes(S.level));
  function fullTable() {
    const cols = COLS(), v = ids.slice().sort((a, b) => (S.sort === 'name' ? 0 : (M[S.sort || S.metric].f(C[b]) ?? -1) - (M[S.sort || S.metric].f(C[a]) ?? -1)));
    $('[data-table]').innerHTML = `<table><thead><tr><th scope="col"><button type="button" data-sort="name">County</button></th>${cols.map(([k, x]) => `<th scope="col"><button type="button" data-sort="${k}">${x.t}<small>${x.u}</small></button></th>`).join('')}<th scope="col">Most planted</th><th scope="col">Best match</th></tr></thead><tbody>${v.map((i) => `<tr><th scope="row">${esc(C[i].name)}</th>${cols.map(([, x]) => { const q = x.f(C[i]); return `<td>${q == null ? '–' : x.d(q)}</td>`; }).join('')}<td class="tx">${C[i].top.slice(0, 2).map(name).join(', ')}</td><td class="tx">${C[i].best.slice(0, 3).map(name).join(', ') || 'Needs irrigation'}</td></tr>`).join('')}</tbody></table>`;
  }
  $('[data-bars]').addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) { pick(b.dataset.go); $('#map').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); } });
  $('[data-bars-more]').addEventListener('click', () => { S.all = !S.all; compare(); });
  $('[data-table-open]').addEventListener('click', (e) => { const t = $('[data-table]'); t.hidden = !t.hidden; e.currentTarget.setAttribute('aria-expanded', !t.hidden); e.currentTarget.textContent = t.hidden ? 'See it as a table' : 'Hide the table'; if (!t.hidden) fullTable(); });
  $('[data-table]').addEventListener('click', (e) => { const b = e.target.closest('[data-sort]'); if (b) { S.sort = b.dataset.sort; fullTable(); $(`[data-sort="${S.sort}"]`).focus(); } });
  $('[data-csv]').addEventListener('click', () => {
    const q = (s) => `"${String(s).replace(/"/g, '""')}"`, cols = COLS();
    const text = [['County', ...cols.map(([, x]) => `${x.t} (${x.u})`), 'Most planted', 'Best match'], ...ids.map((i) => [C[i].name, ...cols.map(([, x]) => x.f(C[i])?.toFixed(2) ?? ''), C[i].top.map(name).join('; '), C[i].best.map(name).join('; ')])].map((r) => r.map(q).join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv' })); a.download = 'kenya-counties-farming.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  /* ---------- money: KSh for one acre of maize ---------- */
  const COST = { land: ['Ploughing and harrowing', 6000, 6000], seed: ['Certified seed, 10 kg', 3000, 1500], dap: ['Planting fertiliser, 1 bag DAP', 7000, 2000], can: ['Top dressing, 1 bag CAN', 4480, 2000], work: ['Planting, weeding, harvest work', 10000, 10000], spray: ['Armyworm and weed control', 3000, 3000], shell: ['Shelling and bags, KSh 150 a bag', 0, 0], rent: ['Land rent for the season', 20000, 20000], extra: ['Extra set-up: irrigation, fence, store', 0, 0] };
  const own = {}; let acres = 1, bagPrice = 4200, bagYield = null; // Eldoret price, 2 December 2026
  const form = $('[data-cost-form]'), slider = $('[data-acres]');
  const toAcres = (v) => { const a = .25 * (400000 ** (v / 1000)); const s = a < 2 ? .25 : a < 10 ? .5 : a < 50 ? 1 : a < 200 ? 5 : a < 1000 ? 10 : a < 10000 ? 100 : 1000; return Math.max(.25, Math.round(a / s) * s); };
  const toSlider = (a) => Math.round(1000 * Math.log(a / .25) / Math.log(400000));
  const fmtA = (a) => ({ .25: '¼', .5: '½', .75: '¾' }[a] || nf.format(a));
  const countyYield = () => Math.max(1, Math.round(bagsAcre(C[S.county]?.grown.maize) || nat('maize') * 1000 / 90));
  function costs() {
    const sub = form.sub.value === 'yes', rent = form.land.value === 'no', y = bagYield ?? countyYield();
    return Object.entries(COST).filter(([k]) => k !== 'rent' || rent).map(([k, [t, shop, gov]]) => [k, t, own[k] ?? (k === 'shell' ? y * 150 : sub ? gov : shop)]);
  }
  function lines() {
    $('[data-lines]').innerHTML = `<details ${S.level === 'advanced' ? 'open' : ''}><summary>Change the prices for one acre</summary>${costs().map(([k, t, v]) => `<label><span>${t}</span><input type="text" inputmode="numeric" data-line="${k}" value="${n0(v)}"></label>`).join('')}<label><span>Bags you expect from an acre</span><input type="text" inputmode="numeric" data-line="yield" value="${bagYield ?? countyYield()}"></label><label><span>Price you get for a bag</span><input type="text" inputmode="numeric" data-line="price" value="${n0(bagPrice)}"></label></details>`;
  }
  const like = (a) => { const p = a * .4047 / .714; return a > 1000 ? `${n0(a * .004047)} square kilometres. Galana Farm is about 300,000 acres.` : p < .3 ? 'About a quarter of a football pitch, or less.' : p < 1.3 ? 'About half to one football pitch.' : `About ${n0(p)} football pitches.`; };
  function bill() {
    const list = costs().filter((x) => x[2] > 0), one = sum(list.map((x) => x[2])), y = bagYield ?? countyYield(), max = Math.max(...list.map((x) => x[2])), total = one * acres, sales = y * bagPrice * acres, left = sales - total;
    $('[data-acres-out]').textContent = `${fmtA(acres)} ${acres <= 1 ? 'acre' : 'acres'}`; $('[data-acre-like]').textContent = like(acres);
    slider.setAttribute('aria-valuetext', `${fmtA(acres)} acres`);
    $$('[data-acre]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.acre === acres));
    const where = S.county ? C[S.county].name : 'Kenya';
    $('[data-bill]').innerHTML = `<p class="bill-k">You need about</p><p class="bill-n">KSh ${big(total)}</p><p class="bill-s">KSh ${n0(one)} for each acre of maize, one season</p>
      <ul class="bill-l">${list.map(([, t, v]) => `<li><span>${t}</span><svg viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><rect width="${v / max * 100}" height="6"/></svg><b>${n0(v * Math.min(acres, 1))}</b></li>`).join('')}</ul><p class="bill-u">KSh for ${acres < 1 ? `${fmtA(acres)} acre` : 'one acre'}</p>
      <div class="bill-r"><div><span>Harvest</span><b>${n0(y * acres)} bags</b></div><div><span>Sales</span><b>KSh ${big(sales)}</b></div><div class="${left < 0 ? 'is-loss' : 'is-gain'}"><span>${left < 0 ? '▼ Loss' : '▲ Left over'}</span><b>KSh ${big(Math.abs(left))}</b></div></div>
      <p class="bill-t">${bagYield ? `At your ${y} bags an acre` : `At ${y} bags an acre, the ${where} average for 2020 to 2024`}, and KSh ${n0(bagPrice)} a bag. ${left < 0 ? 'Maize would lose money at this yield. Raise the yield, cut costs, or grow something that suits this county better.' : 'Keep some back for a bad season.'}${acres >= 50 ? ' Big farms usually pay less for each acre, because they buy in bulk and use their own machines.' : ''}</p>`;
    budget();
  }
  function budget() {
    const v = +$('[data-budget]').value.replace(/\D/g, ''), one = sum(costs().map((x) => x[2])), o = $('[data-budget-out]');
    if (!v) { o.textContent = ''; return; }
    const a = Math.floor(v / one * 4) / 4; o.textContent = a < .25 ? `A quarter acre needs about KSh ${n0(one / 4)}. Start smaller, or join a group.` : `Enough for about ${a < 1 ? fmtA(a) : nf.format(a)} ${a <= 1 ? 'acre' : 'acres'}.`;
  }
  slider.addEventListener('input', () => { acres = toAcres(+slider.value); bill(); });
  $$('[data-acre]').forEach((b) => b.addEventListener('click', () => { acres = +b.dataset.acre; slider.value = toSlider(acres); bill(); }));
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('change', (e) => { if (e.target.name) { ['seed', 'dap', 'can'].forEach((k) => delete own[k]); lines(); bill(); yearly(); } });
  form.addEventListener('input', (e) => {
    const k = e.target.dataset.line; if (e.target.matches('[data-budget]')) return budget(); if (!k) return;
    const v = +e.target.value.replace(/[^\d.]/g, '') || 0;
    if (k === 'yield') { bagYield = v || null; const s = $('[data-line="shell"]'); if (own.shell == null) s.value = n0((v || countyYield()) * 150); } else if (k === 'price') bagPrice = v; else own[k] = v;
    bill(); yearly();
  });

  /* ---------- one acre through the year ---------- */
  const yr = $('[data-year]'), field = $('[data-field]');
  const PL = Array.from({ length: 46 }, (_, i) => { const row = i % 3; return { x: 24 + Math.floor(i / 3) * 65 + row * 20, y: 232 + row * 26, s: .72 + row * .2, j: ((i * 37) % 11) / 11 }; }).sort((a, b) => a.y - b.y);
  field.innerHTML = `<rect class="f-sky" width="1000" height="300"/><circle class="f-sun" cx="860" cy="70" r="34"/><path class="f-hill" d="M0 190Q180 140 390 178T760 160T1000 184V300H0Z"/><path class="f-soil" d="M0 206H1000V300H0Z"/><g class="f-rows">${[232, 258, 284].map((y) => `<path d="M0 ${y}H1000"/>`).join('')}</g><g class="f-rain">${Array.from({ length: 40 }, (_, i) => `<path d="M${(i * 83) % 1000} ${(i * 47) % 190}l-5 18"/>`).join('')}</g><g data-plants>${PL.map((p) => `<g transform="translate(${p.x} ${p.y})"><g class="mz"><path class="mz-s" d="M0 0V-92"/><path class="mz-l" d="M0-16C-16-34-30-34-38-24-28-24-14-18 0-8ZM0-32C16-52 32-52 40-40 28-42 14-34 0-24ZM0-52C-14-70-28-70-35-58-25-60-12-54 0-44ZM0-68C12-86 24-86 31-75 22-76 11-70 0-60Z"/><path class="mz-c" d="M3-46c9-3 13-11 11-22-9 3-13 12-11 22Z"/><path class="mz-t" d="M0-92l-7-15M0-92v-19M0-92l7-15"/></g></g>`).join('')}</g><g class="f-bags" data-bags></g>`;
  const plants = $$('.mz', field), rainG = $('.f-rain', field);
  function yearly() {
    const c = C[S.county] || C.nakuru, T = +yr.value, W = warm(c), len = W < 18 ? 6.5 : W < 21 ? 5 : 4, s = seasons(c), start = s[0], y = bagYield ?? countyYield();
    const starts = [0]; if (s.length > 1) { const gap = (s[1] - s[0] + 12) % 12; if (gap >= len) starts.push(gap); }
    let i = 0; starts.forEach((a, k) => { if (T >= a) i = k; });
    const at = T - starts[i], g = at / len, month = (start + Math.floor(T)) % 12, k = Object.fromEntries(costs().map(([a, , v]) => [a, v]));
    // when each cost falls due, as a share of the season
    const due = { rent: 0, extra: 0, land: 0, seed: .01, dap: .01, spray: .2, can: .25, shell: 1 };
    let spent = 0, bags = 0;
    starts.forEach((a) => { const q = (T - a) / len; if (q < 0) return; Object.entries(due).forEach(([n, d]) => { if (q >= d && !(a && n === 'extra')) spent += k[n] || 0; }); spent += k.work * (q >= 1 ? 1 : q >= .3 ? .6 : q >= .15 ? .45 : .25); if (q >= 1) bags += y; });
    const rot = g >= 1, size = rot ? 0 : Math.min(1, .06 + g * 1.7), gold = Math.max(0, (g - .72) / .28);
    plants.forEach((p, n) => { const q = PL[n]; p.setAttribute('transform', `scale(${(size * q.s * (.9 + q.j * .2)).toFixed(3)})`); });
    field.dataset.stage = rot ? 'done' : g > .72 ? 'dry' : g > .5 ? 'cob' : g > .42 ? 'tassel' : 'green'; field.classList.toggle('is-gold', gold > .4);
    rainG.setAttribute('opacity', Math.min(1, c.r[month] / 220).toFixed(2));
    const stacks = Math.min(24, bags); $('[data-bags]', field).innerHTML = Array.from({ length: stacks }, (_, n) => `<path d="M${40 + (n % 12) * 44} ${278 - Math.floor(n / 12) * 30}q-4-26 6-28h22q10 2 6 28Z"/>`).join('');
    const ST = [[.03, 'Plant', 'Rain has started. Seed and planting fertiliser go in the hole together, with soil between them.'], [.12, 'Seedlings', 'Fill any gaps. Look for fall armyworm twice a week.'], [.24, 'First weeding', 'Weeds steal food and water now. This weeding matters most.'], [.42, 'Knee high', 'Put top dressing beside each plant when the ground is wet. Weed again.'], [.52, 'Flowering', 'The maize needs water now more than ever. Two dry weeks can halve the harvest.'], [.72, 'Cobs filling', 'Keep animals out. Green maize can be sold now for quick cash.'], [1, 'Drying', 'Leaves turn yellow. Wait until the husks are dry.'], [99, 'Harvested', 'Dry the grain to 13.5% moisture, then store it in airtight bags. Damp grain grows poison.']];
    const [, a, b] = ST.find((q) => g < q[0]);
    $('[data-ystage]').textContent = starts.length > 1 && i ? `${a}, second season` : a; $('[data-ytext]').textContent = rot && i < starts.length - 1 ? 'Harvest is in. Plant beans or a second maize crop when the short rains come.' : b;
    $('[data-y-month]').textContent = LONG[month]; $('[data-y-spent]').textContent = `KSh ${n0(spent)}`; $('[data-y-bags]').textContent = `${n0(bags)}`; $('[data-y-worth]').textContent = `KSh ${n0(bags * bagPrice)}`;
    $('[data-year-lead]').textContent = `${C[S.county] ? c.name : 'Example: Nakuru'}. Maize takes about ${n1(len)} months here${starts.length > 1 ? ', and there is time for two crops a year' : ', so one main crop a year'}. A typical acre gives ${y} bags a season.`;
    $('[data-ticks]').innerHTML = Array.from({ length: 13 }, (_, n) => `<span>${D.months[(start + n) % 12]}</span>`).join('');
    yr.setAttribute('aria-valuetext', `Month ${Math.floor(T)}, ${LONG[month]}: ${a}, ${n0(bags)} bags`);
  }
  yr.addEventListener('input', yearly);

  /* ---------- soil care ---------- */
  const phIn = $('[data-ph-in]');
  function soilPh() { const p = +phIn.value, [w, t] = phAdvice(p, S.level); $('[data-ph-out]').textContent = `${p.toFixed(1)} · ${w}`; $('[data-ph-text]').textContent = t; $('[data-ph]').dataset.zone = p < 5.5 ? 'sour' : p < 6 ? 'low' : p <= 7.3 ? 'good' : 'high'; phIn.setAttribute('aria-valuetext', `${p.toFixed(1)}, ${w}`); }
  phIn.addEventListener('input', soilPh);
  const steps = () => { $('[data-steps]').innerHTML = window.EDU_STEPS.map((s) => `<li><h3>${s[0]}</h3><p>${s[1 + LEVELS.indexOf(S.level)]}</p></li>`).join(''); };
  const rot = (k) => { $('[data-rot]').innerHTML = window.EDU_ROT.map(([t, s], i) => `<button type="button" data-r="${i}" aria-pressed="${i === k}"><span>${s}</span>${t}</button>`).join(''); $('[data-rot-text]').textContent = window.EDU_ROT[k][2]; };
  $('[data-rot]').addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) { rot(+b.dataset.r); $(`[data-r="${b.dataset.r}"]`).focus({ preventScroll: true }); } });
  $('[data-check]').addEventListener('change', () => { const n = $$('[data-check] input:checked').length; $('[data-check-out]').textContent = n === 0 ? 'Tick each one before you pay.' : n < 5 ? `${n} of 5 checked. Keep going.` : 'All five checked. You have done what a careful buyer does.'; });

  /* ---------- cold rooms ---------- */
  function crates(on) {
    $$('[data-cool]').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.cool === 'yes') === on));
    const lost = on ? 2 : 35; $$('i', $('[data-crates]')).forEach((x, i) => x.classList.toggle('is-lost', (i * 37) % 100 < lost));
    $('[data-crates-text]').innerHTML = on ? '<b>98 reach the market.</b> As few as 2 are lost, says SokoFresh, which runs solar cold rooms in Kenya.' : '<b>About 65 reach the market.</b> 30 to 40 rot on the way.';
  }
  $('[data-crates]').innerHTML = '<i></i>'.repeat(100); $$('[data-cool]').forEach((b) => b.addEventListener('click', () => crates(b.dataset.cool === 'yes')));
  function cool() {
    const v = ids.slice().sort((a, b) => C[a].cold.kw - C[b].cold.kw), row = (i) => `<li><button type="button" data-cold-go="${i}"><span>${esc(C[i].name)}</span><b>${n1(C[i].cold.kw)} kW</b></button></li>`;
    $('[data-cool-side]').innerHTML = `<h3>Where a cold room needs the least solar</h3><p>Cool highland counties need fewer panels for the same 5-tonne room.</p><ol>${v.slice(0, 6).map(row).join('')}</ol>${S.level === 'beginner' ? '' : `<h3>Where it needs the most</h3><ol start="42">${v.slice(-6).map(row).join('')}</ol>`}
      <h3>How this feeds more people</h3><ul class="plain"><li>One room in each county, filled weekly, could save about <b>3,400 tonnes</b> of food a year.</li><li>Farmers can wait for a better price instead of selling everything on harvest day.</li><li>No fuel and no power line, so it works far from town.</li></ul>${S.level === 'advanced' ? '<p class="soft">47 rooms × 5 t × 52 weeks × (30% − 2%) = 3,422 t. Our estimate; real use varies.</p>' : ''}`;
  }
  $('[data-cool-side]').addEventListener('click', (e) => { const b = e.target.closest('[data-cold-go]'); if (b) { S.tab = 'cold'; pick(b.dataset.coldGo); $('#map').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); } });

  /* ---------- level and county ---------- */
  const save = () => history.replaceState(null, '', `#${S.level}${S.county ? '/' + S.county : ''}`);
  function setLevel(l, move) {
    S.level = l; document.body.dataset.level = l; $('[data-rest]').hidden = false; $('[data-lvbar]').hidden = false;
    $$('[data-level-pick]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.levelPick === l));
    $$('[data-for]').forEach((x) => { x.hidden = !x.dataset.for.split(' ').includes(l); });
    if (!M[S.metric].l.includes(l)) S.metric = 'rain'; if (S.sort && S.sort !== 'name' && !M[S.sort].l.includes(l)) S.sort = null;
    paint(); county(); compare(); lines(); bill(); yearly(); steps(); soilPh(); cool(); save();
    if (move) $('#map').scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
  }
  function pick(id, reveal) {
    S.county = id; find.value = id; paint(); county(); compare(); lines(); bill(); yearly(); phIn.value = C[id].soil.phh2o; soilPh(); save();
    if (reveal && matchMedia('(max-width: 980px)').matches) panel.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  }
  $$('[data-level-pick]').forEach((b) => b.addEventListener('click', () => setLevel(b.dataset.levelPick, !!b.closest('.gate'))));
  rot(0); crates(false);
  const [l, c] = location.hash.slice(1).split('/'); if (C[c]) { S.county = c; find.value = c; phIn.value = C[c].soil.phh2o; }
  if (LEVELS.includes(l)) setLevel(l, true);
})();
