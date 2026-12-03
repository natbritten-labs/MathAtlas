'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { type Ball, type Vec, advance, ellipseTable } from '@/lib/billiards/table';
import { causticAxes, causticKind, causticParameter, foci } from '@/lib/billiards/ellipse';
import { INK, View, dot, drawTable, fitView, pointerPos, polyline, prepareCanvas, useAnimationLoop } from '../shared/canvas';

/**
 * Launch a ball in an elliptical table by dragging: press to place it, pull
 * to aim. Its path never wanders: every chord touches one hidden curve, a
 * smaller ellipse or a hyperbola sharing the table's foci.
 */

const HEIGHT = 420;
const A = 2;
const TRAIL = 900;

type Preset = 'circling' | 'crossing' | 'focus';

function presetBall(preset: Preset, b: number): Ball {
  const c = Math.sqrt(Math.max(0, A * A - b * b));
  if (preset === 'focus') {
    // through the left focus
    const pos = { x: -c, y: 0 };
    const th = 1.1;
    return { pos, dir: { x: Math.cos(th), y: Math.sin(th) } };
  }
  if (preset === 'crossing') return { pos: { x: 0.2, y: -0.3 * b }, dir: { x: Math.cos(1.35), y: Math.sin(1.35) } };
  return { pos: { x: 0.2, y: -0.75 * b }, dir: { x: Math.cos(0.32), y: Math.sin(0.32) } };
}

export function EllipseCaustics() {
  const [b, setB] = useState(1.25);
  const [speed, setSpeed] = useState(3);
  const [running, setRunning] = useState(true);
  const [showCaustic, setShowCaustic] = useState(true);
  const [preset, setPreset] = useState<Preset>('circling');
  const [launch, setLaunch] = useState<Ball>(() => presetBall('circling', 1.25));
  const [bounces, setBounces] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ballRef = useRef<Ball>(launch);
  const trailRef = useRef<Vec[]>([launch.pos]);
  const viewRef = useRef<View | null>(null);
  const dragRef = useRef<{ start: Vec; now: Vec } | null>(null);

  const table = useMemo(() => ellipseTable(A, b), [b]);
  const lambda = causticParameter(A, b, launch.pos, launch.dir);
  const kind = causticKind(A, b, lambda);

  const restart = useCallback((ball: Ball) => {
    ballRef.current = ball;
    trailRef.current = [ball.pos];
    setLaunch(ball);
    setBounces(0);
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prepared = prepareCanvas(canvas);
    if (!prepared) return;
    const { ctx, width, height } = prepared;
    const view = fitView({ xMin: -A, xMax: A, yMin: -b, yMax: b }, width, height, 24);
    viewRef.current = view;
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, width, height);
    drawTable(ctx, view, table.walls);

    // the caustic
    if (showCaustic && kind !== 'focal') {
      const { ax, ay } = causticAxes(A, b, lambda);
      ctx.strokeStyle = INK.warm;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      if (kind === 'ellipse') {
        const pts: Vec[] = [];
        for (let i = 0; i <= 160; i++) {
          const t = (i / 160) * 2 * Math.PI;
          pts.push({ x: ax * Math.cos(t), y: ay * Math.sin(t) });
        }
        polyline(ctx, view, pts);
        ctx.stroke();
      } else {
        for (const sx of [-1, 1]) {
          const pts: Vec[] = [];
          for (let i = -80; i <= 80; i++) {
            const t = (i / 80) * 3;
            const p = { x: sx * ax * Math.cosh(t), y: ay * Math.sinh(t) };
            if ((p.x * p.x) / (A * A) + (p.y * p.y) / (b * b) <= 1) pts.push(p);
          }
          polyline(ctx, view, pts);
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);
    }

    // the trail
    const trail = trailRef.current;
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
    ctx.lineWidth = 1;
    polyline(ctx, view, [...trail, ballRef.current.pos]);
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';

    for (const f of foci(A, b)) dot(ctx, view, f, 3.5, INK.cool);
    dot(ctx, view, ballRef.current.pos, 6, '#ecfdf5');

    const drag = dragRef.current;
    if (drag) {
      const [x0, y0] = view.toScreen(drag.start);
      const [x1, y1] = view.toScreen(drag.now);
      ctx.strokeStyle = INK.warm;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    ctx.fillStyle = INK.muted;
    ctx.font = '11px ui-sans-serif, system-ui';
    ctx.fillText('foci', 8, height - 10);
  }, [b, kind, lambda, showCaustic, table]);

  useAnimationLoop((dt) => {
    if (!dragRef.current) {
      const { ball, bounces: hits } = advance(table, ballRef.current, dt * speed);
      ballRef.current = ball;
      if (hits.length) {
        trailRef.current.push(...hits);
        if (trailRef.current.length > TRAIL) trailRef.current.splice(0, trailRef.current.length - TRAIL);
        setBounces((n) => n + hits.length);
      }
    }
    draw();
  }, running);

  // Redraw on changes while paused.
  React.useEffect(() => {
    if (!running) draw();
  }, [running, draw]);

  const inside = (p: Vec) => (p.x * p.x) / (A * A) + (p.y * p.y) / (b * b) < 0.995;

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full touch-none cursor-crosshair"
        style={{ height: HEIGHT }}
        aria-label="A ball bouncing in an elliptical table; drag to launch it"
        onPointerDown={(e) => {
          const view = viewRef.current;
          if (!view) return;
          const p = view.toWorld(...pointerPos(e));
          if (!inside(p)) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          dragRef.current = { start: p, now: p };
          draw();
        }}
        onPointerMove={(e) => {
          const view = viewRef.current;
          if (!view || !dragRef.current) return;
          dragRef.current.now = view.toWorld(...pointerPos(e));
          if (!running) draw();
        }}
        onPointerUp={() => {
          const drag = dragRef.current;
          dragRef.current = null;
          if (!drag) return;
          const d = { x: drag.now.x - drag.start.x, y: drag.now.y - drag.start.y };
          const l = Math.hypot(d.x, d.y);
          if (l < 0.03) return draw();
          restart({ pos: drag.start, dir: { x: d.x / l, y: d.y / l } });
        }}
      />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={bounces} label="bounces" />
          <DemoStat
            value={kind === 'ellipse' ? 'ellipse' : kind === 'hyperbola' ? 'hyperbola' : 'foci'}
            label="the hidden curve every chord touches"
          />
          <DemoStat value={lambda.toFixed(4)} label="λ, conserved at every bounce" />
        </div>
        <DemoCallout>
          {kind === 'ellipse' &&
            'The path never crosses the segment between the foci. It circles round, every chord tangent to a smaller ellipse with the same foci.'}
          {kind === 'hyperbola' &&
            'Every chord crosses between the foci, and every chord is tangent to the same hyperbola with the same foci. The ball is confined to the region between its branches.'}
          {kind === 'focal' &&
            'A path through one focus reflects through the other, again and again, and closes in on the long axis.'}
        </DemoCallout>
        <OptionGroup<Preset>
          aria-label="Launch presets"
          value={preset}
          onValueChange={(p) => {
            setPreset(p);
            restart(presetBall(p, b));
          }}
          options={[
            { value: 'circling', label: 'Circling' },
            { value: 'crossing', label: 'Crossing the foci' },
            { value: 'focus', label: 'Through a focus' },
          ]}
        />
        <LabeledSlider
          label="Shape (b/a)"
          value={b}
          min={0.6}
          max={2}
          step={0.01}
          onValueChange={(v) => {
            setB(v);
            const ball = presetBall(preset, v);
            ballRef.current = ball;
            trailRef.current = [ball.pos];
            setLaunch(ball);
            setBounces(0);
          }}
          displayValue={b >= 1.995 ? 'circle' : (b / A).toFixed(2)}
        />
        <LabeledSlider label="Speed" value={speed} min={0.5} max={12} step={0.5} onValueChange={setSpeed} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => restart(launch)}>Clear trail</ActionButton>
          <ToggleButton pressed={showCaustic} onPressedChange={setShowCaustic}>
            Show the caustic
          </ToggleButton>
        </div>
        <DemoNote>
          Press inside the table to place the ball and drag to aim it. λ is the confocal parameter of
          the caustic x²/(a²−λ) + y²/(b²−λ) = 1, computed from the current chord; it never changes.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
