'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

/**
 * Axis-Angle Explorer -- projected 3D view of a unit sphere with
 * draggable axis direction and angle slider. Shows luminous axis rod,
 * spiral particles for rotation direction, and a rotated reference frame.
 */
export function AxisAngleExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [axisTheta, setAxisTheta] = useState(Math.PI / 4);
  const [axisPhi, setAxisPhi] = useState(Math.PI / 3);
  const [angle, setAngle] = useState(Math.PI / 3);
  const [dragging, setDragging] = useState(false);

  const WIDTH = 600;
  const HEIGHT = 420;
  const CX = 220;
  const CY = 200;
  const R = 130;

  // 3D axis direction from spherical coordinates
  const axisX = Math.sin(axisTheta) * Math.cos(axisPhi);
  const axisY = Math.sin(axisTheta) * Math.sin(axisPhi);
  const axisZ = Math.cos(axisTheta);

  // Simple 3D to 2D projection (oblique)
  const project = useCallback((x: number, y: number, z: number): [number, number] => {
    const px = x + 0.35 * z;
    const py = -y - 0.35 * z;
    return [CX + px * R, CY + py * R];
  }, []);

  // Rodrigues rotation: rotate vector v around axis k by angle theta
  const rodrigues = useCallback((v: number[], k: number[], theta: number): number[] => {
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const dot = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
    const cross = [
      k[1] * v[2] - k[2] * v[1],
      k[2] * v[0] - k[0] * v[2],
      k[0] * v[1] - k[1] * v[0],
    ];
    return [
      v[0] * cosT + cross[0] * sinT + k[0] * dot * (1 - cosT),
      v[1] * cosT + cross[1] * sinT + k[1] * dot * (1 - cosT),
      v[2] * cosT + cross[2] * sinT + k[2] * dot * (1 - cosT),
    ];
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (WIDTH / rect.width);
    const my = (e.clientY - rect.top) * (HEIGHT / rect.height);
    const dx = mx - CX;
    const dy = my - CY;
    if (dx * dx + dy * dy < (R + 30) * (R + 30)) {
      setDragging(true);
    }
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!dragging) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (WIDTH / rect.width);
    const my = (e.clientY - rect.top) * (HEIGHT / rect.height);
    const dx = (mx - CX) / R;
    const dy = -(my - CY) / R;
    const phi = Math.atan2(dy, dx);
    const theta = Math.acos(Math.min(1, Math.max(-1, Math.sqrt(dx * dx + dy * dy))));
    setAxisPhi(phi);
    setAxisTheta(Math.max(0.1, Math.min(Math.PI - 0.1, Math.PI / 2 - theta + Math.PI / 4)));
  }, [dragging]);

  useTouchAsMouse(canvasRef, { held: () => dragging });

  const handleMouseUp = useCallback(() => setDragging(false), []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Draw unit sphere (wireframe)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      // Equator
      ctx.beginPath();
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * 2 * Math.PI;
        const [px, py] = project(Math.cos(a), Math.sin(a), 0);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Longitude lines
      for (let j = 0; j < 6; j++) {
        const phi0 = (j / 6) * Math.PI;
        ctx.beginPath();
        for (let i = 0; i <= 64; i++) {
          const a = (i / 64) * 2 * Math.PI;
          const [px, py] = project(
            Math.cos(phi0) * Math.cos(a),
            Math.sin(phi0) * Math.cos(a),
            Math.sin(a)
          );
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // Sphere outline
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(CX, CY, R, 0, 2 * Math.PI);
      ctx.stroke();

      // Draw axis rod (luminous)
      const k = [axisX, axisY, axisZ];
      const [ax1, ay1] = project(-k[0] * 1.3, -k[1] * 1.3, -k[2] * 1.3);
      const [ax2, ay2] = project(k[0] * 1.3, k[1] * 1.3, k[2] * 1.3);

      // Glow
      const grad = ctx.createLinearGradient(ax1, ay1, ax2, ay2);
      grad.addColorStop(0, 'rgba(244, 63, 94, 0)');
      grad.addColorStop(0.3, 'rgba(244, 63, 94, 0.6)');
      grad.addColorStop(0.7, 'rgba(244, 63, 94, 0.6)');
      grad.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(ax1, ay1);
      ctx.lineTo(ax2, ay2);
      ctx.stroke();

      // Bright core
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ax1, ay1);
      ctx.lineTo(ax2, ay2);
      ctx.stroke();

      // Axis endpoint dot
      const [adx, ady] = project(k[0], k[1], k[2]);
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(adx, ady, 5, 0, 2 * Math.PI);
      ctx.fill();

      // Spiral particles showing rotation direction
      const particleCount = 20;
      for (let i = 0; i < particleCount; i++) {
        const t = (i / particleCount) * angle;
        const spiralR = 0.5 + 0.3 * (i / particleCount);
        // Build perpendicular vectors to k
        let perp1: number[];
        if (Math.abs(k[2]) < 0.9) {
          perp1 = [k[1], -k[0], 0];
        } else {
          perp1 = [0, k[2], -k[1]];
        }
        const len = Math.sqrt(perp1[0] ** 2 + perp1[1] ** 2 + perp1[2] ** 2);
        perp1 = perp1.map(v => v / len);
        const perp2 = [
          k[1] * perp1[2] - k[2] * perp1[1],
          k[2] * perp1[0] - k[0] * perp1[2],
          k[0] * perp1[1] - k[1] * perp1[0],
        ];

        const px3 = perp1[0] * Math.cos(t + time) * spiralR + perp2[0] * Math.sin(t + time) * spiralR + k[0] * (i / particleCount - 0.5) * 0.8;
        const py3 = perp1[1] * Math.cos(t + time) * spiralR + perp2[1] * Math.sin(t + time) * spiralR + k[1] * (i / particleCount - 0.5) * 0.8;
        const pz3 = perp1[2] * Math.cos(t + time) * spiralR + perp2[2] * Math.sin(t + time) * spiralR + k[2] * (i / particleCount - 0.5) * 0.8;

        const [spx, spy] = project(px3, py3, pz3);
        const alpha = 0.3 + 0.5 * (i / particleCount);
        ctx.fillStyle = `rgba(244, 180, 184, ${alpha})`;
        ctx.beginPath();
        ctx.arc(spx, spy, 2.5, 0, 2 * Math.PI);
        ctx.fill();
      }

      // Draw reference frame (original and rotated)
      const axes = [
        { v: [0.6, 0, 0], color: '#ef4444', label: 'x' },
        { v: [0, 0.6, 0], color: '#22c55e', label: 'y' },
        { v: [0, 0, 0.6], color: '#3b82f6', label: 'z' },
      ];

      // Right side: rotated frame
      const frameCX = 470;
      const frameCY = 200;
      const frameR = 80;
      const projectFrame = (x: number, y: number, z: number): [number, number] => {
        const px = x + 0.35 * z;
        const py = -y - 0.35 * z;
        return [frameCX + px * frameR, frameCY + py * frameR];
      };

      // Draw original frame (faded)
      for (const axis of axes) {
        const [ox, oy] = projectFrame(0, 0, 0);
        const [ex, ey] = projectFrame(axis.v[0], axis.v[1], axis.v[2]);
        ctx.strokeStyle = axis.color + '40';
        ctx.lineWidth = 2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Draw rotated frame
      for (const axis of axes) {
        const rv = rodrigues(axis.v, k, angle);
        const [ox, oy] = projectFrame(0, 0, 0);
        const [ex, ey] = projectFrame(rv[0], rv[1], rv[2]);
        ctx.strokeStyle = axis.color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(ox, oy);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // Arrowhead
        const dx = ex - ox;
        const dy = ey - oy;
        const len = Math.sqrt(dx * dx + dy * dy);
        const ux = dx / len;
        const uy = dy / len;
        ctx.fillStyle = axis.color;
        ctx.beginPath();
        ctx.moveTo(ex, ey);
        ctx.lineTo(ex - ux * 8 - uy * 4, ey - uy * 8 + ux * 4);
        ctx.lineTo(ex - ux * 8 + uy * 4, ey - uy * 8 - ux * 4);
        ctx.closePath();
        ctx.fill();
      }

      // Labels
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      ctx.fillText('Original (dashed)', frameCX - 45, frameCY + frameR + 30);
      ctx.fillText('Rotated (solid)', frameCX - 40, frameCY + frameR + 45);

      // Formula
      ctx.fillStyle = '#fff';
      ctx.font = '13px monospace';
      ctx.fillText('Axis-Angle Representation', 12, 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '11px monospace';
      ctx.fillText(`k = (${axisX.toFixed(2)}, ${axisY.toFixed(2)}, ${axisZ.toFixed(2)})`, 12, 44);
      ctx.fillText(`\u03B8 = ${(angle * 180 / Math.PI).toFixed(1)}\u00B0`, 12, 62);
      ctx.fillText('R(k,\u03B8) = I cos\u03B8 + (1-cos\u03B8)kk\u1D40 + sin\u03B8[k]\u00D7', 12, HEIGHT - 20);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [axisTheta, axisPhi, angle, axisX, axisY, axisZ, project, rodrigues]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-pointer"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
      <div className="p-3 grid grid-cols-3 gap-3 text-sm">
        <label className="text-gray-300">
          <span className="block mb-1">Axis θ (polar)</span>
          <RangeInput
            min={0.1}
            max={Math.PI - 0.1}
            step={0.01}
            value={axisTheta}
            onChange={(e) => setAxisTheta(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="text-gray-300">
          <span className="block mb-1">Axis φ (azimuth)</span>
          <RangeInput
            min={0}
            max={2 * Math.PI}
            step={0.01}
            value={axisPhi}
            onChange={(e) => setAxisPhi(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="text-gray-300">
          <span className="block mb-1">Rotation angle</span>
          <RangeInput
            min={0}
            max={2 * Math.PI}
            step={0.01}
            value={angle}
            onChange={(e) => setAngle(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>
      </div>
    </div>
  );
}
