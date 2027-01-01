import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { STEPS } from '@/lib/algebraic-geometry/staircase';
import { TOWER } from './shaders';

const { wall, top, bays, shaft, half, sill, spring } = TOWER;
const WIDE = wall * Math.tan(Math.PI / bays);
const DEEP = 0.2;

/** Both halves of every step: one block, shaped and lifted on the way to the screen */
export function createSteps(): THREE.InstancedBufferGeometry {
  const block = new THREE.BoxGeometry(2, 1, 1).translate(0, 0.5, 0.5);
  const steps = new THREE.InstancedBufferGeometry();
  steps.index = block.index;
  steps.setAttribute('position', block.attributes.position);
  steps.setAttribute('normal', block.attributes.normal);
  const which: number[] = [];
  for (let k = 0; k <= STEPS; k++) which.push(k, 1, k, -1);
  steps.setAttribute('aStep', new THREE.InstancedBufferAttribute(new Float32Array(which), 2));
  steps.instanceCount = which.length / 2;
  return steps;
}

/** A column one unit high, with a small ball on it */
export function createShaft(): THREE.BufferGeometry {
  const column = new THREE.CylinderGeometry(shaft, shaft, 1, 40, 24, true).translate(0, 0.5, 0);
  const ball = new THREE.SphereGeometry(shaft * 1.35, 40, 24).translate(0, 1.0002 + shaft * 1.0, 0);
  return mergeGeometries([column, ball]);
}

const plain = (g: THREE.BufferGeometry) => { const flat = g.index ? g.toNonIndexed() : g; flat.deleteAttribute('uv'); return flat; };
/** The same piece in every bay of the wall. In a bay x runs along the wall, and z towards the middle. */
function round(piece: THREE.BufferGeometry): THREE.BufferGeometry {
  return mergeGeometries(Array.from({ length: bays }, (_, i) => piece.clone().translate(0, 0, -wall).rotateY(i * 2 * Math.PI / bays)));
}
/** The wall with its windows, and the glass in them */
export function createWall(): { stone: THREE.BufferGeometry; glass: THREE.BufferGeometry } {
  const face = new THREE.Shape([[-WIDE, 0], [WIDE, 0], [WIDE, top], [-WIDE, top]].map(([x, y]) => new THREE.Vector2(x, y)));
  const arch = (r: number, low: number) => {
    const p = new THREE.Path();
    p.moveTo(-r, low);
    p.lineTo(r, low);
    p.lineTo(r, spring);
    p.absarc(0, spring, r, 0, Math.PI, false);
    p.closePath();
    return p;
  };
  const filled = (r: number, low: number) => new THREE.Shape(arch(r, low).getPoints(20));
  face.holes.push(arch(half, sill));
  // A moulding round the window stands a little proud of the wall
  const trim = filled(half + 0.055, sill - 0.05);
  trim.holes.push(arch(half, sill));
  const box = (w: number, h: number, d: number, x: number, y: number, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z + d / 2);
  const parts = [
    new THREE.ExtrudeGeometry(face, { depth: DEEP, bevelEnabled: false, curveSegments: 20 }).translate(0, 0, -DEEP),
    new THREE.ExtrudeGeometry(trim, { depth: 0.03, bevelEnabled: false, curveSegments: 20 }),
    box(2 * half + 0.18, 0.045, 0.07, 0, sill - 0.095),
    box(2 * WIDE, 0.14, 0.05, 0, 0),
    box(2 * WIDE, 0.035, 0.075, 0, 0.14),
    box(2 * WIDE, 0.05, 0.05, 0, 0.44),
    box(2 * WIDE, 0.16, 0.06, 0, 2.62),
    box(2 * WIDE, 0.05, 0.13, 0, 2.78),
  ];
  for (const s of [-1, 1]) {
    const x = s * (WIDE - 0.045);
    parts.push(box(0.11, 2.5, 0.055, x, 0.12), box(0.15, 0.06, 0.09, x, 2.5), box(0.15, 0.16, 0.085, x, 0), box(0.13, 0.03, 0.075, x, 0.16));
  }
  return { stone: round(mergeGeometries(parts.map(plain))), glass: round(plain(new THREE.ShapeGeometry(filled(half + 0.01, sill - 0.01), 20).translate(0, 0, -DEEP + 0.02))) };
}
