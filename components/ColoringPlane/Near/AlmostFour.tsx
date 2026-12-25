'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { bestTortoise, tortoiseDensity } from '@/lib/coloring-plane/density';
import { isProper } from '@/lib/coloring-plane/graph';
import { namedGraph } from '@/lib/coloring-plane/jobs';
import { fourTortoises, seeded } from '@/lib/coloring-plane/near';
import { Board, fillBy, PaintKey, Plane, plural } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

const X = bestTortoise();
const BARE = 1 - 4 * tortoiseDensity(X);
const LIMIT = 3000;

/** Four colors with small gaps. Throw a graph on it until every point lands on paint. */
export function AlmostFour() {
  const [name, setName] = useState<'spindle' | 'golomb' | 'J'>('golomb');
  const [seed, setSeed] = useState(3);
  const [hunt, setHunt] = useState(false);
  const g = namedGraph(name);
  const { spots, colors, tries } = useMemo(() => {
    const random = seeded(seed);
    for (let t = 1; ; t++) {
      const [dx, dy, a] = [random() * 4, random() * 4, random() * 2 * Math.PI];
      const at = Array.from({ length: g.n }, (_, i): [number, number] => [dx + g.xs[i] * Math.cos(a) - g.ys[i] * Math.sin(a), dy + g.xs[i] * Math.sin(a) + g.ys[i] * Math.cos(a)]);
      const cs = at.map(([x, y]) => fourTortoises(x, y, X));
      if (!hunt || cs.every((c) => c >= 0) || t >= LIMIT) return { spots: at, colors: cs, tries: t };
    }
  }, [g, seed, hunt]);
  const bare = colors.filter((c) => c < 0).length;
  const good = isProper(g, colors, 4);
  const mid: [number, number] = [spots.reduce((s, p) => s + p[0], 0) / g.n, spots.reduce((s, p) => s + p[1], 0) / g.n];
  return (
    <DemoFrame>
      <Board>
        <Plane height={340} span={name === 'J' ? [5.8, 5.8] : [4, 3]} center={mid} label={`Four colors covering all but ${(100 * BARE).toFixed(1)} percent of the plane, with a graph of ${g.n} points thrown on it, ${bare} of them on bare ground`} paint={(ctx, v) => fillBy(ctx, v, (x, y) => fourTortoises(x, y, X), { alpha: 0.6 })}>
          {(v) => (
            <g>
              {g.edges.map(([a, b], i) => <line key={i} x1={v.x(spots[a][0])} y1={v.y(spots[a][1])} x2={v.x(spots[b][0])} y2={v.y(spots[b][1])} stroke={INK.background} strokeWidth={2.5} />)}
              {spots.map(([x, y], i) => <circle key={i} cx={v.x(x)} cy={v.y(y)} r={name === 'J' ? 6 : 8} fill={colors[i] < 0 ? INK.background : PAINTS[colors[i]]} stroke={colors[i] < 0 ? INK.bad : INK.picked} strokeWidth={2.5} />)}
            </g>
          )}
        </Plane>
        <PaintKey count={4} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Graph" value={name} onValueChange={(n) => { setName(n); setHunt(false); }} options={[{ value: 'spindle', label: 'Spindle, 7' }, { value: 'golomb', label: 'Golomb, 10' }, { value: 'J', label: 'J, 31' }]} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setHunt(false); setSeed(seed + 1); }}>Throw it once</ActionButton>
          <ActionButton primary onClick={() => { setHunt(true); setSeed(seed + 1); }}>Throw until every point is painted</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={bare} label="points on bare ground" alarming={bare > 0} />
          <DemoStat value={(g.n * BARE).toFixed(2)} label="bare points to expect on average" />
        </div>
        <DemoCallout>
          {good
            ? <>All {g.n} points landed on paint{hunt ? ` after ${plural(tries, 'throw')}` : ''}. Just read off the colors: that is a proper four-coloring of the graph. </>
            : hunt
              ? <>No luck in {plural(tries, 'throw')}. That proves nothing: a graph that never lands well may still have a four-coloring. </>
              : <>{plural(bare, 'point')} missed the paint. Throw again. </>}
          {g.n * BARE < 1
            ? <>On average fewer than one point misses, so some throw must miss with none. The same goes for any graph with up to {Math.ceil(1 / BARE) - 1} points: four colors are always enough.</>
            : <>With {g.n} points more than one misses on average, so a perfect throw is not guaranteed.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
