'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { createEconomy, runTrades, type Economy, type ExchangeRules } from '@/lib/economics/emergent-economies/yard-sale';
import { gini, logHistogram, topShare } from '@/lib/economics/emergent-economies/stats';
import { Playback } from '../shared/Playback';
import { FONT, GOLD, GOOD, TINY, logHistogramChart, panel, pct, series, useOnScreen, useThrottle, yTicks, type Box } from '../shared/sim';

/**
 * A thousand yard-sale traders on fast-forward. The wealth histogram, on a
 * logarithmic axis from a cent to $100,000, spreads out and splits: a
 * crowd sliding toward zero and a few fortunes running away. Then turn on
 * redistribution, a small flat wealth tax paid back equally, and watch the
 * Gini coefficient level off. An edge for the richer trader pushes the
 * other way.
 */

const N = 1000;
const HEIGHT = 440;
const START = 100;
const LO = 0.01;
const HI = 100000;
const BINS = 42;
type Speed = 'normal' | 'fast';
/** trades per frame */
const PER_FRAME: Record<Speed, number> = { normal: 1500, fast: 8000 };
const SPEEDS = [
  { value: 'normal' as const, label: 'Normal' },
  { value: 'fast' as const, label: 'Fast' },
];

const dollars = (v: number) => (v >= 1000 ? `$${v / 1000}k` : `$${v}`);

export function OligarchyAndTax() {
  const [tax, setTax] = useState(0);
  const [fraction, setFraction] = useState(0.2);
  const [advantage, setAdvantage] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('normal');
  const econRef = useRef<Economy>(createEconomy(N, 3, START));
  const historyRef = useRef<{ gini: number[]; top: number[] }>({ gini: [0], top: [0.01] });
  const seedRef = useRef(3);
  const [, setVersion] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const throttle = useThrottle();
  const rules: ExchangeRules = { rule: 'yard-sale', fraction, tax, advantage };

  function advance(trades: number) {
    const e = econRef.current;
    // sample the series once per unit of time (one trade per person)
    let left = trades;
    while (left > 0) {
      const chunk = Math.min(left, N - (e.trades % N));
      runTrades(e, rules, chunk);
      left -= chunk;
      if (e.trades % N === 0) {
        const h = historyRef.current;
        h.gini.push(gini(e.wealth));
        h.top.push(topShare(e.wealth, 0.01));
        if (h.gini.length > 500) {
          h.gini = h.gini.filter((_, i) => i % 2 === 0);
          h.top = h.top.filter((_, i) => i % 2 === 0);
        }
      }
    }
  }

  function reset() {
    seedRef.current++;
    econRef.current = createEconomy(N, seedRef.current, START);
    historyRef.current = { gini: [0], top: [0.01] };
    setVersion((v) => v + 1);
    redraw();
  }

  useAnimationFrame((dt) => {
    advance(PER_FRAME[speed]);
    redraw();
    throttle(dt, () => setVersion((v) => v + 1));
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const w = econRef.current.wealth;
      const hBox: Box = { x: 10, y: 10, w: width - 20, h: height * 0.55 - 15 };
      const counts = logHistogram(w, LO, HI, BINS);
      logHistogramChart(ctx, hBox, counts, LO, HI, { title: 'How many traders hold how much (log scale)', label: dollars, maxCount: N * 0.35 });
      // mark the starting wealth
      const sx = hBox.x + 12 + ((Math.log10(START) - Math.log10(LO)) / (Math.log10(HI) - Math.log10(LO))) * (hBox.w - 22);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(sx, hBox.y + 26);
      ctx.lineTo(sx, hBox.y + hBox.h - 20);
      ctx.stroke();
      ctx.setLineDash([]);
      drawScreenText(ctx, 'everyone started here', sx + 4, hBox.y + 28, { color: ECON.muted, font: TINY });
      const sBox: Box = { x: 10, y: height * 0.55 + 5, w: width - 20, h: height * 0.45 - 15 };
      const b = panel(ctx, sBox, 'Inequality over time');
      yTicks(ctx, b, [0, 0.25, 0.5, 0.75, 1], 0, 1, (v) => v.toFixed(2));
      const h = historyRef.current;
      const slots = Math.max(100, h.gini.length);
      series(ctx, b, h.top, 0, 1, { color: GOOD, width: 1.5, slots });
      series(ctx, b, h.gini, 0, 1, { color: GOLD, width: 2.25, slots, fill: 'rgba(251, 191, 36, 0.08)' });
      drawScreenText(ctx, 'Gini coefficient', b.x + b.w, b.y - 18, { color: GOLD, align: 'right', font: FONT });
      drawScreenText(ctx, 'share held by the richest 1%', b.x + b.w - 110, b.y - 18, { color: GOOD, align: 'right', font: FONT });
    },
    []
  );

  const w = econRef.current.wealth;
  const g = gini(w);
  const top = topShare(w, 0.01);
  const bottomHalf = 1 - topShare(w, 0.5);
  const time = Math.floor(econRef.current.trades / N);
  const recent = historyRef.current.gini.slice(-20);
  const steady = recent.length >= 20 && Math.max(...recent) - Math.min(...recent) < 0.03;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Wealth histogram of ${N} traders after ${time} trades each. Gini ${g.toFixed(2)}; the richest 1% hold ${pct(top)}; the poorer half holds ${pct(bottomHalf, 1)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={g.toFixed(2)} label="Gini coefficient" tone="amber" />
          <DemoStat value={pct(top)} label="held by the richest 1%" tone="emerald" />
          <DemoStat value={pct(bottomHalf, 1)} label="held by the poorer half" />
          <DemoStat value={time.toLocaleString('en-US')} label="trades per trader" />
        </div>
        <DemoCallout>
          {time === 0 ? (
            <>A thousand traders, $100 each, all in one bar of the histogram. Press Play and the bar spreads into a long, lopsided smear.</>
          ) : tax === 0 && advantage === 0 ? (
            <>
              With no redistribution there is no resting point: the Gini coefficient keeps climbing toward 1, and the histogram
              stretches into a crowd sliding toward a cent and a handful of runaway fortunes. Now slide the tax up.
            </>
          ) : steady ? (
            <>
              A steady state. Each round the tax pulls everyone {pct(tax, 1)} of the way toward the average, which balances the
              spreading from the coin flips. The Gini coefficient holds near {g.toFixed(2)}, and the shape of the distribution
              stays put even though individual traders keep rising and falling.
            </>
          ) : (
            <>Wait for the Gini line to flatten out: inequality settles where the pull toward the middle balances the spreading.</>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <LabeledSlider
            label="Wealth tax, paid back equally (per round)"
            value={tax * 1000}
            displayValue={pct(tax, 1)}
            min={0}
            max={100}
            step={5}
            onValueChange={(v) => setTax(v / 1000)}
          />
          <LabeledSlider label="Stake: share of the poorer trader’s money" value={Math.round(fraction * 100)} displayValue={pct(fraction)} min={5} max={50} step={5} onValueChange={(v) => setFraction(v / 100)} />
          <LabeledSlider label="Edge for the richer trader" value={Math.round(advantage * 100)} displayValue={advantage.toFixed(2)} min={0} max={30} step={1} onValueChange={(v) => setAdvantage(v / 100)} />
        </div>
        <Playback
          playing={playing}
          onPlayingChange={setPlaying}
          onStep={() => {
            advance(N * 10);
            setVersion((v) => v + 1);
            redraw();
          }}
          stepLabel="10 rounds"
          onReset={() => {
            setPlaying(false);
            reset();
          }}
          speed={speed}
          speeds={SPEEDS}
          onSpeedChange={setSpeed}
        />
        <DemoNote>
          One round is one trade per trader on average. The tax follows Boghosian’s affine wealth model: after each round
          everyone moves the chosen share of the way toward the mean, a flat tax on wealth returned as an equal dividend. The
          edge gives the richer trader a win probability of ½ + ½ × edge × (difference in wealth ÷ average wealth), capped at 1.
          Bar heights use a square-root scale so the few rich stay visible.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
