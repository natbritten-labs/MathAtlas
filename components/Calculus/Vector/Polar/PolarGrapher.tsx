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
} from '@/components/shared/DemoControls';
import { FunctionInput } from '@/components/Calculus/shared/FunctionInput';
import {
  INK,
  clamp,
  clear,
  drawAxes,
  drawPoint,
  drawScreenText,
  drawSegment,
  makeView,
  pointerPos,
  useAnimationFrame,
  useCanvas,
  type PlotView,
} from '@/components/Calculus/shared/plot';
import { compile2, dependsOn, parse, type Expr } from '@/lib/calculus/expr';
import { polarToXY } from '@/lib/calculus/polarCurves';
import { drawPolarGrid } from './polarGrid';
import { MathText } from '@/components/shared/MathText';

/**
 * Polar curves r = f(θ). A ray sweeps round from θ = 0 and the point at
 * distance r along it traces the curve; when r is negative the point is
 * plotted on the opposite ray, drawn in rose so it cannot be missed. The
 * Cartesian graph of r against θ sits alongside with a synced cursor, so the
 * reader can watch a hump of the ordinary graph become a petal, and a dip
 * below the axis become a petal on the far side.
 */

const VARS = ['θ', 'k'] as const;
const POS = INK.f;
const NEG = '#fb7185';

interface Preset {
  label: string;
  src: string;
  turns: number; // θ runs from 0 to turns·π
}

const PRESETS: Preset[] = [
  { label: 'rose cos(kθ)', src: 'cos(k θ)', turns: 2 },
  { label: 'cardioid', src: '1 + cos(θ)', turns: 2 },
  { label: 'limaçon', src: '1/2 + cos(θ)', turns: 2 },
  { label: 'spiral θ/π', src: 'θ/π', turns: 6 },
  { label: 'log spiral', src: '0.3e^(0.15θ)', turns: 6 },
  { label: 'lemniscate', src: 'sqrt(cos(2θ))', turns: 2 },
  { label: 'butterfly', src: 'e^(sin(θ)) - 2cos(4θ) + sin((2θ - π)/24)^5', turns: 24 },
];

const fmt = (v: number, d = 3) => (Number.isFinite(v) ? v.toFixed(d).replace('-', '−') : 'undefined');

function piText(t: number): string {
  return `${(t / Math.PI).toFixed(2)}π`;
}

export function PolarGrapher() {
  const [src, setSrc] = useState(PRESETS[0].src);
  const [expr, setExpr] = useState<Expr>(() => parse(PRESETS[0].src, VARS));
  const [k, setK] = useState(3);
  const [turns, setTurns] = useState(2);
  const [theta, setTheta] = useState(0.7);
  const [playing, setPlaying] = useState(true);

  const usesK = dependsOn(expr, 'k');
  const f = useMemo(() => {
    const g = compile2(expr, 'θ', 'k');
    return (t: number) => g(t, k);
  }, [expr, k]);
  const tMax = turns * Math.PI;

  // the curve sampled once: θ, r, x, y
  const samples = useMemo(() => {
    const N = clamp(Math.round(tMax * 160), 600, 8000);
    const th = new Float64Array(N + 1);
    const r = new Float64Array(N + 1);
    let maxR = 0;
    for (let i = 0; i <= N; i++) {
      th[i] = (tMax * i) / N;
      r[i] = f(th[i]);
      if (Number.isFinite(r[i])) maxR = Math.max(maxR, Math.abs(r[i]));
    }
    return { th, r, N, maxR: Math.min(Math.max(maxR, 0.5), 1e3) };
  }, [f, tMax]);

  const rNow = f(theta);
  const [px, py] = polarToXY(rNow, theta);

  useAnimationFrame((dt) => {
    setTheta((v) => {
      const next = v + dt * Math.max(1.1, tMax / 9);
      if (next >= tMax) {
        setPlaying(false);
        return tMax;
      }
      return next;
    });
  }, playing);

  // ---- polar picture
  const polarView = useRef<PlotView | null>(null);
  const polar = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const M = samples.maxR * 1.12;
      const view = makeView({ xMin: -M, xMax: M, yMin: -M, yMax: M }, width, height, { equal: true });
      polarView.current = view;
      const ox = view.sx(0);
      const oy = view.sy(0);
      drawPolarGrid(ctx, view, M);
      const far = Math.hypot(width, height);

      const { th, r, N } = samples;
      // ghost of the whole curve
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      let pen = false;
      for (let i = 0; i <= N; i++) {
        if (!Number.isFinite(r[i])) {
          pen = false;
          continue;
        }
        const x = view.sx(r[i] * Math.cos(th[i]));
        const y = view.sy(r[i] * Math.sin(th[i]));
        if (pen) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
        pen = true;
      }
      ctx.stroke();

      // the traced part, coloured by the sign of r: one path per sign, so strokes never pile up
      const upto = Math.min(N, Math.floor((theta / tMax) * N));
      const paths = { pos: new Path2D(), neg: new Path2D() };
      let prev: 'pos' | 'neg' | null = null;
      for (let i = 1; i <= upto; i++) {
        const r0 = r[i - 1];
        const r1 = r[i];
        if (!Number.isFinite(r0) || !Number.isFinite(r1)) {
          prev = null;
          continue;
        }
        const sign = (r0 + r1) / 2 >= 0 ? 'pos' : 'neg';
        const p = paths[sign];
        if (prev !== sign) p.moveTo(view.sx(r0 * Math.cos(th[i - 1])), view.sy(r0 * Math.sin(th[i - 1])));
        p.lineTo(view.sx(r1 * Math.cos(th[i])), view.sy(r1 * Math.sin(th[i])));
        prev = sign;
      }
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      for (const [w, alpha] of [[6, 0.2], [2.4, 1]] as const) {
        ctx.globalAlpha = alpha;
        ctx.lineWidth = w;
        ctx.strokeStyle = POS;
        ctx.stroke(paths.pos);
        ctx.strokeStyle = NEG;
        ctx.stroke(paths.neg);
      }
      ctx.globalAlpha = 1;

      // the sweeping ray, and its opposite when r < 0
      const ca = Math.cos(theta);
      const sa = Math.sin(theta);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + far * ca, oy - far * sa);
      ctx.stroke();
      ctx.strokeStyle = INK.highlight;
      ctx.beginPath();
      ctx.arc(ox, oy, 22, 0, -(theta % (2 * Math.PI)), true);
      ctx.stroke();
      if (Number.isFinite(rNow)) {
        if (rNow < 0) {
          drawSegment(ctx, view, 0, 0, px, py, { color: NEG, width: 2, dash: [5, 4] });
          drawScreenText(ctx, 'r < 0: plotted on the opposite ray', 10, 26, { color: NEG });
        } else {
          drawSegment(ctx, view, 0, 0, px, py, { color: POS, width: 2 });
        }
        drawPoint(ctx, view, px, py, { color: rNow < 0 ? NEG : POS, r: 6 });
      }
      drawScreenText(ctx, `θ = ${piText(theta)}`, 10, 8, { color: INK.highlight });
    },
    [samples, theta, tMax, rNow, px, py]
  );

  // ---- r against θ, Cartesian
  const graphView = useRef<PlotView | null>(null);
  const graph = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const M = samples.maxR * 1.15;
      const view = makeView({ xMin: -tMax * 0.04, xMax: tMax * 1.03, yMin: -M, yMax: M }, width, height);
      graphView.current = view;
      drawAxes(ctx, view, { piTicks: true, xLabel: 'θ' });
      const { th, r, N } = samples;
      const zero = view.sy(0);
      // shading and curve, split by sign with clipping
      for (const [color, top, soft] of [[POS, true, 'rgba(56, 189, 248, 0.16)'], [NEG, false, 'rgba(251, 113, 133, 0.18)']] as const) {
        ctx.save();
        ctx.beginPath();
        if (top) ctx.rect(0, 0, width, zero);
        else ctx.rect(0, zero, width, height - zero);
        ctx.clip();
        // faint full curve, then the traced part bold
        for (const [upto, width_, alpha, fill] of [[N, 1.2, 0.35, false], [Math.min(N, Math.floor((theta / tMax) * N)), 2.4, 1, true]] as const) {
          ctx.beginPath();
          let pen = false;
          let first = 0;
          for (let i = 0; i <= upto; i++) {
            if (!Number.isFinite(r[i])) {
              if (pen && fill) {
                ctx.lineTo(view.sx(th[i - 1]), zero);
                ctx.lineTo(view.sx(th[first]), zero);
              }
              pen = false;
              continue;
            }
            const x = view.sx(th[i]);
            const y = view.sy(r[i]);
            if (pen) ctx.lineTo(x, y);
            else {
              first = i;
              ctx.moveTo(x, y);
            }
            pen = true;
          }
          if (fill) {
            if (pen) {
              ctx.lineTo(view.sx(th[upto]), zero);
              ctx.lineTo(view.sx(th[first]), zero);
            }
            ctx.fillStyle = soft;
            ctx.fill();
          } else {
            ctx.strokeStyle = color;
            ctx.globalAlpha = alpha;
            ctx.lineWidth = width_;
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
        // the bold traced stroke (the fill pass above only filled)
        ctx.beginPath();
        let pen = false;
        const upto = Math.min(N, Math.floor((theta / tMax) * N));
        for (let i = 0; i <= upto; i++) {
          if (!Number.isFinite(r[i])) {
            pen = false;
            continue;
          }
          if (pen) ctx.lineTo(view.sx(th[i]), view.sy(r[i]));
          else ctx.moveTo(view.sx(th[i]), view.sy(r[i]));
          pen = true;
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.restore();
      }
      drawSegment(ctx, view, theta, view.yMin, theta, view.yMax, { color: 'rgba(253, 230, 138, 0.6)', width: 1.2 });
      if (Number.isFinite(rNow)) drawPoint(ctx, view, theta, rNow, { color: rNow < 0 ? NEG : POS, r: 5.5 });
      drawScreenText(ctx, 'r = f(θ) as an ordinary graph', 10, 8, { color: INK.text });
      drawScreenText(ctx, 'r ≥ 0', 10, 26, { color: POS });
      drawScreenText(ctx, 'r < 0', 52, 26, { color: NEG });
    },
    [samples, theta, tMax, rNow]
  );

  // dragging: the angle of the pointer on the polar picture, or θ directly on the graph
  const drag = useRef<'polar' | 'graph' | null>(null);
  const setFromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    if (drag.current === 'graph' && graphView.current) {
      setTheta(clamp(graphView.current.wx(x), 0, tMax));
    } else if (drag.current === 'polar' && polarView.current) {
      const v = polarView.current;
      const ang = Math.atan2(v.wy(y), v.wx(x));
      // choose the turn of the angle closest to the current θ
      setTheta((cur) => {
        const turnsIn = Math.round((cur - ang) / (2 * Math.PI));
        return clamp(ang + 2 * Math.PI * turnsIn, 0, tMax);
      });
    }
  };
  const handlers = (which: 'polar' | 'graph') => ({
    onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
      drag.current = which;
      setPlaying(false);
      e.currentTarget.setPointerCapture(e.pointerId);
      setFromPointer(e);
    },
    onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
      if (drag.current === which) setFromPointer(e);
    },
    onPointerUp() {
      drag.current = null;
    },
    onPointerCancel() {
      drag.current = null;
    },
  });

  const callout = !Number.isFinite(rNow)
    ? `At θ = ${piText(theta)} the formula has no real value (for the lemniscate, cos 2θ < 0 there), so no point is drawn.`
    : rNow < 0
      ? `At θ = ${piText(theta)}, r = ${fmt(rNow)} is negative, so the point is ${fmt(-rNow)} along the opposite ray, at angle ${piText(theta + Math.PI)}. The graph dips below the axis exactly here.`
      : `At θ = ${piText(theta)}, r = ${fmt(rNow)}: walk ${fmt(rNow)} out along the ray. Where the graph on the right touches zero, the curve passes through the origin.`;

  return (
    <DemoFrame>
      <div className="grid md:grid-cols-2">
        <canvas
          ref={polar.canvasRef}
          role="img"
          aria-label={`The polar curve r = ${src} traced by a ray sweeping to theta = ${theta.toFixed(2)}`}
          className="block h-[360px] w-full cursor-crosshair md:h-[440px]"
          style={{ touchAction: 'none' }}
          {...handlers('polar')}
        />
        <canvas
          ref={graph.canvasRef}
          role="img"
          aria-label="The same function as an ordinary graph of r against theta, with a cursor at the current angle"
          className="block h-[260px] w-full cursor-ew-resize border-t md:h-[440px] md:border-l md:border-t-0"
          style={{ touchAction: 'none' }}
          {...handlers('graph')}
        />
      </div>
      <DemoControls>
        <FunctionInput
          label="r(θ) ="
          value={src}
          vars={VARS}
          onChange={(s, e) => {
            setSrc(s);
            setExpr(e);
            const p = PRESETS.find((q) => q.src === s);
            if (p) setTurns(p.turns);
            setTheta(0);
            setPlaying(true);
          }}
          presets={PRESETS.map((p) => ({ label: p.label, value: p.src }))}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={piText(theta)} label="θ" />
          <DemoStat value={fmt(rNow)} label="r = f(θ)" alarming={Number.isFinite(rNow) && rNow < 0} />
          <DemoStat value={Number.isFinite(rNow) ? `(${fmt(px, 2)}, ${fmt(py, 2)})` : '—'} label="(x, y) = (r cos θ, r sin θ)" />
          <DemoStat value={`0 to ${turns}π`} label="range of θ" />
        </div>
        <DemoCallout><MathText>{callout}</MathText></DemoCallout>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="θ" value={theta} min={0} max={tMax} step={0.005} onValueChange={(v) => { setPlaying(false); setTheta(v); }} displayValue={piText(theta)} />
          <LabeledSlider label="θ runs to" value={turns} min={1} max={24} step={1} onValueChange={(v) => { setTurns(v); setTheta((t) => Math.min(t, v * Math.PI)); }} displayValue={`${turns}π`} />
          {usesK && <LabeledSlider label="k" value={k} min={1} max={9} step={0.5} onValueChange={setK} displayValue={k.toFixed(1)} />}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (!playing && theta >= tMax) setTheta(0);
              setPlaying((v) => !v);
            }}
          >
            {playing ? 'Pause' : 'Sweep'}
          </ActionButton>
          <ActionButton onClick={() => { setTheta(0); setPlaying(true); }}>Start again</ActionButton>
        </div>
        <DemoNote>
          Type θ or theta; the letter k is a parameter with its own slider. Drag on the polar picture to turn the ray, or
          along the graph to scrub θ. With k odd, the rose cos(kθ) has k petals and θ from 0 to π already draws them
          all; running on to 2π traces each petal a second time with the sign of r flipped. With k even it has 2k petals. A half-integer k needs θ to run to 4π to close.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
