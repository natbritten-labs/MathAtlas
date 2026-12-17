'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { WRAP_STAT, useLoop } from '@/components/CollatzConjecture/shared/chart';
import type { CircuitLayout } from '@/lib/computers/layout';
import { gateCount, type Bit } from '@/lib/computers/logic';
import { clockPulse, trafficLamps, trafficNext, trafficSim, trafficState, trafficStateName } from '@/lib/computers/sequential';
import { CircuitView } from '../shared/CircuitView';
import { INK } from '../shared/palette';

/**
 * A traffic-light controller as hardware: two flip-flops hold the state, a few gates compute the
 * next state from the state and the car sensor, and more gates decode the state into lamps. Every
 * tick is a real clock pulse on the gate-level simulator.
 */

const LAMP = { red: '#ef4444', yellow: '#facc15', green: '#22c55e' } as const;

/** State diagram positions: a square, in the order of the cycle. */
const NODE: Record<number, { x: number; y: number }> = { 0: { x: 70, y: 40 }, 1: { x: 210, y: 40 }, 3: { x: 210, y: 160 }, 2: { x: 70, y: 160 } };

/** A hand layout for the controller: next-state logic, the two flip-flops, then the lamp decoder. */
const LAYOUT: CircuitLayout = {
  C: { x: 0, y: 0 },
  CLK: { x: 2.35, y: 2.4 },
  or: { x: 1, y: 0 },
  n0: { x: 2, y: 0.1 },
  n1: { x: 2, y: 1.3 },
  s0: { x: 3, y: 0.4 },
  s1: { x: 3, y: 1.6 },
  // The inverters sit below the decoder so the state wires reach it without crossing a gate.
  ns1: { x: 4, y: 3.7 },
  ns0: { x: 4, y: 4.5 },
  mg: { x: 5, y: 0 },
  my: { x: 5, y: 1 },
  sg: { x: 5, y: 2 },
  sy: { x: 5, y: 3 },
  MG: { x: 6, y: 0 },
  MY: { x: 6, y: 1 },
  SG: { x: 6, y: 2 },
  SY: { x: 6, y: 3 },
};
const SHORT: Record<number, string> = { 0: 'main G', 1: 'main Y', 3: 'side G', 2: 'side Y' };
const bits = (s: number) => `${(s >> 1) & 1}${s & 1}`;

function Signal({ x, label, lit }: { x: number; label: string; lit: 'red' | 'yellow' | 'green' }) {
  return (
    <g>
      <rect x={x} y={14} width={34} height={92} rx={8} fill={INK.panelLight} stroke={INK.machineDim} />
      {(['red', 'yellow', 'green'] as const).map((c, i) => (
        <circle key={c} cx={x + 17} cy={30 + i * 30} r={11} fill={lit === c ? LAMP[c] : 'rgba(148, 163, 184, 0.15)'} />
      ))}
      <text x={x + 17} y={124} textAnchor="middle" fontSize={12} fill={INK.text}>
        {label}
      </text>
    </g>
  );
}

export function TrafficLightDemo() {
  const simRef = useRef<ReturnType<typeof trafficSim> | null>(null);
  if (!simRef.current) simRef.current = trafficSim();
  const sim = simRef.current;
  const [car, setCar] = useState<Bit>(0);
  const [ticks, setTicks] = useState(0);
  const [auto, setAuto] = useState(false);
  const [, setVersion] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const acc = useRef(0);

  const state = trafficState(sim) ?? 0;
  const next = trafficNext(state, car);
  const lamps = trafficLamps(state);

  const setSensor = (c: Bit) => {
    sim.apply({ C: c });
    setCar(c);
    setVersion((v) => v + 1);
  };

  const tick = () => {
    const before = trafficState(sim) ?? 0;
    clockPulse(sim);
    const after = trafficState(sim) ?? 0;
    // The waiting car drives off once the side road turns green.
    if (after === 3 && car) {
      sim.apply({ C: 0 });
      setCar(0);
    }
    setPrev(before);
    setTicks((n) => n + 1);
    setVersion((v) => v + 1);
  };

  useLoop(frameRef, auto, (dt) => {
    acc.current += dt;
    if (acc.current >= 0.9) {
      acc.current = 0;
      tick();
    }
  });

  const reset = () => {
    simRef.current = trafficSim();
    setCar(0);
    setTicks(0);
    setPrev(null);
    setAuto(false);
    setVersion((v) => v + 1);
  };

  const s1 = (state >> 1) & 1;
  const s0 = state & 1;
  let why: string;
  if (state === 0)
    why = car
      ? `n0 = NOT s1 AND (s0 OR C) = 1 AND (0 OR 1) = 1, so the next state is 01, main yellow. Tick to move on.`
      : `n0 = NOT s1 AND (s0 OR C) = 1 AND (0 OR 0) = 0 and n1 = s0 = 0, so the next state is 00 again: main green holds for as long as nobody waits on the side road. Put a car there.`;
  else if (state === 1) why = `n1 = s0 = 1 and n0 = NOT s1 AND (s0 OR C) = 1, so the next state is 11, side green, whatever the sensor says.`;
  else if (state === 3) why = `n1 = s0 = 1 and n0 = NOT s1 AND … = 0, since s1 is 1: the next state is 10, side yellow.`;
  else why = `n1 = s0 = 0 and n0 = 0, so the next state is 00 and the main road gets its green back.`;

  return (
    <DemoFrame>
      <div ref={frameRef} className="space-y-3 p-3" style={{ background: INK.background }}>
        <div className="flex flex-wrap items-start justify-center gap-4">
          <svg width={150} height={150} viewBox="0 0 150 150" role="img" aria-label={`Main road ${lamps.main}, side road ${lamps.side}`} style={{ fontFamily: 'ui-monospace, monospace' }}>
            <Signal x={16} label="main" lit={lamps.main} />
            <Signal x={88} label="side" lit={lamps.side} />
            <text x={105} y={144} textAnchor="middle" fontSize={12} fill={car ? INK.one : INK.dim}>
              {car ? 'car waiting' : 'no car'}
            </text>
          </svg>
          <svg width={270} height={210} viewBox="0 0 270 210" role="img" aria-label={`State diagram, now in state ${bits(state)}`} style={{ fontFamily: 'ui-monospace, monospace' }}>
            <defs>
              <marker id="tl-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto">
                <path d="M 0 0 L 8 4 L 0 8 Z" fill={INK.machine} />
              </marker>
            </defs>
            {[
              [0, 1, 'C = 1'],
              [1, 3, ''],
              [3, 2, ''],
              [2, 0, ''],
            ].map(([a, b, label]) => {
              const p = NODE[a as number];
              const q = NODE[b as number];
              const dx = q.x - p.x;
              const dy = q.y - p.y;
              const len = Math.hypot(dx, dy);
              const ux = dx / len;
              const uy = dy / len;
              const taking = state === a && next === b;
              return (
                <g key={`${a}${b}`}>
                  <line
                    x1={p.x + ux * 30}
                    y1={p.y + uy * 30}
                    x2={q.x - ux * 32}
                    y2={q.y - uy * 32}
                    stroke={taking ? INK.one : INK.machine}
                    strokeWidth={taking ? 2.6 : 1.5}
                    markerEnd="url(#tl-arrow)"
                  />
                  {label && (
                    <text x={(p.x + q.x) / 2} y={p.y - 8} textAnchor="middle" fontSize={12} fill={INK.dim}>
                      {label}
                    </text>
                  )}
                </g>
              );
            })}
            <path d="M 43 30 C 8 14, 8 66, 43 50" fill="none" stroke={state === 0 && next === 0 ? INK.one : INK.machine} strokeWidth={state === 0 && next === 0 ? 2.6 : 1.5} markerEnd="url(#tl-arrow)" />
            <text x={2} y={84} fontSize={12} fill={INK.dim}>
              C = 0
            </text>
            {[0, 1, 3, 2].map((s) => {
              const p = NODE[s];
              const here = s === state;
              const l = trafficLamps(s);
              return (
                <g key={s}>
                  <circle cx={p.x} cy={p.y} r={28} fill={here ? 'rgba(250, 204, 21, 0.18)' : INK.panel} stroke={here ? INK.one : INK.machineDim} strokeWidth={here ? 2.4 : 1.5} />
                  <text x={p.x} y={p.y - 3} textAnchor="middle" fontSize={13} fill={INK.text} fontWeight={700}>
                    {bits(s)}
                  </text>
                  <text x={p.x} y={p.y + 13} textAnchor="middle" fontSize={11} fill={l.main === 'red' ? LAMP[l.side] : LAMP[l.main]}>
                    {SHORT[s]}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
        {/* Seven columns of gates need about 600px; narrower screens scroll the diagram sideways. */}
        <div className="overflow-x-auto" tabIndex={0} aria-label="Controller circuit, scrolls sideways on narrow screens">
          <CircuitView className="min-w-[600px]" circuit={sim.circuit} layout={LAYOUT} value={(id) => sim.get(id)} label="The controller's gates and flip-flops" rowHeight={46} showValues feedbackLanes />
        </div>
        <div className="overflow-x-auto">
          <table className="mx-auto font-mono text-xs" aria-label="Next-state table">
            <thead>
              <tr style={{ color: INK.dim }}>
                <th className="px-2">s1 s0</th>
                <th className="px-2">C</th>
                <th className="px-2">n1 n0</th>
                <th className="px-2 text-left">state</th>
              </tr>
            </thead>
            <tbody>
              {[0, 1, 3, 2].flatMap((s) =>
                ([0, 1] as const).map((c) => {
                  const here = s === state && c === car;
                  return (
                    <tr key={`${s}${c}`} style={{ background: here ? 'rgba(250, 204, 21, 0.16)' : undefined, color: here ? INK.text : INK.dim }}>
                      <td className="px-2 text-center">{bits(s).split('').join(' ')}</td>
                      <td className="px-2 text-center">{c}</td>
                      <td className="px-2 text-center">{bits(trafficNext(s, c)).split('').join(' ')}</td>
                      <td className="px-2">
                        {trafficStateName(s)} → {trafficStateName(trafficNext(s, c))}
                      </td>
                    </tr>
                  );
                }),
              )}
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={tick}>
            Tick the clock
          </ActionButton>
          <ToggleButton pressed={car === 1} onPressedChange={(p) => setSensor(p ? 1 : 0)}>
            Car waiting on the side road
          </ToggleButton>
          <ToggleButton pressed={auto} onPressedChange={setAuto}>
            Run the clock
          </ToggleButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${s1}${s0}`} label="state bits s1 s0" />
          <DemoStat value={trafficStateName(state)} label="state" className={WRAP_STAT} />
          <DemoStat value={ticks} label="clock ticks" />
        </div>
        <DemoCallout>
          {prev !== null && prev !== state ? `The last tick moved the machine from ${trafficStateName(prev)} to ${trafficStateName(state)}. ` : prev !== null ? 'The last tick left the state unchanged. ' : ''}
          Now in <strong>{trafficStateName(state)}</strong> with the sensor at C = {car}: {why}
        </DemoCallout>
        <DemoNote>
          {gateCount(sim.circuit)} gates and flip-flops in all. The lamps are a function of the state alone (a Moore machine). When the side road turns green, its waiting car drives
          off and the sensor clears.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
