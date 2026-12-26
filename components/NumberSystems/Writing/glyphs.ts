import { egyptian, placesOf, roman, type ScriptId } from '@/lib/number-systems/numerals';

/** Signs drawn by this page, each in a box of the size given. */
type Draw = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => void;
const path = (ctx: CanvasRenderingContext2D, run: () => void, fill = false) => { ctx.beginPath(); run(); if (fill) ctx.fill(); else ctx.stroke(); };
const EGYPT: Draw[] = [
  // 1, a stroke
  (c, x, y, w, h) => path(c, () => { c.moveTo(x + w / 2, y + h * 0.12); c.lineTo(x + w / 2, y + h * 0.88); }),
  // 10, a hobble for cattle
  (c, x, y, w, h) => path(c, () => { c.moveTo(x + w * 0.2, y + h * 0.88); c.lineTo(x + w * 0.2, y + h * 0.45); c.arc(x + w / 2, y + h * 0.45, w * 0.3, Math.PI, 0); c.lineTo(x + w * 0.8, y + h * 0.88); }),
  // 100, a coil of rope
  (c, x, y, w, h) => path(c, () => { for (let k = 0; k <= 60; k++) { const t = (k / 60) * 4.2 * Math.PI; const r = Math.min(w, h) * (0.05 + 0.31 * (k / 60)); const [px, py] = [x + w / 2 + r * Math.cos(t), y + h * 0.44 + r * Math.sin(t)]; if (k) c.lineTo(px, py); else c.moveTo(px, py); } c.lineTo(x + w * 0.78, y + h * 0.9); }),
  // 1000, a lotus
  (c, x, y, w, h) => { path(c, () => { c.moveTo(x + w / 2, y + h * 0.42); c.lineTo(x + w / 2, y + h * 0.84); c.moveTo(x + w * 0.25, y + h * 0.9); c.quadraticCurveTo(x + w / 2, y + h * 0.76, x + w * 0.75, y + h * 0.9); }); path(c, () => { c.moveTo(x + w / 2, y + h * 0.46); c.quadraticCurveTo(x + w * 0.12, y + h * 0.36, x + w * 0.12, y + h * 0.1); c.lineTo(x + w * 0.34, y + h * 0.22); c.lineTo(x + w / 2, y + h * 0.06); c.lineTo(x + w * 0.66, y + h * 0.22); c.lineTo(x + w * 0.88, y + h * 0.1); c.quadraticCurveTo(x + w * 0.88, y + h * 0.36, x + w / 2, y + h * 0.46); }, true); },
  // 10 000, a finger
  (c, x, y, w, h) => path(c, () => { c.moveTo(x + w * 0.36, y + h * 0.9); c.lineTo(x + w * 0.36, y + h * 0.35); c.quadraticCurveTo(x + w * 0.38, y + h * 0.08, x + w * 0.74, y + h * 0.16); c.quadraticCurveTo(x + w * 0.6, y + h * 0.26, x + w * 0.62, y + h * 0.45); c.lineTo(x + w * 0.62, y + h * 0.9); c.closePath(); }),
  // 100 000, a tadpole
  (c, x, y, w, h) => { path(c, () => c.ellipse(x + w * 0.38, y + h * 0.4, w * 0.24, h * 0.2, 0, 0, 2 * Math.PI), true); path(c, () => { c.moveTo(x + w * 0.55, y + h * 0.48); c.quadraticCurveTo(x + w * 0.9, y + h * 0.55, x + w * 0.72, y + h * 0.88); c.moveTo(x + w * 0.36, y + h * 0.58); c.lineTo(x + w * 0.28, y + h * 0.84); }); },
  // 1 000 000, a figure with raised arms
  (c, x, y, w, h) => { path(c, () => c.arc(x + w / 2, y + h * 0.27, Math.min(w, h) * 0.1, 0, 2 * Math.PI), true); path(c, () => { c.moveTo(x + w / 2, y + h * 0.36); c.lineTo(x + w / 2, y + h * 0.62); c.moveTo(x + w * 0.12, y + h * 0.1); c.lineTo(x + w * 0.2, y + h * 0.42); c.lineTo(x + w * 0.8, y + h * 0.42); c.lineTo(x + w * 0.88, y + h * 0.1); c.moveTo(x + w / 2, y + h * 0.62); c.lineTo(x + w * 0.82, y + h * 0.7); c.lineTo(x + w * 0.62, y + h * 0.9); c.moveTo(x + w / 2, y + h * 0.62); c.lineTo(x + w * 0.34, y + h * 0.9); c.lineTo(x + w * 0.72, y + h * 0.9); }); },
];
const wedge: Draw = (c, x, y, w, h) => { path(c, () => { c.moveTo(x + w * 0.12, y + h * 0.12); c.lineTo(x + w * 0.88, y + h * 0.12); c.lineTo(x + w * 0.5, y + h * 0.46); c.closePath(); }, true); path(c, () => { c.moveTo(x + w / 2, y + h * 0.3); c.lineTo(x + w / 2, y + h * 0.94); }); };
const corner: Draw = (c, x, y, w, h) => path(c, () => { c.moveTo(x + w * 0.9, y + h * 0.1); c.quadraticCurveTo(x + w * 0.5, y + h * 0.42, x + w * 0.08, y + h * 0.5); c.quadraticCurveTo(x + w * 0.5, y + h * 0.58, x + w * 0.9, y + h * 0.9); c.quadraticCurveTo(x + w * 0.62, y + h * 0.5, x + w * 0.9, y + h * 0.1); }, true);
const shell: Draw = (c, x, y, w, h) => { path(c, () => c.ellipse(x + w / 2, y + h / 2, w * 0.42, h * 0.36, 0, 0, 2 * Math.PI)); path(c, () => { for (const t of [-0.2, 0.02, 0.24]) { c.moveTo(x + w * (0.5 + t), y + h * 0.24); c.quadraticCurveTo(x + w * (0.42 + t), y + h / 2, x + w * (0.5 + t), y + h * 0.76); } }); };

export interface Sign { x: number; y: number; w: number; h: number; draw: Draw }
interface Block { w: number; h: number; signs: Sign[] }
const grid = (count: number, across: number, w: number, h: number, draw: Draw, x0 = 0, y0 = 0): Sign[] => Array.from({ length: count }, (_, i) => ({ x: x0 + (i % across) * w, y: y0 + Math.floor(i / across) * h, w, h, draw }));
/** One sexagesimal place: corners for tens, then wedges for ones. */
function sixty(d: number): Block {
  const [t, o] = [Math.floor(d / 10), d % 10];
  const [ta, oa] = [Math.min(3, t), Math.min(3, o)];
  const signs = [...grid(t, 3, 0.85, t > 3 ? 1.5 : 3, corner), ...grid(o, 3, 0.7, 3 / Math.max(1, Math.ceil(o / 3)), wedge, ta * 0.85 + (t && o ? 0.1 : 0))];
  return { w: d ? ta * 0.85 + oa * 0.7 + (t && o ? 0.1 : 0) : 1.4, h: 3, signs };
}
function rods(d: number, flat: boolean): Block {
  const stroke = (across: boolean): Draw => (c, x, y, w, h) => path(c, () => { if (across) { c.moveTo(x, y + h / 2); c.lineTo(x + w, y + h / 2); } else { c.moveTo(x + w / 2, y); c.lineTo(x + w / 2, y + h); } });
  const ones = d > 5 ? d - 5 : d;
  const signs: Sign[] = [];
  const gap = 0.45;
  if (!flat) {
    if (d > 5) signs.push({ x: 0.1, y: 0.35, w: 1.9, h: 0.3, draw: stroke(true) });
    for (let i = 0; i < ones; i++) signs.push({ x: 1.05 + (i - (ones - 1) / 2) * gap - 0.1, y: d > 5 ? 0.62 : 0.4, w: 0.2, h: d > 5 ? 1.95 : 2.2, draw: stroke(false) });
  } else {
    if (d > 5) signs.push({ x: 0.95, y: 0.35, w: 0.2, h: 1.5, draw: stroke(false) });
    for (let i = 0; i < ones; i++) signs.push({ x: 0.1, y: (d > 5 ? 1.95 : 1.5) + (i - (d > 5 ? 0 : (ones - 1) / 2)) * (d > 5 ? 0.22 : gap) - 0.1, w: 1.9, h: 0.2, draw: stroke(true) });
  }
  return { w: 2.1, h: 3, signs };
}
function maya(d: number): Block {
  const [bars, dots] = [Math.floor(d / 5), d % 5];
  if (!d) return { w: 3, h: 1.5, signs: [{ x: 0.5, y: 0.1, w: 2, h: 1.3, draw: shell }] };
  const h = (dots ? 0.6 : 0) + bars * 0.45;
  const dot: Draw = (c, x, y, w, v) => path(c, () => c.arc(x + w / 2, y + v / 2, Math.min(w, v) * 0.38, 0, 2 * Math.PI), true);
  const bar: Draw = (c, x, y, w, v) => c.fillRect(x, y + v * 0.15, w, v * 0.6);
  const top = (1.5 - h) / 2;
  return { w: 3, h: 1.5, signs: [...Array.from({ length: dots }, (_, i) => ({ x: 1.5 + (i - dots / 2) * 0.66, y: top, w: 0.66, h: 0.6, draw: dot })), ...Array.from({ length: bars }, (_, i) => ({ x: 0.1, y: top + (dots ? 0.6 : 0) + i * 0.45, w: 2.8, h: 0.45, draw: bar }))] };
}
/** One digit in the script's own base, for sums done place by place. */
export function digitBlock(id: ScriptId, d: number, place: number): Block {
  if (id === 'babylon') return sixty(d);
  if (id === 'maya') return maya(d);
  if (id === 'china') return rods(d, place % 2 === 1);
  return text(String(d));
}
function text(s: string): Block {
  const draw: Draw = (c, x, y, w, h) => { c.font = `600 ${h * 0.8}px Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x + w / 2, y + h * 0.54); };
  return { w: Math.max(1, s.length) * 1.75, h: 3, signs: s ? [{ x: 0, y: 0, w: Math.max(1, s.length) * 1.75, h: 3, draw }] : [] };
}
/** Everything that a number needs in one script. */
export function layout(id: ScriptId, n: number): Block {
  if (id === 'rome') return text(roman(n));
  if (id === 'india') return text(String(n));
  const row = (blocks: Block[], gap: number): Block => { let x = 0; const signs: Sign[] = []; for (const b of blocks) { signs.push(...b.signs.map((s) => ({ ...s, x: s.x + x }))); x += b.w + gap; } return { w: Math.max(1, x - gap), h: 3, signs }; };
  if (id === 'egypt') return row(egyptian(n).map(([p, c]) => { const across = Math.min(3, c); const rows = Math.ceil(c / 3); const s = 3 / Math.max(rows, 1.6); const w = p ? s * 0.95 : s * 0.42; return { w: across * w, h: 3, signs: grid(c, 3, w, s, EGYPT[p], 0, (3 - s * rows) / 2) }; }), 0.3);
  if (id === 'maya') { const d = placesOf(n, 20); return { w: 3, h: d.length * 1.75, signs: d.flatMap((v, i) => maya(v).signs.map((s) => ({ ...s, y: s.y + i * 1.75 }))) }; }
  const base = id === 'babylon' ? 60 : 10;
  const d = placesOf(n, base);
  return row(d.map((v, i) => (id === 'babylon' ? sixty(v) : rods(v, (d.length - 1 - i) % 2 === 1))), id === 'babylon' ? 0.9 : 0.35);
}
/** Draws a block as large as it can be inside a box, in the middle of it. */
export function put(ctx: CanvasRenderingContext2D, b: Block, x: number, y: number, w: number, h: number, colour: string, most = 22) {
  const k = Math.min(w / b.w, h / b.h, most);
  const [x0, y0] = [x + (w - k * b.w) / 2, y + (h - k * b.h) / 2];
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = Math.max(1.3, Math.min(3, k * 0.14));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const s of b.signs) s.draw(ctx, x0 + k * s.x, y0 + k * s.y, k * s.w, k * s.h);
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'miter';
}
