import { numberAt, type Fill, type Push, type Table } from '@/lib/random-matrix/wires';
import { FILLS } from './words';

interface Doings {
  fill(f: Fill): void;
  push(p: Push): void;
  rows(n: number): void;
  time(share: number): void;
  again(): void;
  /** A hand moved one number of the table */
  edit(row: number, column: number, by: number): void;
}

export const ROWS = [5, 32] as const;

/** The words, buttons, sliders and the table that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Doings) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const dark = 'rgb(20 9 22';
  const text = `font-family:Georgia,serif;color:rgb(255 255 255/.95);text-shadow:0 0 3px ${dark}),0 0 12px ${dark});font-variant-numeric:lining-nums tabular-nums`;
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(46rem,135vw) ${small ? 10 : 8}rem at 50% max(6.6rem,calc(7.5svh + 2.8rem)),${dark}/.42),${dark}/.28) 52%,${dark}/.07) 82%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 20 : 9.5}rem;pointer-events:none;background:linear-gradient(to top,${dark}/.93),${dark}/.74) ${small ? 74 : 58}%,transparent);opacity:0;transition:opacity 1.2s`);
  for (const e of [veil, foot]) e.setAttribute('aria-hidden', 'true');
  const card = make(`position:absolute;pointer-events:none;${small ? 'left:1rem;right:1rem;bottom:15.3rem;text-align:center' : 'left:4.75rem;bottom:1.3rem'};${text};opacity:0;transition:opacity .9s`);
  const main = make(`font-size:${small ? '.98rem' : '1.15rem'};line-height:1.4`);
  const side = make(`font-style:italic;font-size:${small ? '.9rem' : '1rem'};line-height:1.4;color:rgb(255 255 255/.84)`);
  card.append(main, side);

  const controls = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:.5rem;right:.5rem;bottom:4.1rem;align-items:center;gap:.3rem' : 'right:1.5rem;bottom:1rem;align-items:flex-end;gap:.3rem'};${text};font-style:italic;font-size:${small ? '.92rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1.2s`);
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'The random table');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) e.addEventListener(type, (event) => event.stopPropagation()); };
  const row = (gap: string, ...inner: HTMLElement[]) => {
    const r = make(`display:flex;align-items:center;gap:${gap};white-space:nowrap`);
    r.append(...inner);
    return r;
  };
  const button = (words: string, press: () => void, round = false) => {
    const b = make<HTMLButtonElement>(`min-height:2.75rem;${round ? 'min-width:2.75rem;padding:0' : `padding:0 ${small ? '.72rem' : '.82rem'}`};border-radius:9rem;border:1px solid rgb(255 255 255/.26);background:${dark}/.66);color:inherit;font:inherit;cursor:pointer;transition:border-color .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    b.addEventListener('click', press);
    guard(b);
    return b;
  };
  const choose = (b: HTMLButtonElement, yes: boolean) => {
    b.style.borderColor = yes ? 'rgb(255 176 110)' : 'rgb(255 255 255/.26)';
    b.setAttribute('aria-pressed', String(yes));
  };
  const slider = (name: string, low: number, high: number, go: (value: number) => void) => {
    const label = make<HTMLLabelElement>(`display:flex;align-items:center;gap:.6rem;height:2.3rem`, 'label');
    const words = make(`white-space:nowrap;min-width:${small ? 4.6 : 4.4}rem;text-align:right`, 'span');
    const input = make<HTMLInputElement>(`width:${small ? 13 : 8}rem;height:100%;margin:0;accent-color:rgb(255 150 84);cursor:pointer;touch-action:pan-y`, 'input');
    input.type = 'range';
    [input.min, input.max, input.step] = [`${low}`, `${high}`, '1'];
    input.setAttribute('aria-label', name);
    input.addEventListener('input', () => go(+input.value));
    guard(input);
    label.append(words, input);
    return { label, words, input };
  };
  const rows = slider('Rows in the table', ...ROWS, on.rows);
  const time = slider('Time', 0, 1000, (v) => on.time(v / 1000));
  time.words.textContent = 'Time';
  const fills = FILLS.map(([f, name]) => [f, button(name, () => on.fill(f))] as const);
  const pushes = ([0, 1, 2, 4] as const).map((p) => [p, button(`${p}`, () => on.push(p), true)] as const);
  pushes.forEach(([p, b]) => b.setAttribute('aria-label', p ? `Push ${p}` : 'Push 0, pure chance'));
  const show = button('Table', () => open(!shown));
  show.setAttribute('aria-pressed', 'false');
  const again = button('New table', on.again);
  const word = make('', 'span');
  word.textContent = 'Push';
  if (small) controls.append(rows.label, time.label, row('.3rem', ...fills.map(([, b]) => b), show), row('.3rem', word, ...pushes.map(([, b]) => b), again));
  else controls.append(row('1rem', rows.label, time.label, show), row('.3rem', ...fills.map(([, b]) => b), make('width:.15rem'), word, ...pushes.map(([, b]) => b), again));

  // ---- the table
  const wide = small ? 152 : 234;
  // Above the shade that the frame lays behind the title
  const sheet = make(`position:absolute;z-index:1;${small ? `left:calc(50% - ${wide / 2 + 9}px);top:14rem` : `left:max(1.6rem,calc(50vw - 42.5rem));top:${container.clientWidth < 1180 ? 15.5 : 4.6}rem`};padding:9px;border-radius:12px;background:${dark}/.80);border:1px solid rgb(255 255 255/.16);opacity:0;visibility:hidden;transition:opacity .8s,visibility .8s;${text}`);
  const canvas = make<HTMLCanvasElement>(`display:block;width:${wide}px;height:${wide}px;cursor:ew-resize;touch-action:none;border-radius:5px;outline-offset:3px`, 'canvas');
  canvas.tabIndex = -1;
  canvas.setAttribute('role', 'img');
  const note = make(`width:${wide}px;margin-top:6px;font-style:italic;font-size:${small ? '.78rem' : '.9rem'};line-height:1.25;text-align:center;color:rgb(255 255 255/.84)`);
  sheet.append(canvas, note);
  const ink = canvas.getContext('2d')!;
  const sharp = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = canvas.height = wide * sharp;
  let shown = false;
  let now: { table: Table; angle: number } | null = null;
  let spot: [number, number] | null = null;
  const open = (yes: boolean) => {
    shown = yes;
    sheet.style.opacity = yes ? '1' : '0';
    sheet.style.visibility = yes ? 'visible' : 'hidden';
    choose(show, yes);
    paint();
  };
  const paint = () => {
    if (!shown || !now) return;
    const { table, angle } = now;
    const { n, push } = table;
    const b = Math.max(1, push);
    const cell = wide / n;
    ink.setTransform(sharp, 0, 0, sharp, 0, 0);
    ink.clearRect(0, 0, wide, wide);
    const split = b === 1 ? [1, 1] : b === 2 ? [2, 1] : [2, 2];
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const at = (Math.max(i, j) * n + Math.min(i, j)) * b;
        for (let c = 0; c < b; c++) {
          // Above the diagonal the later parts change sign, as the symmetry of such tables asks
          const x = (c && i === j ? 0 : numberAt(table, at + c, angle)) * (c && j > i ? -1 : 1);
          const a = Math.min(1, Math.abs(x) / 2.4);
          ink.fillStyle = x >= 0 ? `rgb(255 ${Math.round(168 - 40 * a)} ${Math.round(110 - 50 * a)}/${(0.05 + 0.85 * a).toFixed(3)})` : `rgb(${Math.round(120 - 30 * a)} ${Math.round(150 - 20 * a)} 255/${(0.05 + 0.80 * a).toFixed(3)})`;
          const gap = n > 20 ? 0.5 : 1;
          ink.fillRect(j * cell + ((c % split[0]) * cell) / split[0] + gap / 2, i * cell + (Math.floor(c / split[0]) * cell) / split[1] + gap / 2, cell / split[0] - gap, cell / split[1] - gap);
          if (n <= 8 && b === 1) {
            ink.fillStyle = 'rgb(255 255 255/.96)';
            ink.font = `${small ? 9.5 : 14}px Georgia,serif`;
            ink.textAlign = 'center';
            ink.textBaseline = 'middle';
            ink.fillText(push === 0 && i !== j ? '0' : x.toFixed(1).replace('-', '−'), (j + 0.5) * cell, (i + 0.54) * cell);
          }
        }
      }
    }
    if (spot) {
      ink.strokeStyle = '#fff';
      ink.lineWidth = 1.5;
      for (const [i, j] of [spot, [spot[1], spot[0]]]) ink.strokeRect(j * cell + 0.5, i * cell + 0.5, cell - 1, cell - 1);
      const x = numberAt(table, (Math.max(...spot) * n + Math.min(...spot)) * b, angle);
      note.textContent = `Row ${spot[0] + 1}, column ${spot[1] + 1}: ${x.toFixed(2).replace('-', '−')}`;
    } else note.textContent = idle;
  };
  let idle = 'Mirrored in the diagonal';
  const under = (e: PointerEvent): [number, number] | null => {
    if (!now) return null;
    const box = canvas.getBoundingClientRect();
    const k = (v: number) => Math.min(now!.table.n - 1, Math.max(0, Math.floor((v / wide) * now!.table.n)));
    const at: [number, number] = [k(e.clientY - box.top), k(e.clientX - box.left)];
    return now.table.push === 0 && at[0] !== at[1] ? null : at;
  };
  let grip: number | null = null;
  canvas.addEventListener('pointerdown', (e) => { spot = under(e); grip = e.clientX; canvas.setPointerCapture(e.pointerId); paint(); });
  canvas.addEventListener('pointermove', (e) => {
    if (grip === null) { spot = under(e); paint(); return; }
    if (spot && e.clientX !== grip) on.edit(spot[0], spot[1], (e.clientX - grip) * 0.03);
    grip = e.clientX;
  });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { grip = null; });
  canvas.addEventListener('pointerleave', () => { if (grip === null) { spot = null; paint(); } });
  canvas.addEventListener('keydown', (e) => {
    if (!now || e.key === 'Tab') return;
    const n = now.table.n;
    const [di, dj] = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key] ?? [0, 0];
    const by = { '+': 0.2, '=': 0.2, '-': -0.2 }[e.key] ?? 0;
    if (!di && !dj && !by) return;
    e.preventDefault();
    const only = now.table.push === 0;
    spot = spot ? [(spot[0] + (only ? di + dj : di) + n) % n, (spot[1] + (only ? di + dj : dj) + n) % n] : [0, 0];
    if (by) on.edit(spot[0], spot[1], by);
    paint();
  });
  canvas.addEventListener('blur', () => { spot = null; paint(); });
  guard(canvas);
  container.append(veil, foot, sheet, card, controls);

  const tags = Array.from({ length: 8 }, () => {
    const t = make(`position:absolute;left:0;top:0;pointer-events:none;${text};font-size:${small ? '.86rem' : '1.02rem'};line-height:1;white-space:nowrap;padding:.3em .55em;border-radius:9em;background:${dark}/.66);opacity:0`, 'span');
    t.setAttribute('aria-hidden', 'true');
    container.append(t);
    return t;
  });

  return {
    /** Shows the buttons and figures */
    show() {
      for (const e of [foot, card, controls]) e.style.opacity = '1';
      controls.style.visibility = 'visible';
      canvas.tabIndex = 0;
    },
    open,
    get shown() { return shown; },
    /** Where the table is on the screen */
    box() { const [a, b] = [sheet.getBoundingClientRect(), container.getBoundingClientRect()]; return { left: a.left - b.left, top: a.top - b.top, right: a.right - b.left, bottom: a.bottom - b.top }; },
    table(table: Table, angle: number) {
      now = { table, angle };
      idle = table.push === 0 ? 'Only the diagonal is filled' : table.push === 1 ? 'Mirrored in the diagonal' : `Each square holds ${table.push} numbers`;
      canvas.setAttribute('aria-label', `The table of random numbers, ${table.n} by ${table.n}. Arrow keys choose a number, plus and minus change it.`);
      paint();
    },
    read(first: string, second: string) {
      if (main.textContent !== first) main.textContent = first;
      if (side.textContent !== second) side.textContent = second;
    },
    set(n: number, share: number, fill: Fill, push: Push) {
      rows.input.value = `${n}`;
      rows.words.textContent = `${n} rows`;
      time.input.value = `${Math.round(share * 1000)}`;
      for (const [f, b] of fills) choose(b, f === fill && push !== 0);
      for (const [p, b] of pushes) choose(b, p === push);
    },
    tag(i: number, words: string, x: number, y: number, seen: number) {
      const t = tags[i];
      if (!t) return;
      t.style.opacity = seen.toFixed(3);
      if (seen < 0.01) return;
      if (t.textContent !== words) t.textContent = words;
      t.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    },
    dispose() { for (const e of [veil, foot, sheet, card, controls, ...tags]) e.remove(); },
  };
}
