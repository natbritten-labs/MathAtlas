import { CERTIFIED } from '../shared/colors';

/**
 * A small side-on car, centred on (x, y) and `w` pixels long: body, cabin,
 * windows and two wheels. `outline` draws only a dashed silhouette, for the
 * empty space a car leaves behind on the lot.
 */
export function drawCar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  color: string,
  { alpha = 1, outline = false, badge = false }: { alpha?: number; outline?: boolean; badge?: boolean } = {}
) {
  const h = w * 0.3;
  const left = x - w / 2;
  const top = y - h / 2;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  // body
  ctx.roundRect(left, top, w, h, h * 0.35);
  // cabin
  ctx.moveTo(left + w * 0.22, top + 1);
  ctx.lineTo(left + w * 0.34, top - h * 0.62);
  ctx.lineTo(left + w * 0.68, top - h * 0.62);
  ctx.lineTo(left + w * 0.82, top + 1);
  ctx.closePath();
  if (outline) {
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    return;
  }
  ctx.fillStyle = color;
  ctx.fill();
  // windows
  ctx.fillStyle = 'rgba(10, 10, 26, 0.55)';
  ctx.beginPath();
  ctx.moveTo(left + w * 0.3, top);
  ctx.lineTo(left + w * 0.37, top - h * 0.45);
  ctx.lineTo(left + w * 0.49, top - h * 0.45);
  ctx.lineTo(left + w * 0.49, top);
  ctx.closePath();
  ctx.moveTo(left + w * 0.53, top);
  ctx.lineTo(left + w * 0.53, top - h * 0.45);
  ctx.lineTo(left + w * 0.65, top - h * 0.45);
  ctx.lineTo(left + w * 0.74, top);
  ctx.closePath();
  ctx.fill();
  // wheels
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.7)';
  ctx.lineWidth = 1;
  for (const fx of [0.24, 0.76]) {
    ctx.beginPath();
    ctx.arc(left + w * fx, top + h, h * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  if (badge) {
    const bx = left + w * 0.9;
    const by = top - h * 0.55;
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(4, h * 0.5), 0, Math.PI * 2);
    ctx.fillStyle = CERTIFIED;
    ctx.fill();
    ctx.strokeStyle = '#0a0a1a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const r = Math.max(4, h * 0.5) * 0.5;
    ctx.moveTo(bx - r, by);
    ctx.lineTo(bx - r * 0.2, by + r * 0.7);
    ctx.lineTo(bx + r, by - r * 0.7);
    ctx.stroke();
  }
  ctx.restore();
}

/** Thousands of dollars as a price tag: 6.25 → "$6,250". */
export const kdollars = (v: number) => `$${Math.round(v * 1000).toLocaleString('en-US')}`;
