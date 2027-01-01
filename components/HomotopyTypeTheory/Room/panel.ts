import { ABOUT } from './words';

interface Doings { turn(by: number): void; all(): void; hold(): void; above(): void }
export interface PanelState { out: boolean; held: boolean; above: boolean; least: boolean; most: boolean }
const INK = '10 11 17';
const PALE = '255 246 232';
const GOLD = '240 184 104';

/** The words, figures and controls that lie over the picture */
export function createPanel(container: HTMLElement, tall: boolean, on: Doings) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };
  const text = `font-family:Georgia,serif;font-variant-numeric:lining-nums tabular-nums;color:rgb(${PALE}/.95);text-shadow:0 0 3px rgb(${INK}),0 0 10px rgb(${INK})`;
  const veil = make(`position:absolute;inset:0 0 auto 0;height:${tall ? 15 : 13}rem;pointer-events:none;background:linear-gradient(to bottom,rgb(${INK}/.72),rgb(${INK}/.58) 55%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${tall ? 21 : 11}rem;pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.92),rgb(${INK}/.66) ${tall ? 62 : 45}%,transparent);opacity:${tall ? 0.55 : 0};transition:opacity 1.4s`);
  for (const e of [veil, foot]) e.setAttribute('aria-hidden', 'true');

  const record = make(`position:absolute;pointer-events:none;${tall ? 'left:1rem;right:1rem;bottom:4.9rem;text-align:center' : 'left:4.75rem;bottom:1.2rem;max-width:min(25rem,31vw)'};${text};opacity:0;transition:opacity .8s;line-height:1.4`);
  const main = make(`font-size:${tall ? 1.1 : 1.25}rem`), side = make(`font-style:italic;font-size:${tall ? 0.9 : 0.98}rem;color:rgb(${PALE}/.84)`);
  record.append(main, side);

  const button = (words: string, press: () => void) => {
    const b = make<HTMLButtonElement>(`min-height:2.5rem;min-width:2.5rem;padding:0 ${tall ? 0.72 : 0.92}rem;border-radius:9rem;border:1px solid rgb(${PALE}/.24);background:rgb(${INK}/.68);color:inherit;font:inherit;white-space:nowrap;cursor:pointer;touch-action:manipulation;transition:border-color .3s,opacity .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    return b;
  };
  const rows = make(`position:absolute;display:flex;flex-direction:column;gap:.45rem;${tall ? 'left:.3rem;right:.3rem;bottom:4.1rem;align-items:center' : 'right:1.4rem;bottom:1rem;align-items:flex-end'};${text};font-style:italic;font-size:${tall ? 0.92 : 1}rem;opacity:0;visibility:hidden;transition:opacity 1.2s`);
  const row = (name: string, all: HTMLElement[]) => {
    const g = make(`display:flex;align-items:center;justify-content:center;gap:${tall ? 0.3 : 0.4}rem`);
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    g.append(...all);
    rows.append(g);
  };
  const less = button('−', () => on.turn(-1)), more = button('+', () => on.turn(1));
  less.setAttribute('aria-label', 'One turn less for the golden rope');
  more.setAttribute('aria-label', 'One turn more for the golden rope');
  const label = make('', 'span');
  label.textContent = 'Golden turns';
  label.setAttribute('aria-hidden', 'true');
  const all = button('Pull', on.all), hold = button('Hold both ends', on.hold), above = button('From above', on.above);
  const ask = button('About', () => (card.hidden ? open() : close()));
  ask.setAttribute('aria-expanded', 'false');
  row('Ropes', tall ? [all, hold] : [label, less, more, all]);
  if (tall) row('The golden rope', [label, less, more]);
  row('More', tall ? [above, ask] : [hold, above, ask]);
  guard(rows);

  const card = make(`position:absolute;z-index:3;${tall ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.2rem' : 'right:1.4rem;bottom:7.4rem;width:29rem;max-height:calc(100% - 9rem)'};overflow:auto;padding:1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(${PALE}/.16);font:.97rem/1.46 Georgia,serif;font-variant-numeric:lining-nums;color:rgb(${PALE}/.92);touch-action:pan-y;cursor:auto`);
  card.hidden = true;
  card.tabIndex = -1;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'About this picture');
  for (const [name, words] of ABOUT) {
    const h = make(`font-style:italic;color:rgb(${GOLD});margin-top:.55rem`, 'h2'), p = make('margin:0', 'p');
    h.textContent = name;
    p.textContent = words;
    card.append(h, p);
  }
  const shut = button('Close', () => close());
  shut.style.marginTop = '.9rem';
  card.append(shut);
  guard(card);
  const escape = (e: KeyboardEvent) => { if (e.key === 'Escape' && !card.hidden) { e.stopPropagation(); close(); } };
  // Caught on the way down, since the card keeps its own key presses to itself
  document.addEventListener('keydown', escape, true);
  const open = () => { card.hidden = false; card.scrollTop = 0; ask.setAttribute('aria-expanded', 'true'); card.focus({ preventScroll: true }); };
  const close = () => { card.hidden = true; ask.setAttribute('aria-expanded', 'false'); ask.focus({ preventScroll: true }); };
  container.append(veil, foot, record, rows, card);

  const put = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  const mark = (b: HTMLElement, chosen: boolean) => { b.style.borderColor = chosen ? `rgb(${GOLD}/.95)` : `rgb(${PALE}/.24)`; b.setAttribute('aria-pressed', String(chosen)); };
  return {
    controls() { rows.style.opacity = '1'; rows.style.visibility = 'visible'; foot.style.opacity = '1'; if (tall) record.style.bottom = '15.1rem'; },
    set({ out, held, above: up, least, most }: PanelState) {
      put(all, out ? 'Pull them home' : 'Throw them all');
      mark(hold, held);
      mark(above, up);
      less.style.opacity = least ? '.45' : '1';
      more.style.opacity = most ? '.45' : '1';
    },
    read([first, second]: [string, string], seen: boolean) {
      record.style.opacity = seen ? '1' : '0';
      put(main, first);
      put(side, second);
    },
    dispose() {
      document.removeEventListener('keydown', escape, true);
      for (const e of [veil, foot, record, rows, card]) e.remove();
    },
  };
}
