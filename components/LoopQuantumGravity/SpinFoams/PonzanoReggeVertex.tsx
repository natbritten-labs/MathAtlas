'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ponzanoRegge,
  tetrahedronFromEdgeLengths,
} from '@/lib/loop-quantum-gravity/recoupling';
import { formatSpin, isAdmissibleTriple } from '@/lib/loop-quantum-gravity/spin-network';
import type { Vec3 } from '@/lib/loop-quantum-gravity/geometry';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const CANVAS_W = 640;
const CANVAS_H = 300;
const PAD_L = 46;
const PAD_R = 14;
const PAD_T = 18;
const PAD_B = 30;
const PLOT_W = CANVAS_W - PAD_L - PAD_R;
const PLOT_H = CANVAS_H - PAD_T - PAD_B;

const MAX_SCALE = 24;

type ViewMode = 'rescaled' | 'amplitude' | 'magnitude';

/**
 * The six spins, in the order they appear in the symbol
 *
 *     { j1 j2 j3 }
 *     { j4 j5 j6 }
 *
 * and the tetrahedron edge each one labels. The columns of the symbol are pairs
 * of opposite edges: (j1, j4), (j2, j5), (j3, j6).
 */
const EDGE_OF_SPIN: [number, number][] = [
  [0, 1], // j1 = l12
  [0, 2], // j2 = l13
  [1, 2], // j3 = l23
  [2, 3], // j4 = l34
  [1, 3], // j5 = l24
  [0, 3], // j6 = l14
];

const SPIN_LABELS = ['j₁', 'j₂', 'j₃', 'j₄', 'j₅', 'j₆'];

interface Preset {
  id: string;
  label: string;
  spins: number[];
}

const PRESETS: Preset[] = [
  { id: 'regular', label: 'regular', spins: [1, 1, 1, 1, 1, 1] },
  { id: 'irregular', label: 'irregular', spins: [2, 3, 3, 2, 2, 3] },
  { id: 'lopsided', label: 'lopsided', spins: [1, 2, 2, 1, 2, 2] },
  { id: 'flattening', label: 'flattens as it grows', spins: [1, 1, 2, 2, 1, 1] },
  { id: 'closed', label: 'never closes', spins: [2, 2, 4, 2, 2, 4] },
];

/** The four triangles of the tetrahedron, as index triples into the spin list. */
const TRIADS: [number, number, number][] = [
  [0, 1, 2], // j1 j2 j3
  [0, 4, 5], // j1 j5 j6
  [3, 1, 5], // j4 j2 j6
  [3, 4, 2], // j4 j5 j3
];

interface Sample {
  k: number;
  spins: number[];
  exact: number;
  asymptotic: number;
  action: number;
  volume: number;
  geometric: boolean;
  /** 1/sqrt(12 pi V), the envelope the oscillation lives inside. */
  envelope: number;
  /** The exact symbol divided by that envelope: should approach cos(S + pi/4). */
  rescaled: number;
  cosine: number;
}

function sampleAt(base: number[], k: number): Sample {
  const spins = base.map((j) => j * k);
  const pr = ponzanoRegge(spins[0], spins[1], spins[2], spins[3], spins[4], spins[5]);
  const envelope = pr.geometric ? 1 / Math.sqrt(12 * Math.PI * pr.volume) : 0;
  return {
    k,
    spins,
    exact: pr.exact,
    asymptotic: pr.asymptotic,
    action: pr.action,
    volume: pr.volume,
    geometric: pr.geometric,
    envelope,
    rescaled: pr.geometric ? pr.exact / envelope : 0,
    cosine: pr.geometric ? Math.cos(pr.action + Math.PI / 4) : 0,
  };
}

function fmt(x: number): string {
  if (x === 0) return '0';
  const a = Math.abs(x);
  if (a >= 1e-4 && a < 1e5) return x.toPrecision(6);
  return x.toExponential(4);
}

interface Projected {
  x: number;
  y: number;
  depth: number;
}

/** Orthographic projection with a fixed tilt and a draggable azimuth. */
function project(v: Vec3, azimuth: number): Projected {
  const ca = Math.cos(azimuth);
  const sa = Math.sin(azimuth);
  const x = v.x * ca + v.z * sa;
  const z = -v.x * sa + v.z * ca;
  const ce = Math.cos(0.38);
  const se = Math.sin(0.38);
  return { x, y: v.y * ce - z * se, depth: v.y * se + z * ce };
}

/**
 * The Ponzano-Regge vertex amplitude, and the reason anybody believes spin foams
 * have anything to do with gravity.
 *
 * In three dimensions the spin foam vertex amplitude is the Wigner 6j symbol of
 * the six spins on the edges of a tetrahedron. That is a piece of pure
 * representation theory: no metric, no coordinates, nothing continuous. Ponzano
 * and Regge noticed in 1968 that for large spins it behaves like
 * cos(S_Regge + pi/4)/sqrt(12 pi V), where S_Regge is the discrete
 * Einstein-Hilbert action of the tetrahedron whose edge lengths are j + 1/2 and
 * V is its volume. Turn the scale up and the combinatorial object and the
 * classical action lock together.
 *
 * When the six spins are admissible but do not close into a Euclidean
 * tetrahedron there is no action and no volume, and the symbol stops
 * oscillating: it decays exponentially instead.
 */
export function PonzanoReggeVertex({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [base, setBase] = useState<number[]>([2, 3, 3, 2, 2, 3]);
  const [scale, setScale] = useState(1);
  const [mode, setMode] = useState<ViewMode>('rescaled');
  const [azimuth, setAzimuth] = useState(0.7);

  const admissible = useMemo(
    () => TRIADS.every(([a, b, c]) => isAdmissibleTriple(base[a], base[b], base[c])),
    [base]
  );

  const series = useMemo(() => {
    if (!admissible) return [] as Sample[];
    return Array.from({ length: MAX_SCALE }, (_, i) => sampleAt(base, i + 1));
  }, [base, admissible]);

  const current = series[scale - 1];

  const vertices = useMemo(() => {
    if (!current || !current.geometric) return null;
    const j = current.spins;
    return tetrahedronFromEdgeLengths(
      j[0] + 0.5,
      j[1] + 0.5,
      j[5] + 0.5,
      j[2] + 0.5,
      j[4] + 0.5,
      j[3] + 0.5
    );
  }, [current]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const xOf = (k: number) => PAD_L + ((k - 1) / (MAX_SCALE - 1)) * PLOT_W;

    if (series.length === 0) {
      ctx.fillStyle = '#f87171';
      ctx.font = '13px ui-sans-serif, system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(
        'These six spins fail the triangle conditions, so the symbol is identically zero.',
        CANVAS_W / 2,
        CANVAS_H / 2
      );
      ctx.textAlign = 'left';
      return;
    }

    // Shade the range of scales where the spins refuse to close into a tetrahedron.
    const step = PLOT_W / (MAX_SCALE - 1);
    for (const s of series) {
      if (s.geometric) continue;
      ctx.fillStyle = 'rgba(248,113,113,0.10)';
      ctx.fillRect(xOf(s.k) - step / 2, PAD_T, step, PLOT_H);
    }

    // Vertical marker on the scale the reader has selected.
    ctx.strokeStyle = 'rgba(148,163,184,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(xOf(scale), PAD_T);
    ctx.lineTo(xOf(scale), PAD_T + PLOT_H);
    ctx.stroke();

    let yOf: (v: number) => number;
    let gridValues: number[];
    let axisLabel: string;

    if (mode === 'magnitude') {
      const mags = series
        .map((s) => Math.abs(s.exact))
        .filter((m) => m > 0)
        .map((m) => Math.log10(m));
      const lo = Math.min(-14, ...mags) - 0.5;
      const hi = Math.max(0, ...mags) + 0.5;
      yOf = (v) => PAD_T + PLOT_H - ((v - lo) / (hi - lo)) * PLOT_H;
      gridValues = [];
      for (let g = Math.ceil(lo / 3) * 3; g <= hi; g += 3) gridValues.push(g);
      axisLabel = 'log₁₀';
    } else {
      const values =
        mode === 'rescaled'
          ? [1.35]
          : series.flatMap((s) => [Math.abs(s.exact), Math.abs(s.asymptotic)]);
      const span = Math.max(...values, 1e-6) * 1.1;
      yOf = (v) => PAD_T + PLOT_H / 2 - (v / span) * (PLOT_H / 2);
      gridValues = [-span, -span / 2, 0, span / 2, span];
      axisLabel = mode === 'rescaled' ? '×√(12πV)' : 'value';
    }

    ctx.strokeStyle = 'rgba(148,163,184,0.16)';
    ctx.fillStyle = '#64748b';
    ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'right';
    for (const g of gridValues) {
      const y = yOf(g);
      if (y < PAD_T - 1 || y > PAD_T + PLOT_H + 1) continue;
      ctx.beginPath();
      ctx.moveTo(PAD_L, y);
      ctx.lineTo(PAD_L + PLOT_W, y);
      ctx.stroke();
      ctx.fillText(
        mode === 'magnitude' ? `1e${g.toFixed(0)}` : g.toFixed(mode === 'rescaled' ? 1 : 3),
        PAD_L - 6,
        y + 3
      );
    }
    ctx.textAlign = 'left';

    const plotLine = (
      pick: (s: Sample) => number | null,
      colour: string,
      dashed: boolean,
      width: number
    ) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.setLineDash(dashed ? [5, 4] : []);
      ctx.beginPath();
      let pen = false;
      for (const s of series) {
        const v = pick(s);
        if (v === null || !Number.isFinite(v)) {
          pen = false;
          continue;
        }
        const x = xOf(s.k);
        const y = yOf(v);
        if (pen) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
        pen = true;
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = colour;
      for (const s of series) {
        const v = pick(s);
        if (v === null || !Number.isFinite(v)) continue;
        ctx.beginPath();
        ctx.arc(xOf(s.k), yOf(v), s.k === scale ? 3.6 : 2, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (mode === 'rescaled') {
      plotLine((s) => (s.geometric ? s.cosine : null), '#fbbf24', true, 1.6);
      plotLine((s) => (s.geometric ? s.rescaled : null), '#34d399', false, 2);
    } else if (mode === 'amplitude') {
      plotLine((s) => (s.geometric ? s.asymptotic : null), '#fbbf24', true, 1.6);
      plotLine((s) => s.exact, '#34d399', false, 2);
    } else {
      plotLine(
        (s) => (s.geometric ? Math.log10(s.envelope) : null),
        '#fbbf24',
        true,
        1.6
      );
      plotLine(
        (s) => (Math.abs(s.exact) > 0 ? Math.log10(Math.abs(s.exact)) : null),
        '#34d399',
        false,
        2
      );
    }

    // Axis.
    ctx.strokeStyle = 'rgba(148,163,184,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(PAD_L, PAD_T + PLOT_H);
    ctx.lineTo(PAD_L + PLOT_W, PAD_T + PLOT_H);
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = '10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    for (let k = 1; k <= MAX_SCALE; k += k < 4 ? 1 : 2) {
      ctx.fillText(String(k), xOf(k), PAD_T + PLOT_H + 14);
    }
    ctx.fillText('scale factor on every spin', CANVAS_W / 2, CANVAS_H - 4);
    ctx.textAlign = 'left';
    ctx.fillText(axisLabel, 4, PAD_T - 6);
  }, [series, mode, scale]);

  useEffect(() => {
    draw();
  }, [draw]);

  const setSpin = (index: number, delta: number) => {
    setBase((prev) => {
      const next = [...prev];
      next[index] = Math.min(6, Math.max(0.5, next[index] + delta));
      return next;
    });
  };

  const tetraSvg = useMemo(() => {
    if (!vertices) return null;
    const pts = vertices.map((v) => project(v, azimuth));
    const xs = pts.map((p) => p.x);
    const ys = pts.map((p) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const s = Math.min(150 / Math.max(maxX - minX, 1e-6), 120 / Math.max(maxY - minY, 1e-6));
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const screen = pts.map((p) => ({
      x: 100 + (p.x - cx) * s,
      y: 80 - (p.y - cy) * s,
      depth: p.depth,
    }));
    const edges = EDGE_OF_SPIN.map(([a, b], i) => ({
      i,
      a: screen[a],
      b: screen[b],
      depth: (screen[a].depth + screen[b].depth) / 2,
    })).sort((p, q) => p.depth - q.depth);
    return { screen, edges };
  }, [vertices, azimuth]);

  const error =
    current && current.geometric ? Math.abs(current.rescaled - current.cosine) : null;

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {PRESETS.map((p) => (
          <ToggleButton
            pressed={base.join() === p.spins.join()}
            onPressedChange={() => {
              setBase(p.spins);
              setScale(1);
            }}
            key={p.id}
          >
            {p.label}
          </ToggleButton>
        ))}
        <div className="ml-auto flex gap-1">
          {(
            [
              ['rescaled', 'rescaled'],
              ['amplitude', 'raw value'],
              ['magnitude', 'log |6j|'],
            ] as [ViewMode, string][]
          ).map(([id, label]) => (
            <ToggleButton pressed={mode === id} onPressedChange={() => setMode(id)} key={id}>
              {label}
            </ToggleButton>
          ))}
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        className="w-full rounded-md select-none"
      />

      <div className="mt-2 flex flex-wrap items-center gap-4 text-[11px] font-mono text-gray-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-4 h-0.5 bg-emerald-400" />
          exact 6j symbol
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-4 h-0.5 border-t border-dashed border-amber-400" />
          {mode === 'rescaled'
            ? 'cos(S + π/4)'
            : mode === 'amplitude'
              ? 'cos(S + π/4)/√(12πV)'
              : 'envelope 1/√(12πV)'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-sm bg-red-400/30" />
          no Euclidean tetrahedron
        </span>
      </div>

      <label className="mt-3 flex items-center gap-3 text-xs text-gray-300">
        <span className="font-mono whitespace-nowrap w-24">scale ×{scale}</span>
        <RangeInput
          min={1}
          max={MAX_SCALE}
          step={1}
          value={scale}
          onChange={(e) => setScale(parseInt(e.target.value, 10))}
          className="flex-1"
        />
        <span className="font-mono w-40 text-right text-emerald-300">
          {current ? current.spins.map(formatSpin).join(' ') : '—'}
        </span>
      </label>

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-gray-800/60 rounded-md p-2 flex flex-col items-center">
          {tetraSvg ? (
            <svg viewBox="0 0 200 160" className="w-full h-[150px]">
              {tetraSvg.edges.map((e) => (
                <g key={e.i}>
                  <line
                    x1={e.a.x}
                    y1={e.a.y}
                    x2={e.b.x}
                    y2={e.b.y}
                    stroke="#34d399"
                    strokeWidth={1.8}
                    strokeOpacity={0.35 + 0.55 * (e.depth > 0 ? 1 : 0)}
                  />
                  <text
                    x={(e.a.x + e.b.x) / 2}
                    y={(e.a.y + e.b.y) / 2 - 3}
                    fill="#a7f3d0"
                    fontSize={9}
                    fontFamily="ui-monospace, monospace"
                    textAnchor="middle"
                  >
                    {formatSpin(current ? current.spins[e.i] : base[e.i])}
                  </text>
                </g>
              ))}
              {tetraSvg.screen.map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r={2.6} fill="#fbbf24" />
              ))}
            </svg>
          ) : (
            <div className="h-[150px] flex items-center justify-center text-center text-[11px] text-red-300 px-3 leading-relaxed">
              {admissible
                ? 'These edge lengths do not close into a Euclidean tetrahedron. There is no Regge action and no volume to put in the formula.'
                : 'Not admissible: at least one of the four triangles fails the triangle inequalities, or its spins do not sum to an integer.'}
            </div>
          )}
          <RangeInput
            min={0}
            max={6.283}
            step={0.01}
            value={azimuth}
            onChange={(e) => setAzimuth(parseFloat(e.target.value))}
            className="w-full mt-1"
            aria-label="rotate the tetrahedron"
          />
        </div>

        <div className="sm:col-span-2 grid grid-cols-2 gap-2 text-xs font-mono">
          <div className="bg-gray-800/60 rounded-md px-3 py-2">
            <div className="text-gray-500 text-[10px] uppercase tracking-wide">
              exact {'{6j}'}
            </div>
            <div className="text-emerald-300">{current ? fmt(current.exact) : '—'}</div>
          </div>
          <div className="bg-gray-800/60 rounded-md px-3 py-2">
            <div className="text-gray-500 text-[10px] uppercase tracking-wide">
              asymptotic formula
            </div>
            <div className="text-amber-300">
              {current && current.geometric ? fmt(current.asymptotic) : 'not defined'}
            </div>
          </div>
          <div className="bg-gray-800/60 rounded-md px-3 py-2">
            <div className="text-gray-500 text-[10px] uppercase tracking-wide">
              Regge action S
            </div>
            <div className="text-gray-300">
              {current && current.geometric ? current.action.toFixed(4) : '—'}
            </div>
          </div>
          <div className="bg-gray-800/60 rounded-md px-3 py-2">
            <div className="text-gray-500 text-[10px] uppercase tracking-wide">volume V</div>
            <div className="text-gray-300">
              {current && current.geometric ? current.volume.toFixed(4) : '—'}
            </div>
          </div>
          <div className="bg-gray-800/60 rounded-md px-3 py-2 col-span-2">
            <div className="text-gray-500 text-[10px] uppercase tracking-wide">
              discrepancy, measured against the envelope
            </div>
            <div className={error !== null && error < 0.02 ? 'text-emerald-300' : 'text-gray-300'}>
              {error !== null
                ? `|√(12πV)·{6j} − cos(S+π/4)| = ${error.toFixed(5)}`
                : 'the oscillating branch does not apply here'}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-2">
        {base.map((j, i) => (
          <div key={i} className="bg-gray-800/60 rounded-md px-2 py-1.5 text-center">
            <div className="text-gray-500 text-[10px] font-mono">{SPIN_LABELS[i]}</div>
            <div className="flex items-center justify-between gap-1">
              <button
                onClick={() => setSpin(i, -0.5)}
                className="w-5 h-5 rounded bg-gray-700 text-gray-300 hover:bg-gray-600 text-xs leading-none"
                aria-label={`decrease ${SPIN_LABELS[i]}`}
              >
                −
              </button>
              <span className="font-mono text-xs text-emerald-300">{formatSpin(j)}</span>
              <button
                onClick={() => setSpin(i, 0.5)}
                className="w-5 h-5 rounded bg-gray-700 text-gray-300 hover:bg-gray-600 text-xs leading-none"
                aria-label={`increase ${SPIN_LABELS[i]}`}
              >
                +
              </button>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        Start on the irregular preset and drag the scale. The green curve is the exact 6j
        symbol, computed from the Racah sum with no geometry anywhere in it; the dashed amber
        curve is the cosine of the Regge action of the tetrahedron whose edges are
        j + 1/2 long. At scale one they are already close and by scale twenty the discrepancy is
        a few parts in a thousand, falling roughly as one over the spin. The oscillation is not
        a coincidence of this configuration: change any of the six spins and both curves change
        together. Switch to log |6j| and pick &ldquo;never closes&rdquo;: those spins pass every
        triangle inequality but no Euclidean tetrahedron has those edges, so there is no action
        to oscillate with and the symbol falls off a cliff instead, straight down a log axis.
        The exponential decay of the non-geometric branch is real, but the library only
        evaluates the oscillating formula, so nothing is drawn in amber there.
      </p>
    </div>
  );
}
