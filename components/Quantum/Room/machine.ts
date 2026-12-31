import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * The gold machine: plates hung on rods, with rings of identical cables between them. An artist's version, of no particular make.
 * Heights are measured from the chip. Everything goes round the y axis, so each part is one shape turned to many angles.
 */
export const TOP = { y: 5.95, r: 1.75 };
export const DISCS = [{ y: 4.8, r: 1.55 }, { y: 3.65, r: 1.4 }, { y: 2.6, r: 1.18 }, { y: 1.8, r: 1.02 }, { y: 1, r: 1.05 }];
export const PUCK = { y: 0, r: 0.46 };
const THICK = 0.05;
/** Half the side of the chip */
export const CHIP = 0.215;
export const CHIP_TOP = 0.042;
export const CABLE = 0.0098;
const FULL = 2 * Math.PI;

type Path = { at: (t: number) => [r: number, angle: number, y: number]; angles: number[]; steps: number };

/** `each` neighbours, `gap` apart along the circle, in every one of `groups` bundles */
const bundles = (groups: number, each: number, gap: number, turn = 0) =>
  Array.from({ length: groups * each }, (_, k) => turn + (Math.floor(k / each) / groups) * FULL + ((k % each) - (each - 1) / 2) * gap);
const ease = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * x * (x * (6 * x - 15) + 10); };

/** Straight down, once round a loop that leans outwards, and straight down again */
function loop(r: number, top: number, bottom: number, size: number, lean: number): Path['at'] {
  const line = top - bottom;
  const round = FULL * size;
  const middle = (top + bottom) / 2;
  return (t) => {
    const s = t * (line + round);
    if (s < line / 2) return [r, 0, top - s];
    if (s > line / 2 + round) return [r, lean, top - (s - round)];
    const a = (s - line / 2) / size;
    // Neighbours pass beside each other, so the cable moves over by less than their spacing
    return [r + size * (1 - Math.cos(a)), lean * ease(a / FULL), middle - size * Math.sin(a)];
  };
}

function paths(few: boolean): Path[] {
  const all: Path[] = [];
  const [d0, d1, d2, d3, d4] = DISCS;
  const steps = few ? 44 : 72;
  const under = (y: number) => y - THICK / 2 - 0.05;
  const over = (y: number) => y + THICK / 2 + 0.05;
  all.push({ at: (t) => [1.2 + 0.1 * Math.sin(Math.PI * ease(t)), 0, TOP.y + (over(d0.y) - TOP.y) * t], angles: bundles(6, 12, 0.036), steps: 16 });
  all.push({ at: loop(1.16, under(d0.y), over(d1.y), 0.135, 0.02), angles: bundles(6, 14, 0.036), steps });
  // Ribbons that sweep to one side on the way down, one inside the other
  for (let k = 0; k < 6; k++) {
    const r = 1.2 - 0.052 * k;
    all.push({ at: (t) => [r - (0.2 - 0.004 * k) * ease(t), 0.62 * ease((t - 0.12 - 0.015 * k) / 0.7), under(d1.y) + (over(d2.y) - under(d1.y)) * t], angles: bundles(6, 3, 0.04, -0.31), steps });
  }
  for (const [r, out] of [[0.9, 0.19], [0.76, 0.12]]) {
    all.push({ at: (t) => [r - 0.06 * ease(t) + out * Math.sin(Math.PI * ease(t)) ** 2, 0, under(d2.y) + (over(d3.y) - under(d2.y)) * t], angles: bundles(6, 11, 0.042), steps });
  }
  all.push({ at: loop(0.8, under(d3.y), over(d4.y), 0.094, 0.024), angles: bundles(6, 11, 0.045), steps });
  // From the coldest plate they swing out and under, and come up into the holder of the chip
  for (let k = 0; k < 3; k++) {
    const [wide, low] = [0.8 - 0.07 * k, -0.42 + 0.06 * k];
    const start = 0.72 - 0.07 * k;
    const end = 0.33 - 0.08 * k;
    all.push({
      at: (t) => {
        const fall = under(d4.y);
        const lower = 0.05;
        if (t < 0.5) { const s = t * 2; return [start + (wide - start) * ease(s * 1.2), 0, fall + (lower - fall) * s]; }
        const a = (t - 0.5) * 2 * Math.PI;
        const middle = (wide + end) / 2;
        return [middle + ((wide - end) / 2) * Math.cos(a), 0, lower + (-0.1 - lower) * ease((t - 0.5) * 2) + (low - lower) * Math.sin(a)];
      },
      angles: bundles(4, 8 - k, 0.055, Math.PI / 4), steps,
    });
  }
  return all;
}

/** A round tube along the path */
function tube(at: Path['at'], steps: number, sides: number): THREE.BufferGeometry {
  const place = (t: number) => { const [r, a, y] = at(t); return new THREE.Vector3(r * Math.sin(a), y, r * Math.cos(a)); };
  const [position, normal, index, ways]: number[][] = [[], [], [], []];
  const [side, front, v] = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const here = place(t);
    const along = place(Math.min(1, t + 1e-3)).sub(place(Math.max(0, t - 1e-3))).normalize();
    side.addScaledVector(along, -side.dot(along)).normalize();
    front.crossVectors(along, side);
    for (let j = 0; j < sides; j++) {
      const a = (j / sides) * FULL;
      v.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(front, Math.sin(a));
      normal.push(v.x, v.y, v.z);
      ways.push(along.x, along.y, along.z);
      position.push(here.x + CABLE * v.x, here.y + CABLE * v.y, here.z + CABLE * v.z);
      if (i < steps) {
        const [p, q] = [i * sides + j, i * sides + ((j + 1) % sides)];
        index.push(p, q, p + sides, q, q + sides, p + sides);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('aAlong', new THREE.Float32BufferAttribute(ways, 3));
  g.setIndex(index);
  return g;
}

/** A turned part, with sharp corners: every straight stretch of the outline has normals of its own */
function turned(outline: [number, number][], sides: number, flat = false): THREE.BufferGeometry {
  const rings = outline.slice(1).map((to, i) => {
    const from = outline[i];
    return new THREE.LatheGeometry([new THREE.Vector2(...from), new THREE.Vector2(...to)], sides);
  });
  let g = mergeGeometries(rings)!;
  rings.forEach((x) => x.dispose());
  if (flat) { const smooth = g; g = g.toNonIndexed(); smooth.dispose(); g.computeVertexNormals(); }
  g.deleteAttribute('uv');
  return g;
}
const moved = (g: THREE.BufferGeometry, y: number, x = 0, z = 0) => g.translate(x, y, z);
/** A can standing on `y`, its edges cut */
const can = (r: number, y: number, h: number, sides = 72, cut = 0.012) =>
  moved(turned([[0, 0], [r - cut, 0], [r, cut], [r, h - cut], [r - cut, h], [0, h]], sides), y);

/** Where the cables meet a plate: a six-sided nut, a neck and a smaller nut */
const connector = () => mergeGeometries([
  turned([[0, 0], [0.021, 0], [0.021, 0.022], [0.013, 0.027]], 6, true),
  turned([[0.0155, 0.022], [0.0155, 0.046]], 10).toNonIndexed(),
  turned([[0.013, 0.044], [0.0185, 0.046], [0.0185, 0.062], [0.01, 0.068]], 6, true),
])!;
const bolt = () => turned([[0.022, 0], [0.022, 0.004], [0.0165, 0.004], [0.0165, 0.017], [0.013, 0.02], [0.007, 0.02], [0.006, 0.01], [0, 0.01]], 6, true);

/** The drawing on the chip, 1024 pixels square: red is bare metal, green the crosses of the qubits, and blue numbers them */
function chipPlan(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const g = canvas.getContext('2d')!;
  const [METAL, GAP] = ['rgb(255 0 0)', 'rgb(0 0 0)'];
  g.fillStyle = METAL;
  g.fillRect(0, 0, 1024, 1024);
  /** A wire with a bare gap on either side of it, as microwaves need */
  const wire = (draw: () => void, w = 5) => {
    for (const [width, colour] of [[w * 2.9, GAP], [w, METAL]] as const) {
      g.lineWidth = width;
      g.strokeStyle = colour;
      g.beginPath();
      draw();
      g.stroke();
    }
  };
  g.lineJoin = 'round';
  const X = [212, 512, 812];
  const Y = [380, 644];
  for (const y of Y) for (const x of [0, 1]) wire(() => { g.moveTo(X[x], y); g.lineTo(X[x + 1], y); });
  for (const x of X) {
    wire(() => { g.moveTo(x, Y[0]); g.lineTo(x, Y[1]); });
    [Y[0], Y[1]].forEach((y, row) => {
      const s = row ? 1 : -1;
      // A winding resonator from the cross to the edge
      wire(() => {
        let at = y + s * 84;
        g.moveTo(x - 6, at - s * 14);
        g.lineTo(x - 6, at);
        for (let k = 0; k < 6; k++) {
          const e = k % 2 ? -1 : 1;
          g.lineTo(x + e * 74, at);
          g.arc(x + e * 74, at + s * 9, 9, -s * Math.PI / 2, s * Math.PI / 2, e * s < 0);
          at += s * 18;
          g.lineTo(x, at);
        }
        g.lineTo(x, y + s * 300);
      }, 4);
      const pad = y + s * 318;
      g.fillStyle = GAP;
      g.fillRect(x - 38, pad - 34, 76, 68);
      g.fillStyle = METAL;
      g.fillRect(x - 25, pad - 22, 50, 44);
      // The line that turns the qubit
      if (x !== 512) { const e = Math.sign(x - 512); wire(() => { g.moveTo(x + e * 62, y); g.lineTo(x + e * 212, y); }, 4); }
    });
  }
  Y.forEach((y, row) => X.forEach((x, k) => {
    const cross = (long: number, thick: number) => {
      g.fillRect(x - long, y - thick, 2 * long, 2 * thick);
      g.fillRect(x - thick, y - long, 2 * thick, 2 * long);
    };
    g.fillStyle = GAP;
    cross(70, 25);
    g.fillStyle = `rgb(255 255 ${20 + 40 * (row * 3 + k)})`;
    cross(58, 13);
  }));
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}

type Metal = 'gold' | 'copper' | 'steel';
interface Machine { group: THREE.Group; plan: THREE.Texture }

export function createMachine(material: (metal: Metal, kind: 'plain' | 'plate' | 'cable' | 'cap' | 'rail') => THREE.ShaderMaterial, few: boolean, ring: { r: number; count: number; gem: THREE.ShaderMaterial }): Machine {
  const group = new THREE.Group();
  const around = (g: THREE.BufferGeometry, m: THREE.Material, places: [angle: number, y?: number, r?: number, over?: boolean][]) => {
    const mesh = new THREE.InstancedMesh(g, m, places.length);
    const [turn, move, half] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4().makeRotationX(Math.PI)];
    places.forEach(([angle, y = 0, r = 0, over], i) => {
      turn.makeRotationY(angle).multiply(move.makeTranslation(0, y, r));
      if (over) turn.multiply(half);
      mesh.setMatrixAt(i, turn);
    });
    mesh.frustumCulled = false;
    group.add(mesh);
  };
  const sides = few ? 96 : 160;

  const plate = material('gold', 'plate');
  const [gold, copper, steel, cable] = [material('gold', 'plain'), material('copper', 'plain'), material('steel', 'plain'), material('steel', 'cable')];
  const disc = (r: number, y: number, thick: number) => moved(turned([[0, -thick / 2], [r - 0.012, -thick / 2], [r, -thick / 2 + 0.012], [r, thick / 2 - 0.012], [r - 0.012, thick / 2], [0, thick / 2]], sides), y);
  const add = (parts: THREE.BufferGeometry[], m: THREE.Material) => {
    const one = parts.length > 1 ? mergeGeometries(parts)! : parts[0];
    if (parts.length > 1) parts.forEach((p) => p.dispose());
    const mesh = new THREE.Mesh(one, m);
    mesh.frustumCulled = false;
    group.add(mesh);
  };
  add([disc(TOP.r, TOP.y, 0.09)], steel);
  add([...DISCS.map((d) => disc(d.r, d.y, THICK)), disc(PUCK.r, PUCK.y, 0.05)], plate);

  // ---- cables, with a connector at both ends
  const ends: [number, number, number, boolean][] = [];
  for (const { at, angles, steps } of paths(few)) {
    around(tube(at, steps, few ? 6 : 8), cable, angles.map((a) => [a]));
    for (const [end, over] of [[at(0), true], [at(1), false]] as const) {
      const [r, a, y] = end;
      const into = y > 0 ? (over ? 0.05 : -0.05) : 0.075;
      for (const angle of angles) ends.push([angle + a, y + into, r, over || y < 0]);
    }
  }
  around(connector(), gold, ends);

  // ---- rods, collars and bolts
  const levels = [TOP, ...DISCS];
  for (let i = 0; i < DISCS.length; i++) {
    const [a, b] = [levels[i], levels[i + 1]];
    const r = Math.min(a.r, b.r) - 0.1;
    const spots = Array.from({ length: 6 }, (_, k) => ((k + 0.5) / 6) * FULL);
    around(turned([[0.02, 0], [0.02, a.y - b.y]], 16), steel, spots.map((s) => [s, b.y, r]));
    const collar = () => turned([[0.05, 0], [0.05, 0.02], [0.034, 0.024], [0.034, 0.06], [0.028, 0.066], [0.02, 0.066]], 24);
    around(collar(), gold, spots.flatMap((s): [number, number, number, boolean][] => [[s, b.y + THICK / 2, r, false], [s, a.y - (i ? THICK / 2 : 0.045), r, true]]));
  }
  const heads: [number, number, number, boolean][] = [];
  for (const d of DISCS) {
    const n = Math.round(d.r * 26 / 6) * 6;
    for (let k = 0; k < n; k++) for (const over of [false, true]) heads.push([((k + 0.5) / n) * FULL, d.y + (over ? -THICK / 2 : THICK / 2), d.r - 0.042, over]);
  }
  for (let k = 0; k < 12; k++) heads.push([((k + 0.5) / 12) * FULL, 0.025, PUCK.r - 0.032, false]);
  around(bolt(), steel, heads);
  around(turned([[0.014, 0], [0.014, DISCS[4].y]], 14), gold, [1, 3, 5, 7].map((k) => [(k / 8) * FULL, 0, PUCK.r - 0.045]));

  // ---- what does the cooling, down the middle
  const [y0, y1, y2, y3, y4] = DISCS.map((d) => d.y);
  add([can(0.2, y1 + 0.18, y0 - y1 - 0.2), can(0.13, y2 + 0.2, y1 - y2 - 0.2)], steel);
  add([can(0.3, y1 + 0.02, 0.17), can(0.24, y0 - 0.1, 0.08), can(0.22, y2 + 0.02, 0.19), can(0.19, y1 - 0.1, 0.08)], copper);
  add([can(0.36, y2 - 0.29, 0.27), can(0.4, y2 - 0.06, 0.035), can(0.33, y4 + 0.02, 0.24), can(0.37, y4 + 0.02, 0.035), can(0.37, y4 + 0.24, 0.03), can(0.05, -0.24, 0.23)], gold);
  const plates = Array.from({ length: 4 }, (_, k) => can(0.27, y4 + 0.37 + 0.09 * k, 0.05, 72, 0.006));
  add(plates, steel);
  const coil = tube((t) => [0.33 - 0.02 * Math.cos(t * FULL), t * FULL * 7, y2 - 0.31 + (y3 + 0.06 - y2 + 0.31) * t], few ? 260 : 420, 8);
  add([coil], copper);

  // ---- the ring that carries the crystals: a rail, and a gold setting with a small stone for each
  const settings = Array.from({ length: ring.count }, (_, k): [number, number, number] => [(k / ring.count) * FULL, 0, ring.r]);
  const rail = new THREE.TorusGeometry(ring.r, 0.0085, 10, few ? 256 : 400).rotateX(Math.PI / 2);
  rail.deleteAttribute('uv');
  add([rail], material('steel', 'rail'));
  around(turned([[0.043, -0.012], [0.050, -0.024], [0.060, -0.024], [0.067, -0.012], [0.067, 0.012], [0.060, 0.024], [0.050, 0.024], [0.043, 0.012], [0.043, -0.012]], few ? 18 : 28), material('gold', 'cap'), settings);
  around(new THREE.OctahedronGeometry(0.043, 0).scale(1, 0.8, 1), ring.gem, settings);

  // ---- the chip in its holder, with gold wires to it
  const plan = chipPlan();
  add([can(0.375, 0.025, 0.006, 96, 0.002)], material('copper', 'plate'));
  const wires: THREE.BufferGeometry[] = [];
  for (let side = 0; side < 4; side++) for (let k = 0; k < 13; k++) {
    const x = (k - 6) * 0.031;
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, CHIP_TOP, CHIP - 0.008), new THREE.Vector3(x * 1.05, CHIP_TOP + 0.022, CHIP + 0.008), new THREE.Vector3(x * 1.14, 0.031, CHIP + 0.034));
    const w = new THREE.TubeGeometry(curve, 8, 0.0013, 5);
    w.deleteAttribute('uv');
    wires.push(w.rotateY((side * Math.PI) / 2));
  }
  add(wires, gold);
  // Gold tracks run out from the chip, each to a small socket
  const track = new THREE.BoxGeometry(0.0075, 0.0022, 0.075);
  track.deleteAttribute('uv');
  const spots = Array.from({ length: 28 }, (_, k): [number, number, number] => [((k + 0.5) / 28) * FULL, 0.032, 0.327]);
  around(track, gold, spots);
  around(turned([[0.0135, 0], [0.0135, 0.018], [0.011, 0.021], [0.0075, 0.021], [0.007, 0.008], [0.003, 0.008], [0.0025, 0.017], [0, 0.018]], 20), gold, spots.map(([a]) => [a, 0.03, 0.365]));
  return { group, plan };
}
