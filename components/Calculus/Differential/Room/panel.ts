interface Asks {
  ride(): void;
  aboard(): void;
  level(): void;
  two(): void;
  second(): void;
  about(): void;
  pull(by: 1 | -1): void;
  gap(share: number): void;
}

interface Tag { id: string; words: string; x: number; y: number; seen: number; colour: string }

/** The words, tags and buttons, which lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, calm: boolean, asks: Asks) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const dark = 'rgb(6 10 22';
  const text = `font-family:Georgia,serif;color:rgb(255 255 255/.96);text-shadow:0 0 3px ${dark}),0 0 10px ${dark}/.9);font-variant-numeric:lining-nums tabular-nums`;
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(52rem,160vw) ${small ? 14 : 10.5}rem at 50% max(6.4rem,calc(7.5svh + 2.6rem)),${dark}/.58),${dark}/.42) 50%,${dark}/.12) 80%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 19 : 10}rem;pointer-events:none;background:linear-gradient(to top,${dark}/.90),${dark}/.66) ${small ? 66 : 52}%,transparent);opacity:0;transition:opacity 1.2s`);
  const tags = make(`position:absolute;inset:0;overflow:hidden;pointer-events:none;${text}`);
  for (const e of [veil, foot, tags]) e.setAttribute('aria-hidden', 'true');
  const card = make(`position:absolute;pointer-events:none;${small ? 'left:1rem;right:1rem;bottom:5rem;text-align:center' : 'left:4.75rem;bottom:1.2rem;max-width:min(25rem,33vw)'};${text};opacity:0;transition:opacity .9s`);
  const main = make(`font-size:${small ? '1rem' : '1.15rem'};line-height:1.35`);
  const height = make('color:rgb(125 211 252)', 'span');
  const slope = make('color:rgb(249 168 212);margin-left:1.1em', 'span');
  main.append(height, slope);
  const side = make(`font-style:italic;font-size:${small ? '.86rem' : '.96rem'};line-height:1.35;color:rgb(226 226 240/.92)`);
  card.append(main, side);

  const controls = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.4rem;right:.4rem;bottom:4.3rem;align-items:center;gap:.3rem' : 'right:1.5rem;bottom:1rem;align-items:flex-end;gap:.35rem'};${text};font-style:italic;font-size:${small ? '.92rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1.2s`);
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'The coaster');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) e.addEventListener(type, (event) => { if (!(event instanceof KeyboardEvent && event.key === 'Escape')) event.stopPropagation(); }); };
  const pill = `min-height:${small ? 2.6 : 2.5}rem;border-radius:9rem;border:1px solid rgb(255 255 255/.30);background:${dark}/.66);color:inherit;font:inherit;`;
  const button = (words: string, press: () => void) => {
    const b = make<HTMLButtonElement>(`${pill}cursor:pointer;transition:border-color .3s;white-space:nowrap;padding:0 ${small ? '.78rem' : '.95rem'}`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const row = (...inner: HTMLElement[]) => {
    const r = make(`display:flex;flex-wrap:wrap;align-items:center;justify-content:${small ? 'center' : 'flex-end'};gap:.3rem`);
    r.append(...inner);
    return r;
  };
  const choose = (b: HTMLButtonElement, yes: boolean) => {
    b.style.borderColor = yes ? 'rgb(249 168 212)' : 'rgb(255 255 255/.30)';
    b.setAttribute('aria-pressed', String(yes));
  };
  const ride = button('Stop', asks.ride);
  const aboard = button('Aboard', asks.aboard);
  const two = button('Two points', asks.two);
  const second = button('Second curve', asks.second);
  for (const b of [aboard, two, second]) choose(b, false);
  const slider = make<HTMLInputElement>(`width:${small ? 9 : 10}rem;height:2rem;accent-color:rgb(249 168 212);cursor:pointer`, 'input');
  Object.assign(slider, { type: 'range', min: '0', max: '1', step: '0.001' });
  slider.setAttribute('aria-label', 'Distance between the two points');
  slider.addEventListener('input', () => asks.gap(Number(slider.value)));
  guard(slider);
  const apart = make('display:none;align-items:center;gap:.6rem');
  const gapWords = make('white-space:nowrap;min-width:6.4em;text-align:right', 'span');
  apart.append(gapWords, slider);
  const hills = make('white-space:nowrap;color:rgb(226 226 240/.92);margin-right:.2rem', 'span');
  hills.textContent = small ? 'Hill' : 'Nearest hill or valley';
  controls.append(row(apart), row(...(calm ? [] : [ride]), aboard, button('Level beam', asks.level)), row(two, second, button('About', asks.about)), row(hills, button('Lower', () => asks.pull(-1)), button('Raise', () => asks.pull(1))));
  if (!small) {
    // On a wide screen two rows are enough
    const [, first, next, last] = Array.from(controls.children) as HTMLElement[];
    first.append(...Array.from(next.children));
    next.remove();
    controls.insertBefore(last, first);
  }
  container.append(veil, tags, foot, card, controls);

  const labels = new Map<string, HTMLElement>();
  const write = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  const settle = () => { if (small) card.style.bottom = `calc(4.3rem + ${controls.offsetHeight + 8}px)`; };
  return {
    show() {
      for (const e of [foot, card, controls]) e.style.opacity = '1';
      controls.style.visibility = 'visible';
      settle();
    },
    read(high: string, steep: string, more: string) { write(height, high); write(slope, steep); write(side, more); },
    riding(yes: boolean) { write(ride, yes ? 'Stop' : 'Ride'); },
    aboard(yes: boolean) { choose(aboard, yes); },
    second(yes: boolean) { choose(second, yes); },
    two(gap: { share: number; words: string } | null) {
      const shown = apart.style.display !== 'none';
      if (shown !== Boolean(gap)) { apart.style.display = gap ? 'flex' : 'none'; choose(two, Boolean(gap)); settle(); }
      if (gap) { write(gapWords, gap.words); if (document.activeElement !== slider || Math.abs(Number(slider.value) - gap.share) > 0.02) slider.value = String(gap.share); }
    },
    tag(list: Tag[]) {
      for (const [id, e] of labels) if (!list.some((t) => t.id === id)) { e.remove(); labels.delete(id); }
      for (const { id, words, x, y, seen, colour } of list) {
        let e = labels.get(id);
        if (!e) { e = make(`position:absolute;left:0;top:0;white-space:nowrap;line-height:1;padding:.3em .65em;border-radius:9em;background:${dark}/.66);font-size:${small ? '.95rem' : '1.1rem'}`, 'span'); tags.append(e); labels.set(id, e); }
        write(e, words);
        const half = e.offsetWidth / 2 + 8;
        e.style.color = colour;
        e.style.transform = `translate(${Math.max(half, Math.min(container.clientWidth - half, x)).toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
        e.style.opacity = seen.toFixed(2);
      }
    },
    dispose() { for (const e of [veil, tags, foot, card, controls]) e.remove(); },
  };
}
