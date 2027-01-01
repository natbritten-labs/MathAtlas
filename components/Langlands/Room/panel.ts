import { MARKS } from '@/lib/langlands/reflection';
import { ABOUT } from './words';

interface Doings { step(to: number): void; again(): void; next(): void; spoil(): void; whole(): void }
const INK = '3 7 16';

/** The words, figures, buttons and the slider that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Doings) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = `font-family:Georgia,serif;color:rgb(255 255 255/.94);text-shadow:0 0 3px rgb(${INK}),0 0 11px rgb(${INK});font-variant-numeric:lining-nums tabular-nums`;
  const head = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(34rem,145vw) ${small ? 13 : 10}rem at 50% max(6.4rem,calc(7.5svh + 2.5rem)),rgb(${INK}/.52),rgb(${INK}/.34) 52%,rgb(${INK}/.10) 82%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 17.5 : 11.5}rem;pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.92),rgb(${INK}/.72) 50%,rgb(${INK}/.24) 80%,transparent);opacity:0;transition:opacity 1.2s`);
  for (const e of [head, foot]) e.setAttribute('aria-hidden', 'true');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };

  const card = make(`position:absolute;pointer-events:none;${small ? 'left:1rem;right:1rem;bottom:10.8rem;text-align:center' : 'left:4.75rem;bottom:1.3rem;width:min(30rem,37vw)'};${text};line-height:1.42;opacity:0;transition:opacity 1s`);
  const main = make(`font-size:${small ? 1.02 : 1.2}rem`);
  const side = make(`font-style:italic;font-size:${small ? 0.86 : 1}rem;color:rgb(255 255 255/.88)`);
  const last = make(`font-style:italic;font-size:${small ? 0.92 : 1}rem;color:rgb(255 255 255/.88)`);
  card.append(main, side, last);

  const rows = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.5rem;right:.5rem;bottom:4.1rem;align-items:center;gap:.36rem' : 'right:1.5rem;bottom:1.1rem;align-items:flex-end;gap:.45rem'};${text};font-style:italic;font-size:${small ? '.9rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1.2s`);
  const button = (words: string, press: () => void, name = words) => {
    const b = make<HTMLButtonElement>(`min-height:${small ? 2.5 : 2.6}rem;padding:0 ${small ? 0.66 : 0.95}rem;border-radius:9rem;border:1px solid rgb(255 255 255/.25);background:rgb(${INK}/.66);color:inherit;font:inherit;cursor:pointer;white-space:nowrap;transition:border-color .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.setAttribute('aria-label', name);
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const row = (name: string, ...parts: HTMLElement[]) => {
    const r = make(`display:flex;align-items:center;justify-content:center;gap:${small ? '.3rem' : '.45rem'}`);
    r.setAttribute('role', 'group');
    r.setAttribute('aria-label', name);
    r.append(...parts);
    return r;
  };
  const again = button(small ? 'Multiply' : 'Multiply again', on.again, 'Multiply again');
  const other = button(small ? 'Equation' : 'Another equation', on.next, 'Another equation');
  const spoil = button('Spoil it', on.spoil, 'Change one number in the equation');
  const whole = button(small ? 'Bay' : 'Whole bay', on.whole, 'See the whole bay');
  const ask = button('About', () => (about.hidden ? open() : close()));
  ask.setAttribute('aria-expanded', 'false');

  const slider = make<HTMLLabelElement>('display:flex;align-items:center;gap:.7rem;height:2.1rem', 'label');
  const words = make(`white-space:nowrap;text-align:right;min-width:${small ? 8.2 : 9.4}rem`, 'span');
  const input = make<HTMLInputElement>(`width:${small ? 9.5 : 13}rem;height:100%;margin:0;accent-color:rgb(150 214 255);cursor:pointer;touch-action:pan-y`, 'input');
  input.type = 'range';
  [input.min, input.max, input.step] = ['0', `${MARKS.length - 1}`, '1'];
  input.setAttribute('aria-label', 'How many brackets are multiplied');
  input.addEventListener('input', () => on.step(+input.value));
  guard(input);
  slider.append(words, input);
  if (small) rows.append(slider, row('The cities', again, other, spoil, whole, ask));
  else rows.append(row('The product', slider, again), row('The cities', other, spoil, whole, ask));

  const about = make(`position:absolute;z-index:3;${small ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.4rem' : 'right:1.5rem;bottom:8rem;width:28rem;max-height:calc(100% - 9.5rem)'};overflow:auto;padding:1.1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(255 255 255/.16);font:${small ? '.95rem' : '.98rem'}/1.46 Georgia,serif;color:rgb(255 255 255/.9);touch-action:pan-y;cursor:auto;font-variant-numeric:lining-nums`);
  about.hidden = true;
  about.tabIndex = -1;
  about.setAttribute('role', 'dialog');
  about.setAttribute('aria-label', 'About this picture');
  for (const [name, said] of ABOUT) {
    const h = make('font-style:italic;color:rgb(255 206 140);margin-top:.55rem', 'h2');
    const p = make('margin:0', 'p');
    h.textContent = name;
    p.textContent = said;
    about.append(h, p);
  }
  const shut = button('Close', () => close());
  shut.style.marginTop = '.9rem';
  about.append(shut);
  guard(about);
  const open = () => { about.hidden = false; about.scrollTop = 0; ask.setAttribute('aria-expanded', 'true'); about.focus({ preventScroll: true }); };
  const close = () => { about.hidden = true; ask.setAttribute('aria-expanded', 'false'); ask.focus({ preventScroll: true }); };
  const escape = (e: KeyboardEvent) => { if (e.key === 'Escape' && !about.hidden) close(); };
  // The card keeps its keys to itself, so listen before it does
  document.addEventListener('keydown', escape, true);

  const tags = Array.from({ length: 2 }, (_, i) => {
    const t = make(`position:absolute;left:0;top:0;pointer-events:none;${text};font-style:italic;text-align:center;white-space:pre;line-height:1.3;font-size:${small ? '.9rem' : '1.05rem'};padding:.2rem .7rem;border-radius:.9rem;background:rgb(${INK}/.58);opacity:0;color:${i % 2 ? 'rgb(190 230 255)' : 'rgb(255 222 176)'}`);
    t.setAttribute('aria-hidden', 'true');
    return t;
  });
  // A fine line from each label to its tower
  const lines = tags.map((_, i) => make(`position:absolute;left:0;top:0;width:1px;height:100px;transform-origin:0 0;pointer-events:none;opacity:0;background:${i ? 'rgb(190 230 255/.75)' : 'rgb(255 222 176/.75)'}`));
  for (const l of lines) l.setAttribute('aria-hidden', 'true');
  container.append(head, foot, ...lines, ...tags, card, rows, about);
  const write = (e: HTMLElement, s: string) => { if (e.textContent !== s) e.textContent = s; };

  return {
    /** The figures first, and the buttons once the opening is over */
    show(buttons: boolean) {
      if (small) card.style.bottom = buttons ? '10.8rem' : '5rem';
      foot.style.opacity = card.style.opacity = '1';
      if (buttons) { rows.style.opacity = '1'; rows.style.visibility = 'visible'; }
    },
    read(first: string, second: string, third: string) { write(main, first); write(side, second); write(last, third); },
    set(step: number, spoilt: boolean) {
      if (input.value !== `${step}`) input.value = `${step}`;
      const said = step === MARKS.length - 1 ? 'all' : MARKS[step].toLocaleString('en-GB');
      write(words, `Brackets in: ${said}`);
      input.setAttribute('aria-valuetext', said);
      write(spoil, spoilt ? 'Mend it' : 'Spoil it');
      spoil.style.borderColor = spoilt ? 'rgb(255 190 110/.95)' : 'rgb(255 255 255/.25)';
      spoil.setAttribute('aria-label', spoilt ? 'Bring the old equation back' : 'Change one number in the equation');
    },
    /** Put words on a label, and say half its width. The first belongs to the city above, the second to the city below. */
    width(i: number, said: string) { write(tags[i], said); return tags[i].offsetWidth / 2; },
    /** Point at (px, py) with the label's nearer edge at (x, y). The line may begin further on. */
    tag(i: number, px: number, py: number, x: number, y: number, seen: number, from = y) {
      const [t, l] = [tags[i], lines[i]];
      t.style.opacity = l.style.opacity = seen.toFixed(2);
      if (seen < 0.01) return;
      t.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,${i ? '0' : '-100%'})`;
      const long = i ? from - py : py - from;
      l.style.transform = `translate(${px.toFixed(1)}px,${Math.min(from, py).toFixed(1)}px) scaleY(${(Math.max(0, long) / 100).toFixed(4)})`;
    },
    dispose() {
      document.removeEventListener('keydown', escape, true);
      for (const e of [head, foot, ...lines, ...tags, card, rows, about]) e.remove();
    },
  };
}
