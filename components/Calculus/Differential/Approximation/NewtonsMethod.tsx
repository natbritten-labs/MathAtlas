'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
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
  drawSegment,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
  zoomBox,
  type PlotBox,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { compile1, diff, formatNumber, parse, toText, type Expr } from '@/lib/calculus/expr';
import { autoRange } from '@/lib/calculus/limits';
import { correctDigits, newtonBasin, newtonOrbit, newtonSteps, rootsOfUnity } from '@/lib/calculus/newton';
import { MathText } from '@/components/shared/MathText';

/**
 * Newton’s method. On the real line: from a guess x₀, follow the tangent down
 * to the axis to get x₁, and repeat. Near a simple root the number of correct
 * digits roughly doubles each step; from a bad start the iterates can cycle
 * (x³ − 2x + 2 from 0) or fly away (arctan x from |x₀| > 1.39). In the complex
 * plane, run the same iteration for zⁿ − 1 from every starting point and
 * colour it by the root it reaches: the basins of attraction meet along a
 * fractal boundary.
 */

const HEIGHT = 420;

type Mode = 'real' | 'complex';

export function NewtonsMethod() {
  const [mode, setMode] = useState<Mode>('real');
  return (
    <DemoFrame>
      {mode === 'real' ? <RealNewton modeSwitch={<ModeSwitch mode={mode} setMode={setMode} />} /> : <ComplexNewton modeSwitch={<ModeSwitch mode={mode} setMode={setMode} />} />}
    </DemoFrame>
  );
}

function ModeSwitch({ mode, setMode }: { mode: Mode; setMode: (m: Mode) => void }) {
  return (
    <OptionGroup
      aria-label="Real line or complex plane"
      value={mode}
      onValueChange={setMode}
      options={[
        { value: 'real', label: 'On the real line' },
        { value: 'complex', label: 'In the complex plane' },
      ]}
    />
  );
}

// ================================================================ the real line

interface Preset {
  label: string;
  value: string;
  x0: number;
  range: [number, number];
  y?: [number, number];
}

const PRESETS: Preset[] = [
  { label: 'x² − 2', value: 'x^2 - 2', x0: 3, range: [-1, 3.6] },
  { label: 'cos x − x', value: 'cos(x) - x', x0: -0.6, range: [-1.5, 3], y: [-3, 2] },
  { label: 'x³ − 2x + 2', value: 'x^3 - 2x + 2', x0: 0, range: [-2.6, 2], y: [-4, 6] },
  { label: 'arctan x', value: 'atan(x)', x0: 1.45, range: [-9, 9], y: [-2, 2] },
  { label: 'x³ − x', value: 'x^3 - x', x0: 0.46, range: [-1.8, 1.8], y: [-2, 2] },
];

const SUB = '₀₁₂₃₄₅₆₇₈₉';
const sub = (k: number) => String(k).replace(/\d/g, (d) => SUB[+d]);
const fmt = (v: number, d = 4) => (Number.isFinite(v) ? formatNumber(v, d).replace('-', '−') : '—');

function RealNewton({ modeSwitch }: { modeSwitch: React.ReactNode }) {
  const [source, setSource] = useState(PRESETS[0].value);
  const [expr, setExpr] = useState<Expr>(() => parse(PRESETS[0].value));
  const [preset, setPreset] = useState<Preset | null>(PRESETS[0]);
  const [x0, setX0] = useState(PRESETS[0].x0);
  const [shown, setShown] = useState(99);
  const [stepping, setStepping] = useState(false);
  const clockRef = useRef(0);
  const viewRef = useRef<PlotView | null>(null);
  const draggingRef = useRef(false);

  const range: [number, number] = preset?.range ?? [-4, 4];
  const m = useMemo(() => {
    const f = compile1(expr);
    const dExpr = diff(expr);
    const df = compile1(dExpr);
    const y = preset?.y ?? autoRange(f, range[0], range[1]);
    return { f, df, dText: toText(dExpr), box: { xMin: range[0], xMax: range[1], yMin: y[0], yMax: y[1] } };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expr, preset]);

  const steps = useMemo(() => newtonSteps(m.f, m.df, x0, 40), [m, x0]);
  const last = steps[steps.length - 1];
  const converged = Number.isFinite(last.x) && Math.abs(last.fx) < 1e-9;
  const cycling =
    !converged && steps.length > 6 && Math.abs(steps[steps.length - 1].x - steps[steps.length - 3].x) < 1e-6 * (1 + Math.abs(last.x));
  const diverging = !converged && !cycling && steps.length > 4 && Math.abs(last.x) > 50 * (1 + Math.abs(x0));
  const flat = !converged && steps.length < 41 && last.dfx === 0;
  const root = converged ? last.x : NaN;
  const visible = Math.min(shown, steps.length - 1);

  useAnimationFrame((dt) => {
    clockRef.current += dt;
    if (clockRef.current < 0.85) return;
    clockRef.current = 0;
    if (shown >= Math.min(steps.length - 1, 12)) setStepping(false);
    else setShown((s) => s + 1);
  }, stepping);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const v = makeView(m.box, width, height);
      viewRef.current = v;
      clear(ctx, v);
      drawAxes(ctx, v, { xLabel: 'x' });
      drawFunction(ctx, v, m.f, { color: INK.f, width: 2.5 });
      for (let k = 0; k < visible; k++) {
        const s = steps[k];
        const next = steps[k + 1];
        const fade = Math.max(0.35, 1 - 0.12 * (visible - 1 - k));
        drawSegment(ctx, v, s.x, 0, s.x, s.fx, { color: `rgba(226, 232, 240, ${0.45 * fade})`, width: 1, dash: [3, 4] });
        ctx.save();
        ctx.globalAlpha = fade;
        // the tangent from (x_k, f(x_k)) down to the axis, extended a little past both ends
        const ext = 0.12 * (next.x - s.x);
        drawSegment(ctx, v, s.x - ext, s.fx - s.dfx * ext, next.x + ext, s.dfx * ext, { color: INK.df, width: 2 });
        drawPoint(ctx, v, s.x, s.fx, { color: INK.f, r: 4 });
        ctx.restore();
      }
      for (let k = 0; k <= visible; k++) {
        const s = steps[k];
        if (s.x < v.xMin || s.x > v.xMax) continue;
        const newest = k === visible;
        ctx.save();
        if (newest) {
          ctx.shadowColor = INK.highlight;
          ctx.shadowBlur = 12;
        }
        drawPoint(ctx, v, s.x, 0, { color: k === 0 ? INK.white : newest ? INK.highlight : 'rgba(253, 230, 138, 0.7)', r: k === 0 ? 7 : 5 });
        ctx.restore();
        if (k < 5) drawLabel(ctx, v, `x${sub(k)}`, s.x, 0, { color: k === 0 ? INK.white : INK.highlight, dx: 0, dy: 10 + 13 * (k % 2), align: 'center', baseline: 'top' });
      }
      if (visible < steps.length - 1) {
        const n = steps[visible + 1];
        if (n.x < v.xMin || n.x > v.xMax) drawScreenText(ctx, `x${sub(visible + 1)} = ${fmt(n.x, 4)} is off the screen`, 10, height - 22, { color: INK.highlight });
      }
      drawScreenText(ctx, `f(x) = ${toText(expr)}`, 10, 8, { color: INK.f });
      drawScreenText(ctx, 'xₖ₊₁ = xₖ − f(xₖ)/f′(xₖ)', 10, 26, { color: INK.df });
      drawScreenText(ctx, 'drag to move x₀', width - 10, 8, { color: INK.muted, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [m, steps, visible, expr]
  );

  const choose = (src: string, e: Expr) => {
    setSource(src);
    setExpr(e);
    const p = PRESETS.find((q) => q.value === src) ?? null;
    setPreset(p);
    setX0(p ? p.x0 : 1);
    setShown(99);
    setStepping(false);
  };

  const moveX0 = (px: number) => {
    const v = viewRef.current;
    if (!v) return;
    setX0(clamp(v.wx(px), v.xMin, v.xMax));
    setShown(99);
    setStepping(false);
  };

  const rows = steps.slice(0, Math.min(visible + 1, 9));

  let story: React.ReactNode;
  if (converged)
    story = (
      <>
        Converged to <strong>{fmt(root, 15)}</strong> in {steps.length - 1} steps. Look at the digits column: once the
        guess is close, each step roughly doubles the number of correct digits. That is quadratic convergence.
      </>
    );
  else if (cycling)
    story = (
      <>
        <strong>Stuck in a cycle.</strong> The tangent at x = {fmt(steps[steps.length - 1].x)} points back to{' '}
        {fmt(steps[steps.length - 2].x)}, and the tangent there points straight back again. Newton’s method bounces forever
        and never settles on a root<MathText>{source === 'x^3 - 2x + 2' ? ' (the only real root is near −1.769)' : ''}</MathText>.
      </>
    );
  else if (diverging)
    story = (
      <>
        <strong>Diverging.</strong> Each tangent is flatter than the last and throws the next guess further away, with
        alternating sign. For arctan x this happens from any |x₀| above about 1.3917; below it, the iterates fall into 0.
      </>
    );
  else if (flat) story = <>The tangent at x = {fmt(last.x)} is horizontal, never meets the axis, and the method stops.</>;
  else story = <>No convergence within 40 steps from this start. Try another x₀.</>;

  return (
    <>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-ew-resize"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`Newton's method on f(x) = ${toText(expr)} from x₀ = ${fmt(x0)}: tangent lines run down to the x-axis to give each new guess.`}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          moveX0(pointerPos(e)[0]);
        }}
        onPointerMove={(e) => draggingRef.current && moveX0(pointerPos(e)[0])}
        onPointerUp={() => (draggingRef.current = false)}
        onPointerCancel={() => (draggingRef.current = false)}
      />
      <DemoControls>
        {modeSwitch}
        <FunctionInput value={source} presets={PRESETS.map((p) => ({ label: p.label, value: p.value }))} onChange={choose} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[22rem] text-left font-mono text-xs tabular-nums">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">k</th>
                <th className="py-1 pr-3 font-normal">xₖ</th>
                <th className="py-1 pr-3 font-normal">f(xₖ)</th>
                <th className="py-1 font-normal">correct digits</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s, k) => {
                const d = converged ? correctDigits(s.x, root) : NaN;
                return (
                  <tr key={k} className="border-t border-border/50">
                    <td className="py-1 pr-3">{k}</td>
                    <td className="py-1 pr-3">{Number.isFinite(s.x) ? s.x.toPrecision(16).replace('-', '−') : '—'}</td>
                    <td className="py-1 pr-3">{Number.isFinite(s.fx) ? s.fx.toExponential(2).replace('-', '−') : '—'}</td>
                    <td className="py-1">
                      {Number.isFinite(d) ? (
                        <span className="inline-flex items-center gap-2">
                          <span className="inline-block h-2 rounded-sm bg-sky-400" style={{ width: `${(d / 16) * 6}rem` }} />
                          {d >= 15.9 ? '16 (all)' : d.toFixed(1)}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <DemoCallout tone={converged ? undefined : 'rose'}>{story}</DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              setShown(0);
              clockRef.current = 0.5;
              setStepping(true);
            }}
          >
            Step through from x₀
          </ActionButton>
          <ActionButton
            onClick={() => {
              setStepping(false);
              setShown((s) => Math.min(s, steps.length - 1) + 1);
            }}
            disabled={visible >= steps.length - 1}
          >
            One more step
          </ActionButton>
        </div>
        <DemoNote>
          Drag across the plot to move x₀. f′(x) = <MathText>{m.dText}</MathText>, found symbolically. Digits are counted against the final
          iterate, so they top out at about 16, the precision of a double.
        </DemoNote>
      </DemoControls>
    </>
  );
}

// ================================================================ the complex plane

const ROOT_RGB: [number, number, number][] = [
  [56, 189, 248],
  [244, 114, 182],
  [251, 191, 36],
  [52, 211, 153],
  [167, 139, 250],
  [251, 146, 60],
];
const HOME: PlotBox = { xMin: -2, xMax: 2, yMin: -1.6, yMax: 1.6 };
const MAX_ITER = 48;
const MAX_PIXELS = 360_000;

function ComplexNewton({ modeSwitch }: { modeSwitch: React.ReactNode }) {
  const [n, setN] = useState(3);
  const [box, setBox] = useState<PlotBox>(HOME);
  const [start, setStart] = useState<[number, number] | null>([-0.55, 0.32]);
  const viewRef = useRef<PlotView | null>(null);
  const cacheRef = useRef<{ key: string; canvas: HTMLCanvasElement } | null>(null);
  const panRef = useRef<{ px: number; py: number; box: PlotBox; moved: boolean } | null>(null);

  const orbit = useMemo(() => (start ? newtonOrbit(start[0], start[1], n, 60) : []), [start, n]);
  const basin = start ? newtonBasin(start[0], start[1], n, 80) : null;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const v = makeView(box, width, height, { equal: true });
      viewRef.current = v;
      // the basin image is cached until the view, n or size changes
      const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (width * height)));
      const w = Math.max(1, Math.round(width * scale));
      const h = Math.max(1, Math.round(height * scale));
      const key = `${n}|${v.xMin}|${v.xMax}|${v.yMin}|${v.yMax}|${w}|${h}`;
      if (cacheRef.current?.key !== key) {
        const off = cacheRef.current?.canvas ?? document.createElement('canvas');
        off.width = w;
        off.height = h;
        const octx = off.getContext('2d');
        if (octx) {
          const img = octx.createImageData(w, h);
          const data = img.data;
          for (let j = 0; j < h; j++) {
            const zi = v.yMax - ((j + 0.5) / h) * (v.yMax - v.yMin);
            for (let i = 0; i < w; i++) {
              const zr = v.xMin + ((i + 0.5) / w) * (v.xMax - v.xMin);
              const { root, smooth } = newtonBasin(zr, zi, n, MAX_ITER);
              const k = 4 * (j * w + i);
              if (root < 0) {
                data[k] = data[k + 1] = data[k + 2] = 8;
              } else {
                const shade = 0.22 + 0.78 * Math.exp(-smooth / 11);
                const c = ROOT_RGB[root % ROOT_RGB.length];
                data[k] = c[0] * shade;
                data[k + 1] = c[1] * shade;
                data[k + 2] = c[2] * shade;
              }
              data[k + 3] = 255;
            }
          }
          octx.putImageData(img, 0, 0);
        }
        cacheRef.current = { key, canvas: off };
      }
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(cacheRef.current.canvas, 0, 0, width, height);
      // axes, faint
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, v.sy(0));
      ctx.lineTo(width, v.sy(0));
      ctx.moveTo(v.sx(0), 0);
      ctx.lineTo(v.sx(0), height);
      ctx.stroke();
      // the roots
      for (const [r, i] of rootsOfUnity(n)) {
        ctx.beginPath();
        ctx.arc(v.sx(r), v.sy(i), 6, 0, 2 * Math.PI);
        ctx.strokeStyle = INK.white;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      // the orbit
      if (orbit.length) {
        ctx.save();
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.9)';
        ctx.lineWidth = 1.5;
        ctx.shadowColor = '#000';
        ctx.shadowBlur = 4;
        ctx.beginPath();
        orbit.forEach(([x, y], k) => {
          const px = clamp(v.sx(x), -2 * width, 3 * width);
          const py = clamp(v.sy(y), -2 * height, 3 * height);
          if (k) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
        });
        ctx.stroke();
        orbit.forEach(([x, y], k) => drawPoint(ctx, v, x, y, { color: k === 0 ? INK.white : INK.highlight, r: k === 0 ? 5.5 : 3.5 }));
        ctx.restore();
        drawLabel(ctx, v, 'z₀', orbit[0][0], orbit[0][1], { color: INK.white, dx: 8, dy: -6 });
      }
      drawScreenText(ctx, `Newton’s method for z${'⁰¹²³⁴⁵⁶⁷⁸⁹'[n]} − 1`, 10, 8, { color: INK.text });
      drawScreenText(ctx, `view width ${formatNumber(v.xMax - v.xMin, 3)}`, width - 10, height - 20, {
        color: INK.muted, align: 'right', font: '10px ui-sans-serif, system-ui, sans-serif',
      });
    },
    [n, box, orbit]
  );

  const zoomAt = (factor: number) => {
    const cx = start ? start[0] : (box.xMin + box.xMax) / 2;
    const cy = start ? start[1] : (box.yMin + box.yMax) / 2;
    const half = ((box.xMax - box.xMin) * factor) / 2;
    const halfY = ((box.yMax - box.yMin) * factor) / 2;
    setBox({ xMin: cx - half, xMax: cx + half, yMin: cy - halfY, yMax: cy + halfY });
  };

  const rootName = (k: number) => {
    const angle = (360 * k) / n;
    return k === 0 ? '1' : `e^(${formatNumber(angle, 4)}°·i)`;
  };

  return (
    <>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-crosshair"
        style={{ height: HEIGHT, touchAction: 'none' }}
        role="img"
        aria-label={`The basins of attraction of Newton's method for z to the ${n} minus 1, coloured by which of the ${n} roots each starting point reaches. Click a point to see its orbit.`}
        onPointerDown={(e) => {
          const [px, py] = pointerPos(e);
          panRef.current = { px, py, box, moved: false };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const p = panRef.current;
          const v = viewRef.current;
          if (!p || !v) return;
          const [px, py] = pointerPos(e);
          if (!p.moved && Math.hypot(px - p.px, py - p.py) < 5) return;
          p.moved = true;
          const dx = (px - p.px) / v.scaleX;
          const dy = (py - p.py) / v.scaleY;
          setBox({ xMin: p.box.xMin - dx, xMax: p.box.xMax - dx, yMin: p.box.yMin + dy, yMax: p.box.yMax + dy });
        }}
        onPointerUp={(e) => {
          const p = panRef.current;
          const v = viewRef.current;
          panRef.current = null;
          if (!p || p.moved || !v) return;
          const [px, py] = pointerPos(e);
          setStart([v.wx(px), v.wy(py)]);
        }}
        onPointerCancel={() => (panRef.current = null)}
        onWheel={(e) => {
          const v = viewRef.current;
          if (!v) return;
          const [px, py] = pointerPos(e);
          const span = box.xMax - box.xMin;
          const factor = Math.exp(e.deltaY * 0.0015);
          if (span * factor < 1e-9 || span * factor > 20) return;
          setBox(zoomBox(box, v.wx(px), v.wy(py), factor));
        }}
      />
      <DemoControls>
        {modeSwitch}
        <OptionGroup
          aria-label="Degree n"
          value={n}
          onValueChange={setN}
          options={[3, 4, 5, 6].map((k) => ({ value: k, label: `z${'⁰¹²³⁴⁵⁶⁷⁸⁹'[k]} − 1` }))}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={start ? `${fmt(start[0], 4)} ${start[1] < 0 ? '−' : '+'} ${fmt(Math.abs(start[1]), 4)}i` : '—'} label="starting point z₀" />
          <DemoStat value={<MathText>{basin && basin.root >= 0 ? rootName(basin.root) : 'none'}</MathText>} label="root reached" tone="cyan" alarming={!!basin && basin.root < 0} />
          <DemoStat value={basin ? (basin.root >= 0 ? String(basin.iterations) : `> ${80}`) : '—'} label="steps to within 10⁻⁶" />
          <DemoStat value={n} label="roots, one colour each" tone="amber" />
        </div>
        <DemoCallout>
          Every colour touches every other: wherever two basins meet, a third is squeezed in between, at every scale.
          Click near the border between two colours and watch the orbit hop around unpredictably before it settles. Points
          on the boundary itself never settle at all.
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => zoomAt(1 / 3)}>
            Zoom in on z₀
          </ActionButton>
          <ActionButton onClick={() => zoomAt(3)}>Zoom out</ActionButton>
          <ActionButton
            onClick={() => {
              setBox(HOME);
              setStart([-0.55, 0.32]);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <DemoNote>
          Click to choose z₀, drag to pan, scroll to zoom. Each pixel runs up to {MAX_ITER} steps of z ↦ z − (zⁿ − 1)/(n zⁿ⁻¹);
          brighter means faster convergence, black means not settled. The roots of unity are ringed in white.
        </DemoNote>
      </DemoControls>
    </>
  );
}
