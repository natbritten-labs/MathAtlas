import { smooth } from '@/components/shared/room/stage';
import type { Power } from '@/lib/fermat/blocks';
import { ABOUT } from './words';

interface Controls {
  size(which: 'a' | 'b', to: number): void;
  power(to: Power): void;
  miss(): void;
  apart(): void;
  search(): void;
}
export interface PanelState { a: number; b: number; p: Power; apart: boolean; next: number; busy: boolean }
/** The largest size that the sliders offer. Near misses go further. */
const SLIDER = 30;
const INK = '11 9 12';
const ACCENT = '232 196 138';

/** The words, figures and controls that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = `font-family:Georgia,serif;color:rgb(255 249 241/.94);text-shadow:0 0 3px rgb(${INK}),0 0 10px rgb(${INK});font-variant-numeric:lining-nums tabular-nums`;
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? '17rem' : '10rem'};pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.94),rgb(${INK}/.74) 46%,rgb(${INK}/.26) 78%,transparent);opacity:0`);
  foot.setAttribute('aria-hidden', 'true');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };

  const record = make(`position:absolute;${small ? 'left:1rem;right:1rem;bottom:13rem;text-align:center' : 'left:4.75rem;bottom:1.25rem;max-width:min(33rem,38vw)'};${text};pointer-events:none;opacity:0;transition:opacity .8s;line-height:1.42`);
  const main = make(`font-size:${small ? 1.15 : 1.35}rem`);
  const side = make(`font-style:italic;font-size:${small ? 0.84 : 0.95}rem;color:rgb(255 249 241/.80)`);
  record.append(main, side);

  const rows = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.5rem;right:.5rem;bottom:4.1rem;align-items:center;gap:.3rem' : 'right:1.5rem;bottom:1.1rem;align-items:flex-end;gap:.5rem'};${text};font-style:italic;font-size:${small ? '.9rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  const button = (words: string, press: () => void) => {
    const b = make<HTMLButtonElement>(`min-height:2.5rem;padding:0 ${small ? 0.75 : 0.95}rem;border-radius:9rem;border:1px solid rgb(255 249 241/.24);background:rgb(${INK}/.66);color:inherit;font:inherit;cursor:pointer;white-space:nowrap;transition:border-color .3s,opacity .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const group = (name: string, all: HTMLElement[]) => {
    const g = make('display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:.4rem');
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    g.append(...all);
    return g;
  };
  const slider = (which: 'a' | 'b', label: string, colour: string) => {
    const box = make<HTMLLabelElement>(`display:flex;align-items:center;gap:.5rem;height:${small ? 2.2 : 2.5}rem`, 'label');
    const words = make(`white-space:nowrap;min-width:${small ? 2 : 2.1}rem;text-align:right`, 'span');
    const input = make<HTMLInputElement>(`width:${small ? 7.4 : 8.5}rem;height:2.4rem;margin:0;accent-color:rgb(${colour});cursor:pointer;touch-action:pan-y`, 'input');
    input.type = 'range';
    [input.min, input.max, input.step] = ['1', `${SLIDER}`, '1'];
    input.setAttribute('aria-label', label);
    input.addEventListener('input', () => on.size(which, +input.value));
    guard(input);
    box.append(words, input);
    return { box, set(to: number) {
      const shown = `${Math.min(to, SLIDER)}`;
      if (input.value !== shown) input.value = shown;
      if (words.textContent !== `${to}`) { words.textContent = `${to}`; input.setAttribute('aria-valuetext', `${to}`); }
    } };
  };

  const first = slider('a', 'Size of the first, honey', '238 168 62');
  const second = slider('b', 'Size of the second, blue', '92 130 244');
  const squares = button('Squares', () => on.power(2));
  const cubes = button('Cubes', () => on.power(3));
  const miss = button('', on.miss);
  const apart = button('', on.apart);
  const search = button('', on.search);
  const ask = button('About', () => (card.hidden ? open() : close()));
  ask.setAttribute('aria-expanded', 'false');
  const sizes = group('Sizes', [first.box, second.box]);
  sizes.style.gap = small ? '.6rem' : '1.1rem';
  if (small) rows.append(sizes, group('Blocks', [squares, cubes, miss, apart, search, ask]));
  else {
    sizes.append(group('Shape', [squares, cubes]));
    rows.append(sizes, group('Blocks', [miss, apart, search, ask]));
  }

  const card = make(`position:absolute;z-index:3;${small ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.4rem' : 'right:1.5rem;bottom:7.6rem;width:28rem;max-height:calc(100% - 9.2rem)'};overflow:auto;padding:1.1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(255 249 241/.16);font:${small ? '.95rem' : '.97rem'}/1.45 Georgia,serif;color:rgb(255 249 241/.9);touch-action:pan-y;cursor:auto;font-variant-numeric:lining-nums`);
  card.hidden = true;
  card.tabIndex = -1;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'About this picture');
  for (const [name, words] of ABOUT) {
    const h = make(`font-style:italic;color:rgb(${ACCENT});margin-top:.55rem`, 'h2');
    const p = make('margin:0', 'p');
    h.textContent = name;
    p.textContent = words;
    card.append(h, p);
  }
  const shut = button('Close', () => close());
  shut.style.marginTop = '.9rem';
  card.append(shut);
  guard(card);
  const escape = (e: KeyboardEvent) => { if (e.key === 'Escape' && !card.hidden) close(); };
  // Caught on the way down, since the card keeps its own key presses to itself
  document.addEventListener('keydown', escape, true);
  const open = () => { card.hidden = false; card.scrollTop = 0; ask.setAttribute('aria-expanded', 'true'); card.focus({ preventScroll: true }); };
  const close = () => { card.hidden = true; ask.setAttribute('aria-expanded', 'false'); ask.focus({ preventScroll: true }); };
  container.append(foot, record, rows, card);

  const mark = (b: HTMLButtonElement, chosen: boolean) => {
    b.style.borderColor = chosen ? `rgb(${ACCENT}/.95)` : 'rgb(255 249 241/.24)';
    b.setAttribute('aria-pressed', String(chosen));
  };
  const name = (b: HTMLButtonElement, words: string) => { if (b.textContent !== words) b.textContent = words; };
  return {
    show() { rows.style.opacity = '1'; rows.style.visibility = 'visible'; },
    dim(low: number) { foot.style.opacity = smooth(low).toFixed(2); },
    set(s: PanelState) {
      first.set(s.a);
      second.set(s.b);
      mark(squares, s.p === 2);
      mark(cubes, s.p === 3);
      name(miss, s.p === 2 ? 'Exact fit' : 'Nearest miss');
      name(apart, s.apart ? 'Put together' : 'Take apart');
      name(search, `Search to ${s.next.toLocaleString('en')}`);
      for (const b of [miss, apart, search]) { b.disabled = s.busy; b.style.opacity = s.busy ? '.45' : '1'; }
      if (small) record.style.bottom = `${4.1 * 16 + rows.offsetHeight + 4}px`;
    },
    read([words, more]: [string, string], seen: boolean) {
      record.style.opacity = seen ? '1' : '0';
      for (const [e, line] of [[main, words], [side, more]] as const) if (e.textContent !== line) e.textContent = line;
    },
    dispose() {
      document.removeEventListener('keydown', escape, true);
      for (const e of [foot, record, rows, card]) e.remove();
    },
  };
}
