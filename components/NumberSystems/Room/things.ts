import * as THREE from 'three';

type Vec = [number, number, number];
/** Triangles with a colour at every corner, and how shiny and how translucent it is there */
function builder() {
  const at: number[] = [], face: number[] = [], paint: number[] = [], stuff: number[] = [], index: number[] = [];
  const corner = (p: THREE.Vector3, n: THREE.Vector3, colour: Vec, shine: number, clear: number) => {
    at.push(p.x, p.y, p.z);
    face.push(n.x, n.y, n.z);
    paint.push(...colour);
    stuff.push(shine, clear);
    return at.length / 3 - 1;
  };
  const weave = (start: number, rows: number, cols: number) => {
    for (let i = 0; i < rows - 1; i++) for (let j = 0; j < cols - 1; j++) {
      const a = start + i * cols + j;
      index.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols);
    }
  };
  return {
    corner,
    weave,
    index,
    /** A shape turned on a wheel: radius and height from the foot up */
    turned(middle: Vec, line: [number, number][], colour: (t: number) => Vec, shine: number, round = 40) {
      const start = at.length / 3;
      line.forEach(([r, y], i) => {
        const [r0, y0] = line[Math.max(0, i - 1)], [r1, y1] = line[Math.min(line.length - 1, i + 1)];
        for (let j = 0; j <= round; j++) {
          const a = (j / round) * 2 * Math.PI;
          const n = new THREE.Vector3((y1 - y0) * Math.cos(a), r0 - r1, (y1 - y0) * Math.sin(a)).normalize();
          corner(new THREE.Vector3(middle[0] + r * Math.cos(a), middle[1] + y, middle[2] + r * Math.sin(a)), n, colour(i / (line.length - 1)), shine, 0);
        }
      });
      weave(start, line.length, round + 1);
    },
    /** A rod or twig along a line of points */
    rod(points: THREE.Vector3[], wide: (t: number) => number, colour: Vec, shine: number, round = 7) {
      const start = at.length / 3;
      points.forEach((p, i) => {
        const along = points[Math.min(points.length - 1, i + 1)].clone().sub(points[Math.max(0, i - 1)]).normalize();
        const u = new THREE.Vector3(0.3, 0.1, 1).cross(along).normalize(), v = along.clone().cross(u);
        for (let j = 0; j <= round; j++) {
          const a = (j / round) * 2 * Math.PI;
          const n = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
          corner(p.clone().addScaledVector(n, wide(i / (points.length - 1))), n, colour, shine, 0);
        }
      });
      weave(start, points.length, round + 1);
    },
    done() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(face, 3));
      g.setAttribute('aPaint', new THREE.Float32BufferAttribute(paint, 3));
      g.setAttribute('aStuff', new THREE.Float32BufferAttribute(stuff, 2));
      g.setIndex(index);
      return g;
    },
  };
}
type Builder = ReturnType<typeof builder>;

/** The same branch every time */
function dice(seed: number) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

function blossom(b: Builder, at: THREE.Vector3, size: number, facing: THREE.Vector3, chance: () => number) {
  const u = new THREE.Vector3(0.2, 1, 0.1).cross(facing).normalize(), v = facing.clone().cross(u);
  const spin = chance() * 6.3, cup = 0.25 + 0.4 * chance();
  for (let k = 0; k < 5; k++) {
    const a = spin + (k * 2 * Math.PI) / 5;
    const out = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
    const side = facing.clone().cross(out);
    const start = b.corner(at, facing, [0.62, 0.30, 0.28], 0.05, 0.5);
    const edge = 9;
    for (let j = 0; j <= edge; j++) {
      const w = (j / edge) * 2 - 1;
      const reach = Math.sqrt(1 - w * w * 0.92);
      const p = at.clone().addScaledVector(out, size * (0.42 + 0.58 * reach)).addScaledVector(side, size * 0.58 * w).addScaledVector(facing, size * cup * (0.5 + 0.5 * reach));
      const n = facing.clone().addScaledVector(out, -cup * 1.4).addScaledVector(side, -w * 0.35).normalize();
      const c = b.corner(p, n, [0.92, 0.78, 0.74], 0.05, 0.6);
      if (j) b.index.push(start, c - 1, c);
    }
  }
  for (let k = 0; k < 9; k++) {
    const a = chance() * 6.3, r = size * (0.16 + 0.22 * chance());
    const tip = at.clone().addScaledVector(facing, size * 0.5).addScaledVector(u, r * Math.cos(a)).addScaledVector(v, r * Math.sin(a));
    b.rod([at, tip], (t) => size * (t ? 0.045 : 0.018), [0.85, 0.55, 0.16], 0.1, 3);
  }
}

function bud(b: Builder, at: THREE.Vector3, size: number) {
  b.turned([at.x, at.y, at.z], [[0, -size], [size * 0.7, -size * 0.6], [size, 0], [size * 0.66, size * 0.7], [0, size]], (t) => (t < 0.45 ? [0.16, 0.05, 0.05] : [0.74, 0.30, 0.30]), 0.15, 8);
}

/** A few old twigs of plum, from the mouth of the vase */
function branch(b: Builder, from: Vec, size: number, lean: number) {
  const chance = dice(20260113);
  const bark: Vec = [0.060, 0.038, 0.030];
  const grow = (start: THREE.Vector3, way: THREE.Vector3, long: number, wide: number, depth: number) => {
    const points = [start.clone()];
    const at = start.clone(), dir = way.clone().normalize();
    const steps = Math.max(4, Math.round(long / (0.075 * size)));
    for (let i = 1; i <= steps; i++) {
      // Plum wood goes straight for a while and then turns sharply
      const kink = i % 3 === 0 ? 0.55 : 0.14;
      dir.add(new THREE.Vector3((chance() - 0.5) * kink, (chance() - 0.42) * kink, (chance() - 0.5) * kink * 0.7)).normalize();
      at.addScaledVector(dir, long / steps);
      points.push(at.clone());
      const t = i / steps;
      if (depth < 2 && i > 1 && i < steps && chance() < (depth ? 0.42 : 0.62)) {
        const side = chance() < 0.5 ? -1 : 1;
        const turn = new THREE.Vector3(-dir.y * side, dir.x * side + 0.5, (chance() - 0.4) * 0.8).normalize();
        grow(at.clone(), dir.clone().addScaledVector(turn, 1.1), long * (0.55 - 0.25 * t) * (0.7 + 0.6 * chance()), wide * (1 - 0.6 * t) * 0.55, depth + 1);
      }
      if ((depth || t > 0.45) && chance() < 0.50) {
        const facing = new THREE.Vector3((chance() - 0.5) * 1.5, (chance() - 0.35) * 1.1, 1).normalize();
        const spot = at.clone().addScaledVector(facing, 0.016 * size);
        if (chance() < 0.60) blossom(b, spot, size * (0.034 + 0.016 * chance()), facing, chance);
        else bud(b, spot, size * (0.009 + 0.006 * chance()));
      }
    }
    b.rod(points, (t) => wide * (1 - 0.72 * t), bark, 0.15);
  };
  const mouth = new THREE.Vector3(...from);
  grow(mouth, new THREE.Vector3(lean * 0.50, 1, 0.05), 1.55 * size, 0.019 * size, 0);
  grow(mouth, new THREE.Vector3(-lean * 0.42, 1, 0.25), 0.95 * size, 0.014 * size, 0);
  grow(mouth, new THREE.Vector3(lean * 1.35, 0.72, 0.15), 0.85 * size, 0.011 * size, 1);
}

/** A plain stoneware vase with plum twigs, standing at `at` on the floor */
export function vase(at: Vec, size: number, lean: number): THREE.BufferGeometry {
  const b = builder();
  const line: [number, number][] = [[0, 0], [0.13, 0], [0.14, 0.02], [0.19, 0.14], [0.235, 0.27], [0.245, 0.37], [0.225, 0.46], [0.165, 0.55], [0.095, 0.61], [0.066, 0.66], [0.062, 0.72], [0.078, 0.765], [0.088, 0.775], [0.078, 0.772], [0.050, 0.72], [0.04, 0.60]];
  const smoothLine = new THREE.SplineCurve(line.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(70).map((p): [number, number] => [Math.max(p.x, 0) * size, p.y * size]);
  // Glaze that ran down and stopped short of the foot
  b.turned(at, smoothLine, (t) => (t < 0.17 ? [0.085, 0.045, 0.030] : [0.050 + 0.02 * t, 0.085, 0.075]), 0.9, 56);
  branch(b, [at[0], at[1] + 0.70 * size, at[2]], size, lean);
  return b.done();
}

/** A candle on a slender iron stand. Its flame burns at `top` above the floor. */
export function candle(at: Vec, top: number): THREE.BufferGeometry {
  const b = builder();
  const iron: Vec = [0.030, 0.027, 0.027];
  const up = (y: number, x = 0, z = 0) => new THREE.Vector3(at[0] + x, at[1] + y, at[2] + z);
  const pan = top - 0.42;
  b.rod([up(0.10), up(pan * 0.5), up(pan)], () => 0.011, iron, 0.45, 10);
  b.turned([at[0], at[1] + pan * 0.55, at[2]], [[0.010, -0.03], [0.022, -0.012], [0.026, 0], [0.022, 0.012], [0.010, 0.03]], () => iron, 0.45, 20);
  for (let k = 0; k < 3; k++) {
    const a = 0.6 + (k * 2 * Math.PI) / 3;
    const points = Array.from({ length: 10 }, (_, i) => { const t = i / 9; return up(0.11 * (1 - t * t) + 0.012, 0.17 * Math.cos(a) * Math.pow(t, 0.8), 0.17 * Math.sin(a) * Math.pow(t, 0.8)); });
    b.rod(points, () => 0.010, iron, 0.45, 8);
  }
  b.turned([at[0], at[1] + pan, at[2]], [[0, 0], [0.085, 0.002], [0.098, 0.018], [0.092, 0.018], [0.080, 0.008], [0, 0.008]], () => iron, 0.45, 32);
  const tall = 0.34;
  b.turned([at[0], at[1] + pan + 0.008, at[2]], [[0.036, 0], [0.036, tall * 0.6], [0.035, tall], [0.030, tall + 0.006], [0.016, tall - 0.006], [0, tall - 0.008]], (t) => [0.80, 0.62 + 0.10 * t, 0.42 + 0.12 * t], 0.25, 28);
  b.rod([up(pan + tall - 0.005), up(pan + tall + 0.035, 0.004)], () => 0.0025, [0.02, 0.015, 0.012], 0, 5);
  return b.done();
}
