import * as THREE from 'three';
import type { V3 } from '@/lib/electromagnetism/vec';
import { INK } from '../shared/kit';
import { makeArrow3 } from '../shared/Stage3';

/**
 * The machine that is both a motor and a generator: coils on a shaft along y, between two poles
 * whose field runs along x, with brushes at the near end. `angle` is measured between the field and
 * the way the first coil faces.
 */
const R = 1.15;
const HALF = 1.35;
const BEADS = 18;
const FRONT = -2.35;

export interface Machine {
  set(s: { angle: number; coils: number; coil: number; amps: number; push: number; commutator: boolean; flow: number }): void;
  /** Where the crank handle is, when there is one. */
  handle(angle: number): V3;
}

export function makeMachine(scene: THREE.Scene, crank: boolean): Machine {
  const std = (color: string, extra: object = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, ...extra });
  const copper = std('#c98a4b', { metalness: 0.5 });
  const steel = std('#94a3b8', { metalness: 0.5 });
  const rod = (from: V3, to: V3, r: number, m: THREE.Material) => {
    const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, a.distanceTo(b), 14), m);
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize());
    return mesh;
  };
  // Curved pole pieces: north on the −x side, so that the field runs towards +x.
  for (const [side, colour] of [[-1, INK.B], [1, '#e2e8f0']] as const) {
    const shape = new THREE.Shape();
    const [r0, r1, a] = [1.42, 2.15, 0.95];
    shape.absarc(0, 0, r1, -a, a, false);
    shape.absarc(0, 0, r0, a, -a, true);
    const pole = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 2 * HALF, bevelEnabled: false, curveSegments: 32 }), std(colour, { transparent: true, opacity: 0.55 }));
    // The shape lies in x–z once its extrusion is laid along y.
    const g = new THREE.Group();
    pole.rotation.x = Math.PI / 2;
    pole.position.y = HALF;
    g.add(pole);
    if (side < 0) g.rotation.z = Math.PI;
    if (side < 0) pole.position.y = HALF;
    scene.add(g);
  }
  // Field lines across the gap.
  for (const z of [-0.6, 0, 0.6])
    for (const y of [-0.9, 0, 0.9]) {
      const a = makeArrow3('#1f8f82', 0.012);
      a.set([-1.35, y, z], [2.7, 0, 0]);
      scene.add(a.group);
    }
  const rotor = new THREE.Group();
  scene.add(rotor);
  rotor.add(rod([0, FRONT - 0.5, 0], [0, HALF + 0.7, 0], 0.09, steel));
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.14, 40), steel);
  wheel.position.y = HALF + 0.55;
  rotor.add(wheel);
  const spot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  spot.position.set(0.4, HALF + 0.64, 0);
  rotor.add(spot);
  if (crank) {
    rotor.add(rod([0, FRONT - 0.5, 0], [0, FRONT - 0.5, 1.25], 0.08, steel), rod([0, FRONT - 0.5, 1.25], [0, FRONT - 1.05, 1.25], 0.13, std('#f8fafc')));
  }
  const windings = new THREE.Group();
  rotor.add(windings);
  let coilsMade = 0;
  let ringed: boolean | null = null;
  let loops: { group: THREE.Group; tone: THREE.MeshStandardMaterial }[] = [];
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 12, 8), new THREE.MeshBasicMaterial({ color: INK.current }), BEADS);
  beads.frustumCulled = false;
  scene.add(beads);
  const arrows = [makeArrow3(INK.force, 0.045), makeArrow3(INK.force, 0.045)];
  scene.add(...arrows.map((a) => a.group));
  for (const x of [-1, 1]) {
    const brush = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.16), std('#1f2937'));
    brush.position.set(x * 0.4, FRONT + 0.25, 0);
    scene.add(brush, rod([x * 0.5, FRONT + 0.25, 0], [x * 1.2, FRONT + 0.25, -1.7], 0.035, copper));
  }
  const build = (n: number, commutator: boolean) => {
    for (const o of [...windings.children]) {
      o.traverse((q) => {
        if (q instanceof THREE.Mesh) {
          q.geometry.dispose();
          (q.material as THREE.Material).dispose();
        }
      });
      windings.remove(o);
    }
    loops = Array.from({ length: n }, (_, j) => {
      const group = new THREE.Group();
      const tone = std('#c98a4b', { metalness: 0.4, emissive: INK.current, emissiveIntensity: 0 });
      // Each coil a little inside the one before, so that they pass one another.
      const r = R - 0.02 * j;
      const y1 = HALF - 0.05 * j;
      const y0 = -HALF + 0.05 * j;
      for (const [a, b] of [[[0, y0, r], [0, y1, r]], [[0, y1, r], [0, y1, -r]], [[0, y1, -r], [0, y0, -r]], [[0, y0, -r], [0, y0, -0.24]], [[0, y0, -0.24], [0, FRONT + 0.4, -0.24]], [[0, y0, r], [0, y0, 0.24]], [[0, y0, 0.24], [0, FRONT + 0.4, 0.24]]] as [V3, V3][]) group.add(rod(a, b, 0.055, tone));
      windings.add(group);
      return { group, tone };
    });
    if (commutator) {
      for (let k = 0; k < 2 * n; k++) {
        const gap = 0.12 / n;
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 24, 1, false, (k * Math.PI) / n - Math.PI / (2 * n) + gap, Math.PI / n - 2 * gap), std(k % 2 ? '#d9a066' : '#b87333', { metalness: 0.6, side: THREE.DoubleSide }));
        bar.position.y = FRONT + 0.25;
        windings.add(bar);
      }
    } else
      for (const y of [0.1, 0.4]) {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 32), std('#d9a066', { metalness: 0.6 }));
        ring.position.y = FRONT + y;
        windings.add(ring);
      }
    coilsMade = n;
    ringed = commutator;
  };
  const m = new THREE.Matrix4();
  return {
    handle: (angle) => [-1.25 * Math.sin(angle), FRONT - 0.9, 1.25 * Math.cos(angle)],
    set({ angle, coils, coil, amps, push, commutator, flow }) {
      if (coils !== coilsMade || commutator !== ringed) build(coils, commutator);
      // Turning from x towards z is a negative turn about y.
      rotor.rotation.y = -angle;
      const lean = (coil * Math.PI) / coils;
      loops.forEach((l, j) => {
        l.group.rotation.y = (j * Math.PI) / coils;
        l.tone.emissiveIntensity = j === coil ? Math.min(0.5, Math.abs(amps) * 0.25) : 0;
      });
      const a = angle - lean;
      const side: V3 = [-Math.sin(a), 0, Math.cos(a)];
      // Current round the active coil, along its four sides.
      const r = R - 0.02 * coil;
      const l = HALF - 0.05 * coil;
      const total = 4 * r + 4 * l;
      beads.visible = Math.abs(amps) > 0.02;
      for (let k = 0; k < BEADS; k++) {
        let s = ((((k / BEADS + flow) % 1) + 1) % 1) * total;
        let [y, q] = [0, 0];
        if (s < 2 * l) [y, q] = [-l + s, r];
        else if ((s -= 2 * l) < 2 * r) [y, q] = [l, r - s];
        else if ((s -= 2 * r) < 2 * l) [y, q] = [l - s, -r];
        else [y, q] = [-l, -r + (s - 2 * l)];
        beads.setMatrixAt(k, m.makeTranslation(side[0] * q, y, side[2] * q));
      }
      beads.instanceMatrix.needsUpdate = true;
      // The push on the two long sides is straight up and straight down.
      arrows.forEach((arrow, k) => {
        const e = k ? -1 : 1;
        arrow.set([side[0] * r * e, 0, side[2] * r * e], [0, 0, e * push]);
      });
    },
  };
}
