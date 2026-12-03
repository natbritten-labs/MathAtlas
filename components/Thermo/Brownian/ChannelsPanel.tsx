'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, niceTicks } from '@/components/QFT/Vacuum/plot';
import { createMembrane, slidingMembrane, stepMembrane } from '@/lib/thermo/brownian';
import { R_GAS } from '@/lib/thermo/constants';
import { line, useGasLoop, useVisible } from '../Gas/shared';
import { INK, arrow, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/** A membrane with channels, and one that only water passes: wandering molecules even things out, or push. */

type Kind = 'channels' | 'sliding';
const KINDS: { value: Kind; label: string }[] = [
  { value: 'channels', label: 'Channels for the small ones' },
  { value: 'sliding', label: 'Only water passes, and the membrane slides' },
];
const SLICE = 1 / 240;
const SMALL_COUNT = 300;
const BIG_COUNT = 60;

interface Setup {
  kind: Kind;
  channels: number;
  left: number;
  right: number;
}
const DEFAULT: Setup = { kind: 'channels', channels: 6, left: 90, right: 30 };

function make(setup: Setup, seed: number) {
  const free = setup.kind === 'sliding';
  return {
    seed,
    t: 0,
    membrane: createMembrane({
      left: free ? 0 : SMALL_COUNT,
      right: 0,
      bigLeft: free ? setup.left : BIG_COUNT,
      bigRight: free ? setup.right : 0,
      channels: setup.channels,
      free,
      seed,
    }),
    history: [] as [number, number][],
    sum: 0,
    count: 0,
    steps: 0,
  };
}

export function ChannelsPanel() {
  const [setup, setSetup] = useState(DEFAULT);
  const [running, setRunning] = useState(true);
  const [visible, watch] = useVisible();
  const sim = useRef<ReturnType<typeof make> | null>(null);
  sim.current ??= make(DEFAULT, 1);
  const s = sim.current;
  const sliding = setup.kind === 'sliding';
  const exact = slidingMembrane(setup.left, setup.right);

  const smallLeft = () => {
    let c = 0;
    for (let i = 0; i < s.membrane.n; i++) if (!s.membrane.big[i] && s.membrane.x[i] < s.membrane.at) c++;
    return c;
  };
  const step = (h: number) => {
    stepMembrane(s.membrane, h);
    s.t += h;
    s.steps++;
    if (s.steps % 12 === 0) {
      const value = sliding ? s.membrane.at / s.membrane.width : smallLeft();
      s.history.push([s.t, value]);
      if (s.history.length > 800) s.history = s.history.filter((_, i) => i % 2 === 0);
      if (s.t > 15) {
        s.sum += value;
        s.count++;
      }
    }
  };
  const { tick, advance, redraw } = useGasLoop(step, running && visible, 1.5, SLICE);

  const rebuild = (over: Partial<Setup> = {}) => {
    const next = { ...setup, ...over };
    setSetup(next);
    sim.current = make(next, s.seed + 1);
    setRunning(true);
    redraw();
  };
  const setChannels = (channels: number) => {
    // Opening a channel is something that happens to this membrane: carry on.
    setSetup({ ...setup, channels });
    s.membrane.channels = channels;
    redraw();
  };

  const pictureRef = useCanvas(
    (ctx, w, h) => {
      const m = s.membrane;
      const sx = (w - 24) / m.width;
      const sy = (h - 24) / m.height;
      const X = (x: number) => 12 + x * sx;
      const Y = (y: number) => h - 12 - y * sy;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.07)';
      ctx.fillRect(12, 12, w - 24, h - 24);
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(12, 12, w - 24, h - 24);
      for (let i = 0; i < m.n; i++) disc(ctx, X(m.x[i]), Y(m.y[i]), m.big[i] ? 4.5 : 2, m.big[i] ? INK.energy : INK.other);
      const mx = X(m.at);
      if (sliding) {
        line(ctx, mx, 12, mx, h - 12, INK.entropy, 4, [3, 3]);
        const pull = setup.left / Math.max(0.02, m.at) - setup.right / Math.max(0.02, m.width - m.at);
        const size = Math.max(-60, Math.min(60, pull * 0.8));
        if (Math.abs(size) > 3) arrow(ctx, mx, h / 2, size, 0, INK.pressure, 3);
        line(ctx, X(exact.mean * m.width), 12, X(exact.mean * m.width), h - 12, INK.exact, 1.5, [6, 4]);
      } else {
        const pitch = m.height / Math.max(1, m.channels);
        let from = 0;
        for (let c = 0; c < m.channels; c++) {
          const middle = (c + 0.5) * pitch;
          line(ctx, mx, Y(from), mx, Y(middle - m.half), INK.entropy, 4);
          from = middle + m.half;
        }
        line(ctx, mx, Y(from), mx, Y(m.height), INK.entropy, 4);
      }
    },
    [tick, setup],
  );
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const span = Math.max(20, s.t);
      const top = sliding ? 1 : SMALL_COUNT;
      const plot = makePlot(w, h, [0, span], [0, top], { left: 60, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, niceTicks(0, span, 5), niceTicks(0, top, 4), {
        xLabel: 'time',
        yLabel: sliding ? 'place of the membrane' : 'small ones at first side',
        fmtY: (v) => fixed(v, sliding ? 2 : 0),
      });
      const target = sliding ? exact.mean : SMALL_COUNT / 2;
      const scatter = sliding ? exact.spread : Math.sqrt(SMALL_COUNT) / 2;
      ctx.fillStyle = 'rgba(45, 212, 191, 0.12)';
      ctx.fillRect(plot.left, plot.y(target + scatter), plot.width, plot.y(target - scatter) - plot.y(target + scatter));
      line(ctx, plot.left, plot.y(target), plot.left + plot.width, plot.y(target), INK.exact, 1.5, [6, 4]);
      drawCurve(ctx, plot, s.history, INK.measured, 2);
      label(ctx, sliding ? 'equal crowding' : setup.channels ? 'equal shares' : 'equal shares, with no way to reach them', plot.left + plot.width - 6, plot.y(target) - 12, INK.exact, 'right');
    },
    [tick, setup],
  );

  const m = s.membrane;
  const now = sliding ? m.at / m.width : smallLeft();
  const crowdL = setup.left / Math.max(0.02, m.at);
  const crowdR = setup.right / Math.max(0.02, m.width - m.at);

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas ref={pictureRef} className="h-[230px] w-full sm:h-[320px]" role="img" aria-label={sliding ? 'A sliding membrane with big molecules on both sides.' : `A membrane with ${setup.channels} channels, small and big molecules.`} />
        <canvas ref={chartRef} className="h-[210px] w-full" role="img" aria-label="How the two sides even out over time." />
      </div>
      <DemoControls>
        <OptionGroup options={KINDS} value={setup.kind} onValueChange={(kind) => rebuild({ kind })} aria-label="Kind of membrane" />
        <SimButtons running={running} onToggle={() => setRunning((v) => !v)} onStep={() => advance(0.1)} onReset={() => rebuild()} />
        {sliding ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <LabeledSlider label="Big molecules before the membrane" value={setup.left} min={0} max={120} step={5} onValueChange={(v) => rebuild({ left: v })} tone="orange" />
            <LabeledSlider label="Big molecules beyond it" value={setup.right} min={0} max={120} step={5} onValueChange={(v) => rebuild({ right: v })} tone="orange" />
          </div>
        ) : (
          <LabeledSlider label="Open channels" value={setup.channels} min={0} max={20} onValueChange={setChannels} tone="violet" />
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {sliding ? (
            <>
              <DemoStat value={fixed(now, 2)} label="place of the membrane now (0 to 1)" />
              <DemoStat value={s.count > 20 ? fixed(s.sum / s.count, 3) : '—'} label="its average place, after time 15" />
              <DemoStat value={`${fixed(exact.mean, 3)} ± ${fixed(exact.spread, 3)}`} label="theory: (n + 1)/(n + n′ + 2), and how far it wanders" tone="teal" />
              <DemoStat value={`${fixed(crowdL, 0)} | ${fixed(crowdR, 0)}`} label="osmotic pressures on the two faces, kT per unit of area" tone="fuchsia" />
            </>
          ) : (
            <>
              <DemoStat value={`${now} | ${SMALL_COUNT - now}`} label="small molecules on the two sides" />
              <DemoStat value={`${BIG_COUNT} | 0`} label="big ones, which do not fit through" tone="orange" />
              <DemoStat value={s.count > 20 ? fixed(s.sum / s.count, 0) : '—'} label="average on the first side, after time 15" />
              <DemoStat value={`${SMALL_COUNT / 2} ± ${fixed(Math.sqrt(SMALL_COUNT) / 2, 0)}`} label="theory, once they have had time" tone="teal" />
            </>
          )}
        </div>
        <DemoCallout>
          {sliding
            ? setup.left === setup.right
              ? 'Equally many on both sides: the membrane is nudged evenly, and wanders about the middle.'
              : 'Water goes freely through and the big molecules do not, so each of them that bounces off pushes the membrane a little. It moves until both sides are equally crowded: the crowded side has drunk water from the other. That push is osmotic pressure, and it is why a blood cell put into pure water swells and bursts.'
            : setup.channels === 0
              ? 'All shut. The membrane is as good as a wall.'
              : 'A molecule finds a channel by bumbling into it. Nothing pumps, and nothing at the channel knows which side is fuller; more find it from the fuller side. The big ones stay where they were, and their share never evens out.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.other}>small molecules</Key>
          <Key colour={INK.energy}>big molecules</Key>
          <Key colour={INK.entropy}>membrane</Key>
          <Key colour={INK.exact} dashed>
            even crowding, with its scatter
          </Key>
          {sliding && <Key colour={INK.pressure}>net push</Key>}
        </Legend>
        <DemoNote>
          The simulation’s own units, k = 1, in a flat box; the water itself is not drawn. Dissolved molecules are walkers that ignore one another, which is the ideal dilute solution: van ’t Hoff found in the 1880s that it
          presses on a membrane as hard as a gas of the same number would, ΠV = nRT. One mole per litre at 25 °C is {fixed((1000 * R_GAS * 298.15) / 101325, 1)} atmospheres. The membrane makes small random slides, refused when a molecule
          is in the way, so its motion is schematic and its resting place exact.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
