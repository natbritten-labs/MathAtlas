'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { convergentTable, type ConvergentRow } from '@/lib/diophantine/approx';
import { numberCF, numberValue, NUMBERS, type NumberId } from '@/lib/diophantine/numbers';
import { NumberPicker, short } from '../shared/NumberPicker';
import { INK, drawAxes, drawCurve, label, makePlot, niceTicks, superscript, useCanvas } from '../shared/canvas';

/**
 * The convergents pₙ/qₙ close in on α from alternate sides, each within 1/(qₙqₙ₊₁) < 1/qₙ². The plot
 * is log|α − pₙ/qₙ| against log qₙ: Dirichlet’s line 1/q² has slope −2, and Legendre’s 1/(2q²) sits
 * just below it. Up-triangles are below α, down-triangles above.
 */

const OPTIONS: readonly NumberId[] = ['pi', 'e', 'cbrt2', 'sqrt2', 'phi', 'zeta3'];
const N_MAX = 40;

export function ConvergentsClosingIn() {
  const [id, setId] = useState<NumberId>('pi');
  const [n, setN] = useState(8);
  const alpha = useMemo(() => numberValue(id, 400), [id]);
  const terms = useMemo(() => numberCF(id, 400), [id]);
  const all = useMemo(() => convergentTable(alpha, terms, N_MAX + 1), [alpha, terms]);
  const rows = all.slice(0, Math.max(1, Math.min(n, all.length)));
  const last = rows[rows.length - 1];
  const legendreFails = rows.filter((r) => !r.legendre).length;

  const ref = useCanvas(
    (ctx, width, height) => {
      const xs = rows.map((r) => Math.log10(Number(r.q)) || 0);
      const xMax = Math.max(1, Math.ceil(Math.max(...xs) + 0.2));
      const yMin = Math.min(-2, Math.floor(Math.min(...rows.map((r) => r.log10err)) - 0.5));
      const plot = makePlot(width, height, [0, xMax], [yMin, 0], { left: 50, right: 14, top: 12, bottom: 38 });
      const fmt = (v: number) => (v === 0 ? '1' : `10${superscript(Math.round(v))}`);
      drawAxes(ctx, plot, niceTicks(0, xMax, 5).filter((v) => Number.isInteger(v)), niceTicks(yMin, 0, 5).filter((v) => Number.isInteger(v)), {
        xLabel: 'denominator qₙ (log scale)',
        fmtX: fmt,
        fmtY: fmt,
      });
      drawCurve(ctx, plot, [[0, 0], [xMax, -2 * xMax]], INK.bound, 1.5);
      drawCurve(ctx, plot, [[0, -Math.log10(2)], [xMax, -2 * xMax - Math.log10(2)]], INK.bound, 1, [5, 4]);
      rows.forEach((r, i) => {
        const x = plot.x(xs[i]);
        const y = plot.y(r.log10err);
        ctx.fillStyle = INK.convergent;
        ctx.beginPath();
        const s = 6;
        if (r.side === 1) {
          ctx.moveTo(x, y - s);
          ctx.lineTo(x - s, y + s * 0.7);
          ctx.lineTo(x + s, y + s * 0.7);
        } else {
          ctx.moveTo(x, y + s);
          ctx.lineTo(x - s, y - s * 0.7);
          ctx.lineTo(x + s, y - s * 0.7);
        }
        ctx.fill();
      });
      const lx = plot.x(xs[xs.length - 1]);
      const right = lx > plot.left + plot.width * 0.55;
      label(ctx, `${short(last.p)}/${short(last.q)}`, lx + (right ? -10 : 10), plot.y(last.log10err), INK.convergent, right ? 'right' : 'left');
      label(ctx, '1/q²', plot.left + 6, plot.y(0) + 12, INK.bound);
    },
    [rows, last]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,300px)]">
        <canvas ref={ref} className="h-[300px] w-full rounded" role="img" aria-label={`Errors of the first ${rows.length} convergents of ${NUMBERS[id].name}`} />
        <ConvergentList rows={rows.slice(-8)} />
      </div>
      <DemoControls>
        <NumberPicker value={id} onChange={setId} options={OPTIONS} />
        <LabeledSlider label="convergents shown" min={1} max={N_MAX} step={1} value={n} displayValue={rows.length} onValueChange={setN} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${short(last.p)}/${short(last.q)}`} label={`p${sub(last.n)}/q${sub(last.n)}`} tone="teal" />
          <DemoStat value={last.log10err.toFixed(1)} label="log₁₀ |α − pₙ/qₙ|" />
          <DemoStat value={last.scaled.toFixed(4)} label="qₙ²·|α − pₙ/qₙ|" />
        </div>
        <Legend>
          <Key colour={INK.convergent}>convergent: ▲ below α, ▼ above</Key>
          <Key colour={INK.bound}>1/q² (Dirichlet)</Key>
          <Key colour={INK.bound} dashed>
            1/(2q²) (Legendre)
          </Key>
        </Legend>
        <ConvergentCallout id={id} last={last} legendreFails={legendreFails} count={rows.length} />
        <DemoNote>
          {NUMBERS[id].label} to 400 certain digits; each convergent is judged only while that precision is ample. The convergents alternate sides
          because each new partial quotient overshoots and the next corrects it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

const SUBS = '₀₁₂₃₄₅₆₇₈₉';
const sub = (k: number) => String(k).split('').map((d) => SUBS[Number(d)]).join('');

function ConvergentList({ rows }: { rows: ConvergentRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left font-mono text-xs tabular-nums">
        <thead className="text-muted-foreground">
          <tr>
            <th className="pr-2 font-normal">n</th>
            <th className="pr-2 font-normal">aₙ</th>
            <th className="pr-2 font-normal">pₙ/qₙ</th>
            <th className="pr-2 font-normal">side</th>
            <th className="font-normal">q²·err</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.n}>
              <td className="pr-2">{r.n}</td>
              <td className="pr-2">{short(r.a)}</td>
              <td className="break-all pr-2 text-teal-700 dark:text-teal-300">
                {short(r.p)}/{short(r.q)}
              </td>
              <td className="pr-2">{r.side === 1 ? '▲ below' : '▼ above'}</td>
              <td>{r.scaled.toFixed(3)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ConvergentCallout({ id, last, legendreFails, count }: { id: NumberId; last: ConvergentRow; legendreFails: number; count: number }) {
  const name = NUMBERS[id].label;
  const legend =
    legendreFails === 0
      ? `All ${count} pass Legendre’s test, |α − p/q| < 1/(2q²).`
      : `${count - legendreFails} of ${count} pass Legendre’s test; the others sit between the dashed and solid rose lines, which only convergents followed by a partial quotient of 1 can do.`;
  if (last.scaled < 0.01) {
    return (
      <DemoCallout tone="teal">
        {short(last.p)}/{short(last.q)} is exceptionally close: q²·|{name} − p/q| = {last.scaled.toExponential(2)}, because the next partial quotient is large. The
        point drops well below both rose lines. {legend}
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="teal">
      The convergents of {name} march down along the rose line, never above it, and alternate sides of {name}: the latest, {short(last.p)}/{short(last.q)}, is{' '}
      {last.side === 1 ? 'below' : 'above'}. {legend}
    </DemoCallout>
  );
}
