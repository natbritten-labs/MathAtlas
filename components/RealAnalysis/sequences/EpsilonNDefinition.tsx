'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Search } from 'lucide-react';
import {
  SequenceDefinition,
  CONVERGENT_SEQUENCES,
  generateTerms,
  findN,
  drawAxes,
  drawEpsilonBand,
  drawNMarker,
  drawSequencePoints,
  clearCanvas,
  getColorScheme,
  PlotBounds,
} from '@/lib/real-analysis';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Interactive visualization of the epsilon-N definition of a limit
 * "For every ε > 0, there exists N such that n > N implies |aₙ - L| < ε"
 */
export function EpsilonNDefinition() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedSequence, setSelectedSequence] = useState<SequenceDefinition>(
    CONVERGENT_SEQUENCES[0]
  );
  const [epsilon, setEpsilon] = useState(0.3);
  const [maxTerms] = useState(50);
  const [computedN, setComputedN] = useState<number | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [showAnnotations, setShowAnnotations] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Detect dark mode
  useEffect(() => {
    const checkDarkMode = () => {
      setIsDarkMode(document.documentElement.classList.contains('dark'));
    };
    checkDarkMode();

    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => observer.disconnect();
  }, []);

  // Generate sequence terms
  const terms = generateTerms(selectedSequence, 1, maxTerms);

  // Calculate bounds for the plot
  const getBounds = useCallback((): PlotBounds => {
    const values = terms.map((t) => t.value).filter((v) => isFinite(v));
    const minVal = Math.min(...values, selectedSequence.limit ?? 0);
    const maxVal = Math.max(...values, selectedSequence.limit ?? 0);
    const yPadding = Math.max((maxVal - minVal) * 0.2, epsilon * 2, 0.5);

    return {
      xMin: 0,
      xMax: maxTerms + 2,
      yMin: minVal - yPadding,
      yMax: maxVal + yPadding,
    };
  }, [terms, selectedSequence.limit, maxTerms, epsilon]);

  // Find N when epsilon changes
  useEffect(() => {
    if (selectedSequence.isConvergent && selectedSequence.limit !== null) {
      const N = findN(selectedSequence, epsilon);
      setComputedN(N);
    } else {
      setComputedN(null);
    }
  }, [selectedSequence, epsilon]);

  // Animated N search
  const animateFindN = useCallback(() => {
    if (!selectedSequence.isConvergent || selectedSequence.limit === null) return;

    setIsSearching(true);
    let currentN = 1;
    const targetN = findN(selectedSequence, epsilon) ?? 1;

    const animate = () => {
      if (currentN < targetN) {
        currentN = Math.min(currentN + Math.max(1, Math.floor((targetN - currentN) / 10)), targetN);
        setComputedN(currentN);
        requestAnimationFrame(animate);
      } else {
        setComputedN(targetN);
        setIsSearching(false);
      }
    };

    requestAnimationFrame(animate);
  }, [selectedSequence, epsilon]);

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = getColorScheme(isDarkMode);
    const bounds = getBounds();
    const canvasDims = { width: canvas.width, height: canvas.height };

    // Clear canvas
    clearCanvas(ctx, canvasDims, colors.background);

    // Draw axes
    drawAxes(ctx, bounds, canvasDims, { showGrid: true }, colors);

    // Draw epsilon band if limit exists
    if (selectedSequence.limit !== null && selectedSequence.limit !== undefined) {
      drawEpsilonBand(ctx, epsilon, selectedSequence.limit, bounds, canvasDims, colors);
    }

    // Draw N marker if computed
    if (computedN !== null && computedN > 0) {
      drawNMarker(ctx, computedN, bounds, canvasDims, colors);
    }

    // Draw sequence points
    drawSequencePoints(
      ctx,
      terms,
      bounds,
      canvasDims,
      {
        limit: selectedSequence.limit ?? undefined,
        epsilon,
        N: computedN ?? undefined,
        pointRadius: 5,
      },
      colors
    );

    // Draw annotations
    if (showAnnotations && selectedSequence.limit !== null && selectedSequence.limit !== undefined) {
      const padding = { left: 50, right: 20, top: 20, bottom: 40 };
      const limit = selectedSequence.limit;

      ctx.fillStyle = colors.text;
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'left';

      // Limit label
      fillMathText(ctx, `L = ${limit.toFixed(4)}`, padding.left + 10, padding.top + 20);

      // Epsilon label
      fillMathText(ctx, `ε = ${epsilon.toFixed(3)}`, padding.left + 10, padding.top + 40);

      // N label
      if (computedN !== null) {
        ctx.fillStyle = colors.nMarker;
        fillMathText(ctx, `N = ${computedN}`, padding.left + 10, padding.top + 60);
      }
    }
  }, [selectedSequence, epsilon, maxTerms, computedN, showAnnotations, isDarkMode, terms, getBounds]);

  return (
    <div className="space-y-6">
      {/* Canvas */}
      <div className="bg-card rounded-lg p-4 border border-border">
        <canvas
          ref={canvasRef}
          width={600}
          height={400}
          className="w-full max-w-full border border-border rounded"
        />
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left column: Sequence selector */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Select Sequence:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {CONVERGENT_SEQUENCES.slice(0, 6).map((seq) => (
                <ToggleButton
                  pressed={selectedSequence.id === seq.id}
                  onPressedChange={() => setSelectedSequence(seq)}
                  size="default"
                  key={seq.id}
                >
                  <MathText>{seq.name}</MathText>
                </ToggleButton>
              ))}
            </div>
          </div>

          {/* Annotations toggle */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showAnnotations}
              onChange={(e) => setShowAnnotations(e.target.checked)}
              className="rounded text-emerald-500 focus:ring-emerald-500"
            />
            <span className="text-sm text-foreground/80">Show annotations</span>
          </label>
        </div>

        {/* Right column: Epsilon control */}
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-foreground/80">
                Epsilon (ε): <MathText>{epsilon.toFixed(3)}</MathText>
              </label>
              <ActionButton
                primary
                size="default"
                onClick={animateFindN}
                disabled={isSearching || !selectedSequence.isConvergent}
                className="gap-1"
              >
                <Search className="w-3 h-3" />
                Find N
              </ActionButton>
            </div>
            <RangeInput
              min={0.01}
              max={2}
              step={0.01}
              value={epsilon}
              onChange={(e) => setEpsilon(parseFloat(e.target.value))}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-muted-foreground mt-1">
              <span>0.01 (tight)</span>
              <span>2.0 (loose)</span>
            </div>
          </div>

          {/* Info box */}
          <div className="bg-primary/10 rounded-lg p-4 border border-primary/30">
            <p className="text-sm text-emerald-900 dark:text-emerald-100">
              <strong>Current sequence:</strong> aₙ = <MathText>{selectedSequence.name}</MathText>
            </p>
            {selectedSequence.limit != null && (
              <p className="text-sm text-emerald-800 dark:text-emerald-200 mt-1">
                <strong>Limit:</strong> L = <MathText>{selectedSequence.limit.toFixed(4)}</MathText>
              </p>
            )}
            {computedN !== null && (
              <p className="text-sm text-emerald-800 dark:text-emerald-200 mt-1">
                <strong>For ε = <MathText>{epsilon.toFixed(3)}</MathText>:</strong> N = {computedN}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-green-500"></div>
          <span className="text-foreground/80">Within ε of limit</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-orange-500"></div>
          <span className="text-foreground/80">Outside ε band</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-1 bg-red-600"></div>
          <span className="text-foreground/80">N marker</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-emerald-200 dark:bg-emerald-800 border border-emerald-400 dark:border-emerald-600"></div>
          <span className="text-foreground/80">ε-neighborhood</span>
        </div>
      </div>

      {/* Educational explanation */}
      <div className="bg-muted/50 rounded-lg p-4 border border-border">
        <h4 className="font-semibold text-foreground mb-2">Understanding the ε-N Definition</h4>
        <ul className="text-sm text-foreground/80 space-y-1 list-disc list-inside">
          <li>The <strong className="text-module">green band</strong> shows all values within ε of the limit L</li>
          <li>The <strong className="text-red-600 dark:text-red-400">red dashed line</strong> marks N: all terms after this point must stay in the band</li>
          <li>Try decreasing ε and watch how N must increase to compensate</li>
          <li>A smaller ε means a stricter requirement, so we need to go further into the sequence</li>
        </ul>
      </div>
    </div>
  );
}
