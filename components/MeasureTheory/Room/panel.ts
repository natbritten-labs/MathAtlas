import { smooth } from '@/components/shared/room/stage';
import { ABOUT, COLOURS, LETTERS } from './words';

export type View = 'fruits' | 'dust' | 'knife';
interface Controls {
  count(level: number): void;
  view(to: View): void;
  show(l: number): void;
  turn(l: number): void;
  depth(to: number): void;
  knife(to: number): void;
}
export interface PanelState { view: View; level: number; shown: boolean[]; turned: boolean[]; depth: number; knife: number }
const INK = '13 9 6';
const PAINT = ['226 74 92', '164 122 246', '64 196 184', '240 178 66'];

/** The words, figures and controls that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, deepest: number, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = `font-family:Georgia,serif;color:rgb(255 248 236/.94);text-shadow:0 0 3px rgb(${INK}),0 0 10px rgb(${INK});font-variant-numeric:lining-nums tabular-nums`;
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 21 : 11}rem;pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.90),rgb(${INK}/.62) 50%,rgb(${INK}/.20) 80%,transparent);opacity:0;transition:opacity 1s`);
  foot.setAttribute('aria-hidden', 'true');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };

  const record = make(`position:absolute;${small ? 'left:1rem;right:1rem;text-align:center' : 'left:4.75rem;bottom:1.3rem;max-width:min(33rem,42vw)'};${text};pointer-events:none;opacity:0;transition:opacity .8s;line-height:1.42`);
  const main = make(`font-size:${small ? 1.05 : 1.2}rem`);
  const side = make(`font-style:italic;font-size:${small ? 0.88 : 0.97}rem;color:rgb(255 248 236/.82)`);
  record.append(main, side);

  const rows = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.5rem;right:.5rem;bottom:4.1rem;align-items:center;gap:.45rem' : 'right:1.5rem;bottom:1.1rem;align-items:flex-end;gap:.55rem'};${text};font-style:italic;font-size:${small ? '.9rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  const button = (words: string, press: () => void, css = '') => {
    const b = make<HTMLButtonElement>(`min-height:${small ? 2.5 : 2.5}rem;min-width:2.5rem;padding:0 ${small ? 0.72 : 0.95}rem;border-radius:9rem;border:1px solid rgb(255 248 236/.24);background:rgb(${INK}/.62);color:inherit;font:inherit;cursor:pointer;white-space:nowrap;transition:border-color .3s,opacity .3s;${css}`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const group = (name: string, all: HTMLElement[], title = '') => {
    const g = make(`display:flex;align-items:center;gap:${small ? 0.3 : 0.4}rem`);
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    if (title) { const t = make(`margin-right:.25rem;${small ? 'width:5.2rem;text-align:right' : ''}`, 'span'); t.textContent = title; g.append(t); }
    g.append(...all);
    return g;
  };
  const slider = (label: string, [low, high, step]: [number, number, number], change: (to: number) => void) => {
    const box = make<HTMLLabelElement>('display:flex;align-items:center;gap:.7rem;height:2.5rem', 'label');
    const words = make('white-space:nowrap;min-width:6.4rem;text-align:right', 'span');
    const input = make<HTMLInputElement>('width:10rem;height:2.4rem;margin:0;accent-color:rgb(232 168 62);cursor:pointer;touch-action:pan-y', 'input');
    input.type = 'range';
    [input.min, input.max, input.step] = [`${low}`, `${high}`, `${step}`];
    input.setAttribute('aria-label', label);
    input.addEventListener('input', () => change(+input.value));
    guard(input);
    box.append(words, input);
    return { box, set(to: number, name: string) {
      if (+input.value !== to) input.value = `${to}`;
      if (words.textContent !== name) { words.textContent = name; input.setAttribute('aria-valuetext', name); }
    } };
  };
  const chip = (act: string, press: (l: number) => void) => LETTERS.map((name, l) => {
    const b = button(name, () => press(l), `padding:0 .5rem;min-width:${small ? 2.9 : 2.7}rem`);
    b.setAttribute('aria-label', `${act} ${COLOURS[l]}, ${name}`);
    return b;
  });
  const shows = chip('Show', on.show);
  const turns = chip('Turn back', on.turn);
  const depth = slider('How many turns', [0, deepest, 1], on.depth);
  const knife = slider('Where the knife cuts', [-7, 7, 1], on.knife);
  const dustRow = make(`display:flex;${small ? 'flex-direction:column;gap:.35rem' : 'gap:1.3rem'};align-items:center`);
  dustRow.append(depth.box, group('Colours that are shown', shows, 'Show'), group('Colours turned back by their own letter', turns, 'Turn back'));

  const counts = ['One', 'Two', 'Four'].map((name, i) => button(name, () => on.count(i)));
  const views = ([['dust', 'Dust'], ['knife', 'Knife']] as [View, string][]).map(([of, name]) => ({ of, b: button(name, () => on.view(of)) }));
  const ask = button('About', () => (card.hidden ? open() : close()));
  ask.setAttribute('aria-expanded', 'false');
  const choices = make(`display:flex;gap:${small ? '.5rem' : '1.1rem'}`);
  choices.append(group('How many fruits', counts), group('Look closer', [...views.map(({ b }) => b), ask]));
  rows.append(dustRow, knife.box, choices);

  const card = make(`position:absolute;z-index:3;${small ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.4rem' : 'right:1.5rem;bottom:5rem;width:27rem;max-height:calc(100% - 6.5rem)'};overflow:auto;padding:1.1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(255 248 236/.16);font:${small ? '.95rem' : '.97rem'}/1.45 Georgia,serif;color:rgb(255 248 236/.9);touch-action:pan-y;cursor:auto;font-variant-numeric:lining-nums`);
  card.hidden = true;
  card.tabIndex = -1;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'About this picture');
  for (const [name, words] of ABOUT) {
    const h = make('font-style:italic;color:rgb(240 190 100);margin-top:.55rem', 'h2');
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

  const tags = [0, 1].map(() => {
    const t = make(`position:absolute;left:0;top:0;pointer-events:none;${text};font-size:${small ? '.95rem' : '1.1rem'};font-style:italic;white-space:nowrap;opacity:0`, 'span');
    t.setAttribute('aria-hidden', 'true');
    return t;
  });
  container.append(foot, record, ...tags, rows, card);

  const mark = (b: HTMLButtonElement, chosen: boolean, paint = '240 190 100') => {
    b.style.borderColor = chosen ? `rgb(${paint}/.95)` : 'rgb(255 248 236/.24)';
    b.setAttribute('aria-pressed', String(chosen));
  };
  return {
    show() { rows.style.opacity = '1'; rows.style.visibility = 'visible'; },
    dim(t: number) { foot.style.opacity = smooth(t).toFixed(2); },
    set(s: PanelState) {
      dustRow.style.display = s.view === 'dust' ? 'flex' : 'none';
      knife.box.style.display = s.view === 'knife' ? 'flex' : 'none';
      counts.forEach((b, i) => mark(b, s.view === 'fruits' && i === s.level));
      for (const { b, of } of views) mark(b, of === s.view);
      shows.forEach((b, l) => { mark(b, s.shown[l], PAINT[l]); b.style.color = s.shown[l] ? `rgb(${PAINT[l]})` : ''; });
      turns.forEach((b, l) => { mark(b, s.turned[l], PAINT[l]); b.style.color = s.turned[l] ? `rgb(${PAINT[l]})` : ''; b.style.opacity = s.shown[l] ? '1' : '.4'; });
      depth.set(s.depth, s.depth === 1 ? '1 turn' : `${s.depth} turns`);
      knife.set(s.knife, 'Knife');
      if (small) record.style.bottom = `${4.1 * 16 + rows.offsetHeight + 8}px`;
    },
    read(first: string, second: string, seen: boolean) {
      record.style.opacity = seen ? '1' : '0';
      for (const [e, words] of [[main, first], [side, second]] as const) if (e.textContent !== words) e.textContent = words;
    },
    tag(i: number, words: string, x: number, y: number, seen: number) {
      tags[i].style.opacity = seen.toFixed(2);
      if (seen < 0.01) return;
      if (tags[i].textContent !== words) tags[i].textContent = words;
      tags[i].style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    },
    dispose() {
      document.removeEventListener('keydown', escape);
      for (const e of [foot, record, ...tags, rows, card]) e.remove();
    },
  };
}
