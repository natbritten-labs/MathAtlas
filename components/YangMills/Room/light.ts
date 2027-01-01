import type { LampSpec } from '@/lib/yang-mills/lamp';
import { BOX, GLASS, radiusAt } from './lampShaders';
import { LIGHT } from './roomShaders';

const WARM = [1.15, 0.31, 0.06], COOL = [0.03, 0.27, 0.95], PALE = [1.0, 0.80, 0.55];

/**
 * The light that leaves the lamp, sorted by direction and height. Every lattice point that glows sends its light
 * mostly the way it faces from the axis, so each side of the room gets the colour of the lumps nearest to it.
 */
export function makeGlow([nx, ny, nz]: LampSpec['dims'], fine: number) {
  const { round, up } = LIGHT;
  const out = new Float32Array(4 * round * up);
  const spots: { at: number; x: number; z: number; off: number; round: number; level: number }[] = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = (i / nx - 0.5) * BOX.width, z = (j / ny - 0.5) * BOX.width;
    spots.push({ at: fine * (i + fine * nx * (j + fine * ny * k)), x, z, off: Math.hypot(x, z), round: Math.atan2(z, x), level: k / nz });
  }
  return {
    out,
    /** `soft` from 0 to 1: how far the lumps have formed, when only their insides glow */
    gather(field: Float32Array, energy: number, iso: number, soft: number, spin: number, rise: number, on: number) {
      out.fill(0);
      for (const s of spots) {
        const h = (((s.level + rise) % 1) + 1) % 1 * (BOX.height / GLASS.height);
        if (s.off > radiusAt(h)) continue;
        const q = field[s.at];
        const over = Math.min(Math.max(Math.abs(q) - iso * soft, 0), 4);
        if (!over) continue;
        const power = over * Math.exp(-0.9 * h);
        const tint = energy > 0.5 ? PALE : q > 0 ? WARM : COOL;
        const angle = s.round - spin;
        const pointed = Math.min(s.off / 0.3, 1);
        const row = h * up - 0.5, r0 = Math.floor(row), part = row - r0;
        for (let a = 0; a < round; a++) {
          const face = Math.cos(((a + 0.5) / round) * 2 * Math.PI - angle);
          const send = power * (0.05 + pointed * Math.max(face, 0) ** 6 * 1.9);
          for (const [r, w] of [[r0, 1 - part], [r0 + 1, part]]) {
            if (r < 0 || r >= up) continue;
            const o = 4 * (r * round + a);
            out[o] += send * w * tint[0];
            out[o + 1] += send * w * tint[1];
            out[o + 2] += send * w * tint[2];
          }
        }
      }
      for (let r = 0; r < up; r++) for (let a = 0; a < round; a++) {
        const o = 4 * (r * round + a);
        // The bulb shows a little through the liquid, most of all low down
        const bulb = 0.13 * Math.exp(-3.0 * (r + 0.5) / up);
        out[o] = on * (out[o] * 0.030 + bulb);
        out[o + 1] = on * (out[o + 1] * 0.030 + bulb * 0.62);
        out[o + 2] = on * (out[o + 2] * 0.030 + bulb * 0.34);
      }
    },
  };
}
