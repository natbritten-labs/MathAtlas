'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { cellOf } from '@/lib/coloring-plane/tiles';
import { Board, Caption, Plane, PixelSvg } from '../shared/Kit';
import { INK, PAINTS } from '../shared/palette';
import { drawTiles, sevenPatch, tiling } from '../shared/pictures';

const LOW = 2 / Math.sqrt(7);

/** One color of the pattern, and the distances that occur inside it. The number 1 has to fall in the gap. */
export function SizeTheHexagons() {
  const [size, setSize] = useState(0.7);
  const [only, setOnly] = useState(3);
  const t = useMemo(() => tiling('hexagons', size), [size]);
  const gap = (size * Math.sqrt(7)) / 2;
  const inside = size > 1;
  // At the smallest size the gap is exactly 1, which rounding must not turn into “too small”.
  const between = gap < 1 - 1e-12;
  const fine = !inside && !between;
  return (
    <DemoFrame>
      <Board>
        <Plane height={300} span={[5.4, 3.6]} label={`Seven-color hexagons of diameter ${size.toFixed(3)}, with one color stressed`} paint={(ctx, v) => drawTiles(ctx, v, t, (i, j) => sevenPatch()[cellOf(i, j)], { only })} />
        <Caption>Distances between two points of color {only + 1}. The shaded parts occur; the white line is one unit.</Caption>
        <PixelSvg height={74} label={`Distances up to ${size.toFixed(2)} occur inside one hexagon, and from ${gap.toFixed(2)} on between two hexagons`}>
          {(w) => {
            const x = (d: number) => 14 + (d / 2) * (w - 28);
            return (
              <g fontSize={12} fill={INK.text}>
                <line x1={x(0)} x2={x(2)} y1={36} y2={36} stroke={INK.faint} strokeWidth={2} />
                <rect x={x(0)} width={x(size) - x(0)} y={24} height={24} fill={PAINTS[only]} opacity={0.85} />
                <rect x={x(gap)} width={x(2) - x(gap)} y={24} height={24} fill={PAINTS[only]} opacity={0.5} />
                <line x1={x(1)} x2={x(1)} y1={14} y2={56} stroke={fine ? INK.good : INK.bad} strokeWidth={4} />
                <line x1={x(1)} x2={x(1)} y1={14} y2={56} stroke={INK.picked} strokeWidth={1.5} />
                <text x={x(1)} y={10} textAnchor="middle">1</text>
                <text x={x(size)} y={66} textAnchor="middle">{size.toFixed(2)}</text>
                {gap - size > 0.12 && gap < 1.92 && <text x={x(gap)} y={66} textAnchor="middle">{gap.toFixed(2)}</text>}
              </g>
            );
          }}
        </PixelSvg>
      </Board>
      <DemoControls>
        <LabeledSlider label="Hexagon size, corner to corner" value={Math.round(size * 1000) / 1000} min={0.5} max={1.2} step={0.005} displayValue={size.toFixed(3)} onValueChange={setSize} />
        <LabeledSlider label="Color to stress" value={only + 1} min={1} max={7} onValueChange={(c) => setOnly(c - 1)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSize(LOW)}>Smallest that works</ActionButton>
          <ActionButton onClick={() => setSize(1)}>Largest that works</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={size.toFixed(4)} label="longest distance inside one hexagon" alarming={inside} />
          <DemoStat value={gap.toFixed(4)} label="shortest between two hexagons of one color" alarming={between} />
        </div>
        <DemoCallout tone={fine ? undefined : 'rose'}>
          {inside
            ? <>Too big. One hexagon now holds two points one unit apart.</>
            : between
              ? <>Too small. Two hexagons of color {only + 1} come within {gap.toFixed(3)} of each other, closer than one unit, and points a little further apart hit one exactly.</>
              : size === 1 || gap <= 1 + 1e-12
                ? <>Right at the limit. Inside the hexagons nothing is one unit apart, but some points on the borders are. Each border point has to be given to one hexagon with care.</>
                : <>This works. No two points of one color are between {size.toFixed(3)} and {gap.toFixed(3)} apart, and one lies in between. All seven colors have the same shape, so the plane needs at most seven.</>}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
