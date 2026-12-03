'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Bead, type Wire, bowlBelow, bowlWire, descentTime, newBead, slideStep, tautochroneTime, wireLengths, wirePoint } from '@/lib/mechanics/action';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { type Vec2, vec2 } from '@/lib/mechanics/vec';
import { INK, SERIES, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp, line, polyline, useRedraw, useStepBudget } from './shared';

/**
 * Five beads released from different heights in a bowl. In an upside-down
 * cycloid they reach the bottom together, for ever; in a circular bowl with
 * the same curvature at the bottom they drift apart.
 */

const H = 1 / 2000;
const WINDOW = 8;
const START = [0.15, 0.5, 0.95, 1.4, 1.85];

type Shape = 'cycloid' | 'circle';
const SHAPES: { value: Shape; label: string }[] = [
  { value: 'cycloid', label: 'Upside-down cycloid' },
  { value: 'circle', label: 'Circle' },
];

interface Sample {
  t: number;
  x: number[];
}

export function BowlPanel() {
  const [shape, setShape] = useState<Shape>('cycloid');
  const [r, setR] = useState(0.8);
  /** Release heights, as multiples of the wheel's radius (the rim is at 2). */
  const [heights, setHeights] = useState(START);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [tick, redraw] = useRedraw();
  const budget = useStepBudget(H);
  const dragging = useRef<number | null>(null);

  const bowl = useMemo(() => {
    const left = bowlWire(shape, r);
    const wire: Wire = [...left, ...left.slice(0, -1).reverse().map((p) => vec2(-p.x, p.y))];
    const lengths = wireLengths(wire);
    return { left, wire, lengths, middle: lengths[left.length - 1], bottom: left[left.length - 1].y };
  }, [shape, r]);
  const predicted = useMemo(
    () => heights.map((h) => descentTime(bowlBelow(bowl.left, h * r), G_EARTH)),
    [bowl, heights, r],
  );

  const fresh = (b = bowl, hs = heights, radius = r): Bead[] =>
    hs.map((h) => {
      const depth = b.bottom - h * radius;
      let i = 0;
      while (i < b.left.length - 2 && b.left[i + 1].y <= depth) i++;
      const f = (depth - b.left[i].y) / (b.left[i + 1].y - b.left[i].y);
      return { ...newBead(), s: b.lengths[i] + f * (b.lengths[i + 1] - b.lengths[i]), piece: i };
    });
  const first = useRef<Bead[] | null>(null);
  if (first.current === null) first.current = fresh();
  const beads = useRef(first.current);
  const times = useRef<number[]>(heights.map(() => NaN));
  const samples = useRef<Sample[]>([]);

  const restart = (b = bowl, hs = heights, radius = r) => {
    beads.current = fresh(b, hs, radius);
    times.current = hs.map(() => NaN);
    samples.current = [];
    redraw();
  };
  // A new bowl needs the beads put back on it.
  const placedOn = useRef(bowl);
  if (placedOn.current !== bowl) {
    placedOn.current = bowl;
    beads.current = fresh();
    times.current = heights.map(() => NaN);
    samples.current = [];
  }

  const position = (bead: Bead): Vec2 => wirePoint(bowl.wire, bowl.lengths, bead.s, bead.piece);

  const step = (steps: number) => {
    for (let k = 0; k < steps; k++) {
      beads.current.forEach((bead, j) => {
        const before = bead.s;
        slideStep(bowl.wire, bowl.lengths, bead, G_EARTH, H);
        if (Number.isNaN(times.current[j]) && before < bowl.middle && bead.s >= bowl.middle) {
          times.current[j] = bead.t - H * ((bead.s - bowl.middle) / (bead.s - before));
        }
      });
      if (Math.round(beads.current[0].t / H) % 24 === 0) samples.current.push({ t: beads.current[0].t, x: beads.current.map((b) => position(b).x) });
    }
    const t = beads.current[0].t;
    while (samples.current.length && samples.current[0].t < t - WINDOW) samples.current.shift();
    redraw();
  };
  useAnimationLoop((dt) => {
    if (dragging.current === null) step(budget(dt * (slow ? 0.25 : 1)));
  }, running);

  const view = (width: number, height: number) => {
    const scale = Math.min((width - 40) / 8.4, (height - 40) / 2.4);
    return { cx: width / 2, base: height - 22, scale };
  };
  const toPx = (v: ReturnType<typeof view>, p: Vec2): [number, number] => [v.cx + p.x * v.scale, v.base - (bowl.bottom - p.y) * v.scale];

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const v = view(width, height);
      polyline(ctx, bowl.wire.filter((_, i) => i % 10 === 0 || i === bowl.wire.length - 1).map((p) => toPx(v, p)), INK.text, 2.5);
      line(ctx, v.cx, v.base + 8, v.cx, 12, INK.muted, 1, [3, 4]);
      heights.forEach((h, j) => {
        const start = bowlBelow(bowl.left, h * r)[0];
        const [x, y] = toPx(v, start);
        ctx.save();
        ctx.globalAlpha = 0.35;
        disc(ctx, x, y, 8, SERIES[j]);
        ctx.restore();
      });
      beads.current.forEach((bead, j) => {
        const [x, y] = toPx(v, position(bead));
        disc(ctx, x, y, 8, INK.background);
        disc(ctx, x, y, 7, SERIES[j]);
      });
      label(ctx, `${fixed(beads.current[0].t, 2)} s`, 12, 16, INK.text);
      label(ctx, 'bottom', v.cx + 6, 16, INK.dim);
    },
    [tick, bowl, heights],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const t1 = Math.max(WINDOW, beads.current[0].t);
      const t0 = t1 - WINDOW;
      const x = (t: number) => 10 + ((t - t0) / WINDOW) * (width - 20);
      const mid = (height - 18) / 2 + 6;
      const half = (height - 30) / 2;
      const reach = Math.abs(bowl.wire[0].x);
      for (let t = Math.ceil(t0); t <= t1; t++) {
        line(ctx, x(t), 6, x(t), height - 18, INK.grid, 1);
        if (t % 2 === 0) label(ctx, `${t} s`, x(t), height - 8, INK.dim, 'center');
      }
      line(ctx, 10, mid, width - 10, mid, INK.axis, 1);
      heights.forEach((_, j) => {
        polyline(ctx, samples.current.map((q): [number, number] => [x(q.t), mid - (q.x[j] / reach) * half]), SERIES[j], 1.75);
      });
      label(ctx, 'sideways position against time', 14, 12, INK.dim);
    },
    [tick, bowl],
  );

  const pointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [x, y] = pointerPos(e);
    const v = view(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    return { x, y, v, height: clamp((v.base - y) / v.scale / r, 0.06, 1.95) };
  };
  const drag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragging.current === null) return;
    const { height } = pointer(e);
    const next = heights.map((h, j) => (j === dragging.current ? Math.round(height * 100) / 100 : h));
    setHeights(next);
    restart(bowl, next);
  };
  const settled = times.current.filter((t) => Number.isFinite(t));

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={sceneRef}
          className="h-[260px] w-full cursor-grab touch-none"
          role="img"
          aria-label="Five beads sliding in a bowl, released from five heights. Drag a bead up or down the left side to change its starting height."
          onPointerDown={(e) => {
            const { x, y, v } = pointer(e);
            let best = 40;
            heights.forEach((h, j) => {
              for (const p of [toPx(v, position(beads.current[j])), toPx(v, bowlBelow(bowl.left, h * r)[0])]) {
                const d = Math.hypot(p[0] - x, p[1] - y);
                if (d < best) {
                  best = d;
                  dragging.current = j;
                }
              }
            });
            if (dragging.current === null) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag(e);
          }}
          onPointerMove={drag}
          onPointerUp={() => {
            dragging.current = null;
          }}
          onPointerCancel={() => {
            dragging.current = null;
          }}
        />
        <canvas ref={chartRef} className="h-[150px] w-full" role="img" aria-label="Sideways positions of the five beads against time" />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => step(40)} slow={slow} onSlow={setSlow}>
          <ActionButton
            primary
            onClick={() => {
              restart();
              setRunning(true);
            }}
          >
            Release together
          </ActionButton>
        </SimButtons>
        <OptionGroup options={SHAPES} value={shape} onValueChange={setShape} aria-label="Shape of the bowl" />
        <LabeledSlider label="Radius of the wheel that draws the cycloid" value={r} displayValue={`${fixed(r, 2)} m`} min={0.4} max={1.2} step={0.05} onValueChange={setR} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[300px] text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="py-1 font-normal">Released from</th>
                <th className="py-1 text-right font-normal">Predicted time to the bottom</th>
                <th className="py-1 text-right font-normal">Stopwatch</th>
              </tr>
            </thead>
            <tbody>
              {heights.map((h, j) => (
                <tr key={j} className="border-t">
                  <td className="py-1">
                    <span aria-hidden className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: SERIES[j] }} />
                    {fixed(h * r, 2)} m up
                  </td>
                  <td className="py-1 text-right font-mono tabular-nums">{fixed(predicted[j], 3)} s</td>
                  <td className="py-1 text-right font-mono tabular-nums">
                    {Number.isFinite(times.current[j]) ? `${fixed(times.current[j], 3)} s` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${fixed(tautochroneTime(r, G_EARTH), 3)} s`} label="cycloid formula: π√(r/g), from any height" tone="teal" />
          <DemoStat
            value={settled.length === heights.length ? `${fixed(Math.max(...settled) - Math.min(...settled), 3)} s` : '—'}
            label="between the first and last bead to arrive"
            tone="orange"
          />
        </div>
        <DemoCallout>
          {shape === 'cycloid' ? (
            <>
              They arrive together, from any height, and stay in step for ever. A higher bead has further to go but starts on a
              steeper slope, and on this curve the two effects cancel exactly.
            </>
          ) : (
            <>
              A circular bowl is a pendulum: the higher beads arrive a little later, and over many swings they fall out of step.
              See also:{' '}
              <Link href="/classical-mechanics/oscillations" className="text-primary underline underline-offset-2">
                Oscillations and Resonance
              </Link>
              .
            </>
          )}
        </DemoCallout>
        <Legend>
          {heights.map((h, j) => (
            <Key key={j} colour={SERIES[j]}>
              from {fixed(h * r, 2)} m
            </Key>
          ))}
        </Legend>
        <DemoNote>
          Heights are above the bottom, in metres. Each bead is followed along the wire with velocity Verlet, 2000 steps a
          second, with gravity as the only driving force. The circle has radius four times the wheel’s, which gives it the same
          curvature at the bottom as the cycloid and the same period for small swings. No friction, and the beads pass through
          one another.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
