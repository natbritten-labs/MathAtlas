'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { addPoints, combination, negate, type RPoint } from '@/lib/bsd/curve';
import { getEntry } from '@/lib/bsd/catalogue';
import { canonicalHeight, heightMatrix, quadraticForm } from '@/lib/bsd/heights';
import { INK, MONO, label, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { comboName, digitsOfX, fixed, heightColour, num, pointText, useAfterMount } from './shared';

/**
 * The canonical height as a quadratic form. On 389a1 (rank 2, generators P and Q) every
 * combination aP + bQ with −4 ≤ a, b ≤ 4 is computed exactly and its ĥ found from the point by
 * local heights; the cells are coloured by that ĥ, and the level sets of the quadratic form
 * nᵀMn, drawn from the 2 × 2 height matrix alone, are ellipses that the colours follow. Tapping
 * cells compares the two for one point and checks the parallelogram law for two.
 */

const LABEL = '389a1';
const SPAN = 4;
const NAMES = ['P', 'Q'];
const LEVELS = [0.5, 2, 4.5, 8, 12.5, 18];

interface Cell {
  a: number;
  b: number;
  point: RPoint;
  hhat: number;
  form: number;
  digits: number;
}

interface Data {
  M: number[][];
  cells: Cell[];
  maxH: number;
  worst: number;
}

function compute(): Data {
  const e = getEntry(LABEL);
  const M = heightMatrix(e.curve, e.generators);
  const cells: Cell[] = [];
  for (let b = SPAN; b >= -SPAN; b--) {
    for (let a = -SPAN; a <= SPAN; a++) {
      const point = combination(e.curve, [a, b], e.generators);
      cells.push({ a, b, point, hhat: canonicalHeight(e.curve, point), form: quadraticForm(M, [a, b]), digits: digitsOfX(point) });
    }
  }
  return { M, cells, maxH: Math.max(...cells.map((c) => c.hhat)), worst: Math.max(...cells.map((c) => Math.abs(c.hhat - c.form))) };
}

/** A coefficient for a written-out sum: 3, or (−3). */
const paren = (n: number) => (n < 0 ? `(−${-n})` : String(n));

const cellAt = (data: Data, a: number, b: number) => data.cells.find((c) => c.a === a && c.b === b) ?? null;

type Slot = 'A' | 'B';

export function TheCanonicalHeight() {
  const data = useAfterMount(compute, LABEL);
  return (
    <DemoFrame>
      {data === null ? <div className="p-4 text-sm text-muted-foreground">computing 81 points and their heights…</div> : <FormPanel data={data} />}
    </DemoFrame>
  );
}

function FormPanel({ data }: { data: Data }) {
  const [A, setA] = useState<[number, number]>([1, 1]);
  const [B, setB] = useState<[number, number]>([2, -1]);
  const [slot, setSlot] = useState<Slot>('A');
  const [ellipses, setEllipses] = useState(true);
  const e = getEntry(LABEL);
  const E = e.curve;
  const { M } = data;

  const cA = cellAt(data, A[0], A[1])!;
  const cB = cellAt(data, B[0], B[1])!;

  // The parallelogram law, from the points themselves.
  const lhs = useMemo(
    () => canonicalHeight(E, addPoints(E, cA.point, cB.point)) + canonicalHeight(E, addPoints(E, cA.point, negate(E, cB.point))),
    [E, cA, cB],
  );
  const rhs = 2 * cA.hhat + 2 * cB.hhat;

  const choose = (a: number, b: number) => {
    if (slot === 'A') setA([a, b]);
    else setB([a, b]);
    setSlot((s) => (s === 'A' ? 'B' : 'A'));
  };

  return (
    <>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <FormCanvas data={data} A={A} B={B} ellipses={ellipses} onPick={choose} onMove={(da, db) => {
          const move = ([a, b]: [number, number]): [number, number] => [Math.max(-SPAN, Math.min(SPAN, a + da)), Math.max(-SPAN, Math.min(SPAN, b + db))];
          if (slot === 'A') setA(move);
          else setB(move);
        }} />
        <div className="space-y-3 text-sm">
          <MatrixReadout M={M} />
          <PointReadout name="A" cell={cA} M={M} colour={INK.sum} />
          <PointReadout name="B" cell={cB} M={M} colour={INK.accent} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="The next tap chooses"
            options={[
              { value: 'A', label: 'Next tap sets A' },
              { value: 'B', label: 'Next tap sets B' },
            ]}
            value={slot}
            onValueChange={setSlot}
          />
          <ToggleButton pressed={ellipses} onPressedChange={setEllipses}>
            Ellipses of the form
          </ToggleButton>
        </div>
        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Parallelogram law, from the points</div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat value={fixed(lhs, 9)} label={`ĥ(A + B) + ĥ(A − B), with A + B = ${comboName([A[0] + B[0], A[1] + B[1]], NAMES)} and A − B = ${comboName([A[0] - B[0], A[1] - B[1]], NAMES)}`} tone="rose" />
          <DemoStat value={fixed(rhs, 9)} label="2ĥ(A) + 2ĥ(B)" tone="amber" />
          <DemoStat value={num(Math.abs(lhs - rhs), 2)} label="difference" />
        </div>
        <DemoCallout tone="cyan">
          {`Across all 81 cells, ĥ computed from the point and the form a²ĥ(P) + 2ab⟨P, Q⟩ + b²ĥ(Q) from three numbers differ by at most ${num(data.worst, 2)}. The colours were painted from the points; the ellipses come from the matrix, and they line up. The parallelogram law is the same fact seen another way: it holds exactly for squared lengths, and ĥ behaves like one.`}
        </DemoCallout>
        <Legend>
          <Key colour={heightColour(0.75)}>cell colour: ĥ(aP + bQ), from the point</Key>
          <Key colour={INK.accent}>ellipses aP + bQ with nᵀMn = constant</Key>
          <Key colour={INK.sum}>A</Key>
          <Key colour={INK.accent}>B</Key>
        </Legend>
        <DemoNote>
          Each cell is the point aP + bQ on {e.equation}, with P = {pointText(e.generators[0])} and Q = {pointText(e.generators[1])}, a horizontal and b vertical. Heights are
          canonical heights in the LMFDB normalisation, computed from local heights, not from the matrix.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function MatrixReadout({ M }: { M: number[][] }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="font-mono text-xs tabular-nums">
        <caption className="mb-1 text-left font-sans text-xs text-muted-foreground">The height matrix M of P and Q (the form is nᵀMn)</caption>
        <tbody>
          <tr>
            <td className="px-2 py-0.5 text-muted-foreground">ĥ(P) =</td>
            <td className="px-2 py-0.5 text-right" style={{ color: INK.generator }}>
              {fixed(M[0][0], 10)}
            </td>
            <td className="px-2 py-0.5 text-muted-foreground">⟨P, Q⟩ =</td>
            <td className="px-2 py-0.5 text-right">{fixed(M[0][1], 10)}</td>
          </tr>
          <tr>
            <td className="px-2 py-0.5 text-muted-foreground">⟨Q, P⟩ =</td>
            <td className="px-2 py-0.5 text-right">{fixed(M[1][0], 10)}</td>
            <td className="px-2 py-0.5 text-muted-foreground">ĥ(Q) =</td>
            <td className="px-2 py-0.5 text-right" style={{ color: INK.generator }}>
              {fixed(M[1][1], 10)}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function PointReadout({ name, cell, M, colour }: { name: string; cell: Cell; M: number[][]; colour: string }) {
  const { a, b } = cell;
  return (
    <div className="space-y-1 rounded-lg border border-border p-3">
      <div className="font-semibold" style={{ color: colour }}>
        {name} = {comboName([a, b], NAMES)}
      </div>
      <div className="relative max-h-24 overflow-auto break-all font-mono text-xs" style={{ color: INK.point }}>
        {pointText(cell.point, 30)}
      </div>
      <div className="text-xs text-muted-foreground">{cell.point === null ? 'the point at infinity' : `${cell.digits} digits in x`}</div>
      <div className="grid grid-cols-1 gap-x-3 font-mono text-xs tabular-nums sm:grid-cols-2">
        <div>
          <span className="text-muted-foreground">ĥ from the point: </span>
          <span style={{ color: INK.point }}>{fixed(cell.hhat, 12)}</span>
        </div>
        <div>
          <span className="text-muted-foreground">from the matrix: </span>
          <span style={{ color: INK.accent }}>{fixed(cell.form, 12)}</span>
        </div>
      </div>
      <div className="font-mono text-xs text-muted-foreground">
        {`= ${paren(a)}²·${fixed(M[0][0], 4)} + 2·${paren(a)}·${paren(b)}·(${fixed(M[0][1], 4)}) + ${paren(b)}²·${fixed(M[1][1], 4)}; they differ by ${num(Math.abs(cell.hhat - cell.form), 2)}`}
      </div>
    </div>
  );
}

function FormCanvas({
  data,
  A,
  B,
  ellipses,
  onPick,
  onMove,
}: {
  data: Data;
  A: [number, number];
  B: [number, number];
  ellipses: boolean;
  onPick: (a: number, b: number) => void;
  onMove: (da: number, db: number) => void;
}) {
  const layout = (width: number, height: number) => {
    const size = Math.min(width, height) - 8;
    const cell = size / (2 * SPAN + 1.6);
    const cx = width / 2;
    const cy = height / 2;
    return { cell, X: (a: number) => cx + a * cell, Y: (b: number) => cy - b * cell };
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const { cell, X, Y } = layout(width, height);
      const scale = Math.sqrt(data.maxH);
      // Cells, coloured by ĥ from the point.
      for (const c of data.cells) {
        ctx.fillStyle = heightColour(Math.sqrt(c.hhat) / scale);
        const s = cell * 0.86;
        ctx.beginPath();
        ctx.roundRect(X(c.a) - s / 2, Y(c.b) - s / 2, s, s, 3);
        ctx.fill();
      }
      // Axes through O.
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(X(-SPAN - 0.6), Y(0));
      ctx.lineTo(X(SPAN + 0.6), Y(0));
      ctx.moveTo(X(0), Y(-SPAN - 0.6));
      ctx.lineTo(X(0), Y(SPAN + 0.6));
      ctx.stroke();
      // Level sets nᵀMn = c, from the matrix.
      if (ellipses) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(X(-SPAN - 0.55), Y(SPAN + 0.55), cell * (2 * SPAN + 1.1), cell * (2 * SPAN + 1.1));
        ctx.clip();
        for (const level of LEVELS) {
          ctx.beginPath();
          let tipX = 0;
          let tipY = 0;
          for (let i = 0; i <= 240; i++) {
            const t = (i / 240) * 2 * Math.PI;
            const u = [Math.cos(t), Math.sin(t)];
            const r = Math.sqrt(level / quadraticForm(data.M, u));
            const px = X(r * u[0]);
            const py = Y(r * u[1]);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
            if (i === 30) {
              tipX = px;
              tipY = py;
            }
          }
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 1.4;
          ctx.stroke();
          label(ctx, fixed(level, 1), tipX + 3, tipY - 3, INK.accent, 'left', MONO);
        }
        ctx.restore();
      }
      // The parallelogram O, A, A + B, B.
      const corners: [number, number][] = [
        [0, 0],
        [A[0], A[1]],
        [A[0] + B[0], A[1] + B[1]],
        [B[0], B[1]],
      ];
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = INK.chord;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      corners.forEach(([a, b], i) => (i ? ctx.lineTo(X(a), Y(b)) : ctx.moveTo(X(a), Y(b))));
      ctx.closePath();
      ctx.moveTo(X(A[0] - B[0]), Y(A[1] - B[1]));
      ctx.lineTo(X(A[0]), Y(A[1]));
      ctx.stroke();
      ctx.restore();
      const ring = (a: number, b: number, colour: string, text: string) => {
        const inside = Math.abs(a) <= SPAN + 0.5 && Math.abs(b) <= SPAN + 0.5;
        if (!inside) return;
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(X(a) - cell * 0.47, Y(b) - cell * 0.47, cell * 0.94, cell * 0.94);
        label(ctx, text, X(a), Y(b) + 4, colour, 'center', MONO);
      };
      ring(A[0] + B[0], A[1] + B[1], INK.chord, 'A+B');
      ring(A[0] - B[0], A[1] - B[1], INK.chord, 'A−B');
      ring(B[0], B[1], INK.accent, 'B');
      ring(A[0], A[1], INK.sum, 'A');
      label(ctx, 'O', X(0) - cell * 0.3, Y(0) + cell * 0.32, INK.measured, 'center', MONO);
      label(ctx, 'a →', X(SPAN + 0.55), Y(0) - 6, INK.dim, 'right');
      label(ctx, 'b ↑', X(0) + 6, Y(SPAN + 0.55) + 10, INK.dim);
    },
    [data, A, B, ellipses],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const r = e.currentTarget.getBoundingClientRect();
    const { cell } = layout(r.width, r.height);
    const a = Math.round((px - r.width / 2) / cell);
    const b = Math.round((r.height / 2 - py) / cell);
    if (Math.abs(a) <= SPAN && Math.abs(b) <= SPAN) onPick(a, b);
  };

  return (
    <canvas
      ref={ref}
      onPointerDown={pick}
      tabIndex={0}
      onKeyDown={(e) => {
        const step: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
        const d = step[e.key];
        if (!d) return;
        e.preventDefault();
        onMove(d[0], d[1]);
      }}
      className="h-[380px] w-full cursor-pointer rounded-lg"
      aria-label="A nine by nine grid of the points aP + bQ on 389a1, each cell coloured by its canonical height, with ellipses where the quadratic form takes the values 0.5 to 18. Tap a cell to choose it, or use the arrow keys to move the point being set."
    />
  );
}
