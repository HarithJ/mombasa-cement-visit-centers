'use strict';
// The booking form, on the page. It works without this script (a plain POST back to the page); this adds checks before
// sending, a busy state, the formatted confirmation after the redirect, and analytics.
const destinations = JSON.parse(document.querySelector('#destination-config').textContent);
const serverState = JSON.parse(document.querySelector('#booking-state').textContent);
// Visible text comes from the server's catalogue in the site language (src/Translator.php), never from here.
const siteText = JSON.parse(document.querySelector('#site-text').textContent);
const fill = (text, values) => text.replace(/\{(\w+)\}/g, (match, name) => name in values ? String(values[name]) : match);
const t = (key, values = {}) => fill(siteText.text[key], values);
// plural() and dateLabel() repeat Translator::plural()/category() and Translator::date() in src/Translator.php, since
// both the server (no-JS page, emails) and the browser write these: a change to one must be made to the other.
const plural = (key, count, values = {}) => { const forms = siteText.text[key]; return fill(forms[new Intl.PluralRules(siteText.language).select(count)] ?? forms.other, { count, ...values }); };
const form = document.querySelector('#booking-form');
const locationField = form.elements.location;
const dateField = form.elements.visitDate;
const submit = form.querySelector('[type="submit"]');
const formView = document.querySelector('#form-view');
const confirmationView = document.querySelector('#confirmation-view');
const bookSection = document.querySelector('#book');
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
}
function syncSchedule() {
  const destination = destinations[locationField.value];
  if (!destination) return;
  const slot = form.elements.timeSlot, chosen = slot.value;
  slot.replaceChildren(new Option(t('booking.select_time'), ''));
  destination.slots.forEach(time => slot.add(new Option(timeLabel(time), time, false, time === chosen)));
  dateField.min = today();
}
function showForm() {
  formView.hidden = false; confirmationView.hidden = true;
  bookSection.setAttribute('aria-labelledby', 'booking-title');
}
// Analytics (public/assets/analytics.js; absent when tracking is off). Never sends what the visitor typed.
const track = (name, data) => window.visitTrack?.(name, data);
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
  if (errors.length) { const summary = document.querySelector('#error-summary'); summary.hidden = false; summary.textContent = plural('booking.errors', errors.length); errors[0].focus({ preventScroll: true }); (errors[0].closest('.field') || errors[0]).scrollIntoView({ block: 'center' }); }
  return !errors.length;
}
function showConfirmation(data) {
  document.querySelectorAll('[data-contact-destination]').forEach(team => { team.hidden = team.dataset.contactDestination !== data.location; });
  const rows = [ ['name', data.fullName.trim()], ['organization', data.organization || t('confirmation.not_provided')], ['email', data.email || t('confirmation.not_provided')], ['destination', destinations[data.location].name], ['visit_date', dateLabel(data.visitDate)], ['time', timeLabel(data.timeSlot)], ['attendees', data.attendees], ['transport', t(data.transportRequested === 'on' ? 'confirmation.transport_requested' : 'confirmation.transport_not_requested')], ['phone', `••• ••• ${data.phone.replace(/\D/g, '').slice(-3)}`] ];
  if (data.overnight === 'on' && data.location === 'galana') rows.push(['overnight', t('confirmation.requested')]);
  const list = document.querySelector('#confirmation-details'); list.replaceChildren();
  rows.forEach(([label, value]) => { const row = document.createElement('div'); const dt = document.createElement('dt'); const dd = document.createElement('dd'); dt.textContent = t(`confirmation.${label}`); dd.textContent = value; row.append(dt, dd); list.append(row); });
  formView.hidden = true; confirmationView.hidden = false;
  bookSection.setAttribute('aria-labelledby', 'confirmation-title');
  document.querySelector('#confirmation-title').focus({ preventScroll: true });
}
form.addEventListener('submit', event => {
  if (busy || !validate()) { event.preventDefault(); return; }
  track('booking-submit', { destination: locationField.value, attendees: Number(form.elements.attendees.value) || 0 });
  setBusy(true);
});
// Coming back to the page (back button) must not leave the form stuck as "Saving…".
addEventListener('pageshow', event => { if (event.persisted) setBusy(false); });
// "Book another visit": back to an empty form, here on the page.
document.querySelector('.confirmation-close').addEventListener('click', event => {
  event.preventDefault();
  form.reset(); clearErrors(); setBusy(false); showForm(); syncSchedule();
  history.replaceState(null, '', `${location.pathname}#book`);
  bookSection.scrollIntoView({ block: 'start' });
  form.elements.fullName.focus({ preventScroll: true });
});
// Analytics: which links take visitors to the form and to the farm's photos.
document.querySelectorAll('a[href="#book"]').forEach(link => link.addEventListener('click', () => track('booking-open', { destination: 'galana', via: 'button' })));
document.querySelector('.khero-link')?.addEventListener('click', () => track('explore-click', { place: 'hero' }));

syncSchedule();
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
  // The server sent the form back with problems: mark the fields and bring the summary into view.
  const summary = document.querySelector('#error-summary'); summary.hidden = false;
  summary.textContent = Object.values(serverState.errors).join(' ');
  for (const [key, message] of Object.entries(serverState.errors)) {
    const field = form.elements[key];
    if (field) { field.setAttribute('aria-invalid', 'true'); const label = document.getElementById(field.id + '-error'); if (label) label.textContent = message; }
  }
  summary.focus();
} else if (serverState.openForm) {
  // A /?book= link: straight to an empty form.
  track('booking-open', { destination: locationField.value, via: 'link' });
  bookSection.scrollIntoView({ block: 'start', behavior: 'instant' });
  form.elements.fullName.focus({ preventScroll: true });
}
