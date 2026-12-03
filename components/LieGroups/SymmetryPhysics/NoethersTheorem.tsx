'use client';

import React, { useRef, useEffect, useState } from 'react';

/**
 * Noether's Theorem — a particle moves in a 2D potential shown as contour lines.
 * Toggle rotation symmetry (angular momentum conservation) and translation
 * symmetry (linear momentum conservation). When symmetry is on, the conserved
 * quantity meter stays constant; when broken, it fluctuates.
 */
export function NoethersTheorem() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [rotationSymmetry, setRotationSymmetry] = useState(true);
  const [translationSymmetry, setTranslationSymmetry] = useState(false);

  const WIDTH = 600;
  const HEIGHT = 400;
  const CX = WIDTH / 2 - 60;
  const CY = HEIGHT / 2;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let time = 0;
    const draw = () => {
      time += 0.016;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Potential field: rotationally symmetric (circles) or broken (ellipses)
      const contourCount = 8;
      for (let i = 1; i <= contourCount; i++) {
        const r = i * 22;
        const alpha = 0.06 + 0.03 * Math.sin(i * 0.5);
        ctx.strokeStyle = `rgba(96, 165, 250, ${alpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        if (rotationSymmetry) {
          ctx.arc(CX, CY, r, 0, 2 * Math.PI);
        } else {
          // Broken: elliptical contours
          ctx.ellipse(CX, CY, r * 1.4, r * 0.7, Math.PI / 6, 0, 2 * Math.PI);
        }
        ctx.stroke();
      }

      // Translation direction
      const txOffset = translationSymmetry ? 0 : 30 * Math.sin(time * 0.5);

      // Particle trajectory
      const orbitRadius = 80;
      const speed = 1.2;
      let px: number, py: number;
      let vx: number, vy: number;

      if (rotationSymmetry) {
        // Circular orbit (conserved L)
        const angle = time * speed;
        px = CX + orbitRadius * Math.cos(angle);
        py = CY + orbitRadius * Math.sin(angle);
        vx = -orbitRadius * speed * Math.sin(angle);
        vy = orbitRadius * speed * Math.cos(angle);
      } else {
        // Perturbed orbit (not circular)
        const angle = time * speed;
        const rVar = orbitRadius + 20 * Math.sin(angle * 2.3);
        px = CX + rVar * Math.cos(angle) * 1.3;
        py = CY + rVar * Math.sin(angle) * 0.7;
        vx = -rVar * speed * Math.sin(angle) * 1.3;
        vy = rVar * speed * Math.cos(angle) * 0.7;
      }

      // Apply translation offset
      px += txOffset;

      // Draw trajectory trail
      const trailLen = 60;
      for (let i = 0; i < trailLen; i++) {
        const tt = time - i * 0.016 * 2;
        let tx: number, ty: number;
        if (rotationSymmetry) {
          const a = tt * speed;
          tx = CX + orbitRadius * Math.cos(a);
          ty = CY + orbitRadius * Math.sin(a);
        } else {
          const a = tt * speed;
          const rv = orbitRadius + 20 * Math.sin(a * 2.3);
          tx = CX + rv * Math.cos(a) * 1.3;
          ty = CY + rv * Math.sin(a) * 0.7;
        }
        const txo = translationSymmetry ? 0 : 30 * Math.sin(tt * 0.5);
        tx += txo;
        const fade = 1 - i / trailLen;
        ctx.fillStyle = `rgba(74, 222, 128, ${fade * 0.4})`;
        ctx.beginPath();
        ctx.arc(tx, ty, 2 * fade, 0, 2 * Math.PI);
        ctx.fill();
      }

      // Particle
      const pGlow = ctx.createRadialGradient(px, py, 0, px, py, 18);
      pGlow.addColorStop(0, 'rgba(74, 222, 128, 0.6)');
      pGlow.addColorStop(1, 'rgba(74, 222, 128, 0)');
      ctx.fillStyle = pGlow;
      ctx.beginPath();
      ctx.arc(px, py, 18, 0, 2 * Math.PI);
      ctx.fill();
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, 2 * Math.PI);
      ctx.fill();

      // Velocity arrow
      const vLen = Math.hypot(vx, vy);
      const vnx = (vx / vLen) * 25;
      const vny = (vy / vLen) * 25;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + vnx, py + vny);
      ctx.stroke();

      // --- Charge meters (right side) ---
      const meterX = WIDTH - 150;
      const meterW = 120;
      const meterH = 14;

      // Angular momentum L = r x p
      const angMom = rotationSymmetry
        ? orbitRadius * orbitRadius * speed // constant
        : orbitRadius * orbitRadius * speed + 15 * Math.sin(time * 2.3); // fluctuating

      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '11px monospace';
      ctx.fillText('Angular momentum L', meterX, 40);

      const lNorm = Math.abs(angMom) / (orbitRadius * orbitRadius * speed * 1.3);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fillRect(meterX, 48, meterW, meterH);
      ctx.fillStyle = rotationSymmetry ? '#4ade80' : '#f43f5e';
      ctx.fillRect(meterX, 48, meterW * Math.min(lNorm, 1), meterH);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.strokeRect(meterX, 48, meterW, meterH);

      ctx.fillStyle = rotationSymmetry ? '#4ade80' : '#f43f5e';
      ctx.font = '10px monospace';
      ctx.fillText(rotationSymmetry ? 'CONSERVED' : 'FLUCTUATING', meterX, 78);

      // Linear momentum
      const linMom = translationSymmetry
        ? vLen // constant magnitude
        : vLen + 10 * Math.sin(time * 3.1);

      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '11px monospace';
      ctx.fillText('Linear momentum p', meterX, 110);

      const pNorm = Math.abs(linMom) / (vLen * 1.3 + 15);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.fillRect(meterX, 118, meterW, meterH);
      ctx.fillStyle = translationSymmetry ? '#4ade80' : '#f43f5e';
      ctx.fillRect(meterX, 118, meterW * Math.min(pNorm, 1), meterH);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.strokeRect(meterX, 118, meterW, meterH);

      ctx.fillStyle = translationSymmetry ? '#4ade80' : '#f43f5e';
      ctx.font = '10px monospace';
      ctx.fillText(translationSymmetry ? 'CONSERVED' : 'FLUCTUATING', meterX, 148);

      // Noether's theorem box
      ctx.fillStyle = 'rgba(244, 63, 94, 0.15)';
      ctx.fillRect(meterX - 10, 175, meterW + 20, 60);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.3)';
      ctx.strokeRect(meterX - 10, 175, meterW + 20, 60);
      ctx.fillStyle = '#f43f5e';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText("Noether's Theorem:", meterX, 195);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '10px sans-serif';
      ctx.fillText('Continuous symmetry', meterX, 212);
      ctx.fillText('\u2194 Conserved quantity', meterX, 226);

      // Title
      ctx.fillStyle = 'rgba(244, 63, 94, 0.9)';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText("Noether's Theorem", 16, 28);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.font = '12px sans-serif';
      ctx.fillText('Symmetry \u2192 Conservation law', 16, 48);

      animRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(animRef.current);
  }, [rotationSymmetry, translationSymmetry]);

  return (
    <div className="bg-gray-900 rounded-lg overflow-hidden">
      <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} className="w-full" />
      <div className="p-3 flex items-center gap-4 text-sm flex-wrap">
        <label className="flex items-center gap-2 text-gray-300">
          <input
            type="checkbox"
            checked={rotationSymmetry}
            onChange={(e) => setRotationSymmetry(e.target.checked)}
            className="rounded"
          />
          Rotation symmetry (L conserved)
        </label>
        <label className="flex items-center gap-2 text-gray-300">
          <input
            type="checkbox"
            checked={translationSymmetry}
            onChange={(e) => setTranslationSymmetry(e.target.checked)}
            className="rounded"
          />
          Translation symmetry (p conserved)
        </label>
      </div>
    </div>
  );
}
