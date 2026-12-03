'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Interactive wave function |ψ(x)|² visualizer.
 * Shows the real part, imaginary part, and probability density of a quantum state.
 * Supports particle-in-a-box energy levels and Gaussian wave packets.
 */
export function WaveFunctionVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [mode, setMode] = useState<'box' | 'gaussian'>('box');
  const [energyLevel, setEnergyLevel] = useState(1);
  const [showReal, setShowReal] = useState(true);
  const [showImag, setShowImag] = useState(true);
  const [showProb, setShowProb] = useState(true);
  const [animate, setAnimate] = useState(true);
  const [gaussianK, setGaussianK] = useState(8);

  const WIDTH = 700;
  const HEIGHT = 320;
  const MARGIN = 40;
  const PLOT_W = WIDTH - 2 * MARGIN;
  const PLOT_H = HEIGHT - 2 * MARGIN;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(MARGIN, MARGIN);
    ctx.lineTo(MARGIN, HEIGHT - MARGIN);
    ctx.lineTo(WIDTH - MARGIN, HEIGHT - MARGIN);
    ctx.stroke();

    // Zero line
    const zeroY = MARGIN + PLOT_H / 2;
    ctx.strokeStyle = '#1e293b';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(MARGIN, zeroY);
    ctx.lineTo(WIDTH - MARGIN, zeroY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Axis labels
    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText('x', WIDTH - MARGIN + 5, HEIGHT - MARGIN + 4);
    ctx.fillText('ψ', MARGIN - 15, MARGIN - 5);

    // Compute wave function
    const numPoints = PLOT_W;
    const realPart = new Float64Array(numPoints);
    const imagPart = new Float64Array(numPoints);
    const probDensity = new Float64Array(numPoints);

    for (let i = 0; i < numPoints; i++) {
      const x = i / numPoints; // [0, 1]

      if (mode === 'box') {
        const n = energyLevel;
        const omega = n * n * Math.PI * Math.PI; // Energy ∝ n²
        const spatial = Math.sqrt(2) * Math.sin(n * Math.PI * x);
        realPart[i] = spatial * Math.cos(-omega * t * 0.02);
        imagPart[i] = spatial * Math.sin(-omega * t * 0.02);
        probDensity[i] = spatial * spatial; // |ψ|² is time-independent for energy eigenstates
      } else {
        // Gaussian wave packet
        const x0 = 0.5;
        const sigma = 0.08;
        const k = gaussianK * Math.PI;
        const xc = x - x0;
        const envelope = Math.exp(-(xc * xc) / (2 * sigma * sigma));
        realPart[i] = envelope * Math.cos(k * x - k * k * t * 0.005);
        imagPart[i] = envelope * Math.sin(k * x - k * k * t * 0.005);
        probDensity[i] = envelope * envelope;
      }
    }

    // Draw probability density (filled)
    if (showProb) {
      const maxProb = Math.max(...probDensity) || 1;
      ctx.fillStyle = 'rgba(34, 211, 238, 0.15)';
      ctx.beginPath();
      ctx.moveTo(MARGIN, zeroY);
      for (let i = 0; i < numPoints; i++) {
        const x = MARGIN + i;
        const y = zeroY - (probDensity[i] / maxProb) * (PLOT_H / 2 - 10);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(MARGIN + numPoints, zeroY);
      ctx.closePath();
      ctx.fill();

      // Probability density line
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < numPoints; i++) {
        const x = MARGIN + i;
        const y = zeroY - (probDensity[i] / maxProb) * (PLOT_H / 2 - 10);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Find max amplitude for scaling
    const maxAmp = Math.max(
      Math.max(...realPart.map(Math.abs)),
      Math.max(...imagPart.map(Math.abs)),
      1
    );

    // Draw real part
    if (showReal) {
      ctx.strokeStyle = '#818cf8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < numPoints; i++) {
        const x = MARGIN + i;
        const y = zeroY - (realPart[i] / maxAmp) * (PLOT_H / 2 - 10);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Draw imaginary part
    if (showImag) {
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < numPoints; i++) {
        const x = MARGIN + i;
        const y = zeroY - (imagPart[i] / maxAmp) * (PLOT_H / 2 - 10);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Legend
    const legendX = WIDTH - MARGIN - 160;
    const legendY = MARGIN + 10;

    if (showReal) {
      ctx.fillStyle = '#818cf8';
      ctx.fillRect(legendX, legendY, 12, 3);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px monospace';
      ctx.fillText('Re(ψ)', legendX + 16, legendY + 4);
    }
    if (showImag) {
      ctx.fillStyle = '#f472b6';
      ctx.fillRect(legendX, legendY + 14, 12, 3);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('Im(ψ)', legendX + 16, legendY + 18);
    }
    if (showProb) {
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(legendX, legendY + 28, 12, 3);
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('|ψ|²', legendX + 16, legendY + 32);
    }

    // Wall indicators for box
    if (mode === 'box') {
      ctx.fillStyle = '#475569';
      ctx.fillRect(MARGIN - 2, MARGIN, 4, PLOT_H);
      ctx.fillRect(WIDTH - MARGIN - 2, MARGIN, 4, PLOT_H);
      ctx.fillStyle = '#64748b';
      ctx.font = '10px monospace';
      ctx.fillText('V=∞', MARGIN - 15, HEIGHT - MARGIN + 15);
      ctx.fillText('V=∞', WIDTH - MARGIN - 10, HEIGHT - MARGIN + 15);
    }
  }, [mode, energyLevel, showReal, showImag, showProb, gaussianK, PLOT_H, PLOT_W]);

  // Animation loop
  useEffect(() => {
    const loop = () => {
      if (animate) {
        timeRef.current += 1;
      }
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw, animate]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-border space-y-4">
        {/* Mode toggle and animation */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <ToggleButton
              pressed={mode === 'box'}
              onPressedChange={() => setMode('box')}
              size="default"
            >
              Particle in Box
            </ToggleButton>
            <ToggleButton
              pressed={mode === 'gaussian'}
              onPressedChange={() => setMode('gaussian')}
              size="default"
            >
              Wave Packet
            </ToggleButton>
          </div>

          <ToggleButton
            pressed={animate}
            onPressedChange={() => setAnimate(!animate)}
            size="default"
          >
            Time Evolution: {animate ? 'ON' : 'OFF'}
          </ToggleButton>

          {/* Component toggles */}
          <div className="flex items-center gap-2 ml-auto">
            <ToggleButton
              pressed={showReal}
              onPressedChange={() => setShowReal(!showReal)}
              tone="indigo"
            >
              Re(ψ)
            </ToggleButton>
            <ToggleButton
              pressed={showImag}
              onPressedChange={() => setShowImag(!showImag)}
              tone="fuchsia"
            >
              Im(ψ)
            </ToggleButton>
            <ToggleButton pressed={showProb} onPressedChange={() => setShowProb(!showProb)}>
              |ψ|²
            </ToggleButton>
          </div>
        </div>

        {/* Parameter slider */}
        <div>
          {mode === 'box' ? (
            <div>
              <label className="block text-sm font-medium text-foreground/80 mb-1">
                Energy Level n = {energyLevel}
              </label>
              <RangeInput
                min={1}
                max={8}
                value={energyLevel}
                onChange={(e) => setEnergyLevel(Number(e.target.value))}
                className="w-full"
              />
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-foreground/80 mb-1">
                Momentum k = {gaussianK}π
              </label>
              <RangeInput
                min={2}
                max={20}
                value={gaussianK}
                onChange={(e) => setGaussianK(Number(e.target.value))}
                className="w-full"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
