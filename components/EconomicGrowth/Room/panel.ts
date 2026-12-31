import { ERAS } from './wood';
import { BRITAIN, COUNTRIES } from './words';

export interface Reading { year: string; place: string; income: string }

/** The year and income under the finger, the choice of tree, and where the figures come from */
export function createPanel(container: HTMLElement, small: boolean, choose: (index: number) => void, onAhead: () => void) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(44rem,112vw) 10rem at 50% max(6.6rem,calc(7.5svh + 2.7rem)),rgb(5 5 8/.74),rgb(5 5 8/.54) 50%,rgb(5 5 8/.18) 78%,transparent),linear-gradient(to top,rgb(5 5 8/.72),${small ? 'rgb(5 5 8/.5) 9rem,transparent 16rem' : 'transparent 9rem'})`);
  shade.setAttribute('aria-hidden', 'true');
  const text = 'font-family:Georgia,serif;color:rgb(255 255 255/.88);text-shadow:0 0 3px rgb(5 5 8),0 0 14px rgb(5 5 8)';

  const card = make(`position:absolute;pointer-events:none;${small ? 'left:0;right:0;bottom:7.75rem;text-align:center' : 'left:4.5rem;bottom:1.5rem;width:21rem'};${text}`);
  const live = make('transition:opacity .5s;opacity:0');
  const year = make(`font-size:${small ? '1.9rem' : '3.1rem'};line-height:1;letter-spacing:-.01em;font-variant-numeric:lining-nums tabular-nums`);
  const line = make(`font-style:italic;font-size:${small ? '.98rem' : '1.1rem'};line-height:1.35;margin-top:.25rem;font-variant-numeric:lining-nums tabular-nums`);
  live.append(year, line);
  const source = make(`font-size:.75rem;line-height:1.35;color:rgb(255 255 255/.56);margin-top:${small ? '.25rem' : '.55rem'}`);
  source.textContent = 'Income per person a year, in 2011 dollars of the same buying power. Maddison Project Database 2023.';
  card.append(live, ...(small ? [] : [source]));

  // What the colours mean: a strip of wood, with dates. Before 1750 there is only more of the dark.
  const [first, last] = [1750, 2022];
  const along = (y: number) => (100 * (y - first)) / (last - first);
  const paint = ([, c]: (typeof ERAS)[number]) => `rgb(${c.map((v) => Math.round(255 * (1.055 * (1 - Math.exp(-2.2 * v)) ** (1 / 2.4) - 0.055))).join(' ')})`;
  const scale = make(`position:relative;height:${small ? '1.35rem' : '1.55rem'};width:${small ? '15rem' : '19rem'};margin:${small ? '.35rem auto 0' : '.7rem 0 0'};font-size:.75rem;font-variant-numeric:lining-nums;color:rgb(255 255 255/.72)`);
  scale.setAttribute('role', 'img');
  scale.setAttribute('aria-label', 'Colours of the wood by year: almost black up to 1800, red-brown to 1900, copper and amber to 1950, then honey, and pale for the latest years');
  scale.append(make(`height:.4rem;border-radius:9rem;box-shadow:0 0 0 1px rgb(255 220 170/.22);background:linear-gradient(to right,${ERAS.slice(1).map((e) => `${paint(e)} ${along(e[0]).toFixed(1)}%`).join()})`));
  for (const y of [1800, 1900, 1950, 2022]) {
    const tick = make(`position:absolute;top:.5rem;left:${along(y)}%;transform:translateX(${y === last ? '-100%' : '-50%'})`);
    tick.textContent = y === 1800 ? 'to 1800' : `${y}`;
    scale.append(tick);
  }
  card.insertBefore(scale, live.nextSibling);

  const row = make(`position:absolute;display:flex;pointer-events:auto;font-style:italic;${text};${small ? 'left:0;right:0;bottom:4.7rem;justify-content:center;gap:.3rem' : 'right:1.5rem;bottom:1.25rem;gap:.3rem;justify-content:flex-end;flex-wrap:wrap;width:40rem'};transition:opacity 1.2s;opacity:0;visibility:hidden`);
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Trees');
  const button = (name: string, act: () => void) => {
    const b = make(`min-height:2.75rem;min-width:2.75rem;padding:0 ${small ? '.9rem' : '.8rem'};border-radius:9rem;border:1px solid transparent;background:rgb(5 5 8/.62);color:inherit;font:italic ${small ? '.95rem' : '1rem'}/1.35 Georgia,serif;cursor:pointer;transition:border-color .3s;white-space:nowrap`, 'button') as HTMLButtonElement;
    b.type = 'button';
    b.textContent = name;
    for (const type of ['pointerdown', 'pointermove', 'pointerup']) b.addEventListener(type, (e) => e.stopPropagation());
    // Arrows go on to the wood, from a button too
    b.addEventListener('keydown', (e) => { if (!e.key.startsWith('Arrow')) e.stopPropagation(); });
    b.addEventListener('click', act);
    return b;
  };
  let chosen = BRITAIN;
  const next = button('50 years on', onAhead);
  next.setAttribute('aria-label', 'Draw 50 more years of steady growth, at 1, 2 or 3 per cent a year');
  // A narrow screen has room for one name at a time
  const names = small ? [] : COUNTRIES.map(({ name }, i) => button(name, () => choose(i)));
  const name = small ? make('min-width:7.2rem;display:flex;align-items:center;justify-content:center;font-size:1rem') : null;
  if (name) {
    const turn = (by: number) => choose((chosen + by + COUNTRIES.length) % COUNTRIES.length);
    const [back, on] = [button('‹', () => turn(-1)), button('›', () => turn(1))];
    back.setAttribute('aria-label', 'The tree to the left');
    on.setAttribute('aria-label', 'The tree to the right');
    row.append(back, name, on, next);
  } else row.append(next, make('flex-basis:100%;height:0'), ...names);
  const foot = small ? make(`position:absolute;left:1rem;right:1rem;bottom:.35rem;text-align:center;pointer-events:none;${text};font-size:.66rem;color:rgb(255 255 255/.55)`) : null;
  if (foot) foot.textContent = '2011 dollars of equal buying power. Maddison Project Database 2023.';
  container.append(shade, card, row, ...(foot ? [foot] : []));
  const edge = (b: HTMLElement, on: boolean) => {
    b.style.borderColor = on ? 'rgb(236 196 130/.75)' : 'transparent';
    b.setAttribute('aria-pressed', String(on));
  };

  return {
    show() { row.style.opacity = '1'; row.style.visibility = 'visible'; },
    mark(index: number) {
      chosen = index;
      names.forEach((b, i) => edge(b, i === index));
      if (name) name.textContent = COUNTRIES[index].name;
    },
    /** The pace of the years ahead, or null for none */
    ahead(rate: number | null) {
      next.textContent = rate === null ? '50 years on' : small ? `At ${Math.round(100 * rate)}%` : `50 years on, at ${Math.round(100 * rate)}% a year`;
      edge(next, rate !== null);
    },
    read(reading: Reading | null) {
      live.style.opacity = reading ? '1' : '0';
      if (!reading) return;
      year.textContent = reading.year;
      line.textContent = `${reading.place}, ${reading.income}`;
    },
    /** Only the keys have it read aloud: a sliding finger would never stop talking */
    aloud(on: boolean) { live.setAttribute('aria-live', on ? 'polite' : 'off'); },
    dispose() { for (const e of [shade, card, row, foot]) e?.remove(); },
  };
}
