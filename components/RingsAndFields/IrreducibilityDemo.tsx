'use client';

import React, { useState, useMemo } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Polynomial {
  label: string;
  coeffs: number[]; // descending degree
  degree: number;
}

interface Field {
  label: string;
  char: number; // 0 for Q, else prime
}

const POLY_PRESETS: Polynomial[] = [
  { label: 'x\u00B2+1', coeffs: [1, 0, 1], degree: 2 },
  { label: 'x\u00B2\u22122', coeffs: [1, 0, -2], degree: 2 },
  { label: 'x\u00B2+x+1', coeffs: [1, 1, 1], degree: 2 },
  { label: 'x\u00B3+x+1', coeffs: [1, 0, 1, 1], degree: 3 },
  { label: 'x\u00B3\u2212x\u22121', coeffs: [1, 0, -1, -1], degree: 3 },
  { label: 'x\u00B3+x\u00B2+1', coeffs: [1, 1, 0, 1], degree: 3 },
  { label: 'x\u2074+1', coeffs: [1, 0, 0, 0, 1], degree: 4 },
  { label: 'x\u2074+x+1', coeffs: [1, 0, 0, 1, 1], degree: 4 },
  { label: 'x\u2074+x\u00B2+1', coeffs: [1, 0, 1, 0, 1], degree: 4 },
];

const FIELDS: Field[] = [
  { label: 'Q', char: 0 },
  { label: 'F\u2082', char: 2 },
  { label: 'F\u2083', char: 3 },
  { label: 'F\u2085', char: 5 },
];

function mod(a: number, p: number): number {
  return ((a % p) + p) % p;
}

function evalPoly(coeffs: number[], x: number, char: number): number {
  let result = 0;
  for (let i = 0; i < coeffs.length; i++) {
    result = result * x + coeffs[i];
    if (char > 0) result = mod(result, char);
  }
  if (char > 0) result = mod(result, char);
  return result;
}

function reduceCoeffs(coeffs: number[], char: number): number[] {
  if (char === 0) return coeffs;
  return coeffs.map(c => mod(c, char));
}

interface TestResult {
  irreducible: boolean;
  steps: string[];
  factors?: string;
}

function testIrreducibility(poly: Polynomial, field: Field): TestResult {
  const p = field.char;
  const steps: string[] = [];
  const c = p > 0 ? reduceCoeffs(poly.coeffs, p) : poly.coeffs;
  const deg = poly.degree;

  // For finite fields, check roots (sufficient for deg 2,3)
  if (p > 0) {
    steps.push(`Working over F${subscript(p)}, evaluate at all field elements 0, 1, ..., ${p - 1}`);

    const roots: number[] = [];
    for (let x = 0; x < p; x++) {
      const val = evalPoly(c, x, p);
      steps.push(`  f(${x}) = ${val} mod ${p}${val === 0 ? '  \u2190 ROOT!' : ''}`);
      if (val === 0) roots.push(x);
    }

    if (roots.length > 0) {
      const factorStrs = roots.map(r => r === 0 ? 'x' : `(x\u2212${r})`);
      steps.push(`Found root(s): ${roots.join(', ')}`);
      // For degree 2-3, a root means reducible
      if (deg <= 3) {
        return { irreducible: false, steps, factors: `has linear factor(s) ${factorStrs.join(', ')}` };
      }
    }

    if (roots.length === 0 && deg <= 3) {
      steps.push('No roots found in the field.');
      steps.push(`For degree \u2264 3, no roots means irreducible.`);
      return { irreducible: true, steps };
    }

    // Degree 4: need to also check quadratic factors
    if (deg === 4 && roots.length === 0) {
      steps.push('No linear factors. Checking for quadratic factors...');
      // Try all monic quadratics x^2 + ax + b
      for (let a = 0; a < p; a++) {
        for (let b = 0; b < p; b++) {
          // Try dividing c by [1, a, b]
          const divisor = [1, a, b];
          const { success } = tryDivide(c, divisor, p);
          if (success) {
            const q1 = `x\u00B2+${a}x+${b}`;
            steps.push(`  Divides by (${q1}): YES`);
            return { irreducible: false, steps, factors: `factors over F${subscript(p)}` };
          }
        }
      }
      steps.push('  No quadratic factors found either.');
      steps.push('Irreducible over F' + subscript(p) + '!');
      return { irreducible: true, steps };
    }

    if (roots.length > 0) {
      return { irreducible: false, steps, factors: `has roots in F${subscript(p)}` };
    }
    return { irreducible: true, steps };
  }

  // Over Q
  steps.push('Working over Q.');

  if (deg <= 3) {
    steps.push('For degree \u2264 3 over Q, check for rational roots (Rational Root Theorem).');
    const a0 = Math.abs(c[c.length - 1]);
    const an = Math.abs(c[0]);
    if (a0 === 0) {
      steps.push('Constant term is 0, so x = 0 is a root.');
      return { irreducible: false, steps, factors: 'has factor x' };
    }
    const divisorsOf = (n: number) => {
      const d: number[] = [];
      for (let i = 1; i <= n; i++) if (n % i === 0) d.push(i, -i);
      return d;
    };
    const candidates = divisorsOf(a0).flatMap(p2 =>
      divisorsOf(an).map(q2 => p2 / q2)
    );
    const unique = [...new Set(candidates)].sort((a2, b2) => a2 - b2);
    steps.push(`Possible rational roots: \u00B1{factors of ${a0}} / {factors of ${an}}`);

    for (const r of unique) {
      const val = evalPoly(c, r, 0);
      if (Math.abs(val) < 1e-9) {
        steps.push(`  f(${r}) = 0  \u2190 ROOT!`);
        const rStr = Number.isInteger(r) ? String(r) : r.toFixed(2);
        return { irreducible: false, steps, factors: `has rational root ${rStr}` };
      }
    }
    steps.push('No rational roots found. Irreducible over Q!');
    return { irreducible: true, steps };
  }

  // Degree 4 over Q: check rational roots, then discuss
  steps.push('For degree 4, first check rational roots, then quadratic factors.');
  const a0 = Math.abs(c[c.length - 1]);
  const an = Math.abs(c[0]);
  const divisorsOf = (n: number) => {
    const d: number[] = [];
    const nn = Math.max(1, Math.abs(n));
    for (let i = 1; i <= nn; i++) if (nn % i === 0) d.push(i, -i);
    return d;
  };
  const candidates = divisorsOf(a0).flatMap(p2 =>
    divisorsOf(an).map(q2 => p2 / q2)
  );
  const unique = [...new Set(candidates)].sort((a2, b2) => a2 - b2);

  let hasRoot = false;
  for (const r of unique) {
    const val = evalPoly(c, r, 0);
    if (Math.abs(val) < 1e-9) {
      steps.push(`  f(${r}) = 0  \u2190 ROOT!`);
      hasRoot = true;
      break;
    }
  }
  if (hasRoot) {
    return { irreducible: false, steps, factors: 'has a rational root' };
  }
  steps.push('No rational roots.');
  steps.push('Checking if it factors as product of two quadratics over Q...');
  steps.push('By Gauss’s lemma, it suffices to look for (x²+px+q)(x²+rx+s) with integer p, q, r, s.');
  const quad = findQuadraticFactors(c);
  if (quad) {
    steps.push(`  Found: ${quad[0]} · ${quad[1]}`);
    return { irreducible: false, steps, factors: `${quad[0]}${quad[1]}` };
  }
  steps.push('  No integer quadratic factorization exists.');
  steps.push('Irreducible over Q!');
  return { irreducible: true, steps };
}

// For a monic integer quartic x^4 + bx^3 + cx^2 + dx + e with no rational
// root, reducibility over Q is equivalent (Gauss's lemma) to a factorization
// (x^2+px+q)(x^2+rx+s) with integer p, q, r, s. Matching coefficients:
// qs = e, p + r = b, q + s + pr = c, ps + qr = d. For each divisor pair
// (q, s) of e, p solves t^2 - bt + (c - q - s) = 0.
function findQuadraticFactors(coeffs: number[]): [string, string] | null {
  const [, b, cc, d, e] = coeffs;
  for (let q = -Math.abs(e); q <= Math.abs(e); q++) {
    if (q === 0 || e % q !== 0) continue;
    const s = e / q;
    const disc = b * b - 4 * (cc - q - s);
    if (disc < 0) continue;
    const sqrtDisc = Math.round(Math.sqrt(disc));
    if (sqrtDisc * sqrtDisc !== disc) continue;
    for (const sign of [1, -1]) {
      const twoP = b + sign * sqrtDisc;
      if (twoP % 2 !== 0) continue;
      const p = twoP / 2;
      const r = b - p;
      if (p * s + q * r === d) {
        return [fmtQuadratic(p, q), fmtQuadratic(r, s)];
      }
    }
  }
  return null;
}

function fmtQuadratic(p: number, q: number): string {
  const px = p === 0 ? '' : p === 1 ? '+x' : p === -1 ? '−x' : p > 0 ? `+${p}x` : `−${-p}x`;
  const qs = q === 0 ? '' : q > 0 ? `+${q}` : `−${-q}`;
  return `(x²${px}${qs})`;
}

function tryDivide(dividend: number[], divisor: number[], p: number): { remainder: number[]; success: boolean } {
  const current = dividend.map(c => mod(c, p));
  const dDeg = divisor.length - 1;

  while (current.length > dDeg) {
    if (mod(current[0], p) === 0) { current.shift(); continue; }
    // Find inverse of divisor leading coeff
    const inv = modInverse(divisor[0], p);
    if (inv === -1) break;
    const factor = mod(current[0] * inv, p);
    for (let j = 0; j < divisor.length; j++) {
      current[j] = mod(current[j] - factor * divisor[j], p);
    }
    current.shift();
  }

  const allZero = current.every(c => mod(c, p) === 0);
  return { remainder: current, success: allZero };
}

function modInverse(a: number, p: number): number {
  a = mod(a, p);
  for (let i = 1; i < p; i++) {
    if (mod(a * i, p) === 1) return i;
  }
  return -1;
}

function subscript(n: number): string {
  const s: Record<string, string> = {
    '0': '\u2080', '1': '\u2081', '2': '\u2082', '3': '\u2083',
    '4': '\u2084', '5': '\u2085',
  };
  return String(n).split('').map(d => s[d] || d).join('');
}

export function IrreducibilityDemo() {
  const [polyIdx, setPolyIdx] = useState(0);
  const [fieldIdx, setFieldIdx] = useState(0);
  const poly = POLY_PRESETS[polyIdx];
  const field = FIELDS[fieldIdx];

  const result = useMemo(() => testIrreducibility(poly, field), [poly, field]);

  const svgW = 700;
  const stepH = 18;
  const svgH = 100 + result.steps.length * stepH + 60;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ maxWidth: svgW }}>
        {/* Title */}
        <text x={svgW / 2} y={26} textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300"
          fontSize={14} fontWeight="bold">
          Irreducibility Tester
        </text>
        <text x={svgW / 2} y={48} textAnchor="middle" className="fill-gray-600 dark:fill-gray-400"
          fontSize={12} fontFamily="ui-monospace, monospace">
          Testing {poly.label} over {field.label}
        </text>

        {/* Steps */}
        {result.steps.map((s, i) => (
          <text key={i} x={24} y={80 + i * stepH} fontSize={11}
            fontFamily="ui-monospace, monospace"
            className={s.includes('ROOT') ? 'fill-red-500 dark:fill-red-400' :
              s.includes('Irreducible') ? 'fill-emerald-600 dark:fill-emerald-400' :
              'fill-gray-700 dark:fill-gray-300'}>
            {s}
          </text>
        ))}

        {/* Verdict */}
        <rect x={12} y={80 + result.steps.length * stepH + 8} width={svgW - 24} height={36} rx={8}
          fill={result.irreducible ? '#d1fae5' : '#fee2e2'}
          fillOpacity={0.5}
          stroke={result.irreducible ? '#10b981' : '#ef4444'}
          strokeWidth={1.5} />
        <text x={svgW / 2} y={80 + result.steps.length * stepH + 32} textAnchor="middle"
          fontSize={13} fontWeight="bold" fontFamily="ui-monospace, monospace"
          fill={result.irreducible ? '#047857' : '#dc2626'}>
          {result.irreducible
            ? `Irreducible over ${field.label}`
            : `Reducible over ${field.label}: ${result.factors}`}
        </text>
      </svg>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div>
          <div className="text-xs font-medium text-muted-foreground mb-1">Polynomial:</div>
          <div className="flex flex-wrap gap-1.5">
            {POLY_PRESETS.map((p, i) => (
              <ToggleButton
                pressed={i === polyIdx}
                onPressedChange={() => setPolyIdx(i)}
                key={p.label}
                className="font-mono"
              >
                {p.label}
              </ToggleButton>
            ))}
          </div>
        </div>
        <div>
          <div className="text-xs font-medium text-muted-foreground mb-1">Base field:</div>
          <div className="flex flex-wrap gap-1.5">
            {FIELDS.map((f, i) => (
              <ToggleButton
                pressed={i === fieldIdx}
                onPressedChange={() => setFieldIdx(i)}
                key={f.label}
                className="font-mono"
              >
                {f.label}
              </ToggleButton>
            ))}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          Try x{'\u00B2'}+1: irreducible over Q and F{'\u2083'}, but reducible over F{'\u2082'} (since 1{'\u00B2'}+1=0) and F{'\u2085'} (since 2{'\u00B2'}+1=0).
        </p>
      </div>
    </div>
  );
}
