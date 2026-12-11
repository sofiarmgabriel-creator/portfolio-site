// Dialog behavior. Spec: components/dialog/README.md
// Uses the browser's own <dialog>: focus is trapped, the page behind is inert, Esc closes.
// - Any button with data-dialog-open="id" opens that dialog; data-dialog-close closes it (its value becomes returnValue).
// - Focus goes to [autofocus] (put it on the safe button in destructive confirmations), and back to the opener on close.
// - Clicking the dimmed page closes it, unless the dialog has data-modal.
// - It animates out before closing. Listen for "close" and read dialog.returnValue.
//   import { openDialog, closeDialog } from './dialog.js';

const openers = new WeakMap();

export function openDialog(dialog, opener = document.activeElement) {
  if (typeof dialog === 'string') dialog = document.getElementById(dialog);
  if (!dialog || dialog.open) return;
  openers.set(dialog, opener);
  dialog.removeAttribute('data-closing');
  dialog.returnValue = '';
  dialog.showModal();
  (dialog.querySelector('[autofocus]') || dialog.querySelector('.ds-dialog__body :is(input, select, textarea, button, a[href])') || dialog.querySelector('.ds-dialog__footer button') || dialog)?.focus();
}

export function closeDialog(dialog, value = '') {
  if (typeof dialog === 'string') dialog = document.getElementById(dialog);
  if (!dialog?.open || dialog.hasAttribute('data-closing')) return;
  const finish = () => {
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
    dialog.close(value);
    const opener = openers.get(dialog);
    if (opener?.isConnected) opener.focus();
  };
  dialog.setAttribute('data-closing', '');
  dialog.addEventListener('animationend', finish, { once: true });
  setTimeout(finish, 320); // in case animations are off
}

if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const open = e.target.closest('[data-dialog-open]');
    if (open) { e.preventDefault(); openDialog(open.dataset.dialogOpen, open); return; }
    const close = e.target.closest('.ds-dialog [data-dialog-close]');
    if (close) { e.preventDefault(); closeDialog(close.closest('.ds-dialog'), close.dataset.dialogClose || ''); return; }
    // A click on the dimmed area lands on the <dialog> itself
    const dlg = e.target.closest?.('.ds-dialog');
    if (dlg && e.target === dlg && !dlg.hasAttribute('data-modal')) {
      const r = dlg.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) closeDialog(dlg);
    }
  });
  // Esc: animate out instead of closing at once
  document.addEventListener('cancel', (e) => {
    if (e.target.matches?.('.ds-dialog')) { e.preventDefault(); closeDialog(e.target); }
  }, true);
}
