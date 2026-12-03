'use client';

import React, { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const MAX_AXIOMS = 8;

export function NonStandardModels() {
  const [axiomCount, setAxiomCount] = useState(0);
  const [zoom, setZoom] = useState(50);

  const handleAdd = () => {
    if (axiomCount < MAX_AXIOMS) {
      setAxiomCount((c) => c + 1);
    }
  };

  const handleReset = () => {
    setAxiomCount(0);
    setZoom(50);
  };

  const showNonStandard = axiomCount === MAX_AXIOMS;

  // Standard elements to display
  const standardElements = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

  // Compute the visible window based on zoom
  const zoomFraction = zoom / 100;

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border border-border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Non-Standard Models of Arithmetic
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
        Start with the standard model N = {'{'} 0, 1, 2, 3, ... {'}'} and add a new constant c
        that must be greater than every standard number. Every finite subset of these axioms has
        a model -- by compactness, so does the whole theory.
      </p>

      {/* Add axiom button */}
      <div className="flex items-center gap-3 mb-6">
        <ActionButton primary size="default" onClick={handleAdd} disabled={showNonStandard}>
          {showNonStandard ? 'All axioms added' : `Add axiom: c > ${axiomCount}`}
        </ActionButton>
        <span className="text-sm text-muted-foreground">
          {axiomCount} axiom{axiomCount !== 1 ? 's' : ''} added
        </span>
      </div>

      {/* Axioms list */}
      <div className="flex flex-wrap gap-2 mb-6">
        {Array.from({ length: MAX_AXIOMS }, (_, i) => (
          <div
            key={i}
            className={`px-3 py-1.5 rounded-lg text-sm font-mono transition-all ${
              i < axiomCount
                ? 'bg-primary/10 text-module border border-emerald-300 dark:border-emerald-600'
                : 'bg-secondary text-muted-foreground border border-border'
            }`}
          >
            c &gt; {i}
            {i < axiomCount && <span className="ml-2 text-emerald-500">{'\u2713'}</span>}
          </div>
        ))}
        <div className="px-3 py-1.5 rounded-lg text-sm font-mono text-muted-foreground border border-dashed border-border">
          c &gt; n, ...
        </div>
      </div>

      {/* Finite model witness */}
      {axiomCount > 0 && !showNonStandard && (
        <div className="bg-primary/10 rounded-lg p-4 mb-6">
          <p className="text-sm text-foreground/80">
            <strong>Finite subset model:</strong> interpret c = {axiomCount + 5} in the standard
            naturals. Then c &gt; 0, c &gt; 1, ..., c &gt; {axiomCount - 1} are all satisfied.
            Every finite subset of axioms is consistent!
          </p>
        </div>
      )}

      {/* Number line visualization */}
      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
        <p className="text-xs font-medium text-muted-foreground mb-3">
          {showNonStandard ? 'Non-standard model N*' : 'Standard model N'}
        </p>

        {/* Standard part */}
        <div className="relative">
          <div className="flex items-center gap-1 mb-2">
            {standardElements.map((n) => (
              <div
                key={n}
                className="w-9 h-9 rounded-lg bg-primary/10 border border-emerald-300 dark:border-emerald-600 flex items-center justify-center text-sm font-mono font-semibold text-module"
              >
                {n}
              </div>
            ))}
            <span className="text-muted-foreground text-lg">...</span>

            {showNonStandard && (
              <>
                <div className="flex items-center mx-2">
                  <div className="w-8 border-t-2 border-dashed border-gray-400 dark:border-gray-500" />
                  <span className="text-xs text-muted-foreground mx-1">gap</span>
                  <div className="w-8 border-t-2 border-dashed border-gray-400 dark:border-gray-500" />
                </div>

                {/* Non-standard block: a copy of Z */}
                {[-2, -1, 0, 1, 2].map((offset) => (
                  <div
                    key={offset}
                    className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-900/30 border border-amber-400 dark:border-amber-600 flex items-center justify-center text-xs font-mono font-semibold text-amber-700 dark:text-amber-300"
                  >
                    c{offset >= 0 ? '+' : ''}{offset === 0 ? '' : offset}
                  </div>
                ))}
                <span className="text-muted-foreground text-lg">...</span>
              </>
            )}
          </div>

          {showNonStandard && (
            <div className="flex items-center gap-4 mt-2 text-xs">
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-primary/10 border border-emerald-300" />
                Standard part (copy of N)
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-amber-100 dark:bg-amber-900/30 border border-amber-400" />
                Non-standard part (copies of Z)
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Zoom slider for non-standard model */}
      {showNonStandard && (
        <div className="mt-4">
          <label className="block text-xs font-medium text-muted-foreground mb-1">
            Zoom: {zoomFraction < 0.5 ? 'Standard part' : zoomFraction > 0.7 ? 'Non-standard part' : 'The gap between'}
          </label>
          <RangeInput
            min={0}
            max={100}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-xs text-muted-foreground mt-1">
            <span>0, 1, 2, ...</span>
            <span>... infinite gap ...</span>
            <span>..., c-1, c, c+1, ...</span>
          </div>

          <div className="mt-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
            <p className="text-sm text-foreground/80">
              {zoomFraction < 0.35 && (
                <>The standard part looks just like N. Every standard natural number lives here, and from this vantage point, c is infinitely far away.</>
              )}
              {zoomFraction >= 0.35 && zoomFraction <= 0.65 && (
                <>Between the standard part and c lies an uncrossable gap. No finite number of successor steps reaches c from any standard number. This gap is what makes the model non-standard.</>
              )}
              {zoomFraction > 0.65 && (
                <>Around c, the model looks like a copy of the integers Z: ..., c-2, c-1, c, c+1, c+2, .... There are infinitely many such copies, forming a rich non-standard landscape.</>
              )}
            </p>
          </div>
        </div>
      )}

      {/* Compactness argument */}
      {showNonStandard && (
        <div className="mt-4 bg-primary/10 rounded-lg p-4 border border-primary/30">
          <p className="text-sm text-emerald-800 dark:text-emerald-200 font-medium mb-1">
            Compactness at work
          </p>
          <p className="text-sm text-foreground/80">
            Each finite subset {'{'} c &gt; 0, c &gt; 1, ..., c &gt; n {'}'} has a model: just
            set c = n + 1 in the standard naturals. By compactness, the full theory (with
            infinitely many such axioms) has a model too -- but in that model, c must be larger
            than every standard natural. This is a non-standard element.
          </p>
        </div>
      )}
    </div>
  );
}
