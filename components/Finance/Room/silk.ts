import * as THREE from 'three';
import { priceOn, weave } from '@/lib/finance/loom';
import type { Rng } from '@/lib/rl/random';
import type { Market } from '@/lib/finance/options';
import { SILK_FRAGMENT, SILK_VERTEX } from './shaders';

/** Points drawn from one reading to the next */
const FINE = 2;
/** The part beyond the bar: share of the way out, then steps back from the very end, and how thick the knot is there */
const TAIL: [share: number, back: number, swell: number][] = [
  [0.03, 0, 1], [0.12, 0, 1], [0.3, 0, 1], [0.6, 0, 1], [1, 0.016, 1], [1, 0.010, 3.2], [1, 0.004, 3.2], [1, 0, 0.6],
];

/** One flat ribbon, to be bent into every thread */
function ribbon(points: number) {
  const g = new THREE.InstancedBufferGeometry();
  const place: number[] = [];
  const knot: number[] = [];
  const index: number[] = [];
  const add = (t: number, share: number, back: number, swell: number) => {
    const k = place.length / 3;
    for (const side of [-1, 1]) { place.push(t, side, share); knot.push(back, swell); }
    if (k) index.push(k - 2, k - 1, k, k - 1, k + 1, k);
  };
  for (let i = 0; i <= points; i++) add(i / points, 0, 0, 1);
  for (const row of TAIL) add(1, ...row);
  g.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
  g.setAttribute('aKnot', new THREE.Float32BufferAttribute(knot, 2));
  g.setIndex(index);
  return g;
}

/**
 * All the threads. The walks lie in a texture, one row each, and the graphics
 * card turns them into prices, so what is drawn is what is counted.
 */
export function createSilk(count: number, steps: number, rng: Rng, uniforms: Record<string, THREE.IUniform>) {
  const readings = steps + 1;
  const walks = new Float32Array(count * readings);
  for (let i = 0; i < count; i++) weave(rng, walks, i * readings, steps);
  const texture = (data: Float32Array, w: number, h: number, format: THREE.PixelFormat) => {
    const t = new THREE.DataTexture(data, w, h, format, THREE.FloatType);
    t.needsUpdate = true;
    return t;
  };
  const walkMap = texture(walks, readings, count, THREE.RedFormat);
  /** For each thread: how far it has been woven, how much of it is there, how far out its end lies, and its own shade */
  const state = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) state.set([2, 1, 0, rng()], i * 4);
  const stateMap = texture(state, 1, count, THREE.RGBAFormat);
  const shape = ribbon(steps * FINE);
  const slots = new THREE.InstancedBufferAttribute(Float32Array.from({ length: count }, (_, i) => i), 1).setUsage(THREE.DynamicDrawUsage);
  shape.setAttribute('aSlot', slots);
  shape.instanceCount = count;
  const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({
    vertexShader: SILK_VERTEX, fragmentShader: SILK_FRAGMENT, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    // Each thread covers part of what lies behind it and adds its own light
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { ...uniforms, uWalks: { value: walkMap }, uState: { value: stateMap }, uSteps: { value: steps } },
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  const end = (slot: number) => walks[slot * readings + steps];
  return {
    mesh, walks, state, end,
    prices: (market: Market) => Float32Array.from({ length: count }, (_, i) => priceOn(end(i), 1, market)),
    /** Threads that end high are drawn last, so that the ones that pay lie on top. `last` lies over them all. */
    sort(last: number) {
      const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => (a === last ? 1 : b === last ? -1 : end(a) - end(b)));
      (slots.array as Float32Array).set(order);
      slots.needsUpdate = true;
    },
    reweave(slot: number) { weave(rng, walks, slot * readings, steps); walkMap.needsUpdate = true; },
    changed() { stateMap.needsUpdate = true; },
    dispose() { walkMap.dispose(); stateMap.dispose(); },
  };
}

/** Points on a smooth curve through known heights a day apart, so that a sharp turn is rounded */
export function rounded(heights: number[], day: number): { a: number; b: number }[] {
  const h = (i: number) => heights[Math.min(heights.length - 1, Math.max(0, i))];
  return Array.from({ length: (heights.length - 1) * 5 + 1 }, (_, n) => {
    const i = Math.min(heights.length - 2, Math.floor(n / 5));
    const f = n / 5 - i;
    const [p, q, r, s] = [h(i - 1), h(i), h(i + 1), h(i + 2)];
    return { a: (n / 5 - heights.length + 1) * day, b: q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p))) };
  });
}

/** A thread through known places, drawn as a ribbon that faces the eye */
export function yarn(places: { a: number; b: number }[]): THREE.BufferGeometry {
  const position: number[] = [];
  const along: number[] = [];
  const more: number[] = [];
  const index: number[] = [];
  let run = 0;
  places.forEach((p, i) => {
    const [q, r] = [places[Math.max(0, i - 1)], places[Math.min(places.length - 1, i + 1)]];
    run += Math.hypot(p.a - q.a, p.b - q.b);
    const l = Math.hypot(r.a - q.a, r.b - q.b) || 1;
    for (const side of [-1, 1]) { position.push(p.a, p.b, 0); along.push((r.a - q.a) / l, (r.b - q.b) / l, 0); more.push(side, run); }
    if (i) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('aAlong', new THREE.Float32BufferAttribute(along, 3));
  g.setAttribute('aMore', new THREE.Float32BufferAttribute(more, 2));
  g.setIndex(index);
  return g;
}
