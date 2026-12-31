import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';

type Plane = [number, number, number, number]; // which way it faces, and how far from the middle

/** The facets of a round brilliant of radius 1, its widest part at height 0 */
export function facets(): Plane[] {
  const planes: Plane[] = [[0, 0, 1, 0.33]];
  /** `count` facets, tilted, each touching the stone at `out` from the axis and height `up` */
  const ring = (count: number, tilt: number, out: number, up: number, turn: number) => {
    for (let i = 0; i < count; i++) {
      const t = ((i + turn) / count) * 2 * Math.PI;
      const n = [Math.sin(tilt) * Math.cos(t), Math.sin(tilt) * Math.sin(t), Math.cos(tilt)];
      planes.push([n[0], n[1], n[2], Math.sin(tilt) * out + Math.cos(tilt) * up]);
    }
  };
  const deg = Math.PI / 180;
  ring(8, 35 * deg, 1, 0.045, 0);
  ring(16, 43 * deg, 1, 0.03, 0.5);
  ring(8, 21 * deg, 0.6, 0.33, 0.5);
  ring(16, 90 * deg, 0.985, 0, 0.5);
  ring(8, 139 * deg, 1, -0.045, 0);
  ring(16, 136 * deg, 1, -0.03, 0.5);
  return planes;
}

/** The solid those facets bound */
export function stone(planes: Plane[]): THREE.BufferGeometry {
  const points: THREE.Vector3[] = [];
  const [a, b, c, bc] = [0, 0, 0, 0].map(() => new THREE.Vector3());
  for (let i = 0; i < planes.length; i++) for (let j = 0; j < i; j++) for (let k = 0; k < j; k++) {
    a.fromArray(planes[i]); b.fromArray(planes[j]); c.fromArray(planes[k]);
    const size = a.dot(bc.crossVectors(b, c));
    if (Math.abs(size) < 1e-6) continue;
    const p = bc.clone().multiplyScalar(planes[i][3])
      .add(new THREE.Vector3().crossVectors(c, a).multiplyScalar(planes[j][3]))
      .add(new THREE.Vector3().crossVectors(a, b).multiplyScalar(planes[k][3])).divideScalar(size);
    if (planes.every((q) => q[0] * p.x + q[1] * p.y + q[2] * p.z < q[3] + 1e-6) && points.every((o) => o.distanceToSquared(p) > 1e-8)) points.push(p);
  }
  return new ConvexGeometry(points);
}

/** The cup: from the enamel up round the widest part of the stone */
export function cup(): THREE.BufferGeometry {
  const cut = [[1.34, -0.44], [1.28, -0.36], [1.18, -0.28], [1.13, -0.10], [1.155, 0.0], [1.16, 0.07], [1.12, 0.13], [1.05, 0.14], [0.985, 0.09], [0.96, 0.02], [0.93, -0.12]];
  return new THREE.LatheGeometry(cut.map(([x, y]) => new THREE.Vector2(x, y)), 72).rotateX(Math.PI / 2);
}

/** Spare gold wire, wound in a loose coil of radius 1, with one end let go */
export function coil(): THREE.BufferGeometry {
  const points = Array.from({ length: 330 }, (_, i) => {
    const t = i / 329;
    const round = 2 * Math.PI * 6.35 * t;
    const loose = Math.max(0, t - 0.94) / 0.06;
    const out = 1 + 0.045 * Math.sin(round * 0.83 + 1) + 0.03 * Math.sin(round * 1.31) + 0.75 * loose ** 1.6;
    return new THREE.Vector3(out * Math.cos(round), out * Math.sin(round), 0.03 + 0.10 * t * (1 - loose) + 0.025 * Math.sin(round * 1.7));
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 1200, 0.026, 8);
}

/** The rim of the dish: a cut through it, carried round the edge */
export function rim(shape: readonly [number, number], parts: { bead: number; swell: number; rope: number }): THREE.BufferGeometry {
  const cut: [number, number, number][] = []; // out, up, and how far across the work
  const arc = (from: number, to: number, high: number, foot: number, steps: number) => {
    for (let i = 0; i <= steps; i++) { const t = i / steps; cut.push([from + t * (to - from), foot + high * Math.sin(Math.PI * t), from + t * (to - from)]); }
  };
  cut.push([-0.003, -0.02, 0]);
  arc(0, parts.bead, 0.014, 0.002, 8);
  arc(parts.bead, parts.swell, 0.026, 0.004, 14);
  arc(parts.swell, parts.rope, 0.019, 0.002, 10);
  cut.push([0.160, -0.02, 0.17], [0.150, -0.055, 0.18], [0.11, -0.10, 0.2], [0.03, -0.15, 0.22], [0.0, -0.2, 0.24]);
  const around = 360;
  const length = [0];
  const edge = (i: number) => { const t = (i / around) * 2 * Math.PI; return [Math.cos(t), Math.sin(t)]; };
  for (let i = 1; i <= around; i++) {
    const [a, b] = [edge(i - 1), edge(i)];
    length.push(length[i - 1] + Math.hypot((b[0] - a[0]) * shape[0], (b[1] - a[1]) * shape[1]));
  }
  const [at, cuts, round, across, index]: number[][] = [[], [], [], [], []];
  for (let i = 0; i <= around; i++) for (let k = 0; k < cut.length; k++) {
    const [p, q] = [cut[Math.max(0, k - 1)], cut[Math.min(cut.length - 1, k + 1)]];
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
    const l = Math.hypot(dx, dy) || 1;
    at.push(...edge(i), 0);
    cuts.push(cut[k][0], cut[k][1], -dy / l, dx / l);
    round.push(length[i] / length[around]);
    across.push(cut[k][2]);
    if (i && k) {
      const w = cut.length;
      const [a, b, c, d] = [(i - 1) * w + k - 1, (i - 1) * w + k, i * w + k - 1, i * w + k];
      index.push(a, b, c, b, d, c);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('aCut', new THREE.Float32BufferAttribute(cuts, 4));
  g.setAttribute('aRound', new THREE.Float32BufferAttribute(round, 1));
  g.setAttribute('aAcross', new THREE.Float32BufferAttribute(across, 1));
  g.setIndex(index);
  return g;
}
