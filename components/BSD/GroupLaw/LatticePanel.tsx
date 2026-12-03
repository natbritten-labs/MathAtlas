'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { makeBoard } from '@/components/Geometry/shared/board';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { combination, toFloat, type RPoint } from '@/lib/bsd/curve';
import { heightMatrix, quadraticForm } from '@/lib/bsd/heights';
import { sizeOf } from '@/lib/bsd/group-law';
import { INK, MONO, drawRealCurve, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { CURVE_389A, comboName, dec, drawMarker, fullQ } from './shared';

/**
 * Rank 2: 389a1 has two independent generators P = (−1, 1) and Q = (0, 0), and every rational point is
 * aP + bQ. The combinations are revealed ring by ring on a grid of (a, b); each cell shows the digits
 * of x(aP + bQ), which follow the quadratic form ĥ(aP + bQ)/ln 10.
 */

const R = 5;
const SECONDS_PER_STEP = 0.18;
const E = CURVE_389A.E;
const [P, Q] = CURVE_389A.generators;

interface Cell {
  a: number;
  b: number;
  point: RPoint;
  digits: number;
  /** ĥ(aP + bQ)/ln 10 from the height matrix. */
  predicted: number;
}

/** (a, b) with |a|, |b| ≤ R, ring by ring outwards, each ring anticlockwise from the positive a-axis. */
function ringOrder(): [number, number][] {
  const out: [number, number][] = [];
  for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) out.push([a, b]);
  const ring = ([a, b]: [number, number]) => Math.max(Math.abs(a), Math.abs(b));
  const angle = ([a, b]: [number, number]) => {
    const t = Math.atan2(b, a);
    return t < 0 ? t + 2 * Math.PI : t;
  };
  return out.sort((u, v) => ring(u) - ring(v) || angle(u) - angle(v));
}

export function LatticePanel() {
  const matrix = useMemo(() => heightMatrix(E, [P, Q]), []);
  const cells = useMemo<Cell[]>(
    () =>
      ringOrder().map(([a, b]) => {
        const point = combination(E, [a, b], [P, Q]);
        return { a, b, point, digits: sizeOf(point).digits, predicted: quadraticForm(matrix, [a, b]) / Math.LN10 };
      }),
    [matrix],
  );
  const total = cells.length;
  const [count, setCount] = useState(25);
  const [running, setRunning] = useState(false);
  const clock = useRef(0);

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < SECONDS_PER_STEP) return;
    clock.current = 0;
    setCount((k) => Math.min(total, k + 1));
  }, running);
  useEffect(() => {
    if (running && count >= total) setRunning(false);
  }, [running, count, total]);

  const shown = cells.slice(0, count);
  const newest = shown[shown.length - 1];
  const maxDigits = Math.max(...cells.map((c) => c.digits));

  const curveRef = useCanvas(
    (ctx, width, height) => {
      const b = makeBoard(ctx, width, height, CURVE_389A.view);
      b.grid(1);
      b.axes(1);
      drawRealCurve(b, E, INK.curve);
      for (const c of shown.slice(0, -1)) {
        const f = toFloat(c.point);
        if (f) drawMarker(b, f, { colour: INK.point, radius: 3.5 });
      }
      for (const [G, name] of [[P, 'P'], [Q, 'Q']] as const) drawMarker(b, toFloat(G)!, { colour: INK.generator, radius: 5.5, name });
      const f = toFloat(newest.point);
      if (f) drawMarker(b, f, { colour: INK.sum, radius: 6.5, name: comboName(newest.a, newest.b) });
    },
    [count],
  );

  const gridRef = useCanvas(
    (ctx, width, height) => {
      const n = 2 * R + 1;
      const pad = 26;
      const size = Math.max(8, Math.min((width - 2 * pad) / n, (height - 2 * pad) / n));
      const x0 = (width - size * n) / 2;
      const y0 = (height - size * n) / 2;
      const at = (a: number, b: number) => [x0 + (a + R) * size, y0 + (R - b) * size] as const;
      for (const c of cells) {
        const [x, y] = at(c.a, c.b);
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
      }
      ctx.font = MONO;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const c of shown) {
        const [x, y] = at(c.a, c.b);
        const t = maxDigits > 0 ? c.digits / maxDigits : 0;
        ctx.fillStyle = c.point === null ? INK.panel : `rgba(56, 189, 248, ${0.12 + 0.6 * t})`;
        ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
        if (size >= 18) {
          ctx.fillStyle = INK.text;
          ctx.fillText(c.point === null ? 'O' : String(c.digits), x + size / 2, y + size / 2);
        }
      }
      for (const [a, b, colour] of [[1, 0, INK.generator], [0, 1, INK.generator]] as const) {
        const [x, y] = at(a, b);
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1.5, y + 1.5, size - 3, size - 3);
      }
      const [nx, ny] = at(newest.a, newest.b);
      ctx.strokeStyle = INK.sum;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(nx + 1.5, ny + 1.5, size - 3, size - 3);
      const [ax, ay] = at(R, 0);
      label(ctx, 'a →', ax + size + 4, ay + size / 2, INK.muted, 'left');
      const [bx, by] = at(0, R);
      label(ctx, 'b ↑', bx + size / 2, by - 10, INK.muted, 'center');
    },
    [count, maxDigits],
  );

  const quad = `${dec(matrix[0][0], 4)}a² ${matrix[0][1] < 0 ? '−' : '+'} ${dec(Math.abs(2 * matrix[0][1]), 4)}ab + ${dec(matrix[1][1], 4)}b²`;
  const rows = shown.slice().reverse();

  return (
    <>
      <div className="grid gap-px bg-border md:grid-cols-2">
        <canvas
          ref={curveRef}
          className="h-[340px] w-full bg-background"
          aria-label="The curve y² + y = x³ + x² − 2x with its two generators P and Q and the combinations aP + bQ found so far."
        />
        <canvas
          ref={gridRef}
          className="h-[320px] w-full bg-background md:h-[340px]"
          aria-label="A grid of the pairs (a, b); each revealed cell shows the number of digits of x(aP + bQ)."
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && count >= total) setCount(1);
            clock.current = 0;
            setRunning((r) => !r);
          }}
          onStep={() => setCount((k) => Math.min(total, k + 1))}
          onReset={() => {
            setRunning(false);
            setCount(1);
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`(${newest.a}, ${newest.b})`.replace(/-/g, '−')} label="newest (a, b)" tone="rose" />
          <DemoStat value={`${count} / ${total}`} label="combinations so far" />
          <DemoStat value={newest.point ? newest.digits : '—'} label={newest.point ? `digits of x(${comboName(newest.a, newest.b)})` : 'O has no x-coordinate'} />
          <DemoStat value={dec(newest.predicted, 2)} label="ĥ(aP + bQ)/ln 10" />
        </div>
        <DemoCallout>
          Two generators, so the points form a grid rather than a line. The digits follow a quadratic form in a and b:
          ĥ(aP + bQ) = {quad}, from the canonical heights of P, Q and P + Q. The sizes are not exact matches for small points (the
          naive and canonical heights differ by a bounded amount), but the shape of the growth is the quadratic form’s.
        </DemoCallout>
        <div className="relative max-h-56 overflow-auto rounded-lg border border-border/60">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-card text-muted-foreground">
              <tr>
                <th className="px-2 py-1.5 font-medium">(a, b)</th>
                <th className="px-2 py-1.5 font-medium">x(aP + bQ)</th>
                <th className="px-2 py-1.5 font-medium">digits</th>
                <th className="px-2 py-1.5 font-medium">ĥ/ln 10</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {rows.map((c) => (
                <tr key={`${c.a},${c.b}`} className={c === newest ? 'text-rose-300' : ''}>
                  <td className="whitespace-nowrap px-2 py-1 align-top">{`(${c.a}, ${c.b})`.replace(/-/g, '−')}</td>
                  <td className="max-w-[14rem] px-2 py-1 align-top sm:max-w-md">
                    <div className="overflow-x-auto whitespace-nowrap">{c.point ? fullQ(c.point.x) : 'O'}</div>
                  </td>
                  <td className="px-2 py-1 align-top">{c.point ? c.digits : '—'}</td>
                  <td className="px-2 py-1 align-top">{dec(c.predicted, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Legend>
          <Key colour={INK.generator}>generators P = (−1, 1), Q = (0, 0)</Key>
          <Key colour={INK.point}>combinations aP + bQ (brighter cell: more digits)</Key>
          <Key colour={INK.sum}>the newest</Key>
        </Legend>
        <DemoNote>
          (0, 0) is O, the point at infinity, so it has no x-coordinate. Heights ĥ are in the LMFDB’s normalisation.
        </DemoNote>
      </DemoControls>
    </>
  );
}
