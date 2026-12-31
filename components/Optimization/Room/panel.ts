export type Choice = 'hasty' | 'tidied' | 'best' | 'again';
const NAMES: [Choice, string][] = [['hasty', 'Hasty'], ['tidied', 'Tidied'], ['best', 'Best found'], ['again', 'Start again']];

/** The length of the route, what is known about it, and the choice of route, at the foot of the picture */
export function createPanel(container: HTMLElement, small: boolean, choose: (name: Choice) => void) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const ink = '2 9 14';
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:linear-gradient(to top,rgb(${ink}/.72),${small ? `rgb(${ink}/.62) 9rem,transparent 16rem` : 'transparent 7rem'}),radial-gradient(min(40rem,130vw) 9rem at 50% max(7rem,calc(7.5svh + 3rem)),rgb(${ink}/.50),rgb(${ink}/.30) 50%,rgb(${ink}/.08) 80%,transparent)`);
  shade.setAttribute('aria-hidden', 'true');
  const foot = make(`position:absolute;display:flex;${small ? 'left:0;right:0;bottom:4.4rem;flex-direction:column;gap:.7rem;align-items:center;text-align:center' : 'left:4.75rem;right:1.75rem;bottom:1.3rem;justify-content:space-between;align-items:flex-end'};pointer-events:none;font:italic 1rem/1.4 Georgia,serif;color:rgb(255 255 255/.9);text-shadow:0 0 3px rgb(${ink}),0 0 12px rgb(${ink})`);
  const numbers = make('transition:opacity .8s;opacity:0;font-variant-numeric:tabular-nums lining-nums');
  numbers.setAttribute('aria-hidden', 'true');
  const length = make('font-size:1.15rem');
  const known = make('opacity:.75;min-height:1.4em');
  numbers.append(length, known);
  const row = make('display:flex;gap:.4rem;transition:opacity 1.2s;opacity:0;visibility:hidden');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Choose a route');
  const buttons = NAMES.map(([name, words]) => {
    const b = make(`min-height:2.75rem;padding:0 ${small ? '.72rem' : '1.05rem'};border-radius:9rem;border:1px solid transparent;background:rgb(${ink}/.62);color:inherit;font:inherit;${small ? 'font-size:.93rem;' : ''}white-space:nowrap;cursor:pointer;pointer-events:auto;transition:border-color .3s`, 'button') as HTMLButtonElement;
    b.type = 'button';
    b.textContent = words;
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', () => choose(name));
    row.append(b);
    return { name, b };
  });
  foot.append(numbers, row);
  const aloud = make('position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)');
  aloud.setAttribute('aria-live', 'polite');
  container.append(shade, foot, aloud);
  const set = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  return {
    showNumbers(on: boolean) { numbers.style.opacity = on ? '1' : '0'; },
    showChoice() { row.style.opacity = '1'; row.style.visibility = 'visible'; },
    /** Length in metres, and a line on what is known about it */
    tell(metres: number, about: string) {
      set(length, `Route: ${metres.toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} m`);
      set(known, about);
    },
    /** For a screen reader, once the route has settled */
    read() { set(aloud, `${length.textContent}. ${known.textContent}`); },
    mark(name: Choice | null) {
      for (const { name: n, b } of buttons) {
        if (n === 'again') continue;
        b.style.borderColor = n === name ? 'rgb(255 196 150/.75)' : 'transparent';
        b.setAttribute('aria-pressed', String(n === name));
      }
    },
    dispose() { shade.remove(); foot.remove(); aloud.remove(); },
  };
}
