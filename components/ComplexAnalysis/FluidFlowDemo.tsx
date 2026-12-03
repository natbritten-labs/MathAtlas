'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Complex, add, divide } from '@/lib/complex';

type FlowType = 'uniform' | 'source' | 'vortex' | 'dipole' | 'around-circle';

interface FlowPattern {
  name: string;
  description: string;
  potential: (z: Complex) => Complex;
  formula: string;
  physicalMeaning: string;
}

const FLOW_PATTERNS: Record<FlowType, FlowPattern> = {
  uniform: {
    name: 'Uniform Flow',
    description: 'Constant velocity flow in the positive x-direction',
    potential: (z) => z, // Ω = z = x + iy
    formula: 'Ω(z) = U·z',
    physicalMeaning:
      'Horizontal streamlines with constant velocity U. Models far-field flow approaching an obstacle.',
  },
  source: {
    name: 'Point Source',
    description: 'Fluid emanating radially from a point',
    potential: (z) => {
      // Ω = (Q/2π)·log(z)
      const r = Math.sqrt(z.re * z.re + z.im * z.im);
      if (r < 0.01) return { re: 0, im: 0 };
      const logR = Math.log(r);
      const theta = Math.atan2(z.im, z.re);
      return { re: 0.5 * logR, im: 0.5 * theta };
    },
    formula: 'Ω(z) = (Q/2π)·log(z)',
    physicalMeaning:
      'Radial outward flow. Q is the strength (volume per time). Streamlines are rays from origin.',
  },
  vortex: {
    name: 'Point Vortex',
    description: 'Circulating flow around a point',
    potential: (z) => {
      // Ω = -(iΓ/2π)·log(z) = (Γ/2π)·(θ - i·log r)
      const r = Math.sqrt(z.re * z.re + z.im * z.im);
      if (r < 0.01) return { re: 0, im: 0 };
      const logR = Math.log(r);
      const theta = Math.atan2(z.im, z.re);
      // Multiply log z = log r + iθ by -i: (a+ib)·(-i) = b - ia
      return { re: 0.5 * theta, im: -0.5 * logR };
    },
    formula: 'Ω(z) = -(iΓ/2π)·log(z)',
    physicalMeaning:
      'Circular flow. Γ is circulation strength. Streamlines are concentric circles. Models tornadoes, whirlpools.',
  },
  dipole: {
    name: 'Dipole',
    description: 'Source + sink at infinitesimally close points',
    potential: (z) => {
      // Ω = μ/z where μ is dipole strength
      return divide({ re: 0.5, im: 0 }, z);
    },
    formula: 'Ω(z) = μ/z',
    physicalMeaning:
      'Flow pattern from a source-sink pair as separation → 0. Creates characteristic kidney-shaped streamlines.',
  },
  'around-circle': {
    name: 'Flow Around Circle',
    description: 'Uniform flow past a circular obstacle',
    potential: (z) => {
      // Ω = U(z + R²/z) where R = radius of circle
      const R = 1.0;
      const R2overZ = divide({ re: R * R, im: 0 }, z);
      return add(z, R2overZ);
    },
    formula: 'Ω(z) = U(z + R²/z)',
    physicalMeaning:
      'Uniform flow + dipole = flow around a cylinder. Shows how fluid navigates around obstacles. No flow through the circle!',
  },
};

/**
 * Fluid Flow Demo
 */
export function FluidFlowDemo() {
  const [selectedFlow, setSelectedFlow] = useState<FlowType>('uniform');
  const [showStreamlines, setShowStreamlines] = useState(true);
  const [showEquipotential, setShowEquipotential] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const flow = FLOW_PATTERNS[selectedFlow];

  useEffect(() => {
    drawFlowField();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFlow, showStreamlines, showEquipotential]);

  const drawFlowField = () => {
    const canvas = canvasRef.current;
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

    // Draw obstacle (circle) for around-circle flow
    if (selectedFlow === 'around-circle') {
      ctx.strokeStyle = '#6b7280';
      ctx.fillStyle = '#e5e7eb';
      if (document.documentElement.classList.contains('dark')) {
        ctx.fillStyle = '#374151';
      }
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, 80, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }

    // Draw streamlines (ψ = constant)
    if (showStreamlines) {
      const streamlineColor = document.documentElement.classList.contains('dark')
        ? '#3b82f6'
        : '#2563eb';
      ctx.strokeStyle = streamlineColor;
      ctx.fillStyle = streamlineColor;
      ctx.lineWidth = 1.5;

      const numLines = 12;
      for (let i = -numLines / 2; i <= numLines / 2; i++) {
        if (i === 0 && selectedFlow === 'around-circle') continue; // Skip centerline for circle
        drawLevelCurve(ctx, flow.potential, 'imag', i * 0.3, width, height);
      }
    }

    // Draw equipotential lines (φ = constant)
    if (showEquipotential) {
      const equipotentialColor = document.documentElement.classList.contains('dark')
        ? '#ec4899'
        : '#db2777';
      ctx.strokeStyle = equipotentialColor;
      ctx.fillStyle = equipotentialColor;
      ctx.lineWidth = 1.5;

      const numLines = 12;
      for (let i = -numLines / 2; i <= numLines / 2; i++) {
        drawLevelCurve(ctx, flow.potential, 'real', i * 0.3, width, height);
      }
    }
  };

  return (
    <div className="bg-card rounded-xl p-6 border border-border">
      {/* Flow Pattern Selector */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground/80 mb-2">
          Choose a flow pattern:
        </label>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          {(Object.keys(FLOW_PATTERNS) as FlowType[]).map((key) => {
            const f = FLOW_PATTERNS[key];
            return (
              <button
                key={key}
                onClick={() => setSelectedFlow(key)}
                className={`p-3 rounded-lg border-2 transition-all text-left ${
                  selectedFlow === key
                    ? 'border-blue-500 bg-blue-50 dark:bg-blue-950'
                    : 'border-border bg-card hover:border-blue-300'
                }`}
              >
                <div className="font-bold text-sm text-foreground">{f.name}</div>
                <div className="text-xs text-muted-foreground mt-1">
                  {f.description}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Flow Info */}
      <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg border border-blue-200 dark:border-blue-800">
        <div className="text-lg font-bold text-blue-900 dark:text-blue-100 mb-2">
          {flow.name}
        </div>
        <div className="font-mono text-sm text-foreground/80 mb-2">
          {flow.formula}
        </div>
        <div className="text-sm text-foreground/80">{flow.physicalMeaning}</div>
      </div>

      {/* Display Options */}
      <div className="mb-6 flex gap-4">
        <label className="flex items-center">
          <input
            type="checkbox"
            checked={showStreamlines}
            onChange={(e) => setShowStreamlines(e.target.checked)}
            className="mr-2"
          />
          <span className="text-sm text-foreground/80">
            Show Streamlines (ψ = const, blue)
          </span>
        </label>
        <label className="flex items-center">
          <input
            type="checkbox"
            checked={showEquipotential}
            onChange={(e) => setShowEquipotential(e.target.checked)}
            className="mr-2"
          />
          <span className="text-sm text-foreground/80">
            Show Equipotential (φ = const, pink)
          </span>
        </label>
      </div>

      {/* Canvas */}
      <div className="mb-6">
        <h4 className="text-sm font-semibold text-foreground mb-3">
          Flow Field Visualization:
        </h4>
        <div className="flex justify-center">
          <canvas
            ref={canvasRef}
            width={500}
            height={500}
            className="border border-border rounded-lg bg-card"
          />
        </div>
        <p className="text-xs text-muted-foreground mt-3 text-center">
          Blue: streamlines (flow paths), Pink: equipotential lines. Notice they&apos;re always
          perpendicular!
        </p>
      </div>

      {/* Key Concepts */}
      <div className="text-sm text-foreground/80 bg-muted/50 rounded-lg p-4">
        <p className="font-semibold mb-2">Fluid Dynamics Key Points:</p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>
            <strong>Complex potential</strong> Ω(z) = φ + iψ encodes both velocity potential and
            stream function
          </li>
          <li>
            <strong>Velocity field</strong>: u + iv = conj(dΩ/dz), since dΩ/dz = ∂φ/∂x − i∂φ/∂y = u − iv
          </li>
          <li>
            <strong>Streamlines</strong> (ψ = constant) show particle trajectories - fluid flows
            along these curves
          </li>
          <li>
            <strong>Equipotential lines</strong> (φ = constant) are perpendicular to streamlines
            (Cauchy-Riemann!)
          </li>
          <li>
            <strong>No penetration</strong>: For flow around obstacles, the boundary must be a
            streamline (ψ = const)
          </li>
          <li>
            <strong>Bernoulli&apos;s principle</strong>: Faster flow (higher velocity) = lower
            pressure. This creates lift on wings!
          </li>
        </ul>
      </div>
    </div>
  );
}

/**
 * Helper function to draw level curves of either real or imaginary part
 */
function drawLevelCurve(
  ctx: CanvasRenderingContext2D,
  potential: (z: Complex) => Complex,
  part: 'real' | 'imag',
  levelValue: number,
  width: number,
  height: number
) {
  // Use contour tracing - simplified version
  const points: [number, number][] = [];

  // Sample on a grid and find points close to the level
  const gridSize = 100;
  for (let i = 0; i < gridSize; i++) {
    for (let j = 0; j < gridSize; j++) {
      const x = (i / gridSize - 0.5) * 4; // -2 to 2
      const y = (j / gridSize - 0.5) * 4;
      const z = { re: x, im: y };
      const omega = potential(z);

      if (!isFinite(omega.re) || !isFinite(omega.im)) continue;

      const value = part === 'real' ? omega.re : omega.im;
      if (Math.abs(value - levelValue) < 0.05) {
        const px = width / 2 + (x / 4) * width / 2;
        const py = height / 2 - (y / 4) * height / 2;
        points.push([px, py]);
      }
    }
  }

  // Draw points
  ctx.beginPath();
  points.forEach(([px, py]) => {
    ctx.fillRect(px, py, 2, 2);
  });
}
