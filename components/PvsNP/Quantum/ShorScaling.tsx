'use client';

import React, { useState } from 'react';
import { DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { log10NumberFieldSieve, log10Shor, log10TrialDivision } from '@/lib/pnp/quantum';
import { GROWTH, INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { fromLog10, grouped } from './shared';

/**
 * How three ways of factoring scale with the size of N: trial division
 * (exponential in the number of digits), the number field sieve
 * (sub-exponential) and Shor's algorithm (polynomial), as operation counts on
 * a log axis.
 */

const MAX_BITS = 4096;
const CEILING = 80;
const DIGITS_PER_BIT = Math.log10(2);

export function ShorScaling() {
  const [bits, setBits] = useState(2048);
  const digits = Math.round(bits * DIGITS_PER_BIT);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const maxDigits = MAX_BITS * DIGITS_PER_BIT;
      const plot = makePlot(width, height, [0, maxDigits], [0, CEILING], { left: 52, right: 14, top: 14, bottom: 40 });
      drawAxes(ctx, plot, width < 420 ? [0, 400, 800, 1200] : [0, 200, 400, 600, 800, 1000, 1200], [0, 20, 40, 60, 80], {
        fmtY: (v) => (v === 0 ? '1' : `10^${v}`),
        xLabel: 'decimal digits of N',
        yLabel: 'operations',
      });
      const series: [(b: number) => number, string, string][] = [
        [log10TrialDivision, GROWTH.exponential, 'trial division'],
        [log10NumberFieldSieve, GROWTH.subExponential, 'number field sieve'],
        [log10Shor, GROWTH.polynomial, 'Shor'],
      ];
      for (const [model, colour] of series) {
        const pts: [number, number][] = [];
        for (let b = 8; b <= MAX_BITS; b += 8) pts.push([b * DIGITS_PER_BIT, model(b)]);
        drawCurve(ctx, plot, pts, colour, 2.5);
      }
      const x = plot.x(bits * DIGITS_PER_BIT);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, plot.top);
      ctx.lineTo(x, plot.top + plot.height);
      ctx.stroke();
      for (const [model, colour] of series) {
        const value = model(bits);
        if (value <= CEILING) disc(ctx, x, plot.y(value), 4.5, colour);
      }
      label(ctx, 'trial division', plot.x(80) + 8, plot.y(40), GROWTH.exponential);
      label(ctx, 'number field sieve', plot.left + plot.width - 6, plot.y(log10NumberFieldSieve(MAX_BITS)) - 12, GROWTH.subExponential, 'right');
      label(ctx, 'Shor (quantum)', plot.left + plot.width - 6, plot.y(log10Shor(MAX_BITS)) - 12, GROWTH.polynomial, 'right');
    },
    [bits],
  );

  return (
    <>
      <div className="border-t" style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: 260 }}
          role="img"
          aria-label={`Operations needed to factor a number against its number of digits, on a log scale. At ${bits} bits: trial division about ${fromLog10(
            log10TrialDivision(bits),
          )}, the number field sieve about ${fromLog10(log10NumberFieldSieve(bits))}, Shor’s algorithm about ${fromLog10(log10Shor(bits))}.`}
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label="Size of the number to factor"
          value={bits}
          displayValue={`${grouped(bits)} bits (${grouped(digits)} digits)`}
          min={64}
          max={MAX_BITS}
          step={64}
          onValueChange={setBits}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <DemoStat value={fromLog10(log10TrialDivision(bits))} label="trial division: up to √N divisions" tone="rose" />
          <DemoStat value={fromLog10(log10NumberFieldSieve(bits))} label="number field sieve, the best classical method known" tone="amber" />
          <DemoStat value={fromLog10(log10Shor(bits))} label="Shor’s algorithm: about (log₂ N)³ quantum operations" tone="cyan" />
        </div>
        <DemoNote>
          These are formulas, not measurements: √N for trial division, the heuristic running time of the general number
          field sieve with its lower-order term dropped, and the cube of the number of bits for Shor’s algorithm with the
          constant taken as 1. Read them for their shapes. The classical curves are the best methods known, not proved
          limits: nobody has shown that factoring is hard for classical computers.
        </DemoNote>
      </DemoControls>
    </>
  );
}
