import type { MessageCode } from '@/lib/information-theory/mobile';
import { bitsOf, READY } from './words';

const INK = '24 31 48';

/** The sums, the ready texts and the place to type, at the foot of the picture */
export function createPanel(container: HTMLElement, small: boolean, choose: (text: string, ready: number) => void) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  // The link at the foot is made for dark rooms. Exactly its shape lies under it, so that it reads on a pale floor.
  const under = make('', 'span');
  under.className = 'pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-[#28324a]/60 px-4 py-2 font-[Georgia,serif] text-base italic text-transparent';
  under.textContent = 'How it works';
  under.setAttribute('aria-hidden', 'true');
  const foot = make(`position:absolute;display:flex;${small ? 'left:0;right:0;bottom:4.35rem;flex-direction:column;gap:.45rem;align-items:center' : 'left:4.75rem;right:1.5rem;bottom:1.15rem;justify-content:space-between;align-items:flex-end'};pointer-events:none;font:italic 1rem/1.35 Georgia,serif;color:rgb(${INK})`);
  const sums = make(`display:grid;${small ? 'grid-template-columns:repeat(4,auto);grid-auto-flow:column;grid-template-rows:auto auto;column-gap:1.1rem;justify-items:center;line-height:1.2;padding:.3rem 1.1rem' : 'grid-template-columns:auto auto;column-gap:.9rem;padding:.4rem .9rem'};border-radius:1rem;background:rgb(255 255 255/.5);font-variant-numeric:tabular-nums lining-nums;transition:opacity .6s;opacity:0`);
  if (small) sums.append(...['Bits', 'a letter'].map((words) => { const e = make('font-size:.875rem;justify-self:start;align-self:center'); e.textContent = words; return e; }));
  const rows = (small ? ['This mobile', 'Equal lengths', 'Entropy'] : ['This mobile', 'Codes of equal length', 'Entropy']).map((words, i) => {
    const [name, value] = [make(small ? 'font-size:.875rem' : ''), make(`white-space:nowrap${i ? '' : ';color:rgb(170 34 8)'}`)];
    name.textContent = words;
    sums.append(name, value);
    return value;
  });
  const side = make(`display:flex;${small ? 'flex-direction:column;align-items:center' : 'align-items:center'};gap:.5rem;transition:opacity 1.2s;opacity:0;visibility:hidden`);
  const row = make('display:flex;gap:.4rem');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Ready texts');
  const quiet = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) e.addEventListener(type, (ev) => ev.stopPropagation()); };
  const pill = `min-height:2.75rem;box-sizing:border-box;border-radius:9rem;border:1px solid rgb(${INK}/.26);background:rgb(255 255 255/.56);color:inherit;font:inherit;pointer-events:auto`;
  const buttons = READY.map(({ name, text }, i) => {
    const b = make(`${pill};padding:0 ${small ? '.95rem' : '1.05rem'};cursor:pointer;transition:border-color .3s`, 'button') as HTMLButtonElement;
    b.type = 'button';
    b.textContent = name;
    quiet(b);
    b.addEventListener('click', () => { input.value = ''; clearTimeout(wait); choose(text, i); });
    row.append(b);
    return b;
  });
  // Letters of 16 pixels or more, or a phone zooms in on them
  const input = make(`${pill};width:${small ? 'min(20.5rem,88vw)' : '15rem'};padding:0 1.1rem;font-size:1.0625rem;outline-offset:2px;user-select:text;-webkit-user-select:text`, 'input') as HTMLInputElement;
  Object.assign(input, { type: 'text', maxLength: 1000, placeholder: 'Type a message', autocomplete: 'off', spellcheck: false, enterKeyHint: 'done' });
  input.className = 'placeholder:text-[rgb(24_31_48/.72)]';
  input.setAttribute('autocorrect', 'off');
  input.setAttribute('autocapitalize', 'off');
  input.setAttribute('aria-label', 'Your message. It stays on this page. Letters A to Z are used.');
  quiet(input);
  let wait = 0;
  let sent = '';
  const send = () => { clearTimeout(wait); if (input.value !== sent) { sent = input.value; choose(sent, -1); } };
  input.addEventListener('input', () => { clearTimeout(wait); wait = window.setTimeout(send, 750); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { send(); if (small) input.blur(); }
    if (e.key === 'Escape') container.focus();
  });
  side.append(...(small ? [input, row] : [row, input]));
  foot.append(sums, side);
  container.append(under, foot);
  return {
    showSums() { sums.style.opacity = '1'; },
    hideSums() { sums.style.opacity = '0'; },
    showChoice() { side.style.opacity = '1'; side.style.visibility = 'visible'; },
    tell(m: MessageCode) {
      const total = (n: number) => (small ? '' : ` bits a letter, ${n.toLocaleString('en')} in all`);
      rows[0].textContent = `${m.average.toFixed(2)}${total(bitsOf(m))}`;
      rows[1].textContent = `${m.equal.toFixed(2)}${total(m.equal * m.letters.length)}`;
      rows[2].textContent = `${m.floor.toFixed(2)}${small ? '' : ' bits a letter'}`;
    },
    mark(ready: number) {
      if (ready >= 0) sent = '';
      buttons.forEach((b, i) => { b.style.borderColor = i === ready ? 'rgb(190 42 12)' : `rgb(${INK}/.26)`; b.setAttribute('aria-pressed', String(i === ready)); });
    },
    dispose() { clearTimeout(wait); under.remove(); foot.remove(); },
  };
}
