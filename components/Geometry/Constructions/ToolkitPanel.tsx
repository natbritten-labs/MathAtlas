'use client';

import React, { useMemo, useRef } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { type Vec, dist, lerp } from '@/lib/geometry/core';
import { type Evaluated, toolCount } from '@/lib/geometry/construction';
import { type Construction, build, startPositions, whyMissing } from '@/lib/geometry/constructions-catalogue';
import { type Board, type View, useBoard } from '../shared/board';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { drawShape, keepInside } from './draw';
import { StepperControls, formatReading, useStepper } from './stepper';

const VIEW: View = { xMin: -5, xMax: 5, yMin: -3.7, yMax: 3.5 };
const inside = keepInside(VIEW);

const RESULT = { colour: INK.result, width: 2.5 };
const WORK = { colour: INK.construct, width: 1.25 };
const GIVEN = { colour: INK.measured, width: 2 };

/** One construction from the catalogue, drawn stage by stage on a board whose free points can be dragged at any stage. */
export function ToolkitPanel({ c }: { c: Construction }) {
  const stepper = useStepper(c.stages.length);
  const { stage, t } = stepper;
  const prev = useRef<Evaluated | undefined>(undefined);
  const current = useRef<Evaluated>({});

  const { ref, points, bind } = useBoard<string>({
    view: VIEW,
    initial: startPositions(c),
    constrain: (_id, p) => inside(p),
    draw: (b, pts) => drawConstruction(b, c, current.current, pts, stage, t),
    deps: [stage, t, c],
  });

  const ev = useMemo(() => build(c, points, prev.current), [c, points]);
  prev.current = ev;
  current.current = ev;

  const finished = stage >= c.stages.length;
  const m = c.measure(ev);
  const shownIds = [...c.given, ...c.stages.slice(0, finished ? stage : stage + (t > 0 ? 1 : 0)).flatMap((s) => s.ids)];
  const missing = shownIds.map((id) => whyMissing(c.steps, ev, id, c.names)).find((w) => w !== null) ?? null;
  const workSteps = c.steps.filter((s) => !c.given.includes(s.id));
  const shownSet = new Set(shownIds);
  const used = toolCount(workSteps.filter((s) => shownSet.has(s.id)));

  const caption =
    t > 0 && !finished
      ? `Step ${stage + 1}: ${c.stages[stage].say}`
      : stage > 0
        ? `Step ${stage}: ${c.stages[stage - 1].say}`
        : 'The given figure. Drag the blue points, then press Next or Play to draw the construction.';

  return (
    <>
      <canvas
        ref={ref}
        {...bind}
        className="h-[360px] w-full touch-none"
        aria-label={`${c.title} construction. Drag the blue points with a pointer or finger, or focus the board and use the arrow keys; Space picks the next point.`}
      />
      <DemoControls>
        <p className="min-h-[2.5rem] text-sm text-foreground" aria-live="polite">
          {caption}
        </p>
        <StepperControls stepper={stepper} />
        {(m.problem || missing) && <DemoCallout tone="rose">{m.problem ?? missing}</DemoCallout>}
        {!m.problem && m.note && <DemoCallout tone="amber">{m.note}</DemoCallout>}
        <div>
          <p className="mb-2 text-xs text-muted-foreground">
            {c.claim} Measured from the finished figure{finished ? '' : ' (press Play to see it drawn)'}:
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {m.readings.map((r) => (
              <DemoStat key={r.label} value={formatReading(r)} label={r.label} />
            ))}
            <DemoStat value={`${used} of ${toolCount(workSteps)}`} label="uses of the tools so far" tone="indigo" />
          </div>
        </div>
        <Legend>
          <Key colour={INK.handle}>free point (drag it)</Key>
          <Key colour={INK.measured}>given</Key>
          <Key colour={INK.construct}>straightedge and compass work</Key>
          <Key colour={INK.result}>result</Key>
        </Legend>
        <DemoNote>
          The blue points are free: drag them at any step and every line and circle built from them follows. The
          readouts are measured from the drawing to two decimal places. A tool use is one line or one circle drawn; marking
          a crossing is free.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function pointOf(ev: Evaluated, id: string): Vec | null {
  const s = ev[id];
  return s && s.type === 'point' ? s.p : null;
}

function drawConstruction(b: Board, c: Construction, ev: Evaluated, free: Record<string, Vec>, stage: number, t: number) {
  b.grid(1);
  const finished = stage >= c.stages.length;
  const points = (id: string) => pointOf(ev, id);
  const resultIds = new Set(c.result);
  const stepOf = (id: string) => c.steps.find((s) => s.id === id);

  if (finished && c.fill) {
    const poly = c.fill.map(points);
    if (poly.every((p): p is Vec => p !== null)) b.polygon(poly, { fill: INK.resultSoft, colour: 'none' });
  }

  const drawn: { id: string; t: number }[] = [];
  for (const id of c.given) drawn.push({ id, t: 1 });
  c.stages.forEach((s, i) => {
    if (i < stage) for (const id of s.ids) drawn.push({ id, t: 1 });
    else if (i === stage && t > 0) for (const id of s.ids) drawn.push({ id, t });
  });

  // Lines and circles first, then points on top.
  for (const { id, t: progress } of drawn) {
    const shape = ev[id];
    if (!shape || shape.type === 'point') continue;
    const style = c.given.includes(id) ? GIVEN : resultIds.has(id) && finished ? RESULT : resultIds.has(id) ? { ...RESULT, width: 2 } : WORK;
    drawShape(b, shape, style, progress, stepOf(id), points);
  }

  if (finished) decorate(b, c, ev);

  for (const { id, t: progress } of drawn) {
    const shape = ev[id];
    if (!shape || shape.type !== 'point') continue;
    const stageIds = c.stages.find((s) => s.ids.includes(id))?.ids ?? [];
    const onlyPoints = stageIds.every((x) => ev[x]?.type === 'point' || !ev[x]);
    if (progress < (onlyPoints ? 0.35 : 0.9)) continue;
    const colour = resultIds.has(id) ? INK.result : INK.measured;
    b.point(shape.p, colour, onlyPoints && progress < 1 ? 3.5 + 6 * (1 - progress) : 3.5);
    b.text(shape.p, c.names[id] ?? id, { colour: INK.text, dx: 8, dy: -10 });
  }

  for (const id of Object.keys(free)) b.handle(free[id], c.names[id] ?? id);
}

/** Marks on the finished figure: equal-length ticks, angle arcs and right-angle squares. */
function decorate(b: Board, c: Construction, ev: Evaluated) {
  const p = (id: string) => pointOf(ev, id);
  const all = (...ids: string[]): Vec[] | null => {
    const pts = ids.map(p);
    return pts.every((q): q is Vec => q !== null) ? pts : null;
  };
  const tickAll = (pts: Vec[], closed = true, count = 1) => {
    for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) b.ticks(pts[i], pts[(i + 1) % pts.length], count, INK.result);
  };
  switch (c.id) {
    case 'equilateral': {
      const t = all('A', 'B', 'C');
      if (!t) return;
      tickAll(t);
      b.angle(t[0], t[1], t[2], { radiusPx: 18 });
      b.angle(t[1], t[2], t[0], { radiusPx: 18 });
      b.angle(t[2], t[0], t[1], { radiusPx: 18 });
      return;
    }
    case 'bisector': {
      const q = all('A', 'M', 'B', 'P');
      if (!q) return;
      b.ticks(q[0], q[1], 2, INK.result);
      b.ticks(q[1], q[2], 2, INK.result);
      b.angle(q[1], q[3], q[2], { radiusPx: 16 });
      return;
    }
    case 'angle': {
      const q = all('O', 'A', 'F', 'B');
      if (!q) return;
      b.angle(q[0], q[1], q[2], { radiusPx: 34, fill: true });
      b.angle(q[0], q[2], q[3], { radiusPx: 42, fill: true, colour: '#c4b5fd' });
      return;
    }
    case 'perpendicular': {
      const q = all('P', 'M', 'A', 'B');
      if (!q || dist(q[0], q[1]) < 1e-6) return;
      b.angle(q[1], q[0], dist(q[1], q[2]) > 1e-6 ? q[2] : q[3], { radiusPx: 16 });
      return;
    }
    case 'copy': {
      const q = all('O', 'A', 'B', 'O2', 'A2', 'Y2');
      if (!q) return;
      b.angle(q[0], q[1], q[2], { radiusPx: 28, fill: true });
      b.angle(q[3], q[4], q[5], { radiusPx: 28, fill: true });
      return;
    }
    case 'parallel': {
      const q = all('A', 'B', 'P', 'Q');
      if (!q || dist(q[2], q[3]) < 1e-6) return;
      // Matching arrowheads, the sign for parallel lines.
      for (const [from, to] of [
        [q[0], q[1]],
        [q[2], q[3]],
      ]) {
        const k = 0.3 / dist(from, to);
        b.arrow(lerp(from, to, 0.5 - k), lerp(from, to, 0.5 + k), INK.result, 2);
      }
      return;
    }
    case 'square': {
      const q = all('A', 'B', 'C', 'D');
      if (!q) return;
      tickAll(q);
      for (let i = 0; i < 4; i++) b.angle(q[i], q[(i + 3) % 4], q[(i + 1) % 4], { radiusPx: 14 });
      return;
    }
    case 'hexagon': {
      const q = all('A', 'B', 'C', 'D', 'E', 'F');
      const O = p('O');
      if (!q || !O) return;
      tickAll(q);
      b.segment(O, q[0], { colour: INK.measured, width: 1.5, dash: [5, 4] });
      b.ticks(O, q[0], 1, INK.result);
      return;
    }
  }
}
