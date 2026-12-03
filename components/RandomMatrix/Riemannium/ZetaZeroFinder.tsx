'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  hardyZ,
  findZetaZeros,
  meanZeroSpacing,
  expectedZeroCount,
  PUBLISHED_FIRST_ZEROS,
} from '@/lib/random-matrix/zeta-zeros';
import { DemoControls, DemoFrame, RangeInput } from '@/components/shared/DemoControls';

/**
 * Where the zeros come from.
 *
 * Zeta is a complex function, so its zeros are not something you can watch a
 * curve cross. The Hardy Z function fixes that: it is real for real t and
 * vanishes exactly where zeta does on the critical line, so the zeros become
 * sign changes of an ordinary wiggly graph.
 */

export function ZetaZeroFinder() {
  const [centre, setCentre] = useState(30);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const span = 40;
  const from = Math.max(13, centre - span / 2);
  const to = from + span;

  const zeros = useMemo(() => findZetaZeros(from, to, 0.01), [from, to]);

  // Accuracy check against published values, shown only when the window
  // contains them — the demo should be able to prove it is right.
  const accuracy = useMemo(() => {
    const overlapping = PUBLISHED_FIRST_ZEROS.filter((z) => z >= from && z <= to);
    if (overlapping.length === 0) return null;
    let worst = 0;
    for (const published of overlapping) {
      const nearest = zeros.reduce(
        (best, z) => (Math.abs(z - published) < Math.abs(best - published) ? z : best),
        Infinity,
      );
      worst = Math.max(worst, Math.abs(nearest - published));
    }
    return { count: overlapping.length, worst };
  }, [zeros, from, to]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#061016';
      ctx.fillRect(0, 0, width, height);

      const samples = 1400;
      const values: number[] = [];
      for (let i = 0; i <= samples; i++) {
        values.push(hardyZ(from + (span * i) / samples));
      }
      const maxAbs = Math.max(...values.map(Math.abs), 1);

      const padding = 26;
      const toX = (t: number) => padding + ((t - from) / span) * (width - 2 * padding);
      const toY = (z: number) =>
        height / 2 - (z / maxAbs) * (height / 2 - padding);

      // Zero line
      ctx.strokeStyle = 'rgba(148,163,184,0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padding, height / 2);
      ctx.lineTo(width - padding, height / 2);
      ctx.stroke();

      // Z(t)
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      values.forEach((z, i) => {
        const x = toX(from + (span * i) / samples);
        const y = toY(z);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      // Zeros
      for (const t of zeros) {
        const x = toX(t);
        ctx.beginPath();
        ctx.arc(x, height / 2, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#fbbf24';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x, height / 2 - 10);
        ctx.lineTo(x, height / 2 + 10);
        ctx.strokeStyle = 'rgba(251,191,36,0.5)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(148,163,184,0.85)';
      ctx.font = '10px ui-sans-serif, system-ui';
      ctx.textAlign = 'left';
      ctx.fillText(`t = ${from.toFixed(0)}`, padding, height - 8);
      ctx.textAlign = 'right';
      ctx.fillText(`t = ${to.toFixed(0)}`, width - padding, height - 8);
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [from, to, zeros]);

  return (
    <DemoFrame>
      <canvas ref={canvasRef} className="w-full block" style={{ height: 260 }} />

      <DemoControls>
        <div className="flex items-center gap-3">
          <label className="text-xs text-muted-foreground shrink-0">Height</label>
          <RangeInput
            min={33}
            max={4000}
            step={1}
            value={centre}
            onChange={(e) => setCentre(parseInt(e.target.value, 10))}
            className="flex-1"
            aria-label="Height"
          />
          <span className="text-xs font-mono text-muted-foreground w-14 text-right">
            t ≈ {centre}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <div className="text-lg font-bold font-mono text-amber-500">{zeros.length}</div>
            <div className="text-[10px] text-muted-foreground">
              zeros in this window
            </div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-cyan-500">
              {meanZeroSpacing(centre).toFixed(2)}
            </div>
            <div className="text-[10px] text-muted-foreground">
              mean gap here
            </div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-foreground/80">
              {Math.round(expectedZeroCount(to)).toLocaleString()}
            </div>
            <div className="text-[10px] text-muted-foreground">
              zeros below this height
            </div>
          </div>
          <div>
            <div className="text-lg font-bold font-mono text-foreground/80">
              {accuracy ? accuracy.worst.toExponential(1) : '—'}
            </div>
            <div className="text-[10px] text-muted-foreground">
              {accuracy ? 'error vs published' : 'past published list'}
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          The curve is the Hardy Z function, which is real wherever zeta is
          evaluated on the critical line and crosses zero exactly where zeta
          does. Finding a zero is therefore nothing more exotic than spotting a
          sign change and bisecting. Slide upward and two things happen: the
          oscillation grows more violent, and the zeros crowd together — the gap
          shrinks like one over the logarithm of the height, which is the number
          the next demo divides out.
        </p>
      </DemoControls>
    </DemoFrame>
  );
}
