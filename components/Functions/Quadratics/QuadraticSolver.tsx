'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { polyText, show } from '@/lib/functions/format';
import { completeSquare, discriminant, solveQuadratic } from '@/lib/functions/quadratics';
import { INK } from '../shared/palette';
import { Curve, Dots, Plot } from '../shared/Plot';
import { NumberBox, Stage } from '../shared/ui';

const MOST = 1000;
/** Three decimals is as fine as the boxes go, so the chart's window stays sensible. */
const tidy = (v: number) => Math.round(v * 1000) / 1000 + 0;
const signed = (v: number) => (v < 0 ? `(${show(v, 8)})` : show(v, 8));

const EXAMPLES = [
  { label: 'x² − x − 1', q: { a: 1, b: -1, c: -1 } },
  { label: 'x² − 6x + 9', q: { a: 1, b: -6, c: 9 } },
  { label: 'x² + 2x + 5', q: { a: 1, b: 2, c: 5 } },
  { label: '−2x² + 3x + 4', q: { a: -2, b: 3, c: 4 } },
];

/** The quadratic formula on any numbers, worked through, with the graph it describes. */
export function QuadraticSolver() {
  const [q, setQ] = useState(EXAMPLES[0].q);
  const { a, b, c } = q;
  const d = discriminant(q);
  const got = solveQuadratic(q);
  const f = useMemo(() => (x: number) => (a * x + b) * x + c, [a, b, c]);
  const view = useMemo(() => {
    const r = solveQuadratic(q);
    if (q.a === 0) {
      const mid = r.roots[0] ?? 0;
      const half = Math.max(5, Math.abs(mid) * 1.3);
      const tall = Math.max(1, Math.abs(q.b) * half, Math.abs(q.c) * 1.4);
      return { x: [-half, half] as const, y: [-tall, tall] as const };
    }
    const { h, k } = completeSquare(q);
    const reach = r.kind === 'two' ? (r.roots[1] - r.roots[0]) / 2 : r.kind === 'none' ? r.im : 0;
    const half = Math.max(reach * 1.8, 1);
    const rise = q.a * half * half;
    const ends = [k, k + rise, 0];
    const pad = (Math.max(...ends) - Math.min(...ends)) * 0.12;
    return { x: [h - half, h + half] as const, y: [Math.min(...ends) - pad, Math.max(...ends) + pad] as const };
  }, [q]);
  const set = (part: Partial<typeof q>) => setQ({ ...q, ...part });
  return (
    <DemoFrame>
      <Stage>
        <Plot x={view.x} y={view.y} left={52} label={`The graph of ${polyText([c, b, a], 8)} and where it crosses zero`}>
          {(s) => (
            <>
              <Curve f={f} s={s} width={2.8} />
              <Dots points={got.roots.map((r) => [r, 0] as const)} s={s} colour={INK.output} r={6} />
            </>
          )}
        </Plot>
        {a !== 0 && (
          <div className="mt-2 space-y-1 overflow-x-auto px-1 font-mono text-xs sm:text-sm">
            <p>
              b² − 4ac = {signed(b)}² − 4 × {signed(a)} × {signed(c)} = <span style={{ color: d < 0 ? INK.bad : INK.output }}>{show(d, 6)}</span>
            </p>
            <p>
              x = ({show(-b, 8)} ± √{d < 0 ? `(${show(d, 6)})` : show(d, 6)}) / {show(2 * a, 8)}
            </p>
          </div>
        )}
      </Stage>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <NumberBox label="a" value={a} min={-MOST} max={MOST} onChange={(v) => set({ a: tidy(v) })} />
          <NumberBox label="b" value={b} min={-MOST} max={MOST} onChange={(v) => set({ b: tidy(v) })} />
          <NumberBox label="c" value={c} min={-MOST} max={MOST} onChange={(v) => set({ c: tidy(v) })} />
        </div>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((e) => (
            <ActionButton key={e.label} onClick={() => setQ(e.q)}>
              {e.label}
            </ActionButton>
          ))}
        </div>
        <DemoCallout>
          {got.kind === 'two'
            ? `Two solutions, x = ${show(got.roots[0], 6)} and x = ${show(got.roots[1], 6)}, because b² − 4ac is positive. The graph crosses zero twice.`
            : got.kind === 'one'
              ? `One solution, x = ${show(got.roots[0], 6)}, because b² − 4ac is exactly zero and there is nothing to add or take away. The graph just touches zero.`
              : got.kind === 'none'
                ? `No real solutions, because b² − 4ac is negative and no real number has a negative square. Complex numbers do supply two: ${show(got.re)} ± ${show(got.im)}i.`
                : b === 0
                  ? c === 0
                    ? 'With a, b and c all zero the equation says 0 = 0, which every x satisfies.'
                    : `With a and b both zero this says ${show(c)} = 0, which no x can make true.`
                  : `With a = 0 there is no x² left, only a straight line, and its one zero is x = ${show(got.roots[0], 6)}.`}
        </DemoCallout>
        <DemoNote>Each box takes a number from −1000 to 1000, to three decimal places.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
