import { drawScreenText } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { TINY_FONT } from '../shared/map';

/**
 * The beach scenery shared by the Hotelling demos: a strip of sea with
 * slow waves along the top and sand beneath. Returns where the beach starts
 * and ends horizontally and where the sand begins and ends vertically.
 */
export function drawBeach(ctx: CanvasRenderingContext2D, width: number, height: number, t: number, seaHeight = 46) {
  ctx.fillStyle = ECON.background;
  ctx.fillRect(0, 0, width, height);
  const x0 = 18;
  const x1 = width - 18;
  const sea = ctx.createLinearGradient(0, 0, 0, seaHeight);
  sea.addColorStop(0, 'rgba(14, 116, 144, 0.55)');
  sea.addColorStop(1, 'rgba(34, 211, 238, 0.25)');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, width, seaHeight);
  ctx.strokeStyle = 'rgba(165, 243, 252, 0.35)';
  ctx.lineWidth = 1.25;
  for (let row = 0; row < 3; row++) {
    ctx.beginPath();
    const y = 10 + row * 13;
    for (let x = 0; x <= width; x += 6) {
      const yy = y + 2.5 * Math.sin(x / 26 + t * (0.9 + row * 0.3) + row * 1.7);
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  const sand = ctx.createLinearGradient(0, seaHeight, 0, height);
  sand.addColorStop(0, 'rgba(253, 230, 138, 0.20)');
  sand.addColorStop(1, 'rgba(180, 140, 70, 0.10)');
  ctx.fillStyle = sand;
  ctx.fillRect(0, seaHeight, width, height - seaHeight);
  // the surf line
  ctx.strokeStyle = 'rgba(236, 254, 255, 0.55)';
  ctx.beginPath();
  for (let x = 0; x <= width; x += 5) {
    const yy = seaHeight + 1.5 * Math.sin(x / 15 + t * 1.6);
    if (x === 0) ctx.moveTo(x, yy);
    else ctx.lineTo(x, yy);
  }
  ctx.stroke();
  // distance ticks every 100 m along the back of the beach
  for (let k = 0; k <= 10; k++) {
    const x = x0 + (k / 10) * (x1 - x0);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.4)';
    ctx.fillRect(x - 0.5, height - 9, 1, 5);
    if (k % 5 === 0) drawScreenText(ctx, `${k * 100} m`, x, height - 11, { color: ECON.muted, align: k === 0 ? 'left' : k === 10 ? 'right' : 'center', baseline: 'bottom', font: TINY_FONT });
  }
  return { x0, x1, sand0: seaHeight, sand1: height - 12 };
}

/** An ice-cream cart: a box with a striped parasol, and a label beneath (a share or a price). */
export function drawCart(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, label?: string) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;
  ctx.fillStyle = color;
  ctx.fillRect(x - 8, y - 2, 16, 11);
  ctx.restore();
  ctx.strokeStyle = 'rgba(10, 10, 26, 0.9)';
  ctx.lineWidth = 1.25;
  ctx.strokeRect(x - 8, y - 2, 16, 11);
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.8)';
  ctx.beginPath();
  ctx.moveTo(x, y - 2);
  ctx.lineTo(x, y - 14);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 13);
  ctx.quadraticCurveTo(x, y - 25, x + 12, y - 13);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
  ctx.beginPath();
  ctx.moveTo(x - 4, y - 13);
  ctx.quadraticCurveTo(x, y - 24, x + 4, y - 13);
  ctx.closePath();
  ctx.fill();
  if (label) drawScreenText(ctx, label, x, y + 12, { color, align: 'center', font: '11px ui-sans-serif, system-ui, sans-serif' });
}
