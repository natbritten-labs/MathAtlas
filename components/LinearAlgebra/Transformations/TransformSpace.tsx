'use client';

import React, { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { arrowMesh, axesGroup, setArrow, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { BASIS, INK } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend } from '@/components/LinearAlgebra/shared/ui';
import { MatrixInput } from '@/components/LinearAlgebra/shared/MatrixView';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { det, fmt, identity, type Matrix } from '@/lib/linear-algebra/dense';
import { numericalRank } from '@/lib/linear-algebra/decompositions';
import {
  ease,
  interpolateFromIdentity,
  reflectionInPlane,
  rotationAxis,
  rotationZ,
  shear3,
  squashTowardsPlane,
} from '@/lib/linear-algebra/maps';

/**
 * Transformations of space. A 3 × 3 matrix acts on the unit cube (its three edges from the origin
 * coloured e₁, e₂, e₃), on a lattice of points and on the floor grid. Presets with one slider each,
 * or type any matrix; animate from the identity to watch space move.
 */

const HEIGHT = 420;
const MORPH_SECONDS = 1.8;
const DEG = Math.PI / 180;

type PresetId = 'rotz' | 'diagonal' | 'shear' | 'squash' | 'reflect' | 'general' | 'custom';

interface Preset {
  id: PresetId;
  label: string;
  slider?: { label: string; min: number; max: number; step: number; initial: number; show: (v: number) => string };
  build: (v: number) => Matrix;
}

const GENERAL: Matrix = [
  [1.2, 0.4, -0.3],
  [-0.2, 0.9, 0.5],
  [0.3, -0.5, 1.1],
];

const PRESETS: Preset[] = [
  {
    id: 'rotz',
    label: 'Rotate about z',
    slider: { label: 'Angle θ', min: -180, max: 180, step: 5, initial: 60, show: (v) => `${fmt(v, 0)}°` },
    build: (v) => rotationZ(v * DEG),
  },
  {
    id: 'diagonal',
    label: 'Rotate about a diagonal',
    slider: { label: 'Angle θ about the line through (1, 1, 1)', min: -180, max: 180, step: 5, initial: 120, show: (v) => `${fmt(v, 0)}°` },
    build: (v) => rotationAxis([1, 1, 1], v * DEG) ?? identity(3),
  },
  {
    id: 'shear',
    label: 'Shear',
    slider: { label: 'Slide k: (x, y, z) ↦ (x + kz, y, z)', min: -2, max: 2, step: 0.1, initial: 1, show: (v) => fmt(v, 1) },
    build: shear3,
  },
  {
    id: 'squash',
    label: 'Squash flat',
    slider: { label: 'Squash towards the plane x + y + z = 0', min: 0, max: 1, step: 0.05, initial: 1, show: (v) => `${fmt(v * 100, 0)}%` },
    build: (v) => squashTowardsPlane([1, 1, 1], v) ?? identity(3),
  },
  {
    id: 'reflect',
    label: 'Reflection',
    build: () => reflectionInPlane([1, -1, 0]) ?? identity(3),
  },
  { id: 'general', label: 'A general one', build: () => GENERAL },
];

/** Round entries for the editable boxes (and so for the matrix in use once the reader edits it). */
const tidy = (m: Matrix): Matrix => m.map((row) => row.map((v) => Math.round(v * 100) / 100 + 0));

/** The eight corners of the unit cube and its twelve edges. */
const CORNERS: [number, number, number][] = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
  [1, 1, 0],
  [0, 0, 1],
  [1, 0, 1],
  [0, 1, 1],
  [1, 1, 1],
];
// The three edges at the origin are drawn as coloured arrows; these are the other nine.
const OTHER_EDGES: [number, number][] = [
  [1, 3],
  [2, 3],
  [1, 5],
  [2, 6],
  [4, 5],
  [4, 6],
  [3, 7],
  [5, 7],
  [6, 7],
];
const FACES = [0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6, 0, 1, 5, 0, 5, 4, 2, 6, 7, 2, 7, 3, 0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5];

const LATTICE: [number, number, number][] = [];
for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) LATTICE.push([i, j, k]);

const FLOOR: [number, number, number][] = [];
for (let k = -2; k <= 2; k++) FLOOR.push([k, -2, 0], [k, 2, 0], [-2, k, 0], [2, k, 0]);

function mul(m: Matrix, p: readonly number[], out: Float32Array, at: number) {
  out[at] = m[0][0] * p[0] + m[0][1] * p[1] + m[0][2] * p[2];
  out[at + 1] = m[1][0] * p[0] + m[1][1] * p[1] + m[1][2] * p[2];
  out[at + 2] = m[2][0] * p[0] + m[2][1] * p[1] + m[2][2] * p[2];
}

export function TransformSpace() {
  const [preset, setPreset] = useState<PresetId>('rotz');
  const [values, setValues] = useState<Record<string, number>>(() =>
    Object.fromEntries(PRESETS.filter((p) => p.slider).map((p) => [p.id, p.slider!.initial])),
  );
  const [custom, setCustom] = useState<Matrix>(GENERAL);
  const active = PRESETS.find((p) => p.id === preset);
  const matrix = useMemo(() => (active ? active.build(values[active.id] ?? 0) : custom), [active, values, custom]);

  const matrixRef = useRef(matrix);
  matrixRef.current = matrix;
  const morphRef = useRef<number | null>(null);

  const containerRef = useThreeScene(
    { height: HEIGHT, cameraPosition: [4.2, -5.2, 3.6], target: [0.3, 0.3, 0.3], minDistance: 3, maxDistance: 16 },
    ({ scene }) => {
      scene.add(axesGroup({ size: 2.6, gridStep: 1 }));

      // the original cube, faint
      const ghost: THREE.Vector3[] = [];
      for (const [a, b] of [[0, 1], [0, 2], [0, 4], ...OTHER_EDGES]) ghost.push(new THREE.Vector3(...CORNERS[a]), new THREE.Vector3(...CORNERS[b]));
      scene.add(
        new THREE.LineSegments(
          new THREE.BufferGeometry().setFromPoints(ghost),
          new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.35 }),
        ),
      );

      // the image of the cube: faces, edges, and the three columns as arrows
      const corners = new Float32Array(8 * 3);
      const faceGeometry = new THREE.BufferGeometry();
      faceGeometry.setAttribute('position', new THREE.BufferAttribute(corners, 3));
      faceGeometry.setIndex(FACES);
      const faceMaterial = new THREE.MeshPhongMaterial({
        color: INK.area,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      scene.add(new THREE.Mesh(faceGeometry, faceMaterial));

      const edgePositions = new Float32Array(OTHER_EDGES.length * 2 * 3);
      const edgeGeometry = new THREE.BufferGeometry();
      edgeGeometry.setAttribute('position', new THREE.BufferAttribute(edgePositions, 3));
      const edgeMaterial = new THREE.LineBasicMaterial({ color: INK.area });
      scene.add(new THREE.LineSegments(edgeGeometry, edgeMaterial));

      const arrows = BASIS.map((colour) => {
        const a = arrowMesh(colour, 0.03);
        scene.add(a);
        return a;
      });
      const labels = ['Ae₁', 'Ae₂', 'Ae₃'].map((text, i) => {
        const s = textSprite(text, { color: BASIS[i], size: 0.26 });
        scene.add(s);
        return s;
      });

      // a lattice of points and the floor grid, carried along
      const latticePositions = new Float32Array(LATTICE.length * 3);
      const latticeGeometry = new THREE.BufferGeometry();
      latticeGeometry.setAttribute('position', new THREE.BufferAttribute(latticePositions, 3));
      scene.add(
        new THREE.Points(
          latticeGeometry,
          new THREE.PointsMaterial({ color: INK.data, size: 0.07, transparent: true, opacity: 0.8 }),
        ),
      );
      const floorPositions = new Float32Array(FLOOR.length * 3);
      const floorGeometry = new THREE.BufferGeometry();
      floorGeometry.setAttribute('position', new THREE.BufferAttribute(floorPositions, 3));
      scene.add(
        new THREE.LineSegments(
          floorGeometry,
          new THREE.LineBasicMaterial({ color: INK.accent, transparent: true, opacity: 0.5 }),
        ),
      );

      let builtKey = '';
      return (_time, dt) => {
        let m = matrixRef.current;
        if (morphRef.current !== null) {
          const next = morphRef.current + dt / MORPH_SECONDS;
          morphRef.current = next >= 1 ? null : next;
          m = interpolateFromIdentity(m, ease(next));
        }
        const key = m.map((r) => r.join(',')).join(';');
        if (key === builtKey) return;
        builtKey = key;

        CORNERS.forEach((p, i) => mul(m, p, corners, 3 * i));
        faceGeometry.attributes.position.needsUpdate = true;
        faceGeometry.computeVertexNormals();
        faceGeometry.computeBoundingSphere();
        faceMaterial.color.set(det(m) < -1e-9 ? INK.flipped : INK.area);

        OTHER_EDGES.forEach(([a, b], i) => {
          mul(m, CORNERS[a], edgePositions, 6 * i);
          mul(m, CORNERS[b], edgePositions, 6 * i + 3);
        });
        edgeGeometry.attributes.position.needsUpdate = true;
        edgeGeometry.computeBoundingSphere();

        for (let j = 0; j < 3; j++) {
          const col = { x: m[0][j], y: m[1][j], z: m[2][j] };
          setArrow(arrows[j], { x: 0, y: 0, z: 0 }, col);
          const len = Math.hypot(col.x, col.y, col.z);
          labels[j].visible = len > 1e-6;
          const s = len > 1e-6 ? 1 + 0.22 / len : 1;
          labels[j].position.set(col.x * s, col.y * s, col.z * s + 0.08);
        }

        LATTICE.forEach((p, i) => mul(m, p, latticePositions, 3 * i));
        latticeGeometry.attributes.position.needsUpdate = true;
        latticeGeometry.computeBoundingSphere();
        FLOOR.forEach((p, i) => mul(m, p, floorPositions, 3 * i));
        floorGeometry.attributes.position.needsUpdate = true;
        floorGeometry.computeBoundingSphere();
      };
    },
  );

  const rank = numericalRank(matrix, 1e-9);
  const d = det(matrix);
  const volume = rank < 3 ? 0 : Math.abs(d);
  const col = (j: number) => `(${fmt(matrix[0][j], 2)}, ${fmt(matrix[1][j], 2)}, ${fmt(matrix[2][j], 2)})`;

  let note: string | null = null;
  if (rank === 2) note = 'Squashed flat: the cube has become a flat hexagon or parallelogram in a plane, with no volume left. The three columns lie in that plane.';
  else if (rank === 1) note = 'Squashed onto a line: all three columns point along one line, and so does everything else.';
  else if (rank === 0) note = 'Every column is zero, so all of space lands on the origin.';
  else if (d < 0) note = 'The box is shaded rose because this map turns space inside out, the way a mirror swaps left and right hands.';

  const onMatrix = (next: number[][]) => {
    setCustom(next);
    setPreset('custom');
  };
  const choose = (id: PresetId) => {
    if (id === 'custom') return;
    setPreset(id);
  };

  return (
    <DemoFrame>
      <div ref={containerRef} className="w-full" style={{ height: HEIGHT }} role="img" aria-label="A 3D view of the unit cube and a lattice of points after the transformation; drag to turn the view" />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              morphRef.current = 0;
            }}
          >
            Animate from identity
          </ActionButton>
        </div>
        <OptionGroup
          aria-label="Choose a transformation"
          options={[...PRESETS.map((p) => ({ value: p.id, label: p.label })), { value: 'custom' as PresetId, label: 'Your matrix', disabled: preset !== 'custom' }]}
          value={preset}
          onValueChange={choose}
        />
        <div className="grid items-center gap-4 sm:grid-cols-2">
          <MatrixInput
            label="A ="
            value={tidy(matrix)}
            onChange={onMatrix}
            columnColours={BASIS}
            min={-3}
            max={3}
            step={0.1}
            ariaLabel="The 3 by 3 matrix A: its columns are where e one, e two and e three land"
          />
          {active?.slider && (
            <LabeledSlider
              label={active.slider.label}
              aria-label={active.slider.label}
              value={values[active.id]}
              displayValue={active.slider.show(values[active.id])}
              min={active.slider.min}
              max={active.slider.max}
              step={active.slider.step}
              onValueChange={(v) => setValues((old) => ({ ...old, [active.id]: v }))}
            />
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[0, 1, 2].map((j) => (
            <div key={j}>
              <div className="truncate font-mono text-sm font-bold tabular-nums" style={{ color: BASIS[j] }}>
                {col(j)}
              </div>
              <div className="text-[10px] leading-tight text-muted-foreground">
                Ae<sub>{j + 1}</sub>, column {j + 1}
              </div>
            </div>
          ))}
          <DemoStat label="volume of the image of the cube" value={fmt(volume, 3)} alarming={rank < 3} />
        </div>
        {note && <DemoCallout tone={rank < 3 ? 'amber' : 'rose'}>{note}</DemoCallout>}
        <Legend>
          <Key colour={INK.e1}>
            Ae<sub>1</sub>
          </Key>
          <Key colour={INK.e2}>
            Ae<sub>2</sub>
          </Key>
          <Key colour={INK.e3}>
            Ae<sub>3</sub>
          </Key>
          <Key colour={INK.area}>the cube’s image</Key>
          <Key colour="#94a3b8" dashed>
            the original cube
          </Key>
        </Legend>
        <DemoNote>
          Drag the picture to turn it. The faint cube is the unit cube; the coloured arrows are its three edges after the map, which are the columns of A. The dots
          are the points with whole-number coordinates from −2 to 2, and the indigo lines are the floor grid, carried along. The animation slides each entry in a
          straight line from the identity, so a rotation shrinks a little on the way.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
