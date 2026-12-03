'use client';

import React, { useRef, useEffect, useState, useCallback } from 'react';
import type { UpperHalfPlanePoint } from '@/lib/hyperbolic-geometry';
import { ActionButton, RangeInput } from '@/components/shared/DemoControls';

const WIDTH = 700;
const HEIGHT = 450;

const VIEW_X_MIN = -6;
const VIEW_X_MAX = 6;
const VIEW_Y_MAX = 6;

function toCanvas(p: UpperHalfPlanePoint): [number, number] {
  const px = ((p.x - VIEW_X_MIN) / (VIEW_X_MAX - VIEW_X_MIN)) * WIDTH;
  const py = HEIGHT - (p.y / VIEW_Y_MAX) * HEIGHT;
  return [px, py];
}

/** Apply PSL(2,R) Mobius transform T(z) = (az+b)/(cz+d) to a complex number (x, y). */
function applyPSL2R(
  a: number,
  b: number,
  c: number,
  d: number,
  z: UpperHalfPlanePoint,
): UpperHalfPlanePoint {
  // T(z) = (a(x+iy)+b) / (c(x+iy)+d)
  // Numerator: (ax+b) + i(ay)
  // Denominator: (cx+d) + i(cy)
  const numRe = a * z.x + b;
  const numIm = a * z.y;
  const denRe = c * z.x + d;
  const denIm = c * z.y;
  const denAbs2 = denRe * denRe + denIm * denIm;

  if (denAbs2 < 1e-12) {
    return { x: 1e6, y: 1e6 };
  }

  return {
    x: (numRe * denRe + numIm * denIm) / denAbs2,
    y: (numIm * denRe - numRe * denIm) / denAbs2,
  };
}

/** Classify PSL(2,R) element by trace. */
function classifySL2R(
  a: number,
  b: number,
  c: number,
  d: number,
): {
  type: 'elliptic' | 'parabolic' | 'hyperbolic';
  trace: number;
  fixedPoints: { x: number; y: number }[];
} {
  const tr = a + d;
  const absTr = Math.abs(tr);

  // Fixed points: solve (az+b)/(cz+d) = z => cz^2 + (d-a)z - b = 0
  const fixedPoints: { x: number; y: number }[] = [];

  if (Math.abs(c) < 1e-10) {
    // c ~ 0: (a-d)z + b = 0 => z = -b/(a-d)
    if (Math.abs(a - d) > 1e-10) {
      const fx = -b / (a - d);
      fixedPoints.push({ x: fx, y: 0 }); // on the real axis (boundary)
    }
  } else {
    const disc = (d - a) * (d - a) + 4 * b * c;
    if (disc >= 0) {
      const sqrtDisc = Math.sqrt(disc);
      const z1 = (-(d - a) + sqrtDisc) / (2 * c);
      const z2 = (-(d - a) - sqrtDisc) / (2 * c);
      fixedPoints.push({ x: z1, y: 0 });
      if (Math.abs(z1 - z2) > 1e-10) {
        fixedPoints.push({ x: z2, y: 0 });
      }
    } else {
      // Complex fixed points: one in UHP, one in LHP
      const realPart = -(d - a) / (2 * c);
      const imagPart = Math.sqrt(-disc) / (2 * Math.abs(c));
      fixedPoints.push({ x: realPart, y: imagPart });
    }
  }

  if (absTr < 2 - 1e-6) {
    return { type: 'elliptic', trace: tr, fixedPoints };
  } else if (absTr > 2 + 1e-6) {
    return { type: 'hyperbolic', trace: tr, fixedPoints };
  } else {
    return { type: 'parabolic', trace: tr, fixedPoints };
  }
}

export function PSL2RTransformExplorer() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [paramA, setParamA] = useState(1.0);
  const [paramB, setParamB] = useState(0.0);
  const [paramC, setParamC] = useState(0.0);
  const [, setParamD] = useState(1.0);

  // Enforce ad - bc = 1 by adjusting d when a, b, c change
  const enforceDetOne = useCallback(
    (a: number, b: number, c: number): number => {
      if (Math.abs(a) < 1e-10) {
        // a ~ 0: ad - bc = 1 => -bc = 1
        // Not solvable for d; keep d and adjust b instead
        return 1;
      }
      return (1 + b * c) / a;
    },
    [],
  );

  const dComputed = enforceDetOne(paramA, paramB, paramC);
  const det = paramA * dComputed - paramB * paramC;

  const classification = classifySL2R(paramA, paramB, paramC, dComputed);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const a = paramA;
    const b = paramB;
    const c = paramC;
    const d = dComputed;

    // --- Background ---
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // --- x-axis boundary ---
    const [, boundaryY] = toCanvas({ x: 0, y: 0 });
    ctx.strokeStyle = '#818cf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, boundaryY);
    ctx.lineTo(WIDTH, boundaryY);
    ctx.stroke();

    // --- Draw original pattern (faint) ---
    ctx.globalAlpha = 0.2;

    // Vertical geodesics
    for (let xv = Math.ceil(VIEW_X_MIN); xv <= VIEW_X_MAX; xv++) {
      const [gx] = toCanvas({ x: xv, y: 0 });
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, boundaryY);
      ctx.stroke();
    }

    // Semicircular geodesics
    const semicircleRadii = [0.5, 1, 1.5, 2, 3];
    const semicircleCenters = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
    semicircleCenters.forEach((xc) => {
      semicircleRadii.forEach((r) => {
        const [ccx] = toCanvas({ x: xc, y: 0 });
        const rPx = (r / (VIEW_X_MAX - VIEW_X_MIN)) * WIDTH;
        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(ccx, boundaryY, rPx, -Math.PI, 0, false);
        ctx.stroke();
      });
    });
    ctx.globalAlpha = 1.0;

    // --- Draw transformed pattern ---
    const isIdentity =
      Math.abs(a - 1) < 0.01 &&
      Math.abs(b) < 0.01 &&
      Math.abs(c) < 0.01 &&
      Math.abs(d - 1) < 0.01;

    if (!isIdentity) {
      // Transform vertical geodesics
      for (let xv = Math.ceil(VIEW_X_MIN); xv <= VIEW_X_MAX; xv++) {
        drawTransformedVerticalGeodesic(ctx, xv, a, b, c, d);
      }

      // Transform semicircular geodesics
      semicircleCenters.forEach((xc) => {
        semicircleRadii.forEach((r) => {
          drawTransformedSemicircle(ctx, xc, r, a, b, c, d);
        });
      });
    }

    // --- Fixed points ---
    classification.fixedPoints.forEach((fp) => {
      if (
        fp.x > VIEW_X_MIN &&
        fp.x < VIEW_X_MAX &&
        fp.y >= 0 &&
        fp.y < VIEW_Y_MAX
      ) {
        const [fpx, fpy] = toCanvas(fp);
        ctx.fillStyle =
          classification.type === 'elliptic'
            ? '#f87171'
            : classification.type === 'hyperbolic'
              ? '#34d399'
              : '#fbbf24';
        ctx.beginPath();
        ctx.arc(fpx, fpy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Label
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '10px monospace';
        ctx.fillText('fix', fpx + 9, fpy + 4);
      }
    });

    // --- Info overlay: transformation formula ---
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.beginPath();
    ctx.roundRect(8, 8, 280, 84, 6);
    ctx.fill();

    ctx.font = '12px monospace';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(
      `T(z) = (${a.toFixed(2)}z + ${b.toFixed(2)}) / (${c.toFixed(2)}z + ${d.toFixed(2)})`,
      16,
      28,
    );

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px monospace';
    ctx.fillText(`det = ad - bc = ${det.toFixed(4)}`, 16, 46);
    ctx.fillText(`tr  = a + d = ${(a + d).toFixed(4)}`, 16, 62);

    // Classification badge
    const typeColor =
      classification.type === 'elliptic'
        ? '#f87171'
        : classification.type === 'hyperbolic'
          ? '#34d399'
          : '#fbbf24';
    ctx.fillStyle = typeColor;
    ctx.font = 'bold 12px monospace';
    ctx.fillText(
      classification.type.toUpperCase(),
      16,
      80,
    );

    // Parameter info
    if (classification.type === 'elliptic') {
      const angle = 2 * Math.acos(Math.min(1, Math.abs(a + d) / 2));
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      ctx.fillText(
        `  rotation \u2248 ${((angle * 180) / Math.PI).toFixed(1)}\u00B0`,
        110,
        80,
      );
    } else if (classification.type === 'hyperbolic') {
      const dist = 2 * Math.acosh(Math.abs(a + d) / 2);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '11px monospace';
      ctx.fillText(`  translation d \u2248 ${dist.toFixed(3)}`, 130, 80);
    }

    // --- Matrix display ---
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.beginPath();
    ctx.roundRect(WIDTH - 120, 8, 112, 52, 6);
    ctx.fill();
    ctx.fillStyle = '#818cf8';
    ctx.font = '12px monospace';
    ctx.fillText(`[ ${a.toFixed(2)}  ${b.toFixed(2)} ]`, WIDTH - 112, 28);
    ctx.fillText(`[ ${c.toFixed(2)}  ${d.toFixed(2)} ]`, WIDTH - 112, 48);
  }, [paramA, paramB, paramC, dComputed, det, classification]);

  function drawTransformedVerticalGeodesic(
    ctx: CanvasRenderingContext2D,
    xv: number,
    a: number,
    b: number,
    c: number,
    d: number,
  ) {
    // Sample points along the vertical geodesic x = xv and transform them
    ctx.strokeStyle = '#a78bfa';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    let started = false;

    for (let i = 0; i <= 100; i++) {
      const t = i / 100;
      const y = 0.01 + t * (VIEW_Y_MAX - 0.01);
      const z: UpperHalfPlanePoint = { x: xv, y };
      const w = applyPSL2R(a, b, c, d, z);

      if (
        w.y > 0.001 &&
        w.x > VIEW_X_MIN - 1 &&
        w.x < VIEW_X_MAX + 1 &&
        w.y < VIEW_Y_MAX + 1
      ) {
        const [px, py] = toCanvas(w);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      } else {
        if (started) {
          ctx.stroke();
          ctx.beginPath();
          started = false;
        }
      }
    }
    if (started) ctx.stroke();
  }

  function drawTransformedSemicircle(
    ctx: CanvasRenderingContext2D,
    xc: number,
    r: number,
    a: number,
    b: number,
    c: number,
    d: number,
  ) {
    ctx.strokeStyle = '#c4b5fd';
    ctx.lineWidth = 1;
    ctx.beginPath();
    let started = false;

    for (let i = 0; i <= 80; i++) {
      const theta = (i / 80) * Math.PI; // 0 to PI
      const z: UpperHalfPlanePoint = {
        x: xc + r * Math.cos(theta),
        y: r * Math.sin(theta),
      };

      if (z.y < 0.001) continue;

      const w = applyPSL2R(a, b, c, d, z);

      if (
        w.y > 0.001 &&
        w.x > VIEW_X_MIN - 1 &&
        w.x < VIEW_X_MAX + 1 &&
        w.y < VIEW_Y_MAX + 1
      ) {
        const [px, py] = toCanvas(w);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      } else {
        if (started) {
          ctx.stroke();
          ctx.beginPath();
          started = false;
        }
      }
    }
    if (started) ctx.stroke();
  }

  useEffect(() => {
    draw();
  }, [draw]);

  const handleSetA = (val: number) => {
    setParamA(val);
    setParamD(enforceDetOne(val, paramB, paramC));
  };

  const handleSetB = (val: number) => {
    setParamB(val);
    setParamD(enforceDetOne(paramA, val, paramC));
  };

  const handleSetC = (val: number) => {
    setParamC(val);
    setParamD(enforceDetOne(paramA, paramB, val));
  };

  return (
    <div className="w-full space-y-4">
      <div className="relative w-full overflow-hidden rounded-lg border border-gray-800">
        <canvas
          ref={canvasRef}
          width={WIDTH}
          height={HEIGHT}
          className="w-full"
          style={{ imageRendering: 'auto' }}
        />
      </div>

      {/* Controls panel */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-gray-800/60 rounded-lg p-4">
        <label className="flex flex-col gap-1">
          <span className="text-xs text-gray-400 font-mono">
            a = {paramA.toFixed(2)}
          </span>
          <RangeInput
            min={-3}
            max={3}
            step={0.05}
            value={paramA}
            onChange={(e) => handleSetA(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-gray-400 font-mono">
            b = {paramB.toFixed(2)}
          </span>
          <RangeInput
            min={-5}
            max={5}
            step={0.05}
            value={paramB}
            onChange={(e) => handleSetB(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs text-gray-400 font-mono">
            c = {paramC.toFixed(2)}
          </span>
          <RangeInput
            min={-3}
            max={3}
            step={0.05}
            value={paramC}
            onChange={(e) => handleSetC(parseFloat(e.target.value))}
            className="w-full"
          />
        </label>
        <div className="sm:col-span-3 flex flex-wrap items-center gap-4">
          <span className="text-xs text-gray-400 font-mono">
            d = {dComputed.toFixed(2)}{' '}
            <span className="text-gray-600">(enforced by ad - bc = 1)</span>
          </span>
          <ActionButton
            onClick={() => {
              setParamA(1);
              setParamB(0);
              setParamC(0);
              setParamD(1);
            }}
          >
            Reset to Identity
          </ActionButton>
          <ActionButton
            onClick={() => {
              // Example elliptic: rotation about i
              setParamA(Math.cos(0.5));
              setParamB(-Math.sin(0.5));
              setParamC(Math.sin(0.5));
              setParamD(Math.cos(0.5));
            }}
          >
            Elliptic Example
          </ActionButton>
          <ActionButton
            onClick={() => {
              // Example parabolic: translation
              setParamA(1);
              setParamB(2);
              setParamC(0);
              setParamD(1);
            }}
          >
            Parabolic Example
          </ActionButton>
          <ActionButton
            onClick={() => {
              // Example hyperbolic: dilation
              setParamA(2);
              setParamB(0);
              setParamC(0);
              setParamD(0.5);
            }}
          >
            Hyperbolic Example
          </ActionButton>
        </div>
      </div>
    </div>
  );
}
