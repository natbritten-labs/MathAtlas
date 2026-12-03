'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { createSugarscape, sugarscapeStep, wealths, type SugarAgent, type Sugarscape } from '@/lib/economics/emergent-economies/sugarscape';
import { gini, lorenz, topShare } from '@/lib/economics/emergent-economies/stats';
import { Playback } from '../shared/Playback';
import { FONT, GOLD, TINY, lorenzChart, panel, pct, series, useOnScreen, useThrottle, yTicks, type Box } from '../shared/sim';
import { drawAgents, makeLandscapePainter, useStepLoop } from './landscape';

/**
 * Sugarscape with lifespans. Agents now die of old age as well as hunger,
 * and each death is replaced by a newcomer with a random endowment and
 * random traits somewhere on the map. Everyone starts with similar stores,
 * yet the wealth histogram stretches into a long right tail: a few
 * long-lived, far-sighted, frugal agents on the peaks pile up sugar, while
 * most hold little. Agents are coloured by their rank in the distribution.
 */

const HEIGHT = 460;
const BINS = 20;
type Speed = 'normal' | 'fast';
const RATE: Record<Speed, number> = { normal: 10, fast: 40 };
const SPEEDS = [
  { value: 'normal' as const, label: 'Normal' },
  { value: 'fast' as const, label: 'Fast' },
];
/** rank colours: poorer half, next 30%, next 10%, top 10%, top 1% */
const RANK = ['#475569', '#94a3b8', '#fde68a', '#fbbf24', '#ffffff'];

export function SkewedWealth() {
  const [replacement, setReplacement] = useState(true);
  const [lifespan, setLifespan] = useState(100);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('normal');
  const [initial] = useState(() => createSugarscape({ seed: 4, replacement: true }));
  const simRef = useRef<Sugarscape>(initial);
  const giniRef = useRef<number[]>([gini(wealths(initial))]);
  const seedRef = useRef(4);
  const tRef = useRef(1);
  const [painter] = useState(makeLandscapePainter);
  const [, setVersion] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const throttle = useThrottle();

  function step() {
    sugarscapeStep(simRef.current);
    giniRef.current.push(gini(wealths(simRef.current)));
    if (giniRef.current.length > 600) giniRef.current = giniRef.current.filter((_, i) => i % 2 === 0);
  }

  function reset(nextReplacement = replacement, nextLifespan = lifespan) {
    seedRef.current++;
    simRef.current = createSugarscape({ seed: seedRef.current, replacement: nextReplacement, maxAge: [nextLifespan - 40, nextLifespan] });
    giniRef.current = [gini(wealths(simRef.current))];
    tRef.current = 1;
    setVersion((v) => v + 1);
    redraw();
  }

  useStepLoop(playing && visible, RATE[speed], step, (t, dt) => {
    tRef.current = t;
    redraw();
    throttle(dt, () => setVersion((v) => v + 1));
  });

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const s = simRef.current;
      const w = wealths(s);
      const sorted = Float64Array.from(w).sort();
      const q = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] ?? 0;
      const cuts = [q(0.5), q(0.8), q(0.9), q(0.99)];
      const rankColor = (a: SugarAgent) => {
        const v = a.sugar;
        let k = 0;
        while (k < 4 && v >= cuts[k]) k++;
        return RANK[k];
      };
      const wide = width >= 620;
      const side = wide ? Math.min(height - 20, width * 0.52) : Math.min(width - 20, height - 190);
      const gx = wide ? 10 : (width - side) / 2;
      painter(ctx, s, gx, 10, side);
      drawAgents(ctx, s, gx, 10, side, tRef.current, rankColor);
      drawScreenText(ctx, `step ${s.step}`, gx + 6, 16, { color: 'rgba(226, 232, 240, 0.8)', font: FONT });
      const right: Box = wide ? { x: side + 24, y: 10, w: width - side - 34, h: height - 20 } : { x: 10, y: side + 20, w: width - 20, h: height - side - 30 };
      const hBox: Box = wide ? { ...right, h: right.h * 0.5 - 5 } : { ...right, w: right.w * 0.4 - 5 };
      const lBox: Box = wide ? { x: right.x, y: right.y + right.h * 0.5 + 5, w: right.w * 0.5 - 5, h: right.h * 0.5 - 5 } : { x: right.x + right.w * 0.4 + 5, y: right.y, w: right.w * 0.3 - 5, h: right.h };
      const gBox: Box = wide ? { x: right.x + right.w * 0.5 + 5, y: lBox.y, w: right.w * 0.5 - 5, h: lBox.h } : { x: right.x + right.w * 0.7 + 5, y: right.y, w: right.w * 0.3 - 5, h: right.h };
      // linear histogram, so the long right tail shows as a tail
      const maxW = Math.max(30, q(0.995) * 1.05);
      const counts = new Int32Array(BINS);
      for (const v of w) counts[Math.min(BINS - 1, Math.floor((v / maxW) * BINS))]++;
      const hb = panel(ctx, hBox, 'How many agents hold how much sugar', { padLeft: 12, padBottom: 20 });
      const top = Math.max(1, ...counts);
      const bw = hb.w / BINS;
      for (let i = 0; i < BINS; i++) {
        const mid = ((i + 0.5) / BINS) * maxW;
        let k = 0;
        while (k < 4 && mid >= cuts[k]) k++;
        ctx.fillStyle = RANK[Math.max(1, k)];
        const bh = (counts[i] / top) * hb.h;
        ctx.fillRect(hb.x + i * bw + 0.5, hb.y + hb.h - bh, Math.max(1, bw - 1), bh);
      }
      drawScreenText(ctx, '0', hb.x, hb.y + hb.h + 4, { color: ECON.muted, font: TINY });
      drawScreenText(ctx, `${Math.round(maxW)} units →`, hb.x + hb.w, hb.y + hb.h + 4, { color: ECON.muted, align: 'right', font: TINY });
      lorenzChart(ctx, lBox, lorenz(w, w.length, 50));
      const gb = panel(ctx, gBox, `Gini ${gini(w).toFixed(2)}`, { padLeft: 28 });
      yTicks(ctx, gb, [0, 0.5, 1], 0, 1, (v) => v.toFixed(1));
      series(ctx, gb, giniRef.current, 0, 1, { color: GOLD, width: 2, slots: Math.max(150, giniRef.current.length) });
    },
    []
  );

  const s = simRef.current;
  const w = wealths(s);
  const g = gini(w);
  const start = giniRef.current[0];

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Sugarscape with lifespans at step ${s.step}: ${s.agents.length} agents, wealth Gini ${g.toFixed(2)}, richest tenth holding ${pct(topShare(w, 0.1))} of all sugar.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={g.toFixed(2)} label={`Gini coefficient (started ${start.toFixed(2)})`} tone="amber" />
          <DemoStat value={pct(topShare(w, 0.1))} label="sugar held by the richest tenth" tone="amber" />
          <DemoStat value={pct(1 - topShare(w, 0.5))} label="sugar held by the poorer half" />
          <DemoStat value={s.agents.length} label="agents alive" />
        </div>
        <DemoCallout>
          {s.step === 0 ? (
            <>Starting stores are spread evenly between 5 and 25 units: a Gini of about {start.toFixed(2)}. Press Play and watch the histogram grow a tail.</>
          ) : s.step < 60 ? (
            <>Agents that land on the peaks with good vision and small appetites harvest more than they burn, and the surplus piles up. Newcomers keep arriving with little.</>
          ) : (
            <>
              The histogram has a long right tail: the richest tenth hold {pct(topShare(w, 0.1))} of all sugar while the poorer
              half hold {pct(1 - topShare(w, 0.5))}. Differences in where agents are born, what they are born with, and how long
              they live are enough. {replacement ? 'Try longer lifespans: more time to accumulate, a longer tail.' : 'Without births and deaths the survivors are more alike; turn lifespans back on.'}
            </>
          )}
        </DemoCallout>
        <div className="grid items-end gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="Lifespan (steps)"
            value={lifespan}
            displayValue={`${lifespan - 40} to ${lifespan}`}
            min={60}
            max={300}
            step={20}
            disabled={!replacement}
            onValueChange={(v) => {
              setLifespan(v);
              reset(replacement, v);
            }}
          />
          <ToggleButton
            pressed={replacement}
            onPressedChange={(p) => {
              setReplacement(p);
              reset(p, lifespan);
            }}
          >
            {replacement ? 'Births and deaths by age: on' : 'Births and deaths by age: off'}
          </ToggleButton>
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
          Colours show rank: <span style={{ color: RANK[4] }}>top 1%</span>, <span style={{ color: RANK[3] }}>top 10%</span>,{' '}
          <span style={{ color: RANK[2] }}>next 10%</span>, <span style={{ color: RANK[1] }}>next 30%</span> and{' '}
          <span style={{ color: RANK[0] }}>poorer half</span>. With births and deaths on, every agent dies at a random age in the
          chosen range (or earlier, of hunger) and is replaced by a newcomer at a random empty cell, so the population stays at
          400. Wealth here is sugar stored, which, unlike money in the yard sale, is created by the land and burned by eating.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
