'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * Fourier Basis States visualizer.
 * Shows QFT basis states as clock-like phase patterns.
 * Each basis state |k⟩ in the Fourier basis has amplitudes with evenly spaced phases.
 */

export function FourierBasisStates() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [numQubits, setNumQubits] = useState(3);
  const [selectedK, setSelectedK] = useState(0);

  const WIDTH = 700;
  const HEIGHT = 400;

  const N = 1 << numQubits;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;
    timeRef.current += 0.02;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // ---- Title ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Fourier Basis States', 30, 25);

    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    fillMathText(ctx, `QFT|${selectedK}⟩ = 1/√${N} · Σⱼ ω^(${selectedK}·j)|j⟩   where ω = e^(2πi/${N})`,
      30, 45
    );

    // ---- Phase clock array ----
    // Show the amplitude of each computational basis state as a phase arrow on a unit circle
    const clockR = Math.min(30, (WIDTH - 80) / (N * 2) - 2);
    const clockY = 95;
    const clockSpacing = Math.min(80, (WIDTH - 60) / N);
    const clockStartX = 30 + clockSpacing / 2;

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Amplitudes of QFT|${selectedK}⟩ (each circle = one basis state):`, 30, 65);

    for (let j = 0; j < N; j++) {
      const cx = clockStartX + j * clockSpacing;
      const cy = clockY + clockR + 5;

      // Phase: ω^(k*j) = e^(2πi·k·j/N)
      const phase = (2 * Math.PI * selectedK * j) / N;

      // Unit circle
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, clockR, 0, Math.PI * 2);
      ctx.stroke();

      // Phase arrow (animated rotation for visual effect)
      const animPhase = phase + (t * 0.5 * selectedK) / N;
      const arrowX = cx + clockR * 0.85 * Math.cos(animPhase);
      const arrowY = cy - clockR * 0.85 * Math.sin(animPhase);

      const hue = ((phase / (2 * Math.PI)) * 360 + 360) % 360;
      ctx.strokeStyle = `hsl(${hue}, 80%, 60%)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(arrowX, arrowY);
      ctx.stroke();

      // Arrow tip dot
      ctx.fillStyle = `hsl(${hue}, 80%, 60%)`;
      ctx.beginPath();
      ctx.arc(arrowX, arrowY, 3, 0, Math.PI * 2);
      ctx.fill();

      // Label
      ctx.fillStyle = '#94a3b8';
      ctx.font = '8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`|${j}⟩`, cx, cy + clockR + 14);

      // Phase value
      ctx.fillStyle = '#475569';
      ctx.font = '7px monospace';
      const phaseFrac = (selectedK * j) % N;
      ctx.fillText(`${phaseFrac}/${N}·2π`, cx, cy + clockR + 24);
    }

    // ---- Phase pattern visualization ----
    const patY = clockY + clockR * 2 + 55;

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Phase Pattern (unwrapped):', 30, patY);

    // Draw phases as a wave
    const waveX = 50;
    const waveW = WIDTH - 100;
    const waveH = 60;
    const waveY = patY + 20 + waveH / 2;

    // Background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(waveX, patY + 20, waveW, waveH);

    // Zero line
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(waveX, waveY);
    ctx.lineTo(waveX + waveW, waveY);
    ctx.stroke();

    // Real part (cos)
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let px = 0; px <= waveW; px++) {
      const j = (px / waveW) * (N - 1);
      const phase = (2 * Math.PI * selectedK * j) / N;
      const y = waveY - (waveH / 2 - 4) * Math.cos(phase);
      if (px === 0) ctx.moveTo(waveX + px, y);
      else ctx.lineTo(waveX + px, y);
    }
    ctx.stroke();

    // Imaginary part (sin)
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let px = 0; px <= waveW; px++) {
      const j = (px / waveW) * (N - 1);
      const phase = (2 * Math.PI * selectedK * j) / N;
      const y = waveY - (waveH / 2 - 4) * Math.sin(phase);
      if (px === 0) ctx.moveTo(waveX + px, y);
      else ctx.lineTo(waveX + px, y);
    }
    ctx.stroke();

    // Sample dots
    for (let j = 0; j < N; j++) {
      const px = waveX + (j / (N - 1)) * waveW;
      const phase = (2 * Math.PI * selectedK * j) / N;
      const realY = waveY - (waveH / 2 - 4) * Math.cos(phase);
      const imagY = waveY - (waveH / 2 - 4) * Math.sin(phase);

      ctx.fillStyle = '#818cf8';
      ctx.beginPath();
      ctx.arc(px, realY, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(px, imagY, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Legend
    ctx.fillStyle = '#818cf8';
    ctx.font = '9px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('■ Real (cos)', waveX, patY + 20 + waveH + 14);
    ctx.fillStyle = '#22d3ee';
    ctx.fillText('■ Imag (sin)', waveX + 100, patY + 20 + waveH + 14);

    ctx.fillStyle = '#475569';
    ctx.fillText(`Frequency: k = ${selectedK} cycles over ${N} states`, waveX + 230, patY + 20 + waveH + 14);

    // ---- All basis states overview ----
    const overviewY = patY + 20 + waveH + 35;

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('All Fourier Basis States (click below to select):', 30, overviewY);

    const miniR = 12;
    const miniSpacing = Math.min(80, (WIDTH - 60) / N);
    const miniStartX = 30 + miniSpacing / 2;

    for (let k = 0; k < N; k++) {
      const mx = miniStartX + k * miniSpacing;
      const my = overviewY + 25;
      const isSelected = k === selectedK;

      // Draw mini phase pattern: show N/4 sample arrows
      ctx.strokeStyle = isSelected ? '#22d3ee' : '#1e293b';
      ctx.lineWidth = isSelected ? 2 : 1;
      ctx.beginPath();
      ctx.arc(mx, my, miniR, 0, Math.PI * 2);
      ctx.stroke();

      if (isSelected) {
        ctx.fillStyle = '#22d3ee15';
        ctx.beginPath();
        ctx.arc(mx, my, miniR + 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw a few phase arrows inside
      const numArrows = Math.min(N, 4);
      for (let j = 0; j < numArrows; j++) {
        const phase = (2 * Math.PI * k * j) / N;
        const ax = mx + (miniR - 3) * Math.cos(phase);
        const ay = my - (miniR - 3) * Math.sin(phase);

        const hue = ((phase / (2 * Math.PI)) * 360 + 360) % 360;
        ctx.strokeStyle = isSelected ? `hsl(${hue}, 80%, 60%)` : '#47556988';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(ax, ay);
        ctx.stroke();
      }

      // Label
      ctx.fillStyle = isSelected ? '#22d3ee' : '#475569';
      ctx.font = isSelected ? 'bold 9px monospace' : '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`k=${k}`, mx, my + miniR + 12);
    }

    // ---- Key formula ----
    ctx.fillStyle = '#475569';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      'QFT maps computational basis → frequency basis. Higher k = faster phase oscillation.',
      WIDTH / 2, HEIGHT - 10
    );
  }, [selectedK, N]);

  useEffect(() => {
    const loop = () => {
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    animRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animRef.current);
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full"
        style={{ maxWidth: WIDTH }}
      />

      <div className="p-4 border-t border-border space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm text-muted-foreground">Qubits:</span>
          {[2, 3, 4].map((n) => (
            <ToggleButton
              pressed={numQubits === n}
              onPressedChange={() => { setNumQubits(n); setSelectedK(0); }}
              key={n}
              className="font-mono"
            >
              {n} ({1 << n} states)
            </ToggleButton>
          ))}

          <span className="text-sm text-muted-foreground ml-4">Frequency k:</span>
          {Array.from({ length: N }, (_, k) => (
            <ToggleButton
              pressed={selectedK === k}
              onPressedChange={() => setSelectedK(k)}
              key={k}
              className="font-mono"
            >
              {k}
            </ToggleButton>
          ))}
        </div>
      </div>
    </div>
  );
}
