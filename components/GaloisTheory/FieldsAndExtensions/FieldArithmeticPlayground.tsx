'use client';

import React, { useState, useCallback } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface FieldElement {
  a: number; // rational part
  b: number; // coefficient of sqrt(d)
}

interface DChoice {
  value: number;
  label: string;
  sqrtLabel: string;
}

const D_CHOICES: DChoice[] = [
  { value: 2, label: '2', sqrtLabel: '√2' },
  { value: 3, label: '3', sqrtLabel: '√3' },
  { value: 5, label: '5', sqrtLabel: '√5' },
  { value: -1, label: '-1', sqrtLabel: 'i' },
];

function formatElement(el: FieldElement, d: number): string {
  const sqrtLabel = d === -1 ? 'i' : `√(${d})`;
  if (el.b === 0) return `${el.a}`;
  if (el.a === 0) {
    if (el.b === 1) return sqrtLabel;
    if (el.b === -1) return `-${sqrtLabel}`;
    return `${el.b}${sqrtLabel}`;
  }
  const sign = el.b > 0 ? '+' : '-';
  const absB = Math.abs(el.b);
  const bPart = absB === 1 ? sqrtLabel : `${absB}${sqrtLabel}`;
  return `${el.a} ${sign} ${bPart}`;
}

function formatFraction(n: number): string {
  // Display numbers cleanly, handling floating point
  if (Number.isInteger(n)) return `${n}`;
  // Try to detect simple fractions
  for (let denom = 2; denom <= 100; denom++) {
    const numer = n * denom;
    if (Math.abs(numer - Math.round(numer)) < 1e-9) {
      return `${Math.round(numer)}/${denom}`;
    }
  }
  return n.toFixed(6);
}

function formatElementClean(el: FieldElement, d: number): string {
  const sqrtLabel = d === -1 ? 'i' : `√(${d})`;
  const aStr = formatFraction(el.a);
  const bAbs = Math.abs(el.b);
  const bStr = formatFraction(bAbs);

  if (Math.abs(el.b) < 1e-12) return aStr;
  if (Math.abs(el.a) < 1e-12) {
    if (Math.abs(el.b - 1) < 1e-12) return sqrtLabel;
    if (Math.abs(el.b + 1) < 1e-12) return `-${sqrtLabel}`;
    const sign = el.b < 0 ? '-' : '';
    return `${sign}${bStr}*${sqrtLabel}`;
  }
  const sign = el.b > 0 ? ' + ' : ' - ';
  const bPart = Math.abs(bAbs - 1) < 1e-12 ? sqrtLabel : `${bStr}*${sqrtLabel}`;
  return `${aStr}${sign}${bPart}`;
}

export function FieldArithmeticPlayground() {
  const [dIdx, setDIdx] = useState(0);
  const [x, setX] = useState<FieldElement>({ a: 1, b: 1 });
  const [y, setY] = useState<FieldElement>({ a: 2, b: -1 });
  const [operation, setOperation] = useState<'add' | 'multiply' | 'inverse' | null>(null);
  const [steps, setSteps] = useState<string[]>([]);
  const [result, setResult] = useState<FieldElement | null>(null);

  const d = D_CHOICES[dIdx].value;
  const sqrtLabel = D_CHOICES[dIdx].sqrtLabel;

  const computeAdd = useCallback(() => {
    const r: FieldElement = { a: x.a + y.a, b: x.b + y.b };
    const s: string[] = [
      `Add: (${formatElement(x, d)}) + (${formatElement(y, d)})`,
      `Rational parts: ${formatFraction(x.a)} + ${formatFraction(y.a)} = ${formatFraction(r.a)}`,
      `${sqrtLabel} parts: ${formatFraction(x.b)} + ${formatFraction(y.b)} = ${formatFraction(r.b)}`,
      `Result: ${formatElementClean(r, d)}`,
    ];
    setOperation('add');
    setSteps(s);
    setResult(r);
  }, [x, y, d, sqrtLabel]);

  const computeMultiply = useCallback(() => {
    // (a1 + b1*sqrt(d)) * (a2 + b2*sqrt(d))
    // = a1*a2 + a1*b2*sqrt(d) + b1*a2*sqrt(d) + b1*b2*d
    // = (a1*a2 + b1*b2*d) + (a1*b2 + b1*a2)*sqrt(d)
    const ra = x.a * y.a + x.b * y.b * d;
    const rb = x.a * y.b + x.b * y.a;
    const r: FieldElement = { a: ra, b: rb };
    const s: string[] = [
      `Multiply: (${formatElement(x, d)}) · (${formatElement(y, d)})`,
      `Expand using FOIL:`,
      `  ${formatFraction(x.a)}*${formatFraction(y.a)} + ${formatFraction(x.a)}*${formatFraction(y.b)}*${sqrtLabel} + ${formatFraction(x.b)}*${sqrtLabel}*${formatFraction(y.a)} + ${formatFraction(x.b)}*${formatFraction(y.b)}*(${sqrtLabel})²`,
      `Since (${sqrtLabel})² = ${d}:`,
      `  Rational part: ${formatFraction(x.a)}*${formatFraction(y.a)} + ${formatFraction(x.b)}*${formatFraction(y.b)}*${d} = ${formatFraction(ra)}`,
      `  ${sqrtLabel} part: ${formatFraction(x.a)}*${formatFraction(y.b)} + ${formatFraction(x.b)}*${formatFraction(y.a)} = ${formatFraction(rb)}`,
      `Result: ${formatElementClean(r, d)}`,
    ];
    setOperation('multiply');
    setSteps(s);
    setResult(r);
  }, [x, y, d, sqrtLabel]);

  const computeInverse = useCallback(() => {
    // Inverse of (a + b*sqrt(d)):
    // Multiply num & denom by conjugate (a - b*sqrt(d))
    // 1/(a + b*sqrt(d)) = (a - b*sqrt(d)) / (a^2 - b^2*d)
    const norm = x.a * x.a - x.b * x.b * d;
    if (Math.abs(norm) < 1e-12) {
      setOperation('inverse');
      setSteps(['Cannot compute inverse: element is zero (norm = 0).']);
      setResult(null);
      return;
    }
    const ra = x.a / norm;
    const rb = -x.b / norm;
    const r: FieldElement = { a: ra, b: rb };
    const s: string[] = [
      `Inverse of: ${formatElement(x, d)}`,
      `Multiply by conjugate: 1/(a + b*${sqrtLabel}) = (a - b*${sqrtLabel}) / (a² - b²*${d})`,
      `Conjugate: ${formatFraction(x.a)} - ${formatFraction(x.b)}*${sqrtLabel}`,
      `Norm: ${formatFraction(x.a)}² - ${formatFraction(x.b)}² * ${d} = ${formatFraction(x.a * x.a)} - ${formatFraction(x.b * x.b * d)} = ${formatFraction(norm)}`,
      `Result: (${formatFraction(x.a)} - ${formatFraction(x.b)}*${sqrtLabel}) / ${formatFraction(norm)}`,
      `       = ${formatElementClean(r, d)}`,
    ];
    setOperation('inverse');
    setSteps(s);
    setResult(r);
  }, [x, d, sqrtLabel]);

  const reset = () => {
    setOperation(null);
    setSteps([]);
    setResult(null);
  };

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <p className="text-xs text-muted-foreground mb-3">
          Compute in the field extension Q({sqrtLabel}). Elements have the form a + b*{sqrtLabel} where a, b are rational.
        </p>
        <div className="flex flex-wrap gap-2">
          {D_CHOICES.map((dc, i) => (
            <ToggleButton
              pressed={i === dIdx}
              onPressedChange={() => { setDIdx(i); reset(); }}
              key={dc.value}
            >
              Q({dc.sqrtLabel})
            </ToggleButton>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Element X */}
        <div className="bg-muted rounded-lg p-3">
          <label className="block text-xs font-semibold text-muted-foreground mb-2">
            Element x = a + b*{sqrtLabel}
          </label>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <span className="text-xs text-muted-foreground">a:</span>
              <input
                type="number"
                value={x.a}
                onChange={(e) => { setX({ ...x, a: parseFloat(e.target.value) || 0 }); reset(); }}
                className="w-20 px-2 py-1 text-sm rounded-lg border border-border bg-card text-foreground focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
            <span className="text-gray-400">+</span>
            <div className="flex items-center gap-1">
              <span className="text-xs text-muted-foreground">b:</span>
              <input
                type="number"
                value={x.b}
                onChange={(e) => { setX({ ...x, b: parseFloat(e.target.value) || 0 }); reset(); }}
                className="w-20 px-2 py-1 text-sm rounded-lg border border-border bg-card text-foreground focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
            <span className="text-xs text-muted-foreground">*{sqrtLabel}</span>
            <span className="ml-2 text-sm font-mono text-module">
              = {formatElementClean(x, d)}
            </span>
          </div>
        </div>

        {/* Element Y */}
        <div className="bg-muted rounded-lg p-3">
          <label className="block text-xs font-semibold text-muted-foreground mb-2">
            Element y = a + b*{sqrtLabel}
          </label>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1">
              <span className="text-xs text-muted-foreground">a:</span>
              <input
                type="number"
                value={y.a}
                onChange={(e) => { setY({ ...y, a: parseFloat(e.target.value) || 0 }); reset(); }}
                className="w-20 px-2 py-1 text-sm rounded-lg border border-border bg-card text-foreground focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
            <span className="text-gray-400">+</span>
            <div className="flex items-center gap-1">
              <span className="text-xs text-muted-foreground">b:</span>
              <input
                type="number"
                value={y.b}
                onChange={(e) => { setY({ ...y, b: parseFloat(e.target.value) || 0 }); reset(); }}
                className="w-20 px-2 py-1 text-sm rounded-lg border border-border bg-card text-foreground focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              />
            </div>
            <span className="text-xs text-muted-foreground">*{sqrtLabel}</span>
            <span className="ml-2 text-sm font-mono text-module">
              = {formatElementClean(y, d)}
            </span>
          </div>
        </div>
      </div>

      {/* Operation buttons */}
      <div className="px-4 pb-4 flex flex-wrap gap-2">
        <ToggleButton pressed={operation === 'add'} onPressedChange={() => computeAdd()}>
          x + y
        </ToggleButton>
        <ToggleButton pressed={operation === 'multiply'} onPressedChange={() => computeMultiply()}>
          x · y
        </ToggleButton>
        <ToggleButton pressed={operation === 'inverse'} onPressedChange={() => computeInverse()}>
          x<sup>-1</sup>
        </ToggleButton>
        <ActionButton onClick={reset}>
          Clear
        </ActionButton>
      </div>

      {/* Steps & Result */}
      {steps.length > 0 && (
        <div className="p-4 border-t border-border">
          <div className="bg-muted rounded-lg p-3 space-y-1">
            {steps.map((step, i) => {
              const isResult = i === steps.length - 1 && result !== null;
              return (
                <p
                  key={i}
                  className={`text-xs font-mono whitespace-pre-wrap ${
                    isResult
                      ? 'text-module font-semibold mt-2 pt-2 border-t border-border'
                      : 'text-muted-foreground'
                  }`}
                >
                  {step}
                </p>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
