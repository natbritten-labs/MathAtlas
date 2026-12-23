'use client';

import React, { useMemo, useState } from 'react';
import { cx, TAU } from '@/lib/complex/arithmetic';
import { runningLog } from '@/lib/complex/bookkeeping';
import { distanceToPath, integratePath, overTwoPiI, windingNumber } from '@/lib/complex/contour';
import { formula } from '@/lib/complex/formula';
import { circlePath, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, Legend, LineChart, PortraitKey, TwoSides, useLoopPath } from '../shared/kit';
import { INK } from '../shared/palette';
import { drawPath, loopHandle, LoopTools } from '../shared/loops';
import { Plane } from '../shared/Plane';

/** ∮ dz/(z − p) on any loop: the real part comes home to 0, the imaginary part counts the turns. */

const VIEW = { re: 0, im: 0, half: 2.6 };
const F = formula('1/(z - p)', ['p']);

export function CountTurns() {
  const state = useLoopPath(circlePath(cx(0.2, 0.1), 1.3));
  const { loop, drawing, onStroke } = state;
  const [p, setP] = useState(cx(-0.3, 0.2));
  const [walked, setWalked] = useState(100);
  const near = distanceToPath(p, loop) < 0.004;
  const integral = useMemo(() => integratePath((x, y) => F.at(x, y, [p]), loop, { closed: true }), [loop, p]);
  const turns = windingNumber(loop, p);
  const running = near ? [] : runningLog(loop, p);
  const upTo = Math.round((walked / 100) * loop.length);
  const reach = Math.max(1.2, ...running.map((r) => Math.abs(r.im) / TAU + 0.2));
  const good = !near && integral.ok && turns !== null;
  const line = (part: 're' | 'im') => running.slice(0, upTo + 1).map((r, k) => [k / loop.length, r[part] / TAU] as const);
  const here = loop[upTo % loop.length];
  const word = (n: number) => ({ 0: 'not at all', 1: 'once', 2: 'twice' })[Math.abs(n)] ?? `${Math.abs(n)} times`;
  return (
    <DemoFrame>
      <div className="grid items-center gap-3 p-3 sm:p-4 md:grid-cols-2">
        <Plane
          view={VIEW}
          paint={F}
          params={[p]}
          label="A loop and a point p"
          drawing={drawing}
          onStroke={onStroke}
          handles={[loopHandle(state), { id: 'p', label: 'The point p', z: p, onMove: setP, tag: 'p', colour: INK.white }]}
          overlay={(pen) => {
            drawPath(pen, loop);
            pen.line([p, here], INK.background, { width: 1.5 });
            pen.dot(here, INK.path, 6);
          }}
        />
        <LineChart
          label="The integral as the loop is walked"
          series={[{ points: line('re'), colour: INK.other }, { points: line('im'), colour: INK.output, width: 2.5 }]}
          x={[0, 1]}
          y={[-reach, reach]}
          xTicks={[0, 0.5, 1]}
          yTicks={Array.from({ length: 2 * Math.floor(reach) + 1 }, (_, k) => k - Math.floor(reach)).filter((v) => reach < 5 || v % 2 === 0)}
          marks={[{ y: 0, colour: INK.axis, dash: false }]}
          formatX={(v) => (v === 0.5 ? '½' : String(v))}
          xLabel="part of the loop walked"
          yLabel="integral so far, divided by 2π"
          height={260}
        />
      </div>
      <DemoControls>
        <LoopTools state={state} />
        <LabeledSlider label="walk the loop" value={walked} min={0} max={100} displayValue={`${walked}%`} onValueChange={setWalked} />
        <Legend items={[[INK.output, 'imaginary part: the angle swept, seen from p'], [INK.other, 'real part: change in ln(distance to p)']]} />
        <TwoSides left={good ? overTwoPiI(integral.value) : null} right={good ? cx(turns) : null} leftLabel="∮ dz/(z − p), integrated, divided by 2πi" rightLabel="turns of the loop round p, counted" />
        <PortraitKey />
        <DemoCallout tone={good ? undefined : 'rose'}>
          {!good
            ? 'The loop passes through p, where the function is infinite. The integral has no value.'
            : turns === 0
              ? 'Seen from p, the loop swings one way and then back. The angles cancel, and the integral is 0.'
              : `The loop goes round p ${word(turns)}, ${turns! > 0 ? 'anticlockwise' : 'clockwise'}. The shape does not matter, only the count. That is the winding number.`}
        </DemoCallout>
        <DemoNote>Drag p anywhere, or carry the whole loop by the yellow handle.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
