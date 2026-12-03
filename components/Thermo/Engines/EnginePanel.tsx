'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { fixed, niceTicks, plusMinus } from '@/components/QFT/Vacuum/plot';
import {
  ENGINE_DISCS,
  ENGINE_MIN,
  ENGINE_RADIUS,
  advanceRunner,
  adiabaticTemperature,
  carnotEfficiency,
  clearAccounts,
  createParticleEngine,
  createRunner,
  discPressure,
  energyGained,
  loadStrokes,
  measureCycles,
  planCycle,
  planOneReservoir,
  planPeriod,
  pressureFromImpulse,
  runnerPhase,
  setContact,
  stepEngine,
  wallImpulse,
  type Contact,
  type CycleRecord,
  type ParticleEngine,
  type Runner,
} from '@/lib/thermo/cycles';
import { temperatureOf } from '@/lib/thermo/gas';
import { INK, disc, drawAxes, drawCurve, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend, clamp } from '../shared/ui';
import { cylinderLayout, drawAccountBars, drawCylinder, engineWallColour, useFrames, useRedraw } from './shared';

/**
 * An engine made of the simulated gas. Either the reader moves the piston and
 * touches the walls to a reservoir, or a guided cycle does, with its slow-limit
 * loop drawn underneath and the heats and work added up from the collisions.
 */

type Mode = 'manual' | 'carnot' | 'stirling' | 'one';

const MODES: { value: Mode; label: string }[] = [
  { value: 'carnot', label: 'Carnot’s four strokes' },
  { value: 'stirling', label: 'Stirling-like loop' },
  { value: 'one', label: 'One reservoir only' },
  { value: 'manual', label: 'Drive it yourself' },
];

const COLD = 1;
const LONGEST = 2.6;
const SHORTEST = 0.4;
const START_ONE = 0.8;
/** Simulated time per second of watching, guided and by hand. */
const RATE = 4;
const HAND_RATE = 1.6;
const PHASES = 72;

interface TracePoint {
  width: number;
  pressure: number;
  contact: Contact;
}

interface Session {
  engine: ParticleEngine;
  runner: Runner | null;
  trace: TracePoint[];
  /** Impulse and time gathered towards the next trace point. */
  impulse: number;
  time: number;
  seen: number;
  /** Impulse, time and length by phase of the cycle, over completed cycles. */
  bins: { impulse: number; time: number; width: number }[];
  startWidth: number;
  startT: number;
  travelled: number;
  closed: boolean;
  seed: number;
}

export function EnginePanel() {
  const [mode, setMode] = useState<Mode>('carnot');
  const [hot, setHot] = useState(2);
  const [speed, setSpeed] = useState(0.08);
  const [discs, setDiscs] = useState(ENGINE_DISCS);
  const [running, setRunning] = useState(true);
  const [fast, setFast] = useState(false);
  const [byHand, setByHand] = useState<Contact>('insulated');
  const [tick, redraw] = useRedraw();

  const guided = mode === 'carnot' || mode === 'stirling';
  const plan = useMemo(
    () => (guided ? planCycle(mode as 'carnot' | 'stirling', { n: discs, radius: ENGINE_RADIUS, hot, cold: COLD, speed }) : null),
    [guided, mode, hot, speed, discs],
  );

  const begin = (): Session => {
    const width = plan ? plan.width : START_ONE;
    const engine = createParticleEngine({ n: discs, hot, cold: COLD, width, temperature: hot, seed: 7 });
    const runner = plan
      ? createRunner(engine, plan.strokes)
      : mode === 'one'
        ? createRunner(engine, planOneReservoir(1, START_ONE, speed, COLD))
        : null;
    if (mode === 'manual') setContact(engine, byHand);
    return {
      engine,
      runner,
      trace: [],
      impulse: 0,
      time: 0,
      seen: 0,
      bins: Array.from({ length: PHASES }, () => ({ impulse: 0, time: 0, width: 0 })),
      startWidth: width,
      startT: hot,
      travelled: 0,
      closed: false,
      seed: 1,
    };
  };
  const session = useRef<Session | null>(null);
  if (session.current === null) session.current = begin();
  const target = useRef<number | null>(null);
  /** Set when the reader takes the piston over, so that the gas is kept as it is. */
  const keep = useRef(false);
  const restart = () => {
    target.current = null;
    session.current = begin();
    redraw();
  };
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (keep.current) {
      keep.current = false;
      return;
    }
    restart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, hot, speed, discs]);

  const startCounting = () => {
    const s = session.current!;
    clearAccounts(s.engine);
    s.trace = [];
    s.startWidth = s.engine.gas.width;
    s.startT = temperatureOf(s.engine.gas);
    s.travelled = 0;
    s.closed = false;
    redraw();
  };

  const advance = (dt: number) => {
    const s = session.current!;
    const { engine, runner } = s;
    const { gas } = engine;
    const total = dt * (runner ? RATE * (fast ? 4 : 1) : HAND_RATE);
    const began = performance.now();
    // Short slices, so that the pressure is read at many points of a stroke.
    const slices = Math.max(1, Math.ceil(total / 0.05));
    const h = total / slices;
    // On a slow machine, run slower rather than drop frames.
    for (let i = 0; i < slices && performance.now() - began < 12; i++) {
      const before = wallImpulse(gas);
      if (runner) {
        const phase = runnerPhase(runner);
        const opened = runner.records.length;
        if (advanceRunner(runner, h) && mode === 'one') {
          s.seed++;
          loadStrokes(runner, planOneReservoir(s.seed, START_ONE, speed, COLD));
          s.trace = s.trace.slice(-4);
        }
        // The first cycle starts from a made-up gas, so it is left out of the averages.
        if (guided && opened >= 1) {
          const bin = s.bins[Math.min(PHASES - 1, Math.floor(phase * PHASES))];
          bin.impulse += wallImpulse(gas) - before;
          bin.time += h;
          bin.width += gas.width * h;
        }
      } else {
        const wanted = target.current ?? gas.width;
        const v = clamp((wanted - gas.width) / 0.12, -1.2, 1.2);
        stepEngine(engine, h, Math.abs(v) < 0.004 ? 0 : v);
        s.travelled += Math.abs(v) * h;
        if (!s.closed && s.travelled > 0.6) {
          s.closed =
            Math.abs(gas.width - s.startWidth) < 0.04 && Math.abs(temperatureOf(gas) / s.startT - 1) < 0.08;
        } else if (s.closed && Math.abs(gas.width - s.startWidth) > 0.12) {
          s.closed = false;
        }
      }
      s.impulse += wallImpulse(gas) - before;
      s.time += h;
      s.seen += h;
      const window = runner ? clamp(planPeriod(runner.strokes) / 60, 0.2, 1) : 0.35;
      if (s.time >= window) {
        s.trace.push({ width: gas.width, pressure: pressureFromImpulse(gas, s.impulse, s.time), contact: engine.contact });
        if (s.trace.length > 260) s.trace.shift();
        s.impulse = 0;
        s.time = 0;
      }
    }
    redraw();
  };
  useFrames(advance, running);

  const s = session.current;
  const { engine, runner } = s;
  const { gas } = engine;
  const n = gas.n;
  const T = temperatureOf(gas);
  const records: CycleRecord[] = runner ? runner.records : [];
  const settled = guided ? records.slice(1) : records;
  const measured = measureCycles(settled);
  const limit = carnotEfficiency(hot, COLD);
  const predicted = plan ? plan.work / plan.heatHot : limit;
  const stroke = runner ? runner.strokes[runner.index] : null;

  const takeOver = () => {
    if (mode === 'manual') return;
    keep.current = true;
    session.current!.runner = null;
    setByHand(session.current!.engine.contact);
    setMode('manual');
    startCounting();
  };
  const touch = (contact: Contact) => {
    takeOver();
    setByHand(contact);
    setContact(session.current!.engine, contact);
    setRunning(true);
    redraw();
  };

  const gasRef = useCanvas(
    (ctx, width, height) => {
      const l = cylinderLayout(width, height, LONGEST);
      drawCylinder(ctx, engine, l, Math.sqrt(1.5), LONGEST);
      const where = engine.contact === 'hot' ? 'walls touching the hot reservoir' : engine.contact === 'cold' ? 'walls touching the cold reservoir' : 'walls insulated';
      label(ctx, stroke ? stroke.name : where, 12, 12, engine.contact === 'insulated' ? INK.text : engineWallColour(engine.contact));
      label(ctx, `gas at T = ${fixed(T, 2)}`, width - 10, 12, INK.energy, 'right');
      label(ctx, 'drag the piston', width - 10, height - 12, INK.dim, 'right');
    },
    [tick, mode, hot, discs],
  );

  const planeRef = useCanvas(
    (ctx, width, height) => {
      const g = { n, radius: ENGINE_RADIUS };
      let top = plan ? Math.max(...plan.loop.map((p) => p.pressure)) : discPressure(g, ENGINE_MIN, hot);
      for (const p of s.trace) top = Math.max(top, Math.min(p.pressure, 3 * top));
      const high = (1.08 * top) / n;
      const plot = makePlot(width, height, [0.3, LONGEST], [0, high], { left: 48, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, [0.5, 1, 1.5, 2, 2.5], niceTicks(0, high, 4), {
        xLabel: 'area of the box',
        yLabel: 'pressure ÷ number of discs',
        fmtY: (v) => fixed(v, 1),
      });
      const sweep = (f: (w: number) => number): [number, number][] =>
        Array.from({ length: 80 }, (_, i) => {
          const w = 0.32 + ((LONGEST - 0.32) * i) / 79;
          return [w, f(w) / n];
        });
      drawCurve(ctx, plot, sweep((w) => discPressure(g, w, hot)), 'rgba(251, 113, 133, 0.45)', 1.25, [3, 4]);
      if (mode !== 'one') drawCurve(ctx, plot, sweep((w) => discPressure(g, w, COLD)), 'rgba(56, 189, 248, 0.45)', 1.25, [3, 4]);
      if (plan) {
        drawCurve(ctx, plot, [...plan.loop, plan.loop[0]].map((p) => [p.width, p.pressure / n]), INK.exact, 1.75, [6, 4]);
      } else if (engine.contact === 'insulated') {
        drawCurve(ctx, plot, sweep((w) => discPressure(g, w, adiabaticTemperature(g, gas.width, w, T))), INK.exact, 1.25, [6, 4]);
      }
      // The raw trace, coloured by what the walls are touching, fading with age.
      for (let i = 1; i < s.trace.length; i++) {
        const a = s.trace[i - 1];
        const b = s.trace[i];
        ctx.globalAlpha = guided && settled.length > 0 ? 0.12 + (0.3 * i) / s.trace.length : 0.25 + (0.7 * i) / s.trace.length;
        drawCurve(
          ctx,
          plot,
          [
            [a.width, a.pressure / n],
            [b.width, b.pressure / n],
          ],
          b.contact === 'insulated' ? INK.dim : engineWallColour(b.contact),
          1.75,
        );
      }
      ctx.globalAlpha = 1;
      if (guided && settled.length > 0) {
        const mean: [number, number][] = s.bins
          .filter((b) => b.time > 0)
          .map((b) => [b.width / b.time, pressureFromImpulse({ ...gas, width: b.width / b.time }, b.impulse, b.time) / n]);
        if (mean.length > 3) drawCurve(ctx, plot, [...mean, mean[0]], INK.measured, 2.25);
      }
      if (mode === 'manual') {
        const x = plot.x(s.startWidth);
        const y = plot.y(discPressure(g, s.startWidth, s.startT) / n);
        ctx.strokeStyle = INK.other;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, 2 * Math.PI);
        ctx.stroke();
        label(ctx, 'start', x + 10, y - 8, INK.other);
      }
      const now = s.trace[s.trace.length - 1];
      disc(ctx, plot.x(gas.width), plot.y((now ? now.pressure : discPressure(g, gas.width, T)) / n), 5, INK.pressure);
    },
    [tick, mode, hot, speed, discs],
  );

  // Account: this cycle so far when guided, since the count began when driving by hand.
  const open = runner ? runner.opened : { fromHot: 0, toCold: 0, work: 0 };
  const now = {
    fromHot: (engine.fromHot - open.fromHot) / n,
    toCold: (engine.toCold - open.toCold) / n,
    work: (engine.work - open.work) / n,
  };
  const barsRef = useCanvas(
    (ctx, width) => {
      const rows = [
        { name: 'heat from hot', value: now.fromHot, text: fixed(now.fromHot, 2), colour: INK.hot },
        { name: 'heat to cold', value: now.toCold, text: fixed(now.toCold, 2), colour: INK.cold },
        { name: 'net work out', value: now.work, text: fixed(now.work, 2), colour: INK.work },
        {
          name: 'energy gained',
          value: now.fromHot - now.toCold - now.work,
          text: fixed(now.fromHot - now.toCold - now.work, 2),
          colour: INK.energy,
        },
      ];
      drawAccountBars(ctx, 12, 6, width - 24, rows, 1.4 * hot);
    },
    [tick, mode, hot],
  );

  const dragging = useRef(false);
  const lengthAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px] = pointerPos(e);
    const l = cylinderLayout(e.currentTarget.clientWidth, e.currentTarget.clientHeight, LONGEST);
    return clamp((px - l.x0 - 20) / l.scale, SHORTEST, LONGEST);
  };

  const unfinished = mode === 'manual' && !s.closed;
  return (
    <div>
      <div className="grid lg:grid-cols-2" style={{ background: INK.background }}>
        <div className="min-w-0">
          <canvas
            ref={gasRef}
            className="h-[230px] w-full cursor-ew-resize touch-none sm:h-[270px]"
            role="img"
            aria-label={`${n} discs in a cylinder with a movable piston, at temperature ${fixed(T, 1)}; walls ${engine.contact === 'insulated' ? 'insulated' : `touching the ${engine.contact} reservoir`}. Drag sideways to move the piston.`}
            onPointerDown={(e) => {
              // In a guided run only the piston itself can be grabbed.
              const [px] = pointerPos(e);
              const l = cylinderLayout(e.currentTarget.clientWidth, e.currentTarget.clientHeight, LONGEST);
              const grip = l.x0 + session.current!.engine.gas.width * l.scale + 20;
              if (mode !== 'manual' && Math.abs(px - grip) > 60) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              dragging.current = true;
              takeOver();
              target.current = lengthAt(e);
              setRunning(true);
            }}
            onPointerMove={(e) => {
              if (dragging.current) target.current = lengthAt(e);
            }}
            onPointerUp={() => {
              dragging.current = false;
            }}
            onPointerCancel={() => {
              dragging.current = false;
            }}
          />
          <canvas ref={barsRef} className="h-[108px] w-full" role="img" aria-label="Running account of heat from the hot reservoir, heat to the cold reservoir, net work and energy gained, per disc" />
        </div>
        <canvas
          ref={planeRef}
          className="h-[300px] w-full lg:h-full lg:min-h-[340px]"
          role="img"
          aria-label="Pressure against area: the measured loop of the engine over its slow-limit prediction"
        />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="What the walls touch">
          <ActionButton onClick={() => touch('hot')} tone="rose" primary={engine.contact === 'hot'} size="default" className="h-auto whitespace-normal py-2">
            Touch hot
          </ActionButton>
          <ActionButton onClick={() => touch('insulated')} primary={engine.contact === 'insulated'} tone="indigo" size="default" className="h-auto whitespace-normal py-2">
            Insulate
          </ActionButton>
          <ActionButton onClick={() => touch('cold')} tone="blue" primary={engine.contact === 'cold'} size="default" className="h-auto whitespace-normal py-2">
            Touch cold
          </ActionButton>
        </div>
        <OptionGroup
          options={MODES}
          value={mode}
          onValueChange={(m) => {
            setMode(m);
            setRunning(true);
          }}
          aria-label="Who drives the engine"
        />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setRunning((r) => !r)} primary={!running}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => advance(0.05)} disabled={running}>
            Step
          </ActionButton>
          <ActionButton onClick={restart}>Reset</ActionButton>
          {mode === 'manual' ? (
            <ActionButton onClick={startCounting}>Start counting here</ActionButton>
          ) : (
            <ToggleButton pressed={fast} onPressedChange={setFast}>
              Fast forward 4×
            </ToggleButton>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Hot temperature (cold is 1)"
            value={hot}
            displayValue={`${fixed(hot, 2)}  (if cold is 300 K, ${fixed(300 * hot, 0)} K)`}
            min={1.2}
            max={2.4}
            step={0.05}
            tone="rose"
            onValueChange={setHot}
          />
          <LabeledSlider
            label="Piston speed ÷ thermal speed"
            value={speed}
            displayValue={fixed(speed, 2)}
            min={0.03}
            max={0.6}
            step={0.01}
            disabled={mode === 'manual'}
            onValueChange={setSpeed}
          />
          <div>
            <div className="mb-1 text-xs text-muted-foreground">Number of discs</div>
            <OptionGroup
              options={[
                { value: 40, label: '40' },
                { value: ENGINE_DISCS, label: String(ENGINE_DISCS) },
                { value: 400, label: '400' },
              ]}
              value={discs}
              onValueChange={setDiscs}
              aria-label="Number of discs"
            />
          </div>
        </div>
        {guided && plan && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat
                value={settled.length > 0 ? `${fixed(measured.work / n, 2)}` : '—'}
                label={`net work per disc per cycle, average of ${settled.length} (slow limit ${fixed(plan.work / n, 2)})`}
                tone="amber"
              />
              <DemoStat
                value={settled.length > 0 ? `${fixed(measured.heatIn / n, 2)}` : '—'}
                label={`heat from hot per disc per cycle (slow limit ${fixed(plan.heatHot / n, 2)})`}
                tone="rose"
              />
              <DemoStat
                value={measured.work > 0 && measured.heatIn > 0 ? (settled.length > 1 ? plusMinus(measured.efficiency, measured.error, 2) : fixed(measured.efficiency, 2)) : settled.length > 0 ? 'no net work' : '—'}
                label="measured efficiency, work ÷ heat from hot"
              />
              <DemoStat
                value={fixed(predicted, 3)}
                label={mode === 'carnot' ? 'slow limit: 1 − T_c/T_h' : `slow limit of this loop (Carnot: ${fixed(limit, 3)})`}
                tone="teal"
              />
            </div>
            <DemoCallout>
              {settled.length === 0
                ? 'The first cycle starts from a freshly made gas, so counting begins with the second. The dashed loop is what an infinitely slow piston would trace.'
                : measured.work <= 0
                  ? 'At this speed the engine swallows work: the gas is always behind, too cool while it expands and too warm while it is squeezed, and the loop has turned inside out.'
                  : `The measured loop sits inside the dashed one. While it expands the gas is a little cooler than the hot reservoir, and while it is squeezed a little warmer than the cold one, so it pushes less and resists more. Slow the piston and the gap closes; few discs make each cycle’s work scatter.`}
            </DemoCallout>
          </>
        )}
        {mode === 'one' && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={records.length} label="random loops completed" />
              <DemoStat
                value={records.length > 1 ? plusMinus(measured.work / n, deviation(records.map((r) => r.work / n)) / Math.sqrt(records.length), 2) : records.length === 1 ? fixed(measured.work / n, 2) : '—'}
                label="average net work out per disc (± standard error)"
                tone="amber"
                alarming={records.length > 0}
              />
              <DemoStat value={records.length > 0 ? fixed(Math.max(...records.map((r) => r.work / n)), 2) : '—'} label="best loop so far" tone="amber" />
              <DemoStat value={records.filter((r) => r.work > 0).length} label="loops that gave work" />
            </div>
            <DemoCallout>
              Each loop moves the piston to random places, touching the hot reservoir or insulated at random, and ends
              where it began. With only one temperature to work with, the piston puts work in, loop after loop, and the
              gas passes it to the reservoir as heat. Nothing in the collisions forbids a lucky
              loop, and with 40 discs one turns up now and then. The average over many loops does not come out ahead.
            </DemoCallout>
          </>
        )}
        {mode === 'manual' && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <DemoStat value={fixed(now.work, 2)} label="net work out per disc" tone="amber" alarming={s.closed && now.work < 0} />
              <DemoStat value={fixed(now.fromHot, 2)} label="heat taken from hot per disc" tone="rose" />
              <DemoStat
                value={now.work > 0 && now.fromHot > 0 && s.closed ? fixed(now.work / now.fromHot, 2) : '—'}
                label={unfinished ? 'efficiency (close the loop first)' : 'efficiency, work ÷ heat from hot'}
              />
              <DemoStat value={fixed(limit, 3)} label="Carnot’s limit, 1 − T_c/T_h" tone="teal" />
            </div>
            <DemoCallout>
              {s.closed
                ? now.work > 0
                  ? `Loop closed, with ${fixed(now.work, 2)} of work per disc to the good. One loop is a small sample: its efficiency scatters from try to try.`
                  : 'Loop closed, and you put in more work than you got out. Expand while it is hot, squeeze while it is cold.'
                : `To get work: let the gas push the piston out while it is hot, then cool it before you push back. The books only count once the gas is back at the ring, with the same area and temperature (now ${fixed(gas.width, 2)} and ${fixed(T, 2)}, ring ${fixed(s.startWidth, 2)} and ${fixed(s.startT, 2)}).`}{' '}
              Energy gained by the gas: {fixed(energyGained(engine) / n, 2)} per disc.
            </DemoCallout>
          </>
        )}
        <Legend>
          <Key colour={INK.exact} dashed>
            {guided ? 'slow-limit loop' : 'insulated curve through this point'}
          </Key>
          {guided && <Key colour={INK.measured}>measured loop, averaged</Key>}
          <Key colour={INK.hot}>touching hot</Key>
          {mode !== 'one' && <Key colour={INK.cold}>touching cold</Key>}
          <Key colour={INK.dim}>insulated</Key>
          <Key colour={INK.pressure}>now</Key>
        </Legend>
      </DemoControls>
    </div>
  );
}

function deviation(values: number[]): number {
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, values.length - 1));
}
