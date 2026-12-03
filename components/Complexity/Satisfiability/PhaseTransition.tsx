'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { PhaseSampler, type RatioSample, alphaGrid } from '@/lib/complexity/phase';
import { INK, type Plot, drawAxes, drawCurve, disc, label, makePlot, pointerPos, superscript, useCanvas } from '../shared/canvas';

/**
 * The random 3-SAT phase transition. For each clause density α from 2 to 7,
 * sample random formulas with n variables and αn clauses, solve each with
 * DPLL, and plot the fraction satisfiable and the median search effort. Run
 * several n and the satisfiability curve steepens around α ≈ 4.27 while the
 * hardness peak sits on top of it.
 */

const SIZES = [20, 40, 60, 80] as const;
type Size = (typeof SIZES)[number];
const ALPHAS = alphaGrid(2, 7, 0.25);
const PER_RATIO = 50;
const MAX_NODES = 20_000;
const SLICE_MS = 10;
const THRESHOLD = 4.267;
const HEIGHT = 460;
const MARGIN = { left: 56, right: 18, top: 14, bottom: 30 };

/** Opacity for a size's curve: the selected one is solid, the others faint, larger n a little stronger. */
function alphaFor(n: Size, selected: Size): number {
  return n === selected ? 1 : 0.22 + 0.06 * SIZES.indexOf(n);
}

function withAlpha(hex: string, a: number): string {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${(v >> 16) & 255}, ${(v >> 8) & 255}, ${v & 255}, ${a})`;
}

/** α where the satisfiable fraction first falls through ½, linearly interpolated. */
function crossing(results: RatioSample[]): number | null {
  for (let i = 1; i < results.length; i++) {
    const a = results[i - 1];
    const b = results[i];
    if (!(a.count && b.count)) return null;
    if (a.satFraction >= 0.5 && b.satFraction < 0.5) {
      const t = (a.satFraction - 0.5) / (a.satFraction - b.satFraction);
      return a.alpha + t * (b.alpha - a.alpha);
    }
  }
  return null;
}

function hardest(results: RatioSample[]): RatioSample | null {
  let best: RatioSample | null = null;
  for (const r of results) if (r.count && (!best || r.medianNodes > best.medianNodes)) best = r;
  return best;
}

function panels(width: number, height: number, logMax: number): { top: Plot; bottom: Plot } {
  const half = (height - 18) / 2;
  const top = makePlot(width, half, [2, 7], [0, 1], { ...MARGIN, bottom: 22 });
  const bottomRaw = makePlot(width, half, [2, 7], [0, logMax], { ...MARGIN, top: 10 });
  const shift = half + 18;
  const bottom: Plot = { ...bottomRaw, top: bottomRaw.top + shift, y: (v) => bottomRaw.y(v) + shift };
  return { top, bottom };
}

export function PhaseTransition() {
  const [selected, setSelected] = useState<Size>(40);
  const [queue, setQueue] = useState<Size[]>([20, 40, 60]);
  const [visible, setVisible] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  const [version, setVersion] = useState(0);
  const seedsRef = useRef<Record<number, number>>({ 20: 1, 40: 1, 60: 1, 80: 1 });
  const samplersRef = useRef<Partial<Record<Size, PhaseSampler>>>({});
  const frameRef = useRef<HTMLDivElement>(null);

  // start sampling only once the demo scrolls into view
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const job = queue[0];
  useEffect(() => {
    if (!visible || job === undefined) return;
    let sampler = samplersRef.current[job];
    if (!sampler) {
      sampler = new PhaseSampler(job, ALPHAS, PER_RATIO, seedsRef.current[job], { maxNodes: MAX_NODES });
      samplersRef.current[job] = sampler;
    }
    const s = sampler;
    let id = 0;
    let cancelled = false;
    const slice = () => {
      if (cancelled) return;
      const finished = s.step(SLICE_MS);
      setVersion((v) => v + 1);
      if (finished) setQueue((q) => q.filter((x) => x !== job));
      else id = requestAnimationFrame(slice);
    };
    id = requestAnimationFrame(slice);
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, [visible, job]);

  const choose = (n: Size) => {
    setSelected(n);
    setHover(null);
    if (!samplersRef.current[n]?.finished) setQueue((q) => [n, ...q.filter((x) => x !== n)]);
  };

  const resample = () => {
    seedsRef.current[selected] += 1;
    delete samplersRef.current[selected];
    setQueue((q) => [selected, ...q.filter((x) => x !== selected)]);
    setVersion((v) => v + 1);
  };

  const computed = SIZES.filter((n) => samplersRef.current[n]?.done);
  const current = samplersRef.current[selected];
  const res = current?.results ?? [];
  const maxMedian = Math.max(
    10,
    ...computed.flatMap((n) => samplersRef.current[n]!.results.map((r) => (Number.isFinite(r.medianNodes) ? r.medianNodes : 0)))
  );
  const logMax = Math.ceil(Math.log10(maxMedian) + 0.15);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const { top, bottom } = panels(width, height, logMax);
      drawAxes(ctx, top, [2, 3, 4, 5, 6, 7], [0, 0.25, 0.5, 0.75, 1], {
        yLabel: 'fraction satisfiable',
        fmtY: (v) => (v === 0 || v === 1 ? String(v) : v.toFixed(2)),
        fmtX: () => '',
      });
      const yTicks = Array.from({ length: logMax + 1 }, (_, i) => i);
      drawAxes(ctx, bottom, [2, 3, 4, 5, 6, 7], yTicks, {
        fmtY: (v) => (v === 0 ? '1' : v === 1 ? '10' : `10${superscript(v)}`),
      });
      // the bottom panel's labels, placed by hand (drawAxes puts its y label beside an unshifted plot)
      ctx.save();
      ctx.translate(14, bottom.top + bottom.height / 2);
      ctx.rotate(-Math.PI / 2);
      label(ctx, 'median DPLL nodes', 0, 0, INK.text, 'center');
      ctx.restore();
      label(ctx, 'clauses per variable  α = m / n', bottom.left + bottom.width / 2, height - 6, INK.text, 'center');

      // predicted threshold
      for (const p of [top, bottom]) {
        ctx.save();
        ctx.strokeStyle = INK.accent;
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(p.x(THRESHOLD), p.top);
        ctx.lineTo(p.x(THRESHOLD), p.top + p.height);
        ctx.stroke();
        ctx.restore();
      }
      label(ctx, '≈ 4.27 (predicted threshold)', top.x(THRESHOLD) + 6, top.top + 10, INK.accent);

      // curves: faint ones first, the selected size on top
      const order = [...SIZES].sort((a, b) => (a === selected ? 1 : b === selected ? -1 : a - b));
      for (const n of order) {
        const s = samplersRef.current[n];
        if (!s || s.done === 0) continue;
        const op = alphaFor(n, selected);
        const lw = n === selected ? 2.5 : 1.5;
        const rs = s.results.filter((r) => r.count > 0);
        const satPts = rs.map((r) => [r.alpha, r.satFraction] as [number, number]);
        const nodePts = rs.map((r) => [r.alpha, Math.log10(Math.max(1, r.medianNodes))] as [number, number]);
        drawCurve(ctx, top, satPts, withAlpha(INK.yes, op), lw);
        drawCurve(ctx, bottom, nodePts, withAlpha(INK.warm, op), lw);
        if (n === selected) {
          for (const [x, y] of satPts) disc(ctx, top.x(x), top.y(y), 3, INK.yes);
          for (const [x, y] of nodePts) disc(ctx, bottom.x(x), bottom.y(y), 3, INK.warm);
        }
        // labels: on the node curve at its peak, on the sat curve where it crosses ½
        const peak = hardest(rs);
        if (peak && s.finished) {
          const py = bottom.y(Math.log10(Math.max(1, peak.medianNodes)));
          label(ctx, `n=${n}`, bottom.x(peak.alpha) + 6, py - 8, withAlpha(INK.warm, Math.min(1, op + 0.25)));
        }
        const cx = crossing(rs);
        if (cx !== null && s.finished) {
          const k = SIZES.indexOf(n);
          label(ctx, `n=${n}`, top.x(cx) + 8 + (k % 2) * 34, top.y(0.5) - 18 + k * 13, withAlpha(INK.yes, Math.min(1, op + 0.25)));
        }
      }

      // hover cursor
      if (hover !== null) {
        drawCurve(ctx, top, [[hover, 0], [hover, 1]], 'rgba(226, 232, 240, 0.5)', 1);
        drawCurve(ctx, bottom, [[hover, 0], [hover, logMax]], 'rgba(226, 232, 240, 0.5)', 1);
        const r = res.find((x) => x.alpha === hover);
        if (r && r.count) {
          disc(ctx, top.x(hover), top.y(r.satFraction), 6, INK.yes);
          disc(ctx, bottom.x(hover), bottom.y(Math.log10(Math.max(1, r.medianNodes))), 6, INK.warm);
        }
      }
    },
    [selected, logMax, hover, version]
  );

  const onPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const w = e.currentTarget.clientWidth;
    const a = 2 + ((px - MARGIN.left) / (w - MARGIN.left - MARGIN.right)) * 5;
    const snapped = Math.round(Math.min(7, Math.max(2, a)) * 4) / 4;
    setHover(snapped);
  };

  const progress = job !== undefined ? samplersRef.current[job] : undefined;
  const aborted = res.reduce((s, r) => s + r.aborted, 0);
  const cx = crossing(res);
  const peak = hardest(res);
  const hovered = hover !== null ? res.find((r) => r.alpha === hover) : undefined;
  const others = SIZES.filter((n) => n !== selected && samplersRef.current[n]?.finished);

  return (
    <DemoFrame>
      <div ref={frameRef}>
        <canvas
          ref={canvasRef}
          className="block w-full cursor-crosshair touch-none"
          style={{ height: HEIGHT }}
          aria-label="Fraction of random 3-SAT formulas satisfiable, and median DPLL effort, against clause density"
          onPointerDown={onPointer}
          onPointerMove={onPointer}
          onPointerLeave={(e) => e.pointerType === 'mouse' && setHover(null)}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<Size>
            aria-label="Number of variables"
            value={selected}
            onValueChange={choose}
            options={SIZES.map((n) => ({ value: n, label: `n = ${n}` }))}
          />
          <ActionButton onClick={resample}>Resample n = {selected}</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat
            value={
              progress && !progress.finished
                ? `${Math.round((progress.done / progress.total) * 100)}%`
                : visible
                  ? 'done'
                  : 'waiting'
            }
            label={progress && !progress.finished ? `sampling n = ${progress.n} (${progress.done} / ${progress.total} formulas)` : 'sampling progress'}
          />
          <DemoStat value={cx !== null ? cx.toFixed(2) : '—'} label={`α where half are satisfiable (n = ${selected})`} tone="emerald" />
          <DemoStat value={peak ? peak.alpha.toFixed(2) : '—'} label={`α of the hardness peak (n = ${selected})`} tone="amber" />
          <DemoStat value={aborted} label={`runs over the ${MAX_NODES.toLocaleString('en-US')}-node budget`} alarming={aborted > 0} />
        </div>
        <DemoCallout>
          {hovered && hovered.count ? (
            <>
              At α = {hovered.alpha.toFixed(2)} (m = {Math.round(hovered.alpha * selected)} clauses on {selected} variables):{' '}
              {hovered.satCount} of {hovered.count - hovered.aborted} formulas satisfiable, median{' '}
              {Math.round(hovered.medianNodes).toLocaleString('en-US')} nodes, mean{' '}
              {Math.round(hovered.meanNodes).toLocaleString('en-US')}.
              {others.length > 0 &&
                ` Satisfiable at other sizes: ${others
                  .map((n) => {
                    const r = samplersRef.current[n]!.results.find((x) => x.alpha === hovered.alpha)!;
                    return `n = ${n}: ${Math.round(r.satFraction * 100)}%`;
                  })
                  .join(', ')}.`}
            </>
          ) : (
            <>
              Few clauses: almost every formula is satisfiable, and DPLL walks straight to a solution. Many clauses:
              almost none are, and contradictions surface fast. In between, near α ≈ 4.27, the answer is a coin toss
              and the search effort peaks. Switch between sizes — the green cliff gets steeper as n grows, and the
              amber peak grows taller. Hover or tap the chart to read the numbers.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Each point is {PER_RATIO} random 3-CNFs with m = round(αn) clauses (three distinct variables per clause,
          random signs), solved by the module’s DPLL solver with unit propagation. “Nodes” counts branching decisions.
          The selected size is drawn solid; other sizes you have run stay faint for comparison. Sampling runs in
          10 ms slices so the page stays responsive; n = 80 takes a few seconds.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
