'use client';

import React, { useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { HORSEPOWER, climbingPower, liftStraight, power, wattsToHorsepower } from '@/lib/mechanics/energy';
import { INK, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, dashedLine } from './shared';

/**
 * The same work done quickly or slowly: two people climb the same stairs, one
 * in the time the reader sets and one taking three times as long. The work is
 * mgh for both (`liftStraight`); the power is that work divided by the time
 * (`power`, `climbingPower`), shown in watts and in horsepower.
 */

const SLOWER = 3; // the second climber takes this many times as long
const STEPS = 12;
const SUSTAIN: [number, number] = [100, 200]; // watts a person can keep up, order of magnitude

export function PowerPanel() {
  const [mass, setMass] = useState(70);
  const [height, setHeight] = useState(3);
  const [time, setTime] = useState(4);
  const [clock, setClock] = useState(0);
  const [climbing, setClimbing] = useState(true);

  // Long climbs are played faster than life so the slow climber finishes in about fifteen seconds.
  const speedUp = Math.max(1, time / 5);
  const slowTime = SLOWER * time;

  useAnimationLoop((dt) => {
    const next = Math.min(slowTime, clock + dt * speedUp);
    setClock(next);
    if (next >= slowTime) setClimbing(false);
  }, climbing);

  const again = () => {
    setClock(0);
    setClimbing(true);
  };

  const lift = liftStraight(mass, height);
  const work = lift.work;
  const watts = power(work, time);
  const slowWatts = climbingPower(mass, height, slowTime);
  const climbSpeed = height / time;
  const fast = Math.min(1, clock / time);
  const slow = Math.min(1, clock / slowTime);

  const sceneRef = useCanvas(
    (ctx, width, heightPx) => {
      // --- The stairs, on the left ---------------------------------------------------------
      const split = Math.max(150, width * 0.52);
      const ground = heightPx - 30;
      const x0 = 16;
      const x1 = split - 40;
      const top = 44;
      const dx = (x1 - x0) / STEPS;
      const dy = (ground - top) / STEPS;
      ctx.beginPath();
      ctx.moveTo(x0, ground);
      for (let i = 0; i < STEPS; i++) {
        ctx.lineTo(x0 + dx * i, ground - dy * (i + 1));
        ctx.lineTo(x0 + dx * (i + 1), ground - dy * (i + 1));
      }
      ctx.lineTo(x1 + 22, top);
      ctx.lineTo(x1 + 22, ground);
      ctx.closePath();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.fill();
      ctx.strokeStyle = INK.text;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      dashedLine(ctx, x1 + 34, ground, x1 + 34, top, INK.potential, 1.5, [4, 3]);
      label(ctx, `${fixed(height, 1)} m`, x1 + 30, top - 12, INK.potential, 'center');

      const climber = (fraction: number, colour: string, offset: number) => {
        const cx = x0 + (x1 - x0) * fraction + offset;
        const cy = ground - (ground - top) * fraction;
        ctx.strokeStyle = colour;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, cy - 4);
        ctx.lineTo(cx, cy - 20);
        ctx.stroke();
        disc(ctx, cx, cy - 26, 6, colour);
      };
      climber(slow, INK.other, 10);
      climber(fast, INK.body, 0);
      label(ctx, `t = ${fixed(clock, 1)} s${speedUp > 1 ? `, played ×${fixed(speedUp, 1)}` : ''}`, x0, 14, INK.dim);

      // --- Work done so far and power, on the right ----------------------------------------
      const left = split + 6;
      const right = width - 10;
      const barTop = 44;
      const barBottom = heightPx - 44;
      const slot = (right - left) / 4;
      const w = Math.min(30, slot * 0.6);
      const wattMax = Math.max(1000, watts * 1.15);
      const yWork = (j: number) => barBottom - (j / work) * (barBottom - barTop);
      const yWatt = (p: number) => barBottom - (p / wattMax) * (barBottom - barTop);

      // Work bars fill as each climber rises; both end at the same height.
      [
        { value: work * fast, colour: INK.body },
        { value: work * slow, colour: INK.other },
      ].forEach((bar, i) => {
        const cx = left + slot * (i + 0.5);
        ctx.strokeStyle = INK.axis;
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - w / 2, barTop, w, barBottom - barTop);
        ctx.fillStyle = bar.colour;
        ctx.fillRect(cx - w / 2, yWork(bar.value), w, Math.max(1, barBottom - yWork(bar.value)));
        label(ctx, `${fixed(bar.value, 0)} J`, cx, barBottom + 12, INK.text, 'center');
      });
      label(ctx, 'work so far', left + slot, 28, INK.dim, 'center');

      // Power bars against what a person can keep up and one horsepower.
      const pLeft = left + slot * 2 + 4;
      ctx.fillStyle = INK.conservedSoft;
      ctx.fillRect(pLeft, yWatt(SUSTAIN[1]), right - pLeft, yWatt(SUSTAIN[0]) - yWatt(SUSTAIN[1]));
      [
        { value: watts, colour: INK.body, active: clock < time },
        { value: slowWatts, colour: INK.other, active: clock < slowTime },
      ].forEach((bar, i) => {
        const cx = left + slot * (i + 2.5);
        ctx.globalAlpha = bar.active ? 1 : 0.45;
        ctx.fillStyle = bar.colour;
        ctx.fillRect(cx - w / 2, yWatt(bar.value), w, Math.max(1, barBottom - yWatt(bar.value)));
        ctx.globalAlpha = 1;
        label(ctx, `${fixed(bar.value, 0)} W`, cx, barBottom + 12, INK.text, 'center');
      });
      dashedLine(ctx, pLeft, yWatt(HORSEPOWER), right, yWatt(HORSEPOWER), INK.exact, 1.5);
      label(ctx, '1 hp', right, yWatt(HORSEPOWER) - 9, INK.exact, 'right');
      label(ctx, 'power', left + slot * 3, 28, INK.dim, 'center');
      label(ctx, 'while climbing', left + slot * 3, barBottom + 28, INK.dim, 'center');
    },
    [mass, height, time, clock],
  );

  return (
    <>
      <canvas
        ref={sceneRef}
        className="h-[280px] w-full"
        role="img"
        aria-label={`Two people of ${mass} kilograms climb ${fixed(height, 1)} metres of stairs, one in ${fixed(time, 1)} seconds at ${fixed(watts, 0)} watts and one in ${fixed(slowTime, 1)} seconds at ${fixed(slowWatts, 0)} watts; both do ${fixed(work, 0)} joules of work`}
      />

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={again}>
            Climb again
          </ActionButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <LabeledSlider
            label="Mass of the climber"
            value={mass}
            displayValue={`${mass} kg`}
            min={40}
            max={120}
            step={1}
            onValueChange={(v) => {
              setMass(v);
              again();
            }}
          />
          <LabeledSlider
            label="Height of the stairs"
            value={height}
            displayValue={`${fixed(height, 1)} m`}
            min={1}
            max={20}
            step={0.5}
            onValueChange={(v) => {
              setHeight(v);
              again();
            }}
            tone="cyan"
          />
          <LabeledSlider
            label="Time the quick climber takes"
            value={time}
            displayValue={`${fixed(time, 1)} s`}
            min={2}
            max={60}
            step={0.5}
            onValueChange={(v) => {
              setTime(v);
              again();
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${fixed(work, 0)} J`} label="work to climb, mgh: the same for both" tone="cyan" />
          <DemoStat value={`${fixed(watts, 0)} W`} label={`power of the quick climber, W/t, over ${fixed(time, 1)} s`} tone="orange" />
          <DemoStat value={`${fixed(wattsToHorsepower(watts), 2)} hp`} label="the same in horsepower (1 hp = 745.7 W)" tone="teal" />
          <DemoStat
            value={`${fixed(lift.force * climbSpeed, 0)} W`}
            label={`force × speed: ${fixed(lift.force, 0)} N of weight rising at ${fixed(climbSpeed, 2)} m/s`}
            tone="rose"
          />
        </div>

        <DemoCallout>
          Both climbers do {fixed(work, 0)} J of work, because the work depends only on the weight and the height. The
          slow one spreads it over {fixed(slowTime, 1)} s and needs {fixed(slowWatts, 0)} W; the quick one needs{' '}
          {fixed(watts, 0)} W.{' '}
          {watts <= SUSTAIN[1]
            ? 'That is a rate a person can keep up for a long time.'
            : watts <= HORSEPOWER
              ? 'That is more than a person can keep up for long, which is why running upstairs leaves you out of breath after one flight.'
              : 'That is more than a horsepower: people manage it only in bursts of a few seconds.'}
        </DemoCallout>

        <Legend>
          <Key colour={INK.body}>the quick climber</Key>
          <Key colour={INK.other}>the slow climber, taking three times as long</Key>
          <Key colour={INK.conserved}>about 100–200 W: what a person can sustain</Key>
          <Key colour={INK.exact} dashed>
            one horsepower, 745.7 W
          </Key>
        </Legend>
        <DemoNote>
          Power is the rate of doing work, in watts: 1 W = 1 J/s. Climbing at a steady speed, it is also the force
          times the speed, here the weight times the rate of rising. Only the lifting is counted: a real body spends
          roughly four joules of food energy for each joule of work its muscles deliver, and the rest becomes heat. The
          100–200 W band is an order of magnitude, not a limit.
        </DemoNote>
      </DemoControls>
    </>
  );
}
