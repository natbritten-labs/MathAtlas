'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { bestTortoise, inCroft, placeSpindle, tortoiseDensity } from '@/lib/coloring-plane/density';
import { namedGraph } from '@/lib/coloring-plane/jobs';
import { seeded } from '@/lib/coloring-plane/near';
import { Board, fillBy, Plane, PixelSvg, plural, whole } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

const X = bestTortoise();
const EDGES = namedGraph('spindle').edges;

/** Throw the spindle at a one-color set again and again. It never catches more than two of its seven points. */
export function DropTheSpindle() {
  const [throws, setThrows] = useState(12);
  const { last, counts } = useMemo(() => {
    const random = seeded(1961);
    const tally = [0, 0, 0, 0, 0, 0, 0, 0];
    let corners: [number, number][] = [];
    for (let i = 0; i < throws; i++) {
      // Thrown over a whole period of the pattern, so that every part of the plane is equally likely.
      const a = random();
      const b = random();
      corners = placeSpindle((a + b / 2) * (1 + X), (b * Math.sqrt(3) * (1 + X)) / 2, random() * 2 * Math.PI);
      tally[corners.filter(([x, y]) => inCroft(x, y, X)).length]++;
    }
    return { last: corners, counts: tally };
  }, [throws]);
  const caught = last.filter(([x, y]) => inCroft(x, y, X)).length;
  const share = counts.reduce((s, c, k) => s + c * k, 0) / throws / 7;
  const mid: [number, number] = [last.reduce((s, p) => s + p[0], 0) / 7, last.reduce((s, p) => s + p[1], 0) / 7];
  return (
    <DemoFrame>
      <Board>
        <Plane height={280} span={[4.6, 3.2]} center={mid} label={`A spindle dropped on Croft’s set, with ${caught} of its seven points inside`} paint={(ctx, v) => fillBy(ctx, v, (x, y) => (inCroft(x, y, X) ? 1 : -1), { alpha: 0.55 })}>
          {(v) => (
            <g>
              {EDGES.map(([a, b], i) => <line key={i} x1={v.x(last[a][0])} y1={v.y(last[a][1])} x2={v.x(last[b][0])} y2={v.y(last[b][1])} stroke={INK.text} strokeWidth={2} />)}
              {last.map(([x, y], i) => <circle key={i} cx={v.x(x)} cy={v.y(y)} r={8} fill={inCroft(x, y, X) ? PAINTS[1] : '#334155'} stroke={INK.picked} strokeWidth={2} />)}
            </g>
          )}
        </Plane>
        <PixelSvg height={86} label={`Out of ${throws} throws, ${counts[0]} caught none, ${counts[1]} one and ${counts[2]} two`}>
          {(w) => (
            <g fontSize={12} fill={INK.text}>
              {[0, 1, 2, 3].map((k) => {
                const n = k === 3 ? counts.slice(3).reduce((s, c) => s + c, 0) : counts[k];
                return (
                  <g key={k}>
                    <text x={0} y={16 + k * 21}>{k === 3 ? '3 or more' : `${k} caught`}</text>
                    <rect x={72} y={5 + k * 21} width={Math.max(0, (n / throws) * (w - 150))} height={14} fill={PAINTS[1]} />
                    <text x={78 + (n / throws) * (w - 150)} y={16 + k * 21}>{n ? whole(n) : k === 3 ? 'none seen' : '0'}</text>
                  </g>
                );
              })}
            </g>
          )}
        </PixelSvg>
      </Board>
      <DemoControls>
        <LabeledSlider label="Throws so far" value={Math.round(Math.log10(throws) * 100)} min={0} max={430} displayValue={whole(throws)} onValueChange={(v) => setThrows(Math.max(1, Math.round(10 ** (v / 100))))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={throws >= 20000} onClick={() => setThrows(throws + 1)}>Throw once more</ActionButton>
          <ActionButton disabled={throws >= 19001} onClick={() => setThrows(throws + 1000)}>1,000 more</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${(100 * share).toFixed(2)}%`} label={`of all points thrown were caught (the set covers ${(100 * tortoiseDensity(X)).toFixed(2)}%)`} />
          <DemoStat value={`${((100 * 2) / 7).toFixed(2)}%`} label="two sevenths, the most any set could average" />
        </div>
        <DemoCallout>
          The last throw caught {plural(caught, 'point')}. It can never catch three, because among any three points of the spindle two are one unit apart. So no set without unit distances can average more than two out of seven, and in the long run the average is the share of the plane it covers. {throws < 200 ? 'Throw more and watch the average settle.' : ''}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
