import { smooth } from '@/components/shared/room/stage';
import { FLOW_TIMES } from '@/lib/yang-mills/lamp';
import { ABOUT, COUPLINGS, QUARK_RANGE } from './words';

interface Controls {
  stage(to: number): void;
  energy(on: boolean): void;
  quarks(): void;
  apart(to: number): void;
  scramble(): void;
  couple(): void;
  fresh(): void;
}
export interface PanelState { stage: number; stageName: string; energy: boolean; quarks: boolean; apart: number; coupling: number; busy: boolean }
const INK = '8 7 14';
const ACCENT = '246 170 92';

/** The words, figures and controls that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = `font-family:Georgia,serif;color:rgb(255 248 240/.94);text-shadow:0 0 3px rgb(${INK}),0 0 10px rgb(${INK});font-variant-numeric:lining-nums tabular-nums`;
  const shadeAt = (edge: string, height: string, way: string) => {
    const e = make(`position:absolute;${edge};height:${height};pointer-events:none;background:linear-gradient(${way},rgb(${INK}/.92),rgb(${INK}/.66) 48%,rgb(${INK}/.22) 80%,transparent);opacity:0`);
    e.setAttribute('aria-hidden', 'true');
    return e;
  };
  const foot = shadeAt('inset:auto 0 0 0', small ? '15rem' : '9.5rem', 'to top');
  // When the lamp fills the picture, this keeps it dark behind the words
  const head = shadeAt('inset:0 0 auto 0', small ? '46%' : '38%', 'to bottom');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };

  const record = make(`position:absolute;${small ? 'left:1rem;right:1rem;bottom:13.2rem;text-align:center' : 'left:4.75rem;bottom:1.25rem;max-width:min(33rem,40vw)'};${text};pointer-events:none;opacity:0;transition:opacity .8s;line-height:1.42`);
  const main = make(`font-size:${small ? 0.98 : 1.15}rem`);
  const side = make(`font-style:italic;font-size:${small ? 0.82 : 0.95}rem;color:rgb(255 248 240/.80)`);
  record.append(main);
  // A phone has room for one line
  if (!small) record.append(side);

  const rows = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.5rem;right:.5rem;bottom:4.1rem;align-items:center;gap:.4rem' : 'right:1.5rem;bottom:1.1rem;align-items:flex-end;gap:.5rem'};${text};font-style:italic;font-size:${small ? '.9rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  const button = (words: string, press: () => void) => {
    const b = make<HTMLButtonElement>(`min-height:2.5rem;padding:0 ${small ? 0.75 : 0.95}rem;border-radius:9rem;border:1px solid rgb(255 248 240/.24);background:rgb(${INK}/.66);color:inherit;font:inherit;cursor:pointer;white-space:nowrap;transition:border-color .3s,opacity .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const group = (name: string, all: HTMLElement[]) => {
    const g = make(`display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:.4rem`);
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    g.append(...all);
    return g;
  };
  const slider = (label: string, [low, high, step]: [number, number, number], change: (to: number) => void) => {
    const box = make<HTMLLabelElement>('display:flex;align-items:center;gap:.7rem;height:2.5rem', 'label');
    const words = make(`white-space:nowrap;min-width:${small ? 9.6 : 10.6}rem;text-align:right`, 'span');
    const input = make<HTMLInputElement>(`width:${small ? 9 : 10}rem;height:2.4rem;margin:0;accent-color:rgb(${ACCENT});cursor:pointer;touch-action:pan-y`, 'input');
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

  const flow = slider('Smoothing', [0, FLOW_TIMES.length - 1, 1], on.stage);
  const apart = slider('How far apart the quarks are', [...QUARK_RANGE, 0.1], on.apart);
  const twist = button('Twist', () => on.energy(false));
  const energy = button('Energy', () => on.energy(true));
  const quarks = button('Quarks', on.quarks);
  const scramble = button('Scramble', on.scramble);
  const couple = button('', on.couple);
  const fresh = button('New lamp', on.fresh);
  const ask = button('About', () => (card.hidden ? open() : close()));
  ask.setAttribute('aria-expanded', 'false');
  const sliders = make(`display:flex;${small ? 'flex-direction:column;gap:.1rem' : 'gap:1.1rem'};align-items:center`);
  sliders.append(apart.box, flow.box);
  const views = group('What glows', [twist, energy]);
  if (small) rows.append(sliders, group('The lamp', [twist, energy, quarks, scramble, couple, fresh, ask]));
  else { sliders.append(views); rows.append(sliders, group('The lamp', [quarks, scramble, couple, fresh, ask])); }

  const card = make(`position:absolute;z-index:3;${small ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.4rem' : 'right:1.5rem;bottom:7.6rem;width:28rem;max-height:calc(100% - 9.2rem)'};overflow:auto;padding:1.1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(255 248 240/.16);font:${small ? '.95rem' : '.97rem'}/1.45 Georgia,serif;color:rgb(255 248 240/.9);touch-action:pan-y;cursor:auto;font-variant-numeric:lining-nums`);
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
  container.append(head, foot, record, rows, card);

  const mark = (b: HTMLButtonElement, chosen: boolean) => {
    b.style.borderColor = chosen ? `rgb(${ACCENT}/.95)` : 'rgb(255 248 240/.24)';
    b.setAttribute('aria-pressed', String(chosen));
  };
  return {
    show() { rows.style.opacity = '1'; rows.style.visibility = 'visible'; },
    dim(low: number, high: number) { foot.style.opacity = smooth(low).toFixed(2); head.style.opacity = smooth(high).toFixed(2); },
    set(s: PanelState) {
      flow.set(s.stage, s.stageName);
      apart.box.style.display = s.quarks ? 'flex' : 'none';
      apart.set(s.apart, `Quarks ${s.apart.toFixed(1)} fm apart`);
      mark(twist, !s.energy);
      mark(energy, s.energy);
      mark(quarks, s.quarks);
      const words = `Coupling: ${COUPLINGS[s.coupling].name}`;
      if (couple.textContent !== words) couple.textContent = words;
      for (const b of [fresh, couple, scramble]) { b.disabled = s.busy; b.style.opacity = s.busy ? '.45' : '1'; }
      if (small) record.style.bottom = `${4.1 * 16 + rows.offsetHeight + 6}px`;
    },
    read(first: string, second: string, seen: boolean) {
      record.style.opacity = seen ? '1' : '0';
      for (const [e, words] of [[main, first], [side, second]] as const) if (e.textContent !== words) e.textContent = words;
    },
    dispose() {
      document.removeEventListener('keydown', escape, true);
      for (const e of [head, foot, record, rows, card]) e.remove();
    },
  };
}
