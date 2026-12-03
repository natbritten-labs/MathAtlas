'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

interface Formula {
  label: string;
  symbol: string;
}

const AVAILABLE_FORMULAS: Formula[] = [
  { label: 'x > 0', symbol: 'x > 0' },
  { label: 'x < 1', symbol: 'x < 1' },
  { label: 'x > -1', symbol: 'x > -1' },
  { label: 'x < 2', symbol: 'x < 2' },
  { label: 'x > 1/2', symbol: 'x > 1/2' },
];

const REGION_COLORS = [
  'bg-emerald-200 dark:bg-emerald-800',
  'bg-blue-200 dark:bg-blue-800',
  'bg-amber-200 dark:bg-amber-800',
  'bg-purple-200 dark:bg-purple-800',
  'bg-cyan-200 dark:bg-cyan-800',
  'bg-rose-200 dark:bg-rose-800',
  'bg-lime-200 dark:bg-lime-800',
  'bg-orange-200 dark:bg-orange-800',
  'bg-teal-200 dark:bg-teal-800',
  'bg-pink-200 dark:bg-pink-800',
  'bg-indigo-200 dark:bg-indigo-800',
  'bg-yellow-200 dark:bg-yellow-800',
  'bg-red-200 dark:bg-red-800',
  'bg-sky-200 dark:bg-sky-800',
  'bg-fuchsia-200 dark:bg-fuchsia-800',
  'bg-violet-200 dark:bg-violet-800',
  'bg-green-200 dark:bg-green-800',
  'bg-slate-200 dark:bg-slate-700',
  'bg-stone-200 dark:bg-stone-700',
  'bg-zinc-200 dark:bg-zinc-700',
  'bg-neutral-200 dark:bg-neutral-700',
  'bg-gray-200 dark:bg-gray-600',
  'bg-emerald-300 dark:bg-emerald-700',
  'bg-blue-300 dark:bg-blue-700',
  'bg-amber-300 dark:bg-amber-700',
  'bg-purple-300 dark:bg-purple-700',
  'bg-cyan-300 dark:bg-cyan-700',
  'bg-rose-300 dark:bg-rose-700',
  'bg-lime-300 dark:bg-lime-700',
  'bg-orange-300 dark:bg-orange-700',
  'bg-teal-300 dark:bg-teal-700',
  'bg-pink-300 dark:bg-pink-700',
];

interface Region {
  formulas: Record<string, boolean>;
  label: string;
}

const FORMULA_CONSTRAINTS: Record<string, { dir: '>' | '<'; c: number }> = {
  'x > 0': { dir: '>', c: 0 },
  'x < 1': { dir: '<', c: 1 },
  'x > -1': { dir: '>', c: -1 },
  'x < 2': { dir: '<', c: 2 },
  'x > 1/2': { dir: '>', c: 0.5 },
};

/**
 * A sign pattern is a type only if it is consistent with the order on the
 * parameters: e.g. \u00ac(x > 0) \u2227 \u00ac(x < 1) forces x \u2264 0 and x \u2265 1 at once,
 * which is unsatisfiable, so its clopen set in S\u2081 is empty.
 */
function isConsistent(assignment: Record<string, boolean>): boolean {
  let lower = -Infinity;
  let lowerStrict = false;
  let upper = Infinity;
  let upperStrict = false;
  for (const [symbol, positive] of Object.entries(assignment)) {
    const { dir, c } = FORMULA_CONSTRAINTS[symbol];
    const isLower = (dir === '>') === positive;
    const strict = positive; // negations of strict inequalities are non-strict
    if (isLower) {
      if (c > lower || (c === lower && strict)) { lower = c; lowerStrict = strict; }
    } else {
      if (c < upper || (c === upper && strict)) { upper = c; upperStrict = strict; }
    }
  }
  if (lower < upper) return true;
  return lower === upper && !lowerStrict && !upperStrict;
}

function getRegions(activeFormulas: Formula[]): Region[] {
  if (activeFormulas.length === 0) {
    return [{ formulas: {}, label: 'S\u2081(DLO)' }];
  }

  const n = activeFormulas.length;
  const regions: Region[] = [];

  for (let mask = 0; mask < (1 << n); mask++) {
    const assignment: Record<string, boolean> = {};
    const parts: string[] = [];
    for (let i = 0; i < n; i++) {
      const positive = (mask & (1 << i)) !== 0;
      assignment[activeFormulas[i].symbol] = positive;
      parts.push(positive ? activeFormulas[i].symbol : `\u00ac(${activeFormulas[i].symbol})`);
    }
    if (!isConsistent(assignment)) continue;
    regions.push({ formulas: assignment, label: parts.join(' \u2227 ') });
  }

  return regions;
}

export function StoneSpaceVisualizer() {
  const [activeFormulas, setActiveFormulas] = useState<Formula[]>([]);

  const toggleFormula = (f: Formula) => {
    setActiveFormulas((prev) => {
      const exists = prev.some((p) => p.symbol === f.symbol);
      if (exists) return prev.filter((p) => p.symbol !== f.symbol);
      return [...prev, f];
    });
  };

  const handleReset = () => {
    setActiveFormulas([]);
  };

  const regions = getRegions(activeFormulas);

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">Stone Space Visualizer</h3>
        <ActionButton onClick={handleReset} size="default" className="gap-1">
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </ActionButton>
      </div>

      <p className="text-sm text-muted-foreground mb-4">
        Theory: <strong>DLO</strong> (dense linear orders without endpoints). Click formulas to partition the Stone space S<sub>1</sub>(DLO).
      </p>

      {/* Formula buttons */}
      <div className="flex flex-wrap gap-2 mb-5">
        {AVAILABLE_FORMULAS.map((f) => {
          const isActive = activeFormulas.some((a) => a.symbol === f.symbol);
          return (
            <ToggleButton
              pressed={isActive}
              onPressedChange={() => toggleFormula(f)}
              size="default"
              key={f.symbol}
              className="font-mono"
            >
              {f.label}
            </ToggleButton>
          );
        })}
      </div>

      {/* Stone space visualization */}
      <div className="border-2 border-primary/30 rounded-lg overflow-hidden mb-4">
        <div className="flex flex-wrap">
          {regions.map((region, i) => (
            <div key={i} className={`${REGION_COLORS[i % REGION_COLORS.length]} p-3 border border-white/50 dark:border-gray-600/50 flex-1 min-w-[120px]`} style={{ flexBasis: `${100 / Math.min(regions.length, 4)}%` }}>
              <p className="text-xs font-mono text-foreground break-words leading-relaxed">
                {region.label}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Info panel */}
      <div className="bg-muted/50 rounded-lg p-4 border border-border">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-muted-foreground">Formulas added:</span>
            <span className="ml-2 font-semibold text-module">{activeFormulas.length}</span>
          </div>
          <div>
            <span className="text-muted-foreground">Regions (types):</span>
            <span className="ml-2 font-semibold text-module">{regions.length}</span>
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          Each formula &phi; splits the space into [&phi;] and [&not;&phi;]. With n formulas, there
          are up to 2<sup>n</sup> regions; combinations that contradict the order on the
          parameters are empty and not shown. The space is compact and totally disconnected.
        </p>
      </div>
    </div>
  );
}
