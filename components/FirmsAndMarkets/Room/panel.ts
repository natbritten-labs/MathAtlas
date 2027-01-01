import { MOST_SPRINGS } from '@/lib/firms-and-markets/springs';

interface Controls {
  springs(many: number): void;
  cost(to: number): void;
  settle(): void;
  agree(): void;
}
export const COSTS = [0, 60] as const;

/** The figures, controls and labels that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  // A window too narrow for one row of controls
  const narrow = !small && container.clientWidth < 1180;
  const text = 'font-family:Georgia,serif;color:rgb(255 255 255/.94);text-shadow:0 0 3px rgb(6 18 20),0 0 12px rgb(6 18 20);font-variant-numeric:lining-nums tabular-nums';
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(50rem,140vw) ${small ? 13 : 11}rem at 50% max(6.4rem,calc(7.5svh + 2.6rem)),rgb(6 30 84/.34),rgb(6 30 84/.24) 50%,rgb(6 30 84/.07) 80%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 21 : 9.5}rem;pointer-events:none;background:linear-gradient(to top,rgb(4 16 18/.94),rgb(4 16 18/.74) 55%,transparent);opacity:.55;transition:opacity 1s`);
  for (const e of [shade, foot]) e.setAttribute('aria-hidden', 'true');

  const card = make(`position:absolute;pointer-events:none;${small ? 'left:1rem;right:1rem;bottom:13.1rem;text-align:center' : `left:4.75rem;bottom:1.25rem;max-width:${narrow ? 20 : 27}rem`};${text};opacity:0;transition:opacity 1s`);
  const main = make(`font-size:${small ? '1rem' : '1.18rem'};line-height:1.3`);
  const side = make(`font-style:italic;font-size:${small ? '.86rem' : '.96rem'};line-height:1.35;color:rgb(255 255 255/.8)`);
  card.append(main, side);

  const row = make(`position:absolute;display:flex;${small ? 'left:1rem;right:1rem;bottom:4.3rem;flex-direction:column;align-items:center;gap:.4rem' : `right:1.5rem;bottom:1.05rem;${narrow ? 'flex-direction:column;align-items:flex-end;gap:.3rem' : 'align-items:center;gap:1.4rem'}`};${text};font-style:italic;font-size:${small ? '.94rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'The springs');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) e.addEventListener(type, (event) => event.stopPropagation()); };

  const sliders = make(small ? 'display:flex;gap:1.1rem;width:100%;max-width:26rem' : 'display:flex;flex-direction:column;gap:0');
  const slider = (name: string, [low, high]: readonly [number, number], words: (v: number) => string, change: (to: number) => void) => {
    const label = make<HTMLLabelElement>(small ? 'flex:1;display:flex;flex-direction:column;align-items:stretch;min-width:0' : 'display:grid;grid-template-columns:8.6rem 8rem;align-items:center;gap:.8rem;height:2.1rem', 'label');
    const told = make(`white-space:nowrap;${small ? 'text-align:center;height:1.2rem' : 'text-align:right'}`, 'span');
    const input = make<HTMLInputElement>(`width:100%;height:${small ? 2.2 : 2.1}rem;margin:0;accent-color:rgb(110 231 183);cursor:pointer;touch-action:pan-y`, 'input');
    input.type = 'range';
    [input.min, input.max, input.step] = [`${low}`, `${high}`, '1'];
    input.setAttribute('aria-label', name);
    input.addEventListener('input', () => change(+input.value));
    guard(input);
    label.append(told, input);
    sliders.append(label);
    return (to: number) => {
      input.value = `${to}`;
      told.textContent = words(to);
      input.setAttribute('aria-valuetext', words(to));
    };
  };
  const setSprings = slider('Number of springs', [1, MOST_SPRINGS], (n) => `${n} ${n === 1 ? 'spring' : 'springs'}`, on.springs);
  const setCost = slider('Cost of pumping a barrel', COSTS, (c) => `Pumping costs $${c}`, on.cost);

  const choice = make('display:flex;align-items:center;gap:.5rem;white-space:nowrap');
  const button = (words: string, act: () => void) => {
    const b = make<HTMLButtonElement>('min-height:2.75rem;padding:0 1rem;border-radius:9rem;border:1px solid rgb(255 255 255/.24);background:rgb(4 18 20/.62);color:inherit;font:inherit;cursor:pointer;transition:border-color .3s', 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', act);
    guard(b);
    choice.append(b);
    return b;
  };
  button('Let them settle', on.settle);
  const pact = button('Act as one', on.agree);
  row.append(sliders, choice);
  container.append(shade, foot, card, row);

  const tags = new Map<string, { e: HTMLElement; seen: number }>();
  return {
    show() { for (const e of [row, card, foot]) e.style.opacity = '1'; row.style.visibility = 'visible'; },
    set(many: number, cost: number, together: boolean) {
      setSprings(many);
      setCost(cost);
      pact.style.borderColor = together ? 'rgb(255 214 130/.9)' : 'rgb(255 255 255/.24)';
      pact.setAttribute('aria-pressed', String(together));
    },
    read(first: string, second: string) {
      if (main.textContent !== first) main.textContent = first;
      if (side.textContent !== second) side.textContent = second;
    },
    /** Words at a place in the picture. `lean` is −1 to end there, 0 to stand on it and 1 to begin there. */
    tag(key: string, words: string, x: number, y: number, seen: number, lean: number, colour: string) {
      let t = tags.get(key);
      if (!t) {
        if (seen < 0.01) return;
        const e = make(`position:absolute;left:0;top:0;pointer-events:none;${text};font-size:${small ? '.9rem' : '1.05rem'};white-space:nowrap;line-height:1;padding:.3rem .55rem;border-radius:.6rem;background:rgb(4 18 20/.62);color:${colour}`, 'span');
        e.setAttribute('aria-hidden', 'true');
        t = { e, seen: -1 };
        tags.set(key, t);
        container.append(e);
      }
      if (seen < 0.01 && t.seen < 0.01) return;
      t.seen = seen;
      t.e.style.opacity = Math.min(1, Math.max(0, seen)).toFixed(3);
      if (t.e.textContent !== words) t.e.textContent = words;
      t.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(${lean * 50 - 50}%,-50%)`;
    },
    dispose() { for (const e of [shade, foot, card, row, ...[...tags.values()].map((t) => t.e)]) e.remove(); },
  };
}
