'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import {
  type Bead,
  type Wire,
  circularWire,
  cycloidPoint,
  cycloidThrough,
  cycloidTime,
  cycloidWire,
  descentTime,
  dropThenFlat,
  handleBumps,
  newBead,
  quickenWire,
  shapedWire,
  slideStep,
  straightTime,
  straightWire,
  wireLengths,
  wirePoint,
} from '@/lib/mechanics/action';
import { G_EARTH } from '@/lib/mechanics/integrators';
import { type Vec2, vec2 } from '@/lib/mechanics/vec';
import { INK, SERIES, arrow, disc, label, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp, handle, line, polyline, ring, useRedraw, useStepBudget } from './shared';

/**
 * Beads race down frictionless wires between the same two points. Each race
 * is followed step by step along the wire and set beside the descent-time
 * integral; the reader shapes one of the wires.
 */

const H = 1 / 4000;
const N = 90;
/** Which of the N + 1 points of the reader's wire carry handles. */
const HANDLES = [31, 47, 60, 71, 81, 87];
const BUMPS = handleBumps(
  HANDLES.map((i) => i / N),
  Array.from({ length: N + 1 }, (_, i) => i / N),
);
const X_MAX = 6;
const DEPTH = 2.5;
const REST = 1.4;
/** A bead still on its wire after this long (s) is given up on. */
const PATIENCE = 6;

const onWire = (bead: Bead) => Number.isNaN(bead.arrived) && bead.t < PATIENCE;

const firstShape = (end: Vec2): number[] =>
  Array.from({ length: N + 1 }, (_, i) => (i === N ? Math.sqrt(end.y) : Math.sqrt(end.y) * (i / N) ** 1.35));

interface Runner {
  key: string;
  name: string;
  colour: string;
  wire: Wire;
  lengths: number[];
  predicted: number;
}

export function RacePanel() {
  const [end, setEnd] = useState<Vec2>(vec2(5, 1));
  const [shape, setShape] = useState<number[]>(() => firstShape(vec2(5, 1)));
  const [reveal, setReveal] = useState(false);
  const [relaxing, setRelaxing] = useState(false);
  const [arrows, setArrows] = useState(false);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(true);
  const [tick, redraw] = useRedraw();
  const budget = useStepBudget(H);
  const beads = useRef<Record<string, Bead>>({});
  const measured = useRef<Record<string, number>>({});
  const rest = useRef(0);
  const wheel = useRef(0);
  const dragging = useRef<number | 'end' | null>(null);

  const cycloid = useMemo(() => cycloidThrough(end), [end]);
  const runners = useMemo<Runner[]>(() => {
    const make = (key: string, name: string, colour: string, wire: Wire, predicted = descentTime(wire, G_EARTH)): Runner => ({
      key,
      name,
      colour,
      wire,
      lengths: wireLengths(wire),
      predicted,
    });
    const list = [
      make('yours', 'your wire', INK.body, shapedWire(end, shape)),
      make('line', 'straight line', SERIES[1], straightWire(end), straightTime(end, G_EARTH)),
      make('arc', 'circular arc', SERIES[3], circularWire(end)),
      make('drop', 'steep drop, then flat', SERIES[4], dropThenFlat(end)),
    ];
    if (reveal) list.push(make('cycloid', 'cycloid', INK.exact, cycloidWire(cycloid), cycloidTime(cycloid, G_EARTH)));
    return list;
  }, [end, shape, reveal, cycloid]);

  const release = () => {
    beads.current = Object.fromEntries(runners.map((r) => [r.key, newBead()]));
    rest.current = 0;
    redraw();
  };

  const reshape = (next: number[]) => {
    setShape(next);
    delete measured.current.yours;
    beads.current = {};
    rest.current = 0;
  };

  const moveEnd = (next: Vec2) => {
    // Keep the shape, stretched to the new finishing depth.
    const stretch = Math.sqrt(next.y / end.y);
    setEnd(next);
    setShape(shape.map((w) => w * stretch));
    measured.current = {};
    beads.current = {};
    rest.current = 0;
    setRelaxing(false);
  };

  const advance = (steps: number) => {
    for (const r of runners) {
      const bead = (beads.current[r.key] ??= newBead());
      for (let i = 0; i < steps && onWire(bead); i++) slideStep(r.wire, r.lengths, bead, G_EARTH, H);
      if (!Number.isNaN(bead.arrived)) measured.current[r.key] = bead.arrived;
    }
    redraw();
  };

  useAnimationLoop((dt) => {
    wheel.current = (wheel.current + dt / 3.5) % 1.25;
    if (dragging.current !== null) return;
    const done = runners.every((r) => beads.current[r.key] && !onWire(beads.current[r.key]));
    if (done) {
      rest.current += dt;
      if (rest.current > REST) release();
      else redraw();
      return;
    }
    advance(budget(dt * (slow ? 0.25 : 1)));
  }, running && !relaxing);

  useAnimationLoop(() => {
    const next = quickenWire(end, shape, G_EARTH, 0.05);
    const moved = next.reduce((max, w, i) => Math.max(max, Math.abs(w - shape[i])), 0);
    reshape(next);
    if (moved < 1e-5) setRelaxing(false);
  }, relaxing);

  const view = (width: number, height: number) => {
    const scale = Math.min((width - 52) / X_MAX, (height - 46) / DEPTH);
    return { left: (width - end.x * scale) / 2, top: 26, scale };
  };

  const yours = runners[0];
  const best = cycloidTime(cycloid, G_EARTH);
  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const { left, top, scale } = view(width, height);
      const at = (p: Vec2): [number, number] => [left + p.x * scale, top + p.y * scale];
      for (let d = 0; d <= DEPTH; d += 0.5) line(ctx, 0, top + d * scale, width, top + d * scale, INK.grid, 1);
      label(ctx, '1 m down', 8, top + scale - 8, INK.dim);
      line(ctx, 0, top, width, top, INK.muted, 1, [3, 5]);
      for (const r of runners.slice().reverse()) polyline(ctx, r.wire.map(at), r.colour, r.key === 'yours' || r.key === 'cycloid' ? 2.5 : 1.5);
      if (reveal) {
        // The wheel that draws the cycloid, rolling along under the starting level.
        const theta = Math.min(1, wheel.current) * cycloid.turn;
        const [cx, cy] = at(vec2(cycloid.r * theta, cycloid.r));
        const [px, py] = at(cycloidPoint(cycloid, theta));
        ring(ctx, cx, cy, cycloid.r * scale, INK.exact, 1.25, [4, 4]);
        line(ctx, cx, cy, px, py, INK.exact, 1.25);
        disc(ctx, px, py, 4, INK.exact);
      }
      for (const i of HANDLES) handle(ctx, ...at(yours.wire[i]));
      disc(ctx, ...at(vec2(0, 0)), 5, INK.text);
      handle(ctx, ...at(end), INK.muted, 7);
      label(ctx, 'A', left - 8, top - 12, INK.text, 'right');
      label(ctx, 'B', left + end.x * scale + 13, top + end.y * scale, INK.text);
      for (const r of runners.slice().reverse()) {
        const bead = beads.current[r.key];
        const p = wirePoint(r.wire, r.lengths, bead?.s ?? 0, bead?.piece ?? 0);
        const [x, y] = at(p);
        if (arrows && bead && onWire(bead)) {
          const q = wirePoint(r.wire, r.lengths, bead.s + 0.01, bead.piece);
          const length = Math.hypot(q.x - p.x, q.y - p.y) || 1;
          arrow(ctx, x, y, ((q.x - p.x) / length) * bead.v * 8, ((q.y - p.y) / length) * bead.v * 8, INK.velocity, 2);
        }
        disc(ctx, x, y, 7, INK.background);
        disc(ctx, x, y, 6, r.colour);
      }
      const clock = Math.max(0, ...Object.values(beads.current).map((b) => b.t));
      label(ctx, `${fixed(clock, 3)} s`, width - 12, height - 14, INK.text, 'right', 'bold 16px ui-monospace, SFMono-Regular, Menlo, monospace');
    },
    [tick, runners, arrows, reveal],
  );

  const grab = (e: React.PointerEvent<HTMLCanvasElement>): number | 'end' | null => {
    const [x, y] = pointerPos(e);
    const { left, top, scale } = view(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    let found: number | 'end' | null = null;
    let distance = 36;
    const consider = (p: Vec2, what: number | 'end') => {
      const d = Math.hypot(x - left - p.x * scale, y - top - p.y * scale);
      if (d < distance) {
        found = what;
        distance = d;
      }
    };
    HANDLES.forEach((i, j) => consider(yours.wire[i], j));
    consider(end, 'end');
    return found;
  };

  const drag = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const what = dragging.current;
    if (what === null) return;
    const [, y] = pointerPos(e);
    const { top, scale } = view(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    const depth = (y - top) / scale;
    if (what === 'end') {
      moveEnd(vec2(end.x, clamp(Math.round(depth * 20) / 20, 0.5, 2)));
      return;
    }
    const by = Math.sqrt(clamp(depth, 0.02, DEPTH - 0.1)) - shape[HANDLES[what]];
    reshape(shape.map((w, i) => (i === 0 || i === N ? w : Math.max(0.03, w + by * BUMPS[what][i]))));
  };

  const ranking = [...runners].sort((p, q) => p.predicted - q.predicted);
  const dips = cycloid.turn > Math.PI;

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={sceneRef}
          className="h-[300px] w-full cursor-grab touch-none"
          role="img"
          aria-label={`Beads sliding down wires from A to B, which is ${fixed(end.x, 1)} metres across and ${fixed(end.y, 2)} metres down. Drag the six orange handles to shape your own wire.`}
          onPointerDown={(e) => {
            const what = grab(e);
            if (what === null) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            dragging.current = what;
            setRelaxing(false);
          }}
          onPointerMove={drag}
          onPointerUp={() => {
            dragging.current = null;
          }}
          onPointerCancel={() => {
            dragging.current = null;
          }}
        />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => advance(40)} slow={slow} onSlow={setSlow}>
          <ActionButton
            primary
            onClick={() => {
              release();
              setRunning(true);
            }}
          >
            Release the beads
          </ActionButton>
        </SimButtons>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setRelaxing((r) => !r)}>{relaxing ? 'Stop' : 'Relax: let the computer improve mine'}</ActionButton>
          <ToggleButton
            pressed={reveal}
            onPressedChange={(on) => {
              setReveal(on);
              beads.current = {};
              rest.current = 0;
            }}
            tone="teal"
          >
            Reveal the fastest
          </ToggleButton>
          <ToggleButton pressed={arrows} onPressedChange={setArrows} tone="blue">
            Velocity
          </ToggleButton>
          <ActionButton
            onClick={() => {
              setRelaxing(false);
              reshape(firstShape(end));
            }}
          >
            Reset my wire
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Distance across" value={end.x} displayValue={`${fixed(end.x, 1)} m`} min={2} max={X_MAX} step={0.1} onValueChange={(x) => moveEnd(vec2(x, end.y))} />
          <LabeledSlider label="Distance down" value={end.y} displayValue={`${fixed(end.y, 2)} m`} min={0.5} max={2} step={0.05} onValueChange={(y) => moveEnd(vec2(end.x, y))} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[300px] text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="py-1 font-normal">Wire, quickest first</th>
                <th className="py-1 text-right font-normal">Length</th>
                <th className="py-1 text-right font-normal">Predicted</th>
                <th className="py-1 text-right font-normal">Stopwatch</th>
              </tr>
            </thead>
            <tbody>
              {ranking.map((r) => (
                <tr key={r.key} className="border-t">
                  <td className="py-1">
                    <span aria-hidden className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: r.colour }} />
                    {r.name}
                  </td>
                  <td className="py-1 text-right font-mono tabular-nums">{fixed(r.lengths[r.lengths.length - 1], 2)} m</td>
                  <td className="py-1 text-right font-mono tabular-nums">{fixed(r.predicted, 4)} s</td>
                  <td className="py-1 text-right font-mono tabular-nums">
                    {measured.current[r.key] === undefined ? '—' : `${fixed(measured.current[r.key], 4)} s`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${fixed(yours.predicted, 4)} s`} label="your wire" tone="orange" />
          <DemoStat value={reveal ? `${fixed(best, 4)} s` : 'hidden'} label="the fastest possible: θ√(r/g)" tone="teal" />
          <DemoStat value={reveal ? `${fixed((yours.predicted / best - 1) * 100, 2)}%` : 'hidden'} label="yours is slower by" />
        </div>
        <DemoCallout>
          {reveal ? (
            <>
              The winner is a <strong>cycloid</strong>, the curve drawn by a point on the rim of a rolling wheel (here of
              radius {fixed(cycloid.r, 2)} m). {dips ? 'It dips below B and climbs back: it pays to fall fast first and coast the rest of the way.' : 'B is close enough that it never needs to dip below the finish.'}{' '}
              The shortest wire, the straight line, is {fixed((straightTime(end, G_EARTH) / best - 1) * 100, 0)}% slower.
            </>
          ) : (
            <>
              Every bead starts from rest, and its speed depends only on how far it has dropped. The straight line is the
              shortest way; is it the quickest? Shape your wire to beat the arc, then reveal the fastest.
            </>
          )}
        </DemoCallout>
        <Legend>
          {runners.map((r) => (
            <Key key={r.key} colour={r.colour}>
              {r.name}
            </Key>
          ))}
        </Legend>
        <DemoNote>
          Lengths in metres, times in seconds. Idealised: the beads are point masses, the wires have no friction, and the
          corner in “steep drop, then flat” is taken at full speed. “Predicted” is the descent-time formula applied to the
          wire cut into short straight pieces; “Stopwatch” follows the bead step by step (velocity Verlet, 4000 steps a second), so
          the two can differ in the last place. B can be dragged up and down.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
