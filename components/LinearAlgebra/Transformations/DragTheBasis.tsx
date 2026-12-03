'use client';

import React, { useMemo, useState } from 'react';
import { useBoard } from '@/components/Geometry/shared/board';
import type { Vec as P } from '@/lib/geometry/core';
import { BASIS, INK, useAnimationLoop } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend, clamp } from '@/components/LinearAlgebra/shared/ui';
import { MatrixInput, MatrixView } from '@/components/LinearAlgebra/shared/MatrixView';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { det, fmt, type Matrix } from '@/lib/linear-algebra/dense';
import { combineColumns, ease, interpolateFromIdentity } from '@/lib/linear-algebra/maps';
import { F_SHAPE, apply2, drawGridAfter, drawGridBefore } from './figure';

/**
 * Drag the basis: the module’s signature picture. The handles are where e₁ and e₂ land, which are the
 * columns of the matrix; the whole grid, the letter F and the vector x follow. The matrix can be typed
 * too, and the board follows it. A x is built tip to tail as x₁·Ae₁ + x₂·Ae₂.
 */

type Id = 'a1' | 'a2' | 'x';

const VIEW = { xMin: -4, xMax: 4, yMin: -3.3, yMax: 3.3 };
const LIMIT = 4;
const MORPH_SECONDS = 1.8;

const snap = (v: number, lim = LIMIT) => Math.round(clamp(v, -lim, lim) * 10) / 10;

interface Preset {
  id: string;
  label: string;
  a1: [number, number];
  a2: [number, number];
}

const PRESETS: Preset[] = [
  { id: 'start', label: 'A mix', a1: [1.5, 0.5], a2: [-0.5, 1] },
  { id: 'identity', label: 'Identity', a1: [1, 0], a2: [0, 1] },
  { id: 'rotate', label: 'Quarter turn', a1: [0, 1], a2: [-1, 0] },
  { id: 'shear', label: 'Shear', a1: [1, 0], a2: [1, 1] },
  { id: 'stretch', label: 'Stretch', a1: [2, 0], a2: [0, 0.5] },
  { id: 'mirror', label: 'Mirror', a1: [-1, 0], a2: [0, 1] },
  { id: 'flatten', label: 'Flatten', a1: [1, 0.5], a2: [2, 1] },
];

const INITIAL = {
  a1: { x: 1.5, y: 0.5 },
  a2: { x: -0.5, y: 1 },
  x: { x: 1.5, y: 1 },
};

const matrixOf = (a1: P, a2: P): Matrix => [
  [a1.x, a2.x],
  [a1.y, a2.y],
];

export function DragTheBasis() {
  const [morph, setMorph] = useState<number | null>(null);
  const [showSteps, setShowSteps] = useState(true);
  const [preset, setPreset] = useState('start');

  useAnimationLoop(
    (dt) =>
      setMorph((m) => {
        if (m === null) return null;
        const next = m + dt / MORPH_SECONDS;
        return next >= 1 ? null : next;
      }),
    morph !== null,
  );

  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: INITIAL,
    draggable: () => morph === null,
    constrain: (id, p) => {
      if (id !== 'x') setPreset('');
      return { x: snap(p.x, id === 'x' ? 3.8 : LIMIT), y: snap(p.y, id === 'x' ? 3.2 : LIMIT) };
    },
    deps: [morph, showSteps],
    draw: (b, pts) => {
      const target = matrixOf(pts.a1, pts.a2);
      const m = morph === null ? target : interpolateFromIdentity(target, ease(morph));
      const flipped = det(m) < -1e-9;
      drawGridBefore(b);
      // the original F, faint, then its image
      b.polygon(
        F_SHAPE.map(([x, y]) => ({ x, y })),
        { colour: 'rgba(148, 163, 184, 0.45)', width: 1, dash: [4, 4] },
      );
      drawGridAfter(b, m);
      b.polygon(
        F_SHAPE.map((p) => apply2(m, p)),
        { colour: flipped ? INK.flipped : INK.area, fill: flipped ? INK.flippedSoft : INK.areaSoft, width: 1.5 },
      );
      // the original basis, dashed and faint
      const o = { x: 0, y: 0 };
      b.segment(o, { x: 1, y: 0 }, { colour: 'rgba(56, 189, 248, 0.4)', width: 1.5, dash: [3, 3] });
      b.segment(o, { x: 0, y: 1 }, { colour: 'rgba(251, 191, 36, 0.4)', width: 1.5, dash: [3, 3] });

      const c1 = { x: m[0][0], y: m[1][0] };
      const c2 = { x: m[0][1], y: m[1][1] };
      const x = pts.x;
      const ax = apply2(m, [x.x, x.y]);
      // the input vector x on the original grid
      b.arrow(o, x, INK.vector, 2);
      b.text(x, 'x', { colour: INK.vector, dx: 8, dy: 12 });
      // A x built tip to tail: x₁·Ae₁, then x₂·Ae₂
      if (showSteps) {
        const first = { x: x.x * c1.x, y: x.x * c1.y };
        b.arrow(o, first, INK.e1, 2);
        b.arrow(first, ax, INK.e2, 2);
        b.point(first, INK.text, 2.5);
      }
      b.arrow(o, ax, INK.image, 3);
      b.text(ax, 'Ax', { colour: INK.image, dx: 8, dy: -10 });
      // the columns: where e₁ and e₂ land
      b.arrow(o, c1, INK.e1, 3);
      b.arrow(o, c2, INK.e2, 3);
      b.handle(c1, undefined, INK.e1);
      b.handle(c2, undefined, INK.e2);
      b.text(c1, 'Ae_1', { colour: INK.e1, dx: 10, dy: 14 });
      b.text(c2, 'Ae_2', { colour: INK.e2, dx: 10, dy: -12 });
      b.handle(x, undefined, INK.vector);
      b.point(o, INK.text, 3);
    },
  });

  const A = matrixOf(points.a1, points.a2);
  const shown = morph === null ? A : interpolateFromIdentity(A, ease(morph));
  const x = [points.x.x, points.x.y];
  const combo = combineColumns(A, x);
  const d = det(A);
  const zero = A.every((row) => row.every((v) => v === 0));
  const flat = !zero && Math.abs(d) < 1e-9;

  const choose = (id: string) => {
    const p = PRESETS.find((q) => q.id === id);
    if (!p) return;
    setPreset(id);
    setPoints((old) => ({ ...old, a1: { x: p.a1[0], y: p.a1[1] }, a2: { x: p.a2[0], y: p.a2[1] } }));
  };

  const onMatrix = (next: number[][]) => {
    setPreset('');
    setPoints((old) => ({ ...old, a1: { x: next[0][0], y: next[1][0] }, a2: { x: next[0][1], y: next[1][1] } }));
  };

  const column = (v: number[], colour: string) => <MatrixView entries={v.map((t) => [t])} columnColours={[colour]} size="sm" />;

  const note = useMemo(() => {
    if (zero) return 'Both columns are zero: every vector lands on the origin. This is the zero map.';
    if (flat)
      return 'The two columns point along one line, so the whole plane is squashed onto that line and the F becomes a sliver. Different vectors now land on the same point.';
    if (d < 0) return 'The F has been turned over: this map flips the plane, so its mirror image appears (shaded rose).';
    return null;
  }, [zero, flat, d]);

  return (
    <DemoFrame>
      <canvas ref={ref} {...bind} className="h-[380px] w-full touch-none bg-[#0a0a1a] outline-none" aria-label="The plane after the transformation: drag the tips of A e one, A e two and the vector x" />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => setMorph(0)} disabled={morph !== null}>
            Animate from identity
          </ActionButton>
          <ToggleButton pressed={showSteps} onPressedChange={setShowSteps}>
            Show x₁·Ae₁ + x₂·Ae₂
          </ToggleButton>
        </div>
        <OptionGroup
          aria-label="Start from a preset matrix"
          options={PRESETS.map((p) => ({ value: p.id, label: p.label }))}
          value={preset}
          onValueChange={choose}
        />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <MatrixInput
            label="A ="
            value={A}
            onChange={onMatrix}
            columnColours={BASIS}
            min={-LIMIT}
            max={LIMIT}
            step={0.1}
            ariaLabel="The matrix A: its columns are where e one and e two land"
          />
          {combo && (
            <div className="flex flex-wrap items-center gap-2 font-mono text-sm text-slate-300" aria-label="A x as a combination of the columns">
              <span>
                Ax = <span style={{ color: INK.vector }}>{fmt(x[0], 2)}</span> ·
              </span>
              {column([A[0][0], A[1][0]], INK.e1)}
              <span>
                + <span style={{ color: INK.vector }}>{fmt(x[1], 2)}</span> ·
              </span>
              {column([A[0][1], A[1][1]], INK.e2)}
              <span>=</span>
              {column(combo.result, INK.image)}
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="x (drag the white handle)" value={`(${fmt(x[0], 2)}, ${fmt(x[1], 2)})`} />
          <DemoStat label="Ax, where x lands" value={combo ? `(${fmt(combo.result[0], 2)}, ${fmt(combo.result[1], 2)})` : '—'} />
          <DemoStat label="Ae₁, the first column" value={`(${fmt(A[0][0], 2)}, ${fmt(A[1][0], 2)})`} />
          <DemoStat label="Ae₂, the second column" value={`(${fmt(A[0][1], 2)}, ${fmt(A[1][1], 2)})`} />
        </div>
        {morph !== null && (
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <span>Morphing: (1 − t)I + tA with t = {fmt(ease(morph), 2)}</span>
            <MatrixView entries={shown} columnColours={BASIS} size="sm" />
          </div>
        )}
        {note && <DemoCallout tone={d < 0 && !flat ? 'rose' : undefined}>{note}</DemoCallout>}
        <Legend>
          <Key colour={INK.e1}>
            Ae<sub>1</sub>, column 1
          </Key>
          <Key colour={INK.e2}>
            Ae<sub>2</sub>, column 2
          </Key>
          <Key colour={INK.vector}>x</Key>
          <Key colour={INK.image}>Ax</Key>
          <Key colour={INK.area}>the F, carried along</Key>
        </Legend>
        <DemoNote>
          Drag the sky and amber handles (or type the matrix) and the indigo grid follows; the faint grid and dashed F are where things started. The arrow keys move
          the last handle you touched. Coordinates snap to tenths.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
