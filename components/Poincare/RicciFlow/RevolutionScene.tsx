'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { useThreeScene } from '@/components/Calculus/shared/three';
import { embedProfile, profile, type RicciState } from '@/lib/poincare/ricci';
import { curvatureRgb } from './flowKit';

/**
 * A surface of revolution about the z-axis drawn from a Ricci-flow state: slice radius ψ and height from
 * `embedProfile`, coloured by a curvature from `profile` on the module's heat map. For a surface
 * (n = 1) this is the actual surface; for the 3-sphere it is a schematic of the meridian. The mesh keeps
 * its topology; its positions and colours are rewritten after each render of the parent (the state is
 * mutated in place by the solver, and the parent re-renders on every flow step it shows).
 */

const AROUND = 72;

export interface RevolutionSceneProps {
  state: RicciState | null;
  /** Which curvature colours the surface: the Gaussian (radial) one, or the scalar curvature. */
  colourBy: 'radial' | 'scalar';
  /** Curvature at which the colour saturates, in the stored metric's units. */
  colourScale: number;
  height: number;
  /** Fixed world size the view is framed for (the largest radius expected). */
  frame?: number;
}

export function RevolutionScene({ state, colourBy, colourScale, height, frame = 1.6 }: RevolutionSceneProps) {
  const meshRef = useRef<THREE.Mesh | null>(null);
  const live = useRef({ state, colourBy, colourScale, dirty: true });
  live.current = { state, colourBy, colourScale, dirty: true };

  const containerRef = useThreeScene(
    { height, cameraPosition: [frame * 2.6, -frame * 2.6, frame * 1.3], minDistance: frame * 1.2, maxDistance: frame * 8 },
    ({ scene }) => {
      const group = new THREE.Group();
      scene.add(group);
      let rows = 0;
      return () => {
        const { state: s, colourBy: by, colourScale: scale, dirty } = live.current;
        if (!dirty || !s) return;
        live.current.dirty = false;
        const N = s.len.length;
        if (!meshRef.current || rows !== N + 1) {
          if (meshRef.current) {
            group.remove(meshRef.current);
            meshRef.current.geometry.dispose();
            (meshRef.current.material as THREE.Material).dispose();
          }
          rows = N + 1;
          const geometry = new THREE.BufferGeometry();
          geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rows * (AROUND + 1) * 3), 3));
          geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(rows * (AROUND + 1) * 3), 3));
          const index: number[] = [];
          for (let i = 0; i < rows - 1; i++)
            for (let j = 0; j < AROUND; j++) {
              const a = i * (AROUND + 1) + j;
              const b = a + AROUND + 1;
              index.push(a, b, a + 1, a + 1, b, b + 1);
            }
          geometry.setIndex(index);
          const material = new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 35, specular: 0x222222 });
          meshRef.current = new THREE.Mesh(geometry, material);
          group.add(meshRef.current);
        }
        const geometry = meshRef.current.geometry;
        const pos = geometry.getAttribute('position') as THREE.BufferAttribute;
        const col = geometry.getAttribute('color') as THREE.BufferAttribute;
        const e = embedProfile(s);
        const p = profile(s);
        const k = by === 'scalar' ? p.scalar : p.kRad;
        for (let i = 0; i < rows; i++) {
          const [r, g, b] = curvatureRgb(k[i], scale);
          for (let j = 0; j <= AROUND; j++) {
            const phi = (2 * Math.PI * j) / AROUND;
            const v = i * (AROUND + 1) + j;
            pos.setXYZ(v, e.r[i] * Math.cos(phi), e.r[i] * Math.sin(phi), e.z[i]);
            col.setXYZ(v, r, g, b);
          }
        }
        pos.needsUpdate = true;
        col.needsUpdate = true;
        geometry.computeVertexNormals();
        geometry.computeBoundingSphere();
      };
    }
  );

  return <div ref={containerRef} className="w-full" style={{ height }} role="img" aria-label="The surface of revolution, coloured by curvature; drag to turn it" />;
}
