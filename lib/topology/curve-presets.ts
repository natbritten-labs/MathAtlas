/** Closed curves to start from in the winding-number and Jordan-curve demos, in roughly [−1.8, 1.8]². */
import type { Pt } from './plane-curves';

export type CurvePreset = 'circle' | 'limacon' | 'figure-eight' | 'spiral' | 'blob' | 'star';

const polar = (n: number, f: (t: number) => [number, number]): Pt[] => Array.from({ length: n }, (_, k) => f((2 * Math.PI * k) / n));

export function presetCurve(name: CurvePreset): Pt[] {
  switch (name) {
    case 'circle':
      return polar(120, (t) => [1.3 * Math.cos(t), 1.3 * Math.sin(t)]);
    case 'limacon':
      // r = 0.6 + 1.2 cos t: a loop inside a loop, so the inner region is wound round twice.
      return polar(180, (t) => {
        const r = 0.6 + 1.2 * Math.cos(t);
        return [r * Math.cos(t) - 0.5, r * Math.sin(t)];
      });
    case 'figure-eight':
      return polar(160, (t) => [1.5 * Math.sin(t), 0.9 * Math.sin(t) * Math.cos(t) * 2]);
    case 'spiral': {
      // Three turns outwards, then straight back in to the start.
      const out: Pt[] = [];
      const n = 240;
      for (let k = 0; k <= n; k++) {
        const t = (6 * Math.PI * k) / n;
        const r = 0.35 + (1.3 * k) / n;
        out.push([r * Math.cos(t), r * Math.sin(t)]);
      }
      for (let k = 1; k < 12; k++) out.push([1.65 - (1.3 * k) / 12, 0]);
      return out;
    }
    case 'blob':
      return polar(100, (t) => {
        const r = 1.2 + 0.3 * Math.sin(3 * t) + 0.15 * Math.cos(5 * t);
        return [r * Math.cos(t), r * Math.sin(t)];
      });
    case 'star':
      return polar(10, (t) => {
        const k = Math.round((t * 10) / (2 * Math.PI));
        const r = k % 2 ? 0.6 : 1.6;
        return [r * Math.sin(t), r * Math.cos(t)];
      });
  }
}
