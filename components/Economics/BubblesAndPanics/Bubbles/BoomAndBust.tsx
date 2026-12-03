'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { TINY, panel, scaler, useOnScreen, useThrottle, yTicks, type Box } from '@/components/Economics/EmergentEconomies/shared/sim';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import { DEFAULT_MARKET, createMarket, stepMarket, type Market } from '@/lib/economics/bubbles-and-panics/bubbles';
import { CHARTIST, FUNDAMENTALIST } from '../shared/colors';

/**
 * A live market. The pale gold line is the share price, scrolling left; the
 * dashed line is its fundamental value, fixed at 100. When the price climbs
 * above value the gap glows rose, and when it sinks below, teal. The band
 * underneath is the population: chartists (rose) at the bottom, who buy
 * whatever has been rising, and fundamentalists (teal) above, who bet on a
 * return to value. Watch a run of gains pull traders into chasing the trend,
 * the price take off, and the mood flip into a crash.
 */

const HEIGHT = 420;
const WINDOW = 600;
type Speed = 'slow' | 'normal' | 'fast';
/** trading days per second */
const RATE: Record<Speed, number> = { slow: 20, normal: 60, fast: 240 };
const SPEEDS = [
  { value: 'slow' as const, label: 'Slow' },
  { value: 'normal' as const, label: 'Normal' },
  { value: 'fast' as const, label: 'Fast' },
];
const LO = 40;
const HI = 260;

/** Run a fresh market far enough that its first screen already has some history. */
function warm(seed: number, chi: number, beta: number) {
  const m = createMarket({ ...DEFAULT_MARKET, chi, beta }, seed);
  for (let i = 0; i < WINDOW; i++) stepMarket(m);
  return m;
}

export function BoomAndBust() {
  const [chi, setChi] = useState(DEFAULT_MARKET.chi);
  const [beta, setBeta] = useState(DEFAULT_MARKET.beta);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('normal');
  const seedRef = useRef(2);
  const marketRef = useRef<Market>(warm(2, DEFAULT_MARKET.chi, DEFAULT_MARKET.beta));
  const carryRef = useRef(0);
  const [, setVersion] = useState(0);
  const throttle = useThrottle(0.2);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);

  useAnimationFrame((dt) => {
    const m = marketRef.current;
    m.m = { ...m.m, chi, beta };
    carryRef.current += dt * RATE[speed];
    while (carryRef.current >= 1) {
      carryRef.current -= 1;
      stepMarket(m);
    }
    // keep memory bounded on long runs
    if (m.p.length > 20000) {
      m.p.splice(0, 10000);
      m.nf.splice(0, 10000);
    }
    throttle(dt, () => setVersion((v) => v + 1));
    redraw();
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const m = marketRef.current;
      const n = m.p.length;
      const start = Math.max(0, n - WINDOW);
      const prices = m.p.slice(start).map((v) => 100 * Math.exp(v));
      const mix = m.nf.slice(start);
      const top: Box = { x: 10, y: 10, w: width - 20, h: height - 130 };
      const b = panel(ctx, top, 'Price and fundamental value', { padLeft: 36, padBottom: 10 });
      yTicks(ctx, b, [50, 100, 200], LO, HI, (v) => String(v), true);
      const sy = scaler(b, LO, HI, true);
      const sx = (i: number) => b.x + (i / (WINDOW - 1)) * b.w;
      const fy = sy(100);
      ctx.save();
      ctx.beginPath();
      ctx.rect(b.x, b.y, b.w, b.h);
      ctx.clip();
      // the gap between price and value, coloured by sign
      for (let i = 1; i < prices.length; i++) {
        const y = sy(Math.max(LO, Math.min(HI, prices[i])));
        const above = prices[i] > 100;
        const strength = Math.min(1, Math.abs(Math.log(prices[i] / 100)) / 0.5);
        ctx.fillStyle = above ? `rgba(251, 113, 133, ${0.1 + 0.4 * strength})` : `rgba(45, 212, 191, ${0.08 + 0.3 * strength})`;
        ctx.fillRect(sx(i - 1), Math.min(y, fy), sx(i) - sx(i - 1) + 0.6, Math.abs(y - fy));
      }
      ctx.strokeStyle = ECON.price;
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(b.x, fy);
      ctx.lineTo(b.x + b.w, fy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.save();
      ctx.shadowColor = '#fde68a';
      ctx.shadowBlur = 6;
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      prices.forEach((v, i) => {
        const y = sy(Math.max(LO, Math.min(HI, v)));
        if (i) ctx.lineTo(sx(i), y);
        else ctx.moveTo(sx(i), y);
      });
      ctx.stroke();
      ctx.restore();
      ctx.restore();
      drawScreenText(ctx, 'value 100', b.x + 4, fy - 3, { color: ECON.price, baseline: 'bottom', font: TINY });
      // population band
      const band: Box = { x: 10, y: height - 112, w: width - 20, h: 102 };
      const bb = panel(ctx, band, 'Who is trading', { padLeft: 36, padBottom: 8 });
      ctx.fillStyle = FUNDAMENTALIST;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(bb.x, bb.y, bb.w, bb.h);
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = CHARTIST;
      ctx.beginPath();
      ctx.moveTo(bb.x, bb.y + bb.h);
      mix.forEach((nf, i) => ctx.lineTo(bb.x + (i / (WINDOW - 1)) * bb.w, bb.y + nf * bb.h));
      ctx.lineTo(bb.x + ((mix.length - 1) / (WINDOW - 1)) * bb.w, bb.y + bb.h);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      drawScreenText(ctx, 'fundamentalists', bb.x + bb.w - 4, bb.y + 3, { color: '#042f2e', align: 'right', font: TINY });
      drawScreenText(ctx, 'chartists', bb.x + bb.w - 4, bb.y + bb.h - 3, { color: '#4c0519', align: 'right', baseline: 'bottom', font: TINY });
      drawScreenText(ctx, `${WINDOW} trading days →`, b.x + b.w, b.y + b.h - 2, { color: ECON.muted, align: 'right', baseline: 'bottom', font: TINY });
    },
    []
  );

  const m = marketRef.current;
  const price = 100 * Math.exp(m.p[m.p.length - 1]);
  const chartists = 1 - m.nf[m.nf.length - 1];
  const recent = m.p.slice(-WINDOW);
  let peak = -Infinity;
  let drawdown = 0;
  for (const v of recent) {
    peak = Math.max(peak, v);
    drawdown = Math.max(drawdown, 1 - Math.exp(v - peak));
  }
  const fall20 = m.p.length > 21 ? 1 - Math.exp(m.p[m.p.length - 1] - Math.max(...m.p.slice(-21))) : 0;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Share price ${price.toFixed(0)} against a fundamental value of 100; chartists are ${Math.round(chartists * 100)}% of traders.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={price.toFixed(0)} label="price (value 100)" tone="amber" />
          <DemoStat value={`${price >= 100 ? '+' : '−'}${Math.abs(price - 100).toFixed(0)}%`} label="away from value" alarming={Math.abs(price - 100) > 40} />
          <DemoStat value={`${Math.round(chartists * 100)}%`} label="chartists" tone="rose" />
          <DemoStat value={`${Math.round(drawdown * 100)}%`} label="deepest fall on screen" tone="teal" />
        </div>
        <DemoCallout>
          {!playing && m.p.length <= WINDOW + 2 ? (
            <>Press Play. The fundamental value never changes; everything you see comes from traders reacting to each other.</>
          ) : fall20 > 0.2 ? (
            <>
              A crash: down {Math.round(fall20 * 100)}% in a month of trading. Once the trend turns, the chartists sell into
              the fall, and the further the price has strayed, the more traders switch to betting on a return to value.
            </>
          ) : price > 140 ? (
            <>
              A bubble. Chartists made money on the way up, more traders copied them, and their buying pushed the price
              further from value. Nothing about the asset changed.
            </>
          ) : price < 70 ? (
            <>A negative bubble: trend chasing works on the way down too, pushing the price far below value.</>
          ) : chartists > 0.6 ? (
            <>Chartists dominate, and the price swings harder: their orders are noisier and they amplify every move.</>
          ) : (
            <>
              Fundamentalists hold the price near value, but small runs of gains or losses make chasing the trend pay, and the
              mix keeps shifting. Turn the trend chasing down to 0, or up to the top.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="How hard chartists chase the trend" value={chi} min={0} max={160} step={5} tone="rose" onValueChange={setChi} />
          <LabeledSlider label="How readily traders switch strategy" value={beta} displayValue={beta.toFixed(2)} min={0} max={2} step={0.05} onValueChange={setBeta} />
        </div>
        <Playback
          playing={playing}
          onPlayingChange={setPlaying}
          onReset={() => {
            seedRef.current++;
            marketRef.current = warm(seedRef.current, chi, beta);
            carryRef.current = 0;
            setVersion((v) => v + 1);
            redraw();
          }}
          resetLabel="New market"
          speed={speed}
          speeds={SPEEDS}
          onSpeedChange={setSpeed}
        />
        <DemoNote>
          Fundamentalists buy below value and sell above it; chartists buy after a run of gains and sell after a run of losses.
          Traders drift toward whichever strategy has made more money lately, toward the majority, and toward fundamentals the
          further the price strays. The predisposition, herding and misalignment weights are Franke and Westerhoff’s 2012 estimates; the rest
          are illustrative.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
