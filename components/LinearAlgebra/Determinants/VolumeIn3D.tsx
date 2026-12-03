'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { arrowMesh, axesGroup, clearGroup, setArrow, textSprite, useThreeScene } from '@/components/Calculus/shared/three';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { det, fmt, type Matrix } from '@/lib/linear-algebra/dense';
import { handedness, tripleProduct } from '@/lib/linear-algebra/determinants';
import { BASIS, INK, useAnimationLoop } from '../shared/canvas';
import { MatrixInput } from '../shared/MatrixView';
import { Key, Legend } from '../shared/ui';

/**
 * Volume in three dimensions. The unit cube is carried to the parallelepiped on the three columns of
 * A, shaded indigo, or rose when det A < 0. A small corner tripod with arms of three different
 * lengths (x longest, z shortest) rides along inside it: it has no mirror symmetry, so when A
 * reverses orientation the tripod visibly changes hand. Readouts: det A by elimination, the triple
 * product of the columns, the volume |det A| and the handedness of the columns.
 */

const HEIGHT = 420;
const LIMIT = 3;
const MORPH_SECONDS = 2.4;

type PresetId = 'mix' | 'identity' | 'shear' | 'scale' | 'rotate' | 'reflect' | 'flat';

const ROT = (Math.PI * 40) / 180;
const PRESETS: { value: PresetId; label: string; m: Matrix }[] = [
  { value: 'mix', label: 'A mix', m: [[1.4, 0.3, 0.2], [0.2, 1.1, 0.5], [-0.1, -0.4, 1.2]] },
  { value: 'identity', label: 'Identity', m: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] },
  { value: 'shear', label: 'Shear', m: [[1, 0, 0.8], [0, 1, 0.6], [0, 0, 1]] },
  { value: 'scale', label: 'Scaling', m: [[2, 0, 0], [0, 1.5, 0], [0, 0, 0.5]] },
  {
    value: 'rotate',
    label: 'Rotation',
    m: [
      [Math.round(Math.cos(ROT) * 1000) / 1000, -Math.round(Math.sin(ROT) * 1000) / 1000, 0],
      [Math.round(Math.sin(ROT) * 1000) / 1000, Math.round(Math.cos(ROT) * 1000) / 1000, 0],
      [0, 0, 1],
    ],
  },
  { value: 'reflect', label: 'Reflection', m: [[1, 0, 0], [0, 1, 0], [0, 0, -1]] },
  { value: 'flat', label: 'Squash flat', m: [[1, 0, 1], [0, 1, 1], [0.5, 0.5, 1]] },
];

const I3: Matrix = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const lerp = (p: Matrix, q: Matrix, t: number): Matrix => p.map((row, i) => row.map((x, j) => x + (q[i][j] - x) * t));
const apply = (m: Matrix, [x, y, z]: readonly number[]): [number, number, number] => [
  m[0][0] * x + m[0][1] * y + m[0][2] * z,
  m[1][0] * x + m[1][1] * y + m[1][2] * z,
  m[2][0] * x + m[2][1] * y + m[2][2] * z,
];

/** The corners of the unit cube, indexed by bits (x, y, z), and its faces as pairs of triangles. */
const CORNERS = Array.from({ length: 8 }, (_, k) => [k & 1, (k >> 1) & 1, (k >> 2) & 1]);
const FACES = [
  [0, 1, 3, 2],
  [4, 6, 7, 5],
  [0, 4, 5, 1],
  [2, 3, 7, 6],
  [0, 2, 6, 4],
  [1, 5, 7, 3],
];
const EDGES: [number, number][] = [];
for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) if (!(a & bit)) EDGES.push([a, a | bit]);

/** The tripod: a corner and three arms of different lengths along x, y and z. */
const TRIPOD_CORNER = [0.22, 0.22, 0.22];
const TRIPOD_ARMS: { dir: [number, number, number]; name: string }[] = [
  { dir: [0.55, 0, 0], name: 'x' },
  { dir: [0, 0.36, 0], name: 'y' },
  { dir: [0, 0, 0.2], name: 'z' },
];

/** The verdict on a matrix, from the same tolerance everywhere on the screen. */
function describe(m: Matrix) {
  const cols = [0, 1, 2].map((j) => [m[0][j], m[1][j], m[2][j]]);
  const hand = handedness(m);
  const d = hand === 'flat' ? 0 : det(m);
  const triple = hand === 'flat' ? 0 : tripleProduct(cols[0], cols[1], cols[2]);
  return { hand, d, triple };
}

export function VolumeIn3D() {
  const [matrix, setMatrix] = useState<Matrix>(PRESETS[0].m);
  const [preset, setPreset] = useState<PresetId | ''>('mix');
  const [morph, setMorph] = useState<number | null>(null);

  useAnimationLoop(
    (dt) =>
      setMorph((t) => {
        if (t === null) return null;
        const next = t + dt / MORPH_SECONDS;
        return next >= 1 ? null : next;
      }),
    morph !== null,
  );

  const shown = useMemo(() => (morph === null ? matrix : lerp(I3, matrix, ease(morph))), [matrix, morph]);
  const verdict = useMemo(() => describe(shown), [shown]);
  const final = useMemo(() => describe(matrix), [matrix]);

  const state = useRef({ shown, verdict });
  state.current = { shown, verdict };
  const dirty = useRef(true);
  useEffect(() => {
    dirty.current = true;
  }, [shown, verdict]);

  const containerRef = useThreeScene({ height: HEIGHT, cameraPosition: [5.2, -6.2, 4.2], target: [0.5, 0.5, 0.4], maxDistance: 25 }, ({ scene }) => {
    scene.add(axesGroup({ size: 3, gridStep: 1 }));
    // The unit cube before, as a faint wire frame.
    const cubeLines: THREE.Vector3[] = [];
    for (const [a, b] of EDGES) cubeLines.push(new THREE.Vector3(...CORNERS[a]), new THREE.Vector3(...CORNERS[b]));
    scene.add(
      new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(cubeLines),
        new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.45 }),
      ),
    );
    const columns = BASIS.map((colour) => {
      const a = arrowMesh(colour, 0.04);
      scene.add(a);
      return a;
    });
    const arms = BASIS.map((colour) => {
      const a = arrowMesh(colour, 0.022);
      scene.add(a);
      return a;
    });
    const dynamic = new THREE.Group();
    scene.add(dynamic);

    const rebuild = () => {
      const { shown: m, verdict: v } = state.current;
      clearGroup(dynamic);
      const flipped = v.hand === 'left';
      const flat = v.hand === 'flat';
      const colour = new THREE.Color(flipped || flat ? INK.flipped : INK.area);

      const pts = CORNERS.map((c) => apply(m, c));
      const positions: number[] = [];
      for (const [a, b, c, d] of FACES) for (const k of [a, b, c, a, c, d]) positions.push(...pts[k]);
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      dynamic.add(
        new THREE.Mesh(
          geom,
          new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: flat ? 0.5 : 0.24, side: THREE.DoubleSide, depthWrite: false }),
        ),
      );
      const edges: THREE.Vector3[] = [];
      for (const [a, b] of EDGES) edges.push(new THREE.Vector3(...pts[a]), new THREE.Vector3(...pts[b]));
      dynamic.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(edges), new THREE.LineBasicMaterial({ color: colour })));

      const o = { x: 0, y: 0, z: 0 };
      columns.forEach((arrow, j) => {
        const c = [m[0][j], m[1][j], m[2][j]];
        setArrow(arrow, o, { x: c[0], y: c[1], z: c[2] });
        const len = Math.hypot(c[0], c[1], c[2]);
        const lab = textSprite(`Ae${'₁₂₃'[j]}`, { color: BASIS[j], size: 0.32, font: '600 56px ui-sans-serif, system-ui, sans-serif' });
        const k = len > 1e-9 ? (len + 0.3) / len : 0;
        lab.position.set(c[0] * k, c[1] * k, c[2] * k + (len > 1e-9 ? 0 : 0.3 + 0.3 * j));
        dynamic.add(lab);
      });

      const corner = apply(m, TRIPOD_CORNER);
      const cornerV = { x: corner[0], y: corner[1], z: corner[2] };
      TRIPOD_ARMS.forEach(({ dir, name }, j) => {
        const d = apply(m, dir);
        setArrow(arms[j], cornerV, { x: d[0], y: d[1], z: d[2] }, 0.07);
        const len = Math.hypot(d[0], d[1], d[2]);
        if (len > 1e-6) {
          const lab = textSprite(name, { color: BASIS[j], size: 0.22 });
          const k = (len + 0.12) / len;
          lab.position.set(corner[0] + d[0] * k, corner[1] + d[1] * k, corner[2] + d[2] * k);
          dynamic.add(lab);
        }
      });
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), new THREE.MeshPhongMaterial({ color: 0xe2e8f0 }));
      knob.position.set(...corner);
      dynamic.add(knob);
    };

    return () => {
      if (dirty.current) {
        dirty.current = false;
        rebuild();
      }
    };
  });

  const choose = (id: PresetId) => {
    const p = PRESETS.find((x) => x.value === id);
    if (!p) return;
    setPreset(id);
    setMatrix(p.m.map((r) => r.slice()));
    setMorph(0);
  };

  const { hand, d, triple } = verdict;
  const handWords = hand === 'right' ? 'right-handed' : hand === 'left' ? 'left-handed' : 'flat: no hand at all';

  let story: string | null = null;
  if (morph === null) {
    if (final.hand === 'flat')
      story =
        'det A = 0: the three columns lie in one plane (or on a line), so the cube is squashed flat and has no volume. Different points land on the same point, and A has no inverse.';
    else if (final.hand === 'left')
      story =
        'det A is negative: the box has volume |det A|, but it has been turned inside out. Look at the tripod: x, y, z used to make a right hand; now they make a left hand, as in a mirror.';
    else if (preset === 'shear') story = 'A shear slides layers of the cube past one another. The box leans over, but its base and height are unchanged, so det A = 1.';
    else if (preset === 'rotate') story = 'A rotation moves the cube without changing its shape or its hand: det A = 1.';
  }

  return (
    <DemoFrame>
      <div ref={containerRef} className="w-full" style={{ height: HEIGHT }} aria-label="The unit cube and its image, the parallelepiped on the columns of A. Drag to turn the view." />
      <DemoControls>
        <OptionGroup<PresetId | ''>
          aria-label="Start from a preset matrix"
          options={PRESETS.map((p) => ({ value: p.value, label: p.label }))}
          value={preset}
          onValueChange={(v) => v && choose(v)}
        />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <MatrixInput
            label="A ="
            value={matrix}
            onChange={(next) => {
              setPreset('');
              setMorph(null);
              setMatrix(next);
            }}
            columnColours={BASIS}
            min={-LIMIT}
            max={LIMIT}
            step={0.1}
            ariaLabel="The matrix A: its columns are where e one, e two and e three land"
          />
          <ActionButton primary onClick={() => setMorph(0)} disabled={morph !== null}>
            Morph from the identity
          </ActionButton>
        </div>
        {morph !== null && (
          <div className="text-sm text-muted-foreground">Morphing: (1 − t)I + tA with t = {fmt(ease(morph), 2)}. Watch the volume as it goes.</div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="det A (by elimination)" value={fmt(d, 3)} alarming={hand === 'left'} />
          <DemoStat label="a₁ · (a₂ × a₃), triple product" value={fmt(triple, 3)} alarming={hand === 'left'} />
          <DemoStat label="Volume of the box, |det A|" value={fmt(Math.abs(d), 3)} />
          <DemoStat label="Columns a₁, a₂, a₃ are" value={handWords} alarming={hand !== 'right'} />
        </div>
        {story && <DemoCallout tone={final.hand === 'right' ? undefined : 'rose'}>{story}</DemoCallout>}
        <Legend>
          <Key colour={INK.e1}>
            a<sub>1</sub> = Ae<sub>1</sub>
          </Key>
          <Key colour={INK.e2}>
            a<sub>2</sub> = Ae<sub>2</sub>
          </Key>
          <Key colour={INK.e3}>
            a<sub>3</sub> = Ae<sub>3</sub>
          </Key>
          <Key colour={INK.area}>image of the cube</Key>
          <Key colour={INK.flipped}>turned inside out, or flat</Key>
        </Legend>
        <DemoNote>
          Drag to turn the view; z points up and the faint wire frame is the unit cube. The little tripod inside has arms of three lengths, x longest and z shortest,
          and is carried along by A. Pick Reflection and morph: the box flattens to nothing halfway, then comes back turned over.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
