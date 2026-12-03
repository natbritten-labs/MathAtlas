'use client';

import React, { useState, useMemo } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface LPExample {
  label: string;
  primal: { obj: number[]; objLabel: string; constraints: { coeffs: number[]; rhs: number; label: string }[]; type: 'min' };
  dual: { obj: number[]; objLabel: string; constraints: { coeffs: number[]; rhs: number; label: string }[]; type: 'max' };
  primalSol: number[];
  dualSol: number[];
  optValue: number;
  slackness: { primalTight: boolean[]; dualPositive: boolean[]; primalSlack: number[]; dualSlack: number[] };
}

const EXAMPLES: LPExample[] = [
  {
    label: 'Example 1',
    primal: {
      obj: [3, 5], objLabel: 'min 3x\u2081 + 5x\u2082', type: 'min',
      constraints: [
        { coeffs: [1, 1], rhs: 4, label: 'x\u2081 + x\u2082 \u2265 4' },
        { coeffs: [1, 3], rhs: 6, label: 'x\u2081 + 3x\u2082 \u2265 6' },
      ],
    },
    dual: {
      obj: [4, 6], objLabel: 'max 4y\u2081 + 6y\u2082', type: 'max',
      constraints: [
        { coeffs: [1, 1], rhs: 3, label: 'y\u2081 + y\u2082 \u2264 3' },
        { coeffs: [1, 3], rhs: 5, label: 'y\u2081 + 3y\u2082 \u2264 5' },
      ],
    },
    primalSol: [3, 1], dualSol: [2, 1], optValue: 14,
    slackness: { primalTight: [true, true], dualPositive: [true, true], primalSlack: [0, 0], dualSlack: [0, 0] },
  },
  {
    label: 'Example 2',
    primal: {
      obj: [2, 3], objLabel: 'min 2x\u2081 + 3x\u2082', type: 'min',
      constraints: [
        { coeffs: [1, 0], rhs: 2, label: 'x\u2081 \u2265 2' },
        { coeffs: [0, 1], rhs: 1, label: 'x\u2082 \u2265 1' },
        { coeffs: [1, 1], rhs: 5, label: 'x\u2081 + x\u2082 \u2265 5' },
      ],
    },
    dual: {
      obj: [2, 1, 5], objLabel: 'max 2y\u2081 + y\u2082 + 5y\u2083', type: 'max',
      constraints: [
        { coeffs: [1, 0, 1], rhs: 2, label: 'y\u2081 + y\u2083 \u2264 2' },
        { coeffs: [0, 1, 1], rhs: 3, label: 'y\u2082 + y\u2083 \u2264 3' },
      ],
    },
    primalSol: [4, 1], dualSol: [0, 1, 2], optValue: 11,
    slackness: { primalTight: [false, true, true], dualPositive: [false, true, true], primalSlack: [2, 0, 0], dualSlack: [0, 0] },
  },
  {
    label: 'Example 3',
    primal: {
      obj: [4, 1], objLabel: 'min 4x\u2081 + x\u2082', type: 'min',
      constraints: [
        { coeffs: [2, 1], rhs: 6, label: '2x\u2081 + x\u2082 \u2265 6' },
        { coeffs: [1, 2], rhs: 6, label: 'x\u2081 + 2x\u2082 \u2265 6' },
      ],
    },
    dual: {
      obj: [6, 6], objLabel: 'max 6y\u2081 + 6y\u2082', type: 'max',
      constraints: [
        { coeffs: [2, 1], rhs: 4, label: '2y\u2081 + y\u2082 \u2264 4' },
        { coeffs: [1, 2], rhs: 1, label: 'y\u2081 + 2y\u2082 \u2264 1' },
      ],
    },
    primalSol: [0, 6], dualSol: [1, 0], optValue: 6,
    slackness: { primalTight: [true, false], dualPositive: [true, false], primalSlack: [0, 6], dualSlack: [2, 0] },
  },
];

function Matrix({ data, highlight }: { data: number[][]; highlight?: boolean[] }) {
  return (
    <div className="inline-flex items-center gap-0.5">
      <span className="text-lg text-gray-400">[</span>
      <div className="flex flex-col gap-0.5">
        {data.map((row, i) => (
          <div key={i} className={`flex gap-2 px-1 rounded ${highlight && highlight[i] ? 'bg-indigo-500/20' : ''}`}>
            {row.map((v, j) => (
              <span key={j} className="w-6 text-center text-sm font-mono text-gray-300">{Number.isInteger(v) ? v : v.toFixed(1)}</span>
            ))}
          </div>
        ))}
      </div>
      <span className="text-lg text-gray-400">]</span>
    </div>
  );
}

export function LPDualityDemo() {
  const [exIdx, setExIdx] = useState(0);
  const ex = EXAMPLES[exIdx];

  const primalMatrix = useMemo(() => ex.primal.constraints.map(c => c.coeffs), [ex]);
  const dualMatrix = useMemo(() => ex.dual.constraints.map(c => c.coeffs), [ex]);

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <svg viewBox="0 0 700 380" className="w-full" style={{ maxWidth: '100%' }}>
        <rect width="700" height="380" fill="#0a0a1a" />
        {/* Title */}
        <text x="350" y="24" textAnchor="middle" fill="#e2e8f0" fontSize="14" fontFamily="sans-serif">LP Duality &mdash; Strong Duality Theorem</text>

        {/* Divider */}
        <line x1="350" y1="35" x2="350" y2="340" stroke="#334155" strokeWidth="1" strokeDasharray="4 3" />
        <text x="175" y="52" textAnchor="middle" fill="#818cf8" fontSize="13" fontWeight="600">Primal ({ex.primal.type})</text>
        <text x="525" y="52" textAnchor="middle" fill="#f59e0b" fontSize="13" fontWeight="600">Dual ({ex.dual.type})</text>

        {/* Primal objective */}
        <text x="30" y="80" fill="#c7d2fe" fontSize="12" fontFamily="monospace">{ex.primal.objLabel}</text>
        <text x="30" y="100" fill="#94a3b8" fontSize="11">s.t. x<tspan dy="3" fontSize="9">i</tspan><tspan dy="-3"> </tspan>&ge; 0</text>

        {/* Primal constraints */}
        {ex.primal.constraints.map((c, i) => (
          <g key={i}>
            <rect x="25" y={112 + i * 24} width="300" height="20" rx="3"
              fill={ex.slackness.primalTight[i] ? 'rgba(99,102,241,0.15)' : 'transparent'} />
            <text x="30" y={126 + i * 24} fill={ex.slackness.primalTight[i] ? '#a5b4fc' : '#94a3b8'} fontSize="12" fontFamily="monospace">
              {c.label} {ex.slackness.primalTight[i] ? '\u2190 tight' : `(slack = ${ex.slackness.primalSlack[i].toFixed(1)})`}
            </text>
          </g>
        ))}

        {/* Primal solution */}
        <text x="30" y={135 + ex.primal.constraints.length * 24 + 10} fill="#e2e8f0" fontSize="12" fontWeight="600">
          Solution: x* = [{ex.primalSol.map(v => v.toFixed(1)).join(', ')}]
        </text>
        <text x="30" y={135 + ex.primal.constraints.length * 24 + 28} fill="#818cf8" fontSize="12">
          Optimal = {ex.optValue.toFixed(1)}
        </text>

        {/* Dual objective */}
        <text x="380" y="80" fill="#fde68a" fontSize="12" fontFamily="monospace">{ex.dual.objLabel}</text>
        <text x="380" y="100" fill="#94a3b8" fontSize="11">s.t. y<tspan dy="3" fontSize="9">i</tspan><tspan dy="-3"> </tspan>&ge; 0</text>

        {/* Dual constraints */}
        {ex.dual.constraints.map((c, i) => (
          <g key={i}>
            <rect x="375" y={112 + i * 24} width="300" height="20" rx="3"
              fill={ex.slackness.dualSlack[i] === 0 ? 'rgba(245,158,11,0.15)' : 'transparent'} />
            <text x="380" y={126 + i * 24} fill={ex.slackness.dualSlack[i] === 0 ? '#fde68a' : '#94a3b8'} fontSize="12" fontFamily="monospace">
              {c.label} {ex.slackness.dualSlack[i] === 0 ? '\u2190 tight' : `(slack = ${ex.slackness.dualSlack[i].toFixed(1)})`}
            </text>
          </g>
        ))}

        {/* Dual solution */}
        <text x="380" y={135 + ex.dual.constraints.length * 24 + 10} fill="#e2e8f0" fontSize="12" fontWeight="600">
          Solution: y* = [{ex.dualSol.map(v => v.toFixed(1)).join(', ')}]
        </text>
        <text x="380" y={135 + ex.dual.constraints.length * 24 + 28} fill="#f59e0b" fontSize="12">
          Optimal = {ex.optValue.toFixed(1)}
        </text>

        {/* Strong duality box */}
        <rect x="200" y="290" width="300" height="36" rx="6" fill="rgba(34,197,94,0.15)" stroke="#22c55e" strokeWidth="1" />
        <text x="350" y="312" textAnchor="middle" fill="#22c55e" fontSize="13" fontWeight="600">
          Strong Duality: Primal* = Dual* = {ex.optValue.toFixed(1)}
        </text>

        {/* Complementary slackness label */}
        <text x="350" y="355" textAnchor="middle" fill="#94a3b8" fontSize="11">
          Complementary Slackness: positive dual variables &rarr; tight primal constraints
        </text>
      </svg>

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          {EXAMPLES.map((e, i) => (
            <ToggleButton
              pressed={i === exIdx}
              onPressedChange={() => setExIdx(i)}
              size="default"
              key={e.label}
            >
              {e.label}
            </ToggleButton>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1">Primal constraint matrix A:</p>
            <Matrix data={primalMatrix} highlight={ex.slackness.primalTight} />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1">Dual constraint matrix A<sup>T</sup>:</p>
            <Matrix data={dualMatrix} />
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Strong duality: at optimality, primal and dual objectives are equal. Highlighted rows indicate tight constraints (zero slack); every positive dual variable corresponds to one of them.
        </p>
      </div>
    </div>
  );
}
