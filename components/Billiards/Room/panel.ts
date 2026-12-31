import type { Shape } from '@/lib/billiards/light-table';

const TABLES: [Shape, string][] = [['ellipse', 'Ellipse'], ['circle', 'Circle'], ['stadium', 'Stadium']];

/** The words and the choice of table at the foot of the picture, and the dark behind all the words */
export function createPanel(container: HTMLElement, small: boolean, choose: (shape: Shape) => void) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const shade = make('position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(40rem,104vw) 10rem at 50% max(7rem,calc(7.5svh + 3rem)),rgb(4 5 8/.8),rgb(4 5 8/.62) 50%,rgb(4 5 8/.24) 78%,transparent)');
  shade.setAttribute('aria-hidden', 'true');
  const foot = make(`position:absolute;display:flex;${small ? 'left:0;right:0;bottom:4.1rem;flex-direction:column;gap:.45rem;justify-content:center' : 'left:4.5rem;right:1.5rem;bottom:1.25rem;justify-content:space-between'};align-items:center;pointer-events:none;font:italic 1rem/1.4 Georgia,serif;color:rgb(255 255 255/.86);text-shadow:0 0 3px rgb(4 5 8),0 0 12px rgb(4 5 8);text-align:center;transition:opacity 1.2s;opacity:0;visibility:hidden`);
  const readout = make('padding:.1rem .9rem;border-radius:9rem;background:rgb(4 5 8/.5)');
  readout.setAttribute('aria-live', 'polite');
  const row = make('display:flex;gap:.5rem;pointer-events:auto');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Shape of the table');
  const buttons = TABLES.map(([shape, name]) => {
    const b = make('min-height:2.75rem;padding:0 1.05rem;border-radius:9rem;border:1px solid transparent;background:rgb(4 5 8/.62);color:inherit;font:inherit;cursor:pointer;transition:border-color .3s', 'button') as HTMLButtonElement;
    b.type = 'button';
    b.textContent = name;
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', () => choose(shape));
    row.append(b);
    return { shape, b };
  });
  foot.append(readout, row);
  container.append(shade, foot);
  return {
    show() { foot.style.opacity = '1'; foot.style.visibility = 'visible'; },
    tell(words: string) { if (readout.textContent !== words) readout.textContent = words; },
    mark(shape: Shape) {
      for (const { shape: s, b } of buttons) {
        b.style.borderColor = s === shape ? 'rgb(232 200 140/.75)' : 'transparent';
        b.setAttribute('aria-pressed', String(s === shape));
      }
    },
    dispose() { shade.remove(); foot.remove(); },
  };
}
