'use client';

import React, { useState, useMemo } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

const PRIMES = [2, 3, 5, 7] as const;

function computeValuation(n: number, p: number): number {
  if (n === 0) return Infinity;
  let val = 0;
  let m = Math.abs(n);
  while (m % p === 0) {
    val++;
    m = m / p;
  }
  return val;
}

function padicAbsoluteValue(n: number, p: number): number {
  if (n === 0) return 0;
  const v = computeValuation(n, p);
  return Math.pow(p, -v);
}

function formatPadicValue(n: number, p: number): string {
  if (n === 0) return '0';
  const v = computeValuation(n, p);
  if (v === 0) return '1';
  if (v === 1) return `1/${p}`;
  return `1/${p}^${v}`;
}

export function UltrametricInequality() {
  const [x, setX] = useState(2);
  const [y, setY] = useState(6);
  const [z, setZ] = useState(10);
  const [selectedPrime, setSelectedPrime] = useState<number>(2);

  const handleReset = () => {
    setX(2);
    setY(6);
    setZ(10);
    setSelectedPrime(2);
  };

  const p = selectedPrime;

  const dXY = padicAbsoluteValue(x - y, p);
  const dYZ = padicAbsoluteValue(y - z, p);
  const dXZ = padicAbsoluteValue(x - z, p);

  const rdXY = Math.abs(x - y);
  const rdYZ = Math.abs(y - z);
  const rdXZ = Math.abs(x - z);

  // Check ultrametric: each side <= max of other two
  const ultrametricHolds =
    dXY <= Math.max(dYZ, dXZ) + 1e-12 &&
    dYZ <= Math.max(dXY, dXZ) + 1e-12 &&
    dXZ <= Math.max(dXY, dYZ) + 1e-12;

  // Identify the isosceles property: two longest sides are equal
  const sides = [
    { label: 'xy', val: dXY },
    { label: 'yz', val: dYZ },
    { label: 'xz', val: dXZ },
  ].sort((a, b) => b.val - a.val);

  const twoLongestEqual = Math.abs(sides[0].val - sides[1].val) < 1e-12;

  // For the p-adic triangle, scale positions by relative distances
  const padicTriPoints = useMemo(() => {
    const maxD = Math.max(dXY, dYZ, dXZ, 0.001);
    const sXY = dXY / maxD;
    const sYZ = dYZ / maxD;
    const sXZ = dXZ / maxD;

    const cx = 150;
    const cy = 100;

    // Simple layout: X bottom-left, Y bottom-right, Z top
    const baseHalf = sXY * 60;
    const height = Math.max(sXZ, sYZ) * 80;

    return {
      X: { x: cx - baseHalf, y: cy + 40 },
      Y: { x: cx + baseHalf, y: cy + 40 },
      Z: { x: cx + (sYZ - sXZ) * 30, y: cy + 40 - height },
    };
  }, [dXY, dYZ, dXZ]);

  // Real triangle scaled
  const realTriPoints = useMemo(() => {
    const maxD = Math.max(rdXY, rdYZ, rdXZ, 1);
    const sXY = rdXY / maxD;
    const sYZ = rdYZ / maxD;
    const sXZ = rdXZ / maxD;

    const cx = 150;
    const cy = 100;

    const baseHalf = sXY * 60;
    const height = Math.max(sXZ, sYZ) * 80;

    return {
      X: { x: cx - baseHalf, y: cy + 40 },
      Y: { x: cx + baseHalf, y: cy + 40 },
      Z: { x: cx + (sYZ - sXZ) * 30, y: cy + 40 - height },
    };
  }, [rdXY, rdYZ, rdXZ]);

  function edgeLength(
    a: { x: number; y: number },
    b: { x: number; y: number }
  ): { mx: number; my: number } {
    return { mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  }

  return (
    <div className="bg-card rounded-xl p-6 shadow-lg border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-foreground">
          Ultrametric Inequality
        </h3>
        <button
          onClick={handleReset}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
      </div>

      <p className="text-sm text-foreground/80 mb-4">
        The p-adic absolute value satisfies the <strong>ultrametric inequality</strong>: |x + y|<sub>p</sub>{' '}
        {'\u2264'} max(|x|<sub>p</sub>, |y|<sub>p</sub>). A remarkable consequence is that every p-adic
        triangle is isosceles -- the two longest sides are always equal.
      </p>

      {/* Inputs */}
      <div className="flex flex-wrap gap-3 mb-4">
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">x</label>
          <input
            type="number"
            value={x}
            onChange={(e) => setX(parseInt(e.target.value) || 0)}
            className="w-20 px-2 py-1.5 bg-gray-50 dark:bg-gray-700 border border-border rounded-lg text-foreground font-mono text-center focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">y</label>
          <input
            type="number"
            value={y}
            onChange={(e) => setY(parseInt(e.target.value) || 0)}
            className="w-20 px-2 py-1.5 bg-gray-50 dark:bg-gray-700 border border-border rounded-lg text-foreground font-mono text-center focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">z</label>
          <input
            type="number"
            value={z}
            onChange={(e) => setZ(parseInt(e.target.value) || 0)}
            className="w-20 px-2 py-1.5 bg-gray-50 dark:bg-gray-700 border border-border rounded-lg text-foreground font-mono text-center focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-foreground/80 mb-1">
            Prime p
          </label>
          <div className="flex gap-1">
            {PRIMES.map((pr) => (
              <button
                key={pr}
                onClick={() => setSelectedPrime(pr)}
                className={`w-9 h-9 rounded-lg font-mono font-semibold text-sm transition-all ${
                  selectedPrime === pr
                    ? 'bg-primary text-primary-foreground shadow-md'
                    : 'bg-gray-100 dark:bg-gray-600 text-foreground/80 hover:bg-amber-100 dark:hover:bg-amber-900/30'
                }`}
              >
                {pr}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Distance table */}
      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 mb-4">
        <div className="grid grid-cols-3 gap-3 text-center font-mono text-sm">
          <div>
            <p className="text-muted-foreground text-xs mb-1">|x - y|<sub>{p}</sub></p>
            <p className="text-lg font-bold text-module">
              <MathText>{formatPadicValue(x - y, p)}</MathText>
            </p>
            <p className="text-xs text-gray-400 mt-0.5">= <MathText>{dXY.toPrecision(4)}</MathText></p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs mb-1">|y - z|<sub>{p}</sub></p>
            <p className="text-lg font-bold text-module">
              <MathText>{formatPadicValue(y - z, p)}</MathText>
            </p>
            <p className="text-xs text-gray-400 mt-0.5">= <MathText>{dYZ.toPrecision(4)}</MathText></p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs mb-1">|x - z|<sub>{p}</sub></p>
            <p className="text-lg font-bold text-module">
              <MathText>{formatPadicValue(x - z, p)}</MathText>
            </p>
            <p className="text-xs text-gray-400 mt-0.5">= <MathText>{dXZ.toPrecision(4)}</MathText></p>
          </div>
        </div>
      </div>

      {/* Ultrametric check */}
      <div
        className={`rounded-lg p-3 mb-4 text-sm ${
          ultrametricHolds
            ? 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300'
            : 'bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300'
        }`}
      >
        <p className="font-medium mb-1">
          Ultrametric inequality: {ultrametricHolds ? 'Satisfied' : 'Violated (bug -- should always hold!)'}
        </p>
        <p className="font-mono text-xs">
          |x-y|<sub>{p}</sub> {'\u2264'} max(|x-z|<sub>{p}</sub>, |y-z|<sub>{p}</sub>) {'\u2194'}{' '}
          <MathText>{dXY.toPrecision(4)}</MathText> {'\u2264'} <MathText>{Math.max(dXZ, dYZ).toPrecision(4)}</MathText>
        </p>
        {twoLongestEqual && (
          <p className="mt-1 font-medium">
            Isosceles property: the two longest sides are equal (<MathText>{sides[0].val.toPrecision(4)}</MathText>)
          </p>
        )}
      </div>

      {/* Triangle visualizations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* p-adic triangle */}
        <div>
          <p className="text-sm font-medium text-foreground/80 mb-2 text-center">
            {p}-adic triangle
          </p>
          <svg viewBox="0 0 300 200" className="w-full max-w-[300px] mx-auto" aria-label="p-adic triangle visualization">
            {/* Triangle edges */}
            <line
              x1={padicTriPoints.X.x}
              y1={padicTriPoints.X.y}
              x2={padicTriPoints.Y.x}
              y2={padicTriPoints.Y.y}
              stroke={sides[0].label === 'xy' || sides[1].label === 'xy' ? '#f59e0b' : '#9ca3af'}
              strokeWidth={
                Math.abs(dXY - sides[0].val) < 1e-12 ? 3 : 2
              }
            />
            <line
              x1={padicTriPoints.Y.x}
              y1={padicTriPoints.Y.y}
              x2={padicTriPoints.Z.x}
              y2={padicTriPoints.Z.y}
              stroke={sides[0].label === 'yz' || sides[1].label === 'yz' ? '#f59e0b' : '#9ca3af'}
              strokeWidth={
                Math.abs(dYZ - sides[0].val) < 1e-12 ? 3 : 2
              }
            />
            <line
              x1={padicTriPoints.X.x}
              y1={padicTriPoints.X.y}
              x2={padicTriPoints.Z.x}
              y2={padicTriPoints.Z.y}
              stroke={sides[0].label === 'xz' || sides[1].label === 'xz' ? '#f59e0b' : '#9ca3af'}
              strokeWidth={
                Math.abs(dXZ - sides[0].val) < 1e-12 ? 3 : 2
              }
            />

            {/* Edge labels */}
            <text
              x={edgeLength(padicTriPoints.X, padicTriPoints.Y).mx}
              y={edgeLength(padicTriPoints.X, padicTriPoints.Y).my + 14}
              textAnchor="middle"
              fontSize="9"
              fontFamily="monospace"
              className="fill-amber-700 dark:fill-amber-300"
            >
              <SvgMathText>{formatPadicValue(x - y, p)}</SvgMathText>
            </text>
            <text
              x={edgeLength(padicTriPoints.Y, padicTriPoints.Z).mx + 20}
              y={edgeLength(padicTriPoints.Y, padicTriPoints.Z).my}
              textAnchor="start"
              fontSize="9"
              fontFamily="monospace"
              className="fill-amber-700 dark:fill-amber-300"
            >
              <SvgMathText>{formatPadicValue(y - z, p)}</SvgMathText>
            </text>
            <text
              x={edgeLength(padicTriPoints.X, padicTriPoints.Z).mx - 20}
              y={edgeLength(padicTriPoints.X, padicTriPoints.Z).my}
              textAnchor="end"
              fontSize="9"
              fontFamily="monospace"
              className="fill-amber-700 dark:fill-amber-300"
            >
              <SvgMathText>{formatPadicValue(x - z, p)}</SvgMathText>
            </text>

            {/* Vertices */}
            {[
              { pt: padicTriPoints.X, label: `x=${x}`, dy: 16 },
              { pt: padicTriPoints.Y, label: `y=${y}`, dy: 16 },
              { pt: padicTriPoints.Z, label: `z=${z}`, dy: -10 },
            ].map(({ pt, label, dy }) => (
              <g key={label}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={5}
                  className="fill-amber-500"
                />
                <text
                  x={pt.x}
                  y={pt.y + dy}
                  textAnchor="middle"
                  fontSize="10"
                  fontFamily="monospace"
                  fontWeight="bold"
                  className="fill-gray-800 dark:fill-gray-200"
                >
                  <SvgMathText>{label}</SvgMathText>
                </text>
              </g>
            ))}
          </svg>
          {twoLongestEqual && (
            <p className="text-xs text-center text-module font-medium mt-1">
              Isosceles -- two longest sides equal
            </p>
          )}
        </div>

        {/* Real triangle */}
        <div>
          <p className="text-sm font-medium text-foreground/80 mb-2 text-center">
            Real triangle (comparison)
          </p>
          <svg viewBox="0 0 300 200" className="w-full max-w-[300px] mx-auto" aria-label="Real distance triangle visualization">
            {/* Triangle edges */}
            <line
              x1={realTriPoints.X.x}
              y1={realTriPoints.X.y}
              x2={realTriPoints.Y.x}
              y2={realTriPoints.Y.y}
              stroke="#6b7280"
              strokeWidth={2}
            />
            <line
              x1={realTriPoints.Y.x}
              y1={realTriPoints.Y.y}
              x2={realTriPoints.Z.x}
              y2={realTriPoints.Z.y}
              stroke="#6b7280"
              strokeWidth={2}
            />
            <line
              x1={realTriPoints.X.x}
              y1={realTriPoints.X.y}
              x2={realTriPoints.Z.x}
              y2={realTriPoints.Z.y}
              stroke="#6b7280"
              strokeWidth={2}
            />

            {/* Edge labels */}
            <text
              x={edgeLength(realTriPoints.X, realTriPoints.Y).mx}
              y={edgeLength(realTriPoints.X, realTriPoints.Y).my + 14}
              textAnchor="middle"
              fontSize="9"
              fontFamily="monospace"
              className="fill-gray-600 dark:fill-gray-400"
            >
              {rdXY}
            </text>
            <text
              x={edgeLength(realTriPoints.Y, realTriPoints.Z).mx + 15}
              y={edgeLength(realTriPoints.Y, realTriPoints.Z).my}
              textAnchor="start"
              fontSize="9"
              fontFamily="monospace"
              className="fill-gray-600 dark:fill-gray-400"
            >
              {rdYZ}
            </text>
            <text
              x={edgeLength(realTriPoints.X, realTriPoints.Z).mx - 15}
              y={edgeLength(realTriPoints.X, realTriPoints.Z).my}
              textAnchor="end"
              fontSize="9"
              fontFamily="monospace"
              className="fill-gray-600 dark:fill-gray-400"
            >
              {rdXZ}
            </text>

            {/* Vertices */}
            {[
              { pt: realTriPoints.X, label: `x=${x}`, dy: 16 },
              { pt: realTriPoints.Y, label: `y=${y}`, dy: 16 },
              { pt: realTriPoints.Z, label: `z=${z}`, dy: -10 },
            ].map(({ pt, label, dy }) => (
              <g key={label}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={5}
                  className="fill-gray-500"
                />
                <text
                  x={pt.x}
                  y={pt.y + dy}
                  textAnchor="middle"
                  fontSize="10"
                  fontFamily="monospace"
                  fontWeight="bold"
                  className="fill-gray-800 dark:fill-gray-200"
                >
                  <SvgMathText>{label}</SvgMathText>
                </text>
              </g>
            ))}
          </svg>
          <p className="text-xs text-center text-muted-foreground mt-1">
            Real triangles need not be isosceles
          </p>
        </div>
      </div>

      {/* Suggested examples */}
      <div className="mt-4 border-t border-border pt-3">
        <p className="text-sm font-medium text-foreground/80 mb-2">
          Try these examples:
        </p>
        <div className="flex flex-wrap gap-2">
          {[
            { x: 1, y: 3, z: 5, p: 2, label: 'x=1, y=3, z=5 (p=2)' },
            { x: 3, y: 9, z: 27, p: 3, label: 'x=3, y=9, z=27 (p=3)' },
            { x: 10, y: 20, z: 35, p: 5, label: 'x=10, y=20, z=35 (p=5)' },
          ].map((ex) => (
            <ActionButton
              onClick={() => {
                setX(ex.x);
                setY(ex.y);
                setZ(ex.z);
                setSelectedPrime(ex.p);
              }}
              key={ex.label}
              className="font-mono"
            >
              <MathText>{ex.label}</MathText>
            </ActionButton>
          ))}
        </div>
      </div>
    </div>
  );
}
