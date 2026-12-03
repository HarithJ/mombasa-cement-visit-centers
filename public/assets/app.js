'use strict';
const destinations = JSON.parse(document.querySelector('#destination-config').textContent);
const serverState = JSON.parse(document.querySelector('#booking-state').textContent);
// Visible text comes from the server's catalogue in the site language (src/Translator.php), never from here.
const siteText = JSON.parse(document.querySelector('#site-text').textContent);
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (match, name) => name in values ? String(values[name]) : match);
const t = (key, values = {}) => fill(siteText.text[key], values);
// plural() and dateLabel() repeat Translator::plural()/category() and Translator::date() in src/Translator.php, since
// both the server (no-JS page, emails) and the browser write these: a change to one must be made to the other.
const plural = (key, count, values = {}) => { const forms = siteText.text[key]; return fill(forms[new Intl.PluralRules(siteText.language).select(count)] ?? forms.other, { count, ...values }); };
const dialog = document.querySelector('#booking-dialog');
const form = document.querySelector('#booking-form');
const locationField = form.elements.location;
const overnight = form.elements.overnight;
const dateField = form.elements.visitDate;
const submit = form.querySelector('[type="submit"]');
let opener;
let attempt = 0;
let busy = false;
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
// Month and weekday names come from the catalogue, so dates read the same in every browser.
const dateLabel = value => {
  const [year, month, day] = value.split('-').map(Number);
  const weekday = (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7;
  const names = key => siteText.text[key]?.[key.includes('month') ? month - 1 : weekday];
  return t('date.format.long', { day, year, month: names('date.months'), month_short: names('date.months_short'), weekday: names('date.weekdays'), weekday_short: names('date.weekdays_short') });
};
const timeLabel = value => siteText.times[value] ?? value;
function clearErrors() {
  form.querySelectorAll('[aria-invalid]').forEach(input => input.removeAttribute('aria-invalid'));
  form.querySelectorAll('.field-error').forEach(error => { error.textContent = ''; });
  const summary = document.querySelector('#error-summary');
  summary.hidden = true; summary.textContent = '';
}
function setBusy(value) {
  busy = value; submit.disabled = value;
  form.setAttribute('aria-busy', String(value));
  document.querySelector('#submit-label').textContent = t(value ? 'booking.saving' : 'booking.submit');
  form.querySelector('.spinner').hidden = !value;
  form.querySelector('.submit-arrow').hidden = value;
  // Reset disabled controls when the dialog returns to its editable state.
  [...form.elements].forEach(input => { if (input !== submit) input.disabled = value; });
  if (!value) syncOvernight();
  overnight.disabled = value;
}
function syncOvernight() {
  const isGalana = locationField.value === 'galana';
  if (!isGalana) overnight.checked = false;
  document.querySelector('#overnight-option').hidden = !isGalana;
}
function syncDestination() {
  const destination = destinations[locationField.value];
  if (!destination) return;
  const locationMeta = document.querySelector(`[data-location-meta="${locationField.value}"]`);
  document.querySelector('#destination-map').href = locationMeta.dataset.mapUrl;
  document.querySelector('#map-destination-name').textContent = locationMeta.dataset.name;
  document.querySelector('#route-image').src = locationMeta.dataset.routeImage;
  document.querySelector('#route-image').alt = locationMeta.dataset.routeAlt;
  document.querySelector('#route-image-link').href = locationMeta.dataset.routeImage;
  const slot = form.elements.timeSlot;
  slot.replaceChildren(new Option(t('booking.select_time'), ''));
  destination.slots.forEach(time => slot.add(new Option(timeLabel(time), time)));
  document.querySelector('#aside-destination').textContent = destination.name;
  document.querySelector('#booking-image').src = document.querySelector(`[data-destination="${locationField.value}"] .photo-primary`).getAttribute('src');
  syncOvernight();
  dateField.min = today();
}
function showForm() {
  document.querySelector('#form-view').hidden = false;
  document.querySelector('#confirmation-view').hidden = true;
  dialog.setAttribute('aria-labelledby', 'booking-title');
}
// Analytics (public/assets/analytics.js; absent when tracking is off). Never sends what the visitor typed.
const track = (name, data) => window.visitTrack?.(name, data);
function openBooking(id, button) {
  track('booking-open', { destination: id, via: 'button' });
  opener = button; attempt++; form.reset();  clearErrors(); setBusy(false); showForm();
  form.elements.transportRequested.checked = false;
  locationField.value = id;
  syncDestination(); dialog.showModal(); document.body.style.overflow = 'hidden';
  document.querySelector('.dialog-shell').scrollTop = 0;
  form.elements.fullName.focus({ preventScroll: true });
}
document.querySelectorAll('[data-book]').forEach(button => button.addEventListener('click', event => { event.preventDefault(); openBooking(button.dataset.book, button); }));
document.querySelectorAll('.close-button,.confirmation-close').forEach(button => button.addEventListener('click', event => { event.preventDefault(); dialog.close(); }));
dialog.addEventListener('click', event => { if (event.target === dialog) { const box = dialog.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close(); } });
dialog.addEventListener('close', () => { attempt++; setBusy(false); form.reset(); clearErrors(); document.querySelector('#confirmation-details').replaceChildren(); document.body.style.overflow = ''; opener?.focus({ preventScroll: true }); });
locationField.addEventListener('change', () => { clearErrors(); syncDestination(); });
overnight.addEventListener('change', () => { clearErrors(); syncOvernight(); });
function validate() {
  clearErrors(); const errors = [];
  const error = (name, message) => { const input = form.elements[name]; input.setAttribute('aria-invalid', 'true'); document.querySelector(`#${input.id}-error`).textContent = message; errors.push(input); };
  const name = form.elements.fullName.value.trim();
  if (!name) error('fullName', t('booking.check.full_name'));
  const organization = form.elements.organization; organization.value = organization.value.trim();
  if (organization.value.length > 120) error('organization', t('booking.error.organization'));
  const email = form.elements.email; email.value = email.value.trim();
  if (email.value && (email.value.length > 254 || !email.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value))) error('email', t('booking.check.email'));
  const phone = form.elements.phone.value.trim(); const digits = phone.replace(/[\s()+-]/g, '');
  if (!/^[+\d][\d\s()+-]*$/.test(phone) || !/^\d{7,15}$/.test(digits)) error('phone', t('booking.check.phone'));
  if (!destinations[locationField.value]) error('location', t('booking.error.location'));
  if (!validDate(dateField.value)) error('visitDate', t('booking.check.visit_date'));
  else if (dateField.value < today()) error('visitDate', t('booking.error.past_date'));
  if (!destinations[locationField.value]?.slots.includes(form.elements.timeSlot.value)) error('timeSlot', t('booking.check.time_slot'));
  const attendees = Number(form.elements.attendees.value);
  if (!Number.isSafeInteger(attendees) || attendees < 1) error('attendees', t('booking.check.attendees'));
  if (errors.length) { const summary = document.querySelector('#error-summary'); summary.hidden = false; summary.textContent = plural('booking.errors', errors.length); errors[0].focus(); }
  return !errors.length;
}
function showConfirmation(data) {
  document.querySelectorAll('[data-contact-destination]').forEach(team => { team.hidden = team.dataset.contactDestination !== data.location; });
  const rows = [ ['name', data.fullName.trim()], ['organization', data.organization || t('confirmation.not_provided')], ['email', data.email || t('confirmation.not_provided')], ['destination', destinations[data.location].name], ['visit_date', dateLabel(data.visitDate)], ['time', timeLabel(data.timeSlot)], ['attendees', data.attendees], ['transport', t(data.transportRequested === 'on' ? 'confirmation.transport_requested' : 'confirmation.transport_not_requested')], ['phone', `••• ••• ${data.phone.replace(/\D/g, '').slice(-3)}`] ];
  if (data.overnight === 'on' && data.location === 'galana') rows.push(['overnight', t('confirmation.requested')]);
  const list = document.querySelector('#confirmation-details'); list.replaceChildren();
  rows.forEach(([label, value]) => { const row = document.createElement('div'); const dt = document.createElement('dt'); const dd = document.createElement('dd'); dt.textContent = t(`confirmation.${label}`); dd.textContent = value; row.append(dt, dd); list.append(row); });
  document.querySelector('#form-view').hidden = true; document.querySelector('#confirmation-view').hidden = false;
  dialog.setAttribute('aria-labelledby', 'confirmation-title'); document.querySelector('.dialog-shell').scrollTop = 0;
  document.querySelector('#confirmation-title').focus({ preventScroll: true });
}
form.addEventListener('submit', event => {
  if (busy || !validate()) { event.preventDefault(); return; }
  track('booking-submit', { destination: locationField.value, attendees: Number(form.elements.attendees.value) || 0 });
  busy = true; submit.disabled = true;
  document.querySelector('#submit-label').textContent = t('booking.saving');
});
if (serverState.openForm || serverState.confirmation) {
  dialog.removeAttribute('open');
  locationField.value = serverState.input.location || serverState.confirmation?.destination || 'galana';
  overnight.checked = serverState.input.overnight === 'on';
  form.elements.transportRequested.checked = serverState.input.transportRequested === 'on';
  syncDestination();
  for (const [key, value] of Object.entries(serverState.input)) if (form.elements[key] && key !== 'overnight' && key !== 'transportRequested') form.elements[key].value = value;
  dialog.showModal(); document.body.style.overflow = 'hidden';
  if (!serverState.confirmation && !Object.keys(serverState.errors).length) track('booking-open', { destination: locationField.value, via: 'link' });
  if (serverState.confirmation) {
    const booking = serverState.confirmation;
    // Link this browser's visits to the booking, once per booking (a reload shows the confirmation again).
    let counted = false;
    try { counted = sessionStorage.getItem('visit-analytics-booking') === booking.reference; sessionStorage.setItem('visit-analytics-booking', booking.reference); } catch {}
    if (!counted) {
      window.visitIdentify?.({ booking_reference: booking.reference });
      track('booking-confirmed', { booking_reference: booking.reference, destination: booking.destination });
    }
    showConfirmation({ fullName: booking.full_name, organization: booking.organization || '', email: booking.email, location: booking.destination, visitDate: booking.visit_date, timeSlot: booking.booked_time, attendees: String(booking.attendees), transportRequested: booking.transport_requested ? 'on' : '', phone: booking.phone, overnight: booking.overnight ? 'on' : '' });
  } else if (Object.keys(serverState.errors).length) {
    track('booking-errors', { fields: Object.keys(serverState.errors).join(',') });
    // A form the server sent back with errors; a ?book= link opens a fresh form with nothing to report.
    const summary = document.querySelector('#error-summary'); summary.hidden = false;
    summary.textContent = Object.values(serverState.errors).join(' ');
    for (const [key, message] of Object.entries(serverState.errors)) {
      const field = form.elements[key];
      if (field) { field.setAttribute('aria-invalid', 'true'); const label = document.getElementById(field.id + '-error'); if (label) label.textContent = message; }
    }
    summary.focus();
  }
}
const visiblePhotosReady = Promise.all([...document.querySelectorAll('.photo-primary')].map(image => image.decode().catch(() => {})));
let photoWarmup = visiblePhotosReady;
const queuePhotoWarmup = load => {
  photoWarmup = photoWarmup.then(() => new Promise(resolve => {
    if ('requestIdleCallback' in window) requestIdleCallback(resolve, { timeout: 1500 });
    else setTimeout(resolve, 100);
  })).then(load).catch(() => {});
};
const photoLightbox = document.querySelector('#photo-lightbox');
const galleryImage = document.querySelector('#gallery-image');
const galleryThumbnails = document.querySelector('#gallery-thumbnails');
let openedGallery = null, openedPhoto = 0, galleryRequest = 0;
const showGalleryPhoto = async position => {
  openedPhoto = (position + openedGallery.images.length) % openedGallery.images.length;
  const request = ++galleryRequest;
  const selected = openedPhoto;
  const collection = openedGallery;
  galleryImage.setAttribute('aria-busy', 'true');
  [...galleryThumbnails.children].forEach((thumbnail, index) => thumbnail.setAttribute('aria-pressed', String(index === openedPhoto)));
  galleryThumbnails.children[selected]?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  try {
    const incoming = new Image();
    incoming.src = collection.images[selected];
    await incoming.decode();
    if (request !== galleryRequest) return;
    galleryImage.src = incoming.src;
    galleryImage.alt = collection.alts[selected] || t('gallery.photo_alt', { name: collection.name, number: selected + 1 });
    document.querySelector('#gallery-count').textContent = t('gallery.count', { number: String(selected + 1).padStart(2, '0'), total: String(collection.images.length).padStart(2, '0') });
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) galleryImage.animate([{opacity: .4}, {opacity: 1}], {duration: 350, easing: 'ease-out'});
  } catch {
    if (request === galleryRequest) document.querySelector('#gallery-count').textContent = t('gallery.failed');
  } finally {
    if (request === galleryRequest) galleryImage.setAttribute('aria-busy', 'false');
  }
};
const openPhotoGallery = (photo, images, variants, alts, name) => {
  openedGallery = { images, alts, name };
  galleryImage.removeAttribute('src');
  galleryImage.alt = '';
  document.querySelector('#gallery-count').textContent = t('gallery.loading');
  document.querySelector('#gallery-title').textContent = name;
  galleryThumbnails.replaceChildren();
  photoLightbox.classList.toggle('single', images.length === 1);
  images.forEach((source, index) => {
    const thumbnail = document.createElement('button');
    thumbnail.type = 'button';
    thumbnail.setAttribute('aria-label', t('gallery.thumbnail', { number: index + 1 }));
    const image = document.createElement('img');
    image.src = variants[index]?.[360] || source;
    image.alt = '';
    image.loading = 'lazy';
    thumbnail.append(image);
    thumbnail.addEventListener('click', () => showGalleryPhoto(index));
    galleryThumbnails.append(thumbnail);
  });
  showGalleryPhoto(Number(photo.dataset.photoIndex || 0));
  photoLightbox.showModal();
  document.body.style.overflow = 'hidden';
  stopPhotoCycle();
};
document.querySelector('#gallery-close').addEventListener('click', () => photoLightbox.close());
document.querySelector('#gallery-previous').addEventListener('click', () => showGalleryPhoto(openedPhoto - 1));
document.querySelector('#gallery-next').addEventListener('click', () => showGalleryPhoto(openedPhoto + 1));
photoLightbox.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    // The next photograph lies the way the page reads: to the left on a right-to-left page.
    showGalleryPhoto(openedPhoto + (event.key === (document.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight') ? 1 : -1));
  }
});
photoLightbox.addEventListener('close', () => { document.body.style.overflow = ''; startPhotoCycle(); });
const galleries = [];
const photoCycleDelay = 5000;
const reducedPhotoMotion = matchMedia('(prefers-reduced-motion: reduce)');
let photoCycleTimer = null, photosChanging = false;
let photosPaused = false;
const canCyclePhotos = () => !photosPaused && !document.hidden && !dialog.open && !photoLightbox.open && !reducedPhotoMotion.matches;
const stopPhotoCycle = () => {
  clearTimeout(photoCycleTimer);
  photoCycleTimer = null;
  galleries.forEach(gallery => { gallery.stopRing(); gallery.pauseZoom(); });
};
const startPhotoCycle = () => {
  stopPhotoCycle();
  if (!canCyclePhotos() || photosChanging) return;
  photoCycleTimer = setTimeout(() => advancePhotos(galleries, true), photoCycleDelay);
  galleries.forEach(gallery => { gallery.fillRing(); gallery.startZoom(); });
};
const advancePhotos = async (selection, automatic = false) => {
  if (photosChanging) return;
  photosChanging = true;
  stopPhotoCycle();
  try {
    // Decode every incoming layer before committing any of the crossfades.
    const prepared = await Promise.allSettled(selection.map(gallery => gallery.prepareNext()));
    if (prepared.some(result => result.status === 'rejected')) return;
    const commits = prepared.map(result => result.value);
    if (!automatic || canCyclePhotos()) commits.forEach(commit => commit());
  } catch {
    // Keep all current photographs visible if any incoming download fails.
  } finally {
    photosChanging = false;
    startPhotoCycle();
  }
};
document.querySelectorAll('.destination-photo').forEach(photo => {
  const still = photo.hasAttribute('data-still');
  const images = JSON.parse(photo.dataset.images).slice(0, still ? 1 : undefined);
  const variants = JSON.parse(photo.dataset.variants || '[]');
  const alts = JSON.parse(photo.dataset.alts);
  const button = photo.querySelector('.photo-toggle');
  const name = photo.dataset.galleryName || destinations[photo.closest('[data-destination]').dataset.destination].name;
  button.setAttribute('aria-label', t(still ? 'photos.enlarge' : 'photos.open_gallery', { name }));
  button.setAttribute('aria-haspopup', 'dialog');
  button.removeAttribute('aria-pressed');
  button.addEventListener('click', () => openPhotoGallery(photo, images, variants, alts, name));
  photo.setAttribute('aria-haspopup', 'dialog');
  photo.setAttribute('aria-label', t(still ? 'photos.still_label' : 'photos.gallery_label', { name }));
  photo.addEventListener('click', event => {
    if (!event.target.closest('button')) openPhotoGallery(photo, images, variants, alts, name);
  });
  photo.addEventListener('keydown', event => {
    if (event.target === photo && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      openPhotoGallery(photo, images, variants, alts, name);
    }
  });
  // A single photograph stays put: no slideshow, only its gentle zoom (in CSS).
  if (still) return;
  const layers = [photo.querySelector('.photo-primary'), photo.querySelector('.photo-secondary')];
  let index = 0, layer = 0;
  const zoomAnimations = [null, null];
  const startZoom = () => {
    if (reducedPhotoMotion.matches) return;
    if (!zoomAnimations[layer]) {
      zoomAnimations[layer] = layers[layer].animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.04)' }],
        { duration: photoCycleDelay, easing: 'linear', fill: 'forwards' }
      );
    } else if (zoomAnimations[layer].playState === 'paused') {
      zoomAnimations[layer].play();
    }
  };
  const pauseZoom = () => {
    zoomAnimations.forEach((animation, position) => {
      if (reducedPhotoMotion.matches) {
        animation?.cancel();
        zoomAnimations[position] = null;
      } else if (animation?.playState === 'running') animation.pause();
    });
  };
  photo.dataset.activeLayer = '0';
  const applySource = (image, position) => {
    const sources = variants[position] || {};
    image.sizes = layers[0].sizes;
    image.srcset = Object.entries(sources).map(([width, path]) => `${path} ${width}w`).join(', ');
    image.src = sources[720] || images[position];
  };
  const ready = new Map();
  const loadPhoto = position => {
    if (!ready.has(position)) {
      const image = new Image();
      image.decoding = 'async';
      applySource(image, position);
      ready.set(position, image.decode().catch(error => { ready.delete(position); throw error; }));
    }
    return ready.get(position);
  };
  // Warm only one photo ahead, after the visible photos have finished loading.
  const preloadNext = () => {
    const position = (index + 1) % images.length;
    queuePhotoWarmup(() => loadPhoto(position));
  };
  const progress = photo.querySelector('.photo-progress circle');
  let progressAnimation = null;
  const fillRing = () => {
    progressAnimation?.cancel();
    if (progress) progressAnimation = progress.animate([{ strokeDashoffset: '100' }, { strokeDashoffset: '0' }], { duration: photoCycleDelay, easing: 'linear', fill: 'forwards' });
  };
  const prepareNext = async () => {
    const position = (index + 1) % images.length;
    const nextLayer = 1 - layer;
    await loadPhoto(position);
    applySource(layers[nextLayer], position);
    await layers[nextLayer].decode();
    return () => {
      // Reset only the incoming layer; preserve the outgoing zoom during its fade.
      zoomAnimations[nextLayer]?.cancel();
      zoomAnimations[nextLayer] = null;
      index = position;
      layer = nextLayer;
      layers[layer].alt = alts[index] || t(photo.classList.contains('placeholder') ? 'photos.placeholder_cycle_alt' : 'photos.visit_photo_alt', { name, number: index + 1 });
      photo.dataset.activeLayer = String(layer);
      photo.dataset.photoIndex = String(index);
      preloadNext();
    };
  };
  const gallery = { prepareNext, fillRing, startZoom, pauseZoom, stopRing: () => progressAnimation?.cancel() };
  galleries.push(gallery);
  preloadNext();
});
document.addEventListener('visibilitychange', startPhotoCycle);
reducedPhotoMotion.addEventListener('change', startPhotoCycle);
new MutationObserver(startPhotoCycle).observe(dialog, { attributes: true, attributeFilter: ['open'] });
visiblePhotosReady.then(startPhotoCycle);
if ('IntersectionObserver' in window) { document.body.classList.add('js-ready'); const observer = new IntersectionObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); } }), { threshold: .08 }); document.querySelectorAll('.reveal').forEach(section => observer.observe(section)); }

// Route illustrations are local assets; Google opens only through the directions link.
const inlineMap = document.querySelector('#inline-map');
dialog.addEventListener('close', () => { inlineMap.open = false; });

// Keep the logo readable once the hero photograph has scrolled out from behind it.
const siteHeader = document.querySelector('.header');
const hero = document.querySelector('.explorer-hero');
if (siteHeader && hero && 'IntersectionObserver' in window) new IntersectionObserver(([entry]) => siteHeader.classList.toggle('is-scrolled', !entry.isIntersecting), { rootMargin: '-90px 0px 0px 0px' }).observe(hero);

// Analytics: which Explore button visitors use.
document.querySelectorAll('.explorer-button, .final-cta .button').forEach(link => link.addEventListener('click', () => track('explore-click', { place: link.closest('.final-cta') ? 'closing' : 'hero' })));
