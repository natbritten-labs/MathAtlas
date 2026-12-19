'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { useTouchAsMouse } from '@/hooks/useTouchDrag';

/**
 * Exponential Map on SO(3)
 * Split view: left shows a draggable algebra vector (axis-angle),
 * right shows the one-parameter subgroup traced on the SO(3) ball.
 * Vector direction = rotation axis, length = angular velocity.
 */
export function ExpMapSO3() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [axisTheta, setAxisTheta] = useState(-0.4); // spherical theta (elevation)
  const [axisPhi, setAxisPhi] = useState(0.8);      // spherical phi (azimuth)
  const [speed, setSpeed] = useState(1.2);
  const [dragging, setDragging] = useState(false);
  const [showTrail, setShowTrail] = useState(true);

  const WIDTH = 700;
  const HEIGHT = 450;

  // 3D projection helpers
  const project3D = useCallback((x: number, y: number, z: number, cx: number, cy: number, scale: number, camAngle: number) => {
    // Rotate around Y axis for camera
    const rx = x * Math.cos(camAngle) + z * Math.sin(camAngle);
    const rz = -x * Math.sin(camAngle) + z * Math.cos(camAngle);
    const ry = y;
    // Simple perspective
    const perspective = 1 / (1 + rz * 0.15);
    return {
      px: cx + rx * scale * perspective,
      py: cy - ry * scale * perspective,
      depth: rz,
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const pathHistory: { x: number; y: number; z: number; t: number }[] = [];
    let camAngle = 0.3;

    // Compute axis unit vector from spherical coordinates
    const getAxis = (): [number, number, number] => {
      const ax = Math.cos(axisTheta) * Math.cos(axisPhi);
      const ay = Math.sin(axisTheta);
      const az = Math.cos(axisTheta) * Math.sin(axisPhi);
      return [ax, ay, az];
    };

    const draw = () => {
      time += 0.016;
      camAngle += 0.002;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const axis = getAxis();

      // --- LEFT PANEL: Lie algebra element (vector in so(3)) ---
      const leftCX = WIDTH * 0.23;
      const leftCY = HEIGHT * 0.48;
      const leftScale = 90;
      const leftCam = camAngle * 0.5;

      // Panel label
      ctx.fillStyle = 'rgba(96, 165, 250, 0.8)';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('so(3) — Lie Algebra', 20, 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px sans-serif';
      ctx.fillText('Skew-symmetric matrices ≅ ℝ³', 20, 40);

      // Draw coordinate axes (faint)
      const axisLabels = [
        { v: [1, 0, 0] as [number, number, number], label: 'x', color: 'rgba(244, 63, 94, 0.4)' },
        { v: [0, 1, 0] as [number, number, number], label: 'y', color: 'rgba(74, 222, 128, 0.4)' },
        { v: [0, 0, 1] as [number, number, number], label: 'z', color: 'rgba(96, 165, 250, 0.4)' },
      ];

      for (const a of axisLabels) {
        const tip = project3D(a.v[0] * 1.2, a.v[1] * 1.2, a.v[2] * 1.2, leftCX, leftCY, leftScale, leftCam);
        const neg = project3D(-a.v[0] * 1.2, -a.v[1] * 1.2, -a.v[2] * 1.2, leftCX, leftCY, leftScale, leftCam);
        ctx.strokeStyle = a.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(neg.px, neg.py);
        ctx.lineTo(tip.px, tip.py);
        ctx.stroke();
        ctx.fillStyle = a.color;
        ctx.font = '10px monospace';
        ctx.fillText(a.label, tip.px + 4, tip.py - 4);
      }

      // Draw the algebra vector (the element ω̂ in so(3))
      const vecLen = speed;
      const origin = project3D(0, 0, 0, leftCX, leftCY, leftScale, leftCam);
      const vecTip = project3D(
        axis[0] * vecLen, axis[1] * vecLen, axis[2] * vecLen,
        leftCX, leftCY, leftScale, leftCam
      );

      // Glow on the vector
      const vecGlow = ctx.createRadialGradient(vecTip.px, vecTip.py, 0, vecTip.px, vecTip.py, 20);
      vecGlow.addColorStop(0, 'rgba(244, 63, 94, 0.5)');
      vecGlow.addColorStop(1, 'rgba(244, 63, 94, 0)');
      ctx.fillStyle = vecGlow;
      ctx.beginPath();
      ctx.arc(vecTip.px, vecTip.py, 20, 0, 2 * Math.PI);
      ctx.fill();

      // Vector shaft
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(origin.px, origin.py);
      ctx.lineTo(vecTip.px, vecTip.py);
      ctx.stroke();

      // Arrowhead
      const dx = vecTip.px - origin.px;
      const dy = vecTip.py - origin.py;
      const len = Math.sqrt(dx * dx + dy * dy);
      if (len > 1) {
        const ux = dx / len;
        const uy = dy / len;
        const perpX = -uy;
        const perpY = ux;
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.moveTo(vecTip.px, vecTip.py);
        ctx.lineTo(vecTip.px - ux * 12 + perpX * 5, vecTip.py - uy * 12 + perpY * 5);
        ctx.lineTo(vecTip.px - ux * 12 - perpX * 5, vecTip.py - uy * 12 - perpY * 5);
        ctx.closePath();
        ctx.fill();
      }

      // Origin dot
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.beginPath();
      ctx.arc(origin.px, origin.py, 4, 0, 2 * Math.PI);
      ctx.fill();

      // Vector label
      ctx.fillStyle = '#f43f5e';
      ctx.font = '12px monospace';
      ctx.fillText(`ω = (${axis[0].toFixed(2)}, ${axis[1].toFixed(2)}, ${axis[2].toFixed(2)})`, 20, HEIGHT - 50);
      ctx.fillText(`|ω| = ${speed.toFixed(2)}`, 20, HEIGHT - 34);

      // --- Divider ---
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(WIDTH * 0.46, 20);
      ctx.lineTo(WIDTH * 0.46, HEIGHT - 20);
      ctx.stroke();

      // Arrow between panels
      ctx.fillStyle = 'rgba(244, 63, 94, 0.6)';
      ctx.font = 'italic 14px serif';
      ctx.fillText('exp', WIDTH * 0.44, HEIGHT * 0.12);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(WIDTH * 0.44, HEIGHT * 0.15);
      ctx.lineTo(WIDTH * 0.50, HEIGHT * 0.15);
      ctx.stroke();
      ctx.fillStyle = 'rgba(244, 63, 94, 0.4)';
      ctx.beginPath();
      ctx.moveTo(WIDTH * 0.50, HEIGHT * 0.15);
      ctx.lineTo(WIDTH * 0.48, HEIGHT * 0.14);
      ctx.lineTo(WIDTH * 0.48, HEIGHT * 0.16);
      ctx.closePath();
      ctx.fill();

      // --- RIGHT PANEL: SO(3) ball with one-parameter subgroup ---
      const rightCX = WIDTH * 0.72;
      const rightCY = HEIGHT * 0.48;
      const ballR = 140;
      const rightCam = camAngle;

      // Panel label
      ctx.fillStyle = 'rgba(74, 222, 128, 0.8)';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('SO(3) — Lie Group', WIDTH * 0.52, 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px sans-serif';
      ctx.fillText('Ball of rotations (radius π)', WIDTH * 0.52, 40);

      // Draw SO(3) ball — volume layers
      for (let layer = 20; layer >= 0; layer--) {
        const r = (layer / 20) * ballR;
        const norm = layer / 20;
        const red = Math.floor(30 + norm * 100);
        const green = Math.floor(50 + (1 - norm) * 80);
        const blue = Math.floor(60 + (1 - norm) * 100);
        const alpha = 0.03 + norm * 0.015;
        ctx.fillStyle = `rgba(${red}, ${green}, ${blue}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(rightCX, rightCY, r, 0, 2 * Math.PI);
        ctx.fill();
      }

      // Ball outline
      ctx.strokeStyle = 'rgba(74, 222, 128, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(rightCX, rightCY, ballR, 0, 2 * Math.PI);
      ctx.stroke();

      // Identity at center
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.beginPath();
      ctx.arc(rightCX, rightCY, 4, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '10px monospace';
      ctx.fillText('I', rightCX + 8, rightCY - 5);

      // Rotation axis line through the ball
      const axisEnd1 = project3D(
        axis[0] * Math.PI, axis[1] * Math.PI, axis[2] * Math.PI,
        rightCX, rightCY, ballR / Math.PI, rightCam
      );
      const axisEnd2 = project3D(
        -axis[0] * Math.PI, -axis[1] * Math.PI, -axis[2] * Math.PI,
        rightCX, rightCY, ballR / Math.PI, rightCam
      );
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.2)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(axisEnd1.px, axisEnd1.py);
      ctx.lineTo(axisEnd2.px, axisEnd2.py);
      ctx.stroke();
      ctx.setLineDash([]);

      // Compute the one-parameter subgroup: exp(tω) for t in [0, 2π/|ω|]
      // In SO(3) axis-angle, exp(tω) = rotation of angle t|ω| about axis ω/|ω|
      // This maps to the ball point: (t|ω|) * (ω/|ω|) = t * ω (capped to π)
      const numPoints = 200;
      const period = 2 * Math.PI; // Full period in angle space
      const curvePoints: { px: number; py: number; depth: number; angle: number }[] = [];

      for (let i = 0; i <= numPoints; i++) {
        const t = (i / numPoints) * period;
        // Angle wraps: in SO(3) ball, angles > π map to the antipodal point
        let angle = t * speed;
        // Reduce to [-π, π] range with antipodal identification
        angle = angle % (2 * Math.PI);
        if (angle > Math.PI) angle = angle - 2 * Math.PI;
        if (angle < -Math.PI) angle = angle + 2 * Math.PI;

        const bx = axis[0] * angle;
        const by = axis[1] * angle;
        const bz = axis[2] * angle;

        const p = project3D(bx, by, bz, rightCX, rightCY, ballR / Math.PI, rightCam);
        curvePoints.push({ ...p, angle: Math.abs(angle) });
      }

      // Draw the one-parameter subgroup curve
      for (let i = 1; i < curvePoints.length; i++) {
        const prev = curvePoints[i - 1];
        const curr = curvePoints[i];

        // Skip drawing if there's a discontinuity from wrapping
        const dAngle = Math.abs(curr.angle - prev.angle);
        if (dAngle > 1.5) continue;

        const hue = 120 + curr.angle * 40; // Green to blue
        const alpha = 0.3 + 0.3 * (1 - curr.angle / Math.PI);
        ctx.strokeStyle = `hsla(${hue}, 70%, 60%, ${alpha})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(prev.px, prev.py);
        ctx.lineTo(curr.px, curr.py);
        ctx.stroke();
      }

      // Current point on the subgroup (animated)
      const currentT = time * speed;
      let currentAngle = currentT % (2 * Math.PI);
      if (currentAngle > Math.PI) currentAngle = currentAngle - 2 * Math.PI;
      if (currentAngle < -Math.PI) currentAngle = currentAngle + 2 * Math.PI;

      const currentPt = project3D(
        axis[0] * currentAngle, axis[1] * currentAngle, axis[2] * currentAngle,
        rightCX, rightCY, ballR / Math.PI, rightCam
      );

      // Update trail
      if (showTrail) {
        pathHistory.push({
          x: axis[0] * currentAngle,
          y: axis[1] * currentAngle,
          z: axis[2] * currentAngle,
          t: time,
        });
        if (pathHistory.length > 60) pathHistory.shift();

        // Draw afterimage trail
        for (let i = 0; i < pathHistory.length; i++) {
          const h = pathHistory[i];
          const fade = i / pathHistory.length;
          const p = project3D(h.x, h.y, h.z, rightCX, rightCY, ballR / Math.PI, rightCam);

          const glowSize = 8 * fade;
          const grd = ctx.createRadialGradient(p.px, p.py, 0, p.px, p.py, glowSize);
          grd.addColorStop(0, `rgba(74, 222, 128, ${fade * 0.4})`);
          grd.addColorStop(1, 'rgba(74, 222, 128, 0)');
          ctx.fillStyle = grd;
          ctx.beginPath();
          ctx.arc(p.px, p.py, glowSize, 0, 2 * Math.PI);
          ctx.fill();
        }
      }

      // Current particle glow
      const ptGlow = ctx.createRadialGradient(currentPt.px, currentPt.py, 0, currentPt.px, currentPt.py, 18);
      ptGlow.addColorStop(0, 'rgba(74, 222, 128, 0.7)');
      ptGlow.addColorStop(0.5, 'rgba(74, 222, 128, 0.2)');
      ptGlow.addColorStop(1, 'rgba(74, 222, 128, 0)');
      ctx.fillStyle = ptGlow;
      ctx.beginPath();
      ctx.arc(currentPt.px, currentPt.py, 18, 0, 2 * Math.PI);
      ctx.fill();

      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(currentPt.px, currentPt.py, 5, 0, 2 * Math.PI);
      ctx.fill();

      // Rotating frame preview (small, bottom-right)
      const frameCX = WIDTH - 70;
      const frameCY = HEIGHT - 60;
      const frameR = 35;

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(frameCX, frameCY, frameR + 2, 0, 2 * Math.PI);
      ctx.stroke();

      // Draw rotated axes (simplified 2D projection of the rotation)
      const rotAngle = currentAngle * (axis[2] !== 0 ? axis[2] : axis[0]);
      const drawFrameAxis = (dx: number, dy: number, color: string) => {
        const ca = Math.cos(rotAngle);
        const sa = Math.sin(rotAngle);
        const rx = dx * ca - dy * sa;
        const ry = dx * sa + dy * ca;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(frameCX, frameCY);
        ctx.lineTo(frameCX + rx * frameR, frameCY - ry * frameR);
        ctx.stroke();
      };

      drawFrameAxis(1, 0, '#f43f5e');
      drawFrameAxis(0, 1, '#4ade80');

      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.font = '9px sans-serif';
      ctx.fillText('Frame', frameCX - 14, frameCY + frameR + 14);

      // Angle annotation
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      ctx.fillText(`exp(tω): angle = ${(Math.abs(currentAngle) * 180 / Math.PI).toFixed(1)}°`, WIDTH * 0.52, HEIGHT - 18);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [axisTheta, axisPhi, speed, showTrail, project3D]);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const mx = (e.clientX - rect.left) * scaleX;
    // Only allow dragging in the left panel
    if (mx < WIDTH * 0.45) {
      setDragging(true);
    }
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!dragging) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = WIDTH / rect.width;
    const scaleY = HEIGHT / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    const leftCX = WIDTH * 0.23;
    const leftCY = HEIGHT * 0.48;
    const dx = mx - leftCX;
    const dy = -(my - leftCY);

    setAxisPhi(Math.atan2(dy, dx));
    setAxisTheta(Math.atan2(dy, Math.abs(dx)) * 0.5);
  }, [dragging]);

  useTouchAsMouse(canvasRef, { held: () => dragging });

  const handleMouseUp = useCallback(() => setDragging(false), []);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-crosshair"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
      <div className="p-3 grid grid-cols-2 gap-4 text-sm">
        <div className="flex flex-col gap-2">
          <label className="text-gray-300">
            <span className="block mb-1">Axis azimuth φ</span>
            <RangeInput
              min={-3.14}
              max={3.14}
              step={0.02}
              value={axisPhi}
              onChange={(e) => setAxisPhi(parseFloat(e.target.value))}
              className="w-full"
            />
          </label>
          <label className="text-gray-300">
            <span className="block mb-1">Axis elevation θ</span>
            <RangeInput
              min={-1.5}
              max={1.5}
              step={0.02}
              value={axisTheta}
              onChange={(e) => setAxisTheta(parseFloat(e.target.value))}
              className="w-full"
            />
          </label>
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-gray-300">
            <span className="block mb-1">Angular speed |ω| = {speed.toFixed(2)}</span>
            <RangeInput
              min={0.1}
              max={3.14}
              step={0.02}
              value={speed}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
              className="w-full"
            />
          </label>
          <label className="flex items-center gap-2 text-gray-300">
            <input
              type="checkbox"
              checked={showTrail}
              onChange={(e) => setShowTrail(e.target.checked)}
              className="rounded"
            />
            Show afterimage trail
          </label>
        </div>
      </div>
    </div>
  );
}
