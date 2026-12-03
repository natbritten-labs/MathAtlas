'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { fixed, sig } from '@/components/QFT/Vacuum/plot';
import { LIGHT, addVelocities, velocityExcess } from '@/lib/mechanics/limits';
import { INK, arrow, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons, line, useRedraw } from '../Action/shared';
import { LINK, NEWTON } from './shared';

/** The ball in the train again: Newton's u + v beside Einstein's (u + v)/(1 + uv/c²). */

/** Seconds of animation before the ball is thrown again. */
const LAP = 3.2;

const asSpeed = (beta: number) => (Math.abs(beta) < 1e-4 ? `${sig(beta * LIGHT, 3)} m/s` : `${fixed(beta, 4)} c`);

export function SpeedsPanel() {
  const [v, setV] = useState(0.6);
  const [u, setU] = useState(0.6);
  const [torch, setTorch] = useState(false);
  const [running, setRunning] = useState(true);
  const [tick, redraw] = useRedraw();
  const clock = useRef(0.8);
  useAnimationLoop((dt) => {
    clock.current = (clock.current + dt) % (LAP + 0.6);
    redraw();
  }, running);

  const ball = torch ? 1 : u;
  const newton = ball + v;
  const einstein = addVelocities(ball, v);
  const everyday = v < 1e-4;

  const sceneRef = useCanvas(
    (ctx, width, height) => {
      const t = Math.min(clock.current, LAP) / LAP;
      const left = Math.max(56, width * 0.14);
      const reach = width - left - 30;
      // Positions run from −0.4 to 2 light-units, or to the sum of the speeds when they are small.
      const scale = everyday ? reach / (1.15 * (Math.abs(newton) || 1)) : reach / 2.05;
      const x = (d: number) => left + d * scale;
      const colour = torch ? '#fde68a' : INK.body;

      // Inside the train.
      const top = 54;
      const carW = width - 120;
      const carX = 60;
      label(ctx, 'Seen from inside the train', 14, 16, INK.dim);
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 2;
      ctx.strokeRect(carX, top - 22, carW, 46);
      const inside = carX + carW / 2 + ball * t * (carW / 2 - 14) * (everyday ? 1 / Math.max(1e-12, Math.abs(ball)) : 1);
      disc(ctx, inside, top, 7, colour);
      if (!torch) arrow(ctx, inside, top - 13, Math.sign(ball) * 26, 0, INK.velocity, 2);
      label(ctx, `u = ${torch ? 'c' : asSpeed(ball)}`, carX + carW / 2, top + 38, INK.velocity, 'center');

      // From the platform.
      const rows: [string, number, string][] = [
        ['train', v, INK.muted],
        ['Newton', newton, NEWTON],
        ['Einstein', einstein, colour],
        ['light', 1, '#fde68a'],
      ];
      const base = 138;
      const gap = (height - base - 16) / 4;
      label(ctx, 'Seen from the platform', 14, base - 14, INK.dim);
      rows.forEach(([name, speed, ink], i) => {
        const y = base + gap * (i + 0.5);
        label(ctx, name, 10, y, ink);
        line(ctx, left, y + 10, width - 14, y + 10, INK.grid, 1);
        const end = x(speed);
        line(ctx, end, y - 9, end, y + 12, ink, 1.5, [3, 3]);
        const now = x(speed * t);
        if (everyday && name === 'light') {
          label(ctx, 'far off the right-hand edge', width - 16, y, ink, 'right');
          return;
        }
        if (name === 'train') {
          ctx.strokeStyle = ink;
          ctx.lineWidth = 2;
          ctx.strokeRect(now - 17, y - 9, 34, 18);
        } else {
          disc(ctx, now, y, 7, ink);
        }
        label(ctx, asSpeed(speed), Math.min(end + 8, width - 62), y - 8, ink);
      });
      if (!everyday) {
        line(ctx, x(1), base - 4, x(1), height - 8, 'rgba(253, 230, 138, 0.5)', 1, [2, 4]);
        label(ctx, 'c', x(1), base - 12, '#fde68a', 'center');
      }
    },
    [tick, v, u, torch],
  );

  const choose = (nextV: number, nextU: number) => {
    setTorch(false);
    setV(nextV);
    setU(nextU);
    clock.current = 0;
    redraw();
  };

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas ref={sceneRef} className="h-[360px] w-full" role="img" aria-label="A ball thrown inside a moving train, seen from the train and from the platform, with Newton’s and Einstein’s predictions and a flash of light" />
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((r) => !r)}>
          <ActionButton onClick={() => choose(83 / LIGHT, 20 / LIGHT)}>A real train</ActionButton>
          <ActionButton onClick={() => choose(0.6, 0.6)}>0.6 c + 0.6 c</ActionButton>
          <ActionButton onClick={() => choose(0.95, 0.95)}>0.95 c + 0.95 c</ActionButton>
          <ToggleButton pressed={torch} onPressedChange={setTorch} tone="amber">
            Shine a torch instead
          </ToggleButton>
        </SimButtons>
        <LabeledSlider label="Train’s speed v" value={v} displayValue={asSpeed(v)} min={0} max={0.99} step={0.01} onValueChange={setV} />
        <LabeledSlider
          label="Ball’s speed in the train u (negative: thrown backwards)"
          value={u}
          displayValue={torch ? 'c (the torch)' : asSpeed(u)}
          min={-0.99}
          max={0.99}
          step={0.01}
          onValueChange={setU}
          disabled={torch}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={asSpeed(newton)} label="Newton: u + v" tone="emerald" alarming={Math.abs(newton) > 1 + 1e-12} />
          <DemoStat value={asSpeed(einstein)} label="Einstein: (u + v)/(1 + uv/c²)" tone="orange" />
          <DemoStat
            value={everyday ? `${sig(velocityExcess(ball, v) * LIGHT, 2)} m/s` : `${fixed(velocityExcess(ball, v), 4)} c`}
            label="Newton’s answer is too big by"
            tone="rose"
          />
        </div>
        <DemoCallout>
          {torch ? (
            <>The light leaves the train at c and passes the platform at c, whatever the train is doing. Newton would have said {asSpeed(newton)}. No speed added to c gives anything but c.</>
          ) : everyday ? (
            <>
              For a real train and a real throw the two rules differ by {sig(velocityExcess(ball, v) * LIGHT, 2)} metres per second, less than the width of an atom each second. That is why adding speeds feels
              like a law of nature.
            </>
          ) : (
            <>
              Newton simply adds the speeds and gets {asSpeed(newton)}. Both of the numbers you set are below c, and Einstein’s sum always
              stays below c too. See also:{' '}
              <Link href="/relativity/lorentz" className={LINK}>
                Relativity
              </Link>
              .
            </>
          )}
        </DemoCallout>
        <Legend>
          <Key colour={NEWTON}>Newton’s prediction</Key>
          <Key colour={INK.body}>what happens</Key>
          <Key colour="#fde68a">light</Key>
        </Legend>
        <DemoNote>
          This is the train of{' '}
          <Link href="/classical-mechanics/moving-frames" className={LINK}>
            Moving and Spinning Frames
          </Link>
          , made fast. Each race lasts the same time on the platform’s clocks, so distance shows speed. Speeds are along one line. Length
          contraction of the train is not drawn.
        </DemoNote>
      </DemoControls>
    </div>
  );
}
