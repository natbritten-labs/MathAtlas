'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { useSinglePointerDrag } from '@/hooks/useSinglePointerDrag';
import type { Vec } from '@/lib/electromagnetism/charges';
import { runningCirculation, winding, wiresField, type Wire } from '@/lib/electromagnetism/circulation';
import { MU0 } from '@/lib/electromagnetism/constants';
import { DemoCallout, Grips, INK, Key, Legend, PlayButtons, above, arrow, clamp, cssPoint, disc, drawAxes, drawCurve, fmt, label, line, panel, tick, ticks, useCanvas, useOverlay, useRedraw, useRunning, useSimLoop } from '../shared/kit';

/** Draw any loop round some wires: the field added up along it depends only on what it encloses. */

/** The picture is 24 cm high. */
const TALL = 0.24;
type Shape = 'pear' | 'nothing' | 'eight' | 'own';
const ring = (n: number, f: (t: number) => Vec): Vec[] => Array.from({ length: n }, (_, i) => f((2 * Math.PI * i) / n));
const SHAPES: Record<Exclude<Shape, 'own'>, Vec[]> = {
  pear: ring(160, (t) => [0.075 * Math.cos(t) - 0.012 + 0.012 * Math.sin(2 * t), 0.062 * Math.sin(t) + 0.014 * Math.cos(3 * t)]),
  nothing: ring(160, (t) => [0.03 + 0.05 * Math.cos(t), -0.072 + 0.026 * Math.sin(t) + 0.006 * Math.cos(2 * t)]),
  eight: ring(200, (t) => [0.1 * Math.sin(t), 0.055 * Math.sin(2 * t)]),
};
const START: Wire[] = [
  { x: -0.05, y: 0.012, I: 5 },
  { x: 0.032, y: 0.02, I: 3 },
  { x: 0.115, y: -0.03, I: -6 },
];

/** Even steps along a hand-drawn path, with the wobble of the hand taken out. */
function tidy(p: readonly Vec[]): Vec[] {
  const out: Vec[] = [p[0]];
  for (const q of [...p, p[0]]) {
    let last = out[out.length - 1];
    let d = Math.hypot(q[0] - last[0], q[1] - last[1]);
    while (d > 0.0015) {
      const k = 0.0015 / d;
      last = [last[0] + k * (q[0] - last[0]), last[1] + k * (q[1] - last[1])];
      out.push(last);
      d = Math.hypot(q[0] - last[0], q[1] - last[1]);
    }
  }
  const n = out.length;
  return out.map((_, i) => {
    let [x, y] = [0, 0];
    for (let k = -3; k <= 3; k++) {
      x += out[(i + k + n) % n][0] / 7;
      y += out[(i + k + n) % n][1] / 7;
    }
    return [x, y];
  });
}

export function AmperesLawDemo() {
  const [wires, setWires] = useState(START);
  const [chosen, setChosen] = useState(0);
  const [shape, setShape] = useState<Shape>('pear');
  const [loop, setLoop] = useState<Vec[]>(SHAPES.pear);
  const [sketch, setSketch] = useState<Vec[] | null>(null);
  const [running, setRunning] = useRunning();
  const [box, w, h] = useOverlay();
  const [, redraw] = useRedraw();
  const walk = useRef(0.35);
  const ph = h * 0.66;
  const s = ph / TALL;
  const P = (p: Vec): [number, number] => [w / 2 + p[0] * s, ph / 2 - p[1] * s];
  const Q = (x: number, y: number): Vec => [(x - w / 2) / s, (ph / 2 - y) / s];
  const wide = w / 2 / Math.max(1, s);

  const closed = useMemo(() => [...loop, loop[0]], [loop]);
  const sum = useMemo(() => runningCirculation(closed, wires), [closed, wires]);
  const far = useMemo(() => closed.reduce<number[]>((a, p, i) => (i ? [...a, a[i - 1] + Math.hypot(p[0] - closed[i - 1][0], p[1] - closed[i - 1][1])] : [0]), []), [closed]);
  const around = wires.map((k) => winding(loop, k.x, k.y));
  const inside = wires.reduce((t, k, i) => t + k.I * around[i], 0);
  const total = sum[sum.length - 1] / MU0;

  useSimLoop(
    (dt) => {
      walk.current = (walk.current + dt / 9) % 1;
      redraw();
    },
    running && !sketch,
    box,
  );
  const at = Math.min(closed.length - 1, Math.floor(walk.current * closed.length));

  const amps = sum.map((v) => v / MU0);
  const lo = Math.min(0, inside, ...amps);
  const hi = Math.max(0, inside, ...amps);
  const pad = Math.max(1, 0.15 * (hi - lo));
  const length = far[far.length - 1] * 100;
  const chart = panel(w, h, { x: 0, y: ph, w, h: h - ph }, [0, Math.max(1, length)], [lo - pad, hi + pad], { left: 46, right: 14, top: 30, bottom: 40 });

  const ref = useCanvas(
    (ctx) => {
      if (!w) return;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, w, h);
      // The field, as arrows whose length grows with its logarithm.
      const step = Math.max(24, Math.min(34, w / 24));
      for (let y = step / 2; y < ph; y += step)
        for (let x = (w / 2) % step; x < w; x += step) {
          const [bx, by] = wiresField(wires, ...Q(x, y));
          const b = Math.hypot(bx, by);
          const l = clamp(0.28 + 0.24 * Math.log10(b / 4e-6), 0.1, 0.46) * step;
          if (b > 1e-9) arrow(ctx, x - (bx / b) * l, y + (by / b) * l, x + (bx / b) * l, y - (by / b) * l, `rgba(45, 212, 191, ${clamp(0.2 + 0.3 * Math.log10(b / 4e-6), 0.16, 0.7)})`, 1.4);
        }
      if (sketch) {
        ctx.strokeStyle = INK.force;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        sketch.forEach((p, i) => (i ? ctx.lineTo(...P(p)) : ctx.moveTo(...P(p))));
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        // Each piece in the colour of what it adds, thicker where it adds more.
        ctx.lineCap = 'round';
        for (let i = 1; i < closed.length; i++) {
          const d = sum[i] - sum[i - 1];
          const rate = d / MU0 / Math.max(1e-9, far[i] - far[i - 1]);
          ctx.strokeStyle = d >= 0 ? INK.measured : '#a78bfa';
          ctx.lineWidth = 2 + clamp(Math.abs(rate) / 14, 0, 5);
          ctx.beginPath();
          ctx.moveTo(...P(closed[i - 1]));
          ctx.lineTo(...P(closed[i]));
          ctx.stroke();
        }
        const [x, y] = P(closed[at]);
        const next = closed[(at + 2) % (closed.length - 1)];
        const [u, v] = [next[0] - closed[at][0], next[1] - closed[at][1]];
        const l = Math.max(1e-9, Math.hypot(u, v));
        arrow(ctx, x, y, x + (u / l) * 30, y - (v / l) * 30, INK.force, 2.4);
        disc(ctx, x, y, 5.5, INK.force);
      }
      wires.forEach((k, i) => {
        const [x, y] = P([k.x, k.y]);
        disc(ctx, x, y, i === chosen ? 15 : 13, k.I === 0 ? INK.metal : INK.current);
        if (i === chosen) {
          ctx.strokeStyle = INK.force;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(x, y, 18, 0, 2 * Math.PI);
          ctx.stroke();
        }
        ctx.strokeStyle = '#0a0a1a';
        ctx.lineWidth = 2.4;
        if (k.I < 0) {
          ctx.beginPath();
          for (const q of [1, -1]) {
            ctx.moveTo(x - 6, y - 6 * q);
            ctx.lineTo(x + 6, y + 6 * q);
          }
          ctx.stroke();
        } else if (k.I > 0) disc(ctx, x, y, 4, '#0a0a1a');
        label(ctx, `${fmt(Math.abs(k.I), 0)} A`, x, y - 27, INK.text, 'center');
      });
      drawAxes(ctx, chart, ticks(0, length, 6), ticks(lo - pad, hi + pad, 4), { xLabel: 'distance walked along the loop (cm)', fmtX: tick, fmtY: tick });
      above(ctx, chart, 'field along the path, added up so far, over μ₀ (A)');
      line(ctx, chart.left, chart.y(inside), chart.left + chart.width, chart.y(inside), INK.current, 1.8, [7, 5]);
      if (!sketch) {
        drawCurve(ctx, chart, amps.map((v, i) => [far[i] * 100, v] as [number, number]), INK.measured, 2.4);
        disc(ctx, chart.x(far[at] * 100), chart.y(amps[at]), 5, INK.force);
      }
    },
    [wires, chosen, loop, sketch, w, h, at],
  );

  const drag = useSinglePointerDrag<{ p: Vec[] }, HTMLDivElement>({
    onStart: (e) => {
      const p = [Q(...cssPoint(e))];
      setSketch(p);
      return { p };
    },
    onMove: (e, st) => {
      const [x, y] = cssPoint(e);
      st.p = [...st.p, Q(clamp(x, 4, w - 4), clamp(y, 4, ph - 4))];
      setSketch(st.p);
    },
    onEnd: (st) => {
      setSketch(null);
      const next = tidy(st.p);
      // A tap is not a loop.
      if (next.length < 30) return;
      setLoop(next);
      setShape('own');
    },
    onCancel: () => setSketch(null),
  });
  const centre = loop.reduce<Vec>((a, p) => [a[0] + p[0] / loop.length, a[1] + p[1] / loop.length], [0, 0]);
  const times = (n: number) => `${n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`}`;
  const names = wires.flatMap((k, i) => (around[i] && k.I ? [`${times(Math.abs(around[i]))} ${around[i] < 0 ? 'clockwise ' : ''}round the ${fmt(Math.abs(k.I), 0)} A ${k.I < 0 ? 'going away' : 'coming towards you'}`] : []));
  return (
    <DemoFrame>
      <div ref={box} className="relative h-[480px] w-full overflow-hidden sm:h-[600px]" style={{ background: INK.background }}>
        <canvas ref={ref} className="absolute inset-0 h-full w-full" role="img" aria-label={`A loop round some wires seen end on. The field added up along it is mu nought times ${fmt(total, 2)} amperes, and the current enclosed is ${fmt(inside, 0)} amperes.`} />
        <div className="absolute inset-x-0 top-0 cursor-crosshair" style={{ height: ph, touchAction: 'pinch-zoom' }} {...drag} />
        {w > 0 && (
          <Grips
            grips={[...wires.map((k, i) => ({ x: P([k.x, k.y])[0], y: P([k.x, k.y])[1], name: `Wire ${i + 1}`, value: `${fmt(k.I, 0)} amperes`, ring: false, size: 40 })), { x: P(centre)[0], y: P(centre)[1], name: 'Move the whole loop', colour: INK.measured }]}
            step={8}
            onSelect={(i) => i < wires.length && setChosen(i)}
            onMove={(i, x, y) => {
              const [a, b] = Q(clamp(x, 12, w - 12), clamp(y, 12, ph - 12));
              if (i < wires.length) setWires(wires.map((k, j) => (j === i ? { ...k, x: a, y: b } : k)));
              else setLoop(loop.map((p) => [p[0] + a - centre[0], p[1] + b - centre[1]]));
            }}
          />
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Loop"
          options={[{ value: 'pear', label: 'Round two wires' }, { value: 'nothing', label: 'Round none' }, { value: 'eight', label: 'Figure of eight' }, { value: 'own', label: 'Your own', disabled: shape !== 'own' }]}
          value={shape}
          onValueChange={(v) => {
            setShape(v);
            if (v !== 'own') setLoop(SHAPES[v].map((p) => [clamp(p[0], -wide * 0.95, wide * 0.95), p[1]]));
          }}
        />
        <div className="flex flex-wrap items-end gap-3">
          <LabeledSlider className="min-w-[220px] flex-1" label={`Current in wire ${chosen + 1}`} aria-label="Current in the chosen wire" value={wires[chosen].I} displayValue={`${fmt(Math.abs(wires[chosen].I), 0)} A ${wires[chosen].I < 0 ? 'into the page' : 'out of the page'}`} min={-10} max={10} step={1} onValueChange={(I) => setWires(wires.map((k, i) => (i === chosen ? { ...k, I } : k)))} />
          <ActionButton disabled={wires.length > 5} onClick={() => { setWires([...wires, { x: -0.02 + 0.015 * wires.length, y: 0.075, I: 4 }]); setChosen(wires.length); }}>Add a wire</ActionButton>
          <ActionButton disabled={wires.length < 2} onClick={() => { setWires(wires.filter((_, i) => i !== chosen)); setChosen(0); }}>Remove</ActionButton>
          <PlayButtons running={running} onToggle={() => setRunning(!running)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fmt(total, 3)} A`} label={<>field added up right round the loop, over μ<sub>0</sub></>} />
          <DemoStat value={`${fmt(inside, 0)} A`} label="current through the loop, counted counter-clockwise" />
        </div>
        <DemoCallout>
          {wires.every((k) => !k.I) ? (
            <>No current in any wire, so there is no field to add up. Give one of them some.</>
          ) : names.length === 0 ? (
            <>No current is inside. The field is not zero anywhere on the loop, yet what helps you along one stretch hinders you on another, and the sum comes back to nothing.</>
          ) : (
            <>
              The loop goes {names.join(', and ')}. The sum is {fmt(inside, 0)} A, whatever path you take between the wires. Drag a wire across the line and the total jumps.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.current} dot>wires, end on: dot for current towards you, cross for away</Key>
          <Key colour={INK.B}>magnetic field</Key>
          <Key colour={INK.measured}>stretch where the field helps you along; also the running sum</Key>
          <Key colour="#a78bfa">stretch where it is against you</Key>
          <Key colour={INK.current} dashed>current enclosed</Key>
        </Legend>
        <DemoNote>Draw a loop with a finger or the mouse; it closes itself. The orange ring moves the whole loop, and the wires can be dragged too. The wires are long and straight, and the picture is 24 cm high. A loop drawn clockwise counts every current with the opposite sign.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
