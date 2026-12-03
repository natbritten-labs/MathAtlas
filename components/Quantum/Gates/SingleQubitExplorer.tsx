'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * Single-qubit gate explorer.
 * Shows input state, gate matrix, output state, and probability bars.
 * Apply gates sequentially and see the state evolve.
 */

// Complex number helpers
type Complex = [number, number]; // [real, imag]

function cMul(a: Complex, b: Complex): Complex {
  return [a[0]*b[0] - a[1]*b[1], a[0]*b[1] + a[1]*b[0]];
}

function cAdd(a: Complex, b: Complex): Complex {
  return [a[0]+b[0], a[1]+b[1]];
}

function cMag2(a: Complex): number {
  return a[0]*a[0] + a[1]*a[1];
}

function cStr(c: Complex): string {
  const r = c[0];
  const i = c[1];
  if (Math.abs(i) < 0.001) return r.toFixed(3);
  if (Math.abs(r) < 0.001) return `${i.toFixed(3)}i`;
  return `${r.toFixed(2)}${i >= 0 ? '+' : ''}${i.toFixed(2)}i`;
}

interface Gate {
  name: string;
  matrix: [Complex, Complex, Complex, Complex]; // [a,b,c,d] for [[a,b],[c,d]]
  color: string;
}

const SQRT2_INV: number = 1 / Math.SQRT2;

const GATES: Gate[] = [
  { name: 'X', matrix: [[0,0],[1,0],[1,0],[0,0]], color: '#f87171' },
  { name: 'Y', matrix: [[0,0],[0,-1],[0,1],[0,0]], color: '#4ade80' },
  { name: 'Z', matrix: [[1,0],[0,0],[0,0],[-1,0]], color: '#60a5fa' },
  { name: 'H', matrix: [[SQRT2_INV,0],[SQRT2_INV,0],[SQRT2_INV,0],[-SQRT2_INV,0]], color: '#fbbf24' },
  { name: 'S', matrix: [[1,0],[0,0],[0,0],[0,1]], color: '#a78bfa' },
  { name: 'T', matrix: [[1,0],[0,0],[0,0],[Math.cos(Math.PI/4), Math.sin(Math.PI/4)]], color: '#f472b6' },
  { name: 'S†', matrix: [[1,0],[0,0],[0,0],[0,-1]], color: '#c084fc' },
  { name: '√X', matrix: [[0.5,0.5],[0.5,-0.5],[0.5,-0.5],[0.5,0.5]], color: '#fb923c' },
];

function applyGate(state: [Complex, Complex], gate: Gate): [Complex, Complex] {
  const [a, b, c, d] = gate.matrix;
  const [s0, s1] = state;
  return [
    cAdd(cMul(a, s0), cMul(b, s1)),
    cAdd(cMul(c, s0), cMul(d, s1)),
  ];
}

export function SingleQubitExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [state, setState] = useState<[Complex, Complex]>([[1, 0], [0, 0]]); // |0⟩
  const [history, setHistory] = useState<string[]>([]);

  const WIDTH = 700;
  const HEIGHT = 300;

  const apply = useCallback((gate: Gate) => {
    setState((s) => applyGate(s, gate));
    setHistory((h) => [...h, gate.name]);
  }, []);

  const reset = useCallback(() => {
    setState([[1, 0], [0, 0]]);
    setHistory([]);
  }, []);

  const setStartState = useCallback((s: [Complex, Complex], label: string) => {
    setState(s);
    setHistory([`start:${label}`]);
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const p0 = cMag2(state[0]);
    const p1 = cMag2(state[1]);

    // ---- State display ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Current State:', 30, 25);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`|ψ⟩ = (${cStr(state[0])})|0⟩ + (${cStr(state[1])})|1⟩`, 30, 50);

    // ---- Probability bars ----
    const barX = 30;
    const barW = 250;
    const barH = 28;

    // |0⟩
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(barX, 70, barW, barH);
    ctx.fillStyle = '#818cf8';
    ctx.fillRect(barX, 70, barW * p0, barH);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(barX, 70, barW, barH);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`|0⟩: ${(p0 * 100).toFixed(1)}%`, barX + barW + 10, 89);

    // |1⟩
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(barX, 108, barW, barH);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(barX, 108, barW * p1, barH);
    ctx.strokeStyle = '#334155';
    ctx.strokeRect(barX, 108, barW, barH);

    ctx.fillText(`|1⟩: ${(p1 * 100).toFixed(1)}%`, barX + barW + 10, 127);

    // ---- Complex amplitude circles ----
    const circleR = 50;

    // α circle
    const c1x = 500;
    const c1y = 70;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(c1x, c1y, circleR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c1x, c1y);
    ctx.lineTo(c1x + state[0][0] * circleR, c1y - state[0][1] * circleR);
    ctx.stroke();

    ctx.fillStyle = '#818cf8';
    ctx.beginPath();
    ctx.arc(c1x + state[0][0] * circleR, c1y - state[0][1] * circleR, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#818cf8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('α', c1x, c1y + circleR + 14);

    // β circle
    const c2x = 630;
    const c2y = 70;
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(c2x, c2y, circleR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(c2x, c2y);
    ctx.lineTo(c2x + state[1][0] * circleR, c2y - state[1][1] * circleR);
    ctx.stroke();

    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(c2x + state[1][0] * circleR, c2y - state[1][1] * circleR, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#22d3ee';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('β', c2x, c2y + circleR + 14);

    // ---- Gate history ----
    const histY = 170;
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Gate sequence:', 30, histY);

    if (history.length > 0) {
      ctx.fillStyle = '#475569';
      ctx.fillText('|0⟩', 30, histY + 18);

      let hx = 55;
      const maxShow = 20;
      const showHist = history.slice(-maxShow);
      for (const gName of showHist) {
        if (gName.startsWith('start:')) {
          ctx.fillStyle = '#475569';
          ctx.fillText(gName.replace('start:', ''), 30, histY + 18);
          hx = 55;
          continue;
        }
        ctx.fillStyle = '#475569';
        ctx.fillText('→', hx, histY + 18);
        hx += 15;

        const gate = GATES.find((g) => g.name === gName);
        ctx.fillStyle = gate?.color ?? '#94a3b8';
        ctx.font = 'bold 11px monospace';
        ctx.fillText(gName, hx, histY + 18);
        hx += ctx.measureText(gName).width + 6;
        ctx.font = '10px monospace';
      }
    }

    // ---- Measurement simulation ----
    const simY = 210;
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('If measured now:', 30, simY);

    // Visual probability strip
    const stripW = WIDTH - 60;
    ctx.fillStyle = '#818cf8';
    ctx.fillRect(30, simY + 8, stripW * p0, 16);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(30 + stripW * p0, simY + 8, stripW * p1, 16);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(30, simY + 8, stripW, 16);

    if (p0 > 0.05) {
      ctx.fillStyle = '#fff';
      ctx.font = '9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('|0⟩', 30 + stripW * p0 / 2, simY + 19);
    }
    if (p1 > 0.05) {
      ctx.fillStyle = '#fff';
      ctx.fillText('|1⟩', 30 + stripW * p0 + stripW * p1 / 2, simY + 19);
    }

    // Normalization
    ctx.fillStyle = '#4ade80';
    ctx.font = '10px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`‖ψ‖² = ${(p0 + p1).toFixed(4)}`, WIDTH - 30, simY);
  }, [state, history]);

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
        {/* Gate buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Apply:</span>
          {GATES.map((g) => (
            <button
              key={g.name}
              onClick={() => apply(g)}
              className="px-3 py-1.5 rounded-md text-sm font-mono font-bold transition-all hover:scale-105"
              style={{ backgroundColor: `${g.color}18`, color: g.color, borderWidth: 1, borderColor: `${g.color}33` }}
            >
              {g.name}
            </button>
          ))}
        </div>

        {/* State presets and reset */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Start from:</span>
          <ActionButton onClick={() => { reset(); }}>|0⟩</ActionButton>
          <ActionButton onClick={() => setStartState([[0,0],[1,0]], '|1⟩')}>|1⟩</ActionButton>
          <ActionButton onClick={() => setStartState([[SQRT2_INV,0],[SQRT2_INV,0]], '|+⟩')}>|+⟩</ActionButton>
          <ActionButton onClick={() => setStartState([[SQRT2_INV,0],[-SQRT2_INV,0]], '|−⟩')}>|−⟩</ActionButton>
          <ActionButton onClick={() => setStartState([[SQRT2_INV,0],[0,SQRT2_INV]], '|i⟩')}>|i⟩</ActionButton>
          <ActionButton onClick={reset} className="ml-auto">Reset</ActionButton>
        </div>
      </div>
    </div>
  );
}
