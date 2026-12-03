'use client';

import React, { useState, useMemo } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface PolyPair {
  label: string;
  f: number[]; // descending degree
  g: number[];
}

const PRESETS: PolyPair[] = [
  { label: 'x\u00B3\u2212x, x\u00B2\u22121', f: [1, 0, -1, 0], g: [1, 0, -1] },
  { label: 'x\u2074\u22121, x\u00B3\u22121', f: [1, 0, 0, 0, -1], g: [1, 0, 0, -1] },
  { label: 'x\u00B3+2x\u00B2+x, x\u00B2+x', f: [1, 2, 1, 0], g: [1, 1, 0] },
  { label: '2x\u00B3+x\u00B2\u2212x, x\u00B2\u22121', f: [2, 1, -1, 0], g: [1, 0, -1] },
];

function sup(n: number): string {
  const s: Record<string, string> = {
    '0': '\u2070', '1': '\u00B9', '2': '\u00B2', '3': '\u00B3',
    '4': '\u2074', '5': '\u2075', '6': '\u2076',
  };
  return String(n).split('').map(d => s[d] || d).join('');
}

function polyStr(c: number[]): string {
  // strip leading zeros
  const coeffs = [...c];
  while (coeffs.length > 1 && Math.abs(coeffs[0]) < 1e-9) coeffs.shift();
  if (coeffs.length === 0 || (coeffs.length === 1 && Math.abs(coeffs[0]) < 1e-9)) return '0';
  const deg = coeffs.length - 1;
  const terms: string[] = [];
  for (let i = 0; i < coeffs.length; i++) {
    const c2 = Math.round(coeffs[i] * 1000) / 1000;
    if (Math.abs(c2) < 1e-9) continue;
    const d = deg - i;
    const absC = Math.abs(c2);
    const sign = c2 < 0 ? '\u2212' : (terms.length > 0 ? '+' : '');
    const cStr = Number.isInteger(absC) ? String(absC) : absC.toFixed(2);
    if (d === 0) terms.push(`${sign}${cStr}`);
    else if (d === 1) terms.push(`${sign}${absC === 1 ? '' : cStr}x`);
    else terms.push(`${sign}${absC === 1 ? '' : cStr}x${sup(d)}`);
  }
  return terms.length === 0 ? '0' : terms.join('');
}

function stripLeading(c: number[]): number[] {
  const r = [...c];
  while (r.length > 1 && Math.abs(r[0]) < 1e-9) r.shift();
  return r;
}

function isZero(c: number[]): boolean {
  return stripLeading(c).every(v => Math.abs(v) < 1e-9);
}

function polyDivide(a: number[], b: number[]): { quotient: number[]; remainder: number[] } {
  a = stripLeading(a);
  b = stripLeading(b);
  if (isZero(b)) return { quotient: [0], remainder: [...a] };
  if (a.length < b.length) return { quotient: [0], remainder: [...a] };

  const q: number[] = [];
  const current = [...a];

  while (current.length >= b.length && !isZero(current)) {
    const factor = current[0] / b[0];
    q.push(factor);
    for (let j = 0; j < b.length; j++) {
      current[j] -= factor * b[j];
    }
    current.shift();
  }

  return { quotient: q.length === 0 ? [0] : q, remainder: current.length === 0 ? [0] : current };
}

interface GCDStep {
  a: number[];
  b: number[];
  quotient: number[];
  remainder: number[];
}

function euclideanSteps(f: number[], g: number[]): GCDStep[] {
  const steps: GCDStep[] = [];
  let a = stripLeading(f);
  let b = stripLeading(g);

  while (!isZero(b)) {
    const { quotient, remainder } = polyDivide(a, b);
    steps.push({ a: [...a], b: [...b], quotient, remainder: stripLeading(remainder) });
    a = b;
    b = stripLeading(remainder);
  }

  return steps;
}

function makeMonic(c: number[]): number[] {
  const s = stripLeading(c);
  if (s.length === 0 || Math.abs(s[0]) < 1e-9) return [0];
  const lc = s[0];
  return s.map(v => Math.round((v / lc) * 1000) / 1000);
}

const STEP_COLORS = ['#10b981', '#8b5cf6', '#f59e0b', '#ec4899', '#06b6d4', '#3b82f6', '#f97316'];

export function PolynomialGCDDemo() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [step, setStep] = useState(0);
  const preset = PRESETS[presetIdx];

  const steps = useMemo(() => euclideanSteps(preset.f, preset.g), [preset]);
  const maxStep = steps.length;
  const visibleStep = Math.min(step, maxStep);

  const gcdResult = useMemo(() => {
    if (steps.length === 0) return stripLeading(preset.f);
    return makeMonic(steps[steps.length - 1].b);
  }, [steps, preset]);

  const rowH = 64;
  const svgW = 700;
  const svgH = 80 + maxStep * rowH + 60;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full" style={{ maxWidth: svgW }}>
        {/* Title */}
        <text x={svgW / 2} y={26} textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-300"
          fontSize={14} fontWeight="bold">
          Euclidean Algorithm for Polynomial GCD
        </text>
        <text x={svgW / 2} y={46} textAnchor="middle" className="fill-gray-500 dark:fill-gray-400"
          fontSize={11} fontFamily="ui-monospace, monospace">
          gcd({polyStr(preset.f)}, {polyStr(preset.g)})
        </text>

        {/* Steps */}
        {Array.from({ length: visibleStep }).map((_, i) => {
          const s = steps[i];
          const y = 70 + i * rowH;
          const color = STEP_COLORS[i % STEP_COLORS.length];
          return (
            <g key={i}>
              <rect x={12} y={y} width={svgW - 24} height={rowH - 8} rx={8}
                fill={color} fillOpacity={0.08} stroke={color} strokeWidth={1} strokeOpacity={0.3} />
              <text x={24} y={y + 16} fontSize={10} fontWeight="bold" fill={color}>
                Step {i + 1}
              </text>
              <text x={24} y={y + 32} fontSize={11} fontFamily="ui-monospace, monospace"
                className="fill-gray-800 dark:fill-gray-200">
                {polyStr(s.a)} = ({polyStr(s.quotient)}) · ({polyStr(s.b)}) + {polyStr(s.remainder)}
              </text>
              <text x={24} y={y + 48} fontSize={10} fontFamily="ui-monospace, monospace"
                className="fill-gray-500 dark:fill-gray-400">
                remainder: {polyStr(s.remainder)}{isZero(s.remainder) ? ' = 0  \u2190 STOP' : ''}
              </text>
            </g>
          );
        })}

        {/* Result */}
        {visibleStep === maxStep && maxStep > 0 && (
          <g>
            <rect x={12} y={70 + maxStep * rowH} width={svgW - 24} height={36} rx={8}
              className="fill-emerald-100 dark:fill-emerald-900/30 stroke-emerald-400 dark:stroke-emerald-600"
              strokeWidth={1.5} />
            <text x={svgW / 2} y={70 + maxStep * rowH + 23} textAnchor="middle"
              fontSize={13} fontWeight="bold" fontFamily="ui-monospace, monospace"
              className="fill-emerald-700 dark:fill-emerald-300">
              gcd = {polyStr(gcdResult)}
            </text>
          </g>
        )}
      </svg>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex flex-wrap gap-2 mb-2">
          {PRESETS.map((p, i) => (
            <ToggleButton
              pressed={i === presetIdx}
              onPressedChange={() => { setPresetIdx(i); setStep(0); }}
              key={p.label}
              className="font-mono"
            >
              {p.label}
            </ToggleButton>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <ActionButton
            onClick={() => setStep(s => Math.min(s + 1, maxStep))}
            disabled={step >= maxStep}
          >
            Next Step
          </ActionButton>
          <ActionButton onClick={() => setStep(maxStep)}>
            Show All
          </ActionButton>
          <ActionButton onClick={() => setStep(0)}>
            Reset
          </ActionButton>
          <span className="text-xs text-muted-foreground ml-auto">
            Step {visibleStep} / {maxStep}
          </span>
        </div>
      </div>
    </div>
  );
}
