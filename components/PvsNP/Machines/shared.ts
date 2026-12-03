import { BLANK } from '@/lib/pnp/turing';
import { INK, MONO } from '../shared/canvas';

/** How a tape symbol is shown: the blank is drawn as an empty box. */
export function show(symbol: string): string {
  return symbol === BLANK ? '□' : symbol;
}

/**
 * Tape symbols get neutral tints, so that the module's meaning-bearing
 * colours stay free for the head, the verdict and the curves.
 */
const SYMBOL_FILL: Record<string, string> = {
  '0': '#334155',
  '1': '#cbd5e1',
  a: '#334155',
  b: '#cbd5e1',
  x: '#57534e',
  y: '#a8a29e',
};
const DARK_TEXT = new Set(['1', 'b', 'y']);

export function symbolFill(symbol: string): string | null {
  if (symbol === BLANK) return null;
  return SYMBOL_FILL[symbol] ?? '#64748b';
}

function symbolInk(symbol: string): string {
  return DARK_TEXT.has(symbol) ? '#0f172a' : INK.text;
}

/** One tape cell with its symbol, and an accent frame if a head is on it. */
export function drawCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  symbol: string,
  head: string | null = null,
) {
  const fill = symbolFill(symbol);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  }
  ctx.strokeStyle = head ?? INK.grid;
  ctx.lineWidth = head ? 2 : 1;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  if (symbol !== BLANK && w >= 10 && h >= 11) {
    ctx.font = MONO;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = symbolInk(symbol);
    ctx.fillText(symbol, x + w / 2, y + h / 2 + 0.5);
  }
}

/** A small downward-pointing head marker whose tip is at (x, y). */
export function drawHead(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, up = false) {
  const s = up ? -1 : 1;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 6, y - 9 * s);
  ctx.lineTo(x + 6, y - 9 * s);
  ctx.closePath();
  ctx.fill();
}

export function count(n: number): string {
  return Math.round(n).toLocaleString('en-US');
}
