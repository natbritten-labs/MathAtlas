import * as THREE from 'three';
import type { Grid, Heights } from '@/lib/functional-analysis/veil';

export type Kind = 'vase' | 'ball' | 'cone' | 'shell';
export interface Thing { kind: Kind; name: string; x: number; y: number; size: number; turn: number; colour: [number, number, number] }

/** Outlines as (distance from the axis, height) from the foot up, for a thing of size 1 */
const OUTLINES: Record<Exclude<Kind, 'shell'>, [number, number][]> = {
  vase: [[0, 0], [0.19, 0], [0.205, 0.03], [0.19, 0.07], [0.25, 0.20], [0.365, 0.42], [0.405, 0.64], [0.35, 0.86], [0.215, 1.04], [0.122, 1.20], [0.092, 1.32], [0.072, 1.42], [0.057, 1.51], [0.042, 1.58], [0.028, 1.645], [0.016, 1.69], [0, 1.705]],
  ball: Array.from({ length: 161 }, (_, i): [number, number] => [Math.sin((Math.PI * i) / 160), 1 - Math.cos((Math.PI * i) / 160)]),
  cone: [[0, 0], [0.400, 0], [0.425, 0.012], [0.428, 0.035], ...Array.from({ length: 24 }, (_, i): [number, number] => {
    const r = 0.420 * (1 - i / 23);
    return [r, 1.25 - 2.9 * (Math.hypot(r, 0.045) - 0.045)];
  })],
};
/** The vase has a pointed stopper. It is drawn with a smooth hand, the others are exact as they are */
const outline = (kind: Exclude<Kind, 'shell'>): THREE.Vector2[] => {
  const points = OUTLINES[kind].map(([r, z]) => new THREE.Vector2(Math.max(0, r), z));
  return kind === 'vase' ? [points[0], ...new THREE.SplineCurve(points.slice(1)).getPoints(150)] : points;
};
const STEPS = 400;
/** The highest and the lowest point of a turned thing at each distance from its axis, so that the cloth knows where it is */
const envelopes = (kind: Exclude<Kind, 'shell'>) => {
  const line = outline(kind), wide = Math.max(...line.map((p) => p.x));
  const top = new Float64Array(STEPS + 2).fill(-1), low = new Float64Array(STEPS + 2).fill(9);
  for (let n = 1; n < line.length; n++) {
    const [a, b] = [line[n - 1], line[n]];
    const [from, to] = [Math.min(a.x, b.x), Math.max(a.x, b.x)].map((r) => (r / wide) * STEPS);
    for (let i = Math.ceil(from - 1e-9); i <= Math.floor(to + 1e-9); i++) {
      const t = Math.abs(b.x - a.x) < 1e-9 ? 1 : ((i / STEPS) * wide - a.x) / (b.x - a.x);
      const z = a.y + (b.y - a.y) * t;
      top[i] = Math.max(top[i], z, a.x === b.x ? a.y : -1);
      low[i] = Math.min(low[i], z);
    }
  }
  return { wide, top, low };
};
const TURNED = { vase: envelopes('vase'), ball: envelopes('ball'), cone: envelopes('cone') };

const FAN = 1.12;
/** How far the edge of the shell is from the hinge, w of the way round to one side */
const fanEdge = (w: number, way: number) => 1.04 * (1 - 0.13 * w ** 4) * Math.pow(1 - w ** 6, 0.4) * (1 + 0.012 * Math.cos(way * 17));
/** A scallop lying with its back up. Its ribs run out from the hinge at (0, −0.52). */
const shellTop = (x: number, y: number): number => {
  const far = Math.hypot(x, y + 0.52), way = Math.atan2(x, y + 0.52);
  const w = Math.abs(way) / FAN;
  if (w >= 1) return -1;
  const s = far / fanEdge(w, way);
  if (s >= 1) return -1;
  const bow = Math.pow(1 - (2 * Math.pow(s, 0.72) - 1) ** 2, 0.62);
  return 0.60 * bow * Math.sqrt(1 - w ** 3) * (1 + 0.075 * Math.cos(way * 17) * Math.min(1, s * 2.2));
};

/** How far a thing reaches from its middle */
export const reach = ({ kind, size }: Thing) => size * (kind === 'shell' ? 0.56 : TURNED[kind].wide);
function span(t: Thing, x: number, y: number): [number, number] {
  const [dx, dy] = [(x - t.x) / t.size, (y - t.y) / t.size];
  if (t.kind === 'shell') {
    const [c, s] = [Math.cos(t.turn), Math.sin(t.turn)];
    return [shellTop(dx * c + dy * s, dy * c - dx * s) * t.size, 0];
  }
  const { wide, top, low } = TURNED[t.kind];
  const at = (Math.hypot(dx, dy) / wide) * STEPS;
  if (at >= STEPS) return [-1, 0];
  const i = Math.floor(at), f = at - i;
  if (top[i] < 0 || top[i + 1] < 0) return [-1, 0];
  return [(top[i] + (top[i + 1] - top[i]) * f) * t.size, (low[i] + (low[i + 1] - low[i]) * f) * t.size];
}

/** A finger that pushes the cloth up from below */
export interface Finger { x: number; y: number; top: number }
const TIP = 0.075;
/** The underside where there is no thing: above its top, so that it stops no light, and nor do places half way to it */
const NOTHING = 2;
/** The land under the cloth: its height, and for the light also its underside and what it belongs to. The table is 0. */
export function layOut(g: Grid, things: Thing[], finger: Finger | null, land: Heights, look?: Float32Array): void {
  land.fill(0);
  if (look) for (let k = 0; k < land.length; k++) { look[4 * k] = 0; look[4 * k + 1] = NOTHING; look[4 * k + 2] = -1; }
  const over = (x: number, y: number, r: number, visit: (k: number, x: number, y: number) => void) => {
    for (let j = Math.max(1, Math.ceil((y - r - g.y0) / g.h)); j <= Math.min(g.ny - 2, (y + r - g.y0) / g.h); j++)
      for (let i = Math.max(1, Math.ceil((x - r - g.x0) / g.h)); i <= Math.min(g.nx - 2, (x + r - g.x0) / g.h); i++) visit(j * g.nx + i, g.x0 + i * g.h, g.y0 + j * g.h);
  };
  things.forEach((t, id) => over(t.x, t.y, reach(t) * (t.kind === 'shell' ? 1.9 : 1), (k, x, y) => {
    const [top, low] = span(t, x, y);
    if (top <= land[k]) return;
    land[k] = top;
    if (look) { look[4 * k] = top; look[4 * k + 1] = low; look[4 * k + 2] = id; }
  }));
  if (finger) over(finger.x, finger.y, 0.6, (k, x, y) => {
    const d = Math.hypot(x - finger.x, y - finger.y);
    const top = finger.top - 3.2 * (Math.hypot(d, TIP) - TIP);
    if (top > land[k]) { land[k] = top; if (look) look[4 * k + 2] = -2; }
  });
}

/** Drawn a hair smaller than it is, so that the cloth always lies outside */
export function bodyOf(kind: Kind): THREE.BufferGeometry {
  if (kind !== 'shell') return new THREE.LatheGeometry(outline(kind), 128);
  const [RAYS, RINGS] = [260, 90];
  const [place, index]: [number[], number[]] = [[], []];
  for (let i = 0; i <= RAYS; i++) for (let j = 0; j <= RINGS; j++) {
    const way = ((2 * i) / RAYS - 1) * FAN * 0.9999;
    const s = 0.9999 * (1 - (1 - j / RINGS) ** 1.5);
    const far = s * fanEdge(Math.abs(way) / FAN, way);
    const [x, y] = [far * Math.sin(way), far * Math.cos(way) - 0.52];
    place.push(x, Math.max(0, shellTop(x, y)), y);
    if (i && j) { const k = i * (RINGS + 1) + j; index.push(k, k - 1, k - RINGS - 2, k, k - RINGS - 2, k - RINGS - 1); }
  }
  const body = new THREE.BufferGeometry();
  body.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
  body.setIndex(index);
  body.computeVertexNormals();
  return body;
}

const TEAL: Thing['colour'] = [0.010, 0.210, 0.215], OCHRE: Thing['colour'] = [0.720, 0.330, 0.035], PLUM: Thing['colour'] = [0.300, 0.018, 0.120];
const PERSIMMON: Thing['colour'] = [0.900, 0.170, 0.020], PEARL: Thing['colour'] = [0.060, 0.120, 0.460];

export const WIDE: Thing[] = [
  { kind: 'vase', name: 'vase', x: 0.42, y: -0.38, size: 1.08, turn: 0, colour: PLUM },
  { kind: 'ball', name: 'large ball', x: 1.48, y: 0.06, size: 0.50, turn: 0, colour: TEAL },
  { kind: 'cone', name: 'cone', x: -0.82, y: -0.48, size: 0.94, turn: 0, colour: OCHRE },
  { kind: 'ball', name: 'orange ball', x: -1.42, y: 0.52, size: 0.34, turn: 0, colour: PERSIMMON },
  { kind: 'shell', name: 'shell', x: 0.10, y: 0.58, size: 0.72, turn: -0.45, colour: PEARL },
];
export const TALL: Thing[] = [
  { kind: 'vase', name: 'vase', x: 0.22, y: -0.62, size: 1.20, turn: 0, colour: PLUM },
  { kind: 'ball', name: 'large ball', x: 0.95, y: 0.22, size: 0.44, turn: 0, colour: TEAL },
  { kind: 'cone', name: 'cone', x: -0.82, y: -0.42, size: 1.00, turn: 0, colour: OCHRE },
  { kind: 'ball', name: 'orange ball', x: -0.84, y: 0.66, size: 0.32, turn: 0, colour: PERSIMMON },
  { kind: 'shell', name: 'shell', x: 0.16, y: 0.90, size: 0.70, turn: -0.35, colour: PEARL },
];
