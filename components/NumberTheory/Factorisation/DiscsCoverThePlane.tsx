'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { worstGap } from '@/lib/number-theory/rings';
import { Board, Key, Reading, Readings, Stage, clamp, dot, segment, text } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

/** Division with a remainder works when discs of radius 1 round the whole points leave no gap. */
export function DiscsCoverThePlane() {
  const [d, setD] = useState(5);
  const [p, setP] = useState<[number, number]>([0.5, 0.5]);
  const root = Math.sqrt(d);
  const near = useMemo(() => {
    const [x, y] = [Math.round(p[0]), Math.round(p[1])];
    return { x, y, gap: (p[0] - x) ** 2 + d * (p[1] - y) ** 2 };
  }, [p, d]);
  const covered = near.gap < 1;
  const worst = worstGap(d);
  // The share of a cell that no disc reaches: strips above the arcs.
  const bare = useMemo(() => {
    let out = 0;
    for (let i = 0; i < 200; i++) for (let j = 0; j < 200; j++) if (((i + 0.5) / 400) ** 2 + d * ((j + 0.5) / 400) ** 2 >= 1) out++;
    return out / 40000;
  }, [d]);
  const put = (x: number, y: number) => setP([clamp(x, -2.4, 2.4), clamp(y, -2.4 / root, 2.4 / root)]);
  return (
    <DemoFrame>
      <Board>
        <Stage
          height="clamp(300px, 56vw, 440px)"
          label={`Unit discs round the points x plus y root minus ${d}. The marked point is ${covered ? 'covered' : 'in a gap'}.`}
          deps={[d, p]}
          onDrag={(e) => { const s = Math.min(e.w, e.h) / 5; put((e.x - e.w / 2) / s, (e.h / 2 - e.y) / s / root); }}
          onNudge={(r, u) => put(p[0] + 0.05 * r, p[1] + (0.05 / root) * u)}
          draw={(ctx, w, h) => {
            const s = Math.min(w, h) / 5;
            ctx.fillStyle = bare > 0 ? alpha(INK.bad, 0.42) : INK.background;
            ctx.fillRect(0, 0, w, h);
            const [nx, ny] = [Math.ceil(w / 2 / s) + 1, Math.ceil(h / 2 / s / root) + 1];
            const each = (f: (x: number, y: number) => void) => { for (let x = -nx; x <= nx; x++) for (let y = -ny; y <= ny; y++) f(w / 2 + x * s, h / 2 - y * root * s); };
            ctx.fillStyle = '#132a3a';
            each((x, y) => { ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill(); });
            ctx.strokeStyle = alpha(INK.other, 0.3);
            ctx.lineWidth = 1;
            each((x, y) => { ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.stroke(); });
            each((x, y) => dot(ctx, x, y, 3, INK.dim));
            const [px, py] = [w / 2 + p[0] * s, h / 2 - p[1] * root * s];
            const [cx, cy] = [w / 2 + near.x * s, h / 2 - near.y * root * s];
            ctx.beginPath();
            ctx.arc(cx, cy, s, 0, 7);
            ctx.strokeStyle = covered ? INK.good : INK.bad;
            ctx.lineWidth = 2.5;
            ctx.stroke();
            segment(ctx, px, py, cx, cy, covered ? INK.good : INK.bad, 3);
            dot(ctx, cx, cy, 6, INK.other, INK.background);
            dot(ctx, px, py, 9, INK.prime, INK.background);
            text(ctx, 'a ⁄ b', px + 14, py - 14, { colour: INK.prime, size: 13, align: 'left', halo: true });
          }}
        />
        <Key items={[[INK.prime, 'a quotient, to be rounded'], [INK.other, 'the nearest whole point'], [alpha(INK.bad, 0.7), 'too far from every whole point']]} />
        <Readings>
          <Reading name="Distance squared to the nearest">{near.gap.toFixed(3)}</Reading>
          <Reading name="Remainder smaller than b?" colour={covered ? INK.good : INK.bad}>{covered ? 'yes' : 'no'}</Reading>
          <Reading name="Worst place, (1 + d) ⁄ 4">{worst.toFixed(2)}</Reading>
          <Reading name="Share left bare">{(100 * bare).toFixed(1)}%</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <LabeledSlider label="d, in x + y√−d" value={d} min={1} max={10} onValueChange={(v) => { setD(v); setP([0.5, 0.5]); }} />
        <DemoCallout tone={worst < 1 ? 'emerald' : 'rose'}>
          {worst < 1
            ? `With d = ${d} the discs cover everything. Whatever you divide by, some whole quotient leaves a remainder smaller than the divisor, so Euclid’s algorithm runs and factorisation is unique.`
            : worst === 1
              ? 'With d = 3 the discs just fail: the rims meet at single points halfway between four whole points. Those points are enough to break it, and 4 = 2 · 2 = (1 + √−3)(1 − √−3).'
              : `With d = ${d} there are gaps. When a quotient lands in one, every whole choice leaves a remainder at least as large as the divisor, and Euclid’s algorithm stops.`}
          {covered ? '' : ' Your point is in such a place.'}
        </DemoCallout>
        <DemoNote>A gap ends this kind of division. By itself it does not prove that factorisation fails, but for every d from 3 to 10 here it does.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
