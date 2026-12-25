'use client';

import React, { useRef } from 'react';
import * as THREE from 'three';
import { SpaceScene } from '@/components/Fractals/shared/SpaceScene';

const [LONG, THICK] = [1.35, 0.62];
const [NU, NV] = [96, 48];

/**
 * A point of the square sheet while it is being rolled up. For `stage` from 0 to 1 the sheet curls into a
 * tube, and from 1 to 2 the tube bends round until its ends meet. No length changes in the first half.
 */
export function rolled(u: number, v: number, stage: number): [number, number, number] {
  const curl = Math.min(1, Math.max(0, stage));
  const bend = Math.min(1, Math.max(0, stage - 1));
  const along = (u - 0.5) * 2 * Math.PI * LONG;
  const round = (0.5 - v) * 2 * Math.PI * THICK;
  const a = Math.max(curl, 1e-4) / THICK;
  const [y, z] = [Math.sin(a * round) / a, -(1 - Math.cos(a * round)) / a + THICK * curl];
  const b = Math.max(bend, 1e-4) / LONG;
  const size = 0.62 + 0.38 * bend;
  return [size * (1 / b + y) * Math.sin(b * along), size * ((1 / b + y) * Math.cos(b * along) - 1 / b + LONG * bend), size * z];
}

/** A picture on a square sheet, shown on the sheet as it is rolled into a torus. `paint` draws on a canvas `size` pixels wide. */
export function TorusView({ paint, version, stage, height = 380, label }: { paint: (ctx: CanvasRenderingContext2D, size: number) => void; version: unknown; stage: number; height?: number; label: string }) {
  const seen = useRef<{ version: unknown; stage: number }>({ version: null, stage: -1 });
  const latest = useRef({ paint, version, stage });
  latest.current = { paint, version, stage };
  return (
    <SpaceScene
      contentKey="torus"
      height={height}
      distance={7.4}
      label={label}
      build={() => {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 1024;
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 8;
        const geometry = new THREE.PlaneGeometry(1, 1, NU, NV);
        seen.current = { version: null, stage: -1 };
        return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: texture, side: THREE.DoubleSide, roughness: 0.55, metalness: 0.05 }));
      }}
      onFrame={(root) => {
        const mesh = root as THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
        const now = latest.current;
        if (seen.current.version !== now.version) {
          const texture = mesh.material.map as THREE.CanvasTexture;
          const ctx = (texture.image as HTMLCanvasElement).getContext('2d');
          if (ctx) now.paint(ctx, 1024);
          texture.needsUpdate = true;
          seen.current.version = now.version;
        }
        if (seen.current.stage !== now.stage) {
          const { position, uv } = mesh.geometry.attributes;
          for (let i = 0; i < position.count; i++) position.setXYZ(i, ...rolled(uv.getX(i), 1 - uv.getY(i), now.stage));
          position.needsUpdate = true;
          mesh.geometry.computeVertexNormals();
          mesh.geometry.computeBoundingSphere();
          seen.current.stage = now.stage;
        }
      }}
    />
  );
}
export const stageName = (s: number) => (s === 0 ? 'a flat sheet' : s < 1 ? 'curling' : s === 1 ? 'a tube' : s < 2 ? 'bending' : 'a torus');
