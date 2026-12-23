import * as THREE from 'three';
import { arg, isFinite2, type Complex } from '@/lib/complex/arithmetic';
import { fromSphere, toSphere, type Point } from '@/lib/complex/mobius';
import { phaseCss, type Palette } from '@/lib/complex/portrait';

/** The unit sphere painted with the phase portrait of f, ∞ at the north pole. */
export function paintedSphere(f: (z: Complex) => Complex, palette: Palette, across = 192, up = 96): THREE.Mesh {
  const positions: number[] = [];
  const colours: number[] = [];
  const index: number[] = [];
  const c = new THREE.Color();
  for (let j = 0; j <= up; j++) {
    // keep a hair away from the poles, where the phase is not defined
    const lat = -Math.PI / 2 + (Math.PI * Math.max(0.01, Math.min(up - 0.01, j))) / up;
    for (let i = 0; i <= across; i++) {
      const lon = (2 * Math.PI * i) / across;
      const p: [number, number, number] = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
      positions.push(...p);
      const z = fromSphere(p);
      const w = z === 'infinity' ? { re: 1, im: 0 } : f(z);
      c.setStyle(isFinite2(w) ? phaseCss(arg(w), palette) : '#ffffff');
      colours.push(c.r, c.g, c.b);
      if (i < across && j < up) {
        const a = j * (across + 1) + i;
        index.push(a, a + 1, a + across + 2, a, a + across + 2, a + across + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
}

/** A point of the sphere, a little above its surface. */
export const onSphere = (z: Point, lift = 1.012): THREE.Vector3 => new THREE.Vector3(...toSphere(z)).multiplyScalar(lift);

export function ball(at: THREE.Vector3, colour: THREE.ColorRepresentation, size = 0.045): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(size, 18, 12), new THREE.MeshBasicMaterial({ color: colour }));
  m.position.copy(at);
  return m;
}

/** A closed curve on the sphere thick enough to see. */
export function ringOnSphere(points: readonly Point[], colour: THREE.ColorRepresentation, radius = 0.014): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => onSphere(p)), true);
  return new THREE.Mesh(new THREE.TubeGeometry(curve, points.length * 2, radius, 8, true), new THREE.MeshBasicMaterial({ color: colour }));
}
