'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { kineticEnergy, temperatureOf } from '@/lib/thermo/gas';
import { type Contact, type ContactRig, createContactRig, removeWall, rmsSpeed, sharedTemperature, stepContact } from '@/lib/thermo/kinetic';
import { INK, drawAxes, drawCurve, heatColour, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { boxcar, drawBox, drawDiscs, fitFrame, line, useGasLoop, useVisible } from './shared';

/**
 * A light gas and a heavy gas at different temperatures, with an insulating
 * wall, a conducting wall of jiggling atoms, or nothing between them.
 */

const CHAMBER = 0.8;
const CONTACTS: { value: Contact; label: string }[] = [
  { value: 'insulated', label: 'Insulating wall' },
  { value: 'conducting', label: 'Conducting wall' },
  { value: 'open', label: 'Pull the wall out' },
];
const SPEEDS = [
  { value: 1, label: '1×' },
  { value: 3, label: '3×' },
];
const SAMPLE = 0.1;
/** Samples averaged for the curves and the readouts. */
const SMOOTH = 20;

interface Setup {
  nA: number;
  nB: number;
  mA: number;
  mB: number;
  tA: number;
  tB: number;
}
const DEFAULT: Setup = { nA: 80, nB: 60, mA: 1, mB: 9, tA: 2, tB: 0.5 };

const discRadius = (mass: number) => 0.0085 + 0.0025 * Math.sqrt(mass);

interface Series {
  t: number[];
  tA: number[];
  tB: number[];
  vA: number[];
  vB: number[];
  eA: number[];
  eB: number[];
}

function makeSim(setup: Setup, contact: Contact, seed: number) {
  const rig = createContactRig(
    { n: setup.nA, mass: setup.mA, radius: discRadius(setup.mA), temperature: setup.tA, width: CHAMBER },
    { n: setup.nB, mass: setup.mB, radius: discRadius(setup.mB), temperature: setup.tB, width: CHAMBER },
    contact === 'open' ? 'insulated' : contact,
    seed,
  );
  if (contact === 'open') removeWall(rig);
  const record: Series = { t: [], tA: [], tB: [], vA: [], vB: [], eA: [], eB: [] };
  const sim = { rig, record, next: 0, start: kineticEnergy(rig.gas) };
  sample(rig, record);
  return sim;
}

function sample(rig: ContactRig, record: Series): void {
  const { gas } = rig;
  const inA = (i: number) => gas.kind[i] === 0;
  const inB = (i: number) => gas.kind[i] === 1;
  record.t.push(gas.t);
  record.tA.push(temperatureOf(gas, inA));
  record.tB.push(temperatureOf(gas, inB));
  record.vA.push(rmsSpeed(gas, inA));
  record.vB.push(rmsSpeed(gas, inB));
  record.eA.push(kineticEnergy(gas, inA));
  record.eB.push(kineticEnergy(gas, inB));
  if (record.t.length > 1500) for (const list of Object.values(record)) list.splice(0, 100);
}

export function ContactPanel() {
  const [setup, setSetup] = useState(DEFAULT);
  const [contact, setContact] = useState<Contact>('conducting');
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [visible, watch] = useVisible();
  const seed = useRef(21);
  const ref = useRef<ReturnType<typeof makeSim> | null>(null);
  ref.current ??= makeSim(setup, contact, seed.current);
  const s = ref.current;

  const step = (h: number) => {
    stepContact(s.rig, h);
    if (s.rig.gas.t >= s.next) {
      s.next = s.rig.gas.t + SAMPLE * (1 - 1e-9);
      sample(s.rig, s.record);
    }
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, speed);

  const rebuild = (next: Setup, nextContact: Contact) => {
    seed.current += 2;
    ref.current = makeSim(next, nextContact, seed.current);
    redraw();
  };
  const change = (part: Partial<Setup>) => {
    const next = { ...setup, ...part };
    setSetup(next);
    rebuild(next, contact);
  };
  const changeContact = (value: Contact) => {
    if (value === contact) return;
    if (value === 'open') removeWall(s.rig);
    else if (contact === 'open') rebuild(setup, value);
    else s.rig.contact = value;
    setContact(value);
    setRunning(true);
    redraw();
  };

  const { rig, record } = s;
  const { gas } = rig;
  const last = record.t.length - 1;
  const final = contact === 'open' ? kineticEnergy(gas) / gas.n : sharedTemperature(setup.nA, setup.tA, setup.nB, setup.tB);
  const predictedRatio = Math.sqrt(setup.mB / setup.mA);
  const tA = boxcar(record.tA, last, SMOOTH);
  const tB = boxcar(record.tB, last, SMOOTH);
  const vA = boxcar(record.vA, last, SMOOTH);
  const vB = boxcar(record.vB, last, SMOOTH);
  const colourA = setup.tA >= setup.tB ? INK.hot : INK.cold;
  const colourB = setup.tA >= setup.tB ? INK.cold : INK.hot;
  const energy = kineticEnergy(gas);

  const boxRef = useCanvas(
    (ctx, w, h) => {
      const frame = fitFrame(gas.width, 1, 10, 22, w - 20, h - 34);
      if (contact === 'open') {
        drawBox(ctx, frame, 0, gas.width, 1);
      } else {
        drawBox(ctx, frame, 0, rig.from, 1);
        drawBox(ctx, frame, rig.to, gas.width, 1);
      }
      drawDiscs(ctx, gas, frame, Math.sqrt(2 * Math.max(setup.tA, setup.tB)) * 0.8, (i) => gas.kind[i] === 1);
      if (contact === 'insulated') {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
        for (const x of [rig.from, rig.to]) ctx.fillRect(frame.x + x * frame.scale - 2, frame.y - frame.scale, 4, frame.scale);
      }
      label(ctx, `light gas, T = ${fixed(tA, 2)}`, frame.x, 11, colourA, 'left');
      label(ctx, `heavy gas, T = ${fixed(tB, 2)}`, frame.x + gas.width * frame.scale, 11, colourB, 'right');
      // A colour scale for speed.
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = heatColour(i / 39);
        ctx.fillRect(w / 2 - 40 + i * 2, h - 6, 2, 4);
      }
    },
    [tick, setup, contact],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const t1 = Math.max(20, gas.t);
      const t0 = Math.max(0, t1 - 60);
      const rows: { name: string; a: number[]; b: number[]; target: number[]; max: number }[] = [
        { name: 'temperature', a: record.tA, b: record.tB, target: [final], max: 1.3 * Math.max(setup.tA, setup.tB, final) },
        {
          name: 'r.m.s. speed',
          a: record.vA,
          b: record.vB,
          target: [Math.sqrt((2 * final) / setup.mA), Math.sqrt((2 * final) / setup.mB)],
          max: 1.25 * Math.sqrt(2) * Math.max(Math.sqrt(Math.max(setup.tA, final) / setup.mA), Math.sqrt(Math.max(setup.tB, final) / setup.mB)),
        },
        {
          name: 'total energy',
          a: record.eA,
          b: record.eB,
          target: [setup.nA * final, setup.nB * final],
          max: 1.25 * Math.max(setup.nA * Math.max(setup.tA, final), setup.nB * Math.max(setup.tB, final)),
        },
      ];
      const each = (h - 34) / 3;
      rows.forEach((row, k) => {
        const plot = makePlot(w, h, [t0, t1], [0, row.max], { left: 50, right: 10, top: k * each + 8, bottom: h - (k + 1) * each + 4 });
        drawAxes(ctx, plot, niceTicks(t0, t1, 5), niceTicks(0, row.max, 2), { xLabel: k === 2 ? 'time' : undefined, yLabel: undefined, fmtX: (v) => (k === 2 ? fixed(v, 0) : ''), fmtY: (v) => sig(v, 3) });
        for (const target of row.target) line(ctx, plot.left, plot.y(target), plot.left + plot.width, plot.y(target), INK.exact, 1.5, [6, 4]);
        for (const [values, colour] of [
          [row.a, colourA],
          [row.b, colourB],
        ] as const) {
          const points: [number, number][] = [];
          const from = Math.max(0, record.t.findIndex((t) => t >= t0));
          for (let i = from; i <= last; i++) points.push([record.t[i], boxcar(values, i, SMOOTH / 2)]);
          drawCurve(ctx, plot, points, colour, 2);
        }
        label(ctx, row.name, plot.left + 6, plot.top + 10, INK.text, 'left');
      });
    },
    [tick, setup, contact],
  );

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas
          ref={boxRef}
          className="h-[210px] w-full sm:h-[320px]"
          role="img"
          aria-label="Two chambers of gas side by side, light discs in the first and heavy discs in the second, with a wall of jiggling atoms between them."
        />
        <canvas
          ref={chartRef}
          className="h-[330px] w-full"
          role="img"
          aria-label="Three charts against time for the two gases: temperatures, which meet; r.m.s. speeds, which do not; and total energies."
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Between them</span>
          <OptionGroup options={CONTACTS} value={contact} onValueChange={changeContact} aria-label="What is between the two gases" />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons
            running={running}
            onToggle={() => setRunning((v) => !v)}
            onStep={() => advance(0.1 / speed)}
            onReset={() => rebuild(setup, contact)}
            resetLabel="Start again"
          />
          <OptionGroup options={SPEEDS} value={speed} onValueChange={setSpeed} aria-label="Speed of the simulation" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Light gas: starting temperature, kT" value={setup.tA} displayValue={fixed(setup.tA, 2)} min={0.2} max={3} step={0.1} onValueChange={(v) => change({ tA: v })} tone="rose" />
          <LabeledSlider label="Heavy gas: starting temperature, kT" value={setup.tB} displayValue={fixed(setup.tB, 2)} min={0.2} max={3} step={0.1} onValueChange={(v) => change({ tB: v })} tone="blue" />
          <LabeledSlider label="Light gas: number of discs" value={setup.nA} min={10} max={120} step={5} onValueChange={(v) => change({ nA: v })} />
          <LabeledSlider label="Heavy gas: number of discs" value={setup.nB} min={10} max={120} step={5} onValueChange={(v) => change({ nB: v })} />
          <LabeledSlider label="Light gas: mass of a disc" value={setup.mA} min={0.5} max={2} step={0.5} onValueChange={(v) => change({ mA: v })} />
          <LabeledSlider label="Heavy gas: mass of a disc" value={setup.mB} min={2} max={16} step={1} onValueChange={(v) => change({ mB: v })} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(tA, 2)} label="temperature of the light gas, average of the last 2 time units" tone={setup.tA >= setup.tB ? 'rose' : 'blue'} />
          <DemoStat value={fixed(tB, 2)} label="temperature of the heavy gas, likewise" tone={setup.tA >= setup.tB ? 'blue' : 'rose'} />
          <DemoStat value={contact === 'insulated' ? `${fixed(final, 3)} if they touch` : fixed(final, 3)} label={contact === 'open' ? 'shared temperature: total energy ÷ number of discs' : 'shared temperature, (N_1 T_1 + N_2 T_2)/(N_1 + N_2)'} tone="teal" />
          <DemoStat value={sig(energy, 6)} label={contact === 'open' ? 'total energy now (the wall took its own share out with it)' : 'total energy, wall included: exactly conserved'} tone="orange" />
          <DemoStat value={fixed(vA, 2)} label="r.m.s. speed of the light discs" />
          <DemoStat value={fixed(vB, 2)} label="r.m.s. speed of the heavy discs" />
          <DemoStat value={vB > 0 ? `${fixed(vA / vB, 2)} times` : '—'} label="light ÷ heavy, measured" />
          <DemoStat value={`${fixed(predictedRatio, 2)} times`} label="at equal temperatures, √(mass ratio)" tone="teal" />
        </div>
        <DemoCallout>
          {contact === 'insulated' ? (
            <>With the jacket on, nothing that happens in one gas reaches the other. Each keeps its own temperature. Choose the conducting wall and watch.</>
          ) : (
            <>
              Look at which chart agrees. The speeds do not become equal: the light discs stay faster by the square root of
              the mass ratio. The total energies do not become equal either, unless the numbers are. What meets is the
              average kinetic energy of one disc, and that is what a temperature is.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={colourA}>light gas</Key>
          <Key colour={colourB}>heavy gas (ringed discs)</Key>
          <Key colour={INK.exact} dashed>
            predicted from energy conservation
          </Key>
        </Legend>
        <DemoNote>
          The conducting wall is a column of 16 atoms of mass 2, each a disc shut in its own tiny cage. Gas discs of either side
          bounce off them, and that is the only way energy crosses. Every collision is elastic and nothing is rescaled, so energy is
          conserved to rounding. The atoms start with the predicted average energy, so they do not shift the answer. Flat gas, k = 1: temperature is
          the average kinetic energy per disc (in three dimensions it would be 3/2 kT). Discs are coloured by speed, so at one
          temperature the heavy gas looks bluer. With this few discs the readings wobble by several per cent for ever.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
