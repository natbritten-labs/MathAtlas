import * as THREE from 'three';
import { countSparks, RULES, type Rule, type RuleId } from '@/lib/fast-multiplication/bursts';
import { reach, SHAPES, type Shell } from '@/lib/fast-multiplication/flowers';
import { STAR_FRAGMENT, STAR_VERTEX, TRAIL_FRAGMENT, TRAIL_VERTEX } from './shaders';

const MOST_LEVELS = 5;
const PIECES = [56, 26, 16, 9, 7, 7];

const COLOURS: Record<RuleId, { trunk: number[]; tip: number[]; cool: number[] }> = {
  ordinary: { trunk: [1.0, 0.60, 0.20], tip: [1.0, 0.43, 0.045], cool: [1.0, 0.025, 0.045] },
  strassen: { trunk: [0.95, 0.74, 0.42], tip: [0.07, 0.80, 0.72], cool: [0.015, 0.16, 1.0] },
  laderman: { trunk: [0.95, 0.72, 0.36], tip: [0.30, 0.92, 0.52], cool: [0.02, 0.42, 0.34] },
};

export interface Flight extends Shell {
  rule: Rule;
  from: THREE.Vector2;
  middle: THREE.Vector2;
  rise: number;
  /** Seconds since the first burst */
  now: number;
  seen: number;
  pick: number;
  only: number[];
  /** Sparks at every burst level, counted one by one; these numbers of trails are drawn */
  counts: number[];
}

const counted = new Map<string, number[]>();
export function countsOf(rule: Rule, depth: number): number[] {
  const key = `${rule.id} ${depth}`;
  if (!counted.has(key)) counted.set(key, countSparks(rule, depth));
  return counted.get(key)!;
}

export type Shared = Record<'uAspect' | 'uHorizon' | 'uPixels' | 'uSharp' | 'uTime' | 'uThick', { value: number }> & { uView: { value: THREE.Matrix3 } };

/** Everything that can draw one shell with all its sparks */
export function createShell(scene: THREE.Scene, shared: Shared, geometry: ReturnType<typeof createGeometry>) {
  const own = {
    uDepth: { value: 1 }, uProducts: { value: 8 }, uWays: { value: Array.from({ length: 23 }, () => new THREE.Vector3()) }, uReach: { value: [0, 0, 0, 0, 0, 0] },
    uTurn: { value: 0 }, uSpin: { value: 0 }, uSize: { value: 1 }, uSalt: { value: 0 }, uNow: { value: -9 }, uRise: { value: 1 }, uFrom: { value: new THREE.Vector2() }, uMiddle: { value: new THREE.Vector2() },
    uSeen: { value: 0 }, uTrunk: { value: new THREE.Vector3() }, uTip: { value: new THREE.Vector3() }, uCool: { value: new THREE.Vector3() }, uBright: { value: [0, 0, 0, 0, 0, 0] }, uPick: { value: -1 }, uOnly: { value: new Array<number>(23).fill(1) },
  };
  const look = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation } as const;
  const levels = geometry.trails.map((trail, level) => {
    const uniforms = { ...shared, ...own, uLevel: { value: level } };
    const lines = new THREE.Mesh(trail.clone(), new THREE.ShaderMaterial({ ...look, uniforms, vertexShader: TRAIL_VERTEX, fragmentShader: TRAIL_FRAGMENT, side: THREE.DoubleSide }));
    const dots = new THREE.Points(geometry.dots.clone(), new THREE.ShaderMaterial({ ...look, uniforms, vertexShader: STAR_VERTEX, fragmentShader: STAR_FRAGMENT }));
    lines.frustumCulled = dots.frustumCulled = false;
    lines.visible = dots.visible = false;
    scene.add(lines, dots);
    return { lines, dots };
  });
  let flight: Flight | null = null;
  return {
    get flight() { return flight; },
    fly(next: Flight | null) {
      flight = next;
      if (!flight) { for (const { lines, dots } of levels) lines.visible = dots.visible = false; return; }
      const { rule, depth, counts } = flight;
      const colours = COLOURS[rule.id];
      own.uDepth.value = depth;
      own.uProducts.value = rule.products;
      flight.shape.ways.forEach((w, i) => own.uWays.value[i].set(...w));
      for (let j = 1; j <= MOST_LEVELS; j++) own.uReach.value[j] = reach(flight, j);
      own.uTurn.value = flight.shape.turn;
      own.uSpin.value = flight.spin;
      own.uSize.value = flight.size;
      own.uSalt.value = flight.salt;
      own.uRise.value = flight.rise;
      own.uFrom.value.copy(flight.from);
      own.uMiddle.value.copy(flight.middle);
      own.uTrunk.value.fromArray(colours.trunk);
      own.uTip.value.fromArray(colours.tip);
      own.uCool.value.fromArray(colours.cool);
      for (let level = 0; level <= MOST_LEVELS; level++) {
        // How many trails lie over each other on average, if each is a line 1.4 thousandths of the picture wide
        const long = level === depth ? reach(flight, Math.max(1, level)) + 0.012 : reach(flight, Math.max(1, level));
        const layers = level && level <= depth ? (counts[level] * long * 0.0014) / (Math.PI * flight.size ** 2) : 0;
        own.uBright.value[level] = Math.min(level === 0 ? 0.6 : level === 1 ? 1.1 : 0.85, 1.45 / Math.max(layers, 0.01));
      }
      levels.forEach(({ lines, dots }, level) => {
        const many = level <= depth ? counts[level] : 0;
        (lines.geometry as THREE.InstancedBufferGeometry).instanceCount = many;
        dots.geometry.setDrawRange(0, many);
      });
    },
    step() {
      if (!flight) return;
      own.uNow.value = flight.now;
      own.uSeen.value = flight.seen;
      own.uPick.value = flight.pick;
      flight.only.forEach((x, i) => { own.uOnly.value[i] = x; });
      levels.forEach(({ lines, dots }, level) => {
        // A level that has not begun is not worked out
        lines.visible = level <= flight!.depth && flight!.seen > 0 && flight!.now > (level < 2 ? -flight!.rise : (level - 1) * 0.9);
        dots.visible = lines.visible;
      });
    },
  };
}

export function createGeometry() {
  const trails = PIECES.map((pieces) => {
    const g = new THREE.InstancedBufferGeometry();
    const at: number[] = [];
    const index: number[] = [];
    for (let i = 0; i <= pieces; i++) at.push(i / pieces, -1, i / pieces, 1);
    for (let i = 0; i < pieces; i++) { const k = 2 * i; index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
    g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 2));
    g.setIndex(index);
    return g;
  });
  const dots = new THREE.BufferGeometry();
  // The card needs only the number of each spark, but there has to be something to count
  dots.setAttribute('position', new THREE.Uint8BufferAttribute(new Uint8Array(4 * Math.max(...Object.values(RULES).map((r) => countsOf(r, r.deepest)[r.deepest]))), 4));
  return { trails, dots, dispose() { for (const g of [...trails, dots]) g.dispose(); } };
}

export const shapeOf = (rule: Rule) => SHAPES[rule.id];
