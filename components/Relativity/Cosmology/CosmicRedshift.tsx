'use client';

import React, { useRef, useEffect, useState } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

export function CosmicRedshift() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [expansionRate, setExpansionRate] = useState(0.5);
  const animRef = useRef({ time: 0, running: true });

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
    };
    resize();
    window.addEventListener('resize', resize);

    const state = animRef.current;
    state.running = true;

    let animId: number;

    const draw = () => {
      if (!state.running) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const W = canvas.width;
      const H = canvas.height;
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = W / dpr;
      const h = H / dpr;

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, w, h);

      const t = state.time;
      const rate = expansionRate;

      // The photon travels from left (emission) to right (observation)
      // As it travels, space expands stretching the wavelength
      const emitX = 60;
      const obsX = w - 60;
      const midY = h * 0.45;

      // Photon position cycles from emitX to obsX
      const travelDuration = 6; // seconds for one trip
      const cycle = (t % travelDuration) / travelDuration;
      const photonX = emitX + cycle * (obsX - emitX);

      // Scale factor grows with expansion rate over the journey
      // a(t) = 1 + rate * progress
      const scaleFactor = 1 + rate * cycle * 2;
      const z = scaleFactor - 1;

      // Base wavelength at emission
      const baseWavelength = 20;

      // Draw expanding space grid lines
      const nGridLines = 20;
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= nGridLines; i++) {
        const baseX = emitX + (i / nGridLines) * (obsX - emitX);
        // Grid lines spread apart as space expands
        const centerX = (emitX + obsX) / 2;
        const expandedX = centerX + (baseX - centerX) * (1 + rate * cycle * 0.5);
        ctx.beginPath();
        ctx.moveTo(expandedX, midY - 60);
        ctx.lineTo(expandedX, midY + 60);
        ctx.stroke();
      }

      // Draw photon wave - wavelength stretches as photon travels further
      const waveSegments = 200;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i <= waveSegments; i++) {
        const frac = i / waveSegments;
        const x = emitX + frac * (photonX - emitX);
        if (x > photonX || x < emitX) continue;

        // Local stretch at this position in the wave
        const localProgress = frac * cycle;
        const localScale = 1 + rate * localProgress * 2;
        const localWavelength = baseWavelength * localScale;
        const amplitude = 15;

        const phase = ((x - emitX) / localWavelength) * Math.PI * 2 - t * 4;
        const y = midY + Math.sin(phase) * amplitude;

        // Color transitions from blue (short wavelength) to red (stretched)
        const colorMix = Math.min(1, (localScale - 1) / (rate * 2));
        const r = Math.round(80 + 175 * colorMix);
        const g = Math.round(80 + 80 * (1 - colorMix));
        const b = Math.round(255 * (1 - colorMix) + 40 * colorMix);

        ctx.strokeStyle = `rgb(${r},${g},${b})`;
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x, y);
        }
      }
      ctx.stroke();

      // Photon head glow
      const glowMix = Math.min(1, z / (rate * 2));
      const glowR = Math.round(80 + 175 * glowMix);
      const glowB = Math.round(255 * (1 - glowMix));
      const gradient = ctx.createRadialGradient(photonX, midY, 0, photonX, midY, 20);
      gradient.addColorStop(0, `rgba(${glowR},160,${glowB},0.6)`);
      gradient.addColorStop(1, 'transparent');
      ctx.fillStyle = gradient;
      ctx.fillRect(photonX - 20, midY - 20, 40, 40);

      // Emitter label
      ctx.fillStyle = '#60a5fa';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Emission', emitX, midY + 90);
      ctx.font = '10px sans-serif';
      ctx.fillStyle = '#93c5fd';
      ctx.fillText('(short wavelength)', emitX, midY + 104);

      // Emission wavelength indicator
      ctx.strokeStyle = '#60a5fa';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const sx = emitX - 30 + i * baseWavelength;
        for (let j = 0; j <= 20; j++) {
          const frac = j / 20;
          const px = sx + frac * baseWavelength;
          const py = midY + 130 + Math.sin(frac * Math.PI * 2) * 10;
          if (j === 0 && i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.fillStyle = '#60a5fa';
      ctx.font = '10px sans-serif';
      fillMathText(ctx, '\u03bb_emit', emitX, midY + 155);

      // Observer label
      ctx.fillStyle = '#f87171';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Observation', obsX, midY + 90);
      ctx.font = '10px sans-serif';
      ctx.fillStyle = '#fca5a5';
      ctx.fillText('(stretched wavelength)', obsX, midY + 104);

      // Observed wavelength indicator
      const obsWavelength = baseWavelength * (1 + rate * 2);
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 2; i++) {
        const sx = obsX - obsWavelength + i * obsWavelength;
        for (let j = 0; j <= 20; j++) {
          const frac = j / 20;
          const px = sx + frac * obsWavelength;
          const py = midY + 130 + Math.sin(frac * Math.PI * 2) * 10;
          if (j === 0 && i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      ctx.fillStyle = '#f87171';
      ctx.font = '10px sans-serif';
      fillMathText(ctx, '\u03bb_obs', obsX, midY + 155);

      // Arrow showing expansion
      ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      ctx.lineWidth = 1;
      const arrowY = midY - 70;
      ctx.beginPath();
      ctx.moveTo(emitX + 30, arrowY);
      ctx.lineTo(obsX - 30, arrowY);
      ctx.stroke();
      // Arrowheads
      ctx.beginPath();
      ctx.moveTo(emitX + 30, arrowY);
      ctx.lineTo(emitX + 40, arrowY - 4);
      ctx.lineTo(emitX + 40, arrowY + 4);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(obsX - 30, arrowY);
      ctx.lineTo(obsX - 40, arrowY - 4);
      ctx.lineTo(obsX - 40, arrowY + 4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Space is expanding', (emitX + obsX) / 2, arrowY - 8);

      // Info display
      ctx.fillStyle = '#f59e0b';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('Cosmic Redshift', 16, 24);

      // Redshift value
      const infoX = w / 2;
      const infoY = 24;
      ctx.textAlign = 'center';
      ctx.font = 'bold 16px monospace';
      ctx.fillStyle = '#f59e0b';
      ctx.fillText(`z = ${z.toFixed(3)}`, infoX, infoY);

      ctx.font = '11px sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      fillMathText(ctx, `z = \u03bb_obs / \u03bb_emit \u2212 1 = a(t_obs) / a(t_emit) \u2212 1`, infoX, infoY + 18);

      // Scale factor
      ctx.textAlign = 'right';
      ctx.font = '12px monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillText(`a = ${scaleFactor.toFixed(3)}`, w - 16, 24);

      state.time += 1 / 60;
      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      state.running = false;
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [expansionRate]);

  return (
    <div className="w-full space-y-3">
      <div ref={containerRef} className="relative w-full h-[420px] bg-gray-900 rounded-lg overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0" />
      </div>
      <div className="flex items-center gap-4 px-1">
        <label className="text-xs text-gray-400 whitespace-nowrap">Expansion Rate</label>
        <RangeInput
          min={0.05}
          max={1.5}
          step={0.05}
          value={expansionRate}
          onChange={(e) => setExpansionRate(parseFloat(e.target.value))}
          className="flex-1"
        />
        <span className="text-xs text-amber-400 font-mono w-12 text-right">{expansionRate.toFixed(2)}</span>
      </div>
      <p className="text-xs text-gray-500">
        As space expands, photon wavelengths stretch (redshift). Higher z means more expansion since emission.
      </p>
    </div>
  );
}
