'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * SLERP vs LERP Interpolation -- shows SO(3) ball from above (circle).
 * SLERP traces a geodesic (great circle arc in rose), LERP traces a chord (orange).
 * Ghost afterimages at regular intervals. Angular velocity graph below.
 */
export function SlerpInterpolation() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [t, setT] = useState(0.5);
  const [autoPlay, setAutoPlay] = useState(false);

  const WIDTH = 600;
  const HEIGHT = 400;

  // Represent two rotation "points" as angles on a circle (SO(3) ball cross-section)
  const angle1 = -Math.PI * 0.6;
  const angle2 = Math.PI * 0.4;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    let localT = t;

    const BALL_CX = 200;
    const BALL_CY = 165;
    const BALL_R = 120;

    const GRAPH_X = 30;
    const GRAPH_Y = 310;
    const GRAPH_W = WIDTH - 60;
    const GRAPH_H = 70;

    // SLERP on the circle (great circle arc) = just angle interpolation
    const slerpAngle = (a1: number, a2: number, t: number): number => {
      let diff = a2 - a1;
      // Normalize to shortest path
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;
      return a1 + diff * t;
    };

    // LERP on 2D positions (chord through the ball), then project back
    const lerpAngle = (a1: number, a2: number, t: number): number => {
      const x1 = Math.cos(a1);
      const y1 = Math.sin(a1);
      const x2 = Math.cos(a2);
      const y2 = Math.sin(a2);
      const lx = x1 + (x2 - x1) * t;
      const ly = y1 + (y2 - y1) * t;
      return Math.atan2(ly, lx);
    };

    // LERP position on the chord (not normalized)
    const lerpPos = (a1: number, a2: number, t: number): [number, number] => {
      const x1 = Math.cos(a1);
      const y1 = Math.sin(a1);
      const x2 = Math.cos(a2);
      const y2 = Math.sin(a2);
      return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
    };

    const draw = () => {
      time += 0.016;
      if (autoPlay) {
        localT = (Math.sin(time * 0.8) + 1) / 2;
      } else {
        localT = t;
      }

      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = '#fff';
      ctx.font = '13px monospace';
      ctx.fillText('SLERP vs LERP Interpolation', 12, 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      ctx.fillText('SO(3) rotation ball (cross-section from above)', 12, 42);

      // Draw the SO(3) ball (circle)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(BALL_CX, BALL_CY, BALL_R, 0, 2 * Math.PI);
      ctx.stroke();

      // Subtle radial gradient for the ball
      const ballGrad = ctx.createRadialGradient(BALL_CX, BALL_CY, 0, BALL_CX, BALL_CY, BALL_R);
      ballGrad.addColorStop(0, 'rgba(255, 255, 255, 0.03)');
      ballGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(BALL_CX, BALL_CY, BALL_R, 0, 2 * Math.PI);
      ctx.fill();

      // Draw SLERP path (great circle arc -- on the circle) in rose
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const steps = 60;
      for (let i = 0; i <= steps; i++) {
        const st = i / steps;
        const sa = slerpAngle(angle1, angle2, st);
        const sx = BALL_CX + Math.cos(sa) * BALL_R;
        const sy = BALL_CY - Math.sin(sa) * BALL_R;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      // Draw LERP path (chord) in orange
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const lt = i / steps;
        const [lx, ly] = lerpPos(angle1, angle2, lt);
        const sx = BALL_CX + lx * BALL_R;
        const sy = BALL_CY - ly * BALL_R;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();

      // Ghost afterimages at regular intervals
      const ghostCount = 8;
      for (let i = 0; i <= ghostCount; i++) {
        const gt = i / ghostCount;

        // SLERP ghost
        const sga = slerpAngle(angle1, angle2, gt);
        const sgx = BALL_CX + Math.cos(sga) * BALL_R;
        const sgy = BALL_CY - Math.sin(sga) * BALL_R;
        ctx.fillStyle = `rgba(244, 63, 94, 0.2)`;
        ctx.beginPath();
        ctx.arc(sgx, sgy, 4, 0, 2 * Math.PI);
        ctx.fill();

        // LERP ghost
        const [lgx, lgy] = lerpPos(angle1, angle2, gt);
        const lgpx = BALL_CX + lgx * BALL_R;
        const lgpy = BALL_CY - lgy * BALL_R;
        ctx.fillStyle = `rgba(251, 146, 60, 0.2)`;
        ctx.beginPath();
        ctx.arc(lgpx, lgpy, 4, 0, 2 * Math.PI);
        ctx.fill();
      }

      // Start and end points
      const p1x = BALL_CX + Math.cos(angle1) * BALL_R;
      const p1y = BALL_CY - Math.sin(angle1) * BALL_R;
      const p2x = BALL_CX + Math.cos(angle2) * BALL_R;
      const p2y = BALL_CY - Math.sin(angle2) * BALL_R;

      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(p1x, p1y, 6, 0, 2 * Math.PI);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(p2x, p2y, 6, 0, 2 * Math.PI);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.font = '11px monospace';
      ctx.fillText('Start', p1x - 15, p1y + 18);
      ctx.fillText('End', p2x - 10, p2y + 18);

      // Current SLERP position
      const curSlerpA = slerpAngle(angle1, angle2, localT);
      const curSlerpX = BALL_CX + Math.cos(curSlerpA) * BALL_R;
      const curSlerpY = BALL_CY - Math.sin(curSlerpA) * BALL_R;

      // Glow
      ctx.shadowColor = '#f43f5e';
      ctx.shadowBlur = 15;
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(curSlerpX, curSlerpY, 7, 0, 2 * Math.PI);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Current LERP position (on chord, projected to circle for display)
      const [curLerpRawX, curLerpRawY] = lerpPos(angle1, angle2, localT);
      const curLerpPX = BALL_CX + curLerpRawX * BALL_R;
      const curLerpPY = BALL_CY - curLerpRawY * BALL_R;

      ctx.shadowColor = '#fb923c';
      ctx.shadowBlur = 15;
      ctx.fillStyle = '#fb923c';
      ctx.beginPath();
      ctx.arc(curLerpPX, curLerpPY, 7, 0, 2 * Math.PI);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Legend
      const legendX = 370;
      const legendY = 60;
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(legendX, legendY, 16, 3);
      ctx.fillStyle = '#f43f5e';
      ctx.font = '11px monospace';
      ctx.fillText('SLERP (geodesic)', legendX + 22, legendY + 5);

      ctx.fillStyle = '#fb923c';
      ctx.fillRect(legendX, legendY + 18, 16, 3);
      ctx.fillStyle = '#fb923c';
      ctx.fillText('LERP (chord)', legendX + 22, legendY + 23);

      // Note about LERP speed
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '10px monospace';
      ctx.fillText('SLERP: constant angular velocity', legendX, legendY + 50);
      ctx.fillText('LERP: variable angular velocity', legendX, legendY + 65);

      // Angular velocity graph
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1;
      ctx.strokeRect(GRAPH_X, GRAPH_Y, GRAPH_W, GRAPH_H);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.font = '10px monospace';
      ctx.fillText('Angular Velocity vs t', GRAPH_X, GRAPH_Y - 6);
      ctx.fillText('0', GRAPH_X - 8, GRAPH_Y + GRAPH_H + 12);
      ctx.fillText('1', GRAPH_X + GRAPH_W - 4, GRAPH_Y + GRAPH_H + 12);

      // SLERP angular velocity (constant line)
      let diff = angle2 - angle1;
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;
      const slerpVel = Math.abs(diff);

      // Normalize velocities for display
      const maxVel = slerpVel * 1.8;

      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      const slerpVelY = GRAPH_Y + GRAPH_H - (slerpVel / maxVel) * GRAPH_H;
      ctx.beginPath();
      ctx.moveTo(GRAPH_X, slerpVelY);
      ctx.lineTo(GRAPH_X + GRAPH_W, slerpVelY);
      ctx.stroke();

      // LERP angular velocity (varies -- compute numerically)
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const dt = 0.01;
      for (let i = 0; i < 100; i++) {
        const tt = i / 100;
        const a0 = lerpAngle(angle1, angle2, tt);
        const a1 = lerpAngle(angle1, angle2, Math.min(1, tt + dt));
        const vel = Math.abs(a1 - a0) / dt;
        const velY = GRAPH_Y + GRAPH_H - (vel / maxVel) * GRAPH_H;
        const velX = GRAPH_X + (tt / 1) * GRAPH_W;
        if (i === 0) ctx.moveTo(velX, velY);
        else ctx.lineTo(velX, velY);
      }
      ctx.stroke();

      // Current t marker on graph
      const markerX = GRAPH_X + localT * GRAPH_W;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(markerX, GRAPH_Y);
      ctx.lineTo(markerX, GRAPH_Y + GRAPH_H);
      ctx.stroke();
      ctx.setLineDash([]);

      // t value display
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.font = '12px monospace';
      ctx.fillText(`t = ${localT.toFixed(2)}`, WIDTH - 100, 24);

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
