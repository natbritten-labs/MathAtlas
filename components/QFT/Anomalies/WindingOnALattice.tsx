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
import { makeRng, meanAndError, type Rng } from '@/lib/qft/numerics';
import {
  chargeDistribution,
  deform,
  gaugeTransform,
  integerCharge,
  integratedAutocorrelation,
  makeGaugeField,
  maxPlaquetteAngle,
  metropolisSweepU1,
  plaquetteAngles,
  plaquetteSusceptibility,
  randomGaugeFunction,
  roughDeformation,
  safeLinkChange,
  smoothDeformation,
  topologicalCharge,
  uniformFlux,
  wrapAngle,
  type Autocorrelation,
  type GaugeField,
} from '@/lib/qft/topology';
import {
  INK,
  drawAxes,
  drawCurve,
  disc,
  fieldColour,
  label,
  makePlot,
  phaseColour,
  pointerPos,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { errorPoint, fixed, niceTicks, plusMinus, pull, sig, verticalMarker } from '../Vacuum/plot';

/**
 * A U(1) gauge field on a torus. The reader builds a field of chosen winding
 * number, roughens it until the integer jumps, and paints gauge
 * transformations that change every link and nothing else. Beside it a
 * Metropolis simulation samples fields at coupling β: its charge history, the
 * histogram of Q against the exact distribution, ⟨Q²⟩/V against the exact
 * value, and the autocorrelation time of Q climbing as β grows.
 */

const SIZES = [8, 12, 16, 24].map((value) => ({ value, label: `${value} × ${value}` }));
const VIEWS = [
  { value: 'build' as const, label: 'The field you build' },
  { value: 'sampled' as const, label: 'The Monte Carlo field' },
];
const THERMALISE = 200;
const INITIAL_SWEEPS = 4000;
const SWEEP_CAP = 40000;
const SCAN_L = 12;
const SCAN_BETAS = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
const SCAN_SWEEPS = 16000;
const PAINT_STEP = 0.9;

interface Sim {
  g: GaugeField;
  rng: Rng;
  warm: number;
  q: number[];
  changes: number;
}

function createSim(L: number, seed: number): Sim {
  return { g: makeGaugeField(L), rng: makeRng(seed), warm: 0, q: [], changes: 0 };
}

interface ScanPoint {
  beta: number;
  auto: Autocorrelation;
  changes: number;
}

interface Scan {
  index: number;
  sim: Sim;
  points: ScanPoint[];
}

function advance(sim: Sim, beta: number) {
  metropolisSweepU1(sim.g, beta, sim.rng);
  if (sim.warm < THERMALISE) {
    sim.warm++;
    return;
  }
  const q = integerCharge(sim.g);
  if (sim.q.length && q !== sim.q[sim.q.length - 1]) sim.changes++;
  sim.q.push(q);
}

function largestCharge(q: number[]): number {
  let m = 0;
  for (const x of q) m = Math.max(m, Math.abs(x));
  return m;
}

/** Compress small angles so that a gentle uniform flux is still visible. */
function plaquetteTint(theta: number): number {
  return Math.sign(theta) * Math.abs(theta / Math.PI) ** 0.45;
}

export function WindingOnALattice() {
  const [L, setL] = useState(8);
  const [view, setView] = useState<'build' | 'sampled'>('build');
  const [n, setN] = useState(1);
  const [smooth, setSmooth] = useState(0.4);
  const [rough, setRough] = useState(0);
  const [noiseSeed, setNoiseSeed] = useState(3);
  const [alpha, setAlpha] = useState<Float64Array | null>(null);
  const [beta, setBeta] = useState(2);
  const [seed, setSeed] = useState(17);
  const [target, setTarget] = useState(INITIAL_SWEEPS);
  const [paused, setPaused] = useState(false);
  const [tick, setTick] = useState(0);
  const lastSite = useRef(-1);
  const gaugeCount = useRef(0);

  const V = L * L;

  // ── The field the reader builds ──
  const noise = useMemo(
    () => ({ smooth: smoothDeformation(L, makeRng(noiseSeed)), rough: roughDeformation(L, makeRng(noiseSeed + 1000)) }),
    [L, noiseSeed],
  );
  const built = useMemo(() => {
    const g = deform(deform(uniformFlux(L, n), noise.smooth, smooth), noise.rough, rough);
    return alpha && alpha.length === V ? gaugeTransform(g, alpha) : g;
  }, [L, V, n, noise, smooth, rough, alpha]);
  const builtQ = integerCharge(built);
  const builtRaw = topologicalCharge(built);
  const largest = maxPlaquetteAngle(built);
  const safe = safeLinkChange(built);

  // ── The Monte Carlo run ──
  // A fresh run whenever the lattice, the coupling or the seed changes.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sim = useMemo(() => createSim(L, seed), [L, beta, seed]);
  const goal = Math.min(target, SWEEP_CAP);
  const measured = sim.q.length;
  const scan = useRef<Scan>({ index: 0, sim: createSim(SCAN_L, 101), points: [] });
  const scanDone = scan.current.index >= SCAN_BETAS.length;
  const running = (!paused && measured < goal) || !scanDone;

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      let changed = false;
      if (!paused && sim.q.length < goal) {
        while (sim.q.length < goal && performance.now() - start < budgetMs) {
          for (let i = 0; i < 8 && sim.q.length < goal; i++) advance(sim, beta);
        }
        changed = true;
      } else {
        const s = scan.current;
        while (s.index < SCAN_BETAS.length && performance.now() - start < budgetMs) {
          for (let i = 0; i < 40 && s.sim.q.length < SCAN_SWEEPS; i++) advance(s.sim, SCAN_BETAS[s.index]);
          if (s.sim.q.length >= SCAN_SWEEPS) {
            s.points.push({ beta: SCAN_BETAS[s.index], auto: integratedAutocorrelation(s.sim.q), changes: s.sim.changes });
            s.index++;
            s.sim = createSim(SCAN_L, 101 + s.index);
            changed = true;
            break;
          }
        }
      }
      if (changed) setTick((t) => t + 1);
    },
    running,
    { budgetMs: 7 },
  );

  const restart = (next: { L?: number; beta?: number; seed?: number }) => {
    if (next.L !== undefined) {
      setL(next.L);
      setAlpha(null);
    }
    if (next.beta !== undefined) setBeta(next.beta);
    if (next.seed !== undefined) setSeed(next.seed);
    setTarget(INITIAL_SWEEPS);
    setPaused(false);
  };

  const exact = useMemo(() => chargeDistribution(beta, V), [beta, V]);
  const chiInfinite = useMemo(() => plaquetteSusceptibility(beta), [beta]);
  // Statistics are refreshed every 250 sweeps, which is plenty for the eye.
  const statsKey = measured >= goal ? measured : Math.floor(measured / 250);
  const stats = useMemo(() => {
    const q2 = sim.q.map((q) => (q * q) / V);
    const chi = meanAndError(q2, 20);
    const histogram = new Map<number, number>();
    for (const q of sim.q) histogram.set(q, (histogram.get(q) ?? 0) + 1);
    return { chi, histogram, auto: integratedAutocorrelation(sim.q) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sim, statsKey, V]);
  const frozen = measured >= 1000 && sim.changes < 20 && exact.probability[exact.qMax] < 0.9;

  const shown = view === 'build' ? built : sim.g;
  const shownQ = view === 'build' ? builtQ : integerCharge(sim.g);

  // ── The lattice ──
  const geometry = (width: number, height: number) => {
    const side = Math.min(width, height) - 28;
    return { side, x0: (width - side) / 2, y0: (height - side) / 2, cell: side / L };
  };

  const latticeRef = useCanvas(
    (ctx, width, height) => {
      const { side, x0, y0, cell } = geometry(width, height);
      const px = (x: number) => x0 + x * cell;
      const py = (y: number) => y0 + side - y * cell;
      const angles = plaquetteAngles(shown);
      for (let y = 0; y < L; y++) {
        for (let x = 0; x < L; x++) {
          ctx.fillStyle = fieldColour(plaquetteTint(angles[x + L * y]), 1);
          ctx.fillRect(px(x), py(y + 1), cell + 0.5, cell + 0.5);
        }
      }
      // Plaquettes close to ±π, where the charge can jump.
      ctx.strokeStyle = INK.vertex;
      ctx.lineWidth = 1.5;
      for (let y = 0; y < L; y++) {
        for (let x = 0; x < L; x++) {
          if (Math.abs(angles[x + L * y]) > 0.85 * Math.PI) ctx.strokeRect(px(x) + 2, py(y + 1) + 2, cell - 4, cell - 4);
        }
      }
      // Links, coloured by their phase. The row and column at the far edges repeat the near ones.
      ctx.lineWidth = Math.max(1.5, Math.min(3, cell / 7));
      ctx.lineCap = 'round';
      const gap = Math.min(4, cell * 0.18);
      for (let y = 0; y <= L; y++) {
        for (let x = 0; x <= L; x++) {
          const i = (x % L) + L * (y % L);
          ctx.globalAlpha = x === L || y === L ? 0.45 : 1;
          if (x < L) {
            ctx.strokeStyle = phaseColour(wrapAngle(shown.theta[2 * i]));
            ctx.beginPath();
            ctx.moveTo(px(x) + gap, py(y));
            ctx.lineTo(px(x + 1) - gap, py(y));
            ctx.stroke();
          }
          if (y < L) {
            ctx.strokeStyle = phaseColour(wrapAngle(shown.theta[2 * i + 1]));
            ctx.beginPath();
            ctx.moveTo(px(x), py(y) - gap);
            ctx.lineTo(px(x), py(y + 1) + gap);
            ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
      if (cell >= 14) {
        for (let y = 0; y <= L; y++) for (let x = 0; x <= L; x++) disc(ctx, px(x), py(y), 1.6, INK.dim);
      }
      label(ctx, `Q = ${shownQ}`, x0 + 6, y0 + 12, INK.text);
    },
    [shown, shownQ, L, tick, view],
  );

  const paint = (e: React.PointerEvent<HTMLCanvasElement>, fresh: boolean) => {
    if (view !== 'build') return;
    if (!fresh && e.buttons === 0 && e.pointerType === 'mouse') return;
    const [mx, my] = pointerPos(e);
    const box = e.currentTarget.getBoundingClientRect();
    const { side, x0, y0, cell } = geometry(box.width, box.height);
    const x = Math.round((mx - x0) / cell);
    const y = Math.round((y0 + side - my) / cell);
    if (x < 0 || x > L || y < 0 || y > L) return;
    const site = (x % L) + L * (y % L);
    if (!fresh && site === lastSite.current) return;
    lastSite.current = site;
    const next = alpha && alpha.length === V ? Float64Array.from(alpha) : new Float64Array(V);
    next[site] += PAINT_STEP;
    setAlpha(next);
  };

  // ── Charts ──
  const stripRef = useCanvas(
    (ctx, width, height) => {
      const span = Math.max(2, largestCharge(sim.q), Math.ceil(2 * Math.sqrt(exact.meanSquare)));
      const plot = makePlot(width, height, [0, Math.max(goal, 1)], [-span - 0.5, span + 0.5], {
        left: 44,
        right: 12,
        top: 22,
        bottom: 34,
      });
      drawAxes(ctx, plot, niceTicks(0, goal, 4), niceTicks(-span, span, 4).filter(Number.isInteger), {
        xLabel: 'sweeps',
        yLabel: 'Q',
        fmtY: (v) => fixed(v, 0),
      });
      const stride = Math.max(1, Math.floor(sim.q.length / 1500));
      const pts: [number, number][] = [];
      for (let i = 0; i < sim.q.length; i += stride) {
        if (pts.length) pts.push([i, pts[pts.length - 1][1]]);
        pts.push([i, sim.q[i]]);
      }
      drawCurve(ctx, plot, pts, INK.sampled, 1.25);
      label(ctx, `Q after each sweep, β = ${beta.toFixed(1)}`, plot.left + 2, plot.top - 11, INK.sampled);
    },
    [sim, tick, goal, beta, exact],
  );

  const histogramRef = useCanvas(
    (ctx, width, height) => {
      const reach = Math.min(exact.qMax, Math.max(2, Math.ceil(3.2 * Math.sqrt(exact.meanSquare)), largestCharge(sim.q)));
      const top = Math.max(exact.probability[exact.qMax], ...[...stats.histogram.values()].map((c) => c / Math.max(1, measured))) * 1.15;
      const plot = makePlot(width, height, [-reach - 0.7, reach + 0.7], [0, top], { left: 44, right: 12, top: 22, bottom: 34 });
      const ticks = niceTicks(-reach, reach, Math.min(8, 2 * reach)).filter(Number.isInteger);
      drawAxes(ctx, plot, ticks, niceTicks(0, top, 3), { xLabel: 'topological charge Q', yLabel: 'probability', fmtX: (v) => fixed(v, 0) });
      const bar = Math.max(2, (plot.x(1) - plot.x(0)) * 0.62);
      for (let q = -reach; q <= reach; q++) {
        const p = (stats.histogram.get(q) ?? 0) / Math.max(1, measured);
        ctx.fillStyle = INK.sampledSoft;
        ctx.fillRect(plot.x(q) - bar / 2, plot.y(p), bar, plot.y(0) - plot.y(p));
        ctx.fillStyle = INK.sampled;
        ctx.fillRect(plot.x(q) - bar / 2, plot.y(p) - 1, bar, 2);
      }
      const curve: [number, number][] = [];
      for (let q = -reach; q <= reach; q++) curve.push([q, exact.probability[q + exact.qMax]]);
      drawCurve(ctx, plot, curve, INK.exact, 1.5);
      curve.forEach(([q, p]) => disc(ctx, plot.x(q), plot.y(p), 2.5, INK.exact));
      label(ctx, 'sampled', plot.left + 2, plot.top - 11, INK.sampled);
      label(ctx, 'exact', plot.left + plot.width - 2, plot.top - 11, INK.exact, 'right');
    },
    [stats, exact, measured, sim],
  );

  const points = scan.current.points;
  const tauRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0.2, 8.3], [-0.5, 3.6], { left: 44, right: 12, top: 22, bottom: 34 });
      drawAxes(ctx, plot, [1, 2, 3, 4, 5, 6, 7, 8], [0, 1, 2, 3], {
        xLabel: 'coupling β',
        yLabel: 'τ of Q (sweeps)',
        fmtY: (v) => `10^${v}`,
      });
      verticalMarker(ctx, plot, beta, INK.accent, []);
      for (const p of points) {
        const { tau, error, measurable } = p.auto;
        if (measurable) {
          errorPoint(ctx, plot, p.beta, Math.log10(tau), Math.log10(Math.max(0.3, tau - error)), Math.log10(tau + error));
        } else {
          // Too slow to measure in this run: a lower bound, drawn hollow with an arrow.
          const y = plot.y(Number.isFinite(tau) ? Math.min(3.3, Math.log10(tau)) : 3.3);
          const x = plot.x(p.beta);
          ctx.strokeStyle = INK.open;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, 2 * Math.PI);
          ctx.moveTo(x, y - 4);
          ctx.lineTo(x, y - 14);
          ctx.moveTo(x - 3, y - 10);
          ctx.lineTo(x, y - 14);
          ctx.lineTo(x + 3, y - 10);
          ctx.stroke();
        }
      }
      if (stats.auto.measurable) {
        const { tau, error } = stats.auto;
        errorPoint(ctx, plot, beta, Math.log10(tau), Math.log10(Math.max(0.3, tau - error)), Math.log10(tau + error), INK.accent, 3.5);
      }
      label(
        ctx,
        scanDone ? `measured, ${SCAN_L} × ${SCAN_L}` : `scanning β = ${SCAN_BETAS[Math.min(scan.current.index, SCAN_BETAS.length - 1)].toFixed(1)}…`,
        plot.left + 2,
        plot.top - 11,
        INK.sampled,
      );
      label(ctx, 'hollow: longer than the run can tell', plot.left + plot.width - 2, plot.top - 11, INK.open, 'right');
    },
    [points.length, beta, stats, scanDone, tick],
  );

  const chi = stats.chi;
  const tauText = stats.auto.measurable
    ? plusMinus(stats.auto.tau, stats.auto.error, stats.auto.tau < 10 ? 2 : 0)
    : measured < 400
      ? '—'
      : sim.changes === 0
        ? 'never moved'
        : `> ${sig(stats.auto.tau, 2)}`;

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={latticeRef}
          className={`h-[340px] w-full sm:h-[450px] ${view === 'build' ? 'cursor-crosshair touch-none' : ''}`}
          onPointerDown={(e) => paint(e, true)}
          onPointerMove={(e) => paint(e, false)}
          role="img"
          aria-label={`A U(1) gauge field on a ${L} by ${L} torus. Links are coloured by phase and plaquettes by their angle. Topological charge ${shownQ}.`}
        />
        <div className="grid">
          <canvas
            ref={stripRef}
            className="h-[150px] w-full"
            role="img"
            aria-label={`The topological charge after each Monte Carlo sweep at coupling ${beta.toFixed(1)}; it changed ${sim.changes} times in ${measured} sweeps.`}
          />
          <canvas
            ref={histogramRef}
            className="h-[150px] w-full"
            role="img"
            aria-label="Histogram of the sampled topological charge against the exact distribution."
          />
          <canvas
            ref={tauRef}
            className="h-[150px] w-full"
            role="img"
            aria-label="The autocorrelation time of the topological charge against the coupling, on a logarithmic scale. It grows roughly exponentially."
          />
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={VIEWS} value={view} onValueChange={setView} aria-label="Which field the lattice shows" />
          <OptionGroup options={SIZES} value={L} onValueChange={(size) => restart({ L: size })} aria-label="Lattice size" />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Uniform flux n"
            value={n}
            displayValue={`n = ${n === 0 ? '0' : fixed(n, 0)}`}
            min={-3}
            max={3}
            step={1}
            onValueChange={(v) => {
              setN(v);
              setView('build');
            }}
          />
          <LabeledSlider
            label="Smooth noise (largest change of a plaquette angle)"
            value={smooth}
            displayValue={`${smooth.toFixed(2)} rad`}
            min={0}
            max={0.8}
            step={0.02}
            onValueChange={(v) => {
              setSmooth(v);
              setView('build');
            }}
          />
          <LabeledSlider
            label="Rough noise (independent change of each link, up to)"
            value={rough}
            displayValue={`± ${rough.toFixed(2)} rad`}
            min={0}
            max={1.6}
            step={0.02}
            tone="rose"
            onValueChange={(v) => {
              setRough(v);
              setView('build');
            }}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              gaugeCount.current++;
              setAlpha(randomGaugeFunction(L, makeRng(7919 * gaugeCount.current)));
              setView('build');
            }}
          >
            Random gauge transformation
          </ActionButton>
          <ActionButton onClick={() => setAlpha(null)} disabled={!alpha}>
            Undo gauge transformations
          </ActionButton>
          <ActionButton onClick={() => setNoiseSeed((s) => s + 1)}>New noise</ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={`Q = ${builtQ === 0 ? '0' : fixed(builtQ, 0)}`}
            label={`charge of the field you built (Σ θ_p / 2π = ${fixed(builtRaw, 9)})`}
            tone={builtQ === n ? 'emerald' : 'rose'}
          />
          <DemoStat
            value={`${fixed(largest / Math.PI, 3)} π`}
            label="largest plaquette angle; Q can jump only when one reaches π"
            alarming={largest > 0.85 * Math.PI}
          />
          <DemoStat value={`${fixed(safe, 3)} rad`} label="every link may move this far with Q guaranteed fixed" tone="amber" />
          <DemoStat value={alpha ? 'changed' : 'as built'} label="gauge: the links differ, the plaquettes and Q do not" />
        </div>

        <DemoCallout tone={builtQ === n ? 'violet' : 'rose'}>
          {builtQ === n ? (
            <>
              The field was built with winding number {n === 0 ? '0' : fixed(n, 0)} and still has it. Smooth noise moves
              the links a long way but each plaquette only a little, so the sum of plaquette angles cannot leave its
              multiple of 2π. Raise the rough noise until a plaquette (outlined in rose) reaches ±π.
            </>
          ) : (
            <>
              The charge has jumped from {n === 0 ? '0' : fixed(n, 0)} to {builtQ === 0 ? '0' : fixed(builtQ, 0)}. A
              plaquette angle passed through ±π and reappeared at the other end of its range, changing the sum by a whole
              2π. On a lattice every field can be deformed into every other, so topology is protected only for fields
              that are smooth on the scale of the spacing.
            </>
          )}
        </DemoCallout>

        <div className="grid gap-4 sm:grid-cols-[2fr_3fr]">
          <LabeledSlider
            label="Monte Carlo coupling β (larger β is a finer lattice)"
            value={beta}
            displayValue={`β = ${beta.toFixed(1)}`}
            min={0.5}
            max={8}
            step={0.1}
            onValueChange={(v) => restart({ beta: v })}
          />
          <div className="flex flex-wrap items-center gap-2">
            <ActionButton onClick={() => setPaused((p) => !p)} disabled={measured >= goal}>
              {paused ? 'Run' : 'Pause'}
            </ActionButton>
            <ActionButton
              onClick={() => {
                setTarget(Math.min(SWEEP_CAP, measured + 4000));
                setPaused(false);
              }}
              disabled={measured >= SWEEP_CAP}
            >
              Add 4,000 sweeps
            </ActionButton>
            <ActionButton onClick={() => restart({ seed: seed + 1 })}>New run</ActionButton>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={plusMinus(chi.mean, chi.error, 4)} label="⟨Q²⟩/V sampled, binned error" />
          <DemoStat
            value={fixed(exact.susceptibility, 4)}
            label={`exact on this torus (sample is ${pull(chi.mean, chi.error, exact.susceptibility)} away); infinite volume ${fixed(chiInfinite, 4)}`}
            tone="emerald"
          />
          <DemoStat value={tauText} label="autocorrelation time of Q, in sweeps" alarming={frozen} />
          <DemoStat
            value={measured.toLocaleString('en-US')}
            label={`sweeps measured after ${THERMALISE} discarded (cap ${SWEEP_CAP.toLocaleString('en-US')}); Q changed ${sim.changes.toLocaleString('en-US')} times`}
          />
        </div>

        {frozen && (
          <DemoCallout tone="rose">
            Topological freezing. The exact distribution gives Q = 0 a probability of only{' '}
            {fixed(exact.probability[exact.qMax], 2)}, but in {measured.toLocaleString('en-US')} sweeps the charge has
            moved {sim.changes === 0 ? 'not at all' : `${sim.changes} times`}. The run is stuck in the sectors it has
            visited, and the error bar on ⟨Q²⟩/V, computed from the run itself, cannot know it: the sampled value is
            wrong by far more than it claims. Lattice QCD meets the same obstacle as the spacing shrinks.
          </DemoCallout>
        )}

        <DemoNote>
          Lattice units; angles in radians. Each link carries a phase, drawn as a hue; each square is a plaquette,
          coloured by its angle θ<sub>p</sub>, the phase picked up round it reduced to (−π, π]: amber positive, sky blue negative
          (small angles are brightened so a gentle flux shows). Faded links at the top and right repeat those at the
          bottom and left, since the lattice is a torus. Drag over the sites to paint a gauge transformation, which
          turns the phase at a site and shifts the four links that meet there. Q = Σ θ<sub>p</sub> / 2π is exactly an integer:
          every link belongs to two plaquettes with opposite signs, so the unreduced sum is zero and the reductions
          contribute whole turns. If every link moves by less than δ, no plaquette moves by more than 4δ, so Q cannot
          change while max |θ<sub>p</sub>| + 4δ stays below π. The simulation is Metropolis with weight e<sup>β Σ cos θ</sup>, summed over plaquettes; lime is
          sampled with one-standard-error bars, emerald exact. In two dimensions the plaquettes are independent apart
          from the constraint that their angles sum to a multiple of 2π, which gives the exact distribution of Q on the
          torus and, for large volume, ⟨Q²⟩/V = ⟨θ²⟩/4π² for a single plaquette. The autocorrelation scan is run once
          on a {SCAN_L} × {SCAN_L} lattice with {SCAN_SWEEPS.toLocaleString('en-US')} sweeps per point; the violet
          point is the run above. Sampled fields are draws from a probability distribution, not frames of a film.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
