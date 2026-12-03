'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface EquilibriumPoint {
  label: string;
  x: number;
  y: number;
  jacobian: [[number, number], [number, number]];
  eigenvalues: { real1: number; imag1: number; real2: number; imag2: number };
  classification: string;
}

const EQUILIBRIA: EquilibriumPoint[] = [
  {
    label: '(0, 0)',
    x: 0,
    y: 0,
    jacobian: [
      [1, 0],
      [0, -1],
    ],
    eigenvalues: { real1: 1, imag1: 0, real2: -1, imag2: 0 },
    classification: 'Saddle point',
  },
  {
    label: '(1, 1)',
    x: 1,
    y: 1,
    jacobian: [
      [0, -1],
      [1, 0],
    ],
    eigenvalues: { real1: 0, imag1: 1, real2: 0, imag2: -1 },
    classification: 'Center (linearization)',
  },
];

const CANVAS_SIZE = 350;
const NUM_TRAJECTORIES = 12;

// System: dx/dt = x - xy, dy/dt = -y + xy
function systemF(x: number, y: number): [number, number] {
  return [x - x * y, -y + x * y];
}

function rk4Step(
  x: number,
  y: number,
  dt: number,
  f: (x: number, y: number) => [number, number]
): [number, number] {
  const [k1x, k1y] = f(x, y);
  const [k2x, k2y] = f(x + 0.5 * dt * k1x, y + 0.5 * dt * k1y);
  const [k3x, k3y] = f(x + 0.5 * dt * k2x, y + 0.5 * dt * k2y);
  const [k4x, k4y] = f(x + dt * k3x, y + dt * k3y);
  return [
    x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x),
    y + (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y),
  ];
}

export function LinearizationDemo() {
  const nonlinearCanvasRef = useRef<HTMLCanvasElement>(null);
  const linearCanvasRef = useRef<HTMLCanvasElement>(null);
  const [eqIndex, setEqIndex] = useState(1);

  const eq = EQUILIBRIA[eqIndex];

  const drawPhasePortrait = useCallback(
    (
      canvas: HTMLCanvasElement,
      f: (x: number, y: number) => [number, number],
      centerX: number,
      centerY: number,
      viewRadius: number,
      title: string,
      isLinear: boolean
    ) => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = CANVAS_SIZE;
      const h = CANVAS_SIZE;
      const pad = 40;

      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, w, h);

      const toPixelX = (x: number) =>
        pad + ((x - (centerX - viewRadius)) / (2 * viewRadius)) * (w - 2 * pad);
      const toPixelY = (y: number) =>
        h -
        pad -
        ((y - (centerY - viewRadius)) / (2 * viewRadius)) * (h - 2 * pad);

      // Grid
      ctx.strokeStyle = 'rgba(100, 150, 200, 0.1)';
      ctx.lineWidth = 1;
      const gridStep = viewRadius / 2;
      for (
        let v = centerX - viewRadius;
        v <= centerX + viewRadius;
        v += gridStep
      ) {
        const px = toPixelX(v);
        ctx.beginPath();
        ctx.moveTo(px, pad);
        ctx.lineTo(px, h - pad);
        ctx.stroke();
      }
      for (
        let v = centerY - viewRadius;
        v <= centerY + viewRadius;
        v += gridStep
      ) {
        const py = toPixelY(v);
        ctx.beginPath();
        ctx.moveTo(pad, py);
        ctx.lineTo(w - pad, py);
        ctx.stroke();
      }

      // Axes
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
      ctx.lineWidth = 1;
      // Vertical axis at centerX
      const axX = toPixelX(centerX);
      if (axX > pad && axX < w - pad) {
        ctx.beginPath();
        ctx.moveTo(axX, pad);
        ctx.lineTo(axX, h - pad);
        ctx.stroke();
      }
      const axY = toPixelY(centerY);
      if (axY > pad && axY < h - pad) {
        ctx.beginPath();
        ctx.moveTo(pad, axY);
        ctx.lineTo(w - pad, axY);
        ctx.stroke();
      }

      // Title
      ctx.fillStyle = '#7dd3fc';
      ctx.font = '12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(title, w / 2, 18);

      // Direction field (sparse arrows)
      const arrowGridCount = 14;
      for (let i = 0; i <= arrowGridCount; i++) {
        for (let j = 0; j <= arrowGridCount; j++) {
          const x =
            centerX -
            viewRadius +
            (2 * viewRadius * i) / arrowGridCount;
          const y =
            centerY -
            viewRadius +
            (2 * viewRadius * j) / arrowGridCount;
          const [dx, dy] = f(x, y);
          const mag = Math.sqrt(dx * dx + dy * dy);
          if (mag < 1e-8) continue;

          const scale = Math.min(viewRadius / (arrowGridCount * 1.5), (viewRadius * 0.06) / mag);
          const px = toPixelX(x);
          const py = toPixelY(y);
          const ex = toPixelX(x + dx * scale);
          const ey = toPixelY(y + dy * scale);

          ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(ex, ey);
          ctx.stroke();
        }
      }

      // Trajectories
      const trajectories: [number, number][][] = [];
      for (let t = 0; t < NUM_TRAJECTORIES; t++) {
        const angle = (2 * Math.PI * t) / NUM_TRAJECTORIES;
        const r0 = viewRadius * 0.3;
        const startX = centerX + r0 * Math.cos(angle);
        const startY = centerY + r0 * Math.sin(angle);

        const points: [number, number][] = [[startX, startY]];
        let cx = startX;
        let cy = startY;
        const dt = 0.01;
        const steps = 600;

        for (let s = 0; s < steps; s++) {
          [cx, cy] = rk4Step(cx, cy, dt, f);
          // Stop if diverges too far
          if (
            Math.abs(cx - centerX) > viewRadius * 3 ||
            Math.abs(cy - centerY) > viewRadius * 3
          )
            break;
          points.push([cx, cy]);
        }
        trajectories.push(points);
      }

      // Draw trajectories
      const colors = [
        '#38bdf8',
        '#22d3ee',
        '#06b6d4',
        '#0ea5e9',
        '#67e8f9',
        '#a5f3fc',
        '#38bdf8',
        '#22d3ee',
        '#06b6d4',
        '#0ea5e9',
        '#67e8f9',
        '#a5f3fc',
      ];

      trajectories.forEach((points, idx) => {
        if (points.length < 2) return;
        ctx.strokeStyle = colors[idx % colors.length];
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.moveTo(toPixelX(points[0][0]), toPixelY(points[0][1]));
        for (let i = 1; i < points.length; i++) {
          ctx.lineTo(toPixelX(points[i][0]), toPixelY(points[i][1]));
        }
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Arrowhead at midpoint
        const midIdx = Math.min(Math.floor(points.length * 0.3), points.length - 2);
        const px1 = toPixelX(points[midIdx][0]);
        const py1 = toPixelY(points[midIdx][1]);
        const px2 = toPixelX(points[midIdx + 1][0]);
        const py2 = toPixelY(points[midIdx + 1][1]);
        const adx = px2 - px1;
        const ady = py2 - py1;
        const aMag = Math.sqrt(adx * adx + ady * ady);
        if (aMag > 1) {
          const nx = adx / aMag;
          const ny = ady / aMag;
          ctx.fillStyle = colors[idx % colors.length];
          ctx.beginPath();
          ctx.moveTo(px2, py2);
          ctx.lineTo(px2 - nx * 6 + ny * 3, py2 - ny * 6 - nx * 3);
          ctx.lineTo(px2 - nx * 6 - ny * 3, py2 - ny * 6 + nx * 3);
          ctx.closePath();
          ctx.fill();
        }
      });

      // Equilibrium point
      ctx.fillStyle = isLinear ? '#fbbf24' : '#f472b6';
      ctx.shadowColor = isLinear ? '#fbbf24' : '#f472b6';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(toPixelX(centerX), toPixelY(centerY), 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Axis labels
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('x', w / 2, h - 8);
      ctx.save();
      ctx.translate(12, h / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.fillText('y', 0, 0);
      ctx.restore();
    },
    []
  );

  useEffect(() => {
    const nlCanvas = nonlinearCanvasRef.current;
    const lCanvas = linearCanvasRef.current;
    if (!nlCanvas || !lCanvas) return;

    // Nonlinear system
    const viewRadius = eqIndex === 0 ? 1.5 : 1.5;
    drawPhasePortrait(
      nlCanvas,
      systemF,
      eq.x,
      eq.y,
      viewRadius,
      'Nonlinear System',
      false
    );

    // Linearized system around equilibrium
    const J = eq.jacobian;
    const linearF = (x: number, y: number): [number, number] => {
      const dx = x - eq.x;
      const dy = y - eq.y;
      return [
        J[0][0] * dx + J[0][1] * dy,
        J[1][0] * dx + J[1][1] * dy,
      ];
    };
    // Return to absolute coords
    const linearFAbsolute = (x: number, y: number): [number, number] => {
      const [ddx, ddy] = linearF(x, y);
      return [ddx, ddy];
    };

    drawPhasePortrait(
      lCanvas,
      linearFAbsolute,
      eq.x,
      eq.y,
      viewRadius,
      'Linearized System',
      true
    );
  }, [eq, eqIndex, drawPhasePortrait]);

  const formatEigenvalue = (re: number, im: number): string => {
    if (Math.abs(im) < 1e-10) return re.toFixed(2);
    if (Math.abs(re) < 1e-10) return `${im > 0 ? '' : '-'}${Math.abs(im).toFixed(2)}i`;
    return `${re.toFixed(2)} ${im > 0 ? '+' : '-'} ${Math.abs(im).toFixed(2)}i`;
  };

  return (
    <div>
      <div className="flex flex-col md:flex-row justify-center gap-4 mb-4">
        <canvas
          ref={nonlinearCanvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          className="rounded-lg border border-gray-700 max-w-full"
          style={{ maxWidth: CANVAS_SIZE }}
        />
        <canvas
          ref={linearCanvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          className="rounded-lg border border-gray-700 max-w-full"
          style={{ maxWidth: CANVAS_SIZE }}
        />
      </div>

      <div className="rounded-lg border border-gray-700 bg-gray-900/50 p-4 space-y-4">
        <div>
          <p className="text-sm text-gray-300 mb-2">
            <span className="text-sky-400 font-medium">System:</span>{' '}
            <span className="font-mono">
              dx/dt = x - xy, &nbsp; dy/dt = -y + xy
            </span>
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Select Equilibrium Point
          </label>
          <div className="flex gap-2">
            {EQUILIBRIA.map((ep, i) => (
              <ToggleButton
                pressed={i === eqIndex}
                onPressedChange={() => setEqIndex(i)}
                tone="blue"
                size="default"
                key={i}
                className="font-mono"
              >
                {ep.label}
              </ToggleButton>
            ))}
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-gray-800/60 rounded-lg p-3">
            <h4 className="text-sm font-medium text-cyan-400 mb-2">
              Jacobian at {eq.label}
            </h4>
            <div className="font-mono text-sm text-gray-200 leading-relaxed">
              <div className="flex items-center gap-1">
                <span className="text-gray-500">J = </span>
                <span className="border-l-2 border-gray-500 pl-2">
                  {eq.jacobian[0][0].toFixed(1)} &nbsp;{' '}
                  {eq.jacobian[0][1].toFixed(1)}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-gray-500">&nbsp;&nbsp;&nbsp;&nbsp;</span>
                <span className="border-l-2 border-gray-500 pl-2">
                  {eq.jacobian[1][0].toFixed(1)} &nbsp;{' '}
                  {eq.jacobian[1][1].toFixed(1)}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-gray-800/60 rounded-lg p-3">
            <h4 className="text-sm font-medium text-cyan-400 mb-2">
              Eigenvalues
            </h4>
            <div className="font-mono text-sm text-gray-200 space-y-1">
              <div>
                λ<sub>1</sub> = {formatEigenvalue(eq.eigenvalues.real1, eq.eigenvalues.imag1)}
              </div>
              <div>
                λ<sub>2</sub> = {formatEigenvalue(eq.eigenvalues.real2, eq.eigenvalues.imag2)}
              </div>
            </div>
            <p className="text-xs text-sky-400 mt-2 font-medium">
              {eq.classification}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
