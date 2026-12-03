'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

const TD_SIZE = 350;
const PP_SIZE = 350;
const RANGE = 3;

function classify(
  trace: number,
  det: number
): { type: string; color: string } {
  const disc = trace * trace - 4 * det;
  if (det < 0) return { type: 'Saddle Point', color: '#f59e0b' };
  if (Math.abs(det) < 0.01 && Math.abs(trace) < 0.01)
    return { type: 'Zero (degenerate)', color: '#64748b' };
  if (det < 0.01) return { type: 'Non-isolated (degenerate)', color: '#64748b' };
  if (Math.abs(disc) < 0.05) {
    if (trace < 0) return { type: 'Stable Star/Degenerate Node', color: '#22c55e' };
    if (trace > 0) return { type: 'Unstable Star/Degenerate Node', color: '#ef4444' };
    return { type: 'Center (degenerate)', color: '#8b5cf6' };
  }
  if (disc > 0) {
    if (trace < 0) return { type: 'Stable Node', color: '#22c55e' };
    return { type: 'Unstable Node', color: '#ef4444' };
  }
  // disc < 0 => complex eigenvalues
  if (Math.abs(trace) < 0.05) return { type: 'Center', color: '#8b5cf6' };
  if (trace < 0) return { type: 'Stable Spiral', color: '#06b6d4' };
  return { type: 'Unstable Spiral', color: '#f472b6' };
}

function rk4Step(
  x: number,
  y: number,
  dt: number,
  a: number,
  b: number,
  c: number,
  d: number
): [number, number] {
  const fx = (xx: number, yy: number) => a * xx + b * yy;
  const fy = (xx: number, yy: number) => c * xx + d * yy;
  const k1x = fx(x, y);
  const k1y = fy(x, y);
  const k2x = fx(x + 0.5 * dt * k1x, y + 0.5 * dt * k1y);
  const k2y = fy(x + 0.5 * dt * k1x, y + 0.5 * dt * k1y);
  const k3x = fx(x + 0.5 * dt * k2x, y + 0.5 * dt * k2y);
  const k3y = fy(x + 0.5 * dt * k2x, y + 0.5 * dt * k2y);
  const k4x = fx(x + dt * k3x, y + dt * k3y);
  const k4y = fy(x + dt * k3x, y + dt * k3y);
  return [
    x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x),
    y + (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y),
  ];
}

export function LinearSystemClassifier() {
  const tdCanvasRef = useRef<HTMLCanvasElement>(null);
  const ppCanvasRef = useRef<HTMLCanvasElement>(null);

  const [a, setA] = useState(-1);
  const [b, setB] = useState(2);
  const [c, setC] = useState(-2);
  const [d, setD] = useState(-1);

  const trace = a + d;
  const det = a * d - b * c;
  const disc = trace * trace - 4 * det;

  let eigReal1: number, eigReal2: number, eigImag: number;
  if (disc >= 0) {
    eigReal1 = (trace + Math.sqrt(disc)) / 2;
    eigReal2 = (trace - Math.sqrt(disc)) / 2;
    eigImag = 0;
  } else {
    eigReal1 = trace / 2;
    eigReal2 = trace / 2;
    eigImag = Math.sqrt(-disc) / 2;
  }

  const classification = classify(trace, det);

  const drawTD = useCallback(() => {
    const canvas = tdCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, TD_SIZE, TD_SIZE);

    const T_RANGE = 6;
    const D_RANGE = 10;

    const tToX = (t: number) => ((t + T_RANGE) / (2 * T_RANGE)) * TD_SIZE;
    const dToY = (dd: number) => ((D_RANGE - dd) / (2 * D_RANGE)) * TD_SIZE;

    // Grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 0.5;
    for (let t = -T_RANGE; t <= T_RANGE; t += 2) {
      const x = tToX(t);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, TD_SIZE);
      ctx.stroke();
    }
    for (let dd = -D_RANGE; dd <= D_RANGE; dd += 2) {
      const y = dToY(dd);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(TD_SIZE, y);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    const ox = tToX(0);
    const oy = dToY(0);
    ctx.beginPath();
    ctx.moveTo(ox, 0);
    ctx.lineTo(ox, TD_SIZE);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, oy);
    ctx.lineTo(TD_SIZE, oy);
    ctx.stroke();

    // Parabola: det = trace^2 / 4
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    for (let t = -T_RANGE; t <= T_RANGE; t += 0.05) {
      const dd = (t * t) / 4;
      const x = tToX(t);
      const y = dToY(dd);
      if (t === -T_RANGE) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Region labels
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';

    ctx.fillStyle = '#22c55e80';
    ctx.fillText('Stable Node', tToX(-4), dToY(6));
    ctx.fillStyle = '#ef444480';
    ctx.fillText('Unstable Node', tToX(4), dToY(6));
    ctx.fillStyle = '#06b6d480';
    ctx.fillText('Stable Spiral', tToX(-3), dToY(4));
    ctx.fillStyle = '#f472b680';
    ctx.fillText('Unstable Spiral', tToX(3), dToY(4));
    ctx.fillStyle = '#8b5cf680';
    ctx.fillText('Center', tToX(0), dToY(2.5));
    ctx.fillStyle = '#f59e0b80';
    ctx.fillText('Saddle', tToX(-3), dToY(-4));
    ctx.fillStyle = '#f59e0b80';
    ctx.fillText('Saddle', tToX(3), dToY(-4));

    // Axis labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('trace', TD_SIZE - 5, oy - 5);
    ctx.textAlign = 'left';
    ctx.fillText('det', ox + 5, 14);

    // Current point
    const px = tToX(trace);
    const py = dToY(det);
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fillStyle = classification.color;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [trace, det, classification.color]);

  const drawPP = useCallback(() => {
    const canvas = ppCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, PP_SIZE, PP_SIZE);

    const toX = (wx: number) => ((wx + RANGE) / (2 * RANGE)) * PP_SIZE;
    const toY = (wy: number) => ((-wy + RANGE) / (2 * RANGE)) * PP_SIZE;

    // Grid
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 0.5;
    for (let v = -RANGE; v <= RANGE; v++) {
      ctx.beginPath();
      ctx.moveTo(toX(v), 0);
      ctx.lineTo(toX(v), PP_SIZE);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, toY(v));
      ctx.lineTo(PP_SIZE, toY(v));
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(toX(0), 0);
    ctx.lineTo(toX(0), PP_SIZE);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, toY(0));
    ctx.lineTo(PP_SIZE, toY(0));
    ctx.stroke();

    // Vector field
    const step = 0.4;
    for (let wx = -RANGE + step / 2; wx <= RANGE; wx += step) {
      for (let wy = -RANGE + step / 2; wy <= RANGE; wy += step) {
        const dx = a * wx + b * wy;
        const dy = c * wx + d * wy;
        const mag = Math.sqrt(dx * dx + dy * dy);
        if (mag < 1e-8) continue;
        const scale = Math.min(0.14, 0.1 * Math.log(1 + mag));
        const nx = (dx / mag) * scale;
        const ny = (dy / mag) * scale;
        const [x1, y1] = [toX(wx), toY(wy)];
        const [x2, y2] = [toX(wx + nx), toY(wy + ny)];

        const alpha = Math.min(0.6, 0.15 + 0.2 * Math.log(1 + mag));
        ctx.strokeStyle = `rgba(56, 189, 248, ${alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        const angle = Math.atan2(y1 - y2, x1 - x2);
        const headLen = 3;
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(
          x2 + headLen * Math.cos(angle + 0.4),
          y2 + headLen * Math.sin(angle + 0.4)
        );
        ctx.moveTo(x2, y2);
        ctx.lineTo(
          x2 + headLen * Math.cos(angle - 0.4),
          y2 + headLen * Math.sin(angle - 0.4)
        );
        ctx.stroke();
      }
    }

    // Sample trajectories
    const startAngles = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5];
    const radius = 2.5;
    for (const angle of startAngles) {
      const x0 = radius * Math.cos(angle);
      const y0 = radius * Math.sin(angle);
      let x = x0;
      let y = y0;
      const dt = 0.015;

      ctx.strokeStyle = `${classification.color}99`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(toX(x), toY(y));
      for (let i = 0; i < 500; i++) {
        [x, y] = rk4Step(x, y, dt, a, b, c, d);
        if (Math.abs(x) > RANGE * 2 || Math.abs(y) > RANGE * 2) break;
        ctx.lineTo(toX(x), toY(y));
      }
      ctx.stroke();
    }

    // Also trace from small radius
    for (const angle of startAngles) {
      const x0 = 0.3 * Math.cos(angle);
      const y0 = 0.3 * Math.sin(angle);
      let x = x0;
      let y = y0;
      const dt = 0.015;

      ctx.strokeStyle = `${classification.color}77`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(toX(x), toY(y));
      for (let i = 0; i < 500; i++) {
        [x, y] = rk4Step(x, y, dt, a, b, c, d);
        if (Math.abs(x) > RANGE * 2 || Math.abs(y) > RANGE * 2) break;
        ctx.lineTo(toX(x), toY(y));
      }
      ctx.stroke();
    }

    // Equilibrium
    ctx.beginPath();
    ctx.arc(toX(0), toY(0), 4, 0, Math.PI * 2);
    ctx.fillStyle = classification.color;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }, [a, b, c, d, classification.color]);

  useEffect(() => {
    drawTD();
    drawPP();
  }, [drawTD, drawPP]);

  const fmt = (v: number) => v.toFixed(3);

  return (
    <div>
      <div className="flex flex-col lg:flex-row gap-4 justify-center mb-4">
        <div className="flex justify-center">
          <canvas
            ref={tdCanvasRef}
            width={TD_SIZE}
            height={TD_SIZE}
            className="rounded-lg border border-gray-700 w-full max-w-[350px]"
            style={{ aspectRatio: '1/1' }}
          />
        </div>
        <div className="flex justify-center">
          <canvas
            ref={ppCanvasRef}
            width={PP_SIZE}
            height={PP_SIZE}
            className="rounded-lg border border-gray-700 w-full max-w-[350px]"
            style={{ aspectRatio: '1/1' }}
          />
        </div>
      </div>
      <div className="border border-gray-700 rounded-lg p-4 bg-gray-900/50 space-y-4">
        <div className="text-center">
          <span
            className="inline-block px-3 py-1 rounded-full text-sm font-semibold"
            style={{
              backgroundColor: classification.color + '22',
              color: classification.color,
              border: `1px solid ${classification.color}66`,
            }}
          >
            {classification.type}
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs text-gray-400 mb-1">
              a = {a.toFixed(1)}
            </label>
            <RangeInput
              min={-3}
              max={3}
              step={0.1}
              value={a}
              onChange={(e) => setA(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">
              b = {b.toFixed(1)}
            </label>
            <RangeInput
              min={-3}
              max={3}
              step={0.1}
              value={b}
              onChange={(e) => setB(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">
              c = {c.toFixed(1)}
            </label>
            <RangeInput
              min={-3}
              max={3}
              step={0.1}
              value={c}
              onChange={(e) => setC(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">
              d = {d.toFixed(1)}
            </label>
            <RangeInput
              min={-3}
              max={3}
              step={0.1}
              value={d}
              onChange={(e) => setD(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs font-mono text-gray-300">
          <div>
            <span className="text-gray-500">trace: </span>
            {fmt(trace)}
          </div>
          <div>
            <span className="text-gray-500">det: </span>
            {fmt(det)}
          </div>
          <div>
            <span className="text-gray-500">eig: </span>
            {eigImag === 0
              ? `${fmt(eigReal1)}, ${fmt(eigReal2)}`
              : `${fmt(eigReal1)} ± ${fmt(eigImag)}i`}
          </div>
          <div>
            <span className="text-gray-500">disc: </span>
            {fmt(disc)}
          </div>
        </div>

        <p className="text-xs text-gray-500">
          Adjust the matrix entries [a b; c d] to explore different linear system
          classifications. The left panel shows the trace-determinant diagram; the
          right panel shows the corresponding phase portrait.
        </p>
      </div>
    </div>
  );
}
