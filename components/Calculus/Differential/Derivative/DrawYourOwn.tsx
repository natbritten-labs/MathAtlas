'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  INK,
  clamp,
  clear,
  drawAxes,
  drawLabel,
  drawScreenText,
  pointerPos,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { formatNumber } from '@/lib/calculus/expr';
import {
  bridged,
  fillFrom,
  gaussianSmooth,
  gridDerivative,
  gridX,
  gridZeroCrossings,
  makeGrid,
  paintSegment,
  type StrokeGrid,
} from '@/lib/calculus/freehand';
import { drawGaps, inPanel, panelAt, stackPanels, type Panel } from './panels';

/**
 * Draw any curve and watch its derivative appear. The stroke is painted
 * onto a grid of x values (so it is always the graph of a function),
 * smoothed, and differenced. Peaks and valleys of the drawing line up with
 * the places where f′ crosses zero; with f″ switched on, the bends line up
 * with the zeros of f″.
 */

const HEIGHT = 460;
const X_RANGE: [number, number] = [-5, 5];
const Y_RANGE: [number, number] = [-3, 3];
const CELLS = 301;
const SIGMAS = [0, 1.5, 3, 5, 8, 12];

const STARTERS: { id: string; label: string; f: (x: number) => number }[] = [
  { id: 'hill', label: 'Hill', f: (x) => 3.2 * Math.exp(-(x * x) / 4) - 1.6 },
  { id: 'waves', label: 'Waves', f: (x) => 1.6 * Math.sin(1.1 * x) },
  { id: 's', label: 'S-curve', f: (x) => 2.4 / (1 + Math.exp(-1.6 * x)) - 1.2 },
  { id: 'bumps', label: 'Two bumps', f: (x) => 2.2 * Math.exp(-((x + 2) ** 2)) - 1.6 * Math.exp(-((x - 2) ** 2) / 1.5) + 0.1 * x },
  { id: 'corner', label: 'Corner', f: (x) => 0.7 * Math.abs(x - 0.5) - 1.6 },
];

const fmt = (v: number, d = 3) => (Number.isFinite(v) ? formatNumber(v, d).replace('-', '−') : '—');

const RISE = 'rgba(52, 211, 153, 0.10)';
const FALL = 'rgba(244, 63, 94, 0.10)';

export function DrawYourOwn() {
  // the grid is mutated in place as the reader draws; `version` marks each change.
  // It opens with the hill so there is something to look at.
  const [grid] = useState<StrokeGrid>(() => {
    const g = makeGrid(X_RANGE[0], X_RANGE[1], CELLS);
    fillFrom(g, STARTERS[0].f);
    return g;
  });
  const [version, setVersion] = useState(0);
  const [sigmaIdx, setSigmaIdx] = useState(2);
  const [showSecond, setShowSecond] = useState(false);
  const [starter, setStarter] = useState<string | null>('hill');
  const panelsRef = useRef<Panel[] | null>(null);
  const lastRef = useRef<[number, number] | null>(null);

  const dx = (X_RANGE[1] - X_RANGE[0]) / (CELLS - 1);
  const xs = (i: number) => gridX(grid, i);

  const a = useMemo(() => {
    const b = bridged(grid);
    if (!b) return null;
    const { start, end, values } = b;
    const sigma = SIGMAS[sigmaIdx];
    const smooth = gaussianSmooth(values, start, end, sigma);
    const d1 = gridDerivative(smooth, start, end, dx);
    const d2 = gridDerivative(gaussianSmooth(d1, start, end, Math.max(1.5, sigma / 2)), start, end, dx);
    const maxAbs = (arr: Float64Array) => {
      let mx = 0;
      for (let i = start; i <= end; i++) if (Number.isFinite(arr[i])) mx = Math.max(mx, Math.abs(arr[i]));
      return mx;
    };
    // ignore the last few cells at each end when scaling f″: one-sided differences are rough there
    let m2 = 0;
    for (let i = start + 3; i <= end - 3; i++) if (Number.isFinite(d2[i])) m2 = Math.max(m2, Math.abs(d2[i]));
    const zeros1 = gridZeroCrossings(d1, start, end, xs);
    const zeros2 = gridZeroCrossings(d2, start + 3, end - 3, xs);
    let steepest = start;
    for (let i = start; i <= end; i++) if (Math.abs(d1[i]) > Math.abs(d1[steepest])) steepest = i;
    return {
      start, end, raw: values, smooth, d1, d2, zeros1, zeros2,
      d1Max: Math.max(0.5, maxAbs(d1) * 1.15),
      d2Max: Math.max(0.5, m2 * 1.15),
      steepest,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, sigmaIdx]);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const boxes = [
        { xMin: X_RANGE[0], xMax: X_RANGE[1], yMin: Y_RANGE[0], yMax: Y_RANGE[1] },
        { xMin: X_RANGE[0], xMax: X_RANGE[1], yMin: -(a?.d1Max ?? 1), yMax: a?.d1Max ?? 1 },
      ];
      if (showSecond) boxes.push({ xMin: X_RANGE[0], xMax: X_RANGE[1], yMin: -(a?.d2Max ?? 1), yMax: a?.d2Max ?? 1 });
      const panels = stackPanels(boxes, showSecond ? [1.3, 1, 1] : [1.3, 1], width, height, 8);
      panelsRef.current = panels;
      clear(ctx, { width, height });
      drawGaps(ctx, panels, width);

      const polyline = (v: PlotView, arr: Float64Array, from: number, to: number, color: string, w: number) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let i = from; i <= to; i++) {
          const py = clamp(v.sy(arr[i]), -20, v.height + 20);
          if (i === from) ctx.moveTo(v.sx(xs(i)), py);
          else ctx.lineTo(v.sx(xs(i)), py);
        }
        ctx.stroke();
      };
      /** tint columns by the sign of f′, the same in every panel */
      const tint = (v: PlotView) => {
        if (!a) return;
        for (let i = a.start; i <= a.end; i++) {
          const s = a.d1[i];
          if (Math.abs(s) < 1e-9) continue;
          ctx.fillStyle = s > 0 ? RISE : FALL;
          const x0 = v.sx(xs(i) - dx / 2);
          ctx.fillRect(x0, 0, v.sx(xs(i) + dx / 2) - x0 + 0.5, v.height);
        }
      };
      const guides = (v: PlotView) => {
        if (!a) return;
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = 1;
        for (const z of a.zeros1) {
          ctx.strokeStyle = 'rgba(248, 250, 252, 0.4)';
          ctx.beginPath();
          ctx.moveTo(v.sx(z.x), 0);
          ctx.lineTo(v.sx(z.x), v.height);
          ctx.stroke();
        }
        if (showSecond)
          for (const z of a.zeros2) {
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
            ctx.beginPath();
            ctx.moveTo(v.sx(z.x), 0);
            ctx.lineTo(v.sx(z.x), v.height);
            ctx.stroke();
          }
        ctx.setLineDash([]);
      };

      // ---- f
      inPanel(ctx, panels[0], () => {
        const v = panels[0].view;
        clear(ctx, v);
        tint(v);
        drawAxes(ctx, v, { xLabel: 'x', yLabel: 'your f(x)' });
        guides(v);
        if (!a) {
          drawScreenText(ctx, 'Draw a curve here, left to right', v.width / 2, v.height / 2, {
            align: 'center', baseline: 'middle', color: INK.muted, font: '15px ui-sans-serif, system-ui, sans-serif',
          });
          return;
        }
        polyline(v, a.raw, a.start, a.end, 'rgba(248, 250, 252, 0.28)', 1);
        ctx.save();
        ctx.shadowColor = INK.f;
        ctx.shadowBlur = 8;
        polyline(v, a.smooth, a.start, a.end, INK.f, 2.75);
        ctx.restore();
        for (const z of a.zeros1) {
          const y = a.smooth[z.i];
          const peak = z.direction < 0;
          const px = v.sx(z.x);
          const py = v.sy(y);
          ctx.fillStyle = INK.white;
          ctx.beginPath();
          if (peak) {
            ctx.moveTo(px, py - 12);
            ctx.lineTo(px - 6, py - 22);
            ctx.lineTo(px + 6, py - 22);
          } else {
            ctx.moveTo(px, py + 12);
            ctx.lineTo(px - 6, py + 22);
            ctx.lineTo(px + 6, py + 22);
          }
          ctx.closePath();
          ctx.fill();
          drawLabel(ctx, v, peak ? 'peak' : 'valley', z.x, y, {
            align: 'center', dx: 0, dy: peak ? -25 : 25, baseline: peak ? 'bottom' : 'top', color: INK.white,
            font: '11px ui-sans-serif, system-ui, sans-serif',
          });
        }
        if (showSecond)
          for (const z of a.zeros2) {
            ctx.fillStyle = INK.ddf;
            ctx.beginPath();
            ctx.arc(v.sx(z.x), v.sy(a.smooth[z.i]), 4.5, 0, 2 * Math.PI);
            ctx.fill();
          }
      });

      // ---- f′ (and f″)
      const derivativePanel = (p: Panel, arr: Float64Array | undefined, color: string, label: string, from: number, to: number) => {
        inPanel(ctx, p, () => {
          const v = p.view;
          clear(ctx, v);
          tint(v);
          drawAxes(ctx, v, { xLabel: 'x', yLabel: label });
          guides(v);
          if (!a || !arr) return;
          // fill between the curve and the axis, green above and rose below
          for (const [keep, fill] of [
            [(s: number) => Math.max(0, s), 'rgba(52, 211, 153, 0.28)'],
            [(s: number) => Math.min(0, s), 'rgba(244, 63, 94, 0.28)'],
          ] as const) {
            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.moveTo(v.sx(xs(from)), v.sy(0));
            for (let i = from; i <= to; i++) ctx.lineTo(v.sx(xs(i)), clamp(v.sy(keep(arr[i])), -20, v.height + 20));
            ctx.lineTo(v.sx(xs(to)), v.sy(0));
            ctx.closePath();
            ctx.fill();
          }
          ctx.save();
          ctx.shadowColor = color;
          ctx.shadowBlur = 6;
          polyline(v, arr, from, to, color, 2.25);
          ctx.restore();
        });
      };
      if (a) {
        derivativePanel(panels[1], a.d1, INK.df, 'f′(x)', a.start, a.end);
        for (const z of a.zeros1) {
          inPanel(ctx, panels[1], () => {
            ctx.fillStyle = INK.white;
            ctx.beginPath();
            ctx.arc(panels[1].view.sx(z.x), panels[1].view.sy(0), 4.5, 0, 2 * Math.PI);
            ctx.fill();
          });
        }
        if (showSecond) derivativePanel(panels[2], a.d2, INK.ddf, 'f″(x)', a.start + 2, a.end - 2);
      } else {
        derivativePanel(panels[1], undefined, INK.df, 'f′(x)', 0, 0);
        if (showSecond) derivativePanel(panels[2], undefined, INK.ddf, 'f″(x)', 0, 0);
      }
    },
    [a, showSecond]
  );

  const worldAt = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] | null => {
    const panels = panelsRef.current;
    if (!panels) return null;
    const [px, py] = pointerPos(e);
    const top = panels[0];
    return [
      clamp(top.view.wx(px), X_RANGE[0], X_RANGE[1]),
      clamp(top.view.wy(py - top.top), Y_RANGE[0], Y_RANGE[1]),
    ];
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const panels = panelsRef.current;
    if (!panels || panelAt(panels, pointerPos(e)[1]) !== 0) return;
    const p = worldAt(e);
    if (!p) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    lastRef.current = p;
    paintSegment(grid, p[0], p[1], p[0], p[1]);
    setStarter(null);
    setVersion((n) => n + 1);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const last = lastRef.current;
    if (!last) return;
    const p = worldAt(e);
    if (!p) return;
    paintSegment(grid, last[0], last[1], p[0], p[1]);
    lastRef.current = p;
    setVersion((n) => n + 1);
  };
  const endStroke = () => {
    lastRef.current = null;
  };

  const peaks = a?.zeros1.filter((z) => z.direction < 0) ?? [];
  const valleys = a?.zeros1.filter((z) => z.direction > 0) ?? [];
  const bends = showSecond ? (a?.zeros2.length ?? 0) : null;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-crosshair"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label="Top panel: a curve you draw. Lower panels: its derivative, and optionally its second derivative, coloured green where positive and rose where negative."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endStroke}
        onPointerCancel={endStroke}
      />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          {STARTERS.map((s) => (
            <ToggleButton
              key={s.id}
              pressed={starter === s.id}
              onPressedChange={() => {
                const g = grid;
                g.ys.fill(NaN);
                fillFrom(g, s.f);
                setStarter(s.id);
                setVersion((n) => n + 1);
              }}
            >
              {s.label}
            </ToggleButton>
          ))}
          <ActionButton
            onClick={() => {
              grid.ys.fill(NaN);
              setStarter(null);
              setVersion((n) => n + 1);
            }}
          >
            Clear
          </ActionButton>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setSigmaIdx((i) => Math.max(0, i - 1))} disabled={sigmaIdx === 0}>
            Smooth less
          </ActionButton>
          <ActionButton onClick={() => setSigmaIdx((i) => Math.min(SIGMAS.length - 1, i + 1))} disabled={sigmaIdx === SIGMAS.length - 1}>
            Smooth more
          </ActionButton>
          <span className="text-xs text-muted-foreground">
            smoothing {sigmaIdx === 0 ? 'off' : `${sigmaIdx} of ${SIGMAS.length - 1}`}
          </span>
          <ToggleButton pressed={showSecond} onPressedChange={setShowSecond} tone="amber">
            Show f″
          </ToggleButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={peaks.length} label="peaks (f′ crosses + to −)" />
          <DemoStat value={valleys.length} label="valleys (f′ crosses − to +)" />
          {bends === null ? (
            <DemoStat value={a ? fmt(a.d1[a.steepest]) : '—'} label={a ? `steepest slope, at x = ${fmt(xs(a.steepest), 2)}` : 'steepest slope'} tone="rose" />
          ) : (
            <DemoStat value={bends} label="bends (f″ changes sign)" tone="amber" />
          )}
        </div>
        <DemoCallout>
          {!a ? (
            <p>Draw in the top panel. Any wiggle you can draw is the graph of a function, and it has a slope everywhere.</p>
          ) : a.zeros1.length === 0 ? (
            <p>
              Your curve {a.d1[Math.floor((a.start + a.end) / 2)] > 0 ? 'only climbs' : 'only falls'}, so f′ never crosses
              zero: it stays {a.d1[Math.floor((a.start + a.end) / 2)] > 0 ? 'green, above' : 'rose, below'} the axis.
              Draw a hill and watch a zero appear.
            </p>
          ) : (
            <p>
              f′ crosses zero at x ≈ {a.zeros1.map((z) => fmt(z.x, 2)).join(', ')}. Follow the dashed lines up: each one
              lands on a {peaks.length && valleys.length ? 'peak or valley' : peaks.length ? 'peak' : 'valley'} of your
              curve. Where the drawing climbs, f′ is green and positive; where it falls, rose and negative.
              {showSecond && ' The amber dots are bends: there f″ changes sign, and f′ reaches a peak or valley of its own.'}
            </p>
          )}
        </DemoCallout>
        <DemoNote>
          Your stroke is recorded as one height for each of {CELLS} x values (drawing over a part replaces it), then
          smoothed with a Gaussian of adjustable width, shown with the faint raw stroke behind it. Slopes are central
          differences. A hand-drawn line is jittery at small scales, and differentiation magnifies jitter; with smoothing
          off, f′ shows that roughness, and f″ amplifies it again. Try the corner: smoothing rounds it, so f′ becomes a
          steep step instead of a jump.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
