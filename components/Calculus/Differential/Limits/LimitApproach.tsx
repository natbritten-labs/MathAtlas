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
import { FunctionInput } from '@/components/Calculus/shared/FunctionInput';
import {
  INK,
  clamp,
  clear,
  drawAxes,
  drawFunction,
  drawPoint,
  drawScreenText,
  drawSegment,
  makeView,
  useAnimationFrame,
  useCanvas,
  type PlotBox,
} from '@/components/Calculus/shared/plot';
import { compile1, formatNumber, parse } from '@/lib/calculus/expr';
import type { Fn1 } from '@/lib/calculus/numeric';
import { autoRange, describeLimit, twoSidedLimit, type LimitResult } from '@/lib/calculus/limits';

/**
 * A gallery of limits. Two beads slide along the graph towards x = a, one
 * from each side, streaming their heights. Where they are heading is the
 * one-sided limit; the circle drawn at x = a (open or filled) shows what f
 * actually does there, which is a separate question.
 */

const HEIGHT = 400;
const CYCLE = 6;

type CaseId = 'continuous' | 'hole' | 'jump' | 'blowup' | 'opposite' | 'oscillate' | 'sinc' | 'custom';

interface LimitCase {
  label: string;
  formula: string;
  f: Fn1;
  a: number;
  box: PlotBox;
  /** draw only these x-intervals (for step functions) */
  pieces?: [number, number][];
  samples?: number;
  why: string;
}

const CASES: Record<Exclude<CaseId, 'custom'>, LimitCase> = {
  continuous: {
    label: 'Continuous',
    formula: 'f(x) = x²/2 + 1, a = 1',
    f: (x) => (x * x) / 2 + 1,
    a: 1,
    box: { xMin: -1, xMax: 3, yMin: -0.5, yMax: 4.5 },
    why: 'Nothing unusual: the beads agree, and the limit is simply the value f(a). That is what continuity means.',
  },
  hole: {
    label: 'Hole',
    formula: 'f(x) = (x² − 1)/(x − 1), a = 1',
    f: (x) => (x * x - 1) / (x - 1),
    a: 1,
    box: { xMin: -1, xMax: 3, yMin: -0.5, yMax: 4.5 },
    why: 'At x = 1 the formula reads 0/0, so f(1) is undefined. Everywhere else it equals x + 1, and the beads head for 2. A limit never looks at the point itself.',
  },
  jump: {
    label: 'Jump',
    formula: 'f(x) = ⌊x⌋ (floor), a = 1',
    f: Math.floor,
    a: 1,
    box: { xMin: -0.6, xMax: 3, yMin: -1.2, yMax: 3 },
    pieces: [[-1, 0], [0, 1], [1, 2], [2, 3]],
    why: 'The floor function rounds down. Just left of 1 it is 0, from 1 onwards it is 1. Both one-sided limits exist but disagree, so there is no limit.',
  },
  blowup: {
    label: 'Blow-up',
    formula: 'f(x) = 1/x², a = 0',
    f: (x) => 1 / (x * x),
    a: 0,
    box: { xMin: -3, xMax: 3, yMin: -1, yMax: 10 },
    why: 'Both beads climb without bound. The limit does not exist as a number; we write lim f = ∞ to say how it fails.',
  },
  opposite: {
    label: 'Opposite infinities',
    formula: 'f(x) = 1/x, a = 0',
    f: (x) => 1 / x,
    a: 0,
    box: { xMin: -3, xMax: 3, yMin: -6, yMax: 6 },
    why: 'From the left 1/x plunges to −∞, from the right it soars to +∞. Not even ∞ describes both sides.',
  },
  oscillate: {
    label: 'Oscillation',
    formula: 'f(x) = sin(1/x), a = 0',
    f: (x) => Math.sin(1 / x),
    a: 0,
    box: { xMin: -1, xMax: 1, yMin: -1.6, yMax: 1.6 },
    samples: 4000,
    why: 'As x → 0, 1/x runs through whole turns faster and faster, so sin(1/x) sweeps between −1 and 1 infinitely often. Watch the bead heights: they never settle.',
  },
  sinc: {
    label: 'sin(x)/x',
    formula: 'f(x) = sin(x)/x, a = 0',
    f: (x) => Math.sin(x) / x,
    a: 0,
    box: { xMin: -10, xMax: 10, yMin: -0.6, yMax: 1.4 },
    why: 'Another 0/0, but with no algebra to cancel. The beads head for 1; the squeeze theorem in the third demo proves it.',
  },
};

const fmt = (v: number, d = 6) => (Number.isFinite(v) ? formatNumber(v, d).replace('-', '−') : v > 0 ? '+∞' : v < 0 ? '−∞' : 'undefined');
const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

function verdict(left: LimitResult, right: LimitResult, limit: LimitResult | null): string {
  if (limit?.kind === 'finite') return `the limit is ${fmt(limit.value)}`;
  if (limit?.kind === 'infinite') return `there is no finite limit: f → ${limit.sign > 0 ? '+∞' : '−∞'} from both sides`;
  if (left.kind === 'oscillates' || right.kind === 'oscillates') return 'there is no limit: the values keep oscillating instead of settling';
  if (left.kind === 'undefined' || right.kind === 'undefined') return 'only a one-sided limit can make sense, because f is undefined on one side';
  if (left.kind === 'infinite' && right.kind === 'infinite') return 'there is no limit: the two sides run off to opposite infinities';
  return 'there is no limit: the one-sided limits differ';
}

export function LimitApproach() {
  const [caseId, setCaseId] = useState<CaseId>('hole');
  const [source, setSource] = useState('(x^3 - 8)/(x - 2)');
  const [customF, setCustomF] = useState<Fn1>(() => compile1(parse('(x^3 - 8)/(x - 2)')));
  const [customA, setCustomA] = useState(2);
  const [tau, setTau] = useState(0);
  const [playing, setPlaying] = useState(true);
  const trailRef = useRef<{ x: number; y: number }[]>([]);

  const c: LimitCase = useMemo(() => {
    if (caseId !== 'custom') return CASES[caseId];
    const [yMin, yMax] = autoRange(customF, customA - 3, customA + 3);
    return {
      label: 'Your function',
      formula: '',
      f: customF,
      a: customA,
      box: { xMin: customA - 3, xMax: customA + 3, yMin, yMax },
      samples: 2000,
      why: 'The verdict for a typed function is a numerical experiment: f is evaluated at a ± 10⁻¹, …, a ± 10⁻⁸ and the trend is classified.',
    };
  }, [caseId, customF, customA]);

  const { f, a, box } = c;
  const analysis = useMemo(() => twoSidedLimit(f, a), [f, a]);
  const fa = f(a);

  // bead distance from a: from 90% of the half-width down to 10⁻⁴ of it, then hold
  const halfWidth = Math.min(a - box.xMin, box.xMax - a);
  const progress = Math.min(1, tau / (CYCLE - 1));
  const d = 0.9 * halfWidth * 10 ** (-4 * progress);
  const xl = a - d;
  const xr = a + d;
  const yl = f(xl);
  const yr = f(xr);

  useAnimationFrame((dt) => {
    let next = tau + dt;
    if (next > CYCLE) {
      next = 0;
      trailRef.current = [];
    }
    setTau(next);
  }, playing);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView(box, width, height);
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y' });
      // the line x = a
      drawSegment(ctx, view, a, view.yMin, a, view.yMax, { color: 'rgba(253, 230, 138, 0.35)', width: 1, dash: [5, 5] });
      if (c.pieces) for (const [p, q] of c.pieces) drawFunction(ctx, view, f, { from: p, to: q - 1e-9 });
      else drawFunction(ctx, view, f, { samples: c.samples });

      // what happens at a: open and filled circles
      const { left, right, limit } = analysis;
      const defined = Number.isFinite(fa);
      const near = (u: number, v: number) => Math.abs(u - v) < 1e-6 * (1 + Math.abs(u));
      const marks: { y: number; hollow: boolean }[] = [];
      if (limit?.kind === 'finite') marks.push({ y: limit.value, hollow: !(defined && near(fa, limit.value)) });
      else {
        if (left.kind === 'finite') marks.push({ y: left.value, hollow: !(defined && near(fa, left.value)) });
        if (right.kind === 'finite') marks.push({ y: right.value, hollow: !(defined && near(fa, right.value)) });
      }
      if (defined && !marks.some((m) => !m.hollow)) marks.push({ y: fa, hollow: false });

      // trails and beads
      const trail = trailRef.current;
      trail.push({ x: xl, y: yl }, { x: xr, y: yr });
      if (trail.length > 160) trail.splice(0, trail.length - 160);
      ctx.globalCompositeOperation = 'lighter';
      trail.forEach((p, i) => {
        if (!Number.isFinite(p.y)) return;
        ctx.fillStyle = `rgba(52, 211, 153, ${(0.35 * i) / trail.length})`;
        ctx.beginPath();
        ctx.arc(view.sx(p.x), clamp(view.sy(p.y), 4, height - 4), 3, 0, 2 * Math.PI);
        ctx.fill();
      });
      ctx.globalCompositeOperation = 'source-over';

      for (const m of marks) drawPoint(ctx, view, a, m.y, { color: m.hollow ? INK.white : INK.highlight, r: 5.5, hollow: m.hollow });

      for (const [x, y, color] of [[xl, yl, INK.good], [xr, yr, INK.df]] as const) {
        if (!Number.isFinite(y)) continue;
        const py = view.sy(y);
        const px = view.sx(x);
        if (py < 0 || py > height) {
          // off screen: an arrow at the edge pointing the way it went
          const up = py < 0;
          const ey = up ? 6 : height - 6;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(px, ey);
          ctx.lineTo(px - 7, ey + (up ? 12 : -12));
          ctx.lineTo(px + 7, ey + (up ? 12 : -12));
          ctx.closePath();
          ctx.fill();
          continue;
        }
        // guide to the y-axis
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.45;
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(clamp(view.sx(0), 0, width), py);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = 14;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, 2 * Math.PI);
        ctx.fill();
        ctx.restore();
      }
      drawScreenText(ctx, c.formula || 'your function', 10, 8, { color: INK.f });
    },
    [c, analysis, fa, xl, xr, yl, yr]
  );

  const { left, right, limit } = analysis;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`Graph of ${c.formula || 'your function'} with two beads approaching x = ${fmt(a)} from the left and the right`}
      />
      <DemoControls>
        <OptionGroup<CaseId>
          aria-label="Example"
          value={caseId}
          onValueChange={(id) => {
            setCaseId(id);
            setTau(0);
            trailRef.current = [];
          }}
          options={[
            ...(Object.keys(CASES) as Exclude<CaseId, 'custom'>[]).map((k) => ({ value: k as CaseId, label: CASES[k].label })),
            { value: 'custom', label: 'Type your own' },
          ]}
        />
        {caseId === 'custom' && (
          <div className="space-y-3">
            <FunctionInput
              value={source}
              presets={[
                { label: '(x³ − 8)/(x − 2)', value: '(x^3 - 8)/(x - 2)' },
                { label: '(1 − cos x)/x²', value: '(1 - cos(x))/x^2' },
                { label: 'x ln|x|', value: 'x ln(|x|)' },
                { label: '(eˣ − 1)/x', value: '(e^x - 1)/x' },
                { label: '|x|/x', value: '|x|/x' },
              ]}
              onChange={(src, e) => {
                setSource(src);
                setCustomF(() => compile1(e));
                trailRef.current = [];
              }}
            />
            <LabeledSlider label="a" value={customA} min={-3} max={3} step={0.1} onValueChange={(v) => {
              setCustomA(v);
              trailRef.current = [];
            }} />
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(xl, 8)} label="left bead x" tone="emerald" />
          <DemoStat value={fmt(yl)} label="f at the left bead" tone="emerald" />
          <DemoStat value={fmt(xr, 8)} label="right bead x" tone="rose" />
          <DemoStat value={fmt(yr)} label="f at the right bead" tone="rose" />
        </div>
        <DemoCallout>
          <p>
            Left limit: <strong>{describeLimit(left, fmt)}</strong>. Right limit:{' '}
            <strong>{describeLimit(right, fmt)}</strong>. So {verdict(left, right, limit)}. And f({fmt(a)}){' '}
            {Number.isFinite(fa) ? <>= <strong>{fmt(fa)}</strong></> : <>is <strong>undefined</strong></>}.
          </p>
          <p className="mt-1 text-muted-foreground">{c.why}</p>
        </DemoCallout>
        <div className="overflow-x-auto">
          <table className="w-full font-mono text-[11px] tabular-nums sm:text-xs">
            <thead>
              <tr className="text-left text-muted-foreground">
                <th className="py-1 pr-2 font-normal">distance from a</th>
                <th className="py-1 pr-2 font-normal">f(a − h)</th>
                <th className="py-1 font-normal">f(a + h)</th>
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3, 4, 5, 6].map((k) => {
                const h = 10 ** -k;
                return (
                  <tr key={k} className="border-t border-border/50">
                    <td className="py-0.5 pr-2 text-muted-foreground">h = 10⁻{SUPS[k]}</td>
                    <td className="py-0.5 pr-2">{fmt(f(a - h), 8)}</td>
                    <td className="py-0.5">{fmt(f(a + h), 8)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setTau(0);
              trailRef.current = [];
            }}
          >
            Restart the approach
          </ActionButton>
        </div>
        <DemoNote>
          An open circle marks a height the curve approaches but does not take at x = a; a filled one marks the actual
          value f(a). The beads close in to within 10⁻⁴ of the half-width, so for the jump and the blow-ups you can watch
          the two sides part company. For your own function the verdict comes from evaluating f closer and closer to a,
          which is evidence, not proof.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
