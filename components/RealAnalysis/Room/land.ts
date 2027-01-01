import { crestAt, powerOf, roughHeight, roughLens, smoothHeight, smoothLens, type Lens, type Rough } from '@/lib/real-analysis/dunes';
import { spotNumber, type Spot } from '@/lib/real-analysis/microscope';
import { MOST } from './shaders';

/** How one dune lies on the map */
interface Plot {
  scale: number;
  middle: [number, number];
  heading: number;
  /** The bend of the crest seen from above: size, half-turns from foot to middle, start */
  bend: [number, number, number];
}
export type Which = 0 | 1;
export interface Point { x: number; y: number; z: number }
const BURIED = 0.11;
/** How the two sides of the smooth dune fall, and how fast the folds fade */
const SIDES = { smooth: [0.60, 0.27], rough: [1.45, 1.35] } as const;
const FADE = { smooth: 0.02, rough: 0.42 } as const;
const LEAN = 0.62;

export interface Dune {
  lens: Lens;
  home: Point;
  turn: [number, number];
  bend: [number, number, number];
  base: [number, number, number, number];
  ends: [number, number];
}

const wave = (zig: boolean, x: number) => (zig ? 1 - 2 * Math.abs(x - 2 * Math.round(x / 2)) : Math.cos(Math.PI * x));

/** The two dunes on their plots, and how they look from a place at a magnification */
export function createLand(plots: [Plot, Plot]) {
  const foot = (which: Which, rough: Rough, part: (k: number) => number) => (which === 0 ? smoothHeight(1) : roughHeight(rough, 1, part));
  const sway = (p: Plot, x: number) => p.bend[0] * Math.cos(Math.PI * (p.bend[1] * x + p.bend[2]));
  const swaySlope = (p: Plot, x: number) => -Math.PI * p.bend[1] * p.bend[0] * Math.sin(Math.PI * (p.bend[1] * x + p.bend[2]));

  const land = {
    /** A place of the crest on the map, with its height above the plain */
    onMap(which: Which, x: number, rough: Rough, part: (k: number) => number): Point {
      const p = plots[which];
      const [c, s] = [Math.cos(p.heading), Math.sin(p.heading)];
      const w = sway(p, x);
      const high = which === 0 ? smoothHeight(x) : roughHeight(rough, x, part);
      return { x: p.middle[0] + p.scale * (x * c - w * s), y: p.scale * (high - foot(which, rough, part)) - BURIED, z: p.middle[1] + p.scale * (x * s + w * c) };
    },
    /** The direction of the crest on the map, as an angle */
    heading: (which: Which, x: number) => plots[which].heading + Math.atan(swaySlope(plots[which], x)),
    scale: (which: Which) => plots[which].scale,
    /** The dune as it looks when its chosen place lies at `home` */
    see(which: Which, centre: Spot, home: Point, along: number, up: number, pixels: number, rough: Rough, part: (k: number) => number): Dune {
      const p = plots[which];
      const x = spotNumber(centre);
      const view = { centre, along: p.scale * along, up: p.scale * up, pixels };
      const power = which === 0 ? 1 : powerOf(rough);
      const fall = (p.scale * up) / (p.scale * along) ** power;
      const [front, back] = which === 0 ? SIDES.smooth : SIDES.rough;
      let turn = (p.bend[1] * x + p.bend[2]) % 2;
      if (turn > 1) turn -= 2;
      return {
        lens: which === 0 ? smoothLens(view) : roughLens(rough, view, part), home,
        turn: [Math.cos(p.heading), Math.sin(p.heading)],
        bend: [p.bend[0] * view.along, p.bend[1] / view.along, turn],
        base: [front * fall, back * fall, power, which === 0 ? FADE.smooth : FADE.rough],
        ends: [(-1 - x) * view.along, (1 - x) * view.along],
      };
    },
    sway: ({ bend: [size, speed, start] }: Dune, u: number) => -2 * size * Math.sin(Math.PI * (start + (speed * u) / 2)) * Math.sin((Math.PI * speed * u) / 2),
    /** A place of the crest in the picture */
    crest(d: Dune, u: number): Point {
      const w = land.sway(d, u);
      return { x: d.home.x + u * d.turn[0] - w * d.turn[1], y: d.home.y + crestAt(d.lens, u), z: d.home.z + u * d.turn[1] + w * d.turn[0] };
    },
    /** How high the broad shape of a dune is at a place of the picture, to keep the viewer above it */
    over(d: Dune, x: number, z: number): number {
      const [px, pz] = [x - d.home.x, z - d.home.z];
      const u = px * d.turn[0] + pz * d.turn[1];
      if (u < d.ends[0] || u > d.ends[1]) return -Infinity;
      const w = -px * d.turn[1] + pz * d.turn[0] - land.sway(d, u);
      const a = Math.abs(w);
      const fade = d.base[3];
      const zig = d.lens.shape === 'tent';
      let h = d.lens.tilt[0] * u + d.lens.tilt[1] * LEAN * w - d.lens.tilt[2] * fade * a - d.base[w > 0 ? 0 : 1] * a ** d.base[2];
      for (const { size, speed, phase, index } of d.lens.waves) {
        if (speed > 6) break;
        h += size * (Math.exp(-fade * speed * a) * wave(zig, phase + speed * (u + leanOf(index) * LEAN * w)) - wave(zig, phase));
      }
      return d.home.y + h;
    },
  };
  return land;
}
const leanOf = (index: number) => (index === 0 ? 0 : index % 2 ? -1 : 1);

/** Copies what the two dunes are into the lists the shaders read */
export function fill(u: LandUniforms, which: Which, d: Dune) {
  const { waves, tilt, shape } = d.lens;
  const many = Math.min(MOST, waves.length);
  let broad = 0;
  for (let i = 0; i < many; i++) {
    const { size, speed, phase, index } = waves[i];
    u.uWaves.value.set([size, speed, phase, leanOf(index)], 4 * (which * MOST + i));
    if (speed < 7) broad = i + 1;
  }
  u.uMany.value.set([many, broad], 2 * which);
  u.uTilt.value.set(tilt, 3 * which);
  u.uBase.value.set(d.base, 4 * which);
  u.uHome.value.set([d.home.x, d.home.y, d.home.z], 3 * which);
  u.uTurn.value.set(d.turn, 2 * which);
  u.uBend.value.set(d.bend, 3 * which);
  u.uEnds.value.set(d.ends, 2 * which);
  u.uZigzag.value[which] = shape === 'tent' ? 1 : 0;
}
export const landUniforms = () => ({
  uWaves: { value: new Float32Array(8 * MOST) }, uMany: { value: new Int32Array(4) }, uTilt: { value: new Float32Array(6) }, uBase: { value: new Float32Array(8) },
  uHome: { value: new Float32Array(6) }, uTurn: { value: new Float32Array(4) }, uBend: { value: new Float32Array(6) }, uEnds: { value: new Float32Array(4) }, uZigzag: { value: new Float32Array(2) },
});
type LandUniforms = ReturnType<typeof landUniforms>;
