import * as THREE from 'three';

/**
 * The plan of the terrace, in metres. Places are given by an angle, 0 at the back and growing to the right, and a
 * distance from the middle of the basin. Everything is stretched sideways, so that the basin is an oval.
 */
export const STRETCH = 1.35;
export const PLAN = { water: 6, rim: 6.46, brim: 1.4, mouth: 1.78, springs: 4.45, terrace: 10.1, spill: 2.5, half: 0.5 };
export const GAUGE = { x: 3.3, z: -1.2, zero: 1.75, each: 0.020 };

type Ring = [far: number, high: number];

const at = (angle: number, far: number): [x: number, z: number] => [STRETCH * far * Math.sin(angle), -far * Math.cos(angle)];

const clampTo = (x: number, most: number) => Math.min(most, Math.max(0, x));
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** A fixed chance number for each n */
export const chance = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const apart = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

/**
 * Where each spring stands. The first two are side by side at the back. The others follow on both wings of the curve, coming
 * forward, and from the thirteenth on they fill a second curve behind.
 */
export const SPRINGS: [x: number, z: number][] = Array.from({ length: 24 }, (_, i) => {
  const wing = i % 2 ? 1 : -1;
  const pair = Math.floor((i % 12) / 2);
  const outer = i >= 12;
  const angle = wing * (0.2 + 0.335 * (pair + (outer ? 0.5 : 0))) - 0.03;
  return at(angle, PLAN.springs + (outer ? 0.92 : 0) + 0.10 * Math.sin(i * 2.3));
});

const wave = (x: number, z: number) => Math.sin(x * 0.19 + 1.3 * Math.sin(z * 0.13)) * Math.cos(z * 0.17 + x * 0.05);
/** A level terrace on a hillside, with the hill on the left and the valley all round on the other sides */
function slope(x: number, z: number): number {
  const far = Math.hypot(x / STRETCH, z);
  const angle = Math.atan2(x / STRETCH, -z);
  const off = far - PLAN.terrace - 0.35;
  const front = ease(PLAN.half + 0.12, PLAN.half + 0.03, apart(angle, PLAN.spill));
  const under = mix(-0.03, -Math.max(0, far - PLAN.rim) * 0.62 - 0.35, front);
  if (off < 0 && front < 1e-4) return under;
  const d = Math.max(0, off);
  const hill = ease(0.05, 0.75, Math.cos(angle + 1.3));
  const up = 15 * (1 - Math.exp(-d * 0.021));
  const down = -44 * (1 - Math.exp(-d * 0.021)) - 0.3 * ease(0, 1, d);
  return under * (off < 0 ? 1 : 1 - ease(0, 10, d)) + mix(down, up, hill) + wave(x, z) * Math.min(1.4, d * 0.07);
}

/**
 * The stream that takes the overflow from the foot of the stair, round the terrace and down to the river by the town:
 * points along its middle, half its width, and how far the water has come to get there. It only ever goes downhill.
 */
type Bend = { x: number; y: number; z: number; half: number; run: number };
const STREAM: Bend[] = (() => {
  const [x0, z0] = at(PLAN.spill - PLAN.half - 0.02, 10.55);
  const way = new THREE.CatmullRomCurve3([[x0, z0], [14.9, 1.9], [16.3, -2.5], [18.6, -8], [24.5, -15], [27, -25], [39, -40], [46, -62], [62, -92], [66, -128], [104, -150], [128, -178], [96, -200], [92, -226], [122, -256]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const out: Bend[] = [];
  let [y, run] = [-1.30, 0];
  for (let i = 0; i <= 260; i++) {
    const { x, z } = way.getPoint((i / 260) ** 1.5);
    const before = out[i - 1];
    if (before) run += Math.hypot(x - before.x, z - before.z);
    if (i > 3) y = Math.min(y - 0.004, slope(x, z) - 0.10);
    out.push({ x, y, z, half: 0.52 + run * 0.014, run });
  }
  return out;
})();
/** The height of the ground, with the bed of the stream cut into it */
function ground(x: number, z: number): number {
  let high = slope(x, z);
  if (x < 11 || x > 130) return high;
  for (const b of STREAM) {
    const d = Math.hypot(x - b.x, z - b.z);
    if (d < b.half * 6) high = Math.min(high, b.y - 0.25 + Math.max(0, d - b.half * 0.9) * 0.8);
  }
  return high;
}
/** The stream as a ribbon. `aFace` holds −1 to 1 across it, metres along it, and half its width. */
export function stream(): THREE.BufferGeometry {
  const place: number[] = [], normal: number[] = [], face: number[] = [], index: number[] = [];
  STREAM.forEach((b, i) => {
    const [p, q] = [STREAM[Math.max(0, i - 1)], STREAM[Math.min(STREAM.length - 1, i + 1)]];
    const long = Math.hypot(q.x - p.x, q.z - p.z);
    const [sx, sz] = [-(q.z - p.z) / long, (q.x - p.x) / long];
    const n = new THREE.Vector3(q.x - p.x, 0, q.z - p.z).multiplyScalar((p.y - q.y) / long ** 2).setY(1).normalize();
    for (const s of [-1, 1]) {
      place.push(b.x + s * sx * b.half * 1.25, b.y + 0.02 + b.run * 0.002, b.z + s * sz * b.half * 1.25);
      normal.push(n.x, n.y, n.z);
      face.push(s * 1.25, b.run, b.half);
    }
    if (i) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
  });
  return built(place, normal, face, index);
}

/** Surfaces made by carrying an outline round the oval. `aFace` holds metres along it and up it, and what it is made of. */
export function carried(outline: Ring[], from: number, to: number, pieces: number, stuff: number, round = false): THREE.BufferGeometry {
  const place: number[] = [], normal: number[] = [], face: number[] = [], index: number[] = [];
  let run = 0;
  // Which way each piece faces, and for a round surface each point
  const facing = outline.slice(1).map(([b, k], j) => Math.atan2(b - outline[j][0], outline[j][1] - k));
  const turnAt = (j: number, end: number) => {
    const other = facing[clampTo(j + (end ? 1 : -1), facing.length - 1)];
    return round ? (facing[j] + other) / 2 : facing[j];
  };
  for (let j = 1; j < outline.length; j++) {
    const [[a, h], [b, k]] = [outline[j - 1], outline[j]];
    const long = Math.hypot(b - a, k - h);
    const base = place.length / 3;
    for (let i = 0; i <= pieces; i++) {
      const t = mix(from, to, i / pieces);
      for (const [far, high, v, end] of [[a, h, run, 0], [b, k, run + long, 1]]) {
        const [x, z] = at(t, far);
        const [out, up] = [Math.cos(turnAt(j - 1, end)), Math.sin(turnAt(j - 1, end))];
        const n = new THREE.Vector3(Math.sin(t) * out, up, -Math.cos(t) * out * STRETCH).normalize();
        place.push(x, high, z);
        normal.push(n.x, n.y, n.z);
        face.push(t * PLAN.rim * 1.18, v, stuff);
      }
      if (i) index.push(base + 2 * i - 2, base + 2 * i - 1, base + 2 * i, base + 2 * i, base + 2 * i - 1, base + 2 * i + 1);
    }
    run += long;
  }
  return built(place, normal, face, index);
}

function built(place: number[], normal: number[], face: number[], index: number[]) {
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
  shape.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  shape.setAttribute('aFace', new THREE.Float32BufferAttribute(face, 3));
  shape.setIndex(index);
  return shape;
}

/** What a face is made of */
export const STUFF = { carved: 0, courses: 1, paving: 2, steps: 3, gold: 4, cost: 5, iron: 6 } as const;

/** A turned body, like a baluster or a bowl. Lobes, if any, run up it. */
export function turned(outline: Ring[], sides: number, stuff: number, lobes = 0, deep = 0): THREE.BufferGeometry {
  const place: number[] = [], normal: number[] = [], face: number[] = [], index: number[] = [];
  const wide = sides + 1;
  let run = 0;
  outline.forEach(([r, y], j) => {
    if (j) run += Math.hypot(r - outline[j - 1][0], y - outline[j - 1][1]);
    const [a, b] = [outline[Math.max(0, j - 1)], outline[Math.min(outline.length - 1, j + 1)]];
    for (let i = 0; i <= sides; i++) {
      const t = (i / sides) * Math.PI * 2;
      const bulge = 1 + deep * Math.abs(Math.cos((lobes * t) / 2)) * (lobes ? 1 : 0);
      place.push(r * bulge * Math.cos(t), y, r * bulge * Math.sin(t));
      const slope = lobes ? -deep * 0.5 * lobes * Math.sin(lobes * t) * 0.5 : 0;
      const n = new THREE.Vector3((b[1] - a[1]) * Math.cos(t) + slope * Math.sin(t) * 0.5, a[0] - b[0], (b[1] - a[1]) * Math.sin(t) - slope * Math.cos(t) * 0.5).normalize();
      normal.push(n.x, n.y, n.z);
      face.push((i / sides) * 6.28 * Math.max(r, 0.05), run, stuff);
      if (i && j) index.push((j - 1) * wide + i - 1, j * wide + i - 1, (j - 1) * wide + i, (j - 1) * wide + i, j * wide + i - 1, j * wide + i);
    }
  });
  return built(place, normal, face, index);
}

/** A box given by its middle, its size, and its turn about the upright axis */
function box([x, y, z]: number[], [w, h, d]: number[], turn: number, stuff: number): THREE.BufferGeometry {
  const shape = new THREE.BoxGeometry(w, h, d).rotateY(turn).translate(x, y, z);
  const count = shape.getAttribute('position').count;
  shape.setAttribute('aFace', new THREE.Float32BufferAttribute(Array.from({ length: count }, (_, i) => [shape.getAttribute('uv').getX(i) * w, shape.getAttribute('uv').getY(i) * h, stuff]).flat(), 3));
  shape.deleteAttribute('uv');
  return shape;
}

function joined(shapes: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const place: number[] = [], normal: number[] = [], face: number[] = [], index: number[] = [];
  for (const s of shapes) {
    const base = place.length / 3;
    for (const [to, name] of [[place, 'position'], [normal, 'normal'], [face, 'aFace']] as const) for (const v of s.getAttribute(name).array) to.push(v);
    for (const v of s.getIndex()!.array) index.push(v + base);
    s.dispose();
  }
  return built(place, normal, face, index);
}

/** The outline of the stair of water, from inside the brim to its foot */
const STAIR: Ring[] = [[5.9, 1.3], [5.98, 1.4], [6.52, 1.4], [6.6, 1.34], [6.56, 1.24], [6.56, 0.92], [7.36, 0.88], [7.44, 0.82], [7.40, 0.74], [7.40, 0.42], [8.2, 0.38], [8.28, 0.32], [8.24, 0.24], [8.24, -0.08], [9.04, -0.12], [9.12, -0.18], [9.08, -0.26], [9.08, -0.58], [9.9, -0.62], [9.98, -0.68], [9.94, -0.76], [9.94, -1.6]];

/** Water on that stair: level on each step, then over the edge in an arc */
const run: Ring[] = [[5.9, 1.36], [5.98, 1.41], [6.2, 1.41]];
for (let step = 0; step < 5; step++) {
  const [edge, top] = [6.59 + 0.84 * step, step ? 1.39 - 0.5 * step : 1.40];
  if (step) run.push([edge - 0.66, top + 0.033], [edge - 0.3, top + 0.014]);
  for (let i = 0; i <= 9; i++) run.push([edge + 0.15 * (i / 9), top - 0.50 * (i / 9) ** 2]);
}
// and along the gutter at the foot
run.push([10.12, -1.24], [10.2, -1.30], [10.4, -1.31], [11.06, -1.31]);
export const RUNNING = run;

const RAIL = { from: -1.95, to: PLAN.spill - PLAN.half - 0.13, piers: 13 };
/** Everything of stone that stands in one place */
export function masonry(): THREE.BufferGeometry {
  const { rim, brim, spill, half, terrace } = PLAN;
  const [a, b] = [spill + half, spill - half + Math.PI * 2];
  const wall: Ring[] = [[5.9, 0], [5.9, brim - 0.02], [5.86, brim + 0.02], [5.86, brim + 0.12], [5.92, brim + 0.17], [rim + 0.08, brim + 0.17], [rim + 0.14, brim + 0.12], [rim + 0.14, brim + 0.04], [rim + 0.05, brim - 0.03], [rim, brim - 0.10], [rim, 0.34], [rim + 0.10, 0.27], [rim + 0.14, 0.18], [rim + 0.14, 0.0]];
  const shapes = [
    carried(wall, a, b, 200, STUFF.courses),
    carried([[rim, 0.0], [terrace + 0.5, 0.0]], spill + half + 0.06, spill - half - 0.06 + Math.PI * 2, 200, STUFF.paving),
    carried(STAIR, spill - half - 0.02, spill + half + 0.02, 110, STUFF.steps),
    carried([[9.94, -1.55], [11.06, -1.55], [11.06, -1.18], [11.10, -1.12], [11.44, -1.12], [11.48, -1.18], [11.48, -6]], spill - half - 0.02, spill + half + 0.05, 110, STUFF.courses),
    // The kerb the balustrade stands on, and its rail
    carried([[terrace - 0.24, 0], [terrace - 0.24, 0.16], [terrace + 0.24, 0.16], [terrace + 0.24, -1.6]], RAIL.from, RAIL.to, 120, STUFF.courses),
    carried([[terrace - 0.13, 0.94], [terrace - 0.17, 0.97], [terrace - 0.17, 1.05], [terrace - 0.12, 1.10], [terrace + 0.12, 1.10], [terrace + 0.17, 1.05], [terrace + 0.17, 0.97], [terrace + 0.13, 0.94], [terrace - 0.13, 0.94]], RAIL.from, RAIL.to, 120, STUFF.carved),
  ];
  // Cheek walls on both sides of the stair, stepping down with it
  for (const side of [-1, 1]) {
    const angle = spill + side * (half + 0.045);
    const [x0, z0] = at(angle, 1);
    const turn = Math.atan2(-z0, x0);
    const spread = Math.hypot(x0, z0);
    [[6.55, 7.4, 1.16], [7.4, 8.25, 0.71], [8.25, 9.1, 0.26], [9.1, side < 0 ? 10.05 : 11.5, -0.18]].forEach(([p, q, top]) => {
      const middle = (p + q) / 2;
      shapes.push(box([x0 * middle, top - 1, z0 * middle], [(q - p) * spread + 0.02, 2, 0.46], turn, STUFF.courses));
      shapes.push(box([x0 * middle, top + 0.05, z0 * middle], [(q - p) * spread + 0.10, 0.11, 0.60], turn, STUFF.carved));
    });
  }
  for (const [x, z, turn] of piers()) {
    shapes.push(box([x, 0.58, z], [0.56, 1.16, 0.56], turn, STUFF.carved), box([x, 1.17, z], [0.70, 0.09, 0.70], turn, STUFF.carved));
  }
  return joined(shapes);
}

export const piers = () => Array.from({ length: RAIL.piers }, (_, i): [number, number, number] => {
  const t = mix(RAIL.from, RAIL.to, i / (RAIL.piers - 1));
  return [...at(t, PLAN.terrace), -t];
});
export function balusters(): [number, number][] {
  const out: [number, number][] = [];
  const count = 190;
  const stands = piers();
  for (let i = 0; i < count; i++) {
    const [x, z] = at(mix(RAIL.from, RAIL.to, (i + 0.5) / count), PLAN.terrace);
    if (stands.every(([a, b]) => Math.hypot(a - x, b - z) > 0.42)) out.push([x, z]);
  }
  return out;
}
export const BALUSTER: Ring[] = [[0.085, 0.16], [0.085, 0.22], [0.05, 0.25], [0.06, 0.29], [0.088, 0.38], [0.092, 0.45], [0.07, 0.56], [0.045, 0.70], [0.042, 0.77], [0.065, 0.80], [0.045, 0.83], [0.08, 0.87], [0.08, 0.94]];
export const URN: Ring[] = [[0.20, 1.21], [0.20, 1.27], [0.08, 1.31], [0.07, 1.39], [0.14, 1.43], [0.25, 1.55], [0.29, 1.70], [0.27, 1.80], [0.33, 1.84], [0.34, 1.88], [0.28, 1.88], [0.22, 1.80]];

/** The stone head of a spring: a foot in the water, a shaft, and a lobed bowl with the mouth in the middle */
export function head(): THREE.BufferGeometry {
  const { mouth } = PLAN;
  return joined([
    turned([[0.42, 0], [0.42, 0.5], [0.34, 0.58], [0.20, 0.70], [0.15, 0.95], [0.16, 1.15], [0.24, 1.25], [0.16, 1.31]], 24, STUFF.carved),
    turned([[0.14, 1.30], [0.30, 1.35], [0.40, 1.43], [0.47, 1.56], [0.50, 1.66], [0.48, 1.68], [0.43, 1.66], [0.30, 1.58], [0.12, 1.56]], 48, STUFF.carved, 12, 0.05),
    turned([[0.16, 1.52], [0.13, 1.60], [0.075, 1.66], [0.085, mouth - 0.05], [0.065, mouth], [0.035, mouth], [0.03, mouth - 0.1]], 16, STUFF.carved),
  ]);
}

/** The gauge: a pillar in the basin, its scale of prices, and a wheel at the top for the chain between float and pointer */
export function gauge(): THREE.BufferGeometry {
  const { zero, each } = GAUGE;
  const top = zero + 100 * each;
  const shapes = [
    turned([[0.44, 0], [0.44, 1.45], [0.48, 1.50], [0.48, 1.57], [0.36, 1.61], [0.20, 1.66], [0.13, zero - 0.04]], 32, STUFF.carved),
    turned([[0.11, zero - 0.06], [0.11, zero - 0.02], [0.062, zero], [0.050, top], [0.075, top + 0.02], [0.095, top + 0.08], [0.075, top + 0.14], [0.035, top + 0.18], [0.03, top + 0.20], [0.07, top + 0.26], [0.08, top + 0.33], [0.05, top + 0.40], [0.0, top + 0.50]], 24, STUFF.gold),
    box([0, top + 0.08, 0], [0.62, 0.035, 0.035], 0, STUFF.gold),
  ];
  for (let price = 0; price <= 100; price += 5) {
    const r = price % 20 ? 0.072 : 0.098;
    const h = price % 20 ? 0.008 : 0.014;
    const y = zero + price * each;
    shapes.push(turned([[0.04, y - h], [r, y - h], [r, y + h], [0.04, y + h]], 20, STUFF.gold));
  }
  for (const side of [-1, 1]) shapes.push(turned([[0.0, -0.02], [0.07, -0.02], [0.055, 0], [0.07, 0.02], [0, 0.02]], 20, STUFF.gold).rotateX(Math.PI / 2).translate(side * 0.30, top + 0.08, 0));
  return joined(shapes);
}
/** The pointer: a gilded collar with rays */
export function pointer(): THREE.BufferGeometry {
  const shapes = [turned([[0.06, -0.07], [0.125, -0.055], [0.15, 0], [0.125, 0.055], [0.06, 0.07]], 28, STUFF.gold)];
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2;
    const long = i % 2 ? 0.10 : 0.17;
    shapes.push(box([(0.14 + long / 2) * Math.cos(t), 0, (0.14 + long / 2) * Math.sin(t)], [long, 0.022, 0.03], -t, STUFF.gold));
  }
  return joined(shapes);
}
export const costRing = () => turned([[0.05, -0.035], [0.15, -0.03], [0.165, 0], [0.15, 0.03], [0.05, 0.035]], 28, STUFF.cost);
export const floatShape = () => turned([[0, -0.11], [0.11, -0.08], [0.16, 0], [0.11, 0.08], [0.03, 0.12], [0.02, 0.2], [0, 0.2]], 24, STUFF.gold);

/** The land round the terrace, out to the far side of the valley */
export function land(): THREE.BufferGeometry {
  const [rings, sides] = [90, 220];
  const place: number[] = [], index: number[] = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= sides; i++) {
    const t = (i / sides) * Math.PI * 2;
    const [x, z] = at(t, 6.2 + 4.8 * (j / rings) * 2 + 560 * (j / rings) ** 4);
    place.push(x, ground(x, z), z);
    if (i && j) index.push((j - 1) * (sides + 1) + i - 1, j * (sides + 1) + i - 1, (j - 1) * (sides + 1) + i, (j - 1) * (sides + 1) + i, j * (sides + 1) + i - 1, j * (sides + 1) + i);
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
  shape.setIndex(index.reverse());
  shape.computeVertexNormals();
  return shape;
}

/** Tall trees near the terrace: where each stands and its height */
const TREES: [x: number, z: number, tall: number][] = [
  // The wood behind, on the side of the hill
  [-17, -11, 15], [-13.5, -16, 16], [-8, -18.5, 14.5], [-20, -17, 19], [-13, -23, 19], [-5, -25, 18], [-26, -11, 20], [-2.5, -19.5, 12.5], [-9, -30, 22], [-20, -27, 23], [-31, -19, 24],
  // One towards the sun, for its long shadow
  [-15.5, 12.5, 11.5],
  // and two at the right, beyond the stream
  [27, 9, 12.5], [31, 2, 11],
];
const sprite = (corners: number[]) => {
  const shape = new THREE.InstancedBufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3));
  shape.setIndex([0, 1, 2, 0, 2, 3]);
  return shape;
};
const CARD = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0];

/** Sprays of leaves on those trees: each a small card in one of several boughs */
export function leaves(each: number): THREE.BufferGeometry {
  const where: number[] = [], about: number[] = [];
  TREES.forEach(([x, z, tall], tree) => {
    const foot = ground(x, z);
    const boughs = 15;
    for (let i = 0; i < each; i++) {
      const s = tree * 977 + i * 3.17;
      const bough = Math.floor(chance(s) * boughs);
      const t = tree * 51 + bough * 7.3;
      // Boughs stand round the trunk, wider in the middle of the crown than at its top
      const up = 0.30 + 0.62 * (bough / (boughs - 1));
      const wide = 0.27 * Math.sin(Math.PI * (0.16 + 0.80 * (1 - (up - 0.30) / 0.68))) ** 0.8;
      const turn = bough * 2.4 + tree;
      const reach = wide * (0.62 + 0.38 * chance(t));
      const size = 0.105 + 0.055 * chance(t + 1);
      const [u, v] = [chance(s + 1) * 2 - 1, chance(s + 2) * Math.PI * 2];
      const r = (0.55 + 0.45 * chance(s + 3)) * size;
      const w = Math.sqrt(1 - u * u);
      const n = [w * Math.cos(v), u, w * Math.sin(v)];
      const c = [reach * Math.cos(turn), up, reach * Math.sin(turn)];
      where.push(x + (c[0] + n[0] * r * 1.35) * tall, foot + (c[1] + n[1] * r * 0.72) * tall, z + (c[2] + n[2] * r * 1.35) * tall, 0.21 + 0.15 * chance(s + 4));
      about.push(n[0], n[1] * 0.8 + 0.35, n[2], tree + chance(s + 5) * 0.99);
    }
  });
  const shape = sprite(CARD);
  shape.setAttribute('aWhere', new THREE.InstancedBufferAttribute(new Float32Array(where), 4));
  shape.setAttribute('aAbout', new THREE.InstancedBufferAttribute(new Float32Array(about), 4));
  return shape;
}
/** Their trunks and boughs */
export function trunks(): THREE.BufferGeometry {
  const shapes: THREE.BufferGeometry[] = [];
  TREES.forEach(([x, z, tall], tree) => {
    const foot = ground(x, z);
    const r = tall * 0.0135;
    shapes.push(turned([[r * 1.9, -0.6], [r * 1.25, 0.3], [r, tall * 0.2], [r * 0.7, tall * 0.5], [r * 0.25, tall * 0.85]], 9, STUFF.carved).translate(x, foot, z));
    for (let k = 0; k < 7; k++) {
      const turn = k * 2.4 + tree;
      const long = tall * (0.26 - 0.015 * k);
      shapes.push(turned([[r * 0.48, 0], [r * 0.3, long * 0.6], [r * 0.1, long]], 6, STUFF.carved).rotateZ(-0.75).rotateY(-turn).translate(x, foot + tall * (0.22 + 0.07 * k), z));
    }
  });
  return joined(shapes);
}

/** Crowns of the woods further off, each one card: place, size, and a number of its own */
export function woods(count: number): THREE.BufferGeometry {
  const where: number[] = [];
  const grown = (x: number, z: number, size: number, s: number) => where.push(x, ground(x, z) + size * 0.55, z, size + Math.floor(chance(s) * 997) * 1000);
  for (let i = 0; where.length < count * 4 && i < count * 6; i++) {
    const t = chance(i * 1.7) * Math.PI * 2;
    const far = 16 + 300 * chance(i * 2.3 + 4) ** 1.7;
    const [x, z] = at(t, far);
    if (Math.abs(Math.atan2(Math.sin(t - 3.2), Math.cos(t - 3.2))) < 0.9) continue; // the way the eye looks in
    const h = ground(x, z);
    const hill = Math.cos(t + 1.3) > 0.15;
    if (TOWN.some(([a, b, r]) => Math.hypot((x - a) / 1.3, z - b) < r)) continue;
    // Meadows lie open between the woods
    if (!hill && far > 50 && wave(x * 0.33 + 20, z * 0.4) > 0.12) continue;
    const size = (hill ? 4.6 : 3.6) + 2.2 * chance(i + 0.3);
    if (!hill && h > -size * 1.55) continue; // nothing may stand in front of the valley
    if (hill && far < 21) continue;
    if (STREAM.some((b) => Math.hypot(x - b.x, z - b.z) < b.half * 2 + size * 1.3)) continue;
    grown(x, z, size, i);
  }
  // Undergrowth on the hill under the trees
  for (let i = 0; i < 90; i++) {
    const t = -1.25 + 2.5 * (chance(i + 60) - 0.5);
    const far = 13.5 + 8 * chance(i + 61);
    const [x, z] = at(t, far);
    where.push(x, ground(x, z) + 0.3, z, 0.6 + 0.8 * chance(i + 62) + Math.floor(chance(i * 3 + 5) * 997) * 1000);
  }
  const shape = sprite(CARD);
  const all = Array.from({ length: where.length / 4 }, (_, i) => where.slice(i * 4, i * 4 + 4)).sort((a, b) => b[0] ** 2 + b[2] ** 2 - a[0] ** 2 - a[2] ** 2);
  shape.setAttribute('aWhere', new THREE.InstancedBufferAttribute(new Float32Array(all.flat()), 4));
  return shape;
}

/** Rose bushes in the grass beside the stair and along the front of the terrace, and their sizes */
const ROSES = Array.from({ length: 15 }, (_, i): [number, number, number] => [...at(PLAN.spill + PLAN.half + 0.16 + i * 0.125, 10.7 + 0.4 * chance(i + 3)), 0.50 + 0.24 * chance(i + 8)]);

/** Clipped greenery: a hedge behind the balustrade, yews cut to cones and balls, and slim cypresses. `aFace` holds a number for each plant. */
export function clipped(): THREE.BufferGeometry {
  const shapes: THREE.BufferGeometry[] = [];
  const hedge: Ring[] = [[11.0, -2.5], [11.0, 0.98], [11.06, 1.08], [11.2, 1.14], [11.85, 1.14], [11.98, 1.08], [12.04, 0.98], [12.04, -2.5]];
  // Gaps in it, each with a cypress on both sides
  const gaps = [-1.95, -1.42, -0.88, -0.34, 0.16];
  for (let i = 1; i < gaps.length; i++) shapes.push(carried(hedge, gaps[i - 1] + 0.05, gaps[i] - 0.05, 60, 0, true));
  const plant = (shape: THREE.BufferGeometry, t: number, far: number, own: number) => {
    const [x, z] = at(t, far);
    const face = shape.getAttribute('aFace');
    for (let i = 0; i < face.count; i++) face.setZ(i, own);
    shapes.push(shape.translate(x, Math.min(0, ground(x, z)), z));
  };
  const cypress = (tall: number): Ring[] => Array.from({ length: 22 }, (_, i) => { const u = i / 21; return [tall * 0.088 * Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * u) ** 0.8) ** 0.75 + 0.01, tall * u]; });
  [[-1.47, 12.6, 6.6], [-0.93, 12.9, 7.6], [-0.39, 12.7, 6.9], [0.20, 12.2, 5.8], [0.50, 12.6, 4.9], [-1.98, 12.4, 5.6]].forEach(([t, far, tall], i) => plant(turned(cypress(tall), 20, 0), t, far, 3 + i));
  const cone: Ring[] = [[0.52, 0], [0.56, 0.12], [0.36, 0.85], [0.16, 1.5], [0.02, 1.75]];
  const globe: Ring[] = Array.from({ length: 13 }, (_, i) => [0.56 * Math.sin((i / 12) * Math.PI), 0.55 - 0.56 * Math.cos((i / 12) * Math.PI)]);
  // On the paving, between the basin and the balustrade
  [-1.75, -1.2, -0.62, 0.62, 1.2, 1.72].forEach((t, i) => plant(turned(i % 2 ? globe : cone, 24, 0), t, 9.15, 20 + i));
  [3.75, 4.2].forEach((t, i) => plant(turned(i % 2 ? globe : cone, 24, 0), t, 9.5, 30 + i));
  // The dark inside of each rose bush
  ROSES.forEach(([x, z, size], i) => shapes.push(turned(globe.map(([r, y]) => [r * size * 1.7, (y - 0.55) * size * 1.6]), 14, 40 + i).translate(x, size * 0.55, z)));
  return joined(shapes);
}

/** The town: middles and sizes of its quarters */
const TOWN: [x: number, z: number, wide: number][] = [[112, -300, 40], [172, -318, 30], [70, -352, 32]];
/** Its houses and its church. The third number of `aFace` is 10 for a wall, 11 for a roof and 12 for the green copper of the spire, plus a tint. */
export function town(): THREE.BufferGeometry {
  const place: number[] = [], face: number[] = [], index: number[] = [];
  const quad = (c: number[][], uv: number[][], stuff: number) => {
    const base = place.length / 3;
    c.forEach((p, i) => { place.push(...p); face.push(uv[i][0], uv[i][1], stuff); });
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const house = (x: number, z: number, w: number, d: number, h: number, roof: number, turn: number, tint: number) => {
    const y = ground(x, z) - 1;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const p = (a: number, b: number, k: number) => [x + a * c - b * s, y + k, z + a * s + b * c];
    const [W, D, H] = [w / 2, d / 2, h + 1];
    const e = 0.35;
    for (const o of [-1, 1]) {
      quad([p(-W, o * D, 0), p(W, o * D, 0), p(W, o * D, H), p(-W, o * D, H)], [[0, 0], [w, 0], [w, H], [0, H]], 10 + tint);
      quad([p(o * W, -D, 0), p(o * W, D, 0), p(o * W, D, H), p(o * W, -D, H)], [[0, 0], [d, 0], [d, H], [0, H]], 10 + tint);
      quad([p(o * W, -D, H), p(o * W, D, H), p(o * W, 0, H + roof), p(o * W, 0, H + roof)], [[9, 9], [9, 9], [9, 9], [9, 9]], 10 + tint);
      quad([p(-W - e, o * (D + e), H - 0.25), p(W + e, o * (D + e), H - 0.25), p(W + e, 0, H + roof), p(-W - e, 0, H + roof)], [[0, 0], [w, 0], [w, roof], [0, roof]], 11 + tint);
    }
  };
  let n = 0;
  for (const [cx, cz, wide] of TOWN) for (let i = 0; i < wide * 2.6; i++) {
    n++;
    const t = chance(n * 3.1) * 6.283;
    const r = wide * 0.9 * Math.sqrt(chance(n * 5.7));
    const tall = 4.5 + 5 * chance(n * 7.7);
    house(cx + 1.25 * r * Math.cos(t), cz + r * Math.sin(t), 8 + 5 * chance(n), 6.5 + 2.5 * chance(n + 9), tall, 3.6 + 2.2 * chance(n + 4), 0.35 + (chance(n + 2) > 0.6 ? 1.57 : 0) + 0.3 * (chance(n + 6) - 0.5), chance(n + 1) * 0.99);
  }
  const [x, z] = [104, -288];
  house(x, z, 26, 11, 11, 8, 0.3, 0.05);
  house(x - 15, z - 4.5, 7, 7, 25, 0.1, 0.3, 0.02);
  const y = ground(x - 15, z - 4.5) + 25;
  const spire: Ring[] = [[4.4, 0], [4.9, 1.6], [4.6, 3.4], [3.0, 5.2], [1.4, 6.2], [1.5, 8.4], [2.0, 9.4], [1.3, 11], [0.35, 12.6], [0.12, 17]];
  const base = place.length / 3;
  spire.forEach(([r, h], j) => { for (let i = 0; i <= 12; i++) {
    const t = (i / 12) * Math.PI * 2;
    place.push(x - 15 + r * Math.cos(t), y + h, z - 4.5 + r * Math.sin(t));
    face.push(i, h, 12);
    if (i && j) { const q = base + j * 13 + i; index.push(q - 14, q - 1, q - 13, q - 13, q - 1, q); }
  } });
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(place, 3));
  shape.setAttribute('aFace', new THREE.Float32BufferAttribute(face, 3));
  shape.setIndex(index);
  shape.computeVertexNormals();
  return shape;
}

/** Flowers and leaves in the urns and in the grass: place, size, and a number that picks the colour */
export function flowers(): THREE.BufferGeometry {
  const where: number[] = [];
  piers().forEach(([x, z], i) => {
    for (let k = 0; k < 64; k++) {
      const [u, v] = [chance(i * 70 + k), chance(i * 70 + k + 0.5) * 6.283];
      const r = 0.40 * Math.sqrt(u);
      where.push(x + r * Math.cos(v), 1.90 + 0.34 * Math.sqrt(1 - u) * (0.6 + 0.4 * chance(k)) - 0.16 * u, z + r * Math.sin(v), 0.075 + (k % 5 < 2 ? 0 : 1 + (i % 2)) * 10);
    }
  });
  ROSES.forEach(([x, z, size], i) => {
    for (let k = 0; k < 300; k++) {
      const u = chance(i * 200 + k + 0.2) * 1.5 - 0.5, turn = chance(i * 200 + k + 0.7) * 6.283;
      const r = size * (0.75 + 0.3 * chance(k + i)) * Math.sqrt(1 - u * u);
      where.push(x + r * Math.cos(turn), size * (0.55 + 0.95 * u), z + r * Math.sin(turn), 0.055 + (k % 3 ? 0 : 2 + (i % 3 ? 1 : 0)) * 10);
    }
  });
  const shape = sprite(CARD);
  shape.setAttribute('aWhere', new THREE.InstancedBufferAttribute(new Float32Array(where), 4));
  return shape;
}

/** One card for every spring, and a great many for the drops */
export function cards(count: number): THREE.BufferGeometry {
  const shape = sprite(CARD);
  shape.setAttribute('aOwn', new THREE.InstancedBufferAttribute(Float32Array.from({ length: count }, (_, i) => i), 1));
  return shape;
}
