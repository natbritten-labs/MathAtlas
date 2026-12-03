'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { TINY, panel, scaler, useOnScreen } from '@/components/Economics/EmergentEconomies/shared/sim';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import { simulate, steadyState } from '@/lib/economics/cycles-and-chaos/multiplier-accelerator';
import { BACKLOG, withAlpha } from '../shared/colors';

/**
 * Income built period by period from its three parts. Each bar stacks
 * government spending (gold), consumption (sky blue, a share of last
 * period's income) and investment (green, the accelerator times the change
 * in consumption). When consumption stops growing, investment turns
 * negative (red, below the axis): firms stop replacing machines and income
 * falls, which drags consumption down, and the cycle turns.
 */

const PERIODS = 30;
type Shock = 'permanent' | 'one-off';
const SHOCKS = [
  { value: 'permanent' as const, label: 'Spending rises for good' },
  { value: 'one-off' as const, label: 'A one-off burst' },
];
const GOV = '#fde68a';
const CONS = '#38bdf8';
const INV = '#34d399';

export function SpendingRounds() {
  const [c, setC] = useState(0.6);
  const [v, setV] = useState(1.4);
  const [shock, setShock] = useState<Shock>('permanent');
  const [playing, setPlaying] = useState(true);
  const shownRef = useRef(0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(wrapRef);
  const [, setVersion] = useState(0);

  const star = steadyState(c, 1);
  const G = (t: number) => (t < 3 ? 1 : shock === 'permanent' ? 1.5 : t === 3 ? 2 : 1);
  const path = simulate(c, v, PERIODS, { G, initialIncome: star });

  useAnimationFrame((dt) => {
    const before = Math.floor(shownRef.current);
    shownRef.current = Math.min(PERIODS, shownRef.current + dt * 3);
    if (shownRef.current >= PERIODS) setPlaying(false);
    if (Math.floor(shownRef.current) !== before) setVersion((x) => x + 1);
    redraw();
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 8, y: 8, w: width - 16, h: height - 16 }, 'Income, period by period: G + C + I', { padLeft: 34, padBottom: 18 });
      const top = Math.max(...path.map((p) => p.Y), steadyState(c, shock === 'permanent' ? 1.5 : 1)) * 1.08;
      const bottom = Math.min(0, ...path.map((p) => p.I)) * 1.15 - 0.2;
      const map = scaler(b, bottom, top);
      const bw = b.w / PERIODS;
      const shown = shownRef.current;
      const full = Math.floor(shown);
      // zero line and the old and new resting levels
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.beginPath();
      ctx.moveTo(b.x, Math.round(map(0)) + 0.5);
      ctx.lineTo(b.x + b.w, Math.round(map(0)) + 0.5);
      ctx.stroke();
      drawScreenText(ctx, '0', b.x - 4, map(0), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      const end = steadyState(c, shock === 'permanent' ? 1.5 : 1);
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = ECON.equilibrium;
      ctx.beginPath();
      ctx.moveTo(b.x, map(end));
      ctx.lineTo(b.x + b.w, map(end));
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, `resting level ${end.toFixed(2)}`, b.x + b.w - 2, map(end) - 3, { color: ECON.equilibrium, align: 'right', baseline: 'bottom', font: TINY });
      drawScreenText(ctx, end.toFixed(1), b.x - 4, map(end), { color: ECON.muted, align: 'right', baseline: 'middle', font: TINY });
      for (let t = 0; t < Math.min(PERIODS, full + 1); t++) {
        // the newest bar grows in
        const grow = t < full ? 1 : shown - full;
        if (grow <= 0) continue;
        const p = path[t];
        const x = b.x + t * bw + bw * 0.15;
        const w = bw * 0.7;
        let base = 0;
        const stack = (value: number, color: string) => {
          if (value <= 0) return;
          const y0 = map(base);
          const y1 = map(base + value * grow);
          ctx.fillStyle = color;
          ctx.fillRect(x, y1, w, y0 - y1);
          base += value * grow;
        };
        stack(p.G, withAlpha(GOV, 0.85));
        stack(p.C, withAlpha(CONS, 0.85));
        stack(p.I, withAlpha(INV, 0.9));
        if (p.I < 0) {
          // disinvestment hangs below the axis
          ctx.fillStyle = withAlpha(BACKLOG, 0.85);
          ctx.fillRect(x, map(0), w, map(p.I * grow) - map(0));
        }
      }
      // income line over the bars
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let t = 0; t < Math.min(PERIODS, full); t++) {
        const x = b.x + (t + 0.5) * bw;
        if (t) ctx.lineTo(x, map(path[t].Y));
        else ctx.moveTo(x, map(path[t].Y));
      }
      ctx.stroke();
      const legend: [string, string][] = [
        ['government', GOV],
        ['consumption', CONS],
        ['investment', INV],
        ['disinvestment', BACKLOG],
      ];
      let lx = b.x + 6;
      for (const [label, color] of legend) {
        ctx.fillStyle = color;
        ctx.fillRect(lx, b.y + 4, 9, 9);
        drawScreenText(ctx, label, lx + 13, b.y + 3, { color: ECON.text, font: TINY });
        lx += 30 + label.length * 5.4;
      }
      drawScreenText(ctx, 'spending changes in period 3', b.x + 2.5 * bw, b.y + b.h + 3, { color: GOV, font: TINY });
    },
    [c, v, shock]
  );

  const restart = () => {
    shownRef.current = 0;
    setPlaying(true);
  };
  const n = Math.max(1, Math.floor(shownRef.current));
  const now = path[Math.min(PERIODS, n) - 1];

  return (
    <DemoFrame>
      <div ref={wrapRef}>
        <canvas
          ref={canvasRef}
          className="block h-[320px] w-full sm:h-[360px]"
          role="img"
          aria-label={`Income over ${PERIODS} periods split into government spending, consumption and investment, with propensity to consume ${c.toFixed(2)} and accelerator ${v.toFixed(1)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={n} label="period" />
          <DemoStat value={now.Y.toFixed(2)} label="income" />
          <DemoStat value={now.C.toFixed(2)} label="consumption" tone="cyan" />
          <DemoStat value={now.I.toFixed(2)} label="investment" tone={now.I < 0 ? 'rose' : 'emerald'} />
        </div>
        <DemoCallout>
          {now.I < -0.005
            ? 'Consumption has stopped rising, so firms no longer need extra capacity and investment has gone negative. Lower income will pull consumption down further before the slide slows.'
            : now.I > 0.005
              ? 'Consumption is growing, so firms are adding capacity. That investment is extra income, which lifts consumption again: the accelerator feeding the multiplier.'
              : 'Consumption is steady, so investment is zero: firms replace worn-out capacity but add none.'}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="Propensity to consume, c"
            value={c}
            min={0.3}
            max={0.9}
            step={0.01}
            displayValue={c.toFixed(2)}
            onValueChange={(x) => {
              setC(x);
              restart();
            }}
          />
          <LabeledSlider
            label="Accelerator, v"
            value={v}
            min={0}
            max={3}
            step={0.05}
            displayValue={v.toFixed(2)}
            onValueChange={(x) => {
              setV(x);
              restart();
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Kind of spending change"
            options={SHOCKS}
            value={shock}
            onValueChange={(s) => {
              setShock(s);
              restart();
            }}
          />
        </div>
        <Playback
          playing={playing}
          onPlayingChange={(p) => {
            if (p && shownRef.current >= PERIODS) shownRef.current = 0;
            setPlaying(p);
          }}
          onStep={() => {
            shownRef.current = Math.min(PERIODS, Math.floor(shownRef.current) + 1);
            setVersion((x) => x + 1);
            redraw();
          }}
          stepLabel="One period"
          onReset={restart}
          resetLabel="Replay"
        />
        <DemoNote>
          Illustrative units: government spending is 1 until period 3. In Samuelson’s model investment is induced only;
          negative investment means capital is not being replaced as it wears out.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
