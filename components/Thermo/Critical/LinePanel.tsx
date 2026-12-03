'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { type Lattice, ISING_TC, createLattice, magnetisation, powerLaw, sweep, wolffStep, yangMagnetisation } from '@/lib/thermo/ising';
import { INK, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { errorDot, line, useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { grip } from '../Boltzmann/shared';
import { DOWN, UNITS, UP, plusMinus, squareIn } from '../Ising/shared';
import { PixelTile, drawPower, word } from './shared';
import { ModelRun, useModelRuns } from './runs';

/** The reader lays a line through magnetisation against distance below T_c, on axes marked by factors. */

const L = 128;
const TS = [0.012, 0.018, 0.027, 0.04, 0.06, 0.09, 0.135, 0.2, 0.3];
const TARGET = 1500;
const X: [number, number] = [-2.05, -0.42];
const Y: [number, number] = [-0.34, 0.03];
/** Where the two grips of the reader's line are. */
const GRIPS = [-1.95, -0.55];
const MARGIN = { left: 56, right: 14, top: 14, bottom: 38 };
const ATOM = '#60a5fa';

const make = (seed: number) =>
  TS.map((t, i) => {
    const T = ISING_TC * (1 - t);
    const lat = createLattice(L, seed + 13 * i, 'up');
    return new ModelRun({ N: L * L, step: () => wolffStep(lat, T), read: () => [Math.abs(magnetisation(lat))], width: 1 });
  });

export function LinePanel() {
  const [story, setStory] = useState<'magnet' | 'fluid'>('magnet');
  const [ends, setEnds] = useState<[number, number]>([-0.3, -0.06]);
  const [held, setHeld] = useState(-1);
  const [near, setNear] = useState(0.06);
  const [t, setT] = useState(0.04);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const { results, tick, done, samples } = useModelRuns(make, 'line', running && visible, TARGET);

  // A picture at the chosen temperature, shimmering by single spins.
  const [frame, redraw] = useRedraw();
  const tile = useRef<PixelTile | null>(null);
  tile.current ??= new PixelTile();
  const sim = useRef<{ lat: Lattice; settled: number; t: number } | null>(null);
  sim.current ??= { lat: createLattice(L, 4, 'up'), settled: 0, t: -1 };
  const s = sim.current;
  if (s.t !== t) {
    s.t = t;
    s.settled = 0;
  }
  useAnimationLoop(() => {
    const T = ISING_TC * (1 - t);
    if (s.settled < 12) {
      for (let k = 0; k < 4; k++) wolffStep(s.lat, T);
      s.settled++;
      // A cluster may have turned the whole lattice over; show the majority as up, so that the picture does not flash.
      if (magnetisation(s.lat) < 0) for (let i = 0; i < s.lat.N; i++) s.lat.s[i] = -s.lat.s[i];
    } else sweep(s.lat, { T });
    redraw();
  }, running && visible);

  const ref = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, X, Y, MARGIN);
      drawAxes(ctx, plot, [0.01, 0.02, 0.05, 0.1, 0.2, 0.3].map(Math.log10), [0.5, 0.6, 0.7, 0.8, 0.9, 1].map(Math.log10), {
        xLabel: story === 'magnet' ? 'distance below T_c: t = (T_c − T)/T_c' : 'distance below the critical point: t',
        yLabel: story === 'magnet' ? 'magnetisation' : 'liquid density − gas density',
        fmtX: (v) => sig(10 ** v, 1),
        fmtY: (v) => fixed(10 ** v, 1),
      });
      const wx = plot.x(Math.log10(near) + 0.06);
      ctx.fillStyle = 'rgba(203, 213, 225, 0.07)';
      ctx.fillRect(plot.left, plot.top, wx - plot.left, plot.height);
      drawCurve(ctx, plot, Array.from({ length: 160 }, (_, i): [number, number] => {
        const x = X[0] + ((X[1] - X[0]) * i) / 159;
        return [x, Math.log10(yangMagnetisation(ISING_TC * (1 - 10 ** x)))];
      }), INK.exact, 2, [6, 4]);
      const slope = (ends[1] - ends[0]) / (GRIPS[1] - GRIPS[0]);
      drawPower(ctx, plot, ends[0] - slope * GRIPS[0], slope, X[0], X[1], INK.other, 2.5, []);
      results.forEach((r, i) => {
        const v = r?.[0];
        if (v) errorDot(ctx, plot, Math.log10(TS[i]), Math.log10(v.value), v.error / v.value / Math.LN10, INK.measured, 4);
      });
      GRIPS.forEach((x, k) => grip(ctx, plot.x(x), plot.y(clamp(ends[k], Y[0], Y[1])), INK.other, held === k));
      line(ctx, plot.x(Math.log10(t)), plot.top + plot.height - 8, plot.x(Math.log10(t)), plot.top + plot.height, INK.work, 3);
      label(ctx, 'exact (Yang)', plot.left + plot.width - 8, plot.top + plot.height - 14, INK.exact, 'right', SMALL);
    },
    [tick, ends, held, near, story, t],
  );
  const which = useRef(0);
  const drag = useDrag(
    (_, py) => {
      const el = ref.current;
      if (!el) return;
      const plot = makePlot(el.clientWidth, el.clientHeight, X, Y, MARGIN);
      const y = clamp(Y[0] + ((plot.top + plot.height - py) / plot.height) * (Y[1] - Y[0]), Y[0], Y[1]);
      setEnds((e) => (which.current === 0 ? [y, e[1]] : [e[0], y]));
      setHeld(which.current);
    },
    (px) => {
      const el = ref.current;
      if (el) which.current = px < el.clientWidth / 2 + 20 ? 0 : 1;
    },
  );
  const release = () => setHeld(-1);

  const up = word(251, 113, 133);
  const down = word(31, 78, 134);
  const atom = word(96, 165, 250);
  const empty = word(14, 18, 44);
  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const f = squareIn(w, h, 8);
      tile.current?.draw(ctx, L, L, (i) => (s.lat.s[i] > 0 ? (story === 'magnet' ? up : atom) : story === 'magnet' ? down : empty), f.x, f.y, f.side, f.side);
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(f.x, f.y, f.side, f.side);
    },
    [frame, story],
  );

  const inWindow = TS.filter((v) => v <= near * 1.0001);
  const points = inWindow.map((_, i) => results[i]?.[0] ?? { value: NaN, error: NaN });
  const fitted = points.length >= 2 && points.every((p) => p.error > 0) ? powerLaw(inWindow, points) : null;
  const slope = (ends[1] - ends[0]) / (GRIPS[1] - GRIPS[0]);
  const miss = points.every((p) => Number.isFinite(p.value))
    ? Math.sqrt(points.reduce((sum, p, i) => sum + (Math.log(p.value) - Math.LN10 * (ends[0] + slope * (Math.log10(inWindow[i]) - GRIPS[0]))) ** 2, 0) / points.length)
    : NaN;
  const m = magnetisation(s.lat);
  const snap = () => {
    if (!fitted) return;
    const at = (x: number) => Math.log10(fitted.amplitude) + fitted.exponent.value * x;
    setEnds([clamp(at(GRIPS[0]), Y[0], Y[1]), clamp(at(GRIPS[1]), Y[0], Y[1])]);
  };

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas ref={ref} className="h-[360px] w-full cursor-ns-resize touch-none" role="img" aria-label="Magnetisation against distance below the critical temperature, both axes marked by factors. Drag either end of the line." {...drag} onPointerUp={() => { drag.onPointerUp(); release(); }} onPointerCancel={() => { drag.onPointerCancel(); release(); }} />
        <canvas ref={pictureRef} className="h-[300px] w-full md:h-[360px]" role="img" aria-label={story === 'magnet' ? 'The spins at the chosen temperature.' : 'The same spins drawn as atoms and gaps.'} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={[
              { value: 'magnet', label: 'Call it a magnet' },
              { value: 'fluid', label: 'Call it a fluid' },
            ]}
            value={story}
            onValueChange={setStory}
            aria-label="What the lattice stands for"
          />
          <ActionButton onClick={snap} disabled={!fitted}>
            Put the line through the closest points
          </ActionButton>
          <ActionButton onClick={() => setRunning((v) => !v)}>{running ? 'Pause' : 'Go on'}</ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Judge the line by points closer than t =" value={TS.indexOf(near)} displayValue={sig(near, 3)} min={2} max={TS.length - 1} step={1} onValueChange={(i) => setNear(TS[i])} tone="rose" aria-label="How close to the critical temperature the points must be" />
          <LabeledSlider label="The picture is at t =" value={TS.indexOf(t)} displayValue={`${sig(t, 3)} (T = ${fixed(ISING_TC * (1 - t), 3)} J/k)`} min={0} max={TS.length - 1} step={1} onValueChange={(i) => setT(TS[i])} tone="amber" aria-label="Temperature of the picture" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(slope, 3)} label="slope of your line: your exponent β" tone="emerald" />
          <DemoStat value={Number.isFinite(miss) ? `${fixed(100 * miss, 2)}%` : '—'} label="how far it typically misses those points" />
          <DemoStat value={fitted ? plusMinus(fitted.exponent.value, fitted.exponent.error) : '—'} label={`best line through the closest ${inWindow.length} points`} />
          <DemoStat value="1/8 = 0.125" label="exact, as t goes to 0" tone="teal" />
        </div>
        <DemoCallout>
          {story === 'fluid'
            ? `Nothing was run again. Each spin up is now an atom and each spin down a gap, so the picture is a liquid holding a share ${fixed((1 + m) / 2, 3)} of the sites, and its vapour is the same with the two exchanged, at ${fixed((1 - m) / 2, 3)}. The difference between them is the magnetisation, ${fixed(m, 3)}: the same points, the same line, the same exponent.`
            : 'A power law t^β is a straight line here, and its slope is β. Use only the points nearest to T_c and the line steepens towards 1/8: an exponent belongs to the last approach to the critical point, and points further off bend away.'}
        </DemoCallout>
        <Legend>
          {story === 'magnet' ? (
            <>
              <Key colour={UP}>spin up</Key>
              <Key colour={DOWN}>spin down</Key>
            </>
          ) : (
            <Key colour={ATOM}>an atom</Key>
          )}
          <Key colour={INK.measured}>measured</Key>
          <Key colour={INK.exact} dashed>
            exact, endless lattice
          </Key>
          <Key colour={INK.other}>your line</Key>
        </Legend>
        <DemoNote>
          {UNITS} ⟨|m|⟩ on {L} × {L} spins with joined edges, {samples.toLocaleString('en-US')} samples at each point{done ? '' : ` of ${TARGET.toLocaleString('en-US')}`}, by Wolff’s clusters. The shaded points are the ones the line is judged by. The
          renaming is exact: with atoms that save 4 J by being neighbours, at a suitable pressure, each arrangement of atoms is as likely as the arrangement of spins it came from.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
