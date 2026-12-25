'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { arcColor, bestArcs, matchShare, orbit, TURN } from '@/lib/coloring-plane/rotation';
import { Board, PaintKey, Plane, whole } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';

const ARCS = 60;

/** A circle on which every point must differ from the point √2 turns further on. Two colors: yes or no? */
export function TurnByRootTwo() {
  const [way, setWay] = useState<'arcs' | 'walk'>('arcs');
  const [half, setHalf] = useState(2);
  const [stops, setStops] = useState(60);
  const arcs = 2 * half;
  const share = matchShare(arcs);
  const path = useMemo(() => orbit(0, stops), [stops]);
  const at = (t: number, r = 1): [number, number] => [r * Math.sin(2 * Math.PI * t), r * Math.cos(2 * Math.PI * t)];
  return (
    <DemoFrame>
      <Board>
        <Plane height={330} span={[2.7, 2.6]} label={way === 'arcs' ? `A circle in ${arcs} arcs of two colors. ${(100 * share).toFixed(1)} percent of points match their partner` : `The first ${stops} stops of one walk, colored in turn`}>
          {(v) => (
            <g>
              {way === 'arcs'
                ? Array.from({ length: arcs }, (_, i) => {
                    const [a, b] = [at(i / arcs), at((i + 1) / arcs)];
                    return <path key={i} d={`M${v.x(a[0])},${v.y(a[1])}A${v.unit},${v.unit} 0 0 1 ${v.x(b[0])},${v.y(b[1])}`} fill="none" stroke={PAINTS[i % 2]} strokeWidth={20} />;
                  })
                : (
                  <>
                    <circle cx={v.x(0)} cy={v.y(0)} r={v.unit} fill="none" stroke={INK.faint} strokeWidth={2} />
                    {path.map(({ at: t, color }, i) => {
                      const [a, b] = [at(t, color ? 1.09 : 0.91), at(t, 1)];
                      return <line key={i} x1={v.x(a[0])} y1={v.y(a[1])} x2={v.x(b[0])} y2={v.y(b[1])} stroke={PAINTS[color]} strokeWidth={2} />;
                    })}
                  </>
                )}
              {way === 'arcs' && Array.from({ length: 240 }, (_, i) => (i + 0.5) / 240).filter((t) => arcColor(t, arcs) === arcColor(t + TURN, arcs)).map((t) => {
                const [x, y] = at(t, 1.17);
                return <circle key={t} cx={v.x(x)} cy={v.y(y)} r={2.6} fill={INK.bad} />;
              })}
              {(() => {
                const [a, b] = way === 'arcs' ? [at(0.06), at(0.06 + TURN)] : [at(0), at(TURN)];
                return <line x1={v.x(a[0])} y1={v.y(a[1])} x2={v.x(b[0])} y2={v.y(b[1])} stroke={INK.picked} strokeWidth={2} />;
              })()}
            </g>
          )}
        </Plane>
        <PaintKey count={2} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="How to color" value={way} onValueChange={setWay} options={[{ value: 'arcs', label: 'Paint arcs' }, { value: 'walk', label: 'Follow the walks' }]} />
        {way === 'arcs'
          ? <>
              <LabeledSlider label="Arcs" value={arcs} min={2} max={ARCS} step={2} onValueChange={(n) => setHalf(n / 2)} />
              <ActionButton onClick={() => setHalf(bestArcs(ARCS) / 2)}>Best up to {ARCS}</ActionButton>
              <DemoStat value={`${(100 * share).toFixed(2)}%`} label="of points match their partner" alarming />
            </>
          : <>
              <LabeledSlider label="Stops of the walk" value={stops} min={1} max={900} onValueChange={setStops} />
              <DemoStat value="none" label={stops === 1 ? 'The first stop does not match the next one' : `of these ${whole(stops)} stops match the next one`} />
            </>}
        <DemoCallout tone={way === 'arcs' ? 'rose' : undefined}>
          {way === 'arcs'
            ? <>The white chord joins two partners. With {arcs} arcs, {(100 * share).toFixed(1)}% of points match theirs (rose dots). Cleverer arcs bring it down as close to zero as you like and never to zero. The same goes for any two measurable sets.</>
            : <>Turning by √2 never comes back, because √2 is irrational. So a walk is an endless chain, and its stops can take the two colors in turn with no clash. {stops > 200 ? 'Both colors now turn up everywhere on the circle, thoroughly mixed. ' : ''}There are uncountably many separate walks, though. Coloring the whole circle means picking a starting point in every one, and that takes the axiom of choice.</>}
        </DemoCallout>
        <DemoNote>A simplified cousin of the example of Saharon Shelah and Alexander Soifer (2003): theirs needs two colors with the axiom of choice, and uncountably many when every set is measurable. This one needs two or three.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
