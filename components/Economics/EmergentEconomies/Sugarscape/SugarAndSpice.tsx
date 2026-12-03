'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { createSugarscape, meanPrice, sugarscapeStep, type Sugarscape } from '@/lib/economics/emergent-economies/sugarscape';
import { makeRng } from '@/lib/economics/emergent-economies/stats';
import { Playback } from '../shared/Playback';
import { FONT, GROUP, SERIES, SPICE, SUGAR, TINY, panel, refLine, scaler, series, useOnScreen, useThrottle, yTicks, type Box } from '../shared/sim';
import { agentPos, drawAgents, makeLandscapePainter, useStepLoop } from './landscape';

/**
 * Two goods. Spice mountains rise on the other diagonal, every agent needs
 * both sugar and spice, and neighbours can swap one for the other. Two
 * copies of the same world run side by side, identical except that agents
 * in one can trade. Trades flash as cyan links; their prices are plotted
 * as a cloud that tightens around a going rate nobody set, and the trading
 * world carries more people.
 */

const HEIGHT = 460;
const PRICE_LO = 0.2;
const PRICE_HI = 5;
type View = 'trade' | 'autarky';
type Speed = 'normal' | 'fast';
const RATE: Record<Speed, number> = { normal: 8, fast: 30 };
const SPEEDS = [
  { value: 'normal' as const, label: 'Normal' },
  { value: 'fast' as const, label: 'Fast' },
];

interface History {
  withTrade: number[];
  without: number[];
  /** a sample of individual trade prices per step: [step, price] */
  prices: [number, number][];
  meanPrices: number[];
}

const worlds = (seed: number) => ({
  trade: createSugarscape({ seed, spice: true, trade: true }),
  autarky: createSugarscape({ seed, spice: true, trade: false }),
});
const emptyHistory = (n: number): History => ({ withTrade: [n], without: [n], prices: [], meanPrices: [NaN] });

export function SugarAndSpice() {
  const [view, setView] = useState<View>('trade');
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('normal');
  const [initial] = useState(() => worlds(2));
  const simsRef = useRef<{ trade: Sugarscape; autarky: Sugarscape }>(initial);
  const historyRef = useRef<History>(emptyHistory(initial.trade.agents.length));
  const flashRef = useRef(0);
  const seedRef = useRef(2);
  const tRef = useRef(1);
  const rngRef = useRef(makeRng(5));
  const [painter] = useState(makeLandscapePainter);
  const [, setVersion] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const throttle = useThrottle();

  function step() {
    const { trade, autarky } = simsRef.current;
    sugarscapeStep(trade);
    sugarscapeStep(autarky);
    const h = historyRef.current;
    h.withTrade.push(trade.agents.length);
    h.without.push(autarky.agents.length);
    h.meanPrices.push(meanPrice(trade.trades));
    // keep the cloud light: at most a dozen prices per step, and the most recent 400 steps
    const rng = rngRef.current;
    for (let k = 0; k < Math.min(12, trade.trades.length); k++) h.prices.push([trade.step, trade.trades[rng.int(trade.trades.length)].price]);
    const oldest = trade.step - 400;
    if (h.prices.length && h.prices[0][0] < oldest) h.prices = h.prices.filter(([s]) => s >= oldest);
    flashRef.current = 1;
  }

  function reset() {
    seedRef.current++;
    simsRef.current = worlds(seedRef.current);
    historyRef.current = emptyHistory(simsRef.current.trade.agents.length);
    tRef.current = 1;
    setVersion((v) => v + 1);
    redraw();
  }

  useStepLoop(playing && visible, RATE[speed], step, (t, dt) => {
    tRef.current = t;
    flashRef.current = Math.max(0, flashRef.current - dt * 3);
    redraw();
    throttle(dt, () => setVersion((v) => v + 1));
  });

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const s = simsRef.current[view];
      const n = s.options.size;
      const wide = width >= 620;
      const side = wide ? Math.min(height - 20, width * 0.55) : Math.min(width - 20, height - 180);
      const gx = wide ? 10 : (width - side) / 2;
      painter(ctx, s, gx, 10, side);
      drawAgents(ctx, s, gx, 10, side, tRef.current, () => '#f8fafc');
      if (view === 'trade' && s.trades.length) {
        // link each trading pair from the last step
        const byId = new Map(s.agents.map((a) => [a.id, a]));
        ctx.save();
        ctx.strokeStyle = `rgba(34, 211, 238, ${(0.35 + 0.6 * flashRef.current).toFixed(3)})`;
        ctx.shadowColor = GROUP.a;
        ctx.shadowBlur = 6;
        ctx.lineWidth = 2;
        ctx.beginPath();
        const seen = new Set<string>();
        for (const t of s.trades) {
          const key = `${t.a}-${t.b}`;
          if (seen.has(key)) continue;
          seen.add(key);
          const a = byId.get(t.a);
          const b = byId.get(t.b);
          if (!a || !b || Math.abs(a.x - b.x) > 1 || Math.abs(a.y - b.y) > 1) continue;
          const [x0, y0] = agentPos(a, n, gx, 10, side, 1);
          const [x1, y1] = agentPos(b, n, gx, 10, side, 1);
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
        }
        ctx.stroke();
        ctx.restore();
      }
      drawScreenText(ctx, view === 'trade' ? 'with trade' : 'without trade', gx + 6, 16, { color: view === 'trade' ? GROUP.a : 'rgba(226, 232, 240, 0.8)', font: FONT });
      drawScreenText(ctx, 'sugar', gx + side - 70, 16, { color: SUGAR, font: FONT, align: 'right' });
      drawScreenText(ctx, 'spice', gx + side - 8, 16, { color: SPICE, font: FONT, align: 'right' });
      const right: Box = wide ? { x: side + 24, y: 10, w: width - side - 34, h: height - 20 } : { x: 10, y: side + 20, w: width - 20, h: height - side - 30 };
      const pBox: Box = wide ? { ...right, h: right.h / 2 - 5 } : { ...right, w: right.w / 2 - 5 };
      const cBox: Box = wide ? { ...right, y: right.y + right.h / 2 + 5, h: right.h / 2 - 5 } : { ...right, x: right.x + right.w / 2 + 5, w: right.w / 2 - 5 };
      const h = historyRef.current;
      const slots = Math.max(200, h.withTrade.length);
      const top = Math.ceil(h.withTrade[0] / 100) * 100;
      const pb = panel(ctx, pBox, 'Population');
      yTicks(ctx, pb, [0, top / 2, top], 0, top, (v) => String(v));
      series(ctx, pb, h.without, 0, top, { color: SERIES, width: 1.5, slots, dash: [5, 4] });
      series(ctx, pb, h.withTrade, 0, top, { color: GROUP.a, width: 2.25, slots });
      drawScreenText(ctx, 'with trade', pb.x + pb.w, pb.y + 2, { color: GROUP.a, align: 'right', font: TINY });
      drawScreenText(ctx, 'without (dashed)', pb.x + pb.w, pb.y + 14, { color: SERIES, align: 'right', font: TINY });
      const cb = panel(ctx, cBox, 'Prices: spice paid per sugar (log scale)');
      yTicks(ctx, cb, [0.25, 0.5, 1, 2, 4], PRICE_LO, PRICE_HI, (v) => String(v), true);
      refLine(ctx, cb, 1, PRICE_LO, PRICE_HI, 'rgba(148, 163, 184, 0.5)', undefined, true);
      const Y = scaler(cb, PRICE_LO, PRICE_HI, true);
      const now = simsRef.current.trade.step;
      const first = Math.max(0, now - 400);
      const X = (st: number) => cb.x + ((st - first) / Math.max(1, Math.max(200, now) - first)) * cb.w;
      ctx.fillStyle = 'rgba(34, 211, 238, 0.35)';
      for (const [st, p] of h.prices) {
        const y = Y(p);
        if (y < cb.y || y > cb.y + cb.h) continue;
        ctx.fillRect(X(st) - 1, y - 1, 2, 2);
      }
      const recent = h.meanPrices.slice(first);
      series(ctx, { ...cb, x: X(first), w: X(first + Math.max(1, recent.length - 1)) - X(first) }, recent, PRICE_LO, PRICE_HI, { color: '#ecfeff', width: 1.5, log: true });
    },
    [view]
  );

  const { trade, autarky } = simsRef.current;
  const price = meanPrice(trade.trades);

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Sugar and spice at step ${trade.step}: ${trade.agents.length} agents in the trading world and ${autarky.agents.length} without trade. ${trade.trades.length} trades last step.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={trade.agents.length} label="alive, with trade" tone="cyan" />
          <DemoStat value={autarky.agents.length} label="alive, without trade" />
          <DemoStat value={trade.trades.length} label="trades last step" tone="cyan" />
          <DemoStat value={Number.isFinite(price) ? price.toFixed(2) : '–'} label="average price (spice per sugar)" />
        </div>
        <DemoCallout>
          {trade.step === 0 ? (
            <>
              Sugar piles up in two corners, spice in the other two, and every agent burns some of each. An agent on a sugar
              peak can starve for want of spice. Press Play and watch both worlds.
            </>
          ) : trade.step < 50 ? (
            <>
              Neighbours with opposite needs swap: the agent short of sugar pays in spice. Each pair bargains to a price between
              their two valuations, so early prices are all over the place.
            </>
          ) : (
            <>
              The trading world carries {trade.agents.length} agents against {autarky.agents.length} without trade: swapping
              lets each agent live where one good is plentiful instead of shuttling between mountains. Prices cluster around
              a going rate that no one announced, though they keep scattering, because agents meet only their neighbours.
            </>
          )}
        </DemoCallout>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Show the world</span>
          <OptionGroup
            aria-label="Which world to show"
            options={[
              { value: 'trade' as const, label: 'with trade', tone: 'cyan' },
              { value: 'autarky' as const, label: 'without trade' },
            ]}
            value={view}
            onValueChange={setView}
          />
        </div>
        <Playback
          playing={playing}
          onPlayingChange={setPlaying}
          onStep={() => {
            step();
            tRef.current = 1;
            setVersion((v) => v + 1);
            redraw();
          }}
          onReset={() => {
            setPlaying(false);
            reset();
          }}
          speed={speed}
          speeds={SPEEDS}
          onSpeedChange={setSpeed}
        />
        <DemoNote>
          Both worlds start identical: 400 agents, sugar and spice metabolisms of 1 to 4 each. Agents move to the visible cell
          that best improves their welfare, which weighs the two goods by how fast they burn them. Neighbours trade one unit at a
          time at the geometric mean of their marginal rates of substitution, as long as both gain (Epstein and Axtell’s rule T).
          Dots in the price chart are individual trades; the line is each step’s average.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
