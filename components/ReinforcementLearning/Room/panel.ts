import { LESSONS } from './words';

/** The numbers and the buttons at the foot of the picture, and a little dark behind all the words */
export function createPanel(container: HTMLElement, small: boolean, pick: (lesson: number) => void) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const veil = make('position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(30rem,100vw) 8rem at 50% max(7.6rem,calc(7.5svh + 3.4rem)),rgb(4 6 16/.62),rgb(4 6 16/.46) 45%,rgb(4 6 16/.2) 72%,transparent),linear-gradient(to top,rgb(4 6 16/.72),rgb(4 6 16/.4) 5rem,transparent 10rem)');
  veil.setAttribute('aria-hidden', 'true');
  const foot = make(`position:absolute;left:0;right:0;bottom:${small ? '4.4rem' : '1.55rem'};padding:0 ${small ? '1rem' : '1.6rem 0 5rem'};display:flex;gap:${small ? '.45rem' : '2rem'};flex-direction:${small ? 'column' : 'row'};align-items:center;justify-content:space-between;pointer-events:none;font:italic 1rem/1.35 Georgia,serif;color:rgb(255 255 255/.86);text-shadow:0 0 3px rgb(4 6 16),0 0 12px rgb(4 6 16);font-variant-numeric:lining-nums;transition:opacity 1.2s;opacity:0;visibility:hidden`);
  const readout = make(`text-wrap:balance;${small ? 'text-align:center' : 'max-width:22rem'}`);
  readout.setAttribute('aria-live', 'polite');
  const row = make('display:flex;align-items:center;gap:.45rem;pointer-events:auto');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Practice flights the gliders have had');
  const name = make('margin-right:.15rem');
  name.textContent = small ? 'Practice' : 'Practice flights';
  const buttons = LESSONS.map((n, i) => {
    const b = make('min-width:2.8rem;padding:.3rem .75rem;border-radius:99px;border:1px solid rgb(255 255 255/.22);background:rgb(4 6 16/.45);color:inherit;font:inherit;cursor:pointer', 'button') as HTMLButtonElement;
    b.type = 'button';
    b.textContent = n.toLocaleString('en');
    b.addEventListener('click', () => pick(i));
    return b;
  });
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) row.addEventListener(type, (e) => e.stopPropagation());
  row.append(name, ...buttons);
  foot.append(readout, row);
  container.append(veil, foot);
  return {
    show() { foot.style.opacity = '1'; foot.style.visibility = 'visible'; },
    tell(text: string) { if (readout.textContent !== text) readout.textContent = text; },
    mark(lesson: number) {
      buttons.forEach((b, i) => {
        b.setAttribute('aria-pressed', String(i === lesson));
        b.style.borderColor = i === lesson ? 'rgb(255 190 110/.95)' : 'rgb(255 255 255/.22)';
      });
    },
    dispose() { veil.remove(); foot.remove(); },
  };
}
