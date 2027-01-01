import { KINDS, OWN } from './words';

const INK = '6 6 11';

interface Doings {
  kind(which: number): void; turn(share: number): void; hold(): void; better(): void;
  /** A ring was moved by so many pixels */
  ring(which: number, dx: number, dy: number): void;
}

/** Figures, slider and buttons at the foot of the picture, the rings on a path of your own, and some dark behind the words */
export function createPanel(container: HTMLElement, tall: boolean, rings: number, on: Doings) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = `font-family:Georgia,serif;font-variant-numeric:lining-nums tabular-nums;color:rgb(255 241 224/.95);text-shadow:0 0 3px rgb(${INK}),0 0 12px rgb(${INK})`;
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(42rem,140vw) ${tall ? 12 : 9.5}rem at 50% max(6.2rem,calc(7.5svh + 2.4rem)),rgb(${INK}/.74),rgb(${INK}/.48) 55%,transparent)`);
  const floor = make(`position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity 1.2s;background:${tall
    ? `linear-gradient(to top,rgb(${INK}/.96) 12rem,rgb(${INK}/.72) 15.5rem,transparent 20rem)`
    : `linear-gradient(to top,rgb(${INK}/.94) 2rem,rgb(${INK}/.74) 6rem,transparent 11.5rem)`}`);
  for (const e of [veil, floor]) e.setAttribute('aria-hidden', 'true');
  const hidden = 'opacity:0;visibility:hidden;transition:opacity 1.2s';

  const card = make(`position:absolute;pointer-events:none;${tall ? 'left:0;right:0;bottom:13.1rem;text-align:center' : 'left:4.75rem;bottom:4.15rem'};${text};${hidden}`);
  const main = make(`font-size:${tall ? 1.1 : 1.25}rem;line-height:1.35`);
  const below = make(`font-style:italic;font-size:${tall ? 0.88 : 0.97}rem;line-height:1.4;color:rgb(255 241 224/.76)`);
  card.append(main, below);

  const button = (label: string, go: () => void) => {
    const b = make<HTMLButtonElement>(`min-height:2.65rem;padding:0 ${tall ? 0.72 : 0.95}rem;border-radius:9rem;border:1px solid rgb(255 196 130/.30);background:rgb(${INK}/.74);color:rgb(255 241 224/.95);font:italic ${tall ? 0.9 : 1}rem/1 Georgia,serif;white-space:nowrap;cursor:pointer;touch-action:manipulation`, 'button');
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', go);
    return b;
  };
  const press = (b: HTMLButtonElement, down: boolean) => {
    b.setAttribute('aria-pressed', String(down));
    b.style.borderColor = down ? 'rgb(255 196 120/.95)' : 'rgb(255 196 130/.30)';
  };

  const turning = make<HTMLLabelElement>(`position:absolute;display:flex;align-items:center;gap:.8rem;${tall ? 'left:0;right:0;justify-content:center;bottom:10.3rem' : 'left:4.75rem;bottom:1.2rem'};${text};font-style:italic;${hidden}`, 'label');
  const slider = make<HTMLInputElement>(`width:${tall ? 13 : 13.5}rem;height:2.6rem;margin:0;accent-color:rgb(244 110 80);cursor:pointer;touch-action:pan-y`, 'input');
  Object.assign(slider, { type: 'range', min: '0', max: '1000', step: '5', value: '500' });
  slider.setAttribute('aria-label', 'How far the sofa is along its way');
  slider.addEventListener('input', () => on.turn(+slider.value / 1000));
  const word = make('', 'span');
  word.textContent = 'Push';
  turning.append(word, slider);

  const right = make(`position:absolute;display:flex;flex-direction:column;gap:${tall ? 0.45 : 0.5}rem;${tall ? 'left:0;right:0;bottom:4.2rem;align-items:center' : 'right:1.5rem;bottom:1.15rem;align-items:flex-end'};${hidden}`);
  const row = (name: string) => {
    const r = make(`display:flex;gap:${tall ? 0.26 : 0.45}rem`);
    r.setAttribute('role', 'group');
    r.setAttribute('aria-label', name);
    right.append(r);
    return r;
  };
  const doings = row('View'), kinds = row('Sofas');
  const choices = KINDS.map(({ short }, i) => {
    const b = button(short, () => on.kind(i));
    if (tall) { b.style.padding = '0 .5rem'; b.style.fontSize = '.82rem'; }
    return b;
  });
  kinds.append(...choices);
  const hold = button('Hold the sofa', on.hold), better = button('Make it bigger', on.better);
  doings.append(better, hold);

  const handles = Array.from({ length: rings }, (_, i) => {
    const b = make<HTMLButtonElement>('position:absolute;left:0;top:0;width:2.75rem;height:2.75rem;margin:-1.375rem;padding:0;border:0;background:radial-gradient(circle,rgb(255 240 215) 0 3px,transparent 4px 9px,rgb(140 235 220) 9.5px 11.5px,rgb(6 6 11/.35) 12px 13px,transparent 13.5px);cursor:grab;touch-action:none;display:none;border-radius:99rem', 'button');
    b.type = 'button';
    b.setAttribute('aria-label', `Ring ${i + 1} of ${rings} on the path of the corner. Arrow keys move it.`);
    let from: { x: number; y: number } | null = null;
    b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); from = { x: e.clientX, y: e.clientY }; });
    b.addEventListener('pointermove', (e) => {
      if (!from) return;
      on.ring(i, e.clientX - from.x, e.clientY - from.y);
      from = { x: e.clientX, y: e.clientY };
    });
    for (const type of ['pointerup', 'pointercancel']) b.addEventListener(type, () => { from = null; });
    b.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[e.key];
      if (d) { e.preventDefault(); on.ring(i, d[0], d[1]); }
    });
    return b;
  });
  for (const area of [turning, right, ...handles]) for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) area.addEventListener(type, (e) => e.stopPropagation());
  container.append(veil, floor, ...handles, card, turning, right);
  const set = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  return {
    show() { for (const e of [floor, card, turning, right]) { e.style.opacity = '1'; e.style.visibility = 'visible'; } },
    read([first, second]: [string, string]) { set(main, first); set(below, second); },
    way(share: number, held: boolean) {
      slider.value = String(Math.round(1000 * share));
      slider.setAttribute('aria-valuetext', `${Math.round(100 * share)} per cent${held ? ', the corridor moves' : ''}`);
    },
    mark(kind: number, held: boolean, busy: boolean) {
      choices.forEach((b, i) => press(b, i === kind));
      press(hold, held);
      press(better, busy);
      set(better, busy ? 'Stop' : 'Make it bigger');
      better.style.display = kind === OWN ? '' : 'none';
    },
    ring(i: number, at: { x: number; y: number } | null) {
      const b = handles[i];
      b.style.display = at ? 'block' : 'none';
      if (at) b.style.transform = `translate(${at.x.toFixed(1)}px,${at.y.toFixed(1)}px)`;
    },
    dispose() { for (const e of [veil, floor, card, turning, right, ...handles]) e.remove(); },
  };
}
