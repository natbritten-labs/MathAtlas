import { SAMPLE_SIZES } from '@/lib/statistics/flamingos';

/** The words, figures and controls that lie over the picture */
export interface Controls {
  size(n: number): void;
  choose(): void;
  hundred(): void;
}

const INK = '2 40 46';

export function createPanel(container: HTMLElement, small: boolean, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = `font-family:Georgia,serif;color:rgb(255 255 255/.94);text-shadow:0 0 2px rgb(${INK}),0 0 4px rgb(${INK}),0 0 12px rgb(${INK});font-variant-numeric:lining-nums tabular-nums`;
  // Shade behind the words at the top and behind the controls, in the colour of deep water
  const head = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(44rem,130vw) ${small ? 11.5 : 9.5}rem at 50% max(6.4rem,calc(7.5svh + 2.6rem)),rgb(${INK}/.34),rgb(${INK}/.24) 55%,rgb(${INK}/.07) 82%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 16 : 9}rem;pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.88),rgb(${INK}/.66) 50%,transparent);opacity:0;transition:opacity 1s`);
  for (const e of [head, foot]) e.setAttribute('aria-hidden', 'true');

  const card = make(`position:absolute;pointer-events:none;${small ? 'left:0;right:0;bottom:10.9rem;text-align:center' : 'left:4.75rem;bottom:1.35rem'};${text};opacity:0;transition:opacity 1s`);
  const main = make(`font-size:${small ? '1.02rem' : '1.25rem'};line-height:1.35`);
  const side = make(`font-style:italic;font-size:${small ? '.82rem' : '.96rem'};line-height:1.4;color:rgb(255 255 255/.80)`);
  card.append(main, side);

  const row = make(`position:absolute;display:flex;align-items:center;${small ? 'left:1rem;right:1rem;bottom:4.35rem;flex-direction:column;gap:.15rem' : 'right:1.5rem;bottom:1.15rem;gap:1.3rem'};${text};font-style:italic;font-size:${small ? '.92rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'Sampling');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) e.addEventListener(type, (event) => event.stopPropagation()); };

  const label = make<HTMLLabelElement>(`display:flex;${small ? 'align-items:center;gap:.8rem' : 'flex-direction:column;align-items:center'}`, 'label');
  const words = make('white-space:nowrap;min-width:8.6rem;text-align:center', 'span');
  const slider = make<HTMLInputElement>(`width:${small ? 9.5 : 10}rem;height:${small ? 2.4 : 1.6}rem;margin:0;accent-color:rgb(255 140 130);cursor:pointer;touch-action:pan-y`, 'input');
  slider.type = 'range';
  [slider.min, slider.max, slider.step, slider.value] = ['0', `${SAMPLE_SIZES.length - 1}`, '1', '0'];
  slider.setAttribute('aria-label', 'Squares counted in each sample');
  const setSize = (n: number) => {
    words.textContent = `Squares counted ${n}`;
    slider.setAttribute('aria-valuetext', `${n} squares`);
  };
  slider.addEventListener('input', () => { const n = SAMPLE_SIZES[+slider.value]; setSize(n); on.size(n); });
  guard(slider);
  label.append(words, slider);
  setSize(SAMPLE_SIZES[0]);

  const buttons = make('display:flex;gap:.6rem;align-items:center');
  for (const [name, press] of [['Choose at random', on.choose], ['Do it 100 times', on.hundred]] as const) {
    const b = make<HTMLButtonElement>(`min-height:2.75rem;padding:0 1rem;border-radius:9rem;border:1px solid rgb(255 255 255/.32);background:rgb(${INK}/.62);color:inherit;font:inherit;cursor:pointer;white-space:nowrap`, 'button');
    b.type = 'button';
    b.textContent = name;
    b.addEventListener('click', press);
    guard(b);
    buttons.append(b);
  }
  row.append(label, buttons);
  container.append(head, foot, card, row);

  const tags = new Map<string, { e: HTMLElement; seen: number }>();
  return {
    show() { for (const e of [row, card, foot]) e.style.opacity = '1'; row.style.visibility = 'visible'; },
    read(first: string, second: string) {
      if (main.textContent !== first) main.textContent = first;
      if (side.textContent !== second) side.textContent = second;
    },
    /** Words centred on a place in the picture */
    tag(key: string, said: string, x: number, y: number, seen: number, colour = 'rgb(255 255 255/.95)', size = small ? 0.76 : 0.92, plate = false) {
      let t = tags.get(key);
      if (!t) {
        if (seen < 0.01) return;
        const e = make(`position:absolute;left:0;top:0;pointer-events:none;${text};font-size:${size}rem;white-space:nowrap;line-height:1;color:${colour}${plate ? `;padding:.3em .7em;border-radius:9em;background:rgb(${INK}/.62)` : ''}`, 'span');
        e.setAttribute('aria-hidden', 'true');
        t = { e, seen: -1 };
        tags.set(key, t);
        // Under the controls, over the picture
        container.insertBefore(e, foot);
      }
      if (seen < 0.01 && t.seen < 0.01) return;
      t.seen = seen;
      t.e.style.opacity = Math.min(1, Math.max(0, seen)).toFixed(3);
      if (t.e.textContent !== said) t.e.textContent = said;
      t.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    },
    dispose() { for (const e of [head, foot, card, row, ...[...tags.values()].map((t) => t.e)]) e.remove(); },
  };
}
