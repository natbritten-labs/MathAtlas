import { ABOUT } from './words';

interface Controls {
  wind(to: number): void;
  miss(): void;
  show(what: 'e' | 'pi'): void;
  degree(): void;
  zoom(by: number): void;
  whole(): void;
}
export type Side = 'right' | 'over' | 'under' | 'corner';
const INK = '5 5 12';
export const GOLD = 'rgb(255 217 158)';
export const ROSE = 'rgb(255 178 214)';

/** The words and controls that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = `font-family:Georgia,serif;color:rgb(255 255 255/.94);text-shadow:0 0 3px rgb(${INK}),0 0 10px rgb(${INK});font-variant-numeric:lining-nums tabular-nums`;
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };
  // Quiet for the words
  const head = make(`position:absolute;inset:0 0 auto 0;height:${small ? '36%' : '31%'};pointer-events:none;background:linear-gradient(to bottom,rgb(${INK}/.92),rgb(${INK}/.74) 55%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? '17rem' : '11rem'};pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.95),rgb(${INK}/.72) 48%,transparent);opacity:0;transition:opacity 1.4s`);
  for (const e of [head, foot]) e.setAttribute('aria-hidden', 'true');

  const count = make(`position:absolute;pointer-events:none;${small ? 'left:1rem;right:1rem;bottom:13.4rem;text-align:center' : 'left:4.75rem;bottom:1.3rem;width:min(24rem,34vw)'};${text};font-style:italic;line-height:1.45;font-size:${small ? 0.92 : 1}rem;opacity:0;transition:opacity 1s`);
  const first = make(`color:${GOLD}`);
  const second = make(`color:${ROSE}`);
  count.append(first, second);

  const rows = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.4rem;right:.4rem;bottom:4.1rem;align-items:center;gap:.36rem' : 'right:1.5rem;bottom:1.1rem;align-items:flex-end;gap:.45rem'};${text};font-style:italic;font-size:${small ? '.92rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1.2s`);
  const button = (words: string, press: () => void, name = words) => {
    const b = make<HTMLButtonElement>(`min-width:2.6rem;min-height:${small ? 2.5 : 2.6}rem;padding:0 ${small ? 0.72 : 0.95}rem;border-radius:9rem;border:1px solid rgb(255 255 255/.25);background:rgb(${INK}/.7);color:inherit;font:inherit;cursor:pointer;white-space:nowrap`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.setAttribute('aria-label', name);
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const row = (name: string, ...parts: HTMLElement[]) => {
    const r = make(`display:flex;align-items:center;justify-content:center;gap:${small ? '.3rem' : '.45rem'}`);
    r.setAttribute('role', 'group');
    r.setAttribute('aria-label', name);
    r.append(...parts);
    return r;
  };
  const slider = make<HTMLLabelElement>('display:flex;align-items:center;gap:.7rem;height:2.1rem;margin-right:.4rem', 'label');
  const words = make('white-space:nowrap', 'span');
  words.textContent = 'Winding';
  const input = make<HTMLInputElement>(`width:${small ? 11 : 13}rem;height:100%;margin:0;accent-color:rgb(238 130 190);cursor:pointer;touch-action:pan-y`, 'input');
  input.type = 'range';
  [input.min, input.max, input.step, input.value] = ['0', '1', '0.01', '1'];
  input.setAttribute('aria-label', 'How far the sky is wound');
  input.addEventListener('input', () => on.wind(+input.value));
  guard(input);
  slider.append(words, input);
  const miss = button(small ? 'Near miss' : 'Find a near miss', on.miss, 'Find a near miss');
  const degree = button('All powers', on.degree, 'Choose the highest power in the equations');
  const e = button('Show e', () => on.show('e'));
  const pi = button('Show π', () => on.show('pi'));
  const nearer = [button('−', () => on.zoom(0.6), 'Further away'), button('+', () => on.zoom(-0.6), 'Closer')];
  const whole = button(small ? 'Whole' : 'Whole sky', on.whole, 'Whole sky');
  const ask = button('About', () => (about.hidden ? open() : close()));
  ask.setAttribute('aria-expanded', 'false');
  if (small) rows.append(row('The winding', slider, miss), row('Places', e, pi, degree, whole), row('The view', ...nearer, ask));
  else rows.append(row('The winding', slider, miss, ...nearer), row('Places', e, pi, degree, whole, ask));

  const about = make(`position:absolute;z-index:3;${small ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.4rem' : 'right:1.5rem;bottom:8rem;width:28rem;max-height:calc(100% - 9.5rem)'};overflow:auto;padding:1.1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(255 255 255/.16);font:${small ? '.95rem' : '.98rem'}/1.46 Georgia,serif;color:rgb(255 255 255/.9);touch-action:pan-y;cursor:auto;font-variant-numeric:lining-nums`);
  about.hidden = true;
  about.tabIndex = -1;
  about.setAttribute('role', 'dialog');
  about.setAttribute('aria-label', 'About this picture');
  for (const [name, said] of ABOUT) {
    const h = make(`font-style:italic;color:${GOLD};margin-top:.55rem`, 'h2');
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
  const escape = (event: KeyboardEvent) => { if (event.key === 'Escape' && !about.hidden) { event.stopPropagation(); close(); } };
  // The card keeps its keys to itself, so listen before it does
  document.addEventListener('keydown', escape, true);

  const tags = Array.from({ length: 6 }, () => {
    const t = make(`position:absolute;left:0;top:0;pointer-events:none;${text};font-style:italic;white-space:pre;line-height:1.25;font-size:${small ? '1rem' : '1.15rem'};opacity:0;padding:.1rem .55rem;border-radius:.8rem;background:rgb(${INK}/.55)`);
    t.setAttribute('aria-hidden', 'true');
    return t;
  });
  container.append(head, foot, ...tags, count, rows, about);
  const write = (to: HTMLElement, s: string) => { if (to.textContent !== s) to.textContent = s; };

  return {
    show() { for (const s of [foot, count, rows]) s.style.opacity = '1'; rows.style.visibility = 'visible'; },
    read(golden: string, wound: string) { write(first, golden); write(second, wound); },
    set(wind: number, chosen: number) {
      const at = wind.toFixed(2);
      if ((+input.value).toFixed(2) !== at) input.value = at;
      input.setAttribute('aria-valuetext', `${Math.round(wind * 100)}%`);
      write(degree, chosen ? `Power ${chosen === 5 ? '5, 6' : chosen}` : 'All powers');
    },
    /** Words beside a place on the screen. What stands in ^{…} is raised. */
    tag(i: number, said: string, x: number, y: number, seen: number, colour: string, side: Side = 'right', off = 18) {
      const t = tags[i];
      t.style.opacity = seen.toFixed(2);
      if (seen < 0.01) return;
      if (t.dataset.said !== said) {
        t.dataset.said = said;
        t.replaceChildren(...said.split(/\^\{(.*?)\}/).map((part, k) => {
          if (!(k % 2)) return part;
          const up = make('font-size:.72em;line-height:0', 'sup');
          up.textContent = part;
          return up;
        }));
      }
      t.style.color = colour;
      const [w, h] = [t.offsetWidth, t.offsetHeight];
      let [left, top] = [x - w / 2, y - h / 2];
      if (side === 'right') left = x + off;
      if (side === 'over') top = y - h - off;
      if (side === 'under') top = y + off;
      if (side === 'corner') [left, top] = [x + 14, y + 12];
      left = Math.min(Math.max(8, left), container.clientWidth - w - 8);
      t.style.transform = `translate(${left.toFixed(1)}px,${top.toFixed(1)}px)`;
    },
    dispose() {
      document.removeEventListener('keydown', escape, true);
      for (const s of [head, foot, ...tags, count, rows, about]) s.remove();
    },
  };
}
