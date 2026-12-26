'use client';

import { useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { chain, chainIsConvex } from '@/lib/polytopes/rigid';
import { Callout, disc, fmt, INK, Key, LabeledSlider, Legend, line, polyline, Stage, tag } from '../shared/kit';

const LENGTHS = [1, 0.8, 1.1, 0.7, 0.9];
const START = [112, 128, 118, 124];
const rad = (d: number) => (d * Math.PI) / 180;
const far = (p: readonly (readonly [number, number])[]) => Math.hypot(p[p.length - 1][0] - p[0][0], p[p.length - 1][1] - p[0][1]);
const OLD = chain(LENGTHS, START.map(rad));
/** Cauchy's lemma: open the joints of a chain with no dents, and its ends move apart. */
export function CauchyArmDemo() {
  const [angles, setAngles] = useState(START);
  const pts = chain(LENGTHS, angles.map(rad));
  const [before, after] = [far(OLD), far(pts)];
  const opened = angles.some((a, i) => a > START[i]);
  const closed = angles.some((a, i) => a < START[i]);
  const bent = angles.some((a) => a > 180);
  const convex = chainIsConvex(pts);
  return (
    <DemoFrame>
      <Stage
        label="A chain of five rods and the gap between its ends"
        height={(w) => Math.min(430, Math.max(300, w * 0.58))}
        draw={(ctx, w, h) => {
          // Both chains start at the same place, with the first rod lying the same way.
          const all = [...OLD, ...pts];
          const [x0, x1, y0, y1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
          const k = Math.min((w - 70) / (x1 - x0), (h - 80) / (y1 - y0), 190);
          const P = (p: readonly [number, number]): [number, number] => [w / 2 + k * (p[0] - (x0 + x1) / 2), h / 2 - k * (p[1] - (y0 + y1) / 2)];
          polyline(ctx, OLD.map(P), INK.mute, 2, [5, 5]);
          line(ctx, ...P(OLD[0]), ...P(OLD[5]), INK.mute, 1.5, [2, 4]);
          const [a, b] = [P(pts[0]), P(pts[5])];
          line(ctx, ...a, ...b, INK.answer, 2.5, [6, 4]);
          polyline(ctx, pts.map(P), INK.shape, 6);
          pts.forEach((p, i) => disc(ctx, ...P(p), i === 0 || i === 5 ? 7 : 6, i === 0 || i === 5 ? INK.answer : INK.law));
          angles.forEach((v, i) => tag(ctx, w, `${v}°`, P(pts[i + 1])[0], P(pts[i + 1])[1] - 18, v > START[i] ? INK.cut : v < START[i] ? INK.wrong : INK.dim));
        }}
      />
      <DemoControls>
        {angles.map((v, i) => (
          <LabeledSlider key={i} label={`Joint ${i + 1}, at first ${START[i]}°`} value={v} min={60} max={200} displayValue={`${v}°`} onValueChange={(n) => setAngles(angles.map((o, j) => (j === i ? n : o)))} />
        ))}
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setAngles(START.map((a) => Math.round(a + Math.random() * (180 - a))))}>Open every joint by chance</ActionButton>
          <ActionButton onClick={() => setAngles(START)}>Back to the start</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.mute} dashed>the chain at first</Key>
          <Key colour={INK.shape}>the chain now</Key>
          <Key colour={INK.answer} dashed>gap between its ends</Key>
        </Legend>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={fmt(before, 3)} label="gap at first" />
          <DemoStat value={fmt(after, 3)} label="gap now" />
        </div>
        <Callout>
          {bent
            ? `A joint has gone past 180°, so the chain bends the other way there, and the lemma promises nothing. The gap happens to be ${after > before ? 'larger' : 'smaller'}.`
            : !opened && !closed ? 'Open the joints, one or several, up to 180°. Try to bring the two ends closer together.'
              : opened && !closed ? `Every change has opened a joint, and the gap has grown by ${fmt(after - before, 3)}. It always does.`
                : !opened ? `Every change has closed a joint, and the gap has ${after < before ? 'shrunk' : 'not shrunk'}.${convex ? '' : ' But this chain no longer goes round a shape without dents.'}`
                  : `Some joints opened and some closed, so the gap can go either way. Now it is ${after > before ? 'larger' : 'smaller'}.`}
        </Callout>
        <DemoNote>The five rods keep their lengths. Together with the line between the ends, the chain at first goes round a shape with no dents, and as long as no joint is opened past 180° that is all the lemma needs.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
