'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  advancePolyakovScan,
  advanceSu2Sim,
  makePolyakovScan,
  makeSu2Sim,
  polyakovSummary,
  su2PolyakovLoops,
  type Estimate,
  type PolyakovScan,
  type PolyakovSummary,
  type Su2Sim,
} from '@/lib/qft/lattice-gauge';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { fixed, niceTicks, paintField, plusMinus } from '../Vacuum/plot';
import { Key, PanelHeading, Progress, ScanPlot, type ScanSeries } from './shared';

/**
 * SU(2) gauge theory at finite temperature: a lattice only N_t sites long in
 * Euclidean time. The Polyakov loop, drawn site by site and averaged over
 * space, is zero in the confined phase and settles at ± a finite value in the
 * deconfined one; a scan in β locates the transition.
 */

const SPATIAL = [
  { value: 8, label: '8³ in space' },
  { value: 12, label: '12³' },
];
const TIMES = [
  { value: 2, label: 'N_t = 2' },
  { value: 3, label: 'N_t = 3' },
  { value: 4, label: 'N_t = 4' },
];
/**
 * Roughly where the transition sits for each N_t, read off this demo's own
 * scans. Used only to place the slider and the scan window, never displayed.
 */
const TRANSITION_GUIDE: Record<number, number> = { 2: 1.88, 3: 2.18, 4: 2.3 };

const THERMALISATION = 100;
const MEASUREMENT_CAP = 20_000;
const STRIP_POINTS = 400;
const HISTOGRAM_BINS = 61;
const RANGE = 0.8;
const SLICE = 512;

const SCAN_POINTS = 13;
const SCAN_STEP = 0.05;
/** Site visits a scan may spend at each β; larger lattices get fewer updates. */
const SCAN_BUDGET = 1.4e6;

interface Sim {
  sim: Su2Sim;
  ns: number;
  local: Float64Array;
  series: Float64Array;
  count: number;
  discard: number;
  counts: number[];
  strip: number[];
  current: number;
}

function createSim(ns: number, nt: number, beta: number, seed: number): Sim {
  const sim = makeSu2Sim([ns, ns, ns, nt], beta, seed, 'hot');
  const local = new Float64Array(ns * ns * ns);
  return {
    sim,
    ns,
    local,
    series: new Float64Array(MEASUREMENT_CAP),
    count: 0,
    discard: THERMALISATION,
    counts: new Array<number>(HISTOGRAM_BINS).fill(0),
    strip: [],
    current: su2PolyakovLoops(sim.lat, sim.links, local),
  };
}

function resetStatistics(s: Sim) {
  s.count = 0;
  s.discard = THERMALISATION;
  s.counts.fill(0);
}

function scanBetas(nt: number): number[] {
  const centre = TRANSITION_GUIDE[nt];
  return Array.from({ length: SCAN_POINTS }, (_, i) =>
    Number((centre + (i - (SCAN_POINTS - 1) / 2) * SCAN_STEP).toFixed(3)),
  );
}

function scanUpdates(ns: number, nt: number): { thermalisation: number; measurements: number } {
  const updates = Math.max(200, Math.min(1500, Math.round(SCAN_BUDGET / (2 * ns ** 3 * nt))));
  const thermalisation = Math.round(updates / 6);
  return { thermalisation, measurements: updates - thermalisation };
}

export function MeltingTheString() {
  const [ns, setNs] = useState(8);
  const [nt, setNt] = useState(2);
  const [beta, setBeta] = useState(2.05);
  const [seed, setSeed] = useState(5);
  const [playing, setPlaying] = useState(true);
  const [tick, setTick] = useState(0);

  const [scanning, setScanning] = useState(false);
  const [scanTick, setScanTick] = useState(0);
  const scanRef = useRef<PolyakovScan | null>(null);

  // The configuration survives changes of β; a new lattice shape or a reset rebuilds it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const s = useMemo(() => createSim(ns, nt, beta, seed), [ns, nt, seed]);
  const full = s.count >= MEASUREMENT_CAP;
  const spatialVolume = ns ** 3;

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      s.sim.beta = beta;
      while (performance.now() - start < budgetMs && s.count < MEASUREMENT_CAP) {
        if (!advanceSu2Sim(s.sim, SLICE)) continue;
        const P = su2PolyakovLoops(s.sim.lat, s.sim.links, s.local);
        s.current = P;
        if (s.discard > 0) {
          s.discard--;
        } else {
          s.series[s.count++] = P;
          const bin = Math.floor(((P + RANGE) / (2 * RANGE)) * HISTOGRAM_BINS);
          if (bin >= 0 && bin < HISTOGRAM_BINS) s.counts[bin]++;
        }
      }
      s.strip.push(s.current);
      if (s.strip.length > STRIP_POINTS) s.strip.shift();
      setTick((t) => t + 1);
      if (s.count >= MEASUREMENT_CAP) {
        setPlaying(false);
        return false;
      }
    },
    playing && !full && !scanning,
    { budgetMs: 7 },
  );

  useChunkedLoop(
    (budgetMs) => {
      const scan = scanRef.current;
      if (!scan) return false;
      const start = performance.now();
      let done = false;
      while (!done && performance.now() - start < budgetMs) done = advancePolyakovScan(scan, SLICE);
      setScanTick((t) => t + 1);
      if (done) return false;
    },
    scanning,
    { budgetMs: 9, onDone: () => setScanning(false) },
  );

  const dropScan = () => {
    scanRef.current = null;
    setScanning(false);
    setScanTick((t) => t + 1);
  };

  const changeBeta = (value: number) => {
    setBeta(value);
    resetStatistics(s);
    setTick((t) => t + 1);
  };

  const changeShape = (next: { ns?: number; nt?: number }) => {
    if (next.ns !== undefined) setNs(next.ns);
    if (next.nt !== undefined && next.nt !== nt) {
      setNt(next.nt);
      // Keep the slider the same distance above the new transition.
      setBeta(Number((TRANSITION_GUIDE[next.nt] + 0.17).toFixed(2)));
    }
    dropScan();
    setPlaying(true);
  };

  const startScan = () => {
    scanRef.current = makePolyakovScan({
      dims: [ns, ns, ns, nt],
      betas: scanBetas(nt),
      ...scanUpdates(ns, nt),
      seed: 300 + seed,
    });
    setScanning(true);
    setScanTick((t) => t + 1);
  };

  const statsKey = playing ? Math.floor(tick / 12) : tick;
  const summary: PolyakovSummary | null = useMemo(
    () => (s.count >= 40 ? polyakovSummary(s.series.subarray(0, s.count), spatialVolume) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s, statsKey],
  );

  // --- Canvases -------------------------------------------------------------

  const fieldRef = useCanvas(
    (ctx, width, height) => {
      const side = Math.min(width, height);
      const x0 = (width - side) / 2;
      const y0 = (height - side) / 2;
      // One slice (z = 0) of the local Polyakov loop.
      paintField(ctx, s.local.subarray(0, ns * ns), ns, x0, y0, side, 1);
      label(ctx, `space average P = ${fixed(s.current, 3)}`, x0 + 8, y0 + 14, INK.text);
      label(ctx, `update ${s.sim.updates.toLocaleString('en-US')}`, x0 + side - 8, y0 + 14, INK.dim, 'right');
      label(ctx, 'Polyakov loop at each point of one slice of space', x0 + 8, y0 + side - 12, INK.dim);
    },
    [s, tick],
  );

  const stripRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, STRIP_POINTS - 1], [-RANGE, RANGE], { left: 44, right: 12, top: 26, bottom: 14 });
      drawAxes(ctx, plot, [], niceTicks(-RANGE, RANGE, 4), { fmtY: (v) => fixed(v, 1) });
      drawCurve(ctx, plot, [[0, 0], [STRIP_POINTS - 1, 0]], INK.axis, 1);
      const offset = STRIP_POINTS - s.strip.length;
      drawCurve(ctx, plot, s.strip.map((P, i) => [offset + i, P] as [number, number]), INK.sampled, 1.5);
      label(ctx, 'space-averaged Polyakov loop, frame by frame (newest on the right)', plot.left + 2, 11, INK.sampled);
    },
    [s, tick],
  );

  const histogramRef = useCanvas(
    (ctx, width, height) => {
      const peak = Math.max(1, ...s.counts);
      const plot = makePlot(width, height, [-RANGE, RANGE], [0, peak * 1.15], { left: 44, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(-RANGE, RANGE, 4), [], { xLabel: 'space-averaged Polyakov loop P', fmtX: (v) => fixed(v, 1) });
      const binWidth = (2 * RANGE) / HISTOGRAM_BINS;
      ctx.fillStyle = INK.sampled;
      s.counts.forEach((c, i) => {
        if (!c) return;
        const x = plot.x(-RANGE + i * binWidth);
        const y = plot.y(c);
        ctx.fillRect(x + 0.5, y, plot.width / HISTOGRAM_BINS - 1, plot.top + plot.height - y);
      });
      label(ctx, `how often each value occurred (${s.count.toLocaleString('en-US')} updates)`, plot.left + 2, 11, INK.sampled);
    },
    [s, tick],
  );

  // --- The scan ---------------------------------------------------------------

  const scan = scanRef.current;
  const scanSeries = useMemo(() => {
    const pick = (f: (r: PolyakovSummary) => Estimate): ScanSeries[] => [
      {
        colour: INK.sampled,
        points: scan ? scan.results.flatMap((r, i) => (r ? [{ x: scan.config.betas[i], estimate: f(r) }] : [])) : [],
      },
    ];
    return { absP: pick((r) => r.absP), chi: pick((r) => r.susceptibility) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scan, scanTick]);
  const scanWindow = useMemo<[number, number]>(() => {
    const betas = scanBetas(nt);
    return [betas[0] - 0.03, betas[betas.length - 1] + 0.03];
  }, [nt]);
  const scanProgress = scan ? scan.work / scan.totalWork : 0;
  const peak = useMemo(() => {
    if (!scan || !scan.done) return null;
    let bestIndex = 0;
    scan.results.forEach((r, i) => {
      if (r && r.susceptibility.value > (scan.results[bestIndex]?.susceptibility.value ?? -Infinity)) bestIndex = i;
    });
    return scan.config.betas[bestIndex];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scan, scanTick]);
  const plan = scanUpdates(ns, nt);

  const absP = summary?.absP.value ?? NaN;
  const phase = !summary ? 'waiting' : absP < 0.1 ? 'confined' : absP > 0.25 ? 'deconfined' : 'critical';

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={fieldRef}
          className="h-[320px] w-full sm:h-[400px]"
          role="img"
          aria-label={`The Polyakov loop on one ${ns} by ${ns} slice of space at beta ${fixed(beta, 2)} with ${nt} sites in the time direction; its average over space is ${fixed(s.current, 3)}`}
        />
        <div className="grid">
          <canvas
            ref={stripRef}
            className="h-[170px] w-full"
            role="img"
            aria-label="Strip chart of the space-averaged Polyakov loop as the simulation runs"
          />
          <canvas
            ref={histogramRef}
            className="h-[230px] w-full"
            role="img"
            aria-label={`Histogram of the space-averaged Polyakov loop over ${s.count} updates: one peak at zero when confined, two peaks when deconfined`}
          />
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (full) resetStatistics(s);
              setPlaying((p) => full || !p);
            }}
            disabled={scanning}
          >
            {playing && !full ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((v) => v + 1);
              setPlaying(true);
              setTick((t) => t + 1);
            }}
            disabled={scanning}
          >
            New run
          </ActionButton>
          <OptionGroup options={TIMES} value={nt} onValueChange={(value) => changeShape({ nt: value })} aria-label="Number of sites in the time direction" />
          <OptionGroup options={SPATIAL} value={ns} onValueChange={(value) => changeShape({ ns: value })} aria-label="Spatial lattice size" />
        </div>

        <LabeledSlider
          label="Coupling β (raising β shrinks the spacing a, and so raises the temperature 1/(N_t a))"
          value={beta}
          displayValue={`β = ${fixed(beta, 2)}`}
          min={1.4}
          max={2.8}
          step={0.01}
          onValueChange={changeBeta}
          disabled={scanning}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={summary ? plusMinus(summary.absP.value, summary.absP.error, 3) : '—'} label="⟨|P|⟩, measured" />
          <DemoStat
            value={summary ? plusMinus(summary.susceptibility.value, summary.susceptibility.error, 2) : '—'}
            label="susceptibility χ = V(⟨P²⟩ − ⟨|P|⟩²)"
          />
          <DemoStat value={`1/(${nt}a)`} label="temperature: the lattice is this short in time" tone="rose" />
          <DemoStat
            value={s.discard > 0 ? `${s.discard} to discard` : s.count.toLocaleString('en-US')}
            label={
              s.discard > 0
                ? `thermalising: the first ${THERMALISATION} updates are thrown away`
                : `updates measured (cap ${MEASUREMENT_CAP.toLocaleString('en-US')})`
            }
          />
        </div>

        <DemoCallout tone="violet">
          The average of the Polyakov loop is e<sup>−F/T</sup>, where F is the free energy of one isolated static
          quark.{' '}
          {phase === 'confined' &&
            'Here it fluctuates round zero: amber and blue patches cancel, the histogram has one peak, and a lone quark costs infinite free energy. This is the confined phase.'}
          {phase === 'critical' &&
            'Here the lattice is close to the transition: patches of every size come and go, and the average wanders widely.'}
          {phase === 'deconfined' &&
            'Here one colour has taken over and the loop sits at a non-zero value: a lone quark costs a finite free energy. This is the deconfined phase. Nothing chose the sign; on a lattice this small the average sometimes crosses to the other one, which fills in the second peak.'}
          {phase === 'waiting' && 'Measurements are starting.'}
        </DemoCallout>
      </DemoControls>

      <PanelHeading step="Scan" title="Sweep β across the transition">
        A fresh simulation of the {ns}³ × {nt} lattice visits {SCAN_POINTS} values of β, {plan.thermalisation +
          plan.measurements}{' '}
        updates at each. The transition is where ⟨|P|⟩ rises and the susceptibility peaks. The violet line is the
        slider.
      </PanelHeading>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <ScanPlot
          title="order parameter ⟨|P|⟩"
          xLabel="β"
          series={scanSeries.absP}
          xRange={scanWindow}
          marker={beta}
          ariaLabel="The average size of the Polyakov loop against beta; it rises from near zero at the transition"
        />
        <ScanPlot
          title="susceptibility χ"
          xLabel="β"
          series={scanSeries.chi}
          xRange={scanWindow}
          marker={beta}
          ariaLabel="The susceptibility of the Polyakov loop against beta; it peaks at the transition"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton primary onClick={startScan} disabled={scanning}>
            {scan && !scanning ? 'Scan again' : 'Scan'}
          </ActionButton>
          {scanning && <ActionButton onClick={() => setScanning(false)}>Stop</ActionButton>}
          <Progress fraction={scanProgress} idle={scan ? undefined : 'not run yet'} name="Scan progress" />
          <span className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <Key colour={INK.sampled}>measured, with error bars</Key>
            {peak !== null && (
              <span>
                susceptibility peaks at β ≈ {fixed(peak, 2)} (grid step {SCAN_STEP})
              </span>
            )}
          </span>
        </div>

        <DemoCallout tone="rose">
          In the real world: QCD with its quarks has no sharp transition but a smooth crossover, at a temperature of
          about 155 MeV, which is about 1.8 × 10<sup>12</sup> kelvin (155 MeV divided by Boltzmann’s constant, 8.617 ×
          10<sup>−11</sup> MeV per kelvin). Heavy-ion collisions at RHIC and at the LHC reach it.
        </DemoCallout>

        <DemoNote>
          Lattice units (spacing a = 1) and ħ = c = k<sub>B</sub> = 1. SU(2) gauge theory with Wilson’s action on a
          lattice with N<sub>t</sub> sites in Euclidean time, which describes the temperature T = 1/(N<sub>t</sub>a).
          The Polyakov loop at a point of space is half the trace of the product of the time-like links through it;
          amber is positive, sky blue negative. Lime is measured, with one-standard-error bars from 20 bins (a
          jackknife for χ). The pictures are draws from the probability distribution e<sup>−S</sup>, and the strip
          chart runs in simulation steps, not in physical time. Each update is a heat-bath pass and an
          overrelaxation pass; the first {THERMALISATION} after any change of β are discarded. Near the transition
          successive configurations are strongly correlated, so the errors there are large and somewhat
          underestimated. This is a theory with no quarks, the group is SU(2), and the lattices are small: the
          transition is rounded here and would be sharp only in infinite volume.
        </DemoNote>
      </DemoControls>

      <div className="border-t p-4">
        <div className="rounded-lg border border-dashed p-4" style={{ borderColor: INK.open }}>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Open problem · Clay Mathematics Institute, 2000
          </p>
          <h4 className="mt-1 text-base font-semibold text-foreground">Yang–Mills existence and mass gap</h4>
          <p className="mt-2 text-sm text-foreground">
            Prove that for any compact simple gauge group G, a quantum Yang–Mills theory exists on four-dimensional
            spacetime and has a mass gap Δ &gt; 0: every excitation above the vacuum has energy at least Δ.
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>
              <span className="text-foreground">Status: unproved.</span> The official problem description is by
              Arthur Jaffe and Edward Witten, and the prize is one million dollars.
            </li>
            <li>
              <span className="text-foreground">What simulations show:</span> in SU(3) gauge theory without quarks
              the lightest state is a glueball with a mass of about 1.6 to 1.7 GeV (Colin Morningstar and Michael
              Peardon, 1999). That is numerical evidence for a gap, from lattices of finite size and spacing.
            </li>
            <li>
              <span className="text-foreground">What is missing:</span> a proof of the gap, and before that a proof
              that the continuum limit of the lattice theory exists at all. Every plot on this page is on the
              numerical side of that line.
            </li>
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            See also:{' '}
            <Link href="/quantum-field-theory/what-is-a-quantum-field-theory" className="text-primary underline underline-offset-2">
              What Is a Quantum Field Theory?
            </Link>
          </p>
        </div>
      </div>
    </DemoFrame>
  );
}
