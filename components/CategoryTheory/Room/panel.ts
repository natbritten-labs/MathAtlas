import { ABOUT } from './words';

const INK = '9 9 13', PALE = '255 247 236', ACCENT = '236 178 138';
interface Doings {
  choose(left: boolean, by: 1 | -1): void;
  lamp(left: boolean): void;
  pens(part: number): void;
  drawing(on: boolean): void;
  /** A finished stroke, in CSS pixels from the top left corner */
  drawn(stroke: { x: number; y: number }[]): void;
}

/** Controls over the picture, and the sheet that catches a drawing */
export function createPanel(container: HTMLElement, tall: boolean, on: Doings) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown', 'wheel']) e.addEventListener(type, (event) => event.stopPropagation()); };
  const text = `font-family:Georgia,serif;font-variant-numeric:lining-nums;color:rgb(${PALE}/.95);text-shadow:0 0 3px rgb(${INK}),0 0 10px rgb(${INK})`;
  const veil = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(52rem,170vw) ${tall ? 14 : 11}rem at 50% max(5.6rem,calc(7.5svh + 2rem)),rgb(${INK}/.62),rgb(${INK}/.42) 55%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${tall ? 17 : 7}rem;pointer-events:none;background:linear-gradient(to top,rgb(${INK}/${tall ? .9 : .7}),rgb(${INK}/${tall ? '.6) 62%' : '.3) 50%'},transparent);opacity:0;transition:opacity 1.4s`);
  for (const e of [veil, foot]) e.setAttribute('aria-hidden', 'true');

  const rows = make(`position:absolute;display:flex;flex-direction:column;gap:${tall ? 0.35 : 0.45}rem;${tall ? 'left:.4rem;right:.4rem;bottom:4.1rem;align-items:center' : 'left:1.4rem;right:1.4rem;bottom:1rem'};${text};font-style:italic;font-size:${tall ? 0.95 : 1}rem;opacity:0;visibility:hidden;transition:opacity 1.2s;pointer-events:none`);
  const button = (words: string, press: () => void, label = '') => {
    const b = make<HTMLButtonElement>(`pointer-events:auto;min-height:2.6rem;min-width:2.6rem;padding:0 ${words.length < 2 ? 0.4 : tall ? 0.8 : 0.95}rem;border-radius:9rem;border:1px solid rgb(${PALE}/.24);background:rgb(${INK}/.68);color:inherit;font:inherit;white-space:nowrap;cursor:pointer;touch-action:manipulation;transition:border-color .3s,opacity .3s`, 'button');
    b.type = 'button';
    b.textContent = words;
    if (label) b.setAttribute('aria-label', label);
    b.addEventListener('click', press);
    return b;
  };
  const press = (b: HTMLElement, down: boolean) => { b.setAttribute('aria-pressed', String(down)); b.style.borderColor = down ? `rgb(${ACCENT}/.85)` : `rgb(${PALE}/.24)`; };
  const group = (name: string, all: HTMLElement[]) => {
    const g = make(`display:flex;align-items:center;justify-content:center;gap:${tall ? 0.3 : 0.4}rem`);
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', name);
    g.append(...all);
    return g;
  };
  /** The drawing on one wall, and its lamp */
  const wall = (left: boolean) => {
    const side = left ? 'left' : 'right', name = make(`min-width:${tall ? 3.3 : 4}rem;text-align:center;font-size:1.1em`, 'span');
    name.setAttribute('aria-live', 'polite');
    const lamp = button('Lamp', () => on.lamp(left), `Lamp for the ${side} wall`);
    const all = [button('‹', () => on.choose(left, -1), `Previous drawing for the ${side} wall`), name, button('›', () => on.choose(left, 1), `Next drawing for the ${side} wall`)];
    return { name, lamp, all };
  };
  const a = wall(true), b = wall(false);
  const slider = make<HTMLInputElement>(`pointer-events:auto;width:${tall ? 9 : 11}rem;height:2.4rem;margin:0;accent-color:rgb(${ACCENT});cursor:pointer;touch-action:pan-y`, 'input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '1000';
  slider.value = '1000';
  slider.setAttribute('aria-label', 'Move the two points of light along the drawings');
  slider.addEventListener('input', () => on.pens(+slider.value / 1000));
  const trace = make('white-space:nowrap', 'span');
  trace.textContent = 'Trace';
  const draw = button('Draw your own', () => on.drawing(!sheetOn)), ask = button('About', () => (card.hidden ? open() : close()));
  ask.setAttribute('aria-expanded', 'false');
  if (tall) {
    rows.append(
      group('Drawings', [...a.all, make('width:.5rem'), ...b.all]),
      group('Trace', [trace, slider]),
      group('Lamps and more', [a.lamp, draw, ask, b.lamp]),
    );
  } else {
    const line = make('display:flex;justify-content:space-between;align-items:flex-end'), right = make('display:flex;flex-direction:column;gap:.45rem;align-items:flex-end');
    const left = group('Left wall', [...a.all, a.lamp]);
    left.style.marginLeft = '3.2rem';
    right.append(group('Trace and draw', [trace, slider, draw, ask]), group('Right wall', [b.lamp, ...b.all]));
    line.append(left, right);
    rows.append(line);
  }
  for (const e of rows.querySelectorAll<HTMLElement>('button,input')) guard(e);

  // ---- the sheet for drawing on
  let sheetOn = false, stroke: { x: number; y: number }[] | null = null;
  const sheet = make('position:absolute;inset:0;touch-action:none;cursor:crosshair;display:none');
  sheet.innerHTML = '<svg width="100%" height="100%" aria-hidden="true"><path fill="none" stroke="#17100f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" opacity=".88"/></svg>';
  const ink = sheet.querySelector('path')!;
  guard(sheet);
  const where = (e: PointerEvent) => { const r = sheet.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const show = () => ink.setAttribute('d', stroke?.length ? `M${stroke.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}` : '');
  sheet.addEventListener('pointerdown', (e) => { sheet.setPointerCapture(e.pointerId); stroke = [where(e)]; show(); });
  sheet.addEventListener('pointermove', (e) => {
    if (!stroke) return;
    const p = where(e), q = stroke[stroke.length - 1];
    if (Math.hypot(p.x - q.x, p.y - q.y) > 2) { stroke.push(p); show(); }
  });
  const lift = () => { const done = stroke; stroke = null; show(); if (done) on.drawn(done); };
  sheet.addEventListener('pointerup', lift);
  sheet.addEventListener('pointercancel', () => { stroke = null; show(); });

  const card = make(`position:absolute;z-index:3;${tall ? 'left:.7rem;right:.7rem;top:5rem;bottom:4.2rem' : 'right:1.4rem;bottom:8rem;width:29rem;max-height:calc(100% - 20rem)'};overflow:auto;padding:1rem 1.3rem 1.2rem;border-radius:1rem;background:rgb(${INK}/.97);border:1px solid rgb(${PALE}/.16);font:.97rem/1.46 Georgia,serif;color:rgb(${PALE}/.92);touch-action:pan-y;cursor:auto`);
  card.hidden = true;
  card.tabIndex = -1;
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'About this picture');
  for (const [name, words] of ABOUT) {
    const h = make(`font-style:italic;color:rgb(${ACCENT});margin-top:.55rem`, 'h2'), p = make('margin:0', 'p');
    h.textContent = name;
    p.textContent = words;
    card.append(h, p);
  }
  const shut = button('Close', () => close());
  shut.style.marginTop = '.9rem';
  card.append(shut);
  guard(card);
  const open = () => { card.hidden = false; card.scrollTop = 0; ask.setAttribute('aria-expanded', 'true'); card.focus({ preventScroll: true }); };
  const close = () => { card.hidden = true; ask.setAttribute('aria-expanded', 'false'); ask.focus({ preventScroll: true }); };
  // Caught on the way down, since the card keeps its own key presses to itself
  const escape = (e: KeyboardEvent) => { if (e.key !== 'Escape') return; if (!card.hidden) close(); else if (sheetOn) on.drawing(false); };
  document.addEventListener('keydown', escape, true);
  container.append(veil, foot, sheet, rows, card);

  return {
    controls() { rows.style.opacity = foot.style.opacity = '1'; rows.style.visibility = 'visible'; },
    set(left: string, right: string, lamps: [boolean, boolean]) {
      a.name.textContent = left;
      b.name.textContent = right;
      press(a.lamp, lamps[0]);
      press(b.lamp, lamps[1]);
    },
    pens(part: number) { if (document.activeElement !== slider || part === 1) slider.value = `${Math.round(part * 1000)}`; },
    sheet(to: boolean) {
      sheetOn = to;
      sheet.style.display = to ? 'block' : 'none';
      press(draw, to);
      draw.textContent = to ? 'Stop drawing' : 'Draw your own';
      if (!to) { stroke = null; show(); }
    },
    dispose() {
      document.removeEventListener('keydown', escape, true);
      for (const e of [veil, foot, sheet, rows, card]) e.remove();
    },
  };
}
