import { gather, misses, SMALL, starsAround, WIDE, type Miss, type TwoSkies } from '@/lib/schanuel/two-skies';

/** Stars round a number that is no star, for going down to it: x, y from it and the size of the view they belong to */
export type Deep = Float32Array;
export interface Delivery { sky: TwoSkies; near: Miss[]; crowd: Uint8Array }
export type Message = { kind: 'sky'; data: Delivery } | { kind: 'deep'; at: 'e' | 'pi'; stars: Deep };
/** The clouds are painted on this many dots, over x and y up to REACH */
export const CROWD = { wide: 512, high: 1536 } as const;
export const REACH = [3.6, 10.8] as const;

const post = (m: Message, give: Transferable[]) => self.postMessage(m, { transfer: give });

/** How crowded the sky is, a little blurred, so that the dark round the simplest numbers stays dark */
function crowding(sky: TwoSkies): Uint8Array {
  const { wide, high } = CROWD;
  let sum = new Float32Array(wide * high);
  for (let i = 0; i < sky.count; i++) {
    const [x, y] = [sky.from[2 * i], sky.from[2 * i + 1]];
    const [u, v] = [Math.floor(((x / REACH[0] + 1) / 2) * wide), Math.floor(((y / REACH[1] + 1) / 2) * high)];
    if (y && u >= 0 && v >= 0 && u < wide && v < high) sum[v * wide + u] += 1;
  }
  for (const [step, size] of [[1, wide], [wide, high]] as const) for (let round = 0; round < 2; round++) {
    const next = new Float32Array(sum.length);
    for (let k = 0; k < sum.length; k++) {
      const at = Math.floor(k / step) % size;
      let all = 0;
      for (let d = -1; d <= 1; d++) if (at + d >= 0 && at + d < size) all += sum[k + d * step];
      next[k] = all / 3;
    }
    sum = next;
  }
  let most = 0;
  for (const v of sum) most = Math.max(most, v);
  return Uint8Array.from(sum, (v) => 255 * Math.sqrt(v / most));
}

self.onmessage = ({ data: small }: MessageEvent<boolean>) => {
  const sky = gather(small ? SMALL : WIDE);
  const { from, to, burden } = sky;
  // Pairs worth a visit: off the real line, both with short equations, and far enough apart to tell them from rounding
  const worth = (m: Miss) => m.gap * (burden[m.z] * burden[m.near]) ** 1.5;
  const near = misses(sky, 0.004)
    .filter((m) => m.gap > 8e-6 && from[2 * m.z + 1] > 1e-6 && Math.abs(from[2 * m.near + 1]) > 0.05 && Math.hypot(to[2 * m.z], to[2 * m.z + 1]) > 0.3 && burden[m.z] < 24 && burden[m.near] < 24)
    .sort((a, b) => worth(a) - worth(b)).slice(0, 40);
  const crowd = crowding(sky);
  post({ kind: 'sky', data: { sky, near, crowd } }, [from.buffer, to.buffer, sky.degree.buffer, sky.start.buffer, sky.polys.buffer, burden.buffer, crowd.buffer]);

  for (const at of ['e', 'pi'] as const) {
    const seen = new Set<string>();
    const stars: number[] = [];
    for (let depth = 1; depth <= 13.2; depth += 0.4) {
      const wide = 10 ** -depth;
      for (const s of starsAround((R) => (at === 'e' ? R.exp(R.int(1)) : R.pi()), depth, 90)) {
        const name = `${s.poly.join()}:${s.y ? '' : s.x > 0}`;
        if (seen.has(name)) continue;
        seen.add(name);
        stars.push(s.x * wide, s.y * wide, wide);
        // The other half of the sky mirrors this one
        if (s.y) stars.push(s.x * wide, -s.y * wide, wide);
      }
    }
    const out = Float32Array.from(stars);
    post({ kind: 'deep', at, stars: out }, [out.buffer]);
  }
};
