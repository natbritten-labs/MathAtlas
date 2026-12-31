import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const tinted = (shape: THREE.BufferGeometry, tint: (x: number, y: number, z: number) => [number, number, number]) => {
  const plain = shape.index ? shape.toNonIndexed() : shape;
  const p = plain.getAttribute('position');
  const tints = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) tints.set(tint(p.getX(i), p.getY(i), p.getZ(i)), i * 3);
  plain.setAttribute('aTint', new THREE.BufferAttribute(tints, 3));
  plain.deleteAttribute('uv');
  return plain;
};

const SAILS = 10;

/** The turning part of a paper wheel, red as a poppy, on an upright axle: sails that stand aslant, with a dark heart */
export function sails(radius: number): THREE.BufferGeometry {
  const all: THREE.BufferGeometry[] = [];
  for (let i = 0; i < SAILS; i++) {
    const sail = new THREE.PlaneGeometry(1, 1, 12, 8);
    const p = sail.getAttribute('position') as THREE.BufferAttribute;
    const a = (i / SAILS) * 2 * Math.PI;
    for (let k = 0; k < p.count; k++) {
      const [u, v] = [p.getX(k) + 0.5, p.getY(k)];
      const r = 0.10 + 0.90 * u - 0.10 * u * v * v * 4;
      // Narrow at the hub and rounded at the rim, leaning over so that each shows its face and hides part of the next
      const half = 0.30 * r ** 0.75 * (1 - 0.35 * u ** 6);
      const [side, up] = [v * 2 * half * 0.93, v * 2 * half * 0.42 + 0.14 * u * u];
      p.setXYZ(k, radius * (r * Math.cos(a) - side * Math.sin(a)), radius * (r * Math.sin(a) + side * Math.cos(a)), radius * up);
    }
    sail.computeVertexNormals();
    all.push(tinted(sail, (x, y) => {
      const d = Math.hypot(x, y) / radius;
      const dark = Math.min(1, Math.max(0, (d - 0.16) / 0.16));
      // Every other sail is darker, so that its turning can be seen
      return i % 2 ? [0.03 + 0.95 * dark, 0.006 + 0.050 * dark, 0.012 + 0.018 * dark] : [0.03 + 0.42 * dark, 0.006 + 0.004 * dark, 0.012 + 0.016 * dark];
    }));
  }
  const brass = (): [number, number, number] => [0.75, 0.50, 0.20];
  all.push(tinted(new THREE.SphereGeometry(radius * 0.085, 20, 14).translate(0, 0, radius * 0.12), brass));
  all.push(tinted(new THREE.CylinderGeometry(radius * 0.035, radius * 0.035, radius * 0.4, 12).rotateX(Math.PI / 2), brass));
  return mergeGeometries(all)!;
}

export function pole(radius: number, height: number): THREE.BufferGeometry {
  return tinted(new THREE.CylinderGeometry(radius * 0.03, radius * 0.04, height, 10).rotateX(Math.PI / 2).translate(0, 0, height / 2), () => [0.30, 0.17, 0.09]);
}
