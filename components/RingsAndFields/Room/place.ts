import * as THREE from 'three';
import type { Sun } from './light';
import { BRONZE, FLOOR, ROD, STONE, WALL } from './shaders';
import { HIGH, INNER, OUTER, THICK } from './stringing';

/** Height of the line about which the sculpture turns over */
export const AXIS = 1.52;
const BASE = 0.13, REACH = 1.235;

/** The room, the turntable, and the bronze that holds the threads */
export function createPlace(scene: THREE.Scene, sun: Sun) {
  const paint = (p: { vertexShader: string; fragmentShader: string }) => new THREE.ShaderMaterial({ ...p, uniforms: sun.shared });
  const add = (to: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material) => { const mesh = new THREE.Mesh(g, m); to.add(mesh); return mesh; };
  const wall = paint(WALL), bronze = paint(BRONZE), rod = paint(ROD);

  add(scene, new THREE.PlaneGeometry(26, 20).rotateX(-Math.PI / 2).translate(2, 0, 5.6), paint(FLOOR));
  // The far wall, with a tall doorway to another room
  const far = new THREE.Shape([[-11, 0], [-11, 9], [15, 9], [15, 0]].map(([x, y]) => new THREE.Vector2(x, y)));
  add(scene, new THREE.ShapeGeometry(far).translate(0, 0, -4.4), wall);

  const stand = new THREE.Group(), body = new THREE.Group();
  scene.add(stand);
  body.position.y = AXIS;
  stand.add(body);

  const disc = (r: number, h: number, soft: number) => new THREE.LatheGeometry([[0, h], [r - soft, h], [r - soft * 0.3, h - soft * 0.3], [r, h - soft], [r, 0]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 160);
  sun.stop(add(stand, disc(1.52, BASE, 0.012), paint(STONE)));

  // Each ring is a bar with rounded edges
  const bar: THREE.Vector2[] = [], round = 0.011, mid = (INNER + OUTER) / 2, half = (OUTER - INNER) / 2;
  for (const [x, y] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) {
    for (let i = 0; i <= 5; i++) {
      const a = Math.atan2(y, x) + (i / 5 - 0.5) * (Math.PI / 2);
      bar.push(new THREE.Vector2(mid + x * (half - round) + round * Math.cos(a), y * (THICK - round) + round * Math.sin(a)));
    }
  }
  bar.push(bar[0].clone());
  for (const y of [HIGH, -HIGH]) {
    const ring = add(body, new THREE.LatheGeometry(bar, 256), bronze);
    ring.position.y = y;
    sun.stop(ring);
  }
  const upright = (to: THREE.Object3D, x: number, from: number, until: number, r: number, thin = r) => sun.stop(add(to, new THREE.CylinderGeometry(thin, r, until - from, 20).translate(x, (from + until) / 2, 0), rod));
  for (const side of [-1, 1]) {
    // Two rods hold the rings apart, and turn in the heads of two posts
    upright(body, side * (OUTER - 0.022), -HIGH, HIGH, 0.012);
    sun.stop(add(body, new THREE.CylinderGeometry(0.014, 0.014, 0.10, 16).rotateZ(Math.PI / 2).translate(side * (REACH - 0.035), 0, 0), rod));
    upright(stand, side * REACH, BASE, AXIS, 0.021, 0.013);
    sun.stop(add(stand, new THREE.SphereGeometry(0.030, 24, 16).translate(side * REACH, AXIS, 0), rod));
    upright(stand, side * REACH, BASE, BASE + 0.016, 0.055, 0.050);
  }
  return { stand, body };
}
