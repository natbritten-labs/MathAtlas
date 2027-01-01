export type Act = 'empty' | 'full' | 'random';
interface Controls {
  size(n: number): void;
  wide(on: boolean): void;
  act(what: Act): void;
  circle(): void;
  flat(): void;
}
const SIZES = [2, 6, 20, 60];

/** The words, figures and buttons that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const text = 'font-family:Georgia,serif;color:rgb(255 255 255/.93);text-shadow:0 0 3px rgb(5 8 20),0 0 12px rgb(5 8 20);font-variant-numeric:lining-nums tabular-nums';
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(50rem,140vw) ${small ? 13 : 11}rem at 50% max(6.8rem,calc(7.5svh + 2.8rem)),rgb(6 10 28/.50),rgb(6 10 28/.34) 50%,rgb(6 10 28/.10) 80%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 22 : 11}rem;pointer-events:none;background:${small ? 'linear-gradient(to top,rgb(4 7 20/.90),rgb(4 7 20/.58) 55%,transparent)' : 'radial-gradient(44rem 11rem at 100% 100%,rgb(4 7 20/.88),rgb(4 7 20/.62) 55%,transparent),radial-gradient(32rem 9.5rem at 0 100%,rgb(4 7 20/.88),rgb(4 7 20/.60) 50%,transparent)'};opacity:0;transition:opacity 1s`);
  for (const e of [shade, foot]) e.setAttribute('aria-hidden', 'true');

  const card = make(`position:absolute;pointer-events:none;${small ? 'left:1rem;right:1rem;bottom:14.6rem;text-align:center' : 'left:4.75rem;bottom:1.25rem;max-width:24rem'};${text};opacity:0;transition:opacity 1s`);
  const main = make(`font-size:${small ? '1.05rem' : '1.25rem'};line-height:1.35`);
  const side = make(`font-style:italic;font-size:${small ? '.88rem' : '1rem'};line-height:1.4;color:rgb(255 255 255/.80)`);
  card.append(main, side);

  const rows = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.5rem;right:.5rem;bottom:4.1rem;align-items:center;gap:.4rem' : 'right:1.5rem;bottom:1.05rem;align-items:flex-end;gap:.5rem'};${text};font-style:italic;font-size:${small ? '.9rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  rows.setAttribute('role', 'group');
  rows.setAttribute('aria-label', 'The box and its stack');
  const row = (name?: string) => {
    const e = make(`display:flex;align-items:center;justify-content:center;gap:${small ? '.35rem' : '.5rem'};white-space:nowrap`);
    if (name) {
      const label = make('margin-right:.15rem', 'span');
      label.textContent = name;
      e.append(label);
    }
    rows.append(e);
    return e;
  };
  const button = (into: HTMLElement, words: string, press: () => void, label?: string) => {
    const b = make<HTMLButtonElement>(`min-height:2.75rem;min-width:2.75rem;padding:0 ${small ? '.72rem' : '1rem'};border-radius:9rem;border:1px solid rgb(255 255 255/.24);background:rgb(5 9 24/.66);color:inherit;font:inherit;cursor:pointer;transition:border-color .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', press);
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) b.addEventListener(type, (event) => event.stopPropagation());
    into.append(b);
    return (chosen: boolean) => {
      b.style.borderColor = chosen ? 'rgb(255 196 128/.95)' : 'rgb(255 255 255/.24)';
      b.setAttribute('aria-pressed', String(chosen));
    };
  };
  const first = row('Blocks a side');
  const sizes = SIZES.map((n) => ({ n, mark: button(first, `${n}`, () => on.size(n), `${n} blocks a side`) }));
  const shape = small ? row() : first;
  const low = button(shape, 'Half as high', () => on.wide(true));
  const cube = button(shape, 'Equal sides', () => on.wide(false));
  const last = small ? shape : row();
  const circle = button(last, 'Circle', on.circle);
  const flat = button(last, 'Flat', on.flat);
  const third = small ? row() : last;
  button(third, 'Empty', () => on.act('empty'));
  button(third, 'Full', () => on.act('full'));
  button(third, 'New random stack', () => on.act('random'));

  container.append(shade, foot, card, rows);
  return {
    show() { for (const e of [rows, card, foot]) e.style.opacity = '1'; rows.style.visibility = 'visible'; },
    /** The figures alone, while the opening runs */
    figures(seen: boolean) { card.style.opacity = foot.style.opacity = seen ? '1' : '0'; },
    set(n: number, wide: boolean, round: boolean, level: boolean) {
      for (const s of sizes) s.mark(s.n === n);
      low(wide);
      cube(!wide);
      circle(round);
      flat(level);
    },
    read(one: string, two: string) {
      if (main.textContent !== one) main.textContent = one;
      if (side.textContent !== two) side.textContent = two;
    },
    dispose() { for (const e of [shade, foot, card, rows]) e.remove(); },
  };
}
