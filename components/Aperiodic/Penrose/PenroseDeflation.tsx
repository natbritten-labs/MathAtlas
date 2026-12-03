'use client';

/**
 * Penrose P3 by deflation, with the rhombi put back together afterwards.
 *
 * The substitution is written on the half-rhombs — the two Robinson triangles —
 * because inflating a rhomb and subdividing leaves some of the pieces cut in
 * half. `assembleRhombi` pairs the triangles back across the diagonals they were
 * cut on, and the pairing is also the check: triangles that fail to pair are
 * either on the boundary of the patch or evidence that the substitution is
 * wrong.
 */

import React, { useMemo, useState } from 'react';

import {
  PHI,
  assembleRhombi,
  countRhombi,
  deflateTimes,
  halvesOf,
  rhombRatio,
  sun,
  thinWheel,
} from '@/lib/aperiodic/penrose';
import { pathD, viewBoxFor } from '../shared/svg';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const MAX_STEPS = 6;

const RHOMB_COLOURS = { fat: '#f59e0b', thin: '#38bdf8' };

export function PenroseDeflation() {
  const [seed, setSeed] = useState<'sun' | 'wheel'>('sun');
  const [steps, setSteps] = useState(4);

  const result = useMemo(() => {
    const start = seed === 'sun' ? sun() : thinWheel();
    const halves = deflateTimes(halvesOf(start), steps);
    const assembly = assembleRhombi(halves);
    const counts = countRhombi(assembly.rhombi);
    return { halves, assembly, counts };
  }, [seed, steps]);

  const viewBox = useMemo(
    () => viewBoxFor(result.assembly.rhombi.map((r) => r.vertices), 0.08),
    [result],
  );
  const stroke = Math.max(0.0015, 0.02 / PHI ** steps);

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-2">
        <svg viewBox={viewBox} className="w-full" style={{ maxHeight: 420 }}>
          {result.assembly.rhombi.map((rhomb, i) => (
            <path
              key={i}
              d={pathD(rhomb.vertices)}
              fill={RHOMB_COLOURS[rhomb.kind]}
              fillOpacity={0.8}
              stroke="#140d02"
              strokeWidth={stroke}
            />
          ))}
        </svg>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1">
            {(['sun', 'wheel'] as const).map((name) => (
              <ToggleButton
                pressed={seed === name}
                onPressedChange={() => setSeed(name)}
                key={name}
              >
                {name === 'sun' ? 'Sun (5 fat)' : 'Wheel (10 thin)'}
              </ToggleButton>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            deflations
            <RangeInput
              min={0}
              max={MAX_STEPS}
              value={steps}
              onChange={(event) => setSteps(Number(event.target.value))}
              className="w-32"
            />
            <span className="w-3 font-mono text-foreground">{steps}</span>
          </label>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <Stat value={result.halves.length.toLocaleString()} label="triangles" />
          <Stat
            value={result.counts.fat.toLocaleString()}
            label="fat rhombi"
            colour={RHOMB_COLOURS.fat}
          />
          <Stat
            value={result.counts.thin.toLocaleString()}
            label="thin rhombi"
            colour={RHOMB_COLOURS.thin}
          />
          <Stat
            value={
              result.counts.thin > 0 ? rhombRatio(result.counts).toFixed(6) : '—'
            }
            label="fat ÷ thin, tending to φ"
          />
          <Stat
            value={result.assembly.unpaired.length.toLocaleString()}
            label="unpaired — the boundary"
          />
        </div>

        <p className="text-xs text-muted-foreground">
          Two rhombi, both with unit sides: the fat one has angles 72&deg; and 108&deg;, the thin
          one 36&deg; and 144&deg;. Each deflation replaces every triangle with smaller ones and the
          count multiplies by φ² ≈ {(PHI ** 2).toFixed(3)}. The fat-to-thin ratio walks towards φ ={' '}
          {PHI.toFixed(6)}, and the mismatch count — triangles sharing a base that could not be
          halves of one rhomb — stays at {result.assembly.mismatched}.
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
