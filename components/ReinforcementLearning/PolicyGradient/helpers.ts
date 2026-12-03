/** Small drawing helpers shared by the Policy Gradients demos. */

/** Convert #rrggbb to rgba with the given alpha. */
export function withAlpha(hex: string, a: number): string {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${(v >> 16) & 255}, ${(v >> 8) & 255}, ${v & 255}, ${a})`;
}

/** Observe whether an element is on screen. */
export function observeVisibility(el: Element, onChange: (visible: boolean) => void): () => void {
  const io = new IntersectionObserver(([entry]) => onChange(entry.isIntersecting), { threshold: 0.05 });
  io.observe(el);
  return () => io.disconnect();
}

/** An arrow from (x0, y0) to (x1, y1) in pixels. */
export function arrow(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  width = 2,
  head = 9
) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  if (len > 2) {
    const ux = dx / len;
    const uy = dy / len;
    const h = Math.min(head, len * 0.6);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - ux * h - uy * h * 0.5, y1 - uy * h + ux * h * 0.5);
    ctx.lineTo(x1 - ux * h + uy * h * 0.5, y1 - uy * h - ux * h * 0.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Marching squares: line segments of the level set f = level for a field
 * sampled on an (n + 1) × (n + 1) grid, `field[j][i]` at grid point (i, j).
 * Segments are returned in grid units.
 */
export function contourSegments(field: number[][], level: number): [number, number, number, number][] {
  const segs: [number, number, number, number][] = [];
  const n = field.length - 1;
  const lerp = (a: number, b: number) => (level - a) / (b - a);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const v00 = field[j][i];
      const v10 = field[j][i + 1];
      const v01 = field[j + 1][i];
      const v11 = field[j + 1][i + 1];
      const pts: [number, number][] = [];
      if (v00 < level !== v10 < level) pts.push([i + lerp(v00, v10), j]);
      if (v10 < level !== v11 < level) pts.push([i + 1, j + lerp(v10, v11)]);
      if (v01 < level !== v11 < level) pts.push([i + lerp(v01, v11), j + 1]);
      if (v00 < level !== v01 < level) pts.push([i, j + lerp(v00, v01)]);
      if (pts.length === 2) segs.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]]);
      else if (pts.length === 4) {
        segs.push([pts[0][0], pts[0][1], pts[1][0], pts[1][1]]);
        segs.push([pts[2][0], pts[2][1], pts[3][0], pts[3][1]]);
      }
    }
  }
  return segs;
}

/** Mean and covariance of 2-D points. */
export function stats2(points: readonly [number, number][]): {
  mean: [number, number];
  cov: [number, number, number];
  trace: number;
} {
  const n = points.length;
  if (!n) return { mean: [0, 0], cov: [0, 0, 0], trace: 0 };
  let mx = 0;
  let my = 0;
  for (const [x, y] of points) {
    mx += x;
    my += y;
  }
  mx /= n;
  my /= n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const [x, y] of points) {
    sxx += (x - mx) ** 2;
    syy += (y - my) ** 2;
    sxy += (x - mx) * (y - my);
  }
  const d = Math.max(1, n - 1);
  return { mean: [mx, my], cov: [sxx / d, sxy / d, syy / d], trace: (sxx + syy) / d };
}

/**
 * Stroke the 1-standard-deviation ellipse of a covariance [sxx, sxy, syy]
 * centred at (cx, cy) in pixels, with `scale` pixels per data unit (y flipped).
 */
export function covEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  cov: [number, number, number],
  scale: number,
  color: string
) {
  const [a, b, c] = cov;
  const tr = a + c;
  const det = a * c - b * b;
  const disc = Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
  const l1 = tr / 2 + disc;
  const l2 = Math.max(0, tr / 2 - disc);
  const angle = Math.abs(b) < 1e-12 ? (a >= c ? 0 : Math.PI / 2) : Math.atan2(l1 - a, b);
  const rx = Math.sqrt(l1) * scale;
  const ry = Math.sqrt(l2) * scale;
  if (!Number.isFinite(rx) || !Number.isFinite(ry)) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), -angle, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
}
