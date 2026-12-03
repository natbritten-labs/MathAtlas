'use client';

import React, { useState, useMemo } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

const SYMBOL_MAP: Record<string, number> = {
  '0': 1, 'S': 2, '+': 3, '\u00d7': 4, '=': 5,
  '(': 6, ')': 7, '\u2200': 8, '\u2203': 9, '\u00ac': 10,
  '\u2192': 11, '\u2227': 12, 'x': 13, 'y': 14,
};

const CODE_TO_SYMBOL = Object.fromEntries(
  Object.entries(SYMBOL_MAP).map(([k, v]) => [v, k])
);

const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47];

interface Preset {
  label: string;
  formula: string;
}

const PRESETS: Preset[] = [
  { label: '0 = 0', formula: '0 = 0' },
  { label: '\u2200x (x = x)', formula: '\u2200 x ( x = x )' },
  { label: '\u2203x (S(x) = 0)', formula: '\u2203 x ( S ( x ) = 0 )' },
];

function parseFormula(formula: string): string[] {
  return formula.split(' ').filter(s => s.length > 0);
}

function encodeSymbols(symbols: string[]): number[] {
  return symbols.map(s => SYMBOL_MAP[s] ?? 0);
}

function computeGodelNumber(codes: number[]): bigint {
  let result = BigInt(1);
  for (let i = 0; i < codes.length; i++) {
    result *= BigInt(PRIMES[i]) ** BigInt(codes[i]);
  }
  return result;
}

function formatBigInt(n: bigint): string {
  const s = n.toString();
  if (s.length <= 20) return s;
  return s.slice(0, 10) + '...' + s.slice(-5) + ` (${s.length} digits)`;
}

export function GodelNumberingDemo() {
  const [selected, setSelected] = useState(0);

  const formula = PRESETS[selected].formula;
  const symbols = useMemo(() => parseFormula(formula), [formula]);
  const codes = useMemo(() => encodeSymbols(symbols), [symbols]);
  const godelNum = useMemo(() => computeGodelNumber(codes), [codes]);

  const svgWidth = 600;
  const cellW = 52;
  const startX = (svgWidth - symbols.length * cellW) / 2;
  const rowY1 = 30;
  const rowY2 = 80;
  const rowY3 = 130;

  return (
    <>
      <div className="flex flex-wrap gap-2 mb-4">
        {PRESETS.map((p, i) => (
          <ToggleButton
            pressed={selected === i}
            onPressedChange={() => setSelected(i)}
            size="default"
            key={i}
          >
            <MathText>{p.label}</MathText>
          </ToggleButton>
        ))}
      </div>

      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 rounded-lg overflow-hidden mb-4">
        <svg viewBox={`0 0 ${svgWidth} 200`} className="w-full h-auto">
          {/* Row labels */}
          <text x={10} y={rowY1 + 18} className="fill-gray-500 dark:fill-gray-400 text-[10px]">Symbol</text>
          <text x={10} y={rowY2 + 18} className="fill-gray-500 dark:fill-gray-400 text-[10px]">Code</text>
          <text x={10} y={rowY3 + 18} className="fill-gray-500 dark:fill-gray-400 text-[10px]"><SvgMathText>{"Prime^code"}</SvgMathText></text>

          {symbols.map((sym, i) => {
            const x = startX + i * cellW;
            return (
              <g key={i}>
                {/* Symbol cell */}
                <rect x={x} y={rowY1} width={cellW - 4} height={36} rx={6}
                  className="fill-blue-100 dark:fill-blue-900 stroke-blue-300 dark:stroke-blue-700" strokeWidth={1.5} />
                <text x={x + (cellW - 4) / 2} y={rowY1 + 23} textAnchor="middle"
                  className="fill-blue-800 dark:fill-blue-200 text-sm font-bold"><SvgMathText>{sym}</SvgMathText></text>

                {/* Arrow down */}
                <line x1={x + (cellW - 4) / 2} y1={rowY1 + 36} x2={x + (cellW - 4) / 2} y2={rowY2}
                  className="stroke-gray-400 dark:stroke-gray-500" strokeWidth={1} strokeDasharray="3,2" />

                {/* Code cell */}
                <rect x={x} y={rowY2} width={cellW - 4} height={36} rx={6}
                  className="fill-indigo-100 dark:fill-indigo-900 stroke-indigo-300 dark:stroke-indigo-700" strokeWidth={1.5} />
                <text x={x + (cellW - 4) / 2} y={rowY2 + 23} textAnchor="middle"
                  className="fill-indigo-800 dark:fill-indigo-200 text-sm font-bold">{codes[i]}</text>

                {/* Arrow down */}
                <line x1={x + (cellW - 4) / 2} y1={rowY2 + 36} x2={x + (cellW - 4) / 2} y2={rowY3}
                  className="stroke-gray-400 dark:stroke-gray-500" strokeWidth={1} strokeDasharray="3,2" />

                {/* Prime factorization cell */}
                <rect x={x} y={rowY3} width={cellW - 4} height={36} rx={6}
                  className="fill-purple-100 dark:fill-purple-900 stroke-purple-300 dark:stroke-purple-700" strokeWidth={1.5} />
                <text x={x + (cellW - 4) / 2} y={rowY3 + 16} textAnchor="middle"
                  className="fill-purple-800 dark:fill-purple-200 text-[10px] font-mono">{PRIMES[i]}</text>
                <text x={x + (cellW - 4) / 2} y={rowY3 + 30} textAnchor="middle"
                  className="fill-purple-600 dark:fill-purple-300 text-[9px] font-mono">^{codes[i]}</text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Godel number */}
      <div className="bg-primary/10 rounded-lg p-4 mb-4 border border-primary/30">
        <div className="text-sm font-semibold text-module mb-2">Godel Number (product of prime powers):</div>
        <div className="font-mono text-xs text-foreground mb-2">
          <MathText>{codes.map((c, i) => `${PRIMES[i]}^${c}`).join(' \u00d7 ')}</MathText>
        </div>
        <div className="font-mono text-sm text-blue-900 dark:text-blue-100 font-bold break-all">
          = <MathText>{formatBigInt(godelNum)}</MathText>
        </div>
      </div>

      {/* Decoding */}
      <div className="bg-indigo-50 dark:bg-indigo-900/30 rounded-lg p-4 border border-indigo-200 dark:border-indigo-800">
        <div className="text-sm font-semibold text-indigo-700 dark:text-indigo-300 mb-2">Decoding (recovering the formula):</div>
        <div className="text-xs text-foreground/80 space-y-1">
          {codes.map((c, i) => (
            <div key={i} className="font-mono">
              Divide out {PRIMES[i]}: exponent = {c} {'\u2192'} symbol = &quot;<MathText>{CODE_TO_SYMBOL[c]}</MathText>&quot;
            </div>
          ))}
        </div>
        <div className="mt-2 text-sm font-semibold text-indigo-800 dark:text-indigo-200">
          Recovered: <MathText>{symbols.join(' ')}</MathText>
        </div>
      </div>

      {/* Symbol table */}
      <div className="mt-4 bg-muted/50 rounded-lg p-4">
        <div className="text-xs font-semibold text-muted-foreground mb-2">Symbol Encoding Table:</div>
        <div className="flex flex-wrap gap-2 text-xs font-mono">
          {Object.entries(SYMBOL_MAP).map(([sym, code]) => (
            <span key={sym} className="px-2 py-1 bg-gray-200 dark:bg-gray-800 rounded text-foreground/80">
              &quot;<MathText>{sym}</MathText>&quot;={code}
            </span>
          ))}
        </div>
      </div>
    </>
  );
}
