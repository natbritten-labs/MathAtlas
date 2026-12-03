'use client';

import { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { TINY, panel, useOnScreen, yTicks } from '@/components/Economics/EmergentEconomies/shared/sim';
import { Playback } from '@/components/Economics/EmergentEconomies/shared/Playback';
import { LAB_PERIODS, labMarket, labValue } from '@/lib/economics/bubbles-and-panics/bubbles';
import { CHARTIST } from '../shared/colors';

/**
 * A bubble in a laboratory. The gold staircase is the share's fundamental
 * value, falling by the expected dividend every period until it is
 * worthless after period 15; everyone in the market knows it. The rose line
 * is the trading price, drawn period by period: in a first market it starts
 * below value, climbs far above it, and crashes near the end. Switch to
 * traders who have played once or twice before and the bubble shrinks.
 */

const HEIGHT = 340;
const Y_MAX = 5;
type Experience = 0 | 1 | 2;
const EXPERIENCES = [
  { value: 0 as const, label: 'First market' },
  { value: 1 as const, label: 'Second market' },
  { value: 2 as const, label: 'Third market' },
];
const GHOST = ['rgba(251, 113, 133, 0.35)', 'rgba(192, 132, 252, 0.4)', 'rgba(56, 189, 248, 0.45)'];

export function LabMarket() {
  const [experience, setExperience] = useState<Experience>(0);
  const [session, setSession] = useState(1);
  const [compare, setCompare] = useState(false);
  const [playing, setPlaying] = useState(false);
  /** periods drawn so far, fractional while the line grows */
  const progressRef = useRef(LAB_PERIODS);
  const [, setVersion] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);

  const prices = useMemo(() => labMarket(experience, session), [experience, session]);
  const all = useMemo(() => ([0, 1, 2] as const).map((e) => labMarket(e, session)), [session]);

  useAnimationFrame((dt) => {
    progressRef.current = Math.min(LAB_PERIODS, progressRef.current + dt * 1.6);
    if (progressRef.current >= LAB_PERIODS) setPlaying(false);
    if (Math.floor(progressRef.current) !== Math.floor(progressRef.current - dt * 1.6)) setVersion((v) => v + 1);
    redraw();
  }, playing && visible);

  function start() {
    progressRef.current = 0;
    setPlaying(true);
  }

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const b = panel(ctx, { x: 10, y: 10, w: width - 20, h: height - 20 }, 'Price per share, period by period', { padLeft: 40, padBottom: 26 });
      yTicks(ctx, b, [0, 1, 2, 3, 4, 5], 0, Y_MAX, (v) => `$${v}`);
      const colW = b.w / LAB_PERIODS;
      const X = (t: number) => b.x + (t - 0.5) * colW;
      const Y = (v: number) => b.y + b.h - (v / Y_MAX) * b.h;
      for (let t = 1; t <= LAB_PERIODS; t++) drawScreenText(ctx, String(t), X(t), b.y + b.h + 4, { color: ECON.muted, align: 'center', font: TINY });
      drawScreenText(ctx, 'period →', b.x + b.w, b.y + b.h + 14, { color: ECON.muted, align: 'right', font: TINY });
      // fundamental value staircase
      ctx.fillStyle = 'rgba(253, 230, 138, 0.10)';
      ctx.strokeStyle = ECON.price;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let t = 1; t <= LAB_PERIODS; t++) {
        const v = labValue(t);
        ctx.fillRect(b.x + (t - 1) * colW + 1, Y(v), colW - 2, b.y + b.h - Y(v));
        if (t === 1) ctx.moveTo(b.x, Y(v));
        else ctx.lineTo(b.x + (t - 1) * colW, Y(v));
        ctx.lineTo(b.x + t * colW, Y(v));
      }
      ctx.stroke();
      drawScreenText(ctx, 'fundamental value', b.x + 2 * colW, Y(labValue(2)) - 4, { color: ECON.price, baseline: 'bottom', font: TINY });
      if (compare) {
        all.forEach((series, e) => {
          if (e === experience) return;
          ctx.strokeStyle = GHOST[e];
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          series.forEach((v, i) => (i ? ctx.lineTo(X(i + 1), Y(v)) : ctx.moveTo(X(i + 1), Y(v))));
          ctx.stroke();
          ctx.setLineDash([]);
          drawScreenText(ctx, EXPERIENCES[e].label.toLowerCase(), X(4), Y(series[3]) - 6, { color: GHOST[e], baseline: 'bottom', font: TINY });
        });
      }
      // the price line, growing
      const upto = progressRef.current;
      ctx.save();
      ctx.shadowColor = CHARTIST;
      ctx.shadowBlur = 10;
      ctx.strokeStyle = CHARTIST;
      ctx.lineWidth = 2.75;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i < LAB_PERIODS && i <= upto - 1; i++) {
        const x = X(i + 1);
        const y = Y(prices[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const whole = Math.floor(upto);
      if (whole >= 1 && whole < LAB_PERIODS) {
        const t = upto - whole;
        ctx.lineTo(X(whole) + (X(whole + 1) - X(whole)) * t, Y(prices[whole - 1] + (prices[whole] - prices[whole - 1]) * t));
      }
      ctx.stroke();
      ctx.restore();
      for (let i = 0; i < LAB_PERIODS && i <= upto - 1; i++) {
        const above = prices[i] > labValue(i + 1);
        ctx.fillStyle = above ? CHARTIST : '#f8fafc';
        ctx.beginPath();
        ctx.arc(X(i + 1), Y(prices[i]), 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    [prices, all, compare, experience]
  );

  const shown = Math.max(1, Math.min(LAB_PERIODS, Math.floor(progressRef.current)));
  const premiums = prices.map((p, i) => p / labValue(i + 1));
  let peak = 0;
  for (let i = 1; i < LAB_PERIODS; i++) if (premiums[i] > premiums[peak]) peak = i;
  const done = progressRef.current >= LAB_PERIODS;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Laboratory market, ${EXPERIENCES[experience].label.toLowerCase()}: prices ${prices
            .slice(0, shown)
            .map((p) => `$${p.toFixed(2)}`)
            .join(', ')} against a fundamental value falling from $3.60 to $0.24.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`$${prices[shown - 1].toFixed(2)}`} label={`price in period ${shown}`} tone="rose" />
          <DemoStat value={`$${labValue(shown).toFixed(2)}`} label="fundamental value" tone="amber" />
          <DemoStat value={done ? `${Math.round((premiums[peak] - 1) * 100)}%` : '–'} label={done ? `peak premium, period ${peak + 1}` : 'peak premium'} alarming={done && premiums[peak] > 1.3} />
        </div>
        <DemoCallout>
          {!done ? (
            <>
              Everyone knows the share pays an average of 24 cents a period and then nothing, so it is worth $3.60 at the start
              and less every period. Watch what they pay for it.
            </>
          ) : experience === 0 ? (
            <>
              Cautious at first, then a boom: by period {peak + 1} shares trade at {Math.round((premiums[peak] - 1) * 100)}% over
              a value everyone can calculate, because buyers expect to sell to someone else for more. Then the end approaches,
              no one is left to sell to, and it crashes. Now try a market of traders who have been through this before.
            </>
          ) : experience === 1 ? (
            <>Traders who have seen one bubble still produce one, but a smaller one. Try the third market.</>
          ) : (
            <>Twice-experienced traders trade close to value throughout, as in many of the experiments. Turn on Compare to see all three.</>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={EXPERIENCES}
            value={experience}
            onValueChange={(v) => {
              setExperience(v);
              start();
            }}
            aria-label="Experience of the traders"
          />
          <ToggleButton pressed={compare} onPressedChange={setCompare} className="sm:ml-auto">
            Compare all three
          </ToggleButton>
        </div>
        <Playback
          playing={playing}
          onPlayingChange={(on) => (on && progressRef.current >= LAB_PERIODS ? start() : setPlaying(on))}
          onReset={() => {
            setSession((s) => s + 1);
            start();
          }}
          resetLabel="Another session"
        />
        <DemoNote>
          A stylised simulation of the Smith, Suchanek and Williams design: the value staircase is exact, the prices come from
          a simple mix of value traders and speculators whose share falls with experience. The pattern, not the numbers, follows
          the experiments.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
