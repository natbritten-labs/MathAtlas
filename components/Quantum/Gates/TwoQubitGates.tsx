'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * Two-qubit gate visualizer.
 * Interactive truth table + state vector for CNOT, CZ, and SWAP.
 */

type TwoQubitGateName = 'CNOT' | 'CZ' | 'SWAP';

interface TwoQubitGate {
  name: TwoQubitGateName;
  description: string;
  color: string;
  transform: (input: number[]) => number[]; // 4-element state vector
}

const TWO_QUBIT_GATES: TwoQubitGate[] = [
  {
    name: 'CNOT',
    description: 'If control=|1⟩, flip target. Creates entanglement from product states.',
    color: '#22d3ee',
    transform: ([a, b, c, d]) => [a, b, d, c], // swap |10⟩ ↔ |11⟩
  },
  {
    name: 'CZ',
    description: 'If both qubits are |1⟩, apply −1 phase. Symmetric between qubits.',
    color: '#06b6d4',
    transform: ([a, b, c, d]) => [a, b, c, -d], // negate |11⟩
  },
  {
    name: 'SWAP',
    description: 'Exchange the two qubits. |01⟩ ↔ |10⟩.',
    color: '#fb923c',
    transform: ([a, b, c, d]) => [a, c, b, d], // swap |01⟩ ↔ |10⟩
  },
];

const BASIS_LABELS = ['|00⟩', '|01⟩', '|10⟩', '|11⟩'];

export function TwoQubitGates() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [gateIdx, setGateIdx] = useState(0);
  const [inputState, setInputState] = useState(0); // index into basis states

  const WIDTH = 700;
  const HEIGHT = 320;

  const gate = TWO_QUBIT_GATES[gateIdx];

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // Input state vector
    const input = [0, 0, 0, 0];
    input[inputState] = 1;

    // Apply gate
    const output = gate.transform(input);

    // ---- Truth table ----
    const tableX = 30;
    const tableY = 30;

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${gate.name} Truth Table`, tableX, tableY);

    const colW = 80;
    const rowH = 28;
    const headers = ['Input', 'Control', 'Target', 'Output'];

    // Header row
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    headers.forEach((h, i) => {
      ctx.fillText(h, tableX + i * colW, tableY + 22);
    });

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(tableX, tableY + 27);
    ctx.lineTo(tableX + colW * 4, tableY + 27);
    ctx.stroke();

    // Data rows
    for (let i = 0; i < 4; i++) {
      const ry = tableY + 32 + i * rowH;
      const isActive = i === inputState;
      const ctrl = Math.floor(i / 2);
      const targ = i % 2;

      if (isActive) {
        ctx.fillStyle = `${gate.color}15`;
        ctx.fillRect(tableX - 5, ry - 10, colW * 4 + 10, rowH);
      }

      ctx.fillStyle = isActive ? '#e2e8f0' : '#64748b';
      ctx.font = isActive ? 'bold 12px monospace' : '12px monospace';

      ctx.fillText(BASIS_LABELS[i], tableX, ry + 5);
      ctx.fillText(`${ctrl}`, tableX + colW + 15, ry + 5);
      ctx.fillText(`${targ}`, tableX + colW * 2 + 15, ry + 5);

      // Find output
      const testIn = [0, 0, 0, 0];
      testIn[i] = 1;
      const testOut = gate.transform(testIn);
      const outIdx = testOut.findIndex((v) => Math.abs(v) > 0.5);
      const outSign = testOut[outIdx] < 0 ? '−' : '';

      ctx.fillStyle = isActive ? gate.color : '#64748b';
      ctx.fillText(`${outSign}${BASIS_LABELS[outIdx]}`, tableX + colW * 3, ry + 5);
    }

    // ---- State vector bars ----
    const barX = 400;
    const barY = 30;
    const barW = 130;
    const barH = 28;

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('State Vector', barX, barY);

    ctx.font = '10px monospace';
    ctx.fillText('Input', barX + 10, barY + 20);
    ctx.fillText('Output', barX + barW + 40, barY + 20);

    for (let i = 0; i < 4; i++) {
      const by = barY + 30 + i * (barH + 6);

      // Input bar
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(barX, by, barW, barH);
      if (Math.abs(input[i]) > 0.001) {
        ctx.fillStyle = '#818cf8';
        ctx.fillRect(barX, by, barW * Math.abs(input[i]), barH);
      }
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.strokeRect(barX, by, barW, barH);

      // Arrow
      ctx.fillStyle = '#475569';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('→', barX + barW + 15, by + 19);

      // Output bar
      const outX = barX + barW + 30;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(outX, by, barW, barH);
      if (Math.abs(output[i]) > 0.001) {
        ctx.fillStyle = output[i] > 0 ? gate.color : '#f87171';
        ctx.fillRect(outX, by, barW * Math.abs(output[i]), barH);
      }
      ctx.strokeStyle = '#334155';
      ctx.strokeRect(outX, by, barW, barH);

      // Labels
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '11px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(BASIS_LABELS[i], barX - 8, by + 19);
    }

    // ---- Circuit diagram ----
    const circY = 210;
    const w1Y = circY + 20;
    const w2Y = circY + 55;
    const circStartX = 50;
    const circEndX = 320;

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Circuit:', circStartX, circY);

    // Wires
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(circStartX, w1Y);
    ctx.lineTo(circEndX, w1Y);
    ctx.moveTo(circStartX, w2Y);
    ctx.lineTo(circEndX, w2Y);
    ctx.stroke();

    // Input labels
    const q1 = Math.floor(inputState / 2);
    const q2 = inputState % 2;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`|${q1}⟩`, circStartX - 5, w1Y + 4);
    ctx.fillText(`|${q2}⟩`, circStartX - 5, w2Y + 4);

    // Gate symbol
    const gateX = (circStartX + circEndX) / 2;

    if (gate.name === 'CNOT') {
      ctx.fillStyle = gate.color;
      ctx.beginPath();
      ctx.arc(gateX, w1Y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = gate.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gateX, w1Y);
      ctx.lineTo(gateX, w2Y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(gateX, w2Y, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(gateX, w2Y - 12);
      ctx.lineTo(gateX, w2Y + 12);
      ctx.moveTo(gateX - 12, w2Y);
      ctx.lineTo(gateX + 12, w2Y);
      ctx.stroke();
    } else if (gate.name === 'CZ') {
      ctx.fillStyle = gate.color;
      ctx.beginPath();
      ctx.arc(gateX, w1Y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(gateX, w2Y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = gate.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gateX, w1Y);
      ctx.lineTo(gateX, w2Y);
      ctx.stroke();
    } else {
      // SWAP
      ctx.strokeStyle = gate.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gateX - 8, w1Y - 8);
      ctx.lineTo(gateX + 8, w1Y + 8);
      ctx.moveTo(gateX + 8, w1Y - 8);
      ctx.lineTo(gateX - 8, w1Y + 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(gateX, w1Y);
      ctx.lineTo(gateX, w2Y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(gateX - 8, w2Y - 8);
      ctx.lineTo(gateX + 8, w2Y + 8);
      ctx.moveTo(gateX + 8, w2Y - 8);
      ctx.lineTo(gateX - 8, w2Y + 8);
      ctx.stroke();
    }

    // Output labels
    const testIn = [0, 0, 0, 0];
    testIn[inputState] = 1;
    const testOut = gate.transform(testIn);
    const outIdx = testOut.findIndex((v) => Math.abs(v) > 0.5);
    const outQ1 = Math.floor(outIdx / 2);
    const outQ2 = outIdx % 2;
    const outSign = testOut[outIdx] < 0 ? '−' : '';

    ctx.fillStyle = gate.color;
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    // The sign is a single overall phase on the joint state, so draw it
    // only once (on the top wire), not on each factor
    ctx.fillText(`${outSign}|${outQ1}⟩`, circEndX + 8, w1Y + 4);
    ctx.fillText(`|${outQ2}⟩`, circEndX + 8, w2Y + 4);

    // Description
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(gate.description, 400, circY + 50);
  }, [gate, inputState]);

  useEffect(() => {
    draw();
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
          <span className="text-sm text-muted-foreground">Gate:</span>
          {TWO_QUBIT_GATES.map((g, i) => (
            <button
              key={g.name}
              onClick={() => setGateIdx(i)}
              className={`px-4 py-1.5 rounded-md text-sm font-mono font-bold transition-colors ${
                gateIdx === i ? 'ring-2 scale-105' : 'hover:scale-105'
              }`}
              style={{
                backgroundColor: gateIdx === i ? `${g.color}25` : `${g.color}10`,
                color: g.color,
                borderWidth: 1,
                borderColor: gateIdx === i ? g.color : `${g.color}30`,
              }}
            >
              {g.name}
            </button>
          ))}

          <span className="text-sm text-muted-foreground ml-auto">Input:</span>
          {BASIS_LABELS.map((label, i) => (
            <ToggleButton
              pressed={inputState === i}
              onPressedChange={() => setInputState(i)}
              key={label}
              className="font-mono"
            >
              {label}
            </ToggleButton>
          ))}
        </div>
      </div>
    </div>
  );
}
