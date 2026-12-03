'use client';

import { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, makeView, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { FONT, TINY, panel, refLine, series, yTicks, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import { REGION_LABEL, characteristicRoots, classify, dominantModulus, simulate, steadyState } from '@/lib/economics/cycles-and-chaos/multiplier-accelerator';
import { REGION_COLORS, withAlpha } from '../shared/colors';

/**
 * The two characteristic roots in the complex plane. Everything about the
 * income path is written in them: inside the unit circle deviations die
 * away, outside they grow, and off the real axis the economy cycles, with
 * one cycle per full turn of the angle. As the accelerator rises the two
 * real roots slide together, collide, and split into a complex pair that
 * swings out across the circle. The faint curve is that whole journey for
 * the current propensity to consume; the chart shows a one-off shock.
 */

const PERIODS = 36;

export function RootsCircle() {
  const [c, setC] = useState(0.75);
  const [v, setV] = useState(0.6);
  const region = classify(c, v);
  const color = REGION_COLORS[region];
  const roots = characteristicRoots(c, v);
  const modulus = dominantModulus(c, v);
  // one extra unit of spending in period 1, starting from rest
  const star = steadyState(c, 1);
  const path = simulate(c, v, PERIODS, { G: (t) => (t === 1 ? 2 : 1), initialIncome: star }).map((p) => p.Y - star);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const narrow = width < 600;
      const side = narrow ? Math.min(width, 320) : Math.min(height, width * 0.45);
      const planeBox: Box = narrow ? { x: (width - side) / 2, y: 0, w: side, h: side } : { x: 0, y: (height - side) / 2, w: side, h: side };
      const chartBox: Box = narrow ? { x: 8, y: side + 6, w: width - 16, h: height - side - 12 } : { x: side + 8, y: 8, w: width - side - 16, h: height - 16 };
      // complex plane
      ctx.save();
      ctx.translate(planeBox.x, planeBox.y);
      const view = makeView({ xMin: -1.4, xMax: 2.2, yMin: -1.6, yMax: 1.6 }, side, side, { equal: true, pad: 10 });
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(view.sx(view.xMin), view.sy(0));
      ctx.lineTo(view.sx(view.xMax), view.sy(0));
      ctx.moveTo(view.sx(0), view.sy(view.yMin));
      ctx.lineTo(view.sx(0), view.sy(view.yMax));
      ctx.stroke();
      // the unit circle, inside softly lit
      const r = view.scaleX;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.06)';
      ctx.beginPath();
      ctx.arc(view.sx(0), view.sy(0), r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.6)';
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, 'dies away', view.sx(-0.55), view.sy(0.35), { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, 'grows', view.sx(-0.9), view.sy(1.2), { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, 'unit circle', view.sx(0.72), view.sy(-0.85), { color: ECON.muted, font: TINY });
      // the roots' journey as v runs from 0 to 6
      ctx.strokeStyle = withAlpha('#e2e8f0', 0.22);
      ctx.lineWidth = 1.5;
      for (const k of [0, 1] as const) {
        ctx.beginPath();
        for (let i = 0; i <= 300; i++) {
          const root = characteristicRoots(c, (i / 300) * 6)[k];
          const x = view.sx(root.re);
          const y = view.sy(root.im);
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
      // the roots
      for (const root of roots) {
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = 14;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(view.sx(root.re), view.sy(root.im), 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (roots[0].im !== 0) {
        // the angle that sets the cycle length
        ctx.strokeStyle = withAlpha(color, 0.7);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(view.sx(0), view.sy(0));
        ctx.lineTo(view.sx(roots[0].re), view.sy(roots[0].im));
        ctx.stroke();
        const angle = Math.atan2(roots[0].im, roots[0].re);
        ctx.beginPath();
        ctx.arc(view.sx(0), view.sy(0), 18, -angle, 0);
        ctx.stroke();
      }
      drawScreenText(ctx, 'Re', view.sx(2.1), view.sy(0) + 4, { color: ECON.muted, align: 'right', font: TINY });
      drawScreenText(ctx, 'Im', view.sx(0) + 5, view.sy(1.55), { color: ECON.muted, font: TINY });
      drawScreenText(ctx, 'roots of λ² − c(1 + v)λ + cv', 10, 8, { color: ECON.text, font: FONT });
      ctx.restore();
      // impulse response
      const b = panel(ctx, chartBox, 'After a one-off extra unit of spending', { padLeft: 34, padBottom: 16 });
      const peak = Math.max(1.5, ...path.map((y) => Math.abs(y)));
      const hi = Math.min(peak, 12);
      yTicks(ctx, b, [-hi, 0, hi], -hi, hi, (y) => (y === 0 ? 'Y*' : y.toFixed(1)));
      refLine(ctx, b, 0, -hi, hi, ECON.equilibrium);
      series(ctx, b, path, -hi, hi, { color, width: 2.25 });
      drawScreenText(ctx, `${PERIODS} periods`, b.x + b.w, b.y + b.h + 3, { color: ECON.muted, align: 'right', font: TINY });
    },
    [c, v]
  );

  const angle = roots[0].im !== 0 ? (Math.atan2(roots[0].im, roots[0].re) * 180) / Math.PI : 0;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block h-[560px] w-full min-[600px]:h-[340px]"
        role="img"
        aria-label={`Characteristic roots for propensity ${c.toFixed(2)} and accelerator ${v.toFixed(2)}: ${roots.map((r) => (r.im === 0 ? r.re.toFixed(2) : `${r.re.toFixed(2)} ± ${Math.abs(r.im).toFixed(2)}i`)).slice(0, roots[0].im === 0 ? 2 : 1).join(' and ')}, modulus ${modulus.toFixed(2)}. ${REGION_LABEL[region]}.`}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={REGION_LABEL[region]} label="behaviour" />
          <DemoStat value={modulus.toFixed(3)} label="distance of the largest root from 0" alarming={modulus > 1} />
          <DemoStat value={roots[0].im !== 0 ? `${angle.toFixed(0)}°` : '–'} label="angle per period (360° is one cycle)" />
        </div>
        <DemoCallout>
          {roots[0].im === 0
            ? modulus < 1
              ? 'Both roots are real and inside the circle: each period the gap from equilibrium shrinks by the same factor, with no overshoot. Raise the accelerator and watch them slide together.'
              : 'A real root outside the circle: every period the gap from equilibrium is multiplied by more than one, so income runs away.'
            : modulus < 1
              ? `The roots have collided and split into a complex pair. Each period the deviation turns ${angle.toFixed(0)}° and shrinks to ${(modulus * 100).toFixed(0)}% of its size, so the economy spirals in: damped cycles.`
              : modulus < 1.0005
                ? 'The roots sit on the circle: cycles that neither grow nor shrink.'
                : `The pair has crossed the circle: each period the deviation turns ${angle.toFixed(0)}° and grows by ${((modulus - 1) * 100).toFixed(0)}%.`}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Propensity to consume, c" value={c} min={0.05} max={0.95} step={0.01} displayValue={c.toFixed(2)} onValueChange={setC} />
          <LabeledSlider label="Accelerator, v" value={v} min={0} max={6} step={0.02} displayValue={v.toFixed(2)} onValueChange={setV} />
        </div>
        <DemoNote>
          The product of the two roots is cv, so the circle is crossed exactly where cv = 1; their sum is c(1 + v). The faint
          curve traces both roots as the accelerator runs from 0 to 6 at the current c.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
