'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { vec } from '@/lib/geometry/core';
import {
  type P2,
  blendPaths,
  intersectionNumber,
  loopPath,
  piecesInSquare,
  primitiveClass,
  sumPaths,
  torusCrossings,
} from '@/lib/hodge/loop-classes';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { type Board, type View, makeBoard } from '@/components/Geometry/shared/board';
import { INK, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { signed } from './shared';

/**
 * The flat torus: a square with opposite sides glued. Two straight loops of classes (m₁, n₁) and
 * (m₂, n₂); their crossings counted on the picture against |m₁n₂ − m₂n₁|, with signs; bending the
 * second loop adds crossings in cancelling pairs. The third loop is their sum, and the animation
 * joins the two loops at a crossing and slides the result to the straight loop of class (m₁ + m₂, n₁ + n₂).
 */

const VIEW: View = { xMin: -0.34, xMax: 1.34, yMin: -0.3, yMax: 1.3 };
const START1: P2 = [0.1234, 0.3141];
const START2: P2 = [0.5772, 0.0618];
const LIMIT = 5;
/** Seconds for the sum to straighten. */
const SLIDE_TIME = 3;

const toVec = (p: P2) => vec(p[0], p[1]);

/** Change one entry of a class by ±1 within ±LIMIT, skipping over (0, 0). */
function stepClass(c: P2, index: 0 | 1, delta: number): P2 {
  const next: P2 = [c[0], c[1]];
  next[index] = Math.max(-LIMIT, Math.min(LIMIT, next[index] + delta));
  if (next[0] === 0 && next[1] === 0) next[index] = Math.max(-LIMIT, Math.min(LIMIT, next[index] + delta));
  if (next[0] === 0 && next[1] === 0) return c;
  return next;
}

function Stepper({ label, value, onStep, colour }: { label: string; value: number; onStep: (delta: number) => void; colour: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="w-6 text-xs italic" style={{ color: colour }}>
        {label}
      </span>
      <ActionButton onClick={() => onStep(-1)} disabled={value <= -LIMIT} aria-label={`Decrease ${label}`}>
        −
      </ActionButton>
      <span className="w-7 text-center font-mono text-sm tabular-nums">{signed(value)}</span>
      <ActionButton onClick={() => onStep(1)} disabled={value >= LIMIT} aria-label={`Increase ${label}`}>
        +
      </ActionButton>
    </div>
  );
}

function ClassControls({ index, c, onChange, colour }: { index: 1 | 2; c: P2; onChange: (c: P2) => void; colour: string }) {
  const s = index === 1 ? '₁' : '₂';
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-xs text-muted-foreground">
        The {index === 1 ? 'first' : 'second'} loop, class ({signed(c[0])}, {signed(c[1])})
      </legend>
      <div className="flex flex-wrap gap-3">
        <Stepper label={`m${s}`} value={c[0]} onStep={(d) => onChange(stepClass(c, 0, d))} colour={colour} />
        <Stepper label={`n${s}`} value={c[1]} onStep={(d) => onChange(stepClass(c, 1, d))} colour={colour} />
      </div>
    </fieldset>
  );
}

/** Draw polylines given in the unit square: in the square itself, or (with `faint`) in the eight squares round it. */
function drawPieces(b: Board, pieces: P2[][], colour: string, width: number, faint: boolean, dash?: number[]) {
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const main = i === 0 && j === 0;
      if (faint === main) continue;
      for (const piece of pieces) b.path(piece.map(([x, y]) => vec(x + i, y + j)), { colour, width, dash });
    }
}

export function AddingLoops() {
  const [c1, setC1] = useState<P2>([1, 1]);
  const [c2, setC2] = useState<P2>([-1, 2]);
  const [bend, setBend] = useState(0);
  const [showSum, setShowSum] = useState(true);
  const [lambda, setLambda] = useState(0);
  const [running, setRunning] = useState(false);

  const path1 = useMemo(() => loopPath(c1, START1), [c1]);
  const straight2 = useMemo(() => loopPath(c2, START2), [c2]);
  const path2 = useMemo(() => (bend > 0 ? loopPath(c2, START2, bend, 3) : straight2), [c2, bend, straight2]);
  const pieces1 = useMemo(() => piecesInSquare(path1), [path1]);
  const pieces2 = useMemo(() => piecesInSquare(path2), [path2]);
  const crossings = useMemo(() => torusCrossings(path1, path2), [path1, path2]);
  const det = intersectionNumber(c1, c2);
  const signedCount = crossings.reduce((s, x) => s + x.sign, 0);
  const prim1 = primitiveClass(c1[0], c1[1])!;
  const prim2 = primitiveClass(c2[0], c2[1])!;
  const total: P2 = [c1[0] + c2[0], c1[1] + c2[1]];
  const primSum = primitiveClass(total[0], total[1]);

  // Distinct crossing points (a loop traversed k times passes each point k times).
  const distinct = useMemo(() => {
    const out: { point: P2; sign: number; times: number }[] = [];
    for (const x of crossings) {
      const found = out.find((o) => Math.hypot(o.point[0] - x.point[0], o.point[1] - x.point[1]) < 1e-7);
      if (found) found.times++;
      else out.push({ point: x.point, sign: x.sign, times: 1 });
    }
    return out;
  }, [crossings]);

  // The sum: join at a crossing of the two straight loops (or bridge across if they are parallel).
  const sum = useMemo(() => {
    const meet = torusCrossings(path1, straight2)[0]?.point;
    return meet ? sumPaths(c1, c2, meet) : sumPaths(c1, c2, START1, START2);
  }, [c1, c2, path1, straight2]);
  const blended = useMemo(() => piecesInSquare(blendPaths(sum.joined, sum.straight, lambda)), [sum, lambda]);
  const target = useMemo(() => piecesInSquare(sum.straight), [sum]);

  useAnimationLoop((dt) => setLambda((l) => Math.min(1, l + dt / SLIDE_TIME)), running);
  useEffect(() => {
    if (running && lambda >= 1) setRunning(false);
  }, [running, lambda]);

  const resetSum = () => {
    setLambda(0);
    setRunning(false);
  };
  const changeC1 = (c: P2) => {
    setC1(c);
    resetSum();
  };
  const changeC2 = (c: P2) => {
    setC2(c);
    resetSum();
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, VIEW);
      const corners = [vec(0, 0), vec(1, 0), vec(1, 1), vec(0, 1)];
      // Neighbouring copies of the square, faintly.
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) b.polygon(corners.map((p) => vec(p.x + i, p.y + j)), { colour: INK.grid, width: 1, fill: i === 0 && j === 0 ? 'rgba(71, 85, 105, 0.28)' : undefined });
      ctx.save();
      ctx.globalAlpha = 0.22;
      drawPieces(b, pieces1, INK.loopA, 1.5, true);
      drawPieces(b, pieces2, INK.loopB, 1.5, true);
      if (showSum && lambda > 0) drawPieces(b, blended, INK.accent, 1.5, true);
      ctx.restore();

      // The square itself, clipped so pieces end at its edges.
      const [sx0, sy0] = b.toScreen(vec(0, 1));
      const [sx1, sy1] = b.toScreen(vec(1, 0));
      ctx.save();
      ctx.beginPath();
      ctx.rect(sx0, sy0, sx1 - sx0, sy1 - sy0);
      ctx.clip();
      const fade = showSum && lambda > 0 ? 0.45 : 1;
      ctx.globalAlpha = fade;
      drawPieces(b, pieces1, INK.loopA, 2.5, false);
      drawPieces(b, pieces2, INK.loopB, 2.5, false);
      ctx.globalAlpha = 1;
      if (showSum) {
        // Where the sum ends up, dashed; the joined loop itself once it starts to move (at the start it lies on the two loops).
        if (primSum) drawPieces(b, target, INK.accent, 1.2, false, [5, 5]);
        if (lambda > 0) drawPieces(b, blended, INK.accent, 3, false);
      }
      ctx.restore();

      // The gluing: matching arrows on opposite sides.
      const side = (p: P2, q: P2, count: number) => {
        const mx = (p[0] + q[0]) / 2;
        const my = (p[1] + q[1]) / 2;
        for (let k = 0; k < count; k++) {
          const off = (k - (count - 1) / 2) * 0.035;
          const dx = q[0] - p[0];
          const dy = q[1] - p[1];
          b.arrow(vec(mx + dx * (off - 0.03), my + dy * (off - 0.03)), vec(mx + dx * (off + 0.03), my + dy * (off + 0.03)), INK.muted, 1.5);
        }
      };
      side([0, 0], [1, 0], 1);
      side([0, 1], [1, 1], 1);
      side([0, 0], [0, 1], 2);
      side([1, 0], [1, 1], 2);

      // Crossings, coloured by sign.
      for (const x of distinct) {
        const colour = x.sign > 0 ? INK.harmonic : INK.coexact;
        b.circle(toVec(x.point), 0.018, { colour: '#0b1020', width: 1.5, fill: colour });
        if (x.times > 1) b.text(toVec(x.point), `×${x.times}`, { colour, dx: 8, dy: -10, align: 'left' });
      }
      if (showSum && !primSum && lambda >= 1) b.point(toVec(sum.straight[0]), INK.accent, 5);

      // Multiplicity labels for loops traversed several times.
      const tag = (pieces: P2[][], k: number, colour: string) => {
        if (k < 2 || pieces.length === 0) return;
        const piece = pieces[0];
        const mid = piece[Math.floor(piece.length / 2)];
        b.text(toVec(mid), `×${k}`, { colour, dx: 6, dy: 12, align: 'left' });
      };
      tag(pieces1, prim1.k, INK.loopA);
      if (bend === 0) tag(pieces2, prim2.k, INK.loopB);
      if (showSum && primSum && lambda >= 1) tag(target, primSum.k, INK.accent);
    },
    [pieces1, pieces2, distinct, showSum, blended, target, lambda, bend, prim1.k, prim2.k, primSum, sum],
  );

  const sumText = `(${signed(total[0])}, ${signed(total[1])})`;
  let story: string;
  if (det === 0)
    story =
      crossings.length === 0
        ? 'The two classes point the same way (or opposite ways), so the loops run side by side and never cross: m₁n₂ − m₂n₁ = 0.'
        : `The classes are parallel, so m₁n₂ − m₂n₁ = 0. The bent loop crosses ${crossings.length} times, but the crossings come in pairs of opposite sign and cancel: the signed count is ${signed(signedCount)}.`;
  else if (crossings.length === Math.abs(det))
    story = `Counted on the picture: ${crossings.length} crossing${crossings.length === 1 ? '' : 's'}${distinct.length < crossings.length ? ` (at ${distinct.length} points, each passed ${crossings.length / distinct.length} times)` : ''}, all of sign ${det > 0 ? '+' : '−'}. The formula gives |m₁n₂ − m₂n₁| = |${signed(c1[0])}·${signed(c2[1])} − ${signed(c2[0])}·${signed(c1[1])}| = ${Math.abs(det)}.`;
  else
    story = `Bending the second loop made ${crossings.length} crossings, more than |m₁n₂ − m₂n₁| = ${Math.abs(det)}, but the extra ones come in pairs of opposite sign: the signed count is still ${signed(signedCount)} = m₁n₂ − m₂n₁.`;

  if (showSum && !primSum) story += ' Their sum is (0, 0): press Play and the joined loop shrinks to a point.';

  return (
    <DemoFrame>
      <canvas
        ref={ref}
        className="h-[400px] w-full"
        aria-label={`A square with opposite sides glued, a flat torus. The first loop has class (${c1[0]}, ${c1[1]}), the second (${c2[0]}, ${c2[1]}); they cross ${crossings.length} times, signed count ${signedCount}.${showSum ? ` Their sum, class ${sumText}, is drawn too.` : ''}`}
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.loopA}>first loop</Key>
          <Key colour={INK.loopB}>second loop</Key>
          {showSum && <Key colour={INK.accent} dashed={lambda === 0}>their sum {sumText}{lambda === 0 ? ', dashed until Play' : ''}</Key>}
          <Key colour={INK.harmonic}>crossing +</Key>
          <Key colour={INK.coexact}>crossing −</Key>
        </Legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <ClassControls index={1} c={c1} onChange={changeC1} colour={INK.loopA} />
          <ClassControls index={2} c={c2} onChange={changeC2} colour={INK.loopB} />
        </div>
        <LabeledSlider
          label="Bend the second loop"
          value={bend}
          displayValue={bend === 0 ? 'straight' : bend.toFixed(2)}
          min={0}
          max={0.3}
          step={0.01}
          onValueChange={setBend}
          tone="purple"
        />
        <SimButtons
          running={running}
          onToggle={() => {
            if (running) setRunning(false);
            else {
              setShowSum(true);
              if (lambda >= 1) setLambda(0);
              setRunning(true);
            }
          }}
          onStep={() => {
            setShowSum(true);
            setLambda((l) => (l >= 1 ? 0 : Math.min(1, Math.round((l + 0.1) * 10) / 10)));
          }}
          onReset={resetSum}
          resetLabel="Unstraighten"
        >
          <ToggleButton pressed={showSum} onPressedChange={setShowSum}>
            Show the sum
          </ToggleButton>
        </SimButtons>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={crossings.length} label="crossings counted on the picture" />
          <DemoStat value={Math.abs(det)} label="|m₁n₂ − m₂n₁|" tone="cyan" />
          <DemoStat value={signed(signedCount)} label="crossings counted with sign" />
          <DemoStat value={signed(det)} label="m₁n₂ − m₂n₁" tone="cyan" />
        </div>
        <DemoCallout>{story}</DemoCallout>
        <DemoNote>
          Opposite sides of the square are glued (the matching arrows), so a line leaving one side comes back on the other; the
          faint copies around it show the neighbouring squares. A loop of class (m, n) goes m times across and n times up before it
          closes. A crossing is + (green) when the second loop crosses the first from its right to its left, − (rose) otherwise.
          Play joins the two loops at a crossing into one loop and slides it, through closed loops all the way, to the straight
          loop of the sum (it joins the straight versions, so it ignores any bend): classes add like vectors.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
