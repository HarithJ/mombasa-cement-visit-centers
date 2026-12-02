'use strict';
// Shows the brand film on every page load before the page can be used.
// The visitor first chooses a language; that click lets the browser play the film with sound.
// Every visitor watches it to the end (a reload asks and starts it again); it then fades into the page.
// It only lets the visitor in early if the film still fails to play after retrying.
// Loaded synchronously in <head> so the page never flashes before the film covers it.
(() => {
  const root = document.documentElement;
  root.classList.add('brand-intro-active');
  const remembered = 'brand-film-language';
  document.addEventListener('DOMContentLoaded', () => {
    const intro = document.querySelector('#brand-intro');
    if (!intro) { root.classList.remove('brand-intro-active'); return; }
    const video = intro.querySelector('video');
    const choose = intro.querySelector('.brand-intro-choose');
    const choices = [...choose.querySelectorAll('button[data-language]')];
    const sound = intro.querySelector('.brand-intro-sound');
    const bar = intro.querySelector('.brand-intro-bar span');
    // The site language's text from the server catalogue (see #site-text and src/Translator.php).
    const {text} = JSON.parse(document.querySelector('#site-text').textContent);
    const behind = [...document.body.children].filter(element => element !== intro);
    let finished = false, started = false;
    const finish = fade => {
      if (finished) return;
      finished = true;
      clearInterval(watchdog);
      behind.forEach(element => { element.inert = false; });
      root.classList.remove('brand-intro-active');
      const remove = () => { video.pause(); video.removeAttribute('src'); video.load(); intro.remove(); };
      if (!fade) { remove(); return; }
      // Fade the film out to reveal the page underneath, then remove it.
      intro.classList.add('is-leaving');
      setTimeout(remove, matchMedia('(prefers-reduced-motion: reduce)').matches ? 250 : 1100);
    };
    const showSound = () => {
      sound.classList.toggle('is-muted', video.muted);
      sound.setAttribute('aria-label', text[video.muted ? 'film.unmute' : 'film.mute']);
    };
    // Suggest the language chosen last time, else the first of the browser's languages we have a dub in, else English.
    const byCode = code => choices.find(choice => choice.dataset.language === code);
    let stored = null;
    try { stored = localStorage.getItem(remembered); } catch {}
    const suggested = byCode(stored) || navigator.languages.map(tag => byCode(tag.toLowerCase().split('-')[0])).find(Boolean) || choices[0];
    suggested.classList.add('is-suggested');
    const showChoices = () => {
      started = false;
      intro.classList.remove('is-playing');
      sound.hidden = true;
      choose.hidden = false;
      (choices.find(choice => choice.classList.contains('is-suggested')) || suggested).focus({preventScroll: true});
    };
    // If a browser still refuses to play, ask again: another tap is another chance to play.
    // An AbortError only means a newer download (a retry) replaced the one this play was waiting on.
    const start = () => video.play().catch(error => { if (error?.name !== 'AbortError' && !finished && started) showChoices(); });
    behind.forEach(element => { element.inert = true; });
    intro.hidden = false;
    // Download the suggested dub straight away, so it is ready while the visitor chooses.
    video.preload = 'auto';
    video.src = suggested.dataset.src;
    // A load that fails is retried with a fresh URL (skipping any broken cached copy), resuming where it stopped.
    let chosen = null, retries = 0, preloadFailed = false;
    const retry = () => {
      retries += 1;
      const at = video.currentTime;
      video.src = `${chosen}?retry=${retries}`;
      if (at) video.addEventListener('loadedmetadata', () => { video.currentTime = at; }, {once: true});
      start();
    };
    choices.forEach(choice => choice.addEventListener('click', () => {
      choices.forEach(other => other.classList.toggle('is-suggested', other === choice));
      try { localStorage.setItem(remembered, choice.dataset.language); } catch {}
      chosen = choice.dataset.src;
      if (preloadFailed) { preloadFailed = false; video.src = `${chosen}?retry=0`; }
      else if (!video.getAttribute('src').startsWith(chosen)) video.src = chosen;
      // The click is a user gesture, so the film can play with sound.
      video.muted = false;
      showSound();
      started = true;
      choose.hidden = true;
      sound.hidden = false;
      intro.classList.add('is-playing');
      start();
    }));
    video.addEventListener('ended', () => finish(true));
    video.addEventListener('error', () => {
      if (finished) return;
      console.warn('[brand film] could not load', video.currentSrc, video.error?.code, video.error?.message);
      // Before the visitor chooses, keep the choices up: their click starts a fresh download.
      if (!started) { preloadFailed = true; return; }
      // Never trap a visitor behind a film that cannot load.
      if (retries < 2) retry(); else finish(false);
    });
    video.addEventListener('timeupdate', () => {
      if (video.duration) bar.style.width = `${Math.min(100, video.currentTime / video.duration * 100)}%`;
    });
    // The film cannot be paused: resume whenever the browser pauses it (for example after switching tabs).
    video.addEventListener('pause', () => { if (!finished && started && !video.ended && document.visibilityState === 'visible') start(); });
    document.addEventListener('visibilitychange', () => { if (!finished && started && document.visibilityState === 'visible' && video.paused) start(); });
    sound.addEventListener('click', () => { video.muted = !video.muted; showSound(); });
    // If playback makes no progress for 10 seconds, retry the download; after 20 seconds, let the visitor in.
    let last = -1, stalled = 0;
    const watchdog = setInterval(() => {
      if (!started || document.visibilityState !== 'visible') { stalled = 0; return; }
      stalled = video.currentTime === last ? stalled + 1 : 0;
      last = video.currentTime;
      if (stalled === 10 && retries < 2) { console.warn('[brand film] stalled, retrying', video.currentSrc); retry(); }
      if (stalled >= 20) finish(false);
    }, 1000);
    suggested.focus({preventScroll: true});
  });
})();
