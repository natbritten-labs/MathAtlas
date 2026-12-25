import * as THREE from 'three';
import type { V3 } from '@/lib/electromagnetism/vec';
import { INK } from '../shared/kit';

/** A globe of radius 1 with its magnetic axis along z, ruled every 30 degrees of magnetic latitude and longitude. */
export function makeEarth(): THREE.Group {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.MeshStandardMaterial({ color: '#1d4e89', emissive: '#0b1f3f', roughness: 0.85 })));
  const pts: number[] = [];
  const R = 1.003;
  const put = (lat: number, lon: number) => pts.push(R * Math.cos(lat) * Math.cos(lon), R * Math.cos(lat) * Math.sin(lon), R * Math.sin(lat));
  const D = Math.PI / 180;
  for (let lat = -60; lat <= 60; lat += 30)
    for (let i = 0; i < 72; i++) {
      put(lat * D, 5 * i * D);
      put(lat * D, 5 * (i + 1) * D);
    }
  for (let lon = 0; lon < 360; lon += 30)
    for (let i = -18; i < 18; i++) {
      put(5 * i * D, lon * D);
      put(5 * (i + 1) * D, lon * D);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#93c5fd', transparent: true, opacity: 0.35 })));
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.7, 8), new THREE.MeshBasicMaterial({ color: INK.B }));
  axis.rotation.x = Math.PI / 2;
  g.add(axis);
  return g;
}

/** The dipole field line that crosses the equator L Earth radii out, at a longitude. */
export function dipoleLine(L: number, lon: number, n = 60): V3[] {
  const top = Math.acos(Math.sqrt(1 / L));
  return Array.from({ length: n + 1 }, (_, i) => {
    const lat = ((2 * i) / n - 1) * top;
    const r = L * Math.cos(lat) ** 2;
    return [r * Math.cos(lat) * Math.cos(lon), r * Math.cos(lat) * Math.sin(lon), r * Math.sin(lat)];
  });
}
