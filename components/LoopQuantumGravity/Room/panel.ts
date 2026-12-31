import { area, count, likeness, power } from './words';

export interface PanelEvents {
  /** Both run from 0 to 1 */
  size(share: number): void;
  distance(share: number): void;
}

const INK = '3 5 12';
const INSET = 8; // pixels from the end of a slider to its first place, as in a browser's own

/** A scale, the count of crossings and two sliders at the foot of the picture, and the dark behind the words */
export function createPanel(container: HTMLElement, tall: boolean, bar: number, events: PanelEvents) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  // The figures stand on quiet ground: the foot of the picture sinks into the dark, most of all under them
  const ground = tall
    ? `linear-gradient(to top,rgb(${INK}/.97) 11.5rem,rgb(${INK}/.86) 14.5rem,rgb(${INK}/.35) 18rem,transparent 21rem)`
    : `linear-gradient(to top,rgb(${INK}/.93) 3rem,rgb(${INK}/.72) 5.5rem,rgb(${INK}/.2) 8.5rem,transparent 11rem)`;
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:${ground},radial-gradient(min(46rem,130vw) 10.5rem at 50% max(7rem,calc(7.5svh + 3rem)),rgb(${INK}/.84),rgb(${INK}/.7) 50%,rgb(${INK}/.26) 78%,transparent)`);
  shade.setAttribute('aria-hidden', 'true');
  const foot = make(`position:absolute;display:flex;pointer-events:none;${tall ? 'left:1.25rem;right:1.25rem;bottom:4.1rem;flex-direction:column;gap:.5rem' : 'left:4.75rem;right:1.9rem;bottom:1.15rem;justify-content:space-between;align-items:flex-end'};font:italic 1rem/1.4 Georgia,serif;font-variant-numeric:lining-nums tabular-nums;color:rgb(228 236 250/.9);text-shadow:0 0 4px rgb(${INK}),0 0 12px rgb(${INK})`);

  const read = make('transition:opacity .8s;opacity:0');
  read.setAttribute('aria-hidden', 'true');
  const scale = make(`transition:opacity .5s;display:flex;align-items:center;column-gap:.65rem;white-space:nowrap;${tall ? 'flex-wrap:wrap' : ''}`);
  const rule = make(`width:${Math.round(bar)}px;height:7px;border:solid rgb(214 226 250/.75);border-width:0 1px 1px;flex:none`);
  const [metres, like] = [make('font-size:1.1rem'), make(`font-size:.9rem;opacity:.8${tall ? ';width:100%' : ''}`)];
  scale.append(rule, metres, like);
  const sum = make('white-space:nowrap;color:rgb(255 208 128);font-size:1.1rem;transition:opacity .5s;min-height:1.55rem');
  read.append(scale, sum);

  const controls = make(`display:flex;gap:${tall ? '1.4rem' : '1.8rem'};transition:opacity 1.2s;opacity:0;visibility:hidden`);
  const sliders = ([['Size of the sheet', 'size'], ['Distance', 'distance']] as const).map(([words, name]) => {
    const label = make(`display:flex;pointer-events:auto;${tall ? 'flex:1;flex-direction:column' : 'align-items:center;gap:.8rem'};white-space:nowrap`, 'label');
    // The browser's own slider does the work, unseen, over a thin line and a small handle
    const track = make(`position:relative;flex:none;width:${tall ? '100%' : 'clamp(6rem,10vw,9rem)'};height:2.5rem;border-radius:.4rem;outline-offset:2px`);
    const colour = name === 'size' ? '255 208 128' : '196 214 246';
    const rail = make(`position:absolute;left:${INSET}px;right:${INSET}px;top:50%;height:1px;background:rgb(228 236 250/.4)`);
    const filled = make(`position:absolute;left:${INSET}px;top:50%;height:1px;background:rgb(${colour}/.95)`);
    const knob = make(`position:absolute;top:calc(50% - 4.5px);width:10px;height:10px;margin-left:-5px;border-radius:10px;background:rgb(${colour})`);
    const input = make('position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer;touch-action:pan-y', 'input') as HTMLInputElement;
    Object.assign(input, { type: 'range', min: '0', max: '1000', step: name === 'size' ? '10' : '20' });
    input.addEventListener('focus', () => { if (input.matches(':focus-visible')) track.style.outline = '2px solid rgb(255 255 255/.6)'; });
    input.addEventListener('blur', () => { track.style.outline = ''; });
    track.append(rail, filled, knob, input);
    label.append(words, track);
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) label.addEventListener(type, (e) => e.stopPropagation());
    const show = () => {
      const share = Number(input.value) / 1000;
      knob.style.left = `calc(${INSET}px + ${share} * (100% - ${2 * INSET}px))`;
      filled.style.width = `calc(${share} * (100% - ${2 * INSET}px))`;
    };
    input.addEventListener('input', () => { show(); events[name](Number(input.value) / 1000); });
    controls.append(label);
    return { input, show };
  });
  foot.append(read, controls);
  container.append(shade, foot);
  const set = (e: HTMLElement, text: string) => { if (e.textContent !== text) e.textContent = text; };
  const [size, distance] = sliders.map((x) => x.input);
  return {
    showRead() { read.style.opacity = '1'; },
    showControls() { controls.style.opacity = '1'; controls.style.visibility = 'visible'; },
    /** The bar is this many metres long, as a power of ten */
    scale(exponent: number) {
      const n = Math.max(-34, Math.round(exponent));
      // Close to a single crossing the bar would no longer be true, so it goes
      scale.style.opacity = exponent < -34.02 ? '0' : '1';
      set(metres, `${power(n === 0 ? 0 : n)} m`);
      set(like, likeness(n));
      distance.setAttribute('aria-valuetext', `The scale bar stands for ten to the power ${n} metres, ${likeness(n)}`);
    },
    crossings(n: number | null) {
      sum.style.opacity = n === null ? '0' : '1';
      if (n === null) return;
      set(sum, `${count(n)} = ${area(n)} Planck areas`);
      size.setAttribute('aria-valuetext', `${count(n)}, ${area(n)} Planck areas`);
    },
    place(sizeShare: number, distanceShare: number) {
      size.value = String(Math.round(sizeShare * 1000));
      distance.value = String(Math.round(distanceShare * 1000));
      sliders.forEach((x) => x.show());
    },
    dispose() { shade.remove(); foot.remove(); },
  };
}
