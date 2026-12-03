'use client';

import React, { useMemo, useState } from 'react';
import {
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import {
  INK,
  clamp,
  clear,
  drawAxes,
  drawFunction,
  drawScreenText,
  drawSegment,
  makeView,
  useCanvas,
} from '@/components/Calculus/shared/plot';
import { cn } from '@/lib/utils';
import {
  BENCHMARKS,
  SERIES,
  partialSums,
  ratioLimit,
  rootLimit,
  runTests,
  seriesById,
  type Verdict,
} from '@/lib/calculus/series';
import { MathText } from '@/components/shared/MathText';

/**
 * A workbench of convergence tests. Pick a series and watch its partial sums
 * out to a million terms on a logarithmic N axis, alongside a picture of the
 * terms, the ratios aₙ₊₁/aₙ, the roots |aₙ|^(1/n), or the integral-test
 * rectangles. Six tests report live and honestly: each one either decides or
 * says it cannot, and the ratio test, for one, cannot decide any p-series.
 * The verdicts come from the series’ known asymptotics, not from the
 * finitely many numbers on screen, which can never settle convergence alone.
 */

const HEIGHT = 460;
const MAX_N = 1_000_000;
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const pow10 = (e: number) => (e === 0 ? '1' : e === 1 ? '10' : `10${String(e).split('').map((d) => SUP[+d]).join('')}`);

type Picture = 'terms' | 'ratio' | 'root' | 'integral';

const VERDICT_STYLE: Record<Verdict, string> = {
  converges: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300',
  diverges: 'border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-300',
  inconclusive: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  'does not apply': 'border-border bg-muted/40 text-muted-foreground',
};

function fmtSum(v: number): string {
  if (!Number.isFinite(v)) return '∞';
  if (Math.abs(v) >= 1e6) return v.toExponential(3);
  return v.toFixed(6);
}

export function ConvergenceTests() {
  const [id, setId] = useState('basel');
  const [params, setParams] = useState<Record<string, number>>(() =>
    Object.fromEntries(SERIES.filter((s) => s.param).map((s) => [s.id, s.param!.initial]))
  );
  const [benchIndex, setBenchIndex] = useState(2);
  const [picture, setPicture] = useState<Picture>('terms');

  const spec = seriesById(id);
  const p = params[id] ?? 0;
  const bench = BENCHMARKS[benchIndex];

  const sums = useMemo(() => partialSums(spec, p, MAX_N), [spec, p]);
  const tests = useMemo(() => runTests(spec, p, bench), [spec, p, bench]);
  const known = spec.sum?.(p) ?? null;
  const truth = spec.verdict(p);
  const L = ratioLimit(spec, p);
  const R = rootLimit(spec, p);
  const integrand = spec.integrand?.(p) ?? null;
  const lastSum = sums[sums.length - 1];
  const blewUp = lastSum.n < MAX_N;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const topH = Math.round(height * 0.52);
      const botH = height - topH;

      // ---- partial sums against log₁₀ N
      let lo = Infinity;
      let hi = -Infinity;
      for (const { s } of sums) {
        lo = Math.min(lo, s);
        hi = Math.max(hi, s);
      }
      if (known) {
        lo = Math.min(lo, known.value);
        hi = Math.max(hi, known.value);
      }
      lo = Math.min(lo, 0);
      hi = Math.max(hi, 0);
      const pad = (hi - lo) * 0.1 || 0.5;
      const xEnd = Math.log10(MAX_N);
      const view = makeView({ xMin: -0.25, xMax: xEnd + 0.25, yMin: lo - pad, yMax: hi + pad }, width, topH);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, width, topH);
      ctx.clip();
      drawAxes(ctx, view, { labels: false, xStep: 1 });
      ctx.fillStyle = INK.muted;
      ctx.font = '10px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      for (let e = 0; e <= xEnd; e++) ctx.fillText(pow10(e), view.sx(e), topH - 4);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(fmtSum(hi), view.sx(0) + 4, view.sy(hi));
      if (lo < 0) ctx.fillText(fmtSum(lo), view.sx(0) + 4, view.sy(lo));
      if (known) {
        drawSegment(ctx, view, view.xMin, known.value, view.xMax, known.value, { color: INK.good, width: 1.5, dash: [6, 4] });
        drawScreenText(ctx, `sum = ${known.text}`, width - 8, view.sy(known.value) + (known.value > (lo + hi) / 2 ? 6 : -20), {
          color: INK.good, align: 'right',
        });
      }
      ctx.strokeStyle = INK.areaStrong;
      ctx.lineWidth = 2.25;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      sums.forEach(({ n, s }, i) => {
        const px = view.sx(Math.log10(n));
        const py = clamp(view.sy(s), -topH, 2 * topH);
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      });
      ctx.stroke();
      const end = sums[sums.length - 1];
      ctx.beginPath();
      ctx.arc(view.sx(Math.log10(end.n)), clamp(view.sy(end.s), 4, topH - 4), 4.5, 0, 2 * Math.PI);
      ctx.fillStyle = INK.white;
      ctx.fill();
      drawScreenText(ctx, `partial sums S_N, N from 1 to ${blewUp ? end.n : '10⁶'} (log scale)`, 10, 8, { color: INK.areaStrong });
      ctx.restore();

      // ---- the lower picture
      ctx.save();
      ctx.translate(0, topH);
      ctx.fillStyle = INK.panel;
      ctx.fillRect(0, 0, width, botH);
      ctx.beginPath();
      ctx.rect(0, 0, width, botH);
      ctx.clip();
      const a = (n: number) => spec.term(n, p);
      if (picture === 'terms') {
        const count = 40;
        let m = 0;
        for (let n = spec.start; n < spec.start + count; n++) m = Math.max(m, Math.abs(a(n)));
        m = Math.min(m, 1e6) || 1;
        const v = makeView({ xMin: spec.start - 1, xMax: spec.start + count, yMin: -m * 1.15, yMax: m * 1.15 }, width, botH);
        drawAxes(ctx, v, { xLabel: 'n' });
        for (let n = spec.start; n < spec.start + count; n++) {
          const y = clamp(a(n), -m * 1.2, m * 1.2);
          drawSegment(ctx, v, n, 0, n, y, { color: y >= 0 ? INK.f : INK.df, width: 2 });
          ctx.beginPath();
          ctx.arc(v.sx(n), v.sy(y), 2.5, 0, 2 * Math.PI);
          ctx.fillStyle = y >= 0 ? INK.f : INK.df;
          ctx.fill();
        }
        drawScreenText(ctx, 'the terms aₙ', 10, 8, { color: INK.f });
      } else if (picture === 'ratio' || picture === 'root') {
        const count = picture === 'ratio' ? 60 : 300;
        const pts: [number, number][] = [];
        for (let n = Math.max(spec.start, 1); n < count; n++) {
          const an = Math.abs(a(n));
          const val = picture === 'ratio' ? Math.abs(a(n + 1)) / an : an ** (1 / n);
          if (Number.isFinite(val)) pts.push([n, val]);
        }
        const target = picture === 'ratio' ? L : R;
        const yMax = Math.max(1.4, Math.min(3, (target ?? 1) * 1.5));
        const v = makeView({ xMin: 0, xMax: count + 1, yMin: -0.08 * yMax, yMax }, width, botH);
        drawAxes(ctx, v, { xLabel: 'n' });
        drawSegment(ctx, v, 0, 1, v.xMax, 1, { color: INK.bad, width: 1.25, dash: [5, 4] });
        drawScreenText(ctx, '1', 4, v.sy(1) - 16, { color: INK.bad });
        if (target !== null) {
          drawSegment(ctx, v, 0, target, v.xMax, target, { color: INK.good, width: 1.5, dash: [6, 4] });
          drawScreenText(ctx, `limit ${spec.id === 'factorial' ? '1/e' : target.toFixed(3)}`, width - 8, v.sy(target) + 4, { color: INK.good, align: 'right' });
        }
        ctx.fillStyle = INK.ddf;
        for (const [n, val] of pts) {
          ctx.beginPath();
          ctx.arc(v.sx(n), clamp(v.sy(val), -4, botH + 4), picture === 'ratio' ? 2.5 : 1.75, 0, 2 * Math.PI);
          ctx.fill();
        }
        drawScreenText(ctx, picture === 'ratio' ? '|aₙ₊₁ / aₙ|' : '|aₙ|^(1/n)', 10, 8, { color: INK.ddf });
      } else {
        if (!integrand) {
          drawScreenText(ctx, 'No positive, decreasing f(x) to compare with: the integral test does not apply.', width / 2, botH / 2, {
            color: INK.muted, align: 'center', baseline: 'middle',
          });
        } else {
          const count = 16;
          const x0 = spec.start;
          let m = 0;
          for (let n = x0; n < x0 + count; n++) m = Math.max(m, a(n));
          const v = makeView({ xMin: x0 - 0.5, xMax: x0 + count + 0.5, yMin: -m * 0.08, yMax: m * 1.15 }, width, botH);
          drawAxes(ctx, v, { xLabel: 'x' });
          for (let n = x0; n < x0 + count; n++) {
            const px0 = v.sx(n);
            const px1 = v.sx(n + 1);
            const py = v.sy(a(n));
            ctx.fillStyle = 'rgba(244, 114, 182, 0.2)';
            ctx.fillRect(px0, py, px1 - px0, v.sy(0) - py);
            ctx.strokeStyle = INK.df;
            ctx.lineWidth = 1;
            ctx.strokeRect(px0 + 0.5, py + 0.5, px1 - px0 - 1, v.sy(0) - py - 1);
          }
          drawFunction(ctx, v, integrand, { from: x0, color: INK.f, width: 2.25 });
          drawScreenText(ctx, 'rectangles of height aₙ on [n, n + 1] against y = f(x)', 10, 8, { color: INK.df });
        }
      }
      ctx.restore();
      ctx.strokeStyle = INK.gridStrong;
      ctx.beginPath();
      ctx.moveTo(0, topH + 0.5);
      ctx.lineTo(width, topH + 0.5);
      ctx.stroke();
    },
    [spec, p, sums, known, picture, L, R, integrand, blewUp]
  );

  const decisive = tests.filter((t) => t.verdict === 'converges' || t.verdict === 'diverges');

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Partial sums of ${spec.label} up to a million terms, and a picture of its ${picture}`}
        className="block w-full"
        style={{ height: HEIGHT }}
      />
      <DemoControls>
        <OptionGroup
          aria-label="Series"
          value={id}
          onValueChange={setId}
          options={SERIES.map((s) => ({ value: s.id, label: s.label }))}
        />
        {spec.param && (
          <LabeledSlider
            label={spec.param.name}
            value={p}
            min={spec.param.min}
            max={spec.param.max}
            step={spec.param.step}
            onValueChange={(v) => setParams((prev) => ({ ...prev, [id]: Math.round(v / spec.param!.step) * spec.param!.step }))}
            displayValue={spec.param.step >= 1 ? p.toFixed(0) : p.toFixed(2)}
          />
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmtSum(lastSum.s)} label={<MathText>{`S_N at N = ${lastSum.n.toLocaleString('en-US')}`}</MathText>} />
          <DemoStat value={known ? known.value.toFixed(6) : '—'} label={known ? `exact sum ${known.text}` : 'no simple closed form'} />
          <DemoStat
            value={truth === 'absolute' ? 'absolutely' : truth === 'conditional' ? 'conditionally' : 'diverges'}
            label={truth === 'diverges' ? 'the truth' : 'the truth: converges'}
            alarming={truth === 'diverges'}
          />
          <DemoStat value={decisive.length} label="tests that decide it" />
        </div>
        <OptionGroup<Picture>
          aria-label="Lower picture"
          value={picture}
          onValueChange={setPicture}
          options={[
            { value: 'terms', label: 'Terms' },
            { value: 'ratio', label: 'Ratios' },
            { value: 'root', label: 'Roots' },
            { value: 'integral', label: 'Integral test', disabled: !integrand },
          ]}
        />
        <div className="grid gap-2 sm:grid-cols-2">
          {tests.map((t) => (
            <div key={t.id} className="rounded-lg border p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">{t.name}</span>
                <span className={cn('shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium', VERDICT_STYLE[t.verdict])}>
                  {t.verdict}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{t.detail}</p>
            </div>
          ))}
        </div>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Benchmark for the comparison test</p>
          <OptionGroup
            aria-label="Comparison benchmark"
            value={String(benchIndex)}
            onValueChange={(v) => setBenchIndex(Number(v))}
            options={BENCHMARKS.map((b, i) => ({ value: String(i), label: `∑ ${b.label}` }))}
          />
        </div>
        <DemoCallout>
          {decisive.length === 0
            ? 'Every test here comes back inconclusive or does not apply. That is no contradiction: each test only covers some series.'
            : `${decisive.map((t) => t.name.replace(/ with .*/, '')).join(', ')} ${decisive.length === 1 ? 'settles' : 'settle'} it: the series ${truth === 'diverges' ? 'diverges' : truth === 'conditional' ? 'converges, but only conditionally' : 'converges absolutely'}.`}
          {id === 'harmonic' && <MathText>{' On the log scale the sums climb in a straight line, S_N ≈ ln N + 0.577, so they pass every bound, yet a million terms only reach about 14.4.'}</MathText>}
          {id === 'nlogn' && ' This one diverges like ln ln N: after a million terms the sum has barely moved, and it would take more terms than atoms in the universe to pass 10.'}
        </DemoCallout>
        <DemoNote>
          Partial sums are added term by term in double precision up to N = 10⁶ and plotted at about 60 points per decade;
          a divergent geometric series stops once it passes 10⁹. Test verdicts use each series’ exact asymptotic form
          (for n!/nⁿ, Stirling’s formula), not the plotted numbers.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
