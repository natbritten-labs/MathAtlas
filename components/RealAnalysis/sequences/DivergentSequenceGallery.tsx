'use client';

import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { TrendingUp, Repeat, Waves, ArrowUpRight } from 'lucide-react';
import {
  DIVERGENT_SEQUENCES,
  DivergentSequence,
  CONVERGENT_SEQUENCES,
  generateTerms,
  drawAxes,
  clearCanvas,
  getColorScheme,
  PlotBounds,
  getSequenceBounds,
  valueToPixel,
} from '@/lib/real-analysis';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

const divergenceTypeInfo = {
  unbounded_positive: {
    icon: TrendingUp,
    label: 'Unbounded (→ +∞)',
    description: 'Terms grow without bound as n increases. No matter how large a number you pick, the sequence eventually exceeds it.',
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-50 dark:bg-red-950',
    borderColor: 'border-red-200 dark:border-red-800',
  },
  unbounded_negative: {
    icon: ArrowUpRight,
    label: 'Unbounded (→ -∞)',
    description: 'Terms decrease without bound. The sequence diverges to negative infinity.',
    color: 'text-purple-600 dark:text-purple-400',
    bgColor: 'bg-purple-50 dark:bg-purple-950',
    borderColor: 'border-purple-200 dark:border-purple-800',
  },
  oscillating: {
    icon: Repeat,
    label: 'Oscillating',
    description: 'The sequence is bounded but alternates between values without settling. There is no single limit it approaches.',
    color: 'text-amber-600 dark:text-amber-400',
    bgColor: 'bg-amber-50 dark:bg-amber-950',
    borderColor: 'border-amber-200 dark:border-amber-800',
  },
  chaotic: {
    icon: Waves,
    label: 'Chaotic Bounded',
    description: 'The sequence is bounded but has no pattern leading to convergence. Values appear unpredictable.',
    color: 'text-blue-600 dark:text-blue-400',
    bgColor: 'bg-blue-50 dark:bg-blue-950',
    borderColor: 'border-blue-200 dark:border-blue-800',
  },
};

/**
 * Visual explanation of why sequences fail to converge
 */
export function DivergentSequenceGallery() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [selectedSequence, setSelectedSequence] = useState<DivergentSequence>(
    DIVERGENT_SEQUENCES[0]
  );
  const [numTerms, setNumTerms] = useState(40);
  const [showComparison, setShowComparison] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Comparison sequence (1/n)
  const comparisonSequence = CONVERGENT_SEQUENCES[0];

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

  // Generate terms (memoized to avoid dependency warnings)
  const terms = useMemo(
    () => generateTerms(selectedSequence, 1, numTerms),
    [selectedSequence, numTerms]
  );
  const comparisonTerms = useMemo(
    () => (showComparison ? generateTerms(comparisonSequence, 1, numTerms) : []),
    [showComparison, comparisonSequence, numTerms]
  );

  // Calculate auto-scaling bounds
  const getBounds = useCallback((): PlotBounds => {
    const allTerms = showComparison ? [...terms, ...comparisonTerms] : terms;
    const { yMin, yMax } = getSequenceBounds(allTerms, 0.15);

    // For unbounded sequences, cap the display range
    const cappedYMin = Math.max(yMin, -100);
    const cappedYMax = Math.min(yMax, 100);

    return {
      xMin: 0,
      xMax: numTerms + 2,
      yMin: cappedYMin,
      yMax: cappedYMax,
    };
  }, [terms, comparisonTerms, showComparison, numTerms]);

  // Canvas rendering
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = getColorScheme(isDarkMode);
    const bounds = getBounds();
    const canvasDims = { width: canvas.width, height: canvas.height };
    const padding = { left: 50, right: 20, top: 20, bottom: 40 };

    // Clear canvas
    clearCanvas(ctx, canvasDims, colors.background);

    // Draw axes
    drawAxes(ctx, bounds, canvasDims, { showGrid: true }, colors);

    // Draw comparison sequence if enabled (in light color)
    if (showComparison && comparisonTerms.length > 0) {
      // Draw comparison connection line
      ctx.strokeStyle = `${colors.withinEpsilon}40`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const firstComp = valueToPixel(comparisonTerms[0].n, comparisonTerms[0].value, bounds, canvasDims, padding);
      ctx.moveTo(firstComp.x, firstComp.y);
      for (let i = 1; i < comparisonTerms.length; i++) {
        const pos = valueToPixel(comparisonTerms[i].n, comparisonTerms[i].value, bounds, canvasDims, padding);
        if (pos.y >= padding.top && pos.y <= canvas.height - padding.bottom) {
          ctx.lineTo(pos.x, pos.y);
        }
      }
      ctx.stroke();

      // Draw comparison points
      for (const term of comparisonTerms) {
        const { x, y } = valueToPixel(term.n, term.value, bounds, canvasDims, padding);
        if (y >= padding.top && y <= canvas.height - padding.bottom) {
          ctx.beginPath();
          ctx.arc(x, y, 3, 0, 2 * Math.PI);
          ctx.fillStyle = `${colors.withinEpsilon}80`;
          ctx.fill();
        }
      }

      // Limit line for comparison
      if (comparisonSequence.limit !== null && comparisonSequence.limit !== undefined) {
        const limitValue = comparisonSequence.limit;
        const { y: limitY } = valueToPixel(1, limitValue, bounds, canvasDims, padding);
        ctx.strokeStyle = colors.withinEpsilon;
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(padding.left, limitY);
        ctx.lineTo(canvas.width - padding.right, limitY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Draw main divergent sequence connection line
    ctx.strokeStyle = `${colors.outsideEpsilon}60`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    let started = false;
    for (const term of terms) {
      const { x, y } = valueToPixel(term.n, term.value, bounds, canvasDims, padding);
      if (y >= padding.top && y <= canvas.height - padding.bottom) {
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
    }
    ctx.stroke();

    // Draw main sequence points
    for (const term of terms) {
      const { x, y } = valueToPixel(term.n, term.value, bounds, canvasDims, padding);

      // Skip if outside canvas
      if (y < padding.top || y > canvas.height - padding.bottom) continue;

      ctx.beginPath();
      ctx.arc(x, y, 4, 0, 2 * Math.PI);
      ctx.fillStyle = colors.outsideEpsilon;
      ctx.fill();
    }

    // Draw out-of-bounds indicators
    const outOfBoundsUp = terms.filter((t) => t.value > bounds.yMax);
    const outOfBoundsDown = terms.filter((t) => t.value < bounds.yMin);

    if (outOfBoundsUp.length > 0) {
      ctx.fillStyle = colors.outsideEpsilon;
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'right';
      fillMathText(ctx, `↑ ${outOfBoundsUp.length} terms above view`,
        canvas.width - padding.right - 5,
        padding.top + 15
      );
    }

    if (outOfBoundsDown.length > 0) {
      ctx.fillStyle = colors.outsideEpsilon;
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'right';
      fillMathText(ctx, `↓ ${outOfBoundsDown.length} terms below view`,
        canvas.width - padding.right - 5,
        canvas.height - padding.bottom - 5
      );
    }

    // Title
    ctx.fillStyle = colors.text;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, `aₙ = ${selectedSequence.name}`, padding.left + 10, padding.top + 20);
  }, [selectedSequence, terms, comparisonTerms, showComparison, isDarkMode, getBounds, comparisonSequence.limit]);

  const typeInfo = divergenceTypeInfo[selectedSequence.divergenceType];
  const TypeIcon = typeInfo.icon;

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
        {/* Sequence selector */}
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Select Divergent Sequence:
          </label>
          <div className="grid grid-cols-2 gap-2">
            {DIVERGENT_SEQUENCES.map((seq) => (
              <ToggleButton
                pressed={selectedSequence.id === seq.id}
                onPressedChange={() => setSelectedSequence(seq)}
                tone="orange"
                size="default"
                key={seq.id}
              >
                <span className="font-mono"><MathText>{seq.name}</MathText></span>
              </ToggleButton>
            ))}
          </div>
        </div>

        {/* Options */}
        <div className="space-y-4">
          {/* Terms slider */}
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Number of terms: {numTerms}
            </label>
            <RangeInput
              min={10}
              max={100}
              step={5}
              value={numTerms}
              onChange={(e) => setNumTerms(parseInt(e.target.value))}
              className="w-full"
            />
          </div>

          {/* Comparison toggle */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showComparison}
              onChange={(e) => setShowComparison(e.target.checked)}
              className="rounded text-emerald-500 focus:ring-emerald-500"
            />
            <span className="text-sm text-foreground/80">
              Compare with convergent sequence (1/n → 0)
            </span>
          </label>
        </div>
      </div>

      {/* Divergence type info card */}
      <div className={`rounded-lg p-4 border ${typeInfo.bgColor} ${typeInfo.borderColor}`}>
        <div className="flex items-start gap-3">
          <TypeIcon className={`w-6 h-6 mt-0.5 ${typeInfo.color}`} />
          <div>
            <h4 className={`font-semibold ${typeInfo.color}`}><MathText>{typeInfo.label}</MathText></h4>
            <p className="text-sm text-foreground/80 mt-1">
              <MathText>{typeInfo.description}</MathText>
            </p>
            <p className="text-sm text-muted-foreground mt-2">
              <strong>This sequence:</strong> {selectedSequence.description}
            </p>
          </div>
        </div>
      </div>

      {/* Legend */}
      {showComparison && (
        <div className="flex flex-wrap gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-orange-500"></div>
            <span className="text-foreground/80">Divergent: <MathText>{selectedSequence.name}</MathText></span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-green-500 opacity-50"></div>
            <span className="text-foreground/80">Convergent: <MathText>{comparisonSequence.name}</MathText> → 0</span>
          </div>
        </div>
      )}

      {/* Educational note */}
      <div className="bg-muted/50 rounded-lg p-4 border border-border">
        <h4 className="font-semibold text-foreground mb-2">Why Divergence Matters</h4>
        <ul className="text-sm text-foreground/80 space-y-1 list-disc list-inside">
          <li><strong>Unbounded sequences</strong> grow without limit; no ε-neighborhood can contain their tails</li>
          <li><strong>Oscillating sequences</strong> have multiple cluster points but no single limit</li>
          <li><strong>Chaotic sequences</strong> are bounded but don&apos;t settle toward any value</li>
          <li>Being bounded is necessary but not sufficient for convergence</li>
        </ul>
      </div>
    </div>
  );
}
