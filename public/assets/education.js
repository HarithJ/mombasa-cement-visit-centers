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
  const S = { level: null, county: null, metric: 'rain', tab: 'grow', all: false, trend: null, by: 'ha', region: null };

  // The header follows the page; the menu stays put.
  const header = $('[data-site-header]');
  addEventListener('scroll', () => header.classList.toggle('is-scrolled', scrollY > 40), { passive: true });

  // The jump menu appears once a level is picked. The address keeps the level and county, so links scroll instead of changing it.
  const jump = $('[data-jump]'), links = $$('a', jump), spots0 = links.map((a) => $(a.hash));
  let here = null, held = 0;
  const mark = (n) => { if (n === here) return; here = n; links.forEach((a, i) => (i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); const a = links[n], row = jump.firstElementChild; if (a) row.scrollTo({ left: a.offsetLeft - (row.clientWidth - a.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' }); };
  const spy = () => { if (jump.hidden || performance.now() < held) return; let n = -1; spots0.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) n = i; }); mark(n); };
  addEventListener('scroll', spy, { passive: true });
  jump.addEventListener('click', (e) => {
    const n = links.indexOf(e.target.closest('a')); if (n < 0) return; e.preventDefault();
    held = performance.now() + (still ? 0 : 1200); mark(n); // keep the clicked name lit while the page travels
    spots0[n].scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); spots0[n].tabIndex = -1; spots0[n].focus({ preventScroll: true });
  });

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
    rain: { t: 'Rain', u: 'mm a year', f: year, d: n0, l: LEVELS, note: 'Average rain in a year.' },
    temp: { t: 'Heat', u: '°C', f: warm, d: n1, l: LEVELS, note: 'Average temperature through the year.' },
    maize: { t: 'Maize harvest', u: 'tonnes', f: (c) => c.grown.maize?.[9] ?? null, d: n0, l: LEVELS, note: 'Maize harvested in a year.' },
    yield: { t: 'Maize per acre', u: 'bags an acre', f: (c) => bagsAcre(c.grown.maize), d: n1, l: ['intermediate', 'advanced'], note: '90 kg bags from one acre, averaged over five years.' },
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
  const HOME = [0, -40, 830, 1026], inRegion = (r) => ids.filter((i) => r === 'Kenya' || C[i].region === r);
  const viewOf = (r) => { // the region's own box, kept in the shape of the whole map so nothing jumps
    if (!r || r === 'Kenya') return HOME;
    const b = inRegion(r).map((i) => shapes[i].getBBox()), x = Math.min(...b.map((q) => q.x)), y = Math.min(...b.map((q) => q.y)), w = Math.max(...b.map((q) => q.x + q.width)) - x, h = Math.max(...b.map((q) => q.y + q.height)) - y;
    const H = Math.min(HOME[3], Math.max(h * 1.14, w * 1.14 * HOME[3] / HOME[2], 210)), W = H * HOME[2] / HOME[3]; return [x + w / 2 - W / 2, y + h / 2 - H / 2, W, H];
  };
  let view = HOME, raf = 0;
  function zoom(key) {
    const from = view, to = viewOf(key), t0 = performance.now(); cancelAnimationFrame(raf);
    map.classList.toggle('is-near', to[2] < 400);
    const tick = (t) => {
      const k = still ? 1 : Math.min(1, (t - t0) / 650), e = 1 - (1 - k) ** 3;
      view = from.map((a, i) => a + (to[i] - a) * e); map.setAttribute('viewBox', view.map((x) => x.toFixed(1)).join(' '));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    tick(t0);
  }
  function pickRegion(r, reveal) {
    S.region = r; zoom(r); paint(); county();
    if (reveal && matchMedia('(max-width: 980px)').matches) panel.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  }
  $$('.kzoom [data-region]').forEach((b) => b.addEventListener('click', () => pickRegion(b.dataset.region, true)));
  function showTip(id, x, y) {
    const m = M[S.metric], v = m.f(C[id]), b = stage.getBoundingClientRect();
    tip.innerHTML = `<b>${esc(C[id].name)}</b><span>${v == null ? 'No record' : `${m.d(v)} ${m.u}`}</span><span>Most planted: ${name(sorted(all47[id], 'ha')[0].k).toLowerCase()}</span>`; tip.hidden = false;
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
    ids.forEach((i) => { shapes[i].setAttribute('class', `s${step(m.f(C[i]), q)}`); shapes[i].setAttribute('aria-pressed', !S.region && i === S.county); });
    ring.setAttribute('d', S.region === 'Kenya' ? '' : S.region ? inRegion(S.region).map((i) => shapes[i].getAttribute('d')).join('') : S.county ? shapes[S.county].getAttribute('d') : '');
    $$('.kzoom [data-region]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.region === S.region));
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

  /* ---------- a labelled bar ---------- */
  const meter = (label, pct, note = '') => `<li class="mt"><span>${label}</span><svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect class="mt-b" width="100" height="8"/><rect class="mt-f" width="${pct}" height="8"/></svg><b>${pct}%</b>${note ? `<em>${note}</em>` : ''}</li>`;

  /* ---------- pictures that replace the tables ---------- */
  const A = window.EDU_ART, FI = { rain: 'rain', heat: 'temp', soil: 'ph' };
  function record(k, g) { // five years: land, harvest, and what each hectare gave
    const yrs = ['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Latest'], ha = yrs.map((_, i) => g[i * 2] || 0), t = yrs.map((_, i) => g[i * 2 + 1] || 0), bare = k === 'sugarcane', y = ha.map((h, i) => (h && g[i * 2 + 1] != null ? t[i] / h : null)), known = y.filter((v) => v != null);
    if (!known.length) return '';
    const mh = Math.max(...ha), mt = Math.max(...t), my = Math.max(...known), hi = y.indexOf(my), lo = y.indexOf(Math.min(...known)), unit = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1e3, 2e3, 5e3, 1e4, 2e4, 5e4, 1e5].find((u) => mt / u <= 12) || 1e5;
    const col = (i) => {
      const s = Math.sqrt(ha[i] / mh) * 58, n = Math.round(t[i] / unit), tall = y[i] == null ? 0 : .12 + y[i] / my * .88;
      return `<li class="${bare ? '' : i === hi ? 'is-hi' : i === lo && lo !== hi ? 'is-lo' : ''}"><b class="rc-y">${yrs[i]}</b><svg viewBox="0 0 72 66" aria-hidden="true"><path class="rc-f" d="M${36 - s / 2} ${64 - s}h${s}v${s}h${-s}Z"/>${s > 14 ? [.25, .5, .75].map((q) => `<path class="rc-r" d="M${36 - s / 2} ${64 - s + s * q}h${s}"/>`).join('') : ''}</svg><span>${ha[i] ? n0(ha[i]) : '–'}</span><svg viewBox="0 0 72 84" aria-hidden="true">${Array.from({ length: n }, (_, q) => A.sack(9 + (q % 3) * 19, 82 - Math.floor(q / 3) * 19, 16)).join('') || (t[i] ? A.sack(28, 82, 9) : '')}</svg><span>${t[i] ? n0(t[i]) : '–'}</span>${bare ? '' : `<svg viewBox="0 0 72 74" aria-hidden="true"><path class="rc-g" d="M0 70h72v4H0Z"/>${tall ? A.mz(36, 70, 1.350 * tall) : ''}</svg><span class="rc-v">${y[i] == null ? '–' : my < 2 ? y[i].toFixed(2) : n1(y[i])}</span>`}</li>`;
    };
    const tag = bare || hi === lo ? '' : `<p class="rc-t"><span class="is-hi">▲ Best: ${yrs[hi].toLowerCase()}</span><span class="is-lo">▼ Hardest: ${yrs[lo].toLowerCase()}</span></p>`;
    return `<figure class="rec"><figcaption>${tag}</figcaption><div class="rc${bare ? ' is-2' : ''}"><ul class="rc-l" aria-hidden="true"><li><b>Land</b>hectares</li><li><b>${bare ? 'Sugar made' : 'Harvest'}</b>tonnes${OF[k] && !bare ? ` of ${OF[k]}` : ''}<em>1 sack = ${n0(unit)} t</em></li>${bare ? '' : '<li><b>Per hectare</b>tonnes<em>taller is better</em></li>'}</ul><ol>${[0, 1, 2, 3, 4].map(col).join('')}</ol></div></figure>`;
  }
  const careful = (c, risky) => { // a risky crop, what stands against it, and safer picks
    const why = [...new Set(risky.map((k) => c.fit[k][3]))], first = why[0];
    const tip = { rain: 'If you still plant, use fast seed, keep the plot small and dig ridges that hold the rain.', heat: 'Only the cooler or warmer corners of the county suit them. Ask farmers near you.', soil: 'Test your soil first. Its pH may be wrong for them.' }[first];
    return `<div class="careful"><div class="cf-a">${risky.map((k) => A.crop(k)).join('')}<i aria-hidden="true">✕</i><p><b>Careful with ${risky.map((k) => name(k).toLowerCase()).join(' and ')}</b>${why.map((f) => `<span>${A.metric[FI[f]]} ${{ rain: 'Too little rain', heat: warm(c) > 22 ? 'Too hot' : 'Too cool', soil: 'Wrong soil pH' }[f]}${why.length > 1 ? ` for ${risky.filter((k) => c.fit[k][3] === f).map((k) => name(k).toLowerCase()).join(' and ')}` : ''}</span>`).join('')}</p></div><p class="cf-t">${tip}</p></div>`;
  };
  const matchLine = (c, k) => { const f = c.fit[k]; return `${A.crop(k)}<p><b>${name(k)}</b>${f[1] > f[0] ? `${f[0]}% on rain alone, ${f[1]}% with irrigation. ` : `${f[0]}% match. `}${f[0] === 100 ? 'Nothing holds it back.' : `Held back by ${WHY[f[3]]}.`} ${f[2] == null ? 'Plant the trees at the start of the rains.' : `Plant in ${LONG[f[2]]}.`} Spacing: ${G[k][1]}.</p>`; };
  function match(c) {
    const all = Object.entries(c.fit).filter(([, f]) => f[1] > 0).sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1]), O = 2 * Math.PI * 27;
    const tile = ([k, f]) => `<li><button type="button" data-match="${k}" aria-pressed="false" aria-label="${esc(name(k))}: ${f[0]}% on rain, ${f[1]}% with irrigation"><span class="ringed"><svg viewBox="0 0 64 64" aria-hidden="true"><circle class="rg-b" cx="32" cy="32" r="27"/><circle class="rg-w" cx="32" cy="32" r="27" stroke-dasharray="${f[1] / 100 * O} ${O}"/><circle class="rg-r" cx="32" cy="32" r="27" stroke-dasharray="${f[0] / 100 * O} ${O}"/></svg>${A.crop(k)}</span><b>${name(k).replace(/ \(.*/, '')}</b><span class="mt-n${f[0] < 40 && f[1] >= 40 ? ' is-w' : ''}">${f[0] < 40 && f[1] >= 40 ? f[1] : f[0]}%${f[0] < 100 ? A.metric[FI[f[3]]] : ''}</span></button></li>`;
    const band = (t, s, list) => (list.length ? `<div class="band"><h4>${t}<small>${s}</small></h4><ul>${list.map(tile).join('')}</ul></div>` : '');
    return `<p class="keyline"><span class="ky ky-r">rain alone</span><span class="ky ky-w">extra with irrigation</span></p><p class="keyline">Held back by: <span>${A.metric.rain}rain</span><span>${A.metric.temp}heat or cold</span><span>${A.metric.ph}soil pH</span></p>
      ${band('Grows well', '70% or more', all.filter(([, f]) => f[0] >= 70))}${band('Can work', '40 to 69%', all.filter(([, f]) => f[0] >= 40 && f[0] < 70))}${band('Only with irrigation', 'too dry on rain alone', all.filter(([, f]) => f[0] < 40 && f[1] >= 40))}${band('Hard here', 'under 40%', all.filter(([, f]) => f[1] < 40))}
      <div class="mt-line" data-match-line aria-live="polite">${all.length ? '<p>Tap a crop to see when to plant it and how far apart.</p>' : ''}</div>`;
  }
  /* official figures: c.grown holds the food crops, c.more the rest, both as [ha, tonnes] for five years, oldest first */
  const recs = (c) => ({ ...c.grown, ...c.more }), last = (g, o) => { for (let i = 8 + o; i >= 0; i -= 2) if (g[i] != null) return g[i]; return null; };
  const both = (g) => { for (let i = 8; i >= 0; i -= 2) if (g[i] && g[i + 1] != null) return [g[i], g[i + 1]]; return null; };
  const OF = { tea: 'fresh leaf', coffee: 'dry coffee beans', sugarcane: 'sugar made', cotton: 'seed cotton', sisal: 'fibre', pyrethrum: 'dry flowers', macadamia: 'nuts', cashew: 'nuts', rice: 'rice, main irrigation schemes' };
  const items = (c) => Object.entries(recs(c)).map(([k, g]) => { const p = k === 'sugarcane' || c.joined[k] ? null : both(g); return { k, ha: last(g, 0) || 0, t: last(g, 1) || 0, y: p && p[1] / p[0] / 2.471, p, with: c.joined[k] }; });
  const all47 = Object.fromEntries(ids.map((i) => [i, items(C[i])])), sorted = (list, by) => list.filter((x) => x[by] > 0).sort((a, b) => b[by] - a[by]);
  const planted = (c) => sorted(items(c), 'ha').map((x) => x.k);
  const sumOf = (group) => { const o = {}; group.forEach((i) => all47[i].forEach((x) => { const q = o[x.k] ||= { k: x.k, ha: 0, t: 0, n: 0, a: 0, h: 0, topha: [0], topt: [0] }; q.ha += x.ha; q.t += x.t; if (x.p) { q.a += x.p[0]; q.h += x.p[1]; q.n++; } if (x.ha > q.topha[0]) q.topha = [x.ha, i]; if (x.t > q.topt[0]) q.topt = [x.t, i]; })); return Object.values(o).map((q) => ({ ...q, y: q.a ? q.h / q.a / 2.471 : null })); };
  const KENYA = Object.fromEntries(sumOf(ids).map((x) => [x.k, x]));
  const small = (v) => (v < 10 ? n1(v) : n0(v)), asAcres = (ha) => `${small(ha * 2.471)} acres`;
  const each = (k, y) => (k === 'maize' ? `${n1(y * 1000 / 90)} bags` : y < 1 ? `${n0(y * 1000)} kg` : `${n1(y)} tonnes`);
  function tops(list, show, region) { // the most planted or the most harvested crops, longest bar first
    const by = S.by, v = sorted(list, by), max = v[0]?.[by] || 1;
    const row = (x) => { const d = !region && x.y && KENYA[x.k].n > 2 ? x.y / KENYA[x.k].y - 1 : null, other = by === 'ha' ? (x.t ? `${small(x.t)} tonnes${OF[x.k] ? ` of ${OF[x.k]}` : ''}` : 'harvest not published') : (x.ha ? `${OF[x.k] ? `${OF[x.k]}, ` : ''}${asAcres(x.ha)}` : OF[x.k] || 'land not published');
      return `<li>${A.crop(x.k)}<div><p><b>${name(x.k)}</b><span>${by === 'ha' ? asAcres(x.ha) : `${small(x.t)} tonnes`}</span></p><svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect width="${Math.max(.6, x[by] / max * 100)}" height="8"/></svg><small>${other}${x.with ? `<i>counted with ${esc(x.with)}</i>` : ''}${region ? `<button type="button" data-go="${x[`top${by}`][1]}">Most in ${esc(C[x[`top${by}`][1]].name)}</button>` : ''}${x.y && !region ? `<em class="${d == null ? '' : d >= 0 ? 'up' : 'dn'}">${each(x.k, x.y)} an acre${d == null ? '' : `, ${d >= 0 ? '▲' : '▼'} ${n0(Math.abs(d) * 100)}% ${d >= 0 ? 'above' : 'below'} Kenya`}</em>` : ''}</small></div></li>`; };
    return `<div class="by" role="group" aria-label="Rank crops by"><button type="button" data-by="ha" aria-pressed="${by === 'ha'}">Most planted</button><button type="button" data-by="t" aria-pressed="${by === 't'}">Most harvested</button></div>
      <ul class="grew">${v.slice(0, show).map(row).join('')}</ul>${v.length > show ? `<details class="more"><summary>Show all ${v.length} crops</summary><ul class="grew">${v.slice(show).map(row).join('')}</ul></details>` : ''}
      <p class="soft">Latest official figures. Fruit, vegetables and miraa are missing because the national report does not count them by county.</p>`;
  }

  /* ---------- county panel ---------- */

  const WHY = { rain: 'rain', heat: 'temperature', soil: 'soil pH' };
  /* crop cards: a 12-month strip shows when to plant, wait and pick */
  // Months from planting to first and last harvest; trees: years to the first fruit. Same ranges as the crop guides.
  const MON = { maize: [4, 7], beans: [2, 3], sorghum: [3, 4], millet: [3, 4], pearlmillet: [2, 3], cowpeas: [2, 3], greengrams: [2, 3], pigeonpeas: [4, 6], potatoes: [3, 4], sweetpotatoes: [4, 5], cassava: [9, 11], groundnuts: [3, 4], wheat: [4, 5], barley: [3, 4], sunflower: [3, 4], sesame: [3, 4], soybeans: [3, 4], cotton: [5, 6], onions: [4, 5], tomatoes: [3, 5], cabbage: [3, 4], kale: [2, 6], carrots: [3, 4], peas: [2, 3], chilli: [3, 7], watermelon: [2, 3], pawpaw: [9, 11] };
  const FRUIT = { avocado: [3], mango: [3, 4], macadamia: [4, 5], cashew: [3, 4], coconut: [5, 7], dates: [4, 6], coffee: [2, 3], tea: [2, 3], sugarcane: [2], sisal: [3], banana: [1, 2], passion: [1] };
  const DROPS = { sorghum: 1, pearlmillet: 1, cowpeas: 1, greengrams: 1, pigeonpeas: 1, sesame: 1, cassava: 1, millet: 1, tomatoes: 3, cabbage: 3, kale: 3, watermelon: 3, banana: 3, tea: 3, sugarcane: 3, rice: 3, sisal: 1, potatoes: 3, onions: 3, carrots: 3, peas: 3, dates: 3, passion: 3 };
  const shp = (d, fill, more = '') => `<path d="${d}" fill="${fill}"${more}/>`, ic = (x) => `<svg class="fi" viewBox="0 0 32 32" aria-hidden="true">${x}</svg>`;
  const DROP = 'M8 1c4 6 6 8 6 12a6 6 0 0 1-12 0c0-4 2-6 6-12Z';
  const level = (n, word) => `<svg class="lv3" viewBox="0 0 52 20" role="img" aria-label="${word}">${[0, 1, 2].map((i) => `<path transform="translate(${i * 18})" d="${DROP}" class="${i < n ? 'on' : ''}"/>`).join('')}</svg>`;
  const BUY = {
    ship: ic(shp('M3 19h26l-4 8H7Z', '#0a0a0a') + shp('M7 12h6v6H7ZM14 12h6v6h-6Z', '#bb0000') + shp('M21 8h4v10h-4Z', '#006600')),
    shop: ic(shp('M4 12h24v16H4Z', '#f0b63f') + shp('M2 5h28v4a4 4 0 0 1-7 2 4 4 0 0 1-7 0 4 4 0 0 1-7 0 4 4 0 0 1-7-2Z', '#bb0000') + shp('M13 18h6v10h-6Z', '#0a0a0a')),
    mill: ic(shp('M3 28V14l8 5v-5l8 5V6h7l2 22Z', '#55534d') + shp('M7 22h4v3H7ZM14 22h4v3h-4Z', '#f0b63f')),
    school: ic(shp('M16 3l14 7H2Z', '#bb0000') + shp('M5 11h22v17H5Z', '#f0b63f') + shp('M13 18h6v10h-6Z', '#0a0a0a')),
  };
  const buyers = (k) => { // up to three pictures from the guide's buyers
    const t = G[k][3], out = [];
    for (const [re, i, w] of [[/export/i, 'ship', 'Exporters'], [/market/i, 'shop', 'Markets'], [/brewer|maltster/i, 'mill', 'Brewers'], [/mill/i, 'mill', 'Millers'], [/oil/i, 'mill', 'Oil makers'], [/ginner/i, 'mill', 'Ginneries'], [/crisp/i, 'mill', 'Crisp makers'], [/juice/i, 'mill', 'Juice makers'], [/feed/i, 'mill', 'Feed makers'], [/factor|process|makers/i, 'mill', 'Factories'], [/school/i, 'school', 'Schools'], [/hotel/i, 'shop', 'Hotels'], [/trader/i, 'shop', 'Traders']]) if (re.test(t) && out.length < 3 && !(w === 'Factories' && out.some((x) => x[0] === 'mill'))) out.push([i, w]);
    return out;
  };
  const strip = (c, k) => {
    const p = c.fit[k]?.[2], tree = FRUIT[k];
    if (tree) { const n = tree.at(-1) + 1, first = tree[0]; return `<ol class="cal cal-y">${Array.from({ length: n }, (_, i) => { const y = i + 1, z = y === 1 ? 'pt' : y >= first ? 'hv' : 'gw'; return `<li class="${z}"><i></i>Year ${y}</li>`; }).join('')}</ol>`; }
    const s = p ?? seasons(c)[0], t = warm(c); let [a, b] = MON[k]; if (k === 'maize') [a, b] = t >= 22 ? [4, 4] : t >= 18 ? [5, 5] : [6, 7];
    const kind = (m) => { const d = (m - s + 12) % 12; return d === 0 ? 'pt' : d >= a && d <= b ? 'hv' : d < a ? 'gw' : ''; };
    return `<ol class="cal" aria-label="Plant in ${LONG[s]}, harvest ${a === b ? `after about ${a}` : `after ${a} to ${b}`} months">${D.months.map((m, i) => `<li class="${kind(i)}"><i></i>${m[0]}</li>`).join('')}</ol>`;
  };
  const calKey = '<p class="cal-k"><span class="pt">plant</span><span class="gw">growing</span><span class="hv">harvest</span></p>';
  function cropCard(c, k, L) {
    const w = DROPS[k] || 2, far = G[k][1].split(/,| \(| after| on /)[0];
    return `<li class="cc"><header>${A.crop(k)}<h4>${name(k)}</h4><p>${level(w, ['', 'Needs little water', 'Needs some water', 'Needs a lot of water'][w])}<span>${['', 'little', 'some', 'lots of'][w]} water</span></p></header>${strip(c, k)}
      <ul class="cc-b">${buyers(k).map(([i, t]) => `<li>${BUY[i]}${t}</li>`).join('')}${L === 'beginner' ? '' : `<li class="cc-s">${ic('<path d="M6 8v16M26 8v16M8 16h16M12 12l-4 4 4 4M20 12l4 4-4 4" fill="none" stroke="#006600" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>')}${far.replace(/^Rows (\d+ cm) apart$/, 'Rows $1')}</li>`}</ul>
      <details><summary>How to grow it</summary><p>${G[k][0]}</p></details></li>`;
  }
  function growTab(c, L) {
    const first = planted(c)[0], risky = c.risky, picks = (list) => `<ul class="picks">${list.map((k) => `<li>${A.crop(k)}${name(k).replace(/ \(.*/, '')}</li>`).join('')}</ul>`;
    const card = (k) => cropCard(c, k, L);
    const warn = risky.length ? careful(c, risky) : '';
    const herd = c.herd ? `<p class="soft">Much of this county is dry grazing land. Goats, sheep, cattle${year(c) < 700 ? ' and camels' : ''} matter as much as crops.</p>` : '';
    const best = c.best.length ? `${calKey}<ul class="ccs">${c.best.slice(0, L === 'beginner' ? 3 : 4).map(card).join('')}</ul>` : '<p>Rain alone is too little for most crops here. Grow with irrigation, or keep animals.</p>';
    const irr = c.irr.length ? `<h3>If you have water to irrigate</h3>${picks(c.irr)}` : '';
    const top = `<h3>Top crops in ${esc(c.name)}</h3>${tops(items(c), L === 'beginner' ? 5 : 6)}`;
    if (L === 'beginner') return `${top}<h3>Best to grow here</h3>${best}${warn}${irr}${c.alt.length ? `<h3>Try something different</h3>${picks(c.alt)}<p class="soft">These suit the weather and soil here, and fewer farmers sell them.</p>` : ''}${herd}`;
    const alts = c.alt.length ? `<h3>Alternatives to what everyone grows</h3><ul class="mts">${c.alt.map((k) => meter(name(k), Math.max(c.fit[k][0], c.score[k] || 0), D.farmKg[k] ? `farm value about KSh ${n0(D.farmKg[k])} a kg` : G[k][3])).join('')}</ul>` : '';
    const rest = [...c.also.filter((k) => !recs(c)[k] && !c.joined[k]).map((k) => name(k).toLowerCase()), ...Object.keys(c.joined).filter((k) => !recs(c)[k]).map((k) => `${name(k).toLowerCase()} (counted with ${esc(c.joined[k])})`)], also = rest.length ? `<p class="soft"><b>Also grown here:</b> ${rest.join(', ')}.</p>` : '';
    if (L === 'intermediate') return `${top}${also}<h3>Best to grow here</h3>${best}${warn}${irr}${alts}${herd}`;
    const years = planted(c).filter((k) => { const g = recs(c)[k]; return !c.joined[k] && [0, 2, 4, 6, 8].filter((i) => g[i] && g[i + 1] != null).length > 1; });
    S.trend = years.includes(S.trend) ? S.trend : years[0] || first; const g = recs(c)[S.trend];
    return `${top}${also}<h3>Five-year record</h3><div class="chips chips-light chips-s" role="group" aria-label="Crop">${years.map((k) => `<button type="button" data-trend="${k}" aria-pressed="${k === S.trend}">${name(k)}</button>`).join('')}</div>
      ${record(S.trend, g)}${warn}
      <h3>Crop match</h3><p class="soft">How well this county’s rain, heat and soil suit each crop. A fuller ring is a better match.</p>
      ${match(c)}${c.proven.length ? `<p class="soft"><b>Better than the rings suggest:</b> ${c.proven.map((k) => name(k).toLowerCase()).join(', ')}. These rings use the county average, but farmers here find spots where these grow well.</p>` : ''}${herd}`;
  }
  // What to do at this pH: [picture, what, a few words]
  const phDo = (p) => (p < 5.5 ? ['Too sour', [['lime', 'Spread lime', 'before you plant'], ['manure', 'Add manure', 'every season'], ['swap', 'Rest from DAP', 'it makes soil more sour']]]
    : p < 6 ? ['A little sour', [['can', 'Use CAN', 'to top dress'], ['manure', 'Add manure', 'every season'], ['keep', 'Test again', 'in 2 to 3 years']]]
    : p <= 7.3 ? ['Just right', [['keep', 'Keep it covered', 'with old stalks'], ['manure', 'Add manure', 'every season'], ['swap', 'Change crops', 'each season']]]
    : ['Chalky', [['noash', 'No lime, no ash', 'they make it worse'], ['manure', 'Add manure', 'lots, every season'], ['swap', 'Pick tough crops', 'shown below']]]);
  const scale = (p, lo, hi) => { const X = (v) => (v - 4) / 5 * 560; return `<svg class="phs" viewBox="0 0 560 54" role="img" aria-label="pH ${p} on a scale from 4 to 9">${[4, 5.5, 6, 7.3].map((a, i) => { const b = [5.5, 6, 7.3, 9][i]; return `<rect class="ph${i}" x="${X(a) + 1}" y="22" width="${X(b) - X(a) - 2}" height="12"/>`; }).join('')}${lo ? `<path class="phr" d="M${X(lo)} 40v6H${X(hi)}v-6"/>` : ''}<path class="phm" d="M${X(p)} 20l-8-13h16Z"/></svg>`; };
  const gauge = (v, max, cuts, words, label) => { // a bar in bands with a marker, like the pH scale
    const X = (x) => Math.min(x, max) / max * 560, all = [0, ...cuts, max];
    return `<svg class="phs gg" viewBox="0 0 560 66" role="img" aria-label="${label}">${words.map((w, i) => `<rect class="gg${i}" x="${X(all[i]) + 1}" y="22" width="${X(all[i + 1]) - X(all[i]) - 2}" height="16"/><text x="${(X(all[i]) + X(all[i + 1])) / 2}" y="60">${w}</text>`).join('')}<path class="phm" d="M${Math.max(8, Math.min(552, X(v)))} 20l-8-13h16Z"/></svg>`;
  };
  function jar(s) { // shake soil and water in a jar: sand sinks first, clay last
    const silt = 100 - s.clay - s.sand, H = 150, rows = [['clay', s.clay, '#7a3b22'], ['silt', silt, '#b98a5b'], ['sand', s.sand, '#e6c98c']]; let y = 34;
    return `<svg class="jar" viewBox="0 0 250 200" role="img" aria-label="Sand ${n0(s.sand)}%, silt ${n0(silt)}%, clay ${n0(s.clay)}%"><path d="M22 14h76v12H22Z" fill="#0a0a0a"/><path d="M18 28h84v152a10 10 0 0 1-10 10H28a10 10 0 0 1-10-10Z" fill="#fff" stroke="#0a0a0a" stroke-width="3"/>${rows.map(([n, v, col]) => { const h = v / 100 * H, o = `<rect x="22" y="${y + 1}" width="76" height="${h - 2}" fill="${col}"/><path d="M102 ${y + h / 2}h22" stroke="#0a0a0a" stroke-width="1.5"/><text x="132" y="${y + h / 2 + 6}"><tspan class="jar-n">${n0(v)}%</tspan> ${n}</text>`; y += h; return o; }).join('')}</svg>`;
  }
  const dots = (n, label) => `<li><span class="d3" aria-hidden="true">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</span><b>${label}</b><em>${['', 'low', 'medium', 'high'][n]}</em></li>`;
  const LEAF = '<svg class="ci" viewBox="0 0 48 48" aria-hidden="true"><path d="M4 40h40" stroke="#7a3b22" stroke-width="5" stroke-linecap="round"/><path d="M24 38C10 38 6 28 6 20c10 0 18 6 18 18ZM24 38c14 0 18-10 18-18-10 0-18 6-18 18ZM24 34c-7-6-7-16 0-24 7 8 7 18 0 24Z" fill="#006600"/></svg>';
  function soilTab(c, L) {
    const s = c.soil, [w, todo] = phDo(s.phh2o), clayey = s.clay >= 40, sandy = s.sand >= 50, adv = L === 'advanced', beg = L === 'beginner';
    const om = s.om < 2.5 ? 'Low' : s.om < 5 ? 'Fair' : 'Good', feel = clayey ? 'Heavy and sticky' : sandy ? 'Loose and sandy' : 'Mixed and loamy';
    return `<h3>${beg ? phWord(s.phh2o) : `pH ${s.phh2o.toFixed(1)}: ${w.toLowerCase()}`}</h3>${scale(s.phh2o, beg ? 0 : s.phlo, s.phhi)}<p class="ends"><span>sour</span><span>chalky</span></p>${beg ? '' : `<p class="soft">Bracket: most fields, ${s.phlo.toFixed(1)} to ${s.phhi.toFixed(1)}</p>`}
      <ul class="todo">${todo.map(([i, a, b]) => `<li>${A.add[i]}<b>${a}</b><span>${b}</span></li>`).join('')}</ul>
      <h3>Happy in this soil</h3><ul class="picks">${c.best.slice(0, 4).map((k) => `<li>${A.crop(k)}${name(k).replace(/ \(.*/, '')}</li>`).join('')}</ul>
      <h3>Food in the soil: ${om.toLowerCase()}</h3>${gauge(s.om, 8, [2.5, 5], ['low', 'fair', 'good'], `Organic matter ${n1(s.om)}%, ${om.toLowerCase()}`)}<p class="soft">${beg ? '' : `<b>${n1(s.om)}% organic matter.</b> `}${s.om < 5 ? 'Manure, compost and old stalks raise it.' : 'Never burn stalks, and it stays high.'}</p>
      <h3>${feel}</h3><div class="feel">${jar(s)}<ul class="d3s">${dots(clayey ? 3 : sandy ? 1 : 2, 'Holds water')}${dots(clayey ? 1 : sandy ? 3 : 2, 'Easy to dig')}${dots(clayey ? 3 : sandy ? 1 : 2, 'Holds plant food')}</ul></div>
      <h3>Plant in this order</h3>${rotation(c)}
      ${adv ? `<ul class="stats"><li><b>${n1(s.om / 1.724 * 10)}</b>g/kg organic carbon</li><li><b>${esc(s.texture)}</b>texture class</li>${s.phlo < 5.5 ? '<li><b>0.8 t</b>lime an acre to try, if your test is under 5.5</li>' : ''}</ul>` : ''}
      <p class="soft">County average. Test your own field to be sure.</p>`;
  }
  function rotation(c) {
    const val = (k) => c.score[k] ?? c.fit[k][0], pickOf = (list) => list.slice().sort((a, b) => val(b) - val(a) || c.fit[b][1] - c.fit[a][1])[0];
    const r = [pickOf(['maize', 'sorghum', 'pearlmillet', 'millet']), pickOf(['beans', 'cowpeas', 'greengrams', 'pigeonpeas']), pickOf(['potatoes', 'sweetpotatoes', 'onions', 'cassava', 'sesame'])];
    return `<ol class="cp-rot">${r.map((k, i) => `<li><span>${A.crop(k)}</span><b>${name(k).replace(/ \(.*/, '')}</b><em>${val(k) < 40 ? 'needs water' : ['eats plant food', 'feeds the soil', 'breaks pests'][i]}</em></li>`).join('')}<li><span>${LEAF}</span><b>Cover crop</b><em>rests the soil</em></li></ol>`;
  }
  const hot = (t) => [16, 19, 22, 25, 28].filter((x) => t >= x).length;
  function rainTab(c, L) {
    const y = year(c), pl = seasons(c), max = Math.max(...c.r), beg = L === 'beginner', big3 = [['Driest', c.dryYear[1]], ['Usual', y], ['Wettest', c.wetYear[1]]], top = Math.max(...big3.map((x) => x[1]));
    const month = (m, i) => { const h = Math.max(2, c.r[i] / max * 100); return `<li class="${pl.includes(i) ? 'is-pl' : ''}"><span class="wx-t h${hot(c.t[i])}">${n0(c.t[i])}°</span><span class="wx-r"><b>${n0(c.r[i])}</b><svg viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true"><rect y="${100 - h}" width="10" height="${h}"/></svg></span><span class="wx-m">${m}</span></li>`; };
    const tank = ([w, v]) => { const h = v / top * 84; return `<li><svg viewBox="0 0 70 100" aria-hidden="true"><path d="M6 8v82a6 6 0 0 0 6 6h46a6 6 0 0 0 6-6V8" fill="#fff" stroke="#0a0a0a" stroke-width="3"/><path d="M8 ${93 - h}q13-5 27 0t27 0V89a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5Z" class="tk"/></svg><b>${n0(v)} mm</b><span>${w} year</span></li>`; };
    return `<h3>${rainWord(y)}, ${heatWord(warm(c)).toLowerCase()} weather</h3>
      <div class="wx"><p class="wx-k"><span class="k-t">${A.metric.temp}heat, °C</span><span class="k-r">${A.metric.rain}rain, mm</span><span class="k-p">planting month</span></p><ol>${D.months.map(month).join('')}</ol></div>
      <p class="plant-in">${LEAF}<span>Plant in <b>${plant(c)}</b>, when the rain starts</span></p>
      ${beg ? '' : `<h3>Good years and bad years</h3><ul class="tanks">${big3.map(tank).join('')}</ul>`}
      ${L === 'advanced' ? `<ul class="stats"><li>${A.icon.sun}<b>${n1(c.sun.sun)}</b>kWh/m² of sun a day</li><li>${A.icon.sun}<b>${n1(c.sun.low)}</b>in the darkest month</li><li>${A.metric.rain}<b>${n0(c.sun.rh)}%</b>average humidity</li></ul>` : ''}
      <p class="soft">Rain can start late. Check the Kenya Met forecast first.</p>`;
  }
  function coldTab(c, L, id) {
    const per = ['potatoes', 'sweetpotatoes'].reduce((a, k) => a + (c.grown[k]?.[9] || 0), 0), rank = ids.slice().sort((a, b) => C[a].cold.kw - C[b].cold.kw).indexOf(id) + 1, n = Math.round(c.cold.kw / .4), I = A.icon;
    let h = `<h3>A 5-tonne solar cold room in ${esc(c.name)}</h3><div class="kitpic">${A.kit(c.cold.kw, c.cold.kwh)}<ul><li><b>${n} panels</b>${c.cold.kw} kW of sun power</li><li><b>${n0(c.cold.kwh)} kWh</b>battery for a day with no sun</li><li><b>5 tonnes</b>of food kept cool</li></ul></div>
      <div class="cost-tag">${I.coin}<p><b>About KSh 3.9 million</b>typical price, US$30,000. Share it between many farmers.</p></div>
      <div class="rank"><p><b>${rank <= 12 ? 'Cheap to cool' : rank > 35 ? 'Needs a bigger kit' : 'An average kit'}</b><span>${rank} of 47</span></p><svg viewBox="0 0 470 26" preserveAspectRatio="none" aria-hidden="true">${Array.from({ length: 47 }, (_, i) => `<rect x="${i * 10 + 1}" y="${i === rank - 1 ? 0 : 7}" width="8" height="${i === rank - 1 ? 26 : 12}" class="${i === rank - 1 ? 'on' : ''}"/>`).join('')}</svg><p class="ends"><span>fewest panels</span><span>most panels</span></p></div>`;
    if (L !== 'beginner') { const row = (t, bad) => `<li><p><b>${t}</b><span>${bad} t lost</span></p><div>${Array.from({ length: 26 }, (_, i) => `<i class="${i < Math.floor(bad / 10) ? 'bad' : i * 10 < bad ? 'half' : ''}"></i>`).join('')}</div></li>`; h += `<h3>What it could save in a year</h3><ul class="saves">${row('No cold room', 78)}${row('With one', 5)}</ul><p class="soft">Each crate is 10 tonnes. 260 tonnes pass through a room filled once a week. It saves <b>about 73 tonnes</b>.${per ? ` ${esc(c.name)} grew ${n0(per)} tonnes of potatoes and sweet potatoes in a year.` : ''}</p>`; }
    if (L === 'advanced') h += `<h3>How we sized it</h3><ol class="sizing"><li>${I.panel}<b>5 kW</b><span>standard kit, made for 5.5 hours of strong sun</span></li><li class="op">×</li><li>${I.sun}<b>${n1(5.5 / c.sun.low)}</b><span>this county’s darkest month has ${c.sun.low} hours</span></li><li class="op">×</li><li>${I.hot}<b>${n0(c.cold.kwh / 27.5 * 100)}%</b><span>heat to remove, against the standard</span></li><li class="op">=</li><li class="is-sum">${I.battery}<b>${c.cold.kw} kW</b><span>using ${n0(c.cold.kwh)} kWh a day</span></li></ol>`;
    return h + '<p class="soft">Sizes are our estimate, with 400-watt panels. Get a quote before you buy. Dry grain needs a dry store, not a cold one.</p>';
  }  const TABS = { grow: ['Grow', growTab], soil: ['Soil', soilTab], rain: ['Weather', rainTab] };
  const panel = $('[data-panel]');
  function regionPanel() { // a whole region, or Kenya: county figures added up
    const r = S.region, list = inRegion(r), sum = sumOf(list), first = (by) => name(sorted(sum, by)[0].k).replace(/ \(.*/, '');
    panel.innerHTML = `<header class="cp-head"><p class="cp-k">${r === 'Kenya' ? 'All 47 counties together' : 'Region'}</p><h2>${r}</h2></header>
      <ul class="cp-facts"><li><b>${list.length}</b><span>${list.length === 1 ? 'county' : 'counties'}</span></li><li><b>${first('ha')}</b><span>most planted</span></li><li><b>${first('t')}</b><span>most harvested</span></li></ul>
      <div class="cp-body"><h3>Top crops in ${r}</h3>${tops(sum, 8, true)}${r === 'Kenya' ? '' : `<h3>Counties</h3><div class="chips chips-light chips-s">${list.map((i) => `<button type="button" data-go="${i}">${esc(C[i].name)}</button>`).join('')}</div>`}</div>`;
  }
  function county() {
    if (S.region) return regionPanel();
    const c = C[S.county], L = S.level;
    if (!c) {
      panel.innerHTML = `<div class="cp-empty"><p class="cp-k">Start here</p><h2>Which county is yours?</h2><p>Touch it on the map or choose it from the list. Not sure? Try one of these.</p><div class="chips chips-light">${['nakuru', 'kilifi', 'uasin-gishu', 'kitui', 'turkana'].map((i) => `<button type="button" data-go="${i}">${C[i].name}</button>`).join('')}</div></div>`; return;
    }
    const f = L === 'beginner' ? [[rainWord(year(c)), 'each year'], [heatWord(warm(c)), 'most of the year'], [phWord(c.soil.phh2o), 'on average'], [plant(c), 'time to plant']]
      : [[`${n0(year(c))} mm`, 'rain a year'], [`${n1(warm(c))} °C`, 'average'], [`pH ${c.soil.phh2o.toFixed(1)}`, c.soil.texture], [plant(c), 'planting starts']];
    panel.innerHTML = `<header class="cp-head"><p class="cp-k"><button type="button" data-region="${c.region}">${c.region} region</button> · main town ${c.town}</p><h2>${esc(c.name)}</h2><div class="cp-nav"><button type="button" data-step="-1" aria-label="Previous county">←</button><button type="button" data-step="1" aria-label="Next county">→</button></div></header>
      <ul class="cp-facts">${f.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ul>
      <div class="cp-tabs" role="tablist" aria-label="${esc(c.name)}">${Object.entries(TABS).map(([k, [t]]) => `<button type="button" role="tab" id="tab-${k}" aria-controls="cp-body" aria-selected="${k === S.tab}" tabindex="${k === S.tab ? 0 : -1}" data-tab="${k}">${t}</button>`).join('')}</div>
      <div class="cp-body" id="cp-body" role="tabpanel" aria-labelledby="tab-${S.tab}">${TABS[S.tab][1](c, L)}</div>`;
  }
  panel.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.by) { S.by = d.by; county(); return $(`[data-by="${d.by}"]`, panel).focus({ preventScroll: true }); }
    if (d.region) return pickRegion(d.region, true);
    if (d.go) return pick(d.go, true);
    if (d.step) { pick(ids[(ids.indexOf(S.county) + +d.step + ids.length) % ids.length]); return $(`[data-step="${d.step}"]`, panel).focus({ preventScroll: true }); }
    if (d.tab) { S.tab = d.tab; county(); return $(`[data-tab="${d.tab}"]`, panel).focus({ preventScroll: true }); }
    if (d.match) { $$('[data-match]', panel).forEach((x) => x.setAttribute('aria-pressed', x === b)); const o = $('[data-match-line]', panel); o.classList.add('is-on'); o.innerHTML = matchLine(C[S.county], d.match); return; }
    if (d.trend) { S.trend = d.trend; county(); $(`[data-trend="${d.trend}"]`, panel).focus({ preventScroll: true }); }
  });
  panel.addEventListener('keydown', (e) => {
    if (!e.target.dataset.tab || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    const k = Object.keys(TABS); S.tab = k[(k.indexOf(S.tab) + (e.key === 'ArrowRight' ? 1 : -1) + k.length) % k.length]; county(); $(`[data-tab="${S.tab}"]`, panel).focus({ preventScroll: true });
  });

  /* ---------- compare all 47: a skyline of every county, then two side by side ---------- */
  const sky = $('[data-sky]'), read = $('[data-sky-read]'), duel = ['nakuru', 'kitui']; let order = [];
  $$('[data-duel]').forEach((s, n) => {
    s.innerHTML = ids.slice().sort((a, b) => C[a].name.localeCompare(C[b].name)).map((i) => `<option value="${i}">${esc(C[i].name)}</option>`).join('');
    s.addEventListener('change', () => { duel[n] = s.value; if (!n) pick(s.value); else compare(); });
  });
  function say(i) {
    const m = M[S.metric], n = order.findIndex((x) => x[0] === i); if (n < 0) { read.innerHTML = `<b>${esc(C[i].name)}</b><span>no record</span>`; return; }
    read.innerHTML = `${window.EDU_ART.metric[S.metric] || ''}<b>${esc(C[i].name)}</b><span>${m.d(order[n][1])} ${m.u}</span><em>${n + 1} of ${order.length}</em>`;
    $$('g', sky).forEach((g) => g.classList.toggle('is-on', g.dataset.i === i));
  }
  function compare() {
    const m = M[S.metric], q = ramp(S.metric); if (S.county) duel[0] = S.county; if (duel[1] === duel[0]) duel[1] = duel[0] === 'kitui' ? 'nakuru' : 'kitui';
    order = ids.map((i) => [i, m.f(C[i])]).filter((x) => x[1] != null).sort((a, b) => (m.low ? a[1] - b[1] : b[1] - a[1]));
    const max = Math.max(...order.map((x) => x[1])), w = 940 / order.length;
    $('[data-comp-note]').textContent = m.note;
    sky.innerHTML = order.map(([i, v], k) => { const h = Math.max(3, v / max * 236), x = k * w + 2, b = w - 4; return `<g data-i="${i}" class="k${step(v, q)}${i === duel[0] ? ' is-a' : i === duel[1] ? ' is-b' : ''}"><rect class="sky-hit" x="${k * w}" width="${w}" height="260"/><path d="M${x} 260V${260 - h + 4}q0-4 4-4h${b - 8}q4 0 4 4V260Z"/></g>`; }).join('');
    $('[data-sky-ends]').innerHTML = `<span>${esc(C[order[0][0]].name)}</span><span>Slide across, or tap a bar</span><span>${esc(C[order.at(-1)[0]].name)}</span>`;
    say(duel[0]);
    $$('[data-duel]').forEach((s, n) => { s.value = duel[n]; });
    const [a, b] = duel.map((i) => C[i]);
    $('[data-duel-rows]').innerHTML = Object.entries(window.EDU_ART.metric).map(([k, icon]) => {
      const x = M[k], va = x.f(a), vb = x.f(b), top = Math.max(...ids.map((i) => x.f(C[i]) || 0)), bar = (v, c) => `<svg viewBox="0 0 100 14" preserveAspectRatio="none" class="${c}" aria-hidden="true"><rect ${c === 'da' ? `x="${100 - (v || 0) / top * 100}"` : ''} width="${(v || 0) / top * 100}" height="14"/></svg>`, t = (v) => (v == null ? 'none' : x.d(v));
      return `<li><b>${t(va)}</b>${bar(va, 'da')}<span class="duel-m">${icon}<i>${x.t}</i><small>${x.u}</small></span>${bar(vb, 'db')}<b>${t(vb)}</b></li>`;
    }).join('');
    if (!$('[data-table]').hidden) fullTable();
  }
  const at = (e) => { const b = sky.getBoundingClientRect(); return order[Math.max(0, Math.min(order.length - 1, Math.floor((e.clientX - b.left) / b.width * order.length)))]?.[0]; };
  sky.addEventListener('pointermove', (e) => say(at(e)));
  sky.addEventListener('pointerleave', () => say(duel[0]));
  sky.addEventListener('click', (e) => pick(at(e)));
  const COLS = () => Object.entries(M).filter(([, x]) => x.l.includes(S.level));  function fullTable() {
    const cols = COLS(), v = ids.slice().sort((a, b) => (S.sort === 'name' ? 0 : (M[S.sort || S.metric].f(C[b]) ?? -1) - (M[S.sort || S.metric].f(C[a]) ?? -1)));
    $('[data-table]').innerHTML = `<table><thead><tr><th scope="col"><button type="button" data-sort="name">County</button></th>${cols.map(([k, x]) => `<th scope="col"><button type="button" data-sort="${k}">${x.t}<small>${x.u}</small></button></th>`).join('')}<th scope="col">Most planted</th><th scope="col">Most harvested</th><th scope="col">Best match</th></tr></thead><tbody>${v.map((i) => `<tr><th scope="row">${esc(C[i].name)}</th>${cols.map(([, x]) => { const q = x.f(C[i]); return `<td>${q == null ? '–' : x.d(q)}</td>`; }).join('')}${['ha', 't'].map((by) => `<td class="tx">${sorted(all47[i], by).slice(0, 3).map((x) => name(x.k)).join(', ')}</td>`).join('')}<td class="tx">${C[i].best.slice(0, 3).map(name).join(', ') || 'Needs irrigation'}</td></tr>`).join('')}</tbody></table>`;
  }
  $('[data-table-open]').addEventListener('click', (e) => { const t = $('[data-table]'); t.hidden = !t.hidden; e.currentTarget.setAttribute('aria-expanded', !t.hidden); e.currentTarget.textContent = t.hidden ? 'See it as a table' : 'Hide the table'; if (!t.hidden) fullTable(); });
  $('[data-table]').addEventListener('click', (e) => { const b = e.target.closest('[data-sort]'); if (b) { S.sort = b.dataset.sort; fullTable(); $(`[data-sort="${S.sort}"]`).focus(); } });
  $('[data-csv]').addEventListener('click', () => {
    const q = (s) => `"${String(s).replace(/"/g, '""')}"`, cols = COLS();
    const text = [['County', ...cols.map(([, x]) => `${x.t} (${x.u})`), 'Most planted (acres)', 'Most harvested (tonnes)', 'Best match'], ...ids.map((i) => [C[i].name, ...cols.map(([, x]) => x.f(C[i])?.toFixed(2) ?? ''), sorted(all47[i], 'ha').map((x) => `${name(x.k)} ${n0(x.ha * 2.471)}`).join('; '), sorted(all47[i], 't').map((x) => `${name(x.k)} ${n0(x.t)}`).join('; '), C[i].best.map(name).join('; ')])].map((r) => r.map(q).join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv' })); a.download = 'kenya-counties-farming.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  /* ---------- money: one acre, one season, KSh ----------
     These crops fill every crop picker on the page, in the order below.
     seed: [label, shop price, government price]. dap and can are 50 kg bags. The rest are KSh an acre.
     goal: harvest of a well-kept farm that uses the seed and fertiliser charged here. life: years counted. cuts: harvests from one planting.
     range: published cost of one acre, checked December 2026 (sources at the foot of the page). */
  const BAG = { dap: [7000, 2000], can: [4480, 2000] }, RENT = 20000, WATER = 20000, KG = { bag: 90, sack: 50 };
  const CROPS = {
    maize: { land: 6000, goal: 18, seed: ['Certified seed, 10 kg', 3000, 1500], dap: 1, can: 1, work: 10000, spray: 3000, pack: 150, unit: ['bag', 'bags of 90 kg'], price: 4200, range: '30,000 to 50,000' },
    beans: { land: 6000, goal: 6, seed: ['Seed, 18 kg', 4500], dap: 1, work: 9000, spray: 2000, pack: 150, unit: ['bag', 'bags of 90 kg'], price: 8350 },
    greengrams: { land: 6000, goal: 6, seed: ['Seed, 4 kg', 1200], dap: 1, work: 9000, spray: 3000, pack: 150, unit: ['bag', 'bags of 90 kg'], price: 7370 },
    cowpeas: { land: 6000, goal: 6, seed: ['Seed, 10 kg', 2000], dap: 1, work: 8000, spray: 2700, pack: 150, unit: ['bag', 'bags of 90 kg'], price: 5260 },
    pigeonpeas: { land: 6000, goal: 8, seed: ['Seed, 8 kg', 2000], dap: .5, work: 9000, spray: 2500, pack: 150, unit: ['bag', 'bags of 90 kg'], price: 3470 },
    wheat: { land: 6000, seed: ['Seed, 50 kg', 6000], dap: 1, can: 1, work: 3000, spray: 9000, extra: ['Combine harvester', 5000], pack: 100, unit: ['bag', 'bags of 90 kg'], yield: 12, price: 5100, range: '40,000 to 50,000' },
    potatoes: { land: 8000, goal: 100, seed: ['Certified seed potatoes', 35000], dap: 3, can: 1, work: 20000, spray: 15000, pack: 50, unit: ['sack', 'sacks of 50 kg'], price: 1685, range: '90,000 to 155,000' },
    onions: { land: 8000, seed: ['Hybrid seed and nursery', 35000], dap: 2, can: 2, manure: 10000, work: 40000, spray: 15000, extra: ['Water', 20000], unit: ['kg', 'kg'], yield: 10000, price: 50, range: '83,000 to 200,000' },
    tomatoes: { land: 9000, seed: ['Seed and nursery', 10000], dap: 2, can: 2, manure: 12000, work: 35000, spray: 25000, extra: ['Stakes, string and water', 35000], unit: ['kg', 'kg'], yield: 8000, price: 40, range: '50,000 to 250,000' },
    cabbage: { land: 8000, seed: ['Hybrid seed and nursery', 15000], dap: 2, can: 3, manure: 10000, work: 25000, spray: 12000, extra: ['Water', 8000], unit: ['head', 'heads'], yield: 10000, price: 25, range: '95,000 to 120,000' },
    kale: { land: 8000, seed: ['Seedlings', 6800], dap: 1, can: 2, manure: 10000, work: 35700, spray: 11500, extra: ['Water', 10000], unit: ['kg', 'kg'], yield: 10000, price: 14 },
    avocado: { land: 8000, seed: ['80 grafted trees', 24000], manure: 20000, work: 12000, spray: 4000, extra: ['Water', 20000], unit: ['kg', 'kg'], yield: 7500, first: 3, full: 6, part: .25, life: 20, from: 'the Kenya average for grown trees', price: 38, range: '60,000 to 125,000', wait: 'Beans or vegetables between the young trees bring in extra money on top.' },
    tea: { land: 20000, seed: ['4,500 young bushes', 90000], dap: 2, manure: 10000, work: 50000, spray: 5000, unit: ['kg', 'kg of fresh leaf'], yield: 4500, first: 3, full: 5, part: .5, life: 20, from: 'close to the Kenya average for grown bushes', price: 25, range: '150,000 to 400,000', wait: 'The yearly tea bonus is not counted here, so it comes on top.' },
    coffee: { land: 20000, seed: ['1,000 grafted seedlings', 80000], dap: 2, can: 1, manure: 45000, work: 75000, spray: 20000, unit: ['kg', 'kg of fresh red coffee fruit'], yield: 3000, first: 3, full: 4, part: .5, life: 20, from: '3 kg from each tree. Neglected trees give under 2 kg, very well kept ones about 8 kg', price: 80, range: '170,000 to 360,000', wait: 'Beans between the young rows bring in extra money on top.' },
    sugarcane: { land: 15000, seed: ['Seed cane, 3 tonnes', 12000], dap: 2, can: 2, work: 18000, spray: 5000, extra: ['Cutting and transport to the mill', 35000], unit: ['tonne', 'tonnes'], yield: 25, from: 'the Kenya average', price: 5500, range: '90,000 to 110,000', cuts: [1, .9, .8], tip: 'One planting is cut three times. The roots grow back, so the second and third cuts cost less.' },
    rice: { land: 12000, seed: ['Seed, 25 kg', 3500], dap: 1, can: 2, work: 28000, spray: 5000, extra: ['Water fees, bird scaring, harvester', 18000], unit: ['kg', 'kg of unmilled rice'], yield: 2560, from: 'the average at the Mwea scheme', price: 85, range: '110,000 to 130,000 with rented land', tip: 'Rice needs a field you can flood, so it is mostly grown in irrigation schemes.' },
    barley: { land: 6000, seed: ['Seed, 40 kg', 5000], dap: 1, can: 1, work: 3000, spray: 9000, extra: ['Combine harvester', 5000], pack: 100, unit: ['bag', 'bags of 90 kg'], yield: 15, from: 'the Kenya average', price: 4480, tip: 'Most barley is grown on contract for beer makers. Agree a buyer before you plant.' },
    millet: { land: 6000, goal: 8, seed: ['Seed, 3 kg', 900], dap: 1, work: 20500, spray: 500, pack: 150, unit: ['bag', 'bags of 90 kg'], price: 7190, range: '35,000 to 60,000' },
    groundnuts: { land: 6000, seed: ['Seed, 35 kg', 9000], dap: .5, work: 10000, spray: 2000, unit: ['kg', 'kg'], yield: 370, from: 'the Kenya average', price: 182, range: '20,000 to 30,000' },
    sweetpotatoes: { land: 8000, seed: ['16,000 vines', 30000], dap: 1, work: 30000, spray: 2000, unit: ['kg', 'kg'], yield: 5100, from: 'the Kenya average', price: 32, range: '80,000 to 150,000' },
    cassava: { land: 6000, seed: ['4,000 cuttings', 20000], dap: 1, work: 25000, spray: 2000, unit: ['kg', 'kg'], yield: 5950, from: 'the Kenya average', price: 28, range: '40,000 to 100,000' },
    banana: { land: 8000, seed: ['450 tissue-culture plants', 58500], manure: 15000, work: 20000, spray: 3000, extra: ['Water', 15000], unit: ['kg', 'kg'], yield: 11000, first: 2, full: 2, life: 6, from: 'the Kenya average', price: 16, range: '100,000 to 120,000' },
    mango: { land: 8000, seed: ['80 grafted trees', 20000], manure: 15000, work: 12000, spray: 8000, unit: ['kg', 'kg'], yield: 4150, first: 3, full: 6, part: .25, life: 20, from: 'the Kenya average', price: 21, range: '42,000 to 110,000', wait: 'Beans or vegetables between the young trees bring in extra money on top.' },
    macadamia: { land: 20000, seed: ['60 grafted trees', 24000], dap: 1, can: 1, manure: 20000, work: 35000, spray: 5000, extra: ['Water', 25000], unit: ['kg', 'kg of nuts in shell'], yield: 2130, first: 4, full: 8, part: .5, life: 20, from: 'the Kenya average', price: 101, range: '150,000 to 400,000', wait: 'Beans or vegetables between the young trees bring in extra money on top.' },
    coconut: { land: 6000, seed: ['50 seedlings', 25000], manure: 5000, work: 10000, spray: 2000, unit: ['kg', 'kg of nuts'], yield: 470, first: 6, full: 8, part: .5, life: 20, from: 'the Kenya average', price: 108, wait: 'Other crops can grow under the palms and bring in extra money on top.' },
    cashew: { land: 5000, seed: ['70 grafted trees', 7000], manure: 3000, work: 8000, spray: 5000, unit: ['kg', 'kg of raw nuts'], yield: 500, first: 3, full: 6, part: .5, life: 20, from: 'KALRO’s figure for cared-for trees', price: 62, range: '22,000 to 86,000', wait: 'This is for young, sprayed trees. Kenya’s many old, neglected trees give only about 130 kg an acre.' },
    cotton: { land: 6000, seed: ['Improved seed, 1.5 kg', 6500], dap: .5, work: 15000, spray: 3500, unit: ['kg', 'kg of raw cotton'], yield: 700, from: 'a well-kept farm, below KALRO’s figure for its varieties', price: 72, range: '15,000 to 80,000', tip: 'This is for a well-kept farm. The average farm gets only about 150 kg an acre.' },
    sunflower: { land: 6000, seed: ['Certified seed', 3000], dap: 1, work: 10000, spray: 1000, unit: ['kg', 'kg of seed'], yield: 800, from: 'a well-kept farm', price: 56, range: 'about 30,000', tip: 'This is for a well-kept farm. The average farm gets about 470 kg an acre.' },
    sisal: { land: 6000, seed: ['1,600 young plants', 8000], work: 12000, spray: 0, extra: ['Machine to strip the leaves', 8000], unit: ['kg', 'kg of dry fibre'], yield: 375, first: 3, full: 3, life: 10, from: 'the Kenya average', price: 100, wait: 'Exporters get about KSh 217 a kilo, so selling as a group can pay more.' },
    pyrethrum: { land: 8000, seed: ['22,000 seedlings', 35000], dap: 1, manure: 10000, work: 30000, spray: 1000, unit: ['kg', 'kg of dry flowers'], yield: 300, first: 1, full: 1, life: 3, from: 'the middle of KALRO’s range', price: 308, range: '60,000 to 100,000', tip: 'The average farm gets about 170 kg an acre. Better flowers earn a higher price.' },
  };
  const ORDER = 'maize tea coffee sugarcane rice beans wheat potatoes banana sweetpotatoes cassava avocado mango macadamia onions tomatoes cabbage kale greengrams cowpeas pigeonpeas groundnuts millet barley coconut cashew cotton sunflower sisal pyrethrum'.split(' ');
  const crops = (button) => { // the county's five most planted crops first
    const c = C[S.county], top = (c ? planted(c) : sorted(Object.values(KENYA), 'ha').map((x) => x.k)).filter((k) => CROPS[k]).slice(0, 5);
    return [...top, ...ORDER.filter((k) => !top.includes(k))].map(button).join('');
  };
  const own = {}, plan = [{ k: 'maize', a: 1 }]; let act = 0; // own: prices people typed, for each crop
  const form = $('[data-cost-form]'), slider = $('[data-acres]'), art = window.EDU_ART;
  const toAcres = (v) => { const a = .25 * (400000 ** (v / 1000)); const s = a < 2 ? .25 : a < 10 ? .5 : a < 50 ? 1 : a < 200 ? 5 : a < 1000 ? 10 : a < 10000 ? 100 : 1000; return Math.max(.25, Math.round(a / s) * s); };
  const toSlider = (a) => Math.round(1000 * Math.log(a / .25) / Math.log(400000));
  const fmtA = (a) => ({ .25: '¼', .5: '½', .75: '¾' }[a] || nf.format(a));
  const fiveYear = (k) => { const g = C[S.county]?.grown[k]; let a = 0, p = 0; for (let i = 0; g && i < 10; i += 2) if (g[i] && g[i + 1] != null) { a += g[i]; p += g[i + 1]; } return a && p ? p / a * 1000 / 2.471 : null; };
  function harvest(k) { // [units an acre, where the figure comes from]
    const c = CROPS[k]; if (own[k]?.yield != null) return [own[k].yield, 'your figure'];
    if (c.yield != null) return [c.yield, c.from || 'a careful plan, near the low end of published harvests'];
    const avg = average(k), m = C[S.county], how = place(k); if (how === 'no') return [Math.max(1, Math.round(avg)), 'the average farm'];
    const fits = !m || how === 'water' ? 1 : Math.min(1, Math.max(.8, m.fit[k][0] / 100, (m.score[k] || 0) / 100)), good = Math.round(c.goal * fits * 2) / 2;
    return good > avg ? [good, 'a well-kept farm with good seed and fertiliser'] : [Math.round(avg), `the ${m.name} average`];
  }
  const average = (k) => (fiveYear(k) ?? nat(k) * 1000) / KG[CROPS[k].unit[0]];
  // Can this crop pay here? 'yes' on rain, 'water' with irrigation, 'no' when heat, cold or soil rule it out
  const tooWet = (k, c) => { // more rain than the crop can stand, so watering would not help
    const { months, need } = D.crops[k], at = c.fit[k]?.[2]; if (!need) return false;
    const rain = !months || at == null || ['cowpeas', 'greengrams', 'pigeonpeas', 'cotton'].includes(k) ? year(c) : sum(Array.from({ length: months }, (_, i) => c.r[(at + i) % 12]));
    return rain > need.r[2];
  };
  const place = (k) => {
    const c = C[S.county], g = c?.more[k]; if (!c || c.also.includes(k) || c.proven.includes(k) || (g && (last(g, 0) >= 100 || (k === 'rice' && last(g, 1))))) return 'yes';
    const f = c.fit[k] || (warm(c) < 18 ? [0, 0] : [year(c) >= 1100 ? 100 : 0, 100]);
    return Math.max(f[0], c.score[k] || 0) >= 40 ? 'yes' : f[1] >= 40 && !tooWet(k, c) ? 'water' : 'no';
  };
  const dry = (k) => place(k) === 'water' && !/water/i.test(CROPS[k].extra?.[0] || '');
  const priceOf = (k) => own[k]?.price ?? CROPS[k].price;
  function costs(k) {
    const c = CROPS[k], gov = form.sub.value === 'yes' ? 1 : 0, o = own[k] || {}, y = harvest(k)[0], b = (n) => `${n === .5 ? '½ bag' : n === 1 ? '1 bag' : `${n} bags`}`;
    return [['land', 'Ploughing and harrowing', c.land], ['seed', c.seed[0], gov ? c.seed[2] ?? c.seed[1] : c.seed[1]], c.dap && ['dap', `Planting fertiliser, ${b(c.dap)}`, c.dap * BAG.dap[gov]], c.can && ['can', `Top dressing, ${b(c.can)} CAN`, c.can * BAG.can[gov]], c.manure && ['manure', 'Manure', c.manure],
      ['work', 'Planting, weeding, harvest work', c.work], ['spray', 'Pest and weed control', c.spray], c.extra && ['extra', c.extra[0], c.extra[1]], dry(k) && ['water', 'Water for irrigation', WATER], c.pack && ['shell', `Bags and threshing`, y * c.pack], form.land.value === 'no' && ['rent', c.life ? 'Land rent, one year' : c.cuts ? 'Land rent, one cut' : 'Land rent for the season', c.cuts ? RENT * 1.5 : RENT]].filter(Boolean).map(([n, t, v]) => [n, t, o[n] ?? v]);
  }
  const perAcre = (k) => sum(costs(k).map((x) => x[2]));
  function picker() {
    $('[data-plan]').innerHTML = plan.map((x, n) => `<span class="pl${n === act ? ' is-on' : ''}"><button type="button" data-act="${n}" aria-pressed="${n === act}">${art.crop(x.k)}<b>${name(x.k)}</b><small>${fmtA(x.a)} ${x.a <= 1 ? 'acre' : 'acres'}</small></button>${plan.length > 1 ? `<button type="button" class="pl-x" data-drop="${n}" aria-label="Remove ${name(x.k)}">×</button>` : ''}</span>`).join('') + (plan.length < 6 ? '<button type="button" class="pl-add" data-more>+ Add another crop</button>' : '');
    $('[data-crops]').innerHTML = crops((k) => { const n = plan.findIndex((x) => x.k === k); return `<button type="button" data-crop="${k}" aria-pressed="${n === act}" ${n >= 0 && n !== act ? 'disabled' : ''}>${art.crop(k)}<b>${name(k).replace(/ \(.*/, '')}</b><small>KSh ${n0(perAcre(k) / 1000)}k</small></button>`; });
  }
  function lines() {
    const k = plan[act].k;
    picker();
    $('[data-lines]').innerHTML = `<details ${S.level === 'advanced' ? 'open' : ''}><summary>Change the ${name(k).toLowerCase()} prices for one acre</summary>${costs(k).map(([n, t, v]) => `<label><span>${t}</span><input type="text" inputmode="numeric" data-line="${n}" value="${n0(v)}"></label>`).join('')}<label><span>Harvest from an acre${CROPS[k].wait ? ' once grown' : ''}, ${CROPS[k].unit[1]}</span><input type="text" inputmode="numeric" data-line="yield" value="${harvest(k)[0]}"></label><label><span>Price for one ${CROPS[k].unit[0]}</span><input type="text" inputmode="numeric" data-line="price" value="${n0(priceOf(k))}"></label></details>`;
  }
  const like = (a) => { const p = a * .4047 / .714; return a > 1000 ? `${n0(a * .004047)} square kilometres. Galana Farm is about 300,000 acres.` : p < .3 ? 'About a quarter of a football pitch, or less.' : p < 1.3 ? 'About half to one football pitch.' : `About ${n0(p)} football pitches.`; };
  const kes = (v) => (v >= 1e9 ? `${nf.format(Math.round(v / 1e6) / 1e3)} billion` : n0(v)); // enough digits for the sums to add up
  // The whole life of a crop: ploughing and plants are paid once, everything else every year (or every cut)
  const ONCE = ['land', 'seed'];
  function cash(k, a) {
    const c = CROPS[k], y = harvest(k)[0] * a, times = c.life || c.cuts?.length || 1, crops = c.life ? (c.part || 0) * (c.full - c.first) + c.life - c.full + 1 : c.cuts ? sum(c.cuts) : 1;
    const list = costs(k).filter((x) => x[2] > 0).map(([n, t, v]) => [n, t, v * a * (ONCE.includes(n) ? 1 : times), ONCE.includes(n) ? 1 : times]);
    return { y: y * crops, start: perAcre(k) * a, cost: sum(list.map((x) => x[2])), sales: y * crops * priceOf(k), list, span: c.life ? `Over ${c.life} years` : c.cuts ? `Over ${c.cuts.length} cuts from one planting` : '', no: place(k) === 'no' && own[k]?.yield == null };
  }
  const amount = (k, y) => `${y < 1000 ? nf.format(Math.round(y * 100) / 100) : kes(y)} ${y === 1 ? CROPS[k].unit[0] : CROPS[k].unit[1].split(' ')[0]}`, acres = (a) => `${fmtA(a)} ${a <= 1 ? 'acre' : 'acres'}`;
  const trio = (cost, sales) => { const left = sales - cost; return `<dl class="trio"><div><dt>You spend</dt><dd>${kes(cost)}</dd></div><div><dt>You sell</dt><dd>${kes(sales)}</dd></div><div class="${left < 0 ? 'is-loss' : 'is-gain'}"><dt>${left >= 0 ? '▲ Net profit' : '▼ Loss'}</dt><dd>${kes(Math.abs(left))}</dd></div></dl>`; };
  const paying = () => Object.keys(CROPS).filter((k) => !plan.some((x) => x.k === k) && place(k) === 'yes').map((k) => { const m = cash(k, 1); return [k, m.sales / m.cost]; }).filter((x) => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 4).map((x) => x[0]);
  const instead = () => { const p = paying(); return p.length ? `<p class="ins-k">These suit ${esc(C[S.county]?.name || 'Kenya')} and make a profit:</p><div class="ins">${p.map((k) => `<button type="button" data-swap="${k}">${art.crop(k)}${name(k).replace(/ \(.*/, '')}</button>`).join('')}</div>` : ''; };
  function bill() { // every figure comes from costs(), harvest() and priceOf(), so typed prices flow through
    const { k, a } = plan[act], c = CROPS[k], from = harvest(k)[1], me = cash(k, a), rows = plan.map((x, n) => ({ ...x, n, ...cash(x.k, x.a) })), on = rows.filter((x) => !x.no), max = Math.max(...me.list.map((x) => x[2]));
    const total = sum(on.map((x) => x.cost)), sales = sum(on.map((x) => x.sales)), net = sales - total, many = plan.length > 1, low = name(k).toLowerCase(), where = C[S.county]?.name || 'Kenya', avg = c.goal ? average(k) : 0, often = (t) => (c.life ? (t === 1 ? 'once' : `${t} years`) : c.cuts ? (t === 1 ? 'once' : `${t} cuts`) : '');
    $('[data-acres-out]').textContent = acres(a); $('[data-acre-like]').textContent = like(a); $('label[for=acres]').textContent = many ? `Land for ${low}` : 'Land size';
    slider.setAttribute('aria-valuetext', acres(a));
    $$('[data-acre]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.acre === a));
    const note = [c.wait || c.tip || '', c.goal && harvest(k)[0] > avg && own[k]?.yield == null ? `This is for a well-kept farm with good seed and fertiliser. The average farm in ${esc(where)} gets about ${amount(k, Math.max(1, Math.round(avg)))} an acre.` : ''].filter(Boolean).join(' ');
    $('[data-bill]').innerHTML = `${on.length ? `<p class="bill-k">${net < 0 ? 'Loss' : 'Net profit'} from ${many ? `${on.length} ${on.length > 1 ? 'crops' : 'crop'} on ${acres(sum(on.map((x) => x.a)))}` : `${acres(a)} of ${low}`}, after all costs</p><p class="bill-n ${net < 0 ? 'is-red' : 'is-green'}">KSh ${big(Math.abs(net))}</p>` : ''}
      <ul class="bcs">${rows.map((x) => `<li class="${many && x.n === act ? 'is-on' : ''}"><div class="bc-h">${art.crop(x.k)}<b>${name(x.k)}</b><span>${acres(x.a)}</span></div>${x.no ? `<p class="no-go"><b>Not a good choice for most of ${esc(where)}.</b> The weather or soil is wrong for it in most places, so we don’t show a profit.</p>${x.n === act ? instead() : ''}` : `${trio(x.cost, x.sales)}<p>${x.span ? `<b>${x.span}.</b> ` : ''}${amount(x.k, x.y)} × KSh ${n0(priceOf(x.k))} = KSh ${kes(x.sales)}.</p>${x.sales < x.cost && x.n === act ? instead() : ''}`}</li>`).join('')}${on.length > 1 ? `<li class="bc-t"><div class="bc-h"><b>All ${on.length} crops together</b></div>${trio(total, sales)}</li>` : ''}</ul>
      ${me.no ? '' : `<h4 class="bill-w">All the ${low} costs, ${acres(a)}</h4>
      <ul class="bill-l">${me.list.map(([, t, v, n]) => `<li><span>${t}${a === 1 || !/\d|½/.test(t) ? '' : ' an acre'}${often(n) ? `<em>${often(n)}</em>` : ''}</span><svg viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true"><rect width="${v / max * 100}" height="6"/></svg><b>${kes(v)}</b></li>`).join('')}<li class="bl-t"><span>Total you spend</span><b>${kes(me.cost)}</b></li></ul>
      <p class="bill-t">${me.span ? `You need KSh ${kes(me.start)} to start. ` : ''}${note}${suits(k)}</p>
      <details class="bill-h"><summary>How we worked this out</summary><p>${name(k)}: ${amount(k, harvest(k)[0])} an acre${c.life ? `${c.first > 1 ? ' a year once fully grown' : ' a year'}` : c.cuts ? ' at the first cut, a little less at the next two' : ''} (${from}). KSh ${n0(priceOf(k))} for one ${c.unit[0]}. ${c.life ? `${c.first > 1 ? `No harvest in ${c.first === 2 ? 'year 1' : c.first === 3 ? 'years 1 and 2' : `years 1 to ${c.first - 1}`}${c.full > c.first ? `, then ${c.part === .5 ? 'half' : 'a quarter'} of a crop until year ${c.full}` : ''}. ` : ''}` : ''}${c.range ? `Published cost ${c.life || c.cuts ? 'to start' : 'for'} one acre: KSh ${c.range}. ` : ''}Ours is an estimate at ${form.sub.value === 'yes' ? 'government' : 'shop'} fertiliser prices.${c.life ? ' Today’s prices for every year.' : ''}${a >= 50 ? ' Big farms usually pay less for each acre.' : ''}</p></details>`}`;
    budget();
  }
  // One sentence on whether the county suits a crop; real harvests beat the county average
  const suits = (k) => {
    const c = C[S.county]; if (!c) return ''; const f = c.fit[k], n = esc(c.name), low = name(k).toLowerCase();
    if (place(k) === 'water') return ` In ${n} this crop needs irrigation${dry(k) ? ', so we added water to the cost' : ''}.${k === 'sugarcane' ? ' Check that a mill will buy your cane before you plant.' : ''}`;
    if (place(k) === 'no') return ` ${n}’s weather and soil don’t suit ${low} well.`;
    if (k === 'sugarcane') return c.also.includes(k) ? '' : ` ${n} is not one of Kenya’s main sugarcane counties. Check that a mill will buy your cane before you plant.`;
    if (c.proven.includes(k) || f[0] >= 40) return '';
    if (c.also.includes(k)) return ` Only some parts of ${n} suit ${low}, so ask farmers near you.`;
    return '';
  };
  function budget() {
    const k = plan[act].k, v = +$('[data-budget]').value.replace(/\D/g, ''), one = perAcre(k), o = $('[data-budget-out]');
    if (!v) { o.textContent = ''; return; }
    const a = Math.floor(v / one * 4) / 4; o.textContent = a < .25 ? `A quarter acre of ${name(k).toLowerCase()} needs about KSh ${n0(one / 4)}. Start smaller, or pick a cheaper crop.` : `Enough for about ${a < 1 ? fmtA(a) : nf.format(a)} ${a <= 1 ? 'acre' : 'acres'} of ${name(k).toLowerCase()}.`;
  }
  const setAct = (n) => { act = n; slider.value = toSlider(plan[act].a); lines(); bill(); };
  slider.addEventListener('input', () => { plan[act].a = toAcres(+slider.value); picker(); bill(); });
  $$('[data-acre]').forEach((b) => b.addEventListener('click', () => { plan[act].a = +b.dataset.acre; slider.value = toSlider(plan[act].a); picker(); bill(); }));
  form.addEventListener('submit', (e) => e.preventDefault());
  $('[data-bill]').addEventListener('click', (e) => { const b = e.target.closest('[data-swap]'); if (!b) return; plan[act].k = b.dataset.swap; setAct(act); $(`[data-crop="${b.dataset.swap}"]`).focus({ preventScroll: true }); });
  $('#cost').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.crop) { plan[act].k = d.crop; setAct(act); $(`[data-crop="${d.crop}"]`).focus({ preventScroll: true }); }
    if (d.act) { setAct(+d.act); $(`[data-act="${d.act}"]`).focus({ preventScroll: true }); }
    if (d.drop) { plan.splice(+d.drop, 1); setAct(Math.max(0, Math.min(act, plan.length - 1))); $('[data-act]').focus({ preventScroll: true }); }
    if ('more' in d) { const free = Object.keys(CROPS).filter((k) => !plan.some((x) => x.k === k)); plan.push({ k: (C[S.county]?.best || []).find((k) => free.includes(k)) || free[0], a: 1 }); setAct(plan.length - 1); $(`[data-act="${act}"]`).focus({ preventScroll: true }); }
  });
  form.addEventListener('change', (e) => { if (e.target.name) { Object.values(own).forEach((o) => ['seed', 'dap', 'can'].forEach((n) => delete o[n])); lines(); bill(); yearly(); } });
  form.addEventListener('input', (e) => {
    const n = e.target.dataset.line, k = plan[act].k; if (e.target.matches('[data-budget]')) return budget(); if (!n) return;
    (own[k] ??= {})[n] = +e.target.value.replace(/[^\d.]/g, '') || 0;
    if (n === 'yield' && own[k].shell == null) { const s = $('[data-line="shell"]'); if (s) s.value = n0(own[k].yield * CROPS[k].pack); }
    picker(); bill(); yearly();
  });

  /* ---------- one acre through the year: up to three crops side by side ----------
     len: months to harvest in hot, mild and cool counties. pick: months of picking after that. */
  const GR = {
    maize: { len: [4, 5, 6.5], gold: 1 }, wheat: { len: [4, 4.5, 5], gold: 1 }, beans: { len: [2, 2.5, 3], gold: 1 }, greengrams: { len: [2, 2.5, 3], gold: 1 }, cowpeas: { len: [2.5, 2.8, 3], gold: 1 }, pigeonpeas: { len: [5, 5.5, 6], gold: 1 },
    potatoes: { len: [3, 3.5, 4], gold: 1 }, onions: { len: [4, 4.5, 5], gold: 1 }, tomatoes: { len: [3.5, 3.8, 4], pick: 1.5 }, cabbage: { len: [2.5, 3, 4] }, kale: { len: [1.5, 1.8, 2], pick: 4 }, avocado: { len: [36, 36, 36], n: 5, s: 1.5, first: 'An avocado tree gives its first fruit in about year 3, then every year after.' },
    tea: { len: [30, 30, 30], first: 'Tea bushes are ready to pluck in 2 to 3 years, then all year round for decades.' }, coffee: { len: [30, 30, 30], s: 1.2, first: 'Coffee gives its first good crop in about year 3, then every year after.' }, sugarcane: { len: [14, 16, 18], s: 1.15 },
    rice: { len: [4, 4.5, 5.5], gold: 1 }, barley: { len: [3.5, 4, 4.5], gold: 1 }, millet: { len: [3, 3.5, 4], gold: 1 }, groundnuts: { len: [3.5, 4, 4.5], gold: 1 }, sweetpotatoes: { len: [4, 5, 6] }, cassava: { len: [9, 10, 12] }, cotton: { len: [5.5, 6, 6.5], pick: 1.5 }, sunflower: { len: [3.3, 3.8, 4.2], gold: 1 },
    banana: { len: [13, 14, 16], n: 5, s: 1.3, first: 'Bananas give their first bunches in 12 to 15 months, then new shoots keep fruiting for years.' }, mango: { len: [36, 36, 36], n: 5, s: 1.5, first: 'A grafted mango tree gives its first fruit in about year 3, then every year after.' }, macadamia: { len: [48, 48, 48], n: 5, s: 1.5, first: 'A grafted macadamia tree gives its first nuts in about year 4, then every year after.' }, coconut: { len: [60, 60, 60], n: 5, s: 1.6, first: 'A coconut palm gives its first nuts in 5 to 7 years, then all year round for decades.' }, cashew: { len: [36, 36, 36], n: 5, s: 1.5, first: 'A grafted cashew tree gives its first nuts in about year 3, then every year after.' },
    sisal: { len: [30, 30, 30], s: 1.2, first: 'Sisal is first cut after 2½ to 3 years, then again every year.' }, pyrethrum: { len: [3.5, 4, 4], pick: 7 },
  };
  const grain = 'Dry the grain well, then store it in airtight bags. Damp grain grows poison.', pulse = [[.08, 'Plant', 'Plant at the first good rain. One seed a hole.'], [.45, 'Weeding', 'Weed early. Stay out when the leaves are wet, or disease spreads.'], [.62, 'Flowering', 'Watch for aphids and pod borers now.'], [.82, 'Pods filling', 'The seeds are swelling. Dry weather now cuts the harvest.'], [1, 'Drying', 'Pods turn dry. Pick them before they split.'], [99, 'Harvested', grain]];
  const nursery = (t) => [[.12, 'Seedlings', 'Raise strong seedlings in a shaded nursery bed.'], [.25, 'Transplant', 'Move them to the field in the evening, then water.'], ...t];
  const ST = {
    barley: 0, mango: 0, macadamia: 0, coconut: 0, cashew: 0, // filled in below
    rice: nursery([[.5, 'Flooded field', 'Keep a little water over the soil and pull the weeds.'], [.7, 'Flowering', 'Do not let the field dry out now.'], [.88, 'Grain filling', 'Birds come early and late. Keep someone in the field.'], [1, 'Drying', 'Drain the water and let the field turn gold.'], [99, 'Harvested', 'Dry it slowly in the shade, so it does not crack at the mill.']]),
    millet: [[.08, 'Plant', 'Sow shallow in fine soil. The seed is tiny.'], [.35, 'Weeding', 'Weed and thin early. Young millet looks like grass, so go slowly.'], [.65, 'Heads forming', 'Feed it once more when the ground is wet.'], [.85, 'Grain filling', 'Scare the birds.'], [1, 'Drying', 'Cut the heads when they turn brown.'], [99, 'Harvested', grain]],
    groundnuts: [[.08, 'Plant', 'Plant whole, healthy seeds in loose soil.'], [.4, 'Weeding', 'Weed before the flowers come.'], [.6, 'Flowering', 'The flowers bend down and push into the soil. Do not disturb them.'], [.9, 'Nuts filling', 'The nuts grow under the ground now.'], [1, 'Ready to lift', 'Pull one plant. Dark marks inside the shells mean ready.'], [99, 'Harvested', 'Dry the nuts well and store them dry. Damp nuts grow poison.']],
    sweetpotatoes: [[.08, 'Plant', 'Push clean vine cuttings into raised ridges.'], [.35, 'Weeding', 'Weed until the vines cover the ground.'], [.6, 'Vines spreading', 'Lift the vines now and then, so they do not root everywhere.'], [1, 'Roots swelling', 'Close cracks in the soil to keep weevils out.'], [99, 'Harvested', 'Handle gently and sell quickly. They bruise easily.']],
    cassava: [[.06, 'Plant', 'Plant healthy stem cuttings on ridges or mounds.'], [.3, 'Weeding', 'Weed two or three times while the plants are small.'], [.6, 'Leaves growing', 'Pull out plants with yellow, twisted leaves. That is mosaic disease.'], [1, 'Roots swelling', 'Little work now. The roots are filling.'], [99, 'Harvested', 'Sell or dry the roots within two days of digging.']],
    cotton: [[.07, 'Plant', 'Plant at the first good rain.'], [.35, 'Weeding', 'Keep the field clean for the first two months.'], [.6, 'Flowering', 'Check for bollworm twice a week.'], [1, 'Bolls filling', 'The bolls swell, then split open.'], [9, 'Picking', 'Pick only dry, open bolls, and keep them clean.'], [99, 'Harvested', 'Pull out and destroy the old plants, so pests do not stay.']],
    sunflower: [[.08, 'Plant', 'Plant two seeds a hole, then thin to one.'], [.4, 'Weeding', 'Weed twice while the plants are small.'], [.65, 'Flowering', 'Bees do the work now. Do not spray in the day.'], [.88, 'Seeds filling', 'Scare the birds.'], [1, 'Drying', 'The backs of the heads turn yellow, then brown.'], [99, 'Harvested', 'Dry the heads, beat out the seed and sell to an oil mill.']],
    banana: [[.06, 'Plant', 'Set each plant in a big hole filled with manure and topsoil.'], [.35, 'Young plants', 'Water every week in dry months, and mulch around them.'], [.7, 'Leaves growing', 'Keep one or two shoots on each plant and cut the rest.'], [1, 'Bunches forming', 'Prop up heavy plants. The first bunches are cut in 12 to 15 months.'], [99, 'Harvested', 'Cut the old stem. The next shoot takes over.']],
    sisal: [[.05, 'Plant', 'Plant strong young plants in straight rows.'], [.2, 'Weeding', 'Keep weeds down in the first year.'], [99, 'Still young', 'Grow beans or cowpeas between the rows. The first leaves are cut after 2½ to 3 years.']],
    pyrethrum: [[.1, 'Plant', 'Plant healthy seedlings on ridges when the rains are steady.'], [.6, 'Weeding', 'Weed lightly. The roots are shallow.'], [1, 'Buds forming', 'Cool nights bring more flowers.'], [9, 'Picking', 'Pick the open flowers every two weeks, and dry them the same day.'], [99, 'Resting', 'Cut the old stems back. The plants flower again for about three years.']],
    maize: [[.03, 'Plant', 'Rain has started. Seed and planting fertiliser go in the hole together, with soil between them.'], [.12, 'Seedlings', 'Fill any gaps. Look for fall armyworm twice a week.'], [.24, 'First weeding', 'Weeds steal food and water now. This weeding matters most.'], [.42, 'Knee high', 'Put top dressing beside each plant when the ground is wet. Weed again.'], [.52, 'Flowering', 'The maize needs water now more than ever. Two dry weeks can halve the harvest.'], [.72, 'Cobs filling', 'Keep animals out. Green maize can be sold now for quick cash.'], [1, 'Drying', 'Leaves turn yellow. Wait until the husks are dry.'], [99, 'Harvested', 'Dry the grain to 13.5% moisture, then store it in airtight bags. Damp grain grows poison.']],
    wheat: [[.08, 'Plant', 'Sow in rows with a planter as the rain starts.'], [.45, 'Weeding', 'Control weeds in the first six weeks.'], [.62, 'Ears forming', 'Check the leaves and stems for rust every week.'], [.82, 'Grain filling', 'Keep watching for rust and birds.'], [1, 'Drying', 'The field turns gold. Book the combine.'], [99, 'Harvested', grain]],
    beans: pulse, greengrams: pulse, cowpeas: [pulse[0], [.45, 'Pick some leaves', 'Young leaves make good vegetables. Leave enough to grow.'], ...pulse.slice(2)], pigeonpeas: pulse,
    potatoes: [[.08, 'Plant', 'Use certified seed potatoes with short, green sprouts.'], [.45, 'Heap the soil', 'Pile soil around the stems, so the potatoes stay in the dark.'], [.62, 'Flowering', 'Potatoes are forming. Watch for blight in wet, cool weather.'], [.82, 'Potatoes swelling', 'Keep the soil moist.'], [1, 'Skins hardening', 'Cut the tops and wait two weeks before digging.'], [99, 'Harvested', 'Store them in a dark, cool, airy place. Light turns them green.']],
    onions: nursery([[.62, 'Leaves growing', 'Weed by hand. Onion roots are shallow.'], [.85, 'Bulbs swelling', 'Water often, and look for thrips.'], [1, 'Tops falling', 'Stop watering when the tops fall over.'], [99, 'Harvested', 'Cure them in the shade until the necks are dry.']]),
    tomatoes: nursery([[.5, 'Tie to sticks', 'Tie each plant up and water the soil, not the leaves.'], [.65, 'Flowering', 'Look for blight and leaf miner twice a week.'], [1, 'Fruit growing', 'Water evenly, so the fruit does not split.'], [9, 'Picking', 'Pick twice a week as they turn colour.'], [99, 'Harvested', 'Pull out the old plants. Do not plant tomatoes here next.']]),
    cabbage: nursery([[.62, 'Leaves growing', 'Look under the leaves for caterpillars.'], [1, 'Heads forming', 'Keep the soil moist until the heads are firm.'], [99, 'Harvested', 'Cut the firm heads early in the morning, and sell quickly.']]),
    kale: nursery([[1, 'Leaves growing', 'Weed, and top dress with CAN.'], [9, 'Picking', 'Pick the lower leaves every week.'], [99, 'Finished', 'Plant a different family here next, such as beans.']]),
    avocado: [[.03, 'Plant', 'Set each tree in a big hole filled with manure and topsoil.'], [.15, 'Young tree', 'Water every week in dry months, and mulch around it.'], [99, 'Still young', 'Grow beans or vegetables between the trees while you wait. First fruit comes in about year 3.']],
    tea: [[.04, 'Plant', 'Plant young bushes when the rains are steady, in sour soil.'], [.2, 'Young bushes', 'Fill the gaps, weed by hand and mulch between the rows.'], [99, 'Shaping', 'Cut the young bushes low, so they spread wide and flat. Plucking starts in 2 to 3 years.']],
    coffee: [[.04, 'Plant', 'Set each seedling in a big hole filled with manure and topsoil.'], [.2, 'Young tree', 'Shade it, mulch it and water it in dry months.'], [99, 'Still young', 'Grow beans between the rows while you wait. The first good crop comes in about year 3.']],
    sugarcane: [[.07, 'Plant', 'Lay pieces of seed cane in furrows and cover them lightly.'], [.22, 'Weeding', 'Keep the field clean for the first three months. This matters most.'], [.4, 'Top dressing', 'Put CAN along the rows when the ground is wet.'], [1, 'Canes growing', 'The leaves now shade out the weeds. Cut only when the canes are ripe.'], [99, 'Harvested', 'Get the cane to the mill within two days. The roots grow back.']],
  };
  ST.barley = ST.wheat;
  [['mango', 3], ['macadamia', 4], ['cashew', 3], ['coconut', 6]].forEach(([k, y]) => { ST[k] = [...ST.avocado.slice(0, 2), [99, 'Still young', `Grow beans or vegetables between the trees while you wait. First ${k === 'mango' ? 'fruit comes' : 'nuts come'} in about year ${y}.`]]; });
  const yr = $('[data-year]'), field = $('[data-field]'), ys = ['maize']; let ya = 0, VW = 1000, spots = [];
  const PL = Array.from({ length: 46 }, (_, i) => { const row = i % 3; return { x: 24 + Math.floor(i / 3) * 65 + row * 20, y: 232 + row * 26, s: .72 + row * .2, j: ((i * 37) % 11) / 11 }; }).sort((a, b) => a.y - b.y);
  function plantField() { // draws the plants once; yearly() only changes their size and stage
    const n = ys.length, w = VW / n; field.setAttribute('viewBox', `0 0 ${VW} 300`); spots = [];
    field.innerHTML = `<rect class="f-sky" width="1000" height="300"/><circle class="f-sun" cx="${VW * .88}" cy="64" r="32"/><path class="f-hill" d="M0 190Q180 140 390 178T760 160T1000 184V300H0Z"/><path class="f-soil" d="M0 206H1000V300H0Z"/><g class="f-rows">${[232, 258, 284].map((y) => `<path d="M0 ${y}H1000"/>`).join('')}</g><g class="f-rain">${Array.from({ length: 40 }, (_, i) => `<path d="M${(i * 618.034 % 1000).toFixed(0)} ${(i * 47) % 190}l-5 18"/>`).join('')}</g>${ys.map((k, m) => {
      const x0 = m * w, pad = Math.min(34, w * .13); let list = PL.filter((p) => p.x > x0 + pad && p.x < x0 + w - pad); if (GR[k].n) list = list.filter((_, i) => i % 5 === 2);
      spots.push(list); return `<g class="strip" data-strip="${m}">${list.map((p) => `<g transform="translate(${p.x} ${p.y})"><g class="vg">${art.plant(k)}</g></g>`).join('')}<g class="f-store"></g></g>`;
    }).join('')}${ys.slice(1).map((_, m) => `<path class="f-path" d="M${(m + 1) * w} 206V300"/>`).join('')}`;
  }
  function ypicker() {
    $('[data-yplan]').innerHTML = ys.map((k, n) => `<span class="pl${n === ya ? ' is-on' : ''}"><button type="button" data-yact="${n}" aria-pressed="${n === ya}">${art.crop(k)}<b>${name(k)}</b><small>${ys.length > 1 ? `strip ${n + 1}` : 'whole field'}</small></button>${ys.length > 1 ? `<button type="button" class="pl-x" data-ydrop="${n}" aria-label="Remove ${name(k)}">×</button>` : ''}</span>`).join('') + (ys.length < 3 ? '<button type="button" class="pl-add" data-ymore>+ Add another crop</button>' : '');
    $('[data-ycrops]').innerHTML = crops((k) => { const n = ys.indexOf(k); return `<button type="button" data-ycrop="${k}" aria-pressed="${n === ya}" ${n >= 0 && n !== ya ? 'disabled' : ''}>${art.crop(k)}<b>${name(k).replace(/ \(.*/, '')}</b></button>`; });
  }
  function grow(k, c, T) { // where one crop is at month T
    const g0 = GR[k], W = warm(c), len = g0.len[W < 18 ? 2 : W < 21 ? 1 : 0], pick = g0.pick || 0, all = len + pick, s = seasons(c), gap = s.length > 1 ? (s[1] - s[0] + 12) % 12 : 0;
    const starts = gap && gap >= all && 12 - gap >= all ? [0, gap] : [0]; let i = 0; starts.forEach((a, n) => { if (T >= a) i = n; });
    const at = T - starts[i], done = at >= all, g = at / len, picking = !done && g >= 1, h = ST[k].find((q) => (done ? q[0] === 99 : picking ? q[0] === 9 : g < q[0]));
    return { len, pick, starts, i, g, done, picking, title: h[1], text: done && i < starts.length - 1 ? 'Harvest is in. Plant again when the next rains come.' : h[2], crops: starts.filter((a) => T - a >= all).length };
  }
  function yearly() {
    const c = C[S.county] || C.nakuru, T = +yr.value, start = seasons(c)[0], month = (start + Math.floor(T)) % 12, now = ys.map((k) => grow(k, c, T)), many = ys.length > 1;
    now.forEach((q, m) => {
      const k = ys[m], el = $(`[data-strip="${m}"]`, field), size = q.done ? 0 : Math.min(1, GR[k].first ? .22 + q.g * .9 : .06 + q.g * 1.7) * (GR[k].s || 1), [y] = harvest(k), pile = q.crops * (CROPS[k].unit[0] === 'bag' ? y : 9), w = VW / ys.length, cols = Math.max(1, Math.floor((w - 30) / 42));
      $$('.vg', el).forEach((p, n) => { const z = spots[m][n]; p.setAttribute('transform', `scale(${(size * z.s * (.9 + z.j * .2)).toFixed(3)})`); });
      el.dataset.s = q.picking || q.g > .6 ? 'fruit' : q.g > .46 ? 'flower' : 'leaf'; el.classList.toggle('is-gold', !!GR[k].gold && q.g > .84);
      $('.f-store', el).innerHTML = Array.from({ length: Math.min(cols * 3, 24, Math.round(pile)) }, (_, n) => art.store(k, m * w + 16 + (n % cols) * 42, 286 - Math.floor(n / cols) * 27)).join('');
    });
    $('.f-rain', field).setAttribute('opacity', Math.min(1, c.r[month] / 220).toFixed(2));
    $('[data-ystage]').textContent = many ? LONG[month] : `${now[0].title}${now[0].i ? ', second season' : ''}`; $('[data-ytext]').textContent = many ? 'See each crop below.' : now[0].text;
    const where = C[S.county] ? c.name : 'Example: Nakuru', q = now[0], u = CROPS[ys[0]].unit;
    $('[data-year-lead]').textContent = many ? `${where}. Each strip is a different crop. Drag to see which one is ready first.` : GR[ys[0]].first ? `${where}. ${GR[ys[0]].first}` : ys[0] === 'sugarcane' ? `${where}. Sugarcane takes about ${n0(q.len)} months to the first cut, so it is still growing when the year ends. One acre gives about ${n0(harvest('sugarcane')[0])} tonnes.` : `${where}. ${name(ys[0])} ${ys[0].endsWith('s') ? 'take' : 'takes'} about ${n1(q.len)} months to ${q.pick ? 'the first picking' : 'harvest'}${q.starts.length > 1 ? ', and there is time for two crops a year' : ', with one main planting time a year'}. ${place(ys[0]) === 'no' ? 'One acre' : 'A well-kept acre'} gives about ${nf.format(harvest(ys[0])[0])} ${harvest(ys[0])[0] === 1 ? u[1].replace(/^bags/, 'bag').replace(/^sacks/, 'sack') : u[1]}${q.starts.length > 1 ? ' each season' : ''}.`;
    if (!many) $('[data-year-lead]').textContent += suits(ys[0]).replace(/&#39;|&#039;/g, "'");
    $('[data-lanes]').innerHTML = now.map((z, m) => { const k = ys[m], v = Math.min(12, z.len); return `<li><div><p><b>${art.crop(k)}${name(k)}</b><span>${z.title}${z.i ? ', second season' : ''}</span></p><svg viewBox="0 0 120 10" preserveAspectRatio="none" aria-hidden="true"><rect class="ln-b" width="120" height="10"/>${z.starts.map((a) => `<rect class="ln-g" x="${a * 10}" width="${Math.min(12 - a, v) * 10}" height="10"/>${z.len < 12 ? `<rect class="ln-h" x="${(a + z.len) * 10 - (z.pick ? 0 : 5)}" width="${z.pick ? Math.min(z.pick, 12 - a - z.len) * 10 : 5}" height="10"/>` : ''}`).join('')}<rect class="ln-n" x="${Math.min(119.2, T * 10)}" width=".8" height="10"/></svg>${many ? `<small>${z.text}</small>` : ''}</div></li>`; }).join('');
    $('[data-ticks]').innerHTML = Array.from({ length: 13 }, (_, n) => `<span>${D.months[(start + n) % 12]}</span>`).join('');
    yr.setAttribute('aria-valuetext', `${LONG[month]}: ${now.map((z, m) => `${name(ys[m])}, ${z.title}`).join('; ')}`);
  }
  const replant = () => { ypicker(); plantField(); yearly(); };
  yr.addEventListener('input', yearly);
  $('[data-ypick]').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset, to = (s) => $(s)?.focus({ preventScroll: true });
    if (d.ycrop) { ys[ya] = d.ycrop; replant(); to(`[data-ycrop="${d.ycrop}"]`); }
    if (d.yact) { ya = +d.yact; ypicker(); to(`[data-yact="${ya}"]`); }
    if (d.ydrop) { ys.splice(+d.ydrop, 1); ya = Math.max(0, Math.min(ya, ys.length - 1)); replant(); to(`[data-yact="${ya}"]`); }
    if ('ymore' in d) { const free = Object.keys(CROPS).filter((k) => !ys.includes(k)); ys.push((C[S.county]?.best || []).find((k) => free.includes(k) && GR[k].len[0] < 12) || free.find((k) => k === 'beans') || free[0]); ya = ys.length - 1; replant(); to(`[data-yact="${ya}"]`); }
  });
  new ResizeObserver(() => { const b = field.getBoundingClientRect(); if (!b.width) return; const w = Math.min(1000, Math.round(300 * b.width / b.height)); if (w !== VW) { VW = w; plantField(); yearly(); } }).observe(field);
  ypicker(); plantField();

  /* ---------- soil care ---------- */
  const phIn = $('[data-ph-in]'); let phCrop = 'maize';
  const X = (v) => (v - 4) / 5 * 100, PH = { maize: [4.5, 5.5, 7, 8.5], sugarcane: [4.5, 5, 8, 9] }, P = (k) => PH[k] || D.crops[k].need.p; // maize: 5.5 is the limit found in western Kenya; sugarcane: EcoCrop
  const STAYS = Object.keys(CROPS).filter((k) => CROPS[k].life || CROPS[k].cuts); // stay in the ground for years, so no "change crops" tip
  const phList = Object.keys(CROPS);
  // kg of sulphur an acre for a silt loam, from Ohio State's table (pounds, counted from pH 6.5); clay needs twice as much, sand half
  const SU = [[5.5, -930], [6.5, 0], [7, 360], [7.5, 600], [8, 670], [8.5, 730], [9, 790]];
  const su = (p) => { const i = Math.max(1, SU.findIndex((x) => x[0] >= p)), [a, b] = [SU[i - 1], SU[i]]; return b[1] - (b[0] - p) / (b[0] - a[0]) * (b[1] - a[1]); };
  const sacks = (n) => `<span class="sacks" aria-hidden="true">${'<i></i>'.repeat(Math.min(48, n))}</span>`;
  const card = (pic, t, big, note, extra = '') => `<li>${art.add[pic]}<div><h4>${t}</h4>${big ? `<p class="add-n">${big}</p>` : ''}${extra}<p>${note}</p></div></li>`;
  function soilPh() {
    const p = +phIn.value, [lo0, lo, hi, hi0] = P(phCrop), n = name(phCrop), low = p < lo, high = p > hi, zone = low ? (p < lo0 ? 'sour' : 'low') : high ? 'high' : 'good', adv = S.level !== 'beginner';
    $('[data-ph-crops]').innerHTML = crops((k) => `<button type="button" data-pc="${k}" aria-pressed="${k === phCrop}">${art.crop(k)}<b>${name(k).replace(/ \(.*/, '')}</b></button>`);
    $('[data-ph-band]').innerHTML = `<svg viewBox="0 0 100 10" preserveAspectRatio="none"><rect x="${X(lo)}" width="${X(hi) - X(lo)}" height="10"/></svg><span>${n} likes ${lo} to ${hi}</span>`;
    const tag = $('[data-ph-band] span'), mid = X((lo + hi) / 2); tag.style.left = `${Math.min(76, Math.max(24, mid))}%`;
    $('[data-ph-out]').textContent = `${p.toFixed(1)} · ${low ? 'Too low' : high ? 'Too high' : 'Just right'}`; $('[data-ph]').dataset.zone = zone;
    phIn.setAttribute('aria-valuetext', `${p.toFixed(1)}, ${low ? 'too low' : high ? 'too high' : 'just right'} for ${n}`);
    let list;
    if (low) {
      const gap = lo - p, bags = gap <= .5 ? 16 : gap <= 1 ? 32 : 48;
      list = card('lime', 'Add farm lime', `${bags} bags an acre`, `50 kg bags, about KSh ${n0(bags * 300)}. ${adv ? 'Dig into the top 15 cm a month or more before planting.' : 'Mix it in before you plant.'}`, sacks(bags)) + card('manure', 'Add manure', '', 'Rotted manure or compost, every season.') + card('can', 'Feed with CAN', '', 'Not DAP or urea every year. They make soil more sour.');
    } else if (high) {
      const clay = C[S.county]?.soil.clay ?? 30, sand = C[S.county]?.soil.sand ?? 40, f = clay >= 40 ? 2 : sand >= 60 ? .5 : 1, kg = Math.max(25, (su(p) - su(Math.max(5.5, hi))) * .4536 * f), bags = Math.ceil(kg / 50);
      list = card('sulphur', 'Add farm sulphur', `${bags} ${bags === 1 ? 'bag' : 'bags'} an acre`, `50 kg bags${kg > 290 ? ', split over several seasons. Never more than about 6 bags at once.' : '. It works slowly, over months.'}`, sacks(bags)) + card('manure', 'Add compost', '', 'Lots of it, every season.') + card('sa', 'Feed with SA', '', 'Sulphate of ammonia slowly lowers pH.') + card('noash', 'No lime, no ash', '', 'Both push pH even higher.');
    } else list = card('keep', 'Nothing to add', '', `Your soil suits ${n.toLowerCase()}. Keep it covered.`) + card('manure', 'Keep feeding it', '', 'Manure or compost every season.') + (STAYS.includes(phCrop) ? '' : card('swap', 'Change crops', '', 'A new crop each season keeps pH steady.'));
    const cty = C[S.county], can = (k) => !cty || cty.also.includes(k) || cty.proven.includes(k) || (cty.fit[k] && Math.max(...cty.fit[k].slice(0, 2)) >= 40), happy = phList.filter((k) => p >= P(k)[1] && p <= P(k)[2] && can(k));
    $('[data-ph-text]').innerHTML = `<ul class="adds">${list}</ul>${low || high ? `<p class="soft">${high && p > 7.8 ? 'Chalky soil fights back, so changing crop is often cheaper. ' : ''}Treat these amounts as a starting point. A soil test gives the exact one.</p>` : ''}
      <div class="happy"><b>${low || high ? 'Or grow what already likes' : 'Also happy at'} pH ${p.toFixed(1)}</b>${happy.filter((k) => k !== phCrop).map((k) => `<button type="button" data-pc="${k}">${art.crop(k)}${name(k).replace(/ \(.*/, '')}</button>`).join('') || `<span>Few crops like this${cty ? ` in ${esc(cty.name)}` : ''}. Fix the soil first.</span>`}</div>`;
  }
  phIn.addEventListener('input', soilPh);
  $('#soil').addEventListener('click', (e) => { const b = e.target.closest('[data-pc]'); if (b) { phCrop = b.dataset.pc; soilPh(); $(`[data-ph-crops] [data-pc="${phCrop}"]`).focus({ preventScroll: true }); } });
  const HOW = [ // title, when, then a caption for each picture; last: which of the longer notes belongs to it
    ['Test your soil', '2 months before planting', ['Dig a little from about 10 spots', 'Mix it in a clean bucket', 'Send 1 kg to a lab, about KSh 1,000'], 0],
    ['Lime it, if it is sour', '1 month before planting', ['Only if the test says pH is under 5.5', 'Spread about 16 bags an acre', 'Dig it in, a hand deep'], 1],
    ['Add manure', 'Before planting', ['Let it rot for about 3 months', 'Put some in every planting hole', 'Dark soil holds more water'], 2],
    ['Feed in the hole', 'At planting', ['Fertiliser goes in first', 'Cover it with soil, then the seed', 'Knee high: put CAN beside the plant'], 5],
    ['Keep it covered', 'After harvest', ['Leave the stalks on the ground', 'Rain soaks in, soil stays put', 'Never burn them'], 4],
    ['Change the crop', 'Next season', ['Same crop again brings more pests', 'Plant beans after maize', 'Bean roots leave plant food behind'], 3],
  ];
  const steps = () => { $('[data-steps]').innerHTML = HOW.map(([t, w, caps, n], i) => `<li><div class="how-h"><span class="how-n">${i + 1}</span><h4>${t}</h4><em>${w}</em></div><ol>${caps.map((x, q) => `<li>${art.how[i][q]}<p>${x}</p></li>`).join('')}</ol>${S.level === 'beginner' ? '' : `<details><summary>More detail</summary><p>${window.EDU_STEPS[n][1 + LEVELS.indexOf(S.level)].replace(/ \(20\d\d\)/g, '')}</p></details>`}</li>`).join(''); };
  const TURN = {
    good: [['Maize', 'Eats a lot of plant food', '▼'], ['Beans', 'Roots put plant food back', '▲'], ['Potatoes', 'Maize pests find nothing to eat', '▼'], ['Cover crop', 'Not sold. It feeds and shades the soil', '▲']],
    same: [['Maize', 'A good first harvest', '▼'], ['Maize again', 'Less food left, pests arrive', '▼'], ['Maize again', 'Shorter plants, more pests', '▼'], ['Maize again', 'Tired soil, poor harvest', '▼']],
  };
  function rot(way) {
    $$('[data-turn]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.turn === way));
    $('[data-rot]').innerHTML = TURN[way].map(([t, s, a], i) => `<li>${art.turn[way][i]}<div><span class="r-s">Season ${i + 1}</span><b>${t}</b><p><i class="${a === '▲' ? 'up' : 'dn'}" aria-hidden="true">${a}</i>${s}</p></div></li>`).join('');
    $('[data-rot-end]').innerHTML = way === 'good' ? '<b>The soil ends richer than it began.</b> Start again with maize.' : '<b>The soil ends almost empty.</b> You then pay for more fertiliser and sprays.';
  }
  $$('[data-turn]').forEach((b) => b.addEventListener('click', () => rot(b.dataset.turn)));

  /* ---------- what harms the soil, and fakes ---------- */
  const HARM = [['Burning stalks', 'Leave them as cover'], ['Maize every season', 'Change the crop'], ['Bare soil', 'Plant a cover crop'], ['Ploughing every season', 'Dig only the holes'], ['DAP every year', 'Test, then lime'], ['Rows down the slope', 'Rows across it']];
  const flipped = HARM.map(() => false);
  const harms = () => { $('[data-harms]').innerHTML = HARM.map((t, i) => { const g = +flipped[i]; return `<li><button type="button" class="${g ? 'is-good' : 'is-bad'}" data-h="${i}">${art.harm[i][g]}<span class="mark" aria-hidden="true"></span><b><span class="vh">${g ? 'Do: ' : 'Stop: '}</span>${t[g]}</b></button></li>`; }).join(''); $$('[data-flip]').forEach((b) => b.setAttribute('aria-pressed', flipped.every((x) => x === (b.dataset.flip === 'good')))); };
  $('[data-harms]').addEventListener('click', (e) => { const b = e.target.closest('[data-h]'); if (b) { flipped[b.dataset.h] = !flipped[b.dataset.h]; harms(); $(`[data-h="${b.dataset.h}"]`).focus({ preventScroll: true }); } });
  $$('[data-flip]').forEach((b) => b.addEventListener('click', () => { flipped.fill(b.dataset.flip === 'good'); harms(); }));
  const shelf = $('[data-shelf]'); shelf.innerHTML = shelf.dataset.names.split(',').map((n) => `<li>${art.can}<b>${n}</b></li>`).join('');
  const CHECK = [['Stitching', 'Sealed and stitched once. No torn or re-sewn top.'], ['Label', 'Numbers, weight and maker, all printed clearly.'], ['KEBS mark', 'Text SM# and the number under the mark to 20023.'], ['Grains', 'DAP is hard, brown or black. Dust, sand or stones are a bad sign.'], ['Receipt', 'Buy from NCPB or a licensed shop. Still unsure? Only a lab can prove it.']], seen = new Set(); let spot = 0;
  function fake() {
    $('[data-bag]').innerHTML = art.bag + CHECK.map(([t], i) => `<button type="button" class="hot h${i}${seen.has(i) ? ' is-done' : ''}" data-spot="${i}" aria-pressed="${i === spot && seen.size > 0}" aria-label="${t}">${seen.has(i) ? '✓' : i + 1}</button>`).join('');
    $('[data-fake]').innerHTML = `<div class="dots" aria-hidden="true">${CHECK.map((_, i) => `<i class="${seen.has(i) ? 'on' : ''}"></i>`).join('')}</div>${seen.size ? `<h4>${CHECK[spot][0]}</h4><p>${CHECK[spot][1]}</p>` : '<h4>Start at number 1</h4>'}<p class="soft">${seen.size === 5 ? 'All five checked. Now you can buy.' : `${seen.size} of 5 checked`}</p>`;
  }
  $('[data-bag]').addEventListener('click', (e) => { const b = e.target.closest('[data-spot]'); if (b) { spot = +b.dataset.spot; seen.add(spot); fake(); $(`[data-spot="${spot}"]`).focus({ preventScroll: true }); } });
  harms(); fake();

  /* ---------- cold rooms ---------- */
  function crates(on) {
    $$('[data-cool]').forEach((b) => b.setAttribute('aria-pressed', (b.dataset.cool === 'yes') === on));
    const lost = on ? 2 : 35; $$('i', $('[data-crates]')).forEach((x, i) => x.classList.toggle('is-lost', (i * 37) % 100 < lost));
    $('[data-crates-text]').innerHTML = on ? '<b>98 reach the market.</b> As few as 2 are lost, says SokoFresh, which runs solar cold rooms in Kenya.' : '<b>About 65 reach the market.</b> 30 to 40 rot on the way.';
  }
  $('[data-crates]').innerHTML = '<i></i>'.repeat(100); $$('[data-cool]').forEach((b) => b.addEventListener('click', () => crates(b.dataset.cool === 'yes')));
  function cool() {
    const id = S.county || 'nakuru', v = ids.slice().sort((a, b) => C[a].cold.kw - C[b].cold.kw), kw = v.map((i) => C[i].cold.kw), q = [1, 2, 3, 4].map((k) => kw[Math.floor(47 * k / 5)]), I = A.icon, pan = (i) => Math.round(C[i].cold.kw / .4);
    $('[data-kit]').innerHTML = coldTab(C[id], S.level, id);
    const side = (i, t) => `<button type="button" data-cold-go="${i}"><span>${t}</span><b>${esc(C[i].name)}</b><span class="pans" aria-hidden="true">${'<i></i>'.repeat(pan(i))}</span><small>${pan(i)} panels</small></button>`;
    $('[data-cool-side]').innerHTML = `<h3>How many solar panels does a room need?</h3><p>Hot places need more. Tap any county.</p>
      <div class="sunmap"><svg viewBox="0 -40 830 1026" role="img" aria-label="Kenya, shaded by the solar panels one cold room needs: from ${pan(v[0])} in ${esc(C[v[0]].name)} to ${pan(v.at(-1))} in ${esc(C[v.at(-1)].name)}">${ids.map((i) => `<path data-cold-go="${i}" class="h${step(C[i].cold.kw, q)}${i === id ? ' is-me' : ''}" d="${shapes[i].getAttribute('d')}"/>`).join('')}</svg><p class="sun-read" data-sun-read></p></div>
      <p class="sun-key" aria-hidden="true"><span>${pan(v[0])} panels</span><i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i><span>${pan(v.at(-1))}</span></p>
      <div class="two">${side(v[0], 'Fewest')}${side(v.at(-1), 'Most')}</div>
      <h3>One room in each county could feed more people</h3>
      <ol class="feed"><li>${I.room}<b>47 rooms</b><span>filled once a week</span></li><li>${I.lorry}<b>342 lorries</b><span>of food saved a year, 10 tonnes each</span></li><li>${I.person}<b>23,000 people</b><span>their fruit and vegetables for a year</span></li></ol>
      <ul class="gains"><li>${I.coin}<b>Wait for a better price</b></li><li>${I.plug}<b>No power line or fuel needed</b></li></ul>${S.level === 'beginner' ? '' : `<p class="soft">${S.level === 'advanced' ? '47 rooms × 5 t × 52 weeks × (30% − 2%) = 3,422 t. ' : ''}At 400 g of fruit and vegetables a person a day. Our estimate; real use varies.</p>`}`;
    sunRead(id);
  }
  const sunRead = (i) => { const o = $('[data-sun-read]'); if (o) o.innerHTML = `<b>${esc(C[i].name)}</b>${Math.round(C[i].cold.kw / .4)} panels, ${C[i].cold.kw} kW`; };
  $('[data-cool-side]').addEventListener('pointerover', (e) => { const p = e.target.closest('path[data-cold-go]'); sunRead(p ? p.dataset.coldGo : S.county || 'nakuru'); });
  $('[data-cool-side]').addEventListener('click', (e) => { const b = e.target.closest('[data-cold-go]'); if (b) { pick(b.dataset.coldGo); if (matchMedia('(max-width: 980px)').matches) $('[data-kit]').scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }); } });

  /* ---------- level and county ---------- */
  const save = () => history.replaceState(null, '', `#${S.level}${S.county ? '/' + S.county : ''}`);
  function setLevel(l, move) {
    S.level = l; document.body.dataset.level = l; $('[data-rest]').hidden = false; $('[data-lvbar]').hidden = false; jump.hidden = false; document.documentElement.classList.add('has-jump');
    $$('[data-level-pick]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.levelPick === l));
    $$('[data-for]').forEach((x) => { x.hidden = !x.dataset.for.split(' ').includes(l); });
    if (!M[S.metric].l.includes(l)) S.metric = 'rain'; if (S.sort && S.sort !== 'name' && !M[S.sort].l.includes(l)) S.sort = null;
    paint(); county(); compare(); lines(); bill(); ypicker(); yearly(); steps(); soilPh(); cool(); save();
    if (move) $('#map').scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
  }
  function pick(id, reveal) {
    S.county = id; S.region = null; find.value = id; paint(); county(); compare(); lines(); bill(); ypicker(); yearly(); phIn.value = C[id].soil.phh2o; soilPh(); cool(); save();
    if (reveal && matchMedia('(max-width: 980px)').matches) panel.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  }
  $$('[data-level-pick]').forEach((b) => b.addEventListener('click', () => setLevel(b.dataset.levelPick, !!b.closest('.gate'))));
  rot('good'); crates(false);
  const [l, c] = location.hash.slice(1).split('/'); if (C[c]) { S.county = c; find.value = c; phIn.value = C[c].soil.phh2o; }
  if (LEVELS.includes(l)) setLevel(l, true);
})();
