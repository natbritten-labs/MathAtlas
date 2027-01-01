import { SQUARES, type RuleId } from '@/lib/functions/grains';
import { smooth } from '@/components/shared/room/stage';
import { ABOUT, GOALS, goalText, RULES } from './words';

interface Controls {
  square(n: number): void;
  goal(index: number): void;
  rule(to: RuleId): void;
  even(): void;
  home(): void;
}
const INK = '4 16 20';

/** The words, figures and controls that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Controls) {
  const tight = !small && container.clientWidth < 1400;
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = `font-family:Georgia,serif;color:rgb(255 255 255/.94);text-shadow:0 0 3px rgb(${INK}),0 0 10px rgb(${INK});font-variant-numeric:lining-nums tabular-nums`;
  const head = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(46rem,140vw) ${small ? 13 : 10.5}rem at 50% max(6.6rem,calc(7.5svh + 2.7rem)),rgb(${INK}/.50),rgb(${INK}/.34) 52%,rgb(${INK}/.10) 82%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 21 : 8.5}rem;pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.94),rgb(${INK}/.76) 52%,rgb(${INK}/.30) 80%,transparent);opacity:0;transition:opacity 1s`);
  for (const e of [head, foot]) e.setAttribute('aria-hidden', 'true');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };

  const record = make(`position:absolute;${small ? 'left:.8rem;right:.8rem;bottom:5rem;text-align:center' : 'left:4.75rem;bottom:1.3rem;max-width:calc(50% - 10rem)'};${text};pointer-events:none;opacity:0;transition:opacity .8s;line-height:1.42`);
  const main = make(`font-size:${small ? 1.05 : 1.24}rem;${small ? 'white-space:nowrap' : ''}`);
  const side = make(`font-style:italic;font-size:${small ? 0.84 : 1}rem;color:rgb(255 255 255/.86)`);
  record.append(main, side);

  const rows = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.7rem;right:.7rem;bottom:4.1rem;align-items:center;gap:.4rem' : 'right:1.25rem;bottom:1.1rem;align-items:flex-end;gap:.45rem;max-width:calc(50% - 5.2rem)'};${text};font-style:italic;font-size:${small || tight ? '.9rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  const sliders = make(small ? 'display:grid;grid-template-columns:1fr 1fr;gap:0 1.2rem;width:100%;max-width:26rem' : 'display:flex;gap:0 1.1rem;flex-wrap:wrap;justify-content:flex-end');
  const slider = (label: string, low: number, high: number, change: (to: number) => void) => {
    const box = make<HTMLLabelElement>(small ? 'display:flex;flex-direction:column;min-width:0' : 'display:flex;align-items:center;gap:.7rem;height:2.1rem', 'label');
    const words = make(`white-space:nowrap;${small ? 'text-align:center;height:1.25rem' : 'text-align:right;min-width:5.2rem'}`, 'span');
    const input = make<HTMLInputElement>(`width:${small ? '100%' : '8.5rem'};height:${small ? 2.3 : 2.1}rem;margin:0;accent-color:rgb(150 214 178);cursor:pointer;touch-action:pan-y`, 'input');
    input.type = 'range';
    [input.min, input.max, input.step] = [`${low}`, `${high}`, '1'];
    input.setAttribute('aria-label', label);
    input.addEventListener('input', () => change(+input.value));
    guard(input);
    box.append(words, input);
    sliders.append(box);
    return (to: number, name: string, value: string) => {
      if (+input.value !== to) input.value = `${to}`;
      if (words.textContent !== name) { words.textContent = name; input.setAttribute('aria-valuetext', value); }
    };
  };
  const setSquare = slider('Square of the chessboard', 1, SQUARES, on.square);
  const setGoal = slider('First square to pass this many grains', 0, GOALS.length - 1, on.goal);

  const button = (words: string, press: () => void) => {
    const b = make<HTMLButtonElement>(`min-height:${small ? 2.5 : 2.6}rem;min-width:${small ? 2.5 : 2.6}rem;padding:0 ${small ? 0.62 : tight ? 0.5 : 0.64}rem;border-radius:9rem;border:1px solid rgb(255 255 255/.25);background:rgb(${INK}/.66);color:inherit;font:inherit;cursor:pointer;white-space:nowrap;transition:border-color .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const group = (name: string, all: HTMLElement[]) => {
    const g = make(`display:flex;align-items:center;gap:${small ? 0.28 : 0.3}rem`);
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    g.append(...all);
    return g;
  };
  const SPOKEN: Record<RuleId, string> = {
    double: 'Times 2 each square', 'half-more': 'Times 1.5 each square', triple: 'Times 3 each square', add: 'Add 1,000 each square', square: 'The square’s number squared', fifth: 'The square’s number to the fifth power',
  };
  const rules = RULES.map(({ id, name }) => {
    const b = button(name, () => on.rule(id));
    b.setAttribute('aria-label', SPOKEN[id]);
    return { id, b };
  });
  const even = button('Even steps', on.even);
  const home = button('The board', on.home);
  const ask = button('About', () => (card.hidden ? open() : close()));
  ask.setAttribute('aria-expanded', 'false');
  const choices = make(`display:flex;gap:${small ? '.4rem' : '.4rem .6rem'};${small ? 'flex-direction:column;align-items:center' : 'flex-wrap:wrap;justify-content:flex-end'}`);
  choices.append(group('Rule', rules.map(({ b }) => b)), group('View', [even, home, ask]));
  rows.append(sliders, choices);

  const card = make(`position:absolute;z-index:3;${small ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.4rem' : 'right:1.5rem;bottom:7.6rem;width:27rem;max-height:calc(100% - 9.2rem)'};overflow:auto;padding:1.1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(255 255 255/.16);font:${small ? '.95rem' : '.98rem'}/1.45 Georgia,serif;color:rgb(255 255 255/.9);touch-action:pan-y;cursor:auto;font-variant-numeric:lining-nums`);
  card.hidden = true;
  card.tabIndex = -1;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'About this picture');
  for (const [name, words] of ABOUT) {
    const h = make('font-style:italic;color:rgb(176 226 196);margin-top:.55rem', 'h2');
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
  document.addEventListener('keydown', escape, true); // before the card keeps its keys to itself
  const open = () => { card.hidden = false; card.scrollTop = 0; ask.setAttribute('aria-expanded', 'true'); card.focus({ preventScroll: true }); };
  const close = () => { card.hidden = true; ask.setAttribute('aria-expanded', 'false'); ask.focus({ preventScroll: true }); };

  const tag = make(`position:absolute;left:0;top:0;pointer-events:none;${text};font-size:${small ? '.92rem' : '1.02rem'};font-style:italic;white-space:nowrap;padding:.2rem .6rem;border-radius:.6rem;background:rgb(${INK}/.55);opacity:0;transition:opacity .3s`, 'span');
  tag.setAttribute('aria-hidden', 'true');
  container.append(head, foot, record, tag, rows, card);

  const mark = (b: HTMLButtonElement, chosen: boolean) => {
    b.style.borderColor = chosen ? 'rgb(168 230 194/.95)' : 'rgb(255 255 255/.25)';
    b.setAttribute('aria-pressed', String(chosen));
  };
  return {
    show() { rows.style.opacity = '1'; rows.style.visibility = 'visible'; if (small) record.style.bottom = '14.6rem'; },
    dim(t: number) { foot.style.opacity = smooth(t).toFixed(2); },
    set(s: { square: number; goal: number; rule: RuleId; even: boolean; home: boolean }) {
      for (const { b, id } of rules) mark(b, id === s.rule);
      mark(even, s.even);
      mark(home, s.home);
      setSquare(s.square, `Square ${s.square}`, `Square ${s.square}`);
      setGoal(s.goal, small ? `Pass ${goalText(GOALS[s.goal])}` : `First to pass ${goalText(GOALS[s.goal])}`, `${goalText(GOALS[s.goal])} grains`);
    },
    read(first: string, second: string, seen: boolean) {
      record.style.opacity = seen ? '1' : '0';
      for (const [e, words] of [[main, first], [side, second]] as const) if (e.textContent !== words) e.textContent = words;
    },
    tag(words: string, x: number, y: number, seen: boolean) {
      tag.style.opacity = seen ? '1' : '0';
      if (!seen) return;
      if (tag.textContent !== words) tag.textContent = words;
      tag.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    },
    dispose() {
      document.removeEventListener('keydown', escape, true);
      for (const e of [head, foot, record, tag, rows, card]) e.remove();
    },
  };
}
