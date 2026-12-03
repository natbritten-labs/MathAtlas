'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { useCanvasDrag } from '@/components/Economics/FirmsAndMarkets/shared/chart';
import { delegationLoss, equilibriumLoss, maxIntervals } from '@/lib/economics/lemons-and-signals/cheap-talk';
import { TINY, panel, refLine, yTicks, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import { BAD_TYPE, GOOD_TYPE, MONEY, intervalColor } from '../shared/colors';

/**
 * Two views of the same trade-off across all biases. Above, the staircase of
 * the most zones an equilibrium can have: each step down happens where
 * 2b·N(N − 1) reaches 1. Below, your expected loss in the most informative
 * equilibrium, compared with ignoring the adviser (babbling, 1/12) and with
 * handing him the decision (delegation, b²).
 */

const HEIGHT = 440;
const B_MAX = 0.3;
const N_TOP = 8;

export function HowManyMessages() {
  const [bias, setBias] = useState(0.06);
  const boxRef = useRef<Box | null>(null);
  const drag = useCanvasDrag((px) => {
    const b = boxRef.current;
    if (b) setBias(Math.round(Math.min(B_MAX, Math.max(0.002, ((px - b.x) / b.w) * B_MAX)) * 1000) / 1000);
  });

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const half = (height - 30) / 2;
      const top = panel(ctx, { x: 10, y: 10, w: width - 20, h: half }, 'Most zones the adviser can credibly name', { padLeft: 34, padBottom: 10 });
      boxRef.current = top;
      const bx = (b: number) => top.x + (b / B_MAX) * top.w;
      yTicks(ctx, top, [1, 2, 4, 6, 8], 0, N_TOP, (v) => `${v}`);
      const ny = (n: number) => top.y + top.h - (Math.min(n, N_TOP) / N_TOP) * top.h;
      // staircase, each step tinted like its zone count
      let prev = maxIntervals(0.0005, 99);
      let start = 0.0005;
      const steps: [number, number, number][] = [];
      for (let i = 1; i <= 600; i++) {
        const b = (i / 600) * B_MAX;
        const n = maxIntervals(b, 99);
        if (n !== prev || i === 600) {
          steps.push([start, b, prev]);
          start = b;
          prev = n;
        }
      }
      for (const [a, b, n] of steps) {
        ctx.fillStyle = intervalColor(Math.min(n, N_TOP) - 1);
        ctx.globalAlpha = 0.55;
        ctx.fillRect(bx(a), ny(n), bx(b) - bx(a), top.y + top.h - ny(n));
        ctx.globalAlpha = 1;
      }
      const bottom = panel(ctx, { x: 10, y: 20 + half, w: width - 20, h: half }, 'Your expected squared miss', { padLeft: 34, padBottom: 22 });
      const lMax = 0.1;
      yTicks(ctx, bottom, [0, 0.05, 0.1], 0, lMax, (v) => v.toFixed(2));
      const ly = (v: number) => bottom.y + bottom.h - (Math.min(v, lMax) / lMax) * bottom.h;
      const bx2 = (b: number) => bottom.x + (b / B_MAX) * bottom.w;
      refLine(ctx, bottom, 1 / 12, 0, lMax, ECON.muted, 'ignore him: 1/12');
      for (const [f, color, dash] of [
        [(b: number) => delegationLoss(b), BAD_TYPE, [6, 4]],
        [(b: number) => equilibriumLoss(maxIntervals(b, 99), b), GOOD_TYPE, []],
      ] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.setLineDash([...dash]);
        ctx.beginPath();
        for (let i = 0; i <= 300; i++) {
          const b = (i / 300) * B_MAX;
          if (i) ctx.lineTo(bx2(b), ly(f(b)));
          else ctx.moveTo(bx2(b), ly(f(b)));
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }
      drawScreenText(ctx, 'listen to his advice', bx2(0.02), ly(equilibriumLoss(maxIntervals(0.02), 0.02)) - 14, { color: GOOD_TYPE, font: TINY });
      drawScreenText(ctx, 'let him decide: b²', bx2(0.2), ly(delegationLoss(0.2)) + 4, { color: BAD_TYPE, font: TINY });
      for (const b of [0, 0.1, 0.2, 0.3]) drawScreenText(ctx, b.toFixed(1), bx2(b), bottom.y + bottom.h + 4, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, 'adviser’s bias →', bottom.x + bottom.w, bottom.y + bottom.h + 4, { color: ECON.muted, align: 'right', font: TINY });
      // the selected bias across both panels
      ctx.strokeStyle = MONEY;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(bx(bias), top.y);
      ctx.lineTo(bx(bias), bottom.y + bottom.h);
      ctx.stroke();
    },
    [bias]
  );

  const n = maxIntervals(bias, 99);
  const talk = equilibriumLoss(n, bias);
  const deleg = delegationLoss(bias);
  // the next step down: the largest bias that still allows n zones
  const edge = 1 / (2 * n * (n - 1));

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full touch-none cursor-ew-resize"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`At bias ${bias.toFixed(3)} at most ${n} zones; expected loss ${talk.toFixed(4)} listening versus ${deleg.toFixed(4)} delegating.`}
        {...drag}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={n} label="most zones" tone="cyan" />
          <DemoStat value={talk.toFixed(4)} label="loss when you listen" />
          <DemoStat value={deleg.toFixed(4)} label="loss when you let him decide" alarming={deleg > talk} />
        </div>
        <DemoCallout>
          {n > 1 ? (
            <>
              At this bias the adviser can name up to {n} zones; push the bias past {edge.toFixed(4)} and he loses one. Notice the
              red dashed curve: below a bias of about 0.29, simply delegating the decision to the biased adviser beats listening to him.
            </>
          ) : (
            <>
              Advice is worthless here. {deleg < 1 / 12 ? 'Even so, letting the adviser decide beats ignoring him: his bias costs you less than your own ignorance.' : 'And the bias is now so large that delegating is worse than deciding blind.'}
            </>
          )}
        </DemoCallout>
        <LabeledSlider label="Adviser’s bias (or drag on the chart)" value={bias} displayValue={bias.toFixed(3)} min={0.002} max={B_MAX} step={0.001} onValueChange={setBias} tone="rose" />
        <DemoNote>
          In the N-zone equilibrium your expected loss is 1/(12N²) + b²(N² − 1)/3. Delegation leaves you with the adviser’s bias,
          a loss of b², which is below 1/12 whenever b is less than 1/(2√3) ≈ 0.289.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
