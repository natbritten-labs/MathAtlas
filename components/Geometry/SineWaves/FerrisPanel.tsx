'use client';

import React, { useEffect, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Vec, vec } from '@/lib/geometry/core';
import { unwrapAngle } from '@/lib/geometry/trig';
import { ferrisHeight } from '@/lib/geometry/waves';
import { type Board, useBoard } from '../shared/board';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { plusText } from './format';

/**
 * A seat on a Ferris wheel, starting at the bottom: its height is
 * h(t) = axle − r cos(2πt/T), carried across to a graph against time. The
 * picture is in metres, the wheel and the graph on the same vertical scale.
 *
 * The state is the angle φ the wheel has turned through since the start
 * (radians, from the bottom, anticlockwise); time is t = φT/2π.
 */

const SPOKES = 8;
/** Minutes of wheel time per second of animation. */
const PLAY_RATE = 1;

/** Where things go on a w × h canvas, in metres. */
function layout(w: number, h: number, r: number, axle: number) {
  const s = Math.max(0.5, Math.min(h / (axle + r + 14), (0.45 * w) / (2 * r + 10)));
  const yMin = -5;
  const xMax = w / s;
  const cx = r + 5;
  return {
    view: { xMin: 0, xMax, yMin, yMax: yMin + h / s },
    cx,
    gx0: 2 * r + 10 + 44 / s,
    gx1: Math.max(2 * r + 12 + 44 / s, xMax - 12 / s),
  };
}

export function FerrisPanel() {
  const [radius, setRadius] = useState(20);
  const [axle, setAxle] = useState(24);
  const [period, setPeriod] = useState(8);
  const [phi, setPhi] = useState(Math.PI * 1.4);
  const [running, setRunning] = useState(false);
  const [size, setSize] = useState({ w: 720, h: 380 });
  const phiRef = useRef(phi);
  phiRef.current = phi;

  const t = (phi * period) / (2 * Math.PI);
  const g = layout(size.w, size.h, radius, axle);
  const seatAt = (angle: number): Vec => vec(g.cx + radius * Math.sin(angle), axle - radius * Math.cos(angle));

  const go = (next: number) => {
    const v = Math.max(0, next);
    phiRef.current = v;
    setPhi(v);
  };

  const { ref, points, setPoints, bind } = useBoard<'S'>({
    view: g.view,
    initial: { S: seatAt(phi) },
    constrain: (_id, p) => {
      const dx = p.x - g.cx;
      const dy = p.y - axle;
      if (Math.hypot(dx, dy) < 1e-6) return seatAt(phiRef.current);
      // Angle from the bottom of the wheel, anticlockwise.
      const next = Math.max(0, unwrapAngle(phiRef.current, Math.atan2(dx, -dy)));
      go(next);
      return seatAt(next);
    },
    deps: [size.w, size.h, radius, axle, period, phi],
    draw: (b, pts) => drawWheel(b, layout(b.width, b.height, radius, axle), pts.S, phiRef.current, radius, axle, period),
  });

  useEffect(() => {
    setPoints({ S: seatAt(phi) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phi, radius, axle, size.w, size.h]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setSize((old) => (old.w === r.width && old.h === r.height ? old : { w: r.width, h: r.height }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);

  useAnimationLoop((dt) => go(phiRef.current + ((2 * Math.PI) / period) * PLAY_RATE * dt), running);

  const setRadiusKeepingClear = (r: number) => {
    setRadius(r);
    setAxle((a) => Math.min(r + 40, Math.max(r + 1, a)));
  };

  const formula = ferrisHeight(t, axle, radius, period);
  // The same height read off the picture: the seat's position.
  const measured = points.S.y;
  const equation = `h(t) = ${fixed(axle, 0)} − ${fixed(radius, 0)} cos(2πt/${fixed(period, 0)})`;

  return (
    <>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          {...bind}
          className="h-[300px] w-full touch-none sm:h-[380px]"
          aria-label={`A Ferris wheel of radius ${fixed(radius, 0)} m with its axle ${fixed(axle, 0)} m up, turning once every ${fixed(period, 0)} minutes; one seat is at height ${fixed(formula, 1)} m after ${fixed(t, 1)} minutes. Beside it, a graph of the seat’s height against time. Drag the seat round the wheel, or focus the picture and use the arrow keys.`}
        />
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r)}
          onStep={() => go(Math.floor(phiRef.current / (Math.PI / 4) + 1e-9) * (Math.PI / 4) + Math.PI / 4)}
          onReset={() => {
            setRunning(false);
            go(0);
          }}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Radius r" value={radius} min={5} max={50} step={1} displayValue={`${fixed(radius, 0)} m`} onValueChange={setRadiusKeepingClear} />
          <LabeledSlider label="Axle height" value={axle} min={radius + 1} max={radius + 40} step={1} displayValue={`${fixed(axle, 0)} m`} onValueChange={setAxle} />
          <LabeledSlider label="Time for one turn T" value={period} min={2} max={30} step={1} displayValue={`${fixed(period, 0)} min`} onValueChange={setPeriod} />
        </div>
        <div className="overflow-x-auto rounded-md border bg-muted/30 px-3 py-2 text-center font-mono text-sm" style={{ color: INK.sine }}>
          {equation}
          <span className="text-muted-foreground"> (h in metres, t in minutes)</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat label="time t" value={`${fixed(t, 2)} min`} />
          <DemoStat label="height from the formula" value={`${fixed(formula, 2)} m`} tone="teal" />
          <DemoStat label="height read off the picture" value={`${fixed(measured, 2)} m`} />
          <DemoStat label="highest, axle + r" value={`${fixed(axle + radius, 0)} m`} tone="emerald" />
          <DemoStat label="lowest, axle − r" value={`${fixed(axle - radius, 0)} m`} tone="emerald" />
        </div>
        <DemoCallout>
          The seat starts at the bottom, {fixed(axle - radius, 0)} m up, so the curve starts at its lowest point: it is a cosine
          turned upside down, −r cos, lifted by the axle height. In the language of the four numbers, h(t) = {fixed(radius, 0)}{' '}
          sin(2π(t − {fixed(period / 4, 2)})/{fixed(period, 0)}){plusText(axle, 0)}: amplitude r, midline at the axle, period T,
          and a phase shift of a quarter turn.
        </DemoCallout>
        <Legend>
          <Key colour={INK.handle}>the seat: drag it round</Key>
          <Key colour={INK.sine}>its height against time</Key>
          <Key colour={INK.result}>axle height (the midline)</Key>
        </Legend>
        <DemoNote>
          Drag the blue seat round the wheel, or press Play (one second of animation is one minute of the ride). The wheel and
          the graph share one vertical scale in metres; the dashed line carries the seat’s height across. The seat cannot go
          back before the start of the ride. The height read off the picture is the seat’s position in the drawing.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function drawWheel(b: Board, g: ReturnType<typeof layout>, S: Vec, phi: number, r: number, axle: number, T: number) {
  const { xMax, yMax } = b.visible;
  const C = vec(g.cx, axle);
  const t = (phi * T) / (2 * Math.PI);

  // Ground and the A-frame holding the axle.
  b.segment(vec(0, 0), vec(xMax, 0), { colour: INK.axis, width: 1.5 });
  b.segment(vec(g.cx - r * 0.45, 0), C, { colour: INK.construct, width: 2 });
  b.segment(vec(g.cx + r * 0.45, 0), C, { colour: INK.construct, width: 2 });

  // The rim, spokes and the other cars.
  b.circle(C, r, { colour: INK.measured, width: 2 });
  for (let i = 0; i < SPOKES; i++) {
    const a = phi + (i * 2 * Math.PI) / SPOKES;
    const P = vec(g.cx + r * Math.sin(a), axle - r * Math.cos(a));
    b.segment(C, P, { colour: 'rgba(148, 163, 184, 0.45)', width: 1 });
    if (i !== 0) b.point(P, INK.muted, 4);
  }
  b.point(C, INK.text, 3);

  // Axle height, the midline of the graph.
  b.segment(vec(g.cx, axle), vec(g.gx1, axle), { colour: INK.result, width: 1, dash: [7, 5] });

  // Graph frame: height up (metres), time across (minutes).
  const W = 2.5 * T;
  const lo = Math.max(0, t - 0.8 * W);
  const gx = (time: number) => g.gx0 + ((time - lo) / W) * (g.gx1 - g.gx0);
  b.segment(vec(g.gx0, 0), vec(g.gx0, Math.min(yMax, axle + r + 4)), { colour: INK.axis, width: 1 });
  const hStep = axle + r > 60 ? 20 : 10;
  for (let y = hStep; y <= axle + r + 2; y += hStep) {
    b.segment(vec(g.gx0, y), vec(g.gx1, y), { colour: INK.grid, width: 1 });
    b.text(vec(g.gx0, y), `${y} m`, { colour: INK.dim, align: 'right', dx: -4, dy: 4 });
  }
  const pxPerMinute = ((g.gx1 - g.gx0) / W) * b.scale;
  const tStep = [1, 2, 5, 10, 20].find((st) => st * pxPerMinute >= 36) ?? 30;
  for (let k = Math.ceil(lo / tStep) * tStep; k <= lo + W + 1e-9; k += tStep) {
    // Ticks whose place is off the canvas (on a narrow screen) are left out rather than drawn cut off.
    const [sx] = b.toScreen(vec(gx(k), 0));
    if (sx < 0 || sx > b.width) continue;
    b.text(vec(gx(k), 0), `${k} min`, { colour: INK.dim, align: 'center', dy: 14 });
  }

  // Height against time: faint ahead, bright where the seat has been.
  const curve = (a: number, z: number): Vec[] => {
    const n = Math.max(2, Math.ceil(((z - a) / W) * 400));
    return Array.from({ length: n + 1 }, (_, i) => {
      const time = a + ((z - a) * i) / n;
      return vec(gx(time), ferrisHeight(time, axle, r, T));
    });
  };
  b.path(curve(lo, lo + W), { colour: 'rgba(251, 113, 133, 0.28)', width: 1.25 });
  if (t > lo) b.path(curve(lo, t), { colour: INK.sine, width: 2.75 });

  // Carry the seat's height across.
  const G = vec(gx(t), ferrisHeight(t, axle, r, T));
  b.segment(S, G, { colour: INK.sine, width: 1.25, dash: [5, 4] });
  b.point(G, INK.sine, 4.5);
  b.segment(vec(S.x, 0), S, { colour: 'rgba(251, 113, 133, 0.5)', width: 1, dash: [2, 3] });
  b.handle(S);
}
