'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { lorentzBoost } from '@/lib/relativity/lorentz';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

interface PlacedEvent {
  t: number;
  x: number;
  color: string;
}

const EVENT_COLORS = [
  '#f87171', '#34d399', '#60a5fa', '#fbbf24',
  '#a78bfa', '#f472b6', '#2dd4bf', '#fb923c',
];

const WIDTH = 700;
const HEIGHT = 450;
const CX = WIDTH / 2;
const CY = HEIGHT / 2;
const SCALE = 40; // pixels per unit

export function MinkowskiDiagramBuilder() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [beta, setBeta] = useState(0);
  const [events, setEvents] = useState<PlacedEvent[]>([]);
  const [hoveredEvent, setHoveredEvent] = useState<number | null>(null);

  /** Convert diagram coordinates (t,x) to canvas pixels */
  const toCanvas = useCallback((t: number, x: number): [number, number] => {
    return [CX + x * SCALE, CY - t * SCALE];
  }, []);

  /** Convert canvas pixels to diagram coordinates */
  const fromCanvas = useCallback((px: number, py: number): [number, number] => {
    const x = (px - CX) / SCALE;
    const t = (CY - py) / SCALE;
    return [t, x];
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const tiltAngle = Math.atan(beta);

    // ---- S frame grid (faint) ----
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.lineWidth = 0.5;
    for (let i = -8; i <= 8; i++) {
      if (i === 0) continue;
      // vertical grid (constant x)
      const [x1, y1] = toCanvas(-8, i);
      const [x2, y2] = toCanvas(8, i);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      // horizontal grid (constant t)
      const [x3, y3] = toCanvas(i, -8);
      const [x4, y4] = toCanvas(i, 8);
      ctx.beginPath();
      ctx.moveTo(x3, y3);
      ctx.lineTo(x4, y4);
      ctx.stroke();
    }

    // ---- S' frame grid (faint cyan) ----
    if (beta > 0.01) {
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.08)';
      ctx.lineWidth = 0.5;
      const cosA = Math.cos(tiltAngle);
      const sinA = Math.sin(tiltAngle);
      for (let i = -8; i <= 8; i++) {
        if (i === 0) continue;
        // lines of constant x' (parallel to ct' axis)
        // ct' axis direction in S coords: (cos(tilt), sin(tilt)) in (ct, x) i.e. dt=cos, dx=sin
        // constant x' lines are offset along x' direction: (sin(tilt), cos(tilt))
        const baseX = i * cosA;
        const baseT = i * sinA;
        ctx.beginPath();
        ctx.moveTo(...toCanvas(baseT - 8 * cosA, baseX - 8 * sinA));
        ctx.lineTo(...toCanvas(baseT + 8 * cosA, baseX + 8 * sinA));
        ctx.stroke();

        // lines of constant t' (parallel to x' axis)
        const baseT2 = i * cosA;
        const baseX2 = i * sinA;
        ctx.beginPath();
        ctx.moveTo(...toCanvas(baseT2 - 8 * sinA, baseX2 - 8 * cosA));
        ctx.lineTo(...toCanvas(baseT2 + 8 * sinA, baseX2 + 8 * cosA));
        ctx.stroke();
      }
    }

    // ---- Light cones (dashed amber at ±45°) ----
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.6)';
    ctx.lineWidth = 1.5;
    // future light cone
    ctx.beginPath();
    ctx.moveTo(...toCanvas(0, 0));
    ctx.lineTo(...toCanvas(8, 8));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(...toCanvas(0, 0));
    ctx.lineTo(...toCanvas(8, -8));
    ctx.stroke();
    // past light cone
    ctx.beginPath();
    ctx.moveTo(...toCanvas(0, 0));
    ctx.lineTo(...toCanvas(-8, 8));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(...toCanvas(0, 0));
    ctx.lineTo(...toCanvas(-8, -8));
    ctx.stroke();
    ctx.setLineDash([]);

    // ---- S frame axes (white/gray) ----
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    // ct axis (vertical)
    ctx.beginPath();
    ctx.moveTo(...toCanvas(-8, 0));
    ctx.lineTo(...toCanvas(8, 0));
    ctx.stroke();
    // x axis (horizontal)
    ctx.beginPath();
    ctx.moveTo(...toCanvas(0, -8));
    ctx.lineTo(...toCanvas(0, 8));
    ctx.stroke();

    // Axis labels S
    ctx.fillStyle = '#94a3b8';
    ctx.font = '13px monospace';
    ctx.fillText('ct', CX + 5, 18);
    ctx.fillText('x', WIDTH - 18, CY - 8);

    // ---- S' axes (cyan, tilted) ----
    if (beta > 0.01) {
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 1.5;
      const len = 8;
      // ct' axis: tilts right from vertical by tiltAngle
      const ctDx = Math.sin(tiltAngle) * len * SCALE;
      const ctDy = Math.cos(tiltAngle) * len * SCALE;
      ctx.beginPath();
      ctx.moveTo(CX - ctDx, CY + ctDy);
      ctx.lineTo(CX + ctDx, CY - ctDy);
      ctx.stroke();
      // x' axis: tilts up from horizontal by tiltAngle
      const xDx = Math.cos(tiltAngle) * len * SCALE;
      const xDy = Math.sin(tiltAngle) * len * SCALE;
      ctx.beginPath();
      ctx.moveTo(CX - xDx, CY + xDy);
      ctx.lineTo(CX + xDx, CY - xDy);
      ctx.stroke();

      // Labels S'
      ctx.fillStyle = '#22d3ee';
      ctx.font = '13px monospace';
      const labelDist = 7.5;
      ctx.fillText("ct'", CX + Math.sin(tiltAngle) * labelDist * SCALE + 5, CY - Math.cos(tiltAngle) * labelDist * SCALE - 2);
      ctx.fillText("x'", CX + Math.cos(tiltAngle) * labelDist * SCALE + 5, CY - Math.sin(tiltAngle) * labelDist * SCALE - 5);
    }

    // ---- Lines of simultaneity in S' through events ----
    if (beta > 0.01) {
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
      ctx.lineWidth = 1;
      events.forEach((ev) => {
        // line of simultaneity in S' through event (t,x): slope = beta (in t vs x)
        // t - ev.t = beta * (x - ev.x)
        const xLeft = -8;
        const xRight = 8;
        const tLeft = ev.t + beta * (xLeft - ev.x);
        const tRight = ev.t + beta * (xRight - ev.x);
        ctx.beginPath();
        ctx.moveTo(...toCanvas(tLeft, xLeft));
        ctx.lineTo(...toCanvas(tRight, xRight));
        ctx.stroke();
      });
      ctx.setLineDash([]);
    }

    // ---- Events ----
    events.forEach((ev, i) => {
      const [px, py] = toCanvas(ev.t, ev.x);

      // Thin line from origin to event
      ctx.strokeStyle = `${ev.color}66`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(CX, CY);
      ctx.lineTo(px, py);
      ctx.stroke();

      // Event dot
      ctx.fillStyle = ev.color;
      ctx.beginPath();
      ctx.arc(px, py, hoveredEvent === i ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();

      // Label
      ctx.fillStyle = ev.color;
      ctx.font = '11px monospace';
      ctx.fillText(`E${i + 1}`, px + 8, py - 8);

      // Coordinates tooltip for hovered event
      if (hoveredEvent === i) {
        const boosted = lorentzBoost(ev.t, ev.x, beta);
        const tooltipLines = [
          `S:  (ct=${ev.t.toFixed(2)}, x=${ev.x.toFixed(2)})`,
          `S': (ct'=${boosted.tPrime.toFixed(2)}, x'=${boosted.xPrime.toFixed(2)})`,
        ];
        const tw = 240;
        const th = 38;
        let tx = px + 12;
        let ty = py - 45;
        if (tx + tw > WIDTH) tx = px - tw - 12;
        if (ty < 5) ty = py + 12;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.strokeStyle = ev.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(tx, ty, tw, th, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '11px monospace';
        tooltipLines.forEach((line, li) => {
          ctx.fillText(line, tx + 6, ty + 14 + li * 16);
        });
      }
    });

    // Origin dot
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(CX, CY, 3, 0, Math.PI * 2);
    ctx.fill();
  }, [beta, events, hoveredEvent, toCanvas]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (events.length >= 8) return;
      const rect = canvasRef.current!.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const px = (e.clientX - rect.left) * scaleX;
      const py = (e.clientY - rect.top) * scaleY;
      const [t, x] = fromCanvas(px, py);
      setEvents((prev) => [
        ...prev,
        { t: Math.round(t * 4) / 4, x: Math.round(x * 4) / 4, color: EVENT_COLORS[prev.length % EVENT_COLORS.length] },
      ]);
    },
    [events.length, fromCanvas],
  );

  const handleCanvasMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const rect = canvasRef.current!.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const px = (e.clientX - rect.left) * scaleX;
      const py = (e.clientY - rect.top) * scaleY;
      let found: number | null = null;
      events.forEach((ev, i) => {
        const [ex, ey] = toCanvas(ev.t, ev.x);
        const dist = Math.hypot(px - ex, py - ey);
        if (dist < 12) found = i;
      });
      setHoveredEvent(found);
    },
    [events, toCanvas],
  );

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-gray-800">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full cursor-crosshair"
          style={{ imageRendering: 'auto' }}
          onClick={handleCanvasClick}
          onMouseMove={handleCanvasMove}
          onMouseLeave={() => setHoveredEvent(null)}
        />
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm text-gray-300">
          <span className="font-mono text-amber-400">β = {beta.toFixed(2)}c</span>
          <RangeInput
            min={0}
            max={0.9}
            step={0.01}
            value={beta}
            onChange={(e) => setBeta(parseFloat(e.target.value))}
            className="w-40"
          />
        </label>
        <ActionButton onClick={() => setEvents([])}>
          Clear Events
        </ActionButton>
        <ActionButton onClick={() => setBeta(0)}>
          Reset Boost
        </ActionButton>
        <span className="text-xs text-gray-500">
          Click diagram to place events ({events.length}/8)
        </span>
      </div>

      {/* Event list */}
      {events.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {events.map((ev, i) => {
            const boosted = lorentzBoost(ev.t, ev.x, beta);
            return (
              <div
                key={i}
                className="rounded bg-gray-800/60 px-2 py-1 text-xs font-mono border border-gray-700/50"
              >
                <span style={{ color: ev.color }} className="font-bold">E{i + 1}</span>
                <br />
                <span className="text-gray-400">S </span>
                <span className="text-gray-200">({ev.t.toFixed(1)}, {ev.x.toFixed(1)})</span>
                <br />
                <span className="text-cyan-500">S&apos;</span>{' '}
                <span className="text-gray-200">({boosted.tPrime.toFixed(2)}, {boosted.xPrime.toFixed(2)})</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
