'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * Rotation Composition — pick two rotations, see R1*R2 vs R2*R1 applied to
 * an arrow shape. Glowing error vector shows angular distance (non-commutativity).
 */
export function RotationComposition() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [axis1Angle, setAxis1Angle] = useState(0);      // direction of axis 1 in xy-plane
  const [rot1Angle, setRot1Angle] = useState(Math.PI / 3);  // rotation amount around axis 1
  const [axis2Angle, setAxis2Angle] = useState(Math.PI / 2);
  const [rot2Angle, setRot2Angle] = useState(Math.PI / 4);

  const WIDTH = 600;
  const HEIGHT = 400;

  // Rodrigues rotation of 3D vector

  // Rotation matrix from axis-angle (for composition)
  const rotMatrix = (k: number[], theta: number): number[][] => {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    const t = 1 - c;
    const [x, y, z] = k;
    return [
      [t * x * x + c, t * x * y - s * z, t * x * z + s * y],
      [t * x * y + s * z, t * y * y + c, t * y * z - s * x],
      [t * x * z - s * y, t * y * z + s * x, t * z * z + c],
    ];
  };

  const matMul = (a: number[][], b: number[][]): number[][] => {
    const r: number[][] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 3; k++)
          r[i][j] += a[i][k] * b[k][j];
    return r;
  };

  const matVec = (m: number[][], v: number[]): number[] => {
    return [
      m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
      m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
      m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
    ];
  };

  // Angular distance between two rotation matrices (via trace)
  const angularDistance = (a: number[][], b: number[][]): number => {
    // R_diff = A^T * B
    const aT = [[a[0][0], a[1][0], a[2][0]], [a[0][1], a[1][1], a[2][1]], [a[0][2], a[1][2], a[2][2]]];
    const diff = matMul(aT, b);
    const trace = diff[0][0] + diff[1][1] + diff[2][2];
    return Math.acos(Math.min(1, Math.max(-1, (trace - 1) / 2)));
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    const k1 = [Math.cos(axis1Angle), Math.sin(axis1Angle), 0.3];
    const k1Len = Math.sqrt(k1[0] ** 2 + k1[1] ** 2 + k1[2] ** 2);
    const k1n = k1.map(v => v / k1Len);

    const k2 = [Math.cos(axis2Angle), Math.sin(axis2Angle), -0.2];
    const k2Len = Math.sqrt(k2[0] ** 2 + k2[1] ** 2 + k2[2] ** 2);
    const k2n = k2.map(v => v / k2Len);

    const R1 = rotMatrix(k1n, rot1Angle);
    const R2 = rotMatrix(k2n, rot2Angle);
    const R1R2 = matMul(R1, R2);
    const R2R1 = matMul(R2, R1);
    const angDist = angularDistance(R1R2, R2R1);

    // Arrow shape vertices (2D projected)
    const arrowShape = [
      [0, -0.7, 0],
      [0.3, 0.1, 0],
      [0.1, 0.1, 0],
      [0.1, 0.5, 0],
      [-0.1, 0.5, 0],
      [-0.1, 0.1, 0],
      [-0.3, 0.1, 0],
    ];

    const project = (v: number[], cx: number, cy: number, scale: number): [number, number] => {
      const px = v[0] + 0.3 * v[2];
      const py = -v[1] - 0.3 * v[2];
      return [cx + px * scale, cy + py * scale];
    };

    const drawArrow = (mat: number[][], cx: number, cy: number, scale: number, color: string, label: string) => {
      const pts = arrowShape.map(v => matVec(mat, v));
      const projected = pts.map(v => project(v, cx, cy, scale));

      // Glow
      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = color + '40';
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      projected.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Label
      ctx.fillStyle = color;
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, cx, cy + scale * 0.9);
      ctx.textAlign = 'left';
    };

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Divider line
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(WIDTH / 2, 30);
      ctx.lineTo(WIDTH / 2, HEIGHT - 60);
      ctx.stroke();
      ctx.setLineDash([]);

      // Section titles
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.font = '13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('R\u2081 \u00B7 R\u2082', WIDTH / 4, 25);
      ctx.fillText('R\u2082 \u00B7 R\u2081', 3 * WIDTH / 4, 25);
      ctx.textAlign = 'left';

      const leftCX = WIDTH / 4;
      const rightCX = 3 * WIDTH / 4;
      const cy = HEIGHT / 2 - 20;
      const scale = 100;

      // Identity arrow (ghost)
      const identity = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
      drawArrow(identity, leftCX, cy, scale, 'rgba(255,255,255,0.15)', '');
      drawArrow(identity, rightCX, cy, scale, 'rgba(255,255,255,0.15)', '');

      // R1*R2 result (rose)
      drawArrow(R1R2, leftCX, cy, scale, '#f43f5e', 'R\u2081R\u2082');

      // R2*R1 result (orange)
      drawArrow(R2R1, rightCX, cy, scale, '#fb923c', 'R\u2082R\u2081');

      // Error vector / angular distance indicator
      const errorPulse = 0.7 + 0.3 * Math.sin(time * 3);
      const errorColor = `rgba(168, 85, 247, ${errorPulse})`;

      // Error bar at bottom
      const barY = HEIGHT - 50;
      const barW = WIDTH - 80;
      const barX = 40;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.fillRect(barX, barY, barW, 20);

      const errNorm = angDist / Math.PI;
      const errGrad = ctx.createLinearGradient(barX, barY, barX + barW * errNorm, barY);
      errGrad.addColorStop(0, 'rgba(168, 85, 247, 0.3)');
      errGrad.addColorStop(1, errorColor);
      ctx.fillStyle = errGrad;
      ctx.fillRect(barX, barY, barW * errNorm, 20);

      // Glow endpoint
      ctx.shadowColor = '#a855f7';
      ctx.shadowBlur = 15;
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(barX + barW * errNorm, barY + 10, 6, 0, 2 * Math.PI);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '11px monospace';
      ctx.fillText('Angular distance: ' + (angDist * 180 / Math.PI).toFixed(1) + '\u00B0', barX, barY - 6);

      if (angDist < 0.01) {
        ctx.fillStyle = 'rgba(74, 222, 128, 0.8)';
        ctx.fillText('(Commutative!)', barX + 200, barY - 6);
      } else {
        ctx.fillStyle = 'rgba(168, 85, 247, 0.8)';
        ctx.fillText('(Non-commutative)', barX + 200, barY - 6);
      }

      // Rotation info
      ctx.fillStyle = '#60a5fa';
      ctx.font = '11px monospace';
      ctx.fillText(`R\u2081: axis=(${k1n[0].toFixed(2)},${k1n[1].toFixed(2)},${k1n[2].toFixed(2)})  \u03B8=${(rot1Angle * 180 / Math.PI).toFixed(0)}\u00B0`, 12, HEIGHT - 20);
      ctx.fillStyle = '#4ade80';
      ctx.fillText(`R\u2082: axis=(${k2n[0].toFixed(2)},${k2n[1].toFixed(2)},${k2n[2].toFixed(2)})  \u03B8=${(rot2Angle * 180 / Math.PI).toFixed(0)}\u00B0`, 12, HEIGHT - 5);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [axis1Angle, rot1Angle, axis2Angle, rot2Angle]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 grid grid-cols-2 gap-3 text-sm">
        <div className="space-y-2">
          <label className="text-blue-400 block">
            <span className="block mb-1">R{'\u2081'} axis direction</span>
            <RangeInput
              min={0}
              max={2 * Math.PI}
              step={0.01}
              value={axis1Angle}
              onChange={(e) => setAxis1Angle(parseFloat(e.target.value))}
              className="w-full"
            />
          </label>
          <label className="text-blue-400 block">
            <span className="block mb-1">R{'\u2081'} angle</span>
            <RangeInput
              min={0}
              max={Math.PI}
              step={0.01}
              value={rot1Angle}
              onChange={(e) => setRot1Angle(parseFloat(e.target.value))}
              className="w-full"
            />
          </label>
        </div>
        <div className="space-y-2">
          <label className="text-green-400 block">
            <span className="block mb-1">R{'\u2082'} axis direction</span>
            <RangeInput
              min={0}
              max={2 * Math.PI}
              step={0.01}
              value={axis2Angle}
              onChange={(e) => setAxis2Angle(parseFloat(e.target.value))}
              className="w-full"
            />
          </label>
          <label className="text-green-400 block">
            <span className="block mb-1">R{'\u2082'} angle</span>
            <RangeInput
              min={0}
              max={Math.PI}
              step={0.01}
              value={rot2Angle}
              onChange={(e) => setRot2Angle(parseFloat(e.target.value))}
              className="w-full"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
