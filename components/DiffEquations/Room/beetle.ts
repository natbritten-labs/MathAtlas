import * as THREE from 'three';
import { makeRng } from '@/lib/mechanics/numerics';

/** Parts of the insect, told apart by a number that the shader reads. Each leg adds a twentieth of its own to its number. */
const PART = { wing: 0, shield: 1, head: 2, eye: 3, leg: 4, belly: 5, lantern: 6, feeler: 7, hair: 8 };

type Point = [number, number, number];
type Sheet = (u: number, v: number) => Point;

/** The wing case on one side, from the shoulder (u = 0) to the tip, and from the seam (v = 0) to the rim, which is flat and stands out a little */
const wing = (side: number): Sheet => (u, v) => {
  const round = Math.pow(Math.max(0, 1 - Math.pow(u, 8)), 0.45) * (0.88 + 0.12 * Math.min(1, u * 5));
  const wide = 1.34 * round * (1 + 0.06 * Math.sin(Math.PI * u));
  const inner = Math.min(1, v / 0.88), rim = Math.max(0, (v - 0.88) / 0.12);
  const a = inner * 1.42;
  const y = 0.60 + 0.055 * u * (1 + 5 * u * 0.4) + 0.66 * Math.cos(a) * (0.5 + 0.5 * round) * (1 - 0.16 * u) - 0.02 * rim;
  return [1.55 - 5.05 * u, y, side * (0.002 + 0.012 * u * u + wide * Math.sin(a) + 0.15 * rim * round)];
};
/** The shield over its head: domed in the middle, with a groove, and with a thin rim that turns up */
const shield: Sheet = (r, v) => {
  const a = (v - 0.5) * Math.PI;
  const x = 1.40 - 0.34 * r * Math.sin(a) ** 6 + 1.66 * r * Math.pow(Math.max(0, Math.cos(a)), 0.66), z = 1.42 * r * Math.sin(a);
  const y = 1.22 - 0.10 * r * r - 0.40 * Math.pow(r, 4) + 0.16 * Math.pow(Math.max(0, r - 0.76) / 0.24, 2) - 0.07 * Math.exp(-((z / 0.10) ** 2)) * Math.max(0, 1 - 1.5 * r);
  return [x, y, z];
};

/**
 * A firefly about 7 mm long, in millimetres: x towards its head, y up, z to its right. It stands on y = 0.
 * Only the males’ last two belly plates give light. The wing cases are lifted a little, so that they show.
 */
export function beetleShape(hairs: number): THREE.BufferGeometry {
  const position: number[] = [], part: number[] = [], at: number[] = [], index: number[] = [];
  const sheet = (f: Sheet, nu: number, nv: number, which: number | ((u: number) => number)) => {
    const start = position.length / 3;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const [u, v] = [i / nu, j / nv];
      position.push(...f(u, v));
      at.push(u, v);
      part.push(typeof which === 'number' ? which : which(u));
      if (i && j) { const o = start + i * (nv + 1) + j; index.push(o, o - 1, o - nv - 2, o, o - nv - 2, o - nv - 1); }
    }
  };
  const tube = (points: Point[], width: (t: number) => number, which: number, n = 14, sides = 8) => {
    const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.3);
    const frames = path.computeFrenetFrames(n);
    sheet((u, v) => {
      const p = path.getPoint(u), k = Math.round(u * n), a = v * 2 * Math.PI, w = width(u);
      p.addScaledVector(frames.normals[k], w * Math.cos(a)).addScaledVector(frames.binormals[k], w * Math.sin(a));
      return [p.x, p.y, p.z];
    }, n, sides, which);
  };
  const ball = (c: Point, r: Point, which: number, fine = 1) => sheet((u, v) => {
    const [a, b] = [u * Math.PI, v * 2 * Math.PI];
    return [c[0] + r[0] * Math.cos(a), c[1] + r[1] * Math.sin(a) * Math.cos(b), c[2] + r[2] * Math.sin(a) * Math.sin(b)];
  }, 18 * fine, 24 * fine, which);

  for (const side of [-1, 1]) sheet(wing(side), 60, 34, PART.wing);
  sheet(shield, 26, 44, PART.shield);
  ball([2.42, 0.66, 0], [0.46, 0.34, 0.52], PART.head);
  let leg = 0;
  for (const side of [-1, 1]) {
    ball([2.68, 0.60, side * 0.52], [0.43, 0.42, 0.42], PART.eye, 2);
    // Eleven joints in each feeler
    tube([[2.95, 0.72, side * 0.20], [3.55, 1.12, side * 0.50], [4.4, 1.28, side * 1.0], [5.3, 1.05, side * 1.55]], (t) => 0.072 * (1.05 - 0.40 * t) * (0.62 + 0.44 * Math.pow(Math.abs(Math.sin(t * 11 * Math.PI)), 0.6)), PART.feeler, 99, 7);
    // Three pairs of legs, each with a hip, a thigh that rises, a shin that comes down, and a foot of five short joints flat on the leaf
    for (const [x, reach, far] of [[1.85, 0.85, 1.7], [0.60, 0.05, 2.0], [-0.55, -0.85, 2.05]]) {
      const which = PART.leg + ++leg * 0.05;
      const [hip, knee, ankle]: Point[] = [[x, 0.40, side * 0.5], [x + reach * 0.62, 0.84, side * far * 0.72], [x + reach * 1.12, 0.09, side * far * 1.06]];
      const between = (a: Point, b: Point, t: number, up = 0): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t];
      ball(hip, [0.19, 0.17, 0.19], which);
      tube([hip, between(hip, knee, 0.5, 0.06), knee], (t) => 0.075 + 0.085 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + 0.86 * t)), 0.8), which, 16);
      ball(knee, [0.085, 0.085, 0.085], which);
      tube([knee, between(knee, ankle, 0.5, 0.05), ankle], (t) => 0.052 + 0.022 * t, which, 14);
      const toe: Point = [ankle[0] + reach * 0.36 + 0.12, 0.05, ankle[2] + side * 0.42];
      tube([ankle, between(ankle, toe, 0.5, 0.02), toe], (t) => 0.058 * (0.60 + 0.45 * Math.pow(Math.abs(Math.sin(t * 5 * Math.PI)), 0.7)), which, 40, 7);
      for (const b of [-1, 1]) tube([toe, [toe[0] + 0.07 + 0.03 * b, 0.07, toe[2] + side * 0.09 + 0.05 * b], [toe[0] + 0.11 + 0.05 * b, 0.0, toe[2] + side * 0.13 + 0.08 * b]], (t) => 0.018 * (1.1 - t), which, 5, 5);
    }
  }
  // The belly, ringed, whose last two rings are the lantern
  sheet((u, v) => {
    const a = v * 2 * Math.PI;
    const body = Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, 0.16 + u * 0.84))), 0.48);
    const ring = 1 - 0.085 * Math.pow(Math.abs(2 * ((u * 7) % 1) - 1), 5);
    return [1.3 - 5.55 * u, 0.46 + 0.36 * body * ring * Math.cos(a), 1.02 * body * ring * Math.sin(a) * (1 - 0.20 * u)];
  }, 126, 34, (u) => (u > 5 / 7 ? PART.lantern : PART.belly));

  const g = new THREE.BufferGeometry();
  const body = position.length / 3;
  // Short hairs that lie back along the wing cases and the shield
  const rng = makeRng(6);
  const [p, q, r] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0; i < hairs; i++) {
    const onWing = i % 5 > 0, side = i % 2 ? 1 : -1;
    const f = onWing ? wing(side) : shield;
    const u = 0.02 + 0.95 * rng.uniform(), v = onWing ? 0.02 + 0.97 * rng.uniform() : 0.02 + 0.96 * rng.uniform();
    p.set(...f(u, v));
    q.set(...f(u + 0.01, v)).sub(p);
    r.set(...f(u, v + (v > 0.5 ? -0.01 : 0.01))).sub(p);
    const up = q.cross(r).normalize();
    if (up.y < 0) up.negate();
    const long = 0.15 + 0.13 * rng.uniform();
    const tip = p.clone().add(new THREE.Vector3(-0.80, 0.02, (rng.uniform() - 0.5) * 0.35).addScaledVector(up, 0.42).normalize().multiplyScalar(long));
    const start = position.length / 3;
    position.push(p.x, p.y, p.z + 0.011, p.x, p.y, p.z - 0.011, tip.x, tip.y, tip.z);
    at.push(0, 0, 0, 0, 1, 0);
    part.push(PART.hair, PART.hair, PART.hair);
    index.push(start, start + 1, start + 2);
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  // A hair is lit like the skin that it grows on, which is mostly from above
  const normals = g.getAttribute('normal');
  for (let i = body; i < position.length / 3; i++) normals.setXYZ(i, 0, 1, 0);
  return g;
}

/** Where the light of the insect comes from, in the same millimetres */
export const LANTERN: Point = [-3.45, 0.42, 0];

/** The leaf they sit on, in millimetres: x along it, z across. The insects stand near y = 0. */
export const leafHigh = (x: number, z: number) => {
  const across = Math.abs(z + 6);
  return 0.045 * across - 0.0011 * (x - 6) ** 2 * 0.55 - 0.0016 * across * across + 0.16 * Math.sin(x * 0.35 + across * 0.16) - 0.25;
};
export const LEAF = { from: -76, to: 64, half: 27, middle: -6 };

export function leafShape(): THREE.BufferGeometry {
  const [nx, nz] = [150, 60];
  const position: number[] = [], index: number[] = [], at: number[] = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const u = i / nx, v = (j / nz) * 2 - 1;
    // Wider towards the viewer, so that a tall screen never sees past its edge
    const wide = (v > 0 ? 1.5 : 1) * LEAF.half * Math.pow(Math.sin(Math.PI * Math.pow(Math.max(1e-4, u), 1.12)), 0.72);
    const x = LEAF.from + (LEAF.to - LEAF.from) * u, z = LEAF.middle + wide * v;
    position.push(x, leafHigh(x, z), z);
    at.push(u, v);
    if (i && j) { const o = i * (nz + 1) + j; index.push(o, o - 1, o - nz - 2, o, o - nz - 2, o - nz - 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('aAt', new THREE.Float32BufferAttribute(at, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
