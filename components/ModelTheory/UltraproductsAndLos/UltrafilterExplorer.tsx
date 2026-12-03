'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

function allSubsets(n: number): number[][] {
  const r: number[][] = [];
  for (let m = 0; m < (1 << n); m++) {
    const s: number[] = [];
    for (let i = 0; i < n; i++) if (m & (1 << i)) s.push(i + 1);
    r.push(s);
  }
  return r;
}

const subsetKey = (s: number[]) => s.join(',');
const isSuperset = (a: number[], b: number[]) => { const sa = new Set(a); return b.every((x) => sa.has(x)); };
const intersection = (a: number[], b: number[]) => { const sb = new Set(b); return a.filter((x) => sb.has(x)); };
const complement = (a: number[], u: number[]) => { const sa = new Set(a); return u.filter((x) => !sa.has(x)); };
const formatSet = (s: number[]) => s.length === 0 ? '\u2205' : '{' + s.join(', ') + '}';

const UNIVERSE = [1, 2, 3, 4, 5];

export function UltrafilterExplorer() {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const subsets = allSubsets(UNIVERSE.length);

  const handleReset = () => {
    setSelected(new Set());
  };

  const toggleSubset = (s: number[]) => {
    const key = subsetKey(s);
    const next = new Set(selected);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    setSelected(next);
  };

  const selectedSubsets = subsets.filter((s) => selected.has(subsetKey(s)));

  // Check axioms
  const containsI = selected.has(subsetKey(UNIVERSE));
  const notContainsEmpty = !selected.has(subsetKey([]));

  // Closed under supersets
  let closedSupersets = true;
  for (const s of selectedSubsets) {
    for (const t of subsets) {
      if (isSuperset(t, s) && !selected.has(subsetKey(t))) {
        closedSupersets = false;
        break;
      }
    }
    if (!closedSupersets) break;
  }

  // Closed under intersection
  let closedIntersection = true;
  for (let i = 0; i < selectedSubsets.length && closedIntersection; i++) {
    for (let j = i + 1; j < selectedSubsets.length && closedIntersection; j++) {
      const inter = intersection(selectedSubsets[i], selectedSubsets[j]);
      if (!selected.has(subsetKey(inter))) {
        closedIntersection = false;
      }
    }
  }

  // Ultra property
  let ultraProperty = true;
  for (const s of subsets) {
    const comp = complement(s, UNIVERSE);
    const hasS = selected.has(subsetKey(s));
    const hasComp = selected.has(subsetKey(comp));
    if (!hasS && !hasComp) {
      ultraProperty = false;
      break;
    }
  }

  const isFilter = containsI && notContainsEmpty && closedSupersets && closedIntersection;
  const isUltrafilter = isFilter && ultraProperty;

  // Detect principal generator
  let principalElement: number | null = null;
  if (isUltrafilter) {
    for (const e of UNIVERSE) {
      if (selected.has(subsetKey([e]))) {
        principalElement = e;
        break;
      }
    }
  }

  // Quick-fill: principal ultrafilter at element k
  const fillPrincipal = (k: number) => {
    const next = new Set<string>();
    for (const s of subsets) {
      if (s.includes(k)) {
        next.add(subsetKey(s));
      }
    }
    setSelected(next);
  };

  // Group subsets by size for display
  const bySize: number[][][] = [];
  for (let sz = 0; sz <= UNIVERSE.length; sz++) {
    bySize.push(subsets.filter((s) => s.length === sz));
  }

  const axiomColor = (ok: boolean) =>
    ok
      ? 'text-module'
      : 'text-red-500 dark:text-red-400';

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Ultrafilter Explorer
        </h3>
        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>

      <p className="text-sm text-foreground/80 mb-4">
        Build an ultrafilter on I = {'{'}1, 2, 3, 4, 5{'}'} by clicking subsets to mark
        them as &quot;large.&quot; Or quick-fill a principal ultrafilter:
      </p>

      {/* Quick-fill buttons */}
      <div className="flex flex-wrap gap-2 mb-4">
        {UNIVERSE.map((k) => (
          <ActionButton onClick={() => fillPrincipal(k)} key={k}>
            Principal at {k}
          </ActionButton>
        ))}
      </div>

      {/* Subset grid grouped by size */}
      <div className="space-y-2 mb-4 max-h-64 overflow-y-auto">
        {bySize.map((group, sz) => (
          <div key={sz}>
            <div className="text-xs font-medium text-muted-foreground mb-1">
              Size {sz}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {group.map((s) => {
                const key = subsetKey(s);
                const isIn = selected.has(key);
                return (
                  <ToggleButton
                    pressed={isIn}
                    onPressedChange={() => toggleSubset(s)}
                    key={key}
                    className="font-mono"
                  >
                    {formatSet(s)}
                  </ToggleButton>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Axiom checks */}
      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 space-y-1.5">
        <div className="text-xs font-medium text-muted-foreground mb-2">
          Filter Axioms
        </div>
        <div className={`text-sm font-medium ${axiomColor(containsI)}`}>
          {containsI ? '\u2713' : '\u2717'} Contains I
        </div>
        <div className={`text-sm font-medium ${axiomColor(notContainsEmpty)}`}>
          {notContainsEmpty ? '\u2713' : '\u2717'} Does not contain the empty set
        </div>
        <div className={`text-sm font-medium ${axiomColor(closedSupersets)}`}>
          {closedSupersets ? '\u2713' : '\u2717'} Closed under supersets
        </div>
        <div className={`text-sm font-medium ${axiomColor(closedIntersection)}`}>
          {closedIntersection ? '\u2713' : '\u2717'} Closed under finite intersections
        </div>
        <div className="border-t border-border pt-1.5 mt-1.5">
          <div className={`text-sm font-medium ${axiomColor(ultraProperty)}`}>
            {ultraProperty ? '\u2713' : '\u2717'} Ultra property: for every A, A or I\A
            is in the filter
          </div>
        </div>
        <div className="border-t border-border pt-1.5 mt-1.5">
          {isUltrafilter ? (
            <div className="text-sm font-semibold text-module">
              This is an ultrafilter!
              {principalElement !== null && (
                <span className="font-normal">
                  {' '}(Principal, generated by {principalElement})
                </span>
              )}
            </div>
          ) : isFilter ? (
            <div className="text-sm font-semibold text-amber-600 dark:text-amber-400">
              This is a filter, but not an ultrafilter (the ultra property fails).
            </div>
          ) : (
            <div className="text-sm text-muted-foreground">
              Not yet a filter -- fix the axioms above.
            </div>
          )}
        </div>
      </div>

      {/* Count */}
      <div className="mt-3 text-xs text-muted-foreground text-center">
        {selected.size} of {subsets.length} subsets selected
      </div>
    </div>
  );
}
