'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Complex, add, divide } from '@/lib/complex';
import { RangeInput } from '@/components/shared/DemoControls';

/**
 * Joukowsky Airfoil Demo
 */
export function JoukowskyAirfoilDemo() {
  const [centerX, setCenterX] = useState(-0.1);
  const [centerY, setCenterY] = useState(0.1);
  const [radius, setRadius] = useState(1.1);
  const circleCanvasRef = useRef<HTMLCanvasElement>(null);
  const airfoilCanvasRef = useRef<HTMLCanvasElement>(null);

  // Joukowsky transformation: w = z + 1/z
  const joukowsky = (z: Complex): Complex => {
    const oneOverZ = divide({ re: 1, im: 0 }, z);
    return add(z, oneOverZ);
  };

  useEffect(() => {
    drawCircle();
    drawAirfoil();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [centerX, centerY, radius]);

  const drawCircle = () => {
    const canvas = circleCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear
    ctx.fillStyle = document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Draw axes
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.stroke();

    // Draw unit circle (reference)
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, 80, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw the adjustable circle
    ctx.strokeStyle = '#3b82f6';
    ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const cx = width / 2 + centerX * 80;
    const cy = height / 2 - centerY * 80;
    const r = radius * 80;
    ctx.arc(cx, cy, r, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();

    // Mark center
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, 2 * Math.PI);
    ctx.fill();

    // Mark critical points z = ±1
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(width / 2 + 80, height / 2, 5, 0, 2 * Math.PI);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(width / 2 - 80, height / 2, 5, 0, 2 * Math.PI);
    ctx.fill();

    // Labels
    ctx.fillStyle = document.documentElement.classList.contains('dark') ? '#ffffff' : '#000000';
    ctx.font = '12px monospace';
    ctx.fillText('z = 1', width / 2 + 85, height / 2 + 15);
    ctx.fillText('z = -1', width / 2 - 115, height / 2 + 15);
  };

  const drawAirfoil = () => {
    const canvas = airfoilCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Clear
    ctx.fillStyle = document.documentElement.classList.contains('dark') ? '#1f2937' : '#ffffff';
    ctx.fillRect(0, 0, width, height);

    // Draw axes
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.stroke();

    // Transform the circle to airfoil
    const numPoints = 200;
    const airfoilPoints: [number, number][] = [];

    for (let i = 0; i <= numPoints; i++) {
      const theta = (i / numPoints) * 2 * Math.PI;
      // Point on circle in z-plane
      const z: Complex = {
        re: centerX + radius * Math.cos(theta),
        im: centerY + radius * Math.sin(theta),
      };

      // Apply Joukowsky transform
      const w = joukowsky(z);

      // Map to canvas coordinates (scale by 40 instead of 80 for better fit)
      const px = width / 2 + w.re * 40;
      const py = height / 2 - w.im * 40;

      airfoilPoints.push([px, py]);
    }

    // Draw airfoil
    ctx.strokeStyle = '#10b981';
    ctx.fillStyle = 'rgba(16, 185, 129, 0.1)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(airfoilPoints[0][0], airfoilPoints[0][1]);
    for (let i = 1; i < airfoilPoints.length; i++) {
      ctx.lineTo(airfoilPoints[i][0], airfoilPoints[i][1]);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mark trailing edge (image of z=1)
    const trailingEdge = joukowsky({ re: 1, im: 0 });
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(width / 2 + trailingEdge.re * 40, height / 2 - trailingEdge.im * 40, 5, 0, 2 * Math.PI);
    ctx.fill();

    // Labels
    ctx.fillStyle = document.documentElement.classList.contains('dark') ? '#ffffff' : '#000000';
    ctx.font = '12px monospace';
    ctx.fillText(
      'w = ' + trailingEdge.re.toFixed(2),
      width / 2 + trailingEdge.re * 40 + 10,
      height / 2 - trailingEdge.im * 40 + 15
    );
  };

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Title */}
      <div className="mb-6 p-4 bg-primary/10 rounded-lg border border-primary/30">
        <div className="text-lg font-bold text-orange-900 dark:text-orange-100 mb-2">
          Joukowsky Airfoil Transformation: w = z + 1/z
        </div>
        <div className="text-sm text-foreground/80">
          Adjust the circle parameters to change the airfoil shape. The circle must pass through or
          near z = 1 to create a realistic airfoil!
        </div>
      </div>

      {/* Control Sliders */}
      <div className="mb-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Circle Center X: {centerX.toFixed(2)}
          </label>
          <RangeInput
            min={-0.3}
            max={0.1}
            step={0.01}
            value={centerX}
            onChange={(e) => setCenterX(parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="text-xs text-muted-foreground mt-1">
            Controls airfoil thickness
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Circle Center Y: {centerY.toFixed(2)}
          </label>
          <RangeInput
            min={-0.2}
            max={0.3}
            step={0.01}
            value={centerY}
            onChange={(e) => setCenterY(parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="text-xs text-muted-foreground mt-1">
            Controls airfoil camber (curvature)
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-2">
            Circle Radius: {radius.toFixed(2)}
          </label>
          <RangeInput
            min={1.0}
            max={1.3}
            step={0.01}
            value={radius}
            onChange={(e) => setRadius(parseFloat(e.target.value))}
            className="w-full"
          />
          <div className="text-xs text-muted-foreground mt-1">
            Controls airfoil thickness
          </div>
        </div>
      </div>

      {/* Visualizations */}
      <div className="grid md:grid-cols-2 gap-6 mb-6">
        <div>
          <h4 className="text-sm font-semibold text-foreground mb-3">
            Original Circle (z-plane):
          </h4>
          <canvas
            ref={circleCanvasRef}
            width={350}
            height={350}
            className="border border-border rounded-lg bg-card w-full"
          />
          <p className="text-xs text-muted-foreground mt-2 text-center">
            Blue: adjustable circle, Orange: critical points z = ±1
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-foreground mb-3">
            Joukowsky Airfoil (w-plane):
          </h4>
          <canvas
            ref={airfoilCanvasRef}
            width={350}
            height={350}
            className="border border-border rounded-lg bg-card w-full"
          />
          <p className="text-xs text-muted-foreground mt-2 text-center">
            Green: transformed airfoil shape
          </p>
        </div>
      </div>

      {/* How It Works */}
      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-300 dark:border-blue-700">
        <h4 className="text-sm font-semibold text-blue-900 dark:text-blue-100 mb-2">
          How the Transform Works:
        </h4>
        <div className="text-sm text-foreground/80 space-y-2">
          <p>
            <strong>Step 1:</strong> Start with a circle in the z-plane. The circle must have
            radius &gt; 1 and should pass through or near the point z = 1.
          </p>
          <p>
            <strong>Step 2:</strong> Apply w = z + 1/z. This maps:
          </p>
          <ul className="list-disc list-inside ml-4">
            <li>The circle to a closed curve (the airfoil)</li>
            <li>z = 1 to w = 2 (the trailing edge, often a cusp)</li>
            <li>z = -1 to w = -2 (the leading edge)</li>
          </ul>
          <p>
            <strong>Step 3:</strong> The resulting shape looks like an aircraft wing! By adjusting
            the circle&apos;s center and radius, we control the airfoil&apos;s camber (curvature)
            and thickness.
          </p>
        </div>
      </div>

      {/* Historical Context */}
      <div className="mb-6 p-4 bg-yellow-50 dark:bg-yellow-950 rounded-lg border border-yellow-300 dark:border-yellow-700">
        <h4 className="text-sm font-semibold text-yellow-900 dark:text-yellow-100 mb-2">
          Historical Impact:
        </h4>
        <div className="text-sm text-foreground/80 space-y-2">
          <p>
            <strong>Nikolai Joukowsky (1847-1921)</strong> - Russian scientist who developed this
            transformation in the early 1900s.
          </p>
          <p>
            Before computational fluid dynamics, engineers needed analytical solutions. The
            Joukowsky transform allowed them to:
          </p>
          <ol className="list-decimal list-inside ml-4">
            <li>Calculate flow around a circle (easy!)</li>
            <li>Transform to flow around an airfoil (via conformal mapping)</li>
            <li>Compute lift force on wings analytically</li>
          </ol>
          <p>
            This mathematical technique literally helped design the first aircraft wings and
            establish the field of aerodynamics!
          </p>
        </div>
      </div>

      {/* Key Observations */}
      <div className="text-sm text-foreground/80 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold mb-2">Key Observations:</p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>
            <strong>Camber:</strong> Moving the circle center up/down changes the airfoil
            curvature
          </li>
          <li>
            <strong>Thickness:</strong> Moving the center left and enlarging the radius makes
            the airfoil thicker
          </li>
          <li>
            <strong>Cusp:</strong> If the circle passes exactly through z = 1, you get a sharp
            trailing edge
          </li>
          <li>
            <strong>Conformal:</strong> Angles are preserved everywhere except at z = ±1 (critical
            points where w&apos; = 0)
          </li>
          <li>
            <strong>Flow:</strong> Potential flow around the circle maps to potential flow around
            the airfoil, allowing lift calculation!
          </li>
        </ul>
      </div>
    </div>
  );
}
