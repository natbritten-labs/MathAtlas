'use client';

import { useMemo, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { tverberg } from '@/lib/polytopes/crowds';
import type { P2 } from '@/lib/polytopes/flat';
import { random } from '@/lib/polytopes/vec';
import { Callout, clamp, disc, fmt, frame2, Grip, HUES, INK, polygon, Stage } from '../shared/kit';

const COLOURS = [HUES[0], HUES[1], HUES[3], HUES[4], HUES[6]];
const throwing = (n: number, rnd: () => number): P2[] => Array.from({ length: n }, () => [2.1 * (rnd() - 0.5), 1.7 * (rnd() - 0.5)]);
const WORDS = ['', '', 'two', 'three', 'four', 'five'];
/** Split a handful of points into groups whose hulls all share a point. */
export function RadonDemo() {
  const [groups, setGroups] = useState(3);
  const n = 3 * groups - 2;
  const [pts, setPts] = useState<P2[]>(() => throwing(13, random(8)));
  const mine = useMemo(() => pts.slice(0, n), [pts, n]);
  const got = useMemo(() => tverberg(mine, groups), [mine, groups]);
  const owner = mine.map((_, i) => got?.groups.findIndex((g) => g.includes(i)) ?? -1);
  const put = (i: number, p: P2) => setPts(pts.map((q, j) => (j === i ? [clamp(p[0], -1.4, 1.4), clamp(p[1], -0.95, 0.95)] : q)));
  const forms = got?.groups.map((g) => g.length) ?? [];
  return (
    <DemoFrame>
      <Stage
        label={`${n} points split into ${groups} groups with a common point`}
        height={(w) => Math.min(460, Math.max(310, w * 0.62))}
        draw={(ctx, w, h) => {
          const f = frame2(w, h, 1.04);
          got?.groups.forEach((g, k) => {
            if (g.length > 1) polygon(ctx, f, g.map((i) => mine[i]), g.length > 2 ? `${COLOURS[k]}2a` : null, COLOURS[k], 2.6);
          });
          mine.forEach(([x, y], i) => disc(ctx, f.X(x), f.Y(y), 7, owner[i] >= 0 ? COLOURS[owner[i]] : INK.mute));
          if (got) {
            ctx.strokeStyle = INK.answer;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(f.X(got.at[0]), f.Y(got.at[1]), 12, 0, 2 * Math.PI);
            ctx.stroke();
          }
        }}
        overlay={(w, h) => {
          const f = frame2(w, h, 1.04);
          return mine.map(([x, y], i) => <Grip key={i} x={f.X(x)} y={f.Y(y)} clear colour={INK.law} name={`Point ${i + 1}`} value={`${fmt(x)}, ${fmt(y)}`} onMove={(px, py) => put(i, f.at(px, py))} onNudge={(dx, dy) => put(i, [x + 0.03 * dx, y + 0.03 * dy])} />);
        }}
      />
      <DemoControls>
        <OptionGroup aria-label="Groups" value={groups} onValueChange={setGroups} options={[2, 3, 4, 5].map((v) => ({ value: v, label: `${v} groups, ${3 * v - 2} points` }))} />
        <ActionButton primary onClick={() => setPts(throwing(13, Math.random))}>Throw the points again</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={n} label="points, each in just one group" />
          <DemoStat value={got ? forms.slice().sort().join(' + ') : '—'} label="points in each group" />
        </div>
        <Callout>
          {got
            ? `${groups === 2 ? 'Both groups' : `All ${WORDS[groups]} groups`} reach the place in the yellow ring. ${groups === 2 ? (forms.includes(1) ? 'One of the four points lies inside the triangle of the others.' : 'The four points make two sticks that cross.') : ''} Drag any point as far as you like: the groups change, but there are always ${WORDS[groups]}.`
            : 'Three of the points lie exactly in line, and the search does not handle that. Move one of them by a hair.'}
        </Callout>
        <DemoNote>With one point fewer it can fail: for {groups} groups, {n - 1} points are sometimes not enough.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
