/**
 * Geometry for the Venn diagrams in the "Set Operations" lesson: where the circles go, which region a
 * point lies in (bit j of the region = inside circle j, as in lib/set-theory/algebra.ts), clipping
 * the canvas to one region, and finding room inside a region for labels and element discs.
 */

interface Circle {
  x: number;
  y: number;
  r: number;
}

export interface VennLayout {
  k: number;
  circles: Circle[];
  rect: { x: number; y: number; w: number; h: number };
  /** Where each set's name is written, just outside its circle. */
  names: { x: number; y: number; align: CanvasTextAlign }[];
}

const INSET = 8;

/** Circles for 1, 2 or 3 sets inside a universe rectangle filling the canvas. */
export function vennLayout(k: number, w: number, h: number): VennLayout {
  const rect = { x: INSET, y: INSET, w: Math.max(1, w - 2 * INSET), h: Math.max(1, h - 2 * INSET) };
  const cx = w / 2;
  if (k <= 1) {
    const r = Math.max(10, Math.min(w * 0.3, h * 0.36));
    const c = { x: cx, y: h / 2, r };
    return { k: 1, circles: [c], rect, names: [{ x: cx - r * 0.75, y: h / 2 - r * 0.85, align: 'right' }] };
  }
  if (k === 2) {
    const r = Math.max(10, Math.min((w - 40) / 3.3, (h - 40) / 2));
    const d = 0.62 * r;
    const a = { x: cx - d, y: h / 2, r };
    const b = { x: cx + d, y: h / 2, r };
    return {
      k: 2,
      circles: [a, b],
      rect,
      names: [
        { x: a.x - r * 0.72, y: a.y - r * 0.82, align: 'right' },
        { x: b.x + r * 0.72, y: b.y - r * 0.82, align: 'left' },
      ],
    };
  }
  const r = Math.max(10, Math.min((w - 40) / 3.15, (h - 32) / 2.95));
  const s = 0.62 * r;
  const cy = h / 2 - 0.155 * r;
  const a = { x: cx - s * Math.cos(Math.PI / 6), y: cy - s / 2, r };
  const b = { x: cx + s * Math.cos(Math.PI / 6), y: cy - s / 2, r };
  const c = { x: cx, y: cy + s, r };
  return {
    k: 3,
    circles: [a, b, c],
    rect,
    names: [
      { x: a.x - r * 0.74, y: a.y - r * 0.8, align: 'right' },
      { x: b.x + r * 0.74, y: b.y - r * 0.8, align: 'left' },
      { x: c.x + r * 0.78, y: c.y + r * 0.8, align: 'left' },
    ],
  };
}

const inRect = (L: VennLayout, x: number, y: number) =>
  x >= L.rect.x && x <= L.rect.x + L.rect.w && y >= L.rect.y && y <= L.rect.y + L.rect.h;

/** The region a point lies in, or null outside the universe rectangle. */
export function regionAt(L: VennLayout, x: number, y: number): number | null {
  if (!inRect(L, x, y)) return null;
  let r = 0;
  L.circles.forEach((c, j) => {
    if (Math.hypot(x - c.x, y - c.y) <= c.r) r |= 1 << j;
  });
  return r;
}

/** Clip the context to one region (call inside save / restore). */
function clipRegion(ctx: CanvasRenderingContext2D, L: VennLayout, region: number): void {
  ctx.beginPath();
  ctx.rect(L.rect.x, L.rect.y, L.rect.w, L.rect.h);
  ctx.clip();
  L.circles.forEach((c, j) => {
    ctx.beginPath();
    if (region & (1 << j)) {
      ctx.arc(c.x, c.y, c.r, 0, 2 * Math.PI);
      ctx.clip();
    } else {
      ctx.rect(L.rect.x, L.rect.y, L.rect.w, L.rect.h);
      ctx.arc(c.x, c.y, c.r, 0, 2 * Math.PI);
      ctx.clip('evenodd');
    }
  });
}

/** Fill one region with a colour. */
export function fillRegion(ctx: CanvasRenderingContext2D, L: VennLayout, region: number, colour: string): void {
  ctx.save();
  clipRegion(ctx, L, region);
  ctx.fillStyle = colour;
  ctx.fillRect(L.rect.x, L.rect.y, L.rect.w, L.rect.h);
  ctx.restore();
}

/** How far a point is from the edge of its own region (circle outlines and the rectangle). */
function margin(L: VennLayout, x: number, y: number): number {
  let m = Math.min(x - L.rect.x, L.rect.x + L.rect.w - x, y - L.rect.y, L.rect.y + L.rect.h - y);
  for (const c of L.circles) m = Math.min(m, Math.abs(Math.hypot(x - c.x, y - c.y) - c.r));
  return m;
}

interface Sample {
  x: number;
  y: number;
  m: number;
}

/** Sample points of each region with their margins, on a grid of the given step. */
function samples(L: VennLayout, step = 5): Sample[][] {
  const out: Sample[][] = Array.from({ length: 1 << L.k }, () => []);
  for (let y = L.rect.y + step / 2; y < L.rect.y + L.rect.h; y += step) {
    for (let x = L.rect.x + step / 2; x < L.rect.x + L.rect.w; x += step) {
      const r = regionAt(L, x, y);
      if (r !== null) out[r].push({ x, y, m: margin(L, x, y) });
    }
  }
  return out;
}

/**
 * Points for labels and discs: for each region, `count[r]` spread-out points well inside it (the
 * first one the roomiest), plus a single roomiest point for the region's own label.
 */
export function regionSpots(L: VennLayout, count: readonly number[], radius: number): { label: { x: number; y: number }; spots: { x: number; y: number }[] }[] {
  const all = samples(L);
  return all.map((pts, r) => {
    const roomy = pts.reduce<Sample | null>((best, p) => (!best || p.m > best.m ? p : best), null);
    const label = roomy ? { x: roomy.x, y: roomy.y } : { x: L.rect.x + 12, y: L.rect.y + 12 };
    const want = count[r] ?? 0;
    const spots: { x: number; y: number }[] = [];
    const fits = pts.filter((p) => p.m >= radius + 2);
    const pool = fits.length > 0 ? fits : pts;
    for (let i = 0; i < want && pool.length > 0; i++) {
      let best: Sample | null = null;
      let bestScore = -Infinity;
      for (const p of pool) {
        let near = 1e9;
        for (const s of spots) near = Math.min(near, Math.hypot(p.x - s.x, p.y - s.y));
        // Keep discs apart first, then prefer points deep inside the region.
        const score = Math.min(near, radius * 3.2) + 0.35 * p.m;
        if (score > bestScore) {
          bestScore = score;
          best = p;
        }
      }
      if (best) spots.push({ x: best.x, y: best.y });
    }
    return { label, spots };
  });
}
