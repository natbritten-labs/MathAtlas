import * as THREE from 'three';
import { PRIMES } from '@/lib/schemes/chart';

const CELL = 128, ACROSS = 32;
/** Rows of the picture that holds every number and polynomial. A polynomial takes two cells each way. */
export const DOWN = 20;
const POLYNOMIALS = 12;
// Faces whose figures all stand on the line, so that 11 does not look like two
const SERIF = 'Baskerville,"Palatino Linotype",Palatino,"Times New Roman",serif';

const blank = (w: number, h: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d')! };
};
const textured = (canvas: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
};

/** Every number and polynomial that is engraved on the chart, in one picture */
export function createAtlas(polynomials: string[]) {
  const { canvas, ctx } = blank(CELL * ACROSS, CELL * DOWN);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const cells = new Map<string, number>();
  let next = 0;
  const write = (words: string, size: number) => {
    ctx.font = `italic ${size}px ${SERIF}`;
    ctx.font = `italic ${size * Math.min(1, (CELL - 14) / ctx.measureText(words).width)}px ${SERIF}`;
    ctx.fillText(words, ((next % ACROSS) + 0.5) * CELL, (Math.floor(next / ACROSS) + 0.53) * CELL);
    return next++;
  };
  for (let n = 0; n < 31; n++) cells.set(`n${n}`, write(`${n}`, 104));
  for (const p of PRIMES) cells.set(`p${p}`, write(`${p}`, 92));
  polynomials.forEach((words, i) => {
    const column = (i * 2) % ACROSS, row = POLYNOMIALS + Math.floor((i * 2) / ACROSS) * 2, signs = [...words.matchAll(/ [+−] /g)], cut = signs.length > 1 ? signs[1].index : 0;
    // Three terms go on two lines, so that they can be large
    const lines = cut ? [words.slice(0, cut), words.slice(cut + 1)] : [words];
    lines.forEach((line, j) => {
      ctx.font = `italic 104px ${SERIF}`;
      ctx.font = `italic ${104 * Math.min(1, 238 / ctx.measureText(line).width)}px ${SERIF}`;
      ctx.fillText(line, (column + 1) * CELL, (row + 1.04 + (cut ? j * 0.78 - 0.39 : 0)) * CELL);
    });
    cells.set(words, row * ACROSS + column);
  });
  return {
    texture: textured(canvas),
    cell: (name: string) => cells.get(name) ?? -1,
    /** left, bottom, width, height of a cell, for a flat drawing */
    frame(name: string): [number, number, number, number] {
      const at = cells.get(name)!;
      return [(at % ACROSS) / ACROSS, 1 - (Math.floor(at / ACROSS) + 1) / DOWN, 1 / ACROSS, 1 / DOWN];
    },
  };
}

/** The equation, lettered beside the place where the gold sets out */
export function createTitle() {
  const { canvas, ctx } = blank(1024, 256), texture = textured(canvas);
  return {
    texture,
    write(words: string) {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, 1024, 256);
      ctx.fillStyle = '#fff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `italic 600 168px ${SERIF}`;
      ctx.fillText(words, 512, 134);
      texture.needsUpdate = true;
    },
  };
}

const INK = '#2a150b';
type Pen = CanvasRenderingContext2D;
const path = (c: Pen, d: string, fill: string | null, width = 0, stroke = INK) => {
  const p = new Path2D(d);
  if (fill) { c.fillStyle = fill; c.fill(p); }
  if (width) { c.lineWidth = width; c.strokeStyle = stroke; c.stroke(p); }
  return p;
};
/** A wind rose of thirty-two points, in the colours of the old charts */
export function drawRose() {
  const { canvas, ctx: c } = blank(1024, 1024);
  c.translate(512, 512);
  const ring = (r: number, w: number, colour = INK) => { c.beginPath(); c.arc(0, 0, r, 0, 2 * Math.PI); c.lineWidth = w; c.strokeStyle = colour; c.stroke(); };
  c.beginPath(); c.arc(0, 0, 372, 0, 2 * Math.PI); c.fillStyle = 'rgba(226,196,142,.94)'; c.fill();
  const point = (a: number, long: number, wide: number, base: number, dark: string, pale: string) => {
    c.save();
    c.rotate(a);
    for (const side of [-1, 1]) {
      c.beginPath(); c.moveTo(0, -long); c.lineTo(side * wide, -base); c.lineTo(0, 0); c.closePath();
      c.fillStyle = side < 0 ? dark : pale; c.fill();
      c.lineWidth = 2.5; c.strokeStyle = INK; c.stroke();
    }
    c.restore();
  };
  ring(372, 5); ring(360, 2);
  for (let i = 0; i < 128; i++) { c.save(); c.rotate((i * Math.PI) / 64); c.fillStyle = INK; c.fillRect(-1, -360, 2, i % 4 ? 10 : 20); c.restore(); }
  ring(338, 2);
  for (let i = 0; i < 16; i++) point(((i + 0.5) * Math.PI) / 8, 330, 17, 190, '#31604c', '#e6c98f');
  for (let i = 0; i < 8; i++) point(((i + 0.5) * Math.PI) / 4, 352, 32, 150, '#1f4a6b', '#ecd29a');
  for (let i = 0; i < 4; i++) point(((i + 0.5) * Math.PI) / 2, 388, 46, 118, '#9a2f16', '#f0d8a4');
  for (let i = 0; i < 4; i++) point((i * Math.PI) / 2, 462, 56, 104, '#183f63', '#d79b35');
  c.beginPath(); c.arc(0, 0, 52, 0, 2 * Math.PI); c.fillStyle = '#d79b35'; c.fill(); ring(52, 5); ring(40, 2);
  for (let i = 0; i < 8; i++) { c.save(); c.rotate((i * Math.PI) / 4); c.beginPath(); c.ellipse(0, -20, 7, 16, 0, 0, 2 * Math.PI); c.fillStyle = '#9a2f16'; c.fill(); c.lineWidth = 1.5; c.stroke(); c.restore(); }
  // the lily that marks north
  const lily = 'M0 -512 C18 -490 20 -474 8 -458 L-8 -458 C-20 -474 -18 -490 0 -512Z M-10 -460 C-34 -462 -40 -486 -26 -496 C-38 -478 -22 -472 -8 -470Z M10 -460 C34 -462 40 -486 26 -496 C38 -478 22 -472 8 -470Z';
  path(c, lily, '#9a2f16', 2);
  return textured(canvas);
}

/** Four groups of hills, side by side, for the blank parts of the sheet */
export function drawCountry() {
  const S = 512, { canvas, ctx: c } = blank(S * 4, S);
  c.fillStyle = '#000';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.lineCap = c.lineJoin = 'round';
  let seed = 11;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const stroke = (points: [number, number][], width: number, loud = 1) => {
    // a graver enters and leaves the plate lightly
    for (let i = 1; i < points.length; i++) {
      const q = i / (points.length - 1);
      c.lineWidth = width * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, 0.15 + q * 0.85)));
      c.strokeStyle = `rgba(255,255,255,${loud})`;
      c.beginPath(); c.moveTo(...points[i - 1]); c.lineTo(...points[i]); c.stroke();
    }
  };
  const cover = (points: [number, number][]) => { c.fillStyle = '#000'; c.beginPath(); points.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fill(); };
  const hill = (x: number, base: number, wide: number, high: number) => {
    const n = 44, lean = 0.42 + random() * 0.16, rough = random() * 9, ridge: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      const q = i / n, up = q < lean ? Math.sin((q / lean) * Math.PI / 2) ** 1.5 : Math.cos(((q - lean) / (1 - lean)) * Math.PI / 2) ** 1.25;
      ridge.push([x + (q - 0.5) * wide, base - high * up * (1 + 0.06 * Math.sin(q * 21 + rough) + 0.035 * Math.sin(q * 47 + rough * 3))]);
    }
    cover([...ridge, [x + wide / 2, base + 8], [x - wide / 2, base + 8]]);
    stroke(ridge, 6);
    // the side away from the light
    for (let i = Math.round(n * lean); i < n; i++) for (const half of [0, 0.5]) {
      const [x0, y0] = ridge[i], y = y0 + half * (ridge[i + 1][1] - y0), long = (base - y) * (0.5 + 0.38 * random()), across = x0 + half * (wide / n);
      stroke(Array.from({ length: 8 }, (_, j) => [across + (j / 7) ** 1.5 * long * 0.24, y + (j / 7) * long] as [number, number]), 3.2, 0.9);
    }
    for (let i = 4; i < n * lean; i += 4) { const [x0, y0] = ridge[i], long = (base - y0) * 0.22 * random(); stroke([[x0 + 3, y0 + 7], [x0 + 1, y0 + 7 + long]], 2.4, 0.8); }
  };
  const frame = (i: number, go: () => void) => { c.save(); c.translate(i * S, 0); c.beginPath(); c.rect(4, 4, S - 8, S - 8); c.clip(); go(); c.restore(); };
  frame(0, () => { hill(200, 360, 250, 210); hill(345, 385, 260, 150); hill(130, 400, 200, 110); });
  frame(1, () => { hill(300, 360, 280, 240); hill(165, 385, 240, 170); });
  frame(2, () => { hill(150, 350, 210, 130); hill(330, 355, 240, 190); hill(250, 395, 240, 120); });
  frame(3, () => { hill(256, 380, 360, 150); });
  return textured(canvas);
}
