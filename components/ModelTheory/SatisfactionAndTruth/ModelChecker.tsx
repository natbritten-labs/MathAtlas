'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface MiniStructure {
  name: string;
  domain: string[];
  relation: [string, string][];
  description: string;
}

interface Sentence {
  label: string;
  display: string;
  check: (s: MiniStructure) => boolean;
  explain: (s: MiniStructure) => string;
}

const STRUCTURES: MiniStructure[] = [
  {
    name: 'Cycle',
    domain: ['a', 'b', 'c'],
    relation: [['a', 'b'], ['b', 'c'], ['c', 'a']],
    description: 'a\u2192b\u2192c\u2192a',
  },
  {
    name: 'Complete',
    domain: ['1', '2', '3'],
    relation: [['1', '2'], ['1', '3'], ['2', '1'], ['2', '3'], ['3', '1'], ['3', '2']],
    description: 'All pairs (no self-loops)',
  },
  {
    name: 'Linear Order',
    domain: ['1', '2', '3'],
    relation: [['1', '2'], ['1', '3'], ['2', '3']],
    description: '1<2<3',
  },
  {
    name: 'Self-loops',
    domain: ['x', 'y', 'z'],
    relation: [['x', 'x'], ['y', 'y'], ['z', 'z']],
    description: 'Only R(x,x) for all x',
  },
  {
    name: 'Empty',
    domain: ['p', 'q', 'r'],
    relation: [],
    description: 'No edges at all',
  },
];

const SENTENCES: Sentence[] = [
  {
    label: '\u2200x\u2203y R(x,y)',
    display: '\u2200x\u2203y R(x,y)',
    check: (s) => s.domain.every((x) => s.domain.some((y) => s.relation.some(([a, b]) => a === x && b === y))),
    explain: (s) => {
      const missing = s.domain.find((x) => !s.domain.some((y) => s.relation.some(([a, b]) => a === x && b === y)));
      if (missing) return `Element ${missing} has no R-successor`;
      return 'Every element has at least one R-successor';
    },
  },
  {
    label: '\u2203x\u2200y R(x,y)',
    display: '\u2203x\u2200y R(x,y)',
    check: (s) => s.domain.some((x) => s.domain.every((y) => s.relation.some(([a, b]) => a === x && b === y))),
    explain: (s) => {
      const witness = s.domain.find((x) => s.domain.every((y) => s.relation.some(([a, b]) => a === x && b === y)));
      if (witness) return `Element ${witness} is related to everything`;
      return 'No single element is related to all others';
    },
  },
  {
    label: '\u2200x\u2200y(R(x,y)\u2192R(y,x))',
    display: '\u2200x\u2200y(R(x,y)\u2192R(y,x))',
    check: (s) => s.relation.every(([a, b]) => s.relation.some(([c, d]) => c === b && d === a)),
    explain: (s) => {
      const counter = s.relation.find(([a, b]) => !s.relation.some(([c, d]) => c === b && d === a));
      if (counter) return `R(${counter[0]},${counter[1]}) but not R(${counter[1]},${counter[0]})`;
      return 'Every edge has a reverse edge (symmetric)';
    },
  },
  {
    label: '\u2200x R(x,x)',
    display: '\u2200x R(x,x)',
    check: (s) => s.domain.every((x) => s.relation.some(([a, b]) => a === x && b === x)),
    explain: (s) => {
      const missing = s.domain.find((x) => !s.relation.some(([a, b]) => a === x && b === x));
      if (missing) return `Element ${missing} lacks a self-loop`;
      return 'Every element has a self-loop (reflexive)';
    },
  },
  {
    label: '\u2203x\u2203y(R(x,y)\u2227\u00acR(y,x))',
    display: '\u2203x\u2203y(R(x,y)\u2227\u00acR(y,x))',
    check: (s) => s.relation.some(([a, b]) => !s.relation.some(([c, d]) => c === b && d === a)),
    explain: (s) => {
      const witness = s.relation.find(([a, b]) => !s.relation.some(([c, d]) => c === b && d === a));
      if (witness) return `R(${witness[0]},${witness[1]}) but not R(${witness[1]},${witness[0]})`;
      return 'All edges are symmetric, no asymmetric pair exists';
    },
  },
];

export function ModelChecker() {
  const [sentenceIdx, setSentenceIdx] = useState(0);

  const sentence = SENTENCES[sentenceIdx];

  const handleReset = () => { setSentenceIdx(0); };

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Model Checker
        </h3>
        <button onClick={handleReset} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
          <RotateCcw className="w-4 h-4" /> Reset
        </button>
      </div>
      <p className="text-sm text-foreground/80 mb-4">
        Select a sentence and see which structures are its models (green) and which are not (red).
      </p>

      {/* Sentence selector */}
      <div className="mb-6">
        <label className="block text-xs font-medium text-muted-foreground mb-1">Sentence</label>
        <div className="flex flex-wrap gap-1.5">
          {SENTENCES.map((s, i) => (
            <ToggleButton
              pressed={sentenceIdx === i}
              onPressedChange={() => setSentenceIdx(i)}
              size="default"
              key={i}
              className="font-semibold"
            >
              {s.label}
            </ToggleButton>
          ))}
        </div>
      </div>

      {/* Current sentence display */}
      <div className="mb-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg font-mono text-sm text-foreground/80 text-center">
        Checking: <span className="text-module font-bold">{sentence.display}</span>
      </div>

      {/* Structure cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {STRUCTURES.map((struct, i) => {
          const satisfies = sentence.check(struct);
          const explanation = sentence.explain(struct);
          return (
            <div key={i} className={`p-4 rounded-lg border-2 transition-all ${
              satisfies
                ? 'border-emerald-400 bg-primary/10'
                : 'border-red-400 bg-red-50 dark:bg-red-900/20'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold text-foreground">{struct.name}</h4>
                <span className={`text-xl ${satisfies ? 'text-emerald-500' : 'text-red-500'}`}>
                  {satisfies ? '\u2713' : '\u2717'}
                </span>
              </div>
              <div className="text-xs text-muted-foreground mb-1">
                Domain: {'{' + struct.domain.join(', ') + '}'}
              </div>
              <div className="text-xs text-muted-foreground mb-2 font-mono">
                {struct.description}
              </div>

              {/* Mini graph visualization */}
              <div className="mb-2">
                <svg viewBox="0 0 100 70" className="w-full h-16">
                  {/* Edges */}
                  {struct.relation.map(([from, to], ei) => {
                    const fi = struct.domain.indexOf(from);
                    const ti = struct.domain.indexOf(to);
                    const n = struct.domain.length;
                    const fx = 20 + (fi * 60) / Math.max(n - 1, 1);
                    const fy = fi === 1 ? 15 : 55;
                    const tx = 20 + (ti * 60) / Math.max(n - 1, 1);
                    const ty = ti === 1 ? 15 : 55;
                    if (from === to) {
                      return <circle key={`e-${ei}`} cx={fx} cy={fy - 10} r={6} fill="none" stroke="#9ca3af" strokeWidth={1} />;
                    }
                    return <line key={`e-${ei}`} x1={fx} y1={fy} x2={tx} y2={ty} stroke="#9ca3af" strokeWidth={1} markerEnd="url(#arrow)" />;
                  })}
                  <defs>
                    <marker id="arrow" viewBox="0 0 6 6" refX={5} refY={3} markerWidth={4} markerHeight={4} orient="auto-start-reverse">
                      <path d="M0,0 L6,3 L0,6 Z" fill="#9ca3af" />
                    </marker>
                  </defs>
                  {/* Nodes */}
                  {struct.domain.map((el, ni) => {
                    const n = struct.domain.length;
                    const cx = 20 + (ni * 60) / Math.max(n - 1, 1);
                    const cy = ni === 1 ? 15 : 55;
                    return (
                      <g key={ni}>
                        <circle cx={cx} cy={cy} r={8} fill={satisfies ? '#34d399' : '#f87171'} stroke="white" strokeWidth={1.5} />
                        <text x={cx} y={cy + 3} textAnchor="middle" fontSize={7} fill="white" fontWeight="bold">{el}</text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className={`text-xs ${satisfies ? 'text-module' : 'text-red-700 dark:text-red-300'}`}>
                {explanation}
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary */}
      <div className="mt-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg text-sm text-foreground/80">
        <strong>Result:</strong> {STRUCTURES.filter((s) => sentence.check(s)).length} of {STRUCTURES.length} structures
        are models of {sentence.display}.
      </div>
    </div>
  );
}
