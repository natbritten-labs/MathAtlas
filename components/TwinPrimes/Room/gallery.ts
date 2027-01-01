import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FACING, HEIGHTS, SLANT } from '@/lib/twin-primes/screens';
import { HALL, LEFT, OPENING, PANE, RIGHT, sideOf } from './hall';
import { SHADERS } from './shaders';

type Look = keyof typeof SHADERS;
type Make = (look: Look, mirror: boolean, more?: THREE.ShaderMaterialParameters, own?: Record<string, THREE.IUniform>) => THREE.ShaderMaterial;

const LONG = HALL.near - HALL.far;
const MIDWAY = (HALL.near + HALL.far) / 2;

/** One bay of an arcade wall: a plain wall with a scalloped arch cut out of it */
function arcadeWall(): THREE.BufferGeometry {
  const [half, foot, top] = [HALL.bay / 2, 3.38, HALL.spring];
  const shape = new THREE.Shape();
  shape.moveTo(-half, foot);
  const [lobes, each, radius, lean] = [11, 9, 2.55, 0.1];
  for (let i = 0; i <= lobes * each; i++) {
    const t = i / (lobes * each);
    const a = Math.PI * (1 - t);
    // Two arcs that meet in a point, with cusps where the scallops join
    const reach = -lean * Math.abs(Math.cos(a)) + Math.sqrt(radius ** 2 - (lean * Math.sin(a)) ** 2);
    const r = reach - 0.17 * (1 - Math.sin(Math.PI * ((i % each) / each))) + 0.05;
    shape.lineTo(r * Math.cos(a), 3.55 + r * Math.sin(a));
  }
  shape.lineTo(half, foot);
  shape.lineTo(half, top);
  shape.lineTo(-half, top);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth: HALL.thick, bevelEnabled: false }).rotateY(Math.PI / 2);
}

/** A marble column in one piece: a square foot, a round shaft, two rows of leaves and a square top */
function column(): THREE.BufferGeometry {
  // Height, half the width, how square it is, and how far its leaves stand out (the second row sits between the first)
  const outline: [number, number, number, number][] = [
    [0, 0.47, 14, 0], [0.13, 0.47, 14, 0], [0.15, 0.44, 14, 0], [0.16, 0.42, 2, 0], [0.19, 0.45, 2, 0], [0.24, 0.455, 2, 0], [0.28, 0.42, 2, 0], [0.30, 0.365, 2, 0],
    [0.35, 0.345, 2, 0], [0.38, 0.37, 2, 0], [0.42, 0.365, 2, 0], [0.45, 0.32, 2, 0], [0.54, 0.285, 2, 0], [1.1, 0.278, 2, 0], [1.9, 0.258, 2, 0], [2.42, 0.235, 2, 0],
    [2.45, 0.275, 2, 0], [2.49, 0.285, 2, 0], [2.52, 0.27, 2, 0], [2.54, 0.24, 2, 0],
    [2.56, 0.235, 2, 0.045], [2.64, 0.245, 2, 0.058], [2.72, 0.262, 2, 0.066], [2.78, 0.285, 2, 0.085], [2.81, 0.295, 2, 0.100], [2.825, 0.285, 2, 0.070], [2.83, 0.270, 2, 0.0],
    [2.84, 0.268, 2, -0.050], [2.91, 0.295, 2, -0.066], [2.98, 0.335, 2.4, -0.085], [3.03, 0.375, 3, -0.105], [3.05, 0.375, 3, -0.060], [3.06, 0.365, 4, 0],
    [3.08, 0.42, 10, 0], [3.10, 0.45, 14, 0], [3.16, 0.455, 14, 0], [3.18, 0.43, 14, 0], [3.21, 0.44, 14, 0], [3.30, 0.495, 14, 0], [3.41, 0.50, 14, 0],
  ];
  const round = 64;
  const at: number[] = [];
  const index: number[] = [];
  outline.forEach(([y, half, square, leaf], i) => {
    for (let k = 0; k < round; k++) {
      const a = (k / round) * 2 * Math.PI;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const lobe = leaf < 0 ? Math.abs(Math.sin(4 * a)) : Math.abs(Math.cos(4 * a));
      const r = half / (Math.abs(c) ** square + Math.abs(s) ** square) ** (1 / square) + Math.abs(leaf) * lobe ** 0.7;
      at.push(r * c, y, r * s);
      if (i + 1 < outline.length) {
        const [p, q] = [i * round + k, i * round + ((k + 1) % round)];
        index.push(p, p + round, q, q, p + round, q + round);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Angles round the vault between which the sun comes in */
function opening(): [number, number] {
  const side = (a: number) => sideOf(HALL.middle + HALL.radius * Math.cos(a), HALL.spring + HALL.radius * Math.sin(a));
  let [low, high] = [0, 0];
  for (let a = 0; a < Math.PI / 2; a += 0.0005) {
    if (side(a) > OPENING) low = a;
    if (side(a) > -OPENING) high = a;
  }
  return [low, high];
}

function rib(from: number, to: number): THREE.BufferGeometry {
  const [inner, outer] = [HALL.radius - 0.30, HALL.radius + 0.1];
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, from, to, false);
  shape.lineTo(inner * Math.cos(to), inner * Math.sin(to));
  shape.absarc(0, 0, inner, to, from, true);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, { depth: 0.56, bevelEnabled: false, curveSegments: 40 }).translate(HALL.middle, HALL.spring, -0.28);
}

/** A flat strip that runs the length of the gallery, between two places in its cross-section */
function strip(a: readonly [number, number], b: readonly [number, number]): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const [n, f] = [HALL.near, HALL.far];
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, n, ...b, n, ...b, f, ...a, f], 3));
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const normal = [(a[1] - b[1]) / l, (b[0] - a[0]) / l, 0];
  g.setAttribute('normal', new THREE.Float32BufferAttribute([...normal, ...normal, ...normal, ...normal], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

/** A place at height h towards the sun, and u to the side of the sheet of light */
const at = (h: number, u: number): [number, number] => [FACING[0] * h + FACING[1] * u, FACING[1] * h - FACING[0] * u];

export function buildGallery(scene: THREE.Scene, make: Make, slides: THREE.IUniform<THREE.Vector2[]>, primes: readonly number[]) {
  const both = { side: THREE.DoubleSide };
  const add = (geometry: THREE.BufferGeometry, look: Look, order = 0, reflected = true, more: THREE.ShaderMaterialParameters = both, own = {}) => {
    const meshes = (reflected ? [false, true] : [false]).map((mirror) => {
      const mesh = new THREE.Mesh(geometry, make(look, mirror, more, own));
      mesh.frustumCulled = false;
      mesh.renderOrder = mirror ? order + 20 : order;
      scene.add(mesh);
      return mesh;
    });
    return meshes;
  };
  const repeat = (geometry: THREE.BufferGeometry, look: Look, places: THREE.Matrix4[], order = 0) => {
    for (const mirror of [false, true]) {
      const mesh = new THREE.InstancedMesh(geometry, make(look, mirror, both), places.length);
      places.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.frustumCulled = false;
      mesh.renderOrder = mirror ? order + 20 : order;
      scene.add(mesh);
    }
  };
  const bays = Array.from({ length: HALL.bays }, (_, k) => 18 - k * HALL.bay);
  const move = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);

  // --- Columns, walls and vault
  repeat(column(), 'column', bays.flatMap((z) => [move(LEFT - HALL.thick / 2, 0, z - 3), move(RIGHT + HALL.thick / 2, 0, z - 3)]), 1);
  repeat(arcadeWall(), 'arcade', bays.flatMap((z) => [move(LEFT - HALL.thick, 0, z), move(RIGHT, 0, z)]), 2);
  const [low, high] = opening();
  const curve = (from: number, to: number, steps: number) => mergeGeometries(Array.from({ length: steps }, (_, i) => {
    const [a, b] = [i, i + 1].map((k) => from + ((to - from) * k) / steps);
    const point = (t: number): [number, number] => [HALL.middle + HALL.radius * Math.cos(t), HALL.spring + HALL.radius * Math.sin(t)];
    const g = strip(point(a), point(b));
    const n = g.getAttribute('normal');
    [a, a, b, b].forEach((_, j) => { const t = j === 0 || j === 3 ? a : b; n.setXYZ(j, -Math.cos(t), -Math.sin(t), 0); });
    return g;
  }))!;
  add(mergeGeometries([curve(0, low, 10), curve(high, Math.PI, 48)])!, 'vault', 5);
  repeat(mergeGeometries([rib(0, low), rib(high, Math.PI)])!, 'rib', bays.map((z) => move(0, 0, z - 3)), 4);
  const box = (w: number, h: number, x: number, y: number) => new THREE.BoxGeometry(w, h, LONG).translate(x, y, MIDWAY);
  const lip = (u: number) => {
    const g = new THREE.BoxGeometry(1.5, 0.3, LONG);
    return g.rotateZ(Math.atan2(FACING[1], FACING[0])).translate(...at(12.9, u), MIDWAY);
  };
  add(mergeGeometries([box(0.34, 0.24, LEFT + 0.02, 6.5), box(0.34, 0.24, RIGHT - 0.02, 6.5), lip(OPENING + 0.12), lip(-OPENING - 0.12)])!, 'rib', 3);
  const back = [LEFT - HALL.thick - HALL.aisle, RIGHT + HALL.thick + HALL.aisle];
  add(mergeGeometries([
    strip([back[0], 7], [back[0], 0]), strip([back[1], 0], [back[1], 7]),
    strip([LEFT, 6.6], [back[0], 6.6]), strip([back[1], 6.6], [RIGHT, 6.6]),
  ])!, 'aisle', 6);
  add(strip(at(15.5, 5), at(15.5, -6)), 'outside', 9);
  add(strip([back[1], 0], [back[0], 0]), 'floor', 40, false, { ...both, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.SrcAlphaFactor, blendEquation: THREE.AddEquation });

  add(new THREE.PlaneGeometry(60, 40).translate(0, 0, HALL.far + 1), 'end', 9, false);

  // --- Bronze runners that carry the screens, clear of the light
  const runner = new THREE.CylinderGeometry(0.035, 0.035, 1, 8).translate(0, 0.5, 0).rotateZ(-Math.atan2(FACING[0], FACING[1]));
  const runners = bays.flatMap((z) => [1, -1].map((s) => {
    const [x, y] = at(4.7, s * (PANE.screen + 0.08));
    const m = move(x, y, z - 3 + SLANT * 9);
    return m.multiply(stretch(8.5));
  }));
  repeat(runner, 'metal', runners, 3);

  // --- The screens. The floor mirrors only the lowest.
  const screens = HEIGHTS.map((h, k) => {
    const own = { uPrime: { value: primes[k] }, uHeight: { value: h }, uSlid: { value: slides.value[k] } };
    return add(strip(at(h, -PANE.screen), at(h, PANE.screen)), 'screen', 10 - k * 0.1, k === HEIGHTS.length - 1, { ...both, alphaToCoverage: true }, own);
  });

  // --- A fountain in every tenth arch
  const bowl = new THREE.LatheGeometry([[0.001, 0], [0.62, 0], [0.62, 0.10], [0.50, 0.16], [0.20, 0.26], [0.17, 0.52], [0.26, 0.60], [0.70, 0.72], [1.02, 0.90], [1.10, 1.02], [1.07, 1.05], [1.01, 0.98], [0.5, 0.98], [0.001, 0.98]].map(([x, y]) => new THREE.Vector2(x, y)), 64);
  const fountains = [false, true].flatMap((mirror) => [0, 1, 2].map((i) => {
    const mesh = new THREE.Mesh(bowl, make('bowl', mirror, both));
    mesh.frustumCulled = false;
    mesh.renderOrder = mirror ? 20 : 0;
    scene.add(mesh);
    return { mesh, i };
  }));
  return {
    screens,
    /** The fountains stand at 24, 84, 144 and so on */
    placeFountains(base: number) {
      for (const { mesh, i } of fountains) mesh.position.set(4.5, 0, -(Math.ceil((base - 12 - 24) / 60) * 60 + 24 + 60 * i - base));
    },
  };
}

/** Stretches a runner along its own slope */
function stretch(by: number): THREE.Matrix4 {
  const turn = new THREE.Matrix4().makeRotationZ(-Math.atan2(FACING[0], FACING[1]));
  return turn.clone().multiply(new THREE.Matrix4().makeScale(1, by, 1)).multiply(turn.invert());
}
