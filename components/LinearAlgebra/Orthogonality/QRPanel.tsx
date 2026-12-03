'use client';

import React, { useMemo, useState } from 'react';
import * as THREE from 'three';
import { lineFromPoints } from '@/components/Calculus/shared/three';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { column, det, dot, fmt, matMul, norm, vScale, type Matrix, type Vec } from '@/lib/linear-algebra/dense';
import { formatSci, orthogonalityLoss, qrPicture, rotationAbout, rotationAxisAngle } from '@/lib/linear-algebra/orthogonality';
import { addArrow, addLabel, show, showVec, useSubspaceScene, v3 } from '../Rank/space3d';
import { BASIS, INK, useAnimationLoop } from '../shared/canvas';
import { MatrixInput, MatrixView } from '../shared/MatrixView';
import { Key, Legend } from '../shared/ui';
import { sub } from './gsPicture';

/**
 * A = QR in 3D. The slider (or Play) runs t from 0 to 2. From 0 to 1 the standard frame is carried by
 * (1 − t)I + tR: R is upper triangular, so its first column stays on the x-axis and its second in the
 * floor; it only stretches and shears. From 1 to 2 everything is turned by Q (a rotation, after a flip
 * z ↦ −z when det Q = −1), and R's columns land exactly on A's columns, shown as grey targets. Picking
 * an entry rᵢⱼ draws the shadow of aⱼ on qᵢ, whose signed length is rᵢⱼ = qᵢ·aⱼ.
 */

const HEIGHT = 420;
const PLAY_SECONDS = 4;
type Shape = '3x3' | '3x2';

const PRESETS: Record<Shape, { id: string; label: string; a: Matrix }[]> = {
  '3x3': [
    { id: 'mix', label: 'A mix', a: [[1.5, 1, 0.5], [0.5, 1.5, -0.5], [1, 0, 1.5]] },
    { id: 'flip', label: 'Turned over', a: [[1, 2, 0], [2, 1, 0], [0, 0.5, 1.5]] },
    { id: 'triangular', label: 'Already triangular', a: [[2, 1, 0.5], [0, 1.5, 1], [0, 0, 1]] },
    { id: 'rotation', label: 'Already a rotation', a: [[0, -1, 0], [1, 0, 0], [0, 0, 1]] },
    { id: 'singular', label: 'Singular', a: [[1, 2, 1], [1, 2, 0], [0.5, 1, 2]] },
  ],
  '3x2': [
    { id: 'two', label: 'Two columns', a: [[2, 1], [0.5, 1.5], [1, 1.5]] },
    { id: 'steep', label: 'A steep pair', a: [[1, 0.5], [0, 0.5], [0, 2]] },
    { id: 'parallel', label: 'Parallel columns', a: [[1, 2], [1, 2], [0.5, 1]] },
  ],
};

const I3: Matrix = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];
const FLIP_END = 0.35;
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const mix = (p: Matrix, q: Matrix, s: number): Matrix => p.map((row, i) => row.map((x, j) => x + (q[i][j] - x) * s));

/** The frame (where e₁, e₂, e₃ have gone) and the image of R's columns at time t ∈ [0, 2]. */
function stateAt(t: number, R: Matrix, turnedOver: boolean, axis: Vec, angle: number): { frame: Matrix; cols: Matrix } {
  const n = R[0].length;
  const I = I3.map((r) => r.slice(0, n));
  if (t <= 1) return { frame: I3, cols: mix(I, R, smooth(t)) };
  const s = t - 1;
  let flip = 1;
  let turn = s;
  if (turnedOver) {
    flip = 1 - 2 * smooth(Math.min(1, s / FLIP_END));
    turn = Math.max(0, (s - FLIP_END) / (1 - FLIP_END));
  }
  const F = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, flip],
  ];
  const frame = matMul(rotationAbout(axis, smooth(turn) * angle), F) as Matrix;
  return { frame, cols: matMul(frame, R) as Matrix };
}

export function QRPanel() {
  const [shape, setShape] = useState<Shape>('3x3');
  const [a, setA] = useState<Matrix>(PRESETS['3x3'][0].a);
  const [preset, setPreset] = useState('mix');
  const [t, setT] = useState(2);
  const [playing, setPlaying] = useState(false);
  const [entry, setEntry] = useState('0-1');

  const n = a[0].length;
  const pic = useMemo(() => qrPicture(a), [a]);
  const rot = useMemo(() => rotationAxisAngle(pic.rotation) ?? { axis: [0, 0, 1], angle: 0 }, [pic]);
  const state = useMemo(() => stateAt(t, pic.R, pic.turnedOver, rot.axis, rot.angle), [t, pic, rot]);
  const [ei, ej] = entry.split('-').map(Number);
  const selI = Math.min(ei, n - 1);
  const selJ = Math.min(Math.max(ej, selI), n - 1);

  useAnimationLoop((dt) => {
    setT((old) => {
      const next = old + (2 * dt) / PLAY_SECONDS;
      if (next >= 2) {
        setPlaying(false);
        return 2;
      }
      return next;
    });
  }, playing);

  const containerRef = useSubspaceScene(
    { height: HEIGHT, axes: 3, cameraPosition: [5.6, -6.4, 4.2] },
    (group) => {
      const o: Vec = [0, 0, 0];
      // A's columns as grey targets.
      for (let j = 0; j < n; j++) {
        const c = column(a, j);
        if (norm(c) < 1e-9) continue;
        group.add(lineFromPoints([[0, 0, 0], c as [number, number, number]], '#64748b'));
        addLabel(group, `a${sub(j)}`, vScale(c, 1.08).map((x, i) => (i === 2 ? x + 0.18 : x)), '#94a3b8', 0.26);
      }
      // The frame: e's at first, Q's columns at the end.
      for (let i = 0; i < 3; i++) {
        const f = column(state.frame, i);
        addArrow(group, o, f, '#e2e8f0', i === selI && t >= 2 ? 0.03 : 0.016);
        if (t >= 2 || t <= 1) addLabel(group, `${t >= 2 ? 'q' : 'e'}${sub(i)}`, vScale(f, 1.25), '#e2e8f0', 0.24);
      }
      // The parallelogram on the first two moving columns, to show the shear.
      const c0 = column(state.cols, 0);
      const c1 = column(state.cols, Math.min(1, n - 1));
      const quad = new THREE.BufferGeometry().setFromPoints([v3(o), v3(c0), v3(c0.map((x, i) => x + c1[i])), v3(o), v3(c0.map((x, i) => x + c1[i])), v3(c1)]);
      group.add(new THREE.Mesh(quad, new THREE.MeshBasicMaterial({ color: INK.area, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })));
      // The moving columns: R's columns, then A's.
      for (let j = 0; j < n; j++) {
        const c = column(state.cols, j);
        if (norm(c) > 1e-9) addArrow(group, o, c, BASIS[j], 0.045);
      }
      // The selected entry: the shadow of a_j on q_i, at the end.
      if (t >= 2) {
        const q = column(pic.Q, selI);
        const aj = column(a, selJ);
        const shadow = vScale(q, dot(q, aj));
        if (norm(shadow) > 1e-9) addArrow(group, o, shadow, INK.projection, 0.035);
        if (norm(aj) > 1e-9) group.add(lineFromPoints([aj as [number, number, number], shadow as [number, number, number]], INK.projection, 0.8));
      }
    },
    [a, state, selI, selJ, t, pic],
  );

  const chooseShape = (s: Shape) => {
    setShape(s);
    setA(PRESETS[s][0].a.map((r) => r.slice()));
    setPreset(PRESETS[s][0].id);
    setT(2);
    setPlaying(false);
  };
  const choose = (id: string) => {
    const p = PRESETS[shape].find((x) => x.id === id);
    if (!p) return;
    setPreset(id);
    setA(p.a.map((r) => r.slice()));
    setT(0);
    setPlaying(true);
  };

  const entries: { value: string; label: string }[] = [];
  for (let j = 0; j < n; j++) for (let i = 0; i <= j; i++) entries.push({ value: `${i}-${j}`, label: `r${sub(i)}${sub(j)}` });

  const r = pic.R[selI][selJ];
  const later = selI === 1 ? 'q₁' : 'q₁ and q₂';
  const entryStory =
    selI !== selJ
      ? `r${sub(selI)}${sub(selJ)} = q${sub(selI)}·a${sub(selJ)} = ${show(r)}: how far a${sub(selJ)} reaches along q${sub(selI)}, the signed length of its emerald shadow. In Gram–Schmidt this is the shadow that gets subtracted.`
      : selI === 0
        ? `r₁₁ = q₁·a₁ = |a₁| = ${show(r)}: q₁ is a₁ scaled to length 1, so a₁ reaches exactly its own length along it.`
        : `r${sub(selI)}${sub(selJ)} = q${sub(selI)}·a${sub(selJ)} = ${show(r)}: the length of the new part of a${sub(selJ)}, the remainder left after taking away its shadows on ${later}.`;

  let phase: string;
  if (t <= 0) phase = 'The standard frame e₁, e₂, e₃.';
  else if (t < 1) phase = 'Applying R: it stretches and shears, keeping the first column on the x-axis and the second in the floor, because R is upper triangular.';
  else if (t < 2) phase = pic.turnedOver && t - 1 < FLIP_END ? 'det Q = −1, so Q first flips z to −z (a mirror)…' : 'Applying Q: a rigid turn that keeps every length and angle.';
  else phase = `Done: Q R = A. R’s columns have landed on A’s columns${pic.turnedOver ? ', after a mirror and a turn' : ', after a turn'}.`;

  const degenerate = Math.min(...Array.from({ length: n }, (_, k) => Math.abs(pic.R[k][k]))) < 1e-9;
  const rotText = rot.angle < 1e-9 ? 'none (Q = I)' : `${fmt((rot.angle * 180) / Math.PI, 1)}° about ${showVec(rot.axis)}`;

  return (
    <>
      <div
        ref={containerRef}
        className="w-full"
        style={{ height: HEIGHT }}
        aria-label="A equals Q R in three dimensions: the standard frame is stretched and sheared by R, then turned by Q onto the columns of A. Drag to turn the view."
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup
            aria-label="Shape of A"
            options={[
              { value: '3x3', label: '3 × 3' },
              { value: '3x2', label: '3 × 2' },
            ]}
            value={shape}
            onValueChange={chooseShape}
          />
          <OptionGroup aria-label="Start from a preset matrix" options={PRESETS[shape].map((p) => ({ value: p.id, label: p.label }))} value={preset} onValueChange={choose} />
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <MatrixInput
            label="A ="
            value={a}
            onChange={(next) => {
              setPreset('');
              setA(next);
            }}
            columnColours={BASIS}
            min={-3}
            max={3}
            step={0.5}
            ariaLabel="The matrix A to factor"
          />
          <span className="text-slate-400">=</span>
          <MatrixView label="Q" entries={pic.Q} digits={2} size="sm" />
          <MatrixView label="R" entries={pic.R} columnColours={BASIS} highlightCell={[selI, selJ]} digits={2} size="sm" />
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <ActionButton
            primary={!playing}
            onClick={() => {
              if (t >= 2) setT(0);
              setPlaying(!playing);
            }}
          >
            {playing ? 'Pause' : t >= 2 ? 'Play from the start' : 'Play'}
          </ActionButton>
          <LabeledSlider
            className="min-w-[220px] flex-1"
            label="Stage: 0 → 1 applies R, 1 → 2 applies Q"
            value={t}
            min={0}
            max={2}
            step={0.01}
            displayValue={fmt(t, 2)}
            onValueChange={(x) => {
              setPlaying(false);
              setT(x);
            }}
          />
        </div>
        <DemoCallout>{phase}</DemoCallout>
        <OptionGroup aria-label="Pick an entry of R" options={entries} value={`${selI}-${selJ}`} onValueChange={setEntry} />
        <DemoCallout tone="emerald">{entryStory}</DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="det Q" value={fmt(det(pic.Q), 3)} alarming={pic.turnedOver} />
          <DemoStat label="Q as a turn" value={pic.turnedOver ? `mirror, then ${rotText}` : rotText} className="col-span-2 sm:col-span-1" />
          <DemoStat label="‖QᵀQ − I‖" value={formatSci(orthogonalityLoss(pic.Q))} />
          <DemoStat label="‖A − QR‖" value={formatSci(pic.residual)} />
        </div>
        {degenerate && (
          <DemoCallout tone="amber">
            A diagonal entry of R is 0: some column of A adds nothing new to the ones before it. QR still exists (Householder’s method never divides by it), but Q’s
            matching column is then just some unit vector perpendicular to the others.
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.e1}>column 1</Key>
          <Key colour={INK.e2}>column 2</Key>
          {n === 3 && <Key colour={INK.e3}>column 3</Key>}
          <Key colour="#e2e8f0">the frame: e’s, then q’s</Key>
          <Key colour="#94a3b8">A’s columns (targets)</Key>
          <Key colour={INK.projection}>shadow for the chosen rᵢⱼ</Key>
        </Legend>
        <DemoNote>
          Drag to turn the view; z points up. Q comes from Householder’s method, with signs chosen so R’s diagonal is never negative. Values near 10⁻¹⁶ are the
          rounding level of double-precision arithmetic.
        </DemoNote>
      </DemoControls>
    </>
  );
}

