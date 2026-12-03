'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';

type VisualizationMode = 'pi2' | 'hopf';

/**
 * Crown Jewel Demo: Higher Homotopy Groups Visualizer
 * Mode 1: π₂(S²) — sphere wrapping with winding number
 * Mode 2: Hopf Fibration π₃(S²) = ℤ — stereographic projection of fibers
 */
export function HigherHomotopyVisualizer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const [mode, setMode] = useState<VisualizationMode>('hopf');
  const [windingNumber, setWindingNumber] = useState(1);
  const [rotationAngle, setRotationAngle] = useState(0);
  const [fiberDensity, setFiberDensity] = useState(24);
  const [playing, setPlaying] = useState(true);
  const timeRef = useRef(0);

  const drawPi2 = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const cx = w / 2;
      const cy = h / 2;
      const radius = Math.min(w, h) * 0.3;

      // Background sphere (target S²)
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(244, 63, 94, 0.06)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.3)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label
      ctx.fillStyle = 'rgba(244, 63, 94, 0.5)';
      ctx.font = '14px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('S²', cx, cy - radius - 12);

      const n = windingNumber;
      const absN = Math.abs(n);
      const sign = n >= 0 ? 1 : -1;

      if (n === 0) {
        // Constant map: everything collapses to a point
        const pulseR = 4 + 2 * Math.sin(t * 2);
        ctx.beginPath();
        ctx.arc(cx + radius * 0.5, cy, pulseR, 0, Math.PI * 2);
        ctx.fillStyle = '#e11d48';
        ctx.fill();

        ctx.fillStyle = '#6b7280';
        ctx.font = '13px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('n = 0: constant map (contractible)', cx, cy + radius + 35);
      } else {
        // Draw winding bands
        const bandCount = absN;
        const colors = [
          '#e11d48', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6',
        ];

        for (let i = 0; i < bandCount; i++) {
          const color = colors[i % colors.length];
          const phase = (t * 0.5 * sign) + (i * Math.PI * 2) / bandCount;

          // Draw a band wrapping around the sphere
          ctx.beginPath();
          const segments = 120;
          for (let s = 0; s <= segments; s++) {
            const frac = s / segments;
            const theta = frac * Math.PI * 2 * sign;
            // Create a spiral-like wrapping effect
            const wrapAngle = theta + phase;
            const modulation = 0.15 * Math.sin(wrapAngle * absN);
            const r = radius * (0.85 + modulation);
            const x = cx + r * Math.cos(theta + phase);
            const y = cy + r * Math.sin(theta + phase);
            if (s === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = color;
          ctx.lineWidth = 3;
          ctx.globalAlpha = 0.7;
          ctx.stroke();
          ctx.globalAlpha = 1;

          // Draw arrowhead to show direction
          const arrowFrac = 0.75;
          const arrowTheta = arrowFrac * Math.PI * 2 * sign + phase;
          const arrowR = radius * (0.85 + 0.15 * Math.sin((arrowTheta + phase) * absN));
          const ax = cx + arrowR * Math.cos(arrowTheta + phase);
          const ay = cy + arrowR * Math.sin(arrowTheta + phase);
          const da = 0.05 * sign;
          const ax2 = cx + arrowR * Math.cos(arrowTheta + phase + da);
          const ay2 = cy + arrowR * Math.sin(arrowTheta + phase + da);
          const angle = Math.atan2(ay2 - ay, ax2 - ax);

          ctx.beginPath();
          ctx.moveTo(ax + 8 * Math.cos(angle), ay + 8 * Math.sin(angle));
          ctx.lineTo(
            ax - 6 * Math.cos(angle) + 5 * Math.sin(angle),
            ay - 6 * Math.sin(angle) - 5 * Math.cos(angle)
          );
          ctx.lineTo(
            ax - 6 * Math.cos(angle) - 5 * Math.sin(angle),
            ay - 6 * Math.sin(angle) + 5 * Math.cos(angle)
          );
          ctx.closePath();
          ctx.fillStyle = color;
          ctx.fill();
        }

        ctx.fillStyle = '#6b7280';
        ctx.font = '13px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(
          `n = ${n}: wraps ${absN} time${absN > 1 ? 's' : ''}${sign < 0 ? ' (reversed)' : ''}`,
          cx,
          cy + radius + 35
        );
      }

      // Show the group
      ctx.fillStyle = '#e11d48';
      ctx.font = 'bold 16px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('π₂(S²) = ℤ', cx, h - 20);
    },
    [windingNumber]
  );

  const drawHopf = useCallback(
    (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
      const cx = w / 2;
      const cy = h / 2;
      const maxRadius = Math.min(w, h) * 0.4;
      const angle = rotationAngle + (playing ? t * 0.2 : 0);

      // Draw fibers of the Hopf fibration in stereographic projection
      // Each fiber is a circle in S³, projected to R³, then drawn in 2D cross-section
      // The fibers form nested tori; we draw circles on various tori

      const numFibers = fiberDensity;

      for (let i = 0; i < numFibers; i++) {
        const frac = i / numFibers;
        // Parameter on the base S²: latitude
        const phi = frac * Math.PI;
        // Stereographic projection radius for this latitude
        const stereoR = maxRadius * Math.sin(phi) / (1.001 + Math.cos(phi) * 0.5);

        // Each fiber is a circle; in stereographic projection from S³,
        // fibers at different base points become circles of different radii and centers
        const fiberRadius = maxRadius * 0.08 + stereoR * 0.3;
        const centerDist = stereoR * 0.6;

        // Rotate the fiber center around the axis
        const fiberAngle = frac * Math.PI * 2 + angle;
        const fcx = cx + centerDist * Math.cos(fiberAngle);
        const fcy = cy + centerDist * Math.sin(fiberAngle);

        // Color by position on base S² (hue from latitude)
        const hue = frac * 360;
        const saturation = 70 + 20 * Math.sin(phi);
        const lightness = 50 + 10 * Math.sin(t + i);

        ctx.beginPath();
        // Draw the fiber as an ellipse (perspective effect)
        const tilt = Math.cos(fiberAngle + angle * 0.5) * 0.4;
        ctx.save();
        ctx.translate(fcx, fcy);
        ctx.rotate(fiberAngle * 0.3);
        ctx.scale(1, 0.5 + 0.5 * Math.abs(Math.cos(tilt)));
        ctx.beginPath();
        ctx.arc(0, 0, fiberRadius, 0, Math.PI * 2);
        ctx.restore();

        ctx.strokeStyle = `hsla(${hue}, ${saturation}%, ${lightness}%, 0.7)`;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Light fill
        ctx.save();
        ctx.translate(fcx, fcy);
        ctx.rotate(fiberAngle * 0.3);
        ctx.scale(1, 0.5 + 0.5 * Math.abs(Math.cos(tilt)));
        ctx.beginPath();
        ctx.arc(0, 0, fiberRadius, 0, Math.PI * 2);
        ctx.restore();
        ctx.fillStyle = `hsla(${hue}, ${saturation}%, ${lightness}%, 0.08)`;
        ctx.fill();
      }

      // Draw a few concentric structural circles (the tori outlines)
      for (let k = 1; k <= 3; k++) {
        const r = maxRadius * k * 0.25;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.1)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Central point (north pole fiber = a line through infinity, appears as center)
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#e11d48';
      ctx.fill();

      // Labels
      ctx.fillStyle = '#e11d48';
      ctx.font = 'bold 16px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('π₃(S²) = ℤ', cx, h - 20);

      ctx.fillStyle = '#6b7280';
      ctx.font = '12px system-ui';
      ctx.fillText('Hopf fibration: S¹ → S³ → S²', cx, h - 40);
      ctx.fillText('Each colored circle is a fiber (S¹)', cx, 20);
    },
    [rotationAngle, fiberDensity, playing]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let running = true;

    const draw = () => {
      if (!running) return;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (playing) {
        timeRef.current += 0.016;
      }
      const t = timeRef.current;

      if (mode === 'pi2') {
        drawPi2(ctx, w, h, t);
      } else {
        drawHopf(ctx, w, h, t);
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      running = false;
      cancelAnimationFrame(animRef.current);
    };
  }, [mode, drawPi2, drawHopf, playing]);

  const handleReset = () => {
    timeRef.current = 0;
    setRotationAngle(0);
    setPlaying(true);
  };

  return (
    <div>
      {/* Mode selector */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="flex gap-1">
          <ToggleButton pressed={mode === 'pi2'} onPressedChange={() => setMode('pi2')}>
            &pi;₂(S&sup2;) Wrapping
          </ToggleButton>
          <ToggleButton pressed={mode === 'hopf'} onPressedChange={() => setMode('hopf')}>
            Hopf Fibration
          </ToggleButton>
        </div>

        <ActionButton onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </ActionButton>
        <ActionButton onClick={handleReset} aria-label="Reset">
          <RotateCcw className="w-4 h-4" />
        </ActionButton>
      </div>

      {/* Mode-specific controls */}
      {mode === 'pi2' && (
        <div className="flex items-center gap-3 mb-4">
          <label className="text-xs text-muted-foreground whitespace-nowrap">
            Winding number n:
          </label>
          <RangeInput
            min={-2}
            max={3}
            step={1}
            value={windingNumber}
            onChange={(e) => setWindingNumber(parseInt(e.target.value))}
            className="flex-1"
          />
          <span className="font-mono text-sm text-module w-6 text-center">
            {windingNumber}
          </span>
        </div>
      )}

      {mode === 'hopf' && (
        <div className="space-y-2 mb-4">
          <div className="flex items-center gap-3">
            <label className="text-xs text-muted-foreground whitespace-nowrap w-24">
              Rotation:
            </label>
            <RangeInput
              min={0}
              max={628}
              step={1}
              value={Math.round(rotationAngle * 100)}
              onChange={(e) => setRotationAngle(parseInt(e.target.value) / 100)}
              className="flex-1"
            />
          </div>
          <div className="flex items-center gap-3">
            <label className="text-xs text-muted-foreground whitespace-nowrap w-24">
              Fiber density:
            </label>
            <RangeInput
              min={8}
              max={48}
              step={1}
              value={fiberDensity}
              onChange={(e) => setFiberDensity(parseInt(e.target.value))}
              className="flex-1"
            />
            <span className="font-mono text-sm text-module w-6 text-center">
              {fiberDensity}
            </span>
          </div>
        </div>
      )}

      {/* Canvas */}
      <div className="bg-gradient-to-br from-rose-50 to-pink-50 dark:from-rose-950 dark:to-pink-950 rounded-lg overflow-hidden">
        <canvas
          ref={canvasRef}
          width={560}
          height={420}
          className="w-full"
        />
      </div>

      {/* Description */}
      <div className="mt-3 text-xs text-muted-foreground">
        {mode === 'pi2' ? (
          <p>
            Maps S&sup2; &rarr; S&sup2; are classified by their <strong>degree</strong> n &isin; ℤ.
            Degree n means the map wraps the domain sphere around the target n times.
            This gives &pi;₂(S&sup2;) = ℤ.
          </p>
        ) : (
          <p>
            The <strong>Hopf fibration</strong> maps S&sup3; &rarr; S&sup2; with fiber S&sup1;.
            Every point on S&sup2; has a circle (fiber) above it in S&sup3;. Any two fibers are linked
            once &mdash; an extraordinary topological fact. Here we show the fibers in
            stereographic projection, colored by their base point on S&sup2;.
          </p>
        )}
      </div>
    </div>
  );
}
