/** The reading of the chosen star, the slider for the latitude, the button for the globe, and names beside things in the picture */
export function createPanel(container: HTMLElement, small: boolean, start: number, onLatitude: (value: number) => void, onGlobe: () => void) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const text = 'font-family:Georgia,serif;color:rgb(255 255 255/.88);text-shadow:0 0 3px rgb(4 5 12),0 0 14px rgb(4 5 12)';
  const shade = make('position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(42rem,120vw) 9.5rem at 50% max(6.4rem,calc(7.5svh + 2.5rem)),rgb(4 5 12/.62),rgb(4 5 12/.42) 55%,transparent)');
  shade.setAttribute('aria-hidden', 'true');

  const card = make(`position:absolute;pointer-events:none;${small ? 'left:0;right:0;bottom:7.35rem;text-align:center' : 'left:4.75rem;bottom:1.4rem'};${text};opacity:0;transition:opacity 1s`);
  const main = make(`font-size:${small ? '1.05rem' : '1.3rem'};line-height:1.35;font-variant-numeric:lining-nums tabular-nums`);
  const date = make(`font-style:italic;font-size:${small ? '.82rem' : '.95rem'};line-height:1.35;color:rgb(255 255 255/.66);font-variant-numeric:lining-nums`);
  card.append(main, date);

  const row = make(`position:absolute;display:flex;align-items:center;${text};font-style:italic;font-size:${small ? '.95rem' : '1.05rem'};${small ? 'left:0;right:0;bottom:4.6rem;justify-content:center;gap:.7rem' : 'right:1.5rem;bottom:1.25rem;gap:1.1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Astrolabe');
  const label = make('display:flex;align-items:center;gap:.7rem;min-height:2.75rem;white-space:nowrap;font-variant-numeric:lining-nums tabular-nums', 'label');
  const words = make('', 'span');
  const slider = make(`width:${small ? '6.6rem' : '9rem'};height:2.75rem;accent-color:rgb(240 190 110);cursor:pointer;touch-action:pan-y`, 'input') as HTMLInputElement;
  slider.type = 'range';
  [slider.min, slider.max, slider.step, slider.value] = ['25', '60', '1', `${start}`];
  slider.setAttribute('aria-label', 'Latitude, degrees north');
  label.append(words, slider);
  const button = make(`min-height:2.75rem;padding:0 1rem;border-radius:9rem;border:1px solid transparent;background:rgb(4 5 12/.55);color:inherit;font:inherit;cursor:pointer;transition:border-color .3s;white-space:nowrap`, 'button') as HTMLButtonElement;
  button.type = 'button';
  button.textContent = small ? 'The globe' : 'See the globe';
  for (const e of [label, button]) for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) e.addEventListener(type, (event) => event.stopPropagation());
  slider.addEventListener('input', () => onLatitude(+slider.value));
  button.addEventListener('click', onGlobe);
  row.append(label, button);

  const tags = new Map<string, HTMLElement>();
  container.append(shade, card, row);
  const degrees = (value: number) => { words.textContent = `${small ? 'Lat.' : 'Latitude'} ${value}° N`; };
  degrees(start);

  return {
    show() { row.style.opacity = '1'; row.style.visibility = 'visible'; },
    latitude(value: number) { slider.value = `${value}`; degrees(value); },
    globe(on: boolean) { button.style.borderColor = on ? 'rgb(236 196 130/.75)' : 'transparent'; button.setAttribute('aria-pressed', String(on)); },
    read(star: string | null, day: string | null) {
      card.style.opacity = star || day ? '1' : '0';
      if (star !== null && main.textContent !== star) main.textContent = star;
      if (star === null && day) main.textContent = '';
      if (day && date.textContent !== day) date.textContent = day;
    },
    /** A name in the picture, a little to one side of a place on the screen */
    tag(name: string, x: number, y: number, seen: number, gold = false) {
      // The words on top keep their place to themselves
      const [w, h] = [container.clientWidth, container.clientHeight];
      if (y < (small ? 0.275 : 0.215) * h && x > w / 2 - 400 && x < w / 2 + 330) seen = 0;
      let e = tags.get(name);
      if (!e) {
        if (seen < 0.01) return;
        e = make(`position:absolute;left:0;top:0;pointer-events:none;${text};font-style:italic;font-size:${small ? '.85rem' : '1rem'};white-space:nowrap;color:${gold ? 'rgb(255 222 165)' : 'rgb(214 226 255)'}`, 'span');
        e.setAttribute('aria-hidden', 'true');
        e.textContent = name.split('#')[0];
        tags.set(name, e);
        container.append(e);
      }
      e.style.opacity = `${Math.min(1, Math.max(0, seen))}`;
      if (seen < 0.01) return;
      // Names keep clear of the edge of the screen
      const wide = e.offsetWidth;
      const left = x + 14 + wide > w - 6 ? x - 14 - wide : x + 14;
      e.style.transform = `translate(${left.toFixed(1)}px,${(y - 11).toFixed(1)}px)`;
    },
    dispose() { for (const e of [shade, card, row, ...tags.values()]) e.remove(); },
  };
}
