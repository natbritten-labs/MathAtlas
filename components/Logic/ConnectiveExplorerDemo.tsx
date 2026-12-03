'use client';

import React, { useState, useCallback } from 'react';

interface Connective {
  name: string;
  symbol: string;
  unary: boolean;
  evaluate: (a: boolean, b: boolean) => boolean;
  reading: string;
  note?: string;
}

const CONNECTIVES: Connective[] = [
  { name: 'AND', symbol: '\u2227', unary: false, evaluate: (a, b) => a && b, reading: 'Both must be true' },
  { name: 'OR', symbol: '\u2228', unary: false, evaluate: (a, b) => a || b, reading: 'At least one must be true' },
  { name: 'NOT', symbol: '\u00AC', unary: true, evaluate: (a) => !a, reading: 'Flips the truth value' },
  { name: 'IMPLIES', symbol: '\u2192', unary: false, evaluate: (a, b) => !a || b, reading: 'If A then B', note: 'The only false case: T \u2192 F' },
  { name: 'IFF', symbol: '\u2194', unary: false, evaluate: (a, b) => a === b, reading: 'Both must match' },
  { name: 'XOR', symbol: '\u2295', unary: false, evaluate: (a, b) => a !== b, reading: 'Exactly one must be true' },
];

const CARD_W = 180;
const CARD_H = 160;
const GAP = 16;
const COLS = 3;
const ROWS = 2;
const SVG_W = COLS * CARD_W + (COLS - 1) * GAP + 40;
const SVG_H = ROWS * CARD_H + (ROWS - 1) * GAP + 40;

export function ConnectiveExplorerDemo() {
  const [inputs, setInputs] = useState<boolean[][]>(
    CONNECTIVES.map(() => [true, false])
  );

  const toggleInput = useCallback((cardIdx: number, inputIdx: number) => {
    setInputs(prev => prev.map((pair, ci) =>
      ci === cardIdx ? pair.map((v, ii) => ii === inputIdx ? !v : v) : pair
    ));
  }, []);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full h-auto" style={{ maxWidth: '100%' }}>
        <rect width={SVG_W} height={SVG_H} fill="#0a0a1a" />
        {CONNECTIVES.map((conn, idx) => {
          const col = idx % COLS;
          const row = Math.floor(idx / COLS);
          const x = 20 + col * (CARD_W + GAP);
          const y = 20 + row * (CARD_H + GAP);
          const a = inputs[idx][0];
          const b = inputs[idx][1];
          const result = conn.evaluate(a, b);
          const tColor = '#3b82f6';
          const fColor = '#4b5563';

          return (
            <g key={conn.name}>
              {/* Card background */}
              <rect x={x} y={y} width={CARD_W} height={CARD_H} rx={8} fill="#1e293b" stroke="#334155" strokeWidth={1} />
              {/* Title */}
              <text x={x + CARD_W / 2} y={y + 22} textAnchor="middle" fill="#e2e8f0" fontSize="13" fontWeight="bold">{conn.name} ({conn.symbol})</text>
              {/* Input circles */}
              {conn.unary ? (
                <g>
                  <circle cx={x + CARD_W / 2 - 35} cy={y + 60} r={16} fill={a ? tColor : fColor} stroke="#0a0a1a" strokeWidth={2} cursor="pointer" onClick={() => toggleInput(idx, 0)} />
                  <text x={x + CARD_W / 2 - 35} y={y + 65} textAnchor="middle" fill="white" fontSize="13" fontWeight="bold" pointerEvents="none">{a ? 'T' : 'F'}</text>
                  {/* Arrow */}
                  <line x1={x + CARD_W / 2 - 14} y1={y + 60} x2={x + CARD_W / 2 + 14} y2={y + 60} stroke="#64748b" strokeWidth={2} markerEnd="url(#arrowhead)" />
                  {/* Output */}
                  <circle cx={x + CARD_W / 2 + 35} cy={y + 60} r={16} fill={result ? tColor : fColor} stroke="#e2e8f0" strokeWidth={2} />
                  <text x={x + CARD_W / 2 + 35} y={y + 65} textAnchor="middle" fill="white" fontSize="13" fontWeight="bold" pointerEvents="none">{result ? 'T' : 'F'}</text>
                </g>
              ) : (
                <g>
                  {/* Input A */}
                  <circle cx={x + 35} cy={y + 50} r={14} fill={a ? tColor : fColor} stroke="#0a0a1a" strokeWidth={2} cursor="pointer" onClick={() => toggleInput(idx, 0)} />
                  <text x={x + 35} y={y + 55} textAnchor="middle" fill="white" fontSize="12" fontWeight="bold" pointerEvents="none">{a ? 'T' : 'F'}</text>
                  {/* Input B */}
                  <circle cx={x + 35} cy={y + 82} r={14} fill={b ? tColor : fColor} stroke="#0a0a1a" strokeWidth={2} cursor="pointer" onClick={() => toggleInput(idx, 1)} />
                  <text x={x + 35} y={y + 87} textAnchor="middle" fill="white" fontSize="12" fontWeight="bold" pointerEvents="none">{b ? 'T' : 'F'}</text>
                  {/* Symbol */}
                  <text x={x + CARD_W / 2} y={y + 70} textAnchor="middle" fill="#94a3b8" fontSize="18" fontWeight="bold">{conn.symbol}</text>
                  {/* Output */}
                  <circle cx={x + CARD_W - 35} cy={y + 66} r={16} fill={result ? tColor : fColor} stroke="#e2e8f0" strokeWidth={2} />
                  <text x={x + CARD_W - 35} y={y + 71} textAnchor="middle" fill="white" fontSize="13" fontWeight="bold" pointerEvents="none">{result ? 'T' : 'F'}</text>
                  {/* Wires */}
                  <line x1={x + 53} y1={y + 50} x2={x + CARD_W - 55} y2={y + 62} stroke="#475569" strokeWidth={1.5} />
                  <line x1={x + 53} y1={y + 82} x2={x + CARD_W - 55} y2={y + 70} stroke="#475569" strokeWidth={1.5} />
                </g>
              )}
              {/* Reading */}
              <text x={x + CARD_W / 2} y={y + 112} textAnchor="middle" fill="#94a3b8" fontSize="10">{conn.reading}</text>
              {conn.note && (
                <text x={x + CARD_W / 2} y={y + 128} textAnchor="middle" fill="#f59e0b" fontSize="9" fontStyle="italic">{conn.note}</text>
              )}
              {/* Click hint */}
              <text x={x + CARD_W / 2} y={y + CARD_H - 8} textAnchor="middle" fill="#475569" fontSize="8">click inputs to toggle</text>
            </g>
          );
        })}
        {/* Arrow marker */}
        <defs>
          <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
            <polygon points="0 0, 8 3, 0 6" fill="#64748b" />
          </marker>
        </defs>
      </svg>
      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <p className="text-xs text-muted-foreground">
          Click the colored circles to toggle inputs between True and False. The output updates automatically based on the connective.
        </p>
      </div>
    </div>
  );
}
