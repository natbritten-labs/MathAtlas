'use client';

import { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { drawScreenText, useAnimationFrame, useCanvas } from '@/components/Calculus/shared/plot';
import { ECON } from '@/components/Economics/shared/palette';
import { createCity, measureCity, schellingStep, type City, type SegregationMeasures } from '@/lib/economics/emergent-economies/schelling';
import { Playback } from '../shared/Playback';
import { BAD, FONT, GROUP, SERIES, panel, pct, refLine, series, useOnScreen, useThrottle, yTicks, type Box } from '../shared/sim';
import { drawCity, ofEight, updateGlow } from './cityView';

/**
 * Schelling's city, live. Each resident wants at least a threshold share of
 * like neighbours; discontented residents (hollow tiles) move to a random
 * empty lot, and new arrivals flash. Drag the threshold and watch mild
 * preferences crystallize into large one-colour districts, while the chart
 * tracks the share of like neighbours people actually end up with.
 */

const SIZE = 50;
const HEIGHT = 440;
const MAX_SAMPLES = 400;
type Speed = 'slow' | 'normal' | 'fast';
const MOVES: Record<Speed, number> = { slow: 3, normal: 25, fast: Infinity };
const SPEEDS = [
  { value: 'slow' as const, label: 'Slow' },
  { value: 'normal' as const, label: 'Normal' },
  { value: 'fast' as const, label: 'Fast' },
];

export function TippingCity() {
  const [threshold, setThreshold] = useState(0.375);
  const [vacancy, setVacancy] = useState(0.1);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>('normal');
  const [seed, setSeed] = useState(1);
  const [initial] = useState(() => {
    const city = createCity(SIZE, { vacancy: 0.1, seed: 1 });
    return { city, measures: measureCity(city, [0.375, 0.375]) };
  });
  const cityRef = useRef<City>(initial.city);
  const glowRef = useRef(new Float32Array(SIZE * SIZE));
  const historyRef = useRef<{ sim: number[]; unhappy: number[] }>({
    sim: [initial.measures.similarity],
    unhappy: [initial.measures.discontentedShare],
  });
  const [start, setStart] = useState<SegregationMeasures>(initial.measures);
  const [stats, setStats] = useState(initial.measures);
  const [moves, setMoves] = useState(0);
  const movesRef = useRef(0);
  const settledRef = useRef(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frameRef);
  const throttle = useThrottle();
  const thresholds = [threshold, threshold] as const;

  function record(m: SegregationMeasures) {
    const h = historyRef.current;
    h.sim.push(m.similarity);
    h.unhappy.push(m.discontentedShare);
    if (h.sim.length > MAX_SAMPLES) {
      // halve the resolution so the whole history still fits
      h.sim = h.sim.filter((_, i) => i % 2 === 0);
      h.unhappy = h.unhappy.filter((_, i) => i % 2 === 0);
    }
  }

  function reset(nextVacancy = vacancy, nextSeed = seed + 1) {
    setSeed(nextSeed);
    cityRef.current = createCity(SIZE, { vacancy: nextVacancy, seed: nextSeed });
    glowRef.current.fill(0);
    historyRef.current = { sim: [], unhappy: [] };
    movesRef.current = 0;
    settledRef.current = false;
    const m = measureCity(cityRef.current, thresholds);
    setStart(m);
    record(m);
    setStats(m);
    setMoves(0);
    redraw();
  }

  function advance(dt: number, maxMoves: number) {
    const arrivals = schellingStep(cityRef.current, { thresholds, rule: 'random' }, maxMoves);
    updateGlow(glowRef.current, dt, arrivals);
    movesRef.current += arrivals.length;
    const m = measureCity(cityRef.current, thresholds);
    if (arrivals.length) record(m);
    settledRef.current = arrivals.length === 0;
    return m;
  }

  useAnimationFrame((dt) => {
    const m = advance(dt, MOVES[speed]);
    redraw();
    throttle(dt, () => {
      setStats(m);
      setMoves(movesRef.current);
    });
    // stop once everyone is content and the last arrivals have faded
    if (settledRef.current && !glowRef.current.some((g) => g > 0)) {
      setStats(m);
      setMoves(movesRef.current);
      setPlaying(false);
    }
  }, playing && visible);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      ctx.fillStyle = ECON.background;
      ctx.fillRect(0, 0, width, height);
      const wide = width >= 620;
      const side = wide ? Math.min(height - 20, width * 0.56) : Math.min(width - 20, height - 150);
      const gx = wide ? 10 : (width - side) / 2;
      drawCity(ctx, cityRef.current, gx, 10, side, thresholds, glowRef.current);
      const box: Box = wide ? { x: side + 24, y: 10, w: width - side - 34, h: height - 20 } : { x: 10, y: side + 20, w: width - 20, h: height - side - 30 };
      const b = panel(ctx, box, 'Share of like neighbours');
      yTicks(ctx, b, [0, 0.25, 0.5, 0.75, 1], 0, 1, (v) => pct(v));
      refLine(ctx, b, threshold, 0, 1, GROUP.a, `wanted: ${pct(threshold)}`);
      const h = historyRef.current;
      series(ctx, b, h.unhappy, 0, 1, { color: BAD, width: 1.25, slots: Math.max(60, h.sim.length) });
      series(ctx, b, h.sim, 0, 1, { color: SERIES, width: 2.25, slots: Math.max(60, h.sim.length), fill: 'rgba(226, 232, 240, 0.06)' });
      drawScreenText(ctx, 'actual like neighbours', b.x + 4, b.y + 2, { color: SERIES, font: FONT });
      drawScreenText(ctx, 'discontented residents', b.x + 4, b.y + 16, { color: BAD, font: FONT });
      drawScreenText(ctx, 'time →', b.x + b.w, b.y + b.h + 4, { color: ECON.muted, align: 'right', font: FONT });
    },
    [threshold, vacancy, seed]
  );

  const settled = stats.discontentedShare === 0;
  const amplification = stats.similarity - threshold;

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`A ${SIZE} by ${SIZE} city of cyan and coral residents. Residents want at least ${pct(threshold)} like neighbours; on average they have ${pct(stats.similarity)}; ${pct(stats.discontentedShare)} are discontented.`}
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={pct(stats.similarity)} label="like neighbours, on average" />
          <DemoStat value={pct(stats.discontentedShare)} label="discontented residents" alarming={stats.discontentedShare > 0.2} />
          <DemoStat value={moves.toLocaleString('en-US')} label="moves so far" />
        </div>
        <DemoCallout>
          {threshold === 0 ? (
            <>Nobody minds who lives next door, so nobody moves. The city stays as mixed as chance made it: about half of everyone’s neighbours are like them.</>
          ) : settled && moves > 0 ? (
            <>
              Everyone is content. Each resident asked for at least {pct(threshold)} like neighbours ({ofEight(threshold)} in a full
              neighbourhood), and on average they now have {pct(stats.similarity)}
              {amplification > 0.15 ? ': far more segregated than anyone required.' : '.'}
            </>
          ) : threshold > 0.75 ? (
            <>
              Very demanding residents: there may never be enough suitable places, so people keep moving and the city churns
              rather than settling. Lower the threshold and watch it freeze into districts.
            </>
          ) : moves === 0 ? (
            <>
              A random mix: {pct(stats.discontentedShare)} of residents (hollow tiles) are discontented. Press Play and they will
              move to random empty lots, one by one.
            </>
          ) : (
            <>Discontented residents move away, which can leave their old neighbours outnumbered, so they move too. Clusters grow.</>
          )}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="Each resident wants at least this share of like neighbours"
            value={Math.round(threshold * 100)}
            displayValue={`${pct(threshold)} (${ofEight(threshold)})`}
            min={0}
            max={90}
            step={1}
            onValueChange={(v) => {
              setThreshold(v / 100);
              // a city that came to rest wakes up under the new threshold; a paused one stays paused
              if (settledRef.current && moves > 0) setPlaying(true);
              settledRef.current = false;
            }}
          />
          <LabeledSlider
            label="Empty lots"
            value={Math.round(vacancy * 100)}
            displayValue={pct(vacancy)}
            min={2}
            max={30}
            step={1}
            onValueChange={(v) => {
              setVacancy(v / 100);
              reset(v / 100);
            }}
          />
        </div>
        <Playback
          playing={playing}
          onPlayingChange={setPlaying}
          onStep={() => {
            const m = advance(0.3, Infinity);
            setStats(m);
            setMoves(movesRef.current);
            redraw();
          }}
          stepLabel="One round"
          onReset={() => {
            setPlaying(false);
            reset();
          }}
          resetLabel="New random city"
          speed={speed}
          speeds={SPEEDS}
          onSpeedChange={setSpeed}
        />
        <DemoNote>
          {SIZE}×{SIZE} lots that wrap around at the edges; each resident’s neighbourhood is the eight surrounding lots. A
          discontented resident moves to an empty lot chosen at random. Started from {pct(start.similarity)} like
          neighbours. One round gives every discontented resident one chance to move.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
