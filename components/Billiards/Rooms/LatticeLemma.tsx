'use client';

import React, { useEffect, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { firstLatticePoint, latticeClass, squareTiles } from '@/lib/billiards/illumination';
import { INK, View, dot, fitView, pointerPos, polyline, prepareCanvas } from '../shared/canvas';

/**
 * The whole plane tiled by mirror images of a right isosceles triangle. Pick
 * any copy of a 45° corner of type A as a target: the straight line from P
 * always passes a corner of another type first. In a room where every such
 * corner is a wall corner, the light from P dies there.
 */

const HEIGHT = 400;
const BOX = { xMin: -6.5, xMax: 8.5, yMin: -4.5, yMax: 4.5 };
const P: [number, number] = [1, 0];
const CLASS_COLOUR = { A: INK.accent, B: INK.cool, C: INK.violet };
const CLASS_NAME = { A: 'A (a 45° corner like P)', B: 'B (the other 45° corner)', C: 'C (a right angle)' };

function gcd(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

export function LatticeLemma() {
  const [target, setTarget] = useState<[number, number]>([5, 2]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<View | null>(null);

  const first = firstLatticePoint(P, target);
  const firstClass = latticeClass(...first);
  const a = target[0] - P[0];
  const b = target[1] - P[1];
  const g = gcd(a, b);

  useEffect(() => {
    const draw = () => {
      const prepared = canvasRef.current && prepareCanvas(canvasRef.current);
      if (!prepared) return;
      const { ctx, width, height } = prepared;
      const view = fitView(BOX, width, height, 8);
      viewRef.current = view;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1;
      for (let i = Math.floor(BOX.xMin); i < BOX.xMax; i++)
        for (let j = Math.floor(BOX.yMin); j < BOX.yMax; j++)
          for (const t of squareTiles(i, j)) {
            polyline(ctx, view, t.map(([x, y]) => ({ x, y })), true);
            ctx.stroke();
          }
      // the base triangle
      polyline(ctx, view, [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }], true);
      ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.fill();
      for (let x = Math.ceil(BOX.xMin); x <= BOX.xMax; x++)
        for (let y = Math.ceil(BOX.yMin); y <= BOX.yMax; y++) dot(ctx, view, { x, y }, latticeClass(x, y) === 'A' ? 3 : 2.2, CLASS_COLOUR[latticeClass(x, y)]);
      // the line and the lattice points on it
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
      ctx.lineWidth = 2;
      polyline(ctx, view, [{ x: P[0], y: P[1] }, { x: target[0], y: target[1] }]);
      ctx.stroke();
      for (let k = 1; k < g; k++) {
        const x = P[0] + (a / g) * k;
        const y = P[1] + (b / g) * k;
        dot(ctx, view, { x, y }, 4.5, CLASS_COLOUR[latticeClass(x, y)]);
      }
      const [fx, fy] = view.toScreen({ x: first[0], y: first[1] });
      ctx.strokeStyle = INK.rose;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(fx, fy, 9, 0, 2 * Math.PI);
      ctx.stroke();
      dot(ctx, view, { x: P[0], y: P[1] }, 6.5, INK.warm);
      dot(ctx, view, { x: target[0], y: target[1] }, 6.5, '#ecfdf5');
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px ui-sans-serif, system-ui';
      const [px, py] = view.toScreen({ x: P[0], y: P[1] });
      ctx.fillText('P', px - 16, py - 8);
    };
    draw();
    const ro = new ResizeObserver(draw);
    if (canvasRef.current) ro.observe(canvasRef.current);
    return () => ro.disconnect();
  }, [a, b, first, g, target]);

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const view = viewRef.current;
    if (!view) return;
    const p = view.toWorld(...pointerPos(e));
    // nearest A point: x odd, y even
    let x = Math.round((p.x - 1) / 2) * 2 + 1;
    let y = Math.round(p.y / 2) * 2;
    x = Math.max(Math.ceil(BOX.xMin), Math.min(Math.floor(BOX.xMax), x));
    y = Math.max(Math.ceil(BOX.yMin), Math.min(Math.floor(BOX.yMax), y));
    if (x === P[0] && y === P[1]) return;
    setTarget([x, y]);
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-crosshair touch-none"
        style={{ height: HEIGHT }}
        aria-label="The plane tiled by right isosceles triangles; pick a target corner"
        onPointerDown={pick}
        onPointerMove={(e) => e.buttons && pick(e)}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`(${a}, ${b})`} label="step from P to the target" />
          <DemoStat value={g} label="gcd: lattice points on the way, plus one" />
          <DemoStat value={firstClass} label="type of the first lattice point hit" />
        </div>
        <DemoCallout>
          From P to ({target[0]}, {target[1]}) is a step of ({a}, {b}), both even. The line first meets
          the lattice at P + ({a / g}, {b / g}) = ({first[0]}, {first[1]}), a point of type{' '}
          {CLASS_NAME[firstClass]}.{' '}
          {a / g % 2 && b / g % 2
            ? 'Both coordinates of the reduced step are odd, which lands on a B corner.'
            : 'One coordinate of the reduced step is odd and one even, which lands on a right angle.'}{' '}
          The reduced step can never have both coordinates even, so the first stop is never an A point.
        </DemoCallout>
        <DemoNote>
          Click or drag to choose any green A point as the target. Green: type A, the 45° corners at
          (odd, even), like P. Blue: type B, the other 45° corners at (even, odd). Violet: type C, the
          right angles, where x + y is even. The shaded triangle is the original; every other tile is a
          mirror image of it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
