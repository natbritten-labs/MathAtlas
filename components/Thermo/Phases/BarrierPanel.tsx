'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { type ClusterLaw, classicalWaitingTime, clusterBarrier, clusterEnergy, criticalRadius, criticalSize, nucleusBarrier, safeSize, waitingTime, walkCluster } from '@/lib/thermo/nucleation';
import { makeRng } from '@/lib/mechanics/numerics';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { errorDot, line, useVisible } from '../Gas/shared';
import { useDrag, useRedraw } from '../SecondLaw/shared';
import { clipped, power } from '../Boltzmann/shared';
import { type Crowd, advanceCrowd, createCrowd, drawCrowd } from './crowd';
import { PHASE, heading, upright } from './shared';

/** Clusters of a new phase gaining and losing molecules at random: most shrink, and how long until one does not. */

const CROWD = 40;
const G_LO = 0.3;
const G_HI = 1.2;
const DEFAULT = { g: 0.6, gamma: 0.5 };
const MARGIN = { left: 48, right: 14, top: 26, bottom: 38 };
/** Waits longer than this are not simulated. */
const PATIENCE = 3000;
const WANTED = 60;
const LOG_TOP = 12;

interface Measured {
  g: number;
  mean: number;
  error: number;
}

export function BarrierPanel() {
  const [g, setG] = useState(DEFAULT.g);
  const [gamma, setGamma] = useState(DEFAULT.gamma);
  const [running, setRunning] = useState(true);
  const [fast, setFast] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const seed = useRef(2);
  const crowd = useRef<Crowd | null>(null);
  crowd.current ??= createCrowd(CROWD, seed.current);
  const points = useRef<Measured[]>([]);
  const job = useRef<{ list: number[]; i: number; times: number[]; w: { n: number; t: number; born: number }; rng: ReturnType<typeof makeRng> } | null>(null);
  const law: ClusterLaw = useMemo(() => ({ g, gamma, seed: 1 }), [g, gamma]);
  const target = useMemo(() => safeSize(law), [law]);
  const exact = useMemo(() => waitingTime(law), [law]);
  const top = criticalSize(law);
  const barrier = clusterBarrier(law);

  const restart = () => {
    seed.current++;
    crowd.current = createCrowd(CROWD, seed.current);
    redraw();
  };
  const setLaw = (next: { g?: number; gamma?: number }) => {
    if (next.g !== undefined) setG(next.g);
    if (next.gamma !== undefined) {
      setGamma(next.gamma);
      points.current = [];
      job.current = null;
      setScanning(false);
    }
    restart();
  };
  const advance = (dt: number) => {
    if (crowd.current) advanceCrowd(crowd.current, law, dt * (fast ? 60 : 12));
    redraw();
  };
  useAnimationLoop(advance, running && visible && !scanning);

  const grid = useMemo(() => Array.from({ length: 46 }, (_, i) => G_LO + (i * (G_HI - G_LO)) / 45), []);
  const curves = useMemo(
    () => ({
      exact: grid.map((x): [number, number] => [x, Math.log10(waitingTime({ g: x, gamma, seed: 1 }))]),
      classical: grid.map((x): [number, number] => [x, Math.log10(classicalWaitingTime({ g: x, gamma, seed: 1 }))]),
    }),
    [grid, gamma],
  );
  const startScan = () => {
    const list = [1.1, 1, 0.9, 0.8, 0.7, 0.65, 0.6, 0.55, 0.5, 0.45, 0.4].filter((x) => waitingTime({ g: x, gamma, seed: 1 }) < PATIENCE);
    if (list.length === 0) return;
    seed.current++;
    points.current = [];
    job.current = { list, i: 0, times: [], w: { n: 1, t: 0, born: 0 }, rng: makeRng(seed.current) };
    setScanning(true);
  };
  useChunkedLoop(
    (budget) => {
      const deadline = performance.now() + budget;
      while (performance.now() < deadline) {
        const j = job.current;
        if (!j) return false;
        const l = { g: j.list[j.i], gamma, seed: 1 };
        if (!walkCluster(j.w, l, j.rng, safeSize(l), 2000)) continue;
        j.times.push(j.w.t);
        j.w = { n: 1, t: 0, born: 0 };
        if (j.times.length < WANTED) continue;
        const mean = j.times.reduce((a, b) => a + b, 0) / WANTED;
        const spread = Math.sqrt(j.times.reduce((a, b) => a + (b - mean) ** 2, 0) / (WANTED - 1) / WANTED);
        points.current.push({ g: l.g, mean, error: spread });
        j.times = [];
        j.i++;
        if (j.i >= j.list.length) {
          job.current = null;
          redraw();
          return false;
        }
      }
      redraw();
      return true;
    },
    scanning,
    { budgetMs: 10, onDone: () => setScanning(false) },
  );

  const to = Math.max(target * 1.02, 20);
  const yHigh = Math.max(2, barrier * 1.25);
  const yLow = Math.min(-1.5, clusterEnergy(to, law));
  const hillPlot = (w: number, h: number) => makePlot(w, h, [0, to], [yLow, yHigh], MARGIN);
  const hillRef = useCanvas(
    (ctx, w, h) => {
      const plot = hillPlot(w, h);
      drawAxes(ctx, plot, niceTicks(0, to, 4), niceTicks(yLow, yHigh, 4), { xLabel: 'molecules in the cluster', yLabel: 'free energy (kT)' });
      heading(ctx, plot, 'drag the top of the hill sideways');
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.axis, 1);
      if (crowd.current) drawCrowd(ctx, plot, crowd.current, law, PHASE.liquid, INK.free, to, fast ? 20 : 5);
      if (top > 1) {
        upright(ctx, plot, top, INK.exact);
        disc(ctx, plot.x(top), plot.y(barrier), 7, INK.accent);
        label(ctx, `critical size ${sig(top, 2)}`, plot.x(top) + 10, plot.y(barrier) - 12, INK.exact);
      } else label(ctx, 'no hill: anything grows', plot.left + plot.width / 2, plot.top + 14, INK.exact, 'center');
    },
    [tick, law, to, yLow, yHigh, top, barrier, fast],
  );
  const drag = useDrag((x) => {
    const el = hillRef.current;
    if (!el) return;
    const n = clamp(hillPlot(el.clientWidth, el.clientHeight).xInv(x), 1.5, 2000);
    // The supersaturation that puts the critical size there.
    const wanted = (2 * (36 * Math.PI) ** (1 / 3) * gamma) / (3 * Math.cbrt(n));
    const next = clamp(Math.round(wanted * 100) / 100, G_LO, G_HI);
    if (next !== g) setLaw({ g: next });
  });

  const c = crowd.current;
  const mean = c.hits > 0 ? c.waited / c.hits : NaN;
  const waitRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [G_LO, G_HI], [0, LOG_TOP], MARGIN);
      drawAxes(ctx, plot, [0.4, 0.6, 0.8, 1, 1.2], [0, 2, 4, 6, 8, 10, 12], { xLabel: 'supersaturation: gain per molecule (kT)', yLabel: 'mean wait for one cluster', fmtX: (v) => fixed(v, 1), fmtY: power });
      heading(ctx, plot, 'a little less push, a vastly longer wait');
      drawCurve(ctx, plot, curves.classical, INK.other, 1.5, [2, 3]);
      drawCurve(ctx, plot, curves.exact, INK.exact, 2.5, [7, 4]);
      upright(ctx, plot, g, INK.accentSoft, [], 2);
      clipped(ctx, plot, () => {
        for (const m of points.current) errorDot(ctx, plot, m.g, Math.log10(m.mean), (Math.LOG10E * m.error) / m.mean, INK.measured, 4);
        if (c.hits >= 3) errorDot(ctx, plot, g, Math.log10(mean), Math.LOG10E / Math.sqrt(c.hits), INK.accent, 4.5);
      });
    },
    [tick, curves, g],
  );

  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={hillRef} className="h-[300px] w-full cursor-ew-resize touch-none" role="img" aria-label={`Free energy of a cluster against its size, with ${CROWD} clusters wandering on it. The top is at ${sig(top, 2)} molecules.`} {...drag} />
        <canvas ref={waitRef} className="h-[300px] w-full" role="img" aria-label="Mean waiting time against supersaturation on a logarithmic scale: measured points on the exact curve." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running && !scanning} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.02)} onReset={restart}>
            <ToggleButton pressed={fast} onPressedChange={setFast}>
              Fast
            </ToggleButton>
          </SimButtons>
          <ActionButton primary onClick={startScan} disabled={scanning}>
            {scanning ? `Measuring, ${(job.current?.i ?? 0) + 1} of ${job.current?.list.length ?? 1}…` : 'Measure the wait at many pushes'}
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Supersaturation: gain per molecule, Δg" value={g} displayValue={`${fixed(g, 2)} kT`} min={G_LO} max={G_HI} step={0.01} onValueChange={(v) => setLaw({ g: v })} tone="emerald" />
          <LabeledSlider label="Surface tension: cost per unit area, γ" value={gamma} displayValue={`${fixed(gamma, 2)} kT`} min={0.3} max={0.8} step={0.01} onValueChange={(v) => setLaw({ gamma: v })} tone="orange" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(criticalRadius(g, gamma), 2)}`} label="critical radius 2γ/Δg (a molecule’s volume is 1)" tone="teal" />
          <DemoStat value={`${fixed(nucleusBarrier(g, gamma), 1)} kT`} label={`barrier 16πγ³/3Δg²; from one molecule, ${fixed(barrier, 1)}`} tone="teal" />
          <DemoStat value={c.hits > 0 ? `${sig(mean, 3)} ± ${sig(mean / Math.sqrt(c.hits), 2)}` : 'none yet'} label={`mean wait measured, from ${c.hits} that got away`} />
          <DemoStat value={sig(exact, 3)} label="mean wait, exactly" tone="teal" />
        </div>
        <DemoCallout>
          {top <= 1
            ? 'The push is so strong, or the surface so cheap, that there is no hill: every cluster grows from the start.'
            : exact > 1e5
              ? 'This hill is hopeless on our scale of time: clusters form and dissolve and form again, and none gets over. A liquid can be too cold, or too hot, for hours, and look perfectly settled.'
              : 'A small cluster is nearly all surface, so it shrinks; one past the top is mostly inside, so it grows. Nothing drives a cluster up the hill but luck, and a run of luck that long is rare: the wait grows as the exponential of the barrier.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.free}>free energy of a cluster</Key>
          <Key colour={PHASE.liquid}>clusters; a dot at the edge is one that got away</Key>
          <Key colour={INK.exact} dashed>
            exact mean wait for these rates
          </Key>
          <Key colour={INK.other} dashed>
            classical formula
          </Key>
          <Key colour={INK.measured}>measured, one standard error</Key>
          <Key colour={INK.accent}>the crowd now running</Key>
        </Legend>
        <DemoNote>
          A model, not molecules: a cluster of n gains one at the rate n<sup>2/3</sup> (its surface) and loses one at whatever rate detailed balance asks for, as Becker and Döring had it in 1935. Energies are in kT,
          the volume of a molecule is 1, and time is in units of one molecule’s first chance to be joined. A cluster “gets away” when it has come 4 kT down the far side (and at least ten molecules), and starts again from one.
          Each measured point is {WANTED} clusters; waits beyond {PATIENCE} are only calculated.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
