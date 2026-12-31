import * as THREE from 'three';
import { screenFiller } from '@/components/shared/room/stage';
import { RATIO } from '@/lib/set-theory/gates';
import { ferns, forest, HIGHEST, LOWEST, mountain } from './land';
import { cellOf, createNames, greatCellOf, SUMMIT_CELL } from './names';
import { frameAt, LOG, onPath, ROW, scaleAt, TURN } from './path';
import * as glsl from './shaders';
import { cedarShape, farCedarShape, fernShape, gateShape, GREAT, GREAT_LAMP, greatShape, LAMP } from './solids';

/** Where a gate stands, in rows along the path */
export const wOf = (row: number, step: number) => row + Math.log(1 - (1 - RATIO) * (1 - RATIO ** step)) / LOG;
const gapAt = (step: number) => ROW * (1 - RATIO) * RATIO ** step;
/** Gates and their lanterns grow thin where they crowd together. The shaders have the same rule. */
const slim = (step: number): [number, number] => [Math.min(1, gapAt(step) * 1.4), Math.min(1, 0.22 + gapAt(step) * 0.9, gapAt(step) * 2.6)];

/** Gates drawn in a row: the last are a few millimetres apart, or far less than a pixel in the rows seen from afar */
const [FINE_STEPS, PLAIN_STEPS] = [78, 56];
/** How large the gate at the summit is, and which way it faces: towards the resting eye, a little turned */
const SUMMIT_SIZE = 4.6;
export const SUMMIT_TOP = 3.4 * SUMMIT_SIZE;
const SUMMIT_ROW = 311; // any row far above those drawn
const SUMMIT_WAY = 8 * (Math.PI / 180);

/** The mountain, its trees, gates and lanterns, and the sky */
export function createPlace(scene: THREE.Scene, small: boolean) {
  const uniforms = {
    uTime: { value: 0 }, uPixel: { value: 1e-3 }, uView: { value: 1 }, uHaze: { value: 0.02 }, uFloor: { value: new THREE.Vector2(-60, 5) },
    uFirst: { value: 0 }, uPaired: { value: -1 }, uDusk: { value: 1 }, uHigh: { value: 1 }, uBand: { value: new THREE.Vector2(0, -1) }, uTurned: { value: new THREE.Vector2(1, 0) },
    uRows: { value: 900 }, uPulse: { value: -9 }, uUnproject: { value: new THREE.Matrix4() },
  };
  const reach = small ? 28 : 52;
  /** Fine things are drawn within `reach` metres of the eye, plain ones beyond, and ferns nearer still */
  const range = (metres: number, fine: 0 | 1 | 2) => ({ value: new THREE.Vector2(metres, fine) });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };

  const sky = screenFiller(new THREE.ShaderMaterial({ vertexShader: glsl.SKY_VERTEX, fragmentShader: glsl.SKY_FRAGMENT, uniforms, depthTest: true, depthWrite: false, depthFunc: THREE.LessEqualDepth }));
  sky.renderOrder = 5;
  scene.add(sky);
  add(mountain(small), new THREE.ShaderMaterial({ vertexShader: glsl.GROUND_VERTEX, fragmentShader: glsl.GROUND_FRAGMENT, uniforms }));

  // ---- gates
  const names = createNames(small);
  const gateMaterial = (great: boolean, near: { value: THREE.Vector2 }) => new THREE.ShaderMaterial({
    vertexShader: glsl.GATE_VERTEX, fragmentShader: glsl.GATE_FRAGMENT,
    defines: {
      SIZE: (great ? GREAT : 1).toFixed(3), GREAT_ONE: great ? '1.0' : '0.0', LAMP_HIGH: (great ? GREAT_LAMP.high : LAMP).toFixed(3), LAMP_OUT: (great ? GREAT_LAMP.out : 0).toFixed(3),
      BOARD: great ? '1.18' : '1.61',
    },
    uniforms: { ...uniforms, uNear: near, uNames: { value: (great ? names.great : names.plain).texture }, uCells: { value: (great ? names.great : names.plain).cells } },
  });
  const stand = (geometry: THREE.InstancedBufferGeometry, material: THREE.Material, gates: { row: number; step: number; cell: number }[], great: boolean) => {
    const [gate, foot, thin]: number[][] = [[], [], []];
    for (const { row, step, cell } of gates) {
      const w = wOf(row, step);
      const p = onPath(w);
      gate.push(w, row, step, cell);
      foot.push(p.x, p.y, p.z, scaleAt(row) * (great ? GREAT : 1));
      const { ahead } = frameAt(w);
      thin.push(...(great ? [1, 1] : slim(step)), ahead.x, ahead.z);
    }
    if (great) {
      gate.push(SUMMIT_ROW, 1e4, 0, SUMMIT_CELL);
      foot.push(0, -1, 0, SUMMIT_SIZE);
      thin.push(1, 1, 1, 0);
    }
    geometry.setAttribute('aGate', new THREE.InstancedBufferAttribute(new Float32Array(gate), 4));
    geometry.setAttribute('aFoot', new THREE.InstancedBufferAttribute(new Float32Array(foot), 4));
    geometry.setAttribute('aSlim', new THREE.InstancedBufferAttribute(new Float32Array(thin), 4));
    geometry.instanceCount = foot.length / 4;
    return add(geometry, material);
  };
  const rows = Array.from({ length: HIGHEST - LOWEST }, (_, i) => i + LOWEST);
  const steps = (count: number) => Array.from({ length: count }, (_, i) => i);
  // Gate 0 is an ordinary gate, and every other first gate of a row is a great one. Both are made, and `uFirst` chooses.
  stand(gateShape(true), gateMaterial(false, range(reach, 1)), [-1, 0, 1].flatMap((row) => steps(FINE_STEPS).map((step) => ({ row, step, cell: cellOf(row, step) }))), false);
  stand(gateShape(false), gateMaterial(false, range(reach, 0)), rows.flatMap((row) => steps(PLAIN_STEPS).map((step) => ({ row, step, cell: -1 }))), false);
  const great = stand(greatShape(), gateMaterial(true, range(reach, 2)), rows.map((row) => ({ row, step: 0, cell: greatCellOf(row) })), true);

  // ---- lanterns as points of light
  const [at, lamp]: number[][] = [[], []];
  for (const row of rows) for (const step of steps(FINE_STEPS)) {
    const w = wOf(row, step);
    const p = onPath(w);
    const size = scaleAt(row);
    at.push(p.x, p.y + LAMP * size, p.z);
    lamp.push(0.14 * size * slim(step)[1], row, step, 0);
    if (step) continue;
    const { out } = frameAt(w);
    for (const side of [-1, 1]) {
      const far = side * GREAT_LAMP.out * GREAT * size;
      at.push(p.x + out.x * far, p.y + GREAT_LAMP.high * GREAT * size, p.z + out.z * far);
      lamp.push(0.19 * GREAT * size, row, 0, 1);
    }
  }
  const sparks = new THREE.BufferGeometry();
  sparks.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  sparks.setAttribute('aLamp', new THREE.Float32BufferAttribute(lamp, 4));
  const points = new THREE.Points(sparks, new THREE.ShaderMaterial({
    vertexShader: glsl.SPARK_VERTEX, fragmentShader: glsl.SPARK_FRAGMENT, uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  points.frustumCulled = false;
  points.renderOrder = 9;
  scene.add(points);

  // ---- trees and ferns
  const grow = (geometry: THREE.InstancedBufferGeometry, [foot, spot, way]: number[][], vertexShader: string, fragmentShader: string, near: { value: THREE.Vector2 }, cut: boolean) => {
    geometry.setAttribute('aFoot', new THREE.InstancedBufferAttribute(new Float32Array(foot), 4));
    geometry.setAttribute('aSpot', new THREE.InstancedBufferAttribute(new Float32Array(spot), 4));
    geometry.setAttribute('aWay', new THREE.InstancedBufferAttribute(new Float32Array(way), (4 * way.length) / foot.length));
    geometry.instanceCount = foot.length / 4;
    return add(geometry, new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...uniforms, uNear: near }, side: cut ? THREE.DoubleSide : THREE.FrontSide, alphaToCoverage: cut }));
  };
  const trees = forest(small);
  grow(cedarShape(), trees.near, glsl.TREE_VERTEX, glsl.TREE_FRAGMENT, range(reach, 1), true);
  grow(farCedarShape(small ? 6 : 8, small ? 7 : 10), trees.far, glsl.TREE_VERTEX, glsl.TREE_FRAGMENT, range(reach, 0), true);
  grow(fernShape(), ferns(small), glsl.FERN_VERTEX, glsl.FERN_FRAGMENT, range(small ? 16 : 26, 1), true);

  return {
    uniforms,
    /** Draw the world as it is after this many rows. Only the summit gate is not the same after every row. */
    from(first: number) {
      names.from(first);
      const [gate, foot, slimmed] = ['aGate', 'aFoot', 'aSlim'].map((name) => great.geometry.getAttribute(name) as THREE.InstancedBufferAttribute);
      const last = gate.count - 1;
      const grown = first < 80 ? scaleAt(-first) : 0;
      gate.setX(last, SUMMIT_ROW);
      foot.setXYZW(last, 0, -grown, 0, SUMMIT_SIZE * grown);
      const way = SUMMIT_WAY - first * TURN;
      slimmed.setXYZW(last, 1, 1, Math.cos(way), -Math.sin(way));
      slimmed.needsUpdate = gate.needsUpdate = foot.needsUpdate = true;
    },
    dispose() { names.dispose(); },
  };
}

/** The lantern of a gate, or the middle of a great gate's two */
export function lampPlace(row: number, step: number, great: boolean): THREE.Vector3 {
  const p = onPath(wOf(row, step));
  return p.setY(p.y + scaleAt(row) * (great ? GREAT * GREAT_LAMP.high : LAMP));
}
