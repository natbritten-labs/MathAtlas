'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { type Gas, createGas, kineticEnergy, stepGas, temperatureOf } from '@/lib/thermo/gas';
import { type ContactRig, WALL_THICKNESS, joinBodies, separateBodies, stepContact } from '@/lib/thermo/kinetic';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { type Frame, boxcar, drawBox, drawDiscs, line, useGasLoop, useVisible } from './shared';

/**
 * The zeroth law: bodies A and C are each brought to the temperature of B, and
 * then touched to each other. B's outer walls are a heat bath, so it stays put.
 */

const WIDTH = 0.55;
const GAP = 0.16;
type Touch = 'none' | 'BA' | 'BC' | 'AC';
const TOUCHES: { value: Touch; label: string }[] = [
  { value: 'none', label: 'All apart' },
  { value: 'BA', label: 'B touches A' },
  { value: 'BC', label: 'B touches C' },
  { value: 'AC', label: 'A touches C' },
];
const STAGE = 36;
const SAMPLE = 0.1;
const SMOOTH = 30;
const COLOUR = { A: INK.hot, B: INK.other, C: INK.cold };
type Body = keyof typeof COLOUR;

/** The order in which the bodies stand: the touching pair first, in the order of its name. */
const ORDER: Record<Touch, Body[]> = { none: ['B', 'A', 'C'], BA: ['B', 'A', 'C'], BC: ['B', 'C', 'A'], AC: ['A', 'C', 'B'] };

function holdB(gas: Gas, t: number): void {
  gas.bath = { left: t, right: t, top: t, bottom: t };
}

function makeSim(tA: number, tB: number, tC: number, seed: number) {
  const body = (n: number, mass: number, radius: number, temperature: number, k: number) =>
    createGas({ n, width: WIDTH, height: 1, radius, temperature, mass, seed: seed + k });
  const bodies: Record<Body, Gas> = {
    A: body(60, 1, 0.011, tA, 0),
    B: body(60, 2, 0.012, tB, 1),
    C: body(60, 8, 0.016, tC, 2),
  };
  holdB(bodies.B, tB);
  return {
    bodies,
    rig: null as ContactRig | null,
    touch: 'none' as Touch,
    t: 0,
    next: 0,
    record: { t: [] as number[], A: [] as number[], B: [] as number[], C: [] as number[] },
    changes: [] as { t: number; touch: Touch }[],
    /** Energies of A and C when the present contact began. */
    began: { t: 0, A: 0, C: 0 },
    /** Times at which the remaining stages of the automatic run begin. */
    plan: [] as { at: number; touch: Touch }[],
  };
}
type Sim = ReturnType<typeof makeSim>;

function pickOf(sim: Sim, body: Body): { gas: Gas; pick?: (i: number) => boolean } {
  const { rig, touch } = sim;
  const index = ORDER[touch].indexOf(body);
  if (rig && index < 2) return { gas: rig.gas, pick: (i) => rig.gas.kind[i] === index };
  return { gas: sim.bodies[body] };
}

const readT = (sim: Sim, body: Body) => {
  const { gas, pick } = pickOf(sim, body);
  return temperatureOf(gas, pick);
};
const readE = (sim: Sim, body: Body) => {
  const { gas, pick } = pickOf(sim, body);
  return kineticEnergy(gas, pick);
};

function setTouch(sim: Sim, touch: Touch): void {
  if (sim.rig) {
    const [first, second] = ORDER[sim.touch];
    separateBodies(sim.rig, sim.bodies[first], sim.bodies[second]);
    sim.rig = null;
  }
  sim.touch = touch;
  if (touch !== 'none') {
    const [first, second] = ORDER[touch];
    sim.rig = joinBodies(sim.bodies[first], sim.bodies[second], 'conducting', 2);
  }
  sim.changes.push({ t: sim.t, touch });
  sim.began = { t: sim.t, A: readE(sim, 'A'), C: readE(sim, 'C') };
}

export function ZerothPanel() {
  const [tA, setTA] = useState(2);
  const [tB, setTB] = useState(1);
  const [tC, setTC] = useState(0.4);
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(2);
  const [visible, watch] = useVisible();
  const seed = useRef(41);
  const ref = useRef<Sim | null>(null);
  ref.current ??= makeSim(tA, tB, tC, seed.current);
  const s = ref.current;

  const step = (h: number) => {
    if (s.rig) stepContact(s.rig, h);
    for (const body of ['A', 'B', 'C'] as const) {
      if (!s.rig || ORDER[s.touch].indexOf(body) === 2) stepGas(s.bodies[body], h);
    }
    s.t += h;
    if (s.plan.length > 0 && s.t >= s.plan[0].at) {
      setTouch(s, s.plan[0].touch);
      s.plan.shift();
    }
    if (s.t < s.next) return;
    s.next = s.t + SAMPLE * (1 - 1e-9);
    s.record.t.push(s.t);
    for (const body of ['A', 'B', 'C'] as const) s.record[body].push(readT(s, body));
    if (s.record.t.length > 2400) for (const list of Object.values(s.record)) list.splice(0, 200);
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, speed);

  const rebuild = (a: number, b: number, c: number) => {
    seed.current += 3;
    ref.current = makeSim(a, b, c, seed.current);
    redraw();
  };
  const choose = (touch: Touch) => {
    s.plan = [];
    if (touch !== s.touch) setTouch(s, touch);
    setRunning(true);
    redraw();
  };
  const runAll = () => {
    seed.current += 3;
    ref.current = makeSim(tA, tB, tC, seed.current);
    ref.current.plan = [
      { at: 1, touch: 'BA' },
      { at: 1 + STAGE, touch: 'BC' },
      { at: 1 + 2 * STAGE, touch: 'AC' },
      { at: 1 + 3 * STAGE, touch: 'none' },
    ];
    setRunning(true);
    redraw();
  };

  const last = s.record.t.length - 1;
  const mean = (body: Body) => (last >= 0 ? boxcar(s.record[body], last, SMOOTH) : readT(s, body));
  const gained = { A: readE(s, 'A') - s.began.A, C: readE(s, 'C') - s.began.C };
  // At equal temperatures the energy of a 60-disc body still wanders by about kT√60.
  const wander = Math.sqrt(60) * tB;

  const sceneRef = useCanvas(
    (ctx, w, h) => {
      const order = ORDER[s.touch];
      const total = 3 * WIDTH + (s.rig ? WALL_THICKNESS + GAP : 2 * GAP);
      const scale = Math.min((w - 16) / total, h - 36);
      let x = (w - total * scale) / 2;
      const y = 24 + scale;
      order.forEach((body, k) => {
        const frame: Frame = { x, y, scale };
        if (!s.rig || k === 2) {
          drawDiscs(ctx, s.bodies[body], frame, 1.6);
          drawBox(ctx, frame, 0, WIDTH, 1, COLOUR[body]);
        } else {
          drawBox(ctx, { ...frame }, 0, WIDTH, 1, COLOUR[body]);
        }
        label(ctx, `${body}: ${fixed(mean(body), 2)}`, x + (WIDTH * scale) / 2, 12, COLOUR[body], 'center');
        if (s.rig && k === 0) {
          drawDiscs(ctx, s.rig.gas, frame, 1.6);
          x += (WIDTH + WALL_THICKNESS) * scale;
        } else {
          x += (WIDTH + GAP) * scale;
        }
      });
    },
    [tick, tA, tB, tC],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const t1 = Math.max(30, s.t);
      const t0 = Math.max(0, t1 - 120);
      const top = 1.3 * Math.max(tA, tB, tC);
      const plot = makePlot(w, h, [t0, t1], [0, top], { left: 46, right: 10, top: 14, bottom: 36 });
      drawAxes(ctx, plot, niceTicks(t0, t1, 5), niceTicks(0, top, 4), { xLabel: 'time', yLabel: 'temperature', fmtX: (v) => fixed(v, 0), fmtY: (v) => sig(v, 3) });
      line(ctx, plot.left, plot.y(tB), plot.left + plot.width, plot.y(tB), INK.exact, 1.5, [6, 4]);
      for (const { t, touch } of s.changes) {
        if (t < t0) continue;
        line(ctx, plot.x(t), plot.top, plot.x(t), plot.top + plot.height, INK.muted, 1, [2, 3]);
        label(ctx, touch === 'none' ? 'apart' : `${touch[0]}–${touch[1]}`, plot.x(t) + 4, plot.top + plot.height - 10, INK.dim, 'left');
      }
      const from = Math.max(0, s.record.t.findIndex((t) => t >= t0));
      for (const body of ['B', 'A', 'C'] as const) {
        const points: [number, number][] = [];
        for (let i = from; i <= last; i++) points.push([s.record.t[i], boxcar(s.record[body], i, SMOOTH)]);
        drawCurve(ctx, plot, points, COLOUR[body], body === 'B' ? 1.25 : 2);
      }
    },
    [tick, tA, tB, tC],
  );

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={sceneRef} className="h-[210px] w-full sm:h-[290px]" role="img" aria-label="Three boxes of gas, A, B and C. The two that are touching share a wall of jiggling atoms." />
        <canvas ref={chartRef} className="h-[210px] w-full" role="img" aria-label="Temperatures of A, B and C against time, with the moments of contact marked." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={runAll}>
            Do all three in turn
          </ActionButton>
          <OptionGroup options={TOUCHES} value={s.touch} onValueChange={choose} aria-label="Which bodies are touching" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.1 / speed)} onReset={() => rebuild(tA, tB, tC)} resetLabel="Start again" />
          <OptionGroup
            options={[
              { value: 1, label: '1×' },
              { value: 2, label: '2×' },
              { value: 4, label: '4×' },
            ]}
            value={speed}
            onValueChange={setSpeed}
            aria-label="Speed of the simulation"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="A starts at kT ="
            value={tA}
            displayValue={fixed(tA, 2)}
            min={0.2}
            max={3}
            step={0.1}
            onValueChange={(v) => {
              setTA(v);
              rebuild(v, tB, tC);
            }}
            tone="rose"
          />
          <LabeledSlider
            label="B is held at kT ="
            value={tB}
            displayValue={fixed(tB, 2)}
            min={0.4}
            max={2}
            step={0.1}
            onValueChange={(v) => {
              setTB(v);
              rebuild(tA, v, tC);
            }}
            tone="emerald"
          />
          <LabeledSlider
            label="C starts at kT ="
            value={tC}
            displayValue={fixed(tC, 2)}
            min={0.2}
            max={3}
            step={0.1}
            onValueChange={(v) => {
              setTC(v);
              rebuild(tA, tB, v);
            }}
            tone="blue"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(mean('A'), 2)} label="A (light discs), average of the last 3 time units" tone="rose" />
          <DemoStat value={fixed(mean('C'), 2)} label="C (heavy discs), likewise" tone="blue" />
          <DemoStat value={s.touch === 'none' ? '—' : fixed(s.touch === 'BC' ? gained.C : gained.A, 1)} label={s.touch === 'BC' ? 'energy C has gained in this contact' : 'energy A has gained in this contact'} tone="orange" />
          <DemoStat value={`± ${fixed(wander, 0)}`} label="about how far that wanders by chance once the temperatures are equal" tone="teal" />
        </div>
        <DemoCallout>
          {s.touch === 'none'
            ? 'Three gases of different weights. Touch B to A until their curves meet, then B to C. Then ask the real question: what happens when A meets C, which it has never touched?'
            : s.touch === 'AC'
              ? Math.abs(mean('A') - mean('C')) < 0.3 * tB
                ? 'A and C agree already, so nothing much passes between them beyond the usual wobble. Two things that each agree with B agree with each other. That is what lets a thermometer (body B) compare things that never meet.'
                : 'A and C have not both been settled by B, so energy is flowing from the hotter to the colder.'
              : 'Energy crosses the wall until the two average energies per disc agree. Give it thirty time units or so.'}
        </DemoCallout>
        <Legend>
          <Key colour={COLOUR.A}>A, mass 1</Key>
          <Key colour={COLOUR.B}>B, mass 2</Key>
          <Key colour={COLOUR.C}>C, mass 8</Key>
          <Key colour={INK.exact} dashed>
            the temperature B is held at
          </Key>
        </Legend>
        <DemoNote>
          Sixty discs in each body. Touching bodies share the same wall of caged atoms as before; a new wall starts at the average of the two.
          B’s far wall (all four, when it stands alone) is a heat bath, so B plays the part of a body so large that its temperature cannot
          change. Flat gas, k = 1.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
