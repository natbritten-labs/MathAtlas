'use client';

import React, { useEffect, useRef, useState } from 'react';
import { countZeros, spectrumIteration } from '@/lib/hodge/harmonic';
import { DemoStat } from '@/components/shared/DemoControls';
import { INK, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { type Surface, fmt, sci } from './surfaces';

/**
 * A bar chart of the lowest 2g + 6 eigenvalues of the Laplacian on 1-forms, computed by subspace
 * iteration a few solves per animation frame, so the bars can be watched settling. When it is done
 * there are exactly 2g bars at zero and then a gap.
 */

interface View {
  values: number[];
  rounds: number;
  done: boolean;
}

/** Time per frame given to the eigenvalue computation, in milliseconds. */
const BUDGET = 22;

export function SpectrumChart({ surface }: { surface: Surface }) {
  const { mesh, stars, genus } = surface;
  const count = 2 * genus + 6;
  const iteration = useRef<ReturnType<typeof spectrumIteration> | null>(null);
  const [view, setView] = useState<View>({ values: [], rounds: 0, done: false });
  const [started, setStarted] = useState(false);

  useEffect(() => {
    iteration.current = spectrumIteration(mesh, stars, count);
    setView({ values: [], rounds: 0, done: false });
    // Start after first paint so the panel appears before the work begins.
    const timer = window.setTimeout(() => setStarted(true), 60);
    return () => {
      window.clearTimeout(timer);
      setStarted(false);
    };
  }, [mesh, stars, count]);

  useAnimationLoop(() => {
    const it = iteration.current;
    if (!it) return;
    const start = performance.now();
    let rounds = it.state.rounds;
    while (!it.state.done && performance.now() - start < BUDGET) it.step();
    if (it.state.rounds !== rounds || it.state.done) {
      rounds = it.state.rounds;
      setView({ values: it.state.values.slice(), rounds, done: it.state.done });
    }
  }, started && !view.done);

  const zeros = view.done ? countZeros(view.values) : null;
  const largestZero = zeros ? Math.max(...view.values.slice(0, zeros).map(Math.abs)) : zeros === 0 ? 0 : null;
  const firstPositive = zeros !== null && zeros < view.values.length ? view.values[zeros] : null;

  const ref = useCanvas(
    (ctx, width, height) => {
      const left = 14;
      const right = 10;
      const top = 26;
      const bottom = 30;
      const w = width - left - right;
      const h = height - top - bottom;
      const base = top + h;
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, base);
      ctx.lineTo(left + w, base);
      ctx.stroke();
      if (view.values.length === 0) {
        label(ctx, 'computing the lowest eigenvalues…', width / 2, top + h / 2, INK.dim, 'center');
        return;
      }
      const max = Math.max(...view.values, 1e-9) * 1.12;
      const slot = w / count;
      const barW = Math.max(4, slot * 0.62);
      const zeroLine = view.done && zeros !== null ? zeros : -1;
      view.values.forEach((v, i) => {
        const x = left + slot * (i + 0.5);
        const isZero = i < zeroLine;
        const hv = Math.max(0, (v / max) * h);
        ctx.fillStyle = isZero ? INK.harmonic : view.done ? INK.measured : 'rgba(203, 213, 225, 0.45)';
        if (isZero) {
          // A zero bar has no height: mark it with a diamond on the axis.
          ctx.beginPath();
          ctx.moveTo(x, base - 7);
          ctx.lineTo(x + 6, base);
          ctx.lineTo(x, base + 7);
          ctx.lineTo(x - 6, base);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillRect(x - barW / 2, base - hv, barW, hv);
        }
        if (slot >= 34) label(ctx, isZero ? '0' : fmt(v, 2), x, isZero ? base - 12 : base - hv - 6, isZero ? INK.harmonic : INK.dim, 'center');
        label(ctx, `λ_{${i + 1}}`, x, base + 18, INK.dim, 'center');
      });
      if (view.done && zeros !== null && zeros > 0 && zeros < view.values.length) {
        const x0 = left + slot * (zeros - 0.5);
        const x1 = left + slot * (zeros + 0.5);
        const y = base - (view.values[zeros] / max) * h * 0.5;
        ctx.strokeStyle = INK.accent;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x1, y);
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, 'gap', (x0 + x1) / 2, y - 8, INK.accent, 'center');
      }
      label(ctx, view.done ? `${count} lowest eigenvalues of Δ on 1-forms` : `settling… round ${view.rounds}`, left, 14, view.done ? INK.text : INK.dim, 'left');
    },
    [view, count, zeros],
  );

  return (
    <div className="space-y-3">
      <canvas
        ref={ref}
        className="h-[220px] w-full rounded-lg"
        aria-label={`Bar chart of the ${count} lowest eigenvalues of the Laplacian on 1-forms; zero eigenvalues are marked with green diamonds on the axis.`}
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <DemoStat value={zeros === null ? '…' : String(zeros)} label="eigenvalues at zero (below 10⁻⁸ of the top one)" tone="emerald" />
        <DemoStat value={largestZero === null ? (view.done ? '—' : '…') : sci(largestZero)} label="largest of those zeros" />
        <DemoStat value={firstPositive === null ? (view.done ? '—' : '…') : fmt(firstPositive, 4)} label="first eigenvalue above zero" tone="cyan" />
        <DemoStat value={view.done ? String(view.rounds) : `${view.rounds}…`} label="rounds of subspace iteration" />
      </div>
    </div>
  );
}
