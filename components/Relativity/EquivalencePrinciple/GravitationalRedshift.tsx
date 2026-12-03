'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * Gravitational Redshift visualization.
 * A tower/column with a photon wave climbing from bottom (near massive object)
 * to top (higher altitude). As the photon climbs, its wavelength stretches
 * (frequency decreases). Color transitions from blue → red.
 * Formula: Δf/f = -gh/c²
 */
export function GravitationalRedshift() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [gravity, setGravity] = useState(0.5); // 0..1 normalized

  const WIDTH = 700;
  const HEIGHT = 480;

  /** Convert a 0..1 fraction (bottom=0, top=1) into a wavelength-mapped color */
  const waveColor = useCallback(
    (frac: number, alpha: number = 1): string => {
      // frac=0 → bottom (high freq, blue/violet)   frac=1 → top (low freq, red)
      // Scale by gravity so stronger g means more dramatic shift
      const shift = frac * (0.3 + gravity * 0.7);
      const r = Math.min(255, Math.round(80 + 175 * shift));
      const g = Math.min(255, Math.round(80 + 60 * (1 - shift) * shift * 4));
      const b = Math.round(255 * (1 - shift));
      return `rgba(${r},${g},${b},${alpha})`;
    },
    [gravity]
  );

  const draw = useCallback(
    (time: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Background
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      // Title
      ctx.fillStyle = '#e5e7eb';
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Gravitational Redshift', WIDTH / 2, 24);

      ctx.fillStyle = '#9ca3af';
      ctx.font = '11px monospace';
      ctx.fillText(
        'Photons lose energy climbing out of a gravitational well',
        WIDTH / 2,
        42
      );

      // ── Tower geometry ──
      const towerLeft = 200;
      const towerW = 100;
      const towerTop = 70;
      const towerBot = 400;
      const towerH = towerBot - towerTop;

      // Tower background
      ctx.fillStyle = '#1a1a2e';
      ctx.fillRect(towerLeft, towerTop, towerW, towerH);

      // Tower outline
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.strokeRect(towerLeft, towerTop, towerW, towerH);

      // Ground / massive object beneath tower
      ctx.fillStyle = '#2d1810';
      ctx.fillRect(towerLeft - 60, towerBot, towerW + 120, 30);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(towerLeft - 60, towerBot, towerW + 120, 3);

      // Ground label
      ctx.fillStyle = '#fbbf24';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Massive Object (M)', towerLeft + towerW / 2, towerBot + 22);

      // "altitude" labels on the left
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      const nLabels = 5;
      for (let i = 0; i <= nLabels; i++) {
        const frac = i / nLabels;
        const y = towerBot - frac * towerH;
        // tick mark
        ctx.strokeStyle = '#4b5563';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(towerLeft - 4, y);
        ctx.lineTo(towerLeft, y);
        ctx.stroke();
        // height label
        ctx.fillStyle = '#6b7280';
        const hVal = (frac * 100 * (0.3 + gravity * 0.7)).toFixed(0);
        ctx.fillText(`h=${hVal}m`, towerLeft - 10, y + 4);
      }

      // ── Animated photon wave inside tower ──
      // The wave travels upward continuously; phase is driven by time
      const speed = 0.06; // pixels per ms equivalent
      const phase = (time * speed) % towerH;

      // Draw the wave: a sine wave whose wavelength increases with height
      const waveCenter = towerLeft + towerW / 2;
      const baseWavelength = 14; // wavelength at bottom in pixels
      const maxStretch = 1 + gravity * 3; // how much wavelength stretches at top

      // We draw many small segments from bottom to top
      ctx.lineWidth = 2.5;
      const steps = 400;
      for (let i = 0; i < steps; i++) {
        const frac = i / steps; // 0 = bottom, 1 = top
        const y = towerBot - frac * towerH;

        // Wavelength increases with height (gravitational redshift)
        const localWavelength = baseWavelength * (1 + (maxStretch - 1) * frac);
        const amplitude = 18 + frac * 8;

        // x offset via sine wave; phase gives continuous animation
        const waveArg = (2 * Math.PI * (frac * towerH + phase)) / localWavelength;
        const x = waveCenter + Math.sin(waveArg) * amplitude;

        // Next point
        const fracNext = (i + 1) / steps;
        const yNext = towerBot - fracNext * towerH;
        const localWavelengthNext =
          baseWavelength * (1 + (maxStretch - 1) * fracNext);
        const amplitudeNext = 18 + fracNext * 8;
        const waveArgNext =
          (2 * Math.PI * (fracNext * towerH + phase)) / localWavelengthNext;
        const xNext = waveCenter + Math.sin(waveArgNext) * amplitudeNext;

        ctx.strokeStyle = waveColor(frac, 0.9);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(xNext, yNext);
        ctx.stroke();
      }

      // Glow effect: draw a softer, wider duplicate
      ctx.lineWidth = 6;
      for (let i = 0; i < steps; i += 3) {
        const frac = i / steps;
        const y = towerBot - frac * towerH;
        const localWavelength = baseWavelength * (1 + (maxStretch - 1) * frac);
        const amplitude = 18 + frac * 8;
        const waveArg = (2 * Math.PI * (frac * towerH + phase)) / localWavelength;
        const x = waveCenter + Math.sin(waveArg) * amplitude;

        const fracNext = (i + 3) / steps;
        const yNext = towerBot - fracNext * towerH;
        const localWavelengthNext =
          baseWavelength * (1 + (maxStretch - 1) * fracNext);
        const amplitudeNext = 18 + fracNext * 8;
        const waveArgNext =
          (2 * Math.PI * (fracNext * towerH + phase)) / localWavelengthNext;
        const xNext = waveCenter + Math.sin(waveArgNext) * amplitudeNext;

        ctx.strokeStyle = waveColor(frac, 0.15);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(xNext, yNext);
        ctx.stroke();
      }

      // ── Frequency / wavelength annotations on the right ──
      const annotX = towerLeft + towerW + 30;
      const annotations = [
        { frac: 0.0, label: 'High f, short λ', sub: '(blue-shifted)' },
        { frac: 0.5, label: 'Medium f', sub: '' },
        { frac: 1.0, label: 'Low f, long λ', sub: '(red-shifted)' },
      ];

      for (const ann of annotations) {
        const y = towerBot - ann.frac * towerH;
        // Dashed line from tower to label
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(156,163,175,0.3)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(towerLeft + towerW + 2, y);
        ctx.lineTo(annotX - 4, y);
        ctx.stroke();
        ctx.setLineDash([]);

        // Color swatch
        ctx.fillStyle = waveColor(ann.frac);
        ctx.fillRect(annotX, y - 6, 12, 12);

        // Label
        ctx.fillStyle = '#d1d5db';
        ctx.font = '11px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(ann.label, annotX + 18, y + 1);
        if (ann.sub) {
          ctx.fillStyle = '#9ca3af';
          ctx.font = '9px monospace';
          ctx.fillText(ann.sub, annotX + 18, y + 13);
        }
      }

      // ── Formula panel ──
      const formulaX = 460;
      const formulaY = 140;
      ctx.fillStyle = 'rgba(15,23,42,0.85)';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(formulaX, formulaY, 210, 120, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Gravitational Redshift', formulaX + 105, formulaY + 22);

      ctx.fillStyle = '#e5e7eb';
      ctx.font = '14px monospace';
      ctx.fillText('\u0394f / f = -gh / c\u00B2', formulaX + 105, formulaY + 50);

      ctx.fillStyle = '#9ca3af';
      ctx.font = '10px monospace';
      ctx.fillText('g = gravitational accel.', formulaX + 105, formulaY + 72);
      ctx.fillText('h = height difference', formulaX + 105, formulaY + 86);
      ctx.fillText('c = speed of light', formulaX + 105, formulaY + 100);

      // ── Computed values readout ──
      const readoutY = 290;
      const gVal = (9.8 * (0.2 + gravity * 1.6)).toFixed(1);
      const hVal = (100 * (0.3 + gravity * 0.7)).toFixed(0);
      const c = 3e8;
      const dfOverF = (
        (parseFloat(gVal) * parseFloat(hVal)) /
        (c * c)
      ).toExponential(2);

      ctx.fillStyle = 'rgba(15,23,42,0.85)';
      ctx.strokeStyle = '#4b5563';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(formulaX, readoutY, 210, 80, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('Current Values', formulaX + 105, readoutY + 18);

      ctx.fillStyle = '#d1d5db';
      ctx.font = '11px monospace';
      ctx.fillText(`g = ${gVal} m/s\u00B2`, formulaX + 105, readoutY + 36);
      ctx.fillText(`h = ${hVal} m`, formulaX + 105, readoutY + 52);
      ctx.fillStyle = '#fbbf24';
      ctx.fillText(`\u0394f/f = ${dfOverF}`, formulaX + 105, readoutY + 68);

      // ── Bottom note ──
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        'Photons climbing out of a gravity well lose energy \u2192 frequency decreases, wavelength increases',
        WIDTH / 2,
        HEIGHT - 12
      );
    },
    [gravity, waveColor]
  );

  // Animation loop
  useEffect(() => {
    let running = true;
    const animate = (time: number) => {
      if (!running) return;
      draw(time);
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
    return () => {
      running = false;
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [draw]);

  return (
    <div className="w-full bg-gray-900 rounded-lg p-4">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full rounded-md"
        style={{ maxWidth: WIDTH }}
      />

      <div className="flex flex-wrap items-center gap-4 mt-3">
        <label className="flex items-center gap-2 text-xs font-mono text-gray-400">
          Gravity Strength
          <RangeInput
            min={0}
            max={1}
            step={0.01}
            value={gravity}
            onChange={(e) => setGravity(parseFloat(e.target.value))}
            className="w-36"
          />
          <span className="text-amber-400 w-16 text-right">
            {(9.8 * (0.2 + gravity * 1.6)).toFixed(1)} m/s²
          </span>
        </label>
      </div>
    </div>
  );
}
