export interface PanelEvents {
  count(n: number): void;
  wound(on: boolean): void;
  above(on: boolean): void;
}

const INK = '3 13 16';
const TEXT = `font-family:Georgia,serif;font-variant-numeric:lining-nums tabular-nums;color:rgb(255 250 240/.94);text-shadow:0 0 3px rgb(${INK}),0 0 12px rgb(${INK})`;

/** The count of turns and the buttons at the foot of the picture, and the shade behind the words */
export function createPanel(container: HTMLElement, tall: boolean, counts: readonly number[], events: PanelEvents) {
  const make = <T extends HTMLElement = HTMLElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(46rem,130vw) ${tall ? 12 : 10.5}rem at 50% max(7rem,calc(7.5svh + 3rem)),rgb(${INK}/.78),rgb(${INK}/.6) 55%,rgb(${INK}/.2) 82%,transparent)`);
  const ground = tall
    ? `linear-gradient(to top,rgb(${INK}/.96) 10rem,rgb(${INK}/.8) 13.5rem,rgb(${INK}/.3) 17rem,transparent 20rem)`
    : `linear-gradient(to top,rgb(${INK}/.9) 2.5rem,rgb(${INK}/.66) 5.2rem,rgb(${INK}/.2) 8rem,transparent 10.5rem)`;
  const foot = make(`position:absolute;inset:0;pointer-events:none;background:${ground}`);
  for (const e of [shade, foot]) e.setAttribute('aria-hidden', 'true');

  const figures = make(`position:absolute;pointer-events:none;${tall ? 'left:0;right:0;bottom:11.2rem;text-align:center' : 'left:4.75rem;bottom:1.3rem'};${TEXT};opacity:0;transition:opacity .8s`);
  figures.setAttribute('aria-hidden', 'true');
  const main = make('font-size:1.3rem;line-height:1.35');
  const side = make('font-style:italic;font-size:.98rem;line-height:1.4;color:rgb(255 250 240/.76)');
  figures.append(main, side);

  const row = make(`position:absolute;display:flex;${tall ? 'left:1rem;right:1rem;bottom:4.4rem;flex-direction:column;align-items:center;gap:.6rem' : 'right:1.5rem;bottom:1.1rem;align-items:center;gap:.7rem'};${TEXT};font-style:italic;font-size:1rem;opacity:0;visibility:hidden;transition:opacity 1s`);
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'The ribbons');
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) row.addEventListener(type, (e) => e.stopPropagation());

  const press = (b: HTMLButtonElement, on: boolean) => {
    b.setAttribute('aria-pressed', String(on));
    b.style.borderColor = on ? 'rgb(255 214 140/.95)' : 'rgb(255 255 255/.24)';
    b.style.color = on ? 'rgb(255 226 170)' : 'inherit';
  };
  const button = (words: string, wide: boolean, act: () => void) => {
    const b = make<HTMLButtonElement>(`min-height:2.75rem;${wide ? 'padding:0 1.05rem' : 'width:2.75rem;padding:0'};border-radius:9rem;border:1px solid;background:rgb(${INK}/.62);font:inherit;cursor:pointer;white-space:nowrap;transition:border-color .3s,color .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', act);
    press(b, false);
    return b;
  };

  const group = make('display:flex;align-items:center;gap:.45rem');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Number of ribbons');
  const label = make('margin-right:.3rem', 'span');
  label.textContent = 'Ribbons';
  const choices = counts.map((n) => {
    const b = button(String(n), false, () => { choose(n); events.count(n); });
    b.setAttribute('aria-label', `${n} ribbons`);
    return b;
  });
  const choose = (n: number) => choices.forEach((b, i) => press(b, counts[i] === n));
  group.append(label, ...choices);
  const switches = make('display:flex;gap:.6rem');
  const toggle = (words: string, act: (on: boolean) => void) => {
    const b = button(words, true, () => { const on = b.getAttribute('aria-pressed') !== 'true'; press(b, on); act(on); });
    return b;
  };
  const above = toggle('From above', events.above);
  switches.append(toggle('Without the trick', events.wound), above);
  row.append(group, switches);
  container.append(shade, foot, figures, row);

  const set = (e: HTMLElement, text: string) => { if (e.textContent !== text) e.textContent = text; };
  return {
    showFigures() { figures.style.opacity = '1'; },
    showControls() { row.style.opacity = '1'; row.style.visibility = 'visible'; },
    read([first, second]: [string, string]) { set(main, first); set(side, second); },
    choose,
    above(on: boolean) { press(above, on); },
    dispose() { for (const e of [shade, foot, figures, row]) e.remove(); },
  };
}
