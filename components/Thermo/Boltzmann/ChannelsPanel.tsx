'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { ZERO_C } from '@/lib/thermo/constants';
import { RunningMean } from '@/lib/thermo/kinetic';
import { type Channels, createChannels, flickerChannels, openProbability, thermalVoltage } from '@/lib/thermo/partition';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { errorDot, line, useVisible } from '../Gas/shared';
import { SMALL, useDrag, useRedraw } from '../SecondLaw/shared';
import { withError } from './shared';

/** Channels in a cell's skin flick open and shut; the share open against voltage is Boltzmann's sigmoid. */

const SIZES = [
  { value: 1, label: '1 channel' },
  { value: 20, label: '20' },
  { value: 400, label: '400' },
];
const V_LO = -100;
const V_HI = 40;
const HALF = -40;
const TRACE = 300;
const DT = 1 / 60;
const MARGIN = { left: 46, right: 12, top: 24, bottom: 38 };

interface Sim {
  channels: Channels;
  trace: number[];
  found: Map<number, RunningMean>;
  run: { at: number; frames: number; sum: number; skip: number };
}

const makeSim = (n: number, seed: number): Sim => ({ channels: createChannels(n, seed), trace: [], found: new Map(), run: { at: NaN, frames: 0, sum: 0, skip: 0 } });

export function ChannelsPanel() {
  const [n, setN] = useState(20);
  const [v, setV] = useState(-45);
  const [z, setZ] = useState(6);
  const [celsius, setCelsius] = useState(20);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const seed = useRef(19);
  const ref = useRef<Sim | null>(null);
  ref.current ??= makeSim(n, seed.current);
  const s = ref.current;
  const kelvin = celsius + ZERO_C;
  const p = openProbability(v, HALF, z, kelvin);

  const rebuild = (size: number) => {
    seed.current++;
    ref.current = makeSim(size, seed.current);
    redraw();
  };
  const step = () => {
    const open = flickerChannels(s.channels, p, 5, DT);
    s.trace.push(open / n);
    if (s.trace.length > TRACE) s.trace.shift();
    // Frames a moment apart are alike, so a run of them makes one entry.
    if (s.run.at !== v) s.run = { at: v, frames: 0, sum: 0, skip: 20 };
    if (s.run.skip > 0) s.run.skip--;
    else {
      s.run.sum += open / n;
      if (++s.run.frames >= 20) {
        const m = s.found.get(v) ?? new RunningMean();
        m.add(s.run.sum / s.run.frames);
        s.found.set(v, m);
        s.run.frames = 0;
        s.run.sum = 0;
      }
    }
    redraw();
  };
  useAnimationLoop(step, running && visible);
  const here = s.found.get(v);

  const skinRef = useCanvas(
    (ctx, w, h) => {
      const y0 = h * 0.4;
      const y1 = h * 0.6;
      label(ctx, 'outside', 8, 12, INK.dim, 'left', SMALL);
      label(ctx, 'inside the cell', 8, h - 12, INK.dim, 'left', SMALL);
      const shown = Math.min(n, w > 520 ? 100 : 60);
      const perRow = Math.min(shown, w > 520 ? 20 : 12);
      const rows = Math.ceil(shown / perRow);
      const pitch = w / perRow;
      const tall = rows > 1 ? (h - 44) / rows : y1 - y0;
      for (let i = 0; i < shown; i++) {
        const x = (i % perRow + 0.5) * pitch;
        const top = rows > 1 ? 22 + Math.floor(i / perRow) * tall : y0;
        const height = tall * 0.8;
        const open = s.channels.open[i] === 1;
        const half = Math.min(pitch * 0.32, height * 0.5, 22);
        ctx.fillStyle = 'rgba(148, 163, 184, 0.18)';
        ctx.fillRect(x - pitch / 2, top, pitch, height);
        ctx.fillStyle = INK.background;
        if (open) ctx.fillRect(x - half * 0.4, top, half * 0.8, height);
        ctx.fillStyle = open ? INK.free : INK.hot;
        ctx.fillRect(x - half, top, half * (open ? 0.6 : 1), height);
        ctx.fillRect(x + half * (open ? 0.4 : 0), top, half * (open ? 0.6 : 1), height);
        // The sensor's charges sit lower when shut and ride up when open.
        for (let k = 0; k < (height > 20 ? Math.min(3, Math.round(z / 2)) : 0); k++) disc(ctx, x - half * 0.75, top + height * ((open ? 0.2 : 0.5) + 0.16 * k), 2.5, INK.work);
      }
      if (shown < n) label(ctx, `${shown} of ${n} drawn`, w - 8, 12, INK.dim, 'right', SMALL);
    },
    [tick, n, z],
  );

  const traceRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0, TRACE], [-0.05, 1.05], MARGIN);
      drawAxes(ctx, plot, [], [0, 0.5, 1], { xLabel: 'time (the last few seconds here, milliseconds in a cell)', yLabel: 'share open', fmtY: (x) => fixed(x, 1) });
      label(ctx, n === 1 ? 'one channel: open or shut' : `current through ${n} channels`, plot.left + 4, 11, INK.free, 'left', SMALL);
      line(ctx, plot.left, plot.y(p), plot.left + plot.width, plot.y(p), INK.exact, 1.5, [6, 4]);
      const pts: [number, number][] = [];
      s.trace.forEach((x, i) => {
        if (i > 0) pts.push([i, s.trace[i - 1]]);
        pts.push([i, x]);
      });
      drawCurve(ctx, plot, pts, INK.free, 1.5);
    },
    [tick, n, p],
  );

  const plotFor = (w: number, h: number) => makePlot(w, h, [V_LO, V_HI], [0, 1.05], MARGIN);
  const curveRef = useCanvas(
    (ctx, w, h) => {
      const plot = plotFor(w, h);
      drawAxes(ctx, plot, [-100, -60, -20, 20], [0, 0.5, 1], { xLabel: 'voltage across the skin, mV', yLabel: 'share open', fmtX: (x) => fixed(x, 0), fmtY: (x) => fixed(x, 1) });
      label(ctx, 'drag to set the voltage', plot.left + 4, 11, INK.dim, 'left', SMALL);
      drawCurve(ctx, plot, Array.from({ length: 141 }, (_, i): [number, number] => [V_LO + i, openProbability(V_LO + i, HALF, z, kelvin)]), INK.exact, 2.5, [7, 4]);
      line(ctx, plot.x(v), plot.top, plot.x(v), plot.top + plot.height, INK.accentSoft, 2);
      for (const [at, m] of s.found) if (m.count > 2) errorDot(ctx, plot, at, m.mean, m.error, at === v ? INK.accent : INK.measured, at === v ? 5 : 3.5);
    },
    [tick, v, z, celsius, n],
  );
  const drag = useDrag((x) => {
    const el = curveRef.current;
    if (el) setV(clamp(Math.round(plotFor(el.clientWidth, el.clientHeight).xInv(x) / 2.5) * 2.5, V_LO, V_HI));
  });

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={skinRef} className="h-[150px] w-full" role="img" aria-label={`${n} channels in a membrane, each open or shut.`} />
        <div className="grid md:grid-cols-2">
          <canvas ref={curveRef} className="h-[260px] w-full cursor-ew-resize touch-pan-y" role="img" aria-label={`Share of channels open against voltage. At ${v} millivolts it is ${fixed(p, 3)}.`} {...drag} />
          <canvas ref={traceRef} className="h-[260px] w-full" role="img" aria-label="Share of channels open, moment by moment." />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup options={SIZES} value={n} onValueChange={(size) => { setN(size); rebuild(size); }} aria-label="How many channels" />
          <SimButtons running={running} onToggle={() => setRunning((x) => !x)} onStep={step} onReset={() => rebuild(n)} />
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider label="Voltage inside, against outside" value={v} displayValue={`${fixed(v, 1)} mV`} min={V_LO} max={V_HI} step={2.5} onValueChange={setV} />
          <LabeledSlider label="Charge that moves when one opens" value={z} displayValue={`${z} e`} min={1} max={14} onValueChange={(x) => { setZ(x); rebuild(n); }} tone="amber" />
          <LabeledSlider label="Temperature" value={celsius} displayValue={`${celsius} °C`} min={0} max={45} onValueChange={(x) => { setCelsius(x); rebuild(n); }} tone="rose" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sig(p, 3)} label="chance of being open, predicted" tone="teal" />
          <DemoStat value={here ? withError(here.mean, here.error, (x) => fixed(x, 3)) : '—'} label="share of the time open, measured at this voltage" />
          <DemoStat value={`${fixed(thermalVoltage(1, kelvin), 2)} mV`} label="kT/e: the voltage that shifts one electron’s charge by kT" tone="teal" />
          <DemoStat value={`${fixed(thermalVoltage(z, kelvin), 2)} mV`} label="kT/ze: each such step multiplies open ÷ shut by e" tone="teal" />
        </div>
        <DemoCallout>
          {n === 1
            ? 'One molecule is never half open. It flicks between two states, and only the share of time spent in each has a smooth law. Patch-clamp recordings look just like this.'
            : z < 3
              ? 'With so little charge to move, the voltage barely persuades a channel, and the curve is shallow. Nerves need a sharper switch.'
              : 'The voltage does a little work on the channel’s own charges, and that work, over kT, decides how often it is open. Each kT/ze multiplies the odds by e, which is how a few tens of millivolts can switch a nerve.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.free}>open</Key>
          <Key colour={INK.hot}>shut</Key>
          <Key colour={INK.work}>the channel’s own charge</Key>
          <Key colour={INK.exact} dashed>
            <span>
              1/(1 + e<sup>−ze(V − V½)/kT</sup>)
            </span>
          </Key>
          <Key colour={INK.measured}>measured, one standard error</Key>
        </Legend>
        <DemoNote>
          A two-state model with SI constants: half of the channels are open at {fixed(HALF, 0)} mV, an illustrative value, and the opening and shutting rates are in the ratio of the Boltzmann factor. Real
          channels have more states, and several parts that must all move. The points are kept as you change the voltage, so sweep it and fill in the curve; changing anything else clears them. Time is slowed for the eye.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
