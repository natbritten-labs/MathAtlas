'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { causticAxes, causticOrbit, periodicCaustic } from '@/lib/billiards/ellipse';
import { type Vec, ellipseTable } from '@/lib/billiards/table';
import { INK, dot, drawTable, fitView, polyline, prepareCanvas, useAnimationLoop } from '../shared/canvas';

/**
 * Poncelet's porism as a billiard: tune the caustic so one path closes after
 * q bounces, then slide the starting point all the way round the table. Every
 * path tangent to that caustic closes too.
 */

const HEIGHT = 400;
const A = 2;
const ROTATIONS: { value: string; p: number; q: number }[] = [
  { value: '1/3', p: 1, q: 3 },
  { value: '1/4', p: 1, q: 4 },
  { value: '1/5', p: 1, q: 5 },
  { value: '2/5', p: 2, q: 5 },
  { value: '3/7', p: 3, q: 7 },
  { value: '3/8', p: 3, q: 8 },
  { value: '4/9', p: 4, q: 9 },
];

export function PonceletPorism() {
  const [b, setB] = useState(1.3);
  const [rot, setRot] = useState('2/5');
  const [phi, setPhi] = useState(0.4);
  const [spinning, setSpinning] = useState(true);
  const ghostsRef = useRef<Vec[][]>([]);
  const phiRef = useRef(phi);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const { p, q } = ROTATIONS.find((r) => r.value === rot)!;
  const lambda = useMemo(() => periodicCaustic(A, b, p, q), [b, p, q]);
  const table = useMemo(() => ellipseTable(A, b), [b]);
  const orbit = useMemo(() => causticOrbit(A, b, lambda, phi, q), [b, lambda, phi, q]);
  const gap = Math.hypot(orbit[q].x - orbit[0].x, orbit[q].y - orbit[0].y);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prepared = prepareCanvas(canvas);
    if (!prepared) return;
    const { ctx, width, height } = prepared;
    const view = fitView({ xMin: -A, xMax: A, yMin: -b, yMax: b }, width, height, 20);
    ctx.fillStyle = INK.background;
    ctx.fillRect(0, 0, width, height);
    drawTable(ctx, view, table.walls);

    ctx.lineWidth = 1;
    ghostsRef.current.forEach((g, i) => {
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.04 + (0.16 * i) / ghostsRef.current.length})`;
      polyline(ctx, view, g, true);
      ctx.stroke();
    });

    const { ax, ay } = causticAxes(A, b, lambda);
    const pts: Vec[] = [];
    for (let i = 0; i <= 160; i++) {
      const t = (i / 160) * 2 * Math.PI;
      pts.push({ x: ax * Math.cos(t), y: ay * Math.sin(t) });
    }
    ctx.strokeStyle = INK.warm;
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.5;
    polyline(ctx, view, pts);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = INK.accent;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    polyline(ctx, view, orbit);
    ctx.stroke();
    orbit.slice(1, q).forEach((pt) => dot(ctx, view, pt, 3.5, INK.accent));
    dot(ctx, view, orbit[0], 6, '#ecfdf5');
  }, [b, lambda, orbit, q, table]);

  useAnimationLoop((dt) => {
    const next = (phiRef.current + dt * 0.35) % (2 * Math.PI);
    phiRef.current = next;
    ghostsRef.current.push(causticOrbit(A, b, lambda, next, q));
    if (ghostsRef.current.length > 70) ghostsRef.current.shift();
    setPhi(next);
  }, spinning);

  React.useEffect(() => {
    draw();
  }, [draw]);

  const clearGhosts = () => {
    ghostsRef.current = [];
  };

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="block w-full" style={{ height: HEIGHT }} aria-label="A closed billiard path tangent to a caustic, sliding round the table" />
      <DemoControls>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${q} bounces`} label={`winding ${p} time${p > 1 ? 's' : ''} round`} />
          <DemoStat value={gap < 1e-9 ? '< 10⁻⁹' : gap.toExponential(1)} label="gap between start and finish" />
          <DemoStat value={lambda.toFixed(5)} label="caustic parameter λ" />
        </div>
        <OptionGroup
          aria-label="Rotation number"
          value={rot}
          onValueChange={(v) => {
            setRot(v);
            clearGhosts();
          }}
          options={ROTATIONS.map((r) => ({ value: r.value, label: `${r.p}/${r.q}` }))}
        />
        <LabeledSlider
          label="Starting point on the table"
          value={phi}
          min={0}
          max={2 * Math.PI}
          step={0.005}
          onValueChange={(v) => {
            setSpinning(false);
            phiRef.current = v;
            setPhi(v);
          }}
          displayValue={`${((phi * 180) / Math.PI).toFixed(0)}°`}
        />
        <LabeledSlider
          label="Shape (b/a)"
          value={b}
          min={0.5}
          max={1.95}
          step={0.01}
          onValueChange={(v) => {
            setB(v);
            clearGhosts();
          }}
          displayValue={(b / A).toFixed(2)}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setSpinning((s) => !s)}>
            {spinning ? 'Stop sliding' : 'Slide round the table'}
          </ActionButton>
          <ActionButton onClick={clearGhosts}>Clear ghosts</ActionButton>
        </div>
        <DemoNote>
          The caustic is found once, by bisection, so that the path from the end of the long axis closes
          after {q} bounces. Every other starting point is then just launched along a tangent to the
          same caustic and followed honestly; it closes on its own.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
