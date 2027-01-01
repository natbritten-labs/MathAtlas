import { MEETINGS, type Meeting, PACE, THICKNESS } from './words';

interface Controls { meet(m: Meeting): void; thickness(i: number): void; pace(i: number): void; shoot(on: boolean): void; again(): void }

/** How the water is doing, and the choice of meetings, at the foot of the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const ink = '3 16 36';
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:linear-gradient(to top,rgb(${ink}/.62),${small ? `rgb(${ink}/.70) 11rem,transparent 17rem` : `rgb(${ink}/.36) 5.5rem,transparent 9rem`}),radial-gradient(min(46rem,135vw) 10.5rem at 50% max(7rem,calc(7.5svh + 3rem)),rgb(${ink}/.42),rgb(${ink}/.28) 50%,rgb(${ink}/.07) 80%,transparent)`);
  shade.setAttribute('aria-hidden', 'true');
  const foot = make(`position:absolute;display:flex;${small ? 'left:0;right:0;bottom:4.3rem;flex-direction:column;gap:.5rem;align-items:center;text-align:center' : 'left:4.75rem;right:1.6rem;bottom:1.15rem;justify-content:space-between;align-items:flex-end'};pointer-events:none;font:italic ${small ? '.92rem' : '1rem'}/1.4 Georgia,serif;color:rgb(255 255 255/.93);text-shadow:0 0 3px rgb(${ink}),0 0 12px rgb(${ink})`);
  const facts = make(`font-variant-numeric:tabular-nums lining-nums;transition:opacity .9s;opacity:0${small ? ';display:flex;gap:1rem' : ''}`);
  const energy = make('');
  const spin = make('');
  facts.append(energy, spin);
  const box = make(`display:flex;flex-direction:column;gap:.45rem;align-items:${small ? 'center' : 'flex-end'};opacity:0;visibility:hidden;transition:opacity 1.1s`);
  const row = (name: string) => {
    const r = make(`display:flex;gap:${small ? '.3rem' : '.4rem'};align-items:center;white-space:nowrap`);
    r.setAttribute('role', 'group');
    r.setAttribute('aria-label', name);
    box.append(r);
    return r;
  };
  const button = (words: string, act: () => void) => {
    const b = make<HTMLButtonElement>(`min-height:2.75rem;padding:0 ${small ? '.52rem' : '1rem'};${small ? 'font-size:.84rem;' : ''};border-radius:9rem;border:1px solid rgb(255 255 255/.22);background:rgb(${ink}/.62);color:inherit;font-family:inherit;font-style:inherit;${small ? '' : 'font-size:inherit;'}cursor:pointer;pointer-events:auto;transition:border-color .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', act);
    return b;
  };
  const first = row('How the rings meet');
  const meetings = MEETINGS.map((m) => button(m, () => on.meet(m)));
  first.append(...meetings);
  // Each of these goes on to its next choice
  const cycle = <T extends string>(choices: readonly T[], words: (c: T) => string, act: (i: number) => void) => {
    let at = 0;
    const b = button('', () => { set((at + 1) % choices.length); act(at); });
    const set = (i: number) => { at = i; b.textContent = words(choices[i]); };
    return { b, set };
  };
  const water = cycle(THICKNESS, (c) => `Water: ${c}`, on.thickness);
  const time = cycle(PACE, (c) => `Time: ${c}`, on.pace);
  const hand = cycle(['shoots', 'turns'], (c) => `Drag ${c}`, (i) => on.shoot(i === 0));
  hand.set(0);
  row('Water, time and touch').append(water.b, time.b, hand.b, button('Again', on.again));
  foot.append(facts, box);
  // While you draw a ring: where it begins, and where it will go
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;transition:opacity .35s';
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke-width', '2');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  svg.append(path);
  container.append(shade, svg, foot);

  const set = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  return {
    showFacts(shown: boolean) { facts.style.opacity = shown ? '1' : '0'; },
    showControls() { box.style.opacity = '1'; box.style.visibility = 'visible'; },
    tell(left: number, fastest: number) {
      set(energy, `Energy left ${Math.round(100 * left)}%`);
      set(spin, `${small ? 'Top spin' : 'Fastest spin'} ${fastest.toFixed(1)}× the start`);
    },
    meeting(m: Meeting) {
      meetings.forEach((b, i) => { b.style.borderColor = MEETINGS[i] === m ? 'rgb(196 181 253/.9)' : 'rgb(255 255 255/.22)'; b.setAttribute('aria-pressed', String(MEETINGS[i] === m)); });
    },
    thickness: water.set,
    pace: time.set,
    aim(line: string | null, colour = '') {
      if (line) { path.setAttribute('d', line); path.setAttribute('stroke', colour); }
      svg.style.opacity = line ? '1' : '0';
    },
    dispose() { shade.remove(); svg.remove(); foot.remove(); },
  };
}
