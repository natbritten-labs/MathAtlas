'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * Quaternion Rotation Visualizer -- four sliders (w,x,y,z) with auto-normalize
 * to unit quaternion. Shows the rotation applied to a reference frame.
 * Toggle "-q" to show the other quaternion giving the same rotation.
 * Displays stereographic projection position and quaternion values.
 */
export function QuaternionRotationVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [qw, setQw] = useState(1);
  const [qx, setQx] = useState(0);
  const [qy, setQy] = useState(0);
  const [qz, setQz] = useState(0.5);
  const [showNegQ, setShowNegQ] = useState(false);

  const WIDTH = 600;
  const HEIGHT = 400;

  // Normalize quaternion
  const normalize = useCallback((w: number, x: number, y: number, z: number): [number, number, number, number] => {
    const len = Math.sqrt(w * w + x * x + y * y + z * z) || 1;
    return [w / len, x / len, y / len, z / len];
  }, []);

  // Quaternion rotation of a 3D vector
  const quatRotate = useCallback((q: [number, number, number, number], v: number[]): number[] => {
    const [w, x, y, z] = q;
    // p = q * v * q^(-1)
    const t = [
      2 * (y * v[2] - z * v[1]),
      2 * (z * v[0] - x * v[2]),
      2 * (x * v[1] - y * v[0]),
    ];
    return [
      v[0] + w * t[0] + y * t[2] - z * t[1],
      v[1] + w * t[1] + z * t[0] - x * t[2],
      v[2] + w * t[2] + x * t[1] - y * t[0],
    ];
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;


    const [nw, nx, ny, nz] = normalize(qw, qx, qy, qz);
    const q: [number, number, number, number] = [nw, nx, ny, nz];
    const negQ: [number, number, number, number] = [-nw, -nx, -ny, -nz];

    // 3D to 2D projection
    const project = (v: number[], cx: number, cy: number, scale: number): [number, number] => {
      const px = v[0] + 0.4 * v[2];
      const py = -v[1] - 0.35 * v[2];
      return [cx + px * scale, cy + py * scale];
    };

    const drawArrow = (
      ctx: CanvasRenderingContext2D,
      from: number[], to: number[],
      cx: number, cy: number, scale: number,
      color: string, lineWidth: number, label: string
    ) => {
      const [fx, fy] = project(from, cx, cy, scale);
      const [tx, ty] = project(to, cx, cy, scale);

      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      // Arrowhead
      const dx = tx - fx;
      const dy = ty - fy;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len > 5) {
        const ux = dx / len;
        const uy = dy / len;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx - ux * 10 - uy * 5, ty - uy * 10 + ux * 5);
        ctx.lineTo(tx - ux * 10 + uy * 5, ty - uy * 10 - ux * 5);
        ctx.closePath();
        ctx.fill();
      }

      if (label) {
        ctx.fillStyle = color;
        ctx.font = '11px monospace';
        ctx.fillText(label, tx + 6, ty - 4);
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // === Left side: Rotated reference frame ===
      const frameCX = 180;
      const frameCY = 180;
      const frameScale = 90;

      // Faint original frame
      const origin = [0, 0, 0];
      const axisVecs = [
        { v: [1, 0, 0], color: '#ef444460', label: '' },
        { v: [0, 1, 0], color: '#22c55e60', label: '' },
        { v: [0, 0, 1], color: '#3b82f660', label: '' },
      ];
      for (const a of axisVecs) {
        drawArrow(ctx, origin, a.v, frameCX, frameCY, frameScale, a.color, 1.5, a.label);
      }

      // Rotated frame
      const axisData = [
        { v: [1, 0, 0], color: '#ef4444', label: 'x' },
        { v: [0, 1, 0], color: '#22c55e', label: 'y' },
        { v: [0, 0, 1], color: '#3b82f6', label: 'z' },
      ];
      for (const a of axisData) {
        const rv = quatRotate(q, a.v);
        drawArrow(ctx, origin, rv, frameCX, frameCY, frameScale, a.color, 2.5, a.label + "'");
      }

      // Show -q gives same rotation (if toggled)
      if (showNegQ) {
        for (const a of axisData) {
          const rv = quatRotate(negQ, a.v);
          drawArrow(ctx, origin, rv, frameCX, frameCY, frameScale, a.color + '80', 1.5, '');
        }

        // Show they overlap
        ctx.fillStyle = 'rgba(168, 85, 247, 0.8)';
        ctx.font = '11px monospace';
        ctx.fillText('(-q) gives identical rotation!', frameCX - 85, frameCY + frameScale + 25);
      }

      // Frame label
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '10px monospace';
      ctx.fillText('Rotated reference frame', frameCX - 65, frameCY + frameScale + 40);

      // === Right side: Stereographic projection position ===
      const stereoR = 70;
      const stereoCX = 450;
      const stereoCY = 150;

      // Stereographic projection of quaternion
      const sDenom = 1 - nw + 0.001;
      const stereoX = nx / sDenom;
      const stereoY = ny / sDenom;
      const stereoZ = nz / sDenom;

      // Draw stereographic sphere (circle)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(stereoCX, stereoCY, stereoR, 0, 2 * Math.PI);
      ctx.stroke();

      // Map stereo coordinates to circle (clamped)
      const clampedR = Math.sqrt(stereoX * stereoX + stereoY * stereoY + stereoZ * stereoZ);
      const mapScale = stereoR / Math.max(3, clampedR + 1);
      const spx = stereoCX + (stereoX + 0.3 * stereoZ) * mapScale;
      const spy = stereoCY - (stereoY + 0.25 * stereoZ) * mapScale;

      // q point
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 10;
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(spx, spy, 5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#f43f5e';
      ctx.font = '10px monospace';
      ctx.fillText('q', spx + 8, spy + 4);

      // -q point
      if (showNegQ) {
        const nsDenom = 1 + nw + 0.001;
        const nStereoX = -nx / nsDenom;
        const nStereoY = -ny / nsDenom;
        const nStereoZ = -nz / nsDenom;
        const nMapScale = stereoR / Math.max(3, Math.sqrt(nStereoX ** 2 + nStereoY ** 2 + nStereoZ ** 2) + 1);
        const npx = stereoCX + (nStereoX + 0.3 * nStereoZ) * nMapScale;
        const npy = stereoCY - (nStereoY + 0.25 * nStereoZ) * nMapScale;

        ctx.shadowColor = '#a855f7';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(npx, npy, 5, 0, 2 * Math.PI);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#a855f7';
        ctx.font = '10px monospace';
        ctx.fillText('-q', npx + 8, npy + 4);

        // Connect with dashed line
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.3)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(spx, spy);
        ctx.lineTo(npx, npy);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '10px monospace';
      ctx.fillText('Stereographic projection', stereoCX - 65, stereoCY + stereoR + 20);

      // === Quaternion values display ===
      const valX = 380;
      const valY = 270;

      ctx.fillStyle = '#fff';
      ctx.font = '13px monospace';
      ctx.fillText('Quaternion Values', valX, valY);

      ctx.font = '12px monospace';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.fillText(`q = ${nw >= 0 ? ' ' : ''}${nw.toFixed(3)} + ${nx.toFixed(3)}i`, valX, valY + 22);
      ctx.fillText(`    + ${ny.toFixed(3)}j + ${nz.toFixed(3)}k`, valX, valY + 38);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fillText(`|q| = ${Math.sqrt(nw * nw + nx * nx + ny * ny + nz * nz).toFixed(4)}`, valX, valY + 58);

      // Rotation angle and axis from quaternion
      const rotAngle = 2 * Math.acos(Math.min(1, Math.max(-1, Math.abs(nw))));
      const sinHalf = Math.sin(rotAngle / 2);
      // Folding the angle into [0, pi] via |w| flips q to -q when w < 0,
      // so the axis components must flip sign with it
      const axisSign = nw < 0 ? -1 : 1;
      let axisStr = '(undefined)';
      if (sinHalf > 0.001) {
        const ax = (axisSign * nx) / sinHalf;
        const ay = (axisSign * ny) / sinHalf;
        const az = (axisSign * nz) / sinHalf;
        axisStr = `(${ax.toFixed(2)}, ${ay.toFixed(2)}, ${az.toFixed(2)})`;
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.fillText(`\u03B8 = ${(rotAngle * 180 / Math.PI).toFixed(1)}\u00B0`, valX, valY + 80);
      ctx.fillText(`axis = ${axisStr}`, valX, valY + 96);

      // Title
      ctx.fillStyle = '#fff';
      ctx.font = '13px monospace';
      ctx.fillText('Quaternion Rotation', 12, 24);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [qw, qx, qy, qz, showNegQ, normalize, quatRotate]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 space-y-2 text-sm">
        <div className="grid grid-cols-4 gap-2">
          <label className="text-gray-300">
            <span className="block mb-1">w</span>
            <RangeInput
              min={-1}
              max={1}
              step={0.01}
              value={qw}
              onChange={(e) => setQw(parseFloat(e.target.value))}
              className="w-full"
            />
          </label>
          <label className="text-red-400">
            <span className="block mb-1">x (i)</span>
            <RangeInput
              min={-1}
              max={1}
              step={0.01}
              value={qx}
              onChange={(e) => setQx(parseFloat(e.target.value))}
              className="w-full"
            />
          </label>
          <label className="text-green-400">
            <span className="block mb-1">y (j)</span>
            <RangeInput
              min={-1}
              max={1}
              step={0.01}
              value={qy}
              onChange={(e) => setQy(parseFloat(e.target.value))}
              className="w-full"
            />
          </label>
          <label className="text-blue-400">
            <span className="block mb-1">z (k)</span>
            <RangeInput
              min={-1}
              max={1}
              step={0.01}
              value={qz}
              onChange={(e) => setQz(parseFloat(e.target.value))}
              className="w-full"
            />
          </label>
        </div>
        <label className="flex items-center gap-2 text-gray-300 cursor-pointer">
          <input
            type="checkbox"
            checked={showNegQ}
            onChange={(e) => setShowNegQ(e.target.checked)}
            className="rounded"
          />
          Show -q (same rotation, opposite quaternion)
        </label>
      </div>
    </div>
  );
}
