// Form field behavior. Spec: components/form-field/README.md
// - Errors appear only after people act: when they leave a field they typed in, or press submit. Never on an untouched field.
// - An error clears as soon as it's fixed, while typing.
// - On submit, the first field with an error gets the focus.
// - The counter ("12/140") follows the control's maxlength.
// Checks use the browser's own rules (required, type="email", minlength, pattern…). Write the message for each rule with
// data attributes on the control: data-error-required="Enter your email" data-error-type="Enter an email like name@example.com"
// data-error-pattern / data-error-too-short / data-error-too-long. Or call setError(field, 'message') yourself.
//
// Usage: <script type="module" src="field.js"></script>; add data-validate to a .ds-field (or to a <form> to check all on submit).

const controlOf = (field) => field.querySelector('input:not([type="checkbox"]):not([type="radio"]), textarea, select') || field.querySelector('input');
let uid = 0;

function describedBy(control, id, add) {
  const ids = new Set((control.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
  if (add) ids.add(id); else ids.delete(id);
  if (ids.size) control.setAttribute('aria-describedby', [...ids].join(' ')); else control.removeAttribute('aria-describedby');
}

/** Show an error message on a .ds-field. */
export function setError(field, message) {
  const control = controlOf(field);
  let err = field.querySelector('.ds-field__error');
  if (!err) {
    err = document.createElement('p');
    err.className = 'ds-field__error';
    err.id = `${control?.id || `ds-field-${++uid}`}-error`;
    err.innerHTML = '<span class="ds-icon" data-icon="warning-circle" aria-hidden="true"></span><span class="ds-field__error-text"></span>';
    let footer = field.querySelector('.ds-field__footer');
    if (!footer) { footer = document.createElement('div'); footer.className = 'ds-field__footer'; field.append(footer); }
    footer.prepend(err);
  }
  err.querySelector('.ds-field__error-text').textContent = message;
  err.hidden = false;
  field.querySelectorAll('input, textarea, select').forEach((c) => {
    c.setAttribute('aria-invalid', 'true');
    describedBy(c, err.id, true);
  });
}

/** Remove the error from a .ds-field. */
export function clearError(field) {
  const err = field.querySelector('.ds-field__error');
  if (err) err.hidden = true;
  field.querySelectorAll('input, textarea, select').forEach((c) => {
    c.removeAttribute('aria-invalid');
    if (err) describedBy(c, err.id, false);
  });
}

function messageFor(c) {
  const v = c.validity, d = c.dataset;
  if (v.valueMissing) return d.errorRequired || c.validationMessage;
  if (v.typeMismatch) return d.errorType || c.validationMessage;
  if (v.patternMismatch) return d.errorPattern || c.validationMessage;
  if (v.tooShort) return d.errorTooShort || c.validationMessage;
  if (v.tooLong) return d.errorTooLong || c.validationMessage;
  return c.validationMessage;
}

/** Check one field now; returns true when it's fine. */
export function validate(field) {
  const c = controlOf(field);
  if (!c) return true;
  const group = field.matches('fieldset') && field.querySelector('input[type="checkbox"], input[type="radio"]');
  if (group && field.hasAttribute('data-required')) {
    const ok = !!field.querySelector('input:checked');
    if (ok) clearError(field); else setError(field, field.dataset.errorRequired || 'Choose at least one option');
    return ok;
  }
  if (c.checkValidity()) { clearError(field); return true; }
  setError(field, messageFor(c));
  return false;
}

function counter(field) {
  const c = controlOf(field), out = field.querySelector('.ds-field__counter');
  if (!c || !out || !(c.maxLength > 0)) return;
  const n = c.value.length, max = c.maxLength;
  out.textContent = `${n}/${max}`;
  out.toggleAttribute('data-over', n > max);
}

export function enhanceFields(root = document) {
  root.querySelectorAll('.ds-field').forEach((field) => {
    if (field.dataset.dsReady) return;
    field.dataset.dsReady = '';
    const c = controlOf(field);
    if (!c) return;
    counter(field);
    let touched = false;
    field.addEventListener('input', () => {
      touched = true;
      counter(field);
      // Fixed? Clear it right away, without waiting for people to leave the field
      if (field.querySelector('.ds-field__error:not([hidden])')) {
        const group = field.matches('fieldset');
        if (group ? field.querySelector('input:checked') : c.checkValidity()) clearError(field);
      }
    });
    if (!field.hasAttribute('data-validate')) return;
    field.addEventListener('focusout', (e) => {
      if (field.contains(e.relatedTarget)) return; // still inside the field (e.g. a group)
      if (touched) validate(field);
    });
  });
  root.querySelectorAll('form[data-validate]').forEach((form) => {
    if (form.dataset.dsReady) return;
    form.dataset.dsReady = '';
    form.noValidate = true; // our messages instead of the browser's bubbles
    form.addEventListener('submit', (e) => {
      const bad = [...form.querySelectorAll('.ds-field')].filter((f) => !validate(f));
      if (bad.length) {
        e.preventDefault();
        (bad[0].querySelector('[aria-invalid="true"]') || controlOf(bad[0]))?.focus();
      }
    });
  });
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => enhanceFields());
  else enhanceFields();
}
