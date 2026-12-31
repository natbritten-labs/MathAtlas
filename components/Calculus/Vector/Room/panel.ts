import { NAMES, type Kind } from './words';

const KINDS: [Kind, string][] = [['turning', 'Turning'], ['spreading', 'Spreading']];

/** The two totals and the choice of what to add up, at the foot of the picture, and the dark behind the words */
export function createPanel(container: HTMLElement, small: boolean, choose: (kind: Kind) => void) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const ink = '5 4 10';
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:linear-gradient(to top,rgb(${ink}/.72),transparent ${small ? '12rem' : '8.5rem'}),radial-gradient(min(42rem,108vw) 8.5rem at 50% max(7rem,calc(7.5svh + 3rem)),rgb(${ink}/.62),rgb(${ink}/.45) 50%,rgb(${ink}/.16) 78%,transparent)`);
  shade.setAttribute('aria-hidden', 'true');
  const foot = make(`position:absolute;display:flex;${small ? 'left:0;right:0;bottom:4.3rem;flex-direction:column;gap:.6rem;justify-content:center;align-items:center' : 'left:4.75rem;right:1.75rem;bottom:1.3rem;justify-content:space-between;align-items:flex-end'};pointer-events:none;font:italic 1rem/1.35 Georgia,serif;color:rgb(255 255 255/.86);text-shadow:0 0 3px rgb(${ink}),0 0 12px rgb(${ink})`);
  const sums = make('display:grid;grid-template-columns:auto auto;column-gap:.9rem;align-items:baseline;transition:opacity .8s;opacity:0');
  const rows = [0, 1].map(() => {
    const name = make('opacity:.8');
    const value = make('text-align:right;font-size:1.32rem;font-variant-numeric:tabular-nums lining-nums;min-width:7.6rem;transition:opacity .6s');
    sums.append(name, value);
    return { name, value };
  });
  const row = make('display:flex;gap:.5rem;transition:opacity 1.2s;opacity:0;visibility:hidden');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'What the two totals add up');
  const buttons = KINDS.map(([kind, name]) => {
    const b = make(`min-height:2.75rem;padding:0 1.05rem;border-radius:9rem;border:1px solid transparent;background:rgb(${ink}/.62);color:inherit;font:inherit;cursor:pointer;pointer-events:auto;transition:border-color .3s`, 'button') as HTMLButtonElement;
    b.type = 'button';
    b.textContent = name;
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', () => choose(kind));
    row.append(b);
    return { kind, b };
  });
  foot.append(sums, row);
  // The running numbers would drown a screen reader, so only the finished totals are read out
  sums.setAttribute('aria-hidden', 'true');
  const aloud = make('position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)');
  aloud.setAttribute('aria-live', 'polite');
  container.append(shade, foot, aloud);
  const write = (n: number) => `${(Math.abs(n) < 0.005 ? 0 : n).toFixed(2).replace('-', '−')} m²/s`;
  const set = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  return {
    show() { row.style.opacity = '1'; row.style.visibility = 'visible'; },
    /** The totals so far. A total that has not been started is left out. */
    tell(kind: Kind, edge: number | null, inside: number | null) {
      sums.style.opacity = edge === null ? '0' : '1';
      set(rows[0].name, NAMES[kind].edge);
      set(rows[1].name, NAMES[kind].inside);
      if (edge !== null) set(rows[0].value, write(edge));
      if (inside !== null) set(rows[1].value, write(inside));
      rows[1].name.style.opacity = inside === null ? '0' : '.8';
      rows[1].value.style.opacity = inside === null ? '0' : '1';
    },
    read(kind: Kind, edge: number, inside: number) { set(aloud, `${NAMES[kind].edge}: ${write(edge)}. ${NAMES[kind].inside}: ${write(inside)}.`); },
    mark(kind: Kind) {
      for (const { kind: k, b } of buttons) {
        b.style.borderColor = k === kind ? 'rgb(240 190 130/.75)' : 'transparent';
        b.setAttribute('aria-pressed', String(k === kind));
      }
    },
    dispose() { shade.remove(); foot.remove(); aloud.remove(); },
  };
}
