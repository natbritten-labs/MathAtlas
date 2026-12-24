'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { cellOf } from '@/lib/coloring-plane/tiles';
import { findPair, seeded, type Coloring } from '@/lib/coloring-plane/near';
import { Board, Caption, fillBy, Plane, PixelSvg, Stick, whole } from '../shared/Kit';
import { INK, paintName } from '../shared/palette';
import { colorIn, drawTiles, sevenPatch, tiling } from '../shared/pictures';

const mod = (a: number, n: number) => ((a % n) + n) % n;
const HEXAGONS = tiling('hexagons', 0.9);
const PICTURES: Record<string, { label: string; count: number; color: Coloring }> = {
  hexagons: { label: 'Seven hexagons', count: 7, color: colorIn(HEXAGONS, sevenPatch()) },
  stripes: { label: 'Stripes one unit wide', count: 2, color: (x) => mod(Math.floor(x), 2) },
  squares: { label: 'Seven squares', count: 7, color: (x, y) => mod(Math.floor(x / 0.6) + 3 * Math.floor(y / 0.6), 7) },
};
const ODD = [1, 3, 5, 7, 9, 11, 13, 15];
const THROWS = 4000;

/** Forbid distance 1 and you can win with seven colors. Forbid 1, 3, 5, 7 and so on, and no finite number will do. */
export function HuntOddDistances() {
  const [name, setName] = useState('hexagons');
  const [seed, setSeed] = useState(1);
  const [at, setAt] = useState(1);
  const { color } = PICTURES[name];
  const found = useMemo(() => {
    const random = seeded(seed);
    return ODD.map((d) => findPair(color, d, THROWS, random, 6));
  }, [color, seed]);
  const hit = found[at];
  const d = ODD[at];
  const missing = ODD.filter((_, i) => !found[i]);
  const mid: [number, number] = hit ? [(hit.a[0] + hit.b[0]) / 2, (hit.a[1] + hit.b[1]) / 2] : [0, 0];
  return (
    <DemoFrame>
      <Board>
        <Plane height={320} span={[d + 1.6, d + 1.6]} center={mid} label={hit ? `Two points of one color, ${d} units apart` : `No matching pair ${d} units apart was seen`} paint={(ctx, v) => (name === 'hexagons' ? drawTiles(ctx, v, HEXAGONS, (i, j) => sevenPatch()[cellOf(i, j)], { numbers: false, alpha: 0.8 }) : fillBy(ctx, v, color, { alpha: 0.8 }))}>
          {(v) => hit && <Stick v={v} a={hit.a} b={hit.b} clash />}
        </Plane>
        <Caption>Throws of a stick needed before both ends matched</Caption>
        <PixelSvg height={ODD.length * 20 + 4} label={ODD.map((x, i) => `${x}: ${found[i]?.tries ?? 'none seen'}`).join(', ')}>
          {(w) => (
            <g fontSize={12} fill={INK.text}>
              {ODD.map((x, i) => {
                const n = found[i]?.tries;
                const long = n ? (Math.log10(n + 1) / Math.log10(THROWS)) * (w - 130) : 0;
                return (
                  <g key={x} onClick={() => setAt(i)} style={{ cursor: 'pointer' }}>
                    <rect width={w} y={i * 20} height={20} fill={i === at ? INK.panel : 'transparent'} />
                    <text x={24} y={i * 20 + 14} textAnchor="end">{x}</text>
                    {n && <rect x={34} y={i * 20 + 4} width={Math.max(3, long)} height={12} fill={INK.bad} />}
                    <text x={n ? 40 + Math.max(3, long) : 34} y={i * 20 + 14} fill={n ? INK.text : INK.good}>{n ?? `none seen in ${whole(THROWS)}`}</text>
                  </g>
                );
              })}
            </g>
          )}
        </PixelSvg>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Painting" value={name} onValueChange={setName} options={Object.entries(PICTURES).map(([value, p]) => ({ value, label: p.label }))} />
        <LabeledSlider label="Length of the stick" value={d} min={1} max={15} step={2} onValueChange={(x) => setAt((x - 1) / 2)} />
        <ActionButton onClick={() => setSeed(seed + 1)}>Throw again</ActionButton>
        <DemoStat value={hit ? whole(hit.tries) : 'none seen'} label={hit ? `throws of a stick of length ${d} until the ends matched` : `in ${whole(THROWS)} throws of a stick of length ${d}`} />
        <DemoCallout>
          {hit ? <>A stick of length {d} with both ends on color {paintName(color(...hit.a))}. </> : <>No match at distance {d}. </>}
          {missing.length === 0
            ? <>Every odd length up to {ODD[ODD.length - 1]} finds a match on this painting.</>
            : missing.length === 1 && missing[0] === 1 && name === 'hexagons'
              ? <>These hexagons were built to avoid distance 1, and they do. They were never meant to avoid the others.</>
              : <>The lengths without a match so far: {missing.join(', ')}. Throw again before you trust that.</>}
          {' '}James Davies proved that this is no accident: paint the plane in any finite number of colors, and two points of one color are some odd whole number of units apart.
        </DemoCallout>
        <DemoNote>James Davies, “Odd distances in colourings of the plane”, Geometric and Functional Analysis 34 (2024). The question was Moshe Rosenfeld’s. The theorem promises a match at some odd distance, not at every one.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
