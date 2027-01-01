import { FINEST } from '@/lib/kakeya/fan';
import { NOTE } from './words';

const INK = '9 4 4';
const GOLD = 'rgb(232 178 100)';

export type Shape = 'circle' | 'deltoid' | 'one' | 'two';
interface Doings { shape(which: Shape): void; cuts(k: number): void; slide(share: number): void }

const BUTTONS: [Shape, string][] = [['circle', 'Circle'], ['deltoid', 'Deltoid'], ['one', 'One fan'], ['two', 'Two fans']];

/** The figures, the two sliders and the buttons at the foot of the picture, and a quiet dark behind all the words */
export function createPanel(container: HTMLElement, tall: boolean, on: Doings) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(42rem,130vw) ${tall ? 12 : 10}rem at 50% max(7rem,calc(7.5svh + 3rem)),rgb(${INK}/.78),rgb(${INK}/.5) 55%,transparent)`);
  const floor = make(`position:absolute;inset:0;pointer-events:none;background:linear-gradient(to top,${tall ? `rgb(${INK}/.94) 10rem,rgb(${INK}/.7) 13rem,transparent 17rem` : `rgb(${INK}/.86) 1.5rem,rgb(${INK}/.55) 5rem,transparent 9rem`});transition:opacity 1.2s;opacity:0`);
  for (const e of [veil, floor]) e.setAttribute('aria-hidden', 'true');
  const text = `font-family:Georgia,serif;font-variant-numeric:lining-nums tabular-nums;color:rgb(255 240 224/.95);text-shadow:0 0 3px rgb(${INK}),0 0 12px rgb(${INK})`;
  const hidden = 'transition:opacity 1.2s;opacity:0;visibility:hidden';
  const figures = make(`position:absolute;pointer-events:none;${tall ? 'left:0;right:0;bottom:12.4rem;text-align:center' : 'left:4.75rem;bottom:1.05rem'};${text};${hidden}`);
  const main = make('font-size:1.15rem;line-height:1.35');
  const below = make('font-style:italic;font-size:.95rem;line-height:1.35;color:rgb(255 240 224/.76)');
  const note = make('font-style:italic;font-size:.82rem;line-height:1.35;color:rgb(255 240 224/.62)');
  note.textContent = NOTE;
  figures.append(main, below, note);

  const controls = make(`position:absolute;display:flex;${tall ? 'left:1.2rem;right:1.2rem;bottom:4.2rem;flex-direction:column;align-items:center;gap:.35rem' : 'right:1.6rem;bottom:1.1rem;flex-direction:column;align-items:stretch;gap:.3rem'};${text};font-style:italic;${hidden}`);
  const sliders = make(`display:grid;grid-template-columns:auto 1fr 2.4rem;align-items:center;column-gap:.7rem;${tall ? 'width:100%;max-width:23rem' : ''};font-size:.95rem`);
  const slider = (name: string, max: number, step: number, go: (x: number) => void) => {
    const label = make('white-space:nowrap', 'label') as HTMLLabelElement;
    label.textContent = name;
    const input = make(`width:100%;height:${tall ? 2.5 : 1.75}rem;margin:0;accent-color:${GOLD};cursor:pointer;touch-action:pan-y`, 'input') as HTMLInputElement;
    Object.assign(input, { type: 'range', min: max === 1 ? '0' : '1', max: `${max}`, step: `${step}`, id: `kakeya-${name.toLowerCase()}` });
    label.htmlFor = input.id;
    const much = make(`text-align:right;font-style:normal;color:${GOLD}`, 'span');
    much.setAttribute('aria-hidden', 'true');
    input.addEventListener('input', () => go(+input.value));
    sliders.append(label, input, much);
    return { input, much };
  };
  const cuts = slider('Blades', FINEST, 1, on.cuts);
  const slide = slider('Slide', 1, 0.005, on.slide);
  const row = make('display:flex;gap:.4rem');
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Where the needle turns');
  const buttons = BUTTONS.map(([shape, name]) => {
    const b = make(`min-height:2.75rem;padding:0 ${tall ? .72 : 1.05}rem;border-radius:9rem;border:1px solid rgb(232 178 100/.3);background:rgb(${INK}/.72);color:rgb(255 240 224/.95);font:italic 1rem/1 Georgia,serif;white-space:nowrap;cursor:pointer;touch-action:manipulation`, 'button') as HTMLButtonElement;
    b.type = 'button';
    b.textContent = name;
    b.addEventListener('click', () => on.shape(shape));
    row.append(b);
    return b;
  });
  controls.append(sliders, row);
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) controls.addEventListener(type, (e) => e.stopPropagation());
  container.append(veil, floor, figures, controls);

  const put = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  const show = (e: HTMLElement) => { floor.style.opacity = e.style.opacity = '1'; e.style.visibility = 'visible'; };
  return {
    showFigures: () => show(figures),
    showControls: () => show(controls),
    tell(first: string, second: string) { put(main, first); put(below, second); },
    set(k: number, share: number) {
      if (+cuts.input.value !== k) cuts.input.value = `${k}`;
      cuts.input.setAttribute('aria-valuetext', `${2 ** k} blades`);
      put(cuts.much, `${2 ** k}`);
      if (Math.abs(+slide.input.value - share) > 0.004) slide.input.value = `${share}`;
      const percent = `${Math.round(100 * share)}%`;
      slide.input.setAttribute('aria-valuetext', percent);
      put(slide.much, percent);
    },
    mark(which: Shape) {
      BUTTONS.forEach(([shape], i) => {
        buttons[i].setAttribute('aria-pressed', String(shape === which));
        buttons[i].style.borderColor = shape === which ? 'rgb(240 190 116/.95)' : 'rgb(232 178 100/.3)';
      });
    },
    dispose() { for (const e of [veil, floor, figures, controls]) e.remove(); },
  };
}
