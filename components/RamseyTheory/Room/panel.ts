import type { Goal } from '@/lib/ramsey/loom';

const INK = '13 11 12', PALE = '255 246 232', BRASS = '240 190 110';

interface Doings { people(by: number): void; goal(goal: Goal): void; random(): void; find(): void; way(): void }

/** Figures and buttons over the dark foot of the picture, and some shade behind the words */
export function createPanel(container: HTMLElement, tall: boolean, on: Doings) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const text = `font-family:Georgia,serif;font-variant-numeric:lining-nums tabular-nums;color:rgb(${PALE}/.96);text-shadow:0 0 3px rgb(${INK}),0 0 12px rgb(${INK})`;
  const hide = 'opacity:0;visibility:hidden;transition:opacity 1.2s';
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(46rem,150vw) ${tall ? 12.5 : 9.5}rem at 50% max(6.2rem,calc(7.5svh + 2.5rem)),rgb(${INK}/.80),rgb(${INK}/.56) 55%,transparent)`);
  const foot = make(`position:absolute;inset:0;pointer-events:none;background:${tall
    ? `linear-gradient(to top,rgb(${INK}/.95) 11rem,rgb(${INK}/.80) 15rem,transparent 20rem)`
    : `linear-gradient(to top,rgb(${INK}/.93) 1.5rem,rgb(${INK}/.72) 6rem,transparent 11rem)`};opacity:.55;transition:opacity 1.5s`);
  for (const e of [veil, foot]) e.setAttribute('aria-hidden', 'true');

  const card = make(`position:absolute;pointer-events:none;${tall ? 'left:0;right:0;bottom:14.3rem;text-align:center' : 'left:4.75rem;bottom:1.35rem'};${text};${hide}`);
  const main = make(`font-size:${tall ? 1.15 : 1.3}rem;line-height:1.3`);
  const below = make(`font-style:italic;font-size:${tall ? 0.92 : 1}rem;line-height:1.4;color:rgb(${PALE}/.80)`);
  card.append(main, below);

  const controls = make(`position:absolute;display:flex;flex-direction:column;gap:.4rem;${tall ? 'left:.5rem;right:.5rem;bottom:4.1rem;align-items:center' : 'right:1.5rem;bottom:1rem;align-items:flex-end'};${text};${hide}`);
  const row = (label: string) => {
    const r = make('display:flex;gap:.35rem;align-items:center');
    r.setAttribute('role', 'group');
    r.setAttribute('aria-label', label);
    controls.append(r);
    return r;
  };
  const button = (name: string, label: string, go: () => void, wide = tall ? .8 : 1) => {
    const b = make(`min-height:2.75rem;min-width:2.75rem;padding:0 ${wide}rem;border-radius:9rem;border:1px solid rgb(${BRASS}/.32);background:rgb(${INK}/.76);color:rgb(${PALE}/.96);font:italic ${tall ? .95 : 1}rem/1 Georgia,serif;white-space:nowrap;cursor:pointer;touch-action:manipulation`, 'button') as HTMLButtonElement;
    b.type = 'button';
    b.textContent = name;
    b.setAttribute('aria-label', label);
    b.addEventListener('click', go);
    return b;
  };
  const number = make('min-width:5.6rem;text-align:center;font-style:italic;font-size:1rem', 'span');
  const fewer = button('−', 'One person fewer', () => on.people(-1), .5), another = button('+', 'One person more', () => on.people(1), .5);
  const goals = ([3, 4] as Goal[]).map((g) => ({ g, b: button(g === 3 ? 'Avoid three' : 'Avoid four', `Avoid ${g === 3 ? 'three' : 'four'} people joined by one colour`, () => on.goal(g)) }));
  const people = row('People');
  const aims = tall ? row('What to avoid') : people;
  people.append(fewer, number, another);
  if (!tall) people.append(make('width:.5rem'));
  aims.append(...goals.map(({ b }) => b));
  row('The cords').append(button('String at random', 'String every cord in a random colour', on.random), button('Find one', 'Find a group joined by one colour', on.find), button('Show a way', 'Show colours that avoid it, if there are any', on.way));
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) controls.addEventListener(type, (e) => e.stopPropagation());
  container.append(veil, foot, card, controls);

  const put = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  const show = (e: HTMLElement) => { e.style.opacity = '1'; e.style.visibility = 'visible'; };
  return {
    showCard() { show(card); foot.style.opacity = '1'; },
    showControls() { show(controls); foot.style.opacity = '1'; },
    read([first, second]: [string, string]) { put(main, first); put(below, second); },
    mark(n: number, goal: Goal, least: number, most: number) {
      put(number, `${n} people`);
      for (const [b, off] of [[fewer, n <= least], [another, n >= most]] as const) {
        b.setAttribute('aria-disabled', String(off));
        b.style.opacity = off ? '.4' : '1';
      }
      for (const { g, b } of goals) {
        b.setAttribute('aria-pressed', String(g === goal));
        b.style.borderColor = `rgb(${BRASS}/${g === goal ? .95 : .32})`;
      }
    },
    dispose() { for (const e of [veil, foot, card, controls]) e.remove(); },
  };
}
