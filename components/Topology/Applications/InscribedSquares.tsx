'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { INK, colourOf } from '@/components/Topology/shared/palette';
import { type Pt, selfIntersections, thinStroke } from '@/lib/topology/plane-curves';
import { presetCurve } from '@/lib/topology/curve-presets';
import { findInscribedSquares } from '@/lib/topology/inscribed-square';
import { pathOf, planeView, svgPoint } from '@/components/Topology/WindingNumbers/svgPointer';

/**
 * Toeplitz's square peg problem, tried on a curve you draw: search for four points of the curve
 * that are the corners of a square. Polygons always have one (Emch, 1916); whether every Jordan
 * curve does is still open.
 */

const SIZE = 400;
const VIEW = planeView(SIZE, -2, 2, -2, 2);
type Preset = 'blob' | 'triangle' | 'star' | 'drawn';
const TRIANGLE: Pt[] = [
  [-1.6, -1.2],
  [1.7, -1.0],
  [-0.4, 1.6],
];

export function InscribedSquares() {
  const [preset, setPreset] = useState<Preset>('blob');
  const [curve, setCurve] = useState<Pt[]>(() => presetCurve('blob'));
  const [stroke, setStroke] = useState<Pt[] | null>(null);
  const drawing = useRef(false);

  const crossings = useMemo(() => selfIntersections(curve, 1), [curve]);
  const squares = useMemo(() => findInscribedSquares(curve), [curve]);

  const choose = (p: Preset) => {
    setPreset(p);
    if (p === 'blob') setCurve(presetCurve('blob'));
    if (p === 'star') setCurve(presetCurve('star'));
    if (p === 'triangle') setCurve(TRIANGLE);
  };
  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const [sx, sy] = svgPoint(e, SIZE, SIZE);
    if (!Number.isFinite(sx)) return;
    drawing.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setStroke([VIEW.inv(sx, sy)]);
  };
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!drawing.current) return;
    const [sx, sy] = svgPoint(e, SIZE, SIZE);
    if (!Number.isFinite(sx)) return;
    const p = VIEW.inv(Math.max(0, Math.min(SIZE, sx)), Math.max(0, Math.min(SIZE, sy)));
    setStroke((s) => (s && s.length < 4000 ? [...s, p] : s));
  };
  const onUp = () => {
    if (drawing.current && stroke) {
      const thin = thinStroke(stroke, 0.04, 160);
      if (thin.length >= 3) {
        setCurve(thin);
        setPreset('drawn');
      }
    }
    drawing.current = false;
    setStroke(null);
  };

  let message: string;
  if (crossings.length) message = 'This curve crosses itself, so it is not a Jordan curve and the square peg problem does not apply. Draw a loop that does not cross itself.';
  else if (squares.length)
    message = `Found ${squares.length} inscribed square${squares.length === 1 ? '' : 's'}: four points of your curve at the corners of a square. For a polygonal curve like this one, Emch proved in 1916 that a square always exists. For an arbitrary continuous closed curve nobody knows.`;
  else message = 'No square turned up this time. Every polygon has one, so the search, which tries pairs of points as a side and then polishes, has missed it: draw the curve again a little differently.';

  return (
    <DemoFrame>
      <div className="p-4">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          width="100%"
          className="mx-auto block max-w-[500px] touch-none rounded"
          style={{ background: INK.background }}
          role="img"
          aria-label="A closed curve in violet with squares whose corners lie on it drawn in colour"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <path d={pathOf(curve, VIEW, true)} fill={INK.space} fillOpacity={0.06} stroke={INK.space} strokeWidth={2} strokeLinejoin="round" />
          {stroke && <path d={pathOf(stroke, VIEW, false)} fill="none" stroke={INK.dim} strokeWidth={2} strokeDasharray="4 3" />}
          {!stroke &&
            squares.map((sq, k) => (
              <g key={k}>
                <path d={pathOf(sq.corners, VIEW, true)} fill={colourOf(k + 2)} fillOpacity={k ? 0.05 : 0.15} stroke={colourOf(k + 2)} strokeWidth={k ? 1.4 : 2.4} />
                {sq.corners.map(([x, y], i) => (
                  <circle key={i} cx={VIEW.x(x)} cy={VIEW.y(y)} r={k ? 3.5 : 5.5} fill={colourOf(k + 2)} />
                ))}
              </g>
            ))}
        </svg>
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={squares.length} label="squares found" />
          <DemoStat value={squares[0] ? squares[0].side.toFixed(3) : '—'} label="side of the first square" />
          <DemoStat value={squares[0] ? squares[0].error.toExponential(1) : '—'} label="farthest corner from the curve" />
        </div>
        <DemoCallout tone={crossings.length ? 'rose' : undefined}>{message}</DemoCallout>
        <OptionGroup
          aria-label="Curve"
          options={[
            { value: 'blob', label: 'Blob' },
            { value: 'triangle', label: 'Triangle' },
            { value: 'star', label: 'Star' },
          ]}
          value={preset === 'drawn' ? ('' as Preset) : preset}
          onValueChange={choose}
        />
        <DemoNote>
          Draw a closed loop on the dark square (the ends are joined for you). The search takes pairs of points on the curve as one side of a square, checks
          whether the other two corners land on the curve, and polishes the best candidates until every corner is within a millionth of the curve’s length.
          Up to four different squares are shown.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
