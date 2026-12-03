'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { type Ramp, type RampPoint, createRamp, crystalEnergy, localOrder, rampBlock, rampTemperature } from '@/lib/thermo/lennard-jones';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { drawBox, fitFrame, useVisible } from '../Gas/shared';
import { useRedraw } from '../SecondLaw/shared';
import { PHASE, drawLJ, heading } from './shared';

/** Warm a crystal at constant pressure until it has melted and boiled, then cool it again: two steep rises, and hysteresis. */

const LOW = 0.15;
const HIGH = 0.75;
const PATIENCE = [20_000, 40_000, 80_000, 160_000, 320_000];

interface Past {
  up: RampPoint[];
  down: RampPoint[];
}

/** The steepest rise of heat with temperature in a stretch of a run, averaged over a few points. */
function steepest(points: RampPoint[]): RampPoint | null {
  let best: RampPoint | null = null;
  let most = 0;
  for (let i = 2; i < points.length - 2; i++) {
    const rise = points[i + 2].heat - points[i - 2].heat;
    if (rise > most) {
      most = rise;
      best = points[i];
    }
  }
  return most > 0.5 ? best : null;
}

export function RampPanel() {
  const [pressure, setPressure] = useState(0.02);
  const [patience, setPatience] = useState(2);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const [visible, watch] = useVisible();
  const seed = useRef(3);
  const past = useRef<Past[]>([]);
  const run = useRef<Ramp | null>(null);
  run.current ??= createRamp(0.02, LOW, HIGH, PATIENCE[2], seed.current);
  const r = run.current;
  const u0 = useMemo(() => crystalEnergy(), []);

  const restart = (p: number, level: number, keep: boolean) => {
    if (keep && r.up.length > 5) past.current = [...past.current, { up: r.up, down: r.down }].slice(-3);
    if (!keep) past.current = [];
    seed.current++;
    run.current = createRamp(p, LOW, HIGH, PATIENCE[level], seed.current);
    setRunning(true);
    redraw();
  };
  useChunkedLoop(
    (budget) => {
      const job = run.current;
      if (!job) return false;
      const deadline = performance.now() + budget;
      let more = true;
      while (more && performance.now() < deadline) for (let k = 0; more && k < 4; k++) more = rampBlock(job);
      redraw();
      return more;
    },
    running && visible && r.done < 2 * r.steps,
    { budgetMs: 8 },
  );

  const boxRef = useCanvas(
    (ctx, w, h) => {
      const { sim } = r;
      const span = Math.max(26, sim.width, sim.height);
      const f = fitFrame(span, span, 10, 24, w - 20, h - 34);
      // Centre the box itself in that square.
      f.x += ((span - sim.width) / 2) * f.scale;
      f.y -= ((span - sim.height) / 2) * f.scale;
      drawBox(ctx, f, 0, sim.width, sim.height, INK.pressure);
      drawLJ(ctx, sim, f, 'neighbours', localOrder(sim), rampTemperature(r));
      label(ctx, `kT = ${fixed(rampTemperature(r), 2)}, ${r.done < r.steps ? 'warming' : r.done < 2 * r.steps ? 'cooling' : 'finished'}`, 10, 12, r.done < r.steps ? INK.hot : INK.cold);
    },
    [tick],
  );
  const chartRef = useCanvas(
    (ctx, w, h) => {
      const plot = makePlot(w, h, [0.1, 0.8], [-3.2, 1.8], { left: 46, right: 12, top: 26, bottom: 38 });
      drawAxes(ctx, plot, [0.2, 0.4, 0.6, 0.8], [-3, -2, -1, 0, 1], { xLabel: 'temperature, kT (units of ε)', yLabel: 'heat content per particle (ε)' });
      heading(ctx, plot, 'energy plus pressure × area');
      drawCurve(ctx, plot, [[0.1, u0 + 0.2], [0.8, u0 + 1.6]], INK.exact, 1.5, [6, 4]);
      drawCurve(ctx, plot, [[0.1, 0.2], [0.8, 1.6]], INK.exact, 1.5, [6, 4]);
      label(ctx, 'thin gas: 2kT', plot.x(0.3), plot.y(0.6) - 13, INK.exact);
      label(ctx, 'stiff crystal: 2kT above rest', plot.x(0.79), plot.y(u0 + 1.2) + 26, INK.exact, 'right');
      for (const old of past.current) {
        drawCurve(ctx, plot, old.up.map((p) => [p.T, p.heat]), 'rgba(251, 113, 133, 0.28)', 1.25);
        drawCurve(ctx, plot, old.down.map((p) => [p.T, p.heat]), 'rgba(56, 189, 248, 0.28)', 1.25);
      }
      drawCurve(ctx, plot, r.up.map((p) => [p.T, p.heat]), INK.hot, 2);
      drawCurve(ctx, plot, r.down.map((p) => [p.T, p.heat]), INK.cold, 2);
      const last = r.down[r.down.length - 1] ?? r.up[r.up.length - 1];
      if (last) disc(ctx, plot.x(last.T), plot.y(last.heat), 5, r.down.length ? INK.cold : INK.hot);
    },
    [tick, u0],
  );

  const boiling = steepest(r.up);
  const back = steepest([...r.down].reverse());
  const progress = r.done / (2 * r.steps);
  const last = r.down[r.down.length - 1] ?? r.up[r.up.length - 1];
  return (
    <div ref={watch}>
      <div className="grid md:grid-cols-2" style={{ background: INK.background }}>
        <canvas ref={boxRef} className="h-[280px] w-full sm:h-[340px]" role="img" aria-label="168 particles in a box that changes its size to keep the pressure constant." />
        <canvas ref={chartRef} className="h-[280px] w-full sm:h-[340px]" role="img" aria-label="Heat content per particle against temperature, warming and then cooling." />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={() => setRunning((v) => !v)} disabled={r.done >= 2 * r.steps} primary={!running}>
            {r.done >= 2 * r.steps ? 'Finished' : running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => restart(pressure, patience, true)}>Run again, keeping this one</ActionButton>
          <ActionButton onClick={() => restart(pressure, patience, false)}>Clear</ActionButton>
          <span className="text-xs tabular-nums text-muted-foreground">{fixed(100 * progress, 0)}% done</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Pressure (ε/σ²)"
            value={pressure}
            displayValue={fixed(pressure, 3)}
            min={0.005}
            max={0.1}
            step={0.005}
            onValueChange={(v) => {
              setPressure(v);
              restart(v, patience, false);
            }}
            tone="purple"
          />
          <LabeledSlider
            label="Patience: time steps each way"
            value={patience}
            displayValue={`${PATIENCE[patience] / 1000} thousand`}
            min={0}
            max={PATIENCE.length - 1}
            onValueChange={(v) => {
              setPatience(v);
              restart(pressure, v, true);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={last ? fixed(last.heat, 2) : '—'} label="heat content per particle now (ε)" tone="orange" />
          <DemoStat value={last ? fixed(last.density, 3) : '—'} label="particles per σ² now" />
          <DemoStat value={boiling ? fixed(boiling.T, 2) : '—'} label="kT where the warming curve is steepest" tone="rose" />
          <DemoStat value={back && r.down.length > 10 ? fixed(back.T, 2) : '—'} label="kT where the cooling curve is steepest" tone="blue" />
        </div>
        <DemoCallout>
          {r.done < r.steps
            ? 'At first the heat goes into shaking, and the curve climbs 2kT per particle: kT of motion and kT of stretching. Then come the steep parts. Heat is still going in, but the temperature hardly rises: the heat is pulling particles apart. That is latent heat.'
            : r.done < 2 * r.steps
              ? 'Now it is cooling, and it does not come back the same way. The gas stays a gas well below the temperature at which the liquid boiled, because a drop has to get started. The last demo is about that delay.'
              : pressure >= 0.06
                ? 'At a pressure this high the boiling jump has gone: between liquid and gas there is only a steep slope, nearly the same both ways. Melting keeps its step.'
                : 'Two steep rises on the way up, melting and boiling, and a late return. Run it again with more patience, keeping this one: the loop narrows. It is a delay, not a law.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.hot}>warming</Key>
          <Key colour={INK.cold}>cooling</Key>
          <Key colour={INK.exact} dashed>
            stiff crystal and thin gas, 2kT each
          </Key>
          <Key colour={PHASE.solid}>hexagon</Key>
          <Key colour={PHASE.liquid}>three or more neighbours</Key>
          <Key colour={PHASE.gas}>two or fewer</Key>
        </Legend>
        <DemoNote>
          168 discs, k = ε = σ = 1, edges joined to one another; the box changes its area by small random steps accepted so as to hold the pressure (Monte Carlo), between blocks of ten steps of
          molecular dynamics. At constant pressure heat goes into energy plus pressure × area, plotted per particle. In the plane a thin gas holds 2kT (in space 5/2 kT). With so few particles the jumps are
          rounded and differ from run to run, the warming is fast, and the crystal that forms on cooling may be full of holes. Faint curves are earlier runs.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
