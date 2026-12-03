'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * Euler Angles & Gimbal Lock.
 * Three concentric gimbal rings (rose gold, silver, platinum).
 * When beta -> pi/2, two rings align and flash red, DOF drops from 3 to 2.
 */
export function EulerAnglesGimbalLock() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [alpha, setAlpha] = useState(0.5);   // Z rotation
  const [beta, setBeta] = useState(0.3);     // Y rotation
  const [gamma, setGamma] = useState(0.8);   // X rotation

  const WIDTH = 700;
  const HEIGHT = 450;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2 - 20;

  // Check gimbal lock: beta near +/- pi/2
  const gimbalLockThreshold = 0.12;
  const isGimbalLocked = Math.abs(Math.abs(beta) - Math.PI / 2) < gimbalLockThreshold;
  const gimbalLockIntensity = Math.max(0, 1 - Math.abs(Math.abs(beta) - Math.PI / 2) / gimbalLockThreshold);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;

    // Draw a tilted ellipse representing a gimbal ring
    const drawGimbalRing = (
      cx: number, cy: number,
      radiusX: number, radiusY: number,
      tiltAngle: number,
      color: string,
      lineWidth: number,
      flash: boolean,
      flashIntensity: number
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tiltAngle);

      if (flash && flashIntensity > 0) {
        // Red flash glow
        ctx.shadowColor = `rgba(239, 68, 68, ${flashIntensity * 0.8})`;
        ctx.shadowBlur = 20 + flashIntensity * 15;
        const flashColor = `rgba(239, 68, 68, ${flashIntensity * (0.5 + 0.3 * Math.sin(time * 8))})`;
        ctx.strokeStyle = flashColor;
        ctx.lineWidth = lineWidth + 4;
        ctx.beginPath();
        ctx.ellipse(0, 0, radiusX, radiusY, 0, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Main ring with glow
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.beginPath();
      ctx.ellipse(0, 0, radiusX, radiusY, 0, 0, 2 * Math.PI);
      ctx.stroke();

      // Highlight band (metallic sheen)
      ctx.shadowBlur = 0;
      const grad = ctx.createLinearGradient(-radiusX, 0, radiusX, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.4, 'rgba(255,255,255,0.15)');
      grad.addColorStop(0.6, 'rgba(255,255,255,0.15)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = lineWidth - 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI);
      ctx.stroke();

      // Axis marker (small notch)
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(radiusX, 0, 4, 0, 2 * Math.PI);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-radiusX, 0, 4, 0, 2 * Math.PI);
      ctx.fill();

      ctx.restore();
    };

    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Subtle grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1;
      for (let i = 0; i < WIDTH; i += 40) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, HEIGHT);
        ctx.stroke();
      }
      for (let i = 0; i < HEIGHT; i += 40) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(WIDTH, i);
        ctx.stroke();
      }

      // The three gimbal rings
      // Outer ring (Z-rotation / alpha) - Rose Gold #e8b4b8
      const outerRX = 160;
      const outerRY = 60;
      const outerTilt = alpha;
      drawGimbalRing(
        CX, CY, outerRX, outerRY,
        outerTilt,
        '#e8b4b8', 4,
        isGimbalLocked, gimbalLockIntensity
      );

      // Middle ring (Y-rotation / beta) - Silver #c0c0c0
      const midRX = 125;
      const midRY = 45 * Math.cos(beta);
      const midTilt = alpha;
      drawGimbalRing(
        CX, CY, midRX, Math.max(8, Math.abs(midRY)),
        midTilt + (beta > 0 ? 0.05 : -0.05),
        '#c0c0c0', 3.5,
        isGimbalLocked, gimbalLockIntensity
      );

      // Inner ring (X-rotation / gamma) - Platinum #e5e4e2
      const innerRX = 90;
      const innerRY = 35 * Math.cos(beta);
      const innerTilt = alpha + gamma * Math.cos(beta);
      drawGimbalRing(
        CX, CY, innerRX, Math.max(6, Math.abs(innerRY)),
        innerTilt,
        '#e5e4e2', 3,
        false, 0
      );

      // Central object (small shape)
      ctx.save();
      ctx.translate(CX, CY);
      const objAngle = alpha + gamma * Math.cos(beta);
      ctx.rotate(objAngle);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.6)';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(15, 10);
      ctx.lineTo(-15, 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // DOF indicator
      const dof = isGimbalLocked ? 2 : 3;
      const dofColor = isGimbalLocked
        ? `rgba(239, 68, 68, ${0.7 + 0.3 * Math.sin(time * 6)})`
        : 'rgba(74, 222, 128, 0.9)';

      // DOF box
      const dofX = WIDTH - 140;
      const dofY = 30;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.strokeStyle = dofColor;
      ctx.lineWidth = 2;
      // Rounded rect for DOF box
      const rr = 8;
      ctx.beginPath();
      ctx.moveTo(dofX + rr, dofY);
      ctx.lineTo(dofX + 120 - rr, dofY);
      ctx.arcTo(dofX + 120, dofY, dofX + 120, dofY + rr, rr);
      ctx.lineTo(dofX + 120, dofY + 50 - rr);
      ctx.arcTo(dofX + 120, dofY + 50, dofX + 120 - rr, dofY + 50, rr);
      ctx.lineTo(dofX + rr, dofY + 50);
      ctx.arcTo(dofX, dofY + 50, dofX, dofY + 50 - rr, rr);
      ctx.lineTo(dofX, dofY + rr);
      ctx.arcTo(dofX, dofY, dofX + rr, dofY, rr);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = dofColor;
      ctx.font = 'bold 22px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${dof} DOF`, dofX + 60, dofY + 33);
      ctx.textAlign = 'left';

      // Gimbal lock warning
      if (isGimbalLocked) {
        ctx.fillStyle = `rgba(239, 68, 68, ${0.6 + 0.4 * Math.sin(time * 8)})`;
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('GIMBAL LOCK!', CX, CY + 110);

        // Explanation
        ctx.fillStyle = 'rgba(239, 68, 68, 0.7)';
        ctx.font = '12px monospace';
        ctx.fillText('Two rotation axes have aligned', CX, CY + 130);
        ctx.fillText('\u03B1 and \u03B3 now rotate the same axis', CX, CY + 146);
        ctx.textAlign = 'left';
      }

      // Ring labels
      ctx.font = '12px monospace';
      ctx.fillStyle = '#e8b4b8';
      ctx.fillText('\u25CB Outer (Z): \u03B1 = ' + (alpha * 180 / Math.PI).toFixed(1) + '\u00B0', 16, 30);
      ctx.fillStyle = '#c0c0c0';
      ctx.fillText('\u25CB Middle (Y): \u03B2 = ' + (beta * 180 / Math.PI).toFixed(1) + '\u00B0', 16, 50);
      ctx.fillStyle = '#e5e4e2';
      ctx.fillText('\u25CB Inner (X): \u03B3 = ' + (gamma * 180 / Math.PI).toFixed(1) + '\u00B0', 16, 70);

      // Ring legend
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.font = '11px monospace';
      ctx.fillText('Rose Gold = Z-axis (yaw)', 16, HEIGHT - 55);
      ctx.fillText('Silver = Y-axis (pitch)', 16, HEIGHT - 40);
      ctx.fillText('Platinum = X-axis (roll)', 16, HEIGHT - 25);

      // Formula
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      ctx.fillText('R = Rz(\u03B1) Ry(\u03B2) Rx(\u03B3)', WIDTH - 230, HEIGHT - 25);

      // Beta indicator bar
      const barX = CX - 100;
      const barY = CY + 165;
      const barW = 200;
      const barH = 8;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fillRect(barX, barY, barW, barH);

      // Beta position
      const betaNorm = (beta + Math.PI) / (2 * Math.PI);
      ctx.fillStyle = isGimbalLocked ? '#ef4444' : '#c0c0c0';
      ctx.fillRect(barX + betaNorm * barW - 3, barY - 2, 6, barH + 4);

      // Danger zones
      const lockPos1 = ((Math.PI / 2) + Math.PI) / (2 * Math.PI);
      const lockPos2 = ((-Math.PI / 2) + Math.PI) / (2 * Math.PI);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
      ctx.fillRect(barX + lockPos1 * barW - 8, barY, 16, barH);
      ctx.fillRect(barX + lockPos2 * barW - 8, barY, 16, barH);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('\u03B2 (pitch)', CX, barY + 22);
      ctx.fillText('\u00B1\u03C0/2 = lock', CX, barY + 34);
      ctx.textAlign = 'left';

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [alpha, beta, gamma, isGimbalLocked, gimbalLockIntensity]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 grid grid-cols-3 gap-3 text-sm">
        <label className="text-gray-300">
          <span className="block mb-1">{'\u03B1'} (Z-axis / Yaw)</span>
          <RangeInput
            min={-Math.PI}
            max={Math.PI}
            step={0.01}
            value={alpha}
            onChange={(e) => setAlpha(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="text-gray-300">
          <span className="block mb-1">{'\u03B2'} (Y-axis / Pitch)</span>
          <RangeInput
            min={-Math.PI}
            max={Math.PI}
            step={0.01}
            value={beta}
            onChange={(e) => setBeta(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="text-gray-300">
          <span className="block mb-1">{'\u03B3'} (X-axis / Roll)</span>
          <RangeInput
            min={-Math.PI}
            max={Math.PI}
            step={0.01}
            value={gamma}
            onChange={(e) => setGamma(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>
      </div>
    </div>
  );
}
