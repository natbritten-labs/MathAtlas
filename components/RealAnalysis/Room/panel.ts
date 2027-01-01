import type { Shape } from '@/lib/real-analysis/dunes';
import { smooth } from '@/components/shared/room/stage';
import { ABOUT } from './words';

export type Place = 'both' | 'smooth' | 'rough';
interface Controls {
  place(to: Place): void;
  shape(to: Shape): void;
  depth(to: number): void;
  ruler(to: number): void;
  height(a: number): void;
  waves(n: number): void;
}
/** One step past the last number on the slider stands for all of them */
export const ALL_WAVES = 13;
const INK = '12 11 30';

/** The words, figures and controls that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, deepest: number, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = `font-family:Georgia,serif;color:rgb(255 255 255/.94);text-shadow:0 0 3px rgb(${INK}),0 0 10px rgb(${INK});font-variant-numeric:lining-nums tabular-nums`;
  const head = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(46rem,140vw) ${small ? 13 : 10.5}rem at 50% max(6.6rem,calc(7.5svh + 2.7rem)),rgb(${INK}/.46),rgb(${INK}/.32) 52%,rgb(${INK}/.10) 82%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 24 : 12}rem;pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.93),rgb(${INK}/.74) 50%,rgb(${INK}/.30) 78%,transparent);opacity:0;transition:opacity 1s`);
  for (const e of [head, foot]) e.setAttribute('aria-hidden', 'true');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };

  const record = make(`position:absolute;${small ? 'left:1rem;right:1rem;bottom:5rem;text-align:center' : 'left:4.75rem;bottom:1.3rem'};${text};pointer-events:none;opacity:0;transition:opacity .8s;line-height:1.42`);
  const main = make(`font-size:${small ? 1.08 : 1.24}rem`);
  const side = make(`font-style:italic;font-size:${small ? 0.9 : 1}rem;color:rgb(255 255 255/.86)`);
  const last = make(`font-style:italic;font-size:${small ? 0.84 : 0.92}rem;color:rgb(255 255 255/.74)`);
  record.append(main, side, last);

  const rows = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.8rem;right:.8rem;bottom:4.1rem;align-items:center;gap:.3rem' : 'right:1.5rem;bottom:1.1rem;align-items:flex-end;gap:.45rem'};${text};font-style:italic;font-size:${small ? '.9rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  const sliders = make(small ? 'display:grid;grid-template-columns:1fr 1fr;gap:0 1.3rem;width:100%;max-width:26rem' : 'display:grid;grid-template-columns:auto auto;gap:0 1.5rem');
  const slider = (label: string, [low, high, step]: [number, number, number], change: (to: number) => void) => {
    const box = make<HTMLLabelElement>(small ? 'display:flex;flex-direction:column;min-width:0' : 'display:grid;grid-template-columns:8.6rem 8rem;align-items:center;gap:.7rem;height:2.1rem', 'label');
    const words = make(`white-space:nowrap;${small ? 'text-align:center;height:1.25rem' : 'text-align:right'}`, 'span');
    const input = make<HTMLInputElement>(`width:100%;height:${small ? 2.3 : 2.1}rem;margin:0;accent-color:rgb(255 178 92);cursor:pointer;touch-action:pan-y`, 'input');
    input.type = 'range';
    [input.min, input.max, input.step] = [`${low}`, `${high}`, `${step}`];
    input.setAttribute('aria-label', label);
    input.addEventListener('input', () => change(+input.value));
    guard(input);
    box.append(words, input);
    sliders.append(box);
    return (to: number, name: string, value: string) => {
      if (document.activeElement !== input || Math.abs(+input.value - to) > step * 1.01) input.value = `${to}`;
      if (words.textContent !== name) { words.textContent = name; input.setAttribute('aria-valuetext', value); }
    };
  };
  const setDepth = slider('How close', [0, deepest, 0.01], on.depth);
  const setHeight = slider('Height of each wave against the last', [0.2, 0.62, 0.01], on.height);
  const setRuler = slider('Length of the ruler on the screen', [0.15, 2.4, 0.01], on.ruler);
  const setWaves = slider('How many waves', [1, ALL_WAVES, 1], on.waves);

  const button = (words: string, press: () => void) => {
    const b = make<HTMLButtonElement>(`min-height:${small ? 2.5 : 2.6}rem;padding:0 ${small ? 0.74 : 0.95}rem;border-radius:9rem;border:1px solid rgb(255 255 255/.25);background:rgb(${INK}/.66);color:inherit;font:inherit;cursor:pointer;white-space:nowrap;transition:border-color .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const group = (name: string, all: HTMLElement[]) => {
    const g = make(`display:flex;align-items:center;gap:${small ? 0.3 : 0.45}rem`);
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    g.append(...all);
    return g;
  };
  const places = ([['both', 'Both'], ['smooth', 'Smooth'], ['rough', 'Rough']] as [Place, string][]).map(([of, name]) => ({ of, b: button(name, () => on.place(of)) }));
  const shapes = ([['cosine', 'Waves'], ['tent', 'Zigzags']] as [Shape, string][]).map(([of, name]) => ({ of, b: button(name, () => on.shape(of)) }));
  const ask = button('About', () => card.hidden ? open() : close());
  ask.setAttribute('aria-expanded', 'false');
  const choices = make(`display:flex;gap:${small ? '.45rem' : '1.1rem'};${small ? 'flex-wrap:wrap;justify-content:center' : ''}`);
  choices.append(group('Where to look', places.map(({ b }) => b)), group('What the rough crest is made of', [...shapes.map(({ b }) => b), ask]));
  rows.append(sliders, choices);

  const card = make(`position:absolute;z-index:3;${small ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.4rem' : 'right:1.5rem;bottom:10rem;width:25.5rem;max-height:calc(100% - 11.5rem)'};overflow:auto;padding:1.1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(255 255 255/.16);font:${small ? '.95rem' : '.98rem'}/1.45 Georgia,serif;color:rgb(255 255 255/.9);touch-action:pan-y;cursor:auto;font-variant-numeric:lining-nums`);
  card.hidden = true;
  card.tabIndex = -1;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'About this picture');
  for (const [name, words] of ABOUT) {
    const h = make('font-style:italic;color:rgb(255 206 140);margin-top:.55rem', 'h2');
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
  document.addEventListener('keydown', escape);
  const open = () => { card.hidden = false; card.scrollTop = 0; ask.setAttribute('aria-expanded', 'true'); card.focus({ preventScroll: true }); };
  const close = () => { card.hidden = true; ask.setAttribute('aria-expanded', 'false'); ask.focus({ preventScroll: true }); };

  const tag = make(`position:absolute;left:0;top:0;pointer-events:none;${text};font-size:${small ? '.95rem' : '1.08rem'};font-style:italic;white-space:nowrap;padding:.28rem .6rem;border-radius:.6rem;background:rgb(${INK}/.62);opacity:0`, 'span');
  tag.setAttribute('aria-hidden', 'true');
  container.append(head, foot, record, tag, rows, card);

  const mark = (b: HTMLButtonElement, chosen: boolean) => {
    b.style.borderColor = chosen ? 'rgb(255 190 110/.95)' : 'rgb(255 255 255/.25)';
    b.setAttribute('aria-pressed', String(chosen));
  };
  return {
    show() { rows.style.opacity = '1'; rows.style.visibility = 'visible'; if (small) record.style.bottom = '17.1rem'; },
    dim(t: number) { foot.style.opacity = smooth(t).toFixed(2); },
    set(s: { place: Place; shape: Shape; depth: number; ruler: number; a: number; waves: number }, times: string) {
      for (const { b, of } of places) mark(b, of === s.place);
      for (const { b, of } of shapes) mark(b, of === s.shape);
      setDepth(s.depth, 'Closer', `${times} times`);
      setRuler(s.ruler, 'Ruler', `${Math.round((s.ruler / 2.4) * 100)}%`);
      setHeight(s.a, `Each wave × ${s.a.toFixed(2)}`, s.a.toFixed(2));
      const many = s.waves >= ALL_WAVES ? 'all' : `${s.waves}`;
      setWaves(s.waves, `Waves: ${many}`, many);
    },
    read(first: string, second: string, third: string, seen: boolean) {
      record.style.opacity = seen ? '1' : '0';
      for (const [e, words] of [[main, first], [side, second], [last, third]] as const) if (e.textContent !== words) e.textContent = words;
    },
    tag(words: string, x: number, y: number, seen: number) {
      tag.style.opacity = seen.toFixed(2);
      if (seen < 0.01) return;
      if (tag.textContent !== words) tag.textContent = words;
      tag.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    },
    dispose() {
      document.removeEventListener('keydown', escape);
      for (const e of [head, foot, record, tag, rows, card]) e.remove();
    },
  };
}
