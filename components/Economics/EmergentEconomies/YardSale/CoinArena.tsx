'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { createEconomy, trade, type Economy, type ExchangeRule } from '@/lib/economics/emergent-economies/yard-sale';
import { gini, lorenz, topShare } from '@/lib/economics/emergent-economies/stats';
import { Playback } from '../shared/Playback';
import { FONT, GOLD, TINY, lorenzChart, panel, pct, series, useOnScreen, useThrottle, yTicks, type Box } from '../shared/sim';

/**
 * A room of traders who all start with $100. Pairs meet at random and bet
 * a fifth of the poorer one's money on a fair coin; a coin flies from the
 * loser to the winner. Each trader is a gold disc whose area is their
 * wealth. Run it and the room drains into a few large discs, while the
 * Lorenz curve bows out and the Gini coefficient climbs.
 */

const N = 60;
const HEIGHT = 460;
type Speed = 'slow' | 'fast' | 'blur';
/** trades per second */
const RATE: Record<Speed, number> = { slow: 5, fast: 150, blur: 15000 };
const SPEEDS = [
  { value: 'slow' as const, label: 'Slow' },
  { value: 'fast' as const, label: 'Fast' },
  { value: 'blur' as const, label: 'Very fast' },
];

interface Coin {
  from: number;
  to: number;
  age: number;
  life: number;
  size: number;
}

/** Sunflower layout: N points evenly spread over the unit disc. */
const SPOTS = Array.from({ length: N }, (_, i) => {
  const r = Math.sqrt((i + 0.5) / N);
  const a = i * 2.399963229728653;
  return [r * Math.cos(a), r * Math.sin(a)] as const;
});

export function CoinArena() {
  const [rule, setRule] = useState<ExchangeRule>('yard-sale');
  const [fraction, setFraction] = useState(0.2);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('slow');
  const econRef = useRef<Economy>(createEconomy(N, 7));
  const coinsRef = useRef<Coin[]>([]);
  const flashRef = useRef(new Float32Array(N));
  const giniRef = useRef<number[]>([0]);
  const debtRef = useRef(0);
  const seedRef = useRef(7);
  const [, setVersion] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const throttle = useThrottle();

  function runTrades(count: number, animate: number) {
    const e = econRef.current;
    for (let k = 0; k < count; k++) {
      const t = trade(e, { rule, fraction, tax: 0, advantage: 0 });
      // only animate a few coins per frame; the rest trade invisibly
      if (k >= count - animate && t.amount > 0.01) {
        const life = speed === 'slow' ? 0.7 : 0.4;
        coinsRef.current.push({ from: t.from, to: t.to, age: 0, life, size: t.amount });
        flashRef.current[t.to] = 1;
      }
      if (e.trades % N === 0) giniRef.current.push(gini(e.wealth));
    }
    if (giniRef.current.length > 600) giniRef.current = giniRef.current.filter((_, i) => i % 2 === 0);
  }

  function reset() {
    seedRef.current++;
    econRef.current = createEconomy(N, seedRef.current);
    coinsRef.current = [];
    flashRef.current.fill(0);
    giniRef.current = [0];
    debtRef.current = 0;
    setVersion((v) => v + 1);
    redraw();
  }

  useAnimationFrame((dt) => {
    debtRef.current += dt * RATE[speed];
    const count = Math.floor(debtRef.current);
    debtRef.current -= count;
    runTrades(count, speed === 'blur' ? 1 : count);
    for (const c of coinsRef.current) c.age += dt;
    coinsRef.current = coinsRef.current.filter((c) => c.age < c.life);
    const f = flashRef.current;
    for (let i = 0; i < N; i++) f[i] = Math.max(0, f[i] - dt * 2.5);
    redraw();
    throttle(dt, () => setVersion((v) => v + 1));
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const wide = width >= 620;
      const side = wide ? Math.min(height - 20, width * 0.55) : Math.min(width - 20, height - 180);
      const arena: Box = { x: wide ? 10 : (width - side) / 2, y: 10, w: side, h: side };
      const w = econRef.current.wealth;
      const cx = arena.x + side / 2;
      const cy = arena.y + side / 2;
      const R = side * 0.42;
      // a disc of area proportional to wealth; $100 fills a tenth of the spacing
      const unit = (R * 0.16) / Math.sqrt(100);
      const pos = (i: number): [number, number] => [cx + SPOTS[i][0] * R, cy + SPOTS[i][1] * R];
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, side * 0.55);
      glow.addColorStop(0, 'rgba(251, 191, 36, 0.06)');
      glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(arena.x, arena.y, side, side);
      let richest = 0;
      for (let i = 1; i < N; i++) if (w[i] > w[richest]) richest = i;
      for (let i = 0; i < N; i++) {
        const [x, y] = pos(i);
        const r = Math.max(1.2, Math.min(side * 0.2, unit * Math.sqrt(w[i])));
        const share = w[i] / 100;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(251, 191, 36, ${Math.min(0.95, 0.25 + 0.5 * Math.sqrt(share)).toFixed(3)})`;
        ctx.fill();
        if (flashRef.current[i] > 0) {
          ctx.strokeStyle = `rgba(255, 255, 255, ${(flashRef.current[i] * 0.8).toFixed(3)})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        if (w[i] < 10) {
          // the nearly broke: a faint outline marks where they stand
          ctx.beginPath();
          ctx.arc(x, y, unit * Math.sqrt(100) * 0.35, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      if (econRef.current.trades > 0) {
        const [x, y] = pos(richest);
        const r = Math.max(4, unit * Math.sqrt(w[richest]));
        ctx.save();
        ctx.shadowColor = GOLD;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(x, y, r + 3, 0, Math.PI * 2);
        ctx.strokeStyle = GOLD;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
        drawScreenText(ctx, `${pct(w[richest] / (100 * N))} of all money`, x, y + r + 6, { color: GOLD, align: 'center', font: TINY });
      }
      for (const c of coinsRef.current) {
        const t = c.age / c.life;
        const [x0, y0] = pos(c.from);
        const [x1, y1] = pos(c.to);
        const ease = t * t * (3 - 2 * t);
        const lift = Math.hypot(x1 - x0, y1 - y0) * 0.3;
        const x = x0 + (x1 - x0) * ease;
        const y = y0 + (y1 - y0) * ease - Math.sin(Math.PI * ease) * lift;
        const r = Math.max(2, Math.min(7, 1.2 + Math.sqrt(c.size) * 0.7));
        ctx.save();
        ctx.shadowColor = GOLD;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = '#fde68a';
        ctx.fill();
        ctx.restore();
      }
      drawScreenText(ctx, `${econRef.current.trades.toLocaleString('en-US')} trades`, arena.x + 4, arena.y + side - 14, { color: ECON.muted, font: FONT });
      // linked charts
      const right: Box = wide ? { x: side + 24, y: 10, w: width - side - 34, h: height - 20 } : { x: 10, y: side + 20, w: width - 20, h: height - side - 30 };
      const lBox: Box = wide ? { ...right, h: right.h * 0.55 - 5 } : { ...right, w: right.w / 2 - 5 };
      const gBox: Box = wide ? { ...right, y: right.y + right.h * 0.55 + 5, h: right.h * 0.45 - 5 } : { ...right, x: right.x + right.w / 2 + 5, w: right.w / 2 - 5 };
      lorenzChart(ctx, lBox, lorenz(w, N, 60));
      const b = panel(ctx, gBox, `Gini coefficient: ${gini(w).toFixed(2)}`);
      yTicks(ctx, b, [0, 0.5, 1], 0, 1, (v) => v.toFixed(1));
      series(ctx, b, giniRef.current, 0, 1, { color: GOLD, width: 2, slots: Math.max(80, giniRef.current.length), fill: 'rgba(251, 191, 36, 0.10)' });
    },
    []
  );

  const w = econRef.current.wealth;
  const g = gini(w);
  let broke = 0;
  for (const v of w) if (v < 10) broke++;
  const tradesPer = econRef.current.trades / N;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`${N} traders after ${econRef.current.trades} trades. Gini coefficient ${g.toFixed(2)}; the richest holds ${pct(topShare(w, 1 / N))} of all money; ${broke} have less than a tenth of what they started with.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={g.toFixed(2)} label="Gini coefficient (0 = equal, 1 = one has all)" tone="amber" />
          <DemoStat value={pct(topShare(w, 1 / N))} label="held by the richest trader" tone="amber" />
          <DemoStat value={broke} label="traders with under $10" alarming={broke > N / 3} />
        </div>
        <DemoCallout>
          {econRef.current.trades === 0 ? (
            <>Everyone starts with $100, a Gini of zero. Every bet is a fair coin flip. Press Play.</>
          ) : rule === 'reshuffle' ? (
            <>
              Under random reshuffling the pair pools its money and splits it at a random point. Inequality rises quickly to a
              Gini of about 0.5 and then stays there: an exponential distribution, like energy among molecules of a gas.
            </>
          ) : g > 0.8 ? (
            <>
              After about {Math.round(tradesPer)} trades each, a few traders hold most of the money and {broke} of {N} are nearly
              broke. Nobody cheated and no bet was unfair. Let it run: the concentration only deepens.
            </>
          ) : (
            <>
              Each bet risks {pct(fraction)} of the poorer trader’s money. A poor trader who loses falls further behind, and can
              only ever win back small stakes. Watch the Lorenz curve bow away from the diagonal.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-1 text-xs text-muted-foreground">When two traders meet</div>
            <OptionGroup
              aria-label="Trading rule"
              options={[
                { value: 'yard-sale' as const, label: 'bet on a coin (yard sale)' },
                { value: 'reshuffle' as const, label: 'pool and split at random' },
              ]}
              value={rule}
              onValueChange={setRule}
            />
          </div>
          <LabeledSlider
            label="Stake: share of the poorer trader’s money"
            value={Math.round(fraction * 100)}
            displayValue={pct(fraction)}
            min={5}
            max={50}
            step={5}
            disabled={rule === 'reshuffle'}
            onValueChange={(v) => setFraction(v / 100)}
          />
        </div>
        <Playback
          playing={playing}
          onPlayingChange={setPlaying}
          onStep={() => {
            runTrades(N, 3);
            setVersion((v) => v + 1);
            redraw();
          }}
          stepLabel={`${N} trades`}
          onReset={() => {
            setPlaying(false);
            reset();
          }}
          speed={speed}
          speeds={SPEEDS}
          onSpeedChange={setSpeed}
        />
        <DemoNote>
          Disc area is proportional to wealth; a red ring marks a trader with less than $10. Total money is fixed at $
          {(100 * N).toLocaleString('en-US')}. The Lorenz curve plots the share of money held by the poorest x% of traders; the
          Gini coefficient is twice the shaded area between the curve and the diagonal.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
