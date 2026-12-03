'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed } from '@/components/QFT/Vacuum/plot';
import { reboundSpeed } from '@/lib/thermo/first-law';
import { DALTON } from '@/lib/thermo/constants';
import { INK, arrow, disc, heatColour, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, clamp } from '../shared/ui';
import { line, signed, useRedraw } from './shared';

/** One molecule meets a moving wall: speed v in, v + 2u out, and why, from the wall's point of view. */

const NITROGEN = 28.0134 * DALTON; // kg
const MEET = 1.3; // seconds on screen before the bounce
const LOOP = 2.9;
const PER_SPEED = 0.2; // pixels per second on screen, for each m/s
const ARROW = 0.11; // pixels of arrow for each m/s

export function BouncePanel() {
  const [v, setV] = useState(500);
  const [u, setU] = useState(150);
  const [riding, setRiding] = useState(false);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const clock = useRef(0.2);

  const out = reboundSpeed(v, u);
  const energyIn = 0.5 * NITROGEN * v * v;
  const energyOut = 0.5 * NITROGEN * (out ?? v) ** 2;

  const advance = (dt: number) => {
    clock.current = (clock.current + dt) % LOOP;
    redraw();
  };
  useAnimationLoop(advance, running);

  const restart = () => {
    clock.current = 0;
    redraw();
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const t = clock.current;
      const mid = height / 2;
      const k = PER_SPEED * Math.min(1.4, width / 560);
      const arrowScale = ARROW * Math.min(1, width / 560);
      // Positions in pixels along the line. If they meet, it is at the middle of the picture, at t = MEET.
      const cx = width * 0.55;
      const before = out === null || t < MEET;
      let ball: number;
      let wall: number;
      if (out === null) {
        ball = cx - 150 * Math.min(1, width / 560) + v * k * (t - MEET * 0.5);
        wall = cx + -u * k * (t - MEET * 0.5);
      } else {
        wall = cx - u * k * (t - MEET);
        ball = before ? cx + v * k * (t - MEET) : cx - out * k * (t - MEET);
      }
      let ballV = before ? v : -(out ?? 0);
      let wallV = -u;
      if (riding) {
        const shift = cx - wall;
        wall += shift;
        ball += shift;
        ballV += u;
        wallV = 0;
      }
      const r = 11;
      ctx.fillStyle = INK.panel;
      ctx.fillRect(0, mid - 56, width, 112);
      // Marks on the box, so that riding along is visible.
      for (let x = -20; x < 60; x++) {
        const px = x * 40 + (riding ? cx - (cx - u * k * (t - MEET)) : 0);
        line(ctx, px, mid + 56, px, mid + 64, INK.axis, 1);
      }
      ctx.fillStyle = INK.work;
      ctx.fillRect(wall, mid - 56, 14, 112);
      ctx.fillStyle = INK.workSoft;
      ctx.fillRect(wall + 14, mid - 56, Math.max(0, width - wall - 14), 112);
      arrow(ctx, wall + 7, mid - 70, clamp(wallV * arrowScale, -120, 120), 0, INK.work, 2.5);
      const ballX = ball - r;
      disc(ctx, ballX, mid, r, heatColour(Math.abs(ballV) / 1400));
      arrow(ctx, ballX, mid - 24, clamp(ballV * arrowScale, -150, 150), 0, INK.text, 2.5);
      label(ctx, `${fixed(Math.abs(ballV), 0)} m/s`, ballX, mid - 38, INK.text, 'center');
      label(ctx, `wall ${fixed(Math.abs(wallV), 0)} m/s`, wall + 7, mid - 84, INK.work, 'center');
      label(ctx, riding ? 'riding along with the piston' : 'standing beside the box', 12, 16, INK.dim);
      if (out === null) label(ctx, 'the wall is running away: they never meet', 12, height - 16, INK.dim);
      else if (!before) {
        label(ctx, riding ? `in at ${fixed(v + u, 0)} m/s, out at ${fixed(v + u, 0)} m/s: an ordinary bounce` : `${fixed(v, 0)} ${u < 0 ? '−' : '+'} 2 × ${fixed(Math.abs(u), 0)} = ${fixed(out, 0)} m/s`, 12, height - 16, INK.exact);
      }
    },
    [tick, v, u, riding],
  );

  return (
    <>
      <canvas
        ref={ref}
        className="h-[240px] w-full"
        role="img"
        aria-label={`A molecule moving at ${v} metres per second meets a wall ${u >= 0 ? 'approaching' : 'retreating'} at ${Math.abs(u)} metres per second`}
      />
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => advance(0.1)} onReset={restart} resetLabel="Again">
          <ToggleButton pressed={riding} onPressedChange={setRiding}>
            Ride with the piston
          </ToggleButton>
        </SimButtons>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Speed of the molecule, v" value={v} displayValue={`${v} m/s`} min={100} max={800} step={10} onValueChange={(x) => { setV(x); restart(); }} />
          <LabeledSlider
            label="Piston: retreating (−) or approaching (+), u"
            value={u}
            displayValue={`${u < 0 ? '−' : u > 0 ? '+' : ''}${Math.abs(u)} m/s`}
            min={-600}
            max={300}
            step={10}
            onValueChange={(x) => { setU(x); restart(); }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${v} m/s`} label="speed in" />
          <DemoStat value={out === null ? 'no bounce' : `${fixed(Math.abs(out), 0)} m/s`} label="speed out, v + 2u" tone="teal" />
          <DemoStat value={`${signed((energyOut - energyIn) * 1e21, 2)} zJ`} label="energy gained by a nitrogen molecule (1 zJ = 10^−21 J)" tone="amber" />
          <DemoStat value={`${signed((100 * (energyOut - energyIn)) / energyIn, 1)} %`} label="change in its energy" tone="orange" />
        </div>
        <DemoCallout>
          {out === null && <>The wall outruns the molecule, which never touches it: no bounce, no push, no work.</>}
          {out !== null && u > 0 && <>The wall comes to meet it, and the molecule leaves faster. That is all that work on a gas is: billions of collisions like this one, each adding a little energy.</>}
          {out !== null && u < 0 && (
            <>The wall gives way, and the molecule leaves slower{out < 0 ? ', so slowly that it goes on drifting after the wall' : ''}. It has handed energy to the piston: the gas has done work, and cooled.</>
          )}
          {u === 0 && <>The wall stands still, and the molecule leaves as fast as it came: no work.</>}
        </DemoCallout>
        <Legend>
          <Key colour={INK.work}>piston and its velocity</Key>
          <Key colour={INK.text}>the molecule’s velocity</Key>
        </Legend>
        <DemoNote>
          Head on, with a smooth elastic bounce off a piston so heavy that it is not slowed. Ride with the piston, and the molecule simply comes in at v + u and leaves at v + u; seen from
          the box, u is added once more, making v + 2u. A bicycle pump pushed at 1 m/s turns 500 m/s into only 502, but each molecule meets the piston
          a couple of hundred times in a stroke.
        </DemoNote>
      </DemoControls>
    </>
  );
}
