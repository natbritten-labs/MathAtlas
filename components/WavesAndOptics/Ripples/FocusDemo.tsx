'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import { Membrane } from '@/lib/waves/membrane';
import { CanvasBox, INK, Key, Legend, PlayButtons, clamp, cssPoint, disc, fmt, label, line, makePlot, paintField, polyline, useCanvas, useRedraw, useSimLoop } from '../shared/kit';

/**
 * Walls that focus. Inside an ellipse every path from one focus to the other by way of the wall has
 * the same length, 2a, so a pebble's ring gathers again at the other focus after a time 2a/c. A
 * parabola does the same for a straight wave. The height at the focus is recorded as it happens.
 */

const NX = 160;
const NY = 110;
const A = 72; // semi-major axis in cells
const CX = NX / 2;
const CY = NY / 2;
const P_FOCUS = 30; // focal length of the parabolic dish
const P_VERTEX = 138; // x of the dish's deepest point
const STEPS = 2;

type Shape = 'ellipse' | 'parabola';

const focusOffset = (e: number) => e * A;

function buildEllipse(e: number): Membrane {
  const m = new Membrane({ nx: NX, ny: NY, edge: 'fixed', courant: 0.6 });
  const b = A * Math.sqrt(1 - e * e);
  const s = Math.min(1, (NY / 2 - 2) / b);
  for (let j = 0; j < NY; j++)
    for (let i = 0; i < NX; i++) if (((i - CX) / (A * s)) ** 2 + ((j - CY) / (b * s)) ** 2 >= 1) m.setWall(i, j);
  return m;
}

function buildParabola(): Membrane {
  const m = new Membrane({ nx: NX, ny: NY, edge: 'absorbing', courant: 0.6, sponge: 10 });
  for (let j = 0; j < NY; j++)
    for (let i = 0; i < NX; i++) if (i >= P_VERTEX - (j - CY) ** 2 / (4 * P_FOCUS)) m.setWall(i, j);
  // A straight pulse moving right: u = g(x) now and g(x + cΔt) one step ago.
  const g = (x: number) => 0.6 * Math.exp(-(((x - 34) / 4) ** 2));
  for (let j = 0; j < NY; j++)
    for (let i = 0; i < NX; i++) {
      const k = m.index(i, j);
      if (m.wall[k]) continue;
      const taper = Math.min(1, Math.min(j, NY - 1 - j) / 14);
      m.u[k] = taper * g(i);
      m.prev[k] = taper * g(i + m.dt);
    }
  return m;
}

export function FocusDemo() {
  const [shape, setShape] = useState<Shape>('ellipse');
  const [ecc, setEcc] = useState(0.7);
  const [drop, setDrop] = useState<[number, number] | null>(null);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const box = useRef<HTMLDivElement>(null);
  const sim = useRef<{ m: Membrane; trace: [number, number][] } | null>(null);

  // The wall is scaled to fit the tank, so the true axis is A·s.
  const b = A * Math.sqrt(1 - ecc * ecc);
  const s = Math.min(1, (NY / 2 - 2) / b);
  const c = focusOffset(ecc) * s;
  const f1: [number, number] = [CX - c, CY];
  const target: [number, number] = shape === 'ellipse' ? [CX + c, CY] : [P_VERTEX - P_FOCUS, CY];
  const arrival = shape === 'ellipse' ? 2 * A * s : P_VERTEX - 34 + P_FOCUS;
  const END = arrival * 1.6;
  // Straight up from the focus the wall is A·s·(1 − e²) away; keep the pebble clear of it.
  const maxOffset = Math.min(30, Math.floor(A * s * (1 - ecc * ecc)) - 5);

  const build = (sh: Shape, e: number, at: [number, number] | null) => {
    let m: Membrane;
    if (sh === 'ellipse') {
      m = buildEllipse(e);
      const bb = A * Math.sqrt(1 - e * e);
      const cc = focusOffset(e) * Math.min(1, (NY / 2 - 2) / bb);
      const p = at ?? [CX - cc, CY];
      m.splash(p[0], p[1], 3.5, 1);
    } else m = buildParabola();
    sim.current = { m, trace: [] };
  };
  if (!sim.current) build(shape, ecc, drop);

  const height = () => {
    const { m } = sim.current!;
    return m.u[m.index(Math.round(target[0]), Math.round(target[1]))];
  };

  useSimLoop(
    () => {
      const st = sim.current!;
      for (let i = 0; i < STEPS && st.m.t < END; i++) {
        st.m.step();
        st.trace.push([st.m.t, height()]);
      }
      redraw();
    },
    running,
    box,
  );

  const st = sim.current!;
  const peak = st.trace.reduce<[number, number]>((best, p) => (p[0] > arrival * 0.5 && Math.abs(p[1]) > Math.abs(best[1]) ? p : best), [0, 0]);
  const atFocus = drop === null;

  const tankHeight = (width: number) => (width * NY) / NX;
  const ref = useCanvas(
    (ctx, width, h) => {
      const th = tankHeight(width);
      paintField(ctx, st.m.u, NX, NY, { x: 0, y: 0, w: width, h: th }, shape === 'ellipse' ? 0.22 : 0.8, st.m.wall);
      const P = (p: [number, number]): [number, number] => [((p[0] + 0.5) / NX) * width, ((p[1] + 0.5) / NY) * th];
      const [tx, ty] = P(target);
      ctx.strokeStyle = INK.measured;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tx, ty, 8, 0, 2 * Math.PI);
      ctx.stroke();
      label(ctx, 'focus', tx, ty - 18, INK.measured, 'center');
      if (shape === 'ellipse') {
        const [sx, sy] = P(drop ?? f1);
        disc(ctx, sx, sy, 4, INK.drive);
        label(ctx, 'pebble', sx, sy + 16, INK.drive, 'center');
      }
      const plot = makePlot(width, h - th, [0, END], [-1.1, 1.1], { left: 12, right: 12, top: 22, bottom: 22 });
      const py = (v: number) => th + plot.y(v);
      const big = Math.max(0.15, ...st.trace.map((p) => Math.abs(p[1])));
      line(ctx, 12, py(0), width - 12, py(0), INK.grid, 1);
      line(ctx, plot.x(arrival), th + 20, plot.x(arrival), h - 20, INK.exact, 1.5, [5, 4]);
      polyline(ctx, st.trace.map(([t, v]) => [plot.x(t), py(v / big)]), INK.measured, 2);
      label(ctx, 'height of the water at the focus', 12, th + 12, INK.measured);
      label(ctx, 'predicted arrival', plot.x(arrival), h - 10, INK.exact, 'center');
    },
    [tick, shape, ecc, drop],
  );

  const restart = (sh = shape, e = ecc, at = drop) => {
    build(sh, e, at);
    redraw();
  };
  const drag = useSinglePointerDrag<boolean>({
    onStart: (e) => {
      if (shape !== 'ellipse') return null;
      const [px, py] = cssPoint(e);
      const w = e.currentTarget.clientWidth;
      const th = tankHeight(w);
      if (py > th) return null;
      const p: [number, number] = [clamp((px / w) * NX, 2, NX - 3), clamp((py / th) * NY, 2, NY - 3)];
      if (sim.current!.m.wall[sim.current!.m.index(Math.round(p[0]), Math.round(p[1]))]) return null;
      const at = Math.hypot(p[0] - f1[0], p[1] - f1[1]) < 5 ? null : p;
      setDrop(at);
      restart(shape, ecc, at);
      return true;
    },
    onMove: () => {},
  });

  const done = st.m.t > arrival * 1.15;
  return (
    <DemoFrame>
      <div ref={box}>
        <CanvasBox>
          <canvas ref={ref} {...drag} className="aspect-[4/4] w-full cursor-crosshair touch-pinch-zoom sm:aspect-[160/145]" role="img" aria-label={`Ripples reflecting inside a wall shaped like ${shape === 'ellipse' ? 'an ellipse' : 'a parabola'}, and the height of the water at its focus`} />
        </CanvasBox>
      </div>
      <DemoControls>
        <OptionGroup
          options={[
            { value: 'ellipse', label: 'Ellipse and a pebble' },
            { value: 'parabola', label: 'Parabola and a straight wave' },
          ]}
          value={shape}
          onValueChange={(v) => {
            setShape(v);
            setDrop(null);
            restart(v, ecc, null);
          }}
          aria-label="Shape of the wall"
        />
        <PlayButtons running={running} onToggle={() => setRunning((r) => !r)} onReset={() => restart()} resetLabel="Run again" />
        {shape === 'ellipse' && (
          <>
            <LabeledSlider
              label="Eccentricity (0 is a circle)"
              value={ecc}
              displayValue={fmt(ecc, 2)}
              min={0}
              max={0.8}
              step={0.01}
              onValueChange={(v) => {
                setEcc(v);
                setDrop(null);
                restart(shape, v, null);
              }}
            />
            <LabeledSlider
              label="Pebble’s distance from its focus"
              value={drop ? Math.round(Math.hypot(drop[0] - f1[0], drop[1] - f1[1])) : 0}
              displayValue={drop ? `${fmt(Math.hypot(drop[0] - f1[0], drop[1] - f1[1]), 0)} cells` : 'on it'}
              min={0}
              max={maxOffset}
              step={1}
              onValueChange={(v) => {
                const at: [number, number] | null = v === 0 ? null : [f1[0], f1[1] - v];
                setDrop(at);
                restart(shape, ecc, at);
              }}
            />
          </>
        )}
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={done && peak[0] > 0 ? fmt(peak[0], 0) : '…'} label="time of the biggest swing at the focus" tone="amber" />
          <DemoStat value={fmt(arrival, 0)} label={shape === 'ellipse' ? 'predicted: 2a/c' : 'predicted: path length ÷ c'} tone="teal" />
        </div>
        <DemoCallout>
          {shape === 'parabola' ? (
            <>
              Every part of a straight wave reaches the focus of a parabola by a path of the same length, so the whole front arrives there at once. Satellite dishes and radio telescopes use the same shape; run it backwards and
              it is a car headlamp.
            </>
          ) : atFocus ? (
            <>
              The ring leaves one focus, breaks up against the wall, and gathers again at the other focus after travelling 2a = {fmt(arrival, 0)} cells whichever way it went. Tap the water to drop the pebble somewhere else and the
              ring no longer meets itself.
            </>
          ) : (
            <>Away from the focus, the paths by way of the wall have different lengths, so the reflections arrive at different times and the sharp peak is spread out.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.measured}>recorded height at the focus</Key>
          <Key colour={INK.exact} dashed>
            predicted arrival
          </Key>
        </Legend>
        <DemoNote>
          The same wave-equation solver as the ripple tank, on {NX} × {NY} cells with c = 1 cell per time unit. The walls hold the surface still, so a reflection is upside down. The biggest swing can fall a few time units from
          the prediction, because the pebble’s splash is several cells wide and ripples in two dimensions leave a trailing wake.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
