'use strict';
// The header language menu (src/views/language-menu.php). Its links work without this script; this only remembers the
// chosen language as the film language (the key brand-intro.js reads) and closes the menu on Escape or a click outside.
document.addEventListener('click', event => {
  const choice = event.target.closest('.language-menu a[data-site-language]');
  if (choice) { try { localStorage.setItem('brand-film-language', choice.dataset.siteLanguage); } catch {} return; }
  document.querySelectorAll('.language-menu details[open]').forEach(menu => { if (!menu.contains(event.target)) menu.open = false; });
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const menu = document.querySelector('.language-menu details[open]');
  if (menu) { menu.open = false; menu.querySelector('summary').focus(); }
});
