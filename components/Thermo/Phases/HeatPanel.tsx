'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import {
  type Distances,
  type LJ,
  LJ_STEP,
  type LocalOrder,
  addDistances,
  createDistances,
  createLJ,
  crystal,
  fadeDistances,
  ljTemperature,
  localOrder,
  localRadial,
  scattered,
  setAttraction,
  setWidth,
  stepLJ,
  wallPressure,
} from '@/lib/thermo/lennard-jones';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { type Frame, drawBox, fitFrame, useGasLoop, useVisible } from '../Gas/shared';
import { useDrag } from '../SecondLaw/shared';
import { type Colouring, PHASE, drawLJ, fillPolygon, heading } from './shared';

/** The main experiment: a box of sticky particles, a temperature to drag, and what the neighbours are doing. */

type Start = 'crystal' | 'drop' | 'gas';
const STARTS: Record<Start, { name: string; T: number; width: number }> = {
  crystal: { name: 'Crystal', T: 0.2, width: 30 },
  drop: { name: 'Drop and vapour', T: 0.46, width: 30 },
  gas: { name: 'Gas', T: 0.9, width: 40 },
};
const HEIGHT = 24;
const MAX_W = 40;
const MIN_W = 20;
const GRAVITY = 0.04;
const SLICE = 5 * LJ_STEP;
/** The wall never moves faster than this, so that the particles can get out of its way. */
const WALL_SPEED = 0.8;
const KEEP = 0.985;

interface State {
  sim: LJ;
  distances: Distances;
  order: LocalOrder;
  trail: [number, number][];
  push: number;
  temperature: number;
  energy: number;
  hexagons: number;
  largest: number;
  neighbours: number;
  wait: number;
}

function make(start: Start, n: number, gravity: boolean, attraction: boolean, seed: number): State {
  const { T, width } = STARTS[start];
  const positions = start === 'gas' ? scattered(n, width, HEIGHT, seed) : crystal(n, width / 2, gravity ? Math.sqrt(n) * 0.6 + 1.5 : HEIGHT / 2);
  const sim = createLJ({
    positions: positions.map(([x, y]): [number, number] => [clamp(x, 1, width - 1), clamp(y, 1, HEIGHT - 1)]),
    width,
    height: HEIGHT,
    periodic: false,
    attraction,
    gravity: gravity ? GRAVITY : 0,
    temperature: T,
    friction: 1,
    seed,
  });
  // Let the drop melt, and make a little vapour, before it is first seen.
  stepLJ(sim, start === 'drop' ? 1500 : 200);
  return { sim, distances: createDistances(), order: localOrder(sim), trail: [], push: NaN, temperature: NaN, energy: NaN, hexagons: NaN, largest: NaN, neighbours: NaN, wait: 0 };
}

const blend = (old: number, now: number, rate = 0.03) => (Number.isFinite(old) ? old + rate * (now - old) : now);

export function HeatPanel() {
  const [start, setStart] = useState<Start>('drop');
  const [T, setT] = useState(STARTS.drop.T);
  const [n, setN] = useState(280);
  const [gravity, setGravity] = useState(false);
  const [sticky, setSticky] = useState(true);
  const [colouring, setColouring] = useState<Colouring>('neighbours');
  const [running, setRunning] = useState(true);
  const [fast, setFast] = useState(false);
  const [wall, setWall] = useState(STARTS.drop.width);
  const [held, setHeld] = useState<'wall' | 'finger' | null>(null);
  const [visible, watch] = useVisible();
  const seed = useRef(11);
  const state = useRef<State | null>(null);
  state.current ??= make('drop', 280, false, true, seed.current);
  const s = state.current;

  const step = (h: number) => {
    const { sim } = s;
    if (Math.abs(wall - sim.width) > 1e-9) setWidth(sim, sim.width + clamp(wall - sim.width, -WALL_SPEED * h, WALL_SPEED * h));
    stepLJ(sim, 5);
    s.push = blend(s.push, wallPressure(sim), 0.005);
    s.temperature = blend(s.temperature, ljTemperature(sim), 0.02);
    s.energy = blend(s.energy, sim.pairSum / sim.n + ljTemperature(sim), 0.02);
    s.wait -= h;
    if (s.wait > 0) return;
    s.wait = 0.25;
    s.order = localOrder(sim);
    fadeDistances(s.distances, KEEP);
    addDistances(s.distances, sim);
    let bonds = 0;
    for (let i = 0; i < sim.n; i++) bonds += s.order.neighbours[i];
    s.hexagons = blend(s.hexagons, s.order.hexagons, 0.1);
    s.largest = blend(s.largest, s.order.largest / sim.n, 0.1);
    s.neighbours = blend(s.neighbours, bonds / sim.n, 0.1);
    s.trail.push([s.temperature, s.energy]);
    if (s.trail.length > 1200) s.trail.shift();
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, fast ? 90 : 25, SLICE);

  const rebuild = (over: Partial<{ start: Start; n: number; gravity: boolean; sticky: boolean }> = {}) => {
    const next = { start, n, gravity, sticky, ...over };
    seed.current++;
    state.current = make(next.start, next.n, next.gravity, next.sticky, seed.current);
    setStart(next.start);
    setN(next.n);
    setGravity(next.gravity);
    setSticky(next.sticky);
    if (over.start || Object.keys(over).length === 0) {
      setT(STARTS[next.start].T);
    } else {
      state.current.sim.temperature = T;
    }
    setWall(STARTS[next.start].width);
    redraw();
  };
  s.sim.temperature = T;

  const frameFor = (w: number, h: number): Frame => {
    return fitFrame(MAX_W, HEIGHT, 8, 8, w - 24, h - 16);
  };
  const boxRef = useCanvas(
    (ctx, w, h) => {
      const f = frameFor(w, h);
      const { sim } = s;
      drawBox(ctx, f, 0, sim.width, HEIGHT);
      drawLJ(ctx, sim, f, colouring, s.order, T);
      const wx = f.x + sim.width * f.scale;
      ctx.fillStyle = held === 'wall' ? INK.text : INK.work;
      ctx.fillRect(wx, f.y - HEIGHT * f.scale, 5, HEIGHT * f.scale);
      disc(ctx, wx + 3, f.y - (HEIGHT / 2) * f.scale, 8, held === 'wall' ? INK.text : INK.work);
      if (Math.abs(wall - sim.width) > 0.3) arrow(ctx, wx + 3, f.y - (HEIGHT / 2) * f.scale, (wall - sim.width) * f.scale, 0, INK.work, 2);
      if (sim.finger) {
        ctx.strokeStyle = INK.other;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(f.x + sim.finger.x * f.scale, f.y - sim.finger.y * f.scale, 2 * f.scale, 0, 2 * Math.PI);
        ctx.stroke();
      }
      if (gravity) arrow(ctx, f.x + 14, f.y - HEIGHT * f.scale + 12, 0, 24, INK.text, 2);
    },
    [tick, colouring, T, held, wall, gravity, sticky],
  );
  const grabbed = useRef<'wall' | 'finger'>('finger');
  const place = (x: number, y: number): [number, number] => {
    const el = boxRef.current;
    if (!el) return [0, 0];
    const f = frameFor(el.clientWidth, el.clientHeight);
    return [(x - f.x) / f.scale, (f.y - y) / f.scale];
  };
  const drag = useDrag(
    (x, y) => {
      const [wx, wy] = place(x, y);
      if (grabbed.current === 'wall') {
        setWall(clamp(Math.round(wx * 2) / 2, MIN_W, MAX_W));
        setRunning(true);
      } else {
        s.sim.finger = { x: wx, y: wy };
        redraw();
      }
    },
    (x, y) => {
      const [wx] = place(x, y);
      grabbed.current = Math.abs(wx - s.sim.width) < 2 ? 'wall' : 'finger';
      setHeld(grabbed.current);
    },
  );
  const letGo = () => {
    drag.onPointerUp();
    s.sim.finger = null;
    setHeld(null);
  };

  const g = localRadial(s.distances);
  const gRef = useCanvas(
    (ctx, w, h) => {
      const top = Math.max(3, ...g.map(([, v]) => v)) * 1.08;
      const plot = makePlot(w, h, [0, 5], [0, top], { left: 44, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5], niceTicks(0, top, 4), { xLabel: 'distance from a particle (diameters σ)', yLabel: 'density there ÷ average' });
      heading(ctx, plot, 'where the neighbours are');
      fillPolygon(ctx, plot, [[0, 0], ...g, [5, 0]], 'rgba(203, 213, 225, 0.16)');
      drawCurve(ctx, plot, [[0, 1], [5, 1]], INK.muted, 1, [3, 4]);
      drawCurve(ctx, plot, g, INK.measured, 2);
      if (s.hexagons > 0.4) {
        [1, Math.sqrt(3), 2, Math.sqrt(7), 3, Math.sqrt(12), 4].forEach((k) => drawCurve(ctx, plot, [[1.115 * k, 0], [1.115 * k, top]], PHASE.solid, 1, [2, 4]));
        label(ctx, 'shells of a perfect crystal', plot.left + plot.width - 6, plot.top + 12, PHASE.solid, 'right');
      }
    },
    [tick, start, n],
  );
  const eRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, 1.3], [-3.2, 1.5], { left: 44, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2], [-3, -2, -1, 0, 1], { xLabel: 'temperature, kT (units of ε)', yLabel: 'energy per particle' });
      heading(ctx, plot, 'your path: energy against temperature');
      drawCurve(ctx, plot, [[0, 0], [1.3, 1.3]], INK.exact, 1.25, [6, 4]);
      label(ctx, 'thin gas: kT', plot.x(1.28), plot.y(1.28) + 16, INK.exact, 'right');
      drawCurve(ctx, plot, s.trail, INK.energy, 1.5);
      if (Number.isFinite(s.energy)) disc(ctx, plot.x(clamp(s.temperature, 0, 1.3)), plot.y(clamp(s.energy, -3.2, 1.5)), 4.5, INK.energy);
    },
    [tick, start, n],
  );

  const some = (v: number, d: number) => (Number.isFinite(v) ? fixed(v, d) : '—');
  const percent = (v: number) => (Number.isFinite(v) ? `${fixed(100 * v, 0)}%` : '—');
  const state3 = s.hexagons > 0.4 ? 'solid' : s.neighbours > 2.2 ? 'liquid' : 'gas';
  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas
          ref={boxRef}
          className="h-[260px] w-full touch-none sm:h-[400px]"
          role="img"
          aria-label={`${n} sticky particles in a box at temperature ${T}. Drag the right-hand wall to squeeze them, or drag among them to push them about.`}
          {...drag}
          onPointerUp={letGo}
          onPointerCancel={letGo}
        />
        <div className="grid md:grid-cols-2">
          <canvas ref={gRef} className="h-[240px] w-full" role="img" aria-label="Density of particles at each distance from a particle, compared with the average." />
          <canvas ref={eRef} className="h-[240px] w-full" role="img" aria-label="The path taken so far, energy per particle against temperature." />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={(Object.keys(STARTS) as Start[]).map((value) => ({ value, label: STARTS[value].name }))} value={start} onValueChange={(v) => rebuild({ start: v })} aria-label="Start from" />
          <OptionGroup
            options={[
              { value: 'neighbours', label: 'Colour by neighbours' },
              { value: 'speed', label: 'Colour by speed' },
            ]}
            value={colouring}
            onValueChange={(v) => setColouring(v as Colouring)}
            aria-label="Colour the particles by"
          />
        </div>
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.02)} onReset={() => rebuild()}>
          <ToggleButton pressed={fast} onPressedChange={setFast}>
            Fast
          </ToggleButton>
          <ToggleButton
            pressed={gravity}
            onPressedChange={(on) => {
              setGravity(on);
              s.sim.gravity = on ? GRAVITY : 0;
            }}
          >
            Gravity
          </ToggleButton>
          <ToggleButton
            pressed={sticky}
            onPressedChange={(on) => {
              setSticky(on);
              setAttraction(s.sim, on);
            }}
          >
            Attraction
          </ToggleButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Temperature (kT, in units of the stickiness ε)" value={T} displayValue={fixed(T, 2)} min={0.1} max={1.2} step={0.01} onValueChange={setT} tone="rose" />
          <LabeledSlider label="Particles" value={n} min={120} max={360} step={20} onValueChange={(v) => rebuild({ n: v })} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={some(s.temperature, 2)} label={`measured kT (bath ${fixed(T, 2)})`} tone="rose" />
          <DemoStat value={some(s.neighbours, 1)} label="neighbours each, on average" />
          <DemoStat value={percent(s.hexagons)} label="sit in a hexagon of six, as in a crystal" tone="indigo" />
          <DemoStat value={percent(s.largest)} label="belong to the largest cluster" tone="cyan" />
          <DemoStat value={some(s.push, 3)} label="pressure on the walls (ε/σ²)" tone="purple" />
        </div>
        <DemoCallout>
          {!sticky
            ? 'With the attraction off there is nothing to hold a drop together. However cold you make it there is only a gas, thicker or thinner, until you squeeze it so hard that it jams into a crystal.'
            : state3 === 'solid'
              ? 'Most particles sit in a hexagon of six, and the shells in the first chart are sharp and go on and on: know where one is, and you know where the rest are. Warm it past about 0.4 and watch the edges go first.'
              : state3 === 'liquid'
                ? 'The particles are as close as in the crystal, or nearly, and cannot get away from one another, but they have lost their places. The chart has a shell or two, then nothing: order nearby, none far off. Some fly off and others land; that is vapour.'
                : 'Few neighbours, and the chart is flat beyond the first pair: no particle knows where any other is. Cool it below about 0.5 and drops appear, and stay.'}
        </DemoCallout>
        <Legend>
          <Key colour={PHASE.solid}>six neighbours in a hexagon (crystal)</Key>
          <Key colour={PHASE.liquid}>three or more neighbours</Key>
          <Key colour={PHASE.gas}>two or fewer (vapour, or the very edge)</Key>
          <Key colour={INK.energy}>energy along your path</Key>
          <Key colour={INK.work}>the wall: drag it</Key>
        </Legend>
        <DemoNote>
          Discs in a plane with the Lennard-Jones force, cut off at 3.5 diameters; units in which ε, σ, the mass and k are 1. For argon ε/k is about 120 K and σ about 0.34 nm, so 0.5 here would be
          60 K, but this is a flat world and its boiling points are not argon’s. Velocity Verlet steps of 0.005 with a gentle random bath; the walls only repel. Drag the amber wall, or drag among
          the particles to push them. Squeezing it fast warms it for a while, as it should. Averages follow the last few units of time (about twenty for the first chart), and the counts scatter from moment to moment. Attraction is cut all the way off, leaving only the hard core.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
