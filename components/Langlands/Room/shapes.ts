import * as THREE from 'three';
import { BEFORE, END, lot, QUAY, shore } from './place';

/** What a surface is made of, for the shaders */
const WALL = 0;
const OPEN = 1;
const ROOF = 2;
const PLAIN = 3;
const TIP = 4;
const RAIL = 5;
const ARCADE = 6;

/** [how far up the wall (0 foot, 1 top), how far above that, half width, what follows]. Widths and heights in half widths of the tower. */
type Ring = [number, number, number, number];
const FOOT: Ring[] = [[0, 0, 1.24, PLAIN], [0, 0.14, 1.2, ARCADE], [0, 1.35, 1.2, PLAIN], [0, 1.37, 1.28, PLAIN], [0, 1.48, 1.28, PLAIN], [0, 1.6, 1, WALL]];
/** A thin ledge, after which the wall goes on a little narrower or not */
const ledge = (at: number, up: number, wide: number, then = wide, what = WALL): Ring[] => [[at, up, wide, PLAIN], [at, up + 0.05, wide + 0.09, PLAIN], [at, up + 0.15, wide + 0.09, PLAIN], [at, up + 0.17, then, what]];
/** A balcony on brackets, with a rail */
const balcony = (at: number, up: number, wide: number, then: number, what: number): Ring[] => [[at, up, wide, PLAIN], [at, up + 0.22, wide + 0.24, PLAIN], [at, up + 0.3, wide + 0.24, RAIL], [at, up + 0.66, wide + 0.22, PLAIN], [at, up + 0.66, then, what]];

interface Style { cap: number; sides: number; rings: Ring[]; pinnacles?: [number, number, number] }
const LOOKS: Style[] = [
  // A bell tower with two open storeys and a steep pyramid
  { cap: 8.6, sides: 4, rings: [...FOOT, ...ledge(0.36, 0, 1, 0.97), ...ledge(0.72, 0, 0.97, 0.94), ...balcony(1, 0, 0.94, 0.84, OPEN), ...ledge(1, 2.5, 0.84, 0.66, OPEN), ...ledge(1, 3.9, 0.66, 0.72, ROOF), [1, 7.9, 0.05, TIP], [1, 8.6, 0, TIP]] },
  // Round, with a gallery and a slender hat
  { cap: 7.2, sides: 14, rings: [...FOOT, ...ledge(0.5, 0, 1, 0.95), ...balcony(1, 0, 0.95, 0.8, OPEN), ...ledge(1, 2.3, 0.8, 0.98, ROOF), [1, 3.2, 0.62, ROOF], [1, 4.4, 0.34, ROOF], [1, 6.5, 0.04, TIP], [1, 7.2, 0, TIP]] },
  // Eight sides in three steps, a lantern and a dome
  { cap: 5.6, sides: 8, rings: [...FOOT, ...balcony(0.52, 0, 1, 0.84, WALL), ...ledge(0.82, 0, 0.84, 0.72), ...balcony(1, 0, 0.72, 0.58, OPEN), ...ledge(1, 2.2, 0.58, 0.64, ROOF), [1, 2.75, 0.6, ROOF], [1, 3.15, 0.46, ROOF], [1, 3.4, 0.26, ROOF], [1, 3.45, 0.14, OPEN], [1, 3.95, 0.14, ROOF], [1, 4.4, 0.04, TIP], [1, 5.6, 0, TIP]] },
  // Square with a balcony, four pinnacles and a small house on top
  { cap: 7, sides: 4, pinnacles: [0.98, 0.66, 2.1], rings: [...FOOT, ...ledge(0.3, 0, 1), ...ledge(0.64, 0, 1), ...balcony(1, 0, 1, 0.7, OPEN), ...ledge(1, 2.2, 0.7, 0.56, OPEN), ...ledge(1, 3.3, 0.56, 0.62, ROOF), [1, 6.2, 0.05, TIP], [1, 7, 0, TIP]] },
  // Tall and pointed
  { cap: 11, sides: 8, pinnacles: [0.66, 2.3, 2.6], rings: [...FOOT, ...ledge(0.34, 0, 1, 0.96), ...ledge(0.68, 0, 0.96, 0.92), ...ledge(1, 0, 0.92, 0.84, OPEN), ...balcony(1, 2.1, 0.84, 0.66, OPEN), ...ledge(1, 4.2, 0.66, 0.7, ROOF), [1, 10.2, 0.04, TIP], [1, 11, 0, TIP]] },
  // An onion on an open storey
  { cap: 7, sides: 12, rings: [...FOOT, ...ledge(0.42, 0, 1, 0.95), ...balcony(1, 0, 0.95, 0.72, OPEN), ...ledge(1, 2.3, 0.72, 0.56, ROOF), [1, 2.75, 0.72, ROOF], [1, 3.15, 0.78, ROOF], [1, 3.6, 0.66, ROOF], [1, 4.05, 0.38, ROOF], [1, 4.6, 0.15, ROOF], [1, 5.4, 0.04, TIP], [1, 7, 0, TIP]] },
  // A round shaft with three galleries, each narrower
  { cap: 8.4, sides: 12, rings: [...FOOT, ...balcony(0.44, 0, 0.92, 0.8, WALL), ...balcony(0.76, 0, 0.8, 0.68, WALL), ...balcony(1, 0, 0.68, 0.5, OPEN), ...ledge(1, 2.6, 0.5, 0.58, ROOF), [1, 4.1, 0.3, ROOF], [1, 7.5, 0.03, TIP], [1, 8.4, 0, TIP]] },
  // A town house grown tall: a steep slate roof with a lantern
  { cap: 6.4, sides: 4, rings: [...FOOT, ...ledge(0.5, 0, 1.04, 1.02), ...ledge(1, 0, 1.02, 0.98, ROOF), [1, 1.9, 0.52, PLAIN], [1, 1.95, 0.58, PLAIN], [1, 2.05, 0.34, OPEN], [1, 3.3, 0.34, PLAIN], [1, 3.35, 0.44, ROOF], [1, 5.6, 0.04, TIP], [1, 6.4, 0, TIP]] },
];

/** One tower of each style, as a mould: the shader stretches its wall until the whole has the height that was worked out */
export function towerMoulds(): { cap: number; geometry: THREE.BufferGeometry }[] {
  return LOOKS.map(({ cap, sides, rings, pinnacles }) => {
    const [at, rise, normal, face, storey]: number[][] = [[], [], [], [], []];
    const prism = (n: number, rows: Ring[], cx = 0, cz = 0) => {
      const round = n > 8;
      // Flat faces reach out as far as the corners of a square would lie within the width
      const reach = 1 / Math.cos(Math.PI / n);
      for (let k = 0; k < rows.length - 1; k++) {
        const [a, b] = [rows[k], rows[k + 1]];
        const slope = a[0] === b[0] ? Math.atan2(a[2] - b[2], b[1] - a[1]) : 0;
        for (let j = 0; j < n; j++) {
          const corner = (c: number) => ((j + c - 0.5) / n) * 2 * Math.PI + Math.PI / 2;
          const put = (c: number, r: Ring) => {
            const turn = corner(c);
            const look = corner(round ? c : 0.5);
            at.push(cx + Math.cos(turn) * r[2] * reach, cz + Math.sin(turn) * r[2] * reach);
            rise.push(r[0], r[1]);
            storey.push(a[1], a[0] === b[0] ? b[1] : a[1] + 1, r[2]);
            normal.push(Math.cos(look) * Math.cos(slope), Math.sin(slope), Math.sin(look) * Math.cos(slope));
            // Three narrow faces of a round tower share one window
            const wide = Math.tan(Math.PI / n) * r[2];
            if (round) { const third = Math.floor(j / 2); face.push(((j % 2) + c - 1) * 2 * wide, 2 * wide, a[3], third); }
            else face.push((c * 2 - 1) * wide, wide, a[3], j);
          };
          for (const [c, r] of [[0, a], [1, a], [1, b], [0, a], [1, b], [0, b]] as [number, Ring][]) put(c, r);
        }
      }
    };
    prism(sides, rings);
    if (pinnacles) {
      const [out, from, up] = pinnacles;
      for (const [cx, cz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        prism(4, [[1, from, 0.12, PLAIN], [1, from + up * 0.45, 0.11, PLAIN], [1, from + up * 0.45, 0.16, ROOF], [1, from + up, 0, ROOF]], cx * out, cz * out);
      }
    }
    const geometry = new THREE.BufferGeometry();
    // Three needs something called position
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((at.length / 2) * 3), 3));
    geometry.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 2));
    geometry.setAttribute('aRise', new THREE.Float32BufferAttribute(rise, 2));
    geometry.setAttribute('aStorey', new THREE.Float32BufferAttribute(storey, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    geometry.setAttribute('aFace', new THREE.Float32BufferAttribute(face, 4));
    return { cap, geometry };
  });
}

/** The lamps on the quay */
export const LAMP = { first: 6 - BEFORE, every: 6, inland: 0.3, high: QUAY + 1.35 };

/** A strip that follows the whole shore. Each row is a place across it: how far inland, and how high. */
export function alongShore(rows: [number, number][], from = 2 - BEFORE, to = END + 90): THREE.BufferGeometry {
  const at: number[] = [];
  const along: number[] = [];
  const index: number[] = [];
  const stops: number[] = [];
  for (let s = from; s < to; s += 1.5) stops.push(s);
  stops.forEach((s, i) => {
    const p = shore(s);
    rows.forEach(([inland, high], j) => {
      at.push(p.x + Math.sin(p.way) * inland, high, p.z - Math.cos(p.way) * inland);
      along.push(s, inland, high, p.way);
      if (i && j) {
        const n = rows.length;
        const [a, b, c, d] = [(i - 1) * n + j - 1, (i - 1) * n + j, i * n + j - 1, i * n + j];
        index.push(a, c, b, b, c, d);
      }
    });
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geometry.setAttribute('aAlong', new THREE.Float32BufferAttribute(along, 4));
  geometry.setIndex(index);
  return geometry;
}

/** The ground behind the quay: everything that is not bay or open sea */
export function ground(): THREE.BufferGeometry {
  const edge: THREE.Vector2[] = [];
  for (let s = -BEFORE; s < END + 90; s += 2) { const p = shore(s); edge.push(new THREE.Vector2(p.x + Math.sin(p.way) * 2, p.z - Math.cos(p.way) * 2)); }
  for (const [x, z] of [[-20, 1500], [2500, 1500], [2500, -1500], [-BEFORE, -1500]]) edge.push(new THREE.Vector2(x, z));
  const flat = new THREE.ShapeGeometry(new THREE.Shape(edge));
  const at = flat.attributes.position;
  const along: number[] = [];
  for (let i = 0; i < at.count; i++) { at.setXYZ(i, at.getX(i), QUAY - 0.05, at.getY(i)); along.push(0, 20, QUAY, 0); }
  flat.setAttribute('aAlong', new THREE.Float32BufferAttribute(along, 4));
  return flat;
}

/** A covered bridge, one wide and arched below: x from −½ to ½ */
export function bridgeMould(): THREE.BufferGeometry {
  const at: number[] = [];
  const normal: number[] = [];
  const quad = (p: number[][], n: number[]) => { for (const k of [0, 1, 2, 0, 2, 3]) { at.push(...p[k]); normal.push(...n); } };
  const N = 12;
  const under = (x: number) => -0.95 + 0.8 * Math.sqrt(Math.max(0, 1 - 4 * x * x * 0.98));
  for (let i = 0; i < N; i++) {
    const [a, b] = [i / N - 0.5, (i + 1) / N - 0.5];
    for (const z of [1, -1]) {
      quad([[a, under(a), z], [b, under(b), z], [b, 0.8, z], [a, 0.8, z]], [0, 0, z]);
      quad([[a, 0.8, z * 1.15], [b, 0.8, z * 1.15], [b, 1.15, 0], [a, 1.15, 0]], [0, 0.8, 0.6 * z]);
    }
    quad([[a, under(a), -1], [b, under(b), -1], [b, under(b), 1], [a, under(a), 1]], [0, -1, 0]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  return geometry;
}

/** Steps that lead from the quay into the water, all before the first tower so that they hide no number, and the posts of the lamps */
export function quayside(): THREE.BufferGeometry {
  const places = [-5.2, -29, -61];
  const at: number[] = [];
  const along: number[] = [];
  const index: number[] = [];
  for (const s of places) {
    const p = shore(s);
    const [ex, ez, ox, oz] = [Math.cos(p.way), Math.sin(p.way), -Math.sin(p.way), Math.cos(p.way)];
    const steps = 6;
    for (let k = 0; k < steps; k++) {
      const [high, out] = [QUAY - ((k + 1) * QUAY) / steps + 0.03, (k + 1) * 0.3];
      const box = [[-0.62, 0], [0.62, 0], [0.62, out], [-0.62, out]].map(([e, o]) => [p.x + ex * e + ox * o, p.z + ez * e + oz * o]);
      const n = at.length / 3;
      for (const y of [high, -0.05]) box.forEach(([x, z], c) => { at.push(x, y, z); along.push(s + (c === 1 || c === 2 ? 1 : -1), -out, y, p.way); });
      index.push(n, n + 2, n + 1, n, n + 3, n + 2, n + 3, n + 6, n + 2, n + 3, n + 7, n + 6, n, n + 4, n + 7, n, n + 7, n + 3, n + 1, n + 2, n + 6, n + 1, n + 6, n + 5);
    }
  }
  for (let s = LAMP.first; s < END + 30; s += LAMP.every) {
    const p = shore(s);
    const [x, z] = [p.x + Math.sin(p.way) * LAMP.inland, p.z - Math.cos(p.way) * LAMP.inland];
    // Two thin crossed boards, which at this size pass for a post
    for (const turn of [0, Math.PI / 2]) {
      const n = at.length / 3;
      const [a, b] = [Math.cos(p.way + turn) * 0.035, Math.sin(p.way + turn) * 0.035];
      for (const y of [QUAY, LAMP.high]) for (const side of [-1, 1]) { at.push(x + side * a, y, z + side * b); along.push(s + 2.2, LAMP.inland, y, p.way); }
      index.push(n, n + 1, n + 3, n, n + 3, n + 2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geometry.setAttribute('aAlong', new THREE.Float32BufferAttribute(along, 4));
  geometry.setIndex(index);
  return geometry;
}

/** Cloudy grey, the same on every visit and without a seam */
export function noiseSquare(): THREE.DataTexture {
  const N = 256;
  const grey = new Float32Array(N * N);
  for (const [cells, weight] of [[8, 0.5], [16, 0.25], [32, 0.13], [64, 0.07], [128, 0.05]]) {
    const wide = N / cells;
    const at = (i: number, j: number) => lot((i % cells) * 131 + (j % cells), cells);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const [i, j] = [Math.floor(x / wide), Math.floor(y / wide)];
        const soft = (t: number) => t * t * (3 - 2 * t);
        const [u, v] = [soft(x / wide - i), soft(y / wide - j)];
        const row = (jj: number) => at(i, jj) * (1 - u) + at(i + 1, jj) * u;
        grey[y * N + x] += weight * (row(j) * (1 - v) + row(j + 1) * v);
      }
    }
  }
  const texture = new THREE.DataTexture(Uint8Array.from(grey, (g) => g * 255), N, N, THREE.RedFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

/** All the primes, written once: 48 to a row */
export const SHEET = { across: 48, down: 48 };
export function primeSheet(primes: readonly number[], small: boolean): THREE.CanvasTexture {
  const [w, h] = small ? [42, 21] : [72, 36];
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [SHEET.across * w, SHEET.down * h];
  const ink = canvas.getContext('2d')!;
  ink.fillStyle = '#000';
  ink.fillRect(0, 0, canvas.width, canvas.height);
  ink.fillStyle = '#fff';
  ink.textAlign = 'center';
  ink.textBaseline = 'middle';
  ink.font = `600 ${h * 0.84}px Georgia, serif`;
  ink.fontVariantCaps = 'normal';
  primes.forEach((p, i) => ink.fillText(String(p), ((i % SHEET.across) + 0.5) * w, (Math.floor(i / SHEET.across) + 0.5) * h, w * 0.96));
  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}
