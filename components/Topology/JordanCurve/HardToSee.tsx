'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { INK } from '@/components/Topology/shared/palette';
import { type Pt, perimeter, rayCrossings, signedArea } from '@/lib/topology/plane-curves';
import { KOCH_MAX_DEPTH, kochArea, kochPerimeter, kochSnowflake, mazeCurve } from '@/lib/topology/jordan-curves';
import { fmt, pathOf, planeView, svgPoint } from '@/components/Topology/WindingNumbers/svgPointer';

/**
 * Two Jordan curves that are hard to read by eye: the wall of a random maze, where you cannot tell
 * at a glance whether a point is inside, and the Koch snowflake, whose length grows without bound
 * while the area it encloses settles down. Parity of ray crossings decides both instantly.
 */

const SIZE = 400;
type Shape = 'maze' | 'snowflake';

export function HardToSee() {
  const [shape, setShape] = useState<Shape>('maze');
  const [rooms, setRooms] = useState(9);
  const [seed, setSeed] = useState(3);
  const [depth, setDepth] = useState(3);
  const [reveal, setReveal] = useState(false);
  const [point, setPoint] = useState<Pt | null>(null);
  const dragging = useRef(false);

  const maze = useMemo(() => mazeCurve(rooms, seed), [rooms, seed]);
  const flake = useMemo(() => kochSnowflake(depth), [depth]);
  const poly = shape === 'maze' ? maze.polygon : flake;
  const view = shape === 'maze' ? planeView(SIZE, 0, maze.size, 0, maze.size, 8) : planeView(SIZE, -0.62, 0.62, -0.62, 0.62, 8);
  const p: Pt = useMemo(() => point ?? (shape === 'maze' ? [maze.size / 2 + 0.31, maze.size / 2 + 0.47] : [0.02, 0.43]), [point, shape, maze.size]);
  const hits = useMemo(() => rayCrossings(poly, p, 0), [poly, p]);
  const inside = hits.length % 2 === 1;

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const [sx, sy] = svgPoint(e, SIZE, SIZE);
    if (!Number.isFinite(sx)) return;
    dragging.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setPoint(view.inv(sx, sy));
  };
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging.current) return;
    const [sx, sy] = svgPoint(e, SIZE, SIZE);
    if (!Number.isFinite(sx)) return;
    setPoint(view.inv(Math.max(0, Math.min(SIZE, sx)), Math.max(0, Math.min(SIZE, sy))));
  };
  const onUp = () => {
    dragging.current = false;
  };
  const switchShape = (s: Shape) => {
    setShape(s);
    setPoint(null);
  };

  const per = perimeter(flake);
  const area = Math.abs(signedArea(flake));
  let message: string;
  if (shape === 'maze')
    message = reveal
      ? `The inside is shaded. The parity count said ${inside ? 'inside' : 'outside'} before you looked: ${hits.length} crossings.`
      : `${hits.length} crossings of the ray to the right: ${inside ? 'odd, so the yellow point is inside the wall' : 'even, so the yellow point is outside'}. Can you see it? Check with "Shade the inside".`;
  else if (depth === 0) message = 'Step 0 is a triangle. Each step replaces every edge by four edges a third as long, with a bump outwards.';
  else
    message = `After ${depth} step${depth === 1 ? '' : 's'}: ${flake.length.toLocaleString()} edges, length ${per.toFixed(3)}, area ${area.toFixed(5)}. The length is multiplied by 4/3 every step and grows without bound; the area creeps up to 8/5 of the triangle’s. In the limit the snowflake is still a Jordan curve, though no stretch of it has finite length.`;

  return (
    <DemoFrame>
      <div className="p-4">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          width="100%"
          className="mx-auto block max-w-[520px] touch-none rounded"
          style={{ background: INK.background }}
          role="img"
          aria-label={shape === 'maze' ? 'The wall of a random maze in violet, a yellow test point and its ray' : 'The Koch snowflake in violet, a yellow test point and its ray'}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <path
            d={pathOf(poly, view, true)}
            fill={INK.open}
            fillOpacity={shape === 'snowflake' || reveal ? 0.16 : 0}
            stroke={INK.space}
            strokeWidth={shape === 'maze' ? 1.6 : 1.2}
            strokeLinejoin="round"
          />
          <line x1={view.x(p[0])} y1={view.y(p[1])} x2={SIZE} y2={view.y(p[1])} stroke={INK.path} strokeWidth={1.2} strokeDasharray="5 4" />
          {hits.length <= 120 && hits.map((h, k) => <circle key={k} cx={view.x(h.point[0])} cy={view.y(h.point[1])} r={3.5} fill={INK.path} />)}
          <circle cx={view.x(p[0])} cy={view.y(p[1])} r={7} fill={INK.highlight} stroke={INK.background} strokeWidth={2} />
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={hits.length} label="crossings of the ray" />
          <DemoStat value={inside ? 'inside' : 'outside'} label="by parity" tone={inside ? 'emerald' : 'rose'} />
          {shape === 'maze' ? (
            <DemoStat value={poly.length} label="corners of the curve" />
          ) : (
            <DemoStat value={fmt(area / kochArea(0), 5)} label="area ÷ triangle’s (limit 1.6)" />
          )}
        </div>
        <DemoCallout>{message}</DemoCallout>
        <OptionGroup
          aria-label="Curve"
          options={[
            { value: 'maze', label: 'Maze wall' },
            { value: 'snowflake', label: 'Koch snowflake' },
          ]}
          value={shape}
          onValueChange={switchShape}
        />
        {shape === 'maze' ? (
          <>
            <LabeledSlider label="rooms across" value={rooms} min={3} max={20} onValueChange={setRooms} />
            <div className="flex flex-wrap gap-2">
              <ActionButton onClick={() => setSeed((s) => s + 1)}>New maze</ActionButton>
              <ToggleButton pressed={reveal} onPressedChange={setReveal}>
                Shade the inside
              </ToggleButton>
            </div>
          </>
        ) : (
          <LabeledSlider label="steps" value={depth} min={0} max={KOCH_MAX_DEPTH} onValueChange={setDepth} displayValue={`${depth} (length ${kochPerimeter(depth).toFixed(2)})`} />
        )}
        <DemoNote>
          Click or drag to move the test point. {shape === 'maze' ? 'The maze is a random spanning tree of rooms; the wall round it is one simple closed curve.' : 'Lengths are for a starting triangle of side 1.'}
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
