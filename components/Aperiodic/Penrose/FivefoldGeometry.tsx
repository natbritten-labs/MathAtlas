'use client';

/**
 * The fivefold symmetry that survives in a patch that has none.
 *
 * A Penrose patch need not be symmetric. Its *edge set* is, in a weaker sense
 * that is easy to check and hard to notice: every edge in the whole tiling runs
 * in one of ten directions, thirty-six degrees apart, which is five classes once
 * a direction and its opposite are identified. No crystal can do that — fivefold
 * symmetry is incompatible with a lattice, which is why quasicrystals were not
 * believed in until they were photographed.
 *
 * The second panel is the sanity check every tiling must pass: total the angles
 * meeting at each vertex. Interior vertices come to exactly 360 degrees. Rim
 * vertices come to less. Nothing comes to more, which is what overlapping tiles
 * would produce.
 */

import React, { useMemo, useState } from 'react';

import {
  assembleRhombi,
  deflateTimes,
  edgeDirections,
  halvesOf,
  rhombVertices,
  sun,
} from '@/lib/aperiodic/penrose';
import { vertexAngleSums } from '@/lib/aperiodic/cutandproject';
import { svgNum } from '../shared/svg';
import { RangeInput } from '@/components/shared/DemoControls';

const MAX_STEPS = 5;

export function FivefoldGeometry() {
  const [steps, setSteps] = useState(4);

  const data = useMemo(() => {
    const rhombi = assembleRhombi(deflateTimes(halvesOf(sun()), steps)).rhombi;
    const directions = edgeDirections(rhombi, 1e-6);
    const sums = vertexAngleSums(rhombi);
    const buckets = new Map<number, number>();
    for (const total of sums.values()) {
      const rounded = Math.round(total);
      buckets.set(rounded, (buckets.get(rounded) ?? 0) + 1);
    }
    const interior = buckets.get(360) ?? 0;
    const over = Array.from(buckets.entries()).filter(([angle]) => angle > 360);
    return {
      rhombi,
      directions,
      buckets: Array.from(buckets.entries()).sort((a, b) => b[0] - a[0]),
      vertices: rhombVertices(rhombi).length,
      interior,
      over: over.reduce((total, [, count]) => total + count, 0),
    };
  }, [steps]);

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="grid gap-2 bg-[#140d02] p-3 sm:grid-cols-2">
        <div className="flex flex-col items-center">
          <svg viewBox="-1.25 -1.25 2.5 2.5" className="w-full" style={{ maxHeight: 210 }}>
            <circle cx={0} cy={0} r={1} fill="none" stroke="rgba(245,158,11,0.25)" strokeWidth={0.012} />
            {data.directions.map((degrees, i) => {
              const radians = (degrees * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1={svgNum(-Math.cos(radians))}
                  y1={svgNum(Math.sin(radians))}
                  x2={svgNum(Math.cos(radians))}
                  y2={svgNum(-Math.sin(radians))}
                  stroke="#f59e0b"
                  strokeWidth={0.03}
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
          <div className="mt-1 text-[11px] text-amber-200/70">
            {data.directions.length} edge directions, modulo a half turn
          </div>
        </div>
        <div className="flex flex-col justify-center gap-1.5 p-2">
          {data.buckets.slice(0, 7).map(([angle, count]) => (
            <div key={angle} className="flex items-center gap-2 text-[11px]">
              <span className="w-10 text-right font-mono text-amber-100">{angle}&deg;</span>
              <div className="h-3 flex-1 overflow-hidden rounded bg-white/10">
                <div
                  className="h-full"
                  style={{
                    width: `${((count / Math.max(...data.buckets.map((b) => b[1]))) * 100).toFixed(3)}%`,
                    backgroundColor: angle === 360 ? '#a3e635' : '#f59e0b',
                    opacity: 0.85,
                  }}
                />
              </div>
              <span className="w-12 text-right font-mono text-amber-200/70">{count}</span>
            </div>
          ))}
          <div className="mt-1 text-[10px] text-amber-200/50">
            angle sums at each vertex — 360&deg; is an interior vertex, less is the rim
          </div>
        </div>
      </div>

      <div className="p-4 space-y-3">
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          deflations
          <RangeInput
            min={1}
            max={MAX_STEPS}
            value={steps}
            onChange={(event) => setSteps(Number(event.target.value))}
            className="w-32"
          />
          <span className="w-3 font-mono text-foreground">{steps}</span>
        </label>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={data.rhombi.length.toLocaleString()} label="rhombi" />
          <Stat value={String(data.directions.length)} label="distinct edge directions" />
          <Stat value={data.interior.toLocaleString()} label="vertices totalling 360°" />
          <Stat value={data.over.toLocaleString()} label="vertices totalling more" />
        </div>

        <p className="text-xs text-muted-foreground">
          The directions come out as{' '}
          <span className="font-mono">
            {data.directions.map((d) => `${Math.round(d)}°`).join(', ')}
          </span>{' '}
          — five classes, 36&deg; apart, at every size of patch. Not one vertex exceeds 360&deg;,
          which is the arithmetic form of &ldquo;no two rhombi overlap&rdquo;.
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
