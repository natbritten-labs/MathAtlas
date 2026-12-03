'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * Common Circuits gallery.
 * Pre-built famous quantum circuits with animated execution.
 * Shows circuit diagram, state evolution, and key properties.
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

const GATE_MATS: Record<string, Matrix2> = {
  H: [[S2, 0], [S2, 0], [S2, 0], [-S2, 0]],
  X: [[0, 0], [1, 0], [1, 0], [0, 0]],
  Z: [[1, 0], [0, 0], [0, 0], [-1, 0]],
};

interface GateOp {
  name: string;
  color: string;
  type: 'single' | 'cnot';
  wire: number;
  matrix?: Matrix2;
}

interface FamousCircuit {
  name: string;
  description: string;
  insight: string;
  numQubits: number;
  gates: GateOp[];
  inputLabel: string;
  outputLabel: string;
}

const FAMOUS_CIRCUITS: FamousCircuit[] = [
  {
    name: 'Bell State |Φ⁺⟩',
    description: 'The simplest entangling circuit. Creates maximal entanglement from |00⟩.',
    insight: 'Just 2 gates (H + CNOT) create a state that Einstein refused to believe was real.',
    numQubits: 2,
    gates: [
      { name: 'H', color: '#fbbf24', type: 'single', wire: 0, matrix: GATE_MATS['H'] },
      { name: 'CNOT', color: '#22d3ee', type: 'cnot', wire: 0 },
    ],
    inputLabel: '|00⟩',
    outputLabel: '(|00⟩+|11⟩)/√2',
  },
  {
    name: 'GHZ State',
    description: 'Greenberger-Horne-Zeilinger: 3-qubit entanglement (|000⟩+|111⟩)/√2.',
    insight: 'GHZ states prove Bell\'s theorem without inequalities — all-or-nothing quantum nonlocality.',
    numQubits: 3,
    gates: [
      { name: 'H', color: '#fbbf24', type: 'single', wire: 0, matrix: GATE_MATS['H'] },
      { name: 'CNOT', color: '#22d3ee', type: 'cnot', wire: 0 }, // q0 controls q1
      { name: 'CNOT', color: '#818cf8', type: 'cnot', wire: 1 }, // q1 controls q2 (simplified: we'll chain)
    ],
    inputLabel: '|000⟩',
    outputLabel: '(|000⟩+|111⟩)/√2',
  },
  {
    name: 'Superdense Coding',
    description: 'Send 2 classical bits using 1 qubit + pre-shared entanglement.',
    insight: 'Entanglement doubles the classical capacity of a quantum channel.',
    numQubits: 2,
    gates: [
      // Create Bell pair
      { name: 'H', color: '#fbbf24', type: 'single', wire: 0, matrix: GATE_MATS['H'] },
      { name: 'CNOT', color: '#22d3ee', type: 'cnot', wire: 0 },
      // Alice encodes (sending "11" → apply ZX)
      { name: 'Z', color: '#60a5fa', type: 'single', wire: 0, matrix: GATE_MATS['Z'] },
      { name: 'X', color: '#f87171', type: 'single', wire: 0, matrix: GATE_MATS['X'] },
      // Bob decodes
      { name: 'CNOT', color: '#22d3ee', type: 'cnot', wire: 0 },
      { name: 'H', color: '#fbbf24', type: 'single', wire: 0, matrix: GATE_MATS['H'] },
    ],
    inputLabel: '|00⟩',
    outputLabel: '|11⟩ (decoded: "11")',
  },
  {
    name: 'Quantum Teleportation',
    description: 'Transfer a qubit state using entanglement + 2 classical bits.',
    insight: 'The original qubit is destroyed — no-cloning theorem. Needs classical communication.',
    numQubits: 2,
    gates: [
      // Prepare state to teleport: H creates |+⟩ on q0
      { name: 'H', color: '#fbbf24', type: 'single', wire: 0, matrix: GATE_MATS['H'] },
      // Create entangled pair (simplified 2-qubit version)
      { name: 'CNOT', color: '#22d3ee', type: 'cnot', wire: 0 },
      // "Measure" in Bell basis (H + CNOT)
      { name: 'H', color: '#fbbf24', type: 'single', wire: 0, matrix: GATE_MATS['H'] },
    ],
    inputLabel: '|00⟩',
    outputLabel: 'Bell measurement basis',
  },
  {
    name: 'Phase Kickback',
    description: 'With the target in |−⟩, CNOT flips the phase of the control — kickback sends q₀ to |1⟩.',
    insight: 'This is how quantum algorithms extract information: eigenvalues "kick back" as phases.',
    numQubits: 2,
    gates: [
      { name: 'H', color: '#fbbf24', type: 'single', wire: 0, matrix: GATE_MATS['H'] },
      { name: 'X', color: '#f87171', type: 'single', wire: 1, matrix: GATE_MATS['X'] },
      { name: 'H', color: '#fbbf24', type: 'single', wire: 1, matrix: GATE_MATS['H'] },
      { name: 'CNOT', color: '#22d3ee', type: 'cnot', wire: 0 },
      { name: 'H', color: '#fbbf24', type: 'single', wire: 0, matrix: GATE_MATS['H'] },
    ],
    inputLabel: '|00⟩',
    outputLabel: 'Phase kickback effect',
  },
];

function apply1Q(state: Complex[], gate: Matrix2, wire: number, numQ: number): Complex[] {
  const n = state.length;
  const result: Complex[] = Array.from({ length: n }, () => [0, 0] as Complex);
  for (let i = 0; i < n; i++) {
    const bit = (i >> (numQ - 1 - wire)) & 1;
    for (let j = 0; j < 2; j++) {
      const mask = 1 << (numQ - 1 - wire);
      const tIdx = (i & ~mask) | (j << (numQ - 1 - wire));
      result[tIdx] = cAdd(result[tIdx], cMul(gate[j * 2 + bit], state[i]));
    }
  }
  return result;
}

function applyCNOT(state: Complex[], ctrl: number, numQ: number): Complex[] {
  const n = state.length;
  const tgt = ctrl === 0 ? 1 : ctrl === 1 && numQ === 3 ? 2 : 0;
  const result: Complex[] = Array.from({ length: n }, () => [0, 0] as Complex);
  for (let i = 0; i < n; i++) {
    const cBit = (i >> (numQ - 1 - ctrl)) & 1;
    if (cBit === 1) {
      const tBit = (i >> (numQ - 1 - tgt)) & 1;
      const mask = 1 << (numQ - 1 - tgt);
      const newIdx = tBit === 0 ? (i | mask) : (i & ~mask);
      result[newIdx] = cAdd(result[newIdx], state[i]);
    } else {
      result[i] = cAdd(result[i], state[i]);
    }
  }
  return result;
}

function runCircuit(circ: FamousCircuit): Complex[] {
  const n = 1 << circ.numQubits;
  let state: Complex[] = Array.from({ length: n }, (_, i) =>
    i === 0 ? ([1, 0] as Complex) : ([0, 0] as Complex)
  );
  for (const gate of circ.gates) {
    if (gate.type === 'cnot') {
      state = applyCNOT(state, gate.wire, circ.numQubits);
    } else if (gate.matrix) {
      state = apply1Q(state, gate.matrix, gate.wire, circ.numQubits);
    }
  }
  return state;
}

function basisLabel(idx: number, numQ: number): string {
  let s = '|';
  for (let q = numQ - 1; q >= 0; q--) {
    s += ((idx >> q) & 1).toString();
  }
  return s + '⟩';
}

export function CommonCircuits() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  const [circIdx, setCircIdx] = useState(0);

  const WIDTH = 700;
  const HEIGHT = 420;

  const circ = FAMOUS_CIRCUITS[circIdx];
  const outputState = runCircuit(circ);
  const numBasis = 1 << circ.numQubits;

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
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(circ.name, 30, 28);

    ctx.fillStyle = '#64748b';
    ctx.font = '11px monospace';
    ctx.fillText(circ.description, 30, 48);

    // ---- Circuit diagram ----
    const circY = 75;
    const wireGap = 35;
    const gateGap = 70;
    const startX = 90;

    // Wire labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    for (let w = 0; w < circ.numQubits; w++) {
      ctx.fillText(`q${String(w).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)])} |0⟩`, startX - 8, circY + w * wireGap + 4);
    }

    // Wires
    const endX = startX + (circ.gates.length + 1) * gateGap;
    for (let w = 0; w < circ.numQubits; w++) {
      const wy = circY + w * wireGap;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(startX, wy);
      ctx.lineTo(endX, wy);
      ctx.stroke();
    }

    // Gates
    for (let i = 0; i < circ.gates.length; i++) {
      const gate = circ.gates[i];
      const gx = startX + i * gateGap + gateGap / 2;

      // Animated sweep
      const gateT = Math.max(0, Math.min(1, (t * 0.5 - i * 0.3)));
      const alpha = gateT > 0 ? 1 : 0.3;
      ctx.globalAlpha = alpha;

      if (gate.type === 'cnot') {
        const ctrlY = circY + gate.wire * wireGap;
        const tgtWire = gate.wire === 0 ? 1 : gate.wire === 1 && circ.numQubits === 3 ? 2 : 0;
        const tgtY = circY + tgtWire * wireGap;

        ctx.fillStyle = gate.color;
        ctx.beginPath();
        ctx.arc(gx, ctrlY, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = gate.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(gx, ctrlY);
        ctx.lineTo(gx, tgtY);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(gx, tgtY, 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(gx, tgtY - 12);
        ctx.lineTo(gx, tgtY + 12);
        ctx.moveTo(gx - 12, tgtY);
        ctx.lineTo(gx + 12, tgtY);
        ctx.stroke();
      } else {
        const gy = circY + gate.wire * wireGap;
        const bw = 32;
        const bh = 28;

        ctx.fillStyle = `${gate.color}33`;
        ctx.fillRect(gx - bw / 2, gy - bh / 2, bw, bh);
        ctx.strokeStyle = gate.color;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(gx - bw / 2, gy - bh / 2, bw, bh);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(gate.name, gx, gy + 4);
      }

      ctx.globalAlpha = 1;
    }

    // Output label
    ctx.fillStyle = '#22d3ee';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(circ.outputLabel, endX + 10, circY + ((circ.numQubits - 1) * wireGap) / 2 + 4);

    // ---- Input → Output ----
    const ioY = circY + circ.numQubits * wireGap + 25;

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`Input: ${circ.inputLabel}`, 30, ioY);

    ctx.fillStyle = '#22d3ee';
    ctx.fillText(`Output: ${circ.outputLabel}`, 250, ioY);

    // ---- State vector bars ----
    const barY = ioY + 18;
    const barW = Math.min(120, (WIDTH - 80) / numBasis - 10);
    const barH = 24;
    const colors = ['#818cf8', '#22d3ee', '#fb923c', '#f472b6', '#4ade80', '#fbbf24', '#f87171', '#a78bfa'];

    for (let i = 0; i < numBasis; i++) {
      const bx = 30 + i * (barW + 10);
      const prob = cMag2(outputState[i]);

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx, barY, barW, barH);

      if (prob > 0.001) {
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(bx, barY, barW * prob, barH);
      }

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, barY, barW, barH);

      // Probability
      ctx.fillStyle = prob > 0.001 ? '#e2e8f0' : '#475569';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${(prob * 100).toFixed(0)}%`, bx + barW / 2, barY + barH / 2 + 3);

      // Label
      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px monospace';
      ctx.fillText(basisLabel(i, circ.numQubits), bx + barW / 2, barY + barH + 13);
    }

    // ---- Insight box ----
    const insightY = barY + barH + 35;

    ctx.fillStyle = '#22d3ee15';
    const insightH = 48;
    ctx.fillRect(25, insightY - 5, WIDTH - 50, insightH);
    ctx.strokeStyle = '#22d3ee33';
    ctx.lineWidth = 1;
    ctx.strokeRect(25, insightY - 5, WIDTH - 50, insightH);

    ctx.fillStyle = '#22d3ee';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Key Insight:', 35, insightY + 10);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';

    // Word wrap
    const words = circ.insight.split(' ');
    let line = '';
    let lineY = insightY + 25;
    for (const word of words) {
      const test = line + word + ' ';
      if (ctx.measureText(test).width > WIDTH - 90) {
        ctx.fillText(line, 35, lineY);
        line = word + ' ';
        lineY += 14;
      } else {
        line = test;
      }
    }
    ctx.fillText(line, 35, lineY);

    // ---- Properties ----
    const propY = insightY + insightH + 15;

    // Entanglement check (for 2-qubit)
    if (circ.numQubits === 2) {
      const det = Math.abs(
        (outputState[0][0] * outputState[3][0] - outputState[0][1] * outputState[3][1]) -
        (outputState[1][0] * outputState[2][0] - outputState[1][1] * outputState[2][1])
      ) + Math.abs(
        (outputState[0][0] * outputState[3][1] + outputState[0][1] * outputState[3][0]) -
        (outputState[1][0] * outputState[2][1] + outputState[1][1] * outputState[2][0])
      );

      ctx.fillStyle = det > 0.01 ? '#4ade80' : '#475569';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(
        det > 0.01 ? 'Output is entangled' : 'Output is a product state',
        30,
        propY
      );
    }

    ctx.fillStyle = '#475569';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${circ.gates.length} gate${circ.gates.length > 1 ? 's' : ''} · ${circ.numQubits} qubits`, WIDTH - 30, propY);
  }, [circ, outputState, numBasis]);

  useEffect(() => {
    const loop = () => {
      draw();
      animRef.current = requestAnimationFrame(loop);
    };
    timeRef.current = 0;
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
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Circuit:</span>
          {FAMOUS_CIRCUITS.map((c, i) => (
            <ToggleButton
              pressed={circIdx === i}
              onPressedChange={() => setCircIdx(i)}
              key={c.name}
              className="font-mono"
            >
              {c.name}
            </ToggleButton>
          ))}
        </div>
      </div>
    </div>
  );
}
