'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Gate {
  type: 'AND' | 'OR' | 'NOT' | 'NAND' | 'XOR';
  x: number;
  y: number;
  inputs: number[]; // indices into wire values
  output: number;
}

interface CircuitDef {
  label: string;
  formula: string;
  inputCount: number;
  inputLabels: string[];
  gates: Gate[];
  wireCount: number;
}

function evalGate(type: string, a: boolean, b: boolean): boolean {
  switch (type) {
    case 'AND': return a && b;
    case 'OR': return a || b;
    case 'NOT': return !a;
    case 'NAND': return !(a && b);
    case 'XOR': return a !== b;
    default: return false;
  }
}

function buildCircuits(): CircuitDef[] {
  return [
    {
      label: 'AND Gate', formula: 'A \u2227 B', inputCount: 2, inputLabels: ['A', 'B'],
      wireCount: 3, gates: [{ type: 'AND', x: 250, y: 100, inputs: [0, 1], output: 2 }],
    },
    {
      label: 'OR Gate', formula: 'A \u2228 B', inputCount: 2, inputLabels: ['A', 'B'],
      wireCount: 3, gates: [{ type: 'OR', x: 250, y: 100, inputs: [0, 1], output: 2 }],
    },
    {
      label: 'NOT Gate', formula: '\u00acA', inputCount: 1, inputLabels: ['A'],
      wireCount: 2, gates: [{ type: 'NOT', x: 250, y: 100, inputs: [0, 0], output: 1 }],
    },
    {
      label: 'NAND Gate', formula: '\u00ac(A \u2227 B)', inputCount: 2, inputLabels: ['A', 'B'],
      wireCount: 3, gates: [{ type: 'NAND', x: 250, y: 100, inputs: [0, 1], output: 2 }],
    },
    {
      label: 'XOR from NANDs', formula: 'A \u2295 B', inputCount: 2, inputLabels: ['A', 'B'],
      wireCount: 6,
      gates: [
        { type: 'NAND', x: 200, y: 70, inputs: [0, 1], output: 2 },
        { type: 'NAND', x: 200, y: 130, inputs: [0, 2], output: 3 },
        { type: 'NAND', x: 200, y: 190, inputs: [1, 2], output: 4 },
        { type: 'NAND', x: 350, y: 130, inputs: [3, 4], output: 5 },
      ],
    },
    {
      label: 'Half Adder', formula: 'Sum=A\u2295B, Carry=A\u2227B', inputCount: 2, inputLabels: ['A', 'B'],
      wireCount: 4,
      gates: [
        { type: 'XOR', x: 250, y: 70, inputs: [0, 1], output: 2 },
        { type: 'AND', x: 250, y: 160, inputs: [0, 1], output: 3 },
      ],
    },
  ];
}

const CIRCUITS = buildCircuits();

export function LogicCircuitBuilderDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [circuitIdx, setCircuitIdx] = useState(0);
  const [inputs, setInputs] = useState<boolean[]>([false, false]);

  const circuit = CIRCUITS[circuitIdx];

  const toggleInput = useCallback((i: number) => {
    setInputs(prev => {
      const next = [...prev];
      next[i] = !next[i];
      return next;
    });
  }, []);

  const wireValues = useCallback((): boolean[] => {
    const wires = new Array<boolean>(circuit.wireCount).fill(false);
    for (let i = 0; i < circuit.inputCount; i++) {
      wires[i] = inputs[i] ?? false;
    }
    for (const gate of circuit.gates) {
      const a = wires[gate.inputs[0]];
      const b = wires[gate.inputs[1]];
      wires[gate.output] = evalGate(gate.type, a, b);
    }
    return wires;
  }, [circuit, inputs]);

  const wires = wireValues();
  const canvasW = 500;
  const canvasH = 240;

  useEffect(() => {
    if (inputs.length !== circuit.inputCount) {
      setInputs(new Array(circuit.inputCount).fill(false));
    }
  }, [circuit.inputCount, inputs.length]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = canvasW * dpr;
    canvas.height = canvasH * dpr;
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, canvasW, canvasH);

    const trueColor = '#3b82f6';
    const falseColor = '#6b7280';

    // Draw gate
    function drawGate(gate: Gate, inputA: boolean, inputB: boolean, output: boolean) {
      if (!ctx) return;
      const { x, y, type } = gate;
      const w = 60;
      const h = 40;

      ctx.save();

      // Gate body
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = output ? trueColor : falseColor;
      ctx.lineWidth = 2;

      if (type === 'NOT') {
        // Triangle
        ctx.beginPath();
        ctx.moveTo(x - w / 2, y - h / 2);
        ctx.lineTo(x + w / 2 - 8, y);
        ctx.lineTo(x - w / 2, y + h / 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Bubble
        ctx.beginPath();
        ctx.arc(x + w / 2 - 4, y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (type === 'AND' || type === 'NAND') {
        ctx.beginPath();
        ctx.moveTo(x - w / 2, y - h / 2);
        ctx.lineTo(x, y - h / 2);
        ctx.arc(x, y, h / 2, -Math.PI / 2, Math.PI / 2);
        ctx.lineTo(x - w / 2, y + h / 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (type === 'NAND') {
          ctx.beginPath();
          ctx.arc(x + h / 2 + 5, y, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      } else {
        // OR, XOR
        ctx.beginPath();
        ctx.moveTo(x - w / 2, y - h / 2);
        ctx.quadraticCurveTo(x - w / 4, y, x - w / 2, y + h / 2);
        ctx.quadraticCurveTo(x + w / 4, y + h / 2, x + w / 2, y);
        ctx.quadraticCurveTo(x + w / 4, y - h / 2, x - w / 2, y - h / 2);
        ctx.fill();
        ctx.stroke();
        if (type === 'XOR') {
          ctx.beginPath();
          ctx.moveTo(x - w / 2 - 6, y - h / 2);
          ctx.quadraticCurveTo(x - w / 4 - 6, y, x - w / 2 - 6, y + h / 2);
          ctx.stroke();
        }
      }

      // Gate label
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 10px system-ui';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(type, x - 5, y);

      // Input wires
      if (type === 'NOT') {
        ctx.strokeStyle = inputA ? trueColor : falseColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - w / 2 - 40, y);
        ctx.lineTo(x - w / 2, y);
        ctx.stroke();
      } else {
        ctx.strokeStyle = inputA ? trueColor : falseColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x - w / 2 - 40, y - 12);
        ctx.lineTo(x - w / 2, y - 12);
        ctx.stroke();

        ctx.strokeStyle = inputB ? trueColor : falseColor;
        ctx.beginPath();
        ctx.moveTo(x - w / 2 - 40, y + 12);
        ctx.lineTo(x - w / 2, y + 12);
        ctx.stroke();
      }

      // Output wire
      const outX = type === 'NAND' ? x + h / 2 + 10 : type === 'NOT' ? x + w / 2 + 2 : x + w / 2;
      ctx.strokeStyle = output ? trueColor : falseColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(outX, y);
      ctx.lineTo(outX + 40, y);
      ctx.stroke();

      ctx.restore();
    }

    // Draw all gates
    for (const gate of circuit.gates) {
      const a = wires[gate.inputs[0]];
      const b = wires[gate.inputs[1]];
      const out = wires[gate.output];
      drawGate(gate, a, b, out);
    }

    // Title
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 14px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText(circuit.formula, canvasW / 2, 22);
  }, [circuit, wires, canvasW, canvasH]);

  // Final outputs
  const outputWires = circuit.gates.filter(g =>
    !circuit.gates.some(g2 => g2.inputs.includes(g.output))
  );

  return (
    <>
      <div className="flex flex-wrap gap-2 mb-4">
        {CIRCUITS.map((c, i) => (
          <ToggleButton
            pressed={circuitIdx === i}
            onPressedChange={() => { setCircuitIdx(i); setInputs(new Array(CIRCUITS[i].inputCount).fill(false)); }}
            key={i}
          >
            {c.label}
          </ToggleButton>
        ))}
      </div>

      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 rounded-lg p-3 border-2 border-primary/30 mb-4">
        <canvas ref={canvasRef} style={{ width: canvasW, height: canvasH }}
          className="w-full h-auto bg-gray-900 rounded" />
      </div>

      {/* Input toggles */}
      <div className="flex gap-4 mb-4 justify-center">
        {circuit.inputLabels.map((label, i) => (
          <button key={i} onClick={() => toggleInput(i)}
            className={`px-6 py-3 rounded-lg font-bold text-sm transition-all ${
              inputs[i]
                ? 'bg-primary text-primary-foreground shadow-lg shadow-blue-500/30'
                : 'bg-gray-300 dark:bg-gray-700 text-foreground/80'
            }`}>
            {label} = {inputs[i] ? '1' : '0'}
          </button>
        ))}
      </div>

      {/* Output display */}
      <div className="bg-primary/10 rounded-lg p-3 border border-primary/30 text-center">
        <span className="text-sm font-semibold text-module">
          Output: {outputWires.map(g => wires[g.output] ? '1 (true)' : '0 (false)').join(', ')}
        </span>
      </div>
    </>
  );
}
