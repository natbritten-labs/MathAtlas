'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { groverSpeedup, log10Years } from '@/lib/crypto/quantum-threat';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { Dark, formatYears, pow2Count } from './shared';

/**
 * Exhaustive key search, classical against Grover, for n-bit keys. Grover needs about (π/4)·2^(n/2)
 * oracle calls instead of 2ⁿ guesses, but they must run one after another: M machines each still need
 * (π/4)·√(2ⁿ/M). Drag along the key-size axis or use the sliders.
 */

const SMALL = '10px ui-sans-serif, system-ui, sans-serif';
const N_MIN = 40;
const N_MAX = 256;
const MARGIN = { left: 46, right: 14, top: 14, bottom: 38 };
/** Assumed classical key-testing rate per machine, for the comparison readout. */
const CLASSICAL_RATE = 1e9;

export function GroverPanel() {
  const [bits, setBits] = useState(128);
  const [logM, setLogM] = useState(6);
  const [logRate, setLogRate] = useState(6);
  const dragging = useRef(false);
  const M = 10 ** logM;
  const rate = 10 ** logRate;
  const g = groverSpeedup(bits, M);
  const g1 = groverSpeedup(bits, 1);

  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [N_MIN, N_MAX], [0, 260], MARGIN);
      drawAxes(ctx, plot, [64, 128, 192, 256], [0, 64, 128, 192, 256], {
        xLabel: 'key length n, bits (drag)',
        yLabel: 'steps, log₂',
        fmtY: (v) => `2^${v}`,
      });
      const curve = (f: (n: number) => number | null): [number, number][] => {
        const pts: [number, number][] = [];
        for (let n = N_MIN; n <= N_MAX; n += 2) pts.push([n, f(n) ?? NaN]);
        return pts;
      };
      drawCurve(ctx, plot, curve((n) => groverSpeedup(n, 1)?.classicalLog2 ?? null), INK.measured, 2);
      drawCurve(ctx, plot, curve((n) => groverSpeedup(n, 1)?.groverLog2 ?? null), INK.quantum, 2);
      if (logM > 0) {
        drawCurve(ctx, plot, curve((n) => groverSpeedup(n, M)?.classicalLog2 ?? null), INK.measured, 1.5, [5, 4]);
        drawCurve(ctx, plot, curve((n) => groverSpeedup(n, M)?.groverLog2 ?? null), INK.quantum, 1.5, [5, 4]);
      }
      // A rough line for "within a year" at the chosen quantum rate.
      const yearLine = Math.log2(rate * 365.25 * 86400);
      ctx.save();
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(yearLine));
      ctx.lineTo(plot.left + plot.width, plot.y(yearLine));
      ctx.stroke();
      ctx.restore();
      label(ctx, 'one year of oracle calls on one machine', plot.left + plot.width - 4, plot.y(yearLine) - 8, INK.accent, 'right', SMALL);
      label(ctx, 'classical 2^n', plot.x(70), plot.y(70) - 12, INK.measured, 'right', SMALL);
      label(ctx, 'Grover', plot.x(236), plot.y(118 + 0) + 14, INK.quantum, 'center', SMALL);
      if (g) {
        const x = plot.x(bits);
        ctx.strokeStyle = INK.handle;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(x, plot.top + plot.height);
        ctx.lineTo(x, plot.top);
        ctx.stroke();
        ctx.setLineDash([]);
        disc(ctx, x, plot.y(g.classicalLog2), 5, INK.measured);
        disc(ctx, x, plot.y(g.groverLog2), 6, INK.quantum);
        disc(ctx, x, plot.top + plot.height, 5, INK.handle);
      }
    },
    [bits, logM, logRate],
  );

  const toBits = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const plot = makePlot(e.currentTarget.clientWidth, e.currentTarget.clientHeight, [N_MIN, N_MAX], [0, 260], MARGIN);
    return Math.round(Math.min(N_MAX, Math.max(N_MIN, plot.xInv(px))));
  };

  const groverYears = g ? log10Years(g.groverLog2, rate) : null;
  const classicalYears = g ? log10Years(g.classicalLog2, CLASSICAL_RATE) : null;

  return (
    <>
      <Dark>
        <canvas
          ref={ref}
          className="h-[260px] w-full touch-none rounded-md"
          aria-label="Steps for exhaustive key search against key length: classical and Grover, on one machine and on many"
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            setBits(toBits(e));
          }}
          onPointerMove={(e) => {
            if (dragging.current) setBits(toBits(e));
          }}
          onPointerUp={() => {
            dragging.current = false;
          }}
          onPointerCancel={() => {
            dragging.current = false;
          }}
        />
        <Legend>
          <Key colour={INK.measured}>classical guesses</Key>
          <Key colour={INK.quantum}>Grover oracle calls</Key>
          <Key colour={INK.text} dashed>
            per machine, with M machines
          </Key>
        </Legend>
      </Dark>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider label="Key length n" value={bits} displayValue={`${bits} bits`} min={N_MIN} max={N_MAX} onValueChange={setBits} />
          <LabeledSlider label="Machines M" value={logM} displayValue={`10^${logM}`} min={0} max={9} onValueChange={setLogM} />
          <LabeledSlider
            label="Oracle calls per second, per quantum machine"
            value={logRate}
            displayValue={`10^${logRate}`}
            min={3}
            max={9}
            onValueChange={setLogRate}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${bits} → ${bits / 2}`} label="bits of security, now → against Grover" />
          <DemoStat value={pow2Count(g?.groverLog2 ?? null)} label={`Grover calls on each of ${logM ? `10^${logM}` : 'one'} machine${logM ? 's' : ''}`} tone="fuchsia" />
          <DemoStat value={formatYears(groverYears)} label="Grover, wall-clock time" tone="fuchsia" />
          <DemoStat value={formatYears(classicalYears)} label="classical, same machines at 10⁹ keys/s" />
        </div>
        <DemoCallout>
          {g && g1
            ? `With one machine Grover needs ${pow2Count(g1.groverLog2)} oracle calls in a row, against ${pow2Count(g1.classicalLog2)} classical guesses. Spreading the work over ${logM ? `10^${logM}` : 'one'} machine${logM ? 's' : ''} cuts each machine’s share only by ${logM ? `√M = 10^${logM / 2}` : 'nothing'}, so it still takes ${formatYears(groverYears)}${bits === 128 && logM >= 6 ? ': AES-128 is not in practical danger, which is why NIST still accepts it' : ''}.`
            : '—'}
        </DemoCallout>
        <DemoNote>
          The rates are assumptions, not measurements: no quantum computer today runs an AES oracle at all, and on a fault-tolerant machine each call is a deep
          error-corrected circuit, so 10⁶ calls a second is generous. Classical machines split the key space perfectly, M machines giving M
          times the speed; Grover’s iterations cannot be split that way.
        </DemoNote>
      </DemoControls>
    </>
  );
}
