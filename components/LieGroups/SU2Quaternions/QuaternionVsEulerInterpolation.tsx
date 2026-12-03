'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * Quaternion vs Euler Interpolation — side-by-side comparison.
 * Left: smooth SLERP interpolation (rose trail).
 * Right: Euler angle interpolation (jerky orange trail).
 * Bottom: angular velocity graph for both.
 */
export function QuaternionVsEulerInterpolation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [t, setT] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);

  const WIDTH = 600;
  const HEIGHT = 400;

  // Preset rotations that showcase the difference
  // Start: slight tilt
  const startEuler = [0.2, 0.1, 0.3]; // [roll, pitch, yaw]
  // End: significant rotation that causes Euler interpolation issues
  const endEuler = [2.8, 1.2, -1.5];

  // Euler angles to rotation matrix
  const eulerToMatrix = (roll: number, pitch: number, yaw: number): number[][] => {
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    return [
      [cy * cp, cy * sp * sr - sy * cr, cy * sp * cr + sy * sr],
      [sy * cp, sy * sp * sr + cy * cr, sy * sp * cr - cy * sr],
      [-sp, cp * sr, cp * cr],
    ];
  };

  // Matrix to quaternion
  const matToQuat = (m: number[][]): [number, number, number, number] => {
    const trace = m[0][0] + m[1][1] + m[2][2];
    let w: number, x: number, y: number, z: number;
    if (trace > 0) {
      const s = 0.5 / Math.sqrt(trace + 1);
      w = 0.25 / s;
      x = (m[2][1] - m[1][2]) * s;
      y = (m[0][2] - m[2][0]) * s;
      z = (m[1][0] - m[0][1]) * s;
    } else if (m[0][0] > m[1][1] && m[0][0] > m[2][2]) {
      const s = 2 * Math.sqrt(1 + m[0][0] - m[1][1] - m[2][2]);
      w = (m[2][1] - m[1][2]) / s;
      x = 0.25 * s;
      y = (m[0][1] + m[1][0]) / s;
      z = (m[0][2] + m[2][0]) / s;
    } else if (m[1][1] > m[2][2]) {
      const s = 2 * Math.sqrt(1 + m[1][1] - m[0][0] - m[2][2]);
      w = (m[0][2] - m[2][0]) / s;
      x = (m[0][1] + m[1][0]) / s;
      y = 0.25 * s;
      z = (m[1][2] + m[2][1]) / s;
    } else {
      const s = 2 * Math.sqrt(1 + m[2][2] - m[0][0] - m[1][1]);
      w = (m[1][0] - m[0][1]) / s;
      x = (m[0][2] + m[2][0]) / s;
      y = (m[1][2] + m[2][1]) / s;
      z = 0.25 * s;
    }
    const len = Math.sqrt(w * w + x * x + y * y + z * z);
    return [w / len, x / len, y / len, z / len];
  };

  // SLERP between two quaternions
  const slerp = (q1: [number, number, number, number], q2: [number, number, number, number], t: number): [number, number, number, number] => {
    let dot = q1[0] * q2[0] + q1[1] * q2[1] + q1[2] * q2[2] + q1[3] * q2[3];
    let q2adj: [number, number, number, number] = [...q2];
    if (dot < 0) {
      dot = -dot;
      q2adj = [-q2[0], -q2[1], -q2[2], -q2[3]];
    }
    if (dot > 0.9995) {
      // Linear interpolation for very close quaternions
      const result: [number, number, number, number] = [
        q1[0] + t * (q2adj[0] - q1[0]),
        q1[1] + t * (q2adj[1] - q1[1]),
        q1[2] + t * (q2adj[2] - q1[2]),
        q1[3] + t * (q2adj[3] - q1[3]),
      ];
      const len = Math.sqrt(result[0] ** 2 + result[1] ** 2 + result[2] ** 2 + result[3] ** 2);
      return [result[0] / len, result[1] / len, result[2] / len, result[3] / len];
    }
    const theta = Math.acos(Math.min(1, dot));
    const sinTheta = Math.sin(theta);
    const w1 = Math.sin((1 - t) * theta) / sinTheta;
    const w2 = Math.sin(t * theta) / sinTheta;
    return [
      w1 * q1[0] + w2 * q2adj[0],
      w1 * q1[1] + w2 * q2adj[1],
      w1 * q1[2] + w2 * q2adj[2],
      w1 * q1[3] + w2 * q2adj[3],
    ];
  };

  // Quaternion to rotation matrix
  const quatToMatrix = (q: [number, number, number, number]): number[][] => {
    const [w, x, y, z] = q;
    return [
      [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
      [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
      [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
    ];
  };

  const matVec = (m: number[][], v: number[]): number[] => [
    m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
    m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
    m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
  ];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    let localT = t;

    // Precompute start and end quaternions
    const startMat = eulerToMatrix(startEuler[0], startEuler[1], startEuler[2]);
    const endMat = eulerToMatrix(endEuler[0], endEuler[1], endEuler[2]);
    const startQuat = matToQuat(startMat);
    const endQuat = matToQuat(endMat);

    // 3D to 2D projection
    const project = (v: number[], cx: number, cy: number, scale: number): [number, number] => {
      const px = v[0] + 0.35 * v[2];
      const py = -v[1] - 0.3 * v[2];
      return [cx + px * scale, cy + py * scale];
    };

    const drawFrame = (
      mat: number[][],
      cx: number, cy: number, scale: number,
      alpha: number
    ) => {
      const axes = [
        { v: [0.8, 0, 0], color: '#ef4444' },
        { v: [0, 0.8, 0], color: '#22c55e' },
        { v: [0, 0, 0.8], color: '#3b82f6' },
      ];

      for (const axis of axes) {
        const rv = matVec(mat, axis.v);
        const [ox, oy] = project([0, 0, 0], cx, cy, scale);
        const [ex, ey] = project(rv, cx, cy, scale);

        ctx.globalAlpha = alpha;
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
        if (len > 5) {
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
        ctx.globalAlpha = 1;
      }
    };

    // Precompute angular velocities for graph
    const dt = 0.01;
    const slerpVelocities: number[] = [];
    const eulerVelocities: number[] = [];
    for (let i = 0; i < 100; i++) {
      const tt = i / 100;
      const tt2 = Math.min(1, tt + dt);

      // SLERP velocity
      const sq1 = slerp(startQuat, endQuat, tt);
      const sq2 = slerp(startQuat, endQuat, tt2);
      const sDot = Math.abs(sq1[0] * sq2[0] + sq1[1] * sq2[1] + sq1[2] * sq2[2] + sq1[3] * sq2[3]);
      const sAngVel = 2 * Math.acos(Math.min(1, sDot)) / dt;
      slerpVelocities.push(sAngVel);

      // Euler interpolation velocity
      const eul1 = startEuler.map((s, j) => s + (endEuler[j] - s) * tt);
      const eul2 = startEuler.map((s, j) => s + (endEuler[j] - s) * tt2);
      const em1 = eulerToMatrix(eul1[0], eul1[1], eul1[2]);
      const em2 = eulerToMatrix(eul2[0], eul2[1], eul2[2]);
      const eq1 = matToQuat(em1);
      const eq2 = matToQuat(em2);
      const eDot = Math.abs(eq1[0] * eq2[0] + eq1[1] * eq2[1] + eq1[2] * eq2[2] + eq1[3] * eq2[3]);
      const eAngVel = 2 * Math.acos(Math.min(1, eDot)) / dt;
      eulerVelocities.push(eAngVel);
    }

    const maxVel = Math.max(...slerpVelocities, ...eulerVelocities, 0.1);

    const draw = () => {
      time += 0.016;
      if (autoPlay) {
        localT = (Math.sin(time * 0.6) + 1) / 2;
      } else {
        localT = t;
      }

      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Divider
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(WIDTH / 2, 30);
      ctx.lineTo(WIDTH / 2, 250);
      ctx.stroke();
      ctx.setLineDash([]);

      // Section titles
      ctx.fillStyle = '#f43f5e';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Quaternion SLERP', WIDTH / 4, 22);
      ctx.fillStyle = '#fb923c';
      ctx.fillText('Euler Interpolation', 3 * WIDTH / 4, 22);
      ctx.textAlign = 'left';

      const leftCX = WIDTH / 4;
      const rightCX = 3 * WIDTH / 4;
      const cy = 145;
      const scale = 70;

      // == Left: SLERP interpolation ==
      // Trail (ghost afterimages)
      const ghostCount = 10;
      for (let g = 0; g < ghostCount; g++) {
        const gt = g / ghostCount;
        const gq = slerp(startQuat, endQuat, gt);
        const gm = quatToMatrix(gq);
        drawFrame(gm, leftCX, cy, scale, 0.1);
      }

      // Current SLERP
      const currentSlerpQ = slerp(startQuat, endQuat, localT);
      const currentSlerpM = quatToMatrix(currentSlerpQ);
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 8;
      drawFrame(currentSlerpM, leftCX, cy, scale, 1);
      ctx.shadowBlur = 0;

      // Rose trail on tip of x-axis
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= 50; i++) {
        const tt = (i / 50) * localT;
        const sq = slerp(startQuat, endQuat, tt);
        const sm = quatToMatrix(sq);
        const tip = matVec(sm, [0.8, 0, 0]);
        const [px, py] = project(tip, leftCX, cy, scale);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // == Right: Euler interpolation ==
      // Trail (ghost afterimages)
      for (let g = 0; g < ghostCount; g++) {
        const gt = g / ghostCount;
        const ge = startEuler.map((s, j) => s + (endEuler[j] - s) * gt);
        const gm = eulerToMatrix(ge[0], ge[1], ge[2]);
        drawFrame(gm, rightCX, cy, scale, 0.1);
      }

      // Current Euler interpolation
      const currentEuler = startEuler.map((s, j) => s + (endEuler[j] - s) * localT);
      const currentEulerM = eulerToMatrix(currentEuler[0], currentEuler[1], currentEuler[2]);
      ctx.shadowColor = '#fb923c';
      ctx.shadowBlur = 8;
      drawFrame(currentEulerM, rightCX, cy, scale, 1);
      ctx.shadowBlur = 0;

      // Orange trail on tip of x-axis
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i <= 50; i++) {
        const tt = (i / 50) * localT;
        const ce = startEuler.map((s, j) => s + (endEuler[j] - s) * tt);
        const cm = eulerToMatrix(ce[0], ce[1], ce[2]);
        const tip = matVec(cm, [0.8, 0, 0]);
        const [px, py] = project(tip, rightCX, cy, scale);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Labels
      ctx.fillStyle = 'rgba(244, 63, 94, 0.6)';
      ctx.font = '10px monospace';
      ctx.fillText('Smooth, constant speed', leftCX - 65, cy + scale + 25);
      ctx.fillStyle = 'rgba(251, 146, 60, 0.6)';
      ctx.fillText('Variable speed, may wobble', rightCX - 75, cy + scale + 25);

      // == Angular velocity graph ==
      const graphX = 40;
      const graphY = 290;
      const graphW = WIDTH - 80;
      const graphH = 80;

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1;
      ctx.strokeRect(graphX, graphY, graphW, graphH);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '10px monospace';
      ctx.fillText('Angular Velocity', graphX, graphY - 6);
      ctx.fillText('t=0', graphX, graphY + graphH + 12);
      ctx.fillText('t=1', graphX + graphW - 20, graphY + graphH + 12);

      // SLERP velocity (should be constant)
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 100; i++) {
        const vx = graphX + (i / 100) * graphW;
        const vy = graphY + graphH - (slerpVelocities[i] / maxVel) * graphH * 0.9;
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.stroke();

      // Euler velocity (varies)
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 100; i++) {
        const vx = graphX + (i / 100) * graphW;
        const vy = graphY + graphH - (eulerVelocities[i] / maxVel) * graphH * 0.9;
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.stroke();

      // Current t marker
      const markerX = graphX + localT * graphW;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(markerX, graphY);
      ctx.lineTo(markerX, graphY + graphH);
      ctx.stroke();
      ctx.setLineDash([]);

      // Legend
      const legX = graphX + graphW - 180;
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(legX, graphY + 8, 12, 3);
      ctx.fillStyle = '#f43f5e';
      ctx.font = '9px monospace';
      ctx.fillText('SLERP (constant)', legX + 16, graphY + 12);

      ctx.fillStyle = '#fb923c';
      ctx.fillRect(legX, graphY + 22, 12, 3);
      ctx.fillStyle = '#fb923c';
      ctx.fillText('Euler (variable)', legX + 16, graphY + 26);

      // t value
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '11px monospace';
      ctx.fillText(`t = ${localT.toFixed(2)}`, WIDTH - 80, 22);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [t, autoPlay]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex items-center gap-4 text-sm">
        <label className="text-gray-300 flex-1">
          <span className="block mb-1">Interpolation parameter t</span>
          <RangeInput
            min={0}
            max={1}
            step={0.005}
            value={t}
            onChange={(e) => { setT(parseFloat(e.target.value)); setAutoPlay(false); }}
            className="w-full"
          />
        </label>
        <label className="flex items-center gap-2 text-gray-300 cursor-pointer">
          <input
            type="checkbox"
            checked={autoPlay}
            onChange={(e) => setAutoPlay(e.target.checked)}
            className="rounded"
          />
          Auto-play
        </label>
      </div>
    </div>
  );
}
