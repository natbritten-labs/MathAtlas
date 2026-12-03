'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * Gate Decomposition visualizer.
 * Shows how complex gates decompose into sequences of primitive gates.
 * Animated step-by-step breakdown.
 */

interface DecompositionStep {
  gate: string;
  color: string;
  description: string;
}

interface Decomposition {
  name: string;
  result: string;
  color: string;
  description: string;
  steps: DecompositionStep[];
  identity: string; // The equation
}

const DECOMPOSITIONS: Decomposition[] = [
  {
    name: 'H from rotations',
    result: 'H',
    color: '#fbbf24',
    description: 'Hadamard = Z rotation then Y rotation. H = Rᵧ(π/2) · Z exactly (apply Z first).',
    steps: [
      { gate: 'Z', color: '#60a5fa', description: 'Apply π phase to |1⟩' },
      { gate: 'Rᵧ(π/2)', color: '#4ade80', description: 'Rotate π/2 around Y axis' },
    ],
    identity: 'H = Rᵧ(π/2) · Z',
  },
  {
    name: 'CNOT from H + CZ',
    result: 'CNOT',
    color: '#22d3ee',
    description: 'CNOT can be built from CZ by wrapping target in Hadamards.',
    steps: [
      { gate: 'H₂', color: '#fbbf24', description: 'Hadamard on target qubit' },
      { gate: 'CZ', color: '#06b6d4', description: 'Controlled-Z on both qubits' },
      { gate: 'H₂', color: '#fbbf24', description: 'Hadamard on target qubit' },
    ],
    identity: 'CNOT = (I⊗H) · CZ · (I⊗H)',
  },
  {
    name: 'SWAP from 3 CNOTs',
    result: 'SWAP',
    color: '#fb923c',
    description: 'SWAP requires three CNOT gates with alternating control/target.',
    steps: [
      { gate: 'CNOT₁₂', color: '#22d3ee', description: 'CNOT: qubit 1 controls qubit 2' },
      { gate: 'CNOT₂₁', color: '#818cf8', description: 'CNOT: qubit 2 controls qubit 1' },
      { gate: 'CNOT₁₂', color: '#22d3ee', description: 'CNOT: qubit 1 controls qubit 2' },
    ],
    identity: 'SWAP = CNOT₁₂ · CNOT₂₁ · CNOT₁₂',
  },
  {
    name: 'T from S',
    result: 'T',
    color: '#f472b6',
    description: 'T is the square root of S. Two T gates equal one S gate.',
    steps: [
      { gate: 'T', color: '#f472b6', description: 'Phase shift by π/4' },
      { gate: 'T', color: '#f472b6', description: 'Another π/4 shift → total π/2 = S' },
    ],
    identity: 'S = T · T  (T² = S)',
  },
  {
    name: 'X from H + Z + H',
    result: 'X',
    color: '#f87171',
    description: 'X gate can be built by conjugating Z with Hadamards: HZH = X.',
    steps: [
      { gate: 'H', color: '#fbbf24', description: 'Hadamard: switch to X basis' },
      { gate: 'Z', color: '#60a5fa', description: 'Phase flip in computational basis' },
      { gate: 'H', color: '#fbbf24', description: 'Hadamard: switch back' },
    ],
    identity: 'X = H · Z · H',
  },
  {
    name: 'Toffoli (CCX)',
    result: 'CCX',
    color: '#a78bfa',
    description: 'The 3-qubit Toffoli decomposes into single-qubit gates + CNOTs.',
    steps: [
      { gate: 'H₃', color: '#fbbf24', description: 'Hadamard on target' },
      { gate: 'CNOT₂₃', color: '#22d3ee', description: 'CNOT: q2 → q3' },
      { gate: 'T₃†', color: '#c084fc', description: 'T-dagger on target' },
      { gate: 'CNOT₁₃', color: '#818cf8', description: 'CNOT: q1 → q3' },
      { gate: 'T₃', color: '#f472b6', description: 'T on target' },
      { gate: 'CNOT₂₃', color: '#22d3ee', description: 'CNOT: q2 → q3' },
      { gate: 'T₃†', color: '#c084fc', description: 'T-dagger on target' },
      { gate: 'H₃', color: '#fbbf24', description: 'Hadamard on target' },
    ],
    identity: 'CCX = (simplified) H·CNOT·T†·CNOT·T·CNOT·T†·H + phases',
  },
];

export function GateDecomposition() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [decompIdx, setDecompIdx] = useState(0);
  const [activeStep, setActiveStep] = useState(-1); // -1 = show all

  const WIDTH = 700;
  const HEIGHT = 380;

  const decomp = DECOMPOSITIONS[decompIdx];

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const t = timeRef.current;
    timeRef.current += 0.03;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // ---- Title ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Gate Decomposition', 30, 25);

    // ---- Equation ----
    ctx.fillStyle = decomp.color;
    ctx.font = 'bold 16px monospace';
    ctx.fillText(decomp.identity, 30, 55);

    // ---- Description ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.fillText(decomp.description, 30, 78);

    // ---- Circuit diagram ----
    const circY = 110;
    const wireY = circY + 30;
    const wireY2 = circY + 65; // second wire for multi-qubit
    const isMultiQubit = ['CNOT from H + CZ', 'SWAP from 3 CNOTs'].includes(decomp.name);
    const isToffoli = decomp.name === 'Toffoli (CCX)';
    const wireY3 = circY + 100; // third wire for Toffoli

    // Result gate (compact form)
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Compact:', WIDTH / 2, circY);

    // Draw compact gate box
    const compactX = WIDTH / 2;
    const compactW = 60;
    const compactH = isToffoli ? 90 : isMultiQubit ? 55 : 30;
    const compactTop = wireY - 15;

    ctx.fillStyle = `${decomp.color}22`;
    ctx.fillRect(compactX - compactW / 2, compactTop, compactW, compactH);
    ctx.strokeStyle = decomp.color;
    ctx.lineWidth = 2;
    ctx.strokeRect(compactX - compactW / 2, compactTop, compactW, compactH);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(decomp.result, compactX, compactTop + compactH / 2 + 5);

    // Wires through compact gate
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(compactX - 80, wireY);
    ctx.lineTo(compactX - compactW / 2, wireY);
    ctx.moveTo(compactX + compactW / 2, wireY);
    ctx.lineTo(compactX + 80, wireY);
    ctx.stroke();

    if (isMultiQubit || isToffoli) {
      ctx.beginPath();
      ctx.moveTo(compactX - 80, wireY2);
      ctx.lineTo(compactX - compactW / 2, wireY2);
      ctx.moveTo(compactX + compactW / 2, wireY2);
      ctx.lineTo(compactX + 80, wireY2);
      ctx.stroke();
    }
    if (isToffoli) {
      ctx.beginPath();
      ctx.moveTo(compactX - 80, wireY3);
      ctx.lineTo(compactX - compactW / 2, wireY3);
      ctx.moveTo(compactX + compactW / 2, wireY3);
      ctx.lineTo(compactX + 80, wireY3);
      ctx.stroke();
    }

    // ---- Equals sign ----
    const eqY = isToffoli ? circY + 140 : isMultiQubit ? circY + 110 : circY + 80;
    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('=', WIDTH / 2, eqY);

    // ---- Decomposed circuit ----
    const decompY = eqY + 15;
    const decompWireY = decompY + 25;
    const decompWireY2 = decompY + 60;
    const decompWireY3 = decompY + 95;

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Decomposed:', WIDTH / 2, decompY);

    const numSteps = decomp.steps.length;
    const gateSpacing = Math.min(80, (WIDTH - 120) / numSteps);
    const startX = (WIDTH - gateSpacing * (numSteps - 1)) / 2;
    const wireStartX = startX - 40;
    const wireEndX = startX + gateSpacing * (numSteps - 1) + 40;

    // Wires
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(wireStartX, decompWireY);
    ctx.lineTo(wireEndX, decompWireY);
    ctx.stroke();

    if (isMultiQubit || isToffoli) {
      ctx.beginPath();
      ctx.moveTo(wireStartX, decompWireY2);
      ctx.lineTo(wireEndX, decompWireY2);
      ctx.stroke();
    }
    if (isToffoli) {
      ctx.beginPath();
      ctx.moveTo(wireStartX, decompWireY3);
      ctx.lineTo(wireEndX, decompWireY3);
      ctx.stroke();
    }

    // Gate boxes
    for (let i = 0; i < numSteps; i++) {
      const step = decomp.steps[i];
      const gx = startX + i * gateSpacing;
      const isActive = activeStep === -1 || activeStep === i;
      const isHighlighted = activeStep === i;

      const gateW = Math.min(40, gateSpacing - 8);
      const gateH = 28;

      // Determine which wire this gate is on
      let gy = decompWireY;
      if (step.gate.includes('₂') && !step.gate.includes('₃') && !step.gate.includes('₁')) {
        gy = decompWireY2;
      }
      if (step.gate.includes('₃')) {
        gy = isToffoli ? decompWireY3 : decompWireY2;
      }

      // For CNOT gates, draw control-target
      if (step.gate.startsWith('CNOT')) {
        const controlY = step.gate.includes('₂₁') ? decompWireY2 : decompWireY;
        const targetY = step.gate.includes('₂₁') ? decompWireY : decompWireY2;
        if (step.gate.includes('₁₃')) {
          // q1 controls q3
          const ctrl = decompWireY;
          const tgt = decompWireY3;
          ctx.fillStyle = isActive ? step.color : '#1e293b';
          ctx.beginPath();
          ctx.arc(gx, ctrl, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = isActive ? step.color : '#334155';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(gx, ctrl);
          ctx.lineTo(gx, tgt);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(gx, tgt, 10, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(gx, tgt - 10);
          ctx.lineTo(gx, tgt + 10);
          ctx.moveTo(gx - 10, tgt);
          ctx.lineTo(gx + 10, tgt);
          ctx.stroke();
        } else if (step.gate.includes('₂₃')) {
          const ctrl = decompWireY2;
          const tgt = decompWireY3;
          ctx.fillStyle = isActive ? step.color : '#1e293b';
          ctx.beginPath();
          ctx.arc(gx, ctrl, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = isActive ? step.color : '#334155';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(gx, ctrl);
          ctx.lineTo(gx, tgt);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(gx, tgt, 10, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(gx, tgt - 10);
          ctx.lineTo(gx, tgt + 10);
          ctx.moveTo(gx - 10, tgt);
          ctx.lineTo(gx + 10, tgt);
          ctx.stroke();
        } else {
          // Normal two-qubit CNOT
          ctx.fillStyle = isActive ? step.color : '#1e293b';
          ctx.beginPath();
          ctx.arc(gx, controlY, 5, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = isActive ? step.color : '#334155';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(gx, controlY);
          ctx.lineTo(gx, targetY);
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(gx, targetY, 10, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(gx, targetY - 10);
          ctx.lineTo(gx, targetY + 10);
          ctx.moveTo(gx - 10, targetY);
          ctx.lineTo(gx + 10, targetY);
          ctx.stroke();
        }
      } else if (step.gate === 'CZ') {
        // CZ: two filled dots connected
        ctx.fillStyle = isActive ? step.color : '#1e293b';
        ctx.beginPath();
        ctx.arc(gx, decompWireY, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(gx, decompWireY2, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isActive ? step.color : '#334155';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(gx, decompWireY);
        ctx.lineTo(gx, decompWireY2);
        ctx.stroke();
      } else {
        // Regular gate box
        const alpha = isActive ? 1 : 0.3;
        ctx.fillStyle = isHighlighted ? `${step.color}44` : `${step.color}${isActive ? '22' : '11'}`;
        ctx.fillRect(gx - gateW / 2, gy - gateH / 2, gateW, gateH);
        ctx.strokeStyle = isActive ? step.color : '#334155';
        ctx.lineWidth = isHighlighted ? 2 : 1;
        ctx.strokeRect(gx - gateW / 2, gy - gateH / 2, gateW, gateH);

        const label = step.gate.replace(/[₁₂₃]/g, '');
        ctx.fillStyle = isActive ? '#e2e8f0' : '#475569';
        ctx.globalAlpha = alpha;
        ctx.font = `bold ${label.length > 2 ? '9' : '11'}px monospace`;
        ctx.textAlign = 'center';
        ctx.fillText(label, gx, gy + 4);
        ctx.globalAlpha = 1;
      }

      // Highlight pulse
      if (isHighlighted) {
        const pulse = Math.sin(t * 4) * 0.3 + 0.5;
        ctx.strokeStyle = step.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = pulse;
        ctx.strokeRect(gx - gateW / 2 - 3, gy - gateH / 2 - 3, gateW + 6, gateH + 6);
        ctx.globalAlpha = 1;
      }
    }

    // Order arrows between gates
    ctx.fillStyle = '#334155';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i < numSteps - 1; i++) {
      const x1 = startX + i * gateSpacing + 20;
      const x2 = startX + (i + 1) * gateSpacing - 20;
      const midXArr = (x1 + x2) / 2;
      if (gateSpacing > 50) {
        ctx.fillText('→', midXArr, decompWireY - 22);
      }
    }

    // ---- Active step description ----
    const descY = HEIGHT - 50;
    if (activeStep >= 0 && activeStep < numSteps) {
      const step = decomp.steps[activeStep];
      ctx.fillStyle = step.color;
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`Step ${activeStep + 1}: ${step.gate}`, 30, descY);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      ctx.fillText(step.description, 30, descY + 18);
    } else {
      ctx.fillStyle = '#64748b';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Click a step below to highlight it in the circuit, or view all steps together.', 30, descY + 8);
    }

    // ---- Reading order note ----
    ctx.fillStyle = '#475569';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Gates apply right-to-left in matrix notation, left-to-right in circuit order.', WIDTH / 2, HEIGHT - 8);
  }, [decomp, activeStep]);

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
        {/* Decomposition selector */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Decomposition:</span>
          {DECOMPOSITIONS.map((d, i) => (
            <button
              key={d.name}
              onClick={() => { setDecompIdx(i); setActiveStep(-1); }}
              className={`px-3 py-1.5 rounded-md text-xs font-mono font-bold transition-colors ${
                decompIdx === i ? 'ring-2 scale-105' : 'hover:scale-105'
              }`}
              style={{
                backgroundColor: decompIdx === i ? `${d.color}25` : `${d.color}10`,
                color: d.color,
                borderWidth: 1,
                borderColor: decompIdx === i ? d.color : `${d.color}30`,
              }}
            >
              {d.name}
            </button>
          ))}
        </div>

        {/* Step selector */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Step:</span>
          <ToggleButton
            pressed={activeStep === -1}
            onPressedChange={() => setActiveStep(-1)}
            className="font-mono"
          >
            All
          </ToggleButton>
          {decomp.steps.map((step, i) => (
            <button
              key={i}
              onClick={() => setActiveStep(i)}
              className={`px-2 py-1 rounded text-xs font-mono transition-colors ${
                activeStep === i
                  ? 'text-white'
                  : 'bg-secondary text-muted-foreground'
              }`}
              style={activeStep === i ? { backgroundColor: step.color } : {}}
            >
              {i + 1}: {step.gate}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
