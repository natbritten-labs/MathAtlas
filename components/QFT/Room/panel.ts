/** The words and the slider at the foot of the picture, and the dark behind all the words */
export function createPanel(container: HTMLElement, small: boolean, change: (temperature: number) => void) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const shade = make('position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(38rem,100vw) 9.6rem at 50% max(7.2rem,calc(7.5svh + 3.2rem)),rgb(3 5 11/.88),rgb(3 5 11/.76) 45%,rgb(3 5 11/.36) 72%,transparent)');
  shade.setAttribute('aria-hidden', 'true');
  const foot = make('position:absolute;left:0;right:0;bottom:0;padding:5rem 1rem 4.5rem;display:flex;flex-direction:column;align-items:center;gap:.3rem;pointer-events:none;background:radial-gradient(min(25rem,98vw) 7.4rem at 50% calc(100% - 4.4rem),rgb(3 5 11/.8),rgb(3 5 11/.6) 50%,transparent);font:italic 1rem/1.4 Georgia,serif;color:rgb(255 255 255/.86);text-shadow:0 0 3px rgb(3 5 11),0 0 12px rgb(3 5 11);font-variant-numeric:lining-nums tabular-nums;text-align:center;transition:opacity 1.2s;opacity:0;visibility:hidden');
  const readout = make('text-wrap:balance');
  const row = make('display:flex;align-items:center;gap:.7rem', 'label');
  const name = make('min-width:8.2rem;text-align:right');
  const slider = make(`pointer-events:auto;cursor:pointer;width:${small ? 9 : 12}rem;height:1.8rem;accent-color:#f3a58c`, 'input') as HTMLInputElement;
  Object.assign(slider, { type: 'range', min: '0', max: '1.6', step: '0.01', value: '0.01' });
  slider.setAttribute('aria-label', 'Temperature of the table');
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) slider.addEventListener(type, (e) => e.stopPropagation());
  slider.addEventListener('input', () => change(Number(slider.value)));
  row.append(name, slider);
  foot.append(readout, row);
  container.append(shade, foot);
  let said = '';
  return {
    show() { foot.style.opacity = '1'; foot.style.visibility = 'visible'; },
    tell(pairs: number, agree: number) {
      const vortices = pairs ? `${pairs.toLocaleString('en')} ${pairs === 1 ? 'vortex' : 'vortices'} and as many ${pairs === 1 ? 'antivortex' : 'antivortices'}` : 'No vortices';
      readout.textContent = `${vortices}. Agreement ${Math.round(100 * agree)}%`;
    },
    follow(temperature: number) {
      const text = `Temperature ${temperature.toFixed(2)}`;
      if (text === said) return;
      name.textContent = said = text;
      if (document.activeElement !== slider) slider.value = String(temperature);
    },
    dispose() { shade.remove(); foot.remove(); },
  };
}
