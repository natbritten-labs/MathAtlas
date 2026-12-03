'use client';

/**
 * Why the family can exist at all.
 *
 * A closed polygon needs its edge vectors to sum to zero. Scale one class of
 * edges and leave the other alone and that would normally break — the shape
 * would fly open. It does not here, for a reason that is worth seeing rather
 * than being told: each class closes up *on its own*.
 *
 * Lay the six b-edges nose to tail and they come back to where they started.
 * Lay the six a-edges nose to tail — counting the double-length one twice — and
 * they do too. Since each class sums to zero by itself, multiplying one of them
 * by any factor still sums to zero, and the polygon still closes.
 */

import React, { useMemo, useState } from 'react';

import type { Point } from '@/lib/aperiodic/hat';
import { FAMILY_EDGES, FAMILY_PATTERN, classClosure } from '@/lib/aperiodic/spectre';
import { openPathD, pathD, svgNum, viewBoxFor } from '../shared/svg';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

type Which = 'a' | 'b' | 'both';

/** The class's edges laid nose to tail from the origin. */
function chain(edgeClass: 'a' | 'b', scale: number): Point[] {
  const points: Point[] = [{ x: 0, y: 0 }];
  for (const edge of FAMILY_EDGES) {
    if (edge.edgeClass !== edgeClass) continue;
    const previous = points[points.length - 1];
    const length = scale * edge.multiple;
    points.push({
      x: previous.x + edge.direction.x * length,
      y: previous.y + edge.direction.y * length,
    });
  }
  return points;
}

const COLOURS = { a: '#f59e0b', b: '#38bdf8' };

export function EdgeClassClosure() {
  const [which, setWhich] = useState<Which>('both');
  const [scale, setScale] = useState(1);

  const chains = useMemo(
    () => ({ a: chain('a', scale), b: chain('b', scale) }),
    [scale],
  );
  const gaps = useMemo(
    () => ({ a: classClosure('a'), b: classClosure('b') }),
    [],
  );

  const shown: ('a' | 'b')[] = which === 'both' ? ['a', 'b'] : [which];
  const viewBox = useMemo(
    () => viewBoxFor([chains.a, chains.b], 0.6),
    [chains],
  );

  const counts = {
    a: FAMILY_EDGES.filter((e) => e.edgeClass === 'a').length,
    b: FAMILY_EDGES.filter((e) => e.edgeClass === 'b').length,
  };
  const worst = Math.max(
    Math.hypot(gaps.a.x, gaps.a.y),
    Math.hypot(gaps.b.x, gaps.b.y),
  );

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-2">
        <svg viewBox={viewBox} className="w-full" style={{ maxHeight: 320 }}>
          {shown.map((edgeClass) => (
            <g key={edgeClass}>
              <path
                d={pathD(chains[edgeClass])}
                fill={COLOURS[edgeClass]}
                fillOpacity={0.12}
              />
              <path
                d={openPathD(chains[edgeClass])}
                fill="none"
                stroke={COLOURS[edgeClass]}
                strokeWidth={0.08}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {chains[edgeClass].map((p, i) => (
                <circle
                  key={i}
                  cx={svgNum(p.x)}
                  cy={svgNum(-p.y)}
                  r={i === 0 ? 0.13 : 0.07}
                  fill={i === 0 ? '#fffbeb' : COLOURS[edgeClass]}
                />
              ))}
            </g>
          ))}
        </svg>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-1.5">
            {(['a', 'b', 'both'] as Which[]).map((name) => (
              <ToggleButton
                pressed={which === name}
                onPressedChange={() => setWhich(name)}
                key={name}
              >
                {name === 'both' ? 'Both classes' : `Class ${name}`}
              </ToggleButton>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            scale
            <RangeInput
              min={0.3}
              max={2.2}
              step={0.05}
              value={scale}
              onChange={(event) => setScale(Number(event.target.value))}
              className="w-32"
            />
            <span className="w-10 font-mono text-foreground">
              {scale.toFixed(2)}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={String(counts.a)} label="edges in class a" colour={COLOURS.a} />
          <Stat value={String(counts.b)} label="edges in class b" colour={COLOURS.b} />
          <Stat value={worst.toExponential(1)} label="worst closure gap, in double precision" />
          <Stat value={String(FAMILY_EDGES.length)} label="edges in all" />
        </div>

        <div className="rounded-lg bg-lime-50 dark:bg-lime-900/20 p-3 text-sm text-lime-800 dark:text-lime-200">
          <strong>Both classes close on their own.</strong> Laid nose to tail, each returns to the
          origin — the gap is {worst.toExponential(1)}, which is as close to zero as double
          precision gets. Scale either class by any factor and it still closes, so the tile still
          closes. That is the entire mechanism behind the family.
        </div>

        <p className="text-xs text-muted-foreground">
          Reading round the hat from its first vertex, the edge classes go{' '}
          <span className="font-mono">{FAMILY_PATTERN}</span> — six of class b, six single edges of
          class a, and one edge of class a at double length, where the kite decomposition puts two
          collinear kite edges. Thirteen sides, fourteen unit edges. Drag the scale and watch the
          loop grow while staying shut.
        </p>
      </div>
    </div>
  );
}

function Stat({ value, label, colour }: { value: string; label: string; colour?: string }) {
  return (
    <div>
      <div
        className="font-mono text-sm font-bold text-module"
        style={colour ? { color: colour } : undefined}
      >
        {value}
      </div>
      <div className="text-[10px] text-muted-foreground">{label}</div>
    </div>
  );
}
