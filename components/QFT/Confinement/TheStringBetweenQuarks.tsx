'use client';

import React, { useMemo, useRef, useState } from 'react';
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
  advanceCreutzScan,
  advanceSu2Sim,
  creutzPoint,
  hasSignal,
  latticeSpacingFm,
  logLoopEstimate,
  loopEstimate,
  makeCreutzScan,
  makeLoopSeries,
  makeSu2Sim,
  potentialEstimate,
  recordLoops,
  su2AveragePlaquette,
  su2LoopAverages,
  su2ScalingGuide,
  su2StrongCouplingTension,
  type CreutzScan,
  type CreutzScanPoint,
  type Estimate,
  type LoopSeries,
  type Su2Sim,
} from '@/lib/qft/lattice-gauge';
import { INK, SERIES, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { errorPoint, fixed, niceTicks, plusMinus, verticalMarker } from '../Vacuum/plot';
import { Key, PanelHeading, Progress } from './shared';

/**
 * SU(2) gauge theory in four dimensions, simulated live by heat bath and
 * overrelaxation. Two lattices, one started ordered and one random, are
 * thermalised side by side; then Wilson loops are measured and turned into
 * the static potential and Creutz ratios. A scan in β reproduces the shape of
 * Creutz's 1980 figure.
 */

const SIZES = [
  { value: 6, label: '6⁴ lattice' },
  { value: 8, label: '8⁴' },
  { value: 10, label: '10⁴' },
];
const CAP: Record<number, number> = { 6: 3000, 8: 2000, 10: 1000 };
const THERMALISATION = 50;
const STRIP = 150;
const HOT = '#fb923c';
const COLD = '#38bdf8';
/** Sites updated between looks at the clock. */
const SLICE = 432;

const SCAN_BETAS = Array.from({ length: 13 }, (_, i) => Number((1.6 + 0.1 * i).toFixed(1)));
const SCAN_THERMALISATION = 30;
const SCAN_MEASUREMENTS: Record<number, number> = { 6: 200, 8: 100, 10: 40 };
const CREUTZ_X: [number, number] = [1.5, 2.9];
const CREUTZ_Y: [number, number] = [Math.log10(0.02), Math.log10(2.5)];
const CREUTZ_TICKS = [0.02, 0.05, 0.1, 0.2, 0.5, 1, 2];

interface Run {
  size: number;
  hot: Su2Sim;
  cold: Su2Sim;
  hotStrip: number[];
  coldStrip: number[];
  series: LoopSeries;
  scratch: Float64Array;
}

function createRun(size: number, beta: number, seed: number): Run {
  const dims = [size, size, size, size];
  const hot = makeSu2Sim(dims, beta, seed, 'hot');
  const cold = makeSu2Sim(dims, beta, seed + 1000, 'cold');
  const maxLen = size / 2;
  return {
    size,
    hot,
    cold,
    hotStrip: [su2AveragePlaquette(hot.lat, hot.links)],
    coldStrip: [1],
    series: makeLoopSeries(maxLen, CAP[size]),
    scratch: new Float64Array(maxLen * maxLen),
  };
}

/** The largest loop size whose Creutz ratio is well enough measured to quote. */
function bestRatio(point: CreutzScanPoint | null): number {
  if (!point) return 0;
  for (let R = point.chi.length; R >= 1; R--) {
    const chi = point.chi[R - 1];
    if (point.signal[R - 1] && chi.value > 0 && chi.error < 0.25 * chi.value) return R;
  }
  return 0;
}

function spacing(sigma: Estimate): Estimate {
  const a = latticeSpacingFm(sigma.value);
  return { value: a, error: (a * sigma.error) / (2 * sigma.value) };
}

export function TheStringBetweenQuarks() {
  const [size, setSize] = useState(6);
  const [beta, setBeta] = useState(2.3);
  const [seed, setSeed] = useState(1);
  const [playing, setPlaying] = useState(true);
  const [tick, setTick] = useState(0);
  const [time, setTime] = useState(1);

  const [scanning, setScanning] = useState(false);
  const [scanTick, setScanTick] = useState(0);
  const scanRef = useRef<CreutzScan | null>(null);

  // A new β is a new simulation: both lattices start again, one ordered and one random.
  const run = useMemo(() => createRun(size, beta, seed), [size, beta, seed]);
  const maxLen = size / 2;
  const T = Math.min(time, maxLen - 1);
  const thermalised = run.hot.updates >= THERMALISATION && run.cold.updates >= THERMALISATION;
  const full = run.series.count >= run.series.cap;

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      while (performance.now() - start < budgetMs) {
        if (run.hot.updates < THERMALISATION || run.cold.updates < THERMALISATION) {
          const coldTurn = run.cold.updates < run.hot.updates;
          const sim = coldTurn ? run.cold : run.hot;
          if (advanceSu2Sim(sim, SLICE)) {
            (coldTurn ? run.coldStrip : run.hotStrip).push(su2AveragePlaquette(sim.lat, sim.links));
          }
        } else if (run.series.count < run.series.cap) {
          if (advanceSu2Sim(run.hot, SLICE)) {
            const loops = su2LoopAverages(run.hot.lat, run.hot.links, maxLen, run.scratch);
            recordLoops(run.series, loops);
            if (run.hotStrip.length <= STRIP) run.hotStrip.push(loops[0]);
          }
        } else {
          break;
        }
      }
      setTick((t) => t + 1);
      if (run.series.count >= run.series.cap) {
        setPlaying(false);
        return false;
      }
    },
    playing && !full && !scanning,
    { budgetMs: 9 },
  );

  useChunkedLoop(
    (budgetMs) => {
      const scan = scanRef.current;
      if (!scan) return false;
      const start = performance.now();
      let done = false;
      while (!done && performance.now() - start < budgetMs) done = advanceCreutzScan(scan, SLICE);
      setScanTick((t) => t + 1);
      if (done) return false;
    },
    scanning,
    { budgetMs: 9, onDone: () => setScanning(false) },
  );

  const restart = (next: { size?: number; beta?: number; seed?: number }) => {
    if (next.size !== undefined && next.size !== size) {
      setSize(next.size);
      scanRef.current = null;
      setScanning(false);
      setScanTick((t) => t + 1);
    }
    if (next.beta !== undefined) setBeta(next.beta);
    if (next.seed !== undefined) setSeed(next.seed);
    setPlaying(true);
    setTick((t) => t + 1);
  };

  const startScan = () => {
    scanRef.current = makeCreutzScan({
      dims: [size, size, size, size],
      betas: SCAN_BETAS,
      thermalisation: SCAN_THERMALISATION,
      measurements: SCAN_MEASUREMENTS[size],
      maxLen,
      seed: 200 + seed,
    });
    setScanning(true);
    setScanTick((t) => t + 1);
  };

  // --- What the live run has measured so far --------------------------------

  const statsKey = playing ? Math.floor(tick / 15) : tick;
  const stats = useMemo(() => {
    const { series } = run;
    if (series.count < 8) return null;
    const point = creutzPoint(series, beta);
    const table: { minusLog: Estimate; clear: boolean }[][] = [];
    for (let R = 1; R <= maxLen; R++) {
      const row: { minusLog: Estimate; clear: boolean }[] = [];
      for (let t = 1; t <= maxLen; t++) {
        row.push({ minusLog: logLoopEstimate(series, R, t), clear: hasSignal(loopEstimate(series, R, t)) });
      }
      table.push(row);
    }
    const potential: (Estimate | null)[] = [];
    for (let R = 1; R <= maxLen; R++) {
      const v = potentialEstimate(series, R, T);
      const clear = hasSignal(loopEstimate(series, R, T + 1)) && Number.isFinite(v.value) && v.error < 0.5;
      potential.push(clear ? v : null);
    }
    return { point, table, potential };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, statsKey, T]);

  const best = bestRatio(stats?.point ?? null);
  const sigma = best && stats ? stats.point.chi[best - 1] : null;
  const a = sigma ? spacing(sigma) : null;

  // --- Canvases -------------------------------------------------------------

  const stripRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, STRIP], [0, 1], { left: 44, right: 12, top: 28, bottom: 38 });
      drawAxes(ctx, plot, [0, 50, 100, 150], [0, 0.25, 0.5, 0.75, 1], {
        xLabel: 'updates (one heat-bath pass and one overrelaxation pass each)',
        fmtY: (v) => fixed(v, 2),
      });
      verticalMarker(ctx, plot, THERMALISATION, INK.open);
      label(ctx, 'measuring starts', plot.x(THERMALISATION) + 5, plot.top + plot.height - 10, INK.open);
      drawCurve(ctx, plot, run.coldStrip.map((p, i) => [i, p] as [number, number]), COLD, 1.75);
      const head = run.hotStrip.slice(0, THERMALISATION + 1);
      drawCurve(ctx, plot, head.map((p, i) => [i, p] as [number, number]), HOT, 1.75);
      drawCurve(
        ctx,
        plot,
        run.hotStrip.slice(THERMALISATION).map((p, i) => [THERMALISATION + i, p] as [number, number]),
        INK.sampled,
        1.5,
      );
      label(ctx, 'ordered start', plot.left + 26, plot.y(0.93), COLD);
      label(ctx, 'random start', plot.left + 26, plot.y(0.07), HOT);
      label(ctx, 'average plaquette ⟨½ Tr U_p⟩ as the simulation runs', plot.left + 2, 13, INK.text);
    },
    [run, tick],
  );

  const potentialRef = useCanvas(
    (ctx, width, height) => {
      const values = stats ? stats.potential : [];
      let top = 1;
      for (const v of values) if (v) top = Math.max(top, v.value + v.error);
      top *= 1.2;
      const plot = makePlot(width, height, [0, maxLen + 0.5], [0, top], { left: 44, right: 12, top: 28, bottom: 38 });
      drawAxes(ctx, plot, Array.from({ length: maxLen + 1 }, (_, i) => i), niceTicks(0, top, 4), {
        xLabel: 'separation R of the static pair (lattice units)',
        fmtY: (v) => fixed(v, 1),
      });
      // A line with the slope of the fitted string tension, through the last clear point.
      let last = 0;
      values.forEach((v, i) => {
        if (v) last = i + 1;
      });
      if (sigma && last > 0) {
        const v0 = values[last - 1]!.value;
        drawCurve(
          ctx,
          plot,
          [
            [0, v0 - sigma.value * last],
            [maxLen + 0.5, v0 + sigma.value * (maxLen + 0.5 - last)],
          ],
          INK.open,
          1.25,
          [5, 4],
        );
        label(ctx, `slope a²σ = ${fixed(sigma.value, 2)}`, plot.left + plot.width - 4, plot.top + plot.height - 12, INK.open, 'right');
      }
      values.forEach((v, i) => {
        if (v) errorPoint(ctx, plot, i + 1, v.value, v.value - v.error, v.value + v.error, INK.sampled, 3);
      });
      const lost = values.flatMap((v, i) => (v ? [] : [i + 1]));
      if (stats && lost.length) {
        label(ctx, `R = ${lost.join(', ')}: lost in the noise`, plot.left + plot.width - 4, plot.top + 10, INK.dim, 'right');
      }
      label(ctx, `static potential V(R) from loops of height ${T} and ${T + 1}`, plot.left + 2, 13, INK.sampled);
    },
    [stats, sigma, maxLen, T],
  );

  const scan = scanRef.current;
  const scanResults = useMemo(
    () => (scan ? scan.results.flatMap((r) => (r ? [r] : [])) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scan, scanTick],
  );

  const creutzRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, CREUTZ_X, CREUTZ_Y, { left: 48, right: 14, top: 28, bottom: 40 });
      drawAxes(ctx, plot, [1.6, 1.8, 2.0, 2.2, 2.4, 2.6, 2.8], CREUTZ_TICKS.map(Math.log10), {
        xLabel: 'β = 4/g²',
        fmtX: (v) => fixed(v, 1),
        fmtY: (v) => String(Number((10 ** v).toPrecision(1))),
      });
      const curve = (f: (b: number) => number) =>
        Array.from({ length: 141 }, (_, i) => {
          const b = CREUTZ_X[0] + (i / 140) * (CREUTZ_X[1] - CREUTZ_X[0]);
          return [b, Math.log10(f(b))] as [number, number];
        });
      drawCurve(ctx, plot, curve(su2StrongCouplingTension), INK.exact, 1.75);
      label(ctx, 'strong coupling: −ln(β/4)', plot.x(2.05), plot.y(Math.log10(su2StrongCouplingTension(2.05))) - 12, INK.exact);
      drawCurve(ctx, plot, curve(su2ScalingGuide), INK.open, 1.5, [6, 4]);
      label(ctx, 'asymptotic freedom:', plot.x(2.02), plot.y(Math.log10(0.05)), INK.open, 'right');
      label(ctx, 'expected slope', plot.x(2.02), plot.y(Math.log10(0.05)) + 14, INK.open, 'right');
      verticalMarker(ctx, plot, beta, INK.accent, []);

      const draw = (point: CreutzScanPoint, live: boolean) => {
        for (let R = 1; R <= point.chi.length; R++) {
          const { value, error } = point.chi[R - 1];
          if (!point.signal[R - 1] || !(value > 0) || !(error < 0.5 * value)) continue;
          const colour = SERIES[R - 1];
          const y = Math.log10(value);
          errorPoint(ctx, plot, point.beta, y, Math.log10(value - error), Math.log10(value + error), colour, live ? 2 : 2.6);
          if (live) {
            ctx.strokeStyle = INK.text;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.arc(plot.x(point.beta), plot.y(y), 5.5, 0, 2 * Math.PI);
            ctx.stroke();
          }
        }
      };
      for (const point of scanResults) draw(point, false);
      if (stats) draw(stats.point, true);
      label(ctx, 'Creutz ratios χ(R, R) against β (logarithmic scale)', plot.left + 2, 13, INK.text);
    },
    [scanResults, stats, beta],
  );

  const scanProgress = scan ? scan.work / scan.totalWork : 0;
  const strong = su2StrongCouplingTension(beta);
  const tableTop = stats ? Math.max(1, ...stats.table.flat().map((c) => (c.clear ? c.minusLog.value : 0))) : 1;

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={stripRef}
          className="h-[260px] w-full"
          role="img"
          aria-label="The average plaquette against the number of updates for a lattice started ordered and one started random; the two curves meet"
        />
        <canvas
          ref={potentialRef}
          className="h-[260px] w-full"
          role="img"
          aria-label={`The static potential between two charges against their separation at beta ${fixed(beta, 2)}, with error bars; it rises with distance`}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (full) restart({ seed: seed + 1 });
              else setPlaying((p) => !p);
            }}
            disabled={scanning}
          >
            {playing && !full ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton onClick={() => restart({ seed: seed + 1 })} disabled={scanning}>
            New run
          </ActionButton>
          <OptionGroup options={SIZES} value={size} onValueChange={(value) => restart({ size: value })} aria-label="Lattice size" />
          <OptionGroup
            options={Array.from({ length: maxLen - 1 }, (_, i) => ({ value: i + 1, label: `Loop heights ${i + 1} and ${i + 2}` }))}
            value={T}
            onValueChange={setTime}
            aria-label="Which pair of loop heights the potential is read from"
          />
        </div>

        <LabeledSlider
          label="Coupling β = 4/g² (raising β weakens the coupling and shrinks the lattice spacing)"
          value={beta}
          displayValue={`β = ${fixed(beta, 2)}`}
          min={1.6}
          max={2.8}
          step={0.05}
          onValueChange={(value) => restart({ beta: value })}
          disabled={scanning}
        />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={
              thermalised
                ? run.series.count.toLocaleString('en-US')
                : `${Math.min(run.hot.updates, run.cold.updates)} / ${THERMALISATION}`
            }
            label={
              thermalised
                ? `configurations measured (cap ${CAP[size].toLocaleString('en-US')})`
                : 'thermalising both lattices; nothing is measured yet'
            }
          />
          <DemoStat
            value={stats ? plusMinus(stats.point.plaquette.value, stats.point.plaquette.error, 4) : '—'}
            label="average plaquette ⟨½ Tr U_p⟩"
          />
          <DemoStat
            value={sigma ? plusMinus(sigma.value, sigma.error, 3) : '—'}
            label={
              sigma
                ? `string tension a²σ from χ(${best}, ${best}); strong coupling would give ${fixed(strong, 3)}`
                : 'string tension a²σ: waiting for a clear Creutz ratio'
            }
          />
          <DemoStat
            value={a ? `${plusMinus(a.value, a.error, 3)} fm` : '—'}
            label="lattice spacing a, if √σ = 440 MeV"
            tone="teal"
          />
        </div>

        <DemoCallout tone="violet">
          {a && sigma ? (
            <>
              In physical units: the lattice measures a²σ = {fixed(sigma.value, 3)}, a pure number. Setting √σ to its
              phenomenological value of 440 MeV gives a = √(a²σ) × 197.3 MeV·fm / 440 MeV ≈ {fixed(a.value, 2)} fm, so
              this {size}⁴ lattice is about {fixed(size * a.value, 1)} fm across (a proton’s charge radius is about
              0.84 fm). Raise β and the same calculation gives a smaller spacing: that is how the continuum limit is
              taken, at the price of a physically smaller box.
            </>
          ) : (
            <>
              Two lattices, one started with every link equal to the identity and one with every link random, are
              being updated side by side. When their plaquettes agree, the starting point has been forgotten and
              measurements begin.
            </>
          )}
        </DemoCallout>
      </DemoControls>

      <PanelHeading step="Loops" title="−ln⟨W(R, T)⟩ for every loop on the lattice">
        A Wilson loop is the trace of the product of the links round an R × T rectangle, averaged over every position
        and orientation. For an area law this table grows like R × T; where the average is within three standard
        errors of zero, the entry says so.
      </PanelHeading>
      <div className="overflow-x-auto px-4 pb-4">
        <table className="w-full min-w-[420px] border-collapse text-right font-mono text-xs tabular-nums">
          <thead>
            <tr className="text-muted-foreground">
              <th className="px-2 py-1 text-left font-normal">R \ T</th>
              {Array.from({ length: maxLen }, (_, t) => (
                <th key={t} className="px-2 py-1 font-normal">
                  {t + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: maxLen }, (_, r) => (
              <tr key={r} className="border-t border-border/60">
                <th className="px-2 py-1 text-left font-normal text-muted-foreground">{r + 1}</th>
                {Array.from({ length: maxLen }, (_, t) => {
                  const cell = stats?.table[r][t];
                  const shade = cell?.clear ? Math.min(1, cell.minusLog.value / tableTop) : 0;
                  return (
                    <td
                      key={t}
                      className="px-2 py-1"
                      style={{ background: `rgba(163, 230, 53, ${(0.28 * shade).toFixed(3)})` }}
                    >
                      {!cell ? (
                        '—'
                      ) : cell.clear ? (
                        plusMinus(cell.minusLog.value, cell.minusLog.error, 3)
                      ) : (
                        <span className="text-muted-foreground">noise</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <PanelHeading step="Scan" title="From strong coupling to asymptotic freedom">
        A fresh simulation visits {SCAN_BETAS.length} values of β on the {size}⁴ lattice and plots the Creutz ratio
        χ(R, R) for each loop size that has a clear signal. The ringed points are the live run above. At small β the
        ratios follow the strong-coupling curve; near β ≈ 2.2 they leave it and fall steeply, larger loops first.
      </PanelHeading>
      <div style={{ background: INK.background }}>
        <canvas
          ref={creutzRef}
          className="h-[340px] w-full"
          role="img"
          aria-label="Creutz ratios against beta on a logarithmic scale: they follow the strong-coupling curve at small beta and bend down towards the asymptotic-freedom slope at larger beta"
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
            {Array.from({ length: maxLen }, (_, i) => (
              <Key key={i} colour={SERIES[i]}>
                χ({i + 1}, {i + 1})
              </Key>
            ))}
            <Key colour={INK.exact}>strong coupling</Key>
            <Key colour={INK.open} dashed>
              expected slope
            </Key>
          </span>
        </div>

        {scanResults.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] border-collapse text-right font-mono text-xs tabular-nums">
              <thead>
                <tr className="text-muted-foreground">
                  <th className="px-2 py-1 text-left font-normal">β</th>
                  {Array.from({ length: maxLen }, (_, i) => (
                    <th key={i} className="px-2 py-1 font-normal">
                      χ({i + 1}, {i + 1})
                    </th>
                  ))}
                  <th className="px-2 py-1 font-normal">a (fm)</th>
                </tr>
              </thead>
              <tbody>
                {scanResults.map((point) => {
                  const R = bestRatio(point);
                  return (
                    <tr key={point.beta} className="border-t border-border/60">
                      <th className="px-2 py-1 text-left font-normal text-muted-foreground">{fixed(point.beta, 1)}</th>
                      {point.chi.map((chi, i) => (
                        <td key={i} className="px-2 py-1">
                          {point.signal[i] && chi.error < 0.5 * chi.value ? (
                            plusMinus(chi.value, chi.error, 3)
                          ) : (
                            <span className="text-muted-foreground">noise</span>
                          )}
                        </td>
                      ))}
                      <td className="px-2 py-1">{R ? fixed(spacing(point.chi[R - 1]).value, 2) : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <DemoNote>
          Lattice units (spacing a = 1) and ħ = c = 1. The gauge group is SU(2), each link a 2 × 2 unitary matrix
          stored as a unit quaternion, with Wilson’s action S = β Σ (1 − ½ Tr U<sub>p</sub>). Orange and blue are the
          random and ordered starts; lime is measured, with one-standard-error bars from a jackknife over 20 bins;
          emerald is the leading term of the strong-coupling expansion; the dashed grey lines are guides, not fits.
          The asymptotic-freedom guide has the two-loop slope, and its height is one free constant, set here to
          Creutz’s 1980 estimate Λ ≈ 0.013 √σ. The first {THERMALISATION} updates are discarded. A Creutz ratio is
          quoted as the string tension only when its error is under a quarter of its value, and the largest such
          loop is used; ratios of small loops overestimate σ, because they also feel the short-distance Coulomb
          force. The spacing column uses each row’s largest clear ratio. The scan discards {SCAN_THERMALISATION}{' '}
          updates and measures {SCAN_MEASUREMENTS[size]} at each β. On a laptop the 6⁴ lattice gives its first
          numbers in under a second and its scan takes about six seconds; the 8⁴ and 10⁴ scans take about thirteen,
          with fewer measurements at each β, and a phone is several times slower. What is missing: the lattice is small, large loops drown
          in noise that no amount of patience at this size will beat, the charges are static sources with no quark
          fields in the simulation, and the group is SU(2), not the SU(3) of the strong force.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
