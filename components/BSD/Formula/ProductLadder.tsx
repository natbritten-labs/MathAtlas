'use client';

import React from 'react';
import { powerOfTen, type FormulaBreakdown, type TermKey } from '@/lib/bsd/formula-display';
import { INK, arrow, disc, label, useCanvas } from '../shared/canvas';
import { TERM_META } from './shared';

/**
 * The right side of the formula built factor by factor on a logarithmic
 * scale: start at 1, multiply by Ω, by R, by the Tamagawa product, divide by
 * the torsion squared, and see how far is left to the left side (fuchsia
 * line). That remaining factor is the order of Sha.
 */

interface Row {
  key: TermKey;
  text: string;
  factor: number;
}

function short(x: number): string {
  if (!Number.isFinite(x)) return '—';
  const s = Math.abs(x) >= 1e5 || Math.abs(x) < 1e-3 ? x.toExponential(2) : x.toPrecision(4);
  return s.replace(/^-/, '−');
}

export function ProductLadder({ b }: { b: Partial<FormulaBreakdown> }) {
  const ref = useCanvas(
    (ctx, width, height) => {
      const rows: Row[] = [];
      if (b.realPeriod !== undefined) rows.push({ key: 'period', text: '× Ω', factor: b.realPeriod });
      if (b.regulator !== undefined) rows.push({ key: 'regulator', text: '× R', factor: b.regulator });
      if (b.tamagawaProduct !== undefined) rows.push({ key: 'tamagawa', text: '× ∏c_p', factor: b.tamagawaProduct });
      if (b.torsionOrder !== undefined && b.torsionOrder > 0) rows.push({ key: 'torsion', text: '÷ tors²', factor: 1 / (b.torsionOrder * b.torsionOrder) });
      if (b.shaAnalytic !== undefined && b.shaAnalytic !== null) rows.push({ key: 'sha', text: '× #Sha', factor: b.shaAnalytic });

      const target = b.leading !== undefined && b.leading > 0 ? Math.log10(b.leading) : null;
      const logs = [0];
      let acc = 0;
      for (const r of rows) {
        acc += Math.log10(r.factor);
        logs.push(acc);
      }
      const all = target === null ? logs : [...logs, target];
      let lo = Math.min(...all) - 0.35;
      let hi = Math.max(...all) + 0.35;
      if (hi - lo < 1.6) {
        const mid = (hi + lo) / 2;
        lo = mid - 0.8;
        hi = mid + 0.8;
      }
      const left = 16;
      const right = width - 16;
      const X = (v: number) => left + ((v - lo) / (hi - lo)) * (right - left);
      const top = 40;
      const bottom = height - 30;
      const rowH = (bottom - top) / 6;
      const Y = (i: number) => top + rowH * (i + 0.5);

      // Decade grid.
      ctx.save();
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let k = Math.ceil(lo); k <= Math.floor(hi); k++) {
        ctx.beginPath();
        ctx.moveTo(X(k), top - 6);
        ctx.lineTo(X(k), bottom);
        ctx.stroke();
        label(ctx, powerOfTen(k), X(k), bottom + 14, INK.dim, 'center');
      }
      ctx.restore();

      // The left side of the formula.
      if (target !== null) {
        ctx.save();
        ctx.strokeStyle = INK.analytic;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(X(target), top - 10);
        ctx.lineTo(X(target), bottom);
        ctx.stroke();
        ctx.restore();
        label(ctx, `left side L^(r)(E, 1)/r! = ${short(b.leading!)}`, X(target), 14, INK.analytic, 'center');
      } else {
        label(ctx, 'the left side, L^(r)(E, 1)/r!, is computed first', width / 2, 14, INK.dim, 'center');
      }

      // Start at 1.
      disc(ctx, X(0), Y(0), 4, INK.measured);
      label(ctx, 'start at 1', X(0) + 8, Y(0), INK.measured);

      rows.forEach((r, i) => {
        const from = logs[i];
        const to = logs[i + 1];
        const y = Y(i + 1);
        ctx.save();
        ctx.strokeStyle = INK.axis;
        ctx.setLineDash([2, 3]);
        ctx.beginPath();
        ctx.moveTo(X(from), Y(i));
        ctx.lineTo(X(from), y);
        ctx.stroke();
        ctx.restore();
        const colour = TERM_META[r.key].colour;
        arrow(ctx, X(from), y, X(to) - X(from), 0, colour, r.key === 'sha' ? 3 : 2.4);
        disc(ctx, X(to), y, 3.5, colour);
        const text = `${r.text} = ${short(Math.pow(10, to))}`;
        const goesRight = to >= from;
        label(ctx, text, X(to) + (goesRight ? 8 : -8), y - 9, colour, goesRight ? 'left' : 'right');
      });

      // The gap still to close, before Sha has been solved for.
      const haveAllButSha = b.torsionOrder !== undefined && (b.shaAnalytic === undefined || b.shaAnalytic === null);
      if (haveAllButSha && target !== null && rows.length === 4) {
        const y = Y(5);
        const from = logs[4];
        ctx.save();
        ctx.strokeStyle = INK.sha;
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(X(from), Y(4));
        ctx.lineTo(X(from), y);
        ctx.lineTo(X(target), y);
        ctx.stroke();
        ctx.restore();
        label(ctx, '× ? (the gap is #Sha)', (X(from) + X(target)) / 2, y - 9, INK.sha, 'center');
      }
    },
    [b],
  );
  return (
    <canvas
      ref={ref}
      className="h-[300px] w-full rounded-lg"
      aria-label="The right side of the formula built factor by factor on a logarithmic scale, and the factor still needed to reach the left side, which is the order of Sha."
    />
  );
}
