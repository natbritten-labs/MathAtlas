'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { CORNERS, chairCells, chairCubes, subdivideLevels, type Chair } from '@/lib/frontier-geometry/chair';
import { useThreeScene } from '../shared/useThreeScene';

/**
 * The chair is a rep-tile: double it and it splits into eight copies of
 * itself, one in the middle facing the same way and seven around it. Split
 * the pieces again and again and you get ever-larger patches of a
 * hierarchical tiling — every chair belongs to a unique parent, grandparent,
 * and so on. Chair44's decorations are designed to force exactly this
 * hierarchy, and with it non-periodicity.
 */

const HEIGHT = 460;
const MAX_LEVEL = 4;
const PALETTE = [0xfb923c, 0x38bdf8, 0xa78bfa, 0x34d399, 0xf472b6, 0xfacc15, 0x60a5fa, 0xf87171];

type Colouring = 'ancestor' | 'orientation';

function cornerIndex(c: Chair): number {
  return CORNERS.findIndex((k) => k[0] === c.missing[0] && k[1] === c.missing[1] && k[2] === c.missing[2]);
}

export function ChairSubstitution() {
  const [level, setLevel] = useState(2);
  const [explode, setExplode] = useState(0.15);
  const [colouring, setColouring] = useState<Colouring>('ancestor');
  const [panels, setPanels] = useState(true);
  const generation = useMemo(() => subdivideLevels(level), [level]);
  const stateRef = useRef({ generation, explode, colouring, panels, dirty: true });

  useEffect(() => {
    Object.assign(stateRef.current, { generation, explode, colouring, panels, dirty: true });
  }, [generation, explode, colouring, panels]);

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [3.1, 2.4, 3.6], minDistance: 2, maxDistance: 12, autoRotate: true },
    ({ scene }) => {
      const cubes = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.05 }),
        8 ** MAX_LEVEL * 7
      );
      scene.add(cubes);

      // One small square pyramid per exposed panel, for the single chair.
      const pyramid = new THREE.ConeGeometry(0.17, 0.16, 4, 1);
      pyramid.rotateY(Math.PI / 4);
      pyramid.translate(0, 0.08, 0);
      const bumps = new THREE.InstancedMesh(
        pyramid,
        new THREE.MeshStandardMaterial({ color: 0xfff7ed, roughness: 0.3, flatShading: true }),
        24
      );
      scene.add(bumps);

      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      const colour = new THREE.Color();
      const up = new THREE.Vector3(0, 1, 0);

      return () => {
        const st = stateRef.current;
        if (!st.dirty) return;
        st.dirty = false;
        const { chairs, parent } = st.generation;
        let i = 0;
        chairs.forEach((chair, index) => {
          const centre = chair.origin.map((v) => v + chair.size) as [number, number, number];
          const shift = centre.map((v) => (v - 1) * st.explode);
          const hex =
            st.colouring === 'ancestor' && chairs.length > 1
              ? PALETTE[parent[index]]
              : PALETTE[cornerIndex(chair)];
          for (const cube of chairCubes(chair)) {
            const s = cube.size * 0.94;
            m.makeScale(s, s, s).setPosition(
              cube.min[0] + cube.size / 2 - 1 + shift[0],
              cube.min[2] + cube.size / 2 - 1 + shift[2],
              -(cube.min[1] + cube.size / 2 - 1 + shift[1])
            );
            cubes.setMatrixAt(i, m);
            cubes.setColorAt(i, colour.set(hex));
            i++;
          }
        });
        cubes.count = i;
        cubes.instanceMatrix.needsUpdate = true;
        if (cubes.instanceColor) cubes.instanceColor.needsUpdate = true;

        // panels: exposed faces of the single chair (level 0 only)
        let b = 0;
        if (st.panels && chairs.length === 1) {
          const cells = chairCells(chairs[0].missing);
          const has = (x: number, y: number, z: number) => cells.some((c) => c[0] === x && c[1] === y && c[2] === z);
          const dirs: [number, number, number][] = [
            [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
          ];
          for (const [x, y, z] of cells)
            for (const [dx, dy, dz] of dirs) {
              if (has(x + dx, y + dy, z + dz)) continue;
              // chair coords (x, y, z) → world (x, z, −y), centred
              const normal = new THREE.Vector3(dx, dz, -dy);
              const pos = new THREE.Vector3(x + 0.5 - 1, z + 0.5 - 1, -(y + 0.5 - 1)).addScaledVector(normal, 0.47);
              q.setFromUnitVectors(up, normal);
              m.compose(pos, q, new THREE.Vector3(1, 1, 1));
              bumps.setMatrixAt(b++, m);
            }
        }
        bumps.count = b;
        bumps.instanceMatrix.needsUpdate = true;
      };
    }
  );

  const count = generation.chairs.length;
  const orientations = useMemo(
    () => new Set(generation.chairs.map((c) => c.missing.join(''))).size,
    [generation]
  );

  return (
    <DemoFrame>
      <div ref={containerRef} className="w-full" style={{ height: HEIGHT }} />
      <DemoControls>
        <LabeledSlider
          label="Subdivisions"
          value={level}
          min={0}
          max={MAX_LEVEL}
          onValueChange={setLevel}
          displayValue={`${level} (${count.toLocaleString()} chair${count === 1 ? '' : 's'})`}
        />
        <LabeledSlider
          label="Pull the pieces apart"
          value={explode}
          min={0}
          max={0.6}
          step={0.01}
          onValueChange={setExplode}
          displayValue={explode.toFixed(2)}
        />
        <div className="flex flex-wrap gap-2">
          <OptionGroup
            aria-label="Colouring"
            options={[
              { value: 'ancestor', label: 'Colour by first split' },
              { value: 'orientation', label: 'Colour by orientation' },
            ]}
            value={colouring}
            onValueChange={setColouring}
          />
          <ToggleButton pressed={panels} onPressedChange={setPanels} disabled={level > 0}>
            Mark the 24 panels
          </ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count.toLocaleString()} label="chairs" />
          <DemoStat value={(count * 7).toLocaleString()} label="unit cubes" />
          <DemoStat value={orientations} label="orientations in use (of 8)" />
        </div>
        <DemoNote>
          At stage 0 the white pyramids mark the 24 exposed square panels. Chair44 puts a small
          square-pyramid feature on each one; the pattern of those features is what forces the
          hierarchy, and it is not reproduced here — these markers are schematic.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
