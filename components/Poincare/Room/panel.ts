import { NOTE } from './words';

const INK = '8 6 7';

interface Doings { piece(which: number): void; fresh(): void; loops(): void; play(): void; time(share: number): void }

/** Figures, the time slider and the buttons at the foot of the picture, and a little dark behind all the words */
export function createPanel(container: HTMLElement, tall: boolean, names: string[], on: Doings) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(40rem,130vw) 10rem at 50% max(7rem,calc(7.5svh + 3rem)),rgb(${INK}/.72),rgb(${INK}/.45) 55%,transparent)`);
  const ground = tall
    ? `linear-gradient(to top,rgb(${INK}/.96) 9rem,rgb(${INK}/.8) 13rem,transparent 18rem)`
    : `linear-gradient(to top,rgb(${INK}/.86) 1.5rem,rgb(${INK}/.5) 4.6rem,transparent 9rem)`;
  const floor = make(`position:absolute;inset:0;pointer-events:none;background:${ground};transition:opacity 1.2s;opacity:0`);
  for (const e of [veil, floor]) e.setAttribute('aria-hidden', 'true');
  const text = `font-family:Georgia,serif;font-variant-numeric:lining-nums tabular-nums;color:rgb(255 240 224/.95);text-shadow:0 0 3px rgb(${INK}),0 0 12px rgb(${INK})`;
  const hidden = 'transition:opacity 1.2s;opacity:0;visibility:hidden';
  const left = make(`position:absolute;pointer-events:none;display:flex;flex-direction:column;gap:.15rem;${tall ? 'left:0;right:0;bottom:7.9rem;align-items:center;text-align:center' : 'left:4.75rem;bottom:1.05rem'};${text};${hidden}`);
  const main = make('font-size:1.15rem;line-height:1.35');
  const below = make('font-style:italic;font-size:.95rem;line-height:1.35;color:rgb(255 240 224/.74)');
  const note = make('font-style:italic;font-size:.82rem;line-height:1.35;color:rgb(255 240 224/.62)');
  note.textContent = NOTE;
  const button = (label: string, go: () => void) => {
    const b = make(`min-height:2.6rem;padding:0 ${tall ? '.74rem' : '.95rem'};border-radius:9rem;border:1px solid rgb(255 190 130/.3);background:rgb(${INK}/.72);color:rgb(255 240 224/.95);font:italic ${tall ? '.92rem' : '1rem'}/1 Georgia,serif;white-space:nowrap;cursor:pointer;touch-action:manipulation`, 'button') as HTMLButtonElement;
    b.type = 'button';
    b.textContent = label;
    b.addEventListener('click', go);
    return b;
  };
  const clock = make('display:flex;align-items:center;gap:.6rem;pointer-events:auto');
  const play = button('Play', on.play);
  play.style.minWidth = '4.6rem';
  const slider = make(`width:${tall ? '11.5rem' : '10.5rem'};height:2.6rem;accent-color:rgb(255 176 104);cursor:pointer;touch-action:pan-y`, 'input') as HTMLInputElement;
  Object.assign(slider, { type: 'range', min: '0', max: '1000', step: '1', value: '0' });
  slider.setAttribute('aria-label', 'Time');
  slider.addEventListener('input', () => on.time(+slider.value / 1000));
  clock.append(play, slider);
  left.append(main, below, note, clock);
  const right = make(`position:absolute;display:flex;gap:.4rem;${tall ? 'left:0;right:0;bottom:4.3rem;justify-content:center;gap:.28rem' : 'right:1.6rem;bottom:1.2rem'};${hidden}`);
  right.setAttribute('role', 'group');
  right.setAttribute('aria-label', 'Pieces of glass');
  const kinds = names.map((name, i) => button(name, () => on.piece(i)));
  const [fresh, loops] = [button(tall ? 'New' : 'New piece', on.fresh), button(tall ? 'Loop' : 'Pull a loop', on.loops)];
  fresh.setAttribute('aria-label', 'New piece');
  loops.setAttribute('aria-label', 'Pull a loop');
  right.append(...kinds, fresh, loops);
  for (const area of [clock, right]) for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) area.addEventListener(type, (e) => e.stopPropagation());
  container.append(veil, floor, left, right);
  const set = (e: HTMLElement, words: string) => { if (e.textContent !== words) e.textContent = words; };
  return {
    show() { floor.style.opacity = '1'; for (const e of [left, right]) { e.style.opacity = '1'; e.style.visibility = 'visible'; } },
    tell(first: string, second: string) { set(main, first); set(below, second); },
    clock(share: number, playing: boolean) {
      if (document.activeElement !== slider || playing) slider.value = String(Math.round(1000 * share));
      set(play, playing ? 'Stop' : 'Play');
    },
    mark(which: number) {
      kinds.forEach((b, i) => {
        b.setAttribute('aria-pressed', String(i === which));
        b.style.borderColor = i === which ? 'rgb(255 190 120/.95)' : 'rgb(255 190 130/.3)';
      });
    },
    dispose() { for (const e of [veil, floor, left, right]) e.remove(); },
  };
}
