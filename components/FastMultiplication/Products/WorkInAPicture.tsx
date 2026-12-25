'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { Bar, Board, Caption, Key, PixelSvg, count, useLoop, useReducedMotion } from '../shared/Kit';
import { INK } from '../shared/palette';

type M3 = number[];
const mul = (a: M3, b: M3): M3 => Array.from({ length: 9 }, (_, t) => a[3 * Math.floor(t / 3)] * b[t % 3] + a[3 * Math.floor(t / 3) + 1] * b[3 + (t % 3)] + a[3 * Math.floor(t / 3) + 2] * b[6 + (t % 3)]);
const turnZ = (t: number): M3 => [Math.cos(t), -Math.sin(t), 0, Math.sin(t), Math.cos(t), 0, 0, 0, 1];
const turnX = (t: number): M3 => [1, 0, 0, 0, Math.cos(t), -Math.sin(t), 0, Math.sin(t), Math.cos(t)];
const scale = (s: number): M3 => [s, 0, 0, 0, s, 0, 0, 0, s];
const shear = (s: number): M3 => [1, s, 0, 0, 1, 0, 0, 0, 1];

/** Points on a ring doughnut. */
const RING = Array.from({ length: 36 * 12 }, (_, t) => {
  const [u, v] = [(2 * Math.PI * Math.floor(t / 12)) / 36, (2 * Math.PI * (t % 12)) / 12];
  return [(1 + 0.4 * Math.cos(v)) * Math.cos(u), (1 + 0.4 * Math.cos(v)) * Math.sin(u), 0.4 * Math.sin(v)];
});

/** A moving picture made by several 3 × 3 matrices, and the work it costs done two ways. */
export function WorkInAPicture() {
  const reduce = useReducedMotion();
  const [playing, setPlaying] = useState(true);
  const [angle, setAngle] = useState(0.6);
  const [steps, setSteps] = useState(4);
  const [power, setPower] = useState(5);
  const box = useRef<HTMLDivElement>(null);
  useLoop(box, playing && !reduce, (dt) => setAngle((a) => (a + dt * 0.6) % (2 * Math.PI)));

  const chain = [turnZ(angle), turnX(1.1), scale(0.9), shear(0.3 * Math.sin(angle)), turnZ(-0.4), scale(1.05)].slice(0, steps);
  const total = chain.reduce((m, t) => mul(t, m), scale(1));
  const points = 10 ** power;
  const eachTime = points * steps * 9;
  const firstCombine = (steps - 1) * 27 + points * 9;

  return (
    <DemoFrame>
      <div ref={box}>
        <Board>
          <Caption>Every frame, each point of the doughnut goes through {steps} matrices: turns, a squash and a lean. The picture is the same whichever way the work is done.</Caption>
          <PixelSvg height={220} label="A doughnut of points turning, moved by several matrices">
            {(w, h) => {
              const s = Math.min(w, h) / 3.4;
              return RING.map((p, i) => {
                const q = [0, 1, 2].map((r) => total[3 * r] * p[0] + total[3 * r + 1] * p[1] + total[3 * r + 2] * p[2]);
                return <circle key={i} cx={w / 2 + q[0] * s} cy={h / 2 - q[1] * s} r={1.6 + 0.6 * q[2]} fill={q[2] > 0 ? INK.a : INK.product} opacity={0.55 + 0.3 * Math.max(-1, Math.min(1, q[2]))} />;
              });
            }}
          </PixelSvg>
          <div className="space-y-2">
            <Bar share={1} colour={INK.wrong} label="Each matrix applied to each point in turn" value={`${count(eachTime)} products`} />
            <Bar share={firstCombine / eachTime} colour={INK.c} label="Multiply the matrices together first, then apply once" value={`${count(firstCombine)} products`} />
          </div>
          <Key items={[[INK.a, 'nearer side'], [INK.product, 'further side'], [INK.wrong, 'one matrix at a time'], [INK.c, 'one combined matrix']]} />
        </Board>
      </div>
      <DemoControls>
        <LabeledSlider label="Matrices in the chain" value={steps} min={2} max={6} onValueChange={setSteps} />
        <LabeledSlider label="Points in the picture" value={power} min={2} max={7} displayValue={count(points)} aria-label="Points in the picture, as a power of ten" onValueChange={setPower} />
        {reduce ? (
          <LabeledSlider label="Turn" value={Math.round(angle * 100)} min={0} max={628} displayValue={`${Math.round((angle * 180) / Math.PI)}°`} onValueChange={(v) => setAngle(v / 100)} />
        ) : (
          <ToggleButton pressed={playing} onPressedChange={setPlaying}>{playing ? 'Pause' : 'Play'}</ToggleButton>
        )}
        <DemoCallout>
          Multiplying the {steps} matrices together costs {(steps - 1) * 27} products, once per frame, and then each point needs only 9. That saves {count(eachTime - firstCombine)} products a frame here. Matrix products are cheap to reuse because
          they can be grouped either way: (AB)C = A(BC).
        </DemoCallout>
        <DemoNote>A 3 × 3 matrix times a point takes 9 products; two 3 × 3 matrices take 27 the ordinary way. Real graphics uses 4 × 4 matrices so that moving sideways is a matrix too. The doughnut shown has {RING.length} points; the counts use the number on the slider.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
