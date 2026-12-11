'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { INK } from '@/components/Topology/shared/palette';
import { type Pt, windingNumber } from '@/lib/topology/plane-curves';
import { pathLength, planPath } from '@/lib/topology/motion-planning';
import { svgPoint } from '@/components/Topology/WindingNumbers/svgPointer';

/**
 * A round robot among obstacles. Its configuration space is the set of places its centre can be;
 * each obstacle grows by the robot's radius there. Whether a path exists is a question about the
 * connected components of what is left, answered by flood fill before any path is searched for.
 */

const SIZE = 400;
const PAD = 8;
const sx = (v: number) => PAD + v * (SIZE - 2 * PAD);
const sy = (v: number) => SIZE - PAD - v * (SIZE - 2 * PAD);
const GRID = 64;

type Scene = 'gap' | 'rocks' | 'room';
const SCENES: Record<Scene, Pt[][]> = {
  gap: [
    [
      [0.44, 0],
      [0.56, 0],
      [0.56, 0.62],
      [0.44, 0.62],
    ],
    [
      [0.44, 0.78],
      [0.56, 0.78],
      [0.56, 1],
      [0.44, 1],
    ],
  ],
  rocks: [
    [
      [0.2, 0.25],
      [0.38, 0.2],
      [0.42, 0.42],
      [0.25, 0.48],
    ],
    [
      [0.55, 0.55],
      [0.75, 0.5],
      [0.8, 0.7],
      [0.62, 0.8],
    ],
    [
      [0.55, 0.12],
      [0.7, 0.2],
      [0.6, 0.34],
    ],
    [
      [0.18, 0.66],
      [0.36, 0.62],
      [0.33, 0.84],
    ],
  ],
  room: [
    [
      [0.3, 0.3],
      [0.7, 0.3],
      [0.7, 0.38],
      [0.38, 0.38],
      [0.38, 0.62],
      [0.7, 0.62],
      [0.7, 0.7],
      [0.3, 0.7],
    ],
  ],
};

const inside = (poly: readonly Pt[], p: Pt) => {
  const w = windingNumber(poly, p, 0);
  return w === null || w !== 0;
};

export function MotionPlanning() {
  const [scene, setScene] = useState<Scene>('gap');
  const [obstacles, setObstacles] = useState<Pt[][]>(SCENES.gap);
  const [radius, setRadius] = useState(0.05);
  const [start, setStart] = useState<Pt>([0.15, 0.2]);
  const [goal, setGoal] = useState<Pt>([0.85, 0.25]);
  const [cspace, setCspace] = useState(true);
  const [along, setAlong] = useState(0);
  const drag = useRef<{ kind: 'start' | 'goal' | 'obstacle'; index: number; last: Pt } | null>(null);

  const plan = useMemo(() => planPath(obstacles, radius, start, goal, GRID), [obstacles, radius, start, goal]);
  const startComponent = useMemo(() => {
    const i = Math.min(GRID - 1, Math.max(0, Math.floor(start[0] * GRID)));
    const j = Math.min(GRID - 1, Math.max(0, Math.floor(start[1] * GRID)));
    const label = plan.component[i][j];
    if (label < 0) return '';
    const h = (SIZE - 2 * PAD) / GRID;
    let d = '';
    for (let a = 0; a < GRID; a++) for (let b = 0; b < GRID; b++) if (plan.component[a][b] === label) d += `M${sx(a / GRID).toFixed(1)},${sy((b + 1) / GRID).toFixed(1)}h${h.toFixed(2)}v${h.toFixed(2)}h${(-h).toFixed(2)}Z`;
    return d;
  }, [plan, start]);

  const robotAt: Pt = useMemo(() => {
    if (!plan.path) return start;
    const total = pathLength(plan.path);
    let target = along * total;
    for (let k = 1; k < plan.path.length; k++) {
      const a = plan.path[k - 1];
      const b = plan.path[k];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (target <= len || k === plan.path.length - 1) {
        const t = len > 0 ? Math.min(1, target / len) : 0;
        return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
      }
      target -= len;
    }
    return start;
  }, [plan, along, start]);

  const toWorld = (e: React.PointerEvent<SVGSVGElement>): Pt | null => {
    const [px, py] = svgPoint(e, SIZE, SIZE);
    if (!Number.isFinite(px)) return null;
    return [Math.max(0.005, Math.min(0.995, (px - PAD) / (SIZE - 2 * PAD))), Math.max(0.005, Math.min(0.995, (SIZE - PAD - py) / (SIZE - 2 * PAD)))];
  };
  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const p = toWorld(e);
    if (!p) return;
    const near = (q: Pt) => Math.hypot(sx(q[0]) - sx(p[0]), sy(q[1]) - sy(p[1])) < 16;
    if (near(start)) drag.current = { kind: 'start', index: 0, last: p };
    else if (near(goal)) drag.current = { kind: 'goal', index: 0, last: p };
    else {
      const k = obstacles.findIndex((poly) => inside(poly, p));
      if (k >= 0) drag.current = { kind: 'obstacle', index: k, last: p };
    }
    if (drag.current) e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const p = toWorld(e);
    if (!p) return;
    if (d.kind === 'start') setStart(p);
    else if (d.kind === 'goal') setGoal(p);
    else {
      const dx = p[0] - d.last[0];
      const dy = p[1] - d.last[1];
      setObstacles((obs) => obs.map((poly, i) => (i === d.index ? poly.map(([x, y]) => [x + dx, y + dy] as Pt) : poly)));
    }
    d.last = p;
    setAlong(0);
  };
  const onUp = () => {
    drag.current = null;
  };

  let message: string;
  if (plan.reason === 'start-blocked') message = 'The robot does not fit where the green start is: its centre is inside a grown obstacle. Drag the start into open space or shrink the robot.';
  else if (plan.reason === 'goal-blocked') message = 'The robot does not fit at the rose goal. Drag it into open space or shrink the robot.';
  else if (plan.reason === 'disconnected')
    message = `Free space has split into ${plan.components} pieces, and start and goal are in different ones. No path exists, however clever the planner: that is a topological fact, found by flood fill before any searching.`;
  else
    message = `Start and goal lie in the same piece of free space (shaded green; ${plan.components} piece${plan.components === 1 ? '' : 's'} in all), so a path exists. Grow the robot and watch the gaps in the shaded region close.`;

  const grownStroke = 2 * radius * (SIZE - 2 * PAD);
  return (
    <DemoFrame>
      <div className="p-4">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          width="100%"
          className="mx-auto block max-w-[500px] touch-none rounded"
          style={{ background: INK.background }}
          role="img"
          aria-label="A room with obstacles, their grown versions in rose, the free region of the start shaded green, a green start, a rose goal and the planned path in sky blue"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          {cspace && <path d={startComponent} fill={INK.open} fillOpacity={0.12} />}
          {cspace && (
            <>
              <rect x={PAD} y={PAD} width={SIZE - 2 * PAD} height={SIZE - 2 * PAD} fill="none" stroke={INK.closed} strokeOpacity={0.35} strokeWidth={grownStroke} />
              {obstacles.map((poly, k) => (
                <polygon key={`g${k}`} points={poly.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')} fill={INK.closed} fillOpacity={0.3} stroke={INK.closed} strokeOpacity={0.3} strokeWidth={grownStroke} strokeLinejoin="round" />
              ))}
            </>
          )}
          <rect x={PAD} y={PAD} width={SIZE - 2 * PAD} height={SIZE - 2 * PAD} fill="none" stroke={INK.muted} />
          {obstacles.map((poly, k) => (
            <polygon key={k} points={poly.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')} fill={INK.space} fillOpacity={0.75} stroke={INK.space} style={{ cursor: 'move' }} />
          ))}
          {plan.path && <polyline points={plan.path.map(([x, y]) => `${sx(x)},${sy(y)}`).join(' ')} fill="none" stroke={INK.path} strokeWidth={2.5} strokeLinejoin="round" />}
          {!cspace && <circle cx={sx(robotAt[0])} cy={sy(robotAt[1])} r={radius * (SIZE - 2 * PAD)} fill={INK.image} fillOpacity={0.5} stroke={INK.image} />}
          <circle cx={sx(robotAt[0])} cy={sy(robotAt[1])} r={3} fill={INK.image} />
          <circle cx={sx(start[0])} cy={sy(start[1])} r={7} fill={INK.open} stroke={INK.background} strokeWidth={2} />
          <circle cx={sx(goal[0])} cy={sy(goal[1])} r={7} fill={INK.closed} stroke={INK.background} strokeWidth={2} />
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={plan.components} label="pieces of free space" />
          <DemoStat value={plan.path ? 'yes' : 'no'} label="path from start to goal" tone={plan.path ? 'emerald' : 'rose'} />
          <DemoStat value={plan.path ? pathLength(plan.path).toFixed(3) : '—'} label="path length (room width 1)" />
        </div>
        <DemoCallout tone={plan.path ? undefined : 'rose'}>{message}</DemoCallout>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="robot radius" value={radius} min={0.01} max={0.2} step={0.005} displayValue={radius.toFixed(3)} onValueChange={setRadius} />
          <LabeledSlider label="drive along the path" value={along} min={0} max={1} step={0.01} displayValue={`${Math.round(along * 100)}%`} onValueChange={setAlong} disabled={!plan.path} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            aria-label="Obstacles"
            options={[
              { value: 'gap', label: 'Wall with a gap' },
              { value: 'rocks', label: 'Rocks' },
              { value: 'room', label: 'Alcove' },
            ]}
            value={scene}
            onValueChange={(s) => {
              setScene(s);
              setObstacles(SCENES[s]);
              setAlong(0);
            }}
          />
          <ToggleButton pressed={cspace} onPressedChange={setCspace}>
            Configuration space
          </ToggleButton>
        </div>
        <DemoNote>
          Drag the start, the goal or an obstacle. With “Configuration space” on, the robot shrinks to its centre point and every obstacle (and wall) grows by
          its radius: the rose bands are each obstacle’s Minkowski sum with the robot’s disc. Off, the amber robot is drawn full size. Free space is found on a{' '}
          {GRID} × {GRID} grid, searched breadth-first and the path straightened where the robot can see ahead.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
