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
  clear,
  drawArrow,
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
import {
  archArea,
  archAreaExact,
  archLengthExact,
  archSpan,
  closedArea,
  closedAreaExact,
  roulette,
  rouletteLength,
  type RollMode,
  type Roulette,
} from '@/lib/calculus/polarCurves';
import { MathText } from '@/components/shared/MathText';

/**
 * Roulettes: curves drawn by a pen fixed to a rolling wheel. Along a line the
 * rim traces a cycloid, a pen inside or outside it a curtate or prolate
 * trochoid. Around the outside of a circle the rim traces epicycloids
 * (cardioid, nephroid), around the inside hypocycloids (deltoid, astroid, and
 * for a wheel half the size, a straight line). The wheel turns, its spokes
 * turn, and the pen’s velocity (x′(t), y′(t)) is drawn as an arrow: it
 * vanishes at every cusp, where the pen touches down and momentarily stops.
 */

const HEIGHT = 440;
const VEL_SCALE = 0.32;

interface Named {
  id: string;
  label: string;
  mode: RollMode;
  k: number;
  pen: number;
}

const NAMED: Named[] = [
  { id: 'cycloid', label: 'Cycloid', mode: 'line', k: 1, pen: 1 },
  { id: 'curtate', label: 'Curtate', mode: 'line', k: 1, pen: 0.5 },
  { id: 'prolate', label: 'Prolate', mode: 'line', k: 1, pen: 1.6 },
  { id: 'cardioid', label: 'Cardioid', mode: 'epi', k: 1, pen: 1 },
  { id: 'nephroid', label: 'Nephroid', mode: 'epi', k: 2, pen: 1 },
  { id: 'deltoid', label: 'Deltoid', mode: 'hypo', k: 3, pen: 1 },
  { id: 'astroid', label: 'Astroid', mode: 'hypo', k: 4, pen: 1 },
  { id: 'tusi', label: 'Straight line', mode: 'hypo', k: 2, pen: 1 },
];

function curveName(mode: RollMode, k: number, pen: number): string {
  const rim = Math.abs(pen - 1) < 1e-9;
  if (mode === 'line') return rim ? 'cycloid' : pen < 1 ? 'curtate trochoid' : 'prolate trochoid';
  if (mode === 'epi') {
    if (k === 1) return rim ? 'cardioid' : 'limaçon';
    if (k === 2 && rim) return 'nephroid';
    return rim ? `epicycloid with ${k} cusps` : 'epitrochoid';
  }
  if (k === 2) return rim ? 'straight line (a diameter)' : 'ellipse';
  if (k === 3 && rim) return 'deltoid';
  if (k === 4 && rim) return 'astroid';
  return rim ? `hypocycloid with ${k} cusps` : 'hypotrochoid';
}

const fmt = (v: number, d = 4) => (Number.isFinite(v) ? v.toFixed(d).replace('-', '−') : '—');

export function RollingCurves() {
  const [mode, setMode] = useState<RollMode>('line');
  const [k, setK] = useState(3);
  const [pen, setPen] = useState(1);
  const [t, setT] = useState(2.2);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);

  const kk = mode === 'hypo' ? Math.max(2, k) : k;
  const curve: Roulette = useMemo(() => {
    if (mode === 'line') return { mode, R: 0, r: 1, d: pen };
    const R = 1;
    const r = R / kk;
    return { mode, R, r, d: pen * r };
  }, [mode, kk, pen]);
  const period = mode === 'line' ? 4 * Math.PI : 2 * Math.PI;
  const tt = ((t % period) + period) % period;
  const state = roulette(curve, tt);
  const spd = Math.hypot(...state.velocity);
  const lapDone = mode !== 'line' && t >= period;

  // the whole curve, sampled once
  const path = useMemo(() => {
    const N = mode === 'line' ? 900 : 1600;
    const out = new Float64Array(2 * (N + 1));
    for (let i = 0; i <= N; i++) {
      const p = roulette(curve, (period * i) / N).pen;
      out[2 * i] = p[0];
      out[2 * i + 1] = p[1];
    }
    return out;
  }, [curve, mode, period]);

  const numbers = useMemo(() => {
    const span = archSpan(curve);
    const length = rouletteLength(curve, 0, span);
    const exactLength = archLengthExact(curve);
    const area = mode === 'line' ? archArea(curve) : closedArea(curve);
    const exactArea = mode === 'line' ? archAreaExact(curve) : closedAreaExact(curve);
    return { length, exactLength, area, exactArea };
  }, [curve, mode]);

  useAnimationFrame((dt) => {
    setT((v) => v + dt * speed * (mode === 'line' ? 1.1 : 0.6));
  }, playing);

  const box = useMemo(() => {
    if (mode === 'line') {
      const yMax = 1 + Math.max(1, pen) + 0.35;
      const yMin = Math.min(-0.35, 1 - pen - 0.25);
      return { xMin: -0.8, xMax: 4 * Math.PI + 0.8, yMin, yMax };
    }
    const ext = mode === 'epi' ? curve.R + curve.r + curve.d : Math.max(curve.R, curve.R - curve.r + curve.d);
    const e = ext * 1.1;
    return { xMin: -e, xMax: e, yMin: -e, yMax: e };
  }, [mode, pen, curve]);

  const viewRef = useRef<PlotView | null>(null);
  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      clear(ctx, { width, height });
      const view = makeView(box, width, height, { equal: true, pad: 4 });
      viewRef.current = view;
      drawAxes(ctx, view, { labels: mode !== 'line', grid: true });

      // the fixed track
      if (mode === 'line') {
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, view.sy(0));
        ctx.lineTo(width, view.sy(0));
        ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(129, 140, 248, 0.10)';
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(view.sx(0), view.sy(0), curve.R * view.scaleX, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      }

      // the whole curve as a ghost, then the traced part glowing
      const N = path.length / 2 - 1;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const x = view.sx(path[2 * i]);
        const y = view.sy(path[2 * i + 1]);
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
      const upto = lapDone ? N : Math.floor((tt / period) * N);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const [w, col] of [[7, 'rgba(56, 189, 248, 0.16)'], [2.6, INK.f]] as const) {
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let i = 0; i <= upto; i++) {
          const x = view.sx(path[2 * i]);
          const y = view.sy(path[2 * i + 1]);
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        if (!lapDone) ctx.lineTo(view.sx(state.pen[0]), view.sy(state.pen[1]));
        ctx.stroke();
      }
      ctx.restore();

      // the wheel with its spokes
      const [cx, cy] = state.centre;
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(view.sx(cx), view.sy(cy), curve.r * view.scaleX, 0, 2 * Math.PI);
      ctx.stroke();
      for (let j = 0; j < 6; j++) {
        const ang = state.spin + (j * Math.PI) / 3;
        drawSegment(ctx, view, cx, cy, cx + curve.r * Math.cos(ang), cy + curve.r * Math.sin(ang), { color: 'rgba(248, 250, 252, 0.3)', width: 1 });
      }
      drawPoint(ctx, view, cx, cy, { color: INK.white, r: 3, ring: false });

      // contact point and the pivot line to the pen
      const contact: [number, number] = mode === 'line' ? [curve.r * tt, 0] : [curve.R * Math.cos(tt), curve.R * Math.sin(tt)];
      drawSegment(ctx, view, contact[0], contact[1], state.pen[0], state.pen[1], { color: 'rgba(253, 230, 138, 0.35)', width: 1, dash: [3, 3] });
      drawPoint(ctx, view, contact[0], contact[1], { color: INK.muted, r: 3, ring: false });

      // pen arm, pen and velocity
      drawSegment(ctx, view, cx, cy, state.pen[0], state.pen[1], { color: INK.highlight, width: 2.5 });
      const [vx, vy] = state.velocity;
      const vs = mode === 'line' ? VEL_SCALE : VEL_SCALE * curve.R * 0.9;
      drawArrow(ctx, view, state.pen[0], state.pen[1], state.pen[0] + vx * vs, state.pen[1] + vy * vs, { color: INK.df, width: 2.5 });
      drawPoint(ctx, view, state.pen[0], state.pen[1], { color: INK.highlight, r: 5.5 });
      if (spd < 0.03) {
        ctx.beginPath();
        ctx.arc(view.sx(state.pen[0]), view.sy(state.pen[1]), 13, 0, 2 * Math.PI);
        ctx.strokeStyle = INK.df;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      drawScreenText(ctx, curveName(mode, kk, pen), 10, 8, { color: INK.f });
      drawScreenText(ctx, `velocity (x′(t), y′(t)), speed ${spd.toFixed(3)}`, 10, 26, { color: INK.df });
      drawScreenText(ctx, 'drag to roll the wheel', width - 10, height - 22, { color: INK.muted, align: 'right', font: '11px ui-sans-serif, system-ui, sans-serif' });
    },
    [box, path, curve, mode, tt, lapDone, state, spd, kk, pen, period]
  );

  // drag: along the line, the wheel follows the pointer; around a circle, its angle
  const dragging = useRef(false);
  const lastAngle = useRef(0);
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    setPlaying(false);
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const [px, py] = pointerPos(e);
    lastAngle.current = Math.atan2(view.wy(py), view.wx(px));
    if (mode === 'line') setT(Math.max(0, Math.min(4 * Math.PI, view.wx(px) / curve.r)));
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view || !dragging.current) return;
    const [px, py] = pointerPos(e);
    if (mode === 'line') {
      setT(Math.max(0, Math.min(4 * Math.PI - 1e-6, view.wx(px) / curve.r)));
      return;
    }
    const ang = Math.atan2(view.wy(py), view.wx(px));
    let d = ang - lastAngle.current;
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    lastAngle.current = ang;
    setT((v) => Math.max(0, v + d));
  };
  const onPointerUp = () => {
    dragging.current = false;
  };

  const r = curve.r;
  const lengthFormula = mode === 'line' ? '8r' : mode === 'epi' ? '8r(R + r)/R' : '8r(R − r)/R';
  const areaFormula =
    mode === 'line'
      ? Math.abs(pen - 1) < 1e-9 ? '3πr²' : 'π(2r² + d²)'
      : mode === 'epi' ? 'π((R + r)² + d²(R + r)/r)' : 'π((R − r)² − d²(R − r)/r)';

  const callout = (() => {
    if (spd < 0.03)
      return 'Cusp: the pen is touching the track and its velocity is zero. The wheel pivots about the contact point, and the pen is sitting on it, so for an instant it does not move at all.';
    if (mode === 'line' && pen > 1 && state.velocity[0] < 0)
      return 'The pen is below the track and moving backwards: a point on a train wheel’s flange, outside the rim, moves backwards at the bottom of every turn.';
    return `The velocity arrow is always perpendicular to the dashed line from the contact point: at each instant the wheel is pivoting about the point where it touches the ${mode === 'line' ? 'line' : 'circle'}.`;
  })();

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`A wheel rolling ${mode === 'line' ? 'along a line' : mode === 'epi' ? 'around the outside of a circle' : 'around the inside of a circle'}, its pen tracing a ${curveName(mode, kk, pen)}`}
        className="block w-full cursor-grab"
        style={{ height: HEIGHT, touchAction: 'none' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      />
      <DemoControls>
        <OptionGroup<RollMode>
          aria-label="Where the wheel rolls"
          value={mode}
          onValueChange={(v) => {
            setMode(v);
            setT(0);
            if (v === 'hypo' && k < 2) setK(3);
          }}
          options={[
            { value: 'line', label: 'Along a line' },
            { value: 'epi', label: 'Outside a circle' },
            { value: 'hypo', label: 'Inside a circle' },
          ]}
        />
        <div className="flex flex-wrap gap-1.5">
          {NAMED.map((c) => (
            <ActionButton
              key={c.id}
              onClick={() => {
                setMode(c.mode);
                setK(c.k);
                setPen(c.pen);
                setT(0);
                setPlaying(true);
              }}
            >
              {c.label}
            </ActionButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(numbers.length)} label={mode === 'line' ? 'length of one arch (numerical ∫|v| dt)' : 'length of one arch, cusp to cusp (∫|v| dt)'} />
          <DemoStat
            value={numbers.exactLength === null ? 'no formula' : fmt(numbers.exactLength)}
            label={numbers.exactLength === null ? 'pen off the rim: an elliptic integral' : `exact ${lengthFormula}`}
          />
          <DemoStat value={fmt(numbers.area)} label={mode === 'line' ? 'area under one arch ∫ y dx' : 'enclosed area ½∮(x dy − y dx)'} />
          <DemoStat value={fmt(numbers.exactArea)} label={`exact ${areaFormula}`} />
        </div>
        <DemoCallout><MathText>{callout}</MathText></DemoCallout>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="pen distance d/r" value={pen} min={0} max={2} step={0.05} onValueChange={setPen} displayValue={pen.toFixed(2)} />
          {mode === 'line' ? (
            <LabeledSlider label="speed" value={speed} min={0.1} max={3} step={0.1} onValueChange={setSpeed} displayValue={`${speed.toFixed(1)}×`} />
          ) : (
            <LabeledSlider label="ratio R/r (cusps)" value={kk} min={mode === 'hypo' ? 2 : 1} max={8} step={1} onValueChange={(v) => { setK(v); setT(0); }} />
          )}
          <LabeledSlider label="t" value={tt} min={0} max={period} step={0.01} onValueChange={(v) => { setPlaying(false); setT(v); }} displayValue={tt.toFixed(2)} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPlaying((v) => !v)}>{playing ? 'Pause' : 'Roll'}</ActionButton>
          <ActionButton onClick={() => setT(0)}>Start again</ActionButton>
        </div>
        <DemoNote>
          {mode === 'line'
            ? 'The wheel has radius r = 1 and turns through angle t, so its centre is at (t, 1) and the pen at (t − d sin t, 1 − d cos t).'
            : `The fixed circle has R = 1 and the wheel r = 1/${kk} = ${r.toFixed(3)}; the pen sits at distance d = ${(pen * r).toFixed(3)} from the wheel’s centre, and t is the angle of that centre about the origin.`}{' '}
          Lengths are adaptive Simpson integrals of the speed √(x′² + y′²). Areas are signed: a loop traced clockwise
          counts negatively, and a region circled twice counts twice.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
