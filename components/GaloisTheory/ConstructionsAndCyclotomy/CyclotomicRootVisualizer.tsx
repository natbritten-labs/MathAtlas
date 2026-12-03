'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  nthRootsOfUnity,
  unitGroup,
  applyAutomorphismToRoots,
  cyclotomicToString,
  minimalPolynomialOfKthRoot,
  type ComplexPoint,
} from '@/lib/galois/cyclotomic';
import { eulerTotient } from '@/lib/galois/fields';
import { ToggleButton } from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { fillMathText } from '@/lib/math-text';

const CANVAS_SIZE = 360;
const CENTER = CANVAS_SIZE / 2;
const RADIUS = 130;

function rootToCanvas(root: ComplexPoint): { cx: number; cy: number } {
  return {
    cx: CENTER + root.re * RADIUS,
    cy: CENTER - root.im * RADIUS,
  };
}

export function CyclotomicRootVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);

  const [n, setN] = useState(5);
  const [selectedRoot, setSelectedRoot] = useState<number | null>(null);
  const [autK, setAutK] = useState<number | null>(null);
  const [animProgress, setAnimProgress] = useState(1); // 0..1, 1 = done

  const roots = nthRootsOfUnity(n);
  const units = unitGroup(n);
  const phi = eulerTotient(n);
  const polyStr = cyclotomicToString(n);

  // Current displayed positions (possibly mid-animation)
  const [displayRoots, setDisplayRoots] = useState<ComplexPoint[]>(roots);

  // When n changes, reset
  useEffect(() => {
    const newRoots = nthRootsOfUnity(n);
    setDisplayRoots(newRoots);
    setSelectedRoot(null);
    setAutK(null);
    setAnimProgress(1);
  }, [n]);

  // Animate automorphism
  const animateAutomorphism = useCallback(
    (k: number) => {
      setAutK(k);
      const source = nthRootsOfUnity(n);
      const target = applyAutomorphismToRoots(source, k);

      const startTime = performance.now();
      const duration = 600;

      cancelAnimationFrame(animRef.current);

      function step(now: number) {
        const t = Math.min(1, (now - startTime) / duration);
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

        const interpolated = source.map((s, i) => ({
          re: s.re + (target[i].re - s.re) * ease,
          im: s.im + (target[i].im - s.im) * ease,
        }));

        setDisplayRoots(interpolated);
        setAnimProgress(t);

        if (t < 1) {
          animRef.current = requestAnimationFrame(step);
        }
      }

      animRef.current = requestAnimationFrame(step);
    },
    [n]
  );

  // Draw
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = CANVAS_SIZE * dpr;
    canvas.height = CANVAS_SIZE * dpr;
    ctx.scale(dpr, dpr);

    const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    ctx.fillStyle = isDark ? '#1f2937' : '#ffffff';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Unit circle
    ctx.beginPath();
    ctx.arc(CENTER, CENTER, RADIUS, 0, Math.PI * 2);
    ctx.strokeStyle = isDark ? '#374151' : '#e5e7eb';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Axes
    ctx.strokeStyle = isDark ? '#4b5563' : '#d1d5db';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(0, CENTER);
    ctx.lineTo(CANVAS_SIZE, CENTER);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(CENTER, 0);
    ctx.lineTo(CENTER, CANVAS_SIZE);
    ctx.stroke();

    // Connect roots with polygon edges
    ctx.beginPath();
    for (let i = 0; i <= displayRoots.length; i++) {
      const root = displayRoots[i % displayRoots.length];
      const { cx, cy } = rootToCanvas(root);
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    }
    ctx.closePath();
    ctx.strokeStyle = isDark ? '#a78bfa' : '#8b5cf6';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Draw roots
    displayRoots.forEach((root, i) => {
      const { cx, cy } = rootToCanvas(root);

      const isSelected = selectedRoot === i;
      const isPrimitive = units.includes(i) || i === 0;

      ctx.beginPath();
      ctx.arc(cx, cy, isSelected ? 7 : 5, 0, Math.PI * 2);

      if (isSelected) {
        ctx.fillStyle = isDark ? '#fbbf24' : '#f59e0b';
      } else if (i === 0) {
        ctx.fillStyle = isDark ? '#e9d5ff' : '#6b21a8';
      } else if (isPrimitive) {
        ctx.fillStyle = isDark ? '#c084fc' : '#9333ea';
      } else {
        ctx.fillStyle = isDark ? '#6b7280' : '#9ca3af';
      }
      ctx.fill();

      // Label
      ctx.font = '10px ui-monospace, monospace';
      ctx.fillStyle = isDark ? '#d1d5db' : '#374151';
      ctx.textAlign = 'center';
      const labelY = cy < CENTER ? cy - 12 : cy + 16;
      if (i === 0) {
        ctx.fillText('1', cx, labelY);
      } else if (n <= 8) {
        fillMathText(ctx, `z^${i}`, cx + (cx < CENTER ? -12 : 12), labelY);
      }
    });
  }, [displayRoots, selectedRoot, n, units]);

  useEffect(() => {
    draw();
  }, [draw]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    // Check proximity to each root
    const originalRoots = nthRootsOfUnity(n);
    for (let i = 0; i < originalRoots.length; i++) {
      const { cx, cy } = rootToCanvas(originalRoots[i]);
      if (Math.hypot(mx - cx, my - cy) < 12) {
        setSelectedRoot(i);
        return;
      }
    }
    setSelectedRoot(null);
  };

  const selectedMinPoly = selectedRoot !== null
    ? minimalPolynomialOfKthRoot(n, selectedRoot)
    : null;

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border">
        <h3 className="text-sm font-semibold text-module mb-1">
          Cyclotomic Root Visualizer
        </h3>
        <p className="text-xs text-muted-foreground">
          Explore nth roots of unity and their Galois automorphisms on the unit circle.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row">
        {/* Canvas */}
        <div className="flex-1 p-3 flex justify-center">
          <canvas
            ref={canvasRef}
            className="rounded-lg cursor-pointer border border-border"
            style={{ width: CANVAS_SIZE, height: CANVAS_SIZE, maxWidth: '100%' }}
            onClick={handleCanvasClick}
          />
        </div>

        {/* Controls panel */}
        <div className="lg:w-64 p-3 border-t lg:border-t-0 lg:border-l border-border space-y-4">
          {/* n selector */}
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Select n
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Array.from({ length: 10 }, (_, i) => i + 3).map((val) => (
                <button
                  key={val}
                  onClick={() => setN(val)}
                  className={`w-8 h-8 text-xs rounded-lg transition-colors ${
                    val === n
                      ? 'bg-primary/10 text-module font-bold'
                      : 'bg-secondary text-muted-foreground hover:bg-secondary/80'
                  }`}
                >
                  {val}
                </button>
              ))}
            </div>
          </div>

          {/* Cyclotomic polynomial */}
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
              Cyclotomic Polynomial
            </div>
            <div className="px-3 py-2 rounded-lg bg-muted/50 text-xs font-mono text-foreground/80">
              Φ<sub>{n}</sub>(x) = <MathText>{polyStr}</MathText>
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              deg = φ({n}) = {phi}
            </div>
          </div>

          {/* Galois group */}
          <div>
            <div className="text-xs font-semibold text-muted-foreground tracking-wide mb-1">
              Gal(Q(ζ<sub>{n}</sub>)/Q) = (Z/{n}Z)*
            </div>
            <div className="px-3 py-2 rounded-lg bg-primary/10 text-xs font-mono text-module">
              {'{'}
              {units.join(', ')}
              {'}'} (order {phi})
            </div>
          </div>

          {/* Automorphism action */}
          <div>
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Apply Automorphism
            </div>
            <div className="flex flex-wrap gap-1.5">
              {units.map((k) => (
                <ToggleButton
                  pressed={autK === k && animProgress >= 1}
                  onPressedChange={() => animateAutomorphism(k)}
                  key={k}
                >
                  <span>σ<sub>{k}</sub></span>
                </ToggleButton>
              ))}
            </div>
            {autK !== null && (
              <div className="mt-2 text-xs text-muted-foreground">
                σ<sub>{autK}</sub>: ζ<sub>{n}</sub> → ζ<sub>{n}</sub><sup>{autK}</sup>
              </div>
            )}
          </div>

          {/* Selected root info */}
          {selectedRoot !== null && selectedMinPoly && (
            <div>
              <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                Selected Root
              </div>
              <div className="px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-xs space-y-1">
                <div className="font-mono text-amber-700 dark:text-amber-300">
                  ζ<sub>{n}</sub><sup>{selectedRoot}</sup>
                  {selectedRoot === 0 ? ' = 1' : ''}
                </div>
                <div className="text-muted-foreground">
                  Primitive {selectedMinPoly.order}th root
                </div>
                <div className="font-mono text-foreground/80">
                  Min poly: <MathText>{selectedMinPoly.latex}</MathText>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
