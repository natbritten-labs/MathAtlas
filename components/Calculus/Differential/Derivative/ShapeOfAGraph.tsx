'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { FunctionInput } from '@/components/Calculus/shared/FunctionInput';
import {
  INK,
  clamp,
  clear,
  drawAxes,
  drawFunction,
  drawLabel,
  drawPoint,
  drawScreenText,
  pointerPos,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { compile1, diff, formatNumber, parse, toText, type Expr } from '@/lib/calculus/expr';
import { autoRange } from '@/lib/calculus/limits';
import { classifyCriticalPoints, inflectionPoints, shapeStory } from '@/lib/calculus/graphShape';
import { drawGaps, inPanel, stackPanels, withZero, type Panel } from './panels';
import { MathText } from '@/components/shared/MathText';

/**
 * f, f′ and f″ in three aligned panels. The sign of f′ shades f’s graph
 * green where it rises and rose where it falls; the sign of f″ marks the
 * strip beneath as concave up (∪) or concave down (∩). Critical points are
 * classified by both derivative tests, inflection points are marked, and
 * guide lines show how each feature of f sits over a zero of f′ or f″.
 */

const HEIGHT = 480;
const COLUMNS = 360;

const PRESETS: { label: string; value: string; range: [number, number]; pi?: boolean }[] = [
  { label: 'x³ − 3x', value: 'x^3 - 3x', range: [-2.6, 2.6] },
  { label: 'x⁴ − 4x³', value: 'x^4 - 4x^3', range: [-1.4, 4.4] },
  { label: 'x³', value: 'x^3', range: [-2, 2] },
  { label: 'x²e⁻ˣ', value: 'x^2 e^(-x)', range: [-1, 8] },
  { label: 'x/(1 + x²)', value: 'x/(1 + x^2)', range: [-5, 5] },
  { label: 'sin x + x/2', value: 'sin(x) + x/2', range: [-2 * Math.PI, 2 * Math.PI], pi: true },
];
const CUSTOM_RANGE: [number, number] = [-4, 4];

const fmt = (v: number, d = 4) => (Number.isFinite(v) ? formatNumber(v, d).replace('-', '−') : '—');

const RISE = 'rgba(52, 211, 153, 0.10)';
const FALL = 'rgba(244, 63, 94, 0.10)';
const UP = 'rgba(251, 191, 36, 0.55)';
const DOWN = 'rgba(167, 139, 250, 0.55)';

export function ShapeOfAGraph() {
  const [source, setSource] = useState(PRESETS[0].value);
  const [expr, setExpr] = useState<Expr>(() => parse(PRESETS[0].value));
  const [range, setRange] = useState<[number, number]>(PRESETS[0].range);
  const [cursor, setCursor] = useState(1.6);
  const panelsRef = useRef<Panel[] | null>(null);
  const dragRef = useRef(false);
  const pi = PRESETS.find((p) => p.value === source)?.pi ?? false;

  const m = useMemo(() => {
    const [a, b] = range;
    const d1 = diff(expr);
    const d2 = diff(d1);
    const f = compile1(expr);
    const df = compile1(d1);
    const ddf = compile1(d2);
    const crit = classifyCriticalPoints(f, df, ddf, a, b);
    const infl = inflectionPoints(f, ddf, a, b).map((x) => ({ x, y: f(x) }));
    const [fy0, fy1] = autoRange(f, a, b);
    // sign of f′ and f″ in columns across the range
    const signs: { s1: number; s2: number }[] = [];
    for (let i = 0; i < COLUMNS; i++) {
      const x = a + ((i + 0.5) * (b - a)) / COLUMNS;
      signs.push({ s1: Math.sign(df(x)), s2: Math.sign(ddf(x)) });
    }
    return {
      f, df, ddf, crit, infl, signs,
      d1Text: toText(d1),
      d2Text: toText(d2),
      boxes: [
        { xMin: a, xMax: b, yMin: fy0, yMax: fy1 },
        (() => {
          const [lo, hi] = withZero(autoRange(df, a, b));
          return { xMin: a, xMax: b, yMin: lo, yMax: hi };
        })(),
        (() => {
          const [lo, hi] = withZero(autoRange(ddf, a, b));
          return { xMin: a, xMax: b, yMin: lo, yMax: hi };
        })(),
      ],
    };
  }, [expr, range]);

  const x = clamp(cursor, range[0], range[1]);
  const fx = m.f(x);
  const d1 = m.df(x);
  const d2 = m.ddf(x);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const panels = stackPanels(m.boxes, [1.35, 1, 1], width, height, 8);
      panelsRef.current = panels;
      clear(ctx, { width, height });
      drawGaps(ctx, panels, width);
      const colW = width / COLUMNS;

      const tint = (v: PlotView) => {
        m.signs.forEach(({ s1 }, i) => {
          if (!s1) return;
          ctx.fillStyle = s1 > 0 ? RISE : FALL;
          ctx.fillRect(i * colW, 0, colW + 0.5, v.height);
        });
      };
      const guides = (v: PlotView) => {
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = 1;
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.4)';
        for (const c of m.crit) {
          ctx.beginPath();
          ctx.moveTo(v.sx(c.x), 0);
          ctx.lineTo(v.sx(c.x), v.height);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
        for (const p of m.infl) {
          ctx.beginPath();
          ctx.moveTo(v.sx(p.x), 0);
          ctx.lineTo(v.sx(p.x), v.height);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        // the cursor
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.8)';
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(v.sx(x), 0);
        ctx.lineTo(v.sx(x), v.height);
        ctx.stroke();
      };
      const signFill = (v: PlotView, g: (t: number) => number, pos: string, neg: string) => {
        for (const [keep, color] of [
          [(s: number) => Math.max(0, s), pos],
          [(s: number) => Math.min(0, s), neg],
        ] as const) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(0, v.sy(0));
          for (let i = 0; i <= 300; i++) {
            const t = v.xMin + ((v.xMax - v.xMin) * i) / 300;
            const y = g(t);
            ctx.lineTo(v.sx(t), clamp(v.sy(Number.isFinite(y) ? keep(y) : 0), -20, v.height + 20));
          }
          ctx.lineTo(v.width, v.sy(0));
          ctx.closePath();
          ctx.fill();
        }
      };

      // ---- f
      inPanel(ctx, panels[0], () => {
        const v = panels[0].view;
        clear(ctx, v);
        tint(v);
        // the concavity strip along the bottom
        const stripY = v.height - 14;
        let run = 0;
        for (let i = 1; i <= COLUMNS; i++) {
          if (i < COLUMNS && m.signs[i].s2 === m.signs[run].s2) continue;
          const s2 = m.signs[run].s2;
          if (s2) {
            ctx.fillStyle = s2 > 0 ? UP : DOWN;
            ctx.fillRect(run * colW, stripY, (i - run) * colW, 14);
            if ((i - run) * colW > 22) {
              drawScreenText(ctx, s2 > 0 ? '∪' : '∩', ((run + i) / 2) * colW, stripY + 7, {
                align: 'center', baseline: 'middle', color: INK.background, font: 'bold 12px ui-sans-serif, system-ui, sans-serif',
              });
            }
          }
          run = i;
        }
        drawAxes(ctx, v, { xLabel: 'x', yLabel: 'f(x)', piTicks: pi });
        guides(v);
        drawFunction(ctx, v, m.f, { color: INK.f, width: 2.75 });
        for (const c of m.crit) {
          const label = c.kind === 'max' ? 'max' : c.kind === 'min' ? 'min' : 'flat';
          drawPoint(ctx, v, c.x, c.y, { color: INK.white, r: 6 });
          drawLabel(ctx, v, label, c.x, c.y, {
            align: 'center', dx: 0, dy: c.kind === 'min' ? 10 : -10, baseline: c.kind === 'min' ? 'top' : 'bottom', color: INK.white,
          });
        }
        for (const p of m.infl) {
          drawPoint(ctx, v, p.x, p.y, { color: INK.ddf, r: 5 });
          drawLabel(ctx, v, 'inflection', p.x, p.y, { color: INK.ddf, dx: 8, dy: 2, baseline: 'top', font: '11px ui-sans-serif, system-ui, sans-serif' });
        }
        if (Number.isFinite(fx)) {
          ctx.save();
          ctx.shadowColor = INK.highlight;
          ctx.shadowBlur = 12;
          drawPoint(ctx, v, x, fx, { color: INK.highlight, r: 6 });
          ctx.restore();
        }
        drawScreenText(ctx, `f(x) = ${toText(expr)}`, 10, 8, { color: INK.f });
      });

      // ---- f′
      inPanel(ctx, panels[1], () => {
        const v = panels[1].view;
        clear(ctx, v);
        tint(v);
        signFill(v, m.df, 'rgba(52, 211, 153, 0.25)', 'rgba(244, 63, 94, 0.25)');
        drawAxes(ctx, v, { xLabel: 'x', yLabel: 'f′(x)', piTicks: pi });
        guides(v);
        drawFunction(ctx, v, m.df, { color: INK.df, width: 2.25 });
        for (const c of m.crit) drawPoint(ctx, v, c.x, 0, { color: INK.white, r: 4.5 });
        if (Number.isFinite(d1)) drawPoint(ctx, v, x, clamp(d1, v.yMin, v.yMax), { color: INK.highlight, r: 5 });
        drawScreenText(ctx, `f′(x) = ${m.d1Text}`, 10, 8, { color: INK.df });
      });

      // ---- f″
      inPanel(ctx, panels[2], () => {
        const v = panels[2].view;
        clear(ctx, v);
        signFill(v, m.ddf, 'rgba(251, 191, 36, 0.25)', 'rgba(167, 139, 250, 0.25)');
        drawAxes(ctx, v, { xLabel: 'x', yLabel: 'f″(x)', piTicks: pi });
        guides(v);
        drawFunction(ctx, v, m.ddf, { color: INK.ddf, width: 2.25 });
        for (const p of m.infl) drawPoint(ctx, v, p.x, 0, { color: INK.ddf, r: 4.5 });
        if (Number.isFinite(d2)) drawPoint(ctx, v, x, clamp(d2, v.yMin, v.yMax), { color: INK.highlight, r: 5 });
        drawScreenText(ctx, `f″(x) = ${m.d2Text}`, 10, 8, { color: INK.ddf });
      });
    },
    [m, x, fx, d1, d2, expr, pi]
  );

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    onPointerMove(e);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const panels = panelsRef.current;
    if (!dragRef.current || !panels) return;
    setCursor(clamp(panels[0].view.wx(pointerPos(e)[0]), range[0], range[1]));
  };

  const span = range[1] - range[0];
  const nearCrit = m.crit.find((c) => Math.abs(c.x - x) < span * 0.012);
  const nearInfl = m.infl.find((p) => Math.abs(p.x - x) < span * 0.012);
  const scale1 = Math.max(Math.abs(m.boxes[1].yMax), Math.abs(m.boxes[1].yMin));
  const scale2 = Math.max(Math.abs(m.boxes[2].yMax), Math.abs(m.boxes[2].yMin));

  let story = shapeStory(Math.abs(d1) < 0.01 * scale1 ? 0 : d1, Math.abs(d2) < 0.01 * scale2 ? 0 : d2, 0);
  if (nearCrit) {
    story =
      nearCrit.kind === 'max'
        ? `a local maximum: f′ changes from + to − here${nearCrit.secondTest ? ', and f″ < 0 agrees' : ''}`
        : nearCrit.kind === 'min'
          ? `a local minimum: f′ changes from − to + here${nearCrit.secondTest ? ', and f″ > 0 agrees' : ''}`
          : 'a flat point that is neither a maximum nor a minimum: f′ touches zero but keeps its sign';
  } else if (nearInfl) {
    story = `an inflection point: f″ changes sign, so the bend flips from ${m.ddf(nearInfl.x - span * 0.01) < 0 ? '∩ to ∪' : '∪ to ∩'}, and f′ has a peak or valley`;
  }

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ew-resize"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`Three aligned panels: f(x) = ${toText(expr)} shaded by where it rises and falls and by its concavity, then f′ and f″, with critical and inflection points marked`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => (dragRef.current = false)}
        onPointerCancel={() => (dragRef.current = false)}
      />
      <DemoControls>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-emerald-400/40 align-middle" />rising (f′ &gt; 0)</span>
          <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-rose-500/40 align-middle" />falling (f′ &lt; 0)</span>
          <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-amber-400/70 align-middle" />concave up ∪ (f″ &gt; 0)</span>
          <span><span className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-violet-400/70 align-middle" />concave down ∩ (f″ &lt; 0)</span>
        </div>
        <FunctionInput
          value={source}
          presets={PRESETS.map((p) => ({ label: p.label, value: p.value }))}
          onChange={(src, e) => {
            setSource(src);
            setExpr(e);
            const preset = PRESETS.find((p) => p.value === src);
            const r = preset ? preset.range : CUSTOM_RANGE;
            setRange(r);
            setCursor(r[0] + 0.7 * (r[1] - r[0]));
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(x, 3)} label="x (drag on the plot)" tone="amber" />
          <DemoStat value={fmt(fx)} label="f(x)" tone="cyan" />
          <DemoStat value={fmt(d1)} label="f′(x): rising or falling" tone="rose" />
          <DemoStat value={fmt(d2)} label="f″(x): which way it bends" tone="amber" />
        </div>
        <DemoCallout>
          At x = {fmt(x, 3)} the graph is <strong><MathText>{story}</MathText></strong>.
        </DemoCallout>
        {m.crit.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs tabular-nums">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th className="py-1 pr-3 font-normal">critical point</th>
                  <th className="py-1 pr-3 font-normal">f″ there</th>
                  <th className="py-1 pr-3 font-normal">second-derivative test</th>
                  <th className="py-1 font-normal">first-derivative test</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {m.crit.map((c) => (
                  <tr key={c.x} className="border-t border-border/50">
                    <td className="py-0.5 pr-3">({fmt(c.x)}, {fmt(c.y)})</td>
                    <td className="py-0.5 pr-3">{fmt(Math.abs(c.ddf) < 1e-9 ? 0 : c.ddf)}</td>
                    <td className="py-0.5 pr-3">{c.secondTest ? `f″ ${c.secondTest === 'max' ? '<' : '>'} 0 → ${c.secondTest}` : 'f″ = 0: no verdict'}</td>
                    <td className="py-0.5">
                      {c.kind === 'max' ? '+ then − → max' : c.kind === 'min' ? '− then + → min' : 'same sign → neither'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <DemoNote>
          f′ and f″ are found by symbolic differentiation; their zeros by scanning for sign changes and refining by
          bisection, plus a search for zeros where f′ touches the axis without crossing (as x³ does at 0). Try x³ and
          x⁴ − 4x³ to see the second-derivative test fall silent while the first-derivative test still decides.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
