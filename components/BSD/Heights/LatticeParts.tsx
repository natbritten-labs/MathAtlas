'use client';

/**
 * Pieces shared by the panels of "The Lattice of Points": the height matrix of a catalogue
 * curve's generators with its Cholesky vectors, a table for the matrix, and the readout for a
 * tapped lattice point (the point itself, exactly, and its height two ways).
 */
import React, { useMemo } from 'react';
import { MathText } from '@/components/shared/MathText';
import { combination } from '@/lib/bsd/curve';
import { getEntry } from '@/lib/bsd/catalogue';
import { canonicalHeight, determinant, heightMatrix, quadraticForm } from '@/lib/bsd/heights';
import { gramToBasis } from '@/lib/bsd/lattice';
import { INK } from '../shared/canvas';
import { comboName, digitsOfX, fixed, num, pointText } from './shared';

export interface LatticeData {
  label: string;
  /** Height matrix of the catalogue generators. */
  M: number[][];
  /** Vectors with vᵢ·vⱼ = Mᵢⱼ (null only if M failed to be positive definite). */
  V: number[][] | null;
  /** det M, the regulator. */
  R: number;
  names: string[];
}

export function latticeData(label: string, names?: string[]): LatticeData {
  const e = getEntry(label);
  const M = heightMatrix(e.curve, e.generators);
  return { label, M, V: gramToBasis(M), R: determinant(M), names: names ?? e.generators.map((_, i) => `G_${i + 1}`) };
}

export function MatrixTable({ M, names, caption }: { M: number[][]; names: string[]; caption: string }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="font-mono text-xs tabular-nums">
        <caption className="mb-1 text-left font-sans text-xs text-muted-foreground">{caption}</caption>
        <thead>
          <tr className="text-muted-foreground">
            <th />
            {names.map((n) => (
              <th key={n} className="px-2 py-0.5 text-right font-normal">
                <MathText>{n}</MathText>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {M.map((row, i) => (
            <tr key={i}>
              <th className="px-2 py-0.5 text-left font-normal text-muted-foreground">
                <MathText>{names[i]}</MathText>
              </th>
              {row.map((v, j) => (
                <td key={j} className="px-2 py-0.5 text-right" style={{ color: i === j ? INK.generator : INK.measured }}>
                  {fixed(v, 6)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The point Σ nᵢGᵢ written out, with ĥ from the point beside nᵀMn from the matrix. */
export function SelectedPoint({ data, n, extra }: { data: LatticeData; n: number[] | null; extra?: React.ReactNode }) {
  const result = useMemo(() => {
    if (n === null) return null;
    const e = getEntry(data.label);
    const P = combination(e.curve, n, e.generators);
    return { P, hhat: canonicalHeight(e.curve, P), form: quadraticForm(data.M, n) };
  }, [data, n]);
  if (n === null || result === null) {
    return <div className="rounded-lg border border-dashed border-border p-3 text-xs text-muted-foreground">Tap or hover over a dot to see which rational point it is.</div>;
  }
  return (
    <div className="space-y-1 rounded-lg border border-border p-3 text-xs">
      <div className="text-sm font-semibold" style={{ color: INK.sum }}>
        <MathText>{comboName(n, data.names)}</MathText>
      </div>
      {extra}
      <div className="relative max-h-24 overflow-auto break-all font-mono" style={{ color: INK.point }}>
        {pointText(result.P, 30)}
      </div>
      <div className="text-muted-foreground">{result.P === null ? 'the point at infinity, the origin of the lattice' : `${digitsOfX(result.P)} digits in x`}</div>
      <div className="font-mono tabular-nums">
        <span className="text-muted-foreground">ĥ from the point </span>
        <span style={{ color: INK.point }}>{fixed(result.hhat, 10)}</span>
        <span className="text-muted-foreground">, squared length </span>
        <span style={{ color: INK.accent }}>{fixed(result.form, 10)}</span>
        <span className="text-muted-foreground">, difference {num(Math.abs(result.hhat - result.form), 2)}</span>
      </div>
    </div>
  );
}
