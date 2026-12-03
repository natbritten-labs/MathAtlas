'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { type Complex, cabs, cmul, complex, csub } from '@/lib/rh/complex';
import { zetaZerosUpTo } from '@/lib/rh/zeta';
import {
  DICTIONARY,
  arithmeticTable,
  closedForm,
  convolutionTerms,
  dirichletConvolve,
  dirichletSeries,
  dirichletSeriesMany,
  dirichletTailBound,
  logDerivativeProfile,
  sameSequence,
  type SequenceId,
} from '@/lib/rh/dirichlet';
import {
  INK,
  disc,
  domainColour,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  pointerPos,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { Key, Legend, grouped } from './shared';

/**
 * The dictionary between sequences and functions: a sequence a(n) on the left,
 * a closed form in ζ on the right, both evaluated at a complex point the
 * reader drags; Dirichlet convolution as multiplication of series; and the
 * logarithmic derivative, whose series mentions only prime powers and whose
 * size along a vertical line rises at the heights of the zeros.
 */

/** Terms of each series that are added up. */
const TERMS = 10_000;
const BARS = 24;
const RE_RANGE: [number, number] = [0, 5];
const IM_RANGE: [number, number] = [-18, 18];
const FIELD_COLS = 100;
const FIELD_ROWS = 72;
const PLANE_MARGIN = { left: 46, right: 12, top: 12, bottom: 38 };
const T_MAX = 60;
const PROFILE_POINTS = 241;
const PRIME_CUTS = [
  { value: 30, label: 'prime powers to 30' },
  { value: 300, label: 'to 300' },
  { value: 3000, label: 'to 3000' },
];

/** Sequences a convolution can turn out to be, beyond the rows of the table. */
const EXTRA: { id: SequenceId; sequence: string; closedForm: string }[] = [
  { id: 'unit', sequence: 'e(n), which is 1 at n = 1 and 0 everywhere else', closedForm: '1' },
  { id: 'n', sequence: 'n', closedForm: 'ζ(s − 1)' },
  { id: 'log', sequence: 'ln n', closedForm: '−ζ′(s)' },
];

const SEQUENCE_OPTIONS = DICTIONARY.map((row) => ({ value: row.id, label: row.sequence }));

function formatComplex(z: Complex, decimals = 5): string {
  if (!Number.isFinite(z.re) || !Number.isFinite(z.im)) return '—';
  return `${fixed(z.re, decimals)} ${z.im < 0 ? '−' : '+'} ${fixed(Math.abs(z.im), decimals)}i`;
}

function formatValue(v: number): string {
  return Number.isInteger(v) ? String(v).replace('-', '−') : fixed(v, 3);
}

export function TheDirichletSeriesMachine() {
  const [selected, setSelected] = useState<SequenceId>('lambda');
  const [partner, setPartner] = useState<SequenceId>('one');
  const [s, setS] = useState<Complex>(complex(2, 4));
  const [n, setN] = useState(12);
  const [sigma, setSigma] = useState(1.2);
  const [cut, setCut] = useState(300);

  const tables = useMemo(() => {
    const out = {} as Record<SequenceId, Float64Array>;
    for (const row of DICTIONARY) out[row.id] = arithmeticTable(row.id, TERMS);
    for (const extra of EXTRA) out[extra.id] = arithmeticTable(extra.id, TERMS);
    return out;
  }, []);

  const row = DICTIONARY.find((r) => r.id === selected) ?? DICTIONARY[0];
  const partnerRow = DICTIONARY.find((r) => r.id === partner) ?? DICTIONARY[0];

  const [painting, setPainting] = useState(true);
  const [paintTick, setPaintTick] = useState(0);

  const select = (id: SequenceId) => {
    const next = DICTIONARY.find((r) => r.id === id);
    if (!next) return;
    setSelected(id);
    if (s.re < next.abscissa + 0.1) setS(complex(next.abscissa + 0.5, s.im));
    setPainting(true);
  };

  // ---- Both sides of every row at s ---------------------------------------
  const values = useMemo(() => {
    const sums = dirichletSeriesMany(DICTIONARY.map((r) => tables[r.id]), s, TERMS);
    return DICTIONARY.map((r, j) => {
      const closed = closedForm(r.id, s);
      const series = s.re > r.abscissa ? sums[j] : null;
      return { row: r, closed, series, gap: series ? cabs(csub(series, closed)) : NaN };
    });
  }, [s, tables]);
  const current = values.find((v) => v.row.id === selected) ?? values[0];
  const tailBound = dirichletTailBound(row.growth, s.re, TERMS);

  // ---- The right-hand side as a picture, painted in slices ----------------
  const field = useRef<{ id: SequenceId | null; rowsDone: number; canvas: HTMLCanvasElement | null; image: ImageData | null }>({
    id: null,
    rowsDone: 0,
    canvas: null,
    image: null,
  });

  useChunkedLoop(
    (budgetMs) => {
      const f = field.current;
      if (!f.canvas) {
        f.canvas = document.createElement('canvas');
        f.canvas.width = FIELD_COLS;
        f.canvas.height = FIELD_ROWS;
      }
      const ctx = f.canvas.getContext('2d');
      if (!ctx) return false;
      if (f.id !== selected || !f.image) {
        f.id = selected;
        f.rowsDone = 0;
        f.image = ctx.createImageData(FIELD_COLS, FIELD_ROWS);
        for (let i = 3; i < f.image.data.length; i += 4) f.image.data[i] = 255;
      }
      const start = performance.now();
      while (f.rowsDone < FIELD_ROWS && performance.now() - start < budgetMs) {
        const j = f.rowsDone;
        const im = IM_RANGE[1] - ((j + 0.5) / FIELD_ROWS) * (IM_RANGE[1] - IM_RANGE[0]);
        for (let i = 0; i < FIELD_COLS; i++) {
          const re = RE_RANGE[0] + ((i + 0.5) / FIELD_COLS) * (RE_RANGE[1] - RE_RANGE[0]);
          const value = closedForm(selected, { re, im });
          const [r, g, b] = domainColour(value.re, value.im);
          const o = 4 * (j * FIELD_COLS + i);
          f.image.data[o] = r;
          f.image.data[o + 1] = g;
          f.image.data[o + 2] = b;
        }
        f.rowsDone++;
      }
      ctx.putImageData(f.image, 0, 0);
      setPaintTick((t) => t + 1);
      return f.rowsDone < FIELD_ROWS;
    },
    painting,
    { budgetMs: 7, onDone: () => setPainting(false) }
  );

  const planeRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, RE_RANGE, IM_RANGE, PLANE_MARGIN);
      const f = field.current;
      if (f.canvas && f.id === selected) {
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(f.canvas, plot.left, plot.top, plot.width, plot.height);
      }
      // Left of the abscissa the series diverges; the closed form carries on.
      const edge = plot.x(row.abscissa);
      ctx.fillStyle = 'rgba(10, 10, 26, 0.6)';
      ctx.fillRect(plot.left, plot.top, edge - plot.left, plot.height);
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5], [-15, -10, -5, 0, 5, 10, 15], {
        xLabel: 'Re s',
        yLabel: 'Im s',
        fmtY: (v) => String(v).replace('-', '−'),
      });
      drawCurve(ctx, plot, [[0.5, IM_RANGE[0]], [0.5, IM_RANGE[1]]], INK.line, 1, [3, 4]);
      drawCurve(ctx, plot, [[row.abscissa, IM_RANGE[0]], [row.abscissa, IM_RANGE[1]]], INK.error, 1.5, [6, 4]);
      label(ctx, 'series diverges', edge - 6, plot.top + 12, INK.error, 'right');
      label(ctx, 'series converges', edge + 6, plot.top + 12, INK.text);
      const px = plot.x(s.re);
      const py = plot.y(s.im);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, 2 * Math.PI);
      ctx.stroke();
      disc(ctx, px, py, 4, INK.accent);
      label(ctx, 's', px + 12, py - 10, '#ffffff');
    },
    [s, selected, row, painting, paintTick]
  );

  const dragging = useRef(false);
  const moveTo = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const [x, y] = pointerPos(e);
    const plot = makePlot(canvas.clientWidth, canvas.clientHeight, RE_RANGE, IM_RANGE, PLANE_MARGIN);
    const re = RE_RANGE[0] + ((x - plot.left) / plot.width) * (RE_RANGE[1] - RE_RANGE[0]);
    const im = IM_RANGE[1] - ((y - plot.top) / plot.height) * (IM_RANGE[1] - IM_RANGE[0]);
    setS(
      complex(
        Math.max(row.abscissa + 0.05, Math.min(RE_RANGE[1], Math.round(re * 100) / 100)),
        Math.max(IM_RANGE[0], Math.min(IM_RANGE[1], Math.round(im * 10) / 10))
      )
    );
  };

  // ---- Multiplying series is convolving sequences -------------------------
  const product = useMemo(() => dirichletConvolve(tables[selected], tables[partner], TERMS), [tables, selected, partner]);
  const recognised = useMemo(() => {
    const known = [...DICTIONARY.map((r) => ({ id: r.id, sequence: r.sequence, closedForm: r.closedForm })), ...EXTRA];
    return known.find((candidate) => sameSequence(product, tables[candidate.id], TERMS)) ?? null;
  }, [product, tables]);
  const terms = useMemo(() => convolutionTerms(tables[selected], tables[partner], n), [tables, selected, partner, n]);
  const productConverges = s.re > Math.max(row.abscissa, partnerRow.abscissa);
  const productOfClosedForms = cmul(closedForm(selected, s), closedForm(partner, s));
  const seriesOfProduct = useMemo(
    () => (productConverges ? dirichletSeries(product, s, TERMS) : null),
    [product, s, productConverges]
  );

  const barsRef = useCanvas(
    (ctx, width, height) => {
      const strips = [
        { name: `a(n) = ${row.sequence}`, data: tables[selected], colour: INK.prime },
        { name: `b(n) = ${partnerRow.sequence}`, data: tables[partner], colour: INK.smooth },
        { name: '(a ∗ b)(n)', data: product, colour: INK.computed },
      ];
      const left = 14;
      const right = 10;
      const slot = (width - left - right) / BARS;
      const stripHeight = (height - 26) / strips.length;
      ctx.fillStyle = INK.accentSoft;
      ctx.fillRect(left + (n - 1) * slot, 0, slot, height - 20);
      strips.forEach((strip, index) => {
        const top = index * stripHeight;
        let peak = 1e-9;
        let trough = 0;
        for (let m = 1; m <= BARS; m++) {
          peak = Math.max(peak, strip.data[m]);
          trough = Math.min(trough, strip.data[m]);
        }
        const usable = stripHeight - 30;
        const scale = usable / (peak - trough);
        const axis = top + 24 + peak * scale;
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(left, axis);
        ctx.lineTo(width - right, axis);
        ctx.stroke();
        ctx.fillStyle = strip.colour;
        for (let m = 1; m <= BARS; m++) {
          const h = strip.data[m] * scale;
          ctx.fillRect(left + (m - 1) * slot + 1.5, h >= 0 ? axis - h : axis, Math.max(1, slot - 3), Math.abs(h));
        }
        label(ctx, strip.name, left, top + 11, strip.colour);
        label(ctx, `at n = ${n}: ${formatValue(strip.data[n])}`, width - right, top + 11, INK.text, 'right');
      });
      for (const m of [1, 6, 12, 18, 24]) label(ctx, String(m), left + (m - 0.5) * slot, height - 10, INK.dim, 'center');
    },
    [selected, partner, product, n, row, partnerRow, tables]
  );

  const pickBar = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = e.currentTarget;
    const [x] = pointerPos(e);
    const slot = (canvas.clientWidth - 24) / BARS;
    setN(Math.max(1, Math.min(BARS, Math.floor((x - 14) / slot) + 1)));
  };

  // ---- The zeros, felt from outside the strip -----------------------------
  const zeros = useMemo(() => zetaZerosUpTo(T_MAX), []);
  const profile = useMemo(() => logDerivativeProfile(sigma, T_MAX, PROFILE_POINTS), [sigma]);
  const primeSeries = useMemo(() => {
    const out = new Float64Array(PROFILE_POINTS);
    for (let i = 0; i < PROFILE_POINTS; i++) {
      const value = dirichletSeries(tables.lambda, complex(sigma, (T_MAX * i) / (PROFILE_POINTS - 1)), cut);
      out[i] = Math.hypot(value.re, value.im);
    }
    return out;
  }, [sigma, cut, tables]);
  const primePowers = useMemo(() => {
    let count = 0;
    for (let m = 2; m <= cut; m++) if (tables.lambda[m] !== 0) count++;
    return count;
  }, [cut, tables]);

  const profileRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, T_MAX], [0, 3], { left: 40, right: 12, top: 28, bottom: 38 });
      drawAxes(ctx, plot, [0, 10, 20, 30, 40, 50, 60], [0, 1, 2, 3], { xLabel: 'height t' });
      for (const zero of zeros) {
        drawCurve(ctx, plot, [[zero, 0], [zero, 3]], INK.zeroSoft, 1.5);
      }
      const at = (i: number) => (T_MAX * i) / (PROFILE_POINTS - 1);
      drawCurve(ctx, plot, Array.from(profile, (v, i) => [at(i), v] as [number, number]), INK.smooth, 4);
      drawCurve(ctx, plot, Array.from(primeSeries, (v, i) => [at(i), v] as [number, number]), INK.prime, 1.5);
      label(ctx, `size of the series over prime powers, on the line Re s = ${fixed(sigma, 2)}`, plot.left, 12, INK.text);
      zeros.slice(0, 3).forEach((zero) => label(ctx, fixed(zero, 2), plot.x(zero), plot.top + 10, INK.zero, 'center'));
      label(ctx, 'pole of ζ at s = 1', plot.left + 6, plot.top + 26, INK.dim);
    },
    [profile, primeSeries, zeros, sigma, recognised]
  );

  return (
    <DemoFrame>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-left text-sm">
          <thead className="text-xs text-muted-foreground">
            <tr className="border-b">
              <th className="px-3 py-2 font-medium">Sequence a(n)</th>
              <th className="px-3 py-2 font-medium">
                ∑ a(n) n<sup>−s</sup> equals
              </th>
              <th className="px-3 py-2 font-medium">Series, {grouped(TERMS)} terms</th>
              <th className="px-3 py-2 font-medium">Closed form at s</th>
              <th className="px-3 py-2 font-medium">Apart by</th>
            </tr>
          </thead>
          <tbody className="font-mono text-xs">
            {values.map((v) => {
              const active = v.row.id === selected;
              return (
                <tr
                  key={v.row.id}
                  onClick={() => select(v.row.id)}
                  className={`cursor-pointer border-b last:border-b-0 ${active ? 'bg-primary/15' : 'hover:bg-muted/50'}`}
                >
                  <td className="px-3 py-1.5">
                    <button
                      type="button"
                      aria-pressed={active}
                      className="text-left font-semibold text-foreground"
                      onClick={(e) => {
                        e.stopPropagation();
                        select(v.row.id);
                      }}
                    >
                      <MathText>{v.row.sequence}</MathText>
                    </button>
                    <span className="ml-2 font-sans text-[10px] text-muted-foreground">{v.row.name}</span>
                  </td>
                  <td className="px-3 py-1.5 text-foreground">
                    <MathText>{v.row.closedForm}</MathText>
                  </td>
                  <td className="whitespace-nowrap px-3 py-1.5">
                    {v.series ? formatComplex(v.series) : `needs Re s > ${v.row.abscissa}`}
                  </td>
                  <td className="whitespace-nowrap px-3 py-1.5">{formatComplex(v.closed)}</td>
                  <td className="whitespace-nowrap px-3 py-1.5">{v.series ? sig(v.gap, 2) : '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div style={{ background: INK.background }}>
        <canvas
          ref={planeRef}
          className="h-[300px] w-full cursor-grab touch-none"
          role="img"
          aria-label={`The complex plane, coloured by the closed form ${row.closedForm}. The point s is at ${formatComplex(s, 2)}; the series converges to the right of real part ${row.abscissa}.`}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            moveTo(e);
          }}
          onPointerMove={(e) => dragging.current && moveTo(e)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
        />
      </div>

      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="Re s"
            value={s.re}
            displayValue={fixed(s.re, 2)}
            min={row.abscissa + 0.05}
            max={RE_RANGE[1]}
            step={0.05}
            onValueChange={(re) => setS(complex(re, s.im))}
          />
          <LabeledSlider
            label="Im s"
            value={s.im}
            displayValue={fixed(s.im, 1)}
            min={IM_RANGE[0]}
            max={IM_RANGE[1]}
            step={0.1}
            onValueChange={(im) => setS(complex(s.re, im))}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={current.series ? formatComplex(current.series, 4) : '—'} label={`∑ ${row.sequence} n^(−s), first ${grouped(TERMS)} terms`} tone="amber" />
          <DemoStat value={formatComplex(current.closed, 4)} label={`${row.closedForm} from the computed ζ`} tone="cyan" />
          <DemoStat value={sig(current.gap, 2)} label="distance between the two" tone="emerald" />
          <DemoStat
            value={Number.isFinite(tailBound) ? sig(tailBound, 2) : 'none'}
            label={
              Number.isFinite(tailBound)
                ? 'most the missing terms could add (proved bound)'
                : 'no bound this close to the line: the growth estimate used for this sequence is too crude'
            }
            tone="teal"
          />
        </div>
        <DemoCallout>
          {selected === 'lambda' ? (
            <>
              This is the row the rest of the module depends on. Λ(n) is ln p when n is a power of the prime p and 0
              otherwise, so the left side knows only about primes. The right side, −ζ′/ζ, is bright wherever ζ has a
              zero or its pole: look at s = 1 and at the points on the dashed green line Re s = ½.
            </>
          ) : (
            <>
              The left side is a sum the browser adds up term by term; the right side is built from ζ alone. They
              agree to within the bound for every s to the right of the dashed red line, and the bound loosens as s
              approaches it. Left of the line the sum means nothing, but the closed form carries on.
            </>
          )}
        </DemoCallout>
      </DemoControls>

      <div className="border-t px-4 pb-2 pt-4">
        <h4 className="text-sm font-semibold text-foreground">Multiply two series</h4>
        <p className="mt-1 text-xs text-muted-foreground">
          The selected row is a(n). Choose b(n); the coefficients of the product series are sums over divisors.
        </p>
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={barsRef}
          onPointerDown={pickBar}
          className="h-[300px] w-full cursor-pointer"
          role="img"
          aria-label={`The first 24 values of ${row.sequence}, of ${partnerRow.sequence} and of their Dirichlet convolution, as bars`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">b(n) =</span>
          <OptionGroup options={SEQUENCE_OPTIONS} value={partner} onValueChange={setPartner} aria-label="Second sequence, b(n)" />
        </div>
        <LabeledSlider label="Show the sum over divisors of n" value={n} displayValue={`n = ${n}`} min={1} max={BARS} onValueChange={setN} />
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[360px] text-center font-mono text-xs">
            <tbody>
              <tr className="border-b">
                <th className="px-2 py-1 text-left font-sans font-medium text-muted-foreground">divisor d</th>
                {terms.map((t) => (
                  <td key={t.d} className="px-2 py-1">{t.d}</td>
                ))}
                <th className="px-2 py-1 font-sans font-medium text-muted-foreground">sum</th>
              </tr>
              <tr className="border-b">
                <th className="px-2 py-1 text-left font-sans font-medium text-muted-foreground">a(d)</th>
                {terms.map((t) => (
                  <td key={t.d} className="px-2 py-1">{formatValue(t.a)}</td>
                ))}
                <td />
              </tr>
              <tr className="border-b">
                <th className="px-2 py-1 text-left font-sans font-medium text-muted-foreground">b(n/d)</th>
                {terms.map((t) => (
                  <td key={t.d} className="px-2 py-1">{formatValue(t.b)}</td>
                ))}
                <td />
              </tr>
              <tr>
                <th className="px-2 py-1 text-left font-sans font-medium text-muted-foreground">a(d) × b(n/d)</th>
                {terms.map((t) => (
                  <td key={t.d} className="px-2 py-1">{formatValue(t.a * t.b)}</td>
                ))}
                <td className="px-2 py-1 font-bold text-foreground">{formatValue(product[n])}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat
            value={seriesOfProduct ? formatComplex(seriesOfProduct, 4) : '—'}
            label={`series of a ∗ b at s, ${grouped(TERMS)} terms`}
            tone="emerald"
          />
          <DemoStat value={formatComplex(productOfClosedForms, 4)} label={`${row.closedForm} × ${partnerRow.closedForm} at s`} tone="cyan" />
          <DemoStat
            value={seriesOfProduct ? sig(cabs(csub(seriesOfProduct, productOfClosedForms)), 2) : '—'}
            label={productConverges ? 'distance between the two' : 'move s to the right: one of the series diverges here'}
          />
        </div>
        <DemoCallout tone={recognised ? 'emerald' : undefined}>
          {recognised ? (
            <>
              For every n up to {grouped(TERMS)}, <MathText>{`${row.sequence} ∗ ${partnerRow.sequence}`}</MathText> equals{' '}
              <MathText>{recognised.sequence}</MathText>, whose series is <MathText>{recognised.closedForm}</MathText>. That
              is the same statement as <MathText>{`${row.closedForm} × ${partnerRow.closedForm} = ${recognised.closedForm}`}</MathText>.
            </>
          ) : (
            <>
              <MathText>{`${row.sequence} ∗ ${partnerRow.sequence}`}</MathText> is not one of the named sequences here,
              but its series is still the product <MathText>{`${row.closedForm} × ${partnerRow.closedForm}`}</MathText>.
            </>
          )}{' '}
          Multiplying m<sup>−s</sup> by k<sup>−s</sup> gives (mk)<sup>−s</sup>, so the coefficient of n<sup>−s</sup> in
          a product collects every way of writing n as d × n/d.
        </DemoCallout>
      </DemoControls>

      <div className="border-t px-4 pb-2 pt-4">
        <h4 className="text-sm font-semibold text-foreground">The zeros, felt from outside the strip</h4>
        <p className="mt-1 text-xs text-muted-foreground">
          Add up ∑ Λ(n) n<sup>−s</sup> along a vertical line to the right of 1 and plot its size against the height.
        </p>
      </div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={profileRef}
          className="h-[260px] w-full"
          role="img"
          aria-label={`The size of the series over prime powers along the line with real part ${fixed(sigma, 2)}, for heights up to 60. It rises near the heights of the zeros of zeta, the first of which are ${zeros.slice(0, 3).map((z) => fixed(z, 2)).join(', ')}.`}
        />
      </div>
      <DemoControls>
        <LabeledSlider
          label="The line Re s = σ"
          value={sigma}
          displayValue={`σ = ${fixed(sigma, 2)}`}
          min={1.2}
          max={2}
          step={0.05}
          onValueChange={setSigma}
        />
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup options={PRIME_CUTS} value={cut} onValueChange={setCut} aria-label="How many prime powers the series uses" />
          <Legend>
            <Key colour={INK.prime}>series over {primePowers} prime powers</Key>
            <Key colour={INK.smooth}>|ζ′/ζ| from the computed ζ</Key>
            <Key colour={INK.zero}>zeros found by this browser</Key>
          </Legend>
        </div>
        <DemoCallout tone="amber">
          The amber curve is made from nothing but the logarithms of primes. The fuchsia lines are the heights of
          the first {zeros.length} zeros of ζ, found separately on the line Re s = ½: {zeros.slice(0, 3).map((z) => fixed(z, 3)).join(', ')} …
          Slide σ towards 1.2 and the bumps under them sharpen; add more prime powers and the amber curve closes on
          the blue one. A logarithmic derivative has a pole at every zero and every pole of its function, so a
          series about primes is forced to know where the zeros are.
        </DemoCallout>
        <DemoNote>
          Amber is a sum over whole numbers or primes added up here, sky blue a value built from ζ, lime the product
          sequence, fuchsia a zero. ζ is computed by the Euler–Maclaurin formula and ζ′ by differentiating that
          formula term by term, with no finite differences; both are good to about eleven figures. Each series stops
          at {grouped(TERMS)} terms, and the teal figure is a proved bound on the rest from the growth of the sequence,
          so close to the red line the agreement is poor and the bound says so. The plane is coloured by the closed
          form on a {FIELD_COLS} × {FIELD_ROWS} grid: hue is the argument, dark is near zero, bright is large. These
          are double-precision computations, not proofs.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
