'use client';

import React, { useMemo, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import { Scene3D } from '@/components/ComplexAnalysis/shared/Scene3D';

export interface Orbit {
  /** x, y, z in turn. */
  points: Float32Array;
  colour: string;
  /** Red, green and blue from 0 to 1 for every point, in place of the one colour. */
  colours?: Float32Array;
}

/**
 * Orbits of a flow as lines in space, moved and scaled to fit. `shown` holds how many points of each
 * to draw; a dot marks the last one. Give a new `id` whenever the orbits change.
 */
export function OrbitScene({ orbits, id, shown, label, height = 400 }: { orbits: readonly Orbit[]; id: string; shown: RefObject<number>; label: string; height?: number }) {
  const heads = useRef<THREE.Mesh[]>([]);
  const lines = useRef<THREE.Line[]>([]);
  const fit = useMemo(() => {
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (const { points } of orbits) for (let k = 0; k < points.length; k++) {
      lo[k % 3] = Math.min(lo[k % 3], points[k]);
      hi[k % 3] = Math.max(hi[k % 3], points[k]);
    }
    const size = Math.max(...lo.map((v, i) => hi[i] - v));
    return { middle: lo.map((v, i) => (v + hi[i]) / 2), scale: size > 1e-9 ? 3.4 / size : 1 };
  }, [orbits]);

  const build = () => {
    const root = new THREE.Group();
    heads.current = [];
    lines.current = [];
    orbits.forEach(({ points, colour, colours }, k) => {
      const at = new Float32Array(points.length);
      for (let i = 0; i < points.length; i++) at[i] = (points[i] - fit.middle[i % 3]) * fit.scale;
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(at, 3));
      if (colours) geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
      const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: colours ? '#ffffff' : colour, vertexColors: !!colours, transparent: true, opacity: 0.85 }));
      line.frustumCulled = false;
      // Orbits that start as one are drawn on two sheets, a hair apart, so that neither flickers.
      line.renderOrder = -k;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: colours ? '#ffffff' : colour }));
      lines.current.push(line);
      heads.current.push(head);
      root.add(line, head);
    });
    return root;
  };
  const onFrame = () => lines.current.forEach((line, k) => {
    const at = line.geometry.getAttribute('position');
    const n = Math.max(1, Math.min(at.count, Math.round(shown.current ?? 0)));
    line.geometry.setDrawRange(0, n);
    if (at.count) heads.current[k].position.set(at.getX(n - 1), at.getY(n - 1), at.getZ(n - 1));
  });
  return <Scene3D build={build} contentKey={id} onFrame={onFrame} height={height} distance={6.4} label={label} />;
}
