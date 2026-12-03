'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { axesGroup, clearGroup, contourSegments, lineFromPoints, surfaceGeometry, surfaceMaterial, textSprite, tubeFromPoints, useThreeScene } from '@/components/Calculus/shared/three';
import type { Matrix } from '@/lib/linear-algebra/dense';
import { quadForm, spectral2 } from '@/lib/linear-algebra/quadratic-forms';
import { INK } from '../shared/canvas';
import { HALF, Z_CLIP, Z_SCALE, contourLevels, maxHeight, zeroDirections } from './forms';

/**
 * The graph z = xᵀAx in 3D (z up), coloured by height, with its contour lines drawn on it, the two
 * eigenvector axes on the floor (yellow) and the parabolas above them, z = λₖt², whose curvature is the
 * eigenvalue. A white ball sits wherever the contour board says. Heights are drawn ×0.3.
 */

export interface BallSpot {
  x: number;
  y: number;
}

const HEIGHT = 340;

export function FormSurface3D({ a, b, c, ball }: { a: number; b: number; c: number; ball: React.MutableRefObject<BallSpot> }) {
  const groupRef = useRef<THREE.Group | null>(null);
  const sphereRef = useRef<THREE.Mesh | null>(null);
  const matrixRef = useRef<Matrix>([
    [a, b],
    [b, c],
  ]);
  matrixRef.current = [
    [a, b],
    [b, c],
  ];

  const rebuild = () => {
    const group = groupRef.current;
    if (!group) return;
    clearGroup(group);
    const A = matrixRef.current;
    const f = (x: number, y: number) => Z_SCALE * quadForm(A, [x, y]);
    const top = Math.max(1e-6, Z_SCALE * maxHeight(A));
    const surface = new THREE.Mesh(
      surfaceGeometry(f, [-HALF, HALF], [-HALF, HALF], { n: 56, zRange: [-top, top], clip: [-Z_CLIP, Z_CLIP] }),
      surfaceMaterial({ opacity: 0.88 }),
    );
    group.add(surface);

    // Contour lines lifted onto the surface: sky for positive heights, rose for negative.
    const raw = (x: number, y: number) => quadForm(A, [x, y]);
    for (const { level, segments } of contourSegments(raw, [-HALF, HALF], [-HALF, HALF], contourLevels(A), 60)) {
      const z = Z_SCALE * level;
      if (Math.abs(z) > Z_CLIP || segments.length === 0) continue;
      const pts: THREE.Vector3[] = [];
      for (const [x0, y0, x1, y1] of segments) pts.push(new THREE.Vector3(x0, y0, z + 0.01 * Math.sign(z)), new THREE.Vector3(x1, y1, z + 0.01 * Math.sign(z)));
      group.add(
        new THREE.LineSegments(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({ color: level > 0 ? INK.positive : INK.negative, transparent: true, opacity: 0.9 }),
        ),
      );
    }

    // Eigenvector axes on the floor and the parabolas z = λt² above them.
    const sp = spectral2(a, b, c);
    [sp.q1, sp.q2].forEach((q, k) => {
      const reach = HALF / Math.max(Math.abs(q[0]), Math.abs(q[1]));
      group.add(lineFromPoints([[-reach * q[0], -reach * q[1], 0], [reach * q[0], reach * q[1], 0]], INK.eigen, 0.8));
      const curve: [number, number, number][] = [];
      for (let i = 0; i <= 40; i++) {
        const t = -reach + (2 * reach * i) / 40;
        const z = Math.max(-Z_CLIP, Math.min(Z_CLIP, Z_SCALE * sp.values[k] * t * t));
        curve.push([t * q[0], t * q[1], z]);
      }
      group.add(tubeFromPoints(curve, INK.eigen, 0.022));
      const tag = textSprite(`q${k === 0 ? '₁' : '₂'}`, { color: INK.eigen, size: 0.26 });
      tag.position.set(reach * q[0] * 1.08, reach * q[1] * 1.08, 0.05);
      group.add(tag);
    });
    // Where the form is zero: the crossing lines of a saddle, the floor of a trough.
    for (const d of zeroDirections(sp.values, sp.q1, sp.q2)) {
      const reach = HALF / Math.max(Math.abs(d[0]), Math.abs(d[1]));
      group.add(lineFromPoints([[-reach * d[0], -reach * d[1], 0.005], [reach * d[0], reach * d[1], 0.005]], 0xffffff, 0.55));
    }
  };
  const rebuildRef = useRef(rebuild);
  rebuildRef.current = rebuild;

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [4.2, -4.6, 3.6], target: [0, 0, 0.2], maxDistance: 16 }, ({ scene }) => {
    scene.add(axesGroup({ size: [HALF + 0.3, HALF + 0.3, 2.2], gridStep: 0.5 }));
    const group = new THREE.Group();
    scene.add(group);
    groupRef.current = group;
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), new THREE.MeshPhongMaterial({ color: 0xffffff, emissive: 0x334155, shininess: 80 }));
    scene.add(sphere);
    sphereRef.current = sphere;
    rebuildRef.current();
    return () => {
      const { x, y } = ball.current;
      const z = Math.max(-Z_CLIP, Math.min(Z_CLIP, Z_SCALE * quadForm(matrixRef.current, [x, y])));
      sphere.position.set(x, y, z + 0.075);
    };
  });

  useEffect(() => {
    rebuildRef.current();
  }, [a, b, c]);

  return (
    <div
      ref={containerRef}
      className="w-full"
      style={{ height: HEIGHT }}
      aria-label="The surface z equals x transpose A x, coloured by height, with contour lines, the eigenvector axes and a ball. Drag to turn the view."
    />
  );
}
