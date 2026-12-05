// The little box that asks for a save slot's password. Plain HTML, so that typing works with every keyboard and
// the letters stay hidden.

let box = null, done = null;

const make = (tag, props, style) => {
  const el = Object.assign(document.createElement(tag), props);
  Object.assign(el.style, style);
  return el;
};
const FIELD = { boxSizing: 'border-box', width: '100%', margin: '0 0 8px', padding: '6px', font: 'inherit', textAlign: 'center' };
const BUTTON = { margin: '4px 4px 0 0', padding: '6px 12px', font: 'inherit', cursor: 'pointer' };

export const passOpen = () => box !== null;

export function closePass() {
  box?.remove();
  box = done = null;
  document.activeElement?.blur(); // so that keys go back to the game
}

/**
 * Asks for a password. `twice` for a new one (typed twice). `submit(pass)` returns an error to show, or null to close.
 * `erase`, if given, is offered for a forgotten password: it needs a second click.
 */
export function askPass({ title, twice = false, submit, erase }) {
  closePass();
  box = make('div', {}, {
    position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', zIndex: 50, width: '280px', padding: '16px',
    background: '#0d0a14', color: '#ece6d0', border: '3px solid #b08458', font: '14px monospace', textAlign: 'center',
  });
  const form = make('form', { autocomplete: 'off' }, {});
  const field = label => make('input', { type: 'password', maxLength: 40, placeholder: label, ariaLabel: label, autocomplete: 'new-password' }, FIELD);
  const first = field('PASSWORD'), again = twice ? field('SAME PASSWORD AGAIN') : null;
  const note = make('p', { role: 'status' }, { color: '#ffb080', minHeight: '1.3em', margin: '4px 0' });
  form.append(make('p', { textContent: title }, { margin: '0 0 10px', color: '#ffd65a' }), first);
  if (again) form.append(again, make('p', { textContent: 'Do not use a password from anywhere else.' }, { margin: '0 0 8px', fontSize: '12px', color: '#b8b0c8' }));
  form.append(note, make('button', { type: 'submit', textContent: 'OK' }, BUTTON), make('button', { type: 'button', textContent: 'CANCEL', onclick: closePass }, BUTTON));
  if (erase) {
    let sure = false;
    const wipe = make('button', { type: 'button', textContent: 'FORGOT IT: ERASE SLOT' }, { ...BUTTON, fontSize: '12px' });
    wipe.onclick = () => {
      if (!sure) { sure = true; wipe.textContent = 'CLICK AGAIN TO ERASE'; return; }
      erase();
      closePass();
    };
    form.append(make('div', {}, { marginTop: '8px' }));
    form.lastChild.append(wipe);
  }
  done = e => {
    e.preventDefault();
    if (!first.value) { note.textContent = 'Type a password.'; return; }
    if (again && first.value !== again.value) { note.textContent = 'The two do not match.'; return; }
    const error = submit(first.value);
    if (error) { note.textContent = error; first.value = ''; first.focus(); } else closePass();
  };
  form.addEventListener('submit', done);
  box.addEventListener('keydown', e => { if (e.key === 'Escape') closePass(); e.stopPropagation(); });
  box.append(form);
  document.body.append(box);
  first.focus();
}
