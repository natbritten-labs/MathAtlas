import { smooth } from '@/components/shared/room/stage';
import { HILL_STEPS } from '@/lib/bsd/hills';
import { ABOUT, NAMES } from './words';

export type View = 'shore' | 'hills' | 'above';
interface Doings { shore(i: number): void; more(): void; again(): void; view(to: View): void; count(to: number): void }
const INK = '4 8 18';

/** The words, figures, buttons and the slider that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Doings) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = `font-family:Georgia,serif;color:rgb(255 255 255/.94);text-shadow:0 0 3px rgb(${INK}),0 0 11px rgb(${INK});font-variant-numeric:lining-nums tabular-nums`;
  const head = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(47rem,145vw) ${small ? 14 : 10.5}rem at 50% max(6.4rem,calc(7.5svh + 2.5rem)),rgb(${INK}/.50),rgb(${INK}/.34) 52%,rgb(${INK}/.10) 82%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 18 : 13}rem;pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.94),rgb(${INK}/.76) 52%,rgb(${INK}/.28) 80%,transparent);opacity:0;transition:opacity 1.2s`);
  for (const e of [head, foot]) e.setAttribute('aria-hidden', 'true');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };

  const card = make(`position:absolute;pointer-events:none;${small ? 'left:1rem;right:1rem;bottom:12.6rem;text-align:center' : 'left:4.75rem;bottom:1.3rem;width:min(29rem,36vw)'};${text};line-height:1.42;opacity:0;transition:opacity 1s`);
  const main = make(`font-size:${small ? 1.05 : 1.2}rem`);
  const side = make(`font-style:italic;font-size:${small ? 0.92 : 1}rem;color:rgb(255 255 255/.86)`);
  const last = make(`font-style:italic;font-size:${small ? 0.92 : 1}rem;color:rgb(255 255 255/.86)`);
  card.append(main, side, last);

  const rows = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.5rem;right:.5rem;bottom:4.1rem;align-items:center;gap:.36rem' : 'right:1.5rem;bottom:1.1rem;align-items:flex-end;gap:.45rem'};${text};font-style:italic;font-size:${small ? '.9rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1.2s`);
  const button = (words: string, press: () => void, name = words) => {
    const b = make<HTMLButtonElement>(`min-height:${small ? 2.5 : 2.6}rem;padding:0 ${small ? 0.7 : 0.95}rem;border-radius:9rem;border:1px solid rgb(255 255 255/.25);background:rgb(${INK}/.66);color:inherit;font:inherit;cursor:pointer;white-space:nowrap;transition:border-color .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.setAttribute('aria-label', name);
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const row = (name: string, ...parts: HTMLElement[]) => {
    const r = make(`display:flex;align-items:center;justify-content:center;gap:${small ? '.32rem' : '.45rem'}`);
    r.setAttribute('role', 'group');
    r.setAttribute('aria-label', name);
    r.append(...parts);
    return r;
  };
  const mark = (b: HTMLButtonElement, chosen: boolean) => {
    b.style.borderColor = chosen ? 'rgb(255 190 110/.95)' : 'rgb(255 255 255/.25)';
    b.setAttribute('aria-pressed', String(chosen));
  };
  const short = ['Four', 'From one', 'From two', 'From three'];
  const shores = NAMES.map((name, i) => button(small ? short[i] : name, () => on.shore(i), name));
  const more = button(small ? 'More' : 'Light more', on.more, 'Light more');
  const again = button(small ? 'Again' : 'Start again', on.again, 'Start again');
  let now: View = 'shore';
  const turn = (to: View) => () => on.view(now === to ? 'shore' : to);
  const hills = button(small ? 'Hills' : 'The hills', turn('hills'), 'The hills of all four shores');
  const above = button(small ? 'Above' : 'From above', turn('above'), 'From above');
  const ask = button('About', () => (about.hidden ? open() : close()));
  ask.setAttribute('aria-expanded', 'false');

  const slider = make<HTMLLabelElement>('display:flex;align-items:center;gap:.7rem;height:2.1rem', 'label');
  const words = make('white-space:nowrap', 'span');
  const input = make<HTMLInputElement>(`width:${small ? 9 : 12}rem;height:100%;margin:0;accent-color:rgb(255 186 104);cursor:pointer;touch-action:pan-y`, 'input');
  input.type = 'range';
  [input.min, input.max, input.step] = ['0', `${HILL_STEPS}`, '1'];
  input.setAttribute('aria-label', 'How far the primes are counted');
  input.addEventListener('input', () => on.count(+input.value / HILL_STEPS));
  guard(input);
  slider.append(words, input);
  if (small) rows.append(slider, row('Choose a shore', ...shores), row('Lamps and views', more, again, hills, above, ask));
  else rows.append(row('Lamps and counting', slider, more, again), row('Choose a shore', ...shores), row('Where to look from', hills, above, ask));

  const about = make(`position:absolute;z-index:3;${small ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.4rem' : 'right:1.5rem;bottom:10.6rem;width:27rem;max-height:calc(100% - 12rem)'};overflow:auto;padding:1.1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(255 255 255/.16);font:${small ? '.95rem' : '.98rem'}/1.46 Georgia,serif;color:rgb(255 255 255/.9);touch-action:pan-y;cursor:auto;font-variant-numeric:lining-nums`);
  about.hidden = true;
  about.tabIndex = -1;
  about.setAttribute('role', 'dialog');
  about.setAttribute('aria-label', 'About this picture');
  for (const [name, said] of ABOUT) {
    const h = make('font-style:italic;color:rgb(255 206 140);margin-top:.55rem', 'h2');
    const p = make('margin:0', 'p');
    h.textContent = name;
    p.textContent = said;
    about.append(h, p);
  }
  const shut = button('Close', () => close());
  shut.style.marginTop = '.9rem';
  about.append(shut);
  guard(about);
  const open = () => { about.hidden = false; about.scrollTop = 0; ask.setAttribute('aria-expanded', 'true'); about.focus({ preventScroll: true }); };
  const close = () => { about.hidden = true; ask.setAttribute('aria-expanded', 'false'); ask.focus({ preventScroll: true }); };
  const escape = (e: KeyboardEvent) => { if (e.key === 'Escape' && !about.hidden) close(); };
  // The card keeps its keys to itself, so listen before it does
  document.addEventListener('keydown', escape, true);

  const tags = Array.from({ length: 4 }, () => {
    const t = make(`position:absolute;left:0;top:0;pointer-events:none;${text};font-style:italic;text-align:center;white-space:pre;line-height:1.35;font-size:${small ? '.9rem' : '1.05rem'};padding:.25rem .7rem;border-radius:.9rem;background:rgb(${INK}/.50);opacity:0`);
    t.setAttribute('aria-hidden', 'true');
    return t;
  });
  const ring = make('position:absolute;left:0;top:0;width:2.1rem;height:2.1rem;margin:-1.05rem;border-radius:9rem;border:1.5px solid rgb(255 226 178/.85);pointer-events:none;opacity:0');
  ring.setAttribute('aria-hidden', 'true');
  container.append(head, foot, ring, ...tags, card, rows, about);
  const write = (e: HTMLElement, s: string) => { if (e.textContent !== s) e.textContent = s; };

  return {
    show() { foot.style.opacity = card.style.opacity = rows.style.opacity = '1'; rows.style.visibility = 'visible'; },
    read(first: string, second: string, third: string) { write(main, first); write(side, second); write(last, third); },
    set(shore: number, view: View, counted: number, upTo: string) {
      now = view;
      shores.forEach((b, i) => mark(b, view !== 'hills' && i === shore));
      mark(hills, view === 'hills');
      mark(above, view === 'above');
      const to = `${Math.round(counted * HILL_STEPS)}`;
      if (input.value !== to) input.value = to;
      const said = small ? `Primes to ${upTo}` : `Primes counted up to ${upTo}`;
      if (words.textContent !== said) { write(words, said); input.setAttribute('aria-valuetext', upTo); }
    },
    tag(i: number, said: string, x: number, y: number, seen: number) {
      const t = tags[i];
      t.style.opacity = smooth(seen).toFixed(2);
      if (seen < 0.01) return;
      write(t, said);
      t.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    },
    ring(x: number, y: number, seen: boolean) {
      ring.style.opacity = seen ? '1' : '0';
      if (seen) ring.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    },
    dispose() {
      document.removeEventListener('keydown', escape, true);
      for (const e of [head, foot, ring, ...tags, card, rows, about]) e.remove();
    },
  };
}
