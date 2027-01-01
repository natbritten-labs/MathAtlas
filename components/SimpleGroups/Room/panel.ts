import { ROTATION_CLASSES, type RotationKind } from '@/lib/simple-groups/icosahedral';
import { createBeads } from './beads';
import { ABOUT, FAMILIES } from './words';

const INK = '13 7 6', PALE = '255 247 236', ACCENT = '236 190 122';
export type Mode = 'one' | 'all' | 'split';
interface Doings { turn(kind: RotationKind): void; mode(to: Mode): void; family(i: number): void }

/** Words, beads and controls over the picture */
export function createPanel(container: HTMLElement, tall: boolean, calm: boolean, on: Doings) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };
  const text = `font-family:Georgia,serif;font-variant-numeric:lining-nums tabular-nums;color:rgb(${PALE}/.96);text-shadow:0 0 3px rgb(${INK}),0 0 11px rgb(${INK})`;
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(50rem,170vw) ${tall ? 14 : 10.5}rem at 50% max(6rem,calc(7.5svh + 2.3rem)),rgb(${INK}/.80),rgb(${INK}/.55) 55%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${tall ? 18 : 11}rem;pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.95),rgb(${INK}/${tall ? '.72) 62%' : '.62) 48%'},transparent);opacity:0;transition:opacity 1.5s`);
  for (const e of [veil, foot]) e.setAttribute('aria-hidden', 'true');

  const record = make(`position:absolute;pointer-events:none;${tall ? 'left:.8rem;right:.8rem;bottom:10.1rem;display:flex;gap:.9rem;align-items:center;justify-content:center' : 'left:4.75rem;bottom:1.25rem;width:min(22rem,30vw)'};${text};opacity:0;transition:opacity .8s;line-height:1.36`);
  const beads = createBeads(calm);
  beads.svg.style.cssText = `display:block;flex:none;width:${tall ? 8.8 : 11.2}rem;margin:0 0 ${tall ? 0 : '.55rem -.35rem'};filter:drop-shadow(0 2px 5px rgb(0 0 0/.7))`;
  const main = make(`font-size:${tall ? 1 : 1.2}rem`), side = make(`font-style:italic;font-size:${tall ? .88 : 1}rem;color:rgb(${PALE}/.82)`), both = make('');
  both.append(main, side);
  record.append(beads.svg, both);

  const sum = make(`position:absolute;left:0;right:0;bottom:${tall ? 10.1 : 5.3}rem;text-align:center;pointer-events:none;${text};opacity:0;transition:opacity .5s;line-height:1.3`);
  sum.setAttribute('aria-live', 'polite');
  const total = make(`font-size:${tall ? 1.6 : 2.3}rem`), says = make(`font-style:italic;font-size:${tall ? .95 : 1.05}rem;color:rgb(${PALE}/.84)`);
  sum.append(total, says);

  const button = (words: string, press: () => void) => {
    const b = make<HTMLButtonElement>(`min-height:2.6rem;min-width:2.6rem;padding:0 ${tall ? .75 : .95}rem;border-radius:9rem;border:1px solid rgb(${PALE}/.24);background:rgb(${INK}/.72);color:inherit;font:inherit;white-space:nowrap;cursor:pointer;touch-action:manipulation;transition:border-color .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    return b;
  };
  const rows = make(`position:absolute;display:flex;flex-direction:column;gap:${tall ? .35 : .45}rem;${tall ? 'left:.3rem;right:.3rem;bottom:4.1rem;align-items:center' : 'right:1.4rem;bottom:1rem;align-items:flex-end'};${text};font-style:italic;font-size:${tall ? .93 : 1}rem;opacity:0;visibility:hidden;transition:opacity 1.2s`);
  const group = (name: string, all: HTMLElement[]) => {
    const g = make('display:flex;align-items:center;justify-content:center;gap:.4rem');
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    g.append(...all);
    rows.append(g);
  };
  let mode: Mode = 'one';
  const all = button('All sixty', () => on.mode(mode === 'all' ? 'one' : 'all')), split = button('Try to split it', () => on.mode(mode === 'split' ? 'one' : 'split'));
  const ask = button('About', () => (card.hidden ? open() : close()));
  ask.setAttribute('aria-expanded', 'false');
  const word = make('margin-right:.2rem', 'span');
  word.textContent = 'Turn it by';
  group('Turn the jewel', [word, button('a half', () => on.turn('edge')), button('a third', () => on.turn('vertex')), button('a fifth', () => on.turn('face72'))]);
  group('Views', [all, split, ask]);
  guard(rows);

  // One switch for each family, under its own niche when there is room
  const families = make(`position:absolute;${tall ? 'left:.3rem;right:.3rem;bottom:14.6rem;display:flex;justify-content:center;gap:.25rem' : 'inset:0'};pointer-events:none;${text};opacity:0;visibility:hidden;transition:opacity .8s`);
  families.setAttribute('role', 'group');
  families.setAttribute('aria-label', 'Families of like turns');
  const switches = ROTATION_CLASSES.map(({ members }, i) => {
    const b = make<HTMLButtonElement>(`${tall ? 'flex:0 1 auto;min-width:4.1rem;padding:.2rem .3rem' : 'position:absolute;left:0;top:0;min-width:5.6rem;padding:.2rem .9rem .3rem'};border-radius:1.1rem;border:1px solid transparent;background:rgb(${INK}/.55);color:inherit;font:inherit;line-height:1.15;cursor:pointer;touch-action:manipulation;transition:border-color .25s,background .25s,color .25s`, 'button');
    b.type = 'button';
    const n = make(`font-size:${tall ? 1.15 : 1.4}rem`, 'span'), name = make(`display:block;font-style:italic;font-size:${tall ? .78 : .92}rem;opacity:.85;white-space:nowrap`, 'span');
    n.textContent = `${members.length}`;
    name.textContent = FAMILIES[i];
    b.append(n, name);
    b.addEventListener('click', () => on.family(i));
    families.append(b);
    return b;
  });
  guard(families);

  const card = make(`position:absolute;z-index:3;${tall ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.2rem' : 'right:1.4rem;bottom:7.6rem;width:29rem;max-height:calc(100% - 9.4rem)'};overflow:auto;padding:1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(${PALE}/.16);font:.97rem/1.46 Georgia,serif;font-variant-numeric:lining-nums;color:rgb(${PALE}/.92);touch-action:pan-y;cursor:auto`);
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
  const escape = (e: KeyboardEvent) => { if (e.key === 'Escape' && !card.hidden) { e.stopPropagation(); close(); } };
  // Caught on the way down, since the card keeps its own key presses to itself
  document.addEventListener('keydown', escape, true);
  const open = () => { card.hidden = false; card.scrollTop = 0; ask.setAttribute('aria-expanded', 'true'); card.focus({ preventScroll: true }); };
  const close = () => { card.hidden = true; ask.setAttribute('aria-expanded', 'false'); ask.focus({ preventScroll: true }); };
  container.append(veil, foot, record, sum, rows, families, card);

  const put = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  const chosen = (b: HTMLElement, yes: boolean) => { b.style.borderColor = yes ? `rgb(${ACCENT}/.95)` : `rgb(${PALE}/.24)`; b.setAttribute('aria-pressed', String(yes)); };
  return {
    controls() { rows.style.opacity = '1'; rows.style.visibility = 'visible'; foot.style.opacity = '1'; },
    mode(to: Mode) {
      mode = to;
      chosen(all, to === 'all');
      chosen(split, to === 'split');
    },
    beads(before: readonly number[], to: readonly number[], [first, second]: [string, string]) {
      beads.set(before, to);
      put(main, first);
      put(side, second);
      record.style.opacity = '1';
      foot.style.opacity = '1';
    },
    noBeads() { record.style.opacity = '0'; },
    sum(words: string, verdict: string) { put(total, words); put(says, verdict); sum.style.opacity = words ? '1' : '0'; if (words) foot.style.opacity = '1'; },
    /** Show the families, which can be switches or just names */
    families(seen: boolean, live: boolean, chosen: readonly number[]) {
      families.style.opacity = seen ? '1' : '0';
      families.style.visibility = seen ? 'visible' : 'hidden';
      switches.forEach((b, i) => {
        const yes = live && chosen.includes(i);
        b.disabled = !live;
        b.style.pointerEvents = live ? 'auto' : 'none';
        b.style.borderColor = live ? `rgb(${yes ? ACCENT : PALE}/${yes ? .95 : .26})` : 'transparent';
        b.style.background = yes ? 'rgb(74 42 18/.86)' : `rgb(${INK}/.55)`;
        b.setAttribute('aria-pressed', String(yes));
      });
    },
    /** Hang a switch under its niche */
    under(i: number, x: number, y: number) { if (!tall) switches[i].style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translateX(-50%)`; },
    dispose() {
      document.removeEventListener('keydown', escape, true);
      for (const e of [veil, foot, record, sum, rows, families, card]) e.remove();
    },
  };
}
