import { smooth } from '@/components/shared/room/stage';
import type { Coat } from '@/lib/pdes/skin';
import { COAT_WORDS, LAWS, type Law } from './words';

interface Controls {
  law(to: Law): void;
  coat(to: Coat): void;
  size(to: number): void;
  again(): void;
}
const INK = '5 11 8';

/** The words and the controls that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = `font-family:Georgia,serif;color:rgb(255 255 255/.94);text-shadow:0 0 3px rgb(${INK}),0 0 10px rgb(${INK});font-variant-numeric:lining-nums tabular-nums`;
  const head = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(46rem,135vw) ${small ? 13 : 10.5}rem at 50% max(6.6rem,calc(7.5svh + 2.7rem)),rgb(${INK}/.74),rgb(${INK}/.54) 52%,rgb(${INK}/.14) 82%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 18 : 11}rem;pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.94),rgb(${INK}/.74) 52%,rgb(${INK}/.30) 80%,transparent);opacity:0;transition:opacity 1.2s`);
  for (const e of [head, foot]) e.setAttribute('aria-hidden', 'true');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) e.addEventListener(type, (event) => event.stopPropagation()); };

  const record = make(`position:absolute;${small ? 'left:0;right:0;bottom:13.5rem;display:flex;justify-content:center;gap:.8rem;align-items:baseline' : 'left:4.75rem;bottom:1.35rem'};${text};pointer-events:none;opacity:0;transition:opacity 1.2s;line-height:1.45`);
  const main = make(`font-size:${small ? 1 : 1.12}rem`);
  const side = make(`font-style:italic;font-size:${small ? 0.88 : 0.98}rem;color:rgb(255 255 255/.84)`);
  record.append(main, side);

  const rows = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:0;right:0;bottom:4.1rem;align-items:center;gap:.35rem' : 'right:1.5rem;bottom:1.15rem;align-items:flex-end;gap:.5rem'};${text};font-style:italic;font-size:${small ? '.9rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  const button = (words: string, press: () => void) => {
    const b = make<HTMLButtonElement>(`min-height:2.75rem;padding:0 ${small ? 0.72 : 0.95}rem;border-radius:9rem;border:1px solid rgb(255 255 255/.25);background:rgb(${INK}/.72);color:inherit;font:inherit;cursor:pointer;white-space:nowrap;transition:border-color .3s,opacity .5s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const group = (name: string) => {
    const g = make(`display:flex;align-items:center;gap:${small ? 0.3 : 0.5}rem`);
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    return g;
  };
  const coats = group('The pattern');
  const coatButtons = (Object.keys(COAT_WORDS) as Coat[]).map((kind) => { const b = button(COAT_WORDS[kind][0], () => on.coat(kind)); coats.append(b); return { b, kind }; });
  const label = make<HTMLLabelElement>('display:flex;align-items:center;gap:.7rem;min-height:2.75rem;transition:opacity .5s', 'label');
  const named = make('', 'span');
  named.textContent = 'Size';
  const size = make<HTMLInputElement>(`width:${small ? 7 : 8}rem;height:2.75rem;margin:0;accent-color:rgb(232 176 74);cursor:pointer;touch-action:pan-y`, 'input');
  size.type = 'range';
  [size.min, size.max, size.step] = ['0.20', '0.46', '0.01'];
  size.setAttribute('aria-label', 'Size of the pattern');
  size.addEventListener('input', () => on.size(+size.value));
  guard(size);
  label.append(named, size);
  const laws = group('The law');
  const lawButtons = LAWS.map(([kind, words]) => { const b = button(words, () => on.law(kind)); laws.append(b); return { b, kind }; });
  const again = button('Begin again', on.again);
  if (small) {
    const last = make('display:flex;align-items:center;gap:.9rem');
    last.append(label, again);
    rows.append(coats, laws, last);
  } else {
    const first = make('display:flex;align-items:center;gap:1.1rem');
    const second = make('display:flex;align-items:center;gap:.5rem');
    first.append(label, coats);
    second.append(laws, again);
    rows.append(first, second);
  }
  container.append(head, foot, record, rows);

  const mark = (b: HTMLButtonElement, chosen: boolean) => {
    b.style.borderColor = chosen ? 'rgb(236 186 92/.95)' : 'rgb(255 255 255/.25)';
    b.setAttribute('aria-pressed', String(chosen));
  };
  return {
    show() { for (const e of [rows, record, foot]) e.style.opacity = '1'; rows.style.visibility = 'visible'; },
    /** A veil comes up behind the controls as they are about to be needed */
    dim(t: number) { foot.style.opacity = smooth(t).toFixed(2); },
    set(law: Law, coat: Coat, to: number) {
      for (const { b, kind } of lawButtons) mark(b, kind === law);
      for (const { b, kind } of coatButtons) { mark(b, law === 'pattern' && kind === coat); b.style.opacity = law === 'pattern' ? '1' : '.5'; }
      label.style.opacity = law === 'pattern' ? '1' : '.5';
      size.value = `${to}`;
    },
    read(first: string, second: string) {
      if (main.textContent !== first) main.textContent = first;
      if (side.textContent !== second) side.textContent = second;
    },
    dispose() { for (const e of [head, foot, record, rows]) e.remove(); },
  };
}
