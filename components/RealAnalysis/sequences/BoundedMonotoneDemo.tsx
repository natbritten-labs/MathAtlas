'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, RotateCcw, ArrowUp, ArrowDown } from 'lucide-react';
import {
  SequenceTerm,
  createBoundedMonotoneSequence,
  generateTerms,
  drawAxes,
  clearCanvas,
  getColorScheme,
  PlotBounds,
  valueToPixel,
} from '@/lib/real-analysis';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

/**
 * Demonstrate the Monotone Convergence Theorem:
 * Every bounded monotone sequence converges.
 */
export function BoundedMonotoneDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const [isIncreasing, setIsIncreasing] = useState(true);
  const [bound, setBound] = useState(2.0);
  const [numTerms, setNumTerms] = useState(30);
  const [showSupremum, setShowSupremum] = useState(true);
  const [isAnimating, setIsAnimating] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [visibleTerms, setVisibleTerms] = useState<SequenceTerm[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Create the sequence based on current settings
  const sequence = createBoundedMonotoneSequence(bound, isIncreasing);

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

  // Reset when parameters change
  useEffect(() => {
    setCurrentIndex(0);
    setVisibleTerms([]);
    setIsAnimating(false);
  }, [isIncreasing, bound]);

  // Generate all terms for static display
  const allTerms = generateTerms(sequence, 1, numTerms);

  // Calculate bounds for the plot
  const getBounds = useCallback((): PlotBounds => {
    const padding = 0.5;

    if (isIncreasing) {
      return {
        xMin: 0,
        xMax: numTerms + 2,
        yMin: bound - 2 - padding,
        yMax: bound + padding,
      };
    } else {
      return {
        xMin: 0,
        xMax: numTerms + 2,
        yMin: bound - padding,
        yMax: bound + 2 + padding,
      };
    }
  }, [bound, isIncreasing, numTerms]);

  // Animation loop
  const animate = useCallback(
    (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      const elapsed = timestamp - lastTimeRef.current;

      if (elapsed >= 150) {
        lastTimeRef.current = timestamp;

        setCurrentIndex((prev) => {
          if (prev < numTerms) {
            const newIndex = prev + 1;
            const newTerm: SequenceTerm = {
              n: newIndex,
              value: sequence.generator(newIndex),
            };
            setVisibleTerms((terms) => [...terms, newTerm]);
            return newIndex;
          } else {
            setIsAnimating(false);
            return prev;
          }
        });
      }

      if (isAnimating) {
        animationRef.current = requestAnimationFrame(animate);
      }
    },
    [isAnimating, numTerms, sequence]
  );

  // Setup and cleanup animation loop
  useEffect(() => {
    if (isAnimating) {
      lastTimeRef.current = 0;
      animationRef.current = requestAnimationFrame(animate);
    }
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isAnimating, animate]);

  // Reset animation
  const reset = useCallback(() => {
    setIsAnimating(false);
    setCurrentIndex(0);
    setVisibleTerms([]);
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
  }, []);

  // Show all terms instantly
  const showAll = useCallback(() => {
    setIsAnimating(false);
    setCurrentIndex(numTerms);
    setVisibleTerms(allTerms);
  }, [numTerms, allTerms]);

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

    // Draw bound/limit line
    const { y: boundY } = valueToPixel(1, bound, bounds, canvasDims, padding);

    ctx.strokeStyle = colors.primary;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(padding.left, boundY);
    ctx.lineTo(canvas.width - padding.right, boundY);
    ctx.stroke();

    // Draw bound label
    ctx.fillStyle = colors.primary;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'right';
    fillMathText(ctx, `${isIncreasing ? 'sup' : 'inf'} = ${bound.toFixed(2)}`,
      canvas.width - padding.right - 5,
      boundY + (isIncreasing ? -8 : 16)
    );

    // Draw supremum/infimum region if enabled
    if (showSupremum) {
      ctx.fillStyle = `${colors.primary}15`;
      if (isIncreasing) {
        // Shade area above sequence, below sup
        ctx.fillRect(
          padding.left,
          padding.top,
          canvas.width - padding.left - padding.right,
          boundY - padding.top
        );
      } else {
        // Shade area below sequence, above inf
        ctx.fillRect(
          padding.left,
          boundY,
          canvas.width - padding.left - padding.right,
          canvas.height - padding.bottom - boundY
        );
      }
    }

    // Draw connection lines for visible terms
    const termsToShow = currentIndex > 0 ? visibleTerms : allTerms;

    if (termsToShow.length > 1) {
      ctx.strokeStyle = `${colors.withinEpsilon}60`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const first = valueToPixel(termsToShow[0].n, termsToShow[0].value, bounds, canvasDims, padding);
      ctx.moveTo(first.x, first.y);

      for (let i = 1; i < termsToShow.length; i++) {
        const pos = valueToPixel(termsToShow[i].n, termsToShow[i].value, bounds, canvasDims, padding);
        ctx.lineTo(pos.x, pos.y);
      }
      ctx.stroke();
    }

    // Draw sequence points
    for (const term of termsToShow) {
      const { x, y } = valueToPixel(term.n, term.value, bounds, canvasDims, padding);

      ctx.beginPath();
      ctx.arc(x, y, 5, 0, 2 * Math.PI);
      ctx.fillStyle = colors.withinEpsilon;
      ctx.fill();

      // Highlight current term during animation
      if (term.n === currentIndex && isAnimating) {
        ctx.strokeStyle = colors.text;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Draw monotonicity arrow indicator
    ctx.fillStyle = colors.primary;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, isIncreasing ? '↗ Increasing' : '↘ Decreasing',
      padding.left + 10,
      padding.top + 20
    );

    // Show current term info during animation
    if (currentIndex > 0 && termsToShow.length > 0) {
      const lastTerm = termsToShow[termsToShow.length - 1];
      const distToLimit = Math.abs(lastTerm.value - bound);
      ctx.fillStyle = colors.text;
      ctx.font = '12px sans-serif';
      fillMathText(ctx, `n = ${lastTerm.n}: aₙ = ${lastTerm.value.toFixed(4)}, |aₙ - L| = ${distToLimit.toFixed(4)}`,
        padding.left + 10,
        padding.top + 40
      );
    }
  }, [visibleTerms, currentIndex, isIncreasing, bound, showSupremum, isDarkMode, getBounds, allTerms, isAnimating, sequence]);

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
        {/* Left: Monotonicity and bound */}
        <div className="space-y-4">
          {/* Monotonicity toggle */}
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Sequence Type:
            </label>
            <div className="flex gap-2">
              <ToggleButton
                pressed={isIncreasing}
                onPressedChange={() => setIsIncreasing(true)}
                size="default"
                className="gap-2"
              >
                <ArrowUp className="w-4 h-4" />
                Increasing
              </ToggleButton>
              <ToggleButton
                pressed={!isIncreasing}
                onPressedChange={() => setIsIncreasing(false)}
                size="default"
                className="gap-2"
              >
                <ArrowDown className="w-4 h-4" />
                Decreasing
              </ToggleButton>
            </div>
          </div>

          {/* Bound slider */}
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Bound: <MathText>{bound.toFixed(2)}</MathText>
            </label>
            <RangeInput
              min={0.5}
              max={5}
              step={0.1}
              value={bound}
              onChange={(e) => setBound(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          {/* Show supremum/infimum toggle */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showSupremum}
              onChange={(e) => setShowSupremum(e.target.checked)}
              className="rounded text-emerald-500 focus:ring-emerald-500"
            />
            <span className="text-sm text-foreground/80">
              Show {isIncreasing ? 'supremum' : 'infimum'} region
            </span>
          </label>
        </div>

        {/* Right: Animation controls */}
        <div className="space-y-4">
          {/* Playback controls */}
          <div className="flex items-center gap-2">
            <ActionButton
              primary
              size="default"
              onClick={() => setIsAnimating(!isAnimating)}
              disabled={currentIndex >= numTerms}
              className="gap-2"
            >
              {isAnimating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isAnimating ? 'Pause' : 'Animate'}</span>
            </ActionButton>

            <ActionButton onClick={showAll} size="default">
              Show All
            </ActionButton>

            <ActionButton onClick={reset} size="default" className="gap-2">
              <RotateCcw className="w-4 h-4" />
              Reset
            </ActionButton>
          </div>

          {/* Terms slider */}
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Number of terms: {numTerms}
            </label>
            <RangeInput
              min={10}
              max={60}
              step={5}
              value={numTerms}
              onChange={(e) => {
                setNumTerms(parseInt(e.target.value));
                reset();
              }}
              className="w-full"
            />
          </div>
        </div>
      </div>

      {/* MCT Theorem card */}
      <div className="bg-primary/10 rounded-lg p-4 border border-primary/30">
        <h4 className="font-semibold text-emerald-900 dark:text-emerald-100 mb-2">
          Monotone Convergence Theorem (MCT)
        </h4>
        <p className="text-sm text-emerald-800 dark:text-emerald-200 mb-3">
          Every bounded monotone sequence converges to its supremum (if increasing) or infimum (if decreasing).
        </p>
        <div className="font-mono text-sm bg-card p-3 rounded text-foreground">
          {isIncreasing ? (
            <>
              If (aₙ) is increasing and bounded above, then lim aₙ = sup{'{aₙ}'}
            </>
          ) : (
            <>
              If (aₙ) is decreasing and bounded below, then lim aₙ = inf{'{aₙ}'}
            </>
          )}
        </div>
        <p className="text-sm text-module mt-3">
          <strong>Current sequence:</strong> aₙ = <MathText>{sequence.name}</MathText> converges to <MathText>{bound.toFixed(2)}</MathText>
        </p>
      </div>

      {/* Why it works */}
      <div className="bg-muted/50 rounded-lg p-4 border border-border">
        <h4 className="font-semibold text-foreground mb-2">Why Does This Work?</h4>
        <ul className="text-sm text-foreground/80 space-y-1 list-disc list-inside">
          <li>An <strong>increasing sequence bounded above</strong> must have a least upper bound (supremum)</li>
          <li>The sequence approaches but never exceeds this supremum</li>
          <li>By the completeness of real numbers, this supremum must be the limit</li>
          <li>Similarly, a decreasing sequence bounded below converges to its infimum</li>
        </ul>
      </div>
    </div>
  );
}
