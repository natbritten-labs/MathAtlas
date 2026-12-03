'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  translationToPoint,
  applyMobiusToPoint,
} from '@/lib/hyperbolic-geometry';
import type { PoincareDiskPoint, Matrix2x2 } from '@/lib/hyperbolic-geometry';
import {
  diskToCanvas,
  drawDiskBoundary,
  hyperbolicCirclePoints,
} from '@/lib/hyperbolic-geometry/visualization';
import { ActionButton } from '@/components/shared/DemoControls';

const DISK_WIDTH = 450;
const DISK_HEIGHT = 450;
const GRAPH_WIDTH = 280;
const GRAPH_HEIGHT = 450;
const DISK_CX = DISK_WIDTH / 2;
const DISK_CY = DISK_HEIGHT / 2;
const DISK_R = 190;

const HEX_SIDES = 6;
const HEX_HYPER_RADIUS = 0.3;
const STEP_HYPER_DISTANCE = 0.5;
const MAX_STEPS = 20;
const ANIMATION_INTERVAL_MS = 400;

// Target point for translation direction (toward boundary)

function getStepPoint(step: number): PoincareDiskPoint {
  // For step n, the polygon center is at tanh(n * STEP_HYPER_DISTANCE / 2) along x-axis
  // Using the formula: translation of origin by hyperbolic distance d gives
  // point at Euclidean distance tanh(d/2) from origin
  const hypDist = step * STEP_HYPER_DISTANCE;
  const eucR = Math.tanh(hypDist / 2);
  return { x: eucR, y: 0 };
}

function computeTransformForStep(step: number): Matrix2x2 {
  const target = getStepPoint(step);
  return translationToPoint(target);
}

export function HyperbolicTranslationDemo() {
  const diskCanvasRef = useRef<HTMLCanvasElement>(null);
  const graphCanvasRef = useRef<HTMLCanvasElement>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const animRef = useRef<NodeJS.Timeout | null>(null);
  const [isDark, setIsDark] = useState(false);

  // Detect dark mode
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setIsDark(mq.matches || document.documentElement.classList.contains('dark'));
    const handler = () =>
      setIsDark(mq.matches || document.documentElement.classList.contains('dark'));
    mq.addEventListener('change', handler);
    const observer = new MutationObserver(() => {
      setIsDark(
        mq.matches || document.documentElement.classList.contains('dark'),
      );
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
    return () => {
      mq.removeEventListener('change', handler);
      observer.disconnect();
    };
  }, []);

  // Stop animation on unmount
  useEffect(() => {
    return () => {
      if (animRef.current) clearInterval(animRef.current);
    };
  }, []);

  // Animation loop
  useEffect(() => {
    if (!isAnimating) {
      if (animRef.current) {
        clearInterval(animRef.current);
        animRef.current = null;
      }
      return;
    }

    animRef.current = setInterval(() => {
      setCurrentStep((prev) => {
        if (prev >= MAX_STEPS) {
          setIsAnimating(false);
          return prev;
        }
        return prev + 1;
      });
    }, ANIMATION_INTERVAL_MS);

    return () => {
      if (animRef.current) clearInterval(animRef.current);
    };
  }, [isAnimating]);

  // Draw disk
  const drawDisk = useCallback(() => {
    const canvas = diskCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgColor = isDark ? '#1f2937' : '#ffffff';
    const diskBg = isDark ? '#111827' : '#f9fafb';
    const borderColor = isDark ? '#4b5563' : '#d1d5db';
    const subTextColor = isDark ? '#9ca3af' : '#6b7280';

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, DISK_WIDTH, DISK_HEIGHT);

    // Disk background
    ctx.save();
    ctx.beginPath();
    ctx.arc(DISK_CX, DISK_CY, DISK_R, 0, 2 * Math.PI);
    ctx.fillStyle = diskBg;
    ctx.fill();
    ctx.clip();

    // Draw geodesic axis (dotted arc along x-axis - which is a diameter)
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = isDark ? '#6366f1' : '#818cf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const left = diskToCanvas({ x: -0.98, y: 0 }, DISK_CX, DISK_CY, DISK_R);
    const right = diskToCanvas({ x: 0.98, y: 0 }, DISK_CX, DISK_CY, DISK_R);
    ctx.moveTo(left.x, left.y);
    ctx.lineTo(right.x, right.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw trail: show all previous positions as faded polygons
    for (let s = 0; s <= currentStep; s++) {
      const matrix = computeTransformForStep(s);
      const hexPoints = hyperbolicCirclePoints(
        { x: 0, y: 0 },
        HEX_HYPER_RADIUS,
        HEX_SIDES,
      );
      const transformedPoints = hexPoints.map((p) =>
        applyMobiusToPoint(matrix, p),
      );

      const isCurrent = s === currentStep;
      const alpha = isCurrent ? 1.0 : 0.15 + 0.15 * (s / MAX_STEPS);

      // Draw polygon
      ctx.beginPath();
      for (let i = 0; i < transformedPoints.length; i++) {
        const cp = diskToCanvas(transformedPoints[i], DISK_CX, DISK_CY, DISK_R);
        if (i === 0) ctx.moveTo(cp.x, cp.y);
        else ctx.lineTo(cp.x, cp.y);
      }
      ctx.closePath();

      if (isCurrent) {
        ctx.fillStyle = isDark
          ? `rgba(99, 102, 241, ${alpha * 0.7})`
          : `rgba(79, 70, 229, ${alpha * 0.5})`;
        ctx.fill();
        ctx.strokeStyle = isDark ? '#a5b4fc' : '#4f46e5';
        ctx.lineWidth = 2;
      } else {
        ctx.fillStyle = isDark
          ? `rgba(99, 102, 241, ${alpha * 0.3})`
          : `rgba(99, 102, 241, ${alpha * 0.4})`;
        ctx.fill();
        ctx.strokeStyle = isDark
          ? `rgba(165, 180, 252, ${alpha})`
          : `rgba(79, 70, 229, ${alpha})`;
        ctx.lineWidth = 1;
      }
      ctx.stroke();

      // Draw center dot
      const center = getStepPoint(s);
      const centerCanvas = diskToCanvas(center, DISK_CX, DISK_CY, DISK_R);
      ctx.beginPath();
      ctx.arc(centerCanvas.x, centerCanvas.y, isCurrent ? 4 : 2, 0, 2 * Math.PI);
      ctx.fillStyle = isCurrent
        ? '#ef4444'
        : `rgba(239, 68, 68, ${alpha})`;
      ctx.fill();
    }

    ctx.restore();

    drawDiskBoundary(ctx, DISK_CX, DISK_CY, DISK_R, borderColor);

    // Step label
    ctx.fillStyle = subTextColor;
    ctx.font = '11px monospace';
    ctx.fillText(`Step ${currentStep}/${MAX_STEPS}`, 14, DISK_HEIGHT - 14);

    const center = getStepPoint(currentStep);
    const eucDist = Math.sqrt(center.x * center.x + center.y * center.y);
    const hypDist = currentStep * STEP_HYPER_DISTANCE;
    ctx.fillText(
      `Hyp. dist: ${hypDist.toFixed(2)}  Euc. dist: ${eucDist.toFixed(4)}`,
      14,
      DISK_HEIGHT - 30,
    );
  }, [currentStep, isDark]);

  // Draw graph
  const drawGraph = useCallback(() => {
    const canvas = graphCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bgColor = isDark ? '#1f2937' : '#ffffff';
    const textColor = isDark ? '#e5e7eb' : '#1f2937';
    const subTextColor = isDark ? '#9ca3af' : '#6b7280';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(148, 163, 184, 0.2)';

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, GRAPH_WIDTH, GRAPH_HEIGHT);

    const plotLeft = 55;
    const plotRight = GRAPH_WIDTH - 15;
    const plotTop = 40;
    const plotBottom = GRAPH_HEIGHT - 45;
    const plotW = plotRight - plotLeft;
    const plotH = plotBottom - plotTop;

    // Title
    ctx.fillStyle = textColor;
    ctx.font = 'bold 12px monospace';
    ctx.fillText('Displacement vs Step', 14, 24);

    // Axes
    ctx.strokeStyle = subTextColor;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotLeft, plotTop);
    ctx.lineTo(plotLeft, plotBottom);
    ctx.lineTo(plotRight, plotBottom);
    ctx.stroke();

    // Grid
    ctx.strokeStyle = gridColor;
    ctx.lineWidth = 0.5;
    for (let i = 1; i <= 4; i++) {
      const y = plotBottom - (i / 4) * plotH;
      ctx.beginPath();
      ctx.moveTo(plotLeft, y);
      ctx.lineTo(plotRight, y);
      ctx.stroke();
    }

    // Axis labels
    ctx.fillStyle = subTextColor;
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Step', (plotLeft + plotRight) / 2, GRAPH_HEIGHT - 8);
    ctx.textAlign = 'left';

    // Y axis label
    ctx.save();
    ctx.translate(12, (plotTop + plotBottom) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('Distance', 0, 0);
    ctx.restore();

    // X axis ticks
    ctx.textAlign = 'center';
    for (let s = 0; s <= MAX_STEPS; s += 5) {
      const x = plotLeft + (s / MAX_STEPS) * plotW;
      ctx.fillStyle = subTextColor;
      ctx.font = '9px monospace';
      ctx.fillText(`${s}`, x, plotBottom + 14);
    }
    ctx.textAlign = 'left';

    // Compute data
    const maxHypDist = MAX_STEPS * STEP_HYPER_DISTANCE;
    const hypData: number[] = [];
    const eucData: number[] = [];
    for (let s = 0; s <= MAX_STEPS; s++) {
      hypData.push(s * STEP_HYPER_DISTANCE);
      const center = getStepPoint(s);
      eucData.push(Math.sqrt(center.x * center.x + center.y * center.y));
    }

    // Y scale: max of maxHypDist
    const yMax = maxHypDist;

    // Y axis ticks
    for (let i = 0; i <= 4; i++) {
      const val = (i / 4) * yMax;
      const y = plotBottom - (i / 4) * plotH;
      ctx.fillStyle = subTextColor;
      ctx.font = '9px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(val.toFixed(1), plotLeft - 6, y + 3);
    }
    ctx.textAlign = 'left';

    // Draw hyperbolic displacement curve (linear)
    ctx.strokeStyle = isDark ? '#818cf8' : '#4f46e5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let s = 0; s <= MAX_STEPS; s++) {
      const x = plotLeft + (s / MAX_STEPS) * plotW;
      const y = plotBottom - (hypData[s] / yMax) * plotH;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Draw Euclidean displacement curve (exponential saturation toward 1)
    ctx.strokeStyle = isDark ? '#f472b6' : '#db2777';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    for (let s = 0; s <= MAX_STEPS; s++) {
      const x = plotLeft + (s / MAX_STEPS) * plotW;
      const y = plotBottom - (eucData[s] / yMax) * plotH;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);

    // Current step marker
    if (currentStep > 0) {
      const x = plotLeft + (currentStep / MAX_STEPS) * plotW;

      // Vertical line at current step
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, plotTop);
      ctx.lineTo(x, plotBottom);
      ctx.stroke();
      ctx.setLineDash([]);

      // Hyperbolic dot
      const yH = plotBottom - (hypData[currentStep] / yMax) * plotH;
      ctx.beginPath();
      ctx.arc(x, yH, 4, 0, 2 * Math.PI);
      ctx.fillStyle = isDark ? '#818cf8' : '#4f46e5';
      ctx.fill();

      // Euclidean dot
      const yE = plotBottom - (eucData[currentStep] / yMax) * plotH;
      ctx.beginPath();
      ctx.arc(x, yE, 4, 0, 2 * Math.PI);
      ctx.fillStyle = isDark ? '#f472b6' : '#db2777';
      ctx.fill();
    }

    // Legend
    const legX = plotLeft + 8;
    const legY = plotTop + 8;

    ctx.fillStyle = isDark ? '#818cf8' : '#4f46e5';
    ctx.fillRect(legX, legY, 14, 3);
    ctx.font = '10px monospace';
    ctx.fillText('Hyperbolic (linear)', legX + 20, legY + 4);

    ctx.strokeStyle = isDark ? '#f472b6' : '#db2777';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(legX, legY + 18);
    ctx.lineTo(legX + 14, legY + 18);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = isDark ? '#f472b6' : '#db2777';
    ctx.fillText('Euclidean (saturates)', legX + 20, legY + 22);
  }, [currentStep, isDark]);

  useEffect(() => {
    drawDisk();
    drawGraph();
  }, [drawDisk, drawGraph]);

  const handleStep = useCallback(() => {
    if (currentStep < MAX_STEPS) {
      setCurrentStep((prev) => prev + 1);
    }
  }, [currentStep]);

  const handleAnimate = useCallback(() => {
    if (currentStep >= MAX_STEPS) {
      setCurrentStep(0);
    }
    setIsAnimating((prev) => !prev);
  }, [currentStep]);

  const handleReset = useCallback(() => {
    setIsAnimating(false);
    setCurrentStep(0);
  }, []);

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Disk canvas */}
        <div className="relative overflow-hidden rounded-lg border border-border shrink-0">
          <canvas
            ref={diskCanvasRef}
            width={DISK_WIDTH}
            height={DISK_HEIGHT}
            className="w-full max-w-[450px]"
            style={{ imageRendering: 'auto' }}
          />
        </div>

        {/* Graph canvas */}
        <div className="relative overflow-hidden rounded-lg border border-border shrink-0">
          <canvas
            ref={graphCanvasRef}
            width={GRAPH_WIDTH}
            height={GRAPH_HEIGHT}
            className="w-full max-w-[280px]"
            style={{ imageRendering: 'auto' }}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <ActionButton onClick={handleStep} disabled={isAnimating || currentStep >= MAX_STEPS}>
          Translate Step
        </ActionButton>
        <ActionButton onClick={handleAnimate}>
          {isAnimating ? 'Pause' : 'Animate'}
        </ActionButton>
        <ActionButton onClick={handleReset}>
          Reset
        </ActionButton>
        <span className="font-mono text-xs text-muted-foreground">
          Step {currentStep}/{MAX_STEPS} &mdash; Hyp. dist per step:{' '}
          {STEP_HYPER_DISTANCE.toFixed(1)}
        </span>
      </div>
    </div>
  );
}
