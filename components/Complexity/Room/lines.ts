import * as THREE from 'three';
import { mulberry32 } from '@/lib/complexity/cnf';
import type { StormSearch } from '@/lib/complexity/storm';
import type { StormShape } from '@/lib/complexity/storm-shape';
import { LINE_FRAGMENT, LINE_VERTEX, TOP } from './shaders';

/** When every step begins and ends to grow, and when the search gives it up, in seconds */
export interface Times { begin: Float32Array; end: Float32Array; gone: Float32Array; finish: number }

const NEVER = 1e9;

/** The smart search in its own order: one channel after another, many of them still growing at once */
export function inOrder({ steps, path }: StormSearch, span: number): Times {
  const many = steps.length;
  const [begin, end, gone] = [0, 1, 2].map(() => new Float32Array(many));
  const pace = Math.min(span * 0.035, 0.42);
  for (let i = 1; i < many; i++) {
    begin[i] = Math.max(span * (i / many) ** 0.85, end[steps[i].parent]);
    end[i] = begin[i] + pace;
  }
  // The last channel may still have far to go when its turn comes, so the whole is fitted to the time there is
  const fit = span / end.reduce((a, b) => Math.max(a, b), 0);
  for (let i = 1; i < many; i++) { begin[i] *= fit; end[i] *= fit; }
  for (let i = many - 1; i > 0; i--) {
    gone[i] = Math.max(gone[i], end[i]);
    gone[steps[i].parent] = Math.max(gone[steps[i].parent], gone[i]);
  }
  const finish = gone[0];
  for (const i of path ?? []) gone[i] = NEVER;
  return { begin, end, gone, finish };
}

/** The blind search, drawn level by level: the first channel alone, and then all the others side by side */
export function sideBySide({ steps, path, puzzle }: StormSearch, lead: number, wait: number, beat: number): Times {
  const many = steps.length;
  const [begin, end] = [0, 1].map(() => new Float32Array(many));
  const first = new Set<number>();
  for (let i = 0; i !== undefined; i = steps[i].kids[0]) first.add(i);
  for (let i = 1; i < many; i++) {
    const { level } = steps[i];
    const alone = lead > 0 && first.has(i);
    begin[i] = alone ? (level - 1) * lead : wait + (level - 1) * beat;
    end[i] = begin[i] + (alone ? lead : beat) * 0.92;
  }
  const finish = wait + puzzle.n * beat;
  const gone = new Float32Array(many).fill(finish + 0.2);
  for (const i of path ?? []) gone[i] = NEVER;
  return { begin, end, gone, finish };
}

/** Nothing grows: the picture is finished from the start */
export function atOnce({ steps, path }: StormSearch): Times {
  const gone = new Float32Array(steps.length).fill(-50);
  for (const i of path ?? []) gone[i] = NEVER;
  return { begin: new Float32Array(steps.length).fill(-60), end: new Float32Array(steps.length).fill(-59), gone, finish: 0 };
}

interface Stretch { points: number[][]; begin: number; end: number; gone: number; along: [number, number] | null; rank: number }

/** Points between two places, moved aside at every scale, as lightning is. This is decoration. */
function wander(a: number[], b: number[], grain: number, rough: number, random: () => number): number[][] {
  const far = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  if (far < grain * 1.5) return [a, b];
  // Mostly small turns and now and then a sharp one, at uneven places
  const shift = () => { const r = random() - 0.5; return Math.sign(r) * (0.25 + 3 * r * r) * Math.abs(r) * 2 * far * rough; };
  const t = 0.3 + 0.4 * random();
  const middle = [a[0] + (b[0] - a[0]) * t + shift(), a[1] + (b[1] - a[1]) * t + shift() * 0.7, a[2] + (b[2] - a[2]) * t + shift()];
  return [...wander(a, middle, grain, rough, random).slice(0, -1), ...wander(middle, b, grain, rough, random)];
}

const CORNERS = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);

function geometryOf(stretches: Iterable<Stretch>): THREE.InstancedBufferGeometry {
  const [from, to, when, rank]: number[][] = [[], [], [], []];
  for (const s of stretches) {
    const parts = s.points.length - 1;
    for (let k = 0; k < parts; k++) {
      from.push(...s.points[k]);
      to.push(...s.points[k + 1]);
      const at = (q: number) => s.begin + (s.end - s.begin) * q;
      when.push(at(k / parts), at((k + 1) / parts), s.gone, s.along ? s.along[0] + (s.along[1] - s.along[0]) * (k / parts) : -1);
      rank.push(s.rank);
    }
  }
  const shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute('position', new THREE.BufferAttribute(CORNERS, 3));
  shape.setIndex([0, 1, 2, 0, 2, 3]);
  shape.setAttribute('aFrom', new THREE.InstancedBufferAttribute(new Float32Array(from), 3));
  shape.setAttribute('aTo', new THREE.InstancedBufferAttribute(new Float32Array(to), 3));
  shape.setAttribute('aWhen', new THREE.InstancedBufferAttribute(new Float32Array(when), 4));
  shape.setAttribute('aRank', new THREE.InstancedBufferAttribute(new Float32Array(rank), 1));
  shape.instanceCount = rank.length;
  return shape;
}

type LineUniforms = ReturnType<typeof lineUniforms>;
const lineUniforms = () => ({
  uClock: { value: 0 }, uMirrored: { value: 1 }, uSoft: { value: 0 }, uTurn: { value: 0 }, uPixel: { value: 1 }, uGlow: { value: 0 }, uThick: { value: 1 }, uView: { value: new THREE.Vector2(1, 1) },
  uGhost: { value: 0.5 }, uFront: { value: 0 }, uLit: { value: 0 }, uSeen: { value: 1 }, uCeiling: { value: TOP - 0.02 }, uSweep: { value: -99 }, uTint: { value: new THREE.Vector3() }, uPlace: { value: new THREE.Vector3() },
});

/** The three pictures that channels are drawn in: as they are, upside down for the water, and as a soft glow that adds up */
export interface Layers { upright: THREE.Scene; mirrored: THREE.Scene; soft: THREE.Scene }

export function createLines(layers: Layers, shape: THREE.InstancedBufferGeometry) {
  const uniforms = lineUniforms();
  const meshes = (['upright', 'mirrored', 'soft'] as const).map((layer) => {
    const own = layer === 'upright' ? {} : { uPixel: { value: 1 }, uView: { value: new THREE.Vector2(1, 1) }, uMirrored: { value: layer === 'mirrored' ? -1 : 1 }, uSoft: { value: layer === 'soft' ? 1 : 0 } };
    const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({
      vertexShader: LINE_VERTEX, fragmentShader: LINE_FRAGMENT, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: layer === 'soft' ? THREE.AddEquation : THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      uniforms: { ...uniforms, ...own },
    }));
    mesh.frustumCulled = false;
    layers[layer].add(mesh);
    return mesh;
  });
  type Size = Pick<LineUniforms, 'uPixel' | 'uView'>;
  return {
    uniforms,
    /** Where the whole set is moved to: only the single point of light is */
    place: uniforms.uPlace.value,
    /** What the picture in the water and the soft one are measured in */
    water: meshes[1].material.uniforms as Size,
    soft: meshes[2].material.uniforms as Size,
    dispose() {
      for (const mesh of meshes) { mesh.removeFromParent(); mesh.material.dispose(); }
      shape.dispose();
    },
  };
}
export type Lines = ReturnType<typeof createLines>;

const placeOf = ({ x, y, z }: StormShape, i: number) => [x[i], y[i], z[i]];

/** The crooked line of one step. It is the same whenever it is asked for. */
function lineOf(search: StormSearch, shape: StormShape, i: number, seed: number): number[][] {
  const lit = search.path?.[search.steps[i].level] === i;
  const [from, to] = [placeOf(shape, search.steps[i].parent), placeOf(shape, i)];
  // A long step would tie itself in knots if it were as crooked as a short one
  const long = Math.hypot(to[0] - from[0], to[1] - from[1]) > 0.2 * TOP;
  return wander(from, to, TOP * (lit ? 0.014 : 0.018), lit && !long ? 0.50 : 0.36, mulberry32(seed + i * 7919));
}

/** All channels of a search */
export function channelsOf(search: StormSearch, shape: StormShape, times: Times, seed: number): THREE.InstancedBufferGeometry {
  const { steps, path } = search;
  function* stretches(): Generator<Stretch> {
    for (let i = 1; i < steps.length; i++) {
      const lit = path?.[steps[i].level] === i;
      // What goes back into the rain is fainter, and what comes forward is brighter
      const near = Math.min(1.15, Math.max(0.55, 1 + 0.35 * shape.z[i]));
      yield {
        points: lineOf(search, shape, i, seed),
        begin: times.begin[i], end: times.end[i], gone: times.gone[i],
        along: lit ? [1 - shape.y[steps[i].parent] / TOP, 1 - shape.y[i] / TOP] : null,
        rank: lit ? 1 : Math.min(0.97, (shape.ends[i] / shape.ends[0]) ** 0.3 * near),
      };
    }
  }
  return geometryOf(stretches());
}

/** The way from the cloud to one step, to be drawn over the others */
export function routeTo(search: StormSearch, shape: StormShape, step: number, seed: number): THREE.InstancedBufferGeometry {
  const list: Stretch[] = [];
  for (let i = step; i > 0; i = search.steps[i].parent) list.push({ points: lineOf(search, shape, i, seed), begin: -9, end: -8, gone: -7, along: null, rank: 1 });
  return geometryOf(list);
}

/** A single point of light, to be moved about */
export const spark = () => geometryOf([{ points: [[0, 0, 0], [0, 0.0001, 0]], begin: -9, end: -8, gone: -7, along: null, rank: 1 }]);
