'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

interface Preset {
  label: string;
  formula: string;
  fn: (x: number, y: number) => number;
  exact: (x: number) => number;
  y0: number;
  x0: number;
  xEnd: number;
}

const PRESETS: Preset[] = [
  {
    label: "dy/dx = y",
    formula: "dy/dx = y",
    fn: (_x, y) => y,
    exact: (x) => Math.exp(x),
    y0: 1,
    x0: 0,
    xEnd: 3,
  },
  {
    label: "dy/dx = -y",
    formula: "dy/dx = -y",
    fn: (_x, y) => -y,
    exact: (x) => Math.exp(-x),
    y0: 1,
    x0: 0,
    xEnd: 5,
  },
  {
    label: "dy/dx = cos(x)",
    formula: "dy/dx = cos(x)",
    fn: (x, _y) => Math.cos(x),
    exact: (x) => Math.sin(x),
    y0: 0,
    x0: 0,
    xEnd: 8,
  },
];

export function EulerMethodDemo() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [presetIndex, setPresetIndex] = useState(0);
  const [stepSize, setStepSize] = useState(0.25);
  const [mode, setMode] = useState<'auto' | 'step'>('auto');
  const [currentStep, setCurrentStep] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);

  const W = 700;
  const H = 450;
  const pad = { top: 35, bottom: 35, left: 50, right: 30 };


  const computeEulerSteps = useCallback(
    (h: number, p: Preset) => {
      const steps: { x: number; y: number; slope: number; error: number }[] = [];
      let x = p.x0;
      let y = p.y0;
      steps.push({ x, y, slope: p.fn(x, y), error: Math.abs(p.exact(x) - y) });
      const maxSteps = Math.ceil((p.xEnd - p.x0) / h) + 1;
      for (let i = 0; i < maxSteps && x < p.xEnd + h; i++) {
        const slope = p.fn(x, y);
        y = y + h * slope;
        x = x + h;
        steps.push({ x, y, slope: p.fn(x, y), error: Math.abs(p.exact(x) - y) });
      }
      return steps;
    },
    [],
  );

  const draw = useCallback(
    (stepsToShow?: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== W * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.scale(dpr, dpr);
      }

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);

      const p = PRESETS[presetIndex];
      const allSteps = computeEulerSteps(stepSize, p);
      const visibleSteps = stepsToShow !== undefined ? allSteps.slice(0, stepsToShow + 1) : allSteps;

      // Compute ranges
      const xMin = p.x0 - 0.3;
      const xMax = p.xEnd + 0.3;
      let yMin = Infinity;
      let yMax = -Infinity;
      // Sample exact solution for range
      for (let x = p.x0; x <= p.xEnd; x += 0.05) {
        const ey = p.exact(x);
        if (isFinite(ey)) {
          yMin = Math.min(yMin, ey);
          yMax = Math.max(yMax, ey);
        }
      }
      // Include euler points
      for (const s of allSteps) {
        if (isFinite(s.y)) {
          yMin = Math.min(yMin, s.y);
          yMax = Math.max(yMax, s.y);
        }
      }
      const yPad = (yMax - yMin) * 0.15 || 1;
      yMin -= yPad;
      yMax += yPad;

      const toX = (x: number) =>
        pad.left + ((x - xMin) / (xMax - xMin)) * (W - pad.left - pad.right);
      const toY = (y: number) =>
        pad.top + ((yMax - y) / (yMax - yMin)) * (H - pad.top - pad.bottom);

      // Grid
      ctx.strokeStyle = '#1a1a2e';
      ctx.lineWidth = 0.5;
      const xStep = Math.pow(10, Math.floor(Math.log10(xMax - xMin)) - 1) * 2;
      for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax; x += xStep) {
        const cx = toX(x);
        ctx.beginPath();
        ctx.moveTo(cx, pad.top);
        ctx.lineTo(cx, H - pad.bottom);
        ctx.stroke();
      }
      const yStep = Math.pow(10, Math.floor(Math.log10(yMax - yMin)) - 1) * 2;
      for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
        const cy = toY(y);
        ctx.beginPath();
        ctx.moveTo(pad.left, cy);
        ctx.lineTo(W - pad.right, cy);
        ctx.stroke();
      }

      // Axes
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      if (xMin <= 0 && xMax >= 0) {
        const cx = toX(0);
        ctx.beginPath();
        ctx.moveTo(cx, pad.top);
        ctx.lineTo(cx, H - pad.bottom);
        ctx.stroke();
      }
      if (yMin <= 0 && yMax >= 0) {
        const cy = toY(0);
        ctx.beginPath();
        ctx.moveTo(pad.left, cy);
        ctx.lineTo(W - pad.right, cy);
        ctx.stroke();
      }

      // Axis labels
      ctx.fillStyle = '#6b7280';
      ctx.font = '10px monospace';
      ctx.textAlign = 'center';
      for (let x = Math.ceil(xMin); x <= xMax; x += 1) {
        ctx.fillText(x.toFixed(0), toX(x), H - pad.bottom + 14);
      }
      ctx.textAlign = 'right';
      const yLabelStep = Math.max(1, Math.round((yMax - yMin) / 6));
      for (let y = Math.ceil(yMin); y <= yMax; y += yLabelStep) {
        ctx.fillText(y.toFixed(1), pad.left - 6, toY(y) + 3);
      }

      // Exact solution curve
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      let started = false;
      for (let x = p.x0; x <= p.xEnd; x += 0.02) {
        const ey = p.exact(x);
        if (!isFinite(ey) || ey < yMin || ey > yMax) {
          started = false;
          continue;
        }
        if (!started) {
          ctx.moveTo(toX(x), toY(ey));
          started = true;
        } else {
          ctx.lineTo(toX(x), toY(ey));
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Euler approximation - connected line segments
      if (visibleSteps.length > 1) {
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(toX(visibleSteps[0].x), toY(visibleSteps[0].y));
        for (let i = 1; i < visibleSteps.length; i++) {
          if (!isFinite(visibleSteps[i].y)) break;
          ctx.lineTo(toX(visibleSteps[i].x), toY(visibleSteps[i].y));
        }
        ctx.stroke();
      }

      // Tangent line segments at each step
      for (let i = 0; i < visibleSteps.length - 1; i++) {
        const s = visibleSteps[i];
        if (!isFinite(s.y) || !isFinite(s.slope)) continue;
        const tangentLen = stepSize * 1.3;
        const tx1 = s.x - tangentLen * 0.15;
        const ty1 = s.y - s.slope * tangentLen * 0.15;
        const tx2 = s.x + tangentLen;
        const ty2 = s.y + s.slope * tangentLen;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(toX(tx1), toY(ty1));
        ctx.lineTo(toX(tx2), toY(ty2));
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Dots at each Euler step
      for (let i = 0; i < visibleSteps.length; i++) {
        const s = visibleSteps[i];
        if (!isFinite(s.y)) break;
        ctx.fillStyle = '#22d3ee';
        ctx.beginPath();
        ctx.arc(toX(s.x), toY(s.y), 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0a0a1a';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Error bars
      for (let i = 0; i < visibleSteps.length; i++) {
        const s = visibleSteps[i];
        if (!isFinite(s.y)) break;
        const exactY = p.exact(s.x);
        if (!isFinite(exactY)) continue;
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.5)';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 2]);
        ctx.beginPath();
        ctx.moveTo(toX(s.x), toY(s.y));
        ctx.lineTo(toX(s.x), toY(exactY));
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Title
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Euler's Method: ${p.formula}  |  h = ${stepSize.toFixed(2)}`, W / 2, 18);

      // Legend
      ctx.font = '10px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillText('--- Exact', W - pad.right - 120, 18);
      ctx.fillStyle = '#22d3ee';
      ctx.fillText('--- Euler', W - pad.right - 55, 18);

      // Error display
      if (visibleSteps.length > 1) {
        const lastVisible = visibleSteps[visibleSteps.length - 1];
        if (isFinite(lastVisible.error)) {
          ctx.fillStyle = '#f87171';
          ctx.font = '11px monospace';
          ctx.textAlign = 'left';
          ctx.fillText(
            `Error at x=${lastVisible.x.toFixed(2)}: ${lastVisible.error.toExponential(3)}`,
            pad.left + 10,
            H - pad.bottom - 8,
          );
        }
      }
    },
    [presetIndex, stepSize, computeEulerSteps],
  );

  // Auto animation
  useEffect(() => {
    if (mode !== 'auto') return;
    const allSteps = computeEulerSteps(stepSize, PRESETS[presetIndex]);
    const totalSteps = allSteps.length;
    let step = 0;
    setIsAnimating(true);

    const animate = () => {
      step++;
      if (step >= totalSteps) {
        draw();
        setIsAnimating(false);
        return;
      }
      draw(step);
      animRef.current = requestAnimationFrame(() => {
        setTimeout(() => {
          animRef.current = requestAnimationFrame(animate);
        }, Math.max(30, 300 - totalSteps * 2));
      });
    };

    draw(1);
    animRef.current = requestAnimationFrame(animate);

    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      setIsAnimating(false);
    };
  }, [mode, presetIndex, stepSize, draw, computeEulerSteps]);

  // Step mode
  useEffect(() => {
    if (mode === 'step') {
      draw(currentStep);
    }
  }, [mode, currentStep, draw]);

  // Initial draw
  useEffect(() => {
    if (mode === 'auto' && !isAnimating) {
      draw();
    }
  }, [draw, mode, isAnimating]);

  const handleNextStep = () => {
    const allSteps = computeEulerSteps(stepSize, PRESETS[presetIndex]);
    setCurrentStep((prev) => Math.min(prev + 1, allSteps.length - 1));
  };

  const handleReset = () => {
    setCurrentStep(0);
  };

  return (
    <div className="bg-card rounded-lg border border-border overflow-hidden">
      <canvas
        ref={canvasRef}
        style={{ width: W, height: H, maxWidth: '100%' }}
        className="w-full"
      />

      <div className="p-4 border-t border-border bg-muted/50 space-y-3">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex-1 min-w-[160px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              ODE Preset
            </label>
            <select
              value={presetIndex}
              onChange={(e) => {
                setPresetIndex(Number(e.target.value));
                setCurrentStep(0);
              }}
              className="w-full px-3 py-2 rounded-lg border border-border bg-card text-foreground text-sm"
            >
              {PRESETS.map((p, i) => (
                <option key={i} value={i}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 min-w-[200px]">
            <label className="block text-sm font-medium text-foreground/80 mb-1">
              Step size h = {stepSize.toFixed(2)}
            </label>
            <RangeInput
              min={0.01}
              max={1.0}
              step={0.01}
              value={stepSize}
              onChange={(e) => {
                setStepSize(Number(e.target.value));
                setCurrentStep(0);
              }}
              className="w-full"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <ToggleButton
            pressed={mode === 'auto'}
            onPressedChange={() => {
              setMode('auto');
              setCurrentStep(0);
            }}
            tone="blue"
            size="default"
          >
            Auto Animate
          </ToggleButton>
          <ToggleButton
            pressed={mode === 'step'}
            onPressedChange={() => {
              setMode('step');
              setCurrentStep(0);
            }}
            tone="blue"
            size="default"
          >
            Step-by-Step
          </ToggleButton>

          {mode === 'step' && (
            <>
              <ActionButton primary size="default" onClick={handleNextStep}>
                Next Step
              </ActionButton>
              <ActionButton onClick={handleReset} size="default">
                Reset
              </ActionButton>
              <span className="text-xs text-muted-foreground font-mono">
                Step {currentStep}
              </span>
            </>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          Euler&apos;s method approximates the solution by following the tangent line at each point.
          Smaller step sizes produce more accurate results. Red bars show the cumulative error.
        </p>
      </div>
    </div>
  );
}
