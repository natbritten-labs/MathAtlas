'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawScreenText, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { createSugarscape, summarize, sugarscapeStep, type Sugarscape } from '@/lib/economics/emergent-economies/sugarscape';
import { Playback } from '../shared/Playback';
import { FONT, SERIES, TINY, panel, series, useOnScreen, useThrottle, yTicks, type Box } from '../shared/sim';
import { METABOLISM_COLORS, VISION_COLORS, drawAgents, makeLandscapePainter, useStepLoop } from './landscape';

/**
 * Epstein and Axtell's first Sugarscape: two sugar mountains and a few
 * hundred foragers with random vision and metabolism. They swarm uphill,
 * strip the peaks, and spread along the ridges where sugar grows back. The
 * hungriest and shortest-sighted starve, so the population falls to what
 * the landscape can carry and the survivors are, on average, more frugal
 * and further-sighted: selection with no one selecting.
 */

const HEIGHT = 460;
type ColorBy = 'vision' | 'metabolism';
type Speed = 'slow' | 'normal' | 'fast';
const RATE: Record<Speed, number> = { slow: 3, normal: 10, fast: 40 };
const SPEEDS = [
  { value: 'slow' as const, label: 'Slow' },
  { value: 'normal' as const, label: 'Normal' },
  { value: 'fast' as const, label: 'Fast' },
];

export function SugarMountains() {
  const [colorBy, setColorBy] = useState<ColorBy>('vision');
  const [growback, setGrowback] = useState(1);
  const [agents, setAgents] = useState(400);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('normal');
  const [seed, setSeed] = useState(1);
  const [initial] = useState(() => createSugarscape({ seed: 1 }));
  const simRef = useRef<Sugarscape>(initial);
  const historyRef = useRef(initialHistory(initial));
  const tRef = useRef(1);
  const [painter] = useState(makeLandscapePainter);
  const [, setVersion] = useState(0);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const throttle = useThrottle();

  function step() {
    const s = simRef.current;
    s.options.growback = growback;
    sugarscapeStep(s);
    const m = summarize(s);
    const h = historyRef.current;
    h.population.push(m.population);
    h.vision.push(m.meanVision);
    h.metabolism.push(m.meanMetabolism);
  }

  function reset(nextAgents = agents) {
    const nextSeed = seed + 1;
    setSeed(nextSeed);
    simRef.current = createSugarscape({ seed: nextSeed, agents: nextAgents, growback });
    historyRef.current = initialHistory(simRef.current);
    tRef.current = 1;
    setVersion((v) => v + 1);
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
      const wide = width >= 620;
      const side = wide ? Math.min(height - 20, width * 0.58) : Math.min(width - 20, height - 170);
      const gx = wide ? 10 : (width - side) / 2;
      painter(ctx, s, gx, 10, side);
      drawAgents(ctx, s, gx, 10, side, tRef.current, (a) =>
        colorBy === 'vision' ? VISION_COLORS[a.vision - 1] : METABOLISM_COLORS[a.sugarMetabolism - 1]
      );
      drawScreenText(ctx, `step ${s.step}`, gx + 6, 16, { color: 'rgba(226, 232, 240, 0.8)', font: FONT });
      const right: Box = wide ? { x: side + 24, y: 10, w: width - side - 34, h: height - 20 } : { x: 10, y: side + 20, w: width - 20, h: height - side - 30 };
      const pBox: Box = wide ? { ...right, h: right.h / 2 - 5 } : { ...right, w: right.w / 2 - 5 };
      const tBox: Box = wide ? { ...right, y: right.y + right.h / 2 + 5, h: right.h / 2 - 5 } : { ...right, x: right.x + right.w / 2 + 5, w: right.w / 2 - 5 };
      const h = historyRef.current;
      const slots = Math.max(150, h.population.length);
      const top = Math.max(100, Math.ceil(h.population[0] / 100) * 100);
      const pb = panel(ctx, pBox, `Population: ${s.agents.length}`);
      yTicks(ctx, pb, [0, top / 2, top], 0, top, (v) => String(v));
      series(ctx, pb, h.population, 0, top, { color: SERIES, width: 2, slots, fill: 'rgba(226, 232, 240, 0.07)' });
      const tb = panel(ctx, tBox, 'Average traits');
      yTicks(ctx, tb, [0, 2, 4, 6], 0, 6, (v) => String(v));
      series(ctx, tb, h.vision, 0, 6, { color: VISION_COLORS[3], width: 2, slots });
      series(ctx, tb, h.metabolism, 0, 6, { color: METABOLISM_COLORS[4], width: 2, slots });
      drawScreenText(ctx, 'vision', tb.x + 4, tb.y + 2, { color: VISION_COLORS[3], font: TINY });
      drawScreenText(ctx, 'metabolism', tb.x + 4, tb.y + 14, { color: METABOLISM_COLORS[4], font: TINY });
    },
    [colorBy, seed]
  );

  const s = simRef.current;
  const m = summarize(s);
  const h = historyRef.current;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Sugarscape at step ${s.step}: ${m.population} agents on two sugar mountains, average vision ${m.meanVision.toFixed(1)}, average metabolism ${m.meanMetabolism.toFixed(1)}.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={m.population} label={`agents alive (of ${h.population[0]})`} />
          <DemoStat value={m.meanVision.toFixed(2)} label={`average vision (started ${h.vision[0].toFixed(2)})`} tone="cyan" />
          <DemoStat value={m.meanMetabolism.toFixed(2)} label={`average metabolism (started ${h.metabolism[0].toFixed(2)})`} tone="rose" />
          <DemoStat value={s.step} label="steps" />
        </div>
        <DemoCallout>
          {s.step === 0 ? (
            <>
              Agents are scattered at random. Each step, each one looks along the four grid directions as far as its vision
              allows, moves to the richest empty cell it sees, and eats. Press Play.
            </>
          ) : s.step < 40 ? (
            <>The agents climb toward the peaks. Those born in the sugarless lowlands with poor vision and big appetites are already starving.</>
          ) : (
            <>
              The population has settled near {m.population}: the landscape’s carrying capacity. Survivors are more frugal
              (metabolism {h.metabolism[0].toFixed(1)} → {m.meanMetabolism.toFixed(1)}) and see further (vision{' '}
              {h.vision[0].toFixed(1)} → {m.meanVision.toFixed(1)}). Nobody chose them; the hungry simply died. Raise the growback
              rate and the land carries more.
            </>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <div className="mb-1 text-xs text-muted-foreground">Colour agents by</div>
            <OptionGroup
              aria-label="Colour agents by"
              options={[
                { value: 'vision' as const, label: 'vision', tone: 'cyan' },
                { value: 'metabolism' as const, label: 'metabolism', tone: 'rose' },
              ]}
              value={colorBy}
              onValueChange={setColorBy}
            />
          </div>
          <LabeledSlider label="Sugar regrown per cell per step" value={growback} min={1} max={4} step={1} onValueChange={setGrowback} />
          <LabeledSlider
            label="Agents at the start"
            value={agents}
            min={100}
            max={1000}
            step={50}
            onValueChange={(v) => {
              setAgents(v);
              reset(v);
            }}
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
          A 50×50 grid that wraps at the edges. Cells hold up to 4 units of sugar (brighter is more). Vision is 1 to 6 cells,
          metabolism 1 to 4 units a step, and starting stores 5 to 25 units, all drawn at random. Agents move one at a time in a
          random order; an agent whose store runs out dies, and nobody is born in this version.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function initialHistory(s: Sugarscape) {
  const m = summarize(s);
  return { population: [m.population], vision: [m.meanVision], metabolism: [m.meanMetabolism] };
}
