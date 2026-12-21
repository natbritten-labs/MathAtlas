import type { OrbitSample } from '@/lib/black-holes/schwarzschild';
import { polyline } from '../shared/kit';

/** Draw an equatorial orbit (r, φ) around a centre in pixels, `scale` pixels per M. */
export function drawOrbit(ctx: CanvasRenderingContext2D, samples: readonly OrbitSample[], cx: number, cy: number, scale: number, colour: string, width = 1.6, dash: number[] = []) {
  const pts: [number, number][] = samples.map((s) => [cx + scale * s.r * Math.cos(s.phi), cy - scale * s.r * Math.sin(s.phi)]);
  polyline(ctx, pts, colour, width, dash);
}
