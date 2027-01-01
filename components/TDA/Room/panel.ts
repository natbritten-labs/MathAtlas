import { CLOUDS, type Cloud } from '@/lib/tda/clouds';
import type { Garden } from '@/lib/tda/lilies';
import { smooth } from '@/components/shared/room/stage';
import { across, buttonOf, LONG, padsSay } from './words';

interface Controls {
  size(r: number): void;
  noise(to: number): void;
  cloud(kind: Cloud): void;
  /** A bar was tapped */
  bar(pool: number): void;
}

const INK = '5 16 14';
/** The colours of the great pools’ flowers, for their bars */
const BARS = ['rgb(236 92 116)', 'rgb(250 240 214)', 'rgb(255 168 190)', 'rgb(250 196 92)', 'rgb(186 170 250)', 'rgb(255 140 100)'];

/** The words, the barcode and the controls that lie over the picture */
export function createPanel(container: HTMLElement, small: boolean, on: Controls) {
  const make = <T extends HTMLElement = HTMLDivElement>(css: string, tag = 'div') => {
    const e = document.createElement(tag) as T;
    e.style.cssText = css;
    return e;
  };
  const narrow = !small && container.clientWidth < 1180;
  const text = `font-family:Georgia,serif;color:rgb(255 255 255/.94);text-shadow:0 0 3px rgb(${INK}),0 0 10px rgb(${INK});font-variant-numeric:lining-nums tabular-nums`;
  const head = make(`position:absolute;inset:0;pointer-events:none;background:radial-gradient(min(46rem,135vw) ${small ? 13 : 10}rem at 50% max(6.6rem,calc(7.5svh + 2.7rem)),rgb(${INK}/.66),rgb(${INK}/.46) 52%,rgb(${INK}/.12) 82%,transparent)`);
  const foot = make(`position:absolute;inset:auto 0 0 0;height:${small ? 22 : 16.5}rem;pointer-events:none;background:linear-gradient(to top,rgb(${INK}/.95),rgb(${INK}/.82) 58%,rgb(${INK}/.44) 80%,transparent);opacity:0;transition:opacity 1.2s`);
  // When the pads are largest they reach under the words and the bars, and this takes them back into the dark there
  const [solid, clear] = small ? [18, 21.5] : [11.5, 16];
  const veil = make(`position:absolute;inset:0;pointer-events:none;opacity:0;background:linear-gradient(to top,rgb(${INK}/.9) ${solid}rem,transparent ${clear}rem),linear-gradient(to bottom,rgb(${INK}/.62) ${small ? 10.5 : 9}rem,transparent ${small ? 14.5 : 13}rem)`);
  for (const e of [head, foot, veil]) e.setAttribute('aria-hidden', 'true');
  const guard = (e: HTMLElement) => { for (const type of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) e.addEventListener(type, (event) => event.stopPropagation()); };

  // ---- the barcode, with the slider for the pads under it on the same scale
  const WIDE = small ? Math.min(400, container.clientWidth - 32) : narrow ? 300 : 430;
  const HIGH = small ? 64 : 104;
  const record = make(`position:absolute;${small ? 'left:50%;margin-left:-' + WIDE / 2 + 'px;bottom:9.55rem' : 'left:4.75rem;bottom:1.05rem'};width:${WIDE}px;${text};opacity:0;transition:opacity 1.2s`);
  const lines = make('display:flex;justify-content:space-between;align-items:baseline;white-space:nowrap;pointer-events:none');
  const main = make(`font-size:${small ? 1 : 1.16}rem`, 'span');
  const side = make(`font-style:italic;font-size:${small ? 0.9 : 1}rem;color:rgb(255 255 255/.84)`, 'span');
  lines.append(main, side);
  const canvas = make<HTMLCanvasElement>(`display:block;width:${WIDE}px;height:${HIGH}px;margin:.3rem 0 0;cursor:pointer;touch-action:pan-y`, 'canvas');
  canvas.width = WIDE * 2;
  canvas.height = HIGH * 2;
  canvas.setAttribute('aria-hidden', 'true');
  const g = canvas.getContext('2d')!;
  // The thumb’s middle runs from half its width in to half its width short of the end, so the scale is set in by as much
  const INSET = 8;
  const pads = make<HTMLInputElement>(`display:block;width:${WIDE}px;height:${small ? 2 : 1.7}rem;margin:0;accent-color:rgb(160 205 110);cursor:pointer;touch-action:pan-y;opacity:0;transition:opacity 1s`, 'input');
  pads.type = 'range';
  [pads.min, pads.step] = ['0.04', '0.005'];
  pads.setAttribute('aria-label', 'Size of the pads');
  pads.addEventListener('input', () => on.size(+pads.value));
  guard(pads);
  guard(canvas);
  record.append(lines, canvas, pads);

  // ---- which cloud, and how noisy
  const row = make(`position:absolute;display:flex;flex-direction:column;${small ? 'left:0;right:0;bottom:4.1rem;align-items:center;gap:.25rem' : 'right:1.5rem;bottom:1.15rem;align-items:flex-end;gap:.55rem'};${text};font-style:italic;font-size:${small ? '.9rem' : '1rem'};opacity:0;visibility:hidden;transition:opacity 1s`);
  row.setAttribute('role', 'group');
  row.setAttribute('aria-label', 'The buds');
  const label = make<HTMLLabelElement>('display:flex;align-items:center;gap:.8rem;min-height:2.2rem', 'label');
  const named = make('', 'span');
  named.textContent = 'Noise';
  const shake = make<HTMLInputElement>(`width:${small ? 11 : 9}rem;height:2.2rem;margin:0;accent-color:rgb(255 168 190);cursor:pointer;touch-action:pan-y`, 'input');
  shake.type = 'range';
  [shake.min, shake.max, shake.step] = ['0', '1', '0.05'];
  shake.setAttribute('aria-label', 'Noise');
  shake.addEventListener('input', () => on.noise(+shake.value));
  guard(shake);
  label.append(named, shake);
  const choice = make(`display:flex;gap:${small ? 0.3 : 0.5}rem;${narrow ? 'flex-wrap:wrap;justify-content:flex-end;max-width:17rem' : ''}`);
  const buttons = CLOUDS.map((kind) => {
    const b = make<HTMLButtonElement>(`min-height:2.75rem;padding:0 ${small ? 0.62 : 0.95}rem;border-radius:9rem;border:1px solid rgb(255 255 255/.25);background:rgb(${INK}/.72);color:inherit;font:inherit;cursor:pointer;white-space:nowrap;transition:border-color .3s`, 'button');
    b.type = 'button';
    b.textContent = buttonOf(kind);
    b.addEventListener('click', () => on.cloud(kind));
    guard(b);
    choice.append(b);
    return { b, kind };
  });
  row.append(label, choice);
  container.append(head, foot, veil, record, row);

  let top = 1;
  let rows: { pool: number; y: number; h: number }[] = [];
  const at = (r: number) => INSET + (r / top) * (WIDE - 2 * INSET);
  const COMB = small ? 12 : 17;

  canvas.addEventListener('pointerup', (e) => {
    const box = canvas.getBoundingClientRect();
    const [x, y] = [e.clientX - box.left, e.clientY - box.top];
    const r = ((x - INSET) / (WIDE - 2 * INSET)) * top;
    let best = -1;
    let near = 12;
    for (const { pool, y: mid } of rows) {
      const { birth, death } = bars!.pools[pool];
      const d = Math.abs(mid - y) + (Math.max(0, birth - r, r - death) / top) * WIDE * 0.5;
      if (d < near) { near = d; best = pool; }
    }
    if (best >= 0) on.bar(best);
  });
  let bars: Garden | null = null;

  return {
    record() { record.style.opacity = '1'; foot.style.opacity = '1'; },
    show() { for (const e of [row, record, foot, pads]) e.style.opacity = '1'; row.style.visibility = 'visible'; },
    set(kind: Cloud, noise: number) {
      shake.value = `${noise}`;
      for (const { b, kind: of } of buttons) {
        b.style.borderColor = of === kind ? 'rgb(190 225 140/.95)' : 'rgb(255 255 255/.25)';
        b.setAttribute('aria-pressed', String(of === kind));
      }
    },
    garden(garden: Garden, most: number) {
      bars = garden;
      top = most;
      pads.max = `${most}`;
      // By birth, and the long-lived with more room
      const order = garden.pools.map((p, pool) => ({ pool, birth: p.birth, weight: p.death - p.birth > LONG ? 6 : 1 })).sort((a, b) => a.birth - b.birth);
      const total = order.reduce((s, o) => s + o.weight, 0);
      const step = Math.min((HIGH - COMB - 6) / total, 2.2);
      let y = COMB + 4;
      rows = order.map(({ pool, weight }) => { const h = weight * step; y += h; return { pool, y: y - h / 2, h }; });
    },
    /** Draws the record: everything that has happened by radius `seen`, and a line at the present radius */
    draw(r: number, seen: number, chosen: number) {
      if (!bars) return;
      g.setTransform(2, 0, 0, 2, 0, 0);
      g.clearRect(0, 0, WIDE, HIGH);
      g.lineCap = 'butt';
      // The rafts: one hairline for each, from the start to where it joins another
      const { joins, pools } = bars;
      g.strokeStyle = 'rgb(176 208 132/.62)';
      g.lineWidth = Math.max(0.35, (COMB / (joins.length + 1)) * 0.6);
      g.beginPath();
      [...joins, Infinity].forEach((end, i) => {
        const y = COMB - ((i + 0.5) / (joins.length + 1)) * COMB + 0.5;
        g.moveTo(at(0), y);
        g.lineTo(at(Math.min(end, seen, top)), y);
      });
      g.stroke();
      for (const { pool, y, h } of rows) {
        const { birth, death } = pools[pool];
        if (birth >= seen) continue;
        const long = death - birth > LONG;
        const live = birth <= r && r < death;
        const end = Math.min(death, seen);
        const wide = long ? Math.min(h * 0.62, 6) : Math.max(1, Math.min(h * 0.7, 2.4));
        g.globalAlpha = live || pool === chosen ? 1 : 0.8;
        g.strokeStyle = long ? BARS[pool % BARS.length] : 'rgb(208 226 196)';
        g.lineWidth = wide + (pool === chosen ? 2 : 0);
        g.lineCap = long ? 'round' : 'butt';
        g.beginPath();
        g.moveTo(at(birth), y);
        g.lineTo(Math.max(at(birth) + 1, at(end)), y);
        g.stroke();
      }
      g.globalAlpha = 1;
      g.fillStyle = 'rgb(255 255 255/.9)';
      g.fillRect(at(r) - 0.6, 0, 1.2, HIGH);
    },
    read(r: number, second: string) {
      const first = padsSay(r);
      if (main.textContent !== first) { main.textContent = first; pads.setAttribute('aria-valuetext', `${across(r)} centimetres across`); }
      if (side.textContent !== second) side.textContent = second;
      pads.value = `${r}`;
      veil.style.opacity = smooth((r - 0.36) / 0.3).toFixed(3);
    },
    dispose() { for (const e of [head, foot, veil, record, row]) e.remove(); },
  };
}
