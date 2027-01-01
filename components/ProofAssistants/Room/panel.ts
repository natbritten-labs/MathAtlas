import { type Mode, NOTE } from './words';

export interface PanelEvents {
  mode(to: Mode): void;
  choose(file: number): void;
  climb(by: number): void;
  beside(by: number): void;
}

const INK = '5 4 6';
const TEXT = `font-family:Georgia,serif;font-variant-numeric:lining-nums tabular-nums;text-shadow:0 0 3px rgb(${INK}),0 0 12px rgb(${INK})`;

/** The chosen book's lines and the buttons at the foot of the picture, and a small sign beside the book */
export function createPanel(container: HTMLElement, tall: boolean, events: PanelEvents) {
  const make = (css: string, tag = 'div') => {
    const e = document.createElement(tag);
    e.style.cssText = css;
    return e;
  };
  const ground = tall
    ? `linear-gradient(to top,rgb(${INK}/.95) 9rem,rgb(${INK}/.82) 13.5rem,rgb(${INK}/.3) 15.6rem,transparent 17rem)`
    : `radial-gradient(44rem 12rem at 14% 100%,rgb(${INK}/.94) 35%,rgb(${INK}/.6) 65%,transparent),radial-gradient(40rem 11rem at 90% 100%,rgb(${INK}/.85) 30%,transparent)`;
  const foot = make(`position:absolute;inset:0;pointer-events:none;background:${ground};transition:opacity 1.2s;opacity:0`);
  const shade = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(46rem,150vw) ${tall ? 13 : 10.5}rem at 50% max(6.4rem,calc(7.5svh + 2.4rem)),rgb(${INK}/.72),rgb(${INK}/.5) 50%,transparent)`);
  const figures = make(`position:absolute;pointer-events:none;${tall ? 'left:1rem;right:1rem;bottom:10.7rem;text-align:center' : 'left:4.75rem;bottom:1.05rem;max-width:34%'};${TEXT};color:rgb(255 240 218/.95);transition:opacity .8s;opacity:0`);
  const title = make(`font-size:${tall ? 1.08 : 1.2}rem;line-height:1.3;overflow-wrap:anywhere`);
  const count = make(`font-size:${tall ? .92 : 1}rem;line-height:1.45;color:rgb(255 206 138)`);
  const about = make('font-style:italic;font-size:.85rem;line-height:1.4;color:rgb(255 240 218/.72);overflow-wrap:anywhere');
  const note = make('font-style:italic;font-size:.8rem;line-height:1.45;color:rgb(255 240 218/.58)');
  note.textContent = NOTE;
  if (tall) note.style.display = 'none'; // a phone has little room, and the opening has said it
  figures.append(title, count, about, note);
  for (const e of [foot, shade, figures]) e.setAttribute('aria-hidden', 'true');

  const row = make(`position:absolute;display:flex;flex-wrap:wrap;gap:${tall ? '.35rem' : '.5rem'};visibility:hidden;opacity:0;transition:opacity 1s;${tall ? 'left:.5rem;right:.5rem;bottom:4.5rem;justify-content:center' : 'right:1.6rem;bottom:1.2rem;justify-content:flex-end;max-width:33rem'}`);
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'The library');
  const look = `min-height:2.75rem;padding:0 ${tall ? '.68rem' : '1.05rem'};border-radius:9rem;border:1px solid rgb(238 196 120/.32);background:rgb(${INK}/.82);color:rgb(250 240 222/.94);font:italic ${tall ? '.87rem' : '1rem'}/1 Georgia,serif;white-space:nowrap;cursor:pointer`;
  const alone = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) e.addEventListener(type, (x) => x.stopPropagation()); };
  const button = (text: string, press: () => void) => {
    const b = make(look, 'button') as HTMLButtonElement;
    b.type = 'button';
    b.textContent = text;
    alone(b);
    b.addEventListener('click', press);
    return b;
  };
  const modes: [Mode, HTMLButtonElement][] = [
    ['below', button('What it rests on', () => events.mode('below'))],
    ['above', button('What rests on it', () => events.mode('above'))],
    ['out', button('Take it out', () => events.mode('out'))],
  ];
  const list = make(`${look};appearance:none;padding-right:2rem;max-width:${tall ? '9.3rem' : '16rem'};text-overflow:ellipsis;background-image:linear-gradient(45deg,transparent 50%,rgb(238 196 120) 50%),linear-gradient(-45deg,transparent 50%,rgb(238 196 120) 50%);background-size:.36rem .36rem;background-position:right 1.24rem center,right .9rem center;background-repeat:no-repeat`, 'select') as HTMLSelectElement;
  list.setAttribute('aria-label', 'A famous theorem');
  alone(list);
  const other = document.createElement('option');
  other.textContent = 'Famous theorems';
  other.value = '';
  other.disabled = true;
  list.append(other);
  list.addEventListener('change', () => events.choose(Number(list.value)));
  row.append(list);
  if (tall) {
    // A finger moving up or down scrolls the page, so a phone has buttons for that. Books are narrow there, so two more move along the shelf.
    for (const [text, name, press] of [
      ['‹', 'The book to the left', () => events.beside(-1)], ['›', 'The book to the right', () => events.beside(1)],
      ['↑', 'Up a gallery', () => events.climb(1)], ['↓', 'Down a gallery', () => events.climb(-1)],
    ] as const) {
      const b = button(text, press);
      b.setAttribute('aria-label', name);
      b.style.minWidth = '2.75rem';
      b.style.fontStyle = 'normal';
      row.append(b);
    }
  }
  row.append(...modes.map(([, b]) => b));

  const sign = make(`position:absolute;left:0;top:0;pointer-events:none;white-space:nowrap;max-width:88vw;overflow:hidden;text-overflow:ellipsis;padding:.14rem .6rem .2rem;border-radius:.45rem;background:rgb(${INK}/.74);${TEXT};font-size:${tall ? '.95rem' : '1.05rem'};font-style:italic;color:rgb(255 226 178);opacity:0`);
  sign.setAttribute('aria-hidden', 'true');
  container.append(foot, shade, sign, figures, row);
  const set = (e: HTMLElement, text: string) => { if (e.textContent !== text) e.textContent = text; };
  return {
    offer(theorems: { title: string; file: number }[]) {
      for (const { title: text, file } of theorems) {
        const o = document.createElement('option');
        o.value = String(file);
        o.textContent = text;
        o.style.color = '#111';
        list.append(o);
      }
    },
    showButtons() { row.style.opacity = '1'; row.style.visibility = 'visible'; },
    figures(lines: { title: string; count: string; about: string } | null) {
      figures.style.opacity = foot.style.opacity = lines ? '1' : '0';
      if (!lines) return;
      set(title, lines.title.replace(/\./g, '.\u200b')); // a file's name may break after its dots
      set(count, lines.count);
      set(about, lines.about);
    },
    chosen(file: number, mode: Mode) {
      list.value = String(file);
      if (list.selectedIndex < 0) list.value = '';
      for (const [m, b] of modes) {
        b.setAttribute('aria-pressed', String(m === mode));
        b.style.borderColor = m === mode ? 'rgb(255 206 138/.95)' : 'rgb(238 196 120/.32)';
        if (m === 'out') set(b, mode === 'out' ? 'Put it back' : 'Take it out');
      }
    },
    sign(text: string, x: number, y: number, seen: number) {
      sign.style.opacity = seen.toFixed(3);
      if (seen < 0.01) return;
      set(sign, text);
      sign.style.transform = `translate(${Math.min(Math.max(6, x - sign.offsetWidth / 2), container.clientWidth - sign.offsetWidth - 6).toFixed(1)}px,${(y - sign.offsetHeight).toFixed(1)}px)`;
    },
    dispose() { for (const e of [foot, shade, sign, figures, row]) e.remove(); },
  };
}
