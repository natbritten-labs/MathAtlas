/** The words and the slider at the foot of the picture, and the dark behind all the words */
export function createPanel(container: HTMLElement, tall: boolean, vol: number, change: (vol: number) => void) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const shade = make('position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(40rem,104vw) 10rem at 50% max(7rem,calc(7.5svh + 3rem)),rgb(6 5 7/.82),rgb(6 5 7/.66) 50%,rgb(6 5 7/.26) 78%,transparent)');
  shade.setAttribute('aria-hidden', 'true');
  const foot = make(`position:absolute;display:flex;${tall ? 'left:0;right:0;bottom:4.1rem;flex-direction:column;gap:.1rem;justify-content:center;text-align:center' : 'left:4.5rem;right:1.75rem;bottom:1.1rem;justify-content:space-between;text-align:left'};align-items:center;pointer-events:none;font:italic 1rem/1.4 Georgia,serif;color:rgb(255 246 232/.88);text-shadow:0 0 3px rgb(6 5 7),0 0 12px rgb(6 5 7);font-variant-numeric:lining-nums tabular-nums;transition:opacity 1.2s;opacity:0;visibility:hidden`);
  const readout = make('padding:.2rem .9rem;border-radius:1rem;background:rgb(6 5 7/.5)');
  const lines = [make(''), make('color:rgb(255 222 160/.95)')];
  readout.append(...lines);
  const row = make('display:flex;align-items:center;gap:.6rem;padding:0 .9rem;border-radius:9rem;background:rgb(6 5 7/.5)', 'label');
  const name = make('white-space:nowrap');
  name.textContent = 'Restlessness of the price';
  const slider = make(`pointer-events:auto;cursor:pointer;width:${tall ? 8 : 9}rem;height:2.6rem;accent-color:#d9a35c`, 'input') as HTMLInputElement;
  Object.assign(slider, { type: 'range', min: '0.12', max: '0.45', step: '0.01', value: String(vol) });
  slider.setAttribute('aria-label', 'Restlessness of the price, called volatility');
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) slider.addEventListener(type, (e) => e.stopPropagation());
  slider.addEventListener('input', () => change(Number(slider.value)));
  row.append(name, slider);
  foot.append(readout, row);
  container.append(shade, foot);
  return {
    show() { foot.style.opacity = '1'; foot.style.visibility = 'visible'; },
    tell(words: [string, string]) { words.forEach((w, i) => { if (lines[i].textContent !== w) lines[i].textContent = w; }); },
    dispose() { shade.remove(); foot.remove(); },
  };
}
