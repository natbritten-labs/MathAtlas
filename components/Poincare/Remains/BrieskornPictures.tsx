'use client';

import React from 'react';
import type { BrieskornGraph, ResidueCounts } from '@/lib/poincare/exotic';
import { INK } from '../shared/canvas';

/**
 * Pictures for the Brieskorn demo: the gcd graph of the exponents used by Brieskorn's criterion, the
 * lattice points of the signature count laid out by Σ iⱼ/aⱼ mod 2, and the 28 smooth 7-spheres as a
 * clock (Θ₇ ≅ ℤ/28).
 */

/** The graph on the exponents: nodes are the aⱼ, an edge joins two with a common factor (labelled by the gcd). */
export function GcdGraph({ exponents, graph }: { exponents: readonly number[]; graph: BrieskornGraph }) {
  const W = 260;
  const H = 220;
  const cx = W / 2;
  const cy = H / 2 + 4;
  const R = 74;
  const m = exponents.length;
  const pos = exponents.map((_, i) => {
    const th = -Math.PI / 2 + (2 * Math.PI * i) / m;
    return [cx + R * Math.cos(th), cy + R * Math.sin(th)] as const;
  });
  const isolated = new Set(graph.isolated);
  const goodComponent = new Set(graph.clause === 'odd-two-component' && graph.oddTwoComponent ? graph.oddTwoComponent : []);
  const nodeColour = (i: number) => {
    if (isolated.has(i)) return graph.homologySphere ? INK.good : INK.loop;
    if (goodComponent.has(i)) return INK.good;
    return graph.homologySphere ? INK.muted : INK.bad;
  };
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" aria-label="Graph of the exponents: an edge joins two exponents with a common factor">
      <rect width={W} height={H} fill={INK.background} />
      <text x={8} y={16} fill={INK.muted} fontSize={10}>
        an edge joins exponents with a common factor
      </text>
      {graph.edges.map(([i, j, g]) => {
        const [x1, y1] = pos[i];
        const [x2, y2] = pos[j];
        const inGood = goodComponent.has(i) && goodComponent.has(j);
        const colour = inGood ? INK.good : graph.homologySphere ? INK.muted : INK.bad;
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        return (
          <g key={`${i}-${j}`}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={colour} strokeWidth={2} strokeOpacity={0.8} />
            <rect x={mx - 9} y={my - 8} width={18} height={14} rx={3} fill={INK.background} />
            <text x={mx} y={my + 3} fill={colour} fontSize={10} textAnchor="middle">
              {g}
            </text>
          </g>
        );
      })}
      {exponents.map((a, i) => {
        const [x, y] = pos[i];
        const colour = nodeColour(i);
        return (
          <g key={i}>
            <circle cx={x} cy={y} r={17} fill={INK.panel} stroke={colour} strokeWidth={2.5} />
            <text x={x} y={y + 4} fill={INK.text} fontSize={a >= 100 ? 10 : 12} fontWeight={700} textAnchor="middle">
              {a}
            </text>
            <text x={x} y={y + (y < cy ? -22 : 30)} fill={INK.muted} fontSize={9} textAnchor="middle">
              {`z${'₁₂₃₄₅₆₇₈'[i]}`}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Every lattice point (i₁, …, iₘ), 0 < iⱼ < aⱼ, placed by s = Σ iⱼ/aⱼ mod 2 as a histogram on [0, 2).
 * Points with 0 < s < 1 count +1 towards the signature, points with 1 < s < 2 count −1; a point at
 * a whole number would mean the link is not even a rational homology sphere.
 */
export function LatticeStrip({ residues }: { residues: ResidueCounts }) {
  const W = 400;
  const H = 120;
  const L = residues.L;
  const BINS = 80;
  const plus = new Float64Array(BINS);
  const minus = new Float64Array(BINS);
  let whole = 0;
  for (let r = 0; r < 2 * L; r++) {
    const c = residues.counts[r];
    if (!c) continue;
    if (r === 0 || r === L) {
      whole += c;
      continue;
    }
    const b = Math.min(BINS - 1, Math.floor((r / (2 * L)) * BINS));
    if (r < L) plus[b] += c;
    else minus[b] += c;
  }
  let peak = 1;
  for (let b = 0; b < BINS; b++) peak = Math.max(peak, plus[b], minus[b]);
  const left = 8;
  const right = 8;
  const base = H - 22;
  const top = 18;
  const bw = (W - left - right) / BINS;
  const xOf = (s: number) => left + (s / 2) * (W - left - right);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" aria-label="Lattice points placed by the sum of i over a, modulo 2">
      <rect width={W} height={H} fill={INK.background} />
      <rect x={xOf(0)} y={top} width={xOf(1) - xOf(0)} height={base - top} fill="rgba(251, 146, 60, 0.06)" />
      <rect x={xOf(1)} y={top} width={xOf(2) - xOf(1)} height={base - top} fill="rgba(34, 211, 238, 0.06)" />
      {Array.from({ length: BINS }, (_, b) => {
        const v = plus[b] || minus[b];
        if (!v) return null;
        const h = Math.max(1.5, (v / peak) * (base - top));
        return <rect key={b} x={left + b * bw + 0.5} y={base - h} width={Math.max(1, bw - 1)} height={h} fill={plus[b] ? INK.positive : INK.negative} />;
      })}
      {whole > 0 && (
        <>
          <line x1={xOf(0)} x2={xOf(0)} y1={top} y2={base} stroke={INK.bad} strokeWidth={3} />
          <line x1={xOf(1)} x2={xOf(1)} y1={top} y2={base} stroke={INK.bad} strokeWidth={3} />
        </>
      )}
      <line x1={left} x2={W - right} y1={base} y2={base} stroke={INK.axis} />
      {[0, 0.5, 1, 1.5, 2].map((s) => (
        <text key={s} x={xOf(s)} y={base + 13} fill={INK.muted} fontSize={10} textAnchor={s === 0 ? 'start' : s === 2 ? 'end' : 'middle'}>
          {s}
        </text>
      ))}
      <text x={xOf(0.5)} y={13} fill={INK.positive} fontSize={10} textAnchor="middle">
        counts +1
      </text>
      <text x={xOf(1.5)} y={13} fill={INK.negative} fontSize={10} textAnchor="middle">
        counts −1
      </text>
    </svg>
  );
}

/** Θ₇ ≅ ℤ/28 as a clock: 28 marks, 0 (the standard sphere) at the top, the current class lit. */
export function ThetaClock({ active, caption }: { active: number | null; caption: string }) {
  const S = 200;
  const c = S / 2;
  const R = 76;
  return (
    <svg viewBox={`0 0 ${S} ${S}`} className="mx-auto block h-auto w-full max-w-[220px]" aria-label={active === null ? `The 28 smooth 7-spheres: ${caption}` : `Smooth 7-sphere number ${active} of 28`}>
      <rect width={S} height={S} fill={INK.background} />
      <circle cx={c} cy={c} r={R} fill="none" stroke={INK.grid} strokeWidth={1} />
      {Array.from({ length: 28 }, (_, k) => {
        const th = -Math.PI / 2 + (2 * Math.PI * k) / 28;
        const x = c + R * Math.cos(th);
        const y = c + R * Math.sin(th);
        const on = active === k;
        return (
          <g key={k}>
            <circle cx={x} cy={y} r={on ? 8 : k === 0 ? 5.5 : 4} fill={on ? INK.accent : k === 0 ? INK.good : INK.surfaceSoft} stroke={k === 0 ? INK.good : INK.surface} strokeWidth={1} />
            {(k % 7 === 0 || on) && (
              <text x={c + (R + 15) * Math.cos(th)} y={c + (R + 15) * Math.sin(th) + 3.5} fill={on ? INK.accent : INK.muted} fontSize={10} textAnchor="middle">
                {k}
              </text>
            )}
          </g>
        );
      })}
      <text x={c} y={c - 4} fill={INK.text} fontSize={active === null ? 12 : 22} fontWeight={700} textAnchor="middle">
        {active === null ? '—' : active}
      </text>
      <text x={c} y={c + 14} fill={INK.muted} fontSize={10} textAnchor="middle">
        {caption}
      </text>
    </svg>
  );
}
