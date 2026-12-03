'use client';

import React, { useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import {
  drivePiston,
  energyAccount,
  openAccount,
  pistonForce,
  slowAdiabatTemperature,
  slowAdiabatWork,
  slowIsothermWork,
  type DiscGas,
} from '@/lib/thermo/first-law';
import { createGas, temperatureOf, type Gas } from '@/lib/thermo/gas';
import { INK, arrow, disc, drawAxes, drawCurve, heatColour, label, makePlot, pointerPos, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { drawGas, drawSignedBars, inSlices, line, signed, useRedraw } from './shared';

/**
 * The gas behind a piston the reader drags or drives. Beside it, the pressure
 * against the area: each block's height is the work done over that slice of
 * area divided by its width, so the blocks' areas are exactly the work.
 */

const RADIUS = 0.008;
const WIDE = 1.6;
const NARROW = 0.8;
const MIN_WIDTH = 0.5;
const MAX_WIDTH = 2;
const SLICE = 0.04; // width of a block on the chart
const DRAG_SPEED = 3; // the fastest the piston follows a pointer
const MEMORY = 0.8; // simulated time over which the live pressure is averaged

type Speed = 'slow' | 'brisk' | 'slam' | 'faster';
const SPEEDS: Record<Speed, number> = { slow: 0.08, brisk: 0.5, slam: 1.5, faster: 4 };
const SPEED_OPTIONS: { value: Speed; label: string }[] = [
  { value: 'slow', label: 'Slow 0.08' },
  { value: 'brisk', label: 'Brisk 0.5' },
  { value: 'slam', label: 'Slam 1.5' },
  { value: 'faster', label: 'Faster than the molecules 4' },
];
const COUNTS = [
  { value: 20, label: '20' },
  { value: 200, label: '200' },
  { value: 400, label: '400' },
];

interface Slice {
  from: number;
  to: number;
  pressure: number;
}

interface LogRow {
  squeeze: boolean;
  speed: number;
  n: number;
  work: number;
  slowWork: number;
  heat: number;
  temperature: number;
}

interface Sim {
  gas: Gas;
  /** Energy when the account was opened, and the width and temperature then. */
  start: number;
  from: number;
  t0: number;
  /** Where the piston is being driven to, and how fast; null when it is left alone. */
  drive: { target: number; speed: number; squeeze: boolean } | null;
  settling: number;
  /** A run to be logged when it has settled. */
  pending: { squeeze: boolean; speed: number } | null;
  slices: Slice[];
  anchor: { width: number; work: number; direction: number };
  /** Recent totals of impulse on the piston, for the live pressure. */
  recent: { t: number; impulse: number }[];
}

function newSim(n: number, width: number, baths: boolean, bathT: number, seed: number): Sim {
  const t0 = baths ? bathT : 1;
  const gas = createGas({ n, width, height: 1, radius: RADIUS, temperature: t0, seed });
  if (baths) gas.bath = { left: bathT, right: bathT, top: bathT, bottom: bathT };
  return {
    gas,
    start: openAccount(gas),
    from: width,
    t0,
    drive: null,
    settling: 0,
    pending: null,
    slices: [],
    anchor: { width, work: 0, direction: 0 },
    recent: [{ t: 0, impulse: 0 }],
  };
}

function recordSlices(s: Sim): void {
  const { width, work } = s.gas;
  const moved = width - s.anchor.width;
  const direction = Math.sign(moved);
  if (s.anchor.direction !== 0 && direction !== 0 && direction !== s.anchor.direction) {
    // Turned round part-way through a slice: start a new one here.
    s.anchor = { width, work, direction: 0 };
    return;
  }
  if (Math.abs(moved) < SLICE - 1e-9) return;
  s.slices.push({ from: s.anchor.width, to: width, pressure: (work - s.anchor.work) / moved });
  if (s.slices.length > 160) s.slices.shift();
  s.anchor = { width, work, direction };
}

function livePressure(s: Sim): number {
  const first = s.recent[0];
  const last = s.recent[s.recent.length - 1];
  return last.t - first.t > 0.05 ? (last.impulse - first.impulse) / (last.t - first.t) : NaN;
}

const boxLayout = (width: number, height: number) => {
  const scale = Math.min((width - 56) / MAX_WIDTH, height - 56);
  return { scale, left: 18, bottom: height / 2 + scale / 2 + 4 };
};

export function PistonPanel({ baths }: { baths: boolean }) {
  const [n, setN] = useState(200);
  const [speed, setSpeed] = useState<Speed>('slow');
  const [bathT, setBathT] = useState(1);
  const [sized, setSized] = useState(true);
  const [fast, setFast] = useState(false);
  const [running, setRunning] = useState(true);
  const [log, setLog] = useState<LogRow[]>([]);
  const [tick, redraw] = useRedraw();
  const seed = useRef(1);
  const dragging = useRef(false);
  const ref = useRef<Sim | null>(null);
  if (!ref.current) {
    // A slow squeeze is already under way when the page opens.
    ref.current = newSim(n, WIDE, baths, bathT, 1);
    ref.current.drive = { target: NARROW, speed: SPEEDS.slow, squeeze: true };
    ref.current.pending = { squeeze: true, speed: SPEEDS.slow };
  }
  const s = ref.current;
  const gas = s.gas;

  const restart = (width: number, count = n, bath = bathT) => {
    ref.current = newSim(count, width, baths, bath, ++seed.current);
    redraw();
    return ref.current;
  };
  const run = (squeeze: boolean) => {
    const fresh = restart(squeeze ? WIDE : NARROW);
    fresh.drive = { target: squeeze ? NARROW : WIDE, speed: SPEEDS[speed], squeeze };
    fresh.pending = { squeeze, speed: SPEEDS[speed] };
    setRunning(true);
  };

  const spec = (count: number): DiscGas => ({ n: count, radius: sized ? RADIUS : 0, height: 1 });
  const slowWorkTo = (count: number, t0: number, from: number, to: number) =>
    baths ? slowIsothermWork(spec(count), t0, from, to) : slowAdiabatWork(spec(count), t0, from, to);

  const advance = (dt: number) => {
    const sim = ref.current;
    if (!sim) return;
    inSlices(dt * (fast ? 3 : 1), (h) => {
      const g = sim.gas;
      if (sim.drive) {
        drivePiston(g, sim.drive.target, sim.drive.speed, h);
        if (Math.abs(g.width - sim.drive.target) < 1e-9 && !dragging.current) {
          sim.drive = null;
          sim.settling = 0;
        }
      } else {
        drivePiston(g, g.width, 0, h);
        sim.settling += h;
      }
      recordSlices(sim);
      sim.recent.push({ t: g.t, impulse: g.impulse.right });
      while (sim.recent.length > 2 && sim.recent[1].t < g.t - MEMORY) sim.recent.shift();
      if (sim.pending && !sim.drive && sim.settling > (baths ? 2 : 0.5)) {
        const a = energyAccount(g, sim.start);
        const row: LogRow = {
          ...sim.pending,
          n: g.n,
          work: a.work,
          heat: a.heat,
          temperature: temperatureOf(g),
          slowWork: slowWorkTo(g.n, sim.t0, sim.from, g.width),
        };
        sim.pending = null;
        setLog((rows) => [...rows.slice(-5), row]);
      }
    });
    redraw();
  };
  useAnimationLoop(advance, running);

  const account = energyAccount(gas, s.start);
  const T = temperatureOf(gas);
  const predictedT = baths ? bathT : slowAdiabatTemperature(spec(gas.n), s.t0, s.from, gas.width);
  const predictedWork = slowWorkTo(gas.n, s.t0, s.from, gas.width);

  const boxRef = useCanvas(
    (ctx, width, height) => {
      const { scale, left, bottom } = boxLayout(width, height);
      const px = left + gas.width * scale;
      const top = bottom - scale;
      ctx.fillStyle = INK.panel;
      ctx.fillRect(left, top, px - left, scale);
      // Walls: glowing if they are heat baths, hatched if they are insulated.
      ctx.save();
      if (baths) {
        ctx.fillStyle = heatColour((Math.sqrt(bathT) * 1.25) / 3.1);
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 12;
      } else {
        ctx.fillStyle = INK.muted;
      }
      ctx.fillRect(left - 8, top - 8, 8, scale + 16);
      ctx.fillRect(left - 8, top - 8, MAX_WIDTH * scale + 8, 8);
      ctx.fillRect(left - 8, bottom, MAX_WIDTH * scale + 8, 8);
      ctx.restore();
      if (!baths) {
        for (let x = left - 4; x < left + MAX_WIDTH * scale; x += 10) {
          line(ctx, x, top - 1, x + 6, top - 7, INK.background, 1.5);
          line(ctx, x, bottom + 7, x + 6, bottom + 1, INK.background, 1.5);
        }
      }
      drawGas(ctx, gas, left, bottom, scale);
      // The piston and its rod.
      ctx.fillStyle = INK.work;
      ctx.fillRect(px, top, 10, scale);
      ctx.fillRect(px + 10, (top + bottom) / 2 - 4, Math.max(0, width - px - 10), 8);
      const v = gas.piston.v;
      if (v !== 0) arrow(ctx, px + 5, top + 16, clamp(v * 90, -70, 70), 0, INK.text, 2.5);
      for (const w of [NARROW, WIDE]) {
        line(ctx, left + w * scale, bottom + 10, left + w * scale, bottom + 16, INK.dim, 1);
        label(ctx, `area ${fixed(w, 1)}`, left + w * scale, bottom + 22, INK.dim, 'center');
      }
      label(ctx, baths ? `walls kept at T = ${fixed(bathT, 2)}` : 'insulated walls', left, top - 17, INK.dim);
      label(ctx, 'drag the piston', px + 16, (top + bottom) / 2 - 16, INK.work);
    },
    [tick, bathT, baths],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const gasSpec = spec(gas.n);
      const f = (w: number, temp: number) => pistonForce(gasSpec, w, temp);
      const peak = s.slices.reduce((m, q) => Math.max(m, q.pressure), 0);
      const yMax = Math.max(1.15 * peak, 1.15 * f(0.62, baths ? bathT : 1.6));
      const plot = makePlot(width, height, [0, 2.1], [0, yMax], { left: 58, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0, 0.5, 1, 1.5, 2], niceTicks(0, yMax, 5), {
        xLabel: 'area of the gas',
        yLabel: 'pressure',
        fmtY: (v) => fixed(v, 0),
        fmtX: (v) => fixed(v, 1),
      });
      // The finished slices, and the one under way once it is wide enough to mean something.
      const moved = gas.width - s.anchor.width;
      const under: Slice[] = Math.abs(moved) > SLICE / 4 ? [{ from: s.anchor.width, to: gas.width, pressure: (gas.work - s.anchor.work) / moved }] : [];
      for (const q of [...s.slices, ...under]) {
        const x0 = plot.x(Math.min(q.from, q.to));
        const x1 = plot.x(Math.max(q.from, q.to));
        const y = plot.y(Math.max(0, q.pressure));
        ctx.fillStyle = INK.workSoft;
        ctx.fillRect(x0, y, x1 - x0, plot.y(0) - y);
        line(ctx, x0, y, x1, y, INK.measured, 2);
      }
      const adiabat: [number, number][] = [];
      const isotherm: [number, number][] = [];
      for (let i = 0; i <= 80; i++) {
        const w = MIN_WIDTH + ((MAX_WIDTH - MIN_WIDTH) * i) / 80;
        isotherm.push([w, f(w, s.t0)]);
        adiabat.push([w, f(w, slowAdiabatTemperature(gasSpec, s.t0, s.from, w))]);
      }
      drawCurve(ctx, plot, baths ? adiabat : isotherm, INK.muted, 1.25);
      drawCurve(ctx, plot, baths ? isotherm : adiabat, INK.exact, 2, [6, 4]);
      const p = livePressure(s);
      if (Number.isFinite(p)) {
        const y = clamp(plot.y(p), plot.top, plot.top + plot.height);
        disc(ctx, plot.x(gas.width), y, 6, INK.pressure);
      }
    },
    [tick, sized, baths, bathT],
  );

  const barsRef = useCanvas(
    (ctx, width) => {
      const max = Math.max(0.6 * gas.n, Math.abs(account.work), Math.abs(account.heat), Math.abs(account.change)) * 1.05;
      drawSignedBars(
        ctx,
        12,
        14,
        width - 24,
        [
          { name: 'work in, W', value: account.work, colour: INK.work },
          { name: 'heat in, Q', value: account.heat, colour: account.heat >= 0 ? INK.hot : INK.cold },
          { name: 'energy gained', value: account.change, colour: INK.energy },
        ],
        max,
        (v) => signed(v, 1),
      );
    },
    [tick],
  );

  const widthAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { scale, left } = boxLayout(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
    return (pointerPos(e)[0] - left) / scale;
  };
  const follow = (w: number) => {
    const sim = ref.current;
    if (!sim) return;
    sim.drive = { target: clamp(w, MIN_WIDTH, MAX_WIDTH), speed: DRAG_SPEED, squeeze: w < sim.gas.width };
    sim.pending = null;
  };
  const release = () => {
    dragging.current = false;
  };

  const lastRow = log[log.length - 1];
  return (
    <>
      <div className="grid md:grid-cols-[1.25fr_1fr]" style={{ background: INK.background }}>
        <div>
          <canvas
            ref={boxRef}
            className="h-[250px] w-full cursor-ew-resize touch-none sm:h-[300px]"
            role="img"
            aria-label={`${gas.n} discs in a box of area ${fixed(gas.width, 2)} closed by a piston. Drag the piston sideways to squeeze the gas or let it out.`}
            onPointerDown={(e) => {
              const w = widthAt(e);
              const { scale } = boxLayout(e.currentTarget.clientWidth, e.currentTarget.clientHeight);
              if (Math.abs(w - gas.width) * scale > 48) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              dragging.current = true;
              setRunning(true);
              follow(w);
            }}
            onPointerMove={(e) => {
              if (dragging.current) follow(widthAt(e));
            }}
            onPointerUp={release}
            onPointerCancel={release}
          />
          <canvas
            ref={barsRef}
            className="h-[92px] w-full"
            role="img"
            aria-label={`Energy account: work in ${fixed(account.work, 1)}, heat in ${fixed(account.heat, 1)}, energy gained ${fixed(account.change, 1)}`}
          />
        </div>
        <canvas
          ref={chartRef}
          className="h-[280px] w-full md:h-full"
          role="img"
          aria-label="Pressure on the piston against the area of the gas, with the curve predicted for a slow move"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => run(true)}>
            Squeeze to half
          </ActionButton>
          <ActionButton primary onClick={() => run(false)}>
            Let out to double
          </ActionButton>
          <SimButtons
            running={running}
            onToggle={() => setRunning((r) => !r)}
            onStep={() => advance(0.03)}
            onReset={() => {
              setLog([]);
              restart(WIDE);
            }}
          >
            <ToggleButton pressed={fast} onPressedChange={setFast}>
              Time ×3
            </ToggleButton>
          </SimButtons>
        </div>
        <div className="space-y-1 text-xs text-muted-foreground">
          <p>Speed of the piston for the two buttons (molecules move at about 1.25)</p>
          <OptionGroup options={SPEED_OPTIONS} value={speed} onValueChange={setSpeed} aria-label="Piston speed" />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Discs</span>
          <OptionGroup
            options={COUNTS}
            value={n}
            onValueChange={(count) => {
              setN(count);
              restart(WIDE, count);
            }}
            aria-label="Number of discs"
          />
          <ToggleButton pressed={sized} onPressedChange={setSized}>
            Prediction allows for the discs’ size
          </ToggleButton>
        </div>
        {baths && (
          <LabeledSlider
            label="Temperature of the walls (changing it starts a fresh account)"
            value={bathT}
            displayValue={`T = ${fixed(bathT, 2)}`}
            min={0.4}
            max={3}
            step={0.1}
            onValueChange={(t) => {
              setBathT(t);
              // The gas stays as it is, and heat flows until it matches the walls.
              const sim = ref.current;
              if (!sim) return;
              sim.gas.bath = { left: t, right: t, top: t, bottom: t };
              sim.start = openAccount(sim.gas);
              sim.from = sim.gas.width;
              sim.t0 = t;
              sim.drive = null;
              sim.pending = null;
              sim.slices = [];
              sim.anchor = { width: sim.gas.width, work: 0, direction: 0 };
              sim.recent = [{ t: sim.gas.t, impulse: 0 }];
              redraw();
            }}
          />
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={fixed(T, 3)} label="temperature, measured" />
          <DemoStat value={fixed(predictedT, 3)} label={baths ? 'temperature of the walls' : 'temperature if moved slowly'} tone="teal" />
          <DemoStat value={signed(account.work, 1)} label="work done on the gas" tone="amber" />
          <DemoStat value={signed(predictedWork, 1)} label="work if moved slowly" tone="teal" />
          {baths ? (
            <DemoStat value={signed(account.heat, 1)} label="heat into the gas" tone={account.heat >= 0 ? 'rose' : 'blue'} />
          ) : (
            <DemoStat value={fixed(T * gas.width, 3)} label={`T × area, measured (began at ${fixed(s.t0 * s.from, 2)})`} />
          )}
        </div>
        <DemoStat value={fixed(account.residual, 8)} label="ΔU − Q − W: energy gained, less heat in, less work in" tone="orange" />
        {log.length > 0 && (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs">
              <caption className="sr-only">Completed runs of the piston</caption>
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-1 pr-3 font-normal">run</th>
                  <th className="py-1 pr-3 font-normal">piston speed</th>
                  <th className="py-1 pr-3 font-normal">discs</th>
                  <th className="py-1 pr-3 font-normal">work on the gas</th>
                  <th className="py-1 pr-3 font-normal">if slow</th>
                  <th className="py-1 pr-3 font-normal">heat in</th>
                  <th className="py-1 font-normal">T after</th>
                </tr>
              </thead>
              <tbody className="font-mono tabular-nums">
                {log.map((row, i) => (
                  <tr key={i} className="border-t">
                    <td className="py-1 pr-3 font-sans">{row.squeeze ? 'squeeze 1.6 → 0.8' : 'let out 0.8 → 1.6'}</td>
                    <td className="py-1 pr-3">{row.speed}</td>
                    <td className="py-1 pr-3">{row.n}</td>
                    <td className="py-1 pr-3">{signed(row.work, 1)}</td>
                    <td className="py-1 pr-3">{signed(row.slowWork, 1)}</td>
                    <td className="py-1 pr-3">{baths ? signed(row.heat, 1) : '0'}</td>
                    <td className="py-1">{fixed(row.temperature, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <DemoCallout>
          {!baths &&
            (lastRow && lastRow.speed >= 1.5 ? (
              lastRow.squeeze ? (
                <>A fast squeeze meets a crowd piled up against the piston, so it takes more work than a slow one to reach the same area, and the gas ends up hotter. Nothing got in but work.</>
              ) : (
                <>The piston ran away before most of the molecules could catch it. They pushed it hardly at all, so the gas did almost no work and hardly cooled.</>
              )
            ) : (
              <>No heat can pass these walls, yet squeezing the gas warms it: molecules rebound faster from a wall that is coming towards them. Let it out slowly and they rebound slower, and it cools. Now try the same move at other speeds.</>
            ))}
          {baths && (
            <>The walls hold the temperature steady, so the gas gains no energy overall: in a slow squeeze, whatever work goes in comes straight out again as heat. The two bars are nearly equal and opposite, apart from the gas’s own flickering. Change the walls’ temperature with the piston still, and energy comes in as heat alone.</>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.work}>work in; the blocks’ area is the work</Key>
          <Key colour={INK.hot}>heat in</Key>
          <Key colour={INK.cold}>heat out</Key>
          <Key colour={INK.energy}>energy gained</Key>
          <Key colour={INK.measured}>pressure on the piston, slice by slice</Key>
          <Key colour={INK.pressure}>pressure just now</Key>
          <Key colour={INK.exact} dashed>
            predicted for a slow move{baths ? ', constant temperature' : ', insulated'}
          </Key>
          <Key colour={INK.muted}>{baths ? 'the insulated curve' : 'the constant-temperature curve'}</Key>
        </Legend>
        <DemoNote>
          The gas is flat: hard discs of radius 0.008 in a box of height 1, in the simulation’s own units with k = 1, so temperature is energy per
          disc and pressure is force per length of wall. In a flat gas T × area stays constant in a slow insulated move (γ = 2), so halving the area
          doubles T; argon in three dimensions would warm by a factor of 1.59 and nitrogen by 1.32. The discs’ size raises the prediction by a few per
          cent. Work counts as positive when it is done on the gas. Measured values scatter: by a few per cent with 200 discs, far more with 20. Collisions
          conserve energy to rounding, so ΔU = Q + W is checked here, not imposed. “Slow” is 0.08, a fifteenth of a typical molecular speed: not infinitely slow, so a squeeze still costs a few per cent more work than the prediction. While the piston moves it
          exchanges no heat. A very hot gas may run slower than real time.
        </DemoNote>
      </DemoControls>
    </>
  );
}
