import type { World } from '@/lib/algebraic-topology/winds';
import { ABOUT } from './words';

interface Controls {
  world(to: World): void;
  wilder(by: 1 | -1): void;
  single(): void;
  threads(): void;
  hand(): void;
}
export interface PanelState { world: World; level: number; most: number; single: boolean; threads: boolean; combs: boolean }
const WORLDS: [World, string][] = [['ball', 'Ball'], ['ring', 'Ring'], ['two', 'Two holes']];
const INK = '3 5 11';

/** The words, figures and controls that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  // The buttons would reach the link in the middle, so there they stand above it
  const narrow = container.clientWidth < 1240;
  const text = `font-family:Georgia,serif;color:rgb(240 246 255/.94);text-shadow:0 0 3px rgb(${INK}),0 0 10px rgb(${INK});font-variant-numeric:lining-nums tabular-nums`;
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:${small
    ? `linear-gradient(to top,rgb(${INK}/.97) 11rem,rgb(${INK}/.86) 15.5rem,rgb(${INK}/.35) 19rem,transparent 22rem)`
    : `linear-gradient(to top,rgb(${INK}/.94) 2rem,rgb(${INK}/.78) ${narrow ? 9 : 6.5}rem,rgb(${INK}/.28) ${narrow ? 12 : 9.5}rem,transparent ${narrow ? 15 : 12.5}rem)`};opacity:0;transition:opacity 1.6s`);
  shade.setAttribute('aria-hidden', 'true');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };

  const record = make(`position:absolute;${small ? 'left:.6rem;right:.6rem;bottom:13.5rem;text-align:center' : 'left:4.75rem;bottom:1.3rem;max-width:min(30rem,38vw)'};${text};pointer-events:none;opacity:0;transition:opacity .8s;line-height:1.35`);
  const main = make(`font-size:${small ? 1.3 : 1.6}rem`);
  const side = make(`font-style:italic;font-size:${small ? 0.88 : 0.98}rem;color:rgb(240 246 255/.76)`);
  record.append(main, side);

  const rows = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.4rem;right:.4rem;bottom:4rem;align-items:center;gap:.4rem' : `right:1.5rem;bottom:${narrow ? 4.2 : 1.1}rem;align-items:flex-end;gap:.5rem`};${text};font-style:italic;font-size:${small ? '.9rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  const button = (words: string, press: () => void) => {
    const b = make<HTMLButtonElement>(`min-height:2.6rem;padding:0 ${small ? 0.75 : 0.95}rem;border-radius:9rem;border:1px solid rgb(240 246 255/.22);background:rgb(${INK}/.62);color:inherit;font:inherit;cursor:pointer;white-space:nowrap;transition:border-color .3s,opacity .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const line = (name: string, ...all: HTMLElement[]) => {
    const l = make(`display:flex;align-items:center;gap:${small ? 0.35 : 0.45}rem`);
    l.setAttribute('role', 'group');
    l.setAttribute('aria-label', name);
    l.append(...all);
    return l;
  };
  const worlds = WORLDS.map(([id, words]) => ({ id, b: button(words, () => on.world(id)) }));
  const calmer = button('Calmer', () => on.wilder(-1));
  const wilder = button('Wilder', () => on.wilder(1));
  const single = button('One spot', on.single);
  const threads = button(small ? 'Winds' : 'Show the winds', on.threads);
  const hand = button('Drag combs', on.hand);
  const ask = button('About', () => (card.hidden ? open() : close()));
  ask.setAttribute('aria-expanded', 'false');
  const shapes = line('World', ...worlds.map(({ b }) => b));
  const sky = line('Weather', calmer, wilder, single);
  const more = line('View', threads, hand, ask);
  if (small) rows.append(shapes, sky, more);
  else {
    const first = make('display:flex;gap:1.1rem');
    first.append(shapes, sky);
    rows.append(first, more);
  }

  const card = make(`position:absolute;z-index:3;${small ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.4rem' : `right:1.5rem;bottom:${narrow ? 10.9 : 7.8}rem;width:28rem;max-height:calc(100% - ${narrow ? 12 : 9}rem)`};overflow:auto;padding:1.1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.96);border:1px solid rgb(240 246 255/.16);font:.97rem/1.45 Georgia,serif;color:rgb(240 246 255/.9);touch-action:pan-y;cursor:auto;font-variant-numeric:lining-nums`);
  card.hidden = true;
  card.tabIndex = -1;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'About this picture');
  for (const [title, words] of ABOUT) {
    const h = make('font-style:italic;color:rgb(255 200 110);margin-top:.55rem', 'h2');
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

  /** A sum beside each world */
  const sums = Object.fromEntries(WORLDS.map(([id]) => {
    const e = make(`position:absolute;left:0;top:0;pointer-events:none;${text};font-style:italic;font-size:${small ? 1.15 : 1.5}rem;white-space:nowrap;opacity:0`, 'span');
    e.setAttribute('aria-hidden', 'true');
    return [id, e];
  })) as unknown as Record<World, HTMLElement>;
  container.append(shade, ...Object.values(sums), record, rows, card);

  const write = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  const mark = (b: HTMLButtonElement, chosen: boolean) => {
    b.style.borderColor = chosen ? 'rgb(255 190 90/.95)' : 'rgb(240 246 255/.22)';
    b.setAttribute('aria-pressed', String(chosen));
  };
  const enable = (b: HTMLButtonElement, can: boolean) => { b.disabled = !can; b.style.opacity = can ? '1' : '.4'; };
  return {
    show() { rows.style.opacity = '1'; rows.style.visibility = 'visible'; },
    set(s: PanelState) {
      for (const { id, b } of worlds) mark(b, id === s.world);
      mark(single, s.single);
      single.style.display = s.world === 'ball' ? '' : 'none';
      mark(threads, s.threads);
      write(hand, s.combs ? 'Drag combs' : 'Drag turns');
      hand.setAttribute('aria-label', s.combs ? 'Dragging combs the wind. Press to turn the world instead.' : 'Dragging turns the world. Press to comb the wind instead.');
      enable(calmer, s.single || s.level > 0);
      enable(wilder, s.single || s.level < s.most);
    },
    read([first, second]: [string, string], seen: boolean) {
      shade.style.opacity = seen ? '1' : '0';
      record.style.opacity = seen ? '1' : '0';
      write(main, first);
      write(side, second);
    },
    sum(world: World, words: string, x: number, y: number, seen: number) {
      const e = sums[world];
      e.style.opacity = seen.toFixed(2);
      if (seen < 0.01) return;
      write(e, words);
      e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    },
    dispose() {
      document.removeEventListener('keydown', escape);
      for (const e of [shade, ...Object.values(sums), record, rows, card]) e.remove();
    },
  };
}
