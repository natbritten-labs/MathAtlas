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
  ToggleButton,
} from '@/components/shared/DemoControls';
import { INK, type PlotView, clear, drawAxes, drawLabel, drawScreenText, makeView, pointerPos, useAnimationFrame, useCanvas } from '../../shared/plot';
import { circlePath, type Path2 } from '@/lib/calculus/lineIntegrals';
import { polarCurvePath, samplePath, shoelaceArea, squarePath } from '@/lib/calculus/greens';
import {
  type Planimeter as Mechanism,
  type PlanimeterState,
  type Pt,
  clampReach,
  movePlanimeter,
  planimeterArea,
  startPlanimeter,
} from '@/lib/calculus/planimeter';
import { fmt } from '../sceneKit';

/**
 * Amsler’s polar planimeter, the brass instrument that measures the area of
 * any shape on a map by walking a pointer once round its outline. The pole
 * arm turns about a fixed weight; the tracer arm is hinged to it; the
 * measuring wheel on the tracer arm can only roll sideways to the arm and
 * slides along it. Drag the tracer round a shape (or let it trace one
 * automatically): the arms follow kinematically, the wheel’s dial turns, and
 * when the loop closes, roll × arm length is the enclosed area — Green’s
 * theorem built in brass. Optionally, the area formula ½∮(x dy − y dx)
 * accumulates alongside as a fan of signed triangles.
 */

const HEIGHT = 460;
const WHEEL_RADIUS = 0.14; // world units, for counting turns
const AUTO_SECONDS = 7;
const TRACE_POINTS = 600;
const MAX_TRAIL = 6000;

type Shape = 'circle' | 'square' | 'lake' | 'freehand';

const SHAPE_CENTRE: Pt = [4.4, 0.2];

function shapePath(shape: Shape): Path2 | null {
  switch (shape) {
    case 'circle':
      return circlePath(SHAPE_CENTRE, 1.3);
    case 'square':
      return squarePath(SHAPE_CENTRE, 1.1);
    case 'lake':
      return polarCurvePath(
        SHAPE_CENTRE,
        (t) => 1.25 + 0.3 * Math.cos(3 * t) + 0.15 * Math.sin(5 * t),
        (t) => -0.9 * Math.sin(3 * t) + 0.75 * Math.cos(5 * t)
      );
    default:
      return null;
  }
}

const TRUE_AREA: Record<Shape, number | null> = {
  circle: Math.PI * 1.69,
  square: 4.84,
  lake: Math.PI * (1.25 * 1.25 + (0.3 * 0.3 + 0.15 * 0.15) / 2),
  freehand: null,
};

export function Planimeter() {
  const [shape, setShape] = useState<Shape>('circle');
  const [pole, setPole] = useState<Pt>([0.1, -0.4]);
  const [armA, setArmA] = useState(3.4);
  const [armB, setArmB] = useState(3);
  const [fan, setFan] = useState(false);
  const [auto, setAuto] = useState(false);
  const [version, setVersion] = useState(0);

  const mech: Mechanism = useMemo(() => ({ pole, a: armA, b: armB, c: 0.25 * armB }), [pole, armA, armB]);
  const outline = useMemo(() => {
    const p = shapePath(shape);
    return p ? samplePath(p, TRACE_POINTS) : null;
  }, [shape]);

  const stateRef = useRef<PlanimeterState | null>(null);
  const trail = useRef<Pt[]>([]);
  const drawn = useRef<Pt[] | null>(null);
  const autoIndex = useRef(0);
  const dragging = useRef<'tracer' | 'pole' | null>(null);
  const viewRef = useRef<PlotView | null>(null);
  const bump = () => setVersion((v) => v + 1);

  /** Set the tracer down at T with every counter at zero. */
  const setDown = (T: Pt, m: Mechanism = mech) => {
    const t = clampReach(m, T);
    stateRef.current = startPlanimeter(m, t);
    trail.current = stateRef.current ? [stateRef.current.T] : [];
  };
  if (!stateRef.current) setDown(outline ? outline[0] : [5, 0.5]);

  const moveTo = (T: Pt) => {
    const s = stateRef.current;
    if (!s) return;
    const next = movePlanimeter(mech, s, clampReach(mech, T), 0.004);
    stateRef.current = next;
    const last = trail.current[trail.current.length - 1];
    if (!last || Math.hypot(next.T[0] - last[0], next.T[1] - last[1]) > 0.004) {
      if (trail.current.length < MAX_TRAIL) trail.current.push(next.T);
    }
  };

  const startAuto = () => {
    const loop = outline ?? drawn.current;
    if (!loop || loop.length < 3) return;
    setDown(loop[0]);
    autoIndex.current = 0;
    setAuto(true);
    bump();
  };

  useAnimationFrame((dt) => {
    const loop = outline ?? drawn.current;
    if (!loop) {
      setAuto(false);
      return;
    }
    const target = Math.min(loop.length, autoIndex.current + (dt * loop.length) / AUTO_SECONDS);
    for (let k = Math.floor(autoIndex.current) + 1; k <= Math.floor(target); k++) moveTo(loop[k % loop.length]);
    autoIndex.current = target;
    if (target >= loop.length) setAuto(false);
    bump();
  }, auto);

  const { canvasRef } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -1, xMax: 7.2, yMin: -3.2, yMax: 3.2 }, width, height, { equal: true });
      viewRef.current = view;
      clear(ctx, view);
      drawAxes(ctx, view, { xLabel: 'x', yLabel: 'y' });
      const s = stateRef.current;

      // the reachable ring |a − b| ≤ |T − O| ≤ a + b
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1;
      for (const r of [mech.a + mech.b, Math.abs(mech.a - mech.b)]) {
        ctx.beginPath();
        ctx.arc(view.sx(pole[0]), view.sy(pole[1]), r * view.scaleX, 0, 2 * Math.PI);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // the shape to trace
      if (outline) {
        ctx.beginPath();
        outline.forEach(([x, y], i) => (i ? ctx.lineTo(view.sx(x), view.sy(y)) : ctx.moveTo(view.sx(x), view.sy(y))));
        ctx.closePath();
        ctx.fillStyle = 'rgba(129, 140, 248, 0.16)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (drawn.current && !auto && trail.current.length < 3) {
        ctx.beginPath();
        drawn.current.forEach(([x, y], i) => (i ? ctx.lineTo(view.sx(x), view.sy(y)) : ctx.moveTo(view.sx(x), view.sy(y))));
        ctx.closePath();
        ctx.strokeStyle = 'rgba(129, 140, 248, 0.6)';
        ctx.setLineDash([6, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      const tr = trail.current;
      // Green’s formula as a fan of thin triangles from the origin, signed by orientation
      if (fan && tr.length > 1) {
        const ox = view.sx(0);
        const oy = view.sy(0);
        for (const sign of [1, -1]) {
          ctx.beginPath();
          for (let i = 1; i < tr.length; i++) {
            const [x0, y0] = tr[i - 1];
            const [x1, y1] = tr[i];
            const cross = x0 * y1 - x1 * y0;
            if (cross * sign <= 0) continue;
            ctx.moveTo(ox, oy);
            ctx.lineTo(view.sx(x0), view.sy(y0));
            ctx.lineTo(view.sx(x1), view.sy(y1));
            ctx.closePath();
          }
          ctx.fillStyle = sign > 0 ? 'rgba(56, 189, 248, 0.16)' : 'rgba(244, 63, 94, 0.16)';
          ctx.fill();
        }
        drawLabel(ctx, view, 'origin', 0, 0, { color: INK.muted, dx: 4, dy: 14, baseline: 'top' });
      }

      // the traced path
      if (tr.length > 1) {
        ctx.beginPath();
        tr.forEach(([x, y], i) => (i ? ctx.lineTo(view.sx(x), view.sy(y)) : ctx.moveTo(view.sx(x), view.sy(y))));
        ctx.strokeStyle = INK.highlight;
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(view.sx(tr[0][0]), view.sy(tr[0][1]), 4, 0, 2 * Math.PI);
        ctx.strokeStyle = INK.highlight;
        ctx.stroke();
      }

      if (!s) return;
      const { E, T } = s;
      const th = Math.atan2(T[1] - E[1], T[0] - E[0]);
      const W: Pt = [E[0] + mech.c * Math.cos(th), E[1] + mech.c * Math.sin(th)];

      // arms
      const arm = (a: Pt, b: Pt, color: string, w: number) => {
        ctx.strokeStyle = 'rgba(10, 10, 26, 0.9)';
        ctx.lineWidth = w + 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(view.sx(a[0]), view.sy(a[1]));
        ctx.lineTo(view.sx(b[0]), view.sy(b[1]));
        ctx.stroke();
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.stroke();
      };
      arm(pole, E, '#cbd5e1', 5);
      arm(E, T, '#fcd34d', 4);

      // the pole weight
      const pp = [view.sx(pole[0]), view.sy(pole[1])];
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(pp[0], pp[1], 11, 0, 2 * Math.PI);
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(pp[0], pp[1], 3, 0, 2 * Math.PI);
      ctx.fillStyle = '#e2e8f0';
      ctx.fill();
      drawLabel(ctx, view, 'pole', pole[0], pole[1], { color: INK.text, dx: 12, dy: 14, baseline: 'top' });

      // the elbow hinge
      ctx.beginPath();
      ctx.arc(view.sx(E[0]), view.sy(E[1]), 6, 0, 2 * Math.PI);
      ctx.fillStyle = '#0f172a';
      ctx.fill();
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      ctx.stroke();

      // the measuring wheel: seen from above, a thin disc whose plane is perpendicular to the arm,
      // so it is drawn along the arm’s normal; stripes slide by the roll
      const wx = view.sx(W[0]);
      const wy = view.sy(W[1]);
      const nx = -Math.sin(th);
      const ny = Math.cos(th);
      // screen normal (y flips)
      const snx = nx;
      const sny = -ny;
      const sux = Math.cos(th);
      const suy = -Math.sin(th);
      const half = 16;
      const thick = 4;
      ctx.save();
      ctx.translate(wx, wy);
      ctx.transform(snx, sny, sux, suy, 0, 0);
      ctx.fillStyle = '#34d399';
      ctx.fillRect(-half, -thick, 2 * half, 2 * thick);
      ctx.fillStyle = 'rgba(10, 10, 26, 0.7)';
      const spacing = 6;
      const shift = (((s.roll / (2 * Math.PI * WHEEL_RADIUS)) * 4 * spacing) % spacing + spacing) % spacing;
      for (let x = -half + shift; x < half; x += spacing) ctx.fillRect(x, -thick, 1.6, 2 * thick);
      ctx.restore();
      // rolling direction arrows
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.6)';
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(wx - snx * 30, wy - sny * 30);
      ctx.lineTo(wx + snx * 30, wy + sny * 30);
      ctx.stroke();
      ctx.setLineDash([]);

      // the tracer point
      const tx = view.sx(T[0]);
      const ty = view.sy(T[1]);
      ctx.beginPath();
      ctx.arc(tx, ty, 9, 0, 2 * Math.PI);
      ctx.strokeStyle = INK.white;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(tx, ty, 2.5, 0, 2 * Math.PI);
      ctx.fillStyle = INK.white;
      ctx.fill();
      drawLabel(ctx, view, 'tracer', T[0], T[1], { color: INK.white, dx: 12, dy: -8 });

      // the counter dial: one revolution of the needle per turn of the wheel
      const turns = s.roll / (2 * Math.PI * WHEEL_RADIUS);
      const R = 30;
      const dcx = width - R - 14;
      const dcy = height - R - 14;
      ctx.beginPath();
      ctx.arc(dcx, dcy, R, 0, 2 * Math.PI);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      ctx.fill();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.stroke();
      for (let k = 0; k < 10; k++) {
        const a = (2 * Math.PI * k) / 10 - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(dcx + (R - 6) * Math.cos(a), dcy + (R - 6) * Math.sin(a));
        ctx.lineTo(dcx + (R - 1) * Math.cos(a), dcy + (R - 1) * Math.sin(a));
        ctx.strokeStyle = 'rgba(203, 213, 225, 0.6)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      const na = 2 * Math.PI * turns - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(dcx, dcy);
      ctx.lineTo(dcx + (R - 8) * Math.cos(na), dcy + (R - 8) * Math.sin(na));
      ctx.strokeStyle = INK.highlight;
      ctx.lineWidth = 2;
      ctx.stroke();
      drawScreenText(ctx, `${fmt(turns, 2)} turns`, dcx, dcy - R - 6, { align: 'center', baseline: 'bottom', color: '#34d399', font: '11px ui-sans-serif, system-ui' });
      drawScreenText(ctx, 'drag the tracer, or press down anywhere to set it there', 8, 8, { color: INK.muted, font: '11px ui-sans-serif, system-ui' });
    },
    [mech, outline, fan, auto, version]
  );

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    const s = stateRef.current;
    if (!view || auto) return;
    const [px, py] = pointerPos(e);
    const dPole = Math.hypot(view.sx(pole[0]) - px, view.sy(pole[1]) - py);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (dPole < 16) {
      dragging.current = 'pole';
      return;
    }
    dragging.current = 'tracer';
    const near = s && Math.hypot(view.sx(s.T[0]) - px, view.sy(s.T[1]) - py) < 22;
    if (!near) setDown([view.wx(px), view.wy(py)]);
    bump();
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view || !dragging.current) return;
    const [px, py] = pointerPos(e);
    const p: Pt = [view.wx(px), view.wy(py)];
    if (dragging.current === 'pole') {
      const m = { ...mech, pole: p };
      setPole(p);
      setDown(stateRef.current?.T ?? p, m);
    } else moveTo(p);
    bump();
  };
  const onUp = () => {
    if (dragging.current === 'tracer' && shape === 'freehand' && trail.current.length > 20) drawn.current = [...trail.current];
    dragging.current = null;
  };

  const s = stateRef.current;
  const tr = trail.current;
  const wheelArea = s ? mech.b * s.roll : 0;
  const turned = s ? Math.abs(s.theta - s.theta0) > Math.PI : false;
  const corrected = s ? planimeterArea(mech, s) : 0;
  const traced = tr.length > 2 ? shoelaceArea(tr) : 0;
  const gap = s && tr.length > 1 ? Math.hypot(s.T[0] - tr[0][0], s.T[1] - tr[0][1]) : Infinity;
  const closed = tr.length > 30 && gap < 0.08;
  const truth = TRUE_AREA[shape];
  const zeroCircle = Math.PI * (mech.a * mech.a + mech.b * mech.b - 2 * mech.b * mech.c);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-crosshair touch-none"
        style={{ height: HEIGHT }}
        role="img"
        aria-label="A polar planimeter: a pole arm and a tracer arm hinged together, with a measuring wheel on the tracer arm. Drag the tracer round a shape and the wheel’s reading gives its area."
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Shape"
            value={shape}
            options={[
              { value: 'circle', label: 'Circle' },
              { value: 'square', label: 'Square' },
              { value: 'lake', label: 'Lake' },
              { value: 'freehand', label: 'Freehand' },
            ]}
            onValueChange={(v) => {
              setShape(v);
              setAuto(false);
              const p = shapePath(v);
              setDown(p ? p.r(0) : stateRef.current?.T ?? [5, 0.5]);
              bump();
            }}
          />
          <ToggleButton pressed={fan} onPressedChange={setFan} aria-label="Show Green’s area formula as a fan of triangles">
            ½∮(x dy − y dx)
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={s ? fmt(s.roll / (2 * Math.PI * WHEEL_RADIUS), 3) : '—'} label="wheel turns (the dial)" tone="emerald" />
          <DemoStat value={fmt(turned ? corrected : wheelArea, 3)} label={turned ? 'b × roll + zero circle' : 'b × roll: the planimeter’s area'} tone="amber" />
          <DemoStat value={fmt(traced, 3)} label="shoelace area of the traced loop" tone="purple" />
          {fan ? (
            <DemoStat value={s ? fmt(s.green, 3) : '—'} label="½∮(x dy − y dx) so far" tone="cyan" />
          ) : (
            <DemoStat value={truth !== null ? fmt(truth, 3) : '—'} label="true area of the outline" tone="cyan" />
          )}
        </div>
        <DemoCallout>
          {auto
            ? 'Auto-tracing: watch the elbow rock back and forth while the wheel alternately rolls and skids.'
            : tr.length < 3
              ? shape === 'freehand'
                ? 'Press down where you want to start, then draw any loop and come back to the start.'
                : 'Drag the tracer round the dashed outline, back to where it started, or press Auto-trace.'
              : closed
                ? turned
                  ? `The loop is closed, but the pole is inside it: the arms went all the way round, so the wheel misses the “zero circle” π(a² + b² − 2bc) = ${fmt(zeroCircle, 3)}. Adding it gives ${fmt(corrected, 3)}.`
                  : `The loop is closed. The wheel reading × b = ${fmt(wheelArea, 3)} and the shoelace area of your loop is ${fmt(traced, 3)}: the planimeter measures exactly the area you traced${truth !== null ? `, and the outline’s true area is ${fmt(truth, 3)}` : ''}.`
                : `Keep going: the reading only means area once the tracer returns to its start (${fmt(gap, 2)} away). Mid-trace the wheel has rolled ${fmt(s?.roll ?? 0, 3)}, which is not yet an area.`}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="Pole arm a"
            value={armA}
            displayValue={fmt(armA, 2)}
            min={2.4}
            max={4.2}
            step={0.05}
            onValueChange={(v) => {
              setArmA(v);
              const m = { ...mech, a: v };
              setDown(stateRef.current?.T ?? [5, 0.5], m);
            }}
          />
          <LabeledSlider
            label="Tracer arm b"
            value={armB}
            displayValue={fmt(armB, 2)}
            min={2.2}
            max={3.8}
            step={0.05}
            onValueChange={(v) => {
              setArmB(v);
              const m = { ...mech, b: v, c: 0.25 * v };
              setDown(stateRef.current?.T ?? [5, 0.5], m);
            }}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={startAuto} disabled={auto || (!outline && !drawn.current)}>
            Auto-trace {shape === 'freehand' ? 'your loop' : 'the outline'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setAuto(false);
              setDown(stateRef.current?.T ?? [5, 0.5]);
              bump();
            }}
          >
            Zero the wheel
          </ActionButton>
        </div>
        <DemoNote>
          The elbow is found by intersecting the circle of radius a about the pole with the circle of radius b about the
          tracer, keeping the branch nearest its last position. The wheel sits on the tracer arm a quarter of the way
          from the elbow; each small step it rolls by the component of its motion perpendicular to the arm (n · dW) and
          slides along the arm without turning. Drag the pole weight to move it, and put it inside a large shape to see
          the zero-circle correction. Areas are in square units of the grid.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
