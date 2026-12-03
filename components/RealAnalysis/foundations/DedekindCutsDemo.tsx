'use client';

import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Scissors, Info } from 'lucide-react';
import {
  DEDEKIND_CUT_EXAMPLES,
  DedekindCut,
  generateRationalsNear,
  clearCanvas,
  getColorScheme,
} from '@/lib/real-analysis';
import { RangeInput } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Demo visualizing Dedekind cuts for constructing real numbers
 */
export function DedekindCutsDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [selectedCut, setSelectedCut] = useState<DedekindCut>(DEDEKIND_CUT_EXAMPLES[0]);
  const [zoomLevel, setZoomLevel] = useState(2); // View range around cut value
  const [maxDenominator, setMaxDenominator] = useState(15);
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

  // Generate rationals near the cut value
  const rationals = useMemo(() => {
    return generateRationalsNear(selectedCut.value, zoomLevel, maxDenominator);
  }, [selectedCut, zoomLevel, maxDenominator]);

  // Classify rationals into lower (A) and upper (B) sets
  const { lowerSet, upperSet } = useMemo(() => {
    const lower = rationals.filter((r) => selectedCut.inLowerSet(r.q));
    const upper = rationals.filter((r) => !selectedCut.inLowerSet(r.q));
    return { lowerSet: lower, upperSet: upper };
  }, [rationals, selectedCut]);

  // Coordinate transform
  const valueToPixel = useCallback(
    (value: number, width: number, padding: number) => {
      const plotWidth = width - 2 * padding;
      const min = selectedCut.value - zoomLevel;
      const max = selectedCut.value + zoomLevel;
      return padding + ((value - min) / (max - min)) * plotWidth;
    },
    [selectedCut, zoomLevel]
  );

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = getColorScheme(isDarkMode);
    const { width, height } = canvas;
    const padding = 50;

    // Clear
    clearCanvas(ctx, { width, height }, colors.background);

    const min = selectedCut.value - zoomLevel;
    const max = selectedCut.value + zoomLevel;
    const cutX = valueToPixel(selectedCut.value, width, padding);

    // Draw the number line
    ctx.strokeStyle = colors.axis;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padding, height / 2);
    ctx.lineTo(width - padding, height / 2);
    ctx.stroke();

    // Draw tick marks
    ctx.textAlign = 'center';
    ctx.font = '11px sans-serif';
    ctx.fillStyle = colors.text;

    for (let v = Math.ceil(min * 2) / 2; v <= max; v += 0.5) {
      const x = valueToPixel(v, width, padding);
      ctx.beginPath();
      ctx.moveTo(x, height / 2 - 5);
      ctx.lineTo(x, height / 2 + 5);
      ctx.stroke();

      if (Math.abs(v - Math.round(v)) < 0.01) {
        ctx.fillText(v.toFixed(0), x, height / 2 + 20);
      }
    }

    // Shade the regions
    // Lower set (A) - amber/yellow
    ctx.fillStyle = isDarkMode ? 'rgba(251, 191, 36, 0.2)' : 'rgba(251, 191, 36, 0.3)';
    ctx.fillRect(padding, height / 2 - 60, cutX - padding, 50);

    // Upper set (B) - blue
    ctx.fillStyle = isDarkMode ? 'rgba(59, 130, 246, 0.2)' : 'rgba(59, 130, 246, 0.3)';
    ctx.fillRect(cutX, height / 2 - 60, width - padding - cutX, 50);

    // Draw the cut line
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(cutX, height / 2 - 80);
    ctx.lineTo(cutX, height / 2 + 80);
    ctx.stroke();
    ctx.setLineDash([]);

    // Label the cut
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    fillMathText(ctx, selectedCut.name, cutX, height / 2 - 90);
    ctx.font = '11px sans-serif';
    fillMathText(ctx, selectedCut.displayValue, cutX, height / 2 - 75);

    // Draw rationals as dots
    const lowerColor = '#f59e0b'; // amber
    const upperColor = '#3b82f6'; // blue

    // Lower set dots
    ctx.fillStyle = lowerColor;
    for (const r of lowerSet) {
      const x = valueToPixel(r.q, width, padding);
      const y = height / 2 + 40 + (r.denom % 4) * 8;

      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Upper set dots
    ctx.fillStyle = upperColor;
    for (const r of upperSet) {
      const x = valueToPixel(r.q, width, padding);
      const y = height / 2 + 40 + (r.denom % 4) * 8;

      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Labels for sets
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = lowerColor;
    ctx.fillText('Set A (lower)', padding + 5, height / 2 - 45);

    ctx.textAlign = 'right';
    ctx.fillStyle = upperColor;
    ctx.fillText('Set B (upper)', width - padding - 5, height / 2 - 45);

    // Count display
    ctx.font = '11px sans-serif';
    ctx.fillStyle = colors.text;
    ctx.textAlign = 'left';
    fillMathText(ctx, `Rationals in A: ${lowerSet.length}`, padding + 5, height - 30);
    fillMathText(ctx, `Rationals in B: ${upperSet.length}`, padding + 5, height - 15);
  }, [selectedCut, zoomLevel, rationals, lowerSet, upperSet, isDarkMode, valueToPixel]);

  return (
    <div className="space-y-6">
      {/* Canvas */}
      <div className="bg-card rounded-lg p-4 border border-border">
        <canvas
          ref={canvasRef}
          width={600}
          height={300}
          className="w-full max-w-full border border-border rounded"
        />
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Cut selector */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Select a Dedekind Cut:
            </label>
            <div className="space-y-2">
              {DEDEKIND_CUT_EXAMPLES.map((cut) => (
                <button
                  key={cut.id}
                  onClick={() => setSelectedCut(cut)}
                  className={`w-full px-3 py-2 text-sm rounded-lg border-2 transition-all text-left flex items-center gap-2 ${
                    selectedCut.id === cut.id
                      ? 'border-amber-500 bg-amber-50 dark:bg-amber-950 text-amber-900 dark:text-amber-100'
                      : 'border-border text-foreground/80 hover:border-amber-300'
                  }`}
                >
                  <Scissors className="w-4 h-4" />
                  <div>
                    <span className="font-mono font-semibold"><MathText>{cut.name}</MathText></span>
                    <span className="text-xs ml-2 text-gray-500"><MathText>{cut.description}</MathText></span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Zoom and density controls */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Zoom Level: ±{zoomLevel}
            </label>
            <RangeInput
              min={0.5}
              max={5}
              step={0.5}
              value={zoomLevel}
              onChange={(e) => setZoomLevel(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Max Denominator: {maxDenominator}
            </label>
            <RangeInput
              min={5}
              max={30}
              step={1}
              value={maxDenominator}
              onChange={(e) => setMaxDenominator(parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          <div className="bg-amber-50 dark:bg-amber-950 rounded-lg p-3 border border-amber-200 dark:border-amber-800">
            <div className="flex items-start gap-2">
              <Info className="w-5 h-5 text-amber-500 mt-0.5" />
              <div className="text-sm text-amber-800 dark:text-amber-200">
                <p className="font-medium">Key Insight</p>
                <p className="mt-1">
                  For <MathText>{selectedCut.name}</MathText>, the set A has no maximum element—rationals get arbitrarily
                  close to <MathText>{selectedCut.name}</MathText> from below but never reach it.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-amber-50 dark:bg-amber-950 rounded-lg p-4 border border-amber-200 dark:border-amber-800">
        <h4 className="font-semibold text-amber-900 dark:text-amber-100 mb-2">Dedekind Cuts</h4>
        <div className="text-sm text-amber-800 dark:text-amber-200 space-y-2">
          <p>
            A <strong>Dedekind cut</strong> partitions the rationals Q into two sets (A, B) where:
          </p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>A is non-empty and has no maximum element</li>
            <li>B is non-empty and every element of B is greater than every element of A</li>
            <li>Together A ∪ B = Q</li>
          </ul>
          <p className="mt-2">
            Each cut defines a unique real number—the &quot;gap&quot; between A and B. This construction
            proves that R is complete: every non-empty set that is bounded above has a least
            upper bound.
          </p>
        </div>
      </div>
    </div>
  );
}
