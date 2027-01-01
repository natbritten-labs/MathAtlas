import { smooth } from '@/components/shared/room/stage';
import type { SheetBase } from '@/lib/number-systems/leaf';
import { ABOUT, BASES } from './words';

interface Controls {
  base(to: SheetBase): void;
  digits(to: number): void;
  step(by: 1 | -1): void;
  run(): void;
  copy(): void;
  around(): void;
}
export interface PanelState { base: SheetBase; digits: number; most: number; running: boolean; around: boolean }
/** How many of the leaves can carry their digits, and how many arrows their names */
export const INKED = 32;
export const NAMED = 4;
const INK = '9 6 6';

/** The words, figures and controls that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  // The buttons would reach the link in the middle, so there they stand above it
  const narrow = container.clientWidth < 1180;
  const text = `font-family:Georgia,serif;color:rgb(255 246 230/.94);text-shadow:0 0 3px rgb(${INK}),0 0 10px rgb(${INK});font-variant-numeric:lining-nums tabular-nums`;
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 19 : narrow ? 13 : 10}rem;pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.94),rgb(${INK}/.72) 52%,rgb(${INK}/.22) 82%,transparent);opacity:0;transition:opacity 1.2s`);
  foot.setAttribute('aria-hidden', 'true');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };

  const record = make(`position:absolute;${small ? 'left:.6rem;right:.6rem;bottom:12.5rem;text-align:center' : 'left:4.75rem;bottom:1.3rem;max-width:min(30rem,38vw)'};${text};pointer-events:none;opacity:0;transition:opacity .8s;line-height:1.4`);
  const main = make(`font-size:${small ? 1.1 : 1.35}rem;letter-spacing:.02em`);
  const side = make(`font-style:italic;font-size:${small ? 0.86 : 0.97}rem;color:rgb(255 246 230/.78)`);
  record.append(main, side);

  const rows = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.4rem;right:.4rem;bottom:4rem;align-items:center;gap:.35rem' : `right:1.5rem;bottom:${narrow ? 4.2 : 1.1}rem;align-items:flex-end;gap:.5rem`};${text};font-style:italic;font-size:${small ? '.88rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  const button = (words: string, press: () => void, css = '') => {
    const b = make<HTMLButtonElement>(`min-height:2.5rem;min-width:2.5rem;padding:0 ${small ? 0.62 : 0.95}rem;border-radius:9rem;border:1px solid rgb(255 246 230/.22);background:rgb(${INK}/.62);color:inherit;font:inherit;cursor:pointer;white-space:nowrap;transition:border-color .3s;${css}`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const group = (name: string, all: HTMLElement[], title = '') => {
    const g = make(`display:flex;align-items:center;gap:${small ? 0.28 : 0.4}rem`);
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    if (title) { const t = make('margin-right:.2rem', 'span'); t.textContent = title; g.append(t); }
    g.append(...all);
    return g;
  };
  const line = (...all: HTMLElement[]) => { const l = make(`display:flex;align-items:center;gap:${small ? 0.55 : 1.1}rem`); l.append(...all); return l; };

  const box = make<HTMLLabelElement>('display:flex;align-items:center;gap:.6rem;height:2.5rem', 'label');
  const name = make('white-space:nowrap;min-width:4.6rem;text-align:right', 'span');
  const slider = make<HTMLInputElement>(`width:${small ? 6.6 : 9}rem;height:2.4rem;margin:0;accent-color:rgb(226 170 76);cursor:pointer;touch-action:pan-y`, 'input');
  slider.type = 'range';
  [slider.min, slider.step] = ['1', '1'];
  slider.setAttribute('aria-label', 'How many digits');
  slider.addEventListener('input', () => on.digits(+slider.value));
  guard(slider);
  box.append(name, slider);

  const bases = BASES.map(({ id, name: words }) => ({ id, b: button(words, () => on.base(id)) }));
  for (const { b } of bases) b.setAttribute('aria-label', `Base ${b.textContent}`);
  const less = button('−', () => on.step(-1), 'padding:0');
  less.setAttribute('aria-label', 'One leaf fewer');
  const more = button('+', () => on.step(1), 'padding:0');
  more.setAttribute('aria-label', 'One leaf more');
  const run = button('Count', on.run, `min-width:${small ? 3.9 : 4.6}rem`);
  const copy = button('Copy', on.copy);
  const around = button('Neighbours', on.around);
  const ask = button('About', () => (card.hidden ? open() : close()));
  ask.setAttribute('aria-expanded', 'false');
  rows.append(
    line(group('Base', bases.map(({ b }) => b), 'Base'), ...(small ? [] : [box])),
    ...(small ? [line(box, group('Leaf by leaf', [less, more]))] : []),
    line(...(small ? [] : [group('Leaf by leaf', [less, more])]), group('Build', [run, copy, around, ask])),
  );

  const card = make(`position:absolute;z-index:3;${small ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.4rem' : `right:1.5rem;bottom:${narrow ? 10.7 : 7.6}rem;width:28rem;max-height:calc(100% - ${narrow ? 12 : 9}rem)`};overflow:auto;padding:1.1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(255 246 230/.16);font:${small ? '.95rem' : '.97rem'}/1.45 Georgia,serif;color:rgb(255 246 230/.9);touch-action:pan-y;cursor:auto;font-variant-numeric:lining-nums`);
  card.hidden = true;
  card.tabIndex = -1;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'About this picture');
  for (const [title, words] of ABOUT) {
    const h = make('font-style:italic;color:rgb(232 184 98);margin-top:.55rem', 'h2');
    const p = make('margin:0', 'p');
    h.textContent = title;
    p.textContent = words;
    card.append(h, p);
  }
  const shut = button('Close', () => close());
  shut.style.marginTop = '.9rem';
  card.append(shut);
  guard(card);
  const escape = (e: KeyboardEvent) => { if (e.key === 'Escape' && !card.hidden) close(); };
  document.addEventListener('keydown', escape);
  const open = () => { card.hidden = false; card.scrollTop = 0; ask.setAttribute('aria-expanded', 'true'); card.focus({ preventScroll: true }); };
  const close = () => { card.hidden = true; ask.setAttribute('aria-expanded', 'false'); ask.focus({ preventScroll: true }); };

  const label = (css: string) => {
    const t = make(`position:absolute;left:0;top:0;pointer-events:none;font-family:Georgia,serif;white-space:nowrap;opacity:0;${css}`, 'span');
    t.setAttribute('aria-hidden', 'true');
    return t;
  };
  // Digits written in ink on the gold, and the worth of each arrow beside its point
  const inked = Array.from({ length: INKED }, () => label('color:rgb(32 12 4);font-variant-numeric:lining-nums;text-shadow:0 1px 0 rgb(255 232 180/.35)'));
  const named = Array.from({ length: NAMED }, () => label(`${text};font-style:italic;font-size:${small ? 1 : 1.25}rem;padding:.05em .45em .12em;border-radius:1em;background:rgb(${INK}/.72)`));
  const put = (t: HTMLElement, words: string, x: number, y: number, seen: number) => {
    t.style.opacity = seen.toFixed(2);
    if (seen < 0.01) return;
    if (t.textContent !== words) t.textContent = words;
    t.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
  };
  container.append(...inked, ...named, foot, record, rows, card);

  const mark = (b: HTMLButtonElement, chosen: boolean) => {
    b.style.borderColor = chosen ? 'rgb(232 184 98/.95)' : 'rgb(255 246 230/.22)';
    b.setAttribute('aria-pressed', String(chosen));
  };
  return {
    show() { rows.style.opacity = '1'; rows.style.visibility = 'visible'; },
    dim(t: number) { foot.style.opacity = smooth(t).toFixed(2); },
    set(s: PanelState) {
      for (const { id, b } of bases) mark(b, id === s.base);
      mark(around, s.around);
      mark(run, s.running);
      const words = s.running ? 'Stop' : 'Count';
      if (run.textContent !== words) run.textContent = words;
      slider.max = `${s.most}`;
      if (+slider.value !== s.digits) slider.value = `${s.digits}`;
      const digits = `${s.digits} ${s.digits === 1 ? 'digit' : 'digits'}`;
      if (name.textContent !== digits) { name.textContent = digits; slider.setAttribute('aria-valuetext', digits); }
      if (small) record.style.bottom = `${4 * 16 + rows.offsetHeight + 5}px`;
    },
    read(first: string, second: string, seen: boolean) {
      record.style.opacity = seen ? '1' : '0';
      for (const [e, words] of [[main, first], [side, second]] as const) if (e.textContent !== words) e.textContent = words;
    },
    ink(i: number, words: string, x: number, y: number, size: number, seen: number) {
      if (seen >= 0.01) inked[i].style.fontSize = `${size.toFixed(1)}px`;
      put(inked[i], words, x, y, seen);
    },
    name(i: number, words: string, x: number, y: number, seen: number) { put(named[i], words, x, y, seen); },
    dispose() {
      document.removeEventListener('keydown', escape);
      for (const e of [...inked, ...named, foot, record, rows, card]) e.remove();
    },
  };
}
