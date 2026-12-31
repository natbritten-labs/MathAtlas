import { discArea, SPHERE_VOLUME, stackVolume } from '@/lib/calculus/equal-slices';
import { MOST } from './show';

const make = (css: string, tag = 'div') => {
  const e = document.createElement(tag);
  e.style.cssText = css;
  return e;
};
const TEXT = 'font:italic 1rem/1.4 Georgia,serif;color:rgb(255 248 236/.9);text-shadow:0 0 3px rgb(3 4 8),0 0 12px rgb(3 4 8);font-variant-numeric:lining-nums tabular-nums;text-align:center;';

/** The sum, the slider for the number of slices, and the area of the pair */
export function createPanel(container: HTMLElement, small: boolean, count: number, change: (count: number) => void) {
  const shade = make('position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(40rem,104vw) 10rem at 50% max(7.4rem,calc(7.5svh + 3.4rem)),rgb(3 4 9/.86),rgb(3 4 9/.7) 48%,rgb(3 4 9/.3) 74%,transparent)');
  shade.setAttribute('aria-hidden', 'true');
  const foot = make(`position:absolute;left:0;right:0;bottom:0;padding:6.5rem 1rem 4.3rem;display:flex;flex-direction:column;align-items:center;gap:.1rem .5rem;pointer-events:none;background:radial-gradient(min(27rem,100vw) 7rem at 50% calc(100% - 4rem),rgb(3 4 9/.8),rgb(3 4 9/.55) 55%,transparent);${TEXT}transition:opacity .9s;opacity:0`);
  const sum = make('text-wrap:balance');
  const row = make('display:flex;align-items:center;gap:.7rem', 'label');
  const name = make('min-width:5.2rem;text-align:right');
  const slider = make(`pointer-events:auto;cursor:pointer;width:${small ? 10 : 13}rem;height:1.8rem;accent-color:#e9b271`, 'input') as HTMLInputElement;
  Object.assign(slider, { type: 'range', min: '2', max: String(MOST), step: '2', value: String(count) });
  slider.setAttribute('aria-label', 'Number of slices in each stack');
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) slider.addEventListener(type, (e) => e.stopPropagation());
  slider.addEventListener('input', () => { name.textContent = `${slider.value} slices`; change(Number(slider.value)); });
  row.style.display = 'none';
  name.textContent = `${count} slices`;
  row.append(name, slider);
  const pair = make('');
  foot.append(...(small ? [pair] : []), sum, row);
  const tags = [0, 1].map(() => make(`position:absolute;left:0;top:0;white-space:nowrap;pointer-events:none;${TEXT}opacity:0`));
  container.append(shade, foot, ...tags);
  let said = '';
  let allowed = false;
  return {
    /** What the slices of a ball of radius 1 add up to. Nothing to say when `n` is 0. */
    tell(n: number) {
      foot.style.opacity = n ? '1' : '0';
      if (!n) return;
      const text = small
        ? `${n} slices add up to ${stackVolume(n).toFixed(4)}. Ball of radius 1: ${SPHERE_VOLUME.toFixed(4)}`
        : `${allowed ? '' : `${n} slices, `}each measured at its middle height, add up to ${stackVolume(n).toFixed(4)}. The ball, of radius 1: ${SPHERE_VOLUME.toFixed(4)}`;
      if (text !== said) sum.textContent = said = text;
    },
    /** Bring out the slider. Where there is room it stands in one line with the sum. */
    allow() {
      allowed = true;
      row.style.display = 'flex';
      if (small || container.clientWidth < 940) return;
      foot.style.flexDirection = 'row';
      foot.style.justifyContent = 'center';
      foot.prepend(row);
    },
    /** Write the shared area to the left of the disc and to the right of the ring, or on a small screen under the sum */
    label(height: number, places: { x: number; y: number; shown: number }[] | null) {
      const area = discArea(height).toFixed(3);
      if (small) {
        pair.textContent = places ? `Disc ${area} = ring ${area}` : '\u00a0';
        return;
      }
      tags.forEach((tag, i) => {
        const at = places?.[i];
        tag.style.opacity = String(at?.shown ?? 0);
        if (!at) return;
        const text = `${i ? 'Ring' : 'Disc'}, area ${area}`;
        if (tag.textContent !== text) tag.textContent = text;
        const x = i ? Math.min(container.clientWidth - tag.offsetWidth - 10, at.x + 22) : Math.max(10, at.x - tag.offsetWidth - 22);
        tag.style.transform = `translate(${x.toFixed(1)}px,${(at.y - 12).toFixed(1)}px)`;
      });
    },
    dispose() { [shade, foot, ...tags].forEach((e) => e.remove()); },
  };
}
