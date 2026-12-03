'use client';

import React, { useState } from 'react';
import { useBoard } from '@/components/Geometry/shared/board';
import type { Vec as Pt } from '@/lib/geometry/core';
import { BASIS, INK } from '@/components/LinearAlgebra/shared/canvas';
import { Key, Legend } from '@/components/LinearAlgebra/shared/ui';
import { MatrixView } from '@/components/LinearAlgebra/shared/MatrixView';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { det, type Matrix } from '@/lib/linear-algebra/dense';
import { basisInverse, coordinatesIn, formatEntry } from '@/lib/linear-algebra/basis';
import { ORIGIN, combo, drawBasisGrid, drawRoute, snapTenth } from './grid';

/**
 * One arrow, two descriptions. The faint square grid is the standard basis e₁, e₂; the tinted grid
 * is drawn by a basis b₁, b₂ the reader drags. The vector x is the same arrow throughout, but its
 * coordinates differ: (x₁, x₂) in the standard grid, (c₁, c₂) in the new one, and P = [b₁ b₂]
 * converts between them, P·c = x.
 */

type Id = 'b1' | 'b2' | 'x';

const VIEW = { xMin: -4.5, xMax: 4.5, yMin: -3, yMax: 4.2 };
const LIMIT = 4;

interface Preset {
  id: string;
  label: string;
  b1: [number, number];
  b2: [number, number];
}

const PRESETS: Preset[] = [
  { id: 'skewed', label: 'Skewed', b1: [2, 1], b2: [-1, 1] },
  { id: 'standard', label: 'Standard', b1: [1, 0], b2: [0, 1] },
  { id: 'stretched', label: 'Stretched', b1: [2, 0], b2: [0, 0.5] },
  { id: 'turned', label: 'Turned', b1: [1, 1], b2: [-1, 1] },
  { id: 'nearly', label: 'Nearly parallel', b1: [2, 1], b2: [1.8, 1.1] },
  { id: 'parallel', label: 'Parallel', b1: [2, 1], b2: [-1, -0.5] },
];

const INITIAL: Record<Id, Pt> = {
  b1: { x: 2, y: 1 },
  b2: { x: -1, y: 1 },
  x: { x: 3, y: 3 },
};

const basisMatrix = (b1: Pt, b2: Pt): Matrix => [
  [b1.x, b2.x],
  [b1.y, b2.y],
];

const col = (v: readonly (number | string)[], colour?: string) => (
  <MatrixView entries={v.map((t) => [typeof t === 'number' ? formatEntry(t) : t])} columnColours={[colour]} size="sm" />
);

export function TwoDescriptions() {
  const [preset, setPreset] = useState('skewed');
  const [snapToGrid, setSnapToGrid] = useState(false);
  const [showStandard, setShowStandard] = useState(true);

  const { ref, points, setPoints, bind } = useBoard<Id>({
    view: VIEW,
    initial: INITIAL,
    constrain: (id, p, all) => {
      if (id !== 'x') {
        setPreset('');
        return { x: snapTenth(p.x, LIMIT), y: snapTenth(p.y, LIMIT) };
      }
      if (snapToGrid) {
        const P = basisMatrix(all.b1, all.b2);
        const c = coordinatesIn(P, [p.x, p.y]);
        if (c) {
          const q = combo(Math.round(c[0]), all.b1, Math.round(c[1]), all.b2);
          if (Math.abs(q.x) <= 4.4 && Math.abs(q.y) <= 4.1) return q;
        }
      }
      return { x: snapTenth(p.x, 4.4), y: snapTenth(p.y, 4.1) };
    },
    deps: [showStandard],
    draw: (b, pts) => {
      const { b1, b2, x } = pts;
      const P = basisMatrix(b1, b2);
      const c = coordinatesIn(P, [x.x, x.y]);
      b.grid(1, INK.gridBefore);
      b.axes(1, INK.axis);
      if (c) drawBasisGrid(b, b1, b2);
      else if (Math.hypot(b1.x, b1.y) > 1e-9 || Math.hypot(b2.x, b2.y) > 1e-9) {
        // the single line both basis vectors lie on
        const along = Math.hypot(b1.x, b1.y) > 1e-9 ? b1 : b2;
        b.line(ORIGIN, along, { colour: INK.error, width: 1.5, dash: [6, 5] });
      }
      // the standard route: x₁ along e₁, then x₂ along e₂
      if (showStandard) {
        b.segment(ORIGIN, { x: x.x, y: 0 }, { colour: 'rgba(226, 232, 240, 0.45)', width: 1.5, dash: [4, 4] });
        b.segment({ x: x.x, y: 0 }, x, { colour: 'rgba(226, 232, 240, 0.45)', width: 1.5, dash: [4, 4] });
      }
      if (c) drawRoute(b, c[0], b1, c[1], b2, 2.5);
      b.arrow(ORIGIN, b1, INK.e1, 3.5);
      b.arrow(ORIGIN, b2, INK.e2, 3.5);
      b.arrow(ORIGIN, x, INK.vector, 2.5);
      b.handle(b1, undefined, INK.e1);
      b.handle(b2, undefined, INK.e2);
      b.handle(x, undefined, INK.vector);
      b.text(b1, 'b_1', { colour: INK.e1, dx: 10, dy: 14 });
      b.text(b2, 'b_2', { colour: INK.e2, dx: -24, dy: -10 });
      b.text(x, 'x', { colour: INK.vector, dx: 10, dy: -10 });
      b.point(ORIGIN, INK.text, 3);
    },
  });

  const { b1, b2 } = points;
  const P = basisMatrix(b1, b2);
  const x = [points.x.x, points.x.y];
  const c = coordinatesIn(P, x);
  const Pinv = basisInverse(P);
  const d = det(P);
  const big = c ? Math.max(Math.abs(c[0]), Math.abs(c[1])) > 12 : false;
  const zeroVector = Math.hypot(b1.x, b1.y) < 1e-9 || Math.hypot(b2.x, b2.y) < 1e-9;

  const choose = (id: string) => {
    const p = PRESETS.find((q) => q.id === id);
    if (!p) return;
    setPreset(id);
    setPoints((old) => ({ ...old, b1: { x: p.b1[0], y: p.b1[1] }, b2: { x: p.b2[0], y: p.b2[1] } }));
  };

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        {...bind}
        className="h-[380px] w-full touch-none bg-[#0a0a1a] outline-none"
        aria-label="The plane with the standard grid and the grid of the basis b one, b two: drag b one, b two and the vector x"
      />
      <DemoControls>
        <OptionGroup aria-label="Choose a basis" options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={preset} onValueChange={choose} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={snapToGrid} onPressedChange={setSnapToGrid}>
            Snap x to the new grid
          </ToggleButton>
          <ToggleButton pressed={showStandard} onPressedChange={setShowStandard}>
            Show the standard route
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat label="x in the standard basis (x₁, x₂)" value={`(${formatEntry(x[0])}, ${formatEntry(x[1])})`} />
          <DemoStat label="x in the basis b₁, b₂ (c₁, c₂)" value={c ? `(${formatEntry(c[0])}, ${formatEntry(c[1])})` : '—'} alarming={!c} />
          <DemoStat label="det P (area of the b₁, b₂ cell)" value={formatEntry(d)} alarming={!c} />
          <DemoStat label="b₁, b₂ a basis?" value={c ? 'yes' : 'no'} alarming={!c} />
        </div>
        <div className="space-y-3 rounded-lg border border-border/60 p-3">
          <div className="flex flex-wrap items-center gap-2 font-mono text-sm text-slate-300" aria-label="Coordinates in the new basis turned into standard coordinates: P times c equals x">
            <span className="font-sans text-xs text-muted-foreground">new → standard:</span>
            <MatrixView label="P =" entries={P.map((r) => r.map((v) => formatEntry(v)))} columnColours={BASIS} size="sm" />
            {c ? (
              <>
                <span>·</span>
                {col(c, INK.accent)}
                <span>=</span>
                <span>{formatEntry(c[0])} ·</span>
                {col([b1.x, b1.y], INK.e1)}
                <span>+ {formatEntry(c[1])} ·</span>
                {col([b2.x, b2.y], INK.e2)}
                <span>=</span>
                {col(x, INK.vector)}
              </>
            ) : (
              <span className="font-sans text-xs text-muted-foreground">no c exists for every x: P squashes the plane onto a line</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-sm text-slate-300" aria-label="Standard coordinates turned into coordinates in the new basis: P inverse times x equals c">
            <span className="font-sans text-xs text-muted-foreground">standard → new:</span>
            {Pinv && c ? (
              <>
                <MatrixView label="P⁻¹ =" entries={Pinv.map((r) => r.map((v) => formatEntry(v)))} size="sm" />
                <span>·</span>
                {col(x, INK.vector)}
                <span>=</span>
                {col(c, INK.accent)}
              </>
            ) : (
              <span>P⁻¹ = —</span>
            )}
          </div>
        </div>
        {!c && (
          <DemoCallout tone="rose">
            {zeroVector
              ? 'One of the basis vectors is zero, so b₁ and b₂ are not a basis: they cannot reach every point, and x has no coordinates in them. P has no inverse.'
              : 'b₁ and b₂ lie on one line (the dashed red line), so they are not a basis: their combinations only reach that line. x has no coordinates in them (or, if x is on the line, many), and P has no inverse.'}
          </DemoCallout>
        )}
        {big && (
          <DemoCallout>
            The basis is nearly flat, so reaching x takes large multiples of b₁ and b₂ that almost cancel: a small move of x changes its new coordinates a lot.
          </DemoCallout>
        )}
        <Legend>
          <Key colour={INK.e1}>
            b<sub>1</sub> and c<sub>1</sub>b<sub>1</sub>
          </Key>
          <Key colour={INK.e2}>
            b<sub>2</sub> and c<sub>2</sub>b<sub>2</sub>
          </Key>
          <Key colour={INK.vector}>x (the same arrow in both)</Key>
        </Legend>
        <DemoNote>
          Drag the sky and amber handles to change the basis and the white handle to move x. The tinted lines are the new grid (sky lines run along b₁, amber
          along b₂); the faint square grid and the dashed white path are the standard description. Coordinates snap to tenths; the arrow keys move the last
          handle you touched.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
