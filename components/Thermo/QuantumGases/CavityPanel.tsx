'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed, niceTicks, sig } from '@/components/QFT/Vacuum/plot';
import { C_LIGHT, H_PLANCK, K_B } from '@/lib/thermo/constants';
import { RunningMean } from '@/lib/thermo/kinetic';
import { type Cavity, cavityEnergies, cavityPrediction, createCavity, meanQuanta, stepCavity } from '@/lib/thermo/quantum-gases';
import { INK, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { line, stairs, useVisible } from '../Gas/shared';
import { SMALL, drawQuanta, useDrag, useRedraw } from '../SecondLaw/shared';
import { withError } from '../Boltzmann/shared';
import { heading } from './shared';

/** Every standing light wave in a small oven, with quanta hopping in and out of the walls, and the spectrum they add up to. */

const TOP = 24;
const MARGIN = { left: 54, right: 14, top: 18, bottom: 38 };
/** Frames left out of the averages after a change. */
const WARM = 25;

interface Sim {
  cavity: Cavity;
  sum: Float64Array;
  frames: number;
  wait: number;
  total: RunningMean;
}

const emptySums = () => ({ sum: new Float64Array(TOP + 1), frames: 0, wait: WARM, total: new RunningMean() });

export function CavityPanel() {
  const [kT, setKT] = useState(3);
  const [logH, setLogH] = useState(0);
  const [shell, setShell] = useState(3);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const clock = useRef(0);
  const h = 10 ** logH;

  const ref = useRef<Sim | null>(null);
  if (!ref.current) ref.current = { cavity: createCavity(TOP, 7), ...emptySums() };
  const s = ref.current;
  const predicted = useMemo(() => cavityPrediction(s.cavity, kT, h), [s, kT, h]);
  const restart = () => Object.assign(s, emptySums());

  const advance = () => {
    stepCavity(s.cavity, kT, h, 3);
    if (s.wait > 0) s.wait--;
    else {
      const e = cavityEnergies(s.cavity, h);
      let total = 0;
      for (let i = 0; i <= TOP; i++) {
        s.sum[i] += e[i];
        total += e[i];
      }
      s.frames++;
      s.total.add(total);
    }
    redraw();
  };
  useAnimationLoop((dt) => {
    clock.current += dt;
    advance();
  }, running && visible);

  const peak = Math.max(...predicted);
  const classicalTotal = kT * s.cavity.f.length;
  const predictedTotal = predicted.reduce((a, b) => a + b, 0);
  const modes = s.cavity.modes[shell];
  const meanE = predicted[shell] / modes;
  const measuredE = s.frames > 0 ? s.sum[shell] / s.frames / modes : NaN;

  const plotFor = (w: number, ht: number) => makePlot(w, ht, [0, TOP + 0.5], [0, peak * 1.9], MARGIN);
  const chartRef = useCanvas(
    (ctx, w, ht) => {
      const plot = plotFor(w, ht);
      drawAxes(ctx, plot, [0, 4, 8, 12, 16, 20, 24], niceTicks(0, peak * 1.9, 4), {
        xLabel: 'frequency of the wave (half-waves along the box)',
        yLabel: 'energy held',
        fmtY: (v) => sig(v, 2),
      });
      const x0 = plot.x(shell - 0.5);
      ctx.fillStyle = 'rgba(251, 113, 133, 0.16)';
      ctx.fillRect(x0, plot.top, plot.x(shell + 0.5) - x0, plot.height);
      if (s.frames > 0) {
        ctx.fillStyle = INK.energy;
        ctx.globalAlpha = 0.6;
        for (let i = 1; i <= TOP; i++) {
          const y = Math.max(plot.top, plot.y(s.sum[i] / s.frames));
          const left = plot.x(i - 0.42);
          ctx.fillRect(left, y, plot.x(Math.min(TOP + 0.42, i + 0.42)) - left, plot.top + plot.height - y);
        }
        ctx.globalAlpha = 1;
      }
      drawCurve(ctx, plot, stairs(Array.from(s.cavity.modes, (m) => m * kT), -0.5, TOP + 0.5), INK.other, 2);
      drawCurve(ctx, plot, stairs(predicted, -0.5, TOP + 0.5), INK.exact, 2.5, [6, 4]);
      const exit = s.cavity.modes.findIndex((m) => m * kT > peak * 1.9);
      label(ctx, 'kT for every wave ↑', exit < 0 ? plot.x(12) : plot.x(exit + 0.5) + 6, plot.top + 14, INK.other, exit < 0 ? 'center' : 'left', SMALL);
    },
    [kT, h, tick, shell],
  );
  const drag = useDrag((x) => {
    const el = chartRef.current;
    if (el) setShell(clamp(Math.round(plotFor(el.clientWidth, el.clientHeight).xInv(x)), 2, TOP));
  });

  const waveRef = useCanvas(
    (ctx, w, ht) => {
      heading(ctx, 'one of its waves', w / 2);
      const side = Math.min(w - 20, ht - 40);
      const x0 = (w - side) / 2;
      const y0 = 26;
      // A wave with this many half-waves, spread over two directions so it can be drawn flat.
      const a = Math.max(1, Math.round(shell * 0.6));
      const b = Math.max(1, Math.round(Math.sqrt(Math.max(1, shell * shell - a * a))));
      const swing = Math.cos(clock.current * (1.5 + shell * 0.35));
      const loud = clamp(0.25 + 0.75 * Math.sqrt(measuredE / kT || 0), 0.12, 1);
      const cells = 48;
      const size = side / cells;
      for (let i = 0; i < cells; i++) {
        for (let j = 0; j < cells; j++) {
          const v = Math.sin((a * Math.PI * (i + 0.5)) / cells) * Math.sin((b * Math.PI * (j + 0.5)) / cells) * swing * loud;
          ctx.fillStyle = v > 0 ? `rgba(251, 191, 36, ${v})` : `rgba(56, 189, 248, ${-v})`;
          const [px, py] = [Math.round(x0 + i * size), Math.round(y0 + j * size)];
          ctx.fillRect(px, py, Math.round(x0 + (i + 1) * size) - px, Math.round(y0 + (j + 1) * size) - py);
        }
      }
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(x0, y0, side, side);
    },
    [shell, tick],
  );

  const quantaRef = useCanvas(
    (ctx, w, ht) => {
      const list: number[] = [];
      const { cavity } = s;
      const room = Math.min(40, Math.floor((w - 30) / 7));
      for (let i = 0; i < cavity.f.length && list.length < room; i++) if (cavity.shell[i] === shell) list.push(cavity.quanta[i]);
      const tallest = Math.max(4, Math.ceil(5 * meanQuanta((h * shell) / kT)));
      heading(ctx, `quanta in ${list.length === modes ? 'its' : `${list.length} of its`} ${modes} waves`, w / 2);
      if (tallest <= 60) drawQuanta(ctx, list.map((q) => Math.min(q, tallest)), 0, list.length, 15, 28, w - 30, ht - 48, tallest, INK.energy);
      else {
        // Too many quanta to draw one by one: solid columns.
        const pitch = (w - 30) / list.length;
        ctx.fillStyle = INK.energy;
        list.forEach((q, i) => {
          const tall = Math.min(1, q / tallest) * (ht - 48);
          ctx.fillRect(15 + i * pitch + 0.5, ht - 20 - tall, Math.max(1, pitch - 1), tall);
        });
      }
      const y = ht - 20 - (meanQuanta((h * shell) / kT) / tallest) * (ht - 48);
      line(ctx, 15, y, w - 15, y, INK.exact, 1.5, [5, 4]);
      label(ctx, 'average', w - 18, y - 9, INK.exact, 'right', SMALL);
    },
    [shell, kT, h, tick],
  );

  return (
    <div ref={watch}>
      <div style={{ background: INK.background }}>
        <canvas
          ref={chartRef}
          className="h-[300px] w-full cursor-ew-resize touch-pan-y"
          role="img"
          aria-label={`Energy held by the waves of each frequency, at temperature ${fixed(kT, 2)}. Bars from the simulation follow Planck’s law; the classical curve runs off the top.`}
          {...drag}
        />
        <div className="grid grid-cols-[2fr_3fr]">
          <canvas ref={waveRef} className="h-[190px] w-full" role="img" aria-label="A standing wave of the chosen frequency." />
          <canvas ref={quantaRef} className="h-[190px] w-full" role="img" aria-label="The number of quanta in waves of the chosen frequency." />
        </div>
      </div>
      <DemoControls>
        <SimButtons
          running={running}
          onToggle={() => setRunning(!running)}
          onStep={advance}
          onReset={() => {
            s.cavity = createCavity(TOP, 7);
            restart();
            redraw();
          }}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Temperature of the walls, kT"
            value={kT}
            displayValue={fixed(kT, 2)}
            min={0.4}
            max={4}
            step={0.05}
            onValueChange={(v) => {
              setKT(v);
              restart();
            }}
            tone="rose"
          />
          <LabeledSlider
            label="Size of the packets, h"
            value={logH}
            displayValue={h === 1 ? 'as it is' : `${sig(h, 2)} × real`}
            min={-1.3}
            max={0}
            step={0.05}
            onValueChange={(v) => {
              setLogH(v);
              restart();
            }}
          />
          <LabeledSlider label="Frequency to look at (or drag on the chart)" value={shell} min={2} max={TOP} onValueChange={setShell} />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sig(h * shell, 3)} label={`one quantum at frequency ${shell}; kT is ${sig(kT, 3)}`} tone="orange" />
          <DemoStat value={`${fixed(measuredE, 3)} / ${fixed(meanE, 3)}`} label="average energy of each such wave: simulated / Planck" tone="teal" />
          <DemoStat value={`${withError(s.total.mean, s.total.error, (v) => sig(v, v > 100 ? 4 : 2))} / ${sig(predictedTotal, 4)}`} label="all the energy in the oven: simulated / Planck" tone="teal" />
          <DemoStat value={sig(classicalTotal, 4)} label="the classical answer, counting only this far; eight times more for every doubling" tone="emerald" />
        </div>
        <DemoCallout>
          {h < 0.3
            ? 'Packets this small are hardly packets: nearly every wave drawn holds its kT, and the spectrum climbs along the classical curve until it runs out of chart. Make h smaller still and it would climb for ever. The classical answer is the limit in which h is nothing.'
            : h * shell > 2.5 * kT
              ? `At frequency ${shell} a single quantum costs ${sig((h * shell) / kT, 2)} kT. The walls can rarely pay, and almost every wave stands empty. There are plenty of waves up here; they just hold nothing.`
              : `At frequency ${shell} a quantum costs ${sig((h * shell) / kT, 2)} kT. Waves of lower frequency than this hold nearly kT each, as classical physics says. The trouble is the crowd of high ones, where the number of waves keeps growing.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.energy}>simulated, averaged</Key>
          <Key colour={INK.exact} dashed>
            Planck
          </Key>
          <Key colour={INK.other}>classical</Key>
        </Legend>
        <DemoNote>
          Every one of the {s.cavity.f.length} standing waves of light in a perfect cubic box, up to frequency {TOP} in units of c/2L, is kept separately (both polarisations). Quanta hop between
          each wave and the walls by the Metropolis rule, with k = 1 and energies in units of real h × c/2L. For a real box a centimetre across, kT = {sig(kT, 2)} is {sig((kT * H_PLANCK * C_LIGHT) / (2 * 0.01 * K_B), 2)} K; a warm
          oven has the same curve with vastly more waves. The energy of the empty wave is left out.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
