import { drawScreenText as plotScreenText } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/shared/economicsPalette';

/**
 * Chart helpers for the Economic Growth demos: a frame with linear or
 * logarithmic axes, lines, dots and labels, all on the shared dark panel.
 * Colours for countries and regions are fixed here so a country keeps its
 * colour from lesson to lesson.
 */

/**
 * Text with a dark halo. The halo is stroked with round joins: the default
 * miter joins leave thin spikes below glyphs such as y and %.
 */
export function drawScreenText(...args: Parameters<typeof plotScreenText>) {
  args[0].lineJoin = 'round';
  plotScreenText(...args);
}

export const SMALL_FONT = '11px ui-sans-serif, system-ui, sans-serif';
export const TINY_FONT = '10px ui-sans-serif, system-ui, sans-serif';
const GRID = 'rgba(148, 163, 184, 0.12)';
const AXIS = 'rgba(203, 213, 225, 0.5)';

/** Growth-accounting parts, the same in every chart. */
export const PART = {
  capital: '#fb923c',
  human: '#a78bfa',
  tfp: '#34d399',
  output: '#f8fafc',
  population: '#38bdf8',
  income: '#fde68a',
  births: '#f472b6',
  deaths: '#94a3b8',
};

/** A stable colour per country. */
const COUNTRY: Record<string, string> = {
  GBR: '#f43f5e',
  NLD: '#fb923c',
  ITA: '#a3e635',
  ESP: '#facc15',
  FRA: '#60a5fa',
  SWE: '#22d3ee',
  PRT: '#4ade80',
  DEU: '#e2e8f0',
  CHN: '#ef4444',
  JPN: '#f472b6',
  IND: '#2dd4bf',
  EGY: '#d6a26b',
  TUR: '#c084fc',
  MEX: '#86efac',
  USA: '#38bdf8',
  KOR: '#818cf8',
  PRK: '#94a3b8',
  TWN: '#34d399',
  SGP: '#fbbf24',
  HKG: '#e879f9',
  BWA: '#5eead4',
  IRL: '#bef264',
  ARG: '#7dd3fc',
  VEN: '#fca5a5',
  COD: '#fdba74',
  ZWE: '#d8b4fe',
  MDG: '#a8a29e',
  NER: '#fcd34d',
  HTI: '#f9a8d4',
  NGA: '#4ade80',
  GHA: '#facc15',
  BRA: '#a3e635',
  VNM: '#fb7185',
  ETH: '#fdba74',
  CHL: '#93c5fd',
};

export function countryColor(code: string, i = 0): string {
  return COUNTRY[code] ?? `hsl(${(i * 137.508) % 360}, 70%, 65%)`;
}

/** Eight Maddison regions, in MPD_REGIONS order. */
export const MPD_REGION_COLORS = ['#38bdf8', '#818cf8', '#c084fc', '#a3e635', '#f43f5e', '#2dd4bf', '#fbbf24', '#fb923c'];
/** Seven World Bank regions, in WDI_REGIONS order. */
export const WDI_REGION_COLORS = ['#f43f5e', '#38bdf8', '#a3e635', '#fbbf24', '#818cf8', '#2dd4bf', '#fb923c'];

export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** "Nice" tick values covering [lo, hi], about `count` of them. */
function niceTicks(lo: number, hi: number, count = 5): number[] {
  if (!(hi > lo)) return [lo];
  const raw = (hi - lo) / Math.max(1, count);
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const out: number[] = [];
  for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + 1e-9 * step; v += step) out.push(Math.abs(v) < 1e-12 ? 0 : v);
  return out;
}

/** Ticks at 1, 2 and 5 times powers of ten inside [lo, hi] (lo > 0). */
function logTicks(lo: number, hi: number): { value: number; major: boolean }[] {
  const out: { value: number; major: boolean }[] = [];
  const span = Math.log10(hi / lo);
  for (let d = Math.floor(Math.log10(lo)); d <= Math.ceil(Math.log10(hi)); d++) {
    for (const m of span > 3 ? [1] : [1, 2, 5]) {
      const v = m * 10 ** d;
      if (v >= lo * 0.999 && v <= hi * 1.001) out.push({ value: v, major: m === 1 });
    }
  }
  return out;
}

/** $1,234 / $12k / $1.2M */
export function money(v: number): string {
  if (!Number.isFinite(v)) return '—';
  const a = Math.abs(v);
  if (a >= 1e6) return `$${(v / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M`;
  if (a >= 1e4) return `$${Math.round(v / 1000)}k`;
  if (a >= 1000) return `$${(v / 1000).toFixed(1)}k`;
  return `$${Math.round(v)}`;
}

/** A fraction as a percentage with `digits` decimals. */
export function pct(v: number, digits = 1): string {
  if (!Number.isFinite(v)) return '—';
  return `${(100 * v).toFixed(digits)}%`;
}

export function num(v: number, digits = 2): string {
  if (!Number.isFinite(v)) return '—';
  return v.toFixed(digits);
}

export interface FrameOptions {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  xLog?: boolean;
  yLog?: boolean;
  xLabel?: string;
  yLabel?: string;
  xFormat?: (v: number) => string;
  yFormat?: (v: number) => string;
  xTicks?: number[];
  yTicks?: number[];
  /** Space around the plot: [top, right, bottom, left]. */
  pad?: [number, number, number, number];
  /** Skip clearing the canvas (for a second panel). */
  noClear?: boolean;
  /** Offsets for drawing several panels on one canvas. */
  origin?: [number, number];
  size?: [number, number];
}

export interface Frame {
  X: (v: number) => number;
  Y: (v: number) => number;
  /** Inverse of X, from pixels to data. */
  invX: (px: number) => number;
  invY: (py: number) => number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Draw a background, gridlines, tick labels and axis titles; return the mapping. */
export function frame(ctx: CanvasRenderingContext2D, width: number, height: number, o: FrameOptions): Frame {
  const [ox, oy] = o.origin ?? [0, 0];
  const [w, h] = o.size ?? [width, height];
  const [pt, pr, pb, pl] = o.pad ?? [24, 14, 34, 52];
  const left = ox + pl;
  const right = ox + w - pr;
  const top = oy + pt;
  const bottom = oy + h - pb;
  const tx = (v: number) => (o.xLog ? Math.log(Math.max(v, 1e-300)) : v);
  const ty = (v: number) => (o.yLog ? Math.log(Math.max(v, 1e-300)) : v);
  const x0 = tx(o.xMin);
  const x1 = tx(o.xMax);
  const y0 = ty(o.yMin);
  const y1 = ty(o.yMax);
  const X = (v: number) => left + ((tx(v) - x0) / (x1 - x0 || 1)) * (right - left);
  const Y = (v: number) => bottom - ((ty(v) - y0) / (y1 - y0 || 1)) * (bottom - top);
  const invX = (px: number) => {
    const t = x0 + ((px - left) / (right - left)) * (x1 - x0);
    return o.xLog ? Math.exp(t) : t;
  };
  const invY = (py: number) => {
    const t = y0 + ((bottom - py) / (bottom - top)) * (y1 - y0);
    return o.yLog ? Math.exp(t) : t;
  };
  if (!o.noClear) {
    ctx.fillStyle = ECON.background;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.lineWidth = 1;
  const xf = o.xFormat ?? ((v: number) => String(Math.round(v * 1000) / 1000));
  const yf = o.yFormat ?? ((v: number) => String(Math.round(v * 1000) / 1000));
  const xt = o.xTicks ?? (o.xLog ? logTicks(o.xMin, o.xMax).map((t) => t.value) : niceTicks(o.xMin, o.xMax, Math.max(2, Math.floor((right - left) / 70))));
  const yt = o.yTicks ?? (o.yLog ? logTicks(o.yMin, o.yMax).map((t) => t.value) : niceTicks(o.yMin, o.yMax, Math.max(2, Math.floor((bottom - top) / 45))));
  // Gridlines for every tick; labels only where they do not collide with
  // the previous one (log axes on narrow canvases have many ticks).
  ctx.font = TINY_FONT;
  let lastXEnd = -Infinity;
  for (const v of xt) {
    const px = X(v);
    if (px < left - 0.5 || px > right + 0.5) continue;
    ctx.strokeStyle = GRID;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, top);
    ctx.lineTo(px, bottom);
    ctx.stroke();
    const label = xf(v);
    ctx.font = TINY_FONT;
    const half = ctx.measureText(label).width / 2;
    const cx = Math.min(Math.max(px, ox + half + 1), ox + w - half - 1);
    if (cx - half < lastXEnd + 6) continue;
    lastXEnd = cx + half;
    drawScreenText(ctx, label, cx, bottom + 4, { color: ECON.muted, align: 'center', font: TINY_FONT });
  }
  let lastY = Infinity;
  for (const v of yt) {
    const py = Y(v);
    if (py < top - 0.5 || py > bottom + 0.5) continue;
    ctx.strokeStyle = GRID;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left, py);
    ctx.lineTo(right, py);
    ctx.stroke();
    if (Math.abs(lastY - py) < 13) continue;
    lastY = py;
    drawScreenText(ctx, yf(v), left - 4, py, { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY_FONT });
  }
  ctx.strokeStyle = AXIS;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(left, bottom);
  ctx.lineTo(right, bottom);
  ctx.stroke();
  if (o.xLabel) drawScreenText(ctx, o.xLabel, right, bottom + 18, { color: ECON.muted, align: 'right', font: TINY_FONT });
  if (o.yLabel) drawScreenText(ctx, o.yLabel, left + 4, top - 16, { color: ECON.muted, font: TINY_FONT });
  return { X, Y, invX, invY, left, right, top, bottom };
}

/** A polyline through (x, y) points, skipping non-finite values. */
export function line(
  ctx: CanvasRenderingContext2D,
  f: Frame,
  pts: readonly (readonly [number, number])[],
  color: string,
  { width = 2, dash = [] as number[], alpha = 1 } = {},
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(f.left, f.top - 2, f.right - f.left, f.bottom - f.top + 4);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  let pen = false;
  for (const [x, y] of pts) {
    const px = f.X(x);
    const py = f.Y(y);
    if (!Number.isFinite(px) || !Number.isFinite(py)) {
      pen = false;
      continue;
    }
    if (pen) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
    pen = true;
  }
  ctx.stroke();
  ctx.restore();
}

export function dot(ctx: CanvasRenderingContext2D, px: number, py: number, r: number, fill: string, stroke?: string) {
  if (!Number.isFinite(px) || !Number.isFinite(py)) return;
  ctx.beginPath();
  ctx.arc(px, py, r, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

/** A vertical marker line with a label at the top. */
export function vMarker(ctx: CanvasRenderingContext2D, f: Frame, x: number, label: string, color = ECON.muted) {
  const px = f.X(x);
  if (px < f.left || px > f.right) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.setLineDash([3, 4]);
  ctx.beginPath();
  ctx.moveTo(px, f.top);
  ctx.lineTo(px, f.bottom);
  ctx.stroke();
  ctx.restore();
  if (label) drawScreenText(ctx, label, Math.min(px + 4, f.right - 4), f.top + 2, { color, font: TINY_FONT, align: px + 4 > f.right - 60 ? 'right' : 'left' });
}

/**
 * A label on a solid panel-coloured box, for annotations that sit where
 * curves cross (the box hides the lines behind the text).
 */
export function tag(
  ctx: CanvasRenderingContext2D,
  text: string,
  px: number,
  py: number,
  { color = ECON.text, align = 'left' as CanvasTextAlign, baseline = 'top' as CanvasTextBaseline, font = TINY_FONT } = {},
) {
  ctx.font = font;
  const w = ctx.measureText(text).width;
  const h = parseInt(font, 10) || 10;
  const x0 = align === 'center' ? px - w / 2 : align === 'right' || align === 'end' ? px - w : px;
  const y0 = baseline === 'middle' ? py - h / 2 : baseline === 'bottom' || baseline === 'alphabetic' ? py - h : py;
  ctx.fillStyle = withAlpha(ECON.background, 0.9);
  ctx.fillRect(x0 - 3, y0 - 2, w + 6, h + 4);
  drawScreenText(ctx, text, px, py, { color, align, baseline, font });
}

export interface PointLabel {
  x: number;
  y: number;
  text: string;
  color: string;
}

/**
 * Label scatter points without collisions: each label tries spots right,
 * left, above and below its dot, avoiding earlier labels and every dot, and
 * takes the least crowded spot when none is free. Labels pushed away from
 * their dot get a faint leader line. Draw the dots first.
 */
export function placeLabels(
  ctx: CanvasRenderingContext2D,
  items: readonly PointLabel[],
  bounds: { left: number; right: number; top: number; bottom: number },
  { dotRadius = 4.5, font = TINY_FONT } = {},
) {
  ctx.font = font;
  const h = 11;
  const boxes: { x: number; y: number; w: number; h: number }[] = [];
  const hitsDot = (b: { x: number; y: number; w: number; h: number }) =>
    items.filter((d) => d.x + dotRadius > b.x && d.x - dotRadius < b.x + b.w && d.y + dotRadius > b.y && d.y - dotRadius < b.y + b.h).length;
  const hitsBox = (b: { x: number; y: number; w: number; h: number }) =>
    boxes.filter((q) => b.x < q.x + q.w && q.x < b.x + b.w && b.y < q.y + q.h && q.y < b.y + b.h).length;
  for (const it of items) {
    const w = ctx.measureText(it.text).width;
    const g = dotRadius + 2;
    const cands: { x: number; y: number }[] = [];
    for (const dy of [0, -12, 12, -24, 24]) {
      cands.push({ x: it.x + g, y: it.y - h / 2 + dy });
      cands.push({ x: it.x - g - w, y: it.y - h / 2 + dy });
    }
    cands.push({ x: it.x - w / 2, y: it.y - g - h }, { x: it.x - w / 2, y: it.y + g });
    let best: { x: number; y: number } | null = null;
    let bestScore = Infinity;
    for (const c of cands) {
      const b = { x: c.x, y: c.y, w, h };
      if (b.x < bounds.left || b.x + w > bounds.right || b.y < bounds.top || b.y + h > bounds.bottom) continue;
      const score = 10 * hitsBox(b) + hitsDot(b);
      if (score < bestScore) {
        bestScore = score;
        best = c;
      }
      if (score === 0) break;
    }
    if (!best) continue;
    boxes.push({ x: best.x, y: best.y, w, h });
    const cy = best.y + h / 2;
    if (Math.abs(cy - it.y) > h) {
      const ex = best.x > it.x ? best.x : best.x + w > it.x ? it.x : best.x + w;
      ctx.save();
      ctx.strokeStyle = withAlpha('#94a3b8', 0.4);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(it.x, it.y);
      ctx.lineTo(ex, cy);
      ctx.stroke();
      ctx.restore();
    }
    drawScreenText(ctx, it.text, best.x, cy, { color: it.color, baseline: 'middle', font });
  }
}

/** A row of coloured legend entries along the top of a chart, wrapping as needed. */
export function legend(ctx: CanvasRenderingContext2D, items: readonly { label: string; color: string }[], x: number, y: number, maxX: number) {
  ctx.font = TINY_FONT;
  let cx = x;
  let cy = y;
  for (const it of items) {
    const w = ctx.measureText(it.label).width + 18;
    if (cx + w > maxX && cx > x) {
      cx = x;
      cy += 13;
    }
    ctx.fillStyle = it.color;
    ctx.fillRect(cx, cy + 3, 9, 3);
    drawScreenText(ctx, it.label, cx + 12, cy, { color: ECON.text, font: TINY_FONT });
    cx += w;
  }
  return cy + 13;
}

export { ECON };
