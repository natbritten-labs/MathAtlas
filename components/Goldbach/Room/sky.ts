import * as THREE from 'three';
import { direction, height, RAD, STARS } from '@/lib/geometry/astrolabe';

/** The sky towards the north-west after sunset in spring, from 46° north. The painting's middle faces this way. */
const LATITUDE = 46;
const TURN = 128;
const FACING = 318;

/** The brightest stars stand where they would. The small ones between them are made up. */
export function starShape(faint: number): THREE.BufferGeometry {
  const places: number[] = [];
  const looks: number[] = [];
  const [cl, sl] = [Math.cos(LATITUDE * RAD), Math.sin(LATITUDE * RAD)];
  for (const s of STARS) {
    const v = direction(s.ra, s.dec);
    const up = height(v, LATITUDE, TURN) * RAD;
    if (up < 0.01) continue;
    const turned = (TURN - s.ra) * RAD;
    const d = s.dec * RAD;
    const east = -Math.cos(d) * Math.sin(turned);
    const northward = Math.sin(d) * cl - Math.cos(d) * Math.cos(turned) * sl;
    const a = Math.atan2(east, northward) - FACING * RAD;
    places.push(Math.cos(up) * Math.sin(a), Math.sin(up), -Math.cos(up) * Math.cos(a));
    looks.push(2.2 * 10 ** (-0.20 * (s.mag - 1)), Math.min(1, Math.max(0, (s.bv + 0.1) / 1.6)), Math.random(), Math.min(9, 6.4 - 1.1 * s.mag));
  }
  for (let i = 0; i < faint; i++) {
    const a = Math.random() * 2 * Math.PI;
    const up = Math.random() ** 1.15;
    const flat = Math.sqrt(1 - up * up);
    places.push(flat * Math.sin(a), up, -flat * Math.cos(a));
    const bright = Math.random() ** 5;
    looks.push(0.24 + 1.3 * bright, Math.random() ** 2, Math.random(), 2.0 + 1.6 * bright);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(places, 3));
  g.setAttribute('aStar', new THREE.Float32BufferAttribute(looks, 4));
  return g;
}
