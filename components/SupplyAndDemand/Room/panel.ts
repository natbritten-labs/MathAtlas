/** The words, figures and controls that lie over the picture */
export interface Controls {
  demand(by: number): void;
  supply(by: number): void;
  haggle(): void;
  cap(): void;
}

const BLUE = 'rgb(110 200 250)';
const ORANGE = 'rgb(255 172 96)';

export function createPanel(container: HTMLElement, small: boolean, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = 'font-family:Georgia,serif;color:rgb(255 255 255/.90);text-shadow:0 0 3px rgb(2 12 14),0 0 12px rgb(2 12 14);font-variant-numeric:lining-nums tabular-nums';
  // Shade behind the title and behind the controls
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(46rem,125vw) ${small ? 11 : 10}rem at 50% max(6.6rem,calc(7.5svh + 2.6rem)),rgb(1 14 17/.72),rgb(1 14 17/.52) 55%,rgb(1 14 17/.16) 82%,transparent)`);
  shade.setAttribute('aria-hidden', 'true');
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 15 : 9.5}rem;pointer-events:none;background:linear-gradient(to top,rgb(1 14 17/.90),rgb(1 14 17/.66) 55%,transparent);opacity:0;transition:opacity 1s`);
  foot.setAttribute('aria-hidden', 'true');

  const card = make(`position:absolute;pointer-events:none;${small ? 'left:0;right:0;bottom:11.1rem;text-align:center' : 'left:4.75rem;bottom:1.3rem'};${text};opacity:0;transition:opacity 1s`);
  const main = make(`font-size:${small ? '1rem' : '1.25rem'};line-height:1.35`);
  const side = make(`font-style:italic;font-size:${small ? '.82rem' : '.98rem'};line-height:1.4;color:rgb(255 255 255/.72)`);
  card.append(main, side);

  const row = make(`position:absolute;display:flex;${small ? 'left:1rem;right:1rem;bottom:4.3rem;flex-direction:column;align-items:center;gap:.2rem' : 'right:1.5rem;bottom:1.1rem;align-items:center;gap:1.3rem'};${text};font-style:italic;font-size:${small ? '.9rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'The market');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) e.addEventListener(type, (event) => event.stopPropagation()); };

  const sliders = make(small ? 'display:flex;gap:1.1rem;width:100%;max-width:26rem' : 'display:flex;flex-direction:column;gap:0');
  const slider = (name: string, colour: string, told: string, change: (by: number) => void) => {
    const label = make<HTMLLabelElement>(small ? 'flex:1;display:flex;flex-direction:column;align-items:stretch;min-width:0' : 'display:grid;grid-template-columns:11.4rem 8.5rem;align-items:center;gap:.8rem;height:2.1rem', 'label');
    const words = make(`white-space:nowrap;${small ? 'text-align:center;height:1.2rem' : 'text-align:right'}`, 'span');
    const input = make<HTMLInputElement>(`width:100%;height:${small ? 2.2 : 2.1}rem;margin:0;accent-color:${colour};cursor:pointer;touch-action:pan-y`, 'input');
    input.type = 'range';
    [input.min, input.max, input.step, input.value] = ['-2', '2', '0.5', '0'];
    input.setAttribute('aria-label', told);
    input.addEventListener('input', () => change(+input.value));
    guard(input);
    label.append(words, input);
    sliders.append(label);
    return (by: number) => {
      input.value = `${by}`;
      const much = by === 0 ? 'as usual' : `$${Math.abs(by) % 1 ? Math.abs(by).toFixed(2) : Math.abs(by)} ${by > 0 ? 'more' : 'less'}`;
      words.innerHTML = `<span style="color:${colour}">${name}</span> ${much}`;
      input.setAttribute('aria-valuetext', much);
    };
  };
  const setDemand = slider('Buyers pay', BLUE, 'How much more each buyer would pay, in dollars', on.demand);
  const setSupply = slider('Sellers need', ORANGE, 'How much more each seller needs, in dollars', on.supply);
  setDemand(0);
  setSupply(0);

  const buttons = make(`display:flex;gap:.6rem;${small ? '' : 'align-items:center'}`);
  const button = (name: string, press: () => void) => {
    const b = make<HTMLButtonElement>('min-height:2.75rem;padding:0 1rem;border-radius:9rem;border:1px solid rgb(255 255 255/.22);background:rgb(1 14 17/.60);color:inherit;font:inherit;cursor:pointer;transition:border-color .3s,opacity .3s;white-space:nowrap', 'button');
    b.type = 'button';
    b.textContent = name;
    b.addEventListener('click', press);
    guard(b);
    buttons.append(b);
    return b;
  };
  const again = button('Haggle again', on.haggle);
  const cap = button('Price cap', on.cap);
  cap.setAttribute('aria-pressed', 'false');
  row.append(sliders, buttons);
  container.append(shade, foot, card, row);

  const tags = new Map<string, { e: HTMLElement; seen: number }>();
  return {
    show() { for (const e of [row, card, foot]) e.style.opacity = '1'; row.style.visibility = 'visible'; },
    set(demand: number, supply: number) { setDemand(demand); setSupply(supply); },
    capped(is: boolean) { cap.style.borderColor = is ? 'rgb(255 214 130/.9)' : 'rgb(255 255 255/.22)'; cap.setAttribute('aria-pressed', String(is)); },
    busy(is: boolean) { again.style.opacity = is ? '.5' : '1'; },
    read(first: string, second: string) {
      if (main.textContent !== first) main.textContent = first;
      if (side.textContent !== second) side.textContent = second;
    },
    /** Words at a place in the picture. `align` is where the place is in them, 0 at their left end and 1 at their right. */
    tag(key: string, words: string, x: number, y: number, seen: number, colour = 'rgb(255 255 255/.84)', align = 0.5, large = false) {
      let t = tags.get(key);
      if (!t) {
        if (seen < 0.01) return;
        const e = make(`position:absolute;left:0;top:0;pointer-events:none;${text};font-size:${small ? (large ? '.92rem' : '.78rem') : (large ? '1.12rem' : '.95rem')};white-space:nowrap;line-height:1`, 'span');
        e.setAttribute('aria-hidden', 'true');
        t = { e, seen: -1 };
        tags.set(key, t);
        container.append(e);
      }
      const { e } = t;
      if (seen < 0.01 && t.seen < 0.01) return;
      t.seen = seen;
      e.style.opacity = `${Math.min(1, Math.max(0, seen)).toFixed(3)}`;
      if (e.textContent !== words) e.textContent = words;
      e.style.color = colour;
      e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(${-align * 100}%,-50%)`;
    },
    dispose() { for (const e of [shade, foot, card, row, ...[...tags.values()].map((t) => t.e)]) e.remove(); },
  };
}
