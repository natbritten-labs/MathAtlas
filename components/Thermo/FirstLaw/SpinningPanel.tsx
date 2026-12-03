'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { createDumbbells, dumbbellEnergies, heatFlight, stepDumbbells, type Dumbbells } from '@/lib/thermo/first-law';
import { createGas, stepGas, temperatureOf, type Gas } from '@/lib/thermo/gas';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { inSlices, line, speedColour, useRedraw } from './shared';

/**
 * Discs and dumbbells given the same energy. Collisions set the dumbbells
 * spinning until the spin holds a third of it, so they end up cooler: the same
 * heat buys less temperature.
 */

const N = 100;
const ADD = 0.5; // energy per molecule per press
const MOST = 4; // energy per molecule at which heating stops
const AVERAGE = 2.5; // simulated time averaged for a dot
const SETTLE = 1.5; // and waited after each heating

interface Sim {
  discs: Gas;
  bells: Dumbbells;
  energy: number;
  since: number;
  sums: { time: number; discs: number; across: number; up: number; spin: number };
  dots: { energy: number; discs: number; bells: number }[];
  stamped: boolean;
}

const noSums = () => ({ time: 0, discs: 0, across: 0, up: 0, spin: 0 });

function newSim(seed: number): Sim {
  return {
    discs: createGas({ n: N, width: 1, height: 1, radius: 0.016, temperature: 1, seed }),
    bells: createDumbbells(N, 1, seed),
    energy: 1,
    since: 0,
    sums: noSums(),
    dots: [],
    stamped: false,
  };
}

export function SpinningPanel() {
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const seed = useRef(2);
  const ref = useRef<Sim | null>(null);
  if (!ref.current) ref.current = newSim(2);
  const s = ref.current;

  const advance = (dt: number) => {
    const sim = ref.current;
    if (!sim) return;
    inSlices(dt, (h) => {
      stepGas(sim.discs, h);
      stepDumbbells(sim.bells, h);
      sim.since += h;
      if (sim.since < SETTLE || sim.stamped) return;
      const e = dumbbellEnergies(sim.bells);
      sim.sums.time += h;
      sim.sums.discs += temperatureOf(sim.discs) * h;
      sim.sums.across += e.across * h;
      sim.sums.up += e.up * h;
      sim.sums.spin += e.spin * h;
      if (sim.sums.time >= AVERAGE) {
        sim.stamped = true;
        sim.dots.push({
          energy: sim.energy,
          discs: sim.sums.discs / sim.sums.time,
          bells: (sim.sums.across + sim.sums.up) / sim.sums.time,
        });
      }
    });
    redraw();
  };
  useAnimationLoop(advance, running);

  const heat = () => {
    heatFlight(s.discs.vx, s.discs.vy, N, ADD);
    heatFlight(s.bells.vx, s.bells.vy, N, ADD);
    s.energy += ADD;
    s.since = 0;
    s.sums = noSums();
    s.stamped = false;
    setRunning(true);
    redraw();
  };

  const now = dumbbellEnergies(s.bells);
  const last = s.dots[s.dots.length - 1];

  const boxRef = useCanvas(
    (ctx, width, height) => {
      const scale = Math.min((width - 36) / 2, height - 44);
      const gap = (width - 2 * scale) / 3;
      const bottom = height - 12;
      [0, 1].forEach((k) => {
        const left = gap + k * (scale + gap);
        ctx.fillStyle = INK.panel;
        ctx.fillRect(left, bottom - scale, scale, scale);
        ctx.strokeStyle = INK.muted;
        ctx.lineWidth = 2;
        ctx.strokeRect(left - 1, bottom - scale - 1, scale + 2, scale + 2);
        label(ctx, k === 0 ? 'discs' : 'dumbbells', left + scale / 2, bottom - scale - 12, k === 0 ? INK.other : INK.energy, 'center');
        if (k === 0) {
          const g = s.discs;
          for (let i = 0; i < g.n; i++) disc(ctx, left + g.x[i] * scale, bottom - g.y[i] * scale, Math.max(2, g.r[i] * scale), speedColour(g.vx[i], g.vy[i]));
        } else {
          const d = s.bells;
          const r = Math.max(1.6, d.radius * scale);
          for (let i = 0; i < d.n; i++) {
            const cx = left + d.x[i] * scale;
            const cy = bottom - d.y[i] * scale;
            const ox = (Math.cos(d.angle[i]) * d.length * scale) / 2;
            const oy = (-Math.sin(d.angle[i]) * d.length * scale) / 2;
            const colour = speedColour(d.vx[i], d.vy[i]);
            line(ctx, cx - ox, cy - oy, cx + ox, cy + oy, colour, Math.max(1.5, r * 0.8));
            disc(ctx, cx - ox, cy - oy, r, colour);
            disc(ctx, cx + ox, cy + oy, r, colour);
          }
        }
      });
    },
    [tick],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 4.2], [0, 4.2], { left: 46, right: 14, top: 16, bottom: 38 });
      drawAxes(ctx, plot, [0, 1, 2, 3, 4], [0, 1, 2, 3, 4], { xLabel: 'temperature T', yLabel: 'energy per molecule' });
      drawCurve(ctx, plot, [[0, 0], [4.2, 4.2]], INK.exact, 1.5, [6, 4]);
      drawCurve(ctx, plot, [[0, 0], [2.8, 4.2]], INK.exact, 1.5, [6, 4]);
      label(ctx, 'slope 1', plot.x(3.5), plot.y(3.5) + 18, INK.exact, 'left');
      label(ctx, 'slope 3/2', plot.x(2.3), plot.y(3.45) - 14, INK.exact, 'right');
      for (const d of s.dots) {
        disc(ctx, plot.x(d.discs), plot.y(d.energy), 4.5, INK.other);
        disc(ctx, plot.x(d.bells), plot.y(d.energy), 4.5, INK.energy);
      }
      ctx.lineWidth = 2;
      for (const [T, colour] of [[temperatureOf(s.discs), INK.other], [now.across + now.up, INK.energy]] as [number, string][]) {
        ctx.strokeStyle = colour;
        ctx.beginPath();
        ctx.arc(plot.x(T), plot.y(s.energy), 8, 0, 2 * Math.PI);
        ctx.stroke();
      }
    },
    [tick],
  );

  const barsRef = useCanvas(
    (ctx, width) => {
      const x = 92;
      const span = Math.max(20, width - x - 70);
      const max = Math.max(0.8, s.energy * 0.6);
      const rows: [string, number, string][] = [
        ['across', now.across, INK.cold],
        ['up and down', now.up, INK.other],
        ['spinning', now.spin, INK.energy],
      ];
      rows.forEach(([name, value, colour], i) => {
        const y = 12 + i * 22;
        label(ctx, name, 12, y + 7, colour);
        ctx.fillStyle = INK.grid;
        ctx.fillRect(x, y, span, 13);
        ctx.fillStyle = colour;
        ctx.fillRect(x, y, span * Math.min(1, value / max), 13);
        label(ctx, fixed(value, 2), width - 12, y + 7, colour, 'right');
      });
      const third = x + (span * now.total) / 3 / max;
      line(ctx, third, 6, third, 76, INK.exact, 2, [5, 3]);
      label(ctx, 'an equal third', third, 86, INK.exact, 'center');
    },
    [tick],
  );

  return (
    <>
      <div className="grid md:grid-cols-[1.25fr_1fr]" style={{ background: INK.background }}>
        <div>
          <canvas ref={boxRef} className="h-[230px] w-full sm:h-[290px]" role="img" aria-label="A box of 100 discs beside a box of 100 spinning dumbbells, with the same total energy" />
          <canvas ref={barsRef} className="h-[96px] w-full" role="img" aria-label={`Energy per dumbbell: across ${fixed(now.across, 2)}, up and down ${fixed(now.up, 2)}, spinning ${fixed(now.spin, 2)}`} />
        </div>
        <canvas ref={chartRef} className="h-[280px] w-full md:h-full" role="img" aria-label="Energy per molecule against temperature for both gases" />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={heat} disabled={s.energy + ADD > MOST + 1e-9}>
            Heat both by {ADD} each
          </ActionButton>
          <SimButtons
            running={running}
            onToggle={() => setRunning((r) => !r)}
            onStep={() => advance(0.04)}
            onReset={() => {
              ref.current = newSim(++seed.current);
              redraw();
            }}
            resetLabel="Start again"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fixed(now.total, 6)} label="energy per dumbbell: conserved between heatings" tone="orange" />
          <DemoStat value={fixed(now.across + now.up, 2)} label="dumbbells’ temperature: energy of flight" />
          <DemoStat value={last ? fixed(last.energy / last.discs, 3) : '…'} label="energy ÷ temperature, discs (predicted: 1)" tone="teal" />
          <DemoStat value={last ? fixed(last.energy / last.bells, 3) : '…'} label="energy ÷ temperature, dumbbells (predicted: 1.5)" tone="teal" />
        </div>
        <DemoCallout>
          Both gases were given the same energy, and the dumbbells began by flying without spinning. Collisions soon set them turning, and the spin takes its equal share: a third of the energy. Less is left
          for flight, and flight is what a thermometer feels. A molecule with more ways to move needs more heat for the same rise in temperature.
        </DemoCallout>
        <Legend>
          <Key colour={INK.other}>discs</Key>
          <Key colour={INK.energy}>dumbbells</Key>
          <Key colour={INK.exact} dashed>
            equal shares, ½kT for each way of moving
          </Key>
        </Legend>
        <DemoNote>
          100 molecules in each box, k = 1, insulated. The dumbbells are rigid, with all their mass at the two ends, and their collisions are smooth and elastic; energy is conserved to rounding. Heat is
          added to the flight alone, and sharing it out is left to the collisions. Filled dots are averages over {AVERAGE} time units after settling; rings show the present moment, which flickers by several per cent with
          so few molecules. In three dimensions a rigid molecule in a line has five ways of moving: three of flight and two of spin.
        </DemoNote>
      </DemoControls>
    </>
  );
}
