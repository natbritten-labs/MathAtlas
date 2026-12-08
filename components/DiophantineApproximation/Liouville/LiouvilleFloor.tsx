'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { numberCF, numberValue, NUMBERS, type NumberId } from '@/lib/diophantine/numbers';
import { convergents } from '@/lib/diophantine/cf';
import { liouvilleConstant, liouvilleRows } from '@/lib/diophantine/liouville';
import { toNumber } from '@/lib/diophantine/real';
import { INK, drawAxes, label, makePlot, niceTicks, useCanvas } from '../shared/canvas';
import { Frac, NumberPicker, short } from '../shared/NumberPicker';

/**
 * Liouville’s inequality at work. For each convergent p/q of an algebraic α of degree d, the
 * integer q^d·f(p/q) (never zero) and q^d·|α − p/q| on a log scale, against Liouville’s explicit
 * constant c.
 */

const OPTIONS: readonly NumberId[] = ['sqrt2', 'phi', 'cbrt2', 'plastic', 'root4of2'];
const DIGITS = 400;

export function LiouvilleFloor() {
  const [id, setId] = useState<NumberId>('sqrt2');
  const [n, setN] = useState(20);
  const info = NUMBERS[id];
  const poly = info.poly!;
  const d = poly.length - 1;

  const data = useMemo(() => {
    const alpha = numberValue(id, DIGITS);
    const conv = convergents(numberCF(id, DIGITS)).slice(1, 61);
    const rows = liouvilleRows(alpha, poly, conv);
    return { rows, c: liouvilleConstant(poly, toNumber(alpha)) };
  }, [id, poly]);
  const rows = data.rows.slice(0, Math.min(n, data.rows.length));
  const logC = Math.log10(data.c);
  const last = rows[rows.length - 1];
  const minLog = rows.length ? Math.min(...rows.map((r) => r.log10scaled)) : 0;
  const maxLog = rows.length ? Math.max(...rows.map((r) => r.log10scaled)) : 0;
  const allNonZero = rows.every((r) => r.integer !== BigInt(0));

  const ref = useCanvas(
    (ctx, width, height) => {
      const lo = Math.min(logC - 0.5, Math.floor(minLog) - 0.5);
      const hi = Math.max(1, Math.ceil(maxLog) + 0.5);
      const plot = makePlot(width, height, [-0.5, rows.length - 0.5], [lo, hi], { left: 48, right: 12, top: 14, bottom: 36 });
      drawAxes(ctx, plot, [], niceTicks(lo, hi, 5), { xLabel: 'convergent n', fmtY: (v) => `10^${v}` });
      const w = plot.width / Math.max(1, rows.length);
      rows.forEach((r, i) => {
        const y0 = plot.y(lo);
        const top = plot.y(r.log10scaled);
        ctx.fillStyle = INK.convergent;
        ctx.fillRect(plot.x(i) - w * 0.35, top, Math.max(1, w * 0.7), y0 - top);
      });
      const step = Math.max(1, Math.ceil(rows.length / Math.max(4, Math.floor(plot.width / 32))));
      for (let i = 0; i < rows.length; i += step) label(ctx, String(i + 1), plot.x(i), plot.top + plot.height + 12, INK.dim, 'center');
      ctx.strokeStyle = INK.bound;
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(logC));
      ctx.lineTo(plot.left + plot.width, plot.y(logC));
      ctx.stroke();
      ctx.setLineDash([]);
      label(ctx, `Liouville’s floor c = ${data.c.toPrecision(3)}`, plot.left + plot.width - 4, plot.y(logC) + 12, INK.bound, 'right');
    },
    [rows, logC, minLog, maxLog, data.c]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,250px)]">
        <canvas ref={ref} className="h-[280px] w-full rounded" role="img" aria-label="q to the d times the error at each convergent, on a log scale" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={`${d}`} label={`degree of ${info.label}`} />
          <DemoStat value={allNonZero ? 'never 0' : 'zero found'} label={`q^${d}·f(p/q) over ${rows.length} convergents`} tone="emerald" />
          <DemoStat value={last ? short(last.integer) : '—'} label={`q^${d}·f(p/q) at n = ${rows.length}`} />
          <DemoStat value={last ? `10^${last.log10scaled.toFixed(2)}` : '—'} label={`q^${d}·|α − p/q| at n = ${rows.length}`} />
          <div className="col-span-2 text-xs text-muted-foreground">
            p/q: {last ? <Frac p={last.p} q={last.q} className="text-foreground" /> : '—'}
          </div>
        </div>
      </div>
      <DemoControls>
        <NumberPicker value={id} onChange={setId} options={OPTIONS} />
        <LabeledSlider label="convergents" min={4} max={60} value={n} onValueChange={setN} />
        <Legend>
          <Key colour={INK.convergent}>qᵈ·|α − p/q| at each convergent</Key>
          <Key colour={INK.bound} dashed>
            Liouville’s constant c: no bar can go below it
          </Key>
        </Legend>
        <FloorCallout id={id} d={d} integers={rows.slice(-6).map((r) => r.integer)} minLog={minLog} maxLog={maxLog} />
        <DemoNote>
          f(x) = {polyString(poly)} is the minimal polynomial. c = 1/max|f′| on [α − 1, α + 1], bounded from the coefficients, so every p/q obeys
          |α − p/q| ≥ c/q<sup>d</sup>. Each integer q<sup>d</sup>·f(p/q) is exact BigInt arithmetic; α is computed to {DIGITS} certain digits.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function polyString(poly: readonly number[]): string {
  const parts: string[] = [];
  for (let i = poly.length - 1; i >= 0; i--) {
    const c = poly[i];
    if (c === 0) continue;
    const mag = Math.abs(c);
    const x = i === 0 ? '' : i === 1 ? 'x' : `x${'⁰¹²³⁴⁵⁶⁷⁸⁹'[i]}`;
    const coef = mag === 1 && i > 0 ? '' : String(mag);
    const sign = c < 0 ? '−' : '+';
    parts.push(parts.length ? ` ${sign} ${coef}${x}` : `${c < 0 ? '−' : ''}${coef}${x}`);
  }
  return parts.join('');
}

function FloorCallout({ id, d, integers, minLog, maxLog }: { id: NumberId; d: number; integers: bigint[]; minLog: number; maxLog: number }) {
  const list = integers.map((v) => short(v)).join(', ');
  if (d === 2) {
    return (
      <DemoCallout>
        For a quadratic number the integers q²·f(p/q) stay small ({list}){id === 'sqrt2' ? ': for √2 they are p² − 2q² = ±1, Pell’s equation' : ''}.
        The bars stay inside a band, from {`10^${minLog.toFixed(2)}`} to {`10^${maxLog.toFixed(2)}`}, so exponent 2 is exactly right: Liouville’s theorem is
        sharp in degree 2.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout tone="amber">
      In degree {d} the integers are {list}: never zero, so each bar clears the floor. But the bars climb steadily, to {`10^${maxLog.toFixed(1)}`}, far above
      it. The convergents are only about 1/q² away, so {`q^${d}`}·|α − p/q| grows like {d === 3 ? 'q' : `q^${d - 2}`}. Liouville’s exponent {d} is true but weak, and the gap
      between {d} and 2 is what Thue, Siegel, Dyson and Roth closed.
    </DemoCallout>
  );
}
