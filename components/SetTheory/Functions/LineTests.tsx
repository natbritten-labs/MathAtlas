'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { drawAxes, drawCurve, INK, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import {
  analyse,
  contains,
  countSolutions,
  DOMAINS,
  formatReal,
  REAL_FUNCTIONS,
  solutionsIn,
  type Interval,
  type IntervalId,
  type RealFunctionId,
} from './realFunctions';
import type { Verdict } from './verdicts';
import { VerdictBadge } from './VerdictBadge';

/**
 * Demo 3, "Real functions: the line tests": choose f, a domain and a codomain; drag a horizontal line
 * y = c and count where it meets the graph over the domain. A scan sweeps c through the window and
 * paints the y-axis: emerald where c is reached once, rose where it is reached more than once,
 * orange where a value of the codomain is never reached. The verdicts come from the exact
 * piece-by-piece analysis in realFunctions.ts.
 */

const X_RANGE: [number, number] = [-4.5, 4.5];
const Y_RANGE: [number, number] = [-4, 4];
const FUNCTION_ORDER: RealFunctionId[] = ['square', 'cube', 'exp', 'sin', 'recip', 'abs', 'cubicMinus', 'linear'];
const INTERVAL_ORDER: IntervalId[] = ['R', 'nonneg', 'halfPi', 'pos', 'unit'];
const SCAN_SECONDS = 3;
const MARGIN = { left: 40, right: 14, top: 12, bottom: 30 };

function formatInterval(i: Interval): string {
  if (i.lo === i.hi) return `{${formatReal(i.lo)}}`;
  return `${i.loClosed ? '[' : '('}${formatReal(i.lo)}, ${formatReal(i.hi)}${i.hiClosed ? ']' : ')'}`;
}

export function LineTests() {
  const [fId, setF] = useState<RealFunctionId>('square');
  const [dId, setD] = useState<IntervalId>('R');
  const [cId, setC] = useState<IntervalId>('R');
  const [c, setLine] = useState(1);
  const [scan, setScan] = useState<number | null>(null);
  const [scanning, setScanning] = useState(false);
  const [showInverse, setShowInverse] = useState(true);
  const dragging = useRef(false);

  const fn = REAL_FUNCTIONS[fId];
  const D = DOMAINS[dId];
  const C = DOMAINS[cId];
  const verdict = useMemo(() => analyse(fId, dId, cId), [fId, dId, cId]);
  const count = verdict.defined ? countSolutions(fId, dId, c) : 0;
  const sols = useMemo(() => solutionsIn(fId, dId, c, X_RANGE[0], X_RANGE[1]), [fId, dId, c]);

  const choose = (next: { f?: RealFunctionId; d?: IntervalId; c?: IntervalId }) => {
    if (next.f) setF(next.f);
    if (next.d) setD(next.d);
    if (next.c) setC(next.c);
    setScan(null);
    setScanning(false);
  };

  useAnimationLoop((dt) => {
    const span = Y_RANGE[1] - Y_RANGE[0];
    const next = (scan ?? Y_RANGE[0]) + (dt / SCAN_SECONDS) * span;
    if (next >= Y_RANGE[1]) {
      setScan(Y_RANGE[1]);
      setScanning(false);
    } else setScan(next);
    setLine(Math.min(Y_RANGE[1], next));
  }, scanning);

  // Per-row counts for the painted y-axis, computed once per choice of f and domain.
  const rows = useMemo(() => {
    const out: { y: number; count: number }[] = [];
    const steps = 320;
    for (let k = 0; k <= steps; k++) {
      const y = Y_RANGE[0] + ((Y_RANGE[1] - Y_RANGE[0]) * k) / steps;
      out.push({ y, count: verdict.defined ? countSolutions(fId, dId, y) : 0 });
    }
    return out;
  }, [fId, dId, verdict.defined]);

  const canvasRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, X_RANGE, Y_RANGE, MARGIN);
      const ticks = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
      drawAxes(ctx, plot, ticks, ticks, { fmtX: formatReal, fmtY: formatReal });
      const X = plot.x;
      const Y = plot.y;
      // Axes through the origin.
      ctx.save();
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(X(X_RANGE[0]), Y(0));
      ctx.lineTo(X(X_RANGE[1]), Y(0));
      ctx.moveTo(X(0), Y(Y_RANGE[0]));
      ctx.lineTo(X(0), Y(Y_RANGE[1]));
      ctx.stroke();
      ctx.restore();

      // Domain along the x-axis, codomain along the y-axis.
      const band = (i: Interval, axis: 'x' | 'y', colour: string, width: number, offset = 0) => {
        const [lo, hi] = axis === 'x' ? X_RANGE : Y_RANGE;
        const a = Math.max(i.lo, lo);
        const b = Math.min(i.hi, hi);
        if (a > b) return;
        ctx.save();
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        if (axis === 'x') {
          ctx.moveTo(X(a), Y(0) + offset);
          ctx.lineTo(X(b), Y(0) + offset);
        } else {
          ctx.moveTo(X(0) + offset, Y(a));
          ctx.lineTo(X(0) + offset, Y(b));
        }
        ctx.stroke();
        ctx.restore();
      };
      band(D.interval, 'x', 'rgba(56, 189, 248, 0.55)', 6);
      band(C.interval, 'y', 'rgba(251, 191, 36, 0.55)', 6, -5);

      // Painted scan on the y-axis.
      if (scan !== null) {
        const dy = (Y_RANGE[1] - Y_RANGE[0]) / (rows.length - 1);
        for (const r of rows) {
          if (r.y > scan) break;
          const inC = contains(C.interval, r.y);
          const colour =
            r.count === 0 ? (inC ? INK.missed : null) : !inC ? 'rgba(148, 163, 184, 0.7)' : r.count === 1 ? INK.good : INK.bad;
          if (!colour) continue;
          ctx.fillStyle = colour;
          ctx.fillRect(X(0) + 2, Y(r.y + dy / 2), 7, Math.max(1, Y(r.y - dy / 2) - Y(r.y + dy / 2)));
        }
      }

      // The graph: faint over all of ℝ, bright over the domain.
      const samples = 700;
      const all: [number, number][] = [];
      const onD: [number, number][] = [];
      for (let k = 0; k <= samples; k++) {
        const x = X_RANGE[0] + ((X_RANGE[1] - X_RANGE[0]) * k) / samples;
        if (fn.hole !== undefined && Math.abs(x - fn.hole) < 1e-3) {
          all.push([NaN, NaN]);
          onD.push([NaN, NaN]);
          continue;
        }
        const y = fn.f(x);
        const prev = all[all.length - 1];
        // Break the line across the asymptote of 1/x.
        if (fn.hole !== undefined && prev && Number.isFinite(prev[0]) && (prev[0] - fn.hole) * (x - fn.hole) < 0) {
          all.push([NaN, NaN]);
          onD.push([NaN, NaN]);
        }
        all.push([x, y]);
        onD.push(contains(D.interval, x) ? [x, y] : [NaN, NaN]);
      }
      // Include the domain's ends exactly, so the bright part starts where the domain does.
      drawCurve(ctx, plot, all, 'rgba(148, 163, 184, 0.35)', 1.5);
      if (verdict.defined) drawCurve(ctx, plot, onD, INK.text, 2.4);
      for (const [end, closed] of [
        [D.interval.lo, D.interval.loClosed],
        [D.interval.hi, D.interval.hiClosed],
      ] as const) {
        if (!verdict.defined || !Number.isFinite(end) || end === fn.hole) continue;
        const v = fn.f(end);
        if (v < Y_RANGE[0] || v > Y_RANGE[1]) continue;
        ctx.beginPath();
        ctx.arc(X(end), Y(v), 4, 0, 2 * Math.PI);
        if (closed) {
          ctx.fillStyle = INK.text;
          ctx.fill();
        } else {
          ctx.fillStyle = INK.background;
          ctx.fill();
          ctx.strokeStyle = INK.text;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      // The inverse, mirrored in y = x, when the restriction is a bijection.
      if (verdict.bijective && showInverse) {
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
        ctx.setLineDash([2, 4]);
        ctx.beginPath();
        ctx.moveTo(X(Y_RANGE[0]), Y(Y_RANGE[0]));
        ctx.lineTo(X(Y_RANGE[1]), Y(Y_RANGE[1]));
        ctx.stroke();
        ctx.restore();
        drawCurve(ctx, plot, onD.map(([x, y]) => [y, x] as [number, number]), INK.good, 2, [6, 4]);
      }

      // Witnesses.
      if (verdict.defined && verdict.collision) {
        for (const x of verdict.collision) {
          const y = fn.f(x);
          if (x < X_RANGE[0] || x > X_RANGE[1] || y < Y_RANGE[0] || y > Y_RANGE[1]) continue;
          ctx.strokeStyle = INK.bad;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(X(x), Y(y), 8, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
      if (verdict.defined && verdict.missed !== null && verdict.missed >= Y_RANGE[0] && verdict.missed <= Y_RANGE[1]) {
        ctx.strokeStyle = INK.missed;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(X(0) - 5, Y(verdict.missed), 7, 0, 2 * Math.PI);
        ctx.stroke();
      }

      // The horizontal line and where it meets the graph.
      const many = count >= 2;
      ctx.save();
      ctx.strokeStyle = many ? INK.bad : INK.handle;
      ctx.lineWidth = 2;
      if (!contains(C.interval, c)) ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(X(X_RANGE[0]), Y(c));
      ctx.lineTo(X(X_RANGE[1]), Y(c));
      ctx.stroke();
      ctx.restore();
      for (const x of sols) {
        ctx.fillStyle = INK.result;
        ctx.beginPath();
        ctx.arc(X(x), Y(c), 5.5, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = INK.background;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      const lineText = `y = ${formatReal(c)}: ${count === Infinity ? 'infinitely many' : count} solution${count === 1 ? '' : 's'}`;
      label(ctx, lineText, X(X_RANGE[1]) - 6, Y(c) + (c > 3.2 ? 12 : -11), many ? INK.bad : INK.handle, 'right');
      label(ctx, `y = ${fn.label}`, X(X_RANGE[0]) + 8, Y(Y_RANGE[1]) + 12, INK.text);
    },
    [fId, dId, cId, c, sols, count, scan, rows, verdict, showInverse],
  );

  const setFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const plotH = r.height - MARGIN.top - MARGIN.bottom;
    const frac = (e.clientY - r.top - MARGIN.top) / plotH;
    const y = Y_RANGE[1] - frac * (Y_RANGE[1] - Y_RANGE[0]);
    setLine(Math.round(Math.max(Y_RANGE[0], Math.min(Y_RANGE[1], y)) * 20) / 20);
  };

  const v = badges(verdict, fn.label, C.label, D.label, fId);
  const imageText = verdict.defined ? verdict.image.map(formatInterval).join(' ∪ ') || '∅' : '—';

  return (
    <DemoFrame>
      <div className="grid gap-4 p-3 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] md:p-4">
        <canvas
          ref={canvasRef}
          className="h-[340px] w-full touch-none rounded-lg"
          role="img"
          aria-label={`Graph of y = ${fn.label} on ${D.label} with codomain ${C.label}; the line y = ${formatReal(c)} meets it ${count === Infinity ? 'infinitely often' : `${count} times`}`}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            setScanning(false);
            setFromPointer(e);
          }}
          onPointerMove={(e) => dragging.current && setFromPointer(e)}
          onPointerUp={() => (dragging.current = false)}
          onPointerCancel={() => (dragging.current = false)}
        />
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={count === Infinity ? '∞' : String(count)} label={`solutions of ${fn.label} = ${formatReal(c)} in the domain`} alarming={count >= 2} />
            <DemoStat value={imageText} label="image f(D)" />
          </div>
          {!verdict.defined && (
            <DemoCallout tone="rose">{`1/x is not defined at 0, and 0 is in the domain ${D.label}, so this is not a function on ${D.label}. Choose a domain without 0, such as (0, ∞).`}</DemoCallout>
          )}
          {verdict.defined && !verdict.into && verdict.outside && (
            <DemoCallout tone="rose">{`Not a function into ${C.label}: f(${formatReal(verdict.outside.x)}) = ${formatReal(verdict.outside.value)}, which is not in the codomain. Every value must land in the codomain.`}</DemoCallout>
          )}
          <VerdictBadge name="Injective" alias="horizontal line test" v={v.injective} />
          <VerdictBadge name="Surjective" alias="every c in the codomain" v={v.surjective} />
          <VerdictBadge name="Bijective" alias="both" v={v.bijective} />
        </div>
      </div>
      <DemoControls>
        <div className="space-y-2">
          <div className="text-xs text-muted-foreground">Function</div>
          <OptionGroup
            aria-label="Choose the function"
            value={fId}
            onValueChange={(x) => choose({ f: x })}
            options={FUNCTION_ORDER.map((id) => ({ value: id, label: REAL_FUNCTIONS[id].label }))}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">Domain (the inputs allowed)</div>
            <OptionGroup
              aria-label="Choose the domain"
              value={dId}
              onValueChange={(x) => choose({ d: x })}
              options={INTERVAL_ORDER.map((id) => ({ value: id, label: DOMAINS[id].label, tone: 'cyan' as const }))}
            />
          </div>
          <div className="space-y-2">
            <div className="text-xs text-muted-foreground">Codomain (where values must land)</div>
            <OptionGroup
              aria-label="Choose the codomain"
              value={cId}
              onValueChange={(x) => choose({ c: x })}
              options={INTERVAL_ORDER.map((id) => ({ value: id, label: DOMAINS[id].label, tone: 'amber' as const }))}
            />
          </div>
        </div>
        <LabeledSlider label="Height of the line, c" value={c} min={Y_RANGE[0]} max={Y_RANGE[1]} step={0.05} displayValue={formatReal(c)} onValueChange={setLine} />
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setScan(Y_RANGE[0]);
              setLine(Y_RANGE[0]);
              setScanning(true);
            }}
            disabled={!verdict.defined || scanning}
          >
            Scan every c
          </ActionButton>
          <ActionButton onClick={() => choose({ f: 'sin', d: 'halfPi', c: 'unit' })}>sin x on [−π/2, π/2] → [−1, 1]</ActionButton>
          <ActionButton onClick={() => choose({ f: 'square', d: 'nonneg', c: 'nonneg' })}>x² on [0, ∞) → [0, ∞)</ActionButton>
          <ActionButton onClick={() => choose({ f: 'exp', d: 'R', c: 'pos' })}>eˣ on ℝ → (0, ∞)</ActionButton>
          {verdict.bijective && (
            <ActionButton onClick={() => setShowInverse(!showInverse)}>{showInverse ? 'Hide the inverse' : 'Show the inverse'}</ActionButton>
          )}
        </div>
        <Legend>
          <Key colour={INK.a}>domain</Key>
          <Key colour={INK.b}>codomain</Key>
          <Key colour={INK.result}>solutions of f(x) = c</Key>
          <Key colour={INK.good}>reached once</Key>
          <Key colour={INK.bad}>reached more than once</Key>
          <Key colour={INK.missed}>never reached</Key>
        </Legend>
        <DemoNote>
          Drag on the graph or use the slider to move the line. The graph is bright over the domain and faint elsewhere; a filled end dot is in the domain, a hollow
          one is not. The scan paints the y-axis for heights −4 to 4 only, while the verdicts cover the whole domain and codomain. When f is a bijection its inverse
          is drawn dashed in green, the mirror image in the line y = x.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function badges(
  r: ReturnType<typeof analyse>,
  fLabel: string,
  cLabel: string,
  dLabel: string,
  fId: RealFunctionId,
): { injective: Verdict; surjective: Verdict; bijective: Verdict } {
  if (!r.defined) {
    const p: Verdict = { state: 'pending', reason: 'not a function on this domain' };
    return { injective: p, surjective: p, bijective: p };
  }
  const injective: Verdict = r.collision
    ? (() => {
        const [x1, x2] = r.collision;
        const y = REAL_FUNCTIONS[fId].f(x1);
        return { state: 'no', reason: `f(${formatReal(x1)}) = f(${formatReal(x2)}) = ${formatReal(y)}: the line y = ${formatReal(y)} meets the graph more than once` };
      })()
    : { state: 'yes', reason: 'every horizontal line meets the graph at most once' };
  const surjective: Verdict =
    r.missed === null
      ? { state: 'yes', reason: `every c in ${cLabel} is reached` }
      : { state: 'no', reason: `nothing in ${dLabel} reaches c = ${formatReal(r.missed)}` };
  const inverse = REAL_FUNCTIONS[fId].inverse;
  const bijective: Verdict = r.bijective
    ? { state: 'yes', reason: `${fLabel} pairs ${dLabel} with ${cLabel} exactly${inverse ? `; the inverse is ${inverse}` : ''}` }
    : {
        state: 'no',
        reason: !r.into ? `the values do not all land in ${cLabel}` : !r.injective && !r.surjective ? 'neither injective nor surjective' : !r.injective ? 'not injective' : 'not surjective',
      };
  return { injective, surjective, bijective };
}
