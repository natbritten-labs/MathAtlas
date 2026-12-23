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
import {
  INK,
  clear,
  drawAxes,
  drawLabel,
  drawPoint,
  makeView,
  pointerPos,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { integrate, type Fn1 } from '@/lib/calculus/numeric';
import { cn } from '@/lib/utils';

/**
 * Integration by parts as a picture. Trace the curve (u(t), v(t)) in the
 * uv-plane. The area between the curve and the v-axis is ∫u dv; the area
 * between the curve and the u-axis is ∫v du. Together they fill the big
 * rectangle u(b)v(b) minus the small one u(a)v(a), which is the formula
 * ∫u dv = uv|ₐᵇ − ∫v du read off a drawing.
 */

const HEIGHT = 420;
const LIATE = [
  { k: 'L', name: 'Logarithmic' },
  { k: 'I', name: 'Inverse trig' },
  { k: 'A', name: 'Algebraic' },
  { k: 'T', name: 'Trigonometric' },
  { k: 'E', name: 'Exponential' },
] as const;

interface Pair {
  id: string;
  integral: string;
  u: Fn1;
  v: Fn1;
  du: Fn1;
  dv: Fn1;
  tMin: number;
  tMax: number;
  a: number;
  b: number;
  liate: (typeof LIATE)[number]['k'];
  lines: string[];
}

const PAIRS: Pair[] = [
  {
    id: 'xsin', integral: '∫ x sin x dx', liate: 'A',
    u: (t) => t, v: (t) => 1 - Math.cos(t), du: () => 1, dv: Math.sin, tMin: 0, tMax: Math.PI, a: 0, b: Math.PI,
    lines: [
      'u = x            dv = sin x dx',
      'du = dx          v = −cos x',
      '∫ x sin x dx = −x cos x + ∫ cos x dx',
      '             = −x cos x + sin x + C',
    ],
  },
  {
    id: 'ln', integral: '∫ ln x dx', liate: 'L',
    u: Math.log, v: (t) => t, du: (t) => 1 / t, dv: () => 1, tMin: 1, tMax: 4, a: 1, b: Math.E,
    lines: [
      'u = ln x         dv = dx',
      'du = dx/x        v = x',
      '∫ ln x dx = x ln x − ∫ x · (1/x) dx',
      '          = x ln x − x + C',
    ],
  },
  {
    id: 'xexp', integral: '∫ x eˣ dx', liate: 'A',
    u: (t) => t, v: Math.exp, du: () => 1, dv: Math.exp, tMin: 0, tMax: 1.5, a: 0, b: 1,
    lines: [
      'u = x            dv = eˣ dx',
      'du = dx          v = eˣ',
      '∫ x eˣ dx = x eˣ − ∫ eˣ dx',
      '          = x eˣ − eˣ + C',
    ],
  },
  {
    id: 'atan', integral: '∫ arctan x dx', liate: 'I',
    u: Math.atan, v: (t) => t, du: (t) => 1 / (1 + t * t), dv: () => 1, tMin: 0, tMax: 3, a: 0, b: 1,
    lines: [
      'u = arctan x     dv = dx',
      'du = dx/(1 + x²) v = x',
      '∫ arctan x dx = x arctan x − ∫ x/(1 + x²) dx',
      '              = x arctan x − ½ ln(1 + x²) + C',
    ],
  },
];

const fmt = (v: number, d = 4) => (Number.isFinite(v) ? v.toFixed(d).replace('-', '−') : '—');

export function IntegrationByParts() {
  const [pairId, setPairId] = useState('xsin');
  const pair = PAIRS.find((p) => p.id === pairId)!;
  const [a, setA] = useState(pair.a);
  const [b, setB] = useState(pair.b);
  const viewRef = useRef<PlotView | null>(null);
  const dragRef = useRef<'a' | 'b' | null>(null);

  const box = useMemo(() => {
    const U = pair.u(pair.tMax);
    const V = pair.v(pair.tMax);
    return { xMin: -0.12 * U, xMax: 1.1 * U, yMin: -0.12 * V, yMax: 1.12 * V };
  }, [pair]);

  const uA = pair.u(a);
  const vA = pair.v(a);
  const uB = pair.u(b);
  const vB = pair.v(b);
  const uDv = integrate((t) => pair.u(t) * pair.dv(t), a, b, 1e-12);
  const vDu = integrate((t) => pair.v(t) * pair.du(t), a, b, 1e-12);
  const boundary = uB * vB - uA * vA;

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView(box, width, height, { pad: 0 });
      viewRef.current = view;
      clear(ctx, { width, height });
      drawAxes(ctx, view, { xLabel: 'u', yLabel: 'v' });

      const N = 200;
      const curve: [number, number][] = [];
      for (let i = 0; i <= N; i++) {
        const t = a + ((b - a) * i) / N;
        curve.push([view.sx(pair.u(t)), view.sy(pair.v(t))]);
      }
      const x0 = view.sx(0);
      const y0 = view.sy(0);

      // ∫ u dv: between the curve and the v-axis
      ctx.fillStyle = 'rgba(129, 140, 248, 0.42)';
      ctx.beginPath();
      ctx.moveTo(x0, view.sy(vA));
      for (const [px, py] of curve) ctx.lineTo(px, py);
      ctx.lineTo(x0, view.sy(vB));
      ctx.closePath();
      ctx.fill();
      // ∫ v du: between the curve and the u-axis
      ctx.fillStyle = 'rgba(52, 211, 153, 0.34)';
      ctx.beginPath();
      ctx.moveTo(view.sx(uA), y0);
      for (const [px, py] of curve) ctx.lineTo(px, py);
      ctx.lineTo(view.sx(uB), y0);
      ctx.closePath();
      ctx.fill();
      // the small rectangle u(a)v(a), left out
      if (uA > 1e-9 && vA > 1e-9) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.10)';
        ctx.fillRect(x0, view.sy(vA), view.sx(uA) - x0, y0 - view.sy(vA));
        ctx.strokeStyle = INK.muted;
        ctx.setLineDash([3, 3]);
        ctx.strokeRect(x0, view.sy(vA), view.sx(uA) - x0, y0 - view.sy(vA));
        ctx.setLineDash([]);
      }
      // the big rectangle u(b)v(b)
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.55)';
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(x0, view.sy(vB), view.sx(uB) - x0, y0 - view.sy(vB));
      ctx.setLineDash([]);

      // the whole curve faintly, the chosen arc brightly
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const t = pair.tMin + ((pair.tMax - pair.tMin) * i) / N;
        const p = [view.sx(pair.u(t)), view.sy(pair.v(t))] as const;
        if (i) ctx.lineTo(...p);
        else ctx.moveTo(...p);
      }
      ctx.stroke();
      ctx.strokeStyle = INK.f;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      curve.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.stroke();

      // labels inside the two regions
      const tAt = (target: number, fn: Fn1) => {
        let best = a;
        let err = Infinity;
        for (let i = 0; i <= 120; i++) {
          const t = a + ((b - a) * i) / 120;
          const e = Math.abs(fn(t) - target);
          if (e < err) {
            err = e;
            best = t;
          }
        }
        return best;
      };
      const vMid = (vA + vB) / 2;
      const uAtVMid = pair.u(tAt(vMid, pair.v));
      const uMid = (uA + uB) / 2;
      const vAtUMid = pair.v(tAt(uMid, pair.u));
      const font = 'bold 13px ui-sans-serif, system-ui, sans-serif';
      if (uAtVMid > (box.xMax - box.xMin) * 0.12) {
        drawLabel(ctx, view, '∫ u dv', uAtVMid / 2, vMid, { color: '#c7d2fe', align: 'center', baseline: 'middle', dx: 0, dy: 0, font });
      }
      if (vAtUMid > (box.yMax - box.yMin) * 0.1) {
        drawLabel(ctx, view, '∫ v du', uMid, vAtUMid / 2, { color: '#a7f3d0', align: 'center', baseline: 'middle', dx: 0, dy: 0, font });
      }
      drawPoint(ctx, view, uA, vA, { color: INK.white, r: 7 });
      drawPoint(ctx, view, uB, vB, { color: INK.white, r: 7 });
      drawLabel(ctx, view, 't = a', uA, vA, { color: INK.text, dx: 10, dy: -8 });
      drawLabel(ctx, view, 't = b  (u(b), v(b))', uB, vB, { color: INK.text, dx: -10, dy: -10, align: 'right' });
    },
    [pair, a, b, box]
  );

  const nearestT = (px: number, py: number) => {
    const view = viewRef.current!;
    let best = a;
    let dist = Infinity;
    for (let i = 0; i <= 400; i++) {
      const t = pair.tMin + ((pair.tMax - pair.tMin) * i) / 400;
      const d = Math.hypot(view.sx(pair.u(t)) - px, view.sy(pair.v(t)) - py);
      if (d < dist) {
        dist = d;
        best = t;
      }
    }
    return best;
  };
  const gap = (pair.tMax - pair.tMin) * 0.03;

  return (
    <DemoFrame embedId="integration-by-parts">
      <div className="grid md:grid-cols-[minmax(0,1fr)_17rem]">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`The curve (u, v) for ${pair.integral}, with the areas ∫u dv and ∫v du filling a rectangle minus a smaller one.`}
          className="block w-full touch-none cursor-grab"
          style={{ height: HEIGHT }}
          onPointerDown={(e) => {
            const view = viewRef.current;
            if (!view) return;
            const [px, py] = pointerPos(e);
            const dA = Math.hypot(view.sx(uA) - px, view.sy(vA) - py);
            const dB = Math.hypot(view.sx(uB) - px, view.sy(vB) - py);
            if (Math.min(dA, dB) > 22) return;
            dragRef.current = dA < dB ? 'a' : 'b';
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!dragRef.current) return;
            const t = nearestT(...pointerPos(e));
            if (dragRef.current === 'a') setA(Math.min(t, b - gap));
            else setB(Math.max(t, a + gap));
          }}
          onPointerUp={() => (dragRef.current = null)}
          onPointerCancel={() => (dragRef.current = null)}
        />
        <div className="space-y-3 border-t bg-muted/30 p-4 text-sm md:border-l md:border-t-0">
          <div className="font-medium">{pair.integral}</div>
          <div>
            <div className="mb-1 text-xs text-muted-foreground">LIATE: choose u from the earliest kind</div>
            <div className="flex gap-1">
              {LIATE.map((l) => (
                <span
                  key={l.k}
                  title={l.name}
                  className={cn(
                    'flex h-8 w-8 items-center justify-center rounded-md border font-mono text-sm',
                    l.k === pair.liate ? 'border-primary bg-primary text-primary-foreground' : 'text-muted-foreground'
                  )}
                >
                  {l.k}
                </span>
              ))}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              u is {LIATE.find((l) => l.k === pair.liate)!.name.toLowerCase()}
            </div>
          </div>
          <pre className="overflow-x-auto whitespace-pre font-mono text-[11px] leading-relaxed text-foreground/90">
            {pair.lines.join('\n')}
          </pre>
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Integral"
          value={pairId}
          onValueChange={(id) => {
            const p = PAIRS.find((q) => q.id === id)!;
            setPairId(id);
            setA(p.a);
            setB(p.b);
          }}
          options={PAIRS.map((p) => ({ value: p.id, label: p.integral }))}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(uDv)} label="∫ u dv (indigo)" />
          <DemoStat value={fmt(vDu)} label="∫ v du (green)" tone="emerald" />
          <DemoStat value={fmt(uDv + vDu)} label="their sum" />
          <DemoStat value={fmt(boundary)} label="u(b)v(b) − u(a)v(a)" />
        </div>
        <DemoCallout>
          {fmt(uDv)} + {fmt(vDu)} = {fmt(uDv + vDu)}, which is the big rectangle {fmt(uB, 3)} × {fmt(vB, 3)} minus
          the small one {fmt(uA, 3)} × {fmt(vA, 3)}. So ∫ u dv = uv|ₐᵇ − ∫ v du: the hard area is the rectangle minus
          the easy one.
        </DemoCallout>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="a (start)"
            value={a}
            min={pair.tMin}
            max={pair.tMax}
            step={(pair.tMax - pair.tMin) / 200}
            onValueChange={(t) => setA(Math.min(t, b - gap))}
            displayValue={fmt(a, 3)}
          />
          <LabeledSlider
            label="b (end)"
            value={b}
            min={pair.tMin}
            max={pair.tMax}
            step={(pair.tMax - pair.tMin) / 200}
            onValueChange={(t) => setB(Math.max(t, a + gap))}
            displayValue={fmt(b, 3)}
          />
        </div>
        <DemoNote>
          Drag the white endpoints along the curve. The parameter t is x itself. For ∫ x sin x dx the
          picture uses v = 1 − cos x rather than −cos x: any antiderivative of dv will do, and this one keeps the
          curve above the u-axis. The picture is cleanest when u and v both increase; the identity holds regardless.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
