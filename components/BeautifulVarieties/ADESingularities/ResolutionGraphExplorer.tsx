'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  ADE_GALLERY,
  getADEEntry,
  aTypeBlowupSteps,
  cartanMatrix,
  intersectionMatrix,
} from '@/lib/beautiful-varieties/ade';
import { DynkinDiagramSVG } from './DynkinDiagram';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

/**
 * The resolution of a du Val singularity, one blow-up at a time.
 *
 * Every node drawn is an exceptional curve — a P¹, i.e. a sphere — of
 * self-intersection −2, and every edge is a point where two of those spheres
 * meet. The resulting graph is the Dynkin diagram, and its intersection
 * matrix is exactly the negative of the Cartan matrix.
 */
export function ResolutionGraphExplorer({ className = '' }: { className?: string }) {
  const [selectedId, setSelectedId] = useState<string>('A4');
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const [matrixMode, setMatrixMode] = useState<'intersection' | 'cartan'>('intersection');

  const entry = getADEEntry(selectedId);
  const isAType = entry.family === 'A';

  // For A_n we can tell the honest blow-up story step by step; for D/E the
  // resolution is shown complete (its blow-up sequence is not a simple chain).
  const steps = useMemo(
    () => (isAType ? aTypeBlowupSteps(entry.rank) : [entry.dynkin.nodes.map((_, i) => i)]),
    [isAType, entry]
  );
  const maxStep = steps.length;

  // Nodes revealed after `step` blow-ups
  const visibleNodes = useMemo(() => {
    const revealed: number[] = [];
    for (let s = 0; s < step; s++) revealed.push(...steps[s]);
    return revealed.sort((a, b) => a - b);
  }, [step, steps]);

  // Reset when the singularity changes
  useEffect(() => {
    setStep(0);
    setPlaying(false);
    setHovered(null);
  }, [selectedId]);

  // Autoplay the blow-up sequence
  useEffect(() => {
    if (!playing) return;
    if (step >= maxStep) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setStep((s) => Math.min(s + 1, maxStep)), 900);
    return () => clearTimeout(timer);
  }, [playing, step, maxStep]);

  const matrix = useMemo(
    () =>
      matrixMode === 'intersection'
        ? intersectionMatrix(entry.dynkin)
        : cartanMatrix(entry.dynkin),
    [entry, matrixMode]
  );

  const allRevealed = step >= maxStep;

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {ADE_GALLERY.map((e) => (
          <ToggleButton
            pressed={selectedId === e.id}
            onPressedChange={() => setSelectedId(e.id)}
            size="default"
            key={e.id}
          >
            {e.displayName}
          </ToggleButton>
        ))}
      </div>

      {/* The resolution graph */}
      <div className="rounded-lg border border-border bg-gray-950 p-6 flex flex-col items-center justify-center min-h-[220px]">
        {step === 0 ? (
          <div className="text-center">
            <div className="w-5 h-5 rounded-full bg-fuchsia-500 mx-auto mb-3 animate-pulse" />
            <p className="text-sm text-gray-300 font-mono">{entry.complexEquation}</p>
            <p className="text-xs text-gray-500 mt-2">
              One singular point. Nothing resolved yet — press a blow-up.
            </p>
          </div>
        ) : (
          <>
            <DynkinDiagramSVG
              diagram={entry.dynkin}
              spacing={52}
              nodeRadius={13}
              visibleNodes={visibleNodes}
              highlightedNode={hovered}
              showLabels
              onNodeHover={setHovered}
            />
            <p className="text-xs text-gray-400 mt-3">
              {visibleNodes.length} exceptional curve{visibleNodes.length === 1 ? '' : 's'}
              {allRevealed && (
                <span className="text-fuchsia-400">
                  {' '}
                  — fully resolved, and the graph is {entry.displayName}
                </span>
              )}
            </p>
          </>
        )}
      </div>

      {/* Blow-up controls */}
      <div className="flex flex-wrap items-center gap-3">
        <ActionButton
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          size="default"
          disabled={step === 0}
        >
          Undo blow-up
        </ActionButton>
        <ActionButton
          primary
          size="default"
          onClick={() => setStep((s) => Math.min(maxStep, s + 1))}
          disabled={allRevealed}
        >
          Blow up
        </ActionButton>
        <ActionButton
          onClick={() => {
            if (allRevealed) setStep(0);
            setPlaying((p) => !p);
          }}
          size="default"
        >
          {playing ? 'Pause' : allRevealed ? 'Replay' : 'Play'}
        </ActionButton>
        <span className="text-sm text-muted-foreground">
          Step {step} / {maxStep}
        </span>
      </div>

      {!isAType && (
        <p className="text-xs text-muted-foreground">
          For D and E types the blow-up sequence is not a simple chain, so the resolution is
          shown complete rather than step by step — the {entry.displayName} graph appears all at
          once.
        </p>
      )}

      {/* The matrix */}
      <div className="bg-muted/50 rounded-md p-4">
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <span className="text-sm font-semibold text-module">
            {matrixMode === 'intersection' ? 'Intersection matrix (Eᵢ · Eⱼ)' : 'Cartan matrix'}
          </span>
          <ActionButton
            onClick={() =>
              setMatrixMode((m) => (m === 'intersection' ? 'cartan' : 'intersection'))
            }
          >
            Show {matrixMode === 'intersection' ? 'Cartan matrix' : 'intersection matrix'}
          </ActionButton>
        </div>

        <div className="overflow-x-auto">
          <table className="font-mono text-xs border-collapse">
            <tbody>
              {matrix.map((row, i) => (
                <tr key={i}>
                  {row.map((v, j) => (
                    <td
                      key={j}
                      onMouseEnter={() => setHovered(i)}
                      onMouseLeave={() => setHovered(null)}
                      className={`w-9 h-9 text-center border border-border transition-colors ${
                        hovered === i || hovered === j
                          ? 'bg-primary/10'
                          : ''
                      } ${
                        v === 0
                          ? 'text-gray-300 dark:text-gray-600'
                          : 'text-foreground font-semibold'
                      }`}
                    >
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-xs text-muted-foreground mt-3">
          Every diagonal entry is {matrixMode === 'intersection' ? '−2' : '2'}: each exceptional
          curve is a sphere of self-intersection −2. Every off-diagonal{' '}
          {matrixMode === 'intersection' ? '1' : '−1'} marks a point where two spheres cross.
          The two matrices are negatives of each other — the geometry of the resolution and the
          algebra of the Lie group {entry.displayName} are literally the same table of numbers.
        </p>
      </div>
    </div>
  );
}
