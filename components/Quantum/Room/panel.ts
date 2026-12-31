import { PLATES } from '@/lib/quantum/refrigerator';
import { cold, NOTE } from './words';

export interface PanelEvents {
  round(): void;
  read(): void;
  whole(): void;
}

const INK = '3 4 9';
const TEXT = `font-family:Georgia,serif;font-variant-numeric:lining-nums tabular-nums;text-shadow:0 0 3px rgb(${INK}),0 0 12px rgb(${INK})`;

/** The chance of the marked answer and three buttons at the foot of the picture, and small signs beside things in it */
export function createPanel(container: HTMLElement, tall: boolean, events: PanelEvents) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const ground = tall
    ? `linear-gradient(to top,rgb(${INK}/.93) 7.5rem,rgb(${INK}/.72) 11rem,rgb(${INK}/.3) 14rem,transparent 17rem)`
    : `linear-gradient(to top,rgb(${INK}/.8) 2rem,rgb(${INK}/.5) 4.8rem,transparent 8rem)`;
  const foot = make(`position:absolute;inset:0;pointer-events:none;background:${ground};transition:opacity 1.2s;opacity:0`);
  foot.setAttribute('aria-hidden', 'true');
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(44rem,130vw) 10rem at 50% max(7rem,calc(7.5svh + 3rem)),rgb(${INK}/.72),rgb(${INK}/.5) 55%,transparent)`);
  shade.setAttribute('aria-hidden', 'true');

  const figures = make(`position:absolute;pointer-events:none;${tall ? 'left:0;right:0;bottom:7.7rem;text-align:center' : 'left:4.75rem;bottom:1.1rem'};${TEXT};color:rgb(226 238 255/.95);transition:opacity .8s;opacity:0`);
  figures.setAttribute('aria-hidden', 'true');
  const main = make('font-size:1.2rem;line-height:1.4');
  const about = make('font-style:italic;font-size:.95rem;line-height:1.4;color:rgb(226 238 255/.68)');
  const note = make('font-style:italic;font-size:.82rem;line-height:1.5;color:rgb(226 238 255/.62)');
  note.textContent = NOTE;
  figures.append(main, about, note);

  const row = make(`position:absolute;display:flex;${tall ? 'left:0;right:0;bottom:4.35rem;justify-content:center;gap:.3rem' : 'right:1.6rem;bottom:1.2rem;gap:.5rem'};transition:opacity 1.2s;opacity:0;visibility:hidden`);
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'The search');
  const button = (press: () => void) => {
    const b = make(`min-height:2.75rem;padding:0 ${tall ? '.8rem' : '1.05rem'};border-radius:9rem;border:1px solid rgb(238 196 120/.32);background:rgb(${INK}/.72);color:rgb(250 240 222/.94);font:italic ${tall ? '.93rem' : '1rem'}/1 Georgia,serif;white-space:nowrap;cursor:pointer`, 'button') as HTMLButtonElement;
    b.type = 'button';
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) b.addEventListener(type, (e) => e.stopPropagation());
    b.addEventListener('click', press);
    row.append(b);
    return b;
  };
  const [round, read, whole] = [button(events.round), button(events.read), button(events.whole)];
  read.textContent = 'Measure';
  container.append(foot, shade, figures, row);

  const sign = (css: string) => {
    const e = make(`position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;${TEXT};${css};opacity:0`);
    e.setAttribute('aria-hidden', 'true');
    container.append(e);
    return e;
  };
  const plates = PLATES.map(({ kelvin }) => {
    const e = sign(`padding:.18rem .6rem .22rem;border-radius:.5rem;background:rgb(${INK}/.62);font-size:${tall ? '.95rem' : '1.15rem'};line-height:1.25;color:rgb(255 232 190)`);
    const { kelvin: warm, celsius } = cold(kelvin);
    const small = make('font-size:.78em;font-style:italic;color:rgb(255 238 212/.7)');
    small.textContent = celsius;
    e.append(warm, small);
    return e;
  });
  const names = Array.from({ length: 2 }, () => sign(`padding:.05rem .4rem .12rem .5rem;border-radius:.4rem;background:rgb(${INK}/.5);letter-spacing:.09em;color:rgb(206 230 255)`));
  const place = (e: HTMLElement, x: number, y: number, seen: number) => {
    e.style.opacity = seen.toFixed(3);
    if (seen > 0.01) e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  };
  const set = (e: HTMLElement, text: string) => { if (e.textContent !== text) e.textContent = text; };
  return {
    showButtons() { row.style.opacity = '1'; row.style.visibility = 'visible'; },
    figures(line: string | null, below: string) {
      figures.style.opacity = foot.style.opacity = line === null ? '0' : '1';
      if (line === null) return;
      set(main, line);
      set(about, below);
    },
    buttons(ended: boolean, far: boolean) {
      set(round, ended ? 'Start again' : 'One more round');
      read.disabled = ended;
      read.style.opacity = ended ? '.45' : '1';
      set(whole, far ? 'Come closer' : tall ? 'See it all' : 'Whole machine');
    },
    /** The temperature of a plate, beside its edge or as near as the screen allows */
    plate(i: number, x: number, y: number, seen: number, left: boolean) {
      const e = plates[i];
      place(e, left ? Math.max(8, x - 14 - e.offsetWidth) : Math.min(x + 14, container.clientWidth - e.offsetWidth - 8), y - e.offsetHeight / 2, seen);
    },
    /** The bitstring at the point of a rod: the first is the marked answer, the second the one under the pointer */
    rod(which: number, text: string, x: number, y: number, below: boolean, seen: number, large = false) {
      const e = names[which];
      if (seen > 0.01) { set(e, text); e.style.fontSize = large ? (tall ? '1.5rem' : '1.9rem') : '1.05rem'; }
      place(e, Math.min(Math.max(6, x - e.offsetWidth / 2), container.clientWidth - e.offsetWidth - 6), below ? y + 5 : y - 5 - e.offsetHeight, seen);
    },
    dispose() { for (const e of [foot, shade, figures, row, ...plates, ...names]) e.remove(); },
  };
}
