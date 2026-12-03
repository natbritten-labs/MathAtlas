'use client';

import React, { useRef, useState } from 'react';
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
import { formatNumber } from '@/lib/calculus/expr';
import type { Fn1 } from '@/lib/calculus/numeric';

/**
 * The squeeze theorem twice. Left: the unit-circle picture behind
 * sin θ/θ → 1 — a triangle inside a sector inside a bigger triangle, so
 * ½ sin θ ≤ ½ θ ≤ ½ tan θ. Right: a function trapped between two others
 * that meet at a point, zoomed in until the funnel closes.
 */

const HEIGHT = 380;
const THETA_MIN = 0.01;
const THETA_MAX = 1.1;

type SqueezeId = 'x2sin' | 'sinc' | 'xsin';

interface Squeeze {
  label: string;
  f: Fn1;
  g: Fn1;
  h: Fn1;
  L: number;
  box: PlotBox;
  names: [string, string, string];
}

const SQUEEZES: Record<SqueezeId, Squeeze> = {
  x2sin: {
    label: 'x² sin(1/x)',
    f: (x) => (x === 0 ? 0 : x * x * Math.sin(1 / x)),
    g: (x) => -x * x,
    h: (x) => x * x,
    L: 0,
    box: { xMin: -1.2, xMax: 1.2, yMin: -0.9, yMax: 0.9 },
    names: ['x² sin(1/x)', '−x²', 'x²'],
  },
  sinc: {
    label: 'sin(x)/x',
    f: (x) => (x === 0 ? 1 : Math.sin(x) / x),
    g: Math.cos,
    h: () => 1,
    L: 1,
    box: { xMin: -2.2, xMax: 2.2, yMin: -0.6, yMax: 1.5 },
    names: ['sin(x)/x', 'cos x', '1'],
  },
  xsin: {
    label: 'x sin(1/x)',
    f: (x) => (x === 0 ? 0 : x * Math.sin(1 / x)),
    g: (x) => -Math.abs(x),
    h: Math.abs,
    L: 0,
    box: { xMin: -1.2, xMax: 1.2, yMin: -0.9, yMax: 0.9 },
    names: ['x sin(1/x)', '−|x|', '|x|'],
  },
};

const fmt = (v: number, d = 5) => formatNumber(v, d).replace('-', '−');

export function SqueezeTheorem() {
  const [theta, setTheta] = useState(0.9);
  const [shrinking, setShrinking] = useState(false);
  const [squeezeId, setSqueezeId] = useState<SqueezeId>('x2sin');
  const [zExp, setZExp] = useState(0);
  const [zooming, setZooming] = useState(false);
  const circleViewRef = useRef<PlotView | null>(null);
  const draggingRef = useRef(false);
  const sq = SQUEEZES[squeezeId];

  useAnimationFrame((dt) => {
    if (shrinking) {
      const next = theta * Math.exp(-0.8 * dt);
      if (next <= THETA_MIN) {
        setTheta(THETA_MIN);
        setShrinking(false);
      } else setTheta(next);
    }
    if (zooming) {
      const next = zExp + dt * 0.6;
      if (next >= 3) {
        setZExp(3);
        setZooming(false);
      } else setZExp(next);
    }
  }, shrinking || zooming);

  const sin = Math.sin(theta);
  const cos = Math.cos(theta);
  const tan = Math.tan(theta);

  const circle = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -0.25, xMax: 1.35, yMin: -0.2, yMax: 2.05 }, width, height, { equal: true });
      circleViewRef.current = view;
      clear(ctx, view);
      drawAxes(ctx, view, { labels: false });
      const O = [view.sx(0), view.sy(0)] as const;
      const r = view.scaleX;
      // the unit circle
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(O[0], O[1], r, -Math.PI / 2 - 0.1, 0.1, false);
      ctx.stroke();
      // outer triangle O A T (area ½ tan θ)
      ctx.fillStyle = 'rgba(167, 139, 250, 0.20)';
      ctx.strokeStyle = INK.violet;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(O[0], O[1]);
      ctx.lineTo(view.sx(1), view.sy(0));
      ctx.lineTo(view.sx(1), view.sy(tan));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // sector (area ½ θ): canvas angles run clockwise, so the arc goes from −θ to 0
      ctx.fillStyle = 'rgba(56, 189, 248, 0.30)';
      ctx.strokeStyle = INK.f;
      ctx.beginPath();
      ctx.moveTo(O[0], O[1]);
      ctx.arc(O[0], O[1], r, -theta, 0, false);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // inner triangle O A P (area ½ sin θ)
      ctx.fillStyle = 'rgba(52, 211, 153, 0.35)';
      ctx.strokeStyle = INK.good;
      ctx.beginPath();
      ctx.moveTo(O[0], O[1]);
      ctx.lineTo(view.sx(1), view.sy(0));
      ctx.lineTo(view.sx(cos), view.sy(sin));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // heights: sin θ and tan θ
      drawSegment(ctx, view, cos, 0, cos, sin, { color: INK.good, width: 1.25, dash: [3, 3] });
      drawSegment(ctx, view, 1, 0, 1, tan, { color: INK.violet, width: 2.5 });
      drawLabel(ctx, view, 'tan θ', 1, tan / 2, { color: INK.violet, dx: 8, dy: 0, baseline: 'middle' });
      if (theta > 0.25) drawLabel(ctx, view, 'sin θ', cos, sin / 2, { color: INK.good, dx: -6, dy: 0, align: 'right', baseline: 'middle' });
      drawPoint(ctx, view, cos, sin, { color: INK.white, r: 6 });
      drawPoint(ctx, view, 1, tan, { color: INK.violet, r: 4 });
      drawLabel(ctx, view, 'P', cos, sin, { dx: -14, dy: -8 });
      drawLabel(ctx, view, 'T', 1, tan, { dx: 8, dy: -4, color: INK.violet });
      drawLabel(ctx, view, 'O', 0, 0, { dx: -14, dy: 16 });
      drawLabel(ctx, view, 'A', 1, 0, { dx: 4, dy: 16 });
      drawScreenText(ctx, `θ = ${theta.toFixed(3)} rad`, 10, 8, { color: INK.f });
      drawScreenText(ctx, '½ sin θ  ≤  ½ θ  ≤  ½ tan θ', 10, 26, { color: INK.text, font: '12px ui-serif, Georgia, serif' });
    },
    [theta, sin, cos, tan]
  );

  const zoom = 10 ** zExp;
  const box = zoomBox(sq.box, 0, sq.L, 1 / zoom);
  const edge = box.xMax * 0.9;

  const graph = useCanvas(
    (ctx, width, height) => {
      const view = makeView(box, width, height);
      clear(ctx, view);
      // the funnel between g and h
      ctx.fillStyle = 'rgba(167, 139, 250, 0.12)';
      ctx.beginPath();
      const n = 300;
      for (let i = 0; i <= n; i++) {
        const x = box.xMin + ((box.xMax - box.xMin) * i) / n;
        const px = view.sx(x);
        const py = clamp(view.sy(sq.h(x)), -height, 2 * height);
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      for (let i = n; i >= 0; i--) {
        const x = box.xMin + ((box.xMax - box.xMin) * i) / n;
        ctx.lineTo(view.sx(x), clamp(view.sy(sq.g(x)), -height, 2 * height));
      }
      ctx.closePath();
      ctx.fill();
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y' });
      drawFunction(ctx, view, sq.g, { color: INK.good, width: 1.75 });
      drawFunction(ctx, view, sq.h, { color: INK.violet, width: 1.75 });
      drawFunction(ctx, view, sq.f, { samples: 2400 });
      drawPoint(ctx, view, 0, sq.L, { color: INK.highlight, r: 5, hollow: squeezeId === 'sinc' });
      ctx.font = '12px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      const legend: [string, string][] = [
        [`h(x) = ${sq.names[2]}`, INK.violet],
        [`f(x) = ${sq.names[0]}`, INK.f],
        [`g(x) = ${sq.names[1]}`, INK.good],
      ];
      legend.forEach(([text, color], i) => {
        ctx.fillStyle = color;
        ctx.fillText(text, width - 10, 8 + i * 17);
      });
      drawScreenText(ctx, `×${zoom < 10 ? zoom.toFixed(1) : Math.round(zoom)}`, 10, 8, { color: INK.highlight });
    },
    [box, sq, squeezeId, zoom]
  );

  const onCirclePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = circleViewRef.current;
    if (!view || !draggingRef.current) return;
    const [px, py] = pointerPos(e);
    setTheta(clamp(Math.atan2(view.wy(py), view.wx(px)), THETA_MIN, THETA_MAX));
  };

  const gap = sq.h(edge) - sq.g(edge);

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <canvas
          ref={circle.canvasRef}
          className="block w-full cursor-grab touch-none"
          style={{ height: HEIGHT }}
          role="img"
          aria-label="Unit circle with a small triangle inside a sector inside a larger triangle, for an angle theta; drag P to change theta"
          onPointerDown={(e) => {
            draggingRef.current = true;
            setShrinking(false);
            e.currentTarget.setPointerCapture(e.pointerId);
            onCirclePointer(e);
          }}
          onPointerMove={onCirclePointer}
          onPointerUp={() => (draggingRef.current = false)}
          onPointerCancel={() => (draggingRef.current = false)}
        />
        <canvas
          ref={graph.canvasRef}
          className="block w-full border-t md:border-l md:border-t-0"
          style={{ height: HEIGHT }}
          role="img"
          aria-label={`Graph of ${sq.names[0]} squeezed between ${sq.names[1]} and ${sq.names[2]}`}
        />
      </div>
      <DemoControls>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            <LabeledSlider
              label="Angle θ (or drag P)"
              value={theta}
              displayValue={`${theta.toFixed(3)} rad`}
              min={THETA_MIN}
              max={THETA_MAX}
              step={0.001}
              onValueChange={(v) => {
                setShrinking(false);
                setTheta(v);
              }}
            />
            <div className="grid grid-cols-3 gap-2">
              <DemoStat value={fmt(sin / 2, 4)} label="½ sin θ" tone="emerald" />
              <DemoStat value={fmt(theta / 2, 4)} label="½ θ (sector)" tone="cyan" />
              <DemoStat value={fmt(tan / 2, 4)} label="½ tan θ" tone="violet" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <DemoStat value={fmt(cos, 6)} label="cos θ" />
              <DemoStat value={fmt(sin / theta, 6)} label="sin θ / θ" tone="cyan" />
              <DemoStat value="1" label="upper bound" />
            </div>
            <ActionButton primary onClick={() => setShrinking((s) => !s)}>
              {shrinking ? 'Stop' : 'Shrink θ → 0'}
            </ActionButton>
          </div>
          <div className="space-y-3">
            <OptionGroup<SqueezeId>
              aria-label="Squeezed function"
              value={squeezeId}
              onValueChange={(id) => {
                setSqueezeId(id);
                setZExp(0);
              }}
              options={(Object.keys(SQUEEZES) as SqueezeId[]).map((k) => ({ value: k, label: SQUEEZES[k].label }))}
            />
            <LabeledSlider
              label="Zoom towards the squeeze point"
              value={zExp}
              displayValue={`×${zoom < 10 ? zoom.toFixed(1) : Math.round(zoom)}`}
              min={0}
              max={3}
              step={0.01}
              onValueChange={(v) => {
                setZooming(false);
                setZExp(v);
              }}
            />
            <div className="grid grid-cols-2 gap-2">
              <DemoStat value={fmt(edge, 3)} label="x near the window’s edge" />
              <DemoStat value={fmt(gap, 3)} label="room between g and h there" />
            </div>
            <ActionButton
              primary
              onClick={() => {
                if (zooming) setZooming(false);
                else {
                  if (zExp >= 3) setZExp(0);
                  setZooming(true);
                }
              }}
            >
              {zooming ? 'Stop' : 'Zoom in'}
            </ActionButton>
          </div>
        </div>
        <DemoCallout>
          Dividing ½ sin θ ≤ ½ θ ≤ ½ tan θ by ½ sin θ and flipping gives cos θ ≤ sin θ/θ ≤ 1: right now{' '}
          {fmt(cos, 6)} ≤ {fmt(sin / theta, 6)} ≤ 1. As θ → 0, cos θ → 1, so sin θ/θ is trapped and must tend to 1 too.
          On the right, {sq.names[0]} is pinned between {sq.names[1]} and {sq.names[2]}, which both tend to {sq.L} at 0;
          zoom in and the room left for it shrinks to nothing.
        </DemoCallout>
        <DemoNote>
          Angles are in radians: the sector’s area ½θ only holds because θ is measured as arc length on the unit circle.
          In degrees the limit would be π/180 instead of 1. The panels are independent; the right-hand view magnifies
          both axes by the same factor, so the quadratic funnels close faster than the window shrinks.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
