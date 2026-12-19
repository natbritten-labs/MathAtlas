'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fixed, polyText, show } from '@/lib/functions/format';
import { GRAVITY, throwBall } from '@/lib/functions/quadratics';
import { INK } from '../shared/palette';
import { Dots, Handle, Label, Plot, Polyline } from '../shared/Plot';
import { Stage } from '../shared/ui';

type World = keyof typeof GRAVITY;
const WORLDS = Object.keys(GRAVITY) as World[];
const START = 1.5;

const pathOfThrow = (t: ReturnType<typeof throwBall>, until = t.flight) =>
  Array.from({ length: 81 }, (_, i) => {
    const time = (until * i) / 80;
    return [t.vx * time, Math.max(0, START + t.vy * time + t.byTime.a * time * time)] as const;
  });

/** The same throw on the Earth, the Moon and Mars. */
export function ThrownBall() {
  const [world, setWorld] = useState<World>('Earth');
  const [speed, setSpeed] = useState(15);
  const [angle, setAngle] = useState(50);
  const [part, setPart] = useState(0.5);
  const t = useMemo(() => throwBall(START, speed, angle, GRAVITY[world]), [speed, angle, world]);
  const time = t.flight * part;
  const height = Math.max(0, START + t.vy * time + t.byTime.a * time * time);
  const span = Math.max(t.range, 2 * t.topHeight, 4) * 1.1;
  const elsewhere = WORLDS.filter((w) => w !== world).map((w) => ({ w, range: throwBall(START, speed, angle, GRAVITY[w]).range }));
  return (
    <DemoFrame>
      <Stage>
        <Plot x={[0, span]} y={[0, span * 0.56]} equal xLabel="metres along" yLabel="metres up" label={`The path of a ball thrown on ${world}`}>
          {(s) => (
            <>
              {WORLDS.map((w) => {
                const other = throwBall(START, speed, angle, GRAVITY[w]);
                return w === world ? null : <Polyline key={w} points={pathOfThrow(other)} s={s} colour={INK.ghost} dash="5 5" width={1.4} />;
              })}
              <Polyline points={pathOfThrow(t)} s={s} colour={INK.f} width={2.8} />
              <Dots points={[[t.vx * t.topTime, t.topHeight]]} s={s} colour={INK.output} r={5} />
              <Label x={Math.max(s.box.left + 60, Math.min(s.box.right - 40, s.x(t.vx * t.topTime)))} y={s.y(t.topHeight) - 18} anchor="middle" colour={INK.output}>
                {show(t.topHeight, 3)} m
              </Label>
              <Handle s={s} x={t.vx * time} y={height} lock="x" step={Math.max(1e-6, t.range / 200)} onMove={(x) => setPart(t.range > 1e-6 ? Math.min(1, Math.max(0, x / t.range)) : part)} label="The ball" />
            </>
          )}
        </Plot>
      </Stage>
      <DemoControls>
        <OptionGroup aria-label="World" options={WORLDS.map((w) => ({ value: w, label: `${w}, g = ${GRAVITY[w]}` }))} value={world} onValueChange={setWorld} />
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="Speed" value={speed} min={2} max={40} displayValue={`${speed} m/s`} onValueChange={setSpeed} />
          <LabeledSlider label="Angle above level" value={angle} min={0} max={85} displayValue={`${angle}°`} onValueChange={setAngle} />
        </div>
        <DemoCallout>
          Height in metres after t seconds: h = {polyText([START, t.vy, t.byTime.a], 3, 't')}. The ball {t.topTime > 0 ? `is highest, ${show(t.topHeight, 3)} m up, after ${fixed(t.topTime, 2)} s, and` : 'only falls, and'} lands after{' '}
          {fixed(t.flight, 2)} s, {show(t.range, 3)} m away. The same throw would carry {elsewhere.map((e) => `${show(e.range, 3)} m on ${e.w === 'Moon' ? 'the Moon' : e.w === 'Earth' ? 'the Earth' : e.w}`).join(' and ')}. At the yellow
          ball, {fixed(time, 2)} s in, it is {fixed(height, 1)} m up.
        </DemoCallout>
        <DemoNote>Thrown from {START} m up, with no air resistance, which on Earth would shorten the fast throws noticeably. Grey paths are the other two worlds; the long ones run off the chart.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
