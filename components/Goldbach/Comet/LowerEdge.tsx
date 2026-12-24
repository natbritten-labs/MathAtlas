'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { COMET_MAX, cometWays } from '../shared/counts';
import { Board, Key, Plot, pathThrough, superscript, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

/** The fewest and the most ways among numbers of each size: the underside of the comet climbs. */
export function LowerEdge() {
  const [k, setK] = useState(2);
  const { bins, last } = useMemo(() => {
    const ways = cometWays();
    const bins: { n: number; lo: number; hi: number }[] = [];
    for (let a = 4; a < COMET_MAX; a *= 1.15) {
      let lo = Infinity;
      let hi = 0;
      const start = 2 * Math.ceil(a / 2);
      const end = Math.min(COMET_MAX, a * 1.15);
      for (let n = start; n < end; n += 2) {
        lo = Math.min(lo, ways[n]);
        hi = Math.max(hi, ways[n]);
      }
      if (hi) bins.push({ n: Math.sqrt(start * end), lo, hi });
    }
    // last[k]: the largest even number seen with at most k ways.
    const last: number[] = [];
    let n = COMET_MAX;
    for (let j = 60; j >= 1; j--) {
      while (n >= 4 && ways[n] > j) n -= 2;
      last[j] = n;
    }
    return { bins, last };
  }, []);
  const n = last[k];

  return (
    <DemoFrame>
      <Board>
        <Plot
          height={330}
          x={[0.6, 5.35]}
          y={[-0.15, 3.8]}
          xTicks={[1, 2, 3, 4, 5]}
          yTicks={[0, 1, 2, 3]}
          formatX={(v) => `10${superscript(v)}`}
          formatY={(v) => (v === 0 ? '1' : `10${superscript(v)}`)}
          xLabel="even number n"
          yLabel="ways"
          label={`The fewest and the most ways at each size up to ${COMET_MAX}. The last number seen with at most ${k} ways is ${n}.`}
        >
          {({ x, y, box }) => {
            const line = (key: 'lo' | 'hi') => bins.map((b) => [x(Math.log10(b.n)), y(Math.log10(b[key]))] as const);
            return (
              <>
                <path d={`${pathThrough(line('hi'))}${pathThrough([...line('lo')].reverse()).replace('M', 'L')}Z`} fill={INK.sum} opacity={0.2} />
                <path d={pathThrough(line('hi'))} fill="none" stroke={INK.sum} strokeWidth={1.5} />
                <path d={pathThrough(line('lo'))} fill="none" stroke={INK.good} strokeWidth={3} />
                <path d={`M${box.left},${y(Math.log10(k))}H${x(Math.log10(n))}V${box.bottom}`} fill="none" stroke={INK.picked} strokeDasharray="4 3" strokeWidth={1.5} />
                <circle cx={x(Math.log10(n))} cy={y(Math.log10(k))} r={5} fill={INK.picked} />
              </>
            );
          }}
        </Plot>
        <Key items={[[INK.good, 'fewest ways at each size'], [INK.sum, 'most ways'], [INK.picked, `last number seen with at most ${k} ${k === 1 ? 'way' : 'ways'}`]]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="At most this many ways" value={k} min={1} max={60} onValueChange={setK} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={whole(n)} label={`last even number with ${k === 1 ? 'a single way' : `${k} ways or fewer`}`} />
          <DemoStat value={whole(COMET_MAX)} label="how far this page has looked" />
        </div>
        <DemoCallout>
          {`After ${whole(n)}, every even number up to ${whole(COMET_MAX)} has at least ${k + 1} ways. ${k === 1 ? 'For the conjecture to fail, some later number would have to drop from hundreds of ways to none.' : 'Raise the number of ways and the last hold-out moves up only slowly: the underside of the comet keeps climbing.'}`}
        </DemoCallout>
        <DemoNote>These are observations up to the limit shown. Nobody has proved that the green line stays above zero, let alone that it keeps rising.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
