'use strict';
// Visitor analytics through Umami (src/Analytics.php adds this script only when tracking is on).
// Loaded synchronously in <head>, before brand-intro.js, so the film's events are recorded from the first moment.
// Each browser gets a random ID, kept for 90 days, that Umami stores as the visitor's distinct ID. A booking's reference
// is attached to that visitor when the booking is confirmed (app.js), so earlier visits from the browser link to it.
// Nothing typed into forms is ever sent. If Umami cannot be reached, events are dropped and the site works as usual.
(() => {
  const websiteId = document.currentScript?.dataset.websiteId;
  if (!websiteId) return;
  const key = 'visit-analytics-id', days = 90;
  let id;
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (saved && typeof saved.id === 'string' && saved.expires > Date.now()) id = saved.id;
    else {
      id = crypto.randomUUID();
      localStorage.setItem(key, JSON.stringify({id, expires: Date.now() + days * 86400000}));
    }
  } catch { id = undefined; }
  window.umamiConfig = id ? {distinctId: id} : {};

  // Events wait here until the tracker has loaded; after that they go straight to it.
  const waiting = [];
  const send = ([method, ...args]) => { try { window.umami[method](...args)?.catch?.(() => {}); } catch {} };
  const call = (...args) => { if (window.umami?.track) send(args); else if (waiting.length < 100) waiting.push(args); };
  // visitTrack('film-finished', {language: 'sw'}): a named event with optional details.
  window.visitTrack = (name, data) => call('track', name, data);
  // visitIdentify({booking_reference: 'GAL-…'}): details stored on this visitor.
  window.visitIdentify = data => call('identify', data);

  const tracker = document.createElement('script');
  tracker.src = '/insights/script.js';
  tracker.defer = true;
  tracker.dataset.websiteId = websiteId;
  tracker.addEventListener('load', () => waiting.splice(0).forEach(send));
  document.head.append(tracker);
})();
