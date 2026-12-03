'use strict';
// The header language menu (src/views/language-menu.php). Its links work without this script; this only remembers the
// chosen language as the film language (the key brand-intro.js reads), tells the destination page to skip the film,
// and closes the menu on Escape or a click outside.
// A skip flag left by a switch to a page without the film is stale by now (brand-intro.js, in <head>, reads it first).
try { sessionStorage.removeItem('brand-film-skip'); } catch {}
document.addEventListener('click', event => {
  const choice = event.target.closest('.language-menu a[data-site-language]');
  if (choice) {
    // The destination page skips the film (the one-time flag brand-intro.js reads, holding the address it is for).
    const address = new URL(choice.href);
    // Analytics (public/assets/analytics.js; absent when tracking is off).
    window.visitTrack?.('language-switched', {from: document.documentElement.lang, to: choice.dataset.siteLanguage});
    try {
      localStorage.setItem('brand-film-language', choice.dataset.siteLanguage);
      sessionStorage.setItem('brand-film-skip', address.pathname + address.search);
    } catch {}
    return;
  }
  document.querySelectorAll('.language-menu details[open]').forEach(menu => { if (!menu.contains(event.target)) menu.open = false; });
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const menu = document.querySelector('.language-menu details[open]');
  if (menu) { menu.open = false; menu.querySelector('summary').focus(); }
});
