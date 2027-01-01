import { LEAST, MOST } from './stringing';
import { ABOUT } from './words';
import type { Rule } from '@/lib/rings-and-fields/threads';

const INK = '16 11 12', PALE = '255 247 236', ACCENT = '236 190 122';
interface Doings { pegs(n: number): void; times(k: number): void; add(c: number): void; over(): void; above(): void }

/** Figures and controls over the picture, and the numbers that go with a lit thread */
export function createPanel(container: HTMLElement, tall: boolean, on: Doings) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };
  const text = `font-family:Georgia,serif;font-variant-numeric:lining-nums tabular-nums;color:rgb(${PALE}/.96);text-shadow:0 0 3px rgb(${INK}),0 0 11px rgb(${INK})`;
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(50rem,160vw) ${tall ? 14 : 11}rem at 50% max(6rem,calc(7.5svh + 2.3rem)),rgb(${INK}/.72),rgb(${INK}/.48) 55%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${tall ? 19 : 11}rem;pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.95),rgb(${INK}/${tall ? '.84) 70%' : '.72) 52%'},transparent);opacity:.35;transition:opacity 1.5s`);
  // More shade for the words while the eye is close and threads fill the picture
  const hush = make(`position:absolute;inset:0 0 auto 0;height:46%;pointer-events:none;background:linear-gradient(to bottom,rgb(${INK}/.86) 45%,transparent);opacity:0;transition:opacity 1.2s`);
  for (const e of [veil, foot, hush]) e.setAttribute('aria-hidden', 'true');

  const record = make(`position:absolute;pointer-events:none;${tall ? 'left:.8rem;right:.8rem;bottom:15rem;text-align:center' : 'left:4.75rem;bottom:1.3rem;max-width:30vw'};${text};opacity:0;transition:opacity 1s;line-height:1.36`);
  const main = make(`font-size:${tall ? 1.1 : 1.25}rem`), side = make(`font-style:italic;font-size:${tall ? .92 : 1}rem;color:rgb(${PALE}/.82)`);
  record.append(main, side);

  const rows = make(`position:absolute;display:flex;flex-direction:column;gap:${tall ? .25 : .4}rem;${tall ? 'left:.5rem;right:.5rem;bottom:4rem;align-items:center' : 'right:1.4rem;bottom:1rem;align-items:flex-end'};${text};font-style:italic;font-size:${tall ? .95 : 1}rem;opacity:0;visibility:hidden;transition:opacity 1.2s`);
  const button = (words: string, press: () => void, label = '') => {
    const b = make<HTMLButtonElement>(`min-height:2.6rem;min-width:2.6rem;padding:0 ${words.length < 2 ? .4 : tall ? .8 : .95}rem;border-radius:9rem;border:1px solid rgb(${PALE}/.24);background:rgb(${INK}/.70);color:inherit;font:inherit;white-space:nowrap;cursor:pointer;touch-action:manipulation;transition:border-color .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', press);
    return b;
  };
  const group = (name: string, all: HTMLElement[]) => {
    const g = make('display:flex;align-items:center;justify-content:center;gap:.4rem');
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    g.append(...all);
    rows.append(g);
    return g;
  };
  /** One fewer, a slider, one more */
  const dial = (name: string, label: string, [fewer, more]: [string, string], least: number, long: number, go: (to: number) => void) => {
    const words = make(`min-width:${tall ? 6.3 : name.length > 5 ? 6.6 : 4.3}rem;text-align:right;white-space:nowrap`, 'span');
    const input = make<HTMLInputElement>(`width:${tall ? 8.2 : long}rem;height:2.4rem;margin:0;accent-color:rgb(${ACCENT});cursor:pointer;touch-action:pan-y`, 'input');
    input.type = 'range';
    input.min = `${least}`;
    input.setAttribute('aria-label', label);
    let now = least, most = least;
    const ask = (to: number) => { if (to >= least && to <= most) go(to); };
    const down = button('−', () => ask(now - 1), fewer), up = button('+', () => ask(now + 1), more);
    input.addEventListener('input', () => ask(+input.value));
    return {
      all: [words, down, input, up],
      set(to: number, top: number) {
        [now, most] = [to, top];
        input.max = `${top}`;
        input.value = `${to}`;
        words.textContent = `${name} ${to}`;
        for (const [b, off] of [[down, to <= least], [up, to >= top]] as const) { b.setAttribute('aria-disabled', String(off)); b.style.opacity = off ? '.4' : '1'; }
      },
    };
  };
  const pegs = dial('Pegs', 'Number of pegs on each ring', ['One fewer peg', 'One more peg'], LEAST, 5.2, on.pegs);
  const times = dial('Multiply by', 'Multiply by', ['Multiply by one less', 'Multiply by one more'], 0, 11, on.times);
  const plus = dial('Add', 'Add', ['Add one less', 'Add one more'], 0, 5.2, on.add);
  const over = button('Turn over', on.over), above = button('From above', on.above), ask = button('About', () => (card.hidden ? open() : close()));
  ask.setAttribute('aria-expanded', 'false');
  if (tall) {
    group('Multiply', times.all);
    group('Add', plus.all);
    group('Pegs', pegs.all);
    group('Look', [over, above, ask]);
  } else {
    group('Multiply', times.all);
    group('Add and pegs', [...plus.all, ...pegs.all]);
    group('Look', [over, above, ask]);
  }
  guard(rows);

  const card = make(`position:absolute;z-index:3;${tall ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.2rem' : 'right:1.4rem;bottom:10.4rem;width:29rem;max-height:calc(100% - 23rem)'};overflow:auto;padding:1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(${PALE}/.16);font:.97rem/1.46 Georgia,serif;font-variant-numeric:lining-nums;color:rgb(${PALE}/.92);touch-action:pan-y;cursor:auto`);
  card.hidden = true;
  card.tabIndex = -1;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'About this picture');
  for (const [name, words] of ABOUT) {
    const h = make(`font-style:italic;color:rgb(${ACCENT});margin-top:.55rem`, 'h2'), p = make('margin:0', 'p');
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

  const tags = [0, 1, 2].map(() => {
    const t = make(`position:absolute;left:0;top:0;pointer-events:none;padding:.05rem .5rem .1rem;border-radius:9rem;background:rgb(${INK}/.78);font:1.15rem/1.45 Georgia,serif;font-variant-numeric:lining-nums;color:rgb(${ACCENT});opacity:0;transition:opacity .35s;will-change:transform`);
    t.setAttribute('aria-hidden', 'true');
    return t;
  });
  container.append(veil, foot, hush, ...tags, record, rows, card);
  const put = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  return {
    hush(on: boolean) { hush.style.opacity = on ? '1' : '0'; },
    record([first, second]: [string, string]) { put(main, first); put(side, second); record.style.opacity = '1'; foot.style.opacity = '.8'; },
    controls() { rows.style.opacity = '1'; rows.style.visibility = 'visible'; foot.style.opacity = '1'; },
    set({ n, k, c }: Rule, turned: boolean, high: boolean) {
      pegs.set(n, MOST);
      times.set(k, n - 1);
      plus.set(c, n - 1);
      put(over, turned ? 'Turn back' : 'Turn over');
      put(above, high ? 'From the side' : 'From above');
    },
    /** Put a number beside each end of a lit thread */
    tag(i: number, number: number | null, x = 0, y = 0) {
      const t = tags[i];
      t.style.opacity = number === null ? '0' : '1';
      if (number === null) return;
      put(t, `${number}`);
      t.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    },
    dispose() {
      document.removeEventListener('keydown', escape, true);
      for (const e of [veil, foot, hush, ...tags, record, rows, card]) e.remove();
    },
  };
}
