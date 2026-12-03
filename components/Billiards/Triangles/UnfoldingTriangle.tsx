'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
} from '@/components/shared/DemoControls';
import type { Vec } from '@/lib/billiards/table';
import { type Tri, orient, side, triangleFromAngles, triangleWord, unfold } from '@/lib/billiards/triangle';
import { INK, dot, fitView, polyline, prepareCanvas, useAnimationLoop } from '../shared/canvas';

/**
 * The same path twice. On the left, a ball bouncing in a triangle. On the
 * right, the triangle is reflected across each side the ball hits instead,
 * and the zig-zag becomes one straight line through a chain of mirror images.
 * Each side keeps its colour in every copy.
 */

const HEIGHT = 360;
const SIDE_COLOURS = ['#34d399', '#38bdf8', '#fbbf24'];
const MAX = 24;

export function UnfoldingTriangle() {
  const tri = useMemo<Tri>(() => orient(triangleFromAngles((38 * Math.PI) / 180, (71 * Math.PI) / 180)), []);
  const [u, setU] = useState(0.3);
  const [theta, setTheta] = useState(1.05);
  const [count, setCount] = useState(6);
  const [playing, setPlaying] = useState(false);
  const leftRef = useRef<HTMLCanvasElement>(null);
  const rightRef = useRef<HTMLCanvasElement>(null);
  const accRef = useRef(0);

  const start = useMemo<Vec>(
    () => ({ x: tri[0].x + u * (tri[1].x - tri[0].x), y: tri[0].y + u * (tri[1].y - tri[0].y) + 1e-9 }),
    [tri, u]
  );
  const dir = useMemo<Vec>(() => ({ x: Math.cos(theta), y: Math.sin(theta) }), [theta]);
  const { word, points } = useMemo(() => triangleWord(tri, start, dir, count), [tri, start, dir, count]);
  const chain = useMemo(() => unfold(tri, word), [tri, word]);
  const length = points.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0);
  const end = useMemo<Vec>(() => ({ x: start.x + length * dir.x, y: start.y + length * dir.y }), [start, dir, length]);

  useAnimationLoop((dt) => {
    accRef.current += dt;
    if (accRef.current > 0.45) {
      accRef.current = 0;
      setCount((c) => (c >= MAX ? 0 : c + 1));
    }
  }, playing);

  useEffect(() => {
    const drawSides = (ctx: CanvasRenderingContext2D, view: ReturnType<typeof fitView>, t: Tri, alpha: number, fill: string) => {
      polyline(ctx, view, t, true);
      ctx.fillStyle = fill;
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        const [a, b] = side(t, i);
        ctx.strokeStyle = SIDE_COLOURS[i];
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 2;
        polyline(ctx, view, [a, b]);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    };
    const draw = () => {
      const l = leftRef.current && prepareCanvas(leftRef.current);
      if (l) {
        const { ctx, width, height } = l;
        const view = fitView({ xMin: -0.05, xMax: 1.05, yMin: -0.05, yMax: Math.max(tri[2].y, 0.6) + 0.05 }, width, height, 18);
        ctx.fillStyle = INK.background;
        ctx.fillRect(0, 0, width, height);
        drawSides(ctx, view, tri, 1, INK.felt);
        ctx.strokeStyle = '#ecfdf5';
        ctx.lineWidth = 1.5;
        polyline(ctx, view, points);
        ctx.stroke();
        dot(ctx, view, start, 5, INK.rose);
        dot(ctx, view, points[points.length - 1], 4, '#ecfdf5');
      }
      const r = rightRef.current && prepareCanvas(rightRef.current);
      if (r) {
        const { ctx, width, height } = r;
        let xMin = Infinity;
        let xMax = -Infinity;
        let yMin = Infinity;
        let yMax = -Infinity;
        for (const t of chain)
          for (const p of t) {
            xMin = Math.min(xMin, p.x);
            xMax = Math.max(xMax, p.x);
            yMin = Math.min(yMin, p.y);
            yMax = Math.max(yMax, p.y);
          }
        const view = fitView({ xMin, xMax, yMin, yMax }, width, height, 18);
        ctx.fillStyle = INK.background;
        ctx.fillRect(0, 0, width, height);
        chain.forEach((t, i) => drawSides(ctx, view, t, i ? 0.55 : 1, i ? 'rgba(148, 163, 184, 0.06)' : 'rgba(16, 185, 129, 0.16)'));
        ctx.strokeStyle = '#ecfdf5';
        ctx.lineWidth = 1.5;
        polyline(ctx, view, [start, end]);
        ctx.stroke();
        dot(ctx, view, start, 5, INK.rose);
        dot(ctx, view, end, 4, '#ecfdf5');
      }
    };
    draw();
    const ro = new ResizeObserver(draw);
    if (leftRef.current) ro.observe(leftRef.current);
    if (rightRef.current) ro.observe(rightRef.current);
    return () => ro.disconnect();
  }, [chain, end, points, start, tri]);

  return (
    <DemoFrame>
      <div className="grid gap-px bg-border md:grid-cols-[2fr_3fr]">
        <canvas ref={leftRef} className="block w-full bg-[#0a0a1a]" style={{ height: HEIGHT }} aria-label="The billiard path folded inside the triangle" />
        <canvas ref={rightRef} className="block w-full bg-[#0a0a1a]" style={{ height: HEIGHT }} aria-label="The same path unfolded into a straight line through mirror images" />
      </div>
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={count} label="bounces unfolded" />
          <DemoStat value={word.map((w) => 'GBY'[w]).join('') || '—'} label="sides hit (green, blue, yellow)" />
          <DemoStat value={length.toFixed(3)} label="length of path = length of line" />
        </div>
        <LabeledSlider label="Bounces" value={count} min={0} max={MAX} step={1} onValueChange={(v) => { setPlaying(false); setCount(v); }} />
        <LabeledSlider label="Launch angle" value={theta} min={0.05} max={Math.PI - 0.05} step={0.002} onValueChange={setTheta} displayValue={`${((theta * 180) / Math.PI).toFixed(1)}°`} />
        <LabeledSlider label="Launch point along the base" value={u} min={0.02} max={0.98} step={0.002} onValueChange={setU} displayValue={u.toFixed(2)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPlaying((p) => !p)}>
            {playing ? 'Pause' : 'Unfold one bounce at a time'}
          </ActionButton>
        </div>
        <DemoNote>
          The word of sides decides the whole chain. A path is periodic exactly when, for some word,
          the last copy is the first one slid along without turning and a straight line in that
          sliding direction threads every shared side — the test the triangle search runs.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
