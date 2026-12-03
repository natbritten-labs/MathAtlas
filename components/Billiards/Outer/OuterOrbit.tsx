'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import type { Vec } from '@/lib/billiards/table';
import { outerStep, pivotIndex, regularPolygon } from '@/lib/billiards/outer';
import { INK, View, dot, fitView, pointerPos, polyline, prepareCanvas, useAnimationLoop } from '../shared/canvas';

/**
 * Outer billiards, step by step. Click anywhere outside the table to start.
 * Each jump is a half-turn about a corner: the corner is the midpoint of the
 * jump, and the table lies to the right.
 */

const HEIGHT = 440;
const A = Math.sqrt(5) - 2;

type Shape = 'square' | 'triangle' | 'pentagon' | 'kite';

const SHAPES: Record<Shape, { label: string; poly: Vec[]; start: Vec; extent: number }> = {
  square: {
    label: 'Square',
    poly: [
      { x: -0.5, y: -0.5 },
      { x: 0.5, y: -0.5 },
      { x: 0.5, y: 0.5 },
      { x: -0.5, y: 0.5 },
    ],
    start: { x: 2.3, y: 0.7 },
    extent: 5,
  },
  triangle: {
    label: 'Triangle',
    poly: regularPolygon(3, 0.8),
    start: { x: 2.1, y: 0.33 },
    extent: 5,
  },
  pentagon: { label: 'Regular pentagon', poly: regularPolygon(5, 0.8), start: { x: 2.17, y: 0.31 }, extent: 5 },
  kite: {
    label: 'Penrose kite',
    poly: [
      { x: -1, y: 0 },
      { x: 0, y: -1 },
      { x: A, y: 0 },
      { x: 0, y: 1 },
    ],
    start: { x: 1.37, y: 1 },
    extent: 8,
  },
};

export function OuterOrbit() {
  const [shape, setShape] = useState<Shape>('pentagon');
  const [speed, setSpeed] = useState(30);
  const [running, setRunning] = useState(true);
  const [steps, setSteps] = useState(0);
  const [period, setPeriod] = useState(0);
  const orbitRef = useRef<Vec[]>([SHAPES.pentagon.start]);
  const accRef = useRef(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<View | null>(null);
  const { poly, extent } = SHAPES[shape];

  const restart = useCallback((p: Vec) => {
    orbitRef.current = [p];
    setSteps(0);
    setPeriod(0);
  }, []);

  useEffect(() => {
    restart(SHAPES[shape].start);
  }, [shape, restart]);

  const draw = useCallback(() => {
    const prepared = canvasRef.current && prepareCanvas(canvasRef.current);
    if (!prepared) return;
    const { ctx, width, height } = prepared;
    const aspect = width / height;
    const view = fitView({ xMin: -extent * Math.max(1, aspect), xMax: extent * Math.max(1, aspect), yMin: -extent, yMax: extent }, width, height, 6);
    viewRef.current = view;
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, width, height);
    const orbit = orbitRef.current;
    ctx.globalCompositeOperation = 'lighter';
    orbit.forEach((p, i) => dot(ctx, view, p, 1.8, i === 0 ? INK.rose : 'rgba(52, 211, 153, 0.8)'));
    ctx.globalCompositeOperation = 'source-over';
    // the last few jumps
    const recent = orbit.slice(-4);
    for (let i = 1; i < recent.length; i++) {
      ctx.strokeStyle = `rgba(251, 191, 36, ${0.25 + 0.25 * i})`;
      ctx.lineWidth = 1.5;
      polyline(ctx, view, [recent[i - 1], recent[i]]);
      ctx.stroke();
    }
    polyline(ctx, view, poly, true);
    ctx.fillStyle = 'rgba(16, 185, 129, 0.35)';
    ctx.fill();
    ctx.strokeStyle = INK.wall;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const last = orbit[orbit.length - 1];
    const k = pivotIndex(poly, last);
    if (k >= 0) dot(ctx, view, poly[k], 4.5, INK.warm);
    dot(ctx, view, last, 5, '#ecfdf5');
    dot(ctx, view, orbit[0], 4, INK.rose);
  }, [extent, poly]);

  useAnimationLoop((dt) => {
    accRef.current += dt * speed;
    let n = Math.floor(accRef.current);
    accRef.current -= n;
    const orbit = orbitRef.current;
    while (n-- > 0 && !period && orbit.length < 20000) {
      const next = outerStep(poly, orbit[orbit.length - 1]);
      if (!next) break;
      orbit.push(next);
      if (Math.hypot(next.x - orbit[0].x, next.y - orbit[0].y) < 1e-9) {
        setPeriod(orbit.length - 1);
        break;
      }
    }
    setSteps(orbit.length - 1);
    draw();
  }, running);

  useEffect(() => {
    draw();
  }, [draw, steps]);

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full cursor-crosshair"
        style={{ height: HEIGHT }}
        aria-label="Outer billiards orbit around a polygon; click to start a new orbit"
        onClick={(e) => {
          const view = viewRef.current;
          if (!view) return;
          const p = view.toWorld(...pointerPos(e));
          if (pivotIndex(poly, p) >= 0) restart(p);
        }}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={steps.toLocaleString()} label="jumps" />
          <DemoStat value={period ? period.toLocaleString() : '—'} label="period (back to the start)" />
          <DemoStat value={Math.hypot(orbitRef.current.at(-1)!.x, orbitRef.current.at(-1)!.y).toFixed(2)} label="distance from the table" />
        </div>
        <OptionGroup<Shape>
          aria-label="Table"
          value={shape}
          onValueChange={setShape}
          options={(Object.keys(SHAPES) as Shape[]).map((k) => ({ value: k, label: SHAPES[k].label }))}
        />
        <LabeledSlider label="Jumps per second" value={speed} min={2} max={600} step={2} onValueChange={setSpeed} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => restart(orbitRef.current[0])}>Restart</ActionButton>
        </div>
        <DemoNote>
          Click outside the table to start a new orbit. The yellow segments are the latest jumps, each
          bisected by the highlighted corner. Around the square every orbit returns to its start; around
          the pentagon every orbit stays bounded and most come back, some only after a long time. The
          Penrose kite gets the last demo to itself.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
