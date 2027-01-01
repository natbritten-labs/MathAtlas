import { nameOf, ABOUT } from './words';
import type { IntPoly } from '@/lib/schemes/int-poly';

const INK = '12 9 7', PALE = '255 245 228', GOLD = '236 184 96';
const LEAST = -12, MOST = 12;
const CHOICES: IntPoly[] = [[1, 0, 1], [-2, 0, 1], [3, 0, 1], [-5, 0, 1], [-2, 0, 0, 1]];
interface Doings { choose(f: IntPoly): void; next(): void; others(): void; whole(): void }

/** Figures and controls over the picture, and the small labels that go with a tapped column */
export function createPanel(container: HTMLElement, tall: boolean, on: Doings) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };
  const text = `font-family:Georgia,serif;font-variant-numeric:lining-nums tabular-nums;color:rgb(${PALE}/.96);text-shadow:0 0 3px rgb(${INK}),0 0 11px rgb(${INK})`;
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(44rem,170vw) ${tall ? 17 : 12.5}rem at ${tall ? 50 : 47}% max(5rem,calc(7.5svh + 1.6rem)),rgb(${INK}/.86),rgb(${INK}/.74) 48%,rgb(${INK}/.28) 78%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${tall ? 19 : 12}rem;pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.94),rgb(${INK}/${tall ? '.80) 66%' : '.66) 50%'},transparent);opacity:.45;transition:opacity 1.5s`);
  for (const e of [veil, foot]) e.setAttribute('aria-hidden', 'true');

  const record = make(`position:absolute;pointer-events:none;${tall ? 'left:.8rem;right:.8rem;bottom:12.9rem;text-align:center' : 'left:4.75rem;bottom:1.3rem;max-width:32vw'};${text};opacity:0;transition:opacity 1s;line-height:1.36`);
  const main = make(`font-size:${tall ? 1.15 : 1.3}rem`), side = make(`font-style:italic;font-size:${tall ? .94 : 1}rem;color:rgb(${PALE}/.84)`);
  record.append(main, side);

  const rows = make(`position:absolute;display:flex;flex-direction:column;gap:.4rem;${tall ? 'left:.4rem;right:.4rem;bottom:4rem;align-items:center' : 'right:1.4rem;bottom:1rem;align-items:flex-end'};${text};font-style:italic;font-size:${tall ? .94 : 1}rem;opacity:0;visibility:hidden;transition:opacity 1.2s`);
  const button = (words: string, press: () => void, label = '') => {
    const b = make<HTMLButtonElement>(`min-height:2.6rem;min-width:2.6rem;padding:0 ${words.length < 2 ? .4 : tall ? .62 : .95}rem;border-radius:9rem;border:1px solid rgb(${PALE}/.24);background:rgb(${INK}/.74);color:inherit;font:inherit;white-space:nowrap;cursor:pointer;touch-action:manipulation;transition:border-color .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', press);
    return b;
  };
  const group = (name: string, all: HTMLElement[]) => {
    const g = make(`display:flex;align-items:center;justify-content:center;gap:${tall ? .3 : .4}rem`);
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    g.append(...all);
    rows.append(g);
  };
  const choices = CHOICES.map((f) => ({ f, b: button(nameOf(f), () => on.choose(f), `Equation ${nameOf(f)} equals 0`) }));
  // Any number in the place of the last one
  let now = 1;
  const ask = (to: number) => { if (to >= LEAST && to <= MOST) on.choose([to, 0, 1]); };
  const words = make(`min-width:${tall ? 4.2 : 8.6}rem;text-align:right;white-space:nowrap`, 'span');
  const slide = make<HTMLInputElement>(`width:${tall ? 8.5 : 11}rem;height:2.4rem;margin:0;accent-color:rgb(${GOLD});cursor:pointer;touch-action:pan-y`, 'input');
  slide.type = 'range';
  slide.min = `${LEAST}`;
  slide.max = `${MOST}`;
  slide.setAttribute('aria-label', 'The last number of the equation');
  slide.addEventListener('input', () => ask(+slide.value));
  const down = button('−', () => ask(now - 1), 'One less'), up = button('+', () => ask(now + 1), 'One more');
  const next = button(tall ? 'Next parting' : 'Next prime where it parts', on.next), others = button('', on.others), whole = button(tall ? 'Whole' : 'Whole chart', on.whole, 'Show the whole chart'), about = button('About', () => (card.hidden ? open() : close()));
  about.setAttribute('aria-expanded', 'false');
  group('Equation', choices.map((c) => c.b));
  group('Last number', [words, down, slide, up]);
  group('Look', [next, others, whole, about]);
  guard(rows);

  const card = make(`position:absolute;z-index:3;${tall ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.2rem' : 'right:1.4rem;bottom:10.4rem;width:30rem;max-height:calc(100% - 21rem)'};overflow:auto;padding:1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(${PALE}/.16);font:.97rem/1.46 Georgia,serif;font-variant-numeric:lining-nums;color:rgb(${PALE}/.92);touch-action:pan-y;cursor:auto`);
  card.hidden = true;
  card.tabIndex = -1;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'About this picture');
  for (const [name, said] of ABOUT) {
    const h = make(`font-style:italic;color:rgb(${GOLD});margin-top:.55rem`, 'h2'), p = make('margin:0', 'p');
    h.textContent = name;
    p.textContent = said;
    card.append(h, p);
  }
  const shut = button('Close', () => close());
  shut.style.marginTop = '.9rem';
  card.append(shut);
  guard(card);
  const escape = (e: KeyboardEvent) => { if (e.key === 'Escape' && !card.hidden) { e.stopPropagation(); close(); } };
  // Caught on the way down, since the card keeps its own key presses to itself
  document.addEventListener('keydown', escape, true);
  const open = () => { card.hidden = false; card.scrollTop = 0; about.setAttribute('aria-expanded', 'true'); card.focus({ preventScroll: true }); };
  const close = () => { card.hidden = true; about.setAttribute('aria-expanded', 'false'); about.focus({ preventScroll: true }); };

  const tags = [0, 1, 2, 3].map((i) => {
    const t = make(`position:absolute;left:0;top:0;pointer-events:none;padding:.02rem .5rem .08rem;border-radius:9rem;background:rgb(${INK}/.82);font:${i ? 1.05 : 1.15}rem/1.4 Georgia,serif;font-variant-numeric:lining-nums;color:${i ? `rgb(${GOLD})` : 'rgb(255 150 120)'};white-space:nowrap;opacity:0;transition:opacity .35s;will-change:transform`);
    t.setAttribute('aria-hidden', 'true');
    return t;
  });
  container.append(veil, foot, ...tags, record, rows, card);
  const put = (e: HTMLElement, said: string) => { if (e.textContent !== said) e.textContent = said; };
  return {
    controls() { rows.style.opacity = '1'; rows.style.visibility = 'visible'; foot.style.opacity = '1'; },
    read([first, second]: [string, string]) { put(main, first); put(side, second); record.style.opacity = '1'; },
    set(f: IntPoly, three: boolean) {
      for (const c of choices) {
        const chosen = c.f.join() === f.join();
        c.b.style.borderColor = chosen ? `rgb(${GOLD}/.95)` : `rgb(${PALE}/.24)`;
        c.b.setAttribute('aria-pressed', String(chosen));
      }
      const square = f.length === 3;
      if (square) now = f[0];
      slide.value = `${now}`;
      const name = nameOf([now, 0, 1]);
      slide.setAttribute('aria-valuetext', name);
      put(words, tall ? name : `Any: ${name}`);
      words.style.opacity = square ? '1' : '.55';
      for (const [b, off] of [[down, now <= LEAST], [up, now >= MOST]] as const) { b.setAttribute('aria-disabled', String(off)); b.style.opacity = off ? '.4' : '1'; }
      put(others, three ? 'Gold alone' : tall ? 'Add two' : 'Add silver and copper');
    },
    tag(i: number, said: string | null, x = 0, y = 0) {
      const t = tags[i];
      t.style.opacity = said === null ? '0' : '1';
      if (said === null) return;
      put(t, said);
      t.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    },
    dispose() {
      document.removeEventListener('keydown', escape, true);
      for (const e of [veil, foot, ...tags, record, rows, card]) e.remove();
    },
  };
}
