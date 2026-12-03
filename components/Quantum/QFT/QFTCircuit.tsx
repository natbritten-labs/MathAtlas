'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';

/**
 * QFT Circuit visualization.
 * Shows the QFT circuit structure: Hadamards + controlled phase rotations + swaps.
 * Step through each gate and see intermediate states.
 */

export function QFTCircuit() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [numQubits, setNumQubits] = useState(3);
  const [inputState, setInputState] = useState(1); // computational basis input
  const [step, setStep] = useState(-1); // -1 = show full circuit, >=0 = highlight step

  const WIDTH = 700;
  const HEIGHT = 420;

  const N = 1 << numQubits;

  // Build list of gates for QFT on n qubits
  interface QFTGate {
    type: 'H' | 'CP' | 'SWAP';
    target: number;
    control?: number;
    k?: number; // for controlled-phase: R_k rotation
    label: string;
    color: string;
  }

  const buildGates = useCallback((): QFTGate[] => {
    const gates: QFTGate[] = [];
    for (let q = 0; q < numQubits; q++) {
      gates.push({ type: 'H', target: q, label: 'H', color: '#fbbf24' });
      for (let j = q + 1; j < numQubits; j++) {
        const k = j - q + 1;
        gates.push({
          type: 'CP',
          target: q,
          control: j,
          k,
          label: `R${k}`,
          color: '#a78bfa',
        });
      }
    }
    // Swap qubits to reverse order
    for (let i = 0; i < Math.floor(numQubits / 2); i++) {
      gates.push({
        type: 'SWAP',
        target: i,
        control: numQubits - 1 - i,
        label: 'SW',
        color: '#fb923c',
      });
    }
    return gates;
  }, [numQubits]);

  const gates = buildGates();

  // Compute QFT output for a basis state
  const computeQFT = useCallback(
    (input: number): { re: number[]; im: number[] } => {
      const re: number[] = [];
      const im: number[] = [];
      const norm = 1 / Math.sqrt(N);
      for (let k = 0; k < N; k++) {
        const phase = (2 * Math.PI * input * k) / N;
        re.push(norm * Math.cos(phase));
        im.push(norm * Math.sin(phase));
      }
      return { re, im };
    },
    [N]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;
    timeRef.current += 0.02;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const output = computeQFT(inputState);

    // ---- Title ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('QFT Circuit', 30, 25);

    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText(
      `${numQubits}-qubit QFT · Input: |${inputState.toString(2).padStart(numQubits, '0')}⟩ = |${inputState}⟩ · ${gates.length} gates`,
      30, 45
    );

    // ---- Circuit diagram ----
    const circY = 65;
    const wireGap = 32;
    const gateW = 28;
    const gateGap = Math.min(45, (WIDTH - 140) / gates.length);
    const startX = 60;

    // Wires
    const endX = startX + gates.length * gateGap + 30;
    for (let w = 0; w < numQubits; w++) {
      const wy = circY + w * wireGap;

      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px monospace';
      ctx.textAlign = 'right';
      const bit = (inputState >> (numQubits - 1 - w)) & 1;
      ctx.fillText(`|${bit}⟩`, startX - 8, wy + 3);

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(startX, wy);
      ctx.lineTo(Math.min(endX, WIDTH - 30), wy);
      ctx.stroke();
    }

    // Gates
    for (let i = 0; i < gates.length; i++) {
      const g = gates[i];
      const gx = startX + i * gateGap + gateGap / 2;
      const isActive = step === -1 || step === i;
      const isHighlighted = step === i;
      const alpha = isActive ? 1 : 0.25;

      ctx.globalAlpha = alpha;

      if (g.type === 'H') {
        const gy = circY + g.target * wireGap;
        ctx.fillStyle = isHighlighted ? `${g.color}55` : `${g.color}22`;
        ctx.fillRect(gx - gateW / 2, gy - 12, gateW, 24);
        ctx.strokeStyle = g.color;
        ctx.lineWidth = isHighlighted ? 2 : 1;
        ctx.strokeRect(gx - gateW / 2, gy - 12, gateW, 24);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('H', gx, gy + 4);
      } else if (g.type === 'CP') {
        const targetY = circY + g.target * wireGap;
        const controlY = circY + g.control! * wireGap;

        // Vertical line
        ctx.strokeStyle = g.color;
        ctx.lineWidth = isHighlighted ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(gx, targetY);
        ctx.lineTo(gx, controlY);
        ctx.stroke();

        // Control dot
        ctx.fillStyle = g.color;
        ctx.beginPath();
        ctx.arc(gx, controlY, 4, 0, Math.PI * 2);
        ctx.fill();

        // Target box
        ctx.fillStyle = isHighlighted ? `${g.color}55` : `${g.color}22`;
        ctx.fillRect(gx - gateW / 2, targetY - 12, gateW, 24);
        ctx.strokeStyle = g.color;
        ctx.strokeRect(gx - gateW / 2, targetY - 12, gateW, 24);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(g.label, gx, targetY + 3);
      } else if (g.type === 'SWAP') {
        const y1 = circY + g.target * wireGap;
        const y2 = circY + g.control! * wireGap;

        ctx.strokeStyle = g.color;
        ctx.lineWidth = isHighlighted ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(gx, y1);
        ctx.lineTo(gx, y2);
        ctx.stroke();

        // X marks
        for (const sy of [y1, y2]) {
          ctx.beginPath();
          ctx.moveTo(gx - 6, sy - 6);
          ctx.lineTo(gx + 6, sy + 6);
          ctx.moveTo(gx + 6, sy - 6);
          ctx.lineTo(gx - 6, sy + 6);
          ctx.stroke();
        }
      }

      if (isHighlighted) {
        const pulse = Math.sin(t * 4) * 0.4 + 0.6;
        ctx.globalAlpha = pulse;
        const gy = circY + g.target * wireGap;
        ctx.strokeStyle = g.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(gx - gateW / 2 - 4, gy - 16, gateW + 8, 32);
        ctx.globalAlpha = 1;
      }

      ctx.globalAlpha = 1;
    }

    // ---- Gate description ----
    const descY = circY + numQubits * wireGap + 20;
    if (step >= 0 && step < gates.length) {
      const g = gates[step];
      ctx.fillStyle = g.color;
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`Gate ${step + 1}: ${g.label}`, 30, descY);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px monospace';
      if (g.type === 'H') {
        ctx.fillText(`Hadamard on qubit ${g.target}: creates superposition of 0 and 1`, 30, descY + 16);
      } else if (g.type === 'CP') {
        fillMathText(ctx, `Controlled-R${g.k}: if qubit ${g.control} = |1⟩, apply phase e^(2πi/2^${g.k}) to qubit ${g.target}`,
          30, descY + 16
        );
      } else {
        ctx.fillText(`SWAP qubits ${g.target} and ${g.control}: reverse bit order`, 30, descY + 16);
      }
    } else {
      ctx.fillStyle = '#475569';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Pattern: H on qubit q, then controlled-R₂, R₃,... from lower qubits. Repeat. Swap at end.', 30, descY);
    }

    // ---- Output state bars ----
    const outY = descY + 35;

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`QFT Output: QFT|${inputState}⟩`, 30, outY);

    const barW = Math.min(60, (WIDTH - 80) / N - 4);
    const barMaxH = 50;
    const barStartY = outY + 15;
    const colors = ['#818cf8', '#22d3ee', '#fb923c', '#f472b6', '#4ade80', '#fbbf24', '#f87171', '#a78bfa'];

    for (let k = 0; k < N; k++) {
      const bx = 30 + k * (barW + 4);
      const prob = output.re[k] ** 2 + output.im[k] ** 2;
      const h = barMaxH * prob * N; // scale so uniform = full height

      ctx.fillStyle = `${colors[k % colors.length]}33`;
      ctx.fillRect(bx, barStartY + barMaxH - h, barW, h);
      ctx.strokeStyle = colors[k % colors.length];
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, barStartY + barMaxH - h, barW, h);

      // Phase arrow (mini clock)
      const phase = Math.atan2(output.im[k], output.re[k]);
      const miniR = 8;
      const miniCx = bx + barW / 2;
      const miniCy = barStartY + barMaxH + 16;

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.arc(miniCx, miniCy, miniR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = colors[k % colors.length];
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(miniCx, miniCy);
      ctx.lineTo(miniCx + miniR * 0.8 * Math.cos(phase), miniCy - miniR * 0.8 * Math.sin(phase));
      ctx.stroke();

      // Label
      ctx.fillStyle = '#475569';
      ctx.font = '8px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`|${k}⟩`, miniCx, miniCy + miniR + 10);
    }

    // ---- Key property ----
    ctx.fillStyle = '#475569';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      'QFT of a basis state → uniform probabilities with different phases. Phases encode the input.',
      WIDTH / 2, HEIGHT - 10
    );
  }, [numQubits, inputState, step, N, gates, computeQFT]);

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
              onPressedChange={() => { setNumQubits(n); setInputState(Math.min(inputState, (1 << n) - 1)); setStep(-1); }}
              key={n}
              className="font-mono"
            >
              {n}
            </ToggleButton>
          ))}

          <span className="text-sm text-muted-foreground ml-2">Input:</span>
          <select
            value={inputState}
            onChange={(e) => setInputState(Number(e.target.value))}
            className="px-2 py-1 rounded text-xs font-mono bg-secondary text-foreground/80 border border-border"
          >
            {Array.from({ length: N }, (_, i) => (
              <option key={i} value={i}>|{i.toString(2).padStart(numQubits, '0')}⟩ = |{i}⟩</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Gate:</span>
          <ToggleButton
            pressed={step === -1}
            onPressedChange={() => setStep(-1)}
            className="font-mono"
          >
            All
          </ToggleButton>
          <ActionButton
            onClick={() => setStep((s) => Math.max(-1, s - 1))}
            disabled={step <= -1}
            className="font-mono"
          >
            ←
          </ActionButton>
          <ActionButton
            onClick={() => setStep((s) => Math.min(gates.length - 1, s + 1))}
            disabled={step >= gates.length - 1}
            className="font-mono"
          >
            →
          </ActionButton>
          <span className="text-xs font-mono text-gray-500">
            {step >= 0 ? `${step + 1}/${gates.length}` : 'showing all'}
          </span>
        </div>
      </div>
    </div>
  );
}
