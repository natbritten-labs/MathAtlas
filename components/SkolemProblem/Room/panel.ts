import { LAST_PLACE } from '@/lib/skolem/leaps';
import { RULES, type RuleId } from '@/lib/skolem/school';
import { NAMES, TOO_FAR } from './words';

interface Asks {
  rule(id: RuleId): void;
  place(n: number): void;
  sorry(words: string): void;
  zero(): void;
  miss(): void;
  dive(): void;
  /** One of the rule’s numbers (or a starting number) by one step */
  change(what: 'coeffs' | 'init', i: number, by: number): void;
}

const MOST = 9;
const signed = (x: number) => (x < 0 ? `−${-x}` : `${x}`);

/** The words, tags, buttons and the card for changing the rule, which lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, asks: Asks) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const dark = 'rgb(2 18 44';
  const text = `font-family:Georgia,serif;color:rgb(255 255 255/.96);text-shadow:0 0 3px ${dark}),0 0 10px ${dark}/.9);font-variant-numeric:lining-nums tabular-nums`;
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(50rem,150vw) ${small ? 14 : 11}rem at 50% max(6.4rem,calc(7.5svh + 2.6rem)),${dark}/.60),${dark}/.44) 50%,${dark}/.13) 80%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 22 : 11}rem;pointer-events:none;background:linear-gradient(to top,${dark}/.88),${dark}/.66) ${small ? 70 : 52}%,transparent);opacity:0;transition:opacity 1.2s`);
  const tags = make(`position:absolute;inset:0;overflow:hidden;pointer-events:none;${text}`);
  for (const e of [veil, foot, tags]) e.setAttribute('aria-hidden', 'true');
  const card = make(`position:absolute;pointer-events:none;${small ? 'left:1rem;right:1rem;bottom:5rem;text-align:center' : 'left:4.75rem;bottom:1.2rem;max-width:min(27rem,36vw)'};${text};opacity:0;transition:opacity .9s`);
  const main = make(`font-size:${small ? '.95rem' : '1.1rem'};line-height:1.35`);
  const side = make(`font-style:italic;font-size:${small ? '.88rem' : '.98rem'};line-height:1.35;color:rgb(255 236 190/.95)`);
  card.append(main, side);

  const controls = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.4rem;right:.4rem;bottom:4.3rem;align-items:center;gap:.3rem' : 'right:1.5rem;bottom:1rem;align-items:flex-end;gap:.35rem'};${text};font-style:italic;font-size:${small ? '.9rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1.2s`);
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'The line of numbers');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) e.addEventListener(type, (event) => { if (!(event instanceof KeyboardEvent && event.key === 'Escape')) event.stopPropagation(); }); };
  const pill = `min-height:${small ? 2.6 : 2.5}rem;border-radius:9rem;border:1px solid rgb(255 255 255/.30);background:${dark}/.66);color:inherit;font:inherit;`;
  const button = (words: string, press: () => void, css = `padding:0 ${small ? '.68rem' : '.85rem'}`) => {
    const b = make<HTMLButtonElement>(`${pill}cursor:pointer;transition:border-color .3s;white-space:nowrap;${css}`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const row = (...inner: HTMLElement[]) => {
    const r = make(`display:flex;flex-wrap:wrap;align-items:center;justify-content:${small ? 'center' : 'flex-end'};gap:.3rem`);
    r.append(...inner);
    return r;
  };
  const choose = (b: HTMLButtonElement, yes: boolean) => {
    b.style.borderColor = yes ? 'rgb(255 214 120)' : 'rgb(255 255 255/.30)';
    b.setAttribute('aria-pressed', String(yes));
  };
  const rules = RULES.map(({ id }) => [id, button(NAMES[id], () => asks.rule(id))] as const);

  const form = make<HTMLFormElement>('display:flex;margin:0', 'form');
  const box = make<HTMLInputElement>(`${pill}width:${small ? 5.4 : 7.6}rem;padding:0 .85rem;font-size:1rem;user-select:text`, 'input');
  box.inputMode = 'numeric';
  box.autocomplete = 'off';
  box.placeholder = small ? 'Place' : 'Go to place';
  box.enterKeyHint = 'go';
  box.setAttribute('aria-label', 'Go to a place in the line');
  guard(box);
  form.append(box);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const typed = box.value.replace(/[\s,.]/g, '');
    if (!/^\d{1,10}$/.test(typed) || Number(typed) > LAST_PLACE) { asks.sorry(TOO_FAR(LAST_PLACE)); return; }
    box.value = '';
    box.blur();
    asks.place(Number(typed));
  });
  const edit = button('Change the rule', () => open(!shown));
  const dive = button('Dive', asks.dive);
  controls.append(row(...rules.map(([, b]) => b)), row(form, button('Next zero', asks.zero), button(small ? 'Near miss' : 'Next near miss', asks.miss), edit, dive));

  // ---- the numbers of the rule
  const sheet = make(`position:absolute;z-index:1;${small ? 'left:.5rem;right:.5rem;bottom:15.8rem' : 'right:1.5rem;bottom:7.1rem'};padding:.7rem .8rem .8rem;border-radius:1.1rem;background:${dark}/.86);border:1px solid rgb(255 255 255/.20);${text};font-size:${small ? '.9rem' : '1rem'};font-style:italic;opacity:0;visibility:hidden;transition:opacity .4s,visibility .4s`);
  sheet.setAttribute('role', 'group');
  sheet.setAttribute('aria-label', 'The numbers of the rule');
  let shown = false;
  const open = (yes: boolean) => {
    shown = yes;
    sheet.style.opacity = yes ? '1' : '0';
    sheet.style.visibility = yes ? 'visible' : 'hidden';
    if (small) card.style.opacity = yes ? '0' : '1';
    choose(edit, yes);
  };
  choose(edit, false);
  const figures: { coeffs: HTMLElement[]; init: HTMLElement[] } = { coeffs: [], init: [] };
  const build = (order: number) => {
    sheet.replaceChildren();
    for (const what of ['init', 'coeffs'] as const) {
      const head = make(`margin:${what === 'coeffs' ? '.55rem' : 0} 0 .25rem;color:rgb(255 236 190/.95)`);
      head.textContent = what === 'init' ? 'Start with' : 'Each new number is the sum of';
      const grid = make(`display:grid;grid-template-columns:repeat(${Math.min(3, order)},auto);gap:.3rem ${small ? '.3rem' : '.9rem'};justify-content:${small ? 'space-evenly' : 'start'}`);
      figures[what] = Array.from({ length: order }, (_, i) => {
        const name = what === 'init' ? `Starting number ${i + 1}` : `Times the number ${i + 1} back`;
        const cell = make('display:flex;align-items:center');
        const step = (by: number) => {
          const b = button(by > 0 ? '+' : '−', () => asks.change(what, i, by), `width:${small ? 2.1 : 2.3}rem;min-height:${small ? 2.4 : 2.3}rem;padding:0;font-style:normal;font-size:1.15rem;flex:none`);
          b.setAttribute('aria-label', `${name}, ${by > 0 ? 'up' : 'down'} one`);
          return b;
        };
        const figure = make(`min-width:${small ? 2.1 : 3.2}rem;text-align:center;font-style:normal;line-height:1.05`);
        const value = make('font-size:1.15rem');
        value.setAttribute('aria-live', 'polite');
        const note = make('font-size:.72rem;font-style:italic;color:rgb(255 255 255/.8);white-space:nowrap');
        note.textContent = what === 'init' ? `place ${i}` : `× ${i + 1} back`;
        figure.append(value, note);
        cell.append(step(-1), figure, step(1));
        grid.append(cell);
        return value;
      });
      sheet.append(head, grid);
    }
  };
  container.append(veil, tags, foot, sheet, card, controls);

  const labels = new Map<number, HTMLElement>();
  const write = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  return {
    show() {
      for (const e of [foot, card, controls]) e.style.opacity = '1';
      controls.style.visibility = 'visible';
      if (small) for (const [e, gap] of [[card, 8], [sheet, 4]] as const) e.style.bottom = `calc(4.3rem + ${controls.offsetHeight + gap}px)`;
    },
    open,
    get shown() { return shown; },
    ask() { box.focus(); },
    /** Words at the foot while the opening runs */
    count(words: string) { card.style.opacity = words ? '1' : '0'; foot.style.opacity = words ? (small ? '.35' : '.75') : '0'; write(main, words); write(side, ''); },
    read(first: string, second: string) { write(main, first); write(side, second); },
    set(id: RuleId | null, coeffs: readonly number[], init: readonly number[]) {
      for (const [r, b] of rules) choose(b, r === id);
      if (figures.coeffs.length !== coeffs.length) build(coeffs.length);
      coeffs.forEach((x, i) => write(figures.coeffs[i], signed(x)));
      init.forEach((x, i) => write(figures.init[i], signed(x)));
    },
    dived(yes: boolean) { write(dive, yes ? 'Come up' : 'Dive'); choose(dive, yes); },
    tag(shownTags: { n: number; words: string; x: number; y: number; seen: number; zero: boolean }[]) {
      for (const [n, e] of labels) if (!shownTags.some((t) => t.n === n)) { e.remove(); labels.delete(n); }
      for (const { n, words, x, y, seen, zero } of shownTags) {
        let e = labels.get(n);
        if (!e) { e = make(`position:absolute;left:0;top:0;white-space:nowrap;line-height:1;padding:.28em .6em;border-radius:9em;background:${dark}/.62);font-size:${small ? '.95rem' : '1.15rem'}`, 'span'); tags.append(e); labels.set(n, e); }
        write(e, words);
        e.style.color = zero ? 'rgb(255 224 140)' : '#fff';
        e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
        e.style.opacity = seen.toFixed(2);
      }
    },
    dispose() { for (const e of [veil, tags, foot, sheet, card, controls]) e.remove(); },
  };
}

/** How far a number of the rule can be changed */
export const within = (x: number) => Math.max(-MOST, Math.min(MOST, x));
