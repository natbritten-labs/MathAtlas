'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  ToggleButton,
} from '@/components/shared/DemoControls';
import {
  addPacket,
  makeWave,
  massProfile,
  stepWave,
  waveDensities,
  waveScales,
  waveTotals,
  type WaveDensities,
  type WaveParams,
  type WaveState,
  type WaveTotals,
} from '@/lib/qft/symmetry';
import { INK, label, phaseColour, useAnimationLoop, useCanvas } from '../shared/canvas';
import { percent } from './shared';

/**
 * A classical complex field on a ring, evolved by a leapfrog scheme. Its
 * energy, momentum and charge are measured from the running state every
 * frame. Three switches each remove one symmetry of the equations — time
 * translation, space translation, phase rotation — and the one quantity
 * that symmetry was protecting starts to drift.
 */

const SITES = 256;
const DX = 0.25;
const LENGTH = SITES * DX;
const DT = 0.01;
const STEPS_PER_FRAME = 10;
const T_END = 60;
const AMPLITUDE_AXIS = 1.45;

const ENERGY = '#fb923c';
const MOMENTUM = '#2dd4bf';
const CHARGE = INK.gauge;

const BASE: WaveParams = {
  m2: 1,
  lambda: 0.5,
  drive: 0,
  driveFrequency: 0.5,
  bumpHeight: 0,
  bumpCentre: 24,
  bumpWidth: 1.5,
  phaseBias: 0,
};
const DRIVE = 0.3;
const BUMP = 3;
const BIAS = 0.4;

interface Broken {
  time: boolean;
  space: boolean;
  phase: boolean;
}

interface Sim {
  state: WaveState;
  params: WaveParams;
  start: WaveTotals;
  scale: WaveTotals;
  densities: WaveDensities;
  /** The value of each density drawn at full height. */
  peak: WaveTotals;
  /** Time, and the drift of each total as a fraction of ∫|density| at the start. */
  history: { t: number; energy: number; momentum: number; charge: number }[];
}

function createSim(broken: Broken): Sim {
  const params: WaveParams = {
    ...BASE,
    drive: broken.time ? DRIVE : 0,
    bumpHeight: broken.space ? BUMP : 0,
    phaseBias: broken.phase ? BIAS : 0,
  };
  const state = makeWave(SITES, DX);
  addPacket(state, { centre: 16, width: 2.5, amplitude: 1, k: 2, charge: 1 }, params.m2);
  addPacket(state, { centre: 48, width: 2.5, amplitude: 0.75, k: 1.5, charge: -1 }, params.m2);
  const densities = waveDensities(state, params);
  return {
    state,
    params,
    start: waveTotals(densities, DX),
    scale: waveScales(densities, DX),
    densities,
    peak: {
      energy: 2 * densities.energy.reduce((m, x) => Math.max(m, x), 0),
      momentum: 2 * densities.momentum.reduce((m, x) => Math.max(m, Math.abs(x)), 0),
      charge: 2 * densities.charge.reduce((m, x) => Math.max(m, Math.abs(x)), 0),
    },
    history: [{ t: 0, energy: 0, momentum: 0, charge: 0 }],
  };
}

function advance(sim: Sim, steps: number) {
  stepWave(sim.state, sim.params, DT, steps);
  sim.densities = waveDensities(sim.state, sim.params);
  const now = waveTotals(sim.densities, DX);
  sim.history.push({
    t: sim.state.t,
    energy: (now.energy - sim.start.energy) / sim.scale.energy,
    momentum: (now.momentum - sim.start.momentum) / sim.scale.momentum,
    charge: (now.charge - sim.start.charge) / sim.scale.charge,
  });
}

const ROWS = [
  { key: 'time', quantity: 'energy', symmetry: 'Shifting everything in time', conserved: 'Energy', colour: ENERGY },
  { key: 'space', quantity: 'momentum', symmetry: 'Shifting everything in space', conserved: 'Momentum', colour: MOMENTUM },
  { key: 'phase', quantity: 'charge', symmetry: 'Rotating the phase of φ', conserved: 'Charge', colour: CHARGE },
] as const;

export function ConservedCurrents() {
  const [broken, setBroken] = useState<Broken>({ time: false, space: false, phase: false });
  const [run, setRun] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [tick, setTick] = useState(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const sim = useMemo(() => createSim(broken), [broken, run]);
  const finished = sim.state.t >= T_END - 1e-9;

  useAnimationLoop(() => {
    if (sim.state.t >= T_END - 1e-9) {
      setPlaying(false);
      return;
    }
    advance(sim, STEPS_PER_FRAME);
    setTick((t) => t + 1);
  }, playing);

  const toggle = (key: keyof Broken, on: boolean) => {
    setBroken((b) => ({ ...b, [key]: on }));
    setPlaying(true);
  };

  const drift = sim.history[sim.history.length - 1];
  const worst = useMemo(() => {
    const w = { energy: 0, momentum: 0, charge: 0 };
    for (const h of sim.history) {
      w.energy = Math.max(w.energy, Math.abs(h.energy));
      w.momentum = Math.max(w.momentum, Math.abs(h.momentum));
      w.charge = Math.max(w.charge, Math.abs(h.charge));
    }
    return w;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sim, tick]);

  const fieldRef = useCanvas(
    (ctx, width, height) => {
      const { state, params, densities } = sim;
      const left = 12;
      const right = width - 12;
      const w = right - left;
      const column = w / SITES;
      const fieldTop = 26;
      const fieldBase = Math.round(height * 0.5);
      const fieldHeight = fieldBase - fieldTop;

      // The mass² profile, where it is not constant.
      const mass = massProfile(state, params);
      if (params.bumpHeight !== 0) {
        ctx.fillStyle = 'rgba(232, 121, 249, 0.16)';
        ctx.strokeStyle = INK.uv;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(left, fieldBase);
        for (let i = 0; i < SITES; i++) {
          const bump = (mass[i] - mass[(SITES * 3) / 4]) / BUMP;
          ctx.lineTo(left + (i + 0.5) * column, fieldBase - 0.55 * fieldHeight * bump);
        }
        ctx.lineTo(right, fieldBase);
        ctx.fill();
        ctx.stroke();
        label(ctx, 'bump in m²', left + (params.bumpCentre / LENGTH) * w, fieldBase - 0.55 * fieldHeight - 10, INK.uv, 'center');
      }

      // The ribbon: height |φ|, colour the phase.
      for (let i = 0; i < SITES; i++) {
        const a = state.a[i];
        const b = state.b[i];
        const r = Math.hypot(a, b);
        if (r < 0.004) continue;
        const h = Math.min(1, r / AMPLITUDE_AXIS) * fieldHeight;
        ctx.fillStyle = phaseColour(Math.atan2(b, a), 58);
        ctx.fillRect(left + i * column, fieldBase - h, column + 0.5, h);
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, fieldBase + 0.5);
      ctx.lineTo(right, fieldBase + 0.5);
      ctx.stroke();
      label(ctx, 'height |φ|, colour the phase of φ', left, 12, INK.text);
      label(ctx, `t = ${state.t.toFixed(1)}`, right, 12, INK.dim, 'right');
      if (params.drive !== 0) {
        label(ctx, `m² is now ${mass[(SITES * 3) / 4].toFixed(2)}`, right, 30, ENERGY, 'right');
      }

      // The three local densities.
      const bandGap = 6;
      const bandsTop = fieldBase + 14;
      const band = (height - bandsTop - 6 - 2 * bandGap) / 3;
      const drawBand = (index: number, values: Float64Array, name: string, colour: string, signed: boolean, scale: number) => {
        const top = bandsTop + index * (band + bandGap);
        const zero = signed ? top + band / 2 : top + band - 1;
        const reach = signed ? band / 2 - 1 : band - 14;
        ctx.fillStyle = INK.panel;
        ctx.fillRect(left, top, w, band);
        for (let i = 0; i < SITES; i++) {
          const v = Math.max(-1, Math.min(1, values[i] / scale));
          if (Math.abs(v) < 0.004) continue;
          ctx.fillStyle = index === 2 ? (v > 0 ? INK.particle : INK.antiparticle) : colour;
          const h = v * reach;
          ctx.fillRect(left + i * column, h > 0 ? zero - h : zero, column + 0.5, Math.abs(h));
        }
        if (signed) {
          ctx.strokeStyle = INK.grid;
          ctx.beginPath();
          ctx.moveTo(left, zero + 0.5);
          ctx.lineTo(right, zero + 0.5);
          ctx.stroke();
        }
        label(ctx, name, left + 4, top + 9, colour);
      };
      drawBand(0, densities.energy, 'energy density', ENERGY, false, sim.peak.energy);
      drawBand(1, densities.momentum, 'momentum density (up: moving right)', MOMENTUM, true, sim.peak.momentum);
      drawBand(2, densities.charge, 'charge density (amber +, blue −)', CHARGE, true, sim.peak.charge);
    },
    [tick, sim],
  );

  const chartRef = useCanvas(
    (ctx, width, height) => {
      const left = 14;
      const right = width - 14;
      const w = right - left;
      const gap = 10;
      const rowHeight = (height - 22 - 2 * gap - 8) / 3;
      ROWS.forEach((row, index) => {
        const top = 8 + index * (rowHeight + gap);
        const mid = top + rowHeight / 2;
        const range = Math.max(0.02, 1.25 * worst[row.quantity]);
        ctx.fillStyle = INK.panel;
        ctx.fillRect(left, top, w, rowHeight);
        ctx.strokeStyle = INK.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(left, mid + 0.5);
        ctx.lineTo(right, mid + 0.5);
        ctx.stroke();
        ctx.strokeStyle = row.colour;
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        sim.history.forEach((h, i) => {
          const px = left + (h.t / T_END) * w;
          const py = mid - (h[row.quantity] / range) * (rowHeight / 2 - 3);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        label(ctx, `${row.conserved.toLowerCase()}: change ${percent(drift[row.quantity])}`, left + 5, top + 10, row.colour);
        label(ctx, `scale ±${Math.round(100 * range)}%`, right - 4, top + 10, INK.dim, 'right');
      });
      label(ctx, 't = 0', left, height - 10, INK.dim);
      label(ctx, `time → ${T_END}`, right, height - 10, INK.dim, 'right');
    },
    [tick, sim, worst, drift],
  );

  const isBroken = (key: keyof Broken) => broken[key];
  const anyBroken = broken.time || broken.space || broken.phase;

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-5" style={{ background: INK.background }}>
        <canvas
          ref={fieldRef}
          className="h-[380px] w-full lg:col-span-3 lg:h-[430px]"
          role="img"
          aria-label={`A complex field on a ring at time ${sim.state.t.toFixed(1)}: two wave packets of opposite charge, drawn with height equal to the size of the field and colour equal to its phase, above strips showing the local energy, momentum and charge densities`}
        />
        <canvas
          ref={chartRef}
          className="h-[300px] w-full lg:col-span-2 lg:h-[430px]"
          role="img"
          aria-label={`Strip charts of the change in total energy (${percent(drift.energy)}), total momentum (${percent(drift.momentum)}) and total charge (${percent(drift.charge)}) since the start`}
        />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (finished) setRun((r) => r + 1);
              setPlaying((p) => !p || finished);
            }}
          >
            {playing ? 'Pause' : finished ? 'Play again' : 'Play'}
          </ActionButton>
          <ActionButton
            disabled={playing || finished}
            onClick={() => {
              advance(sim, STEPS_PER_FRAME);
              setTick((t) => t + 1);
            }}
          >
            Step
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRun((r) => r + 1);
              setPlaying(false);
            }}
          >
            Reset
          </ActionButton>
        </div>

        <div>
          <div className="mb-2 text-xs text-muted-foreground">
            Break a symmetry of the equations (each switch restarts the run):
          </div>
          <div className="flex flex-wrap gap-2">
            <ToggleButton pressed={broken.time} onPressedChange={(on) => toggle('time', on)} tone="orange">
              Make the laws change in time
            </ToggleButton>
            <ToggleButton pressed={broken.space} onPressedChange={(on) => toggle('space', on)} tone="teal">
              Put a bump in space
            </ToggleButton>
            <ToggleButton pressed={broken.phase} onPressedChange={(on) => toggle('phase', on)} tone="violet">
              Prefer a phase
            </ToggleButton>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[440px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-medium">Symmetry of the equations</th>
                <th className="py-1 pr-3 font-medium">Quantity it protects</th>
                <th className="py-1 pr-3 font-medium">Now</th>
                <th className="py-1 font-medium">Largest change so far</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr
                  key={row.key}
                  className="border-t transition-colors"
                  style={isBroken(row.key) ? { background: 'rgba(251, 113, 133, 0.12)' } : undefined}
                >
                  <td className="py-1.5 pr-3">{row.symmetry}</td>
                  <td className="py-1.5 pr-3 font-semibold" style={{ color: row.colour }}>
                    {row.conserved}
                  </td>
                  <td className="py-1.5 pr-3" style={{ color: isBroken(row.key) ? INK.vertex : INK.exact }}>
                    {isBroken(row.key) ? 'symmetry broken: not conserved' : 'symmetry intact: conserved'}
                  </td>
                  <td className="py-1.5 font-mono tabular-nums">{percent(worst[row.quantity]).replace('+', '')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={percent(drift.energy)} label="change in total energy" tone="orange" alarming={broken.time} />
          <DemoStat value={percent(drift.momentum)} label="change in total momentum" tone="teal" alarming={broken.space} />
          <DemoStat value={percent(drift.charge)} label="change in total charge" tone="violet" alarming={broken.phase} />
        </div>

        <DemoCallout tone="violet">
          {anyBroken ? (
            <>
              {broken.time && (
                <>
                  The mass now swells and shrinks with the clock, so an experiment run later is not the same
                  experiment: energy is pumped in and out, while momentum and charge do not notice.{' '}
                </>
              )}
              {broken.space && (
                <>
                  The bump marks one place as special. A packet that hits it is partly thrown back, and the recoil goes
                  into the bump, which is not part of the field: momentum changes; energy and charge do not.{' '}
                </>
              )}
              {broken.phase && (
                <>
                  The potential now prefers φ to be real, so the two components of the field oscillate at different
                  rates and charge of one sign turns steadily into the other; energy and momentum do not notice.{' '}
                </>
              )}
              Each switch moves exactly one line.
            </>
          ) : (
            <>
              The densities slosh from place to place and pass through each other in the collision, but the three
              totals do not move: momentum and charge hold to rounding error, energy to the accuracy of the time step.
              Nothing was put in by hand to make that happen. Each flat line is there because the equations do not
              change when everything is shifted in time, shifted in space, or rotated in phase.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Natural units ħ = c = 1. The field is classical: a complex number at each of {SITES} sites of a ring of
          length {LENGTH}, obeying the wave equation with potential m²|φ|² + λ|φ|⁴ (m = 1, λ = {BASE.lambda}), stepped
          by a leapfrog scheme with Δt = {DT}. The hue is the phase of φ. The left packet is built from
          positive-frequency waves and carries positive charge; the right one from negative-frequency waves and
          carries negative charge. Orange is energy, teal momentum, violet charge. Each change is quoted as a fraction
          of the amount present at the start counted without sign, because the two packets’ charges and momenta partly
          cancel. The switches are: m² multiplied by 1 + {DRIVE} sin({BASE.driveFrequency}t); a bump of height {BUMP}{' '}
          added to m² near x = {BASE.bumpCentre}; and a term −(h/2) Re(φ²) with h = {BIAS} added to the potential. The
          run stops at t = {T_END}.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
