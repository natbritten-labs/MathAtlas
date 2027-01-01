import * as THREE from 'three';
import type { Sun } from './light';
import { BALL, FLOOR, GLAZE, HANK, IRON, MOTES, REEL, RING, WALL, WILLOW, WOOD, BRASS } from './shaders';
import { basketShape, hankShape, potShape, reelShape, ringShape, saddleShape, shearsShape, spoolEnd } from './shapes';

const DARK = new THREE.Color(0.06, 0.05, 0.045);
const MADDERS: [number, number, number][] = [[0.80, 0.50, 0.36], [0.74, 0.25, 0.13], [0.60, 0.085, 0.035], [0.27, 0.030, 0.020]];
const INDIGOS: [number, number, number][] = [[0.46, 0.60, 0.70], [0.16, 0.30, 0.50], [0.045, 0.11, 0.30], [0.014, 0.030, 0.105]];
const CREAM: [number, number, number] = [0.74, 0.64, 0.47];

/** A dyer's workshop in the morning, with the ring of the loom on its foot in the middle */
export function createWorkshop(scene: THREE.Scene, sun: Sun, small: boolean) {
  type Paint = { vertexShader: string; fragmentShader: string };
  const paint = (p: Paint, rgb: [number, number, number]) => new THREE.ShaderMaterial({ ...p, side: THREE.DoubleSide, uniforms: { ...sun.shared, uColour: { value: new THREE.Color(...rgb) } } });
  const put = (g: THREE.BufferGeometry, m: THREE.Material, [x, y, z]: number[], home: THREE.Object3D = scene, stops = true) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    home.add(mesh);
    if (stops) sun.stop(mesh, DARK);
    return mesh;
  };
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

  put(new THREE.PlaneGeometry(14, 6), paint(WALL, [0.80, 0.755, 0.675]), [0, 0.6, -1.12], scene, false);
  put(new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), paint(FLOOR, [0.17, 0.098, 0.055]), [0, -1.42, 4.6], scene, false);
  const oak = paint(WOOD, [0.115, 0.064, 0.034]), old = paint(WOOD, [0.34, 0.205, 0.108]), ash = paint(WOOD, [0.66, 0.475, 0.285]);
  put(box(14, 0.10, 0.03), old, [0, -1.37, -1.1], scene, false);

  // A heavy beam under the ceiling, with a rail of wooden pegs for the yarn
  const roof = new THREE.Group();
  scene.add(roof);
  put(box(14, 2.4, 0.34), oak, [0, 1.2, -0.95], roof, false);

  // Hanks from pale to dark, one family of dye on each side
  const hanks = [hankShape(1.16, 2.8), hankShape(1.03, 2.5)];
  const row = (x: number, step: number, dyes: [number, number, number][]) => dyes.forEach((dye, i) => {
    const m = put(hanks[i % 2], paint(HANK, dye), [x + i * step, -0.075, -0.73], roof);
    m.rotation.set(0, 0.6 + i * 1.3, 0.012 * (i % 2 ? 1 : -1));
    put(new THREE.CylinderGeometry(0.013, 0.016, 0.2, 10).rotateX(Math.PI / 2), ash, [x + i * step, -0.045, -0.72], roof);
  });
  row(-2.62, 0.25, INDIGOS);
  row(1.86, 0.25, MADDERS);

  // A bench on each side
  for (const side of [-1, 1]) {
    const x = side * 2.6;
    put(box(1.9, 0.055, 0.50), old, [x, -0.74, -0.80]);
    for (const leg of [-0.82, 0.82]) put(box(0.07, 0.62, 0.36), old, [x + leg, -1.08, -0.80]);
  }
  const top = -0.712;
  const basket = put(basketShape(), paint(WILLOW, [0.47, 0.29, 0.13]), [-2.22, top, -0.78]);
  basket.scale.setScalar(0.92);
  const ball = new THREE.SphereGeometry(1, 40, 28);
  ([[-2.34, 0.30, -0.72, 0.135, INDIGOS[2]], [-2.08, 0.30, -0.74, 0.14, MADDERS[2]], [-2.21, 0.36, -0.90, 0.145, CREAM], [-2.20, 0.245, -0.60, 0.12, INDIGOS[1]], [-1.78, 0.105, -0.70, 0.105, MADDERS[1]]] as [number, number, number, number, [number, number, number]][])
    .forEach(([x, y, z, r, dye], i) => { const m = put(ball, paint(BALL, dye), [x, top + y, z]); m.scale.setScalar(r); m.rotation.set(i, i * 2, 0.5); });

  const [end, reel] = [spoolEnd(), reelShape()];
  ([[1.80, 0, -0.68, CREAM], [2.02, 0, -0.80, INDIGOS[2]], [1.91, 0.24, -0.75, MADDERS[2]]] as [number, number, number, [number, number, number]][]).forEach(([x, y, z, dye]) => {
    put(end, ash, [x, top + y, z]);
    put(reel, paint(REEL, dye), [x, top + y + 0.03, z]);
    put(end, ash, [x, top + y + 0.205, z]);
  });
  put(potShape(), paint(GLAZE, [0.40, 0.022, 0.014]), [2.42, top, -0.74]);
  put(potShape(), paint(GLAZE, [0.008, 0.016, 0.060]), [2.84, top, -0.80]);
  put(shearsShape(), paint(IRON, [0.075, 0.072, 0.075]), [1.58, 0.42, -1.07]).rotation.z = 0.05;

  // ---- the loom
  const stand = new THREE.Group(), tilt = new THREE.Group(), wheel = new THREE.Group();
  scene.add(stand);
  stand.add(tilt);
  tilt.add(wheel);
  put(ringShape(), paint(RING, [0.86, 0.64, 0.385]), [0, 0, 0], wheel);
  put(saddleShape(), ash, [0, 0, 0], stand);
  put(new THREE.CylinderGeometry(0.46, 0.49, 0.09, 64), ash, [0, -1.355, -0.08], stand);
  put(new THREE.CylinderGeometry(0.475, 0.475, 0.014, 64), paint(BRASS, [0.74, 0.50, 0.20]), [0, -1.392, -0.08], stand, false);

  // ---- dust in the light
  const COUNT = small ? 90 : 190, at = new Float32Array(COUNT * 3), seed = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const r = (k: number) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
    at.set([-2.9 + 5.4 * r(1), -1.3 + 2.5 * r(2), -0.7 + 2.6 * r(3)], i * 3);
    seed[i] = r(4);
  }
  const dust = new THREE.BufferGeometry();
  dust.setAttribute('position', new THREE.BufferAttribute(at, 3));
  dust.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const dots = { value: 20 };
  const motes = new THREE.Points(dust, new THREE.ShaderMaterial({ ...MOTES, uniforms: { ...sun.shared, uDots: dots }, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }));
  motes.frustumCulled = false;
  scene.add(motes);

  return { roof, stand, tilt, wheel, dots };
}
