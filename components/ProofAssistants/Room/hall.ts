/** The building: a round hall of walnut, brass and iron, made of shapes turned about its axis. Lengths are in the picture's own unit. */
import * as THREE from 'three';
import { BAYS, GALLERIES, PILLAR, RADIUS, SHELVES } from '@/lib/proof-assistants/shelves';

/** From one gallery to the next, and where the first shelf and each next one are above a gallery's floor */
export const STOREY = 3.3;
const FIRST = 0.16;
const STEP = 0.93;
/** The inner edge of a gallery's floor, and the back of the shelves */
export const EDGE = 11.12;
const BACK = 12.72;
export const TOP = GALLERIES * STOREY;
export const EYE = { r: 5.6, y: TOP + 3 };
const RAIL = 0.56;
/** The stairs climb this far round the hall for each gallery, and there are two of them, opposite one another */
const FLIGHT = Math.PI / 12 * 1.72;
const TURN = Math.PI / 6;
export const STAIR_START = 3.98;

export const shelfHeight = (ring: number) => Math.floor(ring / SHELVES) * STOREY + FIRST + (ring % SHELVES) * STEP;

const KIND = { wood: 0, upright: 1, brass: 2, iron: 3, dome: 4, back: 5 } as const;

type Point = readonly [r: number, y: number];

/** Collects faces into one mesh. Each corner has a place, a normal, what it is made of, and a place in its own pattern. */
class Pile {
  private p: number[] = [];
  private n: number[] = [];
  private k: number[] = [];
  private index: number[] = [];

  /** Turn a profile about the axis. Each piece of the profile keeps its own flat normal, so edges stay sharp. */
  turned(profile: readonly Point[], kind: number, around = 192, round = false) {
    const normals = profile.slice(1).map(([r, y], i) => {
      const [dr, dy] = [r - profile[i][0], y - profile[i][1]];
      const l = Math.hypot(dr, dy) || 1;
      return [dy / l, -dr / l];
    });
    const middle = (i: number, j: number) => {
      const [a, b] = [normals[i], normals[Math.min(normals.length - 1, Math.max(0, j))]];
      const l = Math.hypot(a[0] + b[0], a[1] + b[1]) || 1;
      return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
    };
    for (let i = 0; i + 1 < profile.length; i++) {
      const ends = round ? [middle(i, i - 1), middle(i, i + 1)] : [normals[i], normals[i]];
      const base = this.k.length;
      for (let s = 0; s <= around; s++) {
        const a = (s / around) * 2 * Math.PI;
        [profile[i], profile[i + 1]].forEach(([r, y], e) => {
          this.p.push(r * Math.cos(a), y, r * Math.sin(a));
          this.n.push(ends[e][0] * Math.cos(a), ends[e][1], ends[e][0] * Math.sin(a));
          this.k.push(kind);
        });
        if (s < around) { const q = base + 2 * s; this.index.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
      }
    }
  }

  /** A block between two radii, two heights and across an angle */
  block(angle: number, half: number, r0: number, r1: number, y0: number, y1: number, kind: number) {
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const at = (r: number, x: number, y: number) => [c * r - s * x, y, s * r + c * x];
    const face = (corners: number[][], normal: number[]) => {
      const base = this.k.length;
      corners.forEach((q) => { this.p.push(...q); this.n.push(...normal); this.k.push(kind); });
      this.index.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    face([at(r0, -half, y0), at(r0, half, y0), at(r0, half, y1), at(r0, -half, y1)], [-c, 0, -s]);
    face([at(r0, half, y0), at(r1, half, y0), at(r1, half, y1), at(r0, half, y1)], [-s, 0, c]);
    face([at(r0, -half, y0), at(r1, -half, y0), at(r1, -half, y1), at(r0, -half, y1)], [s, 0, -c]);
    face([at(r0, -half, y1), at(r0, half, y1), at(r1, half, y1), at(r1, -half, y1)], [0, 1, 0]);
    face([at(r0, -half, y0), at(r0, half, y0), at(r1, half, y0), at(r1, -half, y0)], [0, -1, 0]);
  }

  /** A thin round bar along a path */
  bar(path: THREE.Vector3[], thin: number, kind: number, sides = 6) {
    const base = this.k.length;
    const up = new THREE.Vector3(0, 1, 0);
    path.forEach((q, i) => {
      const along = path[Math.min(path.length - 1, i + 1)].clone().sub(path[Math.max(0, i - 1)]).normalize();
      const side = along.clone().cross(up).normalize();
      const high = side.clone().cross(along);
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * 2 * Math.PI;
        const n = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(high, Math.sin(a));
        this.p.push(q.x + n.x * thin, q.y + n.y * thin, q.z + n.z * thin);
        this.n.push(n.x, n.y, n.z);
        this.k.push(kind);
        if (i) {
          const [b, t] = [base + (i - 1) * sides, (s + 1) % sides];
          this.index.push(b + s, b + t, b + sides + s, b + t, b + sides + t, b + sides + s);
        }
      }
    });
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aKind', new THREE.Float32BufferAttribute(this.k, 1));
    g.setIndex(this.index);
    return g;
  }
}

/** A quarter of a circle, for mouldings */
const quarter = (r: number, y: number, size: number, from: number, steps = 5): Point[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + (i / steps) * (Math.PI / 2);
    return [r + size * Math.cos(a), y + size * Math.sin(a)] as const;
  });
const ring = (r: number, y: number, thin: number, sides = 8): Point[] =>
  Array.from({ length: sides + 1 }, (_, i) => [r + thin * Math.cos((-2 * Math.PI * i) / sides), y + thin * Math.sin((-2 * Math.PI * i) / sides)] as const);

/** Everything solid that does not move */
export function buildHall(small: boolean): THREE.BufferGeometry {
  const pile = new Pile();
  const around = small ? 120 : 216;
  for (let g = 0; g < GALLERIES; g++) {
    const f = g * STOREY;
    if (g) {
      // The gallery's floor, with a moulded edge and a thread of brass
      pile.turned([[BACK, f - 0.2], [EDGE + 0.36, f - 0.2]], KIND.wood, around);
      pile.turned([[EDGE + 0.36, f - 0.2], [EDGE + 0.36, f - 0.235], [EDGE + 0.26, f - 0.235], ...quarter(EDGE + 0.26, f - 0.095, 0.14, Math.PI).reverse(), [EDGE + 0.05, f - 0.095], [EDGE + 0.05, f - 0.075]], KIND.wood, around);
      pile.turned([[EDGE + 0.05, f - 0.075], [EDGE, f - 0.075], [EDGE, f - 0.045], [EDGE + 0.05, f - 0.045]], KIND.brass, around);
      pile.turned([[EDGE + 0.05, f - 0.045], [EDGE + 0.03, f], [RADIUS, f]], KIND.wood, around);
      pile.turned(ring(EDGE + 0.05, f + RAIL, 0.034), KIND.brass, around, true);
      pile.turned(ring(EDGE + 0.05, f + 0.05, 0.016, 6), KIND.brass, around, true);
    }
    pile.turned([[RADIUS - 0.09, f], [RADIUS - 0.09, f + 0.08], [RADIUS - 0.05, f + 0.1]], KIND.wood, around);
    for (let s = 0; s < SHELVES; s++) {
      const y = f + FIRST + s * STEP;
      pile.turned([[BACK, y - 0.06], [RADIUS - 0.03, y - 0.06], [RADIUS - 0.05, y - 0.045], [RADIUS - 0.05, y - 0.012], [RADIUS - 0.035, y], [BACK, y]], KIND.wood, around);
    }
    const top = f + FIRST + SHELVES * STEP - 0.06;
    pile.turned([[BACK, top], [RADIUS - 0.06, top], [RADIUS - 0.06, top + 0.05]], KIND.wood, around);
    pile.turned([[RADIUS - 0.06, top + 0.05], [RADIUS - 0.075, top + 0.05], [RADIUS - 0.075, top + 0.066], [RADIUS - 0.06, top + 0.066]], KIND.brass, around);
    pile.turned([[RADIUS - 0.06, top + 0.066], [RADIUS - 0.06, top + 0.12], ...quarter(RADIUS - 0.22, top + 0.12, 0.13, 0).slice(1), [RADIUS - 0.22, f + STOREY - 0.2]], KIND.wood, around);
    pile.turned([[BACK, f], [BACK, top]], KIND.back, around);
    for (let b = 0; b < BAYS; b++) {
      const a = (b / BAYS) * 2 * Math.PI;
      pile.block(a, PILLAR - 0.02, RADIUS - 0.12, BACK, f, top, KIND.upright);
      pile.block(a, PILLAR + 0.03, RADIUS - 0.17, BACK, f, f + 0.13, KIND.upright);
      // A small capital: three steps of wood on a thread of brass
      pile.block(a, PILLAR + 0.005, RADIUS - 0.14, BACK, top - 0.2, top - 0.175, KIND.brass);
      pile.block(a, PILLAR, RADIUS - 0.135, BACK, top - 0.13, top - 0.09, KIND.upright);
      pile.block(a, PILLAR + 0.025, RADIUS - 0.165, BACK, top - 0.09, top - 0.04, KIND.upright);
      pile.block(a, PILLAR + 0.05, RADIUS - 0.195, BACK, top - 0.04, top + 0.015, KIND.upright);
      // A bracket under the floor, in three steps
      if (g) [0.3, 0.16, 0].forEach((back, k) => pile.block(a, 0.055 + 0.012 * k, EDGE + 0.4 + back, RADIUS - 0.1, f - 0.38 + 0.06 * k, f - 0.32 + 0.06 * k, KIND.upright));
      // Every bay's end has a post in the rail
      if (g) pile.block(a, 0.022, EDGE + 0.03, EDGE + 0.074, f, f + RAIL + 0.07, KIND.brass);
    }
  }
  // Above the last gallery the wall curves in towards the round window
  pile.turned([[RADIUS - 0.22, TOP - 0.2], [EDGE + 0.5, TOP - 0.12], [EDGE + 0.5, TOP]], KIND.wood, around);
  pile.turned([[EDGE + 0.5, TOP], [EDGE + 0.42, TOP], [EDGE + 0.42, TOP + 0.05], [EDGE + 0.5, TOP + 0.05]], KIND.brass, around);
  const rise = EYE.y - TOP - 0.05;
  pile.turned(Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * (Math.PI / 2);
    return [EYE.r + (EDGE + 0.5 - EYE.r) * Math.cos(a), TOP + 0.05 + rise * Math.sin(a)] as const;
  }), KIND.dome, around, true);
  pile.turned(ring(EYE.r, EYE.y - 0.03, 0.13), KIND.brass, around, true);

  // The stairs
  for (let twin = 0; twin < 2; twin++)
    for (let g = 0; g + 1 < GALLERIES; g++) {
      const from = STAIR_START + twin * Math.PI + g * TURN;
      const treads = 30;
      for (let t = 0; t < treads; t++)
        pile.block(from + ((t + 0.5) / treads) * FLIGHT, 0.105, EDGE - 0.78, EDGE - 0.06, g * STOREY + ((t + 1) / treads) * STOREY - 0.028, g * STOREY + ((t + 1) / treads) * STOREY, KIND.iron);
      for (const r of [EDGE - 0.8, EDGE - 0.04]) {
        const path = (lift: number) => Array.from({ length: 33 }, (_, i) => {
          const a = from + (i / 32) * FLIGHT;
          return new THREE.Vector3(r * Math.cos(a), g * STOREY + (i / 32) * STOREY + lift, r * Math.sin(a));
        });
        pile.bar(path(-0.05), 0.035, KIND.iron);
        if (r < EDGE - 0.5) {
          pile.bar(path(0.6), 0.024, KIND.brass);
          for (let i = 0; i <= 15; i++) {
            const a = from + (i / 15) * FLIGHT;
            const y = g * STOREY + (i / 15) * STOREY;
            pile.block(a, 0.009, r - 0.009, r + 0.009, y - 0.05, y + 0.6, KIND.iron);
          }
        }
      }
    }
  return pile.geometry();
}

/** The ironwork between the rails of every gallery: one strip each, on which the pattern is drawn. Its uv are lengths. */
export function buildIronwork(small: boolean): THREE.BufferGeometry {
  const around = small ? 120 : 216;
  const [p, uv, index]: [number[], number[], number[]] = [[], [], []];
  for (let g = 1; g < GALLERIES; g++) {
    const base = p.length / 3;
    for (let s = 0; s <= around; s++) {
      const a = (s / around) * 2 * Math.PI;
      for (const y of [0.05, RAIL]) {
        p.push((EDGE + 0.05) * Math.cos(a), g * STOREY + y, (EDGE + 0.05) * Math.sin(a));
        uv.push(s / around * BAYS, (y - 0.05) / (RAIL - 0.05));
      }
      if (s < around) { const q = base + 2 * s; index.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  return geometry;
}

/** Lamps stand on every other pillar, and change over from one gallery to the next */
export const LAMP = { r: RADIUS - 0.42, y: 2.5, each: 2 };
export function lampPlaces(): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  for (let g = 0; g < GALLERIES; g++)
    for (let b = (g + 1) % LAMP.each; b < BAYS; b += LAMP.each) {
      const a = (b / BAYS) * 2 * Math.PI;
      out.push(new THREE.Vector3(LAMP.r * Math.cos(a), g * STOREY + LAMP.y, LAMP.r * Math.sin(a)));
    }
  return out;
}

/** One book, a unit wide, high and deep, with a rounded spine at z = 0 facing out of the shelf. The back is left out, since nobody sees it. */
export function bookShape(small: boolean): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  const across = small ? 4 : 8;
  const [p, n, face, index]: [number[], number[], number[], number[]] = [[], [], [], []];
  const quad = (corners: number[][], normal: number[], f: number) => {
    const base = p.length / 3;
    corners.forEach((c) => { p.push(...c); n.push(...normal); face.push(f); });
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const bulge = (u: number) => 1 - 4 * u * u;
  for (let i = 0; i < across; i++) {
    const [a, b] = [i / across - 0.5, (i + 1) / across - 0.5];
    quad([[a, 0, bulge(a)], [b, 0, bulge(b)], [b, 1, bulge(b)], [a, 1, bulge(a)]], [0, 0, 1], 0);
    quad([[a, 1, bulge(a)], [b, 1, bulge(b)], [b, 1, -1], [a, 1, -1]], [0, 1, 0], 1);
  }
  quad([[0.5, 0, 0], [0.5, 0, -1], [0.5, 1, -1], [0.5, 1, 0]], [1, 0, 0], 2);
  quad([[-0.5, 0, -1], [-0.5, 0, 0], [-0.5, 1, 0], [-0.5, 1, -1]], [-1, 0, 0], 2);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  g.setAttribute('aFace', new THREE.Float32BufferAttribute(face, 1));
  g.setIndex(index);
  return g;
}
