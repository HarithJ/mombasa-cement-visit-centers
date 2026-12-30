// Sneak peek: the photos stand on a 3D ring that turns slowly. Drag (or swipe) to spin it, use the arrows to step,
// and click or press Enter on a photo to open it. The pencilled eyes in the title follow the pointer.
(() => {
  const root = document.querySelector('[data-peek]');
  if (!root) return;
  const stage = root.querySelector('[data-ring-stage]'), ring = root.querySelector('[data-ring]');
  const cards = [...ring.querySelectorAll('[data-ring-card]')];
  const viewer = root.querySelector('[data-ring-viewer]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The photos sit on a wide arc, 12 degrees apart, so about seven face you at once. The arc loops endlessly: each
  // photo appears once, and whichever goes round the back reappears on the other side, out of sight.
  const N = cards.length, step = 12;
  const cardW = () => cards[0]?.offsetWidth || 220;
  const radius = () => Math.round((cardW() / 2) / Math.tan((step / 2) * Math.PI / 180) * 1.1);
  let angle = 0, target = 0, dragging = false, lastX = 0, moved = 0, visible = false;
  function place() {
    const r = radius(), pos = angle / step; // pos: how many photos the arc has moved
    ring.style.transform = `translateZ(${-r}px)`;
    cards.forEach((c, i) => {
      let k = (((i + pos) % N) + N) % N; if (k > N / 2) k -= N; // centred slot, from -N/2 to N/2
      const deg = k * step;
      c.style.transform = `rotateY(${deg.toFixed(2)}deg) translateZ(${r}px)`;
      c.style.visibility = Math.abs(deg) > 95 ? 'hidden' : '';
    });
  }
  place(); addEventListener('resize', place);
  stage.addEventListener('pointerdown', (e) => { dragging = true; moved = 0; lastX = e.clientX; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => { if (!dragging) return; const d = e.clientX - lastX; moved += Math.abs(d); target += d * 0.12; lastX = e.clientX; });
  stage.addEventListener('pointerup', (e) => {
    dragging = false;
    if (moved < 6) { const c = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.matches?.('[data-ring-card]')); if (c) open(c); }
  });
  root.querySelectorAll('[data-ring-step]').forEach((b) => b.addEventListener('click', () => (target += step * Number(b.dataset.ringStep))));
  cards.forEach((c) => c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(c); } }));
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) requestAnimationFrame(spin); }).observe(stage);
  function spin() {
    if (!dragging && !reduced) target -= 0.05;
    angle += (target - angle) * (reduced ? 1 : 0.08);
    place();
    if (visible) requestAnimationFrame(spin);
  }

  // The viewer: one photo large, with arrows (and the arrow keys, or a swipe) to move through the rest without
  // closing it. Closing it leaves the ring turned to the photo you ended on.
  const vImg = viewer.querySelector('[data-ring-viewer-img]'), vCap = viewer.querySelector('[data-ring-viewer-cap]');
  const vCount = viewer.querySelector('[data-ring-viewer-count]');
  let current = 0;
  function show(i) {
    current = ((i % N) + N) % N;
    const card = cards[current];
    vImg.classList.remove('is-in'); void vImg.offsetWidth;
    vImg.src = card.dataset.full; vImg.alt = card.querySelector('img').alt;
    vCap.textContent = card.dataset.caption;
    vCount.textContent = `${current + 1} / ${N}`;
    vImg.classList.add('is-in');
    new Image().src = cards[(current + 1) % N].dataset.full; // fetch the next one ahead of time
  }
  function open(card) { show(cards.indexOf(card)); viewer.showModal(); }
  function close() {
    viewer.close();
    // turn the ring so the photo you ended on faces you
    const want = -current * step, turns = Math.round((angle - want) / (N * step));
    target = want + turns * N * step;
  }
  viewer.querySelectorAll('[data-ring-viewer-step]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); show(current + Number(b.dataset.ringViewerStep)); }));
  viewer.querySelector('[data-ring-close]').addEventListener('click', close);
  viewer.addEventListener('click', (e) => { if (e.target === viewer) close(); });
  viewer.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  viewer.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); show(current + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(current - 1); }
  });
  let swipeX = null;
  viewer.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') swipeX = e.clientX; });
  viewer.addEventListener('pointerup', (e) => {
    if (swipeX === null) return;
    const d = e.clientX - swipeX; swipeX = null;
    if (Math.abs(d) > 40) show(current + (d < 0 ? 1 : -1));
  });

  // the eyes: they look down at the ring until a mouse moves, then follow the pointer as far as an eye allows
  // The eyes peeking over "PEEK": they rise from behind the two E's, look around, blink and duck down again, on a
  // loop. While the pointer is over this section they stay up, and with a mouse the pupils follow it.
  const eyes = [...root.querySelectorAll('[data-eye]')], pair = root.querySelector('[data-eyes]');
  let hover = false, up = false;
  const setUp = (v) => { up = v; pair?.classList.toggle('is-up', v); };
  if (pair && !reduced) {
    let cycle = 0;
    setInterval(() => { cycle = (cycle + 1) % 5; setUp(hover || cycle !== 4); }, 1100);
    root.addEventListener('pointerenter', () => { hover = true; setUp(true); });
    root.addEventListener('pointerleave', () => { hover = false; });
    setTimeout(() => setUp(true), 600);
  } else setUp(true);
  if (eyes.length && !reduced && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    addEventListener('pointermove', (e) => {
      for (const eye of eyes) {
        const r = eye.getBoundingClientRect(), pupil = eye.querySelector('.ph-pupil'); if (!r.width) continue;
        let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const d = Math.hypot(dx, dy), reach = r.width * 0.24;
        if (d > reach) { dx *= reach / d; dy *= reach / d; }
        pupil.style.transform = `translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`;
      }
    }, { passive: true });
  }
  if (!reduced) setInterval(() => { eyes.forEach((eye) => { eye.classList.add('is-blink'); setTimeout(() => eye.classList.remove('is-blink'), 150); }); }, 4200);
})();
