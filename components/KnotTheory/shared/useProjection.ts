'use client';

import { useCallback, useState } from 'react';
import { type Projection, type Rotation, type Vec3, projectCurves } from '@/lib/knots/project';

/**
 * Keeps the diagram of a 3D knot as seen from the current camera: pass `update` as a KnotViewer3D's
 * onChange, and read the latest projection (PD code plus drawing).
 */
export function useProjection(initial: Vec3[][], initialView?: Rotation) {
  const [projection, setProjection] = useState<Projection>(() => projectCurves(initial, initialView));
  const update = useCallback((curves: Vec3[][], view: Rotation) => {
    try {
      setProjection(projectCurves(curves, view));
    } catch {
      // A degenerate view (strands exactly on top of each other) keeps the previous diagram.
    }
  }, []);
  return { projection, update, setProjection };
}
