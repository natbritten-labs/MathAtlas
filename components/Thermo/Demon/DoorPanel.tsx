'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import {
  DOOR_FROM,
  DOOR_TO,
  NOTEBOOK,
  bestPerBit,
  createDemonRig,
  gasEntropyChange,
  readRooms,
  stepDemon,
  valveRatio,
  type DemonKind,
} from '@/lib/thermo/demon';
import { drawDiscs, fitFrame, line, useGasLoop, useVisible } from '../Gas/shared';
import { SMALL } from '../SecondLaw/shared';
import { INK, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { NOTE, drawDoorway, drawTape, thermometer } from './shared';

/** Work the door between two rooms of gas, or hand it to a demon, and keep the demon’s accounts. */

const WHO: { value: DemonKind; label: string }[] = [
  { value: 'hand', label: 'You' },
  { value: 'temperature', label: 'Temperature demon' },
  { value: 'pressure', label: 'One-way demon' },
];
const COUNTS = [
  { value: 32, label: '32 discs' },
  { value: 128, label: '128' },
  { value: 200, label: '200' },
];
const RATES = [
  { value: 0.25, label: 'Slow' },
  { value: 1, label: 'Normal' },
  { value: 4, label: 'Fast' },
];
const SAMPLE = 0.1;
/** Seconds of simulated time for which the door is drawn open after it lets a disc by. */
const FLASH = 0.12;

interface Row {
  t: number;
  gas: number;
  notes: number;
}

interface Settings {
  n: number;
  kind: DemonKind;
  error: number;
  delay: number;
  attention: number;
  threshold: number;
}

function makeSim(settings: Settings, seed: number) {
  return {
    rig: createDemonRig({ ...settings, seed }),
    rows: [{ t: 0, gas: 0, notes: 0 }] as Row[],
    next: 0,
    passes: 0,
    opened: -1,
    /** Smoothed room temperatures, for the thermometers. */
    cold: 1,
    warm: 1,
  };
}

export function DoorPanel() {
  const [settings, setSettings] = useState<Settings>({ n: 128, kind: 'temperature', error: 0, delay: 0, attention: 1, threshold: 1.2 });
  const [held, setHeld] = useState(false);
  const [running, setRunning] = useState(true);
  const [rate, setRate] = useState(1);
  const [visible, watch] = useVisible();
  const seed = useRef(5);
  const ref = useRef<ReturnType<typeof makeSim> | null>(null);
  ref.current ??= makeSim(settings, seed.current);
  const s = ref.current;
  const { rig } = s;
  const { gas } = rig;
  const hand = settings.kind === 'hand';

  const step = (h: number) => {
    stepDemon(rig, h);
    const passes = rig.passedLeft + rig.passedRight;
    if (passes !== s.passes) {
      s.passes = passes;
      s.opened = gas.t;
    }
    if (gas.t < s.next) return;
    s.next = gas.t + SAMPLE * (1 - 1e-9);
    const rooms = readRooms(gas);
    s.cold += 0.25 * (rooms.TLeft - s.cold);
    s.warm += 0.25 * (rooms.TRight - s.warm);
    s.rows.push({ t: gas.t, gas: gasEntropyChange(rig), notes: rig.compressed });
    if (s.rows.length > 1600) s.rows = s.rows.filter((_, i) => i % 2 === 0);
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, rate);

  const rebuild = (over: Partial<Settings> = {}, fresh = false) => {
    const next = { ...settings, ...over };
    if (fresh) seed.current++;
    setSettings(next);
    setHeld(false);
    ref.current = makeSim(next, seed.current);
    setRunning(true);
    redraw();
  };
  /** Change the demon without restarting the gas. */
  const adjust = (over: Partial<Settings>) => {
    setSettings((now) => ({ ...now, ...over }));
    Object.assign(rig, over);
  };
  const hold = (open: boolean) => {
    if (!hand) return;
    rig.held = open;
    setHeld(open);
    if (open) setRunning(true);
  };

  const rooms = readRooms(gas);
  const removed = -gasEntropyChange(rig);
  const perBit = rig.bits > 0 ? removed / rig.bits : 0;
  const limit = hand ? Math.LN2 : bestPerBit(settings.error);
  const open = hand ? held : gas.t - s.opened < FLASH && s.opened >= 0;
  const hottest = Math.max(2, 1.15 * s.cold, 1.15 * s.warm);

  const boxRef = useCanvas(
    (ctx, w, h) => {
      const frame = fitFrame(2, 1, 26, 26, w - 52, h - 62);
      const px = (x: number) => frame.x + x * frame.scale;
      const py = (y: number) => frame.y - y * frame.scale;
      ctx.fillStyle = INK.panel;
      ctx.fillRect(px(0), py(1), 2 * frame.scale, frame.scale);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px(0), py(1), 2 * frame.scale, frame.scale);
      drawDiscs(ctx, gas, frame, Math.sqrt(2 * settings.threshold));
      drawDoorway(ctx, px(1), py(1), py(0), py(DOOR_TO), py(DOOR_FROM), open);
      const tall = frame.scale * 0.9;
      thermometer(ctx, px(0) - 14, py(0), tall, s.cold, hottest, INK.cold);
      thermometer(ctx, px(2) + 14, py(0), tall, s.warm, hottest, INK.hot);
      label(ctx, `T = ${fixed(s.cold, 2)}, ${rooms.nLeft} discs`, px(0), py(1) - 11, INK.text, 'left', SMALL);
      label(ctx, `${rooms.nRight} discs, T = ${fixed(s.warm, 2)}`, px(2), py(1) - 11, INK.text, 'right', SMALL);
      const kept = Math.min(rig.bits, NOTEBOOK);
      const tape = Array.from({ length: kept }, (_, i) => rig.notebook[(rig.bits - kept + i) % NOTEBOOK]);
      const size = 9;
      drawTape(ctx, tape, px(0), h - 22, 2 * frame.scale, size);
      label(ctx, hand ? 'your decisions so far (bright: open)' : 'the demon’s notebook (bright: open)', px(0), h - 5, INK.dim, 'left', '10px ui-sans-serif, system-ui, sans-serif');
    },
    [tick, settings, held],
  );

  const chartRef = useCanvas(
    (ctx, w, h) => {
      const t1 = Math.max(10, gas.t);
      const low = Math.min(-8, ...s.rows.map((r) => r.gas));
      const high = Math.max(8, rig.compressed);
      const lo = low - 0.08 * (high - low);
      const hi = high + 0.08 * (high - low);
      const plot = makePlot(w, h, [0, t1], [lo, hi], { left: 56, right: 14, top: 12, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, t1, 5), niceTicks(lo, hi, 5), { xLabel: 'time', yLabel: 'entropy, k', fmtX: (v) => fixed(v, 0), fmtY: (v) => fixed(v, 0) });
      line(ctx, plot.left, plot.y(0), plot.left + plot.width, plot.y(0), INK.axis, 1);
      drawCurve(ctx, plot, s.rows.map((r) => [r.t, r.notes]), NOTE, 2);
      drawCurve(ctx, plot, s.rows.map((r) => [r.t, r.gas + r.notes]), INK.measured, 1.75);
      drawCurve(ctx, plot, s.rows.map((r) => [r.t, r.gas]), INK.entropy, 2.25);
    },
    [tick, settings],
  );

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas
          ref={boxRef}
          className={`h-[250px] w-full select-none sm:h-[360px] ${hand ? 'cursor-pointer touch-none' : ''}`}
          role="img"
          aria-label={`Two rooms of gas with a door between them. Left: ${rooms.nLeft} discs at temperature ${fixed(s.cold, 1)}. Right: ${rooms.nRight} discs at ${fixed(s.warm, 1)}. ${hand ? 'Press and hold to open the door.' : ''}`}
          onPointerDown={(e) => {
            if (!hand) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            hold(true);
          }}
          onPointerUp={() => hold(false)}
          onPointerCancel={() => hold(false)}
          onContextMenu={(e) => {
            if (hand) e.preventDefault();
          }}
        />
        <canvas ref={chartRef} className="h-[220px] w-full" role="img" aria-label={`Entropy of the gas, of the compressed notebook, and their total against time. The gas has changed by ${fixed(-removed, 0)} k and the notebook holds ${fixed(rig.compressed, 0)} k.`} />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>At the door</span>
          <OptionGroup
            options={WHO}
            value={settings.kind}
            onValueChange={(kind) => {
              if (kind === 'hand') setRate(0.25);
              else if (rate < 1) setRate(1);
              rebuild({ kind, n: kind === 'hand' ? 32 : 128 });
            }}
            aria-label="Who works the door"
          />
          {hand && (
            <ToggleButton pressed={held} onPressedChange={hold}>
              Prop the door open
            </ToggleButton>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.05 / rate)} onReset={() => rebuild({}, true)} resetLabel="Start again" />
          <OptionGroup options={RATES} value={rate} onValueChange={setRate} aria-label="Speed of the simulation" />
          <OptionGroup options={COUNTS} value={settings.n} onValueChange={(n) => rebuild({ n })} aria-label="Number of discs" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {!hand && (
            <>
              <LabeledSlider label="Readings that are wrong" value={settings.error} displayValue={`${fixed(100 * settings.error, 0)}%`} min={0} max={0.5} step={0.01} onValueChange={(error) => adjust({ error })} />
              <LabeledSlider label="Sees each disc as it was this long ago" value={settings.delay} displayValue={settings.delay === 0 ? 'now' : fixed(settings.delay, 2)} min={0} max={1} step={0.05} onValueChange={(delay) => adjust({ delay })} />
              <LabeledSlider label="Arrivals it bothers to look at" value={settings.attention} displayValue={`${fixed(100 * settings.attention, 0)}%`} min={0.1} max={1} step={0.05} onValueChange={(attention) => adjust({ attention })} />
            </>
          )}
          {settings.kind !== 'pressure' && (
            <LabeledSlider
              label={hand ? 'Energy drawn pale (faster is redder)' : 'Counts as fast above an energy of'}
              value={settings.threshold}
              displayValue={fixed(settings.threshold, 1)}
              min={0.4}
              max={3}
              step={0.1}
              tone="rose"
              onValueChange={(threshold) => adjust({ threshold })}
            />
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(removed, 1)} k`} label="entropy taken out of the gas" tone="violet" />
          <DemoStat value={String(rig.bits)} label={`bits written down (${fixed(rig.compressed / Math.LN2, 0)} after compressing the notebook)`} />
          <DemoStat value={rig.bits > 0 ? `${fixed(perBit, 3)} k` : '—'} label="entropy removed per bit written" />
          <DemoStat value={`${fixed(limit, 3)} k`} label={hand || settings.error === 0 ? 'the most there can be, ln 2' : 'the most there can be, ln 2 − H(error)'} tone="teal" />
        </div>
        <DemoCallout>
          {hand
            ? 'Press and hold the picture to open the door. Let red ones through one way and blue ones the other. It is hard to do much: at your speed you are mostly letting things mix. Every disc that reaches the door costs you one decision, open or shut.'
            : settings.error >= 0.49
              ? 'A demon that guesses half its readings is no demon. Its notebook fills and nothing is sorted.'
              : settings.kind === 'temperature'
                ? 'Fast discs may go to the right, slow ones to the left. One room heats and the other cools, and no work is done on the gas. Look at the notebook.'
                : `Discs may go to the right only. ${settings.error > 0 ? `With wrong readings the sorting stops when the few mistakes from the crowded side balance the successes from the empty one: ${sig(valveRatio(settings.error), 2)} on the right for each one on the left, or about ${fixed((settings.n * valveRatio(settings.error)) / (1 + valveRatio(settings.error)), 0)} of ${settings.n} (a little less, since crowded discs take up room).` : 'The gas squeezes itself into one room. Anyone could now let it push a piston back.'}`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.entropy}>the gas</Key>
          <Key colour={NOTE}>the notebook, compressed</Key>
          <Key colour={INK.measured}>the two together</Key>
        </Legend>
        <DemoNote>
          Flat gas, k = 1, both rooms starting at temperature 1; insulating walls, so the total energy is fixed. Gas entropy is that of an ideal gas with the
          number and energy in each room, N ln(AT/N) for each, and ripples by about 1 k. The bits counted are the demon’s decisions alone: a real one must also
          notice when somebody arrives, so its notebook is longer still. The compressed length is what an adaptive code would need for this record.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
