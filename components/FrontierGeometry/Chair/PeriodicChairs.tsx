'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  DemoControls,
  DemoFrame,
  DemoNote,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { chairCells, latticeResidue, periodicChairs } from '@/lib/frontier-geometry/chair';
import { useThreeScene } from '../shared/useThreeScene';
import { MathText } from '@/components/shared/MathText';

/**
 * The plain chair is not aperiodic. Colour each unit cube of space by
 * x + 2y + 4z mod 7: the chair's seven cubes get seven different colours, so
 * one chair placed on every cube of colour 0 fills space exactly, in a pattern
 * that repeats along a lattice. Whatever Chair44 adds has to rule this out.
 */

const HEIGHT = 440;
const PALETTE = [0xfb923c, 0x38bdf8, 0xa78bfa, 0x34d399, 0xf472b6, 0xfacc15, 0x60a5fa, 0xf87171, 0x2dd4bf, 0xc084fc];

export function PeriodicChairs() {
  const [n, setN] = useState(6);
  const [residues, setResidues] = useState(false);
  const stateRef = useRef({ n, residues, dirty: true });
  useEffect(() => {
    Object.assign(stateRef.current, { n, residues, dirty: true });
  }, [n, residues]);

  const chairs = useMemo(() => periodicChairs(n).length, [n]);

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [8, 6.5, 9], minDistance: 4, maxDistance: 30, autoRotate: true },
    ({ scene }) => {
      const cubes = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ roughness: 0.45 }),
        10 ** 3
      );
      scene.add(cubes);
      const m = new THREE.Matrix4();
      const colour = new THREE.Color();
      return () => {
        const st = stateRef.current;
        if (!st.dirty) return;
        st.dirty = false;
        const origins = periodicChairs(st.n);
        let i = 0;
        const half = st.n / 2;
        origins.forEach((o, index) => {
          for (const [x, y, z] of chairCells([1, 1, 1])) {
            const c = [o[0] + x, o[1] + y, o[2] + z];
            if (c.some((v) => v < 0 || v >= st.n)) continue;
            m.makeScale(0.93, 0.93, 0.93).setPosition(c[0] + 0.5 - half, c[2] + 0.5 - half, -(c[1] + 0.5 - half));
            cubes.setMatrixAt(i, m);
            const hue = st.residues ? PALETTE[latticeResidue(c as [number, number, number])] : PALETTE[(index * 7 + 3) % PALETTE.length];
            cubes.setColorAt(i, colour.set(hue));
            i++;
          }
        });
        cubes.count = i;
        cubes.instanceMatrix.needsUpdate = true;
        if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true;
      };
    }
  );

  return (
    <DemoFrame>
      <div ref={containerRef} className="w-full" style={{ height: HEIGHT }} />
      <DemoControls>
        <LabeledSlider label="Size of the box" value={n} min={3} max={10} onValueChange={setN} displayValue={`${n} × ${n} × ${n}`} />
        <ToggleButton pressed={residues} onPressedChange={setResidues}>
          Colour each cube by x + 2y + 4z mod 7
        </ToggleButton>
        <DemoNote>
          <MathText>{residues
            ? 'Seven colours, and every chair contains exactly one cube of each. That is the whole proof that this tiling works.'
            : `About ${chairs} chairs touch this box, every one a translate of the same chair. Shift by (7, 0, 0), (−2, 1, 0) or (−4, 0, 1) and the tiling lands on itself.`}</MathText>
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
