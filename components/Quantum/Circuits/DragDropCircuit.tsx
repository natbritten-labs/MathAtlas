'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * Drag-and-drop quantum circuit builder.
 * Click gates from the palette to place them on qubit wires.
 * Real-time state vector computation as you build.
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

type Matrix2 = [Complex, Complex, Complex, Complex]; // 2x2

const S2 = 1 / Math.SQRT2;

interface GateDef {
  name: string;
  matrix: Matrix2;
  color: string;
  qubits: 1 | 2; // 1-qubit or 2-qubit (CNOT)
}

const GATE_PALETTE: GateDef[] = [
  { name: 'H', matrix: [[S2, 0], [S2, 0], [S2, 0], [-S2, 0]], color: '#fbbf24', qubits: 1 },
  { name: 'X', matrix: [[0, 0], [1, 0], [1, 0], [0, 0]], color: '#f87171', qubits: 1 },
  { name: 'Y', matrix: [[0, 0], [0, -1], [0, 1], [0, 0]], color: '#4ade80', qubits: 1 },
  { name: 'Z', matrix: [[1, 0], [0, 0], [0, 0], [-1, 0]], color: '#60a5fa', qubits: 1 },
  { name: 'S', matrix: [[1, 0], [0, 0], [0, 0], [0, 1]], color: '#a78bfa', qubits: 1 },
  { name: 'T', matrix: [[1, 0], [0, 0], [0, 0], [Math.cos(Math.PI / 4), Math.sin(Math.PI / 4)]], color: '#f472b6', qubits: 1 },
  { name: 'CNOT', matrix: [[1, 0], [0, 0], [0, 0], [1, 0]], color: '#22d3ee', qubits: 2 },
];

interface PlacedGate {
  gate: GateDef;
  wire: number; // 0 or 1 (for single qubit), control wire for CNOT
  col: number; // time step column
}

const NUM_WIRES = 2;
const MAX_COLS = 8;

// Apply a 1-qubit gate to a 2-qubit state vector (4 elements)
function apply1QubitGate(state: Complex[], gate: Matrix2, wire: number): Complex[] {
  const result: Complex[] = [[0, 0], [0, 0], [0, 0], [0, 0]];
  for (let i = 0; i < 4; i++) {
    const q0 = (i >> 1) & 1; // wire 0 bit
    const q1 = i & 1;        // wire 1 bit
    for (let j = 0; j < 2; j++) {
      let targetIdx: number;
      if (wire === 0) {
        targetIdx = (j << 1) | q1;
        result[targetIdx] = cAdd(result[targetIdx], cMul(gate[j * 2 + q0], state[i]));
      } else {
        targetIdx = (q0 << 1) | j;
        result[targetIdx] = cAdd(result[targetIdx], cMul(gate[j * 2 + q1], state[i]));
      }
    }
  }
  return result;
}

// Apply CNOT: control=wire 0, target=wire 1
function applyCNOT(state: Complex[], controlWire: number): Complex[] {
  const result: Complex[] = [[0, 0], [0, 0], [0, 0], [0, 0]];
  for (let i = 0; i < 4; i++) {
    const q0 = (i >> 1) & 1;
    const q1 = i & 1;
    if (controlWire === 0) {
      // control=q0, target=q1
      if (q0 === 1) {
        const newIdx = (q0 << 1) | (q1 ^ 1);
        result[newIdx] = cAdd(result[newIdx], state[i]);
      } else {
        result[i] = cAdd(result[i], state[i]);
      }
    } else {
      // control=q1, target=q0
      if (q1 === 1) {
        const newIdx = ((q0 ^ 1) << 1) | q1;
        result[newIdx] = cAdd(result[newIdx], state[i]);
      } else {
        result[i] = cAdd(result[i], state[i]);
      }
    }
  }
  return result;
}

function simulateCircuit(gates: PlacedGate[]): Complex[] {
  let state: Complex[] = [[1, 0], [0, 0], [0, 0], [0, 0]]; // |00⟩

  // Sort by column (time step)
  const sorted = [...gates].sort((a, b) => a.col - b.col);

  for (const pg of sorted) {
    if (pg.gate.qubits === 2) {
      state = applyCNOT(state, pg.wire);
    } else {
      state = apply1QubitGate(state, pg.gate.matrix, pg.wire);
    }
  }

  return state;
}

const BASIS_LABELS = ['|00⟩', '|01⟩', '|10⟩', '|11⟩'];

export function DragDropCircuit() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gates, setGates] = useState<PlacedGate[]>([]);
  const [selectedGate, setSelectedGate] = useState<GateDef | null>(null);
  const [hoveredCell, setHoveredCell] = useState<{ wire: number; col: number } | null>(null);

  const WIDTH = 700;
  const HEIGHT = 380;

  // Grid geometry
  const gridX = 80;
  const gridY = 60;
  const cellW = 60;
  const cellH = 50;
  const wireStartX = gridX;
  const wireEndX = gridX + MAX_COLS * cellW;

  const getCell = useCallback(
    (x: number, y: number): { wire: number; col: number } | null => {
      const col = Math.floor((x - gridX) / cellW);
      const wire = Math.floor((y - gridY) / cellH);
      if (col >= 0 && col < MAX_COLS && wire >= 0 && wire < NUM_WIRES) {
        return { wire, col };
      }
      return null;
    },
    []
  );

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;

      const cell = getCell(x, y);
      if (!cell) return;

      // Check if there's already a gate here
      const existingIdx = gates.findIndex(
        (g) => g.col === cell.col && g.wire === cell.wire
      );

      if (existingIdx >= 0) {
        // Remove existing gate
        setGates((prev) => prev.filter((_, i) => i !== existingIdx));
        return;
      }

      // Also check for CNOT occupying this cell on the other wire
      const cnotIdx = gates.findIndex(
        (g) => g.col === cell.col && g.gate.qubits === 2
      );
      if (cnotIdx >= 0) {
        setGates((prev) => prev.filter((_, i) => i !== cnotIdx));
        return;
      }

      if (selectedGate) {
        setGates((prev) => [
          ...prev,
          { gate: selectedGate, wire: cell.wire, col: cell.col },
        ]);
      }
    },
    [gates, selectedGate, getCell]
  );

  const handleCanvasMove = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = WIDTH / rect.width;
      const scaleY = HEIGHT / rect.height;
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;
      setHoveredCell(getCell(x, y));
    },
    [getCell]
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // ---- Title ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Circuit Builder', 30, 25);

    if (selectedGate) {
      ctx.fillStyle = selectedGate.color;
      ctx.font = '11px monospace';
      ctx.fillText(`Selected: ${selectedGate.name} — click a cell to place, click existing gate to remove`, 170, 25);
    } else {
      ctx.fillStyle = '#475569';
      ctx.font = '11px monospace';
      ctx.fillText('Select a gate below, then click on the circuit grid to place it', 170, 25);
    }

    // ---- Wire labels ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText('q₀ |0⟩', gridX - 10, gridY + cellH / 2 + 4);
    ctx.fillText('q₁ |0⟩', gridX - 10, gridY + cellH + cellH / 2 + 4);

    // ---- Grid ----
    // Wires
    for (let w = 0; w < NUM_WIRES; w++) {
      const wy = gridY + w * cellH + cellH / 2;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(wireStartX, wy);
      ctx.lineTo(wireEndX, wy);
      ctx.stroke();
    }

    // Column dividers (faint)
    for (let c = 0; c <= MAX_COLS; c++) {
      const cx = gridX + c * cellW;
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, gridY);
      ctx.lineTo(cx, gridY + NUM_WIRES * cellH);
      ctx.stroke();
    }

    // Time step labels
    ctx.fillStyle = '#334155';
    ctx.font = '9px monospace';
    ctx.textAlign = 'center';
    for (let c = 0; c < MAX_COLS; c++) {
      ctx.fillText(`t${c}`, gridX + c * cellW + cellW / 2, gridY - 5);
    }

    // ---- Hover highlight ----
    if (hoveredCell && selectedGate) {
      const hx = gridX + hoveredCell.col * cellW;
      const hy = gridY + hoveredCell.wire * cellH;
      ctx.fillStyle = `${selectedGate.color}15`;
      ctx.fillRect(hx, hy, cellW, selectedGate.qubits === 2 ? cellH * 2 : cellH);
      ctx.strokeStyle = `${selectedGate.color}55`;
      ctx.lineWidth = 1;
      ctx.strokeRect(hx, hy, cellW, selectedGate.qubits === 2 ? cellH * 2 : cellH);
    }

    // ---- Placed gates ----
    for (const pg of gates) {
      const gx = gridX + pg.col * cellW + cellW / 2;

      if (pg.gate.qubits === 2) {
        // CNOT: control dot on control wire, ⊕ on target wire
        const controlY = gridY + pg.wire * cellH + cellH / 2;
        const targetWire = pg.wire === 0 ? 1 : 0;
        const targetY = gridY + targetWire * cellH + cellH / 2;

        // Control dot
        ctx.fillStyle = pg.gate.color;
        ctx.beginPath();
        ctx.arc(gx, controlY, 6, 0, Math.PI * 2);
        ctx.fill();

        // Vertical line
        ctx.strokeStyle = pg.gate.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(gx, controlY);
        ctx.lineTo(gx, targetY);
        ctx.stroke();

        // Target circle (⊕)
        ctx.beginPath();
        ctx.arc(gx, targetY, 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(gx, targetY - 14);
        ctx.lineTo(gx, targetY + 14);
        ctx.moveTo(gx - 14, targetY);
        ctx.lineTo(gx + 14, targetY);
        ctx.stroke();
      } else {
        // Single-qubit gate box
        const gy = gridY + pg.wire * cellH + cellH / 2;
        const boxW = 36;
        const boxH = 30;

        ctx.fillStyle = `${pg.gate.color}33`;
        ctx.fillRect(gx - boxW / 2, gy - boxH / 2, boxW, boxH);
        ctx.strokeStyle = pg.gate.color;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(gx - boxW / 2, gy - boxH / 2, boxW, boxH);

        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 13px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(pg.gate.name, gx, gy + 5);
      }
    }

    // ---- Output state ----
    const state = simulateCircuit(gates);
    const outY = gridY + NUM_WIRES * cellH + 30;

    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Output State:', 30, outY);

    // State vector equation
    let eqStr = '|ψ⟩ = ';
    const terms: string[] = [];
    for (let i = 0; i < 4; i++) {
      const mag = cMag2(state[i]);
      if (mag > 0.0001) {
        const r = state[i][0];
        const im = state[i][1];
        let coeff = '';
        if (Math.abs(im) < 0.001) {
          if (Math.abs(r - 1) < 0.001) coeff = '';
          else if (Math.abs(r + 1) < 0.001) coeff = '-';
          else if (Math.abs(Math.abs(r) - S2) < 0.01) coeff = r > 0 ? '1/√2·' : '-1/√2·';
          else coeff = `${r.toFixed(2)}·`;
        } else if (Math.abs(r) < 0.001) {
          if (Math.abs(im - 1) < 0.001) coeff = 'i·';
          else if (Math.abs(im + 1) < 0.001) coeff = '-i·';
          else coeff = `${im.toFixed(2)}i·`;
        } else {
          coeff = `(${r.toFixed(2)}+${im.toFixed(2)}i)·`;
        }
        terms.push(`${coeff}${BASIS_LABELS[i]}`);
      }
    }
    eqStr += terms.length > 0 ? terms.join(' + ').replace(/\+ -/g, '- ') : '0';

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '13px monospace';
    ctx.fillText(eqStr, 30, outY + 22);

    // Probability bars
    const barY = outY + 40;
    const barW = 120;
    const barH = 22;
    const barSpacing = 155;

    for (let i = 0; i < 4; i++) {
      const bx = 30 + i * barSpacing;
      const prob = cMag2(state[i]);

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx, barY, barW, barH);

      if (prob > 0.001) {
        const colors = ['#818cf8', '#22d3ee', '#fb923c', '#f472b6'];
        ctx.fillStyle = colors[i];
        ctx.fillRect(bx, barY, barW * prob, barH);
      }

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx, barY, barW, barH);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${BASIS_LABELS[i]}: ${(prob * 100).toFixed(1)}%`, bx, barY + barH + 14);
    }

    // ---- Entanglement indicator ----
    const entY = barY + barH + 32;
    // Check if state is entangled (not a product state)
    // For 2 qubits: entangled iff |a*d - b*c| > 0
    const det = Math.abs(
      (state[0][0] * state[3][0] - state[0][1] * state[3][1]) -
      (state[1][0] * state[2][0] - state[1][1] * state[2][1])
    ) + Math.abs(
      (state[0][0] * state[3][1] + state[0][1] * state[3][0]) -
      (state[1][0] * state[2][1] + state[1][1] * state[2][0])
    );

    if (det > 0.01 && gates.length > 0) {
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('ENTANGLED — this state cannot be written as a product of single-qubit states', 30, entY);
    } else if (gates.length > 0) {
      ctx.fillStyle = '#475569';
      ctx.font = '11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('Product state (not entangled)', 30, entY);
    }
  }, [gates, selectedGate, hoveredCell, wireEndX, wireStartX]);

  useEffect(() => {
    draw();
  }, [draw]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        className="w-full cursor-crosshair"
        style={{ maxWidth: WIDTH }}
        onClick={handleCanvasClick}
        onMouseMove={handleCanvasMove}
        onMouseLeave={() => setHoveredCell(null)}
      />

      <div className="p-4 border-t border-border space-y-3">
        {/* Gate palette */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Gate:</span>
          {GATE_PALETTE.map((g) => (
            <button
              key={g.name}
              onClick={() => setSelectedGate(selectedGate?.name === g.name ? null : g)}
              className={`px-3 py-1.5 rounded-md text-sm font-mono font-bold transition-all ${
                selectedGate?.name === g.name ? 'ring-2 scale-110' : 'hover:scale-105'
              }`}
              style={{
                backgroundColor: selectedGate?.name === g.name ? `${g.color}35` : `${g.color}15`,
                color: g.color,
                borderWidth: 1,
                borderColor: selectedGate?.name === g.name ? g.color : `${g.color}30`,
              }}
            >
              {g.name}
            </button>
          ))}
          <ActionButton onClick={() => setGates([])} size="default" className="font-mono ml-auto">
            Clear All
          </ActionButton>
        </div>

        <p className="text-xs text-muted-foreground">
          Select a gate, then click on the circuit grid to place it. Click an existing gate to remove it.
          CNOT uses the clicked wire as control and the other wire as target.
        </p>
      </div>
    </div>
  );
}
