'use client';

import React, { useMemo, useState } from 'react';
import { climb, massBetween, quantile, type Climb } from '@/lib/measure-theory/spread';
import { Board, axes, curve, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, clamp, disc, fmt, line } from '../shared/kit';

const K = 6;
const AT = 0.4;
const DOTS = 420;

export function WeighIntervals() {
  const [knots, setKnots] = useState([0, 0.05, 0.12, 0.3, 0.68, 0.76, 0.8]);
  const [jump, setJump] = useState(0.2);
  const [[a, b], setWindow] = useState([0.35, 0.6]);
  const c: Climb = useMemo(() => ({ rises: knots.slice(1).map((v, i) => v - knots[i]), jumps: jump > 0 ? [{ at: AT, size: jump }] : [] }), [knots, jump]);
  const total = climb(c, 1);
  const mass = massBetween(c, a, b);
  const dots = useMemo(() => (total > 1e-9 ? Array.from({ length: DOTS }, (_, i) => [quantile((x) => climb(c, x) / total, (i + 0.5) / DOTS), (i * 0.618034) % 1]) : []), [c, total]);
  // What a handle shows includes the jump, once past it.
  const lift = (i: number) => (i / K >= AT ? jump : 0);
  const draw = (pen: Pen) => {
    const { ctx, x, y, left } = pen;
    axes(pen, [0, 0.25, 0.5, 0.75, 1], [0, 0.5, 1], { yName: 'F(x), the mass up to x' });
    const [lo, hi] = [climb(c, a, true), climb(c, b)];
    ctx.fillStyle = INK.massSoft;
    ctx.fillRect(x(a), y(hi), x(b) - x(a), y(lo) - y(hi));
    ctx.fillStyle = INK.mass;
    ctx.fillRect(left, y(hi), 7, Math.max(1, y(lo) - y(hi)));
    line(ctx, left, y(lo), x(a), y(lo), INK.mass, 1, [4, 4]);
    line(ctx, left, y(hi), x(b), y(hi), INK.mass, 1, [4, 4]);
    const pts = (from: number, to: number, before: boolean) => Array.from({ length: 61 }, (_, i): [number, number] => { const v = from + ((to - from) * i) / 60; return [v, climb(c, v, before && i === 60)]; });
    curve(pen, pts(0, AT, true), INK.set, { width: 3 });
    curve(pen, pts(AT, 1, false), INK.set, { width: 3 });
    if (jump > 0) {
      line(ctx, x(AT), y(climb(c, AT, true)), x(AT), y(climb(c, AT)), INK.set, 1.5, [3, 3]);
      disc(ctx, x(AT), y(climb(c, AT, true)), 4.5, INK.set);
      disc(ctx, x(AT), y(climb(c, AT, true)), 2.5, INK.background);
      disc(ctx, x(AT), y(climb(c, AT)), 4.5, INK.set);
    }
  };
  const sand = ({ ctx, x, y }: Pen) => {
    ctx.fillStyle = 'rgba(45,212,191,0.12)';
    ctx.fillRect(x(a), 0, x(b) - x(a), y(0));
    for (const [v, h] of dots) disc(ctx, x(v), y(0.12 + 0.8 * h), 2.2, v >= a && v <= b ? INK.mass : INK.muted);
  };
  const margin = { left: 34, right: 20, top: 30, bottom: 24 };
  return (
    <DemoFrame>
      <Board
        view={[0, 1, 0, 1.3]}
        height={330}
        margin={margin}
        draw={draw}
        label="A rising function F"
        handles={knots.slice(1).map((v, i) => ({ id: `knot${i}`, label: `height of F at ${fmt((i + 1) / K, 2)}`, x: (i + 1) / K, y: v + lift(i + 1), axis: 'y' as const, colour: INK.set, step: 0.02, says: fmt(v + lift(i + 1), 2), onMove: (_: number, y: number) => setKnots((old) => { const w = clamp(y - lift(i + 1), 0, 1); return old.map((o, k) => (k === 0 ? 0 : k < i + 1 ? Math.min(o, w) : k === i + 1 ? w : Math.max(o, w))); }) }))}
      />
      <Board
        view={[0, 1, 0, 1]}
        height={120}
        margin={{ ...margin, top: 4, bottom: 22 }}
        draw={sand}
        label="Grains of sand spread as F says"
        handles={[
          { id: 'from', label: 'start of the interval', x: a, y: 0, axis: 'x', colour: INK.mass, step: 0.01, onMove: (v) => setWindow([Math.min(v, b), b]) },
          { id: 'to', label: 'end of the interval', x: b, y: 0, axis: 'x', colour: INK.mass, step: 0.01, onMove: (v) => setWindow([a, Math.max(v, a)]) },
        ]}
      />
      <DemoControls>
        <LabeledSlider label="Sudden step at 0.4" displayValue={fmt(jump, 2)} value={jump} min={0} max={0.3} step={0.01} onValueChange={setJump} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => (setKnots(Array.from({ length: K + 1 }, (_, i) => i / K)), setJump(0))}>Make it plain length</ActionButton>
          <ActionButton onClick={() => (setKnots(Array(K + 1).fill(0)), setJump(0.3))}>All the mass at one point</ActionButton>
          <ActionButton onClick={() => setWindow([AT, AT])}>Weigh the single point 0.4</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fmt(b - a, 3)} label="length of the interval" />
          <DemoStat value={fmt(mass, 3)} label="its mass, F at the end less F just before the start" />
          <DemoStat value={fmt(total, 3)} label="mass altogether" />
        </div>
        <DemoCallout>
          {total < 1e-9
            ? 'F is level at 0, so there is no mass anywhere. Pull a handle up.'
            : a === b
              ? mass > 0
                ? `The interval is a single point, of length 0, and it weighs ${fmt(mass, 2)}. A sudden step in F is an atom of mass.`
                : 'A single point where F has no step weighs nothing.'
              : mass < 1e-9
                ? 'F is level over this interval, and no sand falls there.'
                : `Here ${fmt(b - a, 2)} of length carries ${fmt(mass, 2)} of mass. Steep stretches of F are heavy, level ones are empty.${jump > 0 && a <= AT && b >= AT ? ` The step alone adds ${fmt(jump, 2)}.` : ''}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
