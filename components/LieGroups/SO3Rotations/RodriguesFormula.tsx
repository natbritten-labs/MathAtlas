'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * Rodrigues' Formula Visualizer -- shows vector v, axis k, and the three
 * components: v*cos(theta), (k x v)*sin(theta), k*(k.v)*(1-cos(theta)).
 * Fan animation as theta sweeps. Result vector v' shown as sum.
 */
export function RodriguesFormula() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [theta, setTheta] = useState(Math.PI / 3);
  const [autoAnimate, setAutoAnimate] = useState(false);

  const WIDTH = 550;
  const HEIGHT = 380;
  const CX = 260;
  const CY = 200;
  const SCALE = 100;

  // Fixed vector v and axis k for clarity
  const v = [0.8, 0.4, 0.3];
  const k = [0, 0.2, 0.95]; // nearly vertical axis
  const kLen = Math.sqrt(k[0] ** 2 + k[1] ** 2 + k[2] ** 2);
  const kn = k.map(c => c / kLen);

  // Cross product
  const cross = (a: number[], b: number[]): number[] => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];

  const dot = (a: number[], b: number[]): number =>
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

  // Simple oblique projection
  const project = (x: number, y: number, z: number): [number, number] => {
    const px = x + 0.4 * z;
    const py = -y - 0.35 * z;
    return [CX + px * SCALE, CY + py * SCALE];
  };

  const drawVector = (
    ctx: CanvasRenderingContext2D,
    origin: number[],
    vec: number[],
    color: string,
    label: string,
    lineWidth: number = 2,
    dashed: boolean = false
  ) => {
    const [ox, oy] = project(origin[0], origin[1], origin[2]);
    const [ex, ey] = project(origin[0] + vec[0], origin[1] + vec[1], origin[2] + vec[2]);

    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    if (dashed) ctx.setLineDash([5, 5]);
    else ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(ox, oy);
    ctx.lineTo(ex, ey);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arrowhead
    const dx = ex - ox;
    const dy = ey - oy;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len > 5) {
      const ux = dx / len;
      const uy = dy / len;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - ux * 10 - uy * 4, ey - uy * 10 + ux * 4);
      ctx.lineTo(ex - ux * 10 + uy * 4, ey - uy * 10 - ux * 4);
      ctx.closePath();
      ctx.fill();
    }

    // Label
    if (label) {
      ctx.fillStyle = color;
      ctx.font = '12px monospace';
      ctx.fillText(label, ex + 6, ey - 6);
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let localTheta = theta;
    let time = 0;

    const draw = () => {
      time += 0.016;

      if (autoAnimate) {
        localTheta = (time * 0.5) % (2 * Math.PI);
      } else {
        localTheta = theta;
      }

      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Compute Rodrigues components
      const cosT = Math.cos(localTheta);
      const sinT = Math.sin(localTheta);
      const kDotV = dot(kn, v);
      const kCrossV = cross(kn, v);

      // Component 1: v * cos(theta)
      const comp1 = v.map(c => c * cosT);
      // Component 2: (k x v) * sin(theta)
      const comp2 = kCrossV.map(c => c * sinT);
      // Component 3: k * (k . v) * (1 - cos(theta))
      const comp3 = kn.map(c => c * kDotV * (1 - cosT));

      // Result: v' = comp1 + comp2 + comp3
      const vPrime = [
        comp1[0] + comp2[0] + comp3[0],
        comp1[1] + comp2[1] + comp3[1],
        comp1[2] + comp2[2] + comp3[2],
      ];

      // Draw faint coordinate axes
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      for (const axis of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) {
        const [ox, oy] = project(-axis[0], -axis[1], -axis[2]);
        const [ex, ey] = project(axis[0], axis[1], axis[2]);
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }

      // Draw fan: trace of v' as theta sweeps from 0 to current theta
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      const fanSteps = 40;
      for (let i = 0; i <= fanSteps; i++) {
        const t = (i / fanSteps) * localTheta;
        const c = Math.cos(t);
        const s = Math.sin(t);
        const kd = dot(kn, v);
        const kc = cross(kn, v);
        const fp = [
          v[0] * c + kc[0] * s + kn[0] * kd * (1 - c),
          v[1] * c + kc[1] * s + kn[1] * kd * (1 - c),
          v[2] * c + kc[2] * s + kn[2] * kd * (1 - c),
        ];
        const [px, py] = project(fp[0], fp[1], fp[2]);
        if (i === 0) {
          ctx.beginPath();
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();

      // Draw axis k (white, prominent)
      drawVector(ctx, [0, 0, 0], kn.map(c => c * 1.2), 'rgba(255, 255, 255, 0.7)', 'k (axis)', 2.5);

      // Draw original vector v (white dashed)
      drawVector(ctx, [0, 0, 0], v, 'rgba(255, 255, 255, 0.5)', 'v', 2, true);

      // Draw component 1: v*cos(theta) -- red
      drawVector(ctx, [0, 0, 0], comp1, '#ef4444', 'v cos\u03B8', 2);

      // Draw component 2: (k x v)*sin(theta) -- green
      drawVector(ctx, comp1, comp2, '#22c55e', '(k\u00D7v) sin\u03B8', 2);

      // Draw component 3: k(k.v)(1-cos(theta)) -- blue
      drawVector(ctx, [comp1[0] + comp2[0], comp1[1] + comp2[1], comp1[2] + comp2[2]], comp3, '#3b82f6', 'k(k\u00B7v)(1-cos\u03B8)', 2);

      // Draw result vector v' (bright rose, with glow)
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 12;
      drawVector(ctx, [0, 0, 0], vPrime, '#f43f5e', "v'", 3);
      ctx.shadowBlur = 0;

      // Formula text
      ctx.fillStyle = '#fff';
      ctx.font = '13px monospace';
      ctx.fillText("Rodrigues' Rotation Formula", 12, 24);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '11px monospace';
      ctx.fillText("v' = v cos\u03B8 + (k\u00D7v) sin\u03B8 + k(k\u00B7v)(1 - cos\u03B8)", 12, 44);

      // Component magnitudes
      const comp1Mag = Math.sqrt(comp1.reduce((s, c) => s + c * c, 0));
      const comp2Mag = Math.sqrt(comp2.reduce((s, c) => s + c * c, 0));
      const comp3Mag = Math.sqrt(comp3.reduce((s, c) => s + c * c, 0));

      ctx.fillStyle = '#ef4444';
      ctx.fillText(`|v cos\u03B8| = ${comp1Mag.toFixed(3)}`, 12, HEIGHT - 55);
      ctx.fillStyle = '#22c55e';
      ctx.fillText(`|(k\u00D7v) sin\u03B8| = ${comp2Mag.toFixed(3)}`, 12, HEIGHT - 40);
      ctx.fillStyle = '#3b82f6';
      ctx.fillText(`|k(k\u00B7v)(1-cos\u03B8)| = ${comp3Mag.toFixed(3)}`, 12, HEIGHT - 25);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText(`\u03B8 = ${(localTheta * 180 / Math.PI).toFixed(1)}\u00B0`, WIDTH - 120, 24);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [theta, autoAnimate]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex items-center gap-4 text-sm">
        <label className="text-gray-300 flex-1">
          <span className="block mb-1">Rotation angle {'\u03B8'}</span>
          <RangeInput
            min={0}
            max={2 * Math.PI}
            step={0.01}
            value={theta}
            onChange={(e) => { setTheta(parseFloat(e.target.value)); setAutoAnimate(false); }}
            className="w-full"
          />
        </label>
        <label className="flex items-center gap-2 text-gray-300 cursor-pointer">
          <input
            type="checkbox"
            checked={autoAnimate}
            onChange={(e) => setAutoAnimate(e.target.checked)}
            className="rounded"
          />
          Auto-sweep
        </label>
      </div>
    </div>
  );
}
