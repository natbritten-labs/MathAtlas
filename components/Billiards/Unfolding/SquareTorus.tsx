'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import type { Vec } from '@/lib/billiards/table';
import { foldToSquare } from '@/lib/billiards/surfaces';
import { INK, dot, fitView, polyline, prepareCanvas, useAnimationLoop } from '../shared/canvas';

/**
 * Billiards in a square, unfolded. Reflect the square instead of the ball and
 * the path is a straight line across a grid of mirror images; four of them
 * make a torus. Rational slopes close up; irrational ones never do and cover
 * the square evenly.
 */

const HEIGHT = 380;
const PHI = (Math.sqrt(5) - 1) / 2;
const SLOPES: { value: string; label: string; p: number; q: number }[] = [
  { value: '1/2', label: '1/2', p: 1, q: 2 },
  { value: '2/3', label: '2/3', p: 2, q: 3 },
  { value: '3/5', label: '3/5', p: 3, q: 5 },
  { value: '5/8', label: '5/8', p: 5, q: 8 },
  { value: '8/13', label: '8/13', p: 8, q: 13 },
  { value: 'golden', label: '1/φ (irrational)', p: PHI, q: 1 },
];
const START: Vec = { x: 0.17, y: 0.11 };

export function SquareTorus() {
  const [slope, setSlope] = useState('3/5');
  const [length, setLength] = useState(0);
  const [running, setRunning] = useState(true);
  const leftRef = useRef<HTMLCanvasElement>(null);
  const rightRef = useRef<HTMLCanvasElement>(null);

  const s = SLOPES.find((x) => x.value === slope)!;
  const rational = slope !== 'golden';
  const dirLen = Math.hypot(s.q, s.p);
  const dir = { x: s.q / dirLen, y: s.p / dirLen };
  // A line of slope p/q returns to the same point of the torus after travelling 2·(q, p).
  const period = rational ? 2 * dirLen : Infinity;
  const bounces = rational ? 2 * (s.p + s.q) : Infinity;
  const maxLength = rational ? period : 60;

  useAnimationLoop((dt) => {
    setLength((l) => {
      const next = l + dt * 1.6;
      return next > maxLength * 1.15 ? 0 : next;
    });
  }, running);

  useEffect(() => {
    const L = Math.min(length, maxLength);
    const end = { x: START.x + L * dir.x, y: START.y + L * dir.y };
    const l = leftRef.current && prepareCanvas(leftRef.current);
    if (l) {
      const { ctx, width, height } = l;
      const view = fitView({ xMin: 0, xMax: 1, yMin: 0, yMax: 1 }, width, height, 24);
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      polyline(ctx, view, [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }], true);
      ctx.fillStyle = INK.felt;
      ctx.fill();
      ctx.strokeStyle = INK.wall;
      ctx.lineWidth = 2;
      ctx.stroke();
      // fold the straight line, sampling finely enough to catch each bounce
      const pts: Vec[] = [];
      const n = Math.max(2, Math.ceil(L * 120));
      for (let i = 0; i <= n; i++) {
        const t = (L * i) / n;
        pts.push(foldToSquare({ x: START.x + t * dir.x, y: START.y + t * dir.y }));
      }
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
      ctx.lineWidth = 1.4;
      polyline(ctx, view, pts);
      ctx.stroke();
      dot(ctx, view, START, 4.5, INK.rose);
      dot(ctx, view, foldToSquare(end), 5.5, '#ecfdf5');
    }
    const r = rightRef.current && prepareCanvas(rightRef.current);
    if (r) {
      const { ctx, width, height } = r;
      // Show the whole closed line for a rational slope; zoom out as the irrational one grows.
      const reach = rational ? maxLength : Math.max(L, 5);
      const xMax = Math.max(2, START.x + reach * dir.x) + 0.3;
      const yMax = Math.max(2, START.y + reach * dir.y) + 0.3;
      const view = fitView({ xMin: 0, xMax, yMin: 0, yMax }, width, height, 16);
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const cols = Math.ceil(xMax);
      const rows = Math.ceil(yMax);
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++) {
          const corner = view.toScreen({ x: i, y: j + 1 });
          ctx.fillStyle = (i + j) % 2 ? 'rgba(148, 163, 184, 0.05)' : 'rgba(16, 185, 129, 0.08)';
          ctx.fillRect(corner[0], corner[1], view.scale, view.scale);
          if (view.scale < 10) continue;
          // the start's mirror image in this copy shows how the copy is flipped
          const mx = i + (i % 2 ? 1 - START.x : START.x);
          const my = j + (j % 2 ? 1 - START.y : START.y);
          dot(ctx, view, { x: mx, y: my }, 2.2, 'rgba(244, 63, 94, 0.55)');
        }
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let i = 0; i <= cols; i++) {
        polyline(ctx, view, [{ x: i, y: 0 }, { x: i, y: rows }]);
        ctx.stroke();
      }
      for (let j = 0; j <= rows; j++) {
        polyline(ctx, view, [{ x: 0, y: j }, { x: cols, y: j }]);
        ctx.stroke();
      }
      ctx.strokeStyle = INK.warm;
      ctx.lineWidth = 2;
      ctx.strokeRect(...view.toScreen({ x: 0, y: 2 }), 2 * view.scale, 2 * view.scale);
      ctx.fillStyle = INK.warm;
      ctx.font = '11px ui-sans-serif, system-ui';
      const [tx, ty] = view.toScreen({ x: 0, y: 2 });
      ctx.fillText('four copies = one torus', tx + 4, ty - 6);
      ctx.strokeStyle = '#ecfdf5';
      ctx.lineWidth = 1.6;
      polyline(ctx, view, [START, end]);
      ctx.stroke();
      dot(ctx, view, START, 4.5, INK.rose);
      dot(ctx, view, end, 5.5, '#ecfdf5');
    }
  }, [dir.x, dir.y, length, maxLength, rational, s.p, s.q]);

  return (
    <DemoFrame>
      <div className="grid gap-px bg-border md:grid-cols-2">
        <canvas ref={leftRef} className="block w-full bg-[#0a0a1a]" style={{ height: HEIGHT }} aria-label="A ball bouncing in a square" />
        <canvas ref={rightRef} className="block w-full bg-[#0a0a1a]" style={{ height: HEIGHT }} aria-label="The same path as a straight line across mirrored copies of the square" />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={rational ? `${s.p}/${s.q}` : '0.618…'} label="slope" />
          <DemoStat value={rational ? bounces : '∞'} label="bounces before it closes" />
          <DemoStat value={Math.min(length, maxLength).toFixed(2)} label="distance travelled" />
        </div>
        <OptionGroup
          aria-label="Slope"
          value={slope}
          onValueChange={(v) => {
            setSlope(v);
            setLength(0);
          }}
          options={SLOPES.map((x) => ({ value: x.value, label: x.label }))}
        />
        <LabeledSlider
          label="Distance travelled"
          value={Math.min(length, maxLength)}
          min={0}
          max={maxLength}
          step={0.01}
          onValueChange={(v) => {
            setRunning(false);
            setLength(v);
          }}
          displayValue={Math.min(length, maxLength).toFixed(2)}
        />
        <DemoCallout>
          {rational
            ? `Slope ${s.p}/${s.q}: after crossing ${2 * s.q} copies sideways and ${2 * s.p} upwards the line reaches a copy of the start that is not mirrored at all — the same point of the torus — so the billiard path closes after ${bounces} bounces.`
            : 'The Fibonacci slopes 1/2, 2/3, 3/5, 5/8, 8/13 close up later and later as they approach 1/φ. At 1/φ itself the line never meets an unmirrored copy of its start: the path never closes, and in the long run it spends equal time in every part of the square.'}
        </DemoCallout>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
        </div>
        <DemoNote>
          The little red dots mark the start’s mirror image in each copy. Copies whose dot sits in the
          same place as the original are translates of it; gluing opposite sides of the outlined 2 × 2
          block gives a torus, and the billiard becomes a straight line on it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
