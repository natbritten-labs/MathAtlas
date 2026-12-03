'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton } from '@/components/shared/DemoControls';

/**
 * Gate Algebra visualizer.
 * Interactive gate multiplication showing that gate order matters.
 * Demonstrates key identities: HZH=X, XX=I, SS=Z, etc.
 */

type Complex = [number, number];

function cMul(a: Complex, b: Complex): Complex {
  return [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
}

function cAdd(a: Complex, b: Complex): Complex {
  return [a[0] + b[0], a[1] + b[1]];
}

function cStr(c: Complex): string {
  const r = Math.round(c[0] * 1000) / 1000;
  const i = Math.round(c[1] * 1000) / 1000;
  if (Math.abs(i) < 0.001 && Math.abs(r) < 0.001) return '0';
  if (Math.abs(i) < 0.001) return fmtNum(r);
  if (Math.abs(r) < 0.001) return `${fmtNum(i)}i`;
  return `${fmtNum(r)}${i >= 0 ? '+' : ''}${fmtNum(i)}i`;
}

function fmtNum(n: number): string {
  if (Math.abs(n - 1) < 0.001) return '1';
  if (Math.abs(n + 1) < 0.001) return '-1';
  if (Math.abs(n - 0.707) < 0.01) return '1/√2';
  if (Math.abs(n + 0.707) < 0.01) return '-1/√2';
  return n.toFixed(2);
}

// 2x2 complex matrix as [a, b, c, d] for [[a,b],[c,d]]
type Matrix = [Complex, Complex, Complex, Complex];

function matMul(A: Matrix, B: Matrix): Matrix {
  const [a, b, c, d] = A;
  const [e, f, g, h] = B;
  return [
    cAdd(cMul(a, e), cMul(b, g)),
    cAdd(cMul(a, f), cMul(b, h)),
    cAdd(cMul(c, e), cMul(d, g)),
    cAdd(cMul(c, f), cMul(d, h)),
  ];
}

function isIdentity(M: Matrix): boolean {
  return (
    Math.abs(M[0][0] - 1) < 0.01 && Math.abs(M[0][1]) < 0.01 &&
    Math.abs(M[1][0]) < 0.01 && Math.abs(M[1][1]) < 0.01 &&
    Math.abs(M[2][0]) < 0.01 && Math.abs(M[2][1]) < 0.01 &&
    Math.abs(M[3][0] - 1) < 0.01 && Math.abs(M[3][1]) < 0.01
  );
}

function isNegIdentity(M: Matrix): boolean {
  return (
    Math.abs(M[0][0] + 1) < 0.01 && Math.abs(M[0][1]) < 0.01 &&
    Math.abs(M[1][0]) < 0.01 && Math.abs(M[1][1]) < 0.01 &&
    Math.abs(M[2][0]) < 0.01 && Math.abs(M[2][1]) < 0.01 &&
    Math.abs(M[3][0] + 1) < 0.01 && Math.abs(M[3][1]) < 0.01
  );
}

function matchesGate(M: Matrix, gates: GateEntry[]): string | null {
  if (isIdentity(M)) return 'I';
  if (isNegIdentity(M)) return '-I';
  for (const g of gates) {
    const gm = g.matrix;
    const match = (
      Math.abs(M[0][0] - gm[0][0]) < 0.01 && Math.abs(M[0][1] - gm[0][1]) < 0.01 &&
      Math.abs(M[1][0] - gm[1][0]) < 0.01 && Math.abs(M[1][1] - gm[1][1]) < 0.01 &&
      Math.abs(M[2][0] - gm[2][0]) < 0.01 && Math.abs(M[2][1] - gm[2][1]) < 0.01 &&
      Math.abs(M[3][0] - gm[3][0]) < 0.01 && Math.abs(M[3][1] - gm[3][1]) < 0.01
    );
    if (match) return g.name;
    // Check negated
    const negMatch = (
      Math.abs(M[0][0] + gm[0][0]) < 0.01 && Math.abs(M[0][1] + gm[0][1]) < 0.01 &&
      Math.abs(M[1][0] + gm[1][0]) < 0.01 && Math.abs(M[1][1] + gm[1][1]) < 0.01 &&
      Math.abs(M[2][0] + gm[2][0]) < 0.01 && Math.abs(M[2][1] + gm[2][1]) < 0.01 &&
      Math.abs(M[3][0] + gm[3][0]) < 0.01 && Math.abs(M[3][1] + gm[3][1]) < 0.01
    );
    if (negMatch) return `-${g.name}`;
    // Check i * gate
    const iMatch = (
      Math.abs(M[0][0] + gm[0][1]) < 0.01 && Math.abs(M[0][1] - gm[0][0]) < 0.01 &&
      Math.abs(M[1][0] + gm[1][1]) < 0.01 && Math.abs(M[1][1] - gm[1][0]) < 0.01 &&
      Math.abs(M[2][0] + gm[2][1]) < 0.01 && Math.abs(M[2][1] - gm[2][0]) < 0.01 &&
      Math.abs(M[3][0] + gm[3][1]) < 0.01 && Math.abs(M[3][1] - gm[3][0]) < 0.01
    );
    if (iMatch) return `i${g.name}`;
  }
  return null;
}

interface GateEntry {
  name: string;
  matrix: Matrix;
  color: string;
}

const S2 = 1 / Math.SQRT2;

const ALGEBRA_GATES: GateEntry[] = [
  { name: 'I', matrix: [[1, 0], [0, 0], [0, 0], [1, 0]], color: '#94a3b8' },
  { name: 'X', matrix: [[0, 0], [1, 0], [1, 0], [0, 0]], color: '#f87171' },
  { name: 'Y', matrix: [[0, 0], [0, -1], [0, 1], [0, 0]], color: '#4ade80' },
  { name: 'Z', matrix: [[1, 0], [0, 0], [0, 0], [-1, 0]], color: '#60a5fa' },
  { name: 'H', matrix: [[S2, 0], [S2, 0], [S2, 0], [-S2, 0]], color: '#fbbf24' },
  { name: 'S', matrix: [[1, 0], [0, 0], [0, 0], [0, 1]], color: '#a78bfa' },
  { name: 'T', matrix: [[1, 0], [0, 0], [0, 0], [Math.cos(Math.PI / 4), Math.sin(Math.PI / 4)]], color: '#f472b6' },
];

interface Preset {
  name: string;
  gates: string[];
  result: string;
  description: string;
}

const PRESETS: Preset[] = [
  { name: 'HZH = X', gates: ['H', 'Z', 'H'], result: 'X', description: 'Conjugating Z by H gives X' },
  { name: 'HXH = Z', gates: ['H', 'X', 'H'], result: 'Z', description: 'Conjugating X by H gives Z' },
  { name: 'XX = I', gates: ['X', 'X'], result: 'I', description: 'X is its own inverse (involution)' },
  { name: 'ZZ = I', gates: ['Z', 'Z'], result: 'I', description: 'Z is its own inverse' },
  { name: 'HH = I', gates: ['H', 'H'], result: 'I', description: 'H is its own inverse' },
  { name: 'SS = Z', gates: ['S', 'S'], result: 'Z', description: 'S² equals Z (quarter-turn squared = half-turn)' },
  { name: 'XYZ = iI', gates: ['X', 'Y', 'Z'], result: 'iI', description: 'Pauli product gives global phase i' },
  { name: 'XZ = -iY', gates: ['X', 'Z'], result: '-iY', description: 'Pauli anticommutation: XZ = -iY' },
];

export function GateAlgebra() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [sequence, setSequence] = useState<string[]>(['H', 'Z', 'H']);

  const WIDTH = 700;
  const HEIGHT = 340;

  const computeProduct = useCallback((seq: string[]): Matrix => {
    if (seq.length === 0) return [[1, 0], [0, 0], [0, 0], [1, 0]];
    let result = ALGEBRA_GATES.find((g) => g.name === seq[seq.length - 1])!.matrix;
    for (let i = seq.length - 2; i >= 0; i--) {
      const gate = ALGEBRA_GATES.find((g) => g.name === seq[i])!;
      result = matMul(gate.matrix, result);
    }
    return result;
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    const product = computeProduct(sequence);

    // ---- Title ----
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Gate Algebra', 30, 25);

    // ---- Equation display ----
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'left';

    let eqX = 30;
    const eqY = 55;

    for (let i = 0; i < sequence.length; i++) {
      const gate = ALGEBRA_GATES.find((g) => g.name === sequence[i])!;
      ctx.fillStyle = gate.color;
      ctx.fillText(gate.name, eqX, eqY);
      eqX += ctx.measureText(gate.name).width + 4;

      if (i < sequence.length - 1) {
        ctx.fillStyle = '#475569';
        ctx.fillText('·', eqX, eqY);
        eqX += 12;
      }
    }

    ctx.fillStyle = '#475569';
    ctx.fillText(' = ', eqX, eqY);
    eqX += 30;

    const recognized = matchesGate(product, ALGEBRA_GATES);
    if (recognized) {
      const baseGate = ALGEBRA_GATES.find((g) => g.name === recognized.replace(/^-?i?/, ''));
      ctx.fillStyle = baseGate?.color ?? '#4ade80';
      ctx.font = 'bold 16px monospace';
      ctx.fillText(recognized, eqX, eqY);
    } else {
      ctx.fillStyle = '#94a3b8';
      ctx.fillText('(matrix below)', eqX, eqY);
    }

    // ---- Matrix multiplication visualization ----
    const matY = 90;
    const matSize = 60;
    const cellSize = 30;

    const drawMatrix = (mx: number, my: number, M: Matrix, label: string, color: string) => {
      // Bracket
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(mx + 5, my);
      ctx.lineTo(mx, my);
      ctx.lineTo(mx, my + matSize);
      ctx.lineTo(mx + 5, my + matSize);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx + matSize - 5, my);
      ctx.lineTo(mx + matSize, my);
      ctx.lineTo(mx + matSize, my + matSize);
      ctx.lineTo(mx + matSize - 5, my + matSize);
      ctx.stroke();

      // Elements
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(cStr(M[0]), mx + cellSize / 2, my + cellSize / 2 + 3);
      ctx.fillText(cStr(M[1]), mx + cellSize + cellSize / 2, my + cellSize / 2 + 3);
      ctx.fillText(cStr(M[2]), mx + cellSize / 2, my + cellSize + cellSize / 2 + 3);
      ctx.fillText(cStr(M[3]), mx + cellSize + cellSize / 2, my + cellSize + cellSize / 2 + 3);

      // Label
      ctx.fillStyle = color;
      ctx.font = 'bold 11px monospace';
      ctx.fillText(label, mx + matSize / 2, my - 6);
    };

    // Show up to 4 matrices in the multiplication
    const showSequence = sequence.slice(0, 4);
    const numMats = Math.min(showSequence.length, 4);
    const spacing = numMats <= 2 ? 90 : numMats <= 3 ? 80 : 70;
    let mx = 30;

    for (let i = 0; i < numMats; i++) {
      const gate = ALGEBRA_GATES.find((g) => g.name === showSequence[i])!;
      drawMatrix(mx, matY, gate.matrix, gate.name, gate.color);
      mx += spacing;

      if (i < numMats - 1) {
        ctx.fillStyle = '#475569';
        ctx.font = '14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('×', mx - 12, matY + matSize / 2);
      }
    }

    if (sequence.length > 4) {
      ctx.fillStyle = '#475569';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`... (${sequence.length - 4} more)`, mx + 10, matY + matSize / 2);
      mx += 60;
    }

    // Equals and result
    ctx.fillStyle = '#475569';
    ctx.font = '18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('=', mx + 5, matY + matSize / 2);

    const resultColor = recognized
      ? (ALGEBRA_GATES.find((g) => g.name === recognized.replace(/^-?i?/, ''))?.color ?? '#4ade80')
      : '#22d3ee';
    drawMatrix(mx + 25, matY, product, recognized ?? '?', resultColor);

    // ---- Properties ----
    const propY = matY + matSize + 30;
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.textAlign = 'left';

    const props: string[] = [];
    if (isIdentity(product)) props.push('Result is IDENTITY — gates cancel out!');
    if (isNegIdentity(product)) props.push('Result is -I (identity with global phase π)');

    // Check unitarity: U†U = I
    props.push(`Sequence length: ${sequence.length} gate${sequence.length !== 1 ? 's' : ''}`);

    // Check if product is Hermitian (M = M†)
    const isHerm = (
      Math.abs(product[0][1]) < 0.01 && Math.abs(product[3][1]) < 0.01 &&
      Math.abs(product[1][0] - product[2][0]) < 0.01 &&
      Math.abs(product[1][1] + product[2][1]) < 0.01
    );
    if (isHerm) props.push('Result is Hermitian (self-adjoint)');

    for (let i = 0; i < props.length; i++) {
      const color = props[i].includes('IDENTITY') ? '#4ade80' : '#64748b';
      ctx.fillStyle = color;
      ctx.fillText(props[i], 30, propY + i * 16);
    }

    // ---- Key identities reference ----
    const refY = HEIGHT - 60;
    ctx.fillStyle = '#475569';
    ctx.font = '9px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('Key identities: XX=I  YY=I  ZZ=I  HH=I  SS=Z  XY=iZ  YZ=iX  ZX=iY  HZH=X  HXH=Z', 30, refY);
    ctx.fillText('Non-commutative: XZ ≠ ZX (XZ = -iY but ZX = iY). Gate order matters!', 30, refY + 14);
  }, [sequence, computeProduct]);

  useEffect(() => {
    draw();
  }, [draw]);

  const addGate = useCallback((name: string) => {
    setSequence((s) => [...s, name]);
  }, []);

  const removeLast = useCallback(() => {
    setSequence((s) => s.slice(0, -1));
  }, []);

  const clearAll = useCallback(() => {
    setSequence([]);
  }, []);

  const loadPreset = useCallback((preset: Preset) => {
    setSequence(preset.gates);
  }, []);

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
          <span className="text-sm text-muted-foreground">Add gate:</span>
          {ALGEBRA_GATES.map((g) => (
            <button
              key={g.name}
              onClick={() => addGate(g.name)}
              className="px-3 py-1.5 rounded-md text-sm font-mono font-bold transition-all hover:scale-105"
              style={{
                backgroundColor: `${g.color}18`,
                color: g.color,
                borderWidth: 1,
                borderColor: `${g.color}33`,
              }}
            >
              {g.name}
            </button>
          ))}
          <ActionButton
            onClick={removeLast}
            size="default"
            disabled={sequence.length === 0}
            className="font-mono ml-auto"
          >
            Undo
          </ActionButton>
          <ActionButton onClick={clearAll} size="default" className="font-mono">
            Clear
          </ActionButton>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Try:</span>
          {PRESETS.map((p) => (
            <ActionButton
              onClick={() => loadPreset(p)}
              key={p.name}
              title={p.description}
              className="font-mono"
            >
              {p.name}
            </ActionButton>
          ))}
        </div>
      </div>
    </div>
  );
}
