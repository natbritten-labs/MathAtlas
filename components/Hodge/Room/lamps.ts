import * as THREE from 'three';
import { LAMPS } from './shaders';

/** Where each long soft lamp hangs, half its width and length, how far it is rolled, its colour, and how it sways */
const PLAN: [THREE.Vector3Tuple, number, number, number, THREE.Vector3Tuple, THREE.Vector3Tuple][] = [
  [[-4.2, 6.2, 5.0], 0.20, 3.4, 0.55, [34, 25, 16], [1, 0, 0]],
  [[6.0, 3.8, 3.0], 0.16, 2.8, 0.12, [6, 15, 44], [0, 0, 1]],
  [[0.5, 6.2, -5.0], 3.4, 0.24, 0, [26, 14, 15], [1, 0, 0]],
  [[-6.3, 2.0, -1.0], 0.16, 2.4, 0, [1.6, 8.0, 13], [0, 0, 1]],
  [[2.6, 7.5, 4.5], 0.16, 2.8, -0.5, [17, 11.5, 8.6], [-1, 0, 0]],
  [[-0.5, 0.9, 8.5], 0.16, 1.7, 1.2, [4.6, 2.3, 1.5], [1, 0, 0]],
];

export function createLamps() {
  const vectors = () => Array.from({ length: LAMPS }, () => new THREE.Vector3());
  const uniforms = { uLamp: { value: vectors() }, uAcross: { value: vectors() }, uUp: { value: vectors() }, uGlow: { value: vectors() }, uDay: { value: 0 } };
  const middle = new THREE.Vector3(0, 1.3, 0), up = new THREE.Vector3(0, 1, 0), [out, a, b] = vectors();
  return {
    uniforms,
    /** Hang the lamps, all moved a little to one side */
    hang(sway: number) {
      PLAN.forEach(([at, wide, long, roll, glow, way], i) => {
        const place = uniforms.uLamp.value[i].set(...way).multiplyScalar(sway).add(out.set(...at));
        a.crossVectors(up, out.copy(place).sub(middle).normalize()).normalize();
        b.crossVectors(out, a);
        uniforms.uAcross.value[i].copy(a).multiplyScalar(Math.cos(roll)).addScaledVector(b, Math.sin(roll)).multiplyScalar(wide);
        uniforms.uUp.value[i].copy(b).multiplyScalar(Math.cos(roll)).addScaledVector(a, -Math.sin(roll)).multiplyScalar(long);
        uniforms.uGlow.value[i].set(...glow);
      });
    },
  };
}
