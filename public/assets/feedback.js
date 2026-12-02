const form = document.querySelector('form');
if (form) {
  const rating = document.querySelector('#rating-field');
  const syncAttendance = () => {
    const absent = form.elements.attendance.value === 'not_attended';
    rating.hidden = absent;
    rating.querySelectorAll('input').forEach(input => { input.disabled = absent; if (absent) input.checked = false; });
  };
  form.addEventListener('change', syncAttendance);
  syncAttendance();
  const summary = document.querySelector('.error-summary');
  summary?.focus();
  if (document.body.hasAttribute('data-feedback-preview')) {
    // The preview's messages are the server's, in the page's language, from the #site-text blob.
    const text = JSON.parse(document.querySelector('#site-text').textContent).text;
    form.addEventListener('submit', event => {
      event.preventDefault();
      document.querySelectorAll('.field-error').forEach(node => node.textContent = '');
      const errors = [];
      const error = (name, message) => { document.querySelector(`#${name}-error`).textContent = message; errors.push(name); };
      if (!form.elements.attendance.value) error('attendance', text['feedback.error.attendance']);
      if (form.elements.attendance.value === 'attended' && !form.elements.rating.value) error('rating', text['feedback.error.rating']);
      for (const name of ['enjoyment', 'improvement', 'comments']) if ([...form.elements[name].value].length > 2000) error(name, text['feedback.error.length']);
      if (errors.length) { const field = form.elements[errors[0]]; (field[0] || field).focus(); return; }
      document.querySelector('#feedback-form-view').hidden = true;
      const done = document.querySelector('#feedback-preview-done'); done.hidden = false; done.focus();
    });
    form.querySelector('[type=submit]').disabled = false;
  }
}
