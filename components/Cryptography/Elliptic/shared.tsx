'use client';

/**
 * Pieces shared by the three elliptic-curve demos: the two curves of the first demo (over the real
 * numbers and over 𝔽ₚ), the primes its slider offers, a p × p grid for drawing points modulo p, and
 * formatting for 256-bit numbers.
 */
import React, { useRef, useState } from 'react';
import { curve, type Curve } from '@/lib/bsd/curve';
import type { View } from '@/components/Geometry/shared/board';
import { isProbablePrime } from '@/lib/crypto/bigint';
import { fieldCurve, isNonSingular, P256, SECP256K1, type ECPoint, type FieldCurve } from '@/lib/crypto/ec';
import { TOY_PRIME } from '@/lib/crypto/ecdsa';
import { INK, disc, label, useAnimationLoop } from '../shared/canvas';

/** Colours of the first demo, where no value is secret: P, Q, their sum, the line and the curve. */
export const FIG = {
  curve: 'rgba(203, 213, 225, 0.55)',
  curveLine: '#cbd5e1',
  P: '#38bdf8',
  Q: '#f472b6',
  sum: INK.accent,
  line: '#94a3b8',
  third: '#94a3b8',
};

export interface DemoCurve {
  id: 'cubic' | 'seven';
  /** The equation, with real minus signs. */
  equation: string;
  a: number;
  b: number;
  /** The same equation as a Weierstrass curve for the real picture (the BSD module's type). */
  real: Curve;
  view: View;
  /** Starting x-coordinates of P and Q on the upper half of the real curve. */
  start: [number, number];
}

export const DEMO_CURVES: DemoCurve[] = [
  {
    id: 'cubic',
    equation: 'y² = x³ − x + 1',
    a: -1,
    b: 1,
    real: curve(0, 0, 0, -1, 1),
    view: { xMin: -2.4, xMax: 3, yMin: -4, yMax: 4 },
    start: [-1, 1.5],
  },
  {
    id: 'seven',
    equation: 'y² = x³ + 7',
    a: 0,
    b: 7,
    real: curve(0, 0, 0, 0, 7),
    view: { xMin: -3.2, xMax: 4, yMin: -7, yMax: 7 },
    start: [-1, 2],
  },
];

/** Primes from 17 to 397 for which the curve is non-singular modulo p (y² = x³ − x + 1 fails only at 23). */
export function primesFor(c: DemoCurve): number[] {
  const out: number[] = [];
  for (let p = 17; p <= 397; p++) {
    if (!isProbablePrime(BigInt(p))) continue;
    if (isNonSingular(fieldCurve('', p, c.a, c.b))) out.push(p);
  }
  return out;
}

export function curveModP(c: DemoCurve, p: number): FieldCurve {
  return fieldCurve(`${c.equation} over 𝔽${p}`, p, c.a, c.b);
}

// ---------------------------------------------------------------------------------------------
// The p × p grid
// ---------------------------------------------------------------------------------------------

export interface FieldGrid {
  p: number;
  left: number;
  top: number;
  side: number;
  cell: number;
  toScreen(x: number, y: number): [number, number];
  /** Radius for a point dot at this size. */
  dot: number;
}

export function fieldGrid(width: number, height: number, p: number): FieldGrid {
  const margin = 26;
  const side = Math.max(40, Math.min(width - 2 * margin, height - 2 * margin));
  const left = (width - side) / 2;
  const top = (height - side) / 2;
  const cell = side / p;
  return {
    p,
    left,
    top,
    side,
    cell,
    toScreen: (x, y) => [left + (x + 0.5) * cell, top + side - (y + 0.5) * cell],
    dot: Math.max(1.3, Math.min(4, cell * 0.38)),
  };
}

/** Frame, corner labels and the dashed line y = p/2 that the points mirror across. */
export function drawGridFrame(ctx: CanvasRenderingContext2D, g: FieldGrid): void {
  ctx.save();
  ctx.strokeStyle = INK.axis;
  ctx.lineWidth = 1;
  ctx.strokeRect(g.left, g.top, g.side, g.side);
  if (g.cell >= 9) {
    ctx.strokeStyle = INK.grid;
    ctx.beginPath();
    for (let i = 1; i < g.p; i++) {
      ctx.moveTo(g.left + i * g.cell, g.top);
      ctx.lineTo(g.left + i * g.cell, g.top + g.side);
      ctx.moveTo(g.left, g.top + i * g.cell);
      ctx.lineTo(g.left + g.side, g.top + i * g.cell);
    }
    ctx.stroke();
  }
  ctx.setLineDash([3, 5]);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
  ctx.beginPath();
  ctx.moveTo(g.left, g.top + g.side / 2);
  ctx.lineTo(g.left + g.side, g.top + g.side / 2);
  ctx.stroke();
  ctx.restore();
  const small = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
  label(ctx, '0', g.left - 4, g.top + g.side + 10, INK.dim, 'right', small);
  label(ctx, String(g.p - 1), g.left + g.side, g.top + g.side + 11, INK.dim, 'right', small);
  label(ctx, String(g.p - 1), g.left - 4, g.top + 6, INK.dim, 'right', small);
  label(ctx, 'x', g.left + g.side / 2, g.top + g.side + 13, INK.dim, 'center', small);
  label(ctx, 'y', g.left - 12, g.top + g.side / 2, INK.dim, 'center', small);
}

export function drawPoints(ctx: CanvasRenderingContext2D, g: FieldGrid, points: readonly ECPoint[], colour: string, scale = 1): void {
  for (const P of points) {
    if (P === null) continue;
    const [x, y] = g.toScreen(Number(P.x), Number(P.y));
    disc(ctx, x, y, g.dot * scale, colour);
  }
}

/** A highlighted point: a ring, a filled centre and a name kept on the canvas. */
export function markPoint(ctx: CanvasRenderingContext2D, g: FieldGrid, P: ECPoint, colour: string, name: string, hollow = false): void {
  if (P === null) return;
  const [x, y] = g.toScreen(Number(P.x), Number(P.y));
  const r = Math.max(5, g.dot * 1.8);
  ctx.save();
  ctx.lineWidth = 2;
  ctx.strokeStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.stroke();
  ctx.restore();
  if (!hollow) disc(ctx, x, y, r - 2.5, colour);
  if (name) label(ctx, name, x + r + 4, y - r - 3, colour, 'left', 'bold 12px ui-sans-serif, system-ui, sans-serif');
}

/** The point of `points` nearest a pointer position, within `reach` pixels. */
export function nearestPoint(g: FieldGrid, points: readonly ECPoint[], px: number, py: number, reach = 24): ECPoint | undefined {
  let best: ECPoint | undefined;
  let bestD = reach;
  for (const P of points) {
    if (P === null) continue;
    const [x, y] = g.toScreen(Number(P.x), Number(P.y));
    const d = Math.hypot(x - px, y - py);
    if (d < bestD) {
      bestD = d;
      best = P;
    }
  }
  return best;
}

/** "O" drawn at the top of the grid, for the point at infinity. */
export function drawInfinityNote(ctx: CanvasRenderingContext2D, g: FieldGrid, text: string, colour: string): void {
  label(ctx, text, g.left + g.side / 2, g.top - 12, colour, 'center', 'bold 12px ui-sans-serif, system-ui, sans-serif');
}

// ---------------------------------------------------------------------------------------------
// Numbers
// ---------------------------------------------------------------------------------------------

/** A scalar or coordinate in hex, padded to `bytes` bytes and grouped in 32-bit words. */
function wordsHex(n: bigint, bytes = 32): string {
  const h = n.toString(16).padStart(bytes * 2, '0');
  return (h.match(/.{1,8}/g) ?? [h]).join(' ');
}

/** A value for display: small numbers in decimal, 256-bit ones in grouped hex. */
export function showNum(n: bigint | null | undefined, big: boolean): string {
  if (n === null || n === undefined) return '—';
  return big ? wordsHex(n) : n.toString();
}

export function showPoint(P: ECPoint | undefined, big: boolean): string {
  if (P === undefined) return '—';
  if (P === null) return 'O (the point at infinity)';
  return big ? `x = ${wordsHex(P.x)}, y = ${wordsHex(P.y)}` : `(${P.x}, ${P.y})`;
}

/** A labelled monospace value that wraps: "k = 1a2b…". */
export function Val({ name, value, colour, mono = true }: { name: React.ReactNode; value: React.ReactNode; colour?: string; mono?: boolean }) {
  return (
    <div className="min-w-0 text-xs leading-relaxed">
      <span className="text-slate-400">{name} </span>
      <span className={`break-all ${mono ? 'font-mono' : ''}`} style={{ color: colour }}>
        {value}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Curves for the protocol demos, and a stepper
// ---------------------------------------------------------------------------------------------

export type CurveChoice = 'toy' | 'p256' | 'k1';

export interface ProtocolCurve {
  E: FieldCurve;
  G: ECPoint;
  n: bigint;
  /** 256-bit numbers are shown in grouped hex; toy ones in decimal. */
  big: boolean;
  label: string;
}

export function protocolCurve(choice: CurveChoice): ProtocolCurve {
  if (choice === 'toy') return { E: TOY_PRIME, G: TOY_PRIME.G, n: TOY_PRIME.n, big: false, label: 'Toy curve' };
  const E = choice === 'p256' ? P256 : SECP256K1;
  return { E, G: E.G as ECPoint, n: E.n as bigint, big: true, label: E.name };
}

/** Step through stages 0 … last: Play advances one stage every `seconds`, Step one at a time. Starts at the end. */
export function useStepper(last: number, seconds = 1.1) {
  const [stage, setStage] = useState(last);
  const [running, setRunning] = useState(false);
  const acc = useRef(0);
  useAnimationLoop((dt) => {
    acc.current += dt;
    if (acc.current < seconds) return;
    acc.current = 0;
    setStage((s) => {
      if (s >= last) {
        setRunning(false);
        return s;
      }
      if (s + 1 >= last) setRunning(false);
      return s + 1;
    });
  }, running);
  return {
    stage,
    running,
    toggle: () => {
      if (!running && stage >= last) setStage(0);
      acc.current = 0;
      setRunning((r) => !r);
    },
    step: () => setStage((s) => (s >= last ? 0 : s + 1)),
    reset: () => {
      setRunning(false);
      setStage(0);
    },
    finish: () => {
      setRunning(false);
      setStage(last);
    },
  };
}
