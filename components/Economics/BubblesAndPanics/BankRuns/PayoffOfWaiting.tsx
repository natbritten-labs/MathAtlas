'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas, type PlotView } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { drawLegend, econView, fillRect, useCanvasDrag } from '@/components/Economics/FirmsAndMarkets/shared/chart';
import { DEFAULT_BANK, bankOutcome, breakEven, type BankParams, type Protection } from '@/lib/economics/bubbles-and-panics/bank-runs';
import { BAD, GOOD } from '@/components/Economics/EmergentEconomies/shared/sim';
import { PANICKED, PROJECT } from '../shared/colors';

/**
 * Diamond and Dybvig's diagram. Across the bottom: the share of depositors
 * who withdraw today. The rose curve is what a withdrawer gets (the full
 * promise, until the bank runs dry and only the early ones are paid); the
 * teal curve is what a patient depositor gets for waiting. Where teal is
 * above rose, waiting is the best response, and where it falls below, the
 * shaded zone, running is. Both ends are equilibria. Drag the dashed line
 * to set what you expect others to do and read off what you should do.
 */

const HEIGHT = 360;
const PROTECTIONS = [
  { value: 'none' as const, label: 'No protection' },
  { value: 'insurance' as const, label: 'Deposit insurance' },
  { value: 'suspension' as const, label: 'Suspend payments' },
];

export function PayoffOfWaiting() {
  const [L, setL] = useState(DEFAULT_BANK.L);
  const [r1, setR1] = useState(DEFAULT_BANK.r1);
  const [protection, setProtection] = useState<Protection>('none');
  const [expect, setExpect] = useState(0.3);
  const viewRef = useRef<PlotView | null>(null);

  // the bank holds exactly enough cash for the impatient, as in Diamond and Dybvig
  const b: BankParams = useMemo(() => ({ ...DEFAULT_BANK, L, r1, reserves: DEFAULT_BANK.pi * r1 }), [L, r1]);
  const fStar = useMemo(() => breakEven(b, protection), [b, protection]);
  const curves = useMemo(() => {
    const fs = Array.from({ length: 301 }, (_, i) => b.pi + ((1 - b.pi) * i) / 300);
    return fs.map((f) => ({ f, ...bankOutcome(b, Math.min(f, 0.9999), protection) }));
  }, [b, protection]);

  const drag = useCanvasDrag((px) => {
    const v = viewRef.current;
    if (!v) return;
    setExpect(Math.max(b.pi, Math.min(0.99, v.wx(px))));
  });

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = econView(ctx, width, height, { xMax: 1.02, yMax: 1.75, xMin: -0.06, yMin: -0.16 }, { xLabel: 'share withdrawing today', yLabel: 'payment per 1 deposited', xStep: 0.25, yStep: 0.5 });
      viewRef.current = view;
      if (fStar < 1) fillRect(ctx, view, fStar, 0, 1, 1.75, 'rgba(244, 63, 94, 0.10)');
      fillRect(ctx, view, 0, 0, b.pi, 1.75, 'rgba(148, 163, 184, 0.06)');
      drawScreenText(ctx, 'impatient', view.sx(b.pi / 2), view.sy(1.7), { color: ECON.muted, align: 'center', font: '10px ui-sans-serif, system-ui, sans-serif' });
      if (fStar < 1) drawScreenText(ctx, 'running pays', view.sx((fStar + 1) / 2), view.sy(1.7), { color: PANICKED, align: 'center', font: '10px ui-sans-serif, system-ui, sans-serif' });
      const line = (key: 'withdraw' | 'wait', color: string) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        curves.forEach((c, i) => (i ? ctx.lineTo(view.sx(c.f), view.sy(c[key])) : ctx.moveTo(view.sx(c.f), view.sy(c[key]))));
        ctx.stroke();
      };
      line('wait', PROJECT);
      line('withdraw', PANICKED);
      // the promise r1
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(view.sx(0), view.sy(r1));
      ctx.lineTo(view.sx(1), view.sy(r1));
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, `promise ${r1.toFixed(2)}`, view.sx(0.01), view.sy(r1) - 3, { color: ECON.muted, baseline: 'bottom', font: '10px ui-sans-serif, system-ui, sans-serif' });
      // equilibria
      const good = bankOutcome(b, b.pi, protection);
      const dot = (f: number, y: number, color: string, label: string, below = false) => {
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(view.sx(f), view.sy(y), 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        drawScreenText(ctx, label, view.sx(f) + (f > 0.9 ? -8 : 8), view.sy(y) + (below ? 8 : -8), { color, align: f > 0.9 ? 'right' : 'left', baseline: below ? 'top' : 'bottom', font: '11px ui-sans-serif, system-ui, sans-serif' });
      };
      if (good.wait >= good.withdraw) dot(b.pi, good.wait, GOOD, 'calm: only the impatient withdraw');
      const end = curves[curves.length - 1];
      if (end.wait < end.withdraw - 1e-9) dot(1, end.withdraw, BAD, 'run: everyone withdraws', true);
      // expectation line
      const ex = view.sx(expect);
      ctx.strokeStyle = ECON.price;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(ex, view.sy(0));
      ctx.lineTo(ex, view.sy(1.6));
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = ECON.price;
      ctx.beginPath();
      ctx.arc(ex, view.sy(1.6), 5, 0, Math.PI * 2);
      ctx.fill();
      drawScreenText(ctx, 'you expect', ex, view.sy(1.6) - 8, { color: ECON.price, align: 'center', baseline: 'bottom', font: '10px ui-sans-serif, system-ui, sans-serif' });
      drawLegend(ctx, width, [
        ['withdraw today', PANICKED],
        ['wait', PROJECT],
      ], height - 18);
    },
    [curves, fStar, expect, b, protection, r1]
  );

  const at = bankOutcome(b, expect, protection);
  const run = at.wait < at.withdraw - 1e-9;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full touch-none cursor-ew-resize"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`If ${Math.round(expect * 100)}% withdraw, withdrawing pays ${at.withdraw.toFixed(2)} and waiting pays ${at.wait.toFixed(2)}. ${
          fStar < 1 ? `Running becomes the best response once more than ${Math.round(fStar * 100)}% withdraw.` : 'Waiting is always at least as good.'
        }`}
        {...drag}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={at.withdraw.toFixed(2)} label="withdraw today" tone="rose" />
          <DemoStat value={at.wait.toFixed(2)} label="wait until tomorrow" tone="teal" />
          <DemoStat value={fStar < 1 ? `${Math.round(fStar * 100)}%` : 'never'} label="running pays beyond" alarming={fStar < 1} />
        </div>
        <DemoCallout>
          {protection === 'insurance' ? (
            <>
              With deposit insurance, waiting always pays at least the promise, so the run equilibrium is gone. Only the calm
              one is left, and the guarantee is never called on.
            </>
          ) : protection === 'suspension' ? (
            <>
              The bank promises to stop paying once {Math.round(b.pi * 100)}% have withdrawn. Whatever others do, those who wait
              are paid as if only the impatient came, so no patient depositor joins a run.
            </>
          ) : fStar >= 1 ? (
            <>At these settings the bank can never be run: even if everyone else withdraws, waiting pays at least as much.</>
          ) : run ? (
            <>
              If you expect {Math.round(expect * 100)}% to withdraw, the bank must sell so much of its project that waiting pays
              only {at.wait.toFixed(2)}: withdraw now. If everyone reasons like this, the run is an equilibrium, though nothing is
              wrong with the bank.
            </>
          ) : (
            <>
              If you expect {Math.round(expect * 100)}% to withdraw, waiting pays {at.wait.toFixed(2)} against {at.withdraw.toFixed(2)}{' '}
              for running: stay put. Drag the dashed line right and find where that flips. Then raise the fire-sale value, or cut
              the promise to 1.00, and watch the run zone shrink.
            </>
          )}
        </DemoCallout>
        <LabeledSlider
          label="Share you expect to withdraw today"
          value={expect}
          displayValue={`${Math.round(expect * 100)}%`}
          min={Math.ceil(b.pi * 100) / 100}
          max={0.99}
          step={0.01}
          tone="amber"
          onValueChange={setExpect}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="What the project fetches if sold today" value={L} displayValue={L.toFixed(2)} min={0.2} max={1} step={0.05} tone="teal" onValueChange={setL} />
          <LabeledSlider label="Payment promised on demand" value={r1} displayValue={r1.toFixed(2)} min={1} max={1.3} step={0.01} tone="rose" onValueChange={setR1} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Policy</span>
          <OptionGroup options={PROTECTIONS} value={protection} onValueChange={setProtection} aria-label="Policy" />
        </div>
        <DemoNote>
          A quarter of depositors are impatient; the bank keeps just enough cash to pay them and invests the rest at a return
          of 1.5. If the bank runs out, withdrawers are paid first come first served, and the rose curve shows the expected
          payment for someone at a random place in the line. Illustrative numbers.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
