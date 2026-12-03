'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { type Ball, type Vec, advance, polygonTable } from '@/lib/billiards/table';
import { RATIONAL_POLYGONS, directionOrbit, unfoldedSurface } from '@/lib/billiards/rational';
import { INK, dot, drawTable, fitView, polyline, prepareCanvas, useAnimationLoop } from '../shared/canvas';

/**
 * In a polygon whose angles are rational multiples of π, a ball only ever
 * travels in 2N directions. Gluing 2N copies of the table — one per direction
 * — gives a closed surface on which the ball moves in a straight line, and
 * Euler's formula counts its holes.
 */

const HEIGHT = 340;

function surfacePath(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, genus: number) {
  // a rounded body with `genus` holes
  ctx.beginPath();
  ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, 2 * Math.PI);
  ctx.fillStyle = 'rgba(16, 185, 129, 0.18)';
  ctx.fill();
  ctx.strokeStyle = INK.accent;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const holeW = Math.min(36, (w * 0.7) / Math.max(genus, 1) - 8);
  for (let i = 0; i < genus; i++) {
    const x = cx - (w * 0.7) / 2 + ((i + 0.5) * w * 0.7) / genus;
    ctx.beginPath();
    ctx.moveTo(x - holeW / 2, cy);
    ctx.quadraticCurveTo(x, cy + 9, x + holeW / 2, cy);
    ctx.strokeStyle = INK.accent;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - holeW / 2.6, cy + 3);
    ctx.quadraticCurveTo(x, cy - 5, x + holeW / 2.6, cy + 3);
    ctx.stroke();
  }
}

export function DirectionCompass() {
  const [index, setIndex] = useState(3);
  const [running, setRunning] = useState(true);
  const poly = RATIONAL_POLYGONS[index];
  const table = useMemo(() => polygonTable(poly.vertices), [poly]);
  const surface = unfoldedSurface(poly.angles);
  const theta0 = 0.4321;
  const spokes = useMemo(() => directionOrbit(poly.vertices, theta0), [poly]);
  const start = useMemo<Ball>(() => {
    const c = poly.vertices.reduce((s, v) => ({ x: s.x + v.x / poly.vertices.length, y: s.y + v.y / poly.vertices.length }), { x: 0, y: 0 });
    // for the L-shaped room the centroid of the vertices is at the reflex corner; step inside
    const pos = poly.name === 'L-shaped room' ? { x: 0.42, y: 0.37 } : c;
    return { pos, dir: { x: Math.cos(theta0), y: Math.sin(theta0) } };
  }, [poly]);

  const ballRef = useRef<Ball>(start);
  const trailRef = useRef<Vec[]>([start.pos]);
  const visitedRef = useRef<Set<number>>(new Set([0]));
  const [visited, setVisited] = useState(1);
  const tableRef = useRef<HTMLCanvasElement>(null);
  const compassRef = useRef<HTMLCanvasElement>(null);

  const reset = useCallback(() => {
    ballRef.current = start;
    trailRef.current = [start.pos];
    visitedRef.current = new Set();
    setVisited(0);
  }, [start]);

  React.useEffect(() => {
    reset();
  }, [reset]);

  const nearestSpoke = (d: Vec) => {
    const a = (Math.atan2(d.y, d.x) + 2 * Math.PI) % (2 * Math.PI);
    let best = 0;
    let bestD = Infinity;
    spokes.forEach((s, i) => {
      const diff = Math.min(Math.abs(s - a), 2 * Math.PI - Math.abs(s - a));
      if (diff < bestD) {
        bestD = diff;
        best = i;
      }
    });
    return best;
  };

  const draw = () => {
    const xs = poly.vertices.map((v) => v.x);
    const ys = poly.vertices.map((v) => v.y);
    const t = tableRef.current && prepareCanvas(tableRef.current);
    if (t) {
      const { ctx, width, height } = t;
      const view = fitView({ xMin: Math.min(...xs), xMax: Math.max(...xs), yMin: Math.min(...ys), yMax: Math.max(...ys) }, width, height, 20);
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      drawTable(ctx, view, table.walls);
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
      ctx.lineWidth = 1;
      polyline(ctx, view, [...trailRef.current, ballRef.current.pos]);
      ctx.stroke();
      dot(ctx, view, ballRef.current.pos, 5.5, '#ecfdf5');
    }
    const c = compassRef.current && prepareCanvas(compassRef.current);
    if (c) {
      const { ctx, width, height } = c;
      ctx.fillStyle = INK.background;
      ctx.fillRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height * 0.4;
      const R = Math.min(width, height * 0.75) * 0.38;
      ctx.strokeStyle = INK.grid;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, 2 * Math.PI);
      ctx.stroke();
      const current = nearestSpoke(ballRef.current.dir);
      spokes.forEach((s, i) => {
        const on = visitedRef.current.has(i);
        ctx.strokeStyle = i === current ? '#ecfdf5' : on ? INK.accent : 'rgba(148, 163, 184, 0.25)';
        ctx.lineWidth = i === current ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + R * Math.cos(s), cy - R * Math.sin(s));
        ctx.stroke();
      });
      surfacePath(ctx, cx, height * 0.86, Math.min(width * 0.8, 60 + surface.genus * 46), 34, surface.genus);
    }
  };

  useAnimationLoop((dt) => {
    const { ball, bounces } = advance(table, ballRef.current, dt * 1.6);
    ballRef.current = ball;
    if (bounces.length) {
      trailRef.current.push(...bounces);
      if (trailRef.current.length > 140) trailRef.current.splice(0, trailRef.current.length - 140);
    }
    const i = nearestSpoke(ball.dir);
    if (!visitedRef.current.has(i)) {
      visitedRef.current.add(i);
      setVisited(visitedRef.current.size);
    }
    draw();
  }, running);

  React.useEffect(() => {
    if (!running) draw();
  });

  return (
    <DemoFrame>
      <div className="grid gap-px bg-border md:grid-cols-[3fr_2fr]">
        <canvas ref={tableRef} className="block w-full bg-[#0a0a1a]" style={{ height: HEIGHT }} aria-label="A ball bouncing in a rational polygon" />
        <canvas ref={compassRef} className="block w-full bg-[#0a0a1a]" style={{ height: HEIGHT }} aria-label="The directions the ball travels in, and the surface they glue into" />
      </div>
      <DemoControls>
        <div className="grid grid-cols-4 gap-3">
          <DemoStat value={surface.N} label="N = lcm of the angle denominators" />
          <DemoStat value={`${visited} / ${2 * surface.N}`} label="directions used so far" />
          <DemoStat value={surface.copies} label="copies glued together" />
          <DemoStat value={surface.genus} label={surface.genus === 1 ? 'hole: a torus' : 'holes'} />
        </div>
        <OptionGroup
          aria-label="Table"
          value={String(index)}
          onValueChange={(v) => setIndex(Number(v))}
          options={RATIONAL_POLYGONS.map((p, i) => ({ value: String(i), label: p.name }))}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={reset}>Restart</ActionButton>
        </div>
        <DemoNote>
          Angles: {poly.angles.map(([m, n]) => (m === 1 ? `π/${n}` : `${m}π/${n}`)).join(', ')}. Genus from
          g = 1 + (N/2)·Σ(mᵢ − 1)/nᵢ for angles πmᵢ/nᵢ. The spokes are the directions reachable from the
          launch direction by reflecting in the sides; the ball lights each one up as it uses it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
