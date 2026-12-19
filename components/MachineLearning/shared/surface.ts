import type { Surface } from '@/lib/machine-learning/optim';

/**
 * Background shading for a loss surface: log of (loss − lowest loss in view), mapped from dark
 * (low) to a dim slate-violet (high).
 */
export function surfaceShader(s: Surface): (x: number, y: number) => [number, number, number, number] {
  const [cx, cy] = s.centre;
  const e = s.extent;
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i <= 40; i++)
    for (let j = 0; j <= 40; j++) {
      const v = s.f([cx - e + (i / 20) * e, cy - e + (j / 20) * e]);
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
  const span = Math.log(1 + hi - lo) || 1;
  return (x, y) => {
    const t = Math.log(1 + Math.max(0, s.f([x, y]) - lo)) / span;
    return [12 + 80 * t, 16 + 56 * t, 34 + 120 * t, 255];
  };
}

export function surfaceDomain(s: Surface) {
  return { x0: s.centre[0] - s.extent, x1: s.centre[0] + s.extent, y0: s.centre[1] - s.extent, y1: s.centre[1] + s.extent };
}
