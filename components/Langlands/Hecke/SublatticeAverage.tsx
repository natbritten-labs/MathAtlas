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
  ToggleButton,
} from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import {
  type Surd,
  bigRatio,
  characteristicPolynomial,
  cuspBasisSeries,
  eigenData,
  eigenvalueOf,
  formatBig,
  formatPolynomial,
  formatSurd,
  heckeMatrix,
  heckeRows,
  heckeTn,
  inSublattice,
  integerCombination,
  sublatticesOfIndex,
  surdCombination,
  surdEquals,
  surdMul,
  surdToNumber,
} from '@/lib/langlands/hecke';
import { deltaSeries, eisenstein } from '@/lib/langlands/qseries';
import {
  INK,
  SERIES,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useAnimationLoop,
  useCanvas,
} from '../shared/canvas';
import { EMERALD, ROSE, SKY, sup } from './useTau';

/**
 * Two linked panels. Top: a lattice and its sublattices of index p, the p + 1
 * things a Hecke operator sums over. Bottom: the same operator on a
 * q-expansion, where it resamples the row of coefficients. The prime is
 * shared between the panels.
 */

type Vec = [number, number];
type FormId = 'delta' | 'e4' | 'w24';
type Mix = number | 'plus' | 'minus';

const PRIMES = [2, 3, 5, 7] as const;
const LATTICE_HEIGHT = 360;
const CURVE_HEIGHT = 250;
const MAX_EXP = 64;
const ROWS = 7;
const MIX_RANGE = 7000;
const CURVE_MARGIN = { left: 56, right: 14, top: 16, bottom: 38 };
const MAX_LENGTH = 1.25;
const MIN_LENGTH = 0.55;
const MIN_AREA = 0.3;

const PRESETS: Record<string, { name: string; basis: [Vec, Vec] }> = {
  generic: { name: 'Generic', basis: [[1.05, 0.12], [0.32, 0.92]] },
  square: { name: 'Square', basis: [[1, 0], [0, 1]] },
  hexagonal: { name: 'Hexagonal', basis: [[1, 0], [0.5, Math.sqrt(3) / 2]] },
};

const FORM_WEIGHT: Record<FormId, number> = { delta: 12, e4: 4, w24: 24 };

function latticeScale(width: number, height: number, p: number): number {
  return Math.min(46, (0.46 * Math.min(width, height)) / (p * MAX_LENGTH));
}

function compact(v: number): string {
  if (v === 0) return '0';
  const a = Math.abs(v);
  const body = a >= 1e9 ? `${(a / 1e9).toFixed(1)}B` : a >= 1e6 ? `${(a / 1e6).toFixed(1)}M` : a >= 1e3 ? `${(a / 1e3).toFixed(1)}k` : a.toFixed(0);
  return (v < 0 ? '−' : '') + body;
}

function decimal(v: number): string {
  const text = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return (v < 0 ? '−' : '') + text;
}

function arrow(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, colour: string, width = 2) {
  const angle = Math.atan2(y1 - y0, x1 - x0);
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - 9 * Math.cos(angle - 0.4), y1 - 9 * Math.sin(angle - 0.4));
  ctx.lineTo(x1 - 9 * Math.cos(angle + 0.4), y1 - 9 * Math.sin(angle + 0.4));
  ctx.closePath();
  ctx.fill();
}

/** One row of the resampling table, already formatted. */
interface DisplayRow {
  m: number;
  original: string;
  sampled: string;
  shifted: string | null;
  result: string;
  ratio: string;
}

export function SublatticeAverage() {
  const [p, setP] = useState<number>(2);
  const [which, setWhich] = useState(0);
  const [basis, setBasis] = useState<[Vec, Vec]>(PRESETS.generic.basis);
  const [cycling, setCycling] = useState(false);
  const [form, setForm] = useState<FormId>('delta');
  const [mix, setMix] = useState<Mix>(0);
  const dragging = useRef<0 | 1 | null>(null);
  const cycleClock = useRef(0);
  const curveDrag = useRef(false);

  const subs = useMemo(() => sublatticesOfIndex(p), [p]);
  const sub = subs[Math.min(which, subs.length - 1)];

  useAnimationLoop((dt) => {
    cycleClock.current += dt;
    if (cycleClock.current > 1.1) {
      cycleClock.current = 0;
      setWhich((w) => (w + 1) % subs.length);
    }
  }, cycling);

  const choosePrime = (next: number) => {
    setP(next);
    setWhich(0);
  };

  // ---- the lattice picture -------------------------------------------------

  const latticeRef = useCanvas(
    (ctx, width, height) => {
      const scale = latticeScale(width, height, p);
      const cx = width / 2;
      const cy = height / 2;
      const [w1, w2] = basis;
      const at = (x: number, y: number): Vec => [cx + scale * (x * w1[0] + y * w2[0]), cy - scale * (x * w1[1] + y * w2[1])];

      // the sublattice's fundamental parallelogram, spanned by a·ω₁ + b·ω₂ and d·ω₂
      const o = at(0, 0);
      const u = at(sub.a, sub.b);
      const v = at(0, sub.d);
      const uv = at(sub.a, sub.b + sub.d);
      ctx.fillStyle = INK.automorphicSoft;
      ctx.beginPath();
      ctx.moveTo(o[0], o[1]);
      ctx.lineTo(u[0], u[1]);
      ctx.lineTo(uv[0], uv[1]);
      ctx.lineTo(v[0], v[1]);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = INK.automorphic;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // the parent's fundamental parallelogram
      const e1 = at(1, 0);
      const e2 = at(0, 1);
      const e12 = at(1, 1);
      ctx.strokeStyle = INK.truth;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(e1[0], e1[1]);
      ctx.lineTo(e12[0], e12[1]);
      ctx.lineTo(e2[0], e2[1]);
      ctx.stroke();
      ctx.setLineDash([]);

      // points: the parent lattice faded, the sublattice bright
      const reach = 44;
      const small = scale < 24 ? 1.6 : 2.2;
      const big = scale < 24 ? 3.4 : 4.6;
      for (let x = -reach; x <= reach; x++) {
        for (let y = -reach; y <= reach; y++) {
          const [px, py] = at(x, y);
          if (px < -6 || px > width + 6 || py < -6 || py > height + 6) continue;
          if (inSublattice(sub, x, y)) disc(ctx, px, py, big, INK.automorphic);
          else disc(ctx, px, py, small, INK.muted);
        }
      }

      // the sublattice's basis, then the parent's draggable basis on top
      arrow(ctx, o[0], o[1], u[0], u[1], INK.automorphic, 2);
      arrow(ctx, o[0], o[1], v[0], v[1], INK.automorphic, 2);
      arrow(ctx, o[0], o[1], e1[0], e1[1], INK.accent, 2.5);
      arrow(ctx, o[0], o[1], e2[0], e2[1], INK.accent, 2.5);
      disc(ctx, e1[0], e1[1], 6, INK.accent);
      disc(ctx, e2[0], e2[1], 6, INK.accent);
      disc(ctx, o[0], o[1], 4, INK.truth);
      label(ctx, 'ω₁', e1[0] + 9, e1[1] + 12, INK.accent);
      label(ctx, 'ω₂', e2[0] + 9, e2[1] - 10, INK.accent);
      const first = `${sub.a === 1 ? '' : sub.a}ω₁${sub.b === 0 ? '' : ` + ${sub.b === 1 ? '' : sub.b}ω₂`}`;
      const second = `${sub.d === 1 ? '' : sub.d}ω₂`;
      if (sub.a !== 1 || sub.b !== 0) label(ctx, first, u[0] + 9, u[1] + 12, INK.automorphic);
      if (sub.d !== 1) label(ctx, second, v[0] + 9, v[1] - 10, INK.automorphic);
      label(ctx, `sublattice ${Math.min(which, subs.length - 1) + 1} of ${subs.length}`, 12, 16, INK.text);
    },
    [basis, sub, p, which, subs.length],
  );

  const grab = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const width = e.currentTarget.clientWidth;
    const height = e.currentTarget.clientHeight;
    const scale = latticeScale(width, height, p);
    let best: 0 | 1 | null = null;
    let bestDist = 30;
    basis.forEach((w, i) => {
      const d = Math.hypot(px - (width / 2 + scale * w[0]), py - (height / 2 - scale * w[1]));
      if (d < bestDist) {
        bestDist = d;
        best = i as 0 | 1;
      }
    });
    dragging.current = best;
    if (best !== null) e.currentTarget.setPointerCapture(e.pointerId);
  };

  const drag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const i = dragging.current;
    if (i === null) return;
    const [px, py] = pointerPos(e);
    const width = e.currentTarget.clientWidth;
    const height = e.currentTarget.clientHeight;
    const scale = latticeScale(width, height, p);
    let x = (px - width / 2) / scale;
    let y = (height / 2 - py) / scale;
    const len = Math.hypot(x, y);
    if (len < 1e-6) return;
    const clamped = Math.max(MIN_LENGTH, Math.min(MAX_LENGTH, len));
    x = (x * clamped) / len;
    y = (y * clamped) / len;
    const other = basis[1 - i];
    // keep the pair a genuine basis, with ω₂ to the left of ω₁
    const area = i === 0 ? x * other[1] - y * other[0] : other[0] * y - other[1] * x;
    if (area < MIN_AREA) return;
    setBasis(i === 0 ? [[x, y], other] : [other, [x, y]]);
  };

  // ---- the q-expansion -----------------------------------------------------

  const weight = FORM_WEIGHT[form];
  const series = useMemo(() => {
    const [g1, g2] = cuspBasisSeries(24, MAX_EXP);
    return { delta: deltaSeries(MAX_EXP), e4: eisenstein(4, MAX_EXP), g1, g2 };
  }, []);
  const eigen = useMemo(() => eigenData(24), []);
  const radicand = eigen.radicand;
  const matrix = useMemo(() => heckeMatrix(24, p), [p]);
  const charPoly = useMemo(() => formatPolynomial(characteristicPolynomial(matrix)), [matrix]);

  const mixValue = mix === 'plus' ? surdToNumber(eigen.mix[0], radicand) : mix === 'minus' ? surdToNumber(eigen.mix[1], radicand) : mix;
  const firstRow = form === 'e4' ? 0 : 1;

  const table = useMemo((): { rows: DisplayRow[]; constant: boolean; eigenvalue: string | null } => {
    if (form === 'w24' && typeof mix !== 'number') {
      // an eigen-direction: coefficients are exact numbers x + y√d
      const c: Surd = mix === 'plus' ? eigen.mix[0] : eigen.mix[1];
      const f = surdCombination(series.g1, series.g2, c);
      const xs = heckeRows(f.map((s) => s.x), p, 24, ROWS, 1);
      const ys = heckeRows(f.map((s) => s.y), p, 24, ROWS, 1);
      const lambda = f[p];
      const d = BigInt(radicand);
      let constant = true;
      const rows = xs.map((rx, i) => {
        const ry = ys[i];
        const result = { x: rx.result, y: ry.result };
        if (!surdEquals(result, surdMul(lambda, f[rx.m], d))) constant = false;
        return {
          m: rx.m,
          original: formatSurd({ x: rx.original, y: ry.original }, radicand),
          sampled: formatSurd({ x: rx.sampled, y: ry.sampled }, radicand),
          shifted: rx.shifted === null || ry.shifted === null ? null : formatSurd({ x: rx.shifted, y: ry.shifted }, radicand),
          result: formatSurd(result, radicand),
          ratio: decimal(surdToNumber(lambda, radicand)),
        };
      });
      return { rows, constant, eigenvalue: `${formatSurd(lambda, radicand)} ≈ ${decimal(surdToNumber(lambda, radicand))}` };
    }
    const f = form === 'delta' ? series.delta : form === 'e4' ? series.e4 : integerCombination(series.g1, series.g2, mix as number);
    const lambda = eigenvalueOf(f, heckeTn(f, p, weight));
    const rows = heckeRows(f, p, weight, ROWS, firstRow).map((row) => ({
      m: row.m,
      original: formatBig(row.original),
      sampled: formatBig(row.sampled),
      shifted: row.shifted === null ? null : formatBig(row.shifted),
      result: formatBig(row.result),
      ratio: row.original === BigInt(0) ? '—' : lambda !== null ? formatBig(lambda) : decimal(bigRatio(row.result, row.original)),
    }));
    return { rows, constant: lambda !== null, eigenvalue: lambda === null ? null : formatBig(lambda) };
  }, [form, mix, p, weight, firstRow, series, eigen, radicand]);

  // the ratio curves for weight 24: (T_p f)(m) / f(m) as a function of the mixing number c
  const curves = useMemo(() => {
    const t1 = heckeTn(series.g1, p, 24);
    const t2 = heckeTn(series.g2, p, 24);
    const out: [number, number][][] = [];
    for (let m = 1; m <= 6; m++) {
      const [a, b, c0, c1] = [Number(t1[m]), Number(t2[m]), Number(series.g1[m]), Number(series.g2[m])];
      const pts: [number, number][] = [];
      let lastSign = 0;
      for (let i = 0; i <= 560; i++) {
        const c = -MIX_RANGE + (2 * MIX_RANGE * i) / 560;
        const den = c0 + c * c1;
        const sign = Math.sign(den);
        if (lastSign !== 0 && sign !== lastSign) pts.push([c, NaN]);
        lastSign = sign;
        pts.push([c, den === 0 ? NaN : (a + b * c) / den]);
      }
      out.push(pts);
    }
    return out;
  }, [series, p]);

  const yMax = 2.6 * Math.pow(p, 11.5);
  const eigenAtP = useMemo(
    () => eigen.mix.map((c) => surdCombination(series.g1, series.g2, c)[p]) as [Surd, Surd],
    [eigen, series, p],
  );

  const curveRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [-MIX_RANGE, MIX_RANGE], [-yMax, yMax], CURVE_MARGIN);
      const yTick = yMax / 2.6;
      drawAxes(ctx, plot, [-6000, -3000, 0, 3000, 6000], [-2 * yTick, -yTick, 0, yTick, 2 * yTick], {
        xLabel: 'c, in the form ΔE₄³ + c·Δ²',
        yLabel: `(T_${p} f)(n) / a(n)`,
        fmtX: compact,
        fmtY: compact,
      });
      curves.forEach((pts, i) => drawCurve(ctx, plot, pts, SERIES[i % SERIES.length], 1.6));
      // where every curve crosses: the two eigen-directions
      eigen.mix.forEach((c, i) => {
        const x = plot.x(surdToNumber(c, radicand));
        const y = plot.y(surdToNumber(eigenAtP[i], radicand));
        ctx.strokeStyle = INK.match;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, 2 * Math.PI);
        ctx.stroke();
        disc(ctx, x, y, 3, INK.match);
      });
      const x = plot.x(mixValue);
      ctx.strokeStyle = INK.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, plot.top);
      ctx.lineTo(x, plot.top + plot.height);
      ctx.stroke();
      label(ctx, `c = ${typeof mix === 'number' ? compact(mix) : decimal(mixValue)}`, Math.min(Math.max(x, plot.left + 44), plot.left + plot.width - 44), plot.top + 10, INK.accent, 'center');
      curves.forEach((_, i) => {
        label(ctx, `n = ${i + 1}`, plot.left + 8 + i * 46, plot.top + plot.height - 10, SERIES[i % SERIES.length]);
      });
    },
    [curves, mix, mixValue, p, yMax, eigenAtP],
  );

  const pickMix = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const plot = makePlot(e.currentTarget.clientWidth, CURVE_HEIGHT, [-MIX_RANGE, MIX_RANGE], [-yMax, yMax], CURVE_MARGIN);
    const c = Math.round(plot.xInv(px));
    // snap to an eigen-direction when the pointer is within a few pixels of it
    const snap = (2 * MIX_RANGE * 5) / plot.width;
    if (Math.abs(c - surdToNumber(eigen.mix[0], radicand)) < snap) setMix('plus');
    else if (Math.abs(c - surdToNumber(eigen.mix[1], radicand)) < snap) setMix('minus');
    else setMix(Math.max(-MIX_RANGE, Math.min(MIX_RANGE, c)));
  };

  const pk = `${p}${sup(weight - 1)}`;
  const formName =
    form === 'delta' ? 'Δ' : form === 'e4' ? 'E₄' : mix === 'plus' ? 'the first eigenform' : mix === 'minus' ? 'the second eigenform' : `ΔE₄³ ${mix < 0 ? '−' : '+'} ${Math.abs(mix).toLocaleString('en-US')}·Δ²`;
  const tiles = Array.from({ length: p * ROWS + 1 }, (_, i) => i);

  return (
    <DemoFrame>
      <canvas
        ref={latticeRef}
        className="block w-full cursor-grab touch-none active:cursor-grabbing"
        style={{ height: LATTICE_HEIGHT }}
        aria-label={`A lattice with draggable basis vectors and one of its ${subs.length} sublattices of index ${p}`}
        onPointerDown={grab}
        onPointerMove={drag}
        onPointerUp={() => {
          dragging.current = null;
        }}
        onPointerCancel={() => {
          dragging.current = null;
        }}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Prime p</span>
            <OptionGroup<number>
              aria-label="Prime p"
              value={p}
              onValueChange={choosePrime}
              options={PRIMES.map((v) => ({ value: v, label: String(v) }))}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Lattice</span>
            {Object.entries(PRESETS).map(([key, preset]) => (
              <ActionButton key={key} onClick={() => setBasis(preset.basis)}>
                {preset.name}
              </ActionButton>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Sublattice of index {p}</span>
          <OptionGroup<number>
            aria-label={`Which sublattice of index ${p}`}
            value={Math.min(which, subs.length - 1)}
            onValueChange={(v) => {
              setCycling(false);
              setWhich(v);
            }}
            options={subs.map((_, i) => ({ value: i, label: String(i + 1) }))}
          />
          <ActionButton onClick={() => setWhich((w) => (w + 1) % subs.length)}>Next</ActionButton>
          <ToggleButton pressed={cycling} onPressedChange={setCycling}>
            {cycling ? 'Pause' : 'Play'}
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${p} + 1 = ${subs.length}`} label={`sublattices of index ${p}`} tone="cyan" />
          <DemoStat
            value={`(${sub.a}, ${sub.b}), (0, ${sub.d})`}
            label="this one in Hermite normal form: its basis in terms of ω₁, ω₂"
            tone="cyan"
          />
          <DemoStat value={`${sub.a} × ${sub.d} = ${sub.a * sub.d}`} label="its index: the blue cell is this many dashed cells" tone="cyan" />
          <DemoStat value={`1 in ${p}`} label="points of the parent lattice it keeps" tone="cyan" />
        </div>
        <DemoNote>
          Drag the violet arrows ω₁ and ω₂ to change the lattice. Faded dots are the parent lattice, bright dots the
          sublattice, and the blue cell is its fundamental parallelogram. A modular form F is a function of lattices;
          the Hecke operator T<sub>p</sub> replaces F(L) by the sum of F over these {subs.length} sublattices, times a
          fixed power of p.
        </DemoNote>

        <div className="space-y-4 border-t pt-4">
          <div className="text-sm font-semibold">
            The same operator on a q-expansion: (T<sub>p</sub> f)(n) = a(pn) + p<sup>k−1</sup> a(n/p)
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Form f</span>
            <OptionGroup<FormId>
              aria-label="Modular form"
              value={form}
              onValueChange={setForm}
              options={[
                { value: 'delta', label: 'Δ (weight 12)' },
                { value: 'e4', label: 'E₄ (weight 4)' },
                { value: 'w24', label: 'weight 24: ΔE₄³ + c·Δ²' },
              ]}
            />
          </div>

          <div>
            <div className="flex flex-wrap gap-[3px]" aria-hidden="true">
              {tiles.map((i) => (
                <div
                  key={i}
                  className={`flex h-6 min-w-6 items-center justify-center rounded-[3px] px-1 font-mono text-[10px] ${
                    i % p === 0 ? 'bg-sky-400 font-bold text-slate-950' : 'bg-sky-400/15 text-muted-foreground'
                  }`}
                >
                  {i}
                </div>
              ))}
            </div>
            <div className="mt-1.5 text-[10px] text-muted-foreground">
              The exponents of q in f. T<sub>{p}</sub> lifts out every {p === 2 ? 'second' : p === 3 ? 'third' : `${p}th`}{' '}
              coefficient (bright) and closes the gaps, so the coefficient of q<sup>{p}n</sup> lands at qⁿ; then it
              adds a copy of f spread out to the exponents {p}, {2 * p}, {3 * p}, … and multiplied by {pk}.
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full whitespace-nowrap text-right font-mono text-xs tabular-nums">
              <thead className="text-muted-foreground">
                <tr className="border-b">
                  <th className="px-3 py-1.5 text-left font-medium">n</th>
                  <th className="px-3 py-1.5 font-medium">a(n)</th>
                  <th className="px-3 py-1.5 font-medium">a({p}n)</th>
                  <th className="px-3 py-1.5 font-medium">
                    {pk} · a(n/{p})
                  </th>
                  <th className="px-3 py-1.5 font-medium">
                    sum: (T<sub>{p}</sub> f)(n)
                  </th>
                  <th className="px-3 py-1.5 font-medium">ratio to a(n)</th>
                </tr>
              </thead>
              <tbody>
                {table.rows.map((row) => (
                  <tr key={row.m} className="border-b last:border-b-0">
                    <td className="px-3 py-1 text-left text-muted-foreground">{row.m}</td>
                    <td className="px-3 py-1 text-muted-foreground">{row.original}</td>
                    <td className={`px-3 py-1 ${SKY}`}>{row.sampled}</td>
                    <td className={`px-3 py-1 ${SKY}`}>{row.shifted ?? '·'}</td>
                    <td className="px-3 py-1 text-foreground">{row.result}</td>
                    <td className={`px-3 py-1 font-bold ${table.constant ? EMERALD : ROSE}`}>{row.ratio}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <DemoCallout tone={table.constant ? 'emerald' : 'rose'}>
            {table.constant ? (
              <>
                <strong>The ratio column is constant.</strong> T<sub>{p}</sub> multiplies {formName} by{' '}
                <span className="font-mono">{table.eigenvalue}</span>
                {form === 'delta' && <>, which is τ({p}), the coefficient of q<sup>{p}</sup> in Δ itself</>}
                {form === 'e4' && (
                  <>
                    , which is 1 + {p}
                    <sup>3</sup>
                  </>
                )}
                {form === 'w24' && <>, an irrational number, and that number is again the form’s own coefficient of q<sup>{p}</sup></>}
                . The form is an <em>eigenform</em>.
              </>
            ) : (
              <>
                <strong>The ratios are all different.</strong> T<sub>{p}</sub> does not simply rescale {formName}: it
                turns it into a different form of weight 24. Slide c, or drag in the chart below, towards a green
                ring.
              </>
            )}
          </DemoCallout>

          {form === 'w24' && (
            <>
              <canvas
                ref={curveRef}
                className="block w-full cursor-ew-resize touch-none rounded-lg"
                style={{ height: CURVE_HEIGHT }}
                aria-label="The ratios of the first six coefficients as functions of the mixing number c; all six curves cross at two values of c"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  curveDrag.current = true;
                  pickMix(e);
                }}
                onPointerMove={(e) => {
                  if (curveDrag.current) pickMix(e);
                }}
                onPointerUp={() => {
                  curveDrag.current = false;
                }}
                onPointerCancel={() => {
                  curveDrag.current = false;
                }}
              />
              <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                <LabeledSlider
                  label="Mixing number c"
                  value={Math.round(mixValue)}
                  displayValue={typeof mix === 'number' ? mix.toLocaleString('en-US').replace('-', '−') : formatSurd(mix === 'plus' ? eigen.mix[0] : eigen.mix[1], radicand)}
                  min={-MIX_RANGE}
                  max={MIX_RANGE}
                  onValueChange={(v) => setMix(v)}
                />
                <div className="flex flex-wrap gap-2">
                  <ActionButton primary={mix === 'plus'} tone="emerald" onClick={() => setMix('plus')}>
                    c = {formatSurd(eigen.mix[0], radicand)}
                  </ActionButton>
                  <ActionButton primary={mix === 'minus'} tone="emerald" onClick={() => setMix('minus')}>
                    c = {formatSurd(eigen.mix[1], radicand)}
                  </ActionButton>
                  <ActionButton onClick={() => setMix(0)}>c = 0</ActionButton>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <div className="inline-grid grid-cols-2 gap-x-4 gap-y-0.5 border-x-2 border-foreground/50 px-2 font-mono text-sm font-bold tabular-nums text-module">
                    <span className="text-right">{formatBig(matrix[0][0])}</span>
                    <span className="text-right">{formatBig(matrix[0][1])}</span>
                    <span className="text-right">{formatBig(matrix[1][0])}</span>
                    <span className="text-right">{formatBig(matrix[1][1])}</span>
                  </div>
                  <div className="mt-1 text-[10px] leading-tight text-muted-foreground">
                    the matrix of T<sub>{p}</sub> in the basis ΔE₄³, Δ²: neither column has a single entry, so neither
                    basis form is merely rescaled
                  </div>
                </div>
                <div>
                  <div className="break-words font-mono text-sm font-bold text-module">
                    <MathText>{charPoly}</MathText>
                  </div>
                  <div className="mt-1 text-[10px] leading-tight text-muted-foreground">
                    its characteristic polynomial, which has no whole-number roots
                  </div>
                </div>
                <div>
                  <div className={`font-mono text-sm font-bold ${EMERALD}`}>
                    <div>{formatSurd(eigenAtP[0], radicand)}</div>
                    <div>{formatSurd(eigenAtP[1], radicand)}</div>
                  </div>
                  <div className="mt-1 text-[10px] leading-tight text-muted-foreground">
                    its two eigenvalues, about {decimal(surdToNumber(eigenAtP[0], radicand))} and{' '}
                    {decimal(surdToNumber(eigenAtP[1], radicand))}
                  </div>
                </div>
              </div>
              <DemoNote>
                Each curve is one ratio (T<sub>{p}</sub> f)(n) / a(n), for n = 1 to 6, as c varies. For most c they
                disagree. They all pass through the same two points (green rings), at c = −156 ± 12√144169, and those
                two values of c do not depend on the prime: the same two forms are eigenforms of every T<sub>p</sub>.
                Their coefficients are no longer whole numbers but numbers of the form x + y√144169.
              </DemoNote>
            </>
          )}
          {form !== 'w24' && (
            <DemoNote>
              Blue columns are the two pieces the operator adds together; a dot means p does not divide n, so there is
              no second piece. The last column divides the result by the coefficient a(n) the form started with. All
              numbers are exact.
            </DemoNote>
          )}
        </div>
      </DemoControls>
    </DemoFrame>
  );
}
