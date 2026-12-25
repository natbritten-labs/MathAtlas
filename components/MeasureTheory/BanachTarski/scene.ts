import * as THREE from 'three';
import type { Vec } from '@/lib/measure-theory/freegroup';

/** What the ball demos share: the globe, its scale, and a colour for each of the four letters. */
export const R = 1.5;
export const LETTER = ['a', 'a⁻¹', 'b', 'b⁻¹'] as const;
export const LETTER_INK = ['#fb7185', '#a78bfa', '#38bdf8', '#fbbf24'] as const;

/** A starting point on no axis of a short word. */
export const START: Vec = (() => {
  const v = [0.62, -0.55, 0.38];
  const n = Math.hypot(...v);
  return [v[0] / n, v[1] / n, v[2] / n];
})();

export const place = ([x, y, z]: Vec, lift = 1) => new THREE.Vector3(x, y, z).multiplyScalar(R * lift);

/** A dark ball with its two axes and a few circles, so that its turning can be seen. */
export function globe(): THREE.Group {
  const root = new THREE.Group();
  root.add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.995, 48, 32), new THREE.MeshStandardMaterial({ color: '#1a2340', roughness: 0.9 })));
  const thin = new THREE.LineBasicMaterial({ color: '#64748b', transparent: true, opacity: 0.35 });
  const ring = (f: (t: number) => [number, number, number]) => root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 97 }, (_, i) => new THREE.Vector3(...f((i * Math.PI) / 48)).multiplyScalar(R))), thin));
  for (const h of [-0.6, 0, 0.6]) {
    const r = Math.sqrt(1 - h * h);
    ring((t) => [r * Math.cos(t), r * Math.sin(t), h]);
    ring((t) => [h, r * Math.cos(t), r * Math.sin(t)]);
  }
  const axis = (to: THREE.Vector3, colour: string) => root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([to.clone().negate(), to]), new THREE.LineBasicMaterial({ color: colour })));
  axis(new THREE.Vector3(0, 0, R * 1.25), LETTER_INK[0]);
  axis(new THREE.Vector3(R * 1.25, 0, 0), LETTER_INK[2]);
  return root;
}
