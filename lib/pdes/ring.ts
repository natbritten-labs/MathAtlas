/** The simplest laws on a ring of length 2π, solved exactly one ripple at a time. */
import { fftInPlace } from '@/lib/fourier/fft';

export type SimpleLaw = 'carry' | 'heat' | 'wave' | 'ripple';
/** u_t = −u_x, u_t = u_xx, u_tt = u_xx from rest, and u_t = −u_xxx. The number of samples must be a power of two. */
export function evolve(f: ArrayLike<number>, law: SimpleLaw, t: number): Float64Array {
  const n = f.length;
  const [re, im] = [Float64Array.from(f), new Float64Array(n)];
  fftInPlace(re, im);
  for (let i = 0; i < n; i++) {
    const k = i > n / 2 ? i - n : i === n / 2 ? 0 : i;
    const [size, turn] = law === 'heat' ? [Math.exp(-k * k * t), 0] : law === 'wave' ? [Math.cos(k * t), 0] : [1, law === 'carry' ? -k * t : k ** 3 * t];
    const [c, s] = [size * Math.cos(turn), size * Math.sin(turn)];
    [re[i], im[i]] = [re[i] * c - im[i] * s, re[i] * s + im[i] * c];
  }
  fftInPlace(re, im, true);
  return re;
}

/** Hills and hollows, each a round bell. */
export interface Hill {
  x: number;
  y: number;
  size: number;
  height: number;
}
export const heightAt = (hills: readonly Hill[], x: number, y: number): number => hills.reduce((s, b) => s + b.height * Math.exp(-((x - b.x) ** 2 + (y - b.y) ** 2) / (2 * b.size ** 2)), 0);
/** u_xx + u_yy, exactly. */
export const laplacianAt = (hills: readonly Hill[], x: number, y: number): number =>
  hills.reduce((s, b) => {
    const q = ((x - b.x) ** 2 + (y - b.y) ** 2) / b.size ** 2;
    return s + (b.height * Math.exp(-q / 2) * (q - 2)) / b.size ** 2;
  }, 0);
export function ringAverage(hills: readonly Hill[], x: number, y: number, r: number, points = 72): number {
  let s = 0;
  for (let i = 0; i < points; i++) s += heightAt(hills, x + r * Math.cos((2 * Math.PI * i) / points), y + r * Math.sin((2 * Math.PI * i) / points));
  return s / points;
}
