'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { type Lattice, createLattice, energy, onsagerHeatCapacity, sweep, uniform } from '@/lib/thermo/ising';
import { chainCorrelationLength, chainDomain, chainEnergy, chainHeatCapacity, chainWallShare, runLengths, wallsFreeEnergy } from '@/lib/thermo/ising-counting';
import { RunningMean } from '@/lib/thermo/kinetic';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { drawBars, line, useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { DOWN, UNITS, UP, plusMinus, temperatureMark, useTile } from './shared';

/** A chain of spins and its history: walls wander, meet, vanish and appear, and never all go. */

const SIZES = [
  { value: 40, label: '40 spins' },
  { value: 400, label: '400' },
  { value: 4000, label: '4000' },
];
/** Rows of history kept in the picture, and the most spins of the chain that are drawn. */
const ROWS = 180;
const DRAWN = 400;
const T_LO = 0.4;
const T_HI = 4;
const BINS = 24;
const MARGIN = { left: 58, right: 12, top: 26, bottom: 38 };

function makeChain(n: number, seed: number) {
  const width = Math.min(n, DRAWN);
  const lat = createLattice(n, seed, 'random', 1);
  const film = new Int8Array(width * ROWS).fill(-1);
  return { lat, seed, width, film, filled: 0, t: 0, share: new RunningMean(), e: new RunningMean(), lengths: new Map<number, number>(), runs: 0, settle: 0 };
}

function wallCount(lat: Lattice): number {
  let walls = 0;
  for (let i = 0; i < lat.N; i++) if (lat.s[i] !== lat.s[(i + 1) % lat.N]) walls++;
  return walls;
}

export function ChainPanel() {
  const [n, setN] = useState(400);
  const [T, setT] = useState(0.8);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const tile = useTile();
  const sim = useRef<ReturnType<typeof makeChain> | null>(null);
  sim.current ??= makeChain(n, 6);
  const s = sim.current;

  const remember = () => {
    const { film, width, lat } = s;
    film.copyWithin(0, width);
    for (let x = 0; x < width; x++) film[(ROWS - 1) * width + x] = lat.s[x];
    s.filled = Math.min(ROWS, s.filled + 1);
  };
  const advance = () => {
    // One row of the picture is one sweep.
    sweep(s.lat, { T }, 'heat-bath');
    s.t++;
    remember();
    if (s.t > s.settle) {
      const walls = wallCount(s.lat);
      s.share.add(walls / s.lat.N);
      s.e.add(energy(s.lat));
      if (s.t % 5 === 0) {
        for (const length of runLengths(s.lat.s)) s.lengths.set(length, (s.lengths.get(length) ?? 0) + 1);
        s.runs++;
      }
    }
    redraw();
  };
  useAnimationLoop(() => {
    advance();
    advance();
  }, running && visible);

  /** Forget the averages, and leave time for the chain to settle: a wall must wander across a run. */
  const forget = (temperature = T) => {
    s.share = new RunningMean();
    s.e = new RunningMean();
    s.lengths = new Map();
    s.runs = 0;
    s.settle = s.t + Math.round(Math.min(3000, 30 + 2 * chainDomain(temperature) ** 2));
  };
  const changeT = (next: number) => {
    const t = clamp(Number(next.toFixed(2)), T_LO, T_HI);
    setT(t);
    forget(t);
    redraw();
  };

  const filmRef = useCanvas(
    (ctx, w, h) => {
      tile.current.draw(ctx, s.film, s.width, ROWS, 0, 0, w, h - 26);
      const gap = ROWS - s.filled;
      if (gap > 0) {
        ctx.fillStyle = INK.background;
        ctx.fillRect(0, 0, w, ((h - 26) * gap) / ROWS);
      }
      // The chain itself, now.
      const p = w / s.width;
      for (let x = 0; x < s.width; x++) {
        ctx.fillStyle = s.lat.s[x] > 0 ? UP : DOWN;
        ctx.fillRect(x * p, h - 20, Math.max(1, p), 20);
      }
      label(ctx, 'time runs downwards; the bottom row is now', 8, 12, INK.text, 'left', SMALL);
    },
    [tick],
  );
  const lastX = useRef(0);
  const paintAt = (px: number) => {
    const el = filmRef.current;
    return el ? clamp(Math.floor((px / el.clientWidth) * s.width), 0, s.width - 1) : 0;
  };
  const value = useRef(1);
  const paint = useDrag(
    (px) => {
      const x = paintAt(px);
      const half = Math.max(1, Math.round(s.width / 60));
      const from = Math.min(x, lastX.current) - half;
      const to = Math.max(x, lastX.current) + half;
      for (let k = Math.max(0, from); k <= Math.min(s.width - 1, to); k++) s.lat.s[k] = value.current;
      lastX.current = x;
      redraw();
    },
    (px) => {
      const x = paintAt(px);
      lastX.current = x;
      value.current = -s.lat.s[x];
      forget();
    },
  );

  const N = s.lat.N;
  const walls = wallCount(s.lat);
  const p = chainWallShare(T);
  const costRef = useCanvas(
    (ctx, w, h) => {
      // Free energy per thousand spins, whatever the length of the chain.
      const most = Math.max(0.08, Math.min(0.5, 4 * p));
      const f = (share: number) => wallsFreeEnergy(Math.max(0, share * 4000), 4000, T) / 4;
      const pts = Array.from({ length: 161 }, (_, i): [number, number] => [(most * i) / 160, f((most * i) / 160)]);
      const lo = Math.min(...pts.map(([, v]) => v));
      const hi = 2000 * most * 1.05;
      const plot = makePlot(w, h, [0, most], [lo - 0.12 * (hi - lo), hi], MARGIN);
      drawAxes(ctx, plot, niceTicks(0, most, 4), niceTicks(lo, hi, 4), { xLabel: 'share of bonds that are walls', yLabel: 'J per 1000 spins', fmtX: (v) => sig(v, 2), fmtY: (v) => sig(v, 3) });
      drawCurve(ctx, plot, [[0, 0], [most, 2000 * most]], INK.energy, 1.75);
      drawCurve(ctx, plot, pts.map(([x, v]): [number, number] => [x, v - 2000 * x]), INK.entropy, 1.75);
      drawCurve(ctx, plot, pts, INK.free, 2.5);
      const at = clamp(walls / N, 0, most);
      disc(ctx, plot.x(at), plot.y(f(at)), 6, INK.accent);
      line(ctx, plot.x(p), plot.top, plot.x(p), plot.top + plot.height, INK.exact, 1.5, [5, 4]);
      label(ctx, 'energy', plot.left + 4, 13, INK.energy, 'left', SMALL);
      label(ctx, '−T × entropy', plot.left + 52, 13, INK.entropy, 'left', SMALL);
      label(ctx, 'together', plot.left + plot.width - 4, 13, INK.free, 'right', SMALL);
    },
    [tick, T],
  );
  const lengthRef = useCanvas(
    (ctx, w, h) => {
      const reach = Math.max(8, Math.min(n, 4.5 * chainDomain(T)));
      const size = Math.max(1, Math.round(reach / BINS));
      const hi = size * BINS + 0.5;
      const counted = new Float64Array(BINS);
      let total = 0;
      for (const [length, k] of s.lengths) {
        total += k;
        const b = Math.floor((length - 1) / size);
        if (b < BINS) counted[b] += k;
      }
      for (let b = 0; b < BINS; b++) counted[b] /= Math.max(1, total) * size;
      const exact = Array.from({ length: BINS }, (_, b) => ((1 - p) ** (b * size) - (1 - p) ** ((b + 1) * size)) / size);
      const top = 1.25 * Math.max(exact[0], ...counted);
      const plot = makePlot(w, h, [0.5, hi], [0, top], MARGIN);
      drawAxes(ctx, plot, niceTicks(1, hi, 4).filter((v) => v >= 1), niceTicks(0, top, 3), { xLabel: 'length of a run', yLabel: 'share of runs', fmtY: (v) => sig(v, 2) });
      drawBars(ctx, plot, counted, 0.5, hi, INK.measured);
      exact.forEach((v, b) => disc(ctx, plot.x(0.5 + (b + 0.5) * size), plot.y(v), 2.5, INK.exact));
      label(ctx, s.t <= s.settle ? 'settling…' : `${total.toLocaleString('en-US')} runs`, plot.left + plot.width - 4, 13, INK.dim, 'right', SMALL);
    },
    [tick, T, n],
  );
  const heatRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, T_HI], [0, 2.4], MARGIN);
      drawAxes(ctx, plot, [0, 1, 2, 3, 4], [0, 1, 2], { xLabel: 'temperature (drag)', yLabel: 'heat capacity, k per spin' });
      const ts = Array.from({ length: 241 }, (_, i) => 0.05 + ((T_HI - 0.05) * i) / 240);
      drawCurve(ctx, plot, ts.map((t): [number, number] => [t, onsagerHeatCapacity(t)]), INK.muted, 1.5, [3, 3]);
      drawCurve(ctx, plot, ts.map((t): [number, number] => [t, chainHeatCapacity(t)]), INK.exact, 2.5, [6, 4]);
      temperatureMark(ctx, plot, T, '', INK.accent);
      disc(ctx, plot.x(T), plot.y(chainHeatCapacity(T)), 5, INK.accent);
      label(ctx, 'chain', plot.left + 4, 13, INK.exact, 'left', SMALL);
      label(ctx, 'square lattice, with its spike', plot.left + plot.width - 4, 13, INK.dim, 'right', SMALL);
    },
    [T],
  );
  const dragT = useDrag((px) => {
    const el = heatRef.current;
    if (el) changeT(makePlot(el.clientWidth, el.clientHeight, [0, T_HI], [0, 1], MARGIN).xInv(px));
  });

  const share = s.share.mean;
  const measured = share > 0 ? 1 / share : NaN;
  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={filmRef} className="h-[280px] w-full cursor-crosshair touch-none" role="img" aria-label={`History of a chain of ${n} spins, with ${walls} walls now. Drag to turn spins over.`} {...paint} />
        <div className="grid sm:grid-cols-2 md:grid-cols-3">
          <canvas ref={costRef} className="h-[230px] w-full" role="img" aria-label="Energy, entropy and free energy against the share of bonds that are walls." />
          <canvas ref={lengthRef} className="h-[230px] w-full" role="img" aria-label="Lengths of the runs of like spins, counted and exact." />
          <canvas ref={heatRef} className="h-[230px] w-full cursor-ew-resize touch-pan-y sm:col-span-2 md:col-span-1" role="img" aria-label="Exact heat capacity of the chain against temperature. Drag to set the temperature." {...dragT} />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={SIZES}
            value={n}
            onValueChange={(v) => {
              setN(v);
              sim.current = makeChain(v, s.seed + 1);
              sim.current.settle = Math.round(Math.min(3000, 30 + 2 * chainDomain(T) ** 2));
            }}
            aria-label="Length of the chain"
          />
          <SimButtons
            running={running}
            onToggle={() => setRunning((v) => !v)}
            onStep={advance}
            onReset={() => {
              for (let i = 0; i < N; i++) s.lat.s[i] = uniform(s.lat) < 0.5 ? 1 : -1;
              forget();
              redraw();
            }}
            resetLabel="Hot random"
          />
          <OptionGroup
            options={[
              { value: 0.5, label: 'T = 0.5' },
              { value: 0.8, label: '0.8' },
              { value: 1.5, label: '1.5' },
              { value: 3, label: '3' },
            ]}
            value={T}
            onValueChange={changeT}
            aria-label="Temperatures to try"
          />
        </div>
        <LabeledSlider label="Temperature, J/k" value={T} displayValue={fixed(T, 2)} min={T_LO} max={T_HI} step={0.02} onValueChange={changeT} tone="rose" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={s.share.count > 0 && share > 0 ? plusMinus(measured, (measured * s.share.error) / share) : 'settling…'} label={`mean length of a run, measured: ${N.toLocaleString('en-US')} spins, ${s.share.count.toLocaleString('en-US')} sweeps`} />
          <DemoStat value={sig(chainDomain(T), 4)} label="exact, endless chain: 1 + e^{2J/kT}" tone="teal" />
          <DemoStat value={s.e.count > 0 ? `${plusMinus(s.e.mean, s.e.error)}` : 'settling…'} label={`energy per spin, J. Exact, −J tanh(J/kT): ${fixed(chainEnergy(T), 4)}`} tone="orange" />
          <DemoStat value={sig(chainCorrelationLength(T), 3)} label="correlation length ξ: ⟨s s′⟩ at distance r is e^{−r/ξ} = tanh^r (J/kT)" tone="teal" />
        </div>
        <DemoCallout>
          {chainDomain(T) > 0.5 * n
            ? `At this temperature runs are typically as long as the whole chain of ${n}, so for long stretches it looks as if it had made up its mind. A longer chain at the same temperature shows that it has not.`
            : 'One wall costs 2J and no more, wherever it is, and it can be in as many places as there are bonds. In a long enough chain that freedom is always worth the price: the free energy falls steeply from no walls at all, at every temperature above zero. So there are always walls, and one wall is enough to forget which way you were pointing.'}
        </DemoCallout>
        <Legend>
          <Key colour={UP}>up</Key>
          <Key colour={DOWN}>down</Key>
          <Key colour={INK.measured}>counted</Key>
          <Key colour={INK.exact} dashed>
            exact
          </Key>
        </Legend>
        <DemoNote>
          {UNITS} The chain closes on itself; {n > DRAWN ? `the picture shows ${DRAWN} of its spins` : 'the picture shows all of it'}, one row to a sweep of the heat-bath rule. Walls walk for nothing, one step left or right, and vanish in pairs when they meet; a new pair costs 4J. A closed chain
          has an even number of walls, which is why a short cold one differs a little from the endless formula. Averages start afresh when you paint or change the temperature, after a pause to settle.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
