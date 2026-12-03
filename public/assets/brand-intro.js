'use strict';
// Shows the brand film on every page load before the page can be used.
// The visitor first chooses a language; that click lets the browser play the film with sound.
// Every visitor watches it to the end (a reload asks and starts it again); it then fades into the page.
// It only lets the visitor in early if the film still fails to play after retrying.
// Loaded synchronously in <head> so the page never flashes before the film covers it.
(() => {
  const root = document.documentElement;
  // A visitor who just switched language (at the end of the film, or from the header menu in language-menu.js) has
  // seen the film: that page skips it. The flag is per tab and read once, so a reload or a shared link plays the film.
  // It holds the address it was set for, so it never skips some other page. Without storage the film plays again.
  const skip = 'brand-film-skip';
  let skipped = false;
  try {
    skipped = sessionStorage.getItem(skip) === location.pathname + location.search;
    sessionStorage.removeItem(skip);
  } catch {}
  if (skipped) {
    document.addEventListener('DOMContentLoaded', () => document.querySelector('#brand-intro')?.remove());
    return;
  }
  root.classList.add('brand-intro-active');
  const remembered = 'brand-film-language';
  // Set (per tab) once this tab has shown the film, so later pages suggest the page language.
  const shown = 'brand-film-shown';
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
    let finished = false, started = false, chosenLanguage = null;
    // Analytics (public/assets/analytics.js; absent when tracking is off). Details never include anything typed.
    const track = (name, data = {}) => window.visitTrack?.(name, {language: chosenLanguage?.dataset.language, seconds: Math.round(video.currentTime || 0), ...data});
    // reason: why the film closed early ('load-failed' or 'stalled'); none when it played to the end.
    const finish = (fade, reason) => {
      if (finished) return;
      finished = true;
      track(reason ? 'film-left' : 'film-finished', reason ? {reason} : {});
      clearInterval(watchdog);
      // A language other than the page's moves the visitor to this page in that language (when the site has it),
      // whether the film ended or closed early. Switching at the click would reload and lose the sound.
      const target = chosenLanguage && chosenLanguage.dataset.language !== root.lang && chosenLanguage.dataset.href;
      if (target) {
        const address = new URL(target, location.href);
        try { sessionStorage.setItem(skip, address.pathname + address.search); } catch {}
        video.pause();
        location.assign(address.href + location.hash);
        return;
      }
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
    // Suggest the page's own language: the address decides the site language, and the film should agree with it.
    // Only the first English (unprefixed, default) page of a tab, where the visitor has not chosen a language yet,
    // suggests the language chosen last time, else the first of the browser's languages we have a dub in.
    const byCode = code => choices.find(choice => choice.dataset.language === code);
    const page = byCode(root.lang) || choices[0];
    let stored = null, firstPage = true;
    try {
      stored = localStorage.getItem(remembered);
      firstPage = !sessionStorage.getItem(shown);
      sessionStorage.setItem(shown, '1');
    } catch {}
    const suggested = root.lang !== 'en' || !firstPage ? page
      : byCode(stored) || navigator.languages.map(tag => byCode(tag.toLowerCase().split('-')[0])).find(Boolean) || page;
    suggested.classList.add('is-suggested');
    track('film-shown', {suggested: suggested.dataset.language});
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
    const retry = reason => {
      retries += 1;
      track('film-retry', {reason});
      const at = video.currentTime;
      video.src = `${chosen}?retry=${retries}`;
      if (at) video.addEventListener('loadedmetadata', () => { video.currentTime = at; }, {once: true});
      start();
    };
    choices.forEach(choice => choice.addEventListener('click', () => {
      track('film-language-chosen', {language: choice.dataset.language, suggested: choice.classList.contains('is-suggested')});
      choices.forEach(other => other.classList.toggle('is-suggested', other === choice));
      try { localStorage.setItem(remembered, choice.dataset.language); } catch {}
      chosen = choice.dataset.src;
      chosenLanguage = choice;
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
    // Leaving the page (closing the tab, going back) before the film ends.
    addEventListener('pagehide', () => { if (!finished) track('film-left', {reason: started ? 'closed' : 'closed-before-choosing'}); });
    video.addEventListener('error', () => {
      if (finished) return;
      console.warn('[brand film] could not load', video.currentSrc, video.error?.code, video.error?.message);
      // Before the visitor chooses, keep the choices up: their click starts a fresh download.
      if (!started) { preloadFailed = true; return; }
      // Never trap a visitor behind a film that cannot load.
      if (retries < 2) retry('load-failed'); else finish(false, 'load-failed');
    });
    const milestones = [25, 50, 75];
    video.addEventListener('timeupdate', () => {
      if (!video.duration) return;
      const percent = Math.min(100, video.currentTime / video.duration * 100);
      bar.style.width = `${percent}%`;
      // How far visitors watch: each quarter once.
      while (milestones.length && percent >= milestones[0]) track('film-progress', {percent: milestones.shift()});
    });
    // The film cannot be paused: resume whenever the browser pauses it (for example after switching tabs).
    video.addEventListener('pause', () => { if (!finished && started && !video.ended && document.visibilityState === 'visible') start(); });
    document.addEventListener('visibilitychange', () => { if (!finished && started && document.visibilityState === 'visible' && video.paused) start(); });
    sound.addEventListener('click', () => { video.muted = !video.muted; showSound(); track(video.muted ? 'film-muted' : 'film-unmuted'); });
    // If playback makes no progress for 10 seconds, retry the download; after 20 seconds, let the visitor in.
    let last = -1, stalled = 0;
    const watchdog = setInterval(() => {
      if (!started || document.visibilityState !== 'visible') { stalled = 0; return; }
      stalled = video.currentTime === last ? stalled + 1 : 0;
      last = video.currentTime;
      if (stalled === 10 && retries < 2) { console.warn('[brand film] stalled, retrying', video.currentSrc); retry('stalled'); }
      if (stalled >= 20) finish(false, 'stalled');
    }, 1000);
    suggested.focus({preventScroll: true});
  });
})();
