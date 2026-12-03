'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { centripetalAcceleration, centripetalForce, circlePeriod, velocityChange, whirledBall } from '@/lib/mechanics/rotation';
import { INK, disc, label, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, capLength, dashed, namedArrow, ring, useSimulation } from './shared';

/**
 * A ball whirled on a string, seen from above. The motion while the string
 * holds is exact uniform circular motion (`whirledBall`); after the cut there
 * is no force, so the same function carries the ball on at constant velocity.
 * The second canvas builds the acceleration from two velocities a short time
 * apart (`velocityChange`).
 */

const GAPS = [0.5, 0.3, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001];

export function WhirledBall() {
  const [speed, setSpeed] = useState(4);
  const [radius, setRadius] = useState(1);
  const [mass, setMass] = useState(0.5);
  const [gapIndex, setGapIndex] = useState(2);
  const [showV, setShowV] = useState(true);
  const [showA, setShowA] = useState(true);
  const [showT, setShowT] = useState(true);
  const [running, setRunning] = useState(true);
  const [slow, setSlow] = useState(false);
  const [cut, setCut] = useState(false);

  // Angle turned so far, and the time coasted since the cut.
  const phase = useRef(0);
  const coast = useRef(0);
  const omega = speed / radius;
  const { tick, advance, redraw } = useSimulation(
    (h) => {
      if (cut) coast.current = Math.min(coast.current + h, 4);
      else phase.current += omega * h;
    },
    running,
    slow ? 0.25 : 1,
  );

  const cutTime = phase.current / omega;
  const ball = whirledBall(radius, speed, cutTime + coast.current, cut ? cutTime : Infinity);
  const atCut = whirledBall(radius, speed, cutTime);
  const gap = GAPS[gapIndex];
  const construction = velocityChange(radius, speed, cutTime, gap);
  const a = centripetalAcceleration(speed, radius);
  const tension = centripetalForce(mass, speed, radius);
  const period = circlePeriod(speed, radius);

  const retie = () => {
    coast.current = 0;
    setCut(false);
    setRunning(true);
    redraw();
  };

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const cx = width / 2;
      const cy = height / 2;
      const ppm = Math.min(width, height) / 3.6;
      const sx = (x: number) => cx + x * ppm;
      const sy = (y: number) => cy - y * ppm;

      ring(ctx, cx, cy, radius * ppm, INK.grid, 1.5, cut ? [4, 4] : []);
      disc(ctx, cx, cy, 4, INK.muted);
      label(ctx, 'hand', cx + 7, cy + 10, INK.dim);

      const bx = sx(ball.position.x);
      const by = sy(ball.position.y);
      if (cut) {
        // Where it actually goes, and where people expect it to go.
        const px = sx(atCut.position.x);
        const py = sy(atCut.position.y);
        const far = 6 * ppm;
        dashed(ctx, px, py, px + (atCut.velocity.x / speed) * far, py - (atCut.velocity.y / speed) * far, INK.body, 1.5);
        dashed(ctx, px, py, px + (atCut.position.x / radius) * far, py - (atCut.position.y / radius) * far, INK.muted, 1, [2, 5]);
        label(ctx, 'not outward', px + (atCut.position.x / radius) * 46, py - (atCut.position.y / radius) * 46, INK.dim, 'center');
        disc(ctx, px, py, 3, INK.muted);
      } else {
        ctx.save();
        ctx.strokeStyle = INK.text;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.restore();
        // The position a moment later, used by the construction beside this picture.
        const later = whirledBall(radius, speed, cutTime + gap);
        const lx = sx(later.position.x);
        const ly = sy(later.position.y);
        ring(ctx, lx, ly, 7, INK.bodySoft, 1.5);
        const [gx, gy] = capLength(later.velocity.x * 13, -later.velocity.y * 13, 110);
        if (showV) namedArrow(ctx, lx, ly, gx, gy, 'rgba(56, 189, 248, 0.45)', '', 1.5);
      }

      disc(ctx, bx, by, 6 + mass * 3, INK.body);
      const inward = { x: -ball.position.x / radius, y: -ball.position.y / radius };
      if (showV) {
        const [vx, vy] = capLength(ball.velocity.x * 13, -ball.velocity.y * 13, 110);
        namedArrow(ctx, bx, by, vx, vy, INK.velocity, 'v', 2.5);
      }
      if (!cut) {
        if (showA) {
          const length = Math.min(radius * ppm - 14, 10 + a * 1.6);
          namedArrow(ctx, bx, by, inward.x * length, -inward.y * length, INK.acceleration, 'a', 2.5);
        }
        if (showT) {
          const length = Math.min(radius * ppm - 14, 10 + tension * 2.2);
          // Drawn just beside the string so it does not hide the acceleration arrow.
          const ox = -inward.y * 6;
          const oy = inward.x * 6;
          namedArrow(ctx, bx + ox, by - oy, inward.x * length, -inward.y * length, INK.force, 'T', 2.5);
        }
      }
      label(ctx, cut ? 'string cut: no force, so no change in velocity' : 'seen from above', 10, 14, INK.dim);
    },
    [tick, speed, radius, mass, gapIndex, showV, showA, showT, cut],
  );

  const buildRef = useCanvas(
    (ctx, width, height) => {
      // Both velocities drawn from one point; the third side of the triangle is the change.
      const ox = width / 2;
      const oy = height / 2;
      const scale = (Math.min(width, height) / 2 - 36) / speed;
      const { before, after, change } = construction;
      const bx = ox + before.x * scale;
      const by = oy - before.y * scale;
      namedArrow(ctx, ox, oy, before.x * scale, -before.y * scale, INK.velocity, 'v now', 2.5);
      namedArrow(ctx, ox, oy, after.x * scale, -after.y * scale, 'rgba(56, 189, 248, 0.55)', 'v later', 2);
      namedArrow(ctx, bx, by, change.x * scale, -change.y * scale, INK.acceleration, 'Δv', 3);
      disc(ctx, ox, oy, 3, INK.text);
      // The direction from the ball to the centre, for comparison.
      const middle = whirledBall(radius, speed, cutTime + gap / 2).position;
      const mx = -middle.x / radius;
      const my = -middle.y / radius;
      dashed(ctx, bx - mx * 14, by + my * 14, bx + mx * 70, by - my * 70, INK.exact, 1.2);
      label(ctx, 'the two velocities, tail to tail', 10, 14, INK.dim);
      label(ctx, `gap Δt = ${sig(gap, 2)} s`, 10, height - 34, INK.text);
      label(ctx, `|Δv| / Δt = ${fixed(construction.rate, 4)} m/s²`, 10, height - 16, INK.acceleration);
    },
    [tick, speed, radius, gapIndex],
  );

  return (
    <>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="h-[320px] w-full"
          role="img"
          aria-label={
            cut
              ? 'The string has been cut. The ball moves away in a straight line along the tangent to the circle'
              : `A ball whirled in a circle of radius ${radius} metres at ${speed} metres per second. Its velocity is along the tangent; its acceleration and the string’s tension point at the centre`
          }
        />
        <canvas
          ref={buildRef}
          className="h-[320px] w-full border-t border-white/10 sm:border-l sm:border-t-0"
          role="img"
          aria-label={`The velocity now and the velocity ${sig(gap, 2)} seconds later drawn from the same point. Their difference points towards the centre of the circle and its size divided by the gap is ${fixed(construction.rate, 3)} metres per second squared`}
        />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={() => advance(1 / 30)} onReset={retie} resetLabel="Tie it again" slow={slow} onSlow={setSlow}>
          <ActionButton
            primary
            tone="rose"
            disabled={cut}
            onClick={() => {
              setCut(true);
              setRunning(true);
            }}
          >
            Cut the string
          </ActionButton>
        </SimButtons>
        <div className="flex flex-wrap items-center gap-2">
          <ToggleButton pressed={showV} onPressedChange={setShowV}>
            Velocity
          </ToggleButton>
          <ToggleButton pressed={showA} onPressedChange={setShowA} tone="violet">
            Acceleration
          </ToggleButton>
          <ToggleButton pressed={showT} onPressedChange={setShowT} tone="rose">
            Tension
          </ToggleButton>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <LabeledSlider label="Speed" value={speed} displayValue={`${fixed(speed, 1)} m/s`} min={1} max={8} step={0.5} onValueChange={setSpeed} />
          <LabeledSlider label="Radius (length of string)" value={radius} displayValue={`${fixed(radius, 2)} m`} min={0.4} max={1.5} step={0.05} onValueChange={setRadius} />
          <LabeledSlider label="Mass of the ball" value={mass} displayValue={`${fixed(mass, 1)} kg`} min={0.1} max={2} step={0.1} onValueChange={setMass} />
          <LabeledSlider
            label="Time gap Δt between the two velocities"
            value={GAPS.length - 1 - gapIndex}
            displayValue={`${sig(gap, 2)} s`}
            min={0}
            max={GAPS.length - 1}
            step={1}
            tone="violet"
            onValueChange={(v) => setGapIndex(GAPS.length - 1 - v)}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <DemoStat value={`${fixed(construction.rate, 4)} m/s²`} label={`measured |Δv| ÷ Δt over ${sig(gap, 2)} s`} tone="violet" />
          <DemoStat value={`${fixed(a, 4)} m/s²`} label="predicted acceleration, v² ÷ r" tone="teal" />
          <DemoStat value={`${fixed(tension, 2)} N`} label="tension, mv² ÷ r" tone="rose" />
          <DemoStat value={`${fixed(period, 3)} s`} label="time for one lap, 2πr ÷ v" />
          <DemoStat value={fixed(1 / period, 3)} label="revolutions per second" />
          <DemoStat value={`${fixed(a / 9.80665, 2)} g`} label="acceleration compared with free fall" tone="violet" />
        </div>
        <DemoCallout tone={cut ? 'rose' : undefined}>
          {cut ? (
            <>
              With the string cut there is no force on the ball in this view, so its velocity cannot change: it leaves along the
              tangent, in a straight line at the {fixed(speed, 1)} m/s it already had. It does not fly straight outward and it
              does not keep curving. Nothing was ever pushing it outward; the string was pulling it <em>inward</em>, and that
              pull has stopped.
            </>
          ) : (
            <>
              The speed never changes, but the velocity does, because its direction turns. The violet arrow Δv in the second picture is
              what must be added to the velocity now to get the velocity {sig(gap, 2)} s later, and it points across the circle.
              Shrink the gap: Δv lines up with the dashed line to the centre and |Δv| ÷ Δt settles on v² ÷ r ={' '}
              {fixed(a, 2)} m/s². The string’s tension is the force that produces it.
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={INK.body}>ball and its path</Key>
          <Key colour={INK.velocity}>velocity</Key>
          <Key colour={INK.acceleration}>acceleration, and the change in velocity Δv</Key>
          <Key colour={INK.force}>tension in the string</Key>
          <Key colour={INK.exact} dashed>
            direction to the centre
          </Key>
        </Legend>
        <DemoNote>
          Idealised: a point mass on a massless string, whirled on a frictionless horizontal surface, so the tension is the only
          horizontal force. The faint ring and arrow in the left picture are the ball and its velocity one time gap later.
        </DemoNote>
      </DemoControls>
    </>
  );
}
