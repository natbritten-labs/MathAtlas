'use client';

import React from 'react';
import * as THREE from 'three';
import type { Vec } from '@/lib/linear-algebra/dense';
import { INK } from '../shared/canvas';
import { addArrow, addDot, addLabel, addRightAngle, addSubspace, useSubspaceScene, v3 } from './space3d';

/**
 * Two complementary subspaces of ℝ³ drawn together: a plane and the line perpendicular to it (or a
 * line and its perpendicular plane, or {0} and all of space), with a right-angle mark where they meet,
 * and a few arrows such as x = x_r + x_n.
 */

const HEIGHT = 340;

export interface SceneSpace {
  basis: Vec[];
  colour: string;
  name: string;
}

export interface SceneArrow {
  from: Vec;
  to: Vec;
  colour: string;
  name?: string;
}

export function ComplementScene({
  first,
  second,
  arrows,
  dashed = [],
  title,
  ariaLabel,
}: {
  first: SceneSpace;
  second: SceneSpace;
  arrows: SceneArrow[];
  /** Thin dashed guide lines, as pairs of points. */
  dashed?: [Vec, Vec][];
  title: string;
  ariaLabel: string;
}) {
  const ref = useSubspaceScene(
    { height: HEIGHT, axes: 3 },
    (g) => {
      for (const s of [first, second]) {
        addSubspace(g, s.basis, s.colour, { half: 3, opacity: 0.2 });
        if (s.basis.length === 1 || s.basis.length === 2) {
          const d = s.basis[0];
          const k = d[2] < 0 ? -2.7 : 2.7;
          addLabel(g, s.name, [k * d[0], k * d[1], k * d[2] + 0.3], s.colour, 0.3);
        }
      }
      // The right angle: between the line and the plane's direction nearest to it in view.
      const line = first.basis.length === 1 ? first.basis[0] : second.basis.length === 1 ? second.basis[0] : null;
      const plane = first.basis.length === 2 ? first.basis : second.basis.length === 2 ? second.basis : null;
      if (line && plane) {
        addRightAngle(g, line, plane[0], INK.text, 0.4);
        addRightAngle(g, line, plane[1], INK.text, 0.4);
      }
      for (const a of arrows) {
        if (Math.hypot(a.to[0] - a.from[0], a.to[1] - a.from[1], a.to[2] - a.from[2]) < 1e-9) {
          addDot(g, a.to, a.colour, 0.08);
        } else addArrow(g, a.from, a.to, a.colour, 0.035);
        if (a.name) addLabel(g, a.name, [a.to[0] + 0.2, a.to[1], a.to[2] + 0.3], a.colour, 0.34);
      }
      for (const [p, q] of dashed) {
        const l = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([v3(p), v3(q)]),
          new THREE.LineDashedMaterial({ color: INK.text, dashSize: 0.12, gapSize: 0.1, transparent: true, opacity: 0.6 }),
        );
        l.computeLineDistances();
        g.add(l);
      }
    },
    [first, second, arrows, dashed],
  );
  return (
    <div className="relative">
      <div ref={ref} className="w-full" style={{ height: HEIGHT }} role="img" aria-label={ariaLabel} />
      <span className="pointer-events-none absolute left-2 top-2 text-xs text-slate-400">{title}</span>
    </div>
  );
}
