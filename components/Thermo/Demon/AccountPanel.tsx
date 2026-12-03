'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { createDemonRig, eraseExactly, gasEntropyChange, readRooms, stepDemon, type DemonKind } from '@/lib/thermo/demon';
import { drawDiscs, fitFrame, line, useGasLoop, useVisible } from '../Gas/shared';
import { SMALL } from '../SecondLaw/shared';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { NOTE, drawDoorway, drawLedger } from './shared';

/** The whole account: the gas, the notebook, and the heat of wiping the notebook clean. */

const KINDS: { value: Exclude<DemonKind, 'hand'>; label: string }[] = [
  { value: 'temperature', label: 'Temperature demon' },
  { value: 'pressure', label: 'One-way demon' },
];
const PAGES = [
  { value: 32, label: '32 bits' },
  { value: 128, label: '128 bits' },
  { value: 512, label: '512 bits' },
];
const HASTE = [
  { value: 200, label: 'Very slowly' },
  { value: 20, label: 'Briskly' },
  { value: 5, label: 'In a rush' },
];
const N = 128;
const SAMPLE = 0.1;

interface Row {
  t: number;
  gas: number;
  notes: number;
  heat: number;
}

function makeSim(kind: Exclude<DemonKind, 'hand'>, error: number, seed: number) {
  return {
    rig: createDemonRig({ n: N, kind, error, threshold: 1.2, seed }),
    rows: [{ t: 0, gas: 0, notes: 0, heat: 0 }] as Row[],
    next: 0,
    /** Bits, and their compressed length, already wiped away. */
    wipedBits: 0,
    wipedCompressed: 0,
    /** Heat given to the surroundings over T, in k. */
    heat: 0,
    wipes: 0,
  };
}

export function AccountPanel() {
  const [kind, setKind] = useState<Exclude<DemonKind, 'hand'>>('temperature');
  const [error, setError] = useState(0);
  const [page, setPage] = useState(128);
  const [haste, setHaste] = useState(20);
  const [compress, setCompress] = useState(false);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const seed = useRef(7);
  const ref = useRef<ReturnType<typeof makeSim> | null>(null);
  ref.current ??= makeSim(kind, error, seed.current);
  const s = ref.current;
  const { rig } = s;
  const { gas } = rig;
  const costs = useRef(new Map<number, number>());
  const cost = (duration: number) => {
    let c = costs.current.get(duration);
    if (c === undefined) {
      c = eraseExactly(duration, 6).work;
      costs.current.set(duration, c);
    }
    return c;
  };
  const perBit = cost(haste);
  const notesNow = () => (compress ? rig.compressed - s.wipedCompressed : (rig.bits - s.wipedBits) * Math.LN2);

  const step = (h: number) => {
    stepDemon(rig, h);
    if (notesNow() >= page * Math.LN2) {
      s.heat += (notesNow() / Math.LN2) * perBit;
      s.wipedBits = rig.bits;
      s.wipedCompressed = rig.compressed;
      s.wipes++;
    }
    if (gas.t < s.next) return;
    s.next = gas.t + SAMPLE * (1 - 1e-9);
    s.rows.push({ t: gas.t, gas: gasEntropyChange(rig), notes: notesNow(), heat: s.heat });
    if (s.rows.length > 1600) s.rows = s.rows.filter((_, i) => i % 2 === 0);
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, 2);

  const rebuild = (over: Partial<{ kind: Exclude<DemonKind, 'hand'>; error: number }> = {}) => {
    seed.current++;
    ref.current = makeSim(over.kind ?? kind, over.error ?? error, seed.current);
    setRunning(true);
    redraw();
  };

  const gasChange = gasEntropyChange(rig);
  const notes = notesNow();
  const total = gasChange + notes + s.heat;
  const rooms = readRooms(gas);

  const boxRef = useCanvas(
    (ctx, w, h) => {
      const frame = fitFrame(2, 1, 8, 26, w - 16, h - 34);
      const px = (x: number) => frame.x + x * frame.scale;
      const py = (y: number) => frame.y - y * frame.scale;
      ctx.fillStyle = INK.panel;
      ctx.fillRect(px(0), py(1), 2 * frame.scale, frame.scale);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px(0), py(1), 2 * frame.scale, frame.scale);
      drawDiscs(ctx, gas, frame, Math.sqrt(2.4));
      drawDoorway(ctx, px(1), py(1), py(0), py(0.7), py(0.3), false);
      label(ctx, `T = ${fixed(rooms.TLeft, 1)}, ${rooms.nLeft} discs`, px(0), py(1) - 11, INK.text, 'left', SMALL);
      label(ctx, `${rooms.nRight} discs, T = ${fixed(rooms.TRight, 1)}`, px(2), py(1) - 11, INK.text, 'right', SMALL);
    },
    [tick, kind],
  );

  const barsRef = useCanvas(
    (ctx, w, h) => {
      const rows = [
        { name: 'the gas', value: gasChange, colour: INK.entropy },
        { name: 'written in the notebook', value: notes, colour: NOTE },
        { name: 'in the room, from wiping it (heat ÷ T)', value: s.heat, colour: INK.hot },
        { name: 'everything', value: total, colour: INK.measured },
      ];
      const reach = Math.max(60, ...rows.map((r) => Math.abs(r.value)));
      const lo = Math.min(-0.12 * reach, 1.1 * gasChange);
      drawLedger(ctx, rows, 14, 8, w - 28, (h - 16) / 4, lo, reach * 1.05, (v) => `${v > 0.05 ? '+' : ''}${fixed(v, 1)} k`);
    },
    [tick, compress, page, haste],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const t1 = Math.max(10, gas.t);
      const hi = Math.max(60, total, s.heat, notes) * 1.08;
      const lo = Math.min(-10, 1.15 * Math.min(...s.rows.map((r) => r.gas)));
      const plot = makePlot(w, h, [0, t1], [lo, hi], { left: 56, right: 14, top: 12, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, t1, 5), niceTicks(lo, hi, 5), { xLabel: 'time', yLabel: 'entropy, k', fmtX: (v) => fixed(v, 0), fmtY: (v) => fixed(v, 0) });
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.axis, 1);
      drawCurve(ctx, plot, s.rows.map((r) => [r.t, r.heat]), INK.hot, 1.75);
      drawCurve(ctx, plot, s.rows.map((r) => [r.t, r.notes]), NOTE, 1.5);
      drawCurve(ctx, plot, s.rows.map((r) => [r.t, r.gas]), INK.entropy, 2);
      drawCurve(ctx, plot, s.rows.map((r) => [r.t, r.gas + r.notes + r.heat]), INK.measured, 2.25);
    },
    [tick, kind],
  );

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <div className="grid md:grid-cols-2">
          <canvas ref={boxRef} className="h-[190px] w-full md:h-[230px]" role="img" aria-label="Two rooms of gas with a demon at the door" />
          <canvas ref={barsRef} className="h-[210px] w-full md:h-[230px]" role="img" aria-label={`Entropy account: gas ${fixed(gasChange, 0)} k, notebook ${fixed(notes, 0)} k, heat of wiping ${fixed(s.heat, 0)} k, total ${fixed(total, 0)} k`} />
        </div>
        <canvas ref={chartRef} className="h-[210px] w-full" role="img" aria-label="The same account against time" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup
            options={KINDS}
            value={kind}
            onValueChange={(value) => {
              setKind(value);
              rebuild({ kind: value });
            }}
            aria-label="Which demon"
          />
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.1)} onReset={() => rebuild()} resetLabel="Start again" />
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>Notebook holds</span>
          <OptionGroup options={PAGES} value={page} onValueChange={setPage} aria-label="Size of the notebook" />
          <span>and is wiped</span>
          <OptionGroup options={HASTE} value={haste} onValueChange={setHaste} aria-label="How fast the notebook is wiped" />
          <ToggleButton pressed={compress} onPressedChange={(v) => {
            setCompress(v);
            rebuild();
          }}>
            Compress first
          </ToggleButton>
        </div>
        <LabeledSlider
          label="Readings that are wrong"
          value={error}
          displayValue={`${fixed(100 * error, 0)}%`}
          min={0}
          max={0.5}
          step={0.01}
          onValueChange={(v) => {
            setError(v);
            rig.error = v;
          }}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(gasChange, 1)} k`} label="change in the entropy of the gas" tone="violet" />
          <DemoStat value={`${rig.bits}`} label={`bits written; wiped ${s.wipes} ${s.wipes === 1 ? 'time' : 'times'}`} />
          <DemoStat value={`${fixed(perBit, 2)} kT`} label="heat per bit wiped, at this speed (ln 2 = 0.69 at best)" tone="rose" />
          <DemoStat value={`${fixed(total, 1)} k`} label="entropy of everything, changed by" tone="emerald" alarming={total < -0.05} />
        </div>
        <DemoCallout>
          {s.wipes === 0
            ? 'The gas is losing entropy, and the notebook is filling. Until it is full the demon seems to be getting away with it. But its notebook began blank, and a blank notebook is a kind of fuel.'
            : compress
              ? 'Even the shortest form of the record is more than the gas has lost. Nothing is hidden in it but what the demon had to know, and wiping that pays the bill with something over.'
              : `The notebook filled, and to carry on the demon had to wipe it. That put heat into the room, ${fixed(perBit, 2)} kT per bit. Everything added up, the account has never been in the red.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.entropy}>the gas</Key>
          <Key colour={NOTE}>notebook</Key>
          <Key colour={INK.hot}>heat of wiping ÷ T</Key>
          <Key colour={INK.measured}>everything</Key>
        </Legend>
        <DemoNote>
          The demon is the one from the first demo, with {N} discs, and wiping costs the average work found for the bead under “Against the clock” at that speed (times 5, 20 and 200). The room is
          at temperature 1. Entropy of the gas as for an ideal flat gas. The notebook counts ln 2 for each bit, or its compressed length.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
