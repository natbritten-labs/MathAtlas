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
import {
  INK,
  clamp,
  clear,
  drawAxes,
  drawScreenText,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { integrate, type Fn1 } from '@/lib/calculus/numeric';
import { MathText } from '@/components/shared/MathText';

/**
 * u-substitution as a change of ruler. The top panel is f(g(x))·g′(x) over
 * [a, b], cut into N strips. The bottom panel warps the x-axis into the
 * u-axis, w = (1 − s)·x + s·g(x): each strip is stretched by the local rate
 * of the warp and its height divided by the same factor, so every strip
 * keeps its area all the way through. At s = 1 the picture is f(u) over
 * [g(a), g(b)], the strips are the images [g(xᵢ), g(xᵢ₊₁)], and the two
 * integrals are visibly the same sum of the same pieces.
 */

const HEIGHT = 460;
const GAP = 46;

interface Substitution {
  id: string;
  integrand: string;
  gText: string;
  fText: string;
  a: number;
  b: number;
  g: Fn1;
  dg: Fn1;
  f: Fn1;
  aText: string;
  bText: string;
}

const SUBS: Substitution[] = [
  {
    id: 'cos', integrand: '2x·cos(x²)', gText: 'x²', fText: 'cos u', a: 0, b: 1.75, aText: '0', bText: '1.75',
    g: (x) => x * x, dg: (x) => 2 * x, f: Math.cos,
  },
  {
    id: 'ecos', integrand: 'sin x · e^(cos x)', gText: '−cos x', fText: 'e^(−u)', a: 0, b: Math.PI, aText: '0', bText: 'π',
    g: (x) => -Math.cos(x), dg: Math.sin, f: (u) => Math.exp(-u),
  },
  {
    id: 'log', integrand: '2x/(1 + x²)', gText: '1 + x²', fText: '1/u', a: 0, b: 2, aText: '0', bText: '2',
    g: (x) => 1 + x * x, dg: (x) => 2 * x, f: (u) => 1 / u,
  },
  {
    id: 'esin', integrand: 'cos x · e^(sin x)', gText: 'sin x', fText: 'eᵘ', a: -Math.PI / 2, b: Math.PI / 2,
    aText: '−π/2', bText: 'π/2', g: Math.sin, dg: Math.cos, f: Math.exp,
  },
  {
    id: 'atan', integrand: 'eˣ/(1 + e²ˣ)', gText: 'eˣ', fText: '1/(1 + u²)', a: -2, b: 1.5, aText: '−2', bText: '1.5',
    g: Math.exp, dg: Math.exp, f: (u) => 1 / (1 + u * u),
  },
];

const fmt = (v: number, d = 3) => (Number.isFinite(v) ? v.toFixed(d).replace('-', '−') : '—');

/** Position and height of the warped picture at stage s ∈ [0, 1]. */
function warp(sub: Substitution, s: number, x: number): [number, number] {
  const w = (1 - s) * x + s * sub.g(x);
  const stretch = 1 - s + s * sub.dg(x);
  const fg = sub.f(sub.g(x));
  // area preserved: height × stretch = f(g(x))·g′(x)
  const h = stretch < 1e-9 ? fg : (fg * sub.dg(x)) / stretch;
  return [w, h];
}

export function SubstitutionWarp() {
  const [subId, setSubId] = useState('cos');
  const [n, setN] = useState(12);
  const [s, setS] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [selected, setSelected] = useState(4);
  const viewsRef = useRef<{ top: PlotView; bot: PlotView; panelH: number } | null>(null);
  const sub = SUBS.find((q) => q.id === subId)!;

  const geometry = useMemo(() => {
    const { a, b, g, f, dg } = sub;
    const ga = g(a);
    const gb = g(b);
    const lo = Math.min(a, ga);
    const hi = Math.max(b, gb);
    const padX = (hi - lo) * 0.06;
    let yLo = 0;
    let yHi = 0;
    for (let i = 0; i <= 300; i++) {
      const x = a + ((b - a) * i) / 300;
      for (const y of [f(g(x)) * dg(x), f(g(x))]) {
        if (!Number.isFinite(y)) continue;
        yLo = Math.min(yLo, y);
        yHi = Math.max(yHi, y);
      }
    }
    const padY = (yHi - yLo) * 0.12;
    const box = { xMin: lo - padX, xMax: hi + padX, yMin: yLo - (yLo < 0 ? padY : padY * 0.5), yMax: yHi + padY };
    const lhs = integrate((x) => f(g(x)) * dg(x), a, b, 1e-11);
    const rhs = integrate(f, ga, gb, 1e-11);
    return { box, ga, gb, lhs, rhs };
  }, [sub]);

  useAnimationFrame((dt) => {
    setS((v) => {
      const next = Math.min(1, v + dt / 2.6);
      if (next >= 1) setPlaying(false);
      return next;
    });
  }, playing);

  const sel = clamp(selected, 0, n - 1);
  const dx = (sub.b - sub.a) / n;
  const xi = sub.a + sel * dx;
  const xj = xi + dx;
  const du = sub.g(xj) - sub.g(xi);
  const stripArea = integrate((x) => sub.f(sub.g(x)) * sub.dg(x), xi, xj, 1e-11);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const panelH = (height - GAP) / 2;
      const top = makeView(geometry.box, width, panelH);
      const bot = makeView(geometry.box, width, panelH);
      viewsRef.current = { top, bot, panelH };
      clear(ctx, { width, height });

      const drawPanel = (view: PlotView, stage: number, offsetY: number, axisLabel: string, title: string) => {
        ctx.save();
        ctx.translate(0, offsetY);
        ctx.beginPath();
        ctx.rect(0, 0, width, panelH);
        ctx.clip();
        drawAxes(ctx, view, { xLabel: axisLabel });
        const y0 = view.sy(0);
        // strips, positive and negative parts tinted separately
        for (let i = 0; i < n; i++) {
          const x0 = sub.a + i * dx;
          const path = new Path2D();
          const [w0] = warp(sub, stage, x0);
          path.moveTo(view.sx(w0), y0);
          for (let k = 0; k <= 16; k++) {
            const [w, h] = warp(sub, stage, x0 + (dx * k) / 16);
            path.lineTo(view.sx(w), clamp(view.sy(h), -panelH, 2 * panelH));
          }
          const [w1] = warp(sub, stage, x0 + dx);
          path.lineTo(view.sx(w1), y0);
          path.closePath();
          const isSel = i === sel;
          for (const above of [true, false]) {
            ctx.save();
            ctx.beginPath();
            if (above) ctx.rect(0, 0, width, y0);
            else ctx.rect(0, y0, width, panelH);
            ctx.clip();
            ctx.fillStyle = isSel
              ? 'rgba(253, 230, 138, 0.55)'
              : above
                ? i % 2 ? 'rgba(129, 140, 248, 0.42)' : 'rgba(129, 140, 248, 0.24)'
                : i % 2 ? 'rgba(244, 63, 94, 0.38)' : 'rgba(244, 63, 94, 0.22)';
            ctx.fill(path);
            ctx.restore();
          }
          ctx.strokeStyle = isSel ? INK.highlight : 'rgba(10, 10, 26, 0.6)';
          ctx.lineWidth = isSel ? 1.5 : 1;
          ctx.stroke(path);
        }
        // the curve itself
        ctx.strokeStyle = INK.f;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let k = 0; k <= 400; k++) {
          const [w, h] = warp(sub, stage, sub.a + ((sub.b - sub.a) * k) / 400);
          const p = [view.sx(w), clamp(view.sy(h), -panelH, 2 * panelH)] as const;
          if (k) ctx.lineTo(...p);
          else ctx.moveTo(...p);
        }
        ctx.stroke();
        drawScreenText(ctx, title, 10, 6, { color: INK.f });
        ctx.restore();
      };

      drawPanel(top, 0, 0, 'x', `f(g(x))·g′(x) = ${sub.integrand}   on [${sub.aText}, ${sub.bText}]`);
      const done = s >= 0.999;
      drawPanel(
        bot,
        s,
        panelH + GAP,
        done ? 'u' : 'w',
        done
          ? `f(u) = ${sub.fText}   on [g(${sub.aText}), g(${sub.bText})] = [${fmt(geometry.ga, 2)}, ${fmt(geometry.gb, 2)}]`
          : `halfway picture: w = (1 − s)x + s·g(x), s = ${s.toFixed(2)}`
      );

      // connectors: each strip edge in x to where it lands
      ctx.lineWidth = 1;
      for (let i = 0; i <= n; i++) {
        const x = sub.a + i * dx;
        const [w] = warp(sub, s, x);
        const edge = i === sel || i === sel + 1;
        ctx.strokeStyle = edge ? INK.highlight : 'rgba(148, 163, 184, 0.35)';
        ctx.beginPath();
        ctx.moveTo(top.sx(x), panelH);
        ctx.lineTo(bot.sx(w), panelH + GAP);
        ctx.stroke();
      }
      drawScreenText(ctx, `u = g(x) = ${sub.gText}`, width - 10, panelH + GAP / 2, {
        color: INK.muted, align: 'right', baseline: 'middle',
      });
    },
    [sub, n, s, sel, geometry]
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const v = viewsRef.current;
    if (!v) return;
    const [px, py] = pointerPos(e);
    let i = -1;
    if (py < v.panelH) i = Math.floor((v.top.wx(px) - sub.a) / dx);
    else if (py > v.panelH + GAP) {
      const w = v.bot.wx(px);
      for (let k = 0; k < n; k++) {
        const lo = warp(sub, s, sub.a + k * dx)[0];
        const hi = warp(sub, s, sub.a + (k + 1) * dx)[0];
        if (w >= Math.min(lo, hi) && w <= Math.max(lo, hi)) i = k;
      }
    }
    if (i >= 0 && i < n) setSelected(i);
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`Top: ${sub.integrand} on [${sub.aText}, ${sub.bText}] in strips. Bottom: the same strips after the substitution u = ${sub.gText}, under ${sub.fText}.`}
        className="block w-full touch-none cursor-pointer"
        style={{ height: HEIGHT }}
        onPointerMove={pick}
        onPointerDown={pick}
      />
      <DemoControls>
        <OptionGroup
          aria-label="Integral"
          value={subId}
          onValueChange={(id) => {
            setSubId(id);
            setSelected(Math.floor(n / 3));
          }}
          options={SUBS.map((q) => ({ value: q.id, label: <MathText>{`∫ ${q.integrand} dx`}</MathText> }))}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(geometry.lhs, 5)} label={<MathText>{`∫ ${sub.integrand} dx over [${sub.aText}, ${sub.bText}]`}</MathText>} />
          <DemoStat value={fmt(geometry.rhs, 5)} label={<MathText>{`∫ ${sub.fText} du over [${fmt(geometry.ga, 2)}, ${fmt(geometry.gb, 2)}]`}</MathText>} />
          <DemoStat value={`${fmt(dx, 3)} → ${fmt(du, 3)}`} label="highlighted strip: Δx → Δu" />
          <DemoStat value={fmt(stripArea, 4)} label="its area, the same in both panels" />
        </div>
        <DemoCallout>
          The highlighted strip [{fmt(xi, 2)}, {fmt(xj, 2)}] lands on [{fmt(sub.g(xi), 2)}, {fmt(sub.g(xj), 2)}] in u.
          It is stretched by Δu/Δx = {fmt(du / dx, 2)}, close to g′ at its middle, {fmt(sub.dg((xi + xj) / 2), 2)}; the
          factor g′(x) in the integrand is exactly what the height loses when the strip widens, so its area does not change.
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Strips N" value={n} min={3} max={40} onValueChange={setN} />
          <LabeledSlider
            label="Morph s (x-axis → u-axis)"
            value={s}
            min={0}
            max={1}
            step={0.01}
            onValueChange={(v) => {
              setPlaying(false);
              setS(v);
            }}
            displayValue={s.toFixed(2)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && s >= 1) setS(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : 'Play the warp'}
          </ActionButton>
        </div>
        <DemoNote>
          Hover or tap a strip in either panel. At each stage s the bottom panel plots height
          f(g(x))·g′(x)/((1 − s) + s·g′(x)) above w = (1 − s)x + s·g(x), so every strip keeps its exact area while
          the axis warps. Each g here is increasing on its interval; a decreasing g reverses the u-interval and the
          strips flip over. Pink marks area below the axis, which counts as negative.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
