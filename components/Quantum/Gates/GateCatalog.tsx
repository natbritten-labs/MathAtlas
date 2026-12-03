'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Visual catalog of quantum gates.
 * Click any gate to see its matrix, circuit symbol, effect, and key properties.
 */

interface GateEntry {
  name: string;
  symbol: string;
  qubits: 1 | 2;
  category: 'pauli' | 'phase' | 'rotation' | 'multi';
  matrix: string[][];
  description: string;
  properties: string[];
  color: string;
}

const GATES: GateEntry[] = [
  {
    name: 'Identity', symbol: 'I', qubits: 1, category: 'pauli',
    matrix: [['1', '0'], ['0', '1']],
    description: 'Does nothing — the quantum "no-op". Every gate times its inverse gives I.',
    properties: ['I² = I', 'Trivial rotation (0°)', 'Eigenvalues: 1, 1'],
    color: '#94a3b8',
  },
  {
    name: 'Pauli-X (NOT)', symbol: 'X', qubits: 1, category: 'pauli',
    matrix: [['0', '1'], ['1', '0']],
    description: 'Bit flip: swaps |0⟩ and |1⟩. Equivalent to a classical NOT gate. 180° rotation around X-axis.',
    properties: ['X² = I', 'Self-inverse', 'Eigenvalues: +1, −1'],
    color: '#f87171',
  },
  {
    name: 'Pauli-Y', symbol: 'Y', qubits: 1, category: 'pauli',
    matrix: [['0', '−i'], ['i', '0']],
    description: 'Combined bit flip and phase flip. 180° rotation around Y-axis.',
    properties: ['Y² = I', 'Y = iXZ', 'Eigenvalues: +1, −1'],
    color: '#4ade80',
  },
  {
    name: 'Pauli-Z', symbol: 'Z', qubits: 1, category: 'pauli',
    matrix: [['1', '0'], ['0', '−1']],
    description: 'Phase flip: leaves |0⟩ alone, maps |1⟩ to −|1⟩. 180° rotation around Z-axis.',
    properties: ['Z² = I', 'Self-inverse', 'Eigenvalues: +1, −1'],
    color: '#60a5fa',
  },
  {
    name: 'Hadamard', symbol: 'H', qubits: 1, category: 'rotation',
    matrix: [['1/√2', '1/√2'], ['1/√2', '−1/√2']],
    description: 'Creates superposition: |0⟩ → |+⟩, |1⟩ → |−⟩. The most important single-qubit gate.',
    properties: ['H² = I', 'Self-inverse', 'HXH = Z, HZH = X'],
    color: '#fbbf24',
  },
  {
    name: 'S (Phase)', symbol: 'S', qubits: 1, category: 'phase',
    matrix: [['1', '0'], ['0', 'i']],
    description: 'Quarter-turn: adds 90° phase to |1⟩. Square root of Z.',
    properties: ['S² = Z', '√Z gate', 'S† is the inverse'],
    color: '#a78bfa',
  },
  {
    name: 'T (π/8)', symbol: 'T', qubits: 1, category: 'phase',
    matrix: [['1', '0'], ['0', 'e^(iπ/4)']],
    description: 'Eighth-turn: adds 45° phase to |1⟩. Fourth root of Z. Key for universality.',
    properties: ['T⁴ = Z', '⁴√Z gate', 'Enables universal computation'],
    color: '#f472b6',
  },
  {
    name: 'CNOT', symbol: 'CX', qubits: 2, category: 'multi',
    matrix: [['1','0','0','0'], ['0','1','0','0'], ['0','0','0','1'], ['0','0','1','0']],
    description: 'Controlled-NOT: flips target qubit if control is |1⟩. Creates entanglement.',
    properties: ['CNOT² = I', 'Self-inverse', 'Creates Bell states with H'],
    color: '#22d3ee',
  },
  {
    name: 'CZ', symbol: 'CZ', qubits: 2, category: 'multi',
    matrix: [['1','0','0','0'], ['0','1','0','0'], ['0','0','1','0'], ['0','0','0','−1']],
    description: 'Controlled-Z: applies Z to target if control is |1⟩. Symmetric between qubits.',
    properties: ['CZ² = I', 'Symmetric: CZ = ZC', 'CZ = (I⊗H)CNOT(I⊗H)'],
    color: '#06b6d4',
  },
  {
    name: 'SWAP', symbol: 'SW', qubits: 2, category: 'multi',
    matrix: [['1','0','0','0'], ['0','0','1','0'], ['0','1','0','0'], ['0','0','0','1']],
    description: 'Swaps two qubits. Can be decomposed into three CNOTs.',
    properties: ['SWAP² = I', 'Self-inverse', '= CNOT · CNOT\' · CNOT'],
    color: '#fb923c',
  },
];

export function GateCatalog() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeGate, setActiveGate] = useState<GateEntry>(GATES[4]); // Start with Hadamard

  const WIDTH = 700;
  const HEIGHT = 340;

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const g = activeGate;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // ---- Gate name and symbol ----
    ctx.fillStyle = g.color;
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'left';
    fillMathText(ctx, g.name, 30, 35);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    fillMathText(ctx, `${g.qubits}-qubit gate`, 30, 55);

    // ---- Circuit symbol ----
    const symX = 30;
    const symY = 80;

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.fillText('Circuit symbol:', symX, symY - 5);

    if (g.qubits === 1) {
      // Single wire + gate box
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(symX, symY + 25);
      ctx.lineTo(symX + 130, symY + 25);
      ctx.stroke();

      ctx.fillStyle = `${g.color}33`;
      ctx.fillRect(symX + 40, symY + 5, 50, 40);
      ctx.strokeStyle = g.color;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(symX + 40, symY + 5, 50, 40);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      fillMathText(ctx, g.symbol, symX + 65, symY + 32);
    } else {
      // Two wires
      const w1Y = symY + 15;
      const w2Y = symY + 55;

      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(symX, w1Y);
      ctx.lineTo(symX + 130, w1Y);
      ctx.moveTo(symX, w2Y);
      ctx.lineTo(symX + 130, w2Y);
      ctx.stroke();

      if (g.symbol === 'CX') {
        // CNOT: control dot + target ⊕
        ctx.fillStyle = g.color;
        ctx.beginPath();
        ctx.arc(symX + 65, w1Y, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = g.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(symX + 65, w1Y);
        ctx.lineTo(symX + 65, w2Y);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(symX + 65, w2Y, 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(symX + 65, w2Y - 12);
        ctx.lineTo(symX + 65, w2Y + 12);
        ctx.moveTo(symX + 53, w2Y);
        ctx.lineTo(symX + 77, w2Y);
        ctx.stroke();
      } else if (g.symbol === 'CZ') {
        // CZ: two control dots
        ctx.fillStyle = g.color;
        ctx.beginPath();
        ctx.arc(symX + 65, w1Y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(symX + 65, w2Y, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = g.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(symX + 65, w1Y);
        ctx.lineTo(symX + 65, w2Y);
        ctx.stroke();
      } else {
        // SWAP: crossed lines
        ctx.strokeStyle = g.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(symX + 57, w1Y - 8);
        ctx.lineTo(symX + 73, w1Y + 8);
        ctx.moveTo(symX + 73, w1Y - 8);
        ctx.lineTo(symX + 57, w1Y + 8);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(symX + 65, w1Y);
        ctx.lineTo(symX + 65, w2Y);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(symX + 57, w2Y - 8);
        ctx.lineTo(symX + 73, w2Y + 8);
        ctx.moveTo(symX + 73, w2Y - 8);
        ctx.lineTo(symX + 57, w2Y + 8);
        ctx.stroke();
      }
    }

    // ---- Matrix ----
    const matX = 210;
    const matY = 70;

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Matrix:', matX, matY - 5);

    const rows = g.matrix.length;
    const cols = g.matrix[0].length;
    const cellW = g.qubits === 1 ? 60 : 48;
    const cellH = g.qubits === 1 ? 28 : 22;

    // Bracket lines
    ctx.strokeStyle = g.color;
    ctx.lineWidth = 2;
    const bracketPad = 5;
    // Left bracket
    ctx.beginPath();
    ctx.moveTo(matX + bracketPad + 5, matY);
    ctx.lineTo(matX + bracketPad, matY);
    ctx.lineTo(matX + bracketPad, matY + rows * cellH);
    ctx.lineTo(matX + bracketPad + 5, matY + rows * cellH);
    ctx.stroke();
    // Right bracket
    const rightEdge = matX + bracketPad + cols * cellW + 5;
    ctx.beginPath();
    ctx.moveTo(rightEdge - 5, matY);
    ctx.lineTo(rightEdge, matY);
    ctx.lineTo(rightEdge, matY + rows * cellH);
    ctx.lineTo(rightEdge - 5, matY + rows * cellH);
    ctx.stroke();

    // Matrix entries
    ctx.font = g.qubits === 1 ? '14px monospace' : '11px monospace';
    ctx.textAlign = 'center';
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const val = g.matrix[r][c];
        ctx.fillStyle = val === '0' ? '#334155' : '#e2e8f0';
        fillMathText(ctx, val,
          matX + bracketPad + 10 + c * cellW + cellW / 2,
          matY + r * cellH + cellH / 2 + 4
        );
      }
    }

    // ---- Description ----
    const descX = 30;
    const descY = 195;

    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';

    // Word wrap
    const words = g.description.split(' ');
    let line = '';
    let lineY = descY;

    for (const word of words) {
      const test = line + word + ' ';
      if (ctx.measureText(test).width > WIDTH - 60) {
        fillMathText(ctx, line, descX, lineY);
        line = word + ' ';
        lineY += 17;
      } else {
        line = test;
      }
    }
    fillMathText(ctx, line, descX, lineY);

    // ---- Properties ----
    const propY = lineY + 30;
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.fillText('Properties:', descX, propY);

    g.properties.forEach((prop, i) => {
      ctx.fillStyle = g.color;
      ctx.font = '11px monospace';
      fillMathText(ctx, `• ${prop}`, descX + 10, propY + 18 + i * 16);
    });

    // ---- Basis state mappings ----
    const mapX = 420;
    const mapY = 70;

    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Action on basis states:', mapX, mapY - 5);

    if (g.qubits === 1) {
      const mappings: [string, string][] = [];
      // Compute from matrix
      const m = g.matrix;
      mappings.push(['|0⟩', `${m[0][0]}|0⟩ + ${m[1][0]}|1⟩`]);
      mappings.push(['|1⟩', `${m[0][1]}|0⟩ + ${m[1][1]}|1⟩`]);

      mappings.forEach(([from, to], i) => {
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '12px monospace';
        fillMathText(ctx, `${from}  →  ${to}`, mapX, mapY + 15 + i * 22);
      });
    } else {
      const labels = ['|00⟩', '|01⟩', '|10⟩', '|11⟩'];
      for (let i = 0; i < 4; i++) {
        // Find which output basis state has a nonzero entry
        let out = '';
        for (let j = 0; j < 4; j++) {
          if (g.matrix[j][i] !== '0') {
            const coeff = g.matrix[j][i] === '1' ? '' : g.matrix[j][i] === '−1' ? '−' : g.matrix[j][i];
            out += (out ? ' + ' : '') + coeff + labels[j];
          }
        }
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '11px monospace';
        fillMathText(ctx, `${labels[i]} → ${out}`, mapX, mapY + 15 + i * 18);
      }
    }
  }, [activeGate]);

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
        {/* Category groups */}
        {[
          { key: 'pauli', label: 'Pauli Gates' },
          { key: 'rotation', label: 'Rotation' },
          { key: 'phase', label: 'Phase Gates' },
          { key: 'multi', label: '2-Qubit Gates' },
        ].map((cat) => (
          <div key={cat.key} className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground w-20"><MathText>{cat.label}</MathText>:</span>
            <div className="flex flex-wrap gap-1.5">
              {GATES.filter((g) => g.category === cat.key).map((g) => (
                <button
                  key={g.symbol}
                  onClick={() => setActiveGate(g)}
                  className={`px-3 py-1.5 rounded-md text-sm font-mono font-bold transition-all ${
                    activeGate.symbol === g.symbol ? 'scale-105 ring-2' : 'hover:scale-105'
                  }`}
                  style={{
                    backgroundColor: activeGate.symbol === g.symbol ? `${g.color}25` : `${g.color}10`,
                    color: g.color,
                    borderWidth: 1,
                    borderColor: activeGate.symbol === g.symbol ? g.color : `${g.color}30`,
                  }}
                >
                  <MathText>{g.symbol}</MathText>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
