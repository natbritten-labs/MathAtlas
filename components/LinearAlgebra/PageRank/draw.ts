'use client';

/**
 * Drawing helpers for the Markov chain and PageRank demos: arrows between round nodes (curved, so that
 * the links i → j and j → i are drawn apart), self-loops, and a small directed graph on a circle.
 */

export interface Pt {
  x: number;
  y: number;
}

/** A drawn curve: its midpoint and the point a fraction t along it. */
export interface Curve {
  mid: Pt;
  at: (t: number) => Pt;
}

/**
 * A curved arrow from a node at a (radius ra) to a node at b (radius rb), bowed to the left of the
 * direction of travel by `bend` (a fraction of the distance). Returns the curve: its midpoint, for a
 * label, and a way to find the point a fraction t of the way along it (for something travelling on it).
 */
export function linkArrow(
  ctx: CanvasRenderingContext2D,
  a: Pt,
  b: Pt,
  ra: number,
  rb: number,
  colour: string,
  width = 1.5,
  bend = 0.18,
  head = 7,
): Curve {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1e-6) return { mid: a, at: () => a };
  const ux = dx / dist;
  const uy = dy / dist;
  // Control point: off the midpoint, perpendicular to the chord (screen y points down).
  const cx = (a.x + b.x) / 2 + uy * bend * dist;
  const cy = (a.y + b.y) / 2 - ux * bend * dist;
  // Start and end on the rims, aimed at the control point.
  const sa = Math.atan2(cy - a.y, cx - a.x);
  const sb = Math.atan2(cy - b.y, cx - b.x);
  const start = { x: a.x + ra * Math.cos(sa), y: a.y + ra * Math.sin(sa) };
  const end = { x: b.x + rb * Math.cos(sb), y: b.y + rb * Math.sin(sb) };
  // Direction at the end: from the control point to the end.
  const ex = end.x - cx;
  const ey = end.y - cy;
  const el = Math.hypot(ex, ey) || 1;
  const hx = ex / el;
  const hy = ey / el;
  const h = Math.min(head, dist * 0.3);
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.quadraticCurveTo(cx, cy, end.x - hx * h * 0.6, end.y - hy * h * 0.6);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(end.x, end.y);
  ctx.lineTo(end.x - hx * h - hy * h * 0.5, end.y - hy * h + hx * h * 0.5);
  ctx.lineTo(end.x - hx * h + hy * h * 0.5, end.y - hy * h - hx * h * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const at = (t: number): Pt => {
    const u = 1 - t;
    return { x: u * u * start.x + 2 * u * t * cx + t * t * end.x, y: u * u * start.y + 2 * u * t * cy + t * t * end.y };
  };
  return { mid: at(0.5), at };
}

/**
 * A loop from a node back to itself, drawn on the side pointing in direction `angle` (radians, screen
 * coordinates). Returns the far point of the loop, for a label.
 */
export function selfLoop(ctx: CanvasRenderingContext2D, c: Pt, r: number, angle: number, colour: string, width = 1.5, size = 16): Pt {
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  const centre = { x: c.x + ux * (r + size * 0.55), y: c.y + uy * (r + size * 0.55) };
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  // Leave the rim on one side, go round, come back on the other.
  ctx.arc(centre.x, centre.y, size * 0.6, angle + Math.PI * 0.75, angle + Math.PI * 2.25 - 0.35);
  ctx.stroke();
  // Arrowhead where the loop meets the node again.
  const endAngle = angle + Math.PI * 2.25 - 0.35;
  const ex = centre.x + size * 0.6 * Math.cos(endAngle);
  const ey = centre.y + size * 0.6 * Math.sin(endAngle);
  const tx = -Math.sin(endAngle);
  const ty = Math.cos(endAngle);
  const h = 6;
  ctx.beginPath();
  ctx.moveTo(ex + tx * h * 0.6, ey + ty * h * 0.6);
  ctx.lineTo(ex - tx * h * 0.4 - ty * h * 0.45, ey - ty * h * 0.4 + tx * h * 0.45);
  ctx.lineTo(ex - tx * h * 0.4 + ty * h * 0.45, ey - ty * h * 0.4 - tx * h * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  return { x: centre.x + ux * size * 0.75, y: centre.y + uy * size * 0.75 };
}

/** n points evenly round a circle, the first at the top, going clockwise. */
export function circlePositions(n: number, cx: number, cy: number, radius: number): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const t = -Math.PI / 2 + (2 * Math.PI * i) / Math.max(1, n);
    return { x: cx + radius * Math.cos(t), y: cy + radius * Math.sin(t) };
  });
}
