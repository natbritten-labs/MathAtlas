'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, RotateCcw, SkipForward } from 'lucide-react';
import {
  SequenceDefinition,
  SequenceTerm,
  CONVERGENT_SEQUENCES,
  drawAxes,
  drawSequencePoints,
  clearCanvas,
  getColorScheme,
  PlotBounds,
  valueToPixel,
} from '@/lib/real-analysis';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { fillMathText } from '@/lib/math-text';
import { MathText } from '@/components/shared/MathText';

// Speed mapping (constant, outside component to avoid recreating)
const SPEED_MS = { slow: 400, medium: 200, fast: 80 } as const;

/**
 * Animated visualization of convergent sequences approaching their limits
 */
export function ConvergentSequenceExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(0);

  const [selectedSequence, setSelectedSequence] = useState<SequenceDefinition>(
    CONVERGENT_SEQUENCES[0]
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [speed, setSpeed] = useState<'slow' | 'medium' | 'fast'>('medium');
  const [visibleTerms, setVisibleTerms] = useState<SequenceTerm[]>([]);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const maxTerms = 60;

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

  // Reset when sequence changes
  useEffect(() => {
    setCurrentIndex(0);
    setVisibleTerms([]);
    setIsPlaying(false);
  }, [selectedSequence]);

  // Calculate bounds for the plot
  const getBounds = useCallback((): PlotBounds => {
    const limit = selectedSequence.limit ?? 0;
    const firstVal = selectedSequence.generator(1);
    const values = [firstVal, limit];

    // Add some visible terms to bounds calculation
    for (let i = 1; i <= Math.max(currentIndex, 10); i++) {
      values.push(selectedSequence.generator(i));
    }

    const minVal = Math.min(...values.filter((v) => isFinite(v)));
    const maxVal = Math.max(...values.filter((v) => isFinite(v)));
    const range = maxVal - minVal || 1;
    const yPadding = range * 0.2;

    return {
      xMin: 0,
      xMax: maxTerms + 5,
      yMin: minVal - yPadding,
      yMax: maxVal + yPadding,
    };
  }, [selectedSequence, currentIndex, maxTerms]);

  // Animation loop
  const animate = useCallback(
    (timestamp: number) => {
      if (!lastTimeRef.current) lastTimeRef.current = timestamp;
      const elapsed = timestamp - lastTimeRef.current;

      if (elapsed >= SPEED_MS[speed]) {
        lastTimeRef.current = timestamp;

        setCurrentIndex((prev) => {
          if (prev < maxTerms) {
            const newIndex = prev + 1;
            const newTerm: SequenceTerm = {
              n: newIndex,
              value: selectedSequence.generator(newIndex),
            };
            setVisibleTerms((terms) => [...terms, newTerm]);
            return newIndex;
          } else {
            setIsPlaying(false);
            return prev;
          }
        });
      }

      if (isPlaying) {
        animationRef.current = requestAnimationFrame(animate);
      }
    },
    [isPlaying, speed, selectedSequence, maxTerms]
  );

  // Setup and cleanup animation loop
  useEffect(() => {
    if (isPlaying) {
      lastTimeRef.current = 0;
      animationRef.current = requestAnimationFrame(animate);
    }
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying, animate]);

  // Step forward one term
  const stepForward = useCallback(() => {
    if (currentIndex < maxTerms) {
      const newIndex = currentIndex + 1;
      const newTerm: SequenceTerm = {
        n: newIndex,
        value: selectedSequence.generator(newIndex),
      };
      setCurrentIndex(newIndex);
      setVisibleTerms((terms) => [...terms, newTerm]);
    }
  }, [currentIndex, selectedSequence, maxTerms]);

  // Reset animation
  const reset = useCallback(() => {
    setIsPlaying(false);
    setCurrentIndex(0);
    setVisibleTerms([]);
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
  }, []);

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

    // Draw limit line
    if (selectedSequence.limit !== null && selectedSequence.limit !== undefined) {
      const { y: limitY } = valueToPixel(1, selectedSequence.limit, bounds, canvasDims, padding);

      ctx.strokeStyle = colors.primary;
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 5]);
      ctx.beginPath();
      ctx.moveTo(padding.left, limitY);
      ctx.lineTo(canvas.width - padding.right, limitY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Limit label
      ctx.fillStyle = colors.primary;
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'left';
      fillMathText(ctx, `L = ${selectedSequence.limit.toFixed(4)}`, canvas.width - padding.right - 100, limitY - 8);
    }

    // Draw connection lines
    if (visibleTerms.length > 1) {
      ctx.strokeStyle = `${colors.primary}60`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();

      const first = valueToPixel(visibleTerms[0].n, visibleTerms[0].value, bounds, canvasDims, padding);
      ctx.moveTo(first.x, first.y);

      for (let i = 1; i < visibleTerms.length; i++) {
        const pos = valueToPixel(visibleTerms[i].n, visibleTerms[i].value, bounds, canvasDims, padding);
        ctx.lineTo(pos.x, pos.y);
      }
      ctx.stroke();
    }

    // Draw sequence points
    drawSequencePoints(
      ctx,
      visibleTerms,
      bounds,
      canvasDims,
      {
        pointRadius: 5,
        highlightIndex: currentIndex,
      },
      colors
    );

    // Draw current term info
    if (visibleTerms.length > 0) {
      const currentTerm = visibleTerms[visibleTerms.length - 1];
      ctx.fillStyle = colors.text;
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'left';
      fillMathText(ctx, `n = ${currentTerm.n}, aₙ = ${currentTerm.value.toFixed(6)}`,
        padding.left + 10,
        padding.top + 20
      );

      if (selectedSequence.limit !== null && selectedSequence.limit !== undefined) {
        const limit = selectedSequence.limit;
        const diff = Math.abs(currentTerm.value - limit);
        fillMathText(ctx, `|aₙ - L| = ${diff.toFixed(6)}`,
          padding.left + 10,
          padding.top + 40
        );
      }
    }
  }, [visibleTerms, currentIndex, selectedSequence, isDarkMode, getBounds]);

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
      <div className="flex flex-wrap items-center gap-4">
        {/* Playback controls */}
        <div className="flex items-center gap-2">
          <ActionButton
            primary
            size="default"
            onClick={() => setIsPlaying(!isPlaying)}
            disabled={currentIndex >= maxTerms}
            className="gap-2"
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{isPlaying ? 'Pause' : 'Play'}</span>
          </ActionButton>

          <ToggleButton
            pressed={isPlaying || currentIndex >= maxTerms}
            onPressedChange={() => stepForward()}
            size="default"
            disabled={isPlaying || currentIndex >= maxTerms}
            className="gap-2"
          >
            <SkipForward className="w-4 h-4" />
            <span>Step</span>
          </ToggleButton>

          <ActionButton onClick={reset} size="default" className="gap-2">
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
          </ActionButton>
        </div>

        {/* Speed selector */}
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Speed:</span>
          {(['slow', 'medium', 'fast'] as const).map((s) => (
            <ToggleButton
              pressed={speed === s}
              onPressedChange={() => setSpeed(s)}
              size="default"
              key={s}
            >
              <MathText>{s.charAt(0).toUpperCase() + s.slice(1)}</MathText>
            </ToggleButton>
          ))}
        </div>

        {/* Progress */}
        <span className="text-sm text-muted-foreground">
          Term {currentIndex} / {maxTerms}
        </span>
      </div>

      {/* Sequence selector */}
      <div>
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Select Sequence:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {CONVERGENT_SEQUENCES.slice(0, 8).map((seq) => (
            <ToggleButton
              pressed={selectedSequence.id === seq.id}
              onPressedChange={() => setSelectedSequence(seq)}
              size="default"
              key={seq.id}
            >
              <span className="font-mono"><MathText>{seq.name}</MathText></span>
              {seq.limit !== null && (
                <span className="text-xs text-muted-foreground ml-1">
                  → {seq.limit === Math.E ? 'e' : seq.limit}
                </span>
              )}
            </ToggleButton>
          ))}
        </div>
      </div>

      {/* Sequence info */}
      <div className="bg-primary/10 rounded-lg p-4 border border-primary/30">
        <h4 className="font-semibold text-emerald-900 dark:text-emerald-100 mb-2">
          <MathText>{selectedSequence.name}</MathText>
        </h4>
        <p className="text-sm text-emerald-800 dark:text-emerald-200">
          {selectedSequence.description}
        </p>
        {selectedSequence.limit !== null && (
          <p className="text-sm text-module mt-2">
            <strong>Limit:</strong> L = {selectedSequence.limit === Math.E ? 'e ≈ 2.71828' : selectedSequence.limit}
          </p>
        )}
        {selectedSequence.isMonotone && selectedSequence.isMonotone !== 'neither' && (
          <p className="text-sm text-module">
            <strong>Monotonicity:</strong> <MathText>{selectedSequence.isMonotone}</MathText>
          </p>
        )}
      </div>
    </div>
  );
}
