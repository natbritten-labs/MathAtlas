'use client';

import React, { useRef, useEffect, useState } from 'react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

/**
 * Belt Trick (Dirac's Plate Trick).
 * A plate connected to a frame by 4 ribbons. At 360deg: belts twist and
 * can't untwist (red glow). At 720deg: belts untwist beautifully (green glow).
 * Demonstrates SU(2) double cover of SO(3).
 */
export function BeltTrick() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [animating, setAnimating] = useState(false);
  const targetRef = useRef(0);

  const WIDTH = 700;
  const HEIGHT = 450;
  const CX = WIDTH / 2;
  const CY = HEIGHT / 2;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    let currentDeg = rotationDeg;

    // Frame corners (outer rectangle)
    const frameW = 280;
    const frameH = 180;
    const plateW = 70;
    const plateH = 50;

    // 4 ribbon attachment points on frame
    const framePoints = [
      { x: CX - frameW / 2, y: CY - frameH / 4, label: 'top-left' },   // left top
      { x: CX - frameW / 2, y: CY + frameH / 4, label: 'bot-left' },   // left bottom
      { x: CX + frameW / 2, y: CY - frameH / 4, label: 'top-right' },  // right top
      { x: CX + frameW / 2, y: CY + frameH / 4, label: 'bot-right' },  // right bottom
    ];

    // Ribbon colors (rose gradient)
    const ribbonColors = ['#e8b4b8', '#d4a0a4', '#c08c90', '#f0c8cc'];

    const draw = () => {
      time += 0.016;
      currentDeg = rotationDeg;

      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      const rotRad = (currentDeg / 180) * Math.PI;
      const isFullyTwisted = Math.abs(currentDeg % 720) >= 350 && Math.abs(currentDeg % 720) <= 370;
      const isUntwisted = Math.abs(currentDeg % 720) < 10 || Math.abs(currentDeg % 720) > 710;

      // Glow state
      let glowColor = 'transparent';
      let statusText = '';
      let statusColor = '';

      if (isFullyTwisted) {
        const pulse = 0.6 + 0.4 * Math.sin(time * 6);
        glowColor = `rgba(239, 68, 68, ${pulse * 0.3})`;
        statusText = 'TWISTED';
        statusColor = `rgba(239, 68, 68, ${pulse})`;
      } else if (isUntwisted && currentDeg > 10) {
        const pulse = 0.6 + 0.4 * Math.sin(time * 4);
        glowColor = `rgba(74, 222, 128, ${pulse * 0.3})`;
        statusText = 'UNTWISTED';
        statusColor = `rgba(74, 222, 128, ${pulse})`;
      }

      // Background glow
      if (glowColor !== 'transparent') {
        const bgGlow = ctx.createRadialGradient(CX, CY, 0, CX, CY, 200);
        bgGlow.addColorStop(0, glowColor);
        bgGlow.addColorStop(1, 'transparent');
        ctx.fillStyle = bgGlow;
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
      }

      // Draw outer frame
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 3;
      ctx.strokeRect(CX - frameW / 2, CY - frameH / 2, frameW, frameH);

      // Draw corner labels
      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.font = '10px monospace';
      ctx.fillText('FRAME', CX - frameW / 2 + 5, CY - frameH / 2 + 14);

      // Draw the central plate (rotated)
      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(rotRad);

      // Plate glow
      ctx.shadowColor = isFullyTwisted ? '#ef4444' : (isUntwisted && currentDeg > 10) ? '#22c55e' : '#f43f5e';
      ctx.shadowBlur = 15;
      ctx.fillStyle = 'rgba(244, 63, 94, 0.3)';
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 2;
      ctx.fillRect(-plateW / 2, -plateH / 2, plateW, plateH);
      ctx.strokeRect(-plateW / 2, -plateH / 2, plateW, plateH);
      ctx.shadowBlur = 0;

      // Arrow on plate to show orientation
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.moveTo(0, -plateH / 2 + 8);
      ctx.lineTo(10, -plateH / 2 + 22);
      ctx.lineTo(-10, -plateH / 2 + 22);
      ctx.closePath();
      ctx.fill();

      // Plate attachment points (in rotated frame)
      const platePoints = [
        { x: -plateW / 2, y: -plateH / 4 },
        { x: -plateW / 2, y: plateH / 4 },
        { x: plateW / 2, y: -plateH / 4 },
        { x: plateW / 2, y: plateH / 4 },
      ];

      ctx.restore();

      // Draw ribbons connecting frame to plate
      for (let r = 0; r < 4; r++) {
        const fp = framePoints[r];
        const pp = platePoints[r];

        // Plate point in world space
        const cos = Math.cos(rotRad);
        const sin = Math.sin(rotRad);
        const ppWorld = {
          x: CX + pp.x * cos - pp.y * sin,
          y: CY + pp.x * sin + pp.y * cos,
        };

        // Number of segments in the ribbon
        const segments = 30;
        const ribbonWidth = 6;

        ctx.beginPath();
        for (let s = 0; s <= segments; s++) {
          const frac = s / segments;

          // Base interpolation between frame point and plate point
          let bx = fp.x + (ppWorld.x - fp.x) * frac;
          let by = fp.y + (ppWorld.y - fp.y) * frac;

          // Add twist displacement
          // The twist amount increases toward the plate
          const twistPhase = rotRad * frac;
          const perpX = -(ppWorld.y - fp.y);
          const perpY = ppWorld.x - fp.x;
          const perpLen = Math.sqrt(perpX * perpX + perpY * perpY) || 1;
          const normalizedPerpX = perpX / perpLen;
          const normalizedPerpY = perpY / perpLen;

          // Sine-wave displacement to simulate ribbon twist
          const displacement = Math.sin(twistPhase) * 15 * frac * (1 - frac) * 4;
          bx += normalizedPerpX * displacement;
          by += normalizedPerpY * displacement;

          if (s === 0) ctx.moveTo(bx, by);
          else ctx.lineTo(bx, by);
        }

        // Ribbon color with twist-dependent shading
        const grad = ctx.createLinearGradient(fp.x, fp.y, ppWorld.x, ppWorld.y);
        const baseColor = ribbonColors[r];
        grad.addColorStop(0, baseColor + '80');
        grad.addColorStop(0.5, baseColor);
        grad.addColorStop(1, baseColor + '80');

        ctx.strokeStyle = grad;
        ctx.lineWidth = ribbonWidth;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Draw a thinner highlight
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Status label
      if (statusText) {
        ctx.fillStyle = statusColor;
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(statusText, CX, CY + frameH / 2 + 35);
        ctx.textAlign = 'left';
      }

      // Info text
      ctx.fillStyle = '#fff';
      ctx.font = '13px monospace';
      ctx.fillText("Belt Trick (Dirac's Plate Trick)", 12, 24);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.font = '11px monospace';
      ctx.fillText(`Rotation: ${currentDeg.toFixed(0)}\u00B0  (${(currentDeg / 360).toFixed(2)} turns)`, 12, 44);

      // Explanation
      const explanationY = HEIGHT - 50;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '11px monospace';
      if (Math.abs(currentDeg) < 10) {
        ctx.fillText('Rotate the plate to see the belt trick', 12, explanationY);
      } else if (isFullyTwisted) {
        ctx.fillText('360\u00B0: Belts are twisted -- cannot be untwisted!', 12, explanationY);
        ctx.fillText('This corresponds to -1 in SU(2), nontrivial in \u03C0\u2081(SO(3))', 12, explanationY + 16);
      } else if (isUntwisted && currentDeg > 350) {
        ctx.fillText('720\u00B0: Belts can be untwisted! Full return to identity.', 12, explanationY);
        ctx.fillText('SU(2) is simply connected: \u03C0\u2081(SU(2)) = 0', 12, explanationY + 16);
      } else {
        ctx.fillText(`Rotating... ${currentDeg > 360 ? 'past 360\u00B0, approaching 720\u00B0' : 'approaching 360\u00B0'}`, 12, explanationY);
      }

      // Turn indicator dots
      const dotY = 70;
      for (let i = 0; i <= 2; i++) {
        const dotX = 30 + i * 60;
        const filled = currentDeg >= i * 360;
        ctx.beginPath();
        ctx.arc(dotX, dotY, 8, 0, 2 * Math.PI);
        if (filled) {
          ctx.fillStyle = i === 1 ? '#ef4444' : i === 2 ? '#22c55e' : '#f43f5e';
          ctx.fill();
        } else {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.font = '9px monospace';
        ctx.fillText(`${i * 360}\u00B0`, dotX + 12, dotY + 4);
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [rotationDeg]);

  const animateTo = (target: number) => {
    targetRef.current = target;
    setAnimating(true);
    const start = rotationDeg;
    const startTime = performance.now();
    const duration = 1500;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Ease in-out
      const eased = progress < 0.5
        ? 2 * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 2) / 2;
      const current = start + (target - start) * eased;
      setRotationDeg(current);
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        setAnimating(false);
      }
    };
    requestAnimationFrame(step);
  };

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 space-y-2 text-sm">
        <label className="text-gray-300 block">
          <span className="block mb-1">Rotation (0 - 720{'\u00B0'})</span>
          <RangeInput
            min={0}
            max={720}
            step={1}
            value={rotationDeg}
            onChange={(e) => { if (!animating) setRotationDeg(parseFloat(e.target.value)); }}
            className="w-full"
          />
        </label>
        <div className="flex gap-2">
          <ActionButton onClick={() => animateTo(0)} disabled={animating}>
            Reset (0{'\u00B0'})
          </ActionButton>
          <ActionButton onClick={() => animateTo(360)} disabled={animating}>
            Rotate 360{'\u00B0'}
          </ActionButton>
          <ActionButton onClick={() => animateTo(720)} disabled={animating}>
            Rotate 720{'\u00B0'}
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
