'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { FunctionInput } from '../../shared/FunctionInput';
import { INK, type PlotView, clear, drawAxes, drawScreenText, makeView, pointerPos, useAnimationFrame, useCanvas } from '../../shared/plot';
import { type CompiledField, compileField } from '@/lib/calculus/vectorFields';
import { circlePath, lineIntegral } from '@/lib/calculus/lineIntegrals';
import { FlowParticles, cachedLayer, drawFieldArrows, drawScalarImage, scalarImage, typicalSpeed } from '../fieldKit';
import { fmt } from '../sceneKit';
import { MathText } from '@/components/shared/MathText';

/**
 * Curl and divergence as two separate instruments. A paddle wheel, dragged
 * anywhere in a flowing field, turns at the average angular velocity of the
 * fluid round its rim, Γ/(2πr²) — which tends to half the curl as the wheel
 * shrinks. A circle of dye released at the wheel is carried by the flow; its
 * area changes at the rate set by the divergence. The four presets pull the
 * two ideas apart: rotation (curl, no divergence), a source (divergence, no
 * curl), shear flow (straight streamlines, yet the wheel turns) and the point
 * vortex (circular streamlines, yet the wheel does not turn).
 */

const HEIGHT = 440;
const PARTICLES = 1600;
const WHEEL_R = 0.34;
const DYE_RING = 160;
const DYE_MAX = 900;
const DYE_LIFE = 9;

interface Preset {
  id: string;
  label: string;
  P: string;
  Q: string;
  blurb: string;
}

const PRESETS: Preset[] = [
  {
    id: 'rotation',
    label: 'Rotation',
    P: '-y',
    Q: 'x',
    blurb: 'Rigid rotation: curl 2 everywhere, so the wheel turns counterclockwise wherever you put it, and the dye turns with it but keeps its area.',
  },
  {
    id: 'source',
    label: 'Source',
    P: 'x',
    Q: 'y',
    blurb: 'A source: divergence 2 everywhere, so the dye swells exponentially as it streams outwards, while the wheel stays still. No curl at all.',
  },
  {
    id: 'shear',
    label: 'Shear flow',
    P: 'y',
    Q: '0',
    blurb: 'Shear flow: every streamline is a straight line, yet the water above the wheel moves faster than the water below, so it turns clockwise. Curl −1.',
  },
  {
    id: 'vortex',
    label: 'Vortex 1/r',
    P: '-y/(x^2 + y^2)',
    Q: 'x/(x^2 + y^2)',
    blurb: 'The point vortex: the streamlines are circles, yet away from the centre the wheel does not turn. The inner water is faster but the outer rim is longer, and the two effects cancel exactly.',
  },
];

type Background = 'none' | 'curl' | 'divergence';

interface Dye {
  x: number[];
  y: number[];
  /** two material diameters, carried along so rotation shows */
  cx: Float64Array;
  cy: Float64Array;
  /** the centre, and the log of the area change predicted by ∫ div dt along it */
  px: number;
  py: number;
  logPredicted: number;
  area0: number;
  age: number;
}

const CROSS = 21;

/** A fresh circle of dye at (x, y), with two crossing diameters. */
function makeDye(x: number, y: number): Dye {
  const xs: number[] = [];
  const ys: number[] = [];
  const r = WHEEL_R * 0.9;
  for (let i = 0; i < DYE_RING; i++) {
    const a = (2 * Math.PI * i) / DYE_RING;
    xs.push(x + r * Math.cos(a));
    ys.push(y + r * Math.sin(a));
  }
  const cx = new Float64Array(2 * CROSS);
  const cy = new Float64Array(2 * CROSS);
  for (let k = 0; k < CROSS; k++) {
    const s = -r + (2 * r * k) / (CROSS - 1);
    cx[k] = x + s;
    cy[k] = y;
    cx[CROSS + k] = x;
    cy[CROSS + k] = y + s;
  }
  return { x: xs, y: ys, cx, cy, px: x, py: y, logPredicted: 0, area0: Math.PI * r * r, age: 0 };
}

/** The wheel’s angular velocity: the mean angular velocity of the fluid round its rim, Γ / (2πr²). */
function spinAt(field: CompiledField, x: number, y: number): number {
  const gamma = lineIntegral(field, circlePath([x, y], WHEEL_R), 24, 6);
  return Number.isFinite(gamma) ? gamma / (2 * Math.PI * WHEEL_R * WHEEL_R) : 0;
}

/** The shoelace area of a ring given as coordinate arrays. */
function ringArea(xs: readonly number[], ys: readonly number[]): number {
  let s = 0;
  for (let i = 0, n = xs.length; i < n; i++) {
    const j = (i + 1) % n;
    s += xs[i] * ys[j] - xs[j] * ys[i];
  }
  return s / 2;
}

export function PaddleWheel() {
  const [presetId, setPresetId] = useState('shear');
  const [P, setP] = useState('y');
  const [Q, setQ] = useState('0');
  const [background, setBackground] = useState<Background>('curl');
  const [float, setFloat] = useState(false);
  const [pace, setPace] = useState(1);
  const [running, setRunning] = useState(true);
  const [wheel, setWheel] = useState<[number, number]>([0.6, 1.1]);
  const [readout, setReadout] = useState({ turns: 0, ratio: 1, predicted: 1 });

  const field = useMemo<CompiledField | null>(() => {
    try {
      return compileField(P, Q);
    } catch {
      return null;
    }
  }, [P, Q]);
  const preset = PRESETS.find((p) => p.id === presetId);

  const particles = useRef<FlowParticles | null>(null);
  if (!particles.current) particles.current = new FlowParticles(PARTICLES);
  const viewRef = useRef<PlotView | null>(null);
  const layer = useRef(cachedLayer());
  const typicalRef = useRef({ key: '', value: 1 });
  const wheelRef = useRef({ x: wheel[0], y: wheel[1], angle: 0, turns: 0, omega: 0 });
  const dyeRef = useRef<Dye | null>(null);
  const dragging = useRef(false);
  const frameCount = useRef(0);

  const typical = (view: PlotView) => {
    const key = `${P}|${Q}|${view.width}|${view.height}`;
    if (typicalRef.current.key !== key && field) typicalRef.current = { key, value: typicalSpeed(field, view) };
    return typicalRef.current.value;
  };

  const releaseDye = (x: number, y: number) => {
    dyeRef.current = makeDye(x, y);
  };

  // a new field starts the picture afresh
  useEffect(() => {
    particles.current?.reset();
    wheelRef.current.turns = 0;
    if (field) wheelRef.current.omega = spinAt(field, wheelRef.current.x, wheelRef.current.y);
    dyeRef.current = makeDye(wheelRef.current.x, wheelRef.current.y);
  }, [field]);

  const { canvasRef, redraw } = useCanvas(
    (ctx, width, height) => {
      const view = makeView({ xMin: -3, xMax: 3, yMin: -3, yMax: 3 }, width, height, { equal: true });
      viewRef.current = view;
      const bg = layer.current.get(`${P}|${Q}|${background}`, width, height, (c) => {
        clear(c, view);
        if (field && background !== 'none') {
          const img = scalarImage(background === 'curl' ? field.curl : field.divergence, view, { cell: 4, alpha: 0.7 });
          if (img) drawScalarImage(c, view, img.image);
        }
        drawAxes(c, view, { xLabel: 'x', yLabel: 'y', grid: background === 'none' });
        if (field) drawFieldArrows(c, view, field, { spacing: 40, alpha: 0.5, scale: typical(view) });
      });
      if (bg) ctx.drawImage(bg, 0, 0, width, height);
      else clear(ctx, view);
      particles.current?.draw(ctx, view);

      // the dye blob and its two material diameters
      const dye = dyeRef.current;
      if (dye) {
        ctx.beginPath();
        for (let i = 0; i < dye.x.length; i++) {
          const px = view.sx(dye.x[i]);
          const py = view.sy(dye.y[i]);
          if (i) ctx.lineTo(px, py);
          else ctx.moveTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = 'rgba(244, 114, 182, 0.22)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.95)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.8)';
        ctx.lineWidth = 1.2;
        for (const off of [0, CROSS]) {
          ctx.beginPath();
          for (let k = 0; k < CROSS; k++) {
            const px = view.sx(dye.cx[off + k]);
            const py = view.sy(dye.cy[off + k]);
            if (k) ctx.lineTo(px, py);
            else ctx.moveTo(px, py);
          }
          ctx.stroke();
        }
      }

      // the paddle wheel: four paddles, coloured by the direction it turns
      const w = wheelRef.current;
      const cxp = view.sx(w.x);
      const cyp = view.sy(w.y);
      const R = WHEEL_R * view.scaleX;
      const spin = Math.abs(w.omega) < 1e-3 ? INK.white : w.omega > 0 ? INK.f : INK.bad;
      ctx.beginPath();
      ctx.arc(cxp, cyp, R, 0, 2 * Math.PI);
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
      ctx.setLineDash([3, 4]);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
      for (let k = 0; k < 4; k++) {
        // world angle → screen angle flips sign (y down)
        const a = -(w.angle + (k * Math.PI) / 2);
        const ex = cxp + R * Math.cos(a);
        const ey = cyp + R * Math.sin(a);
        ctx.strokeStyle = spin;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(cxp, cyp);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        // the paddle blade, perpendicular to the spoke near its tip
        const bx = -Math.sin(a) * R * 0.28;
        const by = Math.cos(a) * R * 0.28;
        const mx = cxp + R * 0.82 * Math.cos(a);
        const my = cyp + R * 0.82 * Math.sin(a);
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(mx - bx, my - by);
        ctx.lineTo(mx + bx, my + by);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cxp, cyp, 4, 0, 2 * Math.PI);
      ctx.fillStyle = INK.white;
      ctx.fill();
      // a spin-direction arc outside the wheel
      if (Math.abs(w.omega) > 1e-3) {
        const ccw = w.omega > 0;
        const r2 = R + 9;
        const a0 = -w.angle;
        const a1 = a0 + (ccw ? -1.6 : 1.6);
        ctx.strokeStyle = spin;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cxp, cyp, r2, a0, a1, ccw);
        ctx.stroke();
        const hx = cxp + r2 * Math.cos(a1);
        const hy = cyp + r2 * Math.sin(a1);
        const tx = ccw ? Math.sin(a1) : -Math.sin(a1);
        const ty = ccw ? -Math.cos(a1) : Math.cos(a1);
        ctx.fillStyle = spin;
        ctx.beginPath();
        ctx.moveTo(hx + tx * 7, hy + ty * 7);
        ctx.lineTo(hx - ty * 4, hy + tx * 4);
        ctx.lineTo(hx + ty * 4, hy - tx * 4);
        ctx.closePath();
        ctx.fill();
      }

      if (background !== 'none') {
        drawScreenText(
          ctx,
          background === 'curl' ? 'curl: sky > 0 (counterclockwise), rose < 0 (clockwise)' : 'divergence: sky > 0 (spreading), rose < 0 (squeezing)',
          8,
          height - 20,
          { color: INK.text, font: '11px ui-sans-serif, system-ui' }
        );
      }
      drawScreenText(ctx, 'drag the wheel; let go to release dye', width - 8, 8, { color: INK.muted, align: 'right', font: '11px ui-sans-serif, system-ui' });
    },
    [field, background]
  );

  useAnimationFrame((dt) => {
    const view = viewRef.current;
    if (!view || !field) return;
    const tv = typical(view);
    const speed = (0.12 * pace * (view.xMax - view.xMin)) / tv;
    const h = dt * speed;
    particles.current?.step(field, view, dt, speed, { scale: tv * 1.2 });

    const w = wheelRef.current;
    // float: the wheel’s hub is carried by the flow (midpoint step)
    if (float && !dragging.current) {
      const p1 = field.P(w.x, w.y);
      const q1 = field.Q(w.x, w.y);
      const nx = w.x + h * field.P(w.x + (h / 2) * p1, w.y + (h / 2) * q1);
      const ny = w.y + h * field.Q(w.x + (h / 2) * p1, w.y + (h / 2) * q1);
      const out = nx < view.xMin + WHEEL_R || nx > view.xMax - WHEEL_R || ny < view.yMin + WHEEL_R || ny > view.yMax - WHEEL_R;
      if (!Number.isFinite(nx) || !Number.isFinite(ny) || out || Math.hypot(nx - w.x, ny - w.y) > 0.3) {
        w.x = wheel[0];
        w.y = wheel[1];
      } else {
        w.x = nx;
        w.y = ny;
      }
    }
    const omega = spinAt(field, w.x, w.y);
    w.omega = omega;
    const dAngle = Math.max(-0.5, Math.min(0.5, omega * speed * dt));
    w.angle += dAngle;
    w.turns += dAngle / (2 * Math.PI);

    // the dye: every point carried by the flow, the ring refined where it stretches
    const dye = dyeRef.current;
    if (dye) {
      const cap = 0.04 * (view.xMax - view.xMin);
      const move = (x: number, y: number): [number, number] => {
        const p1 = field.P(x, y);
        const q1 = field.Q(x, y);
        let dx = h * field.P(x + (h / 2) * p1, y + (h / 2) * q1);
        let dy = h * field.Q(x + (h / 2) * p1, y + (h / 2) * q1);
        const d = Math.hypot(dx, dy);
        if (!Number.isFinite(d)) return [x, y];
        if (d > cap) {
          dx *= cap / d;
          dy *= cap / d;
        }
        return [x + dx, y + dy];
      };
      for (let i = 0; i < dye.x.length; i++) [dye.x[i], dye.y[i]] = move(dye.x[i], dye.y[i]);
      for (let k = 0; k < 2 * CROSS; k++) [dye.cx[k], dye.cy[k]] = move(dye.cx[k], dye.cy[k]);
      const divHere = field.divergence(dye.px, dye.py);
      if (Number.isFinite(divHere)) dye.logPredicted += divHere * h;
      [dye.px, dye.py] = move(dye.px, dye.py);
      // insert midpoints where neighbours have drifted apart
      const gap = 0.06 * (view.xMax - view.xMin) * 0.25;
      if (dye.x.length < DYE_MAX) {
        const xs: number[] = [];
        const ys: number[] = [];
        for (let i = 0; i < dye.x.length; i++) {
          const j = (i + 1) % dye.x.length;
          xs.push(dye.x[i]);
          ys.push(dye.y[i]);
          if (xs.length < DYE_MAX && Math.hypot(dye.x[j] - dye.x[i], dye.y[j] - dye.y[i]) > gap) {
            xs.push((dye.x[i] + dye.x[j]) / 2);
            ys.push((dye.y[i] + dye.y[j]) / 2);
          }
        }
        dye.x = xs;
        dye.y = ys;
      }
      dye.age += dt;
      const ratio = ringArea(dye.x, dye.y) / dye.area0;
      const outside = dye.x.some((x, i) => x < view.xMin - 1 || x > view.xMax + 1 || dye.y[i] < view.yMin - 1 || dye.y[i] > view.yMax + 1);
      if (dye.age > DYE_LIFE || outside || ratio > 40 || ratio < 1 / 40) {
        if (!dragging.current) releaseDye(w.x, w.y);
      }
      if (++frameCount.current % 6 === 0) setReadout({ turns: w.turns, ratio, predicted: Math.exp(dye.logPredicted) });
    } else if (++frameCount.current % 6 === 0) setReadout((r) => ({ ...r, turns: w.turns }));
    redraw();
  }, running);

  const choose = (id: string) => {
    const p = PRESETS.find((q) => q.id === id)!;
    setPresetId(id);
    setP(p.P);
    setQ(p.Q);
  };

  const moveWheel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const [px, py] = pointerPos(e);
    const x = Math.max(view.xMin + WHEEL_R, Math.min(view.xMax - WHEEL_R, view.wx(px)));
    const y = Math.max(view.yMin + WHEEL_R, Math.min(view.yMax - WHEEL_R, view.wy(py)));
    wheelRef.current.x = x;
    wheelRef.current.y = y;
    if (field) wheelRef.current.omega = spinAt(field, x, y);
    setWheel([x, y]);
    if (!running) redraw();
  };

  const w = wheelRef.current;
  const curlHere = field ? field.curl(w.x, w.y) : NaN;
  const divHere = field ? field.divergence(w.x, w.y) : NaN;
  const nearVortexCore = presetId === 'vortex' && Math.hypot(w.x, w.y) < WHEEL_R;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-grab touch-none active:cursor-grabbing"
        style={{ height: HEIGHT }}
        role="img"
        aria-label="A flowing vector field with a paddle wheel that turns with the local curl and a circle of dye that is stretched and swells or shrinks with the divergence. Drag to move the wheel."
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          moveWheel(e);
        }}
        onPointerMove={(e) => {
          if (dragging.current) moveWheel(e);
        }}
        onPointerUp={() => {
          if (!dragging.current) return;
          dragging.current = false;
          releaseDye(wheelRef.current.x, wheelRef.current.y);
          if (!running) setRunning(true);
        }}
        onPointerCancel={() => (dragging.current = false)}
      />
      <DemoControls>
        <OptionGroup
          aria-label="Field"
          value={presetId}
          options={[...PRESETS.map((p) => ({ value: p.id, label: p.label })), { value: 'custom', label: 'Your own' }]}
          onValueChange={(id) => (id === 'custom' ? setPresetId('custom') : choose(id))}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <FunctionInput
            label="P(x, y) ="
            value={P}
            vars={['x', 'y']}
            onChange={(src) => {
              setP(src);
              setPresetId('custom');
            }}
          />
          <FunctionInput
            label="Q(x, y) ="
            value={Q}
            vars={['x', 'y']}
            onChange={(src) => {
              setQ(src);
              setPresetId('custom');
            }}
          />
        </div>
        {field && (
          <div className="space-y-1 rounded-lg border bg-muted/30 p-3 font-mono text-xs break-words">
            <div>
              curl F = ∂Q/∂x − ∂P/∂y = <span className="text-pink-400"><MathText>{field.curlText}</MathText></span>
            </div>
            <div>
              div F = ∂P/∂x + ∂Q/∂y = <span className="text-sky-400"><MathText>{field.divergenceText}</MathText></span>
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(curlHere, 3)} label="curl F at the hub" tone="rose" />
          <DemoStat value={fmt(w.omega, 3)} label="wheel spin Γ/(2πr²) ≈ curl/2" tone="purple" />
          <DemoStat value={fmt(divHere, 3)} label="div F at the hub" tone="cyan" />
          <DemoStat value={`${fmt(readout.ratio, 2)}×`} label={`dye area now (∫ div predicts ${fmt(readout.predicted, 2)}×)`} tone="amber" />
        </div>
        <DemoCallout>
          {presetId !== 'custom' && preset ? preset.blurb : 'Your own field. The wheel measures swirl, the dye measures spreading; the two need not go together.'}{' '}
          {nearVortexCore
            ? 'Now the wheel straddles the centre of the vortex: its rim encloses the singularity, the circulation round it is 2π, and it spins fast.'
            : `The wheel has turned ${fmt(readout.turns, 2)} times${Math.abs(curlHere) < 1e-6 ? ', and with zero curl here it just holds its orientation' : ''}.`}
        </DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Flow speed" value={pace} displayValue={`${fmt(pace, 1)}×`} min={0.25} max={3} step={0.05} onValueChange={setPace} />
          <div className="flex flex-wrap items-center gap-2">
            <OptionGroup
              aria-label="Background"
              value={background}
              options={[
                { value: 'none', label: 'Plain' },
                { value: 'curl', label: 'Curl' },
                { value: 'divergence', label: 'Divergence' },
              ]}
              onValueChange={setBackground}
            />
            <ToggleButton pressed={float} onPressedChange={setFloat} aria-label="Let the wheel float with the flow">
              Float with the flow
            </ToggleButton>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => releaseDye(wheelRef.current.x, wheelRef.current.y)}>
            Release dye at the wheel
          </ActionButton>
          <ActionButton onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Play'}</ActionButton>
          <ActionButton
            onClick={() => {
              wheelRef.current.turns = 0;
              setReadout((r) => ({ ...r, turns: 0 }));
            }}
          >
            Reset turn count
          </ActionButton>
        </div>
        <DemoNote>
          The wheel turns at Γ/(2πr²), where Γ = ∮ F · dr round its rim (radius {WHEEL_R}), the average angular
          velocity of the fluid touching it; as r → 0 this tends to curl F/2. It is a massless ideal wheel that
          does not disturb the flow. The dye ring is carried point by point (midpoint steps, capped near
          singularities) and refined where it stretches; its area is the shoelace formula, compared with exp(∫ div F dt)
          along the path of its centre, which is exact only for a small blob or a constant divergence. Animation time
          is scaled so the flow is visible.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
