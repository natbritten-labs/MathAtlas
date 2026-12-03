'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { closestPair, quarterOf } from '@/lib/set-theory/bijective';
import { INK, SERIES } from '../shared/canvas';

/**
 * Five points in a unit square. The square is cut into four quarters (the holes); each point is
 * coloured by its quarter (the pigeon's hole). Two points always share a quarter, and a quarter's
 * widest gap is its diagonal √2/2, so some pair is always within √2/2. The closest pair is joined.
 */

type Pt = [number, number];

const DEFAULT: Pt[] = [
  [0.1, 0.12],
  [0.9, 0.16],
  [0.12, 0.88],
  [0.86, 0.9],
  [0.6, 0.42],
];
const CORNERS: Pt[] = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, 1],
  [0.5, 0.5],
];
const HALF_DIAG = Math.SQRT2 / 2;
const PAD = 22;
const SIDE = 256;
const VIEW = SIDE + 2 * PAD;
const QUARTER_NAMES = ['bottom left', 'bottom right', 'top left', 'top right'];

const sx = (x: number) => PAD + x * SIDE;
const sy = (y: number) => PAD + (1 - y) * SIDE;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export function SquarePanel() {
  const [pts, setPts] = useState<Pt[]>(DEFAULT);
  const [dragging, setDragging] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const quarters = pts.map(([x, y]) => quarterOf(x, y));
  const perQuarter = [0, 1, 2, 3].map((q) => quarters.filter((v) => v === q).length);
  const shared = perQuarter.flatMap((c, q) => (c >= 2 ? [q] : []));
  const close = closestPair(pts);

  const toWorld = (clientX: number, clientY: number): Pt | null => {
    const ctm = svgRef.current?.getScreenCTM();
    if (!ctm) return null;
    const p = new DOMPoint(clientX, clientY).matrixTransform(ctm.inverse());
    return [clamp01((p.x - PAD) / SIDE), clamp01(1 - (p.y - PAD) / SIDE)];
  };

  const move = (i: number, p: Pt) => setPts((ps) => ps.map((q, j) => (j === i ? p : q)));

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const w = toWorld(e.clientX, e.clientY);
    if (!w) return;
    let best = -1;
    let bestD = 0.09;
    pts.forEach(([x, y], i) => {
      const d = Math.hypot(x - w[0], y - w[1]);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    if (best < 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(best);
  };
  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragging === null) return;
    const w = toWorld(e.clientX, e.clientY);
    if (w) move(dragging, w);
  };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const step = e.shiftKey ? 0.1 : 0.02;
    const d: Record<string, Pt> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    const v = d[e.key];
    if (!v) return;
    e.preventDefault();
    move(i, [clamp01(pts[i][0] + v[0]), clamp01(pts[i][1] + v[1])]);
  };

  const scatter = () => {
    const rng = seededRng(freshSeed());
    setPts(Array.from({ length: 5 }, () => [rng(), rng()] as Pt));
  };

  return (
    <>
      <div className="grid gap-4 p-3 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] md:p-4">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW} ${VIEW}`}
          className="block h-auto w-full touch-none select-none rounded-xl"
          role="group"
          aria-label="Five points in a unit square cut into four quarters"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => setDragging(null)}
          onPointerCancel={() => setDragging(null)}
        >
          <rect x={0} y={0} width={VIEW} height={VIEW} fill={INK.background} />
          {[0, 1, 2, 3].map((q) => {
            const x0 = q % 2 === 0 ? 0 : 0.5;
            const y1 = q < 2 ? 0.5 : 1;
            const crowded = perQuarter[q] >= 2;
            return (
              <rect
                key={q}
                x={sx(x0)}
                y={sy(y1)}
                width={SIDE / 2}
                height={SIDE / 2}
                fill={crowded ? INK.badSoft : 'transparent'}
                stroke={crowded ? INK.bad : 'none'}
                strokeWidth={crowded ? 1.5 : 0}
              />
            );
          })}
          <rect x={PAD} y={PAD} width={SIDE} height={SIDE} fill="none" stroke={INK.universe} strokeWidth={2} />
          <line x1={sx(0.5)} y1={sy(0)} x2={sx(0.5)} y2={sy(1)} stroke={INK.muted} strokeDasharray="5 4" />
          <line x1={sx(0)} y1={sy(0.5)} x2={sx(1)} y2={sy(0.5)} stroke={INK.muted} strokeDasharray="5 4" />
          {/* A quarter's diagonal, the farthest two points of one quarter can be. */}
          <line x1={sx(0)} y1={sy(0)} x2={sx(0.5)} y2={sy(0.5)} stroke={INK.diagonal} strokeOpacity={0.35} strokeDasharray="2 4" />
          {close && (
            <>
              <line x1={sx(pts[close.i][0])} y1={sy(pts[close.i][1])} x2={sx(pts[close.j][0])} y2={sy(pts[close.j][1])} stroke={INK.result} strokeWidth={2.5} />
              <text
                x={Math.min(VIEW - 40, Math.max(40, (sx(pts[close.i][0]) + sx(pts[close.j][0])) / 2))}
                y={Math.min(VIEW - 8, Math.max(14, (sy(pts[close.i][1]) + sy(pts[close.j][1])) / 2 - 8))}
                fill={INK.result}
                fontSize={12}
                textAnchor="middle"
                fontFamily="ui-monospace, monospace"
              >
                {close.d.toFixed(3)}
              </text>
            </>
          )}
          {pts.map(([x, y], i) => (
            <g
              key={i}
              role="button"
              tabIndex={0}
              aria-label={`Point ${i + 1} at (${x.toFixed(2)}, ${y.toFixed(2)}), in the ${QUARTER_NAMES[quarters[i]]} quarter. Arrow keys move it.`}
              onKeyDown={(e) => onKey(e, i)}
              className="cursor-grab outline-none focus-visible:[&>circle:first-child]:stroke-white"
            >
              <circle cx={sx(x)} cy={sy(y)} r={16} fill="transparent" stroke="transparent" strokeWidth={2} />
              <circle
                cx={sx(x)}
                cy={sy(y)}
                r={9}
                fill={SERIES[quarters[i]]}
                stroke={dragging === i ? '#f8fafc' : INK.background}
                strokeWidth={2}
              />
              <text x={sx(x)} y={sy(y) + 3.5} fontSize={10} textAnchor="middle" fill={INK.background} fontWeight={700} pointerEvents="none">
                {i + 1}
              </text>
            </g>
          ))}
        </svg>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={close ? close.d.toFixed(4) : '—'} label="closest pair, distance" />
            <DemoStat value={HALF_DIAG.toFixed(4)} label="√2/2, a quarter’s diagonal" />
          </div>
          <DemoCallout>
            {shared.length > 0
              ? `${shared.map((q) => `The ${QUARTER_NAMES[q]} quarter holds ${perQuarter[q]} points`).join('; ')}. Five points, four quarters: some quarter always gets two, and no two points of one quarter are farther apart than its diagonal, √2/2 ≈ 0.7071.`
              : 'Every quarter holds at most one point, which cannot happen with five.'}
            {close && close.d >= HALF_DIAG - 5e-4 ? ' The closest pair is at the limit: the four corners and the centre show √2/2 cannot be improved.' : ''}
          </DemoCallout>
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={scatter}>
            Scatter at random
          </ActionButton>
          <ActionButton onClick={() => setPts(CORNERS)}>Corners and centre</ActionButton>
          <ActionButton onClick={() => setPts(DEFAULT)}>Reset</ActionButton>
        </div>
        <DemoNote>
          Drag the points (or focus one and use the arrow keys). Each point is coloured by its quarter; a quarter holding two points is shaded rose, and the closest
          pair is joined in blue. A point on a dashed line counts in the quarter to its right or above.
        </DemoNote>
      </DemoControls>
    </>
  );
}
