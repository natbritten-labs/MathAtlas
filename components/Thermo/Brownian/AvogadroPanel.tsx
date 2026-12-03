'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { perrinEstimate, stokesEinstein, waterViscosity } from '@/lib/thermo/brownian';
import { N_A, ZERO_C } from '@/lib/thermo/constants';
import { makeRng } from '@/lib/mechanics/numerics';
import { drawBars, line, useVisible } from '../Gas/shared';
import { INK, SERIES, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { useRedraw } from '../SecondLaw/shared';
import { durationText, powerTick, scaleBar } from './shared';

/** Perrin's experiment: watch grains in water, measure how far they go, and count the atoms. */

interface Setup {
  celsius: number;
  radius: number; // µm
  wait: number; // s
  blur: number; // µm
}
const DEFAULT: Setup = { celsius: 20, radius: 0.4, wait: 30, blur: 0 };
const WAITS = [10, 30, 60].map((v) => ({ value: v, label: `${v} s` }));
const BINS = 33;
const HOPS = 12; // displacements along one track
const BATCH = 24;
const STEPS_PER_SECOND = 5;

function make(seed: number) {
  return {
    seed,
    rng: makeRng(seed),
    tracks: [] as { x: number[]; y: number[]; seenX: number[]; seenY: number[]; colour: string }[],
    sum: 0,
    count: 0,
    grains: 0,
    bins: new Float64Array(BINS),
    /** Count and sum of squares as they stood along the way. */
    history: [] as [number, number][],
    clock: 0,
  };
}
type Sim = ReturnType<typeof make>;

/** A new batch of grains, each first seen where it starts, give or take the uncertainty of a position. */
function startTracks(to: Sim, blur: number) {
  to.tracks = Array.from({ length: BATCH }, (_, i) => ({
    x: [0],
    y: [0],
    seenX: [blur * to.rng.gaussian()],
    seenY: [blur * to.rng.gaussian()],
    colour: SERIES[i % SERIES.length],
  }));
  to.grains += BATCH;
  to.clock = 0;
}

export function AvogadroPanel() {
  const [setup, setSetup] = useState(DEFAULT);
  const [mistake, setMistake] = useState(0);
  const [visible, watch] = useVisible();
  const [tick, redraw] = useRedraw();
  const sim = useRef<Sim | null>(null);
  if (!sim.current) {
    sim.current = make(1);
    startTracks(sim.current, DEFAULT.blur);
  }
  const s = sim.current;

  const T = ZERO_C + setup.celsius;
  const eta = waterViscosity(T);
  const D = stokesEinstein(T, eta, setup.radius * 1e-6) * 1e12; // µm²/s
  const hop = Math.sqrt(2 * D * setup.wait);
  const seen = Math.sqrt(hop * hop + 2 * setup.blur * setup.blur); // spread of a displacement as it is seen
  const reach = 4 * seen;

  const record = (to: Sim, d: number) => {
    to.sum += d * d;
    to.count++;
    const b = Math.floor(((d + reach) / (2 * reach)) * BINS);
    if (b >= 0 && b < BINS) to.bins[b]++;
  };
  const note = (to: Sim) => {
    to.history.push([to.count, to.sum]);
    if (to.history.length > 300) to.history = to.history.filter((_, i) => i % 2 === 0 || i === to.history.length - 1);
  };
  /** The analysis, with the radius as the experimenter believes it to be. */
  const estimate = (count: number, sum: number) =>
    perrinEstimate({ T, viscosity: eta, radius: setup.radius * (1 + mistake / 100) * 1e-6, dt: setup.wait, sumSquares: sum * 1e-12, count });

  const unfinished = s.tracks.length > 0 && s.tracks[0].x.length <= HOPS;
  useAnimationLoop((dt) => {
    s.clock += dt * STEPS_PER_SECOND;
    let moved = false;
    while (s.clock >= 1 && s.tracks[0].x.length <= HOPS) {
      s.clock -= 1;
      moved = true;
      for (const t of s.tracks) {
        const k = t.x.length - 1;
        t.x.push(t.x[k] + hop * s.rng.gaussian());
        t.y.push(t.y[k] + hop * s.rng.gaussian());
        t.seenX.push(t.x[k + 1] + setup.blur * s.rng.gaussian());
        t.seenY.push(t.y[k + 1] + setup.blur * s.rng.gaussian());
        record(s, t.seenX[k + 1] - t.seenX[k]);
        record(s, t.seenY[k + 1] - t.seenY[k]);
      }
      note(s);
    }
    if (moved) redraw();
  }, visible && unfinished);

  const change = (part: Partial<Setup>) => {
    const next = { ...setup, ...part };
    setSetup(next);
    sim.current = make(s.seed + 1);
    startTracks(sim.current, next.blur);
    redraw();
  };
  const more = () => {
    startTracks(s, setup.blur);
    redraw();
  };
  const many = () => {
    for (let g = 0; g < 1000; g++) {
      let fromX = setup.blur * s.rng.gaussian();
      let fromY = setup.blur * s.rng.gaussian();
      let x = 0;
      let y = 0;
      for (let k = 0; k < HOPS; k++) {
        x += hop * s.rng.gaussian();
        y += hop * s.rng.gaussian();
        const toX = x + setup.blur * s.rng.gaussian();
        const toY = y + setup.blur * s.rng.gaussian();
        record(s, toX - fromX);
        record(s, toY - fromY);
        fromX = toX;
        fromY = toY;
      }
      if (g % 100 === 99) note(s);
    }
    s.grains += 1000;
    redraw();
  };

  const tracksRef = useCanvas(
    (ctx, w, h) => {
      const columns = w > 560 ? 8 : 6;
      const rows = BATCH / columns;
      const cw = w / columns;
      const ch = h / rows;
      // Every track is drawn to the same scale: the 12 hops spread by √12 hops.
      const scale = Math.min(cw, ch) / (2 * 2.4 * hop * Math.sqrt(HOPS));
      ctx.lineWidth = 1.4;
      s.tracks.forEach((t, i) => {
        const cx = ((i % columns) + 0.5) * cw;
        const cy = (Math.floor(i / columns) + 0.5) * ch;
        ctx.strokeStyle = INK.grid;
        ctx.strokeRect(cx - cw / 2, cy - ch / 2, cw, ch);
        ctx.save();
        ctx.beginPath();
        ctx.rect(cx - cw / 2, cy - ch / 2, cw, ch);
        ctx.clip();
        ctx.strokeStyle = t.colour;
        ctx.beginPath();
        t.seenX.forEach((x, k) => {
          const px = cx + x * scale;
          const py = cy - t.seenY[k] * scale;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        t.seenX.forEach((x, k) => disc(ctx, cx + x * scale, cy - t.seenY[k] * scale, k === t.seenX.length - 1 ? 3 : 1.8, INK.measured));
        ctx.restore();
      });
      const bar = [1, 2, 5, 10, 20, 50].find((v) => v * scale > 24) ?? 50;
      scaleBar(ctx, 10, h - 10, bar * scale, `${bar} µm`);
    },
    [tick, setup],
  );

  const histRef = useCanvas(
    (ctx, w, h) => {
      const width = (2 * reach) / BINS;
      const density = s.bins.map((c) => (s.count > 0 ? c / (s.count * width) : 0));
      const peak = 1 / (seen * Math.sqrt(2 * Math.PI));
      const plot = makePlot(w, h, [-reach, reach], [0, 1.5 * peak], { left: 14, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(-reach, reach, 5), [], { xLabel: `step along one axis in ${setup.wait} s, µm`, fmtX: (v) => sig(v, 2) });
      drawBars(ctx, plot, density, -reach, reach, INK.measured);
      drawCurve(ctx, plot, Array.from({ length: 100 }, (_, i) => {
        const x = -reach + (2 * reach * i) / 99;
        return [x, peak * Math.exp((-x * x) / (2 * seen * seen))];
      }), INK.exact, 2, [6, 4]);
    },
    [tick, setup],
  );

  const historyRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [1, 5], [3, 9], { left: 46, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [1, 2, 3, 4, 5], [3, 4, 5, 6, 7, 8, 9], { xLabel: 'steps measured', yLabel: 'N, 10^{23} per mole', fmtX: powerTick });
      const base = plot.top + plot.height;
      const at = (v: number) => clamp(plot.y(v), plot.top, base);
      ctx.fillStyle = 'rgba(203, 213, 225, 0.14)';
      ctx.fillRect(plot.left, plot.y(7), plot.width, plot.y(6) - plot.y(7));
      line(ctx, plot.left, plot.y(N_A / 1e23), plot.left + plot.width, plot.y(N_A / 1e23), INK.exact, 1.5, [6, 4]);
      for (const [count, sum] of s.history) {
        const then = estimate(count, sum);
        const x = plot.x(clamp(Math.log10(count), 1, 5));
        const v = then.number / 1e23;
        const e = then.error / 1e23;
        if (!Number.isFinite(v) || !Number.isFinite(e)) continue;
        line(ctx, x, at(v - e), x, at(v + e), INK.accentSoft, 1.5);
        disc(ctx, x, at(v), 2, INK.accent);
      }
      label(ctx, 'Perrin: 6 to 7', plot.left + plot.width - 6, plot.y(6.72), INK.dim, 'right');
    },
    [tick, setup, mistake],
  );

  const e = estimate(s.count, s.sum);
  const off = (e.number - N_A) / e.error;
  const biased = setup.blur > 0 || mistake !== 0;

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={tracksRef} className="h-[300px] w-full sm:h-[300px]" role="img" aria-label={`Tracks of ${BATCH} grains, their positions marked every ${setup.wait} seconds.`} />
        <div className="grid md:grid-cols-2">
          <canvas ref={histRef} className="h-[230px] w-full" role="img" aria-label="Histogram of the steps along one axis, with the predicted bell curve." />
          <canvas ref={historyRef} className="h-[230px] w-full" role="img" aria-label="Estimate of Avogadro’s number as more steps are measured." />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={more} disabled={unfinished}>
            Watch {BATCH} more grains
          </ActionButton>
          <ActionButton onClick={many} disabled={s.count > 400_000}>
            Hire students: 1000 grains
          </ActionButton>
          <ActionButton onClick={() => change({})}>Start again</ActionButton>
          <span className="text-xs text-muted-foreground">Look every</span>
          <OptionGroup options={WAITS} value={setup.wait} onValueChange={(v) => change({ wait: v })} aria-label="Time between looks" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature of the water" value={setup.celsius} displayValue={`${setup.celsius} °C, viscosity ${fixed(eta * 1000, 2)} mPa·s`} min={5} max={60} onValueChange={(v) => change({ celsius: v })} tone="rose" />
          <LabeledSlider label="Radius of the grains" value={setup.radius} displayValue={`${fixed(setup.radius, 2)} µm`} min={0.15} max={1} step={0.05} onValueChange={(v) => change({ radius: v })} tone="amber" />
          <LabeledSlider label="Your error in measuring that radius" value={mistake} displayValue={`${mistake < 0 ? '−' : mistake > 0 ? '+' : ''}${Math.abs(mistake)}%`} min={-15} max={15} onValueChange={setMistake} />
          <LabeledSlider label="Uncertainty of each position" value={setup.blur} displayValue={`${fixed(setup.blur, 1)} µm`} min={0} max={1} step={0.1} onValueChange={(v) => change({ blur: v })} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={Number.isFinite(e.number) ? `(${fixed(e.number / 1e23, 2)} ± ${fixed(e.error / 1e23, 2)}) × 10²³` : '—'} label={`atoms in a mole, from ${s.count.toLocaleString('en-US')} steps`} tone="rose" />
          <DemoStat value={`${fixed(N_A / 1e23, 2)} × 10²³`} label="Avogadro’s number (exact since 2019: 6.02214076 × 10²³)" tone="teal" />
          <DemoStat value={Number.isFinite(e.D) ? `${sig(e.D * 1e12, 3)} µm²/s` : '—'} label={`diffusion constant, from ⟨Δx²⟩/2Δt; Stokes–Einstein ${sig(D, 3)}`} />
          <DemoStat value={durationText(s.grains * HOPS * setup.wait)} label={`of watching, grain by grain (${s.grains.toLocaleString('en-US')} grains)`} />
        </div>
        <DemoCallout>
          {!Number.isFinite(e.number)
            ? 'The first grains are being watched.'
            : biased && Math.abs(off) > 3
              ? `More grains will not mend this: the answer is ${fixed(Math.abs(off), 0)} standard errors off, because ${mistake !== 0 ? 'the radius is wrong' : ''}${mistake !== 0 && setup.blur > 0 ? ' and ' : ''}${setup.blur > 0 ? 'the uncertainty of each position has been counted as motion' : ''}. Perrin spent most of the effort on grains that were all of one, well-measured size.`
              : s.count < 2000
                ? 'A clock, a ruler and a microscope, and the number of atoms in a mole is known to a few per cent. Hire some students and watch the error fall as one over the square root of the count.'
                : 'Every step was random, and yet their average size is fixed by how many atoms there are. If matter were continuous, atoms without limit in a mole, the grains would not move at all.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>steps measured; band: Perrin’s range</Key>
          <Key colour={INK.accent}>your value of N, with its error</Key>
          <Key colour={INK.exact} dashed>
            Stokes–Einstein; the accepted N
          </Key>
        </Legend>
        <DemoNote>
          SI units. The grains take Gaussian steps with the diffusion constant kT/6πηa computed with the true k; your analysis is told only R = 8.314 J/(mol K), T, the viscosity, the radius you
          believe, the waiting time and the steps, and finds N = RT/6πηaD. The viscosity of water comes from a standard fit, good to about 2.5%, used both ways. Steps of one track that share a blurred position are not quite
          independent, so with blur the error quoted is a little small. Grains are taken to be spheres, alone and far from any wall.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
