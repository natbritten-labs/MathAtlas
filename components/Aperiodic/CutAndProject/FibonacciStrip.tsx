'use client';

/**
 * The construction in one dimension, where all of it is visible at once.
 *
 * A square lattice, a line through it at a chosen slope, a strip one unit cell
 * wide around that line. Keep the lattice points inside the strip, project them
 * onto the line, and the gaps between them take exactly two lengths. Nothing in
 * the recipe is aperiodic — a lattice is as periodic as anything gets — and yet
 * the result never repeats, for the single reason that the slope is irrational.
 */

import React, { useMemo, useState } from 'react';

import { PHI, cutAndProjectLine, countLetters, stripSample } from '@/lib/aperiodic/cutandproject';
import { svgNum } from '../shared/svg';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const RANGE = 13;

const SLOPES = [
  { label: '1/φ', value: 1 / PHI, rational: false },
  { label: '√2 − 1', value: Math.SQRT2 - 1, rational: false },
  { label: '1/2', value: 0.5, rational: true },
  { label: '2/3', value: 2 / 3, rational: true },
];

export function FibonacciStrip() {
  const [slopeIndex, setSlopeIndex] = useState(0);
  const [offset, setOffset] = useState(0.5);

  const slope = SLOPES[slopeIndex];
  const sample = useMemo(
    () => stripSample(RANGE, slope.value, offset),
    [slope.value, offset],
  );
  const chain = useMemo(
    () => cutAndProjectLine(40, slope.value, offset),
    [slope.value, offset],
  );
  const letters = countLetters(chain.word);

  // The strip, drawn as two lines parallel to the projection direction.
  const norm = Math.hypot(1, slope.value);
  const halfWidth = chain.window / 2;
  const nx = -slope.value / norm;
  const ny = 1 / norm;
  const shift = (offset - 0.5) * chain.window;

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-2">
        <svg
          viewBox={`-1 ${-RANGE - 1} ${RANGE + 2} ${RANGE + 2}`}
          className="w-full"
          style={{ maxHeight: 380 }}
        >
          <line
            x1={0}
            y1={0}
            x2={RANGE}
            y2={svgNum(-RANGE * slope.value)}
            stroke="#f59e0b"
            strokeWidth={0.09}
          />
          {[1, -1].map((side) => (
            <line
              key={side}
              x1={svgNum((side * halfWidth + shift) * nx)}
              y1={svgNum(-(side * halfWidth + shift) * ny)}
              x2={svgNum(RANGE + (side * halfWidth + shift) * nx)}
              y2={svgNum(-(RANGE * slope.value + (side * halfWidth + shift) * ny))}
              stroke="rgba(245, 158, 11, 0.45)"
              strokeWidth={0.05}
              strokeDasharray="0.3 0.25"
            />
          ))}
          {sample.map((point, i) => (
            <circle
              key={i}
              cx={point.i}
              cy={-point.j}
              r={point.accepted ? 0.2 : 0.09}
              fill={point.accepted ? '#a3e635' : 'rgba(255, 251, 235, 0.28)'}
            />
          ))}
          {chain.points
            .filter((p) => p.i <= RANGE && p.j <= RANGE)
            .map((point, i) => {
              // Where the point lands on the line.
              const t = (point.i + point.j * slope.value) / (1 + slope.value * slope.value);
              return (
                <line
                  key={i}
                  x1={point.i}
                  y1={-point.j}
                  x2={svgNum(t)}
                  y2={svgNum(-t * slope.value)}
                  stroke="rgba(163, 230, 53, 0.4)"
                  strokeWidth={0.03}
                />
              );
            })}
        </svg>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-1.5">
            {SLOPES.map((entry, i) => (
              <ToggleButton
                pressed={slopeIndex === i}
                onPressedChange={() => setSlopeIndex(i)}
                key={entry.label}
                className="font-mono"
              >
                {entry.label}
              </ToggleButton>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            offset
            <RangeInput
              min={0.02}
              max={0.98}
              step={0.01}
              value={offset}
              onChange={(event) => setOffset(Number(event.target.value))}
              className="w-28"
            />
            <span className="w-9 font-mono text-foreground">
              {offset.toFixed(2)}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={chain.long.toFixed(4)} label="the long interval" />
          <Stat value={chain.short.toFixed(4)} label="the short interval" />
          <Stat value={(chain.long / chain.short).toFixed(6)} label="long ÷ short" />
          <Stat
            value={letters.S > 0 ? (letters.L / letters.S).toFixed(6) : '—'}
            label="how many long per short"
          />
        </div>

        <div className="font-mono text-[11px] leading-relaxed text-foreground/80 break-all">
          {chain.word.join('')}
        </div>

        <p className="text-xs text-muted-foreground">
          The strip is exactly one unit cell wide in the perpendicular direction, which is the
          choice that makes the projection a tiling of the line: any narrower and there would be
          gaps, any wider and points would land on top of each other. At that width exactly one of
          an accepted point&rsquo;s two neighbours is itself accepted, so the walk along the strip
          is forced.{' '}
          {slope.rational
            ? 'This slope is rational, so the whole thing repeats — read the word above and you will see the block coming round again.'
            : 'This slope is irrational, and that alone is what stops the word repeating.'}
        </p>
      </div>
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-mono text-sm font-bold text-module">{value}</div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}
