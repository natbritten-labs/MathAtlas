'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Complex probability amplitudes visualization.
 * Shows how quantum probabilities come from the SQUARED MAGNITUDE of complex numbers.
 * Demonstrates interference: amplitudes add as complex numbers, then get squared.
 */
export function ProbabilityAmplitudes() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [amp1Mag, setAmp1Mag] = useState(0.6);
  const [amp1Phase, setAmp1Phase] = useState(0);
  const [amp2Mag, setAmp2Mag] = useState(0.5);
  const [amp2Phase, setAmp2Phase] = useState(Math.PI / 3);
  const [showSum, setShowSum] = useState(true);
  const [animate, setAnimate] = useState(false);

  const WIDTH = 700;
  const HEIGHT = 360;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const currentPhase2 = animate ? amp2Phase + t * 0.02 : amp2Phase;

    // Complex amplitude components
    const a1Re = amp1Mag * Math.cos(amp1Phase);
    const a1Im = amp1Mag * Math.sin(amp1Phase);
    const a2Re = amp2Mag * Math.cos(currentPhase2);
    const a2Im = amp2Mag * Math.sin(currentPhase2);

    // Sum
    const sumRe = a1Re + a2Re;
    const sumIm = a1Im + a2Im;
    const sumMag = Math.sqrt(sumRe * sumRe + sumIm * sumIm);
    const probability = sumMag * sumMag;

    // ---- Complex plane ----
    const planeX = 180;
    const planeY = 170;
    const planeR = 120;

    // Background circle
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(planeX, planeY, planeR, 0, Math.PI * 2);
    ctx.stroke();

    // Unit circle reference
    ctx.strokeStyle = '#1e293b';
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(planeX, planeY, planeR * 0.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Axes
    ctx.strokeStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(planeX - planeR - 10, planeY);
    ctx.lineTo(planeX + planeR + 10, planeY);
    ctx.moveTo(planeX, planeY - planeR - 10);
    ctx.lineTo(planeX, planeY + planeR + 10);
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Re', planeX + planeR + 15, planeY - 5);
    ctx.fillText('Im', planeX + 10, planeY - planeR - 5);

    const scale = planeR * 0.8; // Scale factor for amplitudes

    // Draw amplitude 1 arrow
    const a1px = planeX + a1Re * scale;
    const a1py = planeY - a1Im * scale;

    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(planeX, planeY);
    ctx.lineTo(a1px, a1py);
    ctx.stroke();

    // Arrowhead
    const a1Angle = Math.atan2(-a1Im, a1Re);
    ctx.fillStyle = '#818cf8';
    ctx.beginPath();
    ctx.moveTo(a1px, a1py);
    ctx.lineTo(
      a1px - 8 * Math.cos(a1Angle - 0.3),
      a1py + 8 * Math.sin(a1Angle - 0.3)
    );
    ctx.lineTo(
      a1px - 8 * Math.cos(a1Angle + 0.3),
      a1py + 8 * Math.sin(a1Angle + 0.3)
    );
    ctx.fill();

    ctx.fillStyle = '#818cf8';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('α₁', a1px + 12, a1py - 8);

    // Draw amplitude 2 arrow
    const a2px = planeX + a2Re * scale;
    const a2py = planeY - a2Im * scale;

    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(planeX, planeY);
    ctx.lineTo(a2px, a2py);
    ctx.stroke();

    const a2Angle = Math.atan2(-a2Im, a2Re);
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.moveTo(a2px, a2py);
    ctx.lineTo(
      a2px - 8 * Math.cos(a2Angle - 0.3),
      a2py + 8 * Math.sin(a2Angle - 0.3)
    );
    ctx.lineTo(
      a2px - 8 * Math.cos(a2Angle + 0.3),
      a2py + 8 * Math.sin(a2Angle + 0.3)
    );
    ctx.fill();

    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 12px monospace';
    ctx.fillText('α₂', a2px + 12, a2py - 8);

    // Draw sum arrow (tip-to-tail from amp1)
    if (showSum) {
      // Dashed line showing amp2 translated to tip of amp1
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.3)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(a1px, a1py);
      ctx.lineTo(a1px + a2Re * scale, a1py - a2Im * scale);
      ctx.stroke();
      ctx.setLineDash([]);

      // Sum vector
      const sumPx = planeX + sumRe * scale;
      const sumPy = planeY - sumIm * scale;

      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(planeX, planeY);
      ctx.lineTo(sumPx, sumPy);
      ctx.stroke();

      const sumAngle = Math.atan2(-sumIm, sumRe);
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.moveTo(sumPx, sumPy);
      ctx.lineTo(
        sumPx - 8 * Math.cos(sumAngle - 0.3),
        sumPy + 8 * Math.sin(sumAngle - 0.3)
      );
      ctx.lineTo(
        sumPx - 8 * Math.cos(sumAngle + 0.3),
        sumPy + 8 * Math.sin(sumAngle + 0.3)
      );
      ctx.fill();

      ctx.font = 'bold 12px monospace';
      ctx.fillText('α₁+α₂', sumPx + 12, sumPy - 8);
    }

    // ---- Right panel: Info ----
    const infoX = 370;

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Amplitude Addition:', infoX, 30);

    // Amplitude 1
    ctx.fillStyle = '#818cf8';
    ctx.font = '11px monospace';
    ctx.fillText(`α₁ = ${a1Re.toFixed(3)} + ${a1Im.toFixed(3)}i`, infoX, 55);
    ctx.fillText(`|α₁| = ${amp1Mag.toFixed(3)}`, infoX + 200, 55);

    // Amplitude 2
    ctx.fillStyle = '#22d3ee';
    ctx.fillText(`α₂ = ${a2Re.toFixed(3)} + ${a2Im.toFixed(3)}i`, infoX, 75);
    ctx.fillText(`|α₂| = ${amp2Mag.toFixed(3)}`, infoX + 200, 75);

    // Sum
    ctx.fillStyle = '#4ade80';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(`α₁+α₂ = ${sumRe.toFixed(3)} + ${sumIm.toFixed(3)}i`, infoX, 105);
    ctx.fillText(`|α₁+α₂| = ${sumMag.toFixed(3)}`, infoX + 200, 105);

    // Probability
    ctx.fillStyle = '#f59e0b';
    ctx.font = 'bold 13px monospace';
    ctx.fillText(`P = |α₁+α₂|² = ${probability.toFixed(4)}`, infoX, 135);

    // Key point: NOT just adding probabilities
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.fillText(`|α₁|² + |α₂|² = ${(amp1Mag ** 2 + amp2Mag ** 2).toFixed(4)}`, infoX, 160);
    ctx.fillText(`|α₁+α₂|²     = ${probability.toFixed(4)}`, infoX, 175);

    const diff = probability - (amp1Mag ** 2 + amp2Mag ** 2);
    ctx.fillStyle = diff > 0 ? '#4ade80' : diff < -0.001 ? '#f87171' : '#94a3b8';
    ctx.font = 'bold 10px monospace';
    ctx.fillText(
      diff > 0.001
        ? `↑ Constructive interference (+${diff.toFixed(4)})`
        : diff < -0.001
        ? `↓ Destructive interference (${diff.toFixed(4)})`
        : '= No interference (relative phase ±90°)',
      infoX,
      195
    );

    // ---- Probability bar visualization ----
    const barY = 230;
    const barW = 280;
    const barH = 25;

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Classical (no interference):', infoX, barY - 5);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(infoX, barY, barW, barH);
    const classicalP = Math.min(1, amp1Mag ** 2 + amp2Mag ** 2);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(infoX, barY, barW * classicalP, barH);

    ctx.fillStyle = '#94a3b8';
    ctx.fillText('Quantum (with interference):', infoX, barY + barH + 18);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(infoX, barY + barH + 22, barW, barH);
    const quantumP = Math.min(1, probability);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(infoX, barY + barH + 22, barW * quantumP, barH);

    // Labels
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${(classicalP * 100).toFixed(1)}%`, infoX + barW + 45, barY + 16);
    ctx.fillText(`${(quantumP * 100).toFixed(1)}%`, infoX + barW + 45, barY + barH + 38);
  }, [amp1Mag, amp1Phase, amp2Mag, amp2Phase, showSum, animate]);

  // Animation loop
  useEffect(() => {
    const loop = () => {
      if (animate) timeRef.current += 1;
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
        <div className="flex flex-wrap items-center gap-3">
          <ToggleButton
            pressed={showSum}
            onPressedChange={() => setShowSum(!showSum)}
            tone="emerald"
            size="default"
          >
            Show Sum
          </ToggleButton>
          <ToggleButton
            pressed={animate}
            onPressedChange={() => setAnimate(!animate)}
            size="default"
          >
            Rotate α₂: {animate ? 'ON' : 'OFF'}
          </ToggleButton>

          {/* Presets */}
          <span className="text-sm text-gray-500 ml-auto">Presets:</span>
          <ActionButton
            onClick={() => { setAmp1Mag(0.6); setAmp1Phase(0); setAmp2Mag(0.6); setAmp2Phase(0); setAnimate(false); }}
          >
            Constructive
          </ActionButton>
          <ActionButton
            onClick={() => { setAmp1Mag(0.6); setAmp1Phase(0); setAmp2Mag(0.6); setAmp2Phase(Math.PI); setAnimate(false); }}
          >
            Destructive
          </ActionButton>
          <ActionButton
            onClick={() => { setAmp1Mag(0.7); setAmp1Phase(0); setAmp2Mag(0.7); setAmp2Phase(Math.PI / 2); setAnimate(false); }}
          >
            Partial
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-indigo-400 mb-1">|α₁|: {amp1Mag.toFixed(2)}</label>
            <RangeInput
              min={0}
              max={1}
              step={0.01}
              value={amp1Mag}
              onChange={(e) => setAmp1Mag(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-indigo-400 mb-1">φ₁: {(amp1Phase / Math.PI).toFixed(2)}π</label>
            <RangeInput
              min={0}
              max={2 * Math.PI}
              step={0.01}
              value={amp1Phase}
              onChange={(e) => setAmp1Phase(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-cyan-400 mb-1">|α₂|: {amp2Mag.toFixed(2)}</label>
            <RangeInput
              min={0}
              max={1}
              step={0.01}
              value={amp2Mag}
              onChange={(e) => setAmp2Mag(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-cyan-400 mb-1">φ₂: {(amp2Phase / Math.PI).toFixed(2)}π</label>
            <RangeInput
              min={0}
              max={2 * Math.PI}
              step={0.01}
              value={amp2Phase}
              onChange={(e) => setAmp2Phase(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
