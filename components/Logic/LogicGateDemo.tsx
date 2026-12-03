'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface GateDef {
  type: 'AND' | 'OR' | 'NOT';
  x: number; y: number;
  in1: number; in2: number;
  out: number;
}

interface Circuit {
  label: string; formula: string;
  inputCount: number; inputLabels: string[];
  wireCount: number; gates: GateDef[];
  outputLabels: string[];
}

const CIRCUITS: Circuit[] = [
  { label: 'AND gate', formula: 'A ∧ B', inputCount: 2, inputLabels: ['A', 'B'], wireCount: 3, outputLabels: ['Out'],
    gates: [{ type: 'AND', x: 300, y: 140, in1: 0, in2: 1, out: 2 }] },
  { label: 'OR gate', formula: 'A ∨ B', inputCount: 2, inputLabels: ['A', 'B'], wireCount: 3, outputLabels: ['Out'],
    gates: [{ type: 'OR', x: 300, y: 140, in1: 0, in2: 1, out: 2 }] },
  { label: 'NAND (NOT∘AND)', formula: '¬(A ∧ B)', inputCount: 2, inputLabels: ['A', 'B'], wireCount: 4, outputLabels: ['Out'],
    gates: [{ type: 'AND', x: 250, y: 140, in1: 0, in2: 1, out: 2 }, { type: 'NOT', x: 400, y: 140, in1: 2, in2: 2, out: 3 }] },
  { label: 'XOR from basic gates', formula: '(A∨B) ∧ ¬(A∧B)', inputCount: 2, inputLabels: ['A', 'B'], wireCount: 6, outputLabels: ['Out'],
    gates: [
      { type: 'OR', x: 220, y: 90, in1: 0, in2: 1, out: 2 },
      { type: 'AND', x: 220, y: 200, in1: 0, in2: 1, out: 3 },
      { type: 'NOT', x: 350, y: 200, in1: 3, in2: 3, out: 4 },
      { type: 'AND', x: 470, y: 140, in1: 2, in2: 4, out: 5 },
    ] },
  { label: 'Half Adder (sum + carry)', formula: 'Sum = XOR, Carry = AND', inputCount: 2, inputLabels: ['A', 'B'], wireCount: 7, outputLabels: ['Sum', 'Carry'],
    gates: [
      { type: 'OR', x: 210, y: 80, in1: 0, in2: 1, out: 2 },
      { type: 'AND', x: 210, y: 200, in1: 0, in2: 1, out: 3 },
      { type: 'NOT', x: 340, y: 200, in1: 3, in2: 3, out: 4 },
      { type: 'AND', x: 460, y: 100, in1: 2, in2: 4, out: 5 },
      { type: 'AND', x: 460, y: 220, in1: 0, in2: 1, out: 6 },
    ] },
];

function evalGate(type: string, a: boolean, b: boolean): boolean {
  if (type === 'AND') return a && b;
  if (type === 'OR') return a || b;
  return !a;
}

export function LogicGateDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [circIdx, setCircIdx] = useState(0);
  const [inputs, setInputs] = useState<boolean[]>([false, false]);
  const W = 700; const H = 320;

  const circ = CIRCUITS[circIdx];

  const wires = useCallback((): boolean[] => {
    const w = new Array<boolean>(circ.wireCount).fill(false);
    for (let i = 0; i < circ.inputCount; i++) w[i] = inputs[i] ?? false;
    for (const g of circ.gates) w[g.out] = evalGate(g.type, w[g.in1], w[g.in2]);
    return w;
  }, [circ, inputs])();

  const outputs = circ.gates.filter(g => !circ.gates.some(g2 => g2.in1 === g.out || g2.in2 === g.out));

  const draw = useCallback(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = '#0a0a1a'; ctx.fillRect(0, 0, W, H);

    const hi = '#3b82f6'; const lo = '#4b5563';

    // Draw input switches
    for (let i = 0; i < circ.inputCount; i++) {
      const y = circ.inputCount === 1 ? H / 2 : 80 + i * (H - 160);
      const on = inputs[i] ?? false;
      ctx.fillStyle = on ? hi : lo; ctx.strokeStyle = on ? '#60a5fa' : '#6b7280'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(50, y, 20, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 14px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`${circ.inputLabels[i]}=${on ? '1' : '0'}`, 50, y);
    }

    // Draw gates
    for (const g of circ.gates) {
      const out = wires[g.out];
      ctx.fillStyle = '#1e293b'; ctx.strokeStyle = out ? hi : lo; ctx.lineWidth = 2;
      const gw = 60; const gh = 40;
      ctx.beginPath(); ctx.roundRect(g.x - gw / 2, g.y - gh / 2, gw, gh, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(g.type, g.x, g.y);
    }

    // Draw wires between gates
    const wireColor = (idx: number) => wires[idx] ? hi : lo;

    for (const g of circ.gates) {
      // Input wires
      const inputPos = (wireIdx: number): [number, number] => {
        // Is it a circuit input?
        if (wireIdx < circ.inputCount) {
          const y = circ.inputCount === 1 ? H / 2 : 80 + wireIdx * (H - 160);
          return [70, y];
        }
        // Find the gate that outputs this wire
        const src = circ.gates.find(sg => sg.out === wireIdx);
        if (src) return [src.x + 30, src.y];
        return [0, 0];
      };

      if (g.type === 'NOT') {
        const [sx, sy] = inputPos(g.in1);
        ctx.strokeStyle = wireColor(g.in1); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(g.x - 30, g.y); ctx.stroke();
      } else {
        const [sx1, sy1] = inputPos(g.in1);
        ctx.strokeStyle = wireColor(g.in1); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(sx1, sy1);
        ctx.lineTo(sx1 + (g.x - 30 - sx1) * 0.5, sy1);
        ctx.lineTo(sx1 + (g.x - 30 - sx1) * 0.5, g.y - 10);
        ctx.lineTo(g.x - 30, g.y - 10); ctx.stroke();

        const [sx2, sy2] = inputPos(g.in2);
        ctx.strokeStyle = wireColor(g.in2); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(sx2, sy2);
        ctx.lineTo(sx2 + (g.x - 30 - sx2) * 0.5, sy2);
        ctx.lineTo(sx2 + (g.x - 30 - sx2) * 0.5, g.y + 10);
        ctx.lineTo(g.x - 30, g.y + 10); ctx.stroke();
      }
    }

    // Output wires and labels
    outputs.forEach((g, i) => {
      const ox = g.x + 30;
      ctx.strokeStyle = wireColor(g.out); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ox, g.y); ctx.lineTo(W - 60, g.y); ctx.stroke();
      ctx.fillStyle = wires[g.out] ? '#60a5fa' : '#6b7280';
      ctx.font = 'bold 14px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(`${circ.outputLabels[i] ?? 'Out'} = ${wires[g.out] ? '1' : '0'}`, W - 55, g.y);
    });

    // Formula
    ctx.fillStyle = '#94a3b8'; ctx.font = '13px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(circ.formula, W / 2, H - 12);
  }, [circ, inputs, wires, outputs, W, H]);

  useEffect(() => { draw(); }, [draw]);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const ctx = canvas.getContext('2d'); if (ctx) ctx.scale(dpr, dpr);
    draw();
  }, [draw, W, H]);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current; if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * (H / rect.height);
    for (let i = 0; i < circ.inputCount; i++) {
      const y = circ.inputCount === 1 ? H / 2 : 80 + i * (H - 160);
      if (Math.hypot(mx - 50, my - y) < 24) {
        setInputs(prev => { const n = [...prev]; n[i] = !n[i]; return n; });
        return;
      }
    }
  }, [circ, W, H]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas ref={canvasRef} style={{ width: W, height: H, maxWidth: '100%' }} className="w-full cursor-pointer" onClick={handleClick} />
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">Circuit</label>
          <div className="flex flex-wrap gap-1.5">
            {CIRCUITS.map((c, i) => (
              <ToggleButton
                pressed={circIdx === i}
                onPressedChange={() => { setCircIdx(i); setInputs(new Array(CIRCUITS[i].inputCount).fill(false)); }}
                key={i}
              >
                {c.label}
              </ToggleButton>
            ))}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Click the input circles on the canvas to toggle 0/1. Blue wires carry signal 1, gray carry 0.</p>
      </div>
    </div>
  );
}
