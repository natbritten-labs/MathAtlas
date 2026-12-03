'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import {
  type RollerBody,
  type RollerId,
  ROLLERS,
  minFrictionForRolling,
  rollTime,
  rollerEnergy,
  rollingAcceleration,
  stepRoller,
} from '@/lib/mechanics/rotation';
import { INK, SERIES, label, useCanvas } from '../shared/canvas';
import { DEG, Key, Legend, energyBars, useSimulation } from './shared';

/**
 * Five bodies released together at the top of a ramp: four that roll without
 * slipping and a block that slides without friction. Each is stepped with
 * RK4 from the forces and the torque on it (`stepRoller`); the acceleration
 * is measured from the motion as 2 × distance ÷ time² and set beside the
 * prediction g sin θ ÷ (1 + β).
 */

const LENGTH = 3; // m of slope
const SPINNING = 'rgba(251, 191, 36, 0.45)';
const OPTIONS = ROLLERS.map((r, i) => ({ value: r.id, label: <span style={{ color: SERIES[i] }}>{r.name}</span> }));

type Sizes = Record<RollerId, { mass: number; radius: number }>;
const START_SIZES: Sizes = {
  block: { mass: 1, radius: 0.1 },
  solidSphere: { mass: 1, radius: 0.1 },
  disc: { mass: 1, radius: 0.1 },
  hollowSphere: { mass: 1, radius: 0.1 },
  hoop: { mass: 1, radius: 0.1 },
};

interface Race {
  y: number[][];
  t: number;
  finish: (number | null)[];
}
const fresh = (): Race => ({ y: ROLLERS.map(() => [0, 0, 0, 0]), t: 0, finish: ROLLERS.map(() => null) });

export function RampRace() {
  const [slopeDeg, setSlopeDeg] = useState(15);
  const [sizes, setSizes] = useState<Sizes>(START_SIZES);
  const [selected, setSelected] = useState<RollerId>('hoop');
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const slope = slopeDeg * DEG;
  const race = useRef<Race>(fresh());
  const bodies: RollerBody[] = ROLLERS.map((r) => ({ ...sizes[r.id], beta: r.beta }));

  const { tick, advance, redraw } = useSimulation(
    (h) => {
      const r = race.current;
      if (r.finish.every((f) => f !== null)) return;
      ROLLERS.forEach((_, i) => {
        if (r.finish[i] !== null) return;
        const before = r.y[i];
        const after = stepRoller(bodies[i], slope, before, h);
        if (after[0] >= LENGTH) {
          // Time of crossing the line, by interpolating within the step; the state is left as it was just before.
          r.finish[i] = r.t + (h * (LENGTH - before[0])) / (after[0] - before[0]);
        } else {
          r.y[i] = after;
        }
      });
      r.t += h;
      if (r.finish.every((f) => f !== null)) setRunning(false);
    },
    running,
    slow ? 0.25 : 1,
  );

  const release = () => {
    race.current = fresh();
    setRunning(true);
    redraw();
  };

  const r = race.current;
  const done = r.finish.every((f) => f !== null);
  const measured = ROLLERS.map((_, i) => {
    const t = r.finish[i] ?? r.t;
    const s = r.finish[i] !== null ? LENGTH : r.y[i][0];
    return t > 0 ? (2 * s) / (t * t) : NaN;
  });
  const energies = ROLLERS.map((_, i) => rollerEnergy(bodies[i], slope, r.y[i]));
  const hoop = ROLLERS.length - 1;

  const rampRef = useCanvas(
    (ctx, width, height) => {
      const gap = 50;
      const left = 26;
      const top = 40;
      const ppm = Math.min((width - left - 40) / (LENGTH * Math.cos(slope)), (height - top - 4 * gap - 30) / (LENGTH * Math.sin(slope)));
      const dx = Math.cos(slope) * ppm;
      const dy = Math.sin(slope) * ppm;
      ROLLERS.forEach((kind, i) => {
        const colour = SERIES[i];
        const x0 = left;
        const y0 = top + i * gap;
        ctx.save();
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 + LENGTH * dx, y0 + LENGTH * dy);
        ctx.stroke();
        // Finishing post.
        ctx.strokeStyle = INK.grid;
        ctx.beginPath();
        ctx.moveTo(x0 + LENGTH * dx, y0 + LENGTH * dy);
        ctx.lineTo(x0 + LENGTH * dx, y0 + LENGTH * dy - 22);
        ctx.stroke();
        const s = r.finish[i] !== null ? LENGTH : r.y[i][0];
        const size = 8 + 40 * sizes[kind.id].radius;
        // Centre of the body: on the slope, lifted by its drawn radius along the normal.
        const bx = x0 + s * dx + Math.sin(slope) * size;
        const by = y0 + s * dy - Math.cos(slope) * size;
        ctx.translate(bx, by);
        ctx.strokeStyle = colour;
        ctx.fillStyle = colour;
        if (kind.id === 'block') {
          ctx.rotate(slope);
          ctx.globalAlpha = 0.35;
          ctx.fillRect(-size, -size, 2 * size, 2 * size);
          ctx.globalAlpha = 1;
          ctx.lineWidth = 2;
          ctx.strokeRect(-size, -size, 2 * size, 2 * size);
        } else {
          // Turned so that the rim keeps pace with the slope: rolling without slipping.
          ctx.rotate(slope + (s * ppm) / size);
          ctx.lineWidth = kind.id === 'hoop' || kind.id === 'hollowSphere' ? 4 : 2;
          ctx.beginPath();
          ctx.arc(0, 0, size - ctx.lineWidth / 2, 0, 2 * Math.PI);
          ctx.globalAlpha = kind.id === 'solidSphere' ? 0.6 : kind.id === 'disc' ? 0.35 : kind.id === 'hollowSphere' ? 0.12 : 0;
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.stroke();
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(size - 2, 0);
          ctx.stroke();
        }
        ctx.restore();
        const place = r.finish[i] !== null ? `  ${fixed(r.finish[i] ?? 0, 3)} s` : '';
        label(ctx, `${kind.name}${place}`, x0 + 4, y0 + 14 + Math.min(dy * 0.4, 14), colour);
      });
      label(ctx, `${LENGTH} m of slope at ${slopeDeg}°`, 10, 14, INK.dim);
    },
    [tick, slopeDeg, sizes],
  );

  const energyRef = useCanvas(
    (ctx, width, height) => {
      const baseline = height - 44;
      const tall = height - 110;
      const group = (i: number, x: number) => {
        const full = bodies[i].mass * 9.80665 * LENGTH * Math.sin(slope);
        const e = energies[i];
        label(ctx, ROLLERS[i].name, x + 67, 24, SERIES[i], 'center');
        energyBars(ctx, x, baseline, tall, full, [
          { value: -e.potential, colour: INK.potential, name: 'PE lost' },
          { value: e.translational, colour: INK.kinetic, name: 'moving' },
          { value: e.rotational, colour: SPINNING, name: 'spinning' },
        ], 26, 28);
        label(ctx, `${fixed(e.translational, 2)} + ${fixed(e.rotational, 2)} J`, x + 67, baseline + 28, INK.text, 'center');
      };
      const half = width / 2;
      group(0, half / 2 - 67);
      group(hoop, half + half / 2 - 67);
    },
    [tick, slopeDeg, sizes],
  );

  const chosen = sizes[selected];
  const setChosen = (patch: Partial<{ mass: number; radius: number }>) => {
    setSizes((all) => ({ ...all, [selected]: { ...all[selected], ...patch } }));
    release();
  };

  return (
    <>
      <div className="grid sm:grid-cols-[3fr_2fr]" style={{ background: INK.background }}>
        <canvas
          ref={rampRef}
          className="h-[400px] w-full"
          role="img"
          aria-label={`Five bodies on parallel ramps tilted at ${slopeDeg} degrees: a sliding block, a solid sphere, a disc, a hollow sphere and a hoop. ${done ? 'They arrived in that order' : 'They are part of the way down, in that order'}`}
        />
        <canvas
          ref={energyRef}
          className="h-[400px] w-full border-t border-white/10 sm:border-l sm:border-t-0"
          role="img"
          aria-label="Energy bars for the sliding block and the hoop: potential energy lost, kinetic energy of moving and kinetic energy of spinning. The hoop’s is split equally between moving and spinning"
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={release}>
            Release together
          </ActionButton>
          <ActionButton onClick={() => setRunning((v) => !v)} disabled={done}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => advance(1 / 30)} disabled={running || done}>
            Step
          </ActionButton>
          <ToggleButton pressed={slow} onPressedChange={setSlow}>
            Slow motion ¼×
          </ToggleButton>
        </div>
        <LabeledSlider
          label="Angle of the ramp"
          value={slopeDeg}
          displayValue={`${slopeDeg}°`}
          min={5}
          max={45}
          step={1}
          onValueChange={(v) => {
            setSlopeDeg(v);
            release();
          }}
        />
        <OptionGroup options={OPTIONS} value={selected} onValueChange={setSelected} aria-label="Which body the mass and radius sliders change" />
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Mass of the selected body" value={chosen.mass} displayValue={`${fixed(chosen.mass, 1)} kg`} min={0.2} max={20} step={0.2} onValueChange={(v) => setChosen({ mass: v })} />
          <LabeledSlider
            label="Radius of the selected body"
            value={chosen.radius}
            displayValue={selected === 'block' ? 'a block has none' : `${fixed(chosen.radius, 2)} m`}
            min={0.05}
            max={0.3}
            step={0.01}
            disabled={selected === 'block'}
            onValueChange={(v) => setChosen({ radius: v })}
          />
        </div>
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">Body</th>
                <th className="py-1 pr-3 font-normal">
                  β = I ÷ MR<sup>2</sup>
                </th>
                <th className="py-1 pr-3 font-normal">Predicted acceleration</th>
                <th className="py-1 pr-3 font-normal">Measured</th>
                <th className="py-1 pr-3 font-normal">Predicted time</th>
                <th className="py-1 pr-3 font-normal">Measured time</th>
                <th className="py-1 font-normal">Spinning ÷ moving energy</th>
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {ROLLERS.map((kind, i) => (
                <tr key={kind.id}>
                  <td className="py-1 pr-3 font-sans" style={{ color: SERIES[i] }}>
                    {kind.name}
                  </td>
                  <td className="py-1 pr-3">{fixed(kind.beta, 3)}</td>
                  <td className="py-1 pr-3">{fixed(rollingAcceleration(kind.beta, slope), 4)} m/s²</td>
                  <td className="py-1 pr-3">{Number.isFinite(measured[i]) ? `${fixed(measured[i], 4)} m/s²` : '—'}</td>
                  <td className="py-1 pr-3">{fixed(rollTime(LENGTH, kind.beta, slope), 3)} s</td>
                  <td className="py-1 pr-3">{r.finish[i] !== null ? `${fixed(r.finish[i] ?? 0, 3)} s` : '—'}</td>
                  <td className="py-1">{energies[i].translational > 0 ? fixed(energies[i].rotational / energies[i].translational, 3) : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(energies[hoop].translational, 3)} J`} label="hoop: kinetic energy of moving, ½mv²" tone="amber" />
          <DemoStat value={`${fixed(energies[hoop].rotational, 3)} J`} label="hoop: kinetic energy of spinning, ½Iω²" tone="amber" />
          <DemoStat value={`${fixed(energies[hoop].total, 6)} J`} label="hoop: kinetic energy minus potential energy lost" tone="emerald" />
          <DemoStat value={fixed(minFrictionForRolling(1, slope), 3)} label="friction coefficient the hoop needs to roll without slipping" tone="rose" />
        </div>
        <DemoCallout>
          The order at the bottom is always the same: block, solid sphere, disc, hollow sphere, hoop. Change any mass or radius
          and release again: nothing moves in the table. Every body turns the same potential energy per kilogram into kinetic
          energy, but a rolling body must share it between moving along and spinning, in the ratio 1 to β. The hoop, with all its
          mass at the rim, puts half into spinning and so has only half left for getting down the ramp.
        </DemoCallout>
        <Legend>
          <Key colour={INK.potential}>potential energy lost so far</Key>
          <Key colour={INK.kinetic}>kinetic energy of moving along</Key>
          <Key colour={SPINNING}>kinetic energy of spinning</Key>
        </Legend>
        <DemoNote>
          Each bar chart is scaled to that body’s potential energy at the top, mgh. Rolling without slipping needs friction: it
          is the friction’s torque that sets the body spinning. But the point of the body touching the ramp is not sliding, so
          that friction does no work and makes no heat, and the energy total stays at zero. The block is on a frictionless lane;
          there is no air resistance or rolling resistance.
        </DemoNote>
      </DemoControls>
    </>
  );
}
