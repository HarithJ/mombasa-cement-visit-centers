// The menu and logo stay pinned while scrolling: clear over the hero at the very top, a light frosted strip after.
(() => {
  const header = document.querySelector('[data-site-header]');
  if (!header) return;
  const sync = () => { const on = scrollY > 40; header.classList.toggle('is-scrolled', on); document.documentElement.classList.toggle('is-scrolled-page', on); };
  addEventListener('scroll', sync, { passive: true }); sync();
})();
