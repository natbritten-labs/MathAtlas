'use client';

import React, { useRef, useState } from 'react';
import { useLoop } from '@/components/CollatzConjecture/shared/chart';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import type { Point } from '@/lib/functions/formula';
import { walkStory } from '@/lib/functions/graphs';
import { INK } from '../shared/palette';
import { Dots, Handle, Label, Plot, Polyline, Rule } from '../shared/Plot';
import { Stage } from '../shared/ui';

const WALKS = {
  'To the shop and back': [0, 60, 120, 180, 180, 180, 120, 60, 0],
  'Forgot something': [0, 80, 160, 80, 0, 0, 100, 200, 300],
  'Dawdle, then run': [0, 10, 20, 30, 40, 50, 60, 180, 300],
};
const MINUTES = 8;
const FAR = 300;

const at = (walk: readonly number[], t: number) => {
  const i = Math.min(MINUTES - 1, Math.floor(t));
  return walk[i] + (walk[i + 1] - walk[i]) * (t - i);
};

/** Distance from home against time: drag the points, read the story, and watch the walk replayed. */
export function WalkStory() {
  const [walk, setWalk] = useState<number[]>(WALKS['To the shop and back']);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useLoop(ref, playing, (dt) => {
    const next = Math.min(MINUTES, time + dt);
    setTime(next);
    if (next >= MINUTES) setPlaying(false);
  });
  const story = walkStory(walk);
  const now = Math.min(story.length - 1, story.findIndex((part) => time < part.to) === -1 ? story.length - 1 : story.findIndex((part) => time < part.to));
  const fastest = story.reduce((a, b) => (Math.abs(b.speed) > Math.abs(a.speed) ? b : a));
  const place = at(walk, time);
  return (
    <DemoFrame>
      <div ref={ref}>
        <Stage>
          <Plot x={[-0.3, MINUTES + 0.3]} y={[-22, FAR + 22]} xLabel="minutes since leaving" yLabel="metres from home" xTicks={[0, 1, 2, 3, 4, 5, 6, 7, 8]} yTicks={[0, 100, 200, 300]} label="Distance from home against time, in nine points you can move">
            {(s) => (
              <>
                <Polyline points={walk.map((d, i): Point => [i, d])} s={s} colour={INK.f} width={2.6} />
                <Rule s={s} x={time} colour={INK.input} />
                <Dots points={[[time, place]]} s={s} colour={INK.output} r={6} />
                {walk.map((d, i) => (
                  <Handle
                    key={i}
                    s={s}
                    x={i}
                    y={d}
                    lock="y"
                    yRange={[0, FAR]}
                    stepY={10}
                    r={5}
                    colour={INK.f}
                    onMove={(_, y) => setWalk(walk.map((v, j) => (i === j ? y : v)))}
                    label={`Distance after ${i} ${i === 1 ? 'minute' : 'minutes'}`}
                  />
                ))}
              </>
            )}
          </Plot>
          <Plot x={[0, FAR]} y={[0, 1]} height={62} axes={false} label={`The walker is ${Math.round(place)} metres from home`}>
            {(s) => (
              <>
                <line x1={s.x(0)} x2={s.x(FAR)} y1={34} y2={34} stroke={INK.axis} strokeWidth={2} />
                <path d={`M${s.x(0) - 11},34v-13l11,-9l11,9v13z`} fill="none" stroke={INK.ghost} strokeWidth={1.6} />
                <circle cx={s.x(place)} cy={26} r={7} fill={INK.output} />
                <Label x={s.x(0) - 10} y={50} colour={INK.dim}>
                  home
                </Label>
                <Label x={s.x(FAR)} y={50} anchor="end" colour={INK.dim}>
                  300 m
                </Label>
              </>
            )}
          </Plot>
        </Stage>
        <DemoControls>
          <div className="flex flex-wrap gap-2">
            <ActionButton
              primary
              onClick={() => {
                if (time >= MINUTES) setTime(0);
                setPlaying(!playing);
              }}
            >
              {playing ? 'Pause' : 'Walk it'}
            </ActionButton>
            {Object.entries(WALKS).map(([name, d]) => (
              <ActionButton
                key={name}
                onClick={() => {
                  setWalk(d);
                  setTime(0);
                  setPlaying(false);
                }}
              >
                {name}
              </ActionButton>
            ))}
          </div>
          <DemoCallout>
            <ol className="list-decimal space-y-0.5 pl-5">
              {story.map((part, i) => (
                <li key={part.from} className={i === now ? 'font-semibold' : undefined}>
                  The walker {part.text}.
                </li>
              ))}
            </ol>
            <p className="mt-2">
              {fastest.speed === 0
                ? 'A level line means the distance is not changing: the walker never moves.'
                : `The steepest stretch is the fastest: ${Math.abs(fastest.speed)} metres a minute, from minute ${fastest.from} to minute ${fastest.to}.`}
            </p>
          </DemoCallout>
          <DemoNote>Drag any orange point up or down, or use the arrow keys. One minute of walking takes one second to replay.</DemoNote>
        </DemoControls>
      </div>
    </DemoFrame>
  );
}
