'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, RotateCcw, SkipForward, RefreshCw } from 'lucide-react';
import {
  SequenceTerm,
  generateRandomBoundedSequence,
  generateChaoticSequence,
  bisectionStep as performBisection,
  getTermFromInterval,
  drawAxes,
  drawInterval,
  drawMidpointLine,
  clearCanvas,
  getColorScheme,
  PlotBounds,
  valueToPixel,
} from '@/lib/real-analysis';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

type SequenceType = 'random' | 'chaotic' | 'sin';

/**
 * Visualize Bolzano-Weierstrass theorem via bisection method:
 * Every bounded sequence has a convergent subsequence.
 */
export function BolzanoWeierstrassDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const [sequenceType, setSequenceType] = useState<SequenceType>('random');
  const [boundedSequence, setBoundedSequence] = useState<SequenceTerm[]>([]);
  const [currentInterval, setCurrentInterval] = useState<{ min: number; max: number }>({
    min: -1,
    max: 1,
  });
  const [bisectionStep, setBisectionStep] = useState(0);
  const [selectedSubsequence, setSelectedSubsequence] = useState<SequenceTerm[]>([]);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animationSpeed, setAnimationSpeed] = useState(800);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showMidpoint, setShowMidpoint] = useState(false);

  const maxSteps = 10;
  const numTerms = 50;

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

  // Generate initial sequence
  const generateSequence = useCallback(() => {
    let newSequence: SequenceTerm[];

    switch (sequenceType) {
      case 'random':
        newSequence = generateRandomBoundedSequence(numTerms, -1, 1);
        break;
      case 'chaotic':
        newSequence = generateChaoticSequence(numTerms);
        break;
      case 'sin':
        newSequence = [];
        for (let n = 1; n <= numTerms; n++) {
          newSequence.push({ n, value: Math.sin(n) });
        }
        break;
      default:
        newSequence = generateRandomBoundedSequence(numTerms, -1, 1);
    }

    setBoundedSequence(newSequence);
    setCurrentInterval({ min: -1, max: 1 });
    setBisectionStep(0);
    setSelectedSubsequence([]);
    setIsAnimating(false);
    setShowMidpoint(false);
  }, [sequenceType, numTerms]);

  // Initialize sequence on mount and type change
  useEffect(() => {
    generateSequence();
  }, [generateSequence]);

  // Perform one bisection step
  const performStep = useCallback(() => {
    if (bisectionStep >= maxSteps || boundedSequence.length === 0) {
      setIsAnimating(false);
      return;
    }

    // Get terms in current interval
    const termsInInterval = boundedSequence.filter(
      (t) => t.value >= currentInterval.min && t.value <= currentInterval.max
    );

    if (termsInInterval.length < 2) {
      setIsAnimating(false);
      return;
    }

    // Perform bisection
    const { newInterval } = performBisection(termsInInterval, currentInterval);

    // Show midpoint briefly before moving to new interval
    setShowMidpoint(true);

    setTimeout(() => {
      // Find a term to add to subsequence
      const usedIndices = new Set(selectedSubsequence.map((t) => t.n));
      const selectedTerm = getTermFromInterval(termsInInterval, newInterval, usedIndices);

      // Update state
      setCurrentInterval(newInterval);
      setBisectionStep((prev) => prev + 1);

      if (selectedTerm) {
        setSelectedSubsequence((prev) => [...prev, selectedTerm]);
      }

      setShowMidpoint(false);
    }, animationSpeed / 2);
  }, [bisectionStep, boundedSequence, currentInterval, selectedSubsequence, animationSpeed, maxSteps]);

  // Animation loop
  const animate = useCallback(
    (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      const elapsed = timestamp - lastTimeRef.current;

      if (elapsed >= animationSpeed) {
        lastTimeRef.current = timestamp;
        performStep();
      }

      if (isAnimating && bisectionStep < maxSteps) {
        animationRef.current = requestAnimationFrame(animate);
      }
    },
    [isAnimating, performStep, animationSpeed, bisectionStep, maxSteps]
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

  // Reset
  const reset = useCallback(() => {
    setCurrentInterval({ min: -1, max: 1 });
    setBisectionStep(0);
    setSelectedSubsequence([]);
    setIsAnimating(false);
    setShowMidpoint(false);
  }, []);

  // Calculate bounds for the plot
  const getBounds = useCallback((): PlotBounds => {
    return {
      xMin: 0,
      xMax: numTerms + 2,
      yMin: -1.3,
      yMax: 1.3,
    };
  }, [numTerms]);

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

    // Draw current interval band
    drawInterval(ctx, currentInterval, bounds, canvasDims, colors, 0.2);

    // Draw midpoint line if showing
    if (showMidpoint) {
      const midpoint = (currentInterval.min + currentInterval.max) / 2;
      drawMidpointLine(ctx, midpoint, bounds, canvasDims, colors);
    }

    // Draw all sequence points as gray
    for (const term of boundedSequence) {
      const { x, y } = valueToPixel(term.n, term.value, bounds, canvasDims, padding);

      if (y < padding.top || y > canvas.height - padding.bottom) continue;

      ctx.beginPath();
      ctx.arc(x, y, 4, 0, 2 * Math.PI);

      // Check if this term is in the current interval
      const inInterval =
        term.value >= currentInterval.min && term.value <= currentInterval.max;

      // Check if this term is in the selected subsequence
      const inSubsequence = selectedSubsequence.some((t) => t.n === term.n);

      if (inSubsequence) {
        ctx.fillStyle = colors.withinEpsilon;
        ctx.fill();
        ctx.strokeStyle = colors.text;
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (inInterval) {
        ctx.fillStyle = `${colors.primary}80`;
        ctx.fill();
      } else {
        ctx.fillStyle = `${colors.text}40`;
        ctx.fill();
      }
    }

    // Draw interval bounds as text
    ctx.fillStyle = colors.primary;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    fillMathText(ctx, `Interval: [${currentInterval.min.toFixed(3)}, ${currentInterval.max.toFixed(3)}]`,
      padding.left + 10,
      padding.top + 20
    );
    fillMathText(ctx, `Step: ${bisectionStep} / ${maxSteps}`, padding.left + 10, padding.top + 40);

    // Draw subsequence limit estimate
    if (selectedSubsequence.length > 0) {
      const values = selectedSubsequence.map((t) => t.value);
      const avgValue = values.reduce((a, b) => a + b, 0) / values.length;
      fillMathText(ctx, `Subsequence converges toward: ${avgValue.toFixed(4)}`,
        padding.left + 10,
        padding.top + 60
      );
    }
  }, [
    boundedSequence,
    currentInterval,
    selectedSubsequence,
    bisectionStep,
    showMidpoint,
    isDarkMode,
    getBounds,
    maxSteps,
  ]);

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
        {/* Left: Sequence type */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Sequence Type:
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['random', 'sin', 'chaotic'] as const).map((type) => (
                <ToggleButton
                  pressed={sequenceType === type}
                  onPressedChange={() => setSequenceType(type)}
                  size="default"
                  key={type}
                >
                  {type === 'random' && 'Random'}
                  {type === 'sin' && 'sin(n)'}
                  {type === 'chaotic' && 'Chaotic'}
                </ToggleButton>
              ))}
            </div>
          </div>

          <ActionButton onClick={generateSequence} size="default" className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Generate New Sequence
          </ActionButton>
        </div>

        {/* Right: Animation controls */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <ActionButton
              primary
              size="default"
              onClick={() => setIsAnimating(!isAnimating)}
              disabled={bisectionStep >= maxSteps}
              className="gap-2"
            >
              {isAnimating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isAnimating ? 'Pause' : 'Auto'}</span>
            </ActionButton>

            <ToggleButton
              pressed={isAnimating || bisectionStep >= maxSteps}
              onPressedChange={() => performStep()}
              size="default"
              disabled={isAnimating || bisectionStep >= maxSteps}
              className="gap-2"
            >
              <SkipForward className="w-4 h-4" />
              Step
            </ToggleButton>

            <ActionButton onClick={reset} size="default" className="gap-2">
              <RotateCcw className="w-4 h-4" />
              Reset
            </ActionButton>
          </div>

          {/* Speed control */}
          <div>
            <label className="block text-sm font-medium text-foreground/80 mb-2">
              Animation Speed: {animationSpeed}ms
            </label>
            <RangeInput
              min={300}
              max={1500}
              step={100}
              value={animationSpeed}
              onChange={(e) => setAnimationSpeed(parseInt(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
      </div>

      {/* Selected subsequence display */}
      {selectedSubsequence.length > 0 && (
        <div className="bg-primary/10 rounded-lg p-4 border border-primary/30">
          <h4 className="font-semibold text-emerald-900 dark:text-emerald-100 mb-2">
            Extracted Convergent Subsequence ({selectedSubsequence.length} terms)
          </h4>
          <div className="font-mono text-sm text-emerald-800 dark:text-emerald-200 flex flex-wrap gap-2">
            {selectedSubsequence.map((term, i) => (
              <span
                key={term.n}
                className="px-2 py-1 bg-card rounded"
              >
                a<sub>{term.n}</sub> = <MathText>{term.value.toFixed(3)}</MathText>
                {i < selectedSubsequence.length - 1 && ','}
              </span>
            ))}
          </div>
          {selectedSubsequence.length >= 3 && (
            <p className="text-sm text-module mt-2">
              Interval width: <MathText>{(currentInterval.max - currentInterval.min).toFixed(4)}</MathText> —
              subsequence is converging!
            </p>
          )}
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-gray-400"></div>
          <span className="text-foreground/80">Outside interval</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-emerald-500 opacity-50"></div>
          <span className="text-foreground/80">Inside interval</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded-full bg-green-500 border-2 border-gray-800"></div>
          <span className="text-foreground/80">Selected for subsequence</span>
        </div>
      </div>

      {/* Bolzano-Weierstrass explanation */}
      <div className="bg-muted/50 rounded-lg p-4 border border-border">
        <h4 className="font-semibold text-foreground mb-2">
          Bolzano-Weierstrass Theorem
        </h4>
        <p className="text-sm text-foreground/80 mb-3">
          Every bounded sequence has a convergent subsequence.
        </p>
        <p className="text-sm text-muted-foreground mb-2">
          <strong>The Bisection Method:</strong>
        </p>
        <ol className="text-sm text-foreground/80 space-y-1 list-decimal list-inside">
          <li>Start with interval [-1, 1] containing all terms</li>
          <li>Bisect: divide interval in half at midpoint</li>
          <li>Choose the half with more (or equal) terms</li>
          <li>Select one term from that half for our subsequence</li>
          <li>Repeat — the intervals shrink, forcing convergence</li>
        </ol>
      </div>
    </div>
  );
}
