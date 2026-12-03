'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { RotateCcw } from 'lucide-react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

const PRIMES = [2, 3, 5] as const;
type Prime = (typeof PRIMES)[number];

const RADIUS_LEVELS = [1, 2, 3] as const;
type RadiusLevel = (typeof RADIUS_LEVELS)[number];

/**
 * Generate integers 0..p^k - 1 that share the last `radiusLevel` digits in base p with `center`.
 * These are exactly the elements of the ball B(center, p^{-radiusLevel}).
 */
function getBallMembers(center: number, p: Prime, radiusLevel: RadiusLevel): number[] {
  const modulus = Math.pow(p, radiusLevel);
  const residue = ((center % modulus) + modulus) % modulus;
  const members: number[] = [];
  // Generate enough points to fill the ball nicely
  const upperBound = modulus * 4;
  for (let x = 0; x < upperBound; x++) {
    if (((x % modulus) + modulus) % modulus === residue) {
      members.push(x);
    }
  }
  return members;
}

/**
 * Get the trailing digits in base p.
 */
function trailingDigits(n: number, p: Prime, count: number): string {
  const digits: number[] = [];
  let val = n;
  for (let i = 0; i < count; i++) {
    digits.push(((val % p) + p) % p);
    val = Math.floor(val / p);
  }
  // Display right-to-left: most significant trailing digit first
  return '...' + digits.reverse().join('');
}

interface PointPos {
  value: number;
  x: number;
  y: number;
}

function arrangePoints(members: number[], cx: number, cy: number, radius: number): PointPos[] {
  const count = members.length;
  if (count === 1) {
    return [{ value: members[0], x: cx, y: cy }];
  }
  return members.map((val, i) => {
    const angle = (2 * Math.PI * i) / count - Math.PI / 2;
    const r = radius * 0.65;
    return {
      value: val,
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  });
}

export function EveryPointIsCenter() {
  const [prime, setPrime] = useState<Prime>(3);
  const [radiusLevel, setRadiusLevel] = useState<RadiusLevel>(1);
  const [centerValue, setCenterValue] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [highlightedPoint, setHighlightedPoint] = useState<number | null>(null);

  const members = getBallMembers(centerValue, prime, radiusLevel);

  // Clamp the number of displayed members for visual clarity
  const displayMembers = members.slice(0, Math.min(members.length, 12));

  const svgWidth = 450;
  const svgHeight = 400;
  const ballCx = svgWidth / 2;
  const ballCy = svgHeight / 2;
  const ballRadius = 140;

  const points = arrangePoints(displayMembers, ballCx, ballCy, ballRadius);

  const handlePointClick = useCallback(
    (value: number) => {
      if (animating) return;
      if (value === centerValue) return;
      setAnimating(true);
      setHighlightedPoint(value);
      // Brief animation delay, then re-center
      setTimeout(() => {
        setCenterValue(value);
        setAnimating(false);
        setHighlightedPoint(null);
      }, 600);
    },
    [animating, centerValue]
  );

  const handleReset = () => {
    setCenterValue(0);
    setHighlightedPoint(null);
    setAnimating(false);
  };

  // Reset center when prime or radius changes
  useEffect(() => {
    setCenterValue(0);
    setHighlightedPoint(null);
  }, [prime, radiusLevel]);

  const modulus = Math.pow(prime, radiusLevel);

  return (
    <div className="bg-card rounded-xl shadow-md border border-border p-6">
      {/* Controls */}
      <div className="flex flex-wrap items-center gap-4 mb-4">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-foreground/80">Prime p:</label>
          <div className="flex gap-1">
            {PRIMES.map((p) => (
              <ToggleButton
                pressed={prime === p}
                onPressedChange={() => setPrime(p)}
                size="default"
                key={p}
                className="font-mono"
              >
                {p}
              </ToggleButton>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-foreground/80">Radius:</label>
          <div className="flex gap-1">
            {RADIUS_LEVELS.map((k) => (
              <ToggleButton
                pressed={radiusLevel === k}
                onPressedChange={() => setRadiusLevel(k)}
                size="default"
                key={k}
                className="font-mono"
              >
                p⁻{k}
              </ToggleButton>
            ))}
          </div>
        </div>

        <ActionButton onClick={handleReset} size="default" className="ml-auto gap-1">
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </ActionButton>
      </div>

      {/* Ball info */}
      <div className="mb-4 text-sm text-muted-foreground">
        <span className="font-mono">
          B({centerValue}, {prime}<sup>−{radiusLevel}</sup>) = {'{'} x : |x - {centerValue}|
          <sub>{prime}</sub> &le; 1/{modulus} {'}'}
        </span>
        <span className="ml-3 text-gray-500">
          = numbers sharing last {radiusLevel} digit{radiusLevel > 1 ? 's' : ''} (base {prime}) with{' '}
          {centerValue}
        </span>
      </div>

      {/* SVG Visualization */}
      <div className="flex justify-center">
        <svg
          width={svgWidth}
          height={svgHeight}
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="bg-muted/50 rounded-lg"
        >
          {/* Concentric guide circles */}
          {[1, 0.7, 0.4].map((scale, i) => (
            <circle
              key={i}
              cx={ballCx}
              cy={ballCy}
              r={ballRadius * scale}
              fill="none"
              stroke="currentColor"
              className="text-amber-200 dark:text-amber-800/40"
              strokeWidth={1}
              strokeDasharray={i > 0 ? '4,4' : undefined}
            />
          ))}

          {/* Ball boundary */}
          <circle
            cx={ballCx}
            cy={ballCy}
            r={ballRadius}
            fill="none"
            stroke="currentColor"
            className="text-amber-400 dark:text-amber-500"
            strokeWidth={2.5}
          />

          {/* Center crosshair */}
          <line
            x1={ballCx - 8}
            y1={ballCy}
            x2={ballCx + 8}
            y2={ballCy}
            stroke="currentColor"
            className="text-amber-400/50"
            strokeWidth={1}
          />
          <line
            x1={ballCx}
            y1={ballCy - 8}
            x2={ballCx}
            y2={ballCy + 8}
            stroke="currentColor"
            className="text-amber-400/50"
            strokeWidth={1}
          />

          {/* Points */}
          {points.map((pt) => {
            const isCenter = pt.value === centerValue;
            const isHighlighted = pt.value === highlightedPoint;
            return (
              <g
                key={pt.value}
                onClick={() => handlePointClick(pt.value)}
                className="cursor-pointer"
              >
                {/* Pulse ring for highlighted point */}
                {isHighlighted && (
                  <circle cx={pt.x} cy={pt.y} r={18} fill="none" stroke="#f59e0b" strokeWidth={2}>
                    <animate
                      attributeName="r"
                      from="10"
                      to="24"
                      dur="0.6s"
                      repeatCount="1"
                    />
                    <animate
                      attributeName="opacity"
                      from="1"
                      to="0"
                      dur="0.6s"
                      repeatCount="1"
                    />
                  </circle>
                )}
                {/* Point dot */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isCenter ? 8 : 6}
                  fill={isCenter ? '#f59e0b' : isHighlighted ? '#fbbf24' : '#d97706'}
                  stroke={isCenter ? '#92400e' : '#b45309'}
                  strokeWidth={isCenter ? 2 : 1}
                  opacity={isCenter ? 1 : 0.85}
                />
                {/* Label */}
                <text
                  x={pt.x}
                  y={pt.y - 12}
                  textAnchor="middle"
                  className="text-[11px] font-mono fill-gray-700 dark:fill-gray-300 select-none"
                >
                  {pt.value}
                </text>
              </g>
            );
          })}

          {/* Center label */}
          <text
            x={ballCx}
            y={svgHeight - 20}
            textAnchor="middle"
            className="text-xs fill-gray-500 dark:fill-gray-400"
          >
            Center: {centerValue} | Trailing digits: {trailingDigits(centerValue, prime, radiusLevel)}
          </text>
        </svg>
      </div>

      {/* Members list */}
      <div className="mt-4 text-sm text-muted-foreground">
        <span className="font-medium">Ball members (mod {modulus}):</span>{' '}
        <span className="font-mono">
          {displayMembers.map((m, i) => (
            <span key={m}>
              <span
                className={`${m === centerValue ? 'text-module font-bold' : ''} cursor-pointer hover:text-amber-500`}
                onClick={() => handlePointClick(m)}
              >
                {m}
              </span>
              {i < displayMembers.length - 1 ? ', ' : ''}
            </span>
          ))}
          {members.length > displayMembers.length && ', ...'}
        </span>
      </div>

      {/* Instruction */}
      <p className="mt-3 text-xs text-gray-500 dark:text-gray-500 italic">
        Click any point inside the ball to re-center on it. The ball contains the same set of
        members regardless of which point you choose as center.
      </p>
    </div>
  );
}
