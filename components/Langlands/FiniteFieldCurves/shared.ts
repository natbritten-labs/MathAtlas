import { CURVES, type Curve } from '@/lib/langlands/elliptic';

/** Display helpers and curve drawing shared by the Counting Points demos. */

/** A number with a real minus sign: −1, 0, 2. */
export function formatSigned(v: number): string {
  return v < 0 ? `−${Math.abs(v).toLocaleString('en-US')}` : v.toLocaleString('en-US');
}

/** 1228 → "1,228". */
export function formatCount(v: number): string {
  return v.toLocaleString('en-US');
}

/** A BigInt with thousands separators and a real minus sign. */
export function formatBig(v: bigint): string {
  const negative = v < BigInt(0);
  const digits = (negative ? -v : v).toString();
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return negative ? `−${grouped}` : grouped;
}

/** One option per catalogue curve, for an OptionGroup. */
export const CURVE_OPTIONS = CURVES.map((c) => ({ value: c.label, label: c.label }));

/** The pink used for the result of an addition, so it stands apart from the selection. */
export const SUM_COLOUR = '#f472b6';

/**
 * Stroke the real curve F(x, y) = level, where
 * F = y² + a₁xy + a₃y − (x³ + a₂x² + a₄x + a₆), across x in [x0, x1].
 * `toPx` maps plane coordinates to canvas pixels. Each x gives up to two
 * values of y; the two branches are joined where they meet.
 */
export function strokeLevelCurve(
  ctx: CanvasRenderingContext2D,
  E: Curve,
  level: number,
  x0: number,
  x1: number,
  toPx: (x: number, y: number) => [number, number],
  samples = 220,
) {
  const disc = (x: number) => {
    const b = E.a1 * x + E.a3;
    return b * b + 4 * (((x + E.a2) * x + E.a4) * x + E.a6 + level);
  };
  const branch = (x: number, sign: 1 | -1, d: number) => (-(E.a1 * x + E.a3) + sign * Math.sqrt(Math.max(0, d))) / 2;
  const crossing = (xa: number, xb: number) => {
    // disc changes sign between xa and xb: bisect for the turning point.
    let lo = xa;
    let hi = xb;
    const loPositive = disc(lo) >= 0;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (disc(mid) >= 0 === loPositive) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };

  // Collect runs of x where the curve exists, with exact end points.
  const runs: number[][] = [];
  let current: number[] | null = null;
  const dx = (x1 - x0) / samples;
  let prevX = x0;
  let prevOk = disc(x0) >= 0;
  if (prevOk) current = [x0];
  for (let i = 1; i <= samples; i++) {
    const x = x0 + i * dx;
    const ok = disc(x) >= 0;
    if (ok && !prevOk) current = [crossing(prevX, x), x];
    else if (ok && current) current.push(x);
    else if (!ok && prevOk && current) {
      current.push(crossing(prevX, x));
      runs.push(current);
      current = null;
    }
    prevX = x;
    prevOk = ok;
  }
  if (current) runs.push(current);

  ctx.beginPath();
  for (const run of runs) {
    // Out along the upper branch and back along the lower one.
    for (let i = 0; i < run.length; i++) {
      const [px, py] = toPx(run[i], branch(run[i], 1, disc(run[i])));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    const closedAtRight = run[run.length - 1] < x1 - 1e-9;
    if (!closedAtRight) {
      const [px, py] = toPx(run[run.length - 1], branch(run[run.length - 1], -1, disc(run[run.length - 1])));
      ctx.moveTo(px, py);
    }
    for (let i = run.length - 1; i >= 0; i--) {
      const [px, py] = toPx(run[i], branch(run[i], -1, disc(run[i])));
      ctx.lineTo(px, py);
    }
  }
  ctx.stroke();
}

/** A window on the real curve that shows its interesting part: [x0, x1] × [y0, y1]. */
export function realWindow(E: Curve): { x0: number; x1: number; y0: number; y1: number } {
  const disc = (x: number) => {
    const b = E.a1 * x + E.a3;
    return b * b + 4 * (((x + E.a2) * x + E.a4) * x + E.a6);
  };
  // The leftmost and rightmost places where the curve turns back (disc changes sign).
  let first = NaN;
  let last = NaN;
  let prev = disc(-40) >= 0;
  for (let x = -40 + 0.01; x <= 40; x += 0.01) {
    const ok = disc(x) >= 0;
    if (ok !== prev) {
      if (Number.isNaN(first)) first = x;
      last = x;
    }
    prev = ok;
  }
  if (Number.isNaN(first)) {
    first = -1;
    last = 1;
  }
  const span = Math.max(3, last - first);
  const x0 = first - 0.25 * span - 0.5;
  const x1 = last + 0.75 * span + 1;
  let yMax = 1;
  for (let i = 0; i <= 100; i++) {
    const x = x0 + ((x1 - x0) * i) / 100;
    const d = disc(x);
    if (d < 0) continue;
    const b = E.a1 * x + E.a3;
    yMax = Math.max(yMax, Math.abs((-b + Math.sqrt(d)) / 2), Math.abs((-b - Math.sqrt(d)) / 2));
  }
  const pad = 0.08 * yMax + 0.4;
  return { x0, x1, y0: -yMax - pad, y1: yMax + pad };
}
