import { ABOUT } from './words';
import type { Start } from './starts';

const INK = '14 10 8', PALE = '255 247 236', ACCENT = '240 178 120';
interface Doings { start(kind: Start): void; many(): void; show(): void; lift(): void; frame(to: number): void; weight(to: number): void }
export interface Range { least: number; most: number; now: number }

/** The energy and the controls over the picture */
export function createPanel(container: HTMLElement, tall: boolean, frame: Range, weight: Range, on: Doings) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };
  const text = `font-family:Georgia,serif;font-variant-numeric:lining-nums tabular-nums;color:rgb(${PALE}/.96);text-shadow:0 0 3px rgb(${INK}),0 0 11px rgb(${INK})`;
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(50rem,160vw) ${tall ? 14 : 11.5}rem at 50% max(6rem,calc(7.5svh + 2.3rem)),rgb(${INK}/.80),rgb(${INK}/.55) 55%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${tall ? 18 : 10}rem;pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.95),rgb(${INK}/${tall ? '.82) 68%' : '.66) 52%'},transparent);opacity:.3;transition:opacity 1.5s`);
  for (const e of [veil, foot]) e.setAttribute('aria-hidden', 'true');

  const record = make(`position:absolute;pointer-events:none;${tall ? 'left:.8rem;right:.8rem;bottom:13.4rem;text-align:center' : 'left:4.75rem;bottom:1.3rem;max-width:30vw'};${text};opacity:0;transition:opacity 1s;line-height:1.36`);
  const main = make(`font-size:${tall ? 1.1 : 1.25}rem`), side = make(`font-style:italic;font-size:${tall ? .92 : 1}rem;color:rgb(${PALE}/.82)`);
  record.append(main, side);

  const rows = make(`position:absolute;display:flex;flex-direction:column;gap:${tall ? .3 : .4}rem;${tall ? 'left:.3rem;right:.3rem;bottom:4rem;align-items:center' : 'right:1.4rem;bottom:1rem;align-items:flex-end'};${text};font-style:italic;font-size:${tall ? .95 : 1}rem;opacity:0;visibility:hidden;transition:opacity 1.2s`);
  const button = (words: string, press: () => void) => {
    const b = make<HTMLButtonElement>(`min-height:2.75rem;padding:0 ${tall ? .75 : .95}rem;border-radius:9rem;border:1px solid rgb(${PALE}/.24);background:rgb(${INK}/.72);color:inherit;font:inherit;white-space:nowrap;cursor:pointer;touch-action:manipulation;transition:border-color .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    return b;
  };
  const group = (name: string, all: HTMLElement[], apart = .4) => {
    const g = make(`display:flex;align-items:center;justify-content:center;gap:${apart}rem`);
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    g.append(...all);
    rows.append(g);
  };
  const slider = (name: string, label: string, { least, most, now }: Range, go: (to: number) => void) => {
    const whole = make<HTMLLabelElement>('display:flex;align-items:center;gap:.55rem', 'label'), words = make('', 'span');
    words.textContent = name;
    const input = make<HTMLInputElement>(`width:${tall ? 6.4 : 7.5}rem;height:2.75rem;margin:0;accent-color:rgb(${ACCENT});cursor:pointer;touch-action:pan-y`, 'input');
    input.type = 'range';
    [input.min, input.max, input.step, input.value] = [least, most, (most - least) / 50, now].map(String);
    input.setAttribute('aria-label', label);
    input.addEventListener('input', () => go(+input.value));
    whole.append(words, input);
    return whole;
  };
  const show = button('Show what touches', on.show), lift = button('Lift the veil', on.lift), ask = button('About', () => (card.hidden ? open() : close()));
  show.setAttribute('aria-pressed', 'false');
  lift.setAttribute('aria-pressed', 'false');
  ask.setAttribute('aria-expanded', 'false');
  const starts = [button('Crumple', () => on.start('crumple')), button('Wave', () => on.start('wave')), button('Dome', () => on.start('dome')), button('Many at once', on.many)];
  const sliders = [slider('Frame', 'Height of the frame', frame, on.frame), slider('Weight', 'Weight of the silk', weight, on.weight)];
  if (tall) {
    group('The silk', sliders, 1);
    group('Start from', starts, .3);
    group('Look', [show, lift, ask], .3);
  } else {
    group('The silk', [...sliders], 1.2);
    group('Start from', starts);
    group('Look', [show, lift, ask]);
  }
  guard(rows);

  const card = make(`position:absolute;z-index:3;${tall ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.2rem' : 'right:1.4rem;bottom:10.9rem;width:29rem;max-height:calc(100% - 23rem)'};overflow:auto;padding:1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(${PALE}/.16);font:.97rem/1.46 Georgia,serif;font-variant-numeric:lining-nums;color:rgb(${PALE}/.92);touch-action:pan-y;cursor:auto`);
  card.hidden = true;
  card.tabIndex = -1;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'About this picture');
  for (const [name, words] of ABOUT) {
    const h = make(`font-style:italic;color:rgb(${ACCENT});margin-top:.55rem`, 'h2'), p = make('margin:0', 'p');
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

  container.append(veil, foot, record, rows, card);
  const put = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  return {
    record(first: string, second: string) { put(main, first); put(side, second); record.style.opacity = first ? '1' : '0'; },
    controls() { rows.style.opacity = '1'; rows.style.visibility = 'visible'; foot.style.opacity = '1'; },
    mark(shown: boolean, lifted: boolean) {
      for (const [b, chosen] of [[show, shown], [lift, lifted]] as const) { b.setAttribute('aria-pressed', String(chosen)); b.style.borderColor = chosen ? `rgb(${ACCENT}/.9)` : `rgb(${PALE}/.24)`; }
    },
    dispose() {
      document.removeEventListener('keydown', escape, true);
      for (const e of [veil, foot, record, rows, card]) e.remove();
    },
  };
}
