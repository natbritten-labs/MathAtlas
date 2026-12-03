'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * Quantum teleportation protocol step-by-step visualization.
 * Alice teleports an unknown qubit state to Bob using
 * one entangled pair + two classical bits.
 */

type Step = 0 | 1 | 2 | 3 | 4;

export function TeleportationProtocol() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [step, setStep] = useState<Step>(0);
  const [stateTheta] = useState(() => Math.PI / 3 + Math.random() * Math.PI / 3);
  const [measureResult, setMeasureResult] = useState<{ m1: 0 | 1; m2: 0 | 1 } | null>(null);

  const WIDTH = 700;
  const HEIGHT = 400;

  const stepLabels = [
    'Initial Setup',
    'Alice applies CNOT',
    'Alice applies Hadamard & Measures',
    'Alice sends classical bits to Bob',
    'Bob applies corrections → Teleported!',
  ];

  const stepDescriptions = [
    'Alice has an unknown qubit |ψ⟩ she wants to send to Bob. They share an entangled Bell pair |Φ⁺⟩.',
    'Alice applies a CNOT gate: her unknown qubit controls her half of the Bell pair.',
    'Alice applies Hadamard to her qubit and measures both qubits, getting two classical bits (m₁, m₂).',
    'Alice sends her two measurement results to Bob through a classical channel (phone, email, etc.).',
    'Bob applies X^m₂ then Z^m₁ to his qubit. His qubit is now in state |ψ⟩ — teleportation complete!',
  ];

  const nextStep = useCallback(() => {
    if (step === 1) {
      // Generate measurement results at step 2
      setMeasureResult({
        m1: Math.random() < 0.5 ? 0 : 1,
        m2: Math.random() < 0.5 ? 0 : 1,
      });
    }
    setStep((s) => Math.min(4, s + 1) as Step);
  }, [step]);

  const prevStep = useCallback(() => {
    if (step <= 1) setMeasureResult(null);
    setStep((s) => Math.max(0, s - 1) as Step);
  }, [step]);

  const reset = useCallback(() => {
    setStep(0);
    setMeasureResult(null);
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;
    timeRef.current += 0.02;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // ---- Step indicator ----
    for (let i = 0; i <= 4; i++) {
      const sx = 80 + i * 140;
      const sy = 20;

      ctx.fillStyle = i <= step ? '#22d3ee' : '#1e293b';
      ctx.beginPath();
      ctx.arc(sx, sy, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = i <= step ? '#0a0a1a' : '#475569';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      fillMathText(ctx, `${i + 1}`, sx, sy + 4);

      if (i < 4) {
        ctx.strokeStyle = i < step ? '#22d3ee' : '#1e293b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx + 14, sy);
        ctx.lineTo(sx + 126, sy);
        ctx.stroke();
      }
    }

    // ---- Main visualization ----
    const mainY = 80;
    const aliceX = 100;
    const bobX = 550;

    // Alice and Bob labels
    ctx.fillStyle = '#818cf8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ALICE', aliceX + 40, mainY - 5);

    ctx.fillStyle = '#22d3ee';
    ctx.fillText('BOB', bobX, mainY - 5);

    // Qubit wire lines
    const wireY1 = mainY + 30; // Alice's unknown qubit
    const wireY2 = mainY + 70; // Alice's Bell half
    const wireY3 = mainY + 110; // Bob's Bell half

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    for (const wy of [wireY1, wireY2, wireY3]) {
      ctx.beginPath();
      ctx.moveTo(40, wy);
      ctx.lineTo(WIDTH - 40, wy);
      ctx.stroke();
    }

    // Wire labels
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('|ψ⟩', 35, wireY1 + 4);
    ctx.fillText('A', 35, wireY2 + 4);
    ctx.fillText('B', 35, wireY3 + 4);

    // Entanglement indicator between A and B
    if (step < 3) {
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      const entX = step < 1 ? 80 : 200;
      ctx.beginPath();
      ctx.moveTo(entX, wireY2);
      ctx.lineTo(entX, wireY3);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#4ade80';
      ctx.font = '8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('entangled', entX, (wireY2 + wireY3) / 2 + 3);
    }

    // Unknown state blob
    const psiX = step === 0 ? 70 : 70;
    if (step < 3) {
      const shimmer = Math.sin(t * 3) * 0.2 + 0.6;
      ctx.fillStyle = `rgba(251, 191, 36, ${shimmer})`;
      ctx.beginPath();
      ctx.arc(psiX, wireY1, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ψ', psiX, wireY1 + 4);
    }

    // ---- Step-specific gates and effects ----
    const gateBoxW = 30;
    const gateBoxH = 30;

    const drawGate = (x: number, y: number, label: string, color: string, active: boolean) => {
      ctx.fillStyle = active ? `${color}44` : '#0f172a';
      ctx.fillRect(x - gateBoxW / 2, y - gateBoxH / 2, gateBoxW, gateBoxH);
      ctx.strokeStyle = active ? color : '#334155';
      ctx.lineWidth = 1;
      ctx.strokeRect(x - gateBoxW / 2, y - gateBoxH / 2, gateBoxW, gateBoxH);
      ctx.fillStyle = active ? '#e2e8f0' : '#475569';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      fillMathText(ctx, label, x, y + 4);
    };

    // CNOT (step 1+)
    const cnotX = 180;
    if (step >= 1) {
      // Control dot
      ctx.fillStyle = step === 1 ? '#f59e0b' : '#475569';
      ctx.beginPath();
      ctx.arc(cnotX, wireY1, 5, 0, Math.PI * 2);
      ctx.fill();

      // Vertical line
      ctx.strokeStyle = step === 1 ? '#f59e0b' : '#475569';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cnotX, wireY1);
      ctx.lineTo(cnotX, wireY2);
      ctx.stroke();

      // Target circle
      ctx.beginPath();
      ctx.arc(cnotX, wireY2, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cnotX, wireY2 - 10);
      ctx.lineTo(cnotX, wireY2 + 10);
      ctx.moveTo(cnotX - 10, wireY2);
      ctx.lineTo(cnotX + 10, wireY2);
      ctx.stroke();
    }

    // Hadamard (step 2+)
    const hX = 250;
    drawGate(hX, wireY1, 'H', '#fbbf24', step >= 2);

    // Measurement (step 2+)
    const measX = 320;
    if (step >= 2) {
      for (const wy of [wireY1, wireY2]) {
        ctx.fillStyle = step === 2 ? '#f5920b33' : '#1e293b';
        ctx.fillRect(measX - 18, wy - 18, 36, 36);
        ctx.strokeStyle = step === 2 ? '#f59e0b' : '#475569';
        ctx.lineWidth = 1;
        ctx.strokeRect(measX - 18, wy - 18, 36, 36);

        // Meter symbol
        ctx.beginPath();
        ctx.arc(measX, wy + 3, 10, Math.PI, 2 * Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(measX, wy + 3);
        ctx.lineTo(measX + 7, wy - 8);
        ctx.stroke();
      }

      // Results
      if (measureResult && step >= 2) {
        ctx.fillStyle = '#f59e0b';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'left';
        fillMathText(ctx, `m₁=${measureResult.m1}`, measX + 22, wireY1 + 4);
        fillMathText(ctx, `m₂=${measureResult.m2}`, measX + 22, wireY2 + 4);
      }
    }

    // Classical channel (step 3+)
    if (step >= 3 && measureResult) {
      const classStartX = measX + 60;
      const classEndX = bobX - 80;
      const classY = wireY2 + 20;

      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 4]);
      ctx.beginPath();
      ctx.moveTo(classStartX, classY);
      ctx.lineTo(classEndX, classY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Arrow
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(classEndX, classY);
      ctx.lineTo(classEndX - 8, classY - 5);
      ctx.lineTo(classEndX - 8, classY + 5);
      ctx.fill();

      ctx.fillStyle = '#f59e0b';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      fillMathText(ctx, `(${measureResult.m1}, ${measureResult.m2})`, (classStartX + classEndX) / 2, classY - 8);
      ctx.fillText('classical bits', (classStartX + classEndX) / 2, classY + 15);
    }

    // Bob's corrections (step 4)
    if (step >= 4 && measureResult) {
      const corrX = bobX - 40;

      if (measureResult.m2 === 1) {
        drawGate(corrX, wireY3, 'X', '#f87171', true);
      }
      if (measureResult.m1 === 1) {
        drawGate(corrX + 45, wireY3, 'Z', '#60a5fa', true);
      }
      if (measureResult.m1 === 0 && measureResult.m2 === 0) {
        ctx.fillStyle = '#4ade80';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('(no correction needed)', corrX + 20, wireY3 + 25);
      }

      // Teleported state
      const outX = bobX + 30;
      const glow = Math.sin(t * 3) * 0.2 + 0.8;
      ctx.fillStyle = `rgba(251, 191, 36, ${glow})`;
      ctx.beginPath();
      ctx.arc(outX, wireY3, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('ψ', outX, wireY3 + 4);

      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 11px monospace';
      ctx.fillText('TELEPORTED!', outX, wireY3 + 30);
    }

    // ---- Step description ----
    const descY = 260;

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    fillMathText(ctx, `Step ${step + 1}: ${stepLabels[step]}`, 40, descY);

    // Word wrap description
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    const words = stepDescriptions[step].split(' ');
    let line = '';
    let lineY = descY + 20;
    const maxLineW = WIDTH - 80;

    for (const word of words) {
      const testLine = line + word + ' ';
      if (ctx.measureText(testLine).width > maxLineW) {
        fillMathText(ctx, line, 40, lineY);
        line = word + ' ';
        lineY += 16;
      } else {
        line = testLine;
      }
    }
    fillMathText(ctx, line, 40, lineY);

    // Key insight at bottom
    ctx.fillStyle = '#475569';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      'No faster-than-light communication: Bob needs the classical bits (which travel at light speed) to recover |ψ⟩.',
      WIDTH / 2,
      HEIGHT - 15
    );
  }, [step, measureResult, stateTheta, stepDescriptions, stepLabels]);

  // Animation loop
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
        <div className="flex items-center gap-3">
          <ActionButton onClick={prevStep} size="default" disabled={step === 0}>
            ← Previous
          </ActionButton>
          <ActionButton primary size="default" onClick={nextStep} disabled={step === 4}>
            Next Step →
          </ActionButton>
          <ActionButton onClick={reset} size="default" className="ml-auto">
            Reset
          </ActionButton>
          <span className="text-sm font-mono text-gray-500">
            Step {step + 1} / 5
          </span>
        </div>
      </div>
    </div>
  );
}
