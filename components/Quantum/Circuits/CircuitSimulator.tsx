'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Circuit Simulator — step through a quantum circuit gate-by-gate.
 * Shows the full state vector evolving at each step.
 * Pre-built circuits demonstrate key quantum phenomena.
 */

type Complex = [number, number];

function cMul(a: Complex, b: Complex): Complex {
  return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
}

function cAdd(a: Complex, b: Complex): Complex {
  return [a[0] + b[0], a[1] + b[1]];
}

function cMag2(a: Complex): number {
  return a[0] * a[0] + a[1] * a[1];
}

type Matrix2 = [Complex, Complex, Complex, Complex];

const S2 = 1 / Math.SQRT2;

interface CircuitGate {
  name: string;
  color: string;
  type: 'single' | 'cnot';
  wire: number; // target wire for single, control wire for CNOT
  matrix?: Matrix2; // only for single-qubit gates
}

interface Circuit {
  name: string;
  description: string;
  numWires: number;
  gates: CircuitGate[];
}

const GATE_MATRICES: Record<string, Matrix2> = {
  'H': [[S2, 0], [S2, 0], [S2, 0], [-S2, 0]],
  'X': [[0, 0], [1, 0], [1, 0], [0, 0]],
  'Z': [[1, 0], [0, 0], [0, 0], [-1, 0]],
  'S': [[1, 0], [0, 0], [0, 0], [0, 1]],
  'T': [[1, 0], [0, 0], [0, 0], [Math.cos(Math.PI / 4), Math.sin(Math.PI / 4)]],
};

const CIRCUITS: Circuit[] = [
  {
    name: 'Bell Pair (Φ⁺)',
    description: 'H on q₀ then CNOT creates maximal entanglement: (|00⟩+|11⟩)/√2',
    numWires: 2,
    gates: [
      { name: 'H', color: '#fbbf24', type: 'single', wire: 0, matrix: GATE_MATRICES['H'] },
      { name: 'CNOT', color: '#22d3ee', type: 'cnot', wire: 0 },
    ],
  },
  {
    name: 'Bell Pair (Ψ⁺)',
    description: 'X on q₁, H on q₀, then CNOT: (|01⟩+|10⟩)/√2',
    numWires: 2,
    gates: [
      { name: 'X', color: '#f87171', type: 'single', wire: 1, matrix: GATE_MATRICES['X'] },
      { name: 'H', color: '#fbbf24', type: 'single', wire: 0, matrix: GATE_MATRICES['H'] },
      { name: 'CNOT', color: '#22d3ee', type: 'cnot', wire: 0 },
    ],
  },
  {
    name: 'Superposition + Phase',
    description: 'H creates superposition, T adds phase, H interferes: demonstrates quantum interference',
    numWires: 2,
    gates: [
      { name: 'H', color: '#fbbf24', type: 'single', wire: 0, matrix: GATE_MATRICES['H'] },
      { name: 'H', color: '#fbbf24', type: 'single', wire: 1, matrix: GATE_MATRICES['H'] },
      { name: 'T', color: '#f472b6', type: 'single', wire: 0, matrix: GATE_MATRICES['T'] },
      { name: 'S', color: '#a78bfa', type: 'single', wire: 1, matrix: GATE_MATRICES['S'] },
    ],
  },
  {
    name: 'CNOT + Hadamard',
    description: 'Entangle then apply Hadamards — |Φ⁺⟩ is invariant under H⊗H, so the correlations persist in the X basis',
    numWires: 2,
    gates: [
      { name: 'H', color: '#fbbf24', type: 'single', wire: 0, matrix: GATE_MATRICES['H'] },
      { name: 'CNOT', color: '#22d3ee', type: 'cnot', wire: 0 },
      { name: 'H', color: '#fbbf24', type: 'single', wire: 0, matrix: GATE_MATRICES['H'] },
      { name: 'H', color: '#fbbf24', type: 'single', wire: 1, matrix: GATE_MATRICES['H'] },
    ],
  },
  {
    name: 'Swap via CNOTs',
    description: 'Three CNOTs implement SWAP: exchanges the two qubits',
    numWires: 2,
    gates: [
      { name: 'X', color: '#f87171', type: 'single', wire: 0, matrix: GATE_MATRICES['X'] },
      { name: 'CNOT', color: '#22d3ee', type: 'cnot', wire: 0 },
      { name: 'CNOT', color: '#818cf8', type: 'cnot', wire: 1 },
      { name: 'CNOT', color: '#22d3ee', type: 'cnot', wire: 0 },
    ],
  },
];

function apply1QubitGate(state: Complex[], gate: Matrix2, wire: number): Complex[] {
  const n = state.length;
  const numQubits = Math.log2(n);
  const result: Complex[] = Array.from({ length: n }, () => [0, 0] as Complex);

  for (let i = 0; i < n; i++) {
    const bit = (i >> (numQubits - 1 - wire)) & 1;
    for (let j = 0; j < 2; j++) {
      const mask = 1 << (numQubits - 1 - wire);
      const targetIdx = (i & ~mask) | (j << (numQubits - 1 - wire));
      result[targetIdx] = cAdd(result[targetIdx], cMul(gate[j * 2 + bit], state[i]));
    }
  }
  return result;
}

function applyCNOT(state: Complex[], control: number, numQubits: number): Complex[] {
  const n = state.length;
  const target = control === 0 ? 1 : 0;
  const result: Complex[] = Array.from({ length: n }, () => [0, 0] as Complex);

  for (let i = 0; i < n; i++) {
    const ctrlBit = (i >> (numQubits - 1 - control)) & 1;
    if (ctrlBit === 1) {
      const tgtBit = (i >> (numQubits - 1 - target)) & 1;
      const mask = 1 << (numQubits - 1 - target);
      const newIdx = tgtBit === 0 ? (i | mask) : (i & ~mask);
      result[newIdx] = cAdd(result[newIdx], state[i]);
    } else {
      result[i] = cAdd(result[i], state[i]);
    }
  }
  return result;
}

const BASIS_LABELS_2 = ['|00⟩', '|01⟩', '|10⟩', '|11⟩'];

export function CircuitSimulator() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [circuitIdx, setCircuitIdx] = useState(0);
  const [stepIdx, setStepIdx] = useState(-1); // -1 = initial state, 0..n-1 = after each gate

  const WIDTH = 700;
  const HEIGHT = 420;

  const circuit = CIRCUITS[circuitIdx];
  const numStates = circuit.numWires === 2 ? 4 : 8;

  // Compute state at current step
  const computeState = useCallback(
    (upToStep: number): Complex[] => {
      let state: Complex[] = Array.from({ length: numStates }, (_, i) =>
        i === 0 ? ([1, 0] as Complex) : ([0, 0] as Complex)
      );
      for (let i = 0; i <= upToStep; i++) {
        const gate = circuit.gates[i];
        if (gate.type === 'cnot') {
          state = applyCNOT(state, gate.wire, circuit.numWires);
        } else if (gate.matrix) {
          state = apply1QubitGate(state, gate.matrix, gate.wire);
        }
      }
      return state;
    },
    [circuit, numStates]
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

    const state = computeState(stepIdx);

    // ---- Title ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Circuit Step-Through', 30, 25);

    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText(circuit.description, 30, 44);

    // ---- Circuit diagram ----
    const circY = 65;
    const wireSpacing = 40;
    const gateSpacing = 70;
    const circStartX = 80;

    // Wire labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    for (let w = 0; w < circuit.numWires; w++) {
      ctx.fillText(`q${String(w).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)])} |0⟩`, circStartX - 8, circY + w * wireSpacing + 4);
    }

    // Wires
    const circEndX = circStartX + (circuit.gates.length + 1) * gateSpacing;
    for (let w = 0; w < circuit.numWires; w++) {
      const wy = circY + w * wireSpacing;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(circStartX, wy);
      ctx.lineTo(circEndX, wy);
      ctx.stroke();
    }

    // Step highlight bar
    if (stepIdx >= 0) {
      const hx = circStartX + stepIdx * gateSpacing + gateSpacing / 2;
      ctx.fillStyle = '#22d3ee12';
      ctx.fillRect(hx - gateSpacing / 2 + 5, circY - 20, gateSpacing - 10, wireSpacing * (circuit.numWires - 1) + 40);
    }

    // Current step indicator (moving bar)
    const barX = stepIdx >= 0
      ? circStartX + (stepIdx + 1) * gateSpacing + gateSpacing / 2 - 2
      : circStartX - 2;

    const barPulse = Math.sin(t * 3) * 0.3 + 0.7;
    ctx.fillStyle = `rgba(34, 211, 238, ${barPulse})`;
    ctx.fillRect(barX, circY - 18, 3, wireSpacing * (circuit.numWires - 1) + 36);

    // Gates
    for (let i = 0; i < circuit.gates.length; i++) {
      const gate = circuit.gates[i];
      const gx = circStartX + i * gateSpacing + gateSpacing / 2;
      const isPast = i <= stepIdx;
      const isCurrent = i === stepIdx;
      const alpha = isPast ? 1 : 0.35;

      if (gate.type === 'cnot') {
        const controlY = circY + gate.wire * wireSpacing;
        const targetWire = gate.wire === 0 ? 1 : 0;
        const targetY = circY + targetWire * wireSpacing;

        ctx.globalAlpha = alpha;

        // Control dot
        ctx.fillStyle = gate.color;
        ctx.beginPath();
        ctx.arc(gx, controlY, 5, 0, Math.PI * 2);
        ctx.fill();

        // Vertical line
        ctx.strokeStyle = gate.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(gx, controlY);
        ctx.lineTo(gx, targetY);
        ctx.stroke();

        // Target ⊕
        ctx.beginPath();
        ctx.arc(gx, targetY, 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(gx, targetY - 12);
        ctx.lineTo(gx, targetY + 12);
        ctx.moveTo(gx - 12, targetY);
        ctx.lineTo(gx + 12, targetY);
        ctx.stroke();

        ctx.globalAlpha = 1;
      } else {
        const gy = circY + gate.wire * wireSpacing;
        const boxW = 32;
        const boxH = 28;

        ctx.globalAlpha = alpha;

        ctx.fillStyle = isCurrent ? `${gate.color}55` : `${gate.color}22`;
        ctx.fillRect(gx - boxW / 2, gy - boxH / 2, boxW, boxH);
        ctx.strokeStyle = gate.color;
        ctx.lineWidth = isCurrent ? 2 : 1;
        ctx.strokeRect(gx - boxW / 2, gy - boxH / 2, boxW, boxH);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(gate.name, gx, gy + 4);

        ctx.globalAlpha = 1;
      }

      // Gate label below
      if (isCurrent) {
        ctx.fillStyle = gate.color;
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('▲ current', gx, circY + circuit.numWires * wireSpacing + 10);
      }
    }

    // ---- State vector display ----
    const stateY = circY + circuit.numWires * wireSpacing + 35;

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(
      stepIdx < 0 ? 'Initial State |00⟩:' : `State after step ${stepIdx + 1} (${circuit.gates[stepIdx].name}):`,
      30,
      stateY
    );

    // Bars
    const barY2 = stateY + 15;
    const barW = 130;
    const barH = 26;
    const barGap = 8;
    const colors = ['#818cf8', '#22d3ee', '#fb923c', '#f472b6'];
    const labels = BASIS_LABELS_2;

    for (let i = 0; i < numStates; i++) {
      const bx = 30 + (i % 4) * (barW + 30);
      const by = barY2 + Math.floor(i / 4) * (barH + barGap + 20);
      const prob = cMag2(state[i]);
      const amp = state[i];

      // Bar background
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx, by, barW, barH);

      // Bar fill
      if (prob > 0.001) {
        ctx.fillStyle = colors[i % 4];
        ctx.fillRect(bx, by, barW * prob, barH);
      }

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, by, barW, barH);

      // Label and probability
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(labels[i], bx, by + barH + 14);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`${(prob * 100).toFixed(1)}%`, bx + barW, by + barH + 14);

      // Amplitude text inside bar
      if (prob > 0.01) {
        ctx.fillStyle = '#fff';
        ctx.font = '9px monospace';
        ctx.textAlign = 'center';
        const ampStr = Math.abs(amp[1]) < 0.001
          ? `${amp[0].toFixed(3)}`
          : `${amp[0].toFixed(2)}+${amp[1].toFixed(2)}i`;
        ctx.fillText(ampStr, bx + barW / 2, by + barH / 2 + 3);
      }
    }

    // ---- Entanglement check ----
    if (numStates === 4 && stepIdx >= 0) {
      const det = Math.abs(
        (state[0][0] * state[3][0] - state[0][1] * state[3][1]) -
        (state[1][0] * state[2][0] - state[1][1] * state[2][1])
      ) + Math.abs(
        (state[0][0] * state[3][1] + state[0][1] * state[3][0]) -
        (state[1][0] * state[2][1] + state[1][1] * state[2][0])
      );
      const entY = HEIGHT - 20;
      if (det > 0.01) {
        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 10px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('Entangled state', 30, entY);
      } else {
        ctx.fillStyle = '#475569';
        ctx.font = '10px monospace';
        ctx.textAlign = 'left';
        ctx.fillText('Product state (separable)', 30, entY);
      }
    }

    // Step counter
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      `Step ${stepIdx + 1} of ${circuit.gates.length}`,
      WIDTH - 30,
      HEIGHT - 20
    );
  }, [circuit, stepIdx, computeState, numStates]);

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
        {/* Circuit selector */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Circuit:</span>
          {CIRCUITS.map((c, i) => (
            <ToggleButton
              pressed={circuitIdx === i}
              onPressedChange={() => {
                setCircuitIdx(i);
                setStepIdx(-1);
              }}
              key={c.name}
              className="font-mono"
            >
              {c.name}
            </ToggleButton>
          ))}
        </div>

        {/* Step controls */}
        <div className="flex items-center gap-3">
          <ActionButton onClick={() => setStepIdx(-1)} size="default" disabled={stepIdx < 0}>
            ⏮ Reset
          </ActionButton>
          <ActionButton
            onClick={() => setStepIdx((s) => Math.max(-1, s - 1))}
            size="default"
            disabled={stepIdx < 0}
          >
            ← Back
          </ActionButton>
          <ActionButton
            primary
            size="default"
            onClick={() => setStepIdx((s) => Math.min(circuit.gates.length - 1, s + 1))}
            disabled={stepIdx >= circuit.gates.length - 1}
          >
            Step →
          </ActionButton>
          <ActionButton
            onClick={() => setStepIdx(circuit.gates.length - 1)}
            size="default"
            disabled={stepIdx >= circuit.gates.length - 1}
          >
            Run All ⏭
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
