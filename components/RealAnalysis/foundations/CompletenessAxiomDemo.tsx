'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { ArrowUp, ArrowDown, Target } from 'lucide-react';
import {
  BOUNDED_SET_EXAMPLES,
  BoundedSet,
  clearCanvas,
  getColorScheme,
} from '@/lib/real-analysis';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Demo visualizing the Completeness Axiom (Least Upper Bound property)
 */
export function CompletenessAxiomDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [selectedSet, setSelectedSet] = useState<BoundedSet>(BOUNDED_SET_EXAMPLES[0]);
  const [numTerms, setNumTerms] = useState(20);
  const [showUpperBounds, setShowUpperBounds] = useState(true);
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

  // Generate set elements
  const elements = useMemo(() => {
    return selectedSet.generate(numTerms);
  }, [selectedSet, numTerms]);

  // Calculate bounds
  const { plotMin, plotMax } = useMemo(() => {
    const finiteElements = elements.filter((e) => isFinite(e));
    const min = Math.min(...finiteElements);
    const max = Math.max(...finiteElements);
    const range = max - min || 1;

    return {
      plotMin: min - range * 0.3,
      plotMax: max + range * 0.3,
    };
  }, [elements]);

  // Coordinate transform
  const valueToPixel = useCallback(
    (value: number, height: number, padding: number) => {
      const plotHeight = height - 2 * padding;
      // Invert Y axis
      return padding + ((plotMax - value) / (plotMax - plotMin)) * plotHeight;
    },
    [plotMin, plotMax]
  );

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = getColorScheme(isDarkMode);
    const { width, height } = canvas;
    const padding = { left: 80, right: 40, top: 40, bottom: 40 };

    // Clear
    clearCanvas(ctx, { width, height }, colors.background);

    const plotWidth = width - padding.left - padding.right;

    // Draw vertical axis
    ctx.strokeStyle = colors.axis;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding.left, padding.top);
    ctx.lineTo(padding.left, height - padding.bottom);
    ctx.stroke();

    // Draw supremum line
    if (isFinite(selectedSet.supremum)) {
      const supY = valueToPixel(selectedSet.supremum, height, padding.top);

      // Supremum region (above)
      ctx.fillStyle = isDarkMode ? 'rgba(239, 68, 68, 0.15)' : 'rgba(239, 68, 68, 0.1)';
      ctx.fillRect(padding.left, padding.top, plotWidth, supY - padding.top);

      // Supremum line
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 4]);
      ctx.beginPath();
      ctx.moveTo(padding.left - 10, supY);
      ctx.lineTo(width - padding.right, supY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Label
      ctx.fillStyle = '#dc2626';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'right';
      fillMathText(ctx, `sup = ${selectedSet.supremum.toFixed(4)}`, padding.left - 15, supY + 4);

      // Indicator if attained
      if (selectedSet.supremumAttained) {
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(padding.left + 20, supY, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(padding.left + 20, supY, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Draw infimum line
    if (isFinite(selectedSet.infimum)) {
      const infY = valueToPixel(selectedSet.infimum, height, padding.top);

      // Infimum region (below)
      ctx.fillStyle = isDarkMode ? 'rgba(59, 130, 246, 0.15)' : 'rgba(59, 130, 246, 0.1)';
      ctx.fillRect(padding.left, infY, plotWidth, height - padding.bottom - infY);

      // Infimum line
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 4]);
      ctx.beginPath();
      ctx.moveTo(padding.left - 10, infY);
      ctx.lineTo(width - padding.right, infY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Label
      ctx.fillStyle = '#3b82f6';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'right';
      fillMathText(ctx, `inf = ${selectedSet.infimum.toFixed(4)}`, padding.left - 15, infY + 4);

      // Indicator if attained
      if (selectedSet.infimumAttained) {
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.arc(padding.left + 20, infY, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(padding.left + 20, infY, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Draw upper bounds if enabled
    if (showUpperBounds && isFinite(selectedSet.supremum)) {
      const bounds = [
        selectedSet.supremum + 0.3,
        selectedSet.supremum + 0.15,
        selectedSet.supremum + 0.05,
      ];

      ctx.strokeStyle = '#9ca3af';
      ctx.lineWidth = 1;

      for (const b of bounds) {
        if (b <= plotMax) {
          const y = valueToPixel(b, height, padding.top);
          ctx.beginPath();
          ctx.moveTo(padding.left + 40, y);
          ctx.lineTo(width - padding.right, y);
          ctx.stroke();

          ctx.fillStyle = '#9ca3af';
          ctx.font = '10px sans-serif';
          ctx.textAlign = 'left';
          fillMathText(ctx, `upper bound: ${b.toFixed(2)}`, width - padding.right - 100, y - 3);
        }
      }
    }

    // Draw set elements
    ctx.fillStyle = '#f59e0b';
    const xSpacing = plotWidth / (elements.length + 1);

    for (let i = 0; i < elements.length; i++) {
      const x = padding.left + (i + 1) * xSpacing;
      const y = valueToPixel(elements[i], height, padding.top);

      if (y >= padding.top && y <= height - padding.bottom) {
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Legend
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'left';

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(width - padding.right - 120, padding.top + 15, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors.text;
    ctx.fillText('Set elements', width - padding.right - 110, padding.top + 18);

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(width - padding.right - 120, padding.top + 35, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colors.text;
    ctx.fillText('Bound attained', width - padding.right - 110, padding.top + 38);

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(width - padding.right - 120, padding.top + 55, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = colors.text;
    ctx.fillText('Bound not attained', width - padding.right - 110, padding.top + 58);
  }, [selectedSet, numTerms, elements, showUpperBounds, isDarkMode, valueToPixel, plotMax]);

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
        {/* Set selector */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Select a Bounded Set:
            </label>
            <div className="space-y-2">
              {BOUNDED_SET_EXAMPLES.map((set) => (
                <button
                  key={set.id}
                  onClick={() => setSelectedSet(set)}
                  className={`w-full px-3 py-2 text-sm rounded-lg border-2 transition-all text-left ${
                    selectedSet.id === set.id
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950 text-amber-900 dark:text-amber-100'
                      : 'border-border text-foreground/80 hover:border-amber-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Target className="w-4 h-4" />
                    <span className="font-mono"><MathText>{set.name}</MathText></span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1"><MathText>{set.description}</MathText></p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Settings and info */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Number of Elements: {numTerms}
            </label>
            <RangeInput
              min={5}
              max={50}
              step={1}
              value={numTerms}
              onChange={(e) => setNumTerms(parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="flex items-center gap-2 text-sm text-foreground/80">
              <input
                type="checkbox"
                checked={showUpperBounds}
                onChange={(e) => setShowUpperBounds(e.target.checked)}
                className="accent-amber-500"
              />
              Show other upper bounds
            </label>
          </div>

          {/* Bounds info */}
          <div className="bg-muted/50 rounded-lg p-3 space-y-2">
            <div className="flex items-center gap-2">
              <ArrowUp className="w-4 h-4 text-red-500" />
              <span className="text-sm text-foreground/80">
                <strong>Supremum:</strong> <MathText>{selectedSet.supremum.toFixed(4)}</MathText>
                {selectedSet.supremumAttained ? ' (attained)' : ' (not attained)'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <ArrowDown className="w-4 h-4 text-blue-500" />
              <span className="text-sm text-foreground/80">
                <strong>Infimum:</strong>{' '}
                <MathText>{isFinite(selectedSet.infimum) ? selectedSet.infimum.toFixed(4) : '-∞'}</MathText>
                {selectedSet.infimumAttained ? ' (attained)' : ' (not attained)'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-amber-50 dark:bg-amber-950 rounded-lg p-4 border border-amber-200 dark:border-amber-800">
        <h4 className="font-semibold text-amber-900 dark:text-amber-100 mb-2">
          The Completeness Axiom
        </h4>
        <div className="text-sm text-amber-800 dark:text-amber-200 space-y-2">
          <p>
            <strong>Least Upper Bound Property:</strong> Every non-empty subset of R that is bounded
            above has a least upper bound (supremum) in R.
          </p>
          <p>
            This property <em>fails</em> for Q! The set {'{'}q ∈ Q : q² {'<'} 2{'}'} is bounded above
            in Q but has no least upper bound in Q—the supremum would be √2, which is irrational.
          </p>
          <div className="mt-2 bg-card rounded p-2 font-mono text-xs">
            sup S = least upper bound = smallest M such that x ≤ M for all x ∈ S
          </div>
        </div>
      </div>
    </div>
  );
}
