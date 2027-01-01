import { SHAPES } from '@/lib/geometric-flows/wild-lines';
import { smooth } from '@/components/shared/room/stage';
import type { Stone } from './palette';
import { ABOUT, NAMES } from './words';

interface Controls {
  choose(stone: Stone): void;
  time(to: number): void;
  grow(): void;
}
const INK = '5 6 14';

/** The words, figures and controls that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, calm: boolean, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = `font-family:Georgia,serif;color:rgb(255 255 255/.94);text-shadow:0 0 3px rgb(${INK}),0 0 10px rgb(${INK});font-variant-numeric:lining-nums tabular-nums`;
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 21 : 9.5}rem;pointer-events:none;background:linear-gradient(to top,rgb(${INK}/${small ? .95 : .8}),rgb(${INK}/${small ? .8 : .5}) 52%,rgb(${INK}/${small ? .34 : .16}) 80%,transparent);opacity:0;transition:opacity 1s`);
  foot.setAttribute('aria-hidden', 'true');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };

  const record = make(`position:absolute;${small ? 'left:1rem;right:1rem;bottom:14.2rem;text-align:center' : 'left:4.75rem;bottom:1.35rem'};${text};pointer-events:none;opacity:0;transition:opacity .8s;line-height:1.42`);
  const main = make(`font-size:${small ? 1.05 : 1.15}rem`);
  const side = make(`font-style:italic;font-size:${small ? 0.92 : 1}rem;color:rgb(255 255 255/.84)`);
  record.append(main, side);

  const rows = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.6rem;right:.6rem;bottom:4.2rem;align-items:center;gap:.5rem' : 'right:1.5rem;bottom:1.1rem;align-items:flex-end;gap:.5rem'};${text};font-style:italic;font-size:${small ? '.95rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  const button = (words: string, press: () => void) => {
    const b = make<HTMLButtonElement>(`min-height:${small ? 2.75 : 2.6}rem;padding:0 ${small ? 0.85 : 0.95}rem;border-radius:9rem;border:1px solid rgb(255 255 255/.25);background:rgb(${INK}/.66);color:inherit;font:inherit;cursor:pointer;white-space:nowrap;transition:border-color .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    guard(b);
    return b;
  };

  const clock = make<HTMLLabelElement>('display:flex;align-items:center;gap:.7rem', 'label');
  const input = make<HTMLInputElement>(`width:${small ? 11 : 13}rem;height:2.6rem;margin:0;accent-color:rgb(255 178 92);cursor:pointer;touch-action:pan-y`, 'input');
  input.type = 'range';
  [input.min, input.max, input.step] = ['0', '1', '0.002'];
  input.setAttribute('aria-label', 'Time, from the first line to the moment it vanishes');
  input.addEventListener('input', () => on.time(+input.value));
  guard(input);
  const label = make('', 'span');
  label.textContent = 'Time';
  clock.append(label, input);
  const grow = button('Grow', on.grow);
  const first = make(`display:flex;align-items:center;gap:.45rem;${small ? 'flex-wrap:wrap;justify-content:center' : ''}`);
  
  const stones = ([...SHAPES, 'drawn'] as Stone[]).map((of) => ({ of, b: button(NAMES[of], () => on.choose(of)) }));
  const ask = button('About', () => card.hidden ? open() : close());
  ask.setAttribute('aria-expanded', 'false');
  const second = make(`display:flex;gap:.45rem;${small ? 'flex-wrap:wrap;justify-content:center' : ''}`);
  second.setAttribute('role', 'group');
  second.setAttribute('aria-label', 'The line to start from');
  second.append(...stones.slice(0, -1).map(({ b }) => b));
  const more = [stones[stones.length - 1].b, ask];
  first.append(clock, ...(calm ? [] : [grow]), ...(small ? [] : more));
  if (small) second.append(...more);
  rows.append(first, second);

  const card = make(`position:absolute;z-index:3;${small ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.4rem' : 'right:1.5rem;bottom:8.3rem;width:26rem;max-height:calc(100% - 10rem)'};overflow:auto;padding:1.1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(255 255 255/.16);font:${small ? '.95rem' : '.98rem'}/1.45 Georgia,serif;color:rgb(255 255 255/.9);touch-action:pan-y;cursor:auto;font-variant-numeric:lining-nums`);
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
  const open = () => { card.hidden = false; card.scrollTop = 0; ask.setAttribute('aria-expanded', 'true'); card.focus({ preventScroll: true }); };
  const close = () => { card.hidden = true; ask.setAttribute('aria-expanded', 'false'); ask.focus({ preventScroll: true }); };
  const escape = (e: KeyboardEvent) => { if (e.key === 'Escape' && !card.hidden) close(); };
  document.addEventListener('keydown', escape);
  container.append(foot, record, rows, card);

  const put = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  return {
    show() { rows.style.opacity = '1'; rows.style.visibility = 'visible'; },
    dim(t: number) { foot.style.opacity = smooth(t).toFixed(2); },
    set(stone: Stone, time: number, playing: boolean) {
      for (const { b, of } of stones) {
        const chosen = of === stone;
        b.style.borderColor = chosen ? 'rgb(255 190 110/.95)' : 'rgb(255 255 255/.25)';
        b.setAttribute('aria-pressed', String(chosen));
      }
      input.value = `${time}`;
      input.setAttribute('aria-valuetext', `${Math.round(time * 100)}% of its time`);
      put(grow, playing ? 'Pause' : 'Grow');
    },
    read([one, two]: [string, string], seen: boolean) {
      record.style.opacity = seen ? '1' : '0';
      put(main, one);
      put(side, two);
    },
    dispose() {
      document.removeEventListener('keydown', escape);
      for (const e of [foot, record, rows, card]) e.remove();
    },
  };
}
