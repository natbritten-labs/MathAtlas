/** Which books are lit and which have gone dark, and the light they throw on the wall round them */
import * as THREE from 'three';
import { RADIUS, RINGS, type Shelves } from '@/lib/proof-assistants/shelves';

const WIDE = 1024;
const SOFT = 128;
const TURN = 2 * Math.PI * RADIUS;

const texture = (data: Uint8Array, w: number) => {
  const t = new THREE.DataTexture(data, w, RINGS, THREE.RGBAFormat);
  t.wrapS = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
};

/** The maps that the building reads, which exist before the books arrive */
export function createMaps() {
  return {
    exact: texture(new Uint8Array(WIDE * RINGS * 4), WIDE),
    spill: texture(new Uint8Array(SOFT * RINGS * 4), SOFT),
    leathers: texture(new Uint8Array(WIDE * RINGS * 4), WIDE),
  };
}
type Maps = ReturnType<typeof createMaps>;

export function createLights(shelves: Shelves, colours: Float32Array, maps: Maps, state: THREE.InstancedBufferAttribute) {
  const n = shelves.ring.length;
  const now = new Float32Array(n);
  const first = new Float32Array(n);
  const goal = new Float32Array(n);
  const flare = new Float32Array(n); // each book is brightest as the light reaches it
  const starts = new Float64Array(n);
  const drawn = new Float32Array(n);
  let out = -1;
  let [far, until] = [1, Infinity];
  let awake = true;
  const shown = state.array as Float32Array;

  // Which part of its shelf each book covers
  const spans = Array.from({ length: n }, (_, i) => {
    const half = (Math.abs(Math.cos(shelves.turn[i])) * shelves.thick[i] + Math.abs(Math.sin(shelves.turn[i])) * shelves.tall[i]) / 2;
    return [Math.floor(((shelves.x[i] - half) / TURN) * WIDE), Math.max(Math.floor(((shelves.x[i] - half) / TURN) * WIDE), Math.floor(((shelves.x[i] + half) / TURN) * WIDE - 0.5))];
  });
  const leathers = maps.leathers.image.data as unknown as Uint8Array;
  for (let i = 0; i < n; i++)
    for (let x = spans[i][0]; x <= spans[i][1]; x++)
      for (let c = 0; c < 3; c++) leathers[4 * (shelves.ring[i] * WIDE + x) + c] = Math.min(255, 255 * colours[3 * i + c]);
  maps.leathers.needsUpdate = true;

  const exact = maps.exact.image.data as unknown as Uint8Array;
  const spill = maps.spill.image.data as unknown as Uint8Array;
  const sum = new Float32Array(SOFT * RINGS);
  const wide = new Float32Array(SOFT * RINGS);
  const each = TURN / SOFT;
  const paint = () => {
    exact.fill(0);
    sum.fill(0);
    for (let i = 0; i < n; i++) {
      const lit = now[i] + flare[i];
      shown[2 * i] = lit;
      shown[2 * i + 1] = drawn[i];
      if (lit <= 0.004) continue;
      const row = shelves.ring[i];
      const b = Math.min(255, lit * 122); // the building multiplies it back
      for (let x = spans[i][0]; x <= spans[i][1]; x++) exact[4 * (row * WIDE + x)] = b;
      sum[row * SOFT + (Math.floor(shelves.x[i] / each) % SOFT)] += (Math.min(1.6, lit) * shelves.thick[i]) / each;
    }
    // Smear sideways, then up and down
    const kernel = [0.06, 0.24, 0.4, 0.24, 0.06];
    for (let r = 0; r < RINGS; r++)
      for (let x = 0; x < SOFT; x++) {
        let s = 0;
        for (let k = 0; k < 5; k++) s += kernel[k] * sum[r * SOFT + ((x + k - 2 + SOFT) % SOFT)];
        wide[r * SOFT + x] = s;
      }
    for (let r = 0; r < RINGS; r++)
      for (let x = 0; x < SOFT; x++) {
        const at = (q: number) => wide[Math.min(RINGS - 1, Math.max(0, q)) * SOFT + x];
        spill[4 * (r * SOFT + x)] = Math.min(255, 235 * (0.6 * at(r) + 0.2 * at(r - 1) + 0.2 * at(r + 1)));
      }
    maps.exact.needsUpdate = maps.spill.needsUpdate = state.needsUpdate = true;
  };

  return {
    /** Each book goes to `before` at once, and to its own goal when its time comes */
    set(goalOf: (i: number) => number, startOf: (i: number) => number, before?: number) {
      for (let i = 0; i < n; i++) {
        first[i] = before ?? goal[i];
        goal[i] = goalOf(i);
        starts[i] = startOf(i);
      }
      awake = true;
    },
    /** Draw one book out from its shelf, and push back the last one. It may come further for a time, or for good. */
    draw(i: number, reach = 1, till = Infinity) { [out, far, until, awake] = [i, reach, till, true]; },
    /** How far a book is drawn out now */
    drawn: (i: number) => drawn[i],
    /** `still` jumps to the end */
    step(dt: number, clock: number, still: boolean) {
      if (!awake) return;
      let moving = false;
      const [quick, slow] = [1 - Math.exp(-dt * 6.5), 1 - Math.exp(-dt * 3)];
      for (let i = 0; i < n; i++) {
        const begun = still || clock >= starts[i];
        const to = begun ? goal[i] : first[i];
        const pull = i !== out ? 0 : until === Infinity || (!still && clock < until) ? far : 1;
        if (pull > 1 && until !== Infinity) moving = true;
        flare[i] = still || !begun || goal[i] <= first[i] + 0.1 ? 0 : 1.1 * Math.exp((starts[i] - clock) * 2.2);
        if (flare[i] > 0.01) moving = true; else flare[i] = 0;
        if (still) { now[i] = to; drawn[i] = pull; continue; }
        if (!begun) moving = true;
        if (Math.abs(to - now[i]) > 0.003) { now[i] += (to - now[i]) * quick; moving = true; } else now[i] = to;
        if (Math.abs(pull - drawn[i]) > 0.002) { drawn[i] += (pull - drawn[i]) * slow; moving = true; } else drawn[i] = pull;
      }
      awake = moving;
      paint();
    },
    /** How many of a set are lit by now */
    count(set: Uint8Array) {
      let k = 0;
      for (let i = 0; i < n; i++) if (set[i] && now[i] > 0.5) k++;
      return k;
    },
  };
}
