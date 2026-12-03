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
import { makeRng, type Rng } from '@/lib/qft/numerics';
import {
  Z2_3D_CRITICAL_BETA,
  advanceZ2Scan,
  hasSignal,
  logLoopEstimate,
  loopEstimate,
  makeGaugeLattice,
  makeLoopSeries,
  makeZ2Scan,
  plaquetteCount,
  recordLoops,
  z2Frustrated,
  z2GaugeTransform,
  z2Hot,
  z2Loop2D,
  z2LoopAverages,
  z2Plaquette,
  z2StrongCouplingPlaquette,
  z2Sweep,
  z2WeakCouplingPlaquette,
  z2WilsonLoop,
  type Estimate,
  type GaugeLattice,
  type LoopSeries,
  type Z2Scan,
} from '@/lib/qft/lattice-gauge';
import { INK, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas, useChunkedLoop } from '../shared/canvas';
import { errorPoint, fixed, niceTicks, plusMinus } from '../Vacuum/plot';
import { Key, PanelHeading, Progress, ScanPlot, type ScanSeries } from './shared';

/**
 * Z₂ lattice gauge theory, run live. In two dimensions (16 × 16) the whole
 * lattice is drawn and Wilson loops are checked against the exact
 * (tanh β)^area; in three (12³, one slice drawn) there is a phase transition,
 * and a scan across it shows loops of equal perimeter switching from
 * area-law to perimeter-law decay.
 */

type Dim = 2 | 3;
type Tool = 'loop' | 'gauge' | 'flip';
type Speed = 'slow' | 'fast';
type Against = 'area' | 'perimeter';

const SIZE: Record<Dim, number> = { 2: 16, 3: 12 };
const MAX_LOOP: Record<Dim, number> = { 2: 5, 3: 4 };
const CAP: Record<Dim, number> = { 2: 40_000, 3: 20_000 };
const THERMALISATION = 200;
const DARK_LINK = '#3b4a63';
const FRUSTRATED = 'rgba(251, 191, 36, 0.55)';

const SCAN_SIZE = 12;
const SCAN_BETAS = Array.from({ length: 17 }, (_, i) => Number((0.3 + 0.05 * i).toFixed(2)));
const SCAN_THERMALISATION = 300;
const SCAN_MEASUREMENTS = 600;
const SCAN_RANGE: [number, number] = [0.25, 1.15];
const RATIO_RANGE: [number, number] = [0.9, 1.45];
const PLAQUETTE_RANGE: [number, number] = [0, 1.08];

const DIMS = [
  { value: 2 as Dim, label: 'Two dimensions (16 × 16)' },
  { value: 3 as Dim, label: 'Three dimensions (12³)' },
];
const TOOLS = [
  { value: 'loop' as Tool, label: 'Drag a loop' },
  { value: 'gauge' as Tool, label: 'Gauge-transform a site' },
  { value: 'flip' as Tool, label: 'Flip one link' },
];

interface Sim {
  dim: Dim;
  L: number;
  lat: GaugeLattice;
  links: Int8Array;
  rng: Rng;
  series: LoopSeries;
  scratch: Float64Array;
  discard: number;
  sweeps: number;
}

function createSim(dim: Dim, seed: number, beta: number): Sim {
  const L = SIZE[dim];
  const lat = makeGaugeLattice(dim === 2 ? [L, L] : [L, L, L]);
  const rng = makeRng(seed);
  const links = z2Hot(lat, rng);
  // Thermalise before the first picture, so that it is already typical.
  for (let i = 0; i < THERMALISATION; i++) z2Sweep(lat, links, beta, rng);
  const maxLen = MAX_LOOP[dim];
  return {
    dim,
    L,
    lat,
    links,
    rng,
    series: makeLoopSeries(maxLen, CAP[dim]),
    scratch: new Float64Array(maxLen * maxLen),
    discard: 0,
    sweeps: THERMALISATION,
  };
}

function resetStatistics(sim: Sim) {
  sim.series.count = 0;
  sim.discard = THERMALISATION;
}

interface Rect {
  x: number;
  y: number;
  R: number;
  T: number;
}

function geometry(width: number, height: number, L: number) {
  const side = Math.max(40, Math.min(width, height) - 16);
  return { side, cell: side / L, x0: (width - side) / 2, y0: (height - side) / 2 };
}

/** The sign of every plaquette, for counting what an action changed. */
function plaquetteSigns(sim: Sim): Int8Array {
  const { lat, links } = sim;
  const out = new Int8Array(plaquetteCount(lat));
  let k = 0;
  for (let site = 0; site < lat.volume; site++) {
    for (let mu = 0; mu < lat.nd; mu++) {
      for (let nu = mu + 1; nu < lat.nd; nu++) out[k++] = z2Plaquette(lat, links, site, mu, nu);
    }
  }
  return out;
}

interface LoopPoint {
  R: number;
  T: number;
  w: Estimate;
  minusLog: Estimate;
}

export function AGaugeTheoryYouCanRun() {
  const [dim, setDim] = useState<Dim>(2);
  const [beta, setBeta] = useState(0.9);
  const [tool, setTool] = useState<Tool>('loop');
  const [speed, setSpeed] = useState<Speed>('fast');
  const [against, setAgainst] = useState<Against>('area');
  const [playing, setPlaying] = useState(true);
  const [seed, setSeed] = useState(3);
  const [tick, setTick] = useState(0);
  const [rect, setRect] = useState<Rect>({ x: 4, y: 5, R: 3, T: 2 });
  const [action, setAction] = useState<string | null>(null);
  const anchor = useRef<[number, number] | null>(null);

  const [scanning, setScanning] = useState(false);
  const [scanTick, setScanTick] = useState(0);
  const scanRef = useRef<Z2Scan | null>(null);

  // The configuration survives changes of β; a new dimension or a reset rebuilds it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sim = useMemo(() => createSim(dim, seed, beta), [dim, seed]);
  const { L, lat, links } = sim;
  const maxLen = MAX_LOOP[dim];
  const full = sim.series.count >= sim.series.cap;

  const sweep = () => {
    z2Sweep(lat, links, beta, sim.rng);
    sim.sweeps++;
    if (sim.discard > 0) sim.discard--;
    else recordLoops(sim.series, z2LoopAverages(lat, links, maxLen, sim.scratch));
  };

  useChunkedLoop(
    (budgetMs) => {
      const start = performance.now();
      sweep();
      if (speed === 'fast') {
        let n = 1;
        while (performance.now() - start < budgetMs && n < 3000 && sim.series.count < sim.series.cap) {
          sweep();
          n++;
        }
      }
      setTick((t) => t + 1);
      if (sim.series.count >= sim.series.cap) {
        setPlaying(false);
        return false;
      }
    },
    playing && !full,
    { budgetMs: 5 },
  );

  useChunkedLoop(
    (budgetMs) => {
      const scan = scanRef.current;
      if (!scan) return false;
      const start = performance.now();
      let done = false;
      while (!done && performance.now() - start < budgetMs) done = advanceZ2Scan(scan, 4);
      setScanTick((t) => t + 1);
      if (done) return false;
    },
    scanning,
    { budgetMs: 9, onDone: () => setScanning(false) },
  );

  const changeBeta = (value: number) => {
    setBeta(value);
    resetStatistics(sim);
    setTick((t) => t + 1);
  };

  const changeDim = (value: Dim) => {
    setDim(value);
    setBeta(value === 2 ? 0.9 : 0.6);
    setRect({ x: 4, y: 5, R: value === 2 ? 3 : 2, T: 2 });
    setAction(null);
    setTick((t) => t + 1);
  };

  const sliceSite = (i: number, j: number) => (((i % L) + L) % L) + L * (((j % L) + L) % L);

  // --- The lattice picture -------------------------------------------------

  const latticeKey = playing && speed === 'fast' ? Math.floor(tick / 6) : tick;
  const latticeRef = useCanvas(
    (ctx, width, height) => {
      const { side, cell, x0, y0 } = geometry(width, height, L);
      const px = (i: number) => x0 + (i + 0.5) * cell;
      const py = (j: number) => y0 + (L - 0.5 - j) * cell;
      const nd = lat.nd;
      ctx.save();
      ctx.beginPath();
      ctx.rect(x0, y0, side, side);
      ctx.clip();
      ctx.fillStyle = 'rgba(30, 27, 75, 0.25)';
      ctx.fillRect(x0, y0, side, side);

      // Frustrated plaquettes; those that straddle the edge are drawn on both sides.
      ctx.fillStyle = FRUSTRATED;
      for (let j = 0; j < L; j++) {
        for (let i = 0; i < L; i++) {
          if (z2Plaquette(lat, links, i + L * j, 0, 1) > 0) continue;
          for (const dx of i === L - 1 ? [0, -side] : [0]) {
            for (const dy of j === L - 1 ? [0, side] : [0]) {
              ctx.fillRect(px(i) + dx + 1, py(j) - cell + dy + 1, cell - 2, cell - 2);
            }
          }
        }
      }

      // Links: light for +1, dark for −1.
      ctx.lineCap = 'round';
      for (const sign of [-1, 1]) {
        ctx.strokeStyle = sign > 0 ? INK.gauge : DARK_LINK;
        ctx.lineWidth = sign > 0 ? Math.max(1.5, cell * 0.11) : Math.max(1.5, cell * 0.16);
        ctx.beginPath();
        for (let j = 0; j < L; j++) {
          for (let i = 0; i < L; i++) {
            const site = i + L * j;
            if (links[site * nd] === sign) {
              for (const dx of i === L - 1 ? [0, -side] : [0]) {
                ctx.moveTo(px(i) + dx, py(j));
                ctx.lineTo(px(i) + cell + dx, py(j));
              }
            }
            if (links[site * nd + 1] === sign) {
              for (const dy of j === L - 1 ? [0, side] : [0]) {
                ctx.moveTo(px(i), py(j) + dy);
                ctx.lineTo(px(i), py(j) - cell + dy);
              }
            }
          }
        }
        ctx.stroke();
      }
      ctx.fillStyle = INK.dim;
      const r = Math.max(1.2, cell * 0.07);
      for (let j = 0; j < L; j++) {
        for (let i = 0; i < L; i++) {
          ctx.beginPath();
          ctx.arc(px(i), py(j), r, 0, 2 * Math.PI);
          ctx.fill();
        }
      }

      // The Wilson loop.
      ctx.strokeStyle = INK.sampled;
      ctx.lineWidth = 3;
      ctx.setLineDash([]);
      ctx.strokeRect(px(rect.x), py(rect.y + rect.T), rect.R * cell, rect.T * cell);
      ctx.restore();
      label(
        ctx,
        `${rect.R} × ${rect.T} loop`,
        Math.min(px(rect.x) + 4, x0 + side - 70),
        Math.max(py(rect.y + rect.T) - 9, y0 + 9),
        INK.sampled,
      );
    },
    [sim, latticeKey, rect],
  );

  const loopSite = sliceSite(rect.x, rect.y);
  const loopValue = z2WilsonLoop(lat, links, loopSite, 0, 1, rect.R, rect.T);
  let inside = 0;
  for (let i = 0; i < rect.R; i++) {
    for (let j = 0; j < rect.T; j++) {
      if (z2Plaquette(lat, links, sliceSite(rect.x + i, rect.y + j), 0, 1) < 0) inside++;
    }
  }
  const frustrated = z2Frustrated(lat, links);

  const pointerSite = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const [x, y] = pointerPos(e);
    const { cell, x0, y0 } = geometry(e.currentTarget.clientWidth, e.currentTarget.clientHeight, L);
    return [(x - x0) / cell - 0.5, L - 0.5 - (y - y0) / cell];
  };

  const dragTo = (u: number, v: number) => {
    if (!anchor.current) return;
    const clamp = (value: number) => Math.max(0, Math.min(L - 1, Math.round(value)));
    const [ax, ay] = anchor.current;
    let bx = clamp(u);
    let by = clamp(v);
    // Keep the loop at least one link and at most `maxLen` links on a side.
    if (bx === ax) bx = ax < L - 1 ? ax + 1 : ax - 1;
    if (by === ay) by = ay < L - 1 ? ay + 1 : ay - 1;
    bx = ax + Math.sign(bx - ax) * Math.min(maxLen, Math.abs(bx - ax));
    by = ay + Math.sign(by - ay) * Math.min(maxLen, Math.abs(by - ay));
    setRect({ x: Math.min(ax, bx), y: Math.min(ay, by), R: Math.abs(bx - ax), T: Math.abs(by - ay) });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [u, v] = pointerSite(e);
    if (tool === 'loop') {
      anchor.current = [Math.max(0, Math.min(L - 1, Math.round(u))), Math.max(0, Math.min(L - 1, Math.round(v)))];
      e.currentTarget.setPointerCapture(e.pointerId);
      dragTo(u, v);
      return;
    }
    setPlaying(false);
    const before = plaquetteSigns(sim);
    const loopBefore = loopValue;
    let text: string;
    if (tool === 'gauge') {
      const i = ((Math.round(u) % L) + L) % L;
      const j = ((Math.round(v) % L) + L) % L;
      z2GaugeTransform(lat, links, sliceSite(i, j));
      text = `Gauge transformation at site (${i}, ${j}): ${2 * lat.nd} links flipped${
        dim === 3 ? ' (four in this slice, two pointing out of it)' : ''
      }.`;
    } else {
      // The nearest link: horizontal ones have midpoints at (i + ½, j), vertical ones at (i, j + ½).
      const hi = Math.floor(u);
      const hj = Math.round(v);
      const vi = Math.round(u);
      const vj = Math.floor(v);
      const horizontal = Math.hypot(u - hi - 0.5, v - hj) <= Math.hypot(u - vi, v - vj - 0.5);
      const index = horizontal ? sliceSite(hi, hj) * lat.nd : sliceSite(vi, vj) * lat.nd + 1;
      links[index] = -links[index] as 1 | -1;
      text = 'One link flipped.';
    }
    const after = plaquetteSigns(sim);
    let changed = 0;
    for (let k = 0; k < after.length; k++) if (after[k] !== before[k]) changed++;
    const loopAfter = z2WilsonLoop(lat, links, loopSite, 0, 1, rect.R, rect.T);
    setAction(
      `${text} Plaquettes changed: ${changed}${
        dim === 3 && changed === 4 ? ' (two in this slice, two standing on it)' : ''
      }. The loop ${loopAfter === loopBefore ? 'kept its value' : 'changed sign'}.`,
    );
    setTick((t) => t + 1);
  };

  // --- Loop averages -------------------------------------------------------

  const statsKey = playing ? Math.floor(tick / 12) : tick;
  const points: LoopPoint[] = useMemo(() => {
    const out: LoopPoint[] = [];
    for (let R = 1; R <= maxLen; R++) {
      for (let T = R; T <= maxLen; T++) {
        out.push({ R, T, w: loopEstimate(sim.series, R, T), minusLog: logLoopEstimate(sim.series, R, T) });
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sim, statsKey, maxLen]);

  const selR = Math.min(rect.R, rect.T);
  const selT = Math.max(rect.R, rect.T);
  const selected = points.find((p) => p.R === selR && p.T === selT);
  const exactSelected = dim === 2 ? z2Loop2D(beta, rect.R * rect.T, plaquetteCount(lat)) : NaN;

  const plotRef = useCanvas(
    (ctx, width, height) => {
      const xOf = (p: { R: number; T: number }) => (against === 'area' ? p.R * p.T : 2 * (p.R + p.T));
      const shown = points.filter((p) => hasSignal(p.w) && Number.isFinite(p.minusLog.value));
      const slope = -Math.log(Math.tanh(beta));
      let xMax = against === 'area' ? 6 : 10;
      let yMax = 1;
      for (const p of shown) {
        xMax = Math.max(xMax, xOf(p));
        yMax = Math.max(yMax, p.minusLog.value + p.minusLog.error);
      }
      xMax += against === 'area' ? 1 : 2;
      yMax *= 1.15;
      const plot = makePlot(width, height, [0, xMax], [0, yMax], { left: 46, right: 14, top: 30, bottom: 40 });
      drawAxes(ctx, plot, niceTicks(0, xMax, 5), niceTicks(0, yMax, 4), {
        xLabel: against === 'area' ? 'area of the loop (plaquettes enclosed)' : 'perimeter of the loop (links)',
        fmtY: (v) => fixed(v, yMax < 3 ? 1 : 0),
      });
      if (against === 'area') {
        const colour = dim === 2 ? INK.exact : INK.open;
        drawCurve(ctx, plot, [[0, 0], [xMax, slope * xMax]], colour, 1.75, dim === 2 ? [] : [5, 4]);
        const lx = Math.min(xMax * 0.55, (yMax * 0.8) / slope);
        label(
          ctx,
          dim === 2 ? 'exact: (tanh β)^area' : 'leading strong coupling: (tanh β)^area',
          plot.x(lx) + 8,
          plot.y(slope * lx) + 12,
          colour,
        );
      }
      for (const p of shown) {
        const { value, error } = p.minusLog;
        errorPoint(ctx, plot, xOf(p), value, value - error, value + error, INK.sampled, 2.6);
      }
      if (selected && shown.includes(selected)) {
        const sx = plot.x(xOf(selected));
        const sy = plot.y(selected.minusLog.value);
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(sx, sy, 6.5, 0, 2 * Math.PI);
        ctx.stroke();
        label(ctx, `${selR} × ${selT}`, sx + 10, sy - 2, INK.text);
      }
      label(ctx, '−ln⟨W⟩ for every loop shape with a clear signal', plot.left + 2, 13, INK.sampled);
    },
    [points, against, beta, dim, selected, selR, selT],
  );

  // --- The scan across the three-dimensional transition --------------------

  const startScan = () => {
    scanRef.current = makeZ2Scan({
      dims: [SCAN_SIZE, SCAN_SIZE, SCAN_SIZE],
      betas: SCAN_BETAS,
      thermalisation: SCAN_THERMALISATION,
      measurements: SCAN_MEASUREMENTS,
      seed: 50 + seed,
    });
    setPlaying(false);
    setScanning(true);
    setScanTick((t) => t + 1);
  };

  const scan = scanRef.current;
  const scanSeries = useMemo(() => {
    const pick = (f: (r: NonNullable<Z2Scan['results'][number]>) => Estimate): ScanSeries[] => [
      { colour: INK.sampled, points: scan ? scan.results.flatMap((r) => (r ? [{ x: r.beta, estimate: f(r) }] : [])) : [] },
    ];
    return { plaquette: pick((r) => r.plaquette), ratio: pick((r) => r.ratio) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scan, scanTick]);
  const critical = useMemo(() => ({ x: Z2_3D_CRITICAL_BETA, text: 'transition', colour: INK.vertex }), []);
  const plaquetteCurves = useMemo(
    () => [
      {
        f: (b: number) => (b <= 0.78 ? z2StrongCouplingPlaquette(b, 3) : NaN),
        colour: INK.exact,
        text: 'strong-coupling series',
        at: 0.2,
        side: -1 as const,
      },
      {
        f: (b: number) => (b >= 0.72 ? z2WeakCouplingPlaquette(b, 3) : NaN),
        colour: INK.exact,
        text: 'weak-coupling series',
        at: 0.8,
        side: 1 as const,
        dash: [5, 4],
      },
    ],
    [],
  );
  const ratioCurves = useMemo(
    () => [
      { f: () => 4 / 3, colour: INK.exact, text: 'area law: 4/3', at: 0.78, side: -1 as const, dash: [5, 4] },
      { f: () => 1, colour: INK.exact, text: 'perimeter law: 1', at: 0.25, side: -1 as const, dash: [5, 4] },
    ],
    [],
  );
  const scanProgress = scan ? scan.work / scan.totalWork : 0;

  const measured = sim.series.count;
  const transitionNote =
    dim === 3
      ? beta < Z2_3D_CRITICAL_BETA - 0.03
        ? 'Below the transition: frustrated plaquettes are everywhere and −ln⟨W⟩ follows the area.'
        : beta > Z2_3D_CRITICAL_BETA + 0.03
          ? 'Above the transition: frustrated plaquettes are rare, and −ln⟨W⟩ lines up against the perimeter, not the area. Switch the horizontal axis to see it.'
          : 'Close to the transition: the simulation is slow to settle here, and the error bars say so.'
      : 'In two dimensions there is no transition: the lime points sit on the emerald line at every β, and loops of the same area and different shape land on the same point.';

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={latticeRef}
          className="h-[350px] w-full cursor-crosshair touch-none sm:h-[440px]"
          role="img"
          aria-label={`A ${dim === 2 ? '16 by 16 lattice' : 'slice of a 12 by 12 by 12 lattice'} of links, each plus or minus one, at beta ${fixed(beta, 2)}; ${frustrated} plaquettes are frustrated; the selected ${rect.R} by ${rect.T} loop has value ${loopValue}`}
          onPointerDown={onPointerDown}
          onPointerMove={(e) => {
            if (anchor.current) dragTo(...pointerSite(e));
          }}
          onPointerUp={() => {
            anchor.current = null;
          }}
          onPointerCancel={() => {
            anchor.current = null;
          }}
        />
        <canvas
          ref={plotRef}
          className="h-[300px] w-full sm:h-[440px]"
          role="img"
          aria-label={`Minus the logarithm of the average Wilson loop against its ${against}, from ${measured} sweeps`}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (full) resetStatistics(sim);
              setPlaying((p) => full || !p);
            }}
          >
            {playing && !full ? 'Pause' : 'Run'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              sweep();
              setPlaying(false);
              setTick((t) => t + 1);
            }}
            disabled={full}
          >
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              setAction(null);
              setTick((t) => t + 1);
            }}
          >
            New run
          </ActionButton>
          <OptionGroup options={DIMS} value={dim} onValueChange={changeDim} aria-label="Number of dimensions" />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Tap or drag on the lattice to:</span>
          <OptionGroup
            options={TOOLS}
            value={tool}
            onValueChange={(value: Tool) => {
              setTool(value);
              if (value !== 'loop') setPlaying(false);
            }}
            aria-label="What a tap on the lattice does"
          />
        </div>

        <LabeledSlider
          label="Coupling β (small β: links nearly random; large β: plaquettes forced to +1)"
          value={beta}
          displayValue={`β = ${fixed(beta, 2)}`}
          min={0.2}
          max={1.4}
          step={0.01}
          onValueChange={changeBeta}
        />

        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={[
              { value: 'slow' as Speed, label: 'One sweep per frame' },
              { value: 'fast' as Speed, label: 'Fast' },
            ]}
            value={speed}
            onValueChange={setSpeed}
            aria-label="Simulation speed"
          />
          <OptionGroup
            options={[
              { value: 'area' as Against, label: 'Plot against area' },
              { value: 'perimeter' as Against, label: 'Plot against perimeter' },
            ]}
            value={against}
            onValueChange={setAgainst}
            aria-label="Horizontal axis of the plot"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={loopValue > 0 ? '+1' : '−1'}
            label={`the ${rect.R} × ${rect.T} loop on this configuration (${inside} frustrated ${inside === 1 ? 'plaquette' : 'plaquettes'} inside: ${inside % 2 ? 'odd' : 'even'})`}
            tone="violet"
          />
          <DemoStat
            value={selected && Number.isFinite(selected.w.value) ? plusMinus(selected.w.value, selected.w.error, 4) : '—'}
            label={`⟨W⟩ for ${rect.R} × ${rect.T} loops, measured`}
          />
          <DemoStat
            value={dim === 2 ? fixed(exactSelected, 4) : '—'}
            label={dim === 2 ? `exact: (tanh β)^${rect.R * rect.T}` : 'no exact formula in three dimensions'}
            tone="emerald"
          />
          <DemoStat
            value={sim.discard > 0 ? `${sim.discard} to discard` : measured.toLocaleString('en-US')}
            label={
              sim.discard > 0
                ? `settling at the new β: ${THERMALISATION} sweeps are thrown away`
                : `sweeps measured (cap ${CAP[dim].toLocaleString('en-US')}); ${frustrated} of ${plaquetteCount(lat)} plaquettes frustrated now`
            }
          />
        </div>

        <DemoCallout tone="violet">
          {action ?? 'Choose a tool and tap the lattice. A gauge transformation flips every link at a site, and no plaquette notices.'}{' '}
          {transitionNote}
        </DemoCallout>
      </DemoControls>

      <PanelHeading step="Scan" title="Three dimensions: sweep β across the transition">
        A fresh simulation on a {SCAN_SIZE}³ lattice visits {SCAN_BETAS.length} values of β. The second plot compares two
        loops with the same perimeter, eight links, and different areas: 2 × 2 and 1 × 3. If loops decay with their
        area, the ratio of their logarithms is 4/3; if with their perimeter, 1.
      </PanelHeading>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <ScanPlot
          title="average plaquette"
          xLabel="β"
          series={scanSeries.plaquette}
          xRange={SCAN_RANGE}
          yRange={PLAQUETTE_RANGE}
          marker={dim === 3 ? beta : undefined}
          reference={critical}
          curves={plaquetteCurves}
          ariaLabel="The average plaquette of three-dimensional Z2 gauge theory against beta, with its strong- and weak-coupling series"
        />
        <ScanPlot
          title="ln⟨W(2 × 2)⟩ / ln⟨W(1 × 3)⟩"
          xLabel="β"
          series={scanSeries.ratio}
          xRange={SCAN_RANGE}
          yRange={RATIO_RANGE}
          marker={dim === 3 ? beta : undefined}
          reference={critical}
          curves={ratioCurves}
          decimals={1}
          ariaLabel="The ratio of the logarithms of two Wilson loops of equal perimeter against beta: four thirds below the transition, one above it"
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
            <Key colour={INK.sampled}>measured</Key>
            <Key colour={INK.exact}>series, and the two laws</Key>
            <Key colour={INK.vertex} dashed>
              β ≈ {fixed(Z2_3D_CRITICAL_BETA, 4)}
            </Key>
          </span>
        </div>

        <DemoNote>
          Lattice units (spacing 1) and ħ = 1. Each link carries +1 (violet) or −1 (dark); a plaquette is filled amber
          when the product of its four links is −1. The lattice is periodic, so links and plaquettes at the right and
          top edges continue on the opposite side; in three dimensions one slice of the 12³ lattice is drawn.
          Configurations are drawn with probability proportional to e<sup>−S</sup>, S = −β Σ (plaquette products), by
          Metropolis sweeps; the flickering picture is a sequence of samples, not a film of anything moving in time.
          Lime points are averages over every position and orientation of the loop and over the sweeps measured, with
          one-standard-error bars from 20 bins; a loop is plotted only when its average stands three standard errors
          clear of zero, which is why large loops are missing. Emerald is exact in two dimensions (including the tiny
          correction for the periodic lattice). The scan discards {SCAN_THERMALISATION} sweeps and measures{' '}
          {SCAN_MEASUREMENTS} at each β; its series are the first terms of expansions in tanh β and in e
          <sup>−8β</sup>, and the transition marked is the one known from the three-dimensional Ising model. Small
          loops switch laws gradually; only for large loops is the change sharp. Z<sub>2</sub> is a toy group: the
          real question concerns SU(3) in four dimensions.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
