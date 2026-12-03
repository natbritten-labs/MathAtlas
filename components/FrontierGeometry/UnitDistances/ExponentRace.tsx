'use client';

import React, { useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import { UNIT_DISTANCE_MILESTONES } from '@/lib/frontier-geometry/unit-distance';
import { INK, useCanvas2D } from '../shared/useCanvas2D';
import { fillMathText } from '@/lib/math-text';

/**
 * Where everything sits, measured by δ in n^{1+δ}. The axis is log₁₀ δ, because
 * the first proven δ is about 6 × 10⁻³⁸. The grid's δ is not a constant: it is
 * ln 2 / ln ln n, which drains toward zero as n grows — so for n large enough
 * any fixed δ > 0 wins. Constants are ignored; this is the race between
 * exponents, which is what the conjecture was about.
 */

const HEIGHT = 300;
const GRID_C = Math.LN2;
const AXIS_MIN = -40;
const AXIS_MAX = 0;

function superscript(x: number): string {
  const map: Record<string, string> = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  return String(x).split('').map((c) => map[c] ?? c).join('');
}

export function ExponentRace() {
  // slider is log10 of ln ln n
  const [logLogLog, setLogLogLog] = useState(1);
  const lnln = 10 ** logLogLog;
  const gridDelta = GRID_C / lnln;
  const gridLog = Math.log10(gridDelta);

  const sawin = UNIT_DISTANCE_MILESTONES.find((m) => m.who === 'Sawin')!;
  const upper = UNIT_DISTANCE_MILESTONES.find((m) => m.kind === 'upper')!;
  const sawinDelta = sawin.exponent - 1;
  const firstDelta = 6.24e-38;
  const beatsSawin = gridDelta < sawinDelta;
  const beatsFirst = gridDelta < firstDelta;

  const canvasRef = useCanvas2D(
    (ctx, width, height) => {
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const left = 40;
      const right = width - 30;
      const axisY = height - 60;
      const X = (logDelta: number) =>
        left + ((Math.max(AXIS_MIN, Math.min(AXIS_MAX, logDelta)) - AXIS_MIN) / (AXIS_MAX - AXIS_MIN)) * (right - left);

      ctx.strokeStyle = INK.muted;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, axisY);
      ctx.lineTo(right, axisY);
      ctx.stroke();
      ctx.fillStyle = INK.muted;
      ctx.font = '11px ui-sans-serif, system-ui';
      ctx.textAlign = 'center';
      for (let e = AXIS_MIN; e <= AXIS_MAX; e += 5) {
        ctx.beginPath();
        ctx.moveTo(X(e), axisY);
        ctx.lineTo(X(e), axisY + 5);
        ctx.stroke();
        fillMathText(ctx, `10${superscript(e)}`, X(e), axisY + 18);
      }
      fillMathText(ctx, 'δ in n^(1+δ)  →  more unit distances', (left + right) / 2, axisY + 38);

      // forbidden zone beyond the upper bound
      const ux = X(Math.log10(upper.exponent - 1));
      ctx.fillStyle = 'rgba(244, 63, 94, 0.12)';
      ctx.fillRect(ux, 20, right - ux, axisY - 20);
      ctx.fillStyle = INK.bad;
      ctx.textAlign = 'right';
      ctx.fillText('impossible', right - 4, 34);
      ctx.fillText('δ > 1/3', right - 4, 48);

      const marker = (logDelta: number, label: string, sub: string, colour: string, row: number) => {
        const x = X(logDelta);
        const y = 70 + row * 46;
        ctx.strokeStyle = colour;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y + 6);
        ctx.lineTo(x, axisY);
        ctx.stroke();
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(x, axisY, 5, 0, 2 * Math.PI);
        ctx.fill();
        ctx.textAlign = x > width * 0.7 ? 'right' : 'left';
        const tx = x > width * 0.7 ? x - 6 : x + 6;
        ctx.font = 'bold 12px ui-sans-serif, system-ui';
        fillMathText(ctx, label, tx, y);
        ctx.font = '11px ui-sans-serif, system-ui';
        ctx.fillStyle = INK.muted;
        fillMathText(ctx, sub, tx, y + 14);
      };

      marker(Math.log10(firstDelta), 'OpenAI construction, May 2026', 'δ ≈ 6 × 10⁻³⁸, as later made explicit', INK.accent, 0);
      marker(Math.log10(sawinDelta), 'Sawin, May 2026', 'δ = 0.014', INK.accent, 1);
      marker(Math.log10(1 / 3), 'Upper bound, 1984', 'δ = 1/3', INK.bad, 2);
      marker(gridLog, 'Square grid at this n', `δ = ln 2 / ln ln n ≈ ${gridDelta.toExponential(1)}`, INK.cool, 3);
    },
    [gridLog, gridDelta]
  );

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT + 60 }} aria-label="Exponent axis comparing unit distance constructions" />
      <DemoControls>
        <LabeledSlider
          label="How many points: ln ln n"
          value={logLogLog}
          min={0.3}
          max={39}
          step={0.1}
          onValueChange={setLogLogLog}
          displayValue={`10^${logLogLog.toFixed(1)}`}
        />
        <DemoCallout>
          {beatsFirst
            ? 'Even the first, tiny exponent has overtaken the grid now. Any fixed δ > 0 eventually wins, and that is exactly what Erdős conjectured could not happen.'
            : beatsSawin
              ? 'Sawin’s δ = 0.014 has overtaken the grid. The first exponent, about 6 × 10⁻³⁸, still trails, but it is a constant and the grid’s δ keeps falling.'
              : 'At any n you could ever write down, the grid still has the bigger exponent. Its δ is not fixed, though: drag right and watch it drain away.'}
        </DemoCallout>
        <DemoNote>
          Constants are ignored here; this is purely the race between exponents. The grid’s δ only
          drops below 0.014 once ln ln n passes about 50, a number of points with more than 10²¹ digits.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
