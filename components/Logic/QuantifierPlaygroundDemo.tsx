'use client';

import React, { useState, useMemo } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

const UNIVERSE = [1, 2, 3, 4, 5, 6, 7, 8];

type Predicate = { label: string; test: (x: number) => boolean };
type Formula = {
  label: string;
  evaluate: () => boolean;
  reasoning: string;
  grid?: { label: string; test: (x: number, y: number) => boolean };
};

const PREDICATES: Predicate[] = [
  { label: 'is even', test: (x) => x % 2 === 0 },
  { label: 'is prime', test: (x) => [2, 3, 5, 7].includes(x) },
  { label: 'is > 4', test: (x) => x > 4 },
];

const FORMULAS: Formula[] = [
  {
    label: '∀x P(x)  [P = even]',
    evaluate: () => UNIVERSE.every((x) => x % 2 === 0),
    reasoning: 'False: 1, 3, 5, 7 are not even.',
  },
  {
    label: '∃x P(x)  [P = prime]',
    evaluate: () => UNIVERSE.some((x) => [2, 3, 5, 7].includes(x)),
    reasoning: 'True: 2, 3, 5, 7 are prime.',
  },
  {
    label: '∀x ∃y (x < y)',
    evaluate: () => UNIVERSE.every((x) => UNIVERSE.some((y) => x < y)),
    reasoning: 'False: x = 8 has no y > 8 in the universe.',
    grid: { label: 'x < y', test: (x, y) => x < y },
  },
  {
    label: '∃y ∀x (x ≤ y)',
    evaluate: () => UNIVERSE.some((y) => UNIVERSE.every((x) => x <= y)),
    reasoning: 'True: y = 8 satisfies x ≤ 8 for all x in {1..8}.',
    grid: { label: 'x ≤ y', test: (x, y) => x <= y },
  },
  {
    label: '∀x (Even(x) → ∃y (y = 2x))',
    evaluate: () =>
      UNIVERSE.every((x) => (x % 2 !== 0) || UNIVERSE.some((y) => y === 2 * x)),
    reasoning: 'False: x = 6 is even but 2·6 = 12 ∉ {1..8}.',
    grid: { label: 'y = 2x', test: (x, y) => y === 2 * x },
  },
];

export function QuantifierPlaygroundDemo() {
  const [mode, setMode] = useState<'predicate' | 'formula'>('predicate');
  const [predIdx, setPredIdx] = useState(0);
  const [formulaIdx, setFormulaIdx] = useState(0);

  const pred = PREDICATES[predIdx];
  const formula = FORMULAS[formulaIdx];

  const satisfying = useMemo(
    () => UNIVERSE.filter((x) => pred.test(x)),
    [pred]
  );

  const result = useMemo(() => formula.evaluate(), [formula]);

  const W = 500;
  const H = 340;

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <div className="flex gap-2 mb-3">
          <ToggleButton
            pressed={mode === 'predicate'}
            onPressedChange={() => setMode('predicate')}
            size="default"
          >
            Predicates
          </ToggleButton>
          <ToggleButton
            pressed={mode === 'formula'}
            onPressedChange={() => setMode('formula')}
            size="default"
          >
            Formulas
          </ToggleButton>
        </div>
        {mode === 'predicate' && (
          <div className="flex flex-wrap gap-2">
            {PREDICATES.map((p, i) => (
              <ToggleButton
                pressed={i === predIdx}
                onPressedChange={() => setPredIdx(i)}
                size="default"
                key={p.label}
              >
                {p.label}
              </ToggleButton>
            ))}
          </div>
        )}
        {mode === 'formula' && (
          <div className="flex flex-wrap gap-2">
            {FORMULAS.map((f, i) => (
              <ToggleButton
                pressed={i === formulaIdx}
                onPressedChange={() => setFormulaIdx(i)}
                key={f.label}
              >
                {f.label}
              </ToggleButton>
            ))}
          </div>
        )}
      </div>
      <div className="p-4 flex justify-center">
        <svg width={W} height={H} className="block" style={{ maxWidth: '100%' }}>
          <rect width={W} height={H} fill="#0a0a1a" rx={4} />
          <text x={W / 2} y={22} textAnchor="middle" fill="#94a3b8" fontSize={12} fontFamily="monospace">
            Universe = {'{'}1, 2, 3, 4, 5, 6, 7, 8{'}'}
          </text>
          {mode === 'predicate' && (
            <>
              {UNIVERSE.map((x, i) => {
                const cx = 40 + i * 56;
                const cy = 100;
                const sat = pred.test(x);
                return (
                  <g key={x}>
                    <circle cx={cx} cy={cy} r={20}
                      fill={sat ? '#1e3a5f' : '#1e293b'}
                      stroke={sat ? '#3b82f6' : '#475569'}
                      strokeWidth={sat ? 2.5 : 1.5} />
                    <text x={cx} y={cy + 5} textAnchor="middle" fill={sat ? '#93c5fd' : '#94a3b8'}
                      fontSize={14} fontWeight="bold" fontFamily="monospace">{x}</text>
                  </g>
                );
              })}
              <text x={W / 2} y={160} textAnchor="middle" fill="#cbd5e1" fontSize={13} fontFamily="monospace">
                P(x) = &quot;x {pred.label}&quot;
              </text>
              <text x={W / 2} y={190} textAnchor="middle" fill="#64748b" fontSize={11} fontFamily="monospace">
                Satisfying: {'{'}{satisfying.join(', ')}{'}'}  ({satisfying.length}/{UNIVERSE.length})
              </text>
              <text x={W / 2} y={220} textAnchor="middle" fill={satisfying.length === UNIVERSE.length ? '#4ade80' : '#f87171'} fontSize={12} fontFamily="monospace">
                ∀x P(x) = {satisfying.length === UNIVERSE.length ? 'TRUE' : 'FALSE'}
              </text>
              <text x={W / 2} y={245} textAnchor="middle" fill={satisfying.length > 0 ? '#4ade80' : '#f87171'} fontSize={12} fontFamily="monospace">
                ∃x P(x) = {satisfying.length > 0 ? 'TRUE' : 'FALSE'}
              </text>
            </>
          )}
          {mode === 'formula' && !formula.grid && (
            <>
              <text x={W / 2} y={80} textAnchor="middle" fill="#e2e8f0" fontSize={16} fontFamily="monospace">
                {formula.label}
              </text>
              <rect x={W / 2 - 60} y={120} width={120} height={40} rx={6}
                fill={result ? '#14532d' : '#7f1d1d'} stroke={result ? '#22c55e' : '#ef4444'} strokeWidth={2} />
              <text x={W / 2} y={145} textAnchor="middle" fill="#fff" fontSize={16} fontWeight="bold" fontFamily="monospace">
                {result ? 'TRUE' : 'FALSE'}
              </text>
              <text x={W / 2} y={200} textAnchor="middle" fill="#94a3b8" fontSize={11} fontFamily="monospace">
                {formula.reasoning}
              </text>
            </>
          )}
          {mode === 'formula' && formula.grid && (
            <>
              <text x={W / 2} y={50} textAnchor="middle" fill="#e2e8f0" fontSize={13} fontFamily="monospace">
                {formula.label}
              </text>
              <text x={18} y={82} textAnchor="middle" fill="#64748b" fontSize={9} fontFamily="monospace">y\x</text>
              {UNIVERSE.map((x, i) => (
                <text key={`ch${x}`} x={50 + i * 32} y={82} textAnchor="middle" fill="#94a3b8" fontSize={10} fontFamily="monospace">{x}</text>
              ))}
              {UNIVERSE.map((y, j) => (
                <g key={`row${y}`}>
                  <text x={18} y={102 + j * 28} textAnchor="middle" fill="#94a3b8" fontSize={10} fontFamily="monospace">{y}</text>
                  {UNIVERSE.map((x, i) => {
                    const sat = formula.grid!.test(x, y);
                    return (
                      <rect key={`${x}-${y}`} x={34 + i * 32} y={88 + j * 28} width={28} height={24} rx={3}
                        fill={sat ? '#1e3a5f' : '#1e293b'} stroke={sat ? '#3b82f6' : '#334155'} strokeWidth={1} />
                    );
                  })}
                </g>
              ))}
              <rect x={W / 2 + 60} y={90} width={120} height={36} rx={6}
                fill={result ? '#14532d' : '#7f1d1d'} stroke={result ? '#22c55e' : '#ef4444'} strokeWidth={2} />
              <text x={W / 2 + 120} y={113} textAnchor="middle" fill="#fff" fontSize={14} fontWeight="bold" fontFamily="monospace">
                {result ? 'TRUE' : 'FALSE'}
              </text>
              <text x={W / 2} y={H - 20} textAnchor="middle" fill="#94a3b8" fontSize={10} fontFamily="monospace">
                {formula.reasoning}
              </text>
            </>
          )}
        </svg>
      </div>
      <div className="p-3 border-t border-border bg-muted/50">
        <p className="text-xs text-muted-foreground">
          Blue highlights mark elements satisfying the predicate. Grid cells show where the relation holds for each (x, y) pair.
        </p>
      </div>
    </div>
  );
}
