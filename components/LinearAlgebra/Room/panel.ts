import type { Matrix } from '@/lib/linear-algebra/dense';
import { det } from '@/lib/linear-algebra/dense';
import type { Kept } from '@/lib/linear-algebra/murmuration';
import type { Named } from './words';

const NAMES: [Named, string][] = [['stretch', 'Stretch'], ['shear', 'Shear'], ['rotate', 'Rotate'], ['flatten', 'Flatten']];

/** The determinant, the eigenvalues and the choice of matrix, at the foot of the picture, and the dark behind the words */
export function createPanel(container: HTMLElement, small: boolean, choose: (name: Named) => void) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const ink = '7 12 24';
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:linear-gradient(to top,rgb(${ink}/.66),transparent ${small ? '12rem' : '8rem'}),radial-gradient(min(44rem,120vw) 9rem at 50% max(7rem,calc(7.5svh + 3rem)),rgb(${ink}/.30),rgb(${ink}/.22) 50%,rgb(${ink}/.08) 78%,transparent)`);
  shade.setAttribute('aria-hidden', 'true');
  const foot = make(`position:absolute;display:flex;${small ? 'left:0;right:0;bottom:4.3rem;flex-direction:column;gap:.6rem;justify-content:center;align-items:center' : 'left:4.75rem;right:1.75rem;bottom:1.3rem;justify-content:space-between;align-items:flex-end'};pointer-events:none;font:italic 1rem/1.35 Georgia,serif;color:rgb(255 255 255/.88);text-shadow:0 0 3px rgb(${ink}),0 0 12px rgb(${ink})`);
  const sums = make('display:grid;grid-template-columns:auto auto;column-gap:.9rem;align-items:baseline;transition:opacity .8s;opacity:0');
  const [volume, factors] = ['Volume (determinant)', 'Golden lines (eigenvalues)'].map((words, i) => {
    const name = make('opacity:.8');
    name.textContent = words;
    const value = make(`font-size:1.2rem;font-variant-numeric:tabular-nums lining-nums;white-space:nowrap;min-width:8.6rem;${i ? 'color:rgb(255 214 140)' : ''}`);
    sums.append(name, value);
    return value;
  });
  const row = make('display:flex;gap:.45rem;transition:opacity 1.2s;opacity:0;visibility:hidden');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Choose a matrix. Choose it again to apply it once more.');
  const buttons = NAMES.map(([name, words]) => {
    const b = make(`min-height:2.75rem;padding:0 ${small ? '.8rem' : '1.05rem'};border-radius:9rem;border:1px solid transparent;background:rgb(${ink}/.6);color:inherit;font:inherit;cursor:pointer;pointer-events:auto;transition:border-color .3s`, 'button') as HTMLButtonElement;
    b.type = 'button';
    b.textContent = words;
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', () => choose(name));
    row.append(b);
    return { name, b };
  });
  foot.append(sums, row);
  // The running numbers would drown a screen reader, so only the finished ones are read out
  sums.setAttribute('aria-hidden', 'true');
  const aloud = make('position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)');
  aloud.setAttribute('aria-live', 'polite');
  container.append(shade, foot, aloud);
  const write = (n: number) => (Math.abs(n) < 0.005 ? 0 : n).toFixed(2).replace('-', '−');
  const set = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  const listed = (kept: Kept) => (kept.all ? 'all the same'
    : kept.plane ? [`${write(kept.plane.factor)} (a layer)`, ...kept.lines.map((l) => write(l.factor))].join(' · ')
      : kept.lines.map((l) => write(l.factor)).join(' · '));
  return {
    showNumbers(on: boolean) { sums.style.opacity = on ? '1' : '0'; },
    showChoice() { row.style.opacity = '1'; row.style.visibility = 'visible'; },
    /** `kept` is left out while no golden line is lit */
    tell(m: Matrix, kept: Kept | null) {
      set(volume, write(det(m)));
      set(factors, kept ? listed(kept) : '\u00a0');
    },
    read(m: Matrix, kept: Kept) { set(aloud, `Volume factor, the determinant: ${write(det(m))}. Eigenvalues of the golden lines: ${listed(kept) || 'none'}.`); },
    mark(name: Named | null) {
      for (const { name: n, b } of buttons) {
        b.style.borderColor = n === name ? 'rgb(255 214 140/.75)' : 'transparent';
        b.setAttribute('aria-pressed', String(n === name));
      }
    },
    dispose() { shade.remove(); foot.remove(); aloud.remove(); },
  };
}
