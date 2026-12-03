'use client';

/**
 * The mistake that passes every local check.
 *
 * A Robinson triangle carries a handedness, and the deflation depends on it: the
 * rule cuts a particular leg, and which leg that is depends on which end of the
 * base you called "left". Listing the two halves of a rhomb with their bases in
 * opposite orders is therefore a real error — and an almost invisible one. Every
 * child is still an exact Robinson triangle at exactly 1/φ the parent's size,
 * the areas still add up, and the edge directions are still the ten multiples of
 * 36 degrees.
 *
 * What breaks is the thing that is never checked by accident: the triangles stop
 * pairing back into rhombi. This demo runs both labellings side by side and
 * counts the triangles left without a partner.
 *
 * The count alone understates it, because a correct patch also leaves triangles
 * unpaired — the ones on the rim, whose partners are outside. What separates the
 * two is *where* the unpaired triangles are. Correct, every one of them sits in
 * the outer third and the inner half of the patch is spotless. Reversed, they
 * run right through the middle, the innermost one practically at the centre.
 * So the demo reports both numbers.
 */

import React, { useMemo, useState } from 'react';

import {
  apexAngle,
  assembleRhombi,
  deflateTimes,
  halfBase,
  halfScale,
  halvesOfRhomb,
  sun,
  type HalfRhomb,
  type Rhomb,
} from '@/lib/aperiodic/penrose';
import { pathD, svgNum, viewBoxFor } from '../shared/svg';
import { ToggleButton } from '@/components/shared/DemoControls';

const STEPS = 5;

/** The same two halves, with the second one's base written backwards. */
function halvesWrongWayRound(rhomb: Rhomb): HalfRhomb[] {
  const [first, second] = halvesOfRhomb(rhomb);
  return [first, { ...second, left: second.right, right: second.left }];
}

export function RobinsonHalves() {
  const [wrong, setWrong] = useState(false);

  const both = useMemo(() => {
    const seed = sun();
    const radius = (p: { x: number; y: number }) => Math.hypot(p.x, p.y);
    const build = (halves: HalfRhomb[]) => {
      const deflated = deflateTimes(halves, STEPS);
      const assembly = assembleRhombi(deflated);
      const extent = Math.max(...deflated.map((half) => radius(half.apex)));
      const distances = assembly.unpaired.map((half) => radius(half.apex));
      return {
        deflated,
        assembly,
        extent,
        // Unpaired triangles in the inner half of the patch: the ones that
        // cannot be excused as boundary.
        inside: distances.filter((d) => d < extent * 0.5).length,
        nearest: distances.length ? Math.min(...distances) / extent : 1,
      };
    };
    return {
      right: build(seed.flatMap(halvesOfRhomb)),
      wrong: build(seed.flatMap(halvesWrongWayRound)),
    };
  }, []);

  const shown = wrong ? both.wrong : both.right;

  const prototypes = useMemo(() => {
    const seed = sun();
    const [gnomon] = halvesOfRhomb(seed[0]);
    const thin: Rhomb = {
      kind: 'thin',
      vertices: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
        { x: 1 + Math.cos(Math.PI / 5), y: Math.sin(Math.PI / 5) },
        { x: Math.cos(Math.PI / 5), y: Math.sin(Math.PI / 5) },
      ],
    };
    const [golden] = halvesOfRhomb(thin);
    return [
      { name: 'golden triangle', half: golden, note: 'half a thin rhomb' },
      { name: 'golden gnomon', half: gnomon, note: 'half a fat rhomb' },
    ];
  }, []);

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="grid gap-2 bg-[#140d02] p-3 sm:grid-cols-2">
        {prototypes.map((entry) => {
          const triangle = [entry.half.apex, entry.half.left, entry.half.right];
          return (
            <div key={entry.name} className="flex flex-col items-center">
              <svg
                viewBox={viewBoxFor([triangle], 0.15)}
                className="w-full"
                style={{ maxHeight: 150 }}
              >
                <path
                  d={pathD(triangle)}
                  fill={entry.name.includes('gnomon') ? '#f59e0b' : '#38bdf8'}
                  fillOpacity={0.8}
                  stroke="#fffbeb"
                  strokeWidth={0.02}
                />
                <circle cx={svgNum(entry.half.apex.x)} cy={svgNum(-entry.half.apex.y)} r={0.05} fill="#fffbeb" />
              </svg>
              <div className="mt-1 text-center text-[11px] text-amber-200/70">
                <div className="font-medium text-amber-100">{entry.name}</div>
                <div>
                  {entry.note} · apex {apexAngle(entry.half).toFixed(0)}&deg; · base ÷ leg{' '}
                  {(halfBase(entry.half) / halfScale(entry.half)).toFixed(4)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="p-4 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          <ToggleButton pressed={!wrong} onPressedChange={() => setWrong(false)}>
            Bases in the same order
          </ToggleButton>
          <ToggleButton pressed={wrong} onPressedChange={() => setWrong(true)} tone="rose">
            One of them reversed
          </ToggleButton>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={shown.deflated.length.toLocaleString()} label={`triangles after ${STEPS} deflations`} />
          <Stat
            value={shown.assembly.unpaired.length.toLocaleString()}
            label="triangles with no partner"
          />
          <Stat
            value={shown.inside.toLocaleString()}
            label="of those in the inner half of the patch"
          />
          <Stat
            value={`${(shown.nearest * 100).toFixed(0)}%`}
            label="how far out the innermost one is"
          />
        </div>

        <div
          className={`rounded-lg p-3 text-sm ${
            wrong
              ? 'bg-rose-50 dark:bg-rose-900/20 text-rose-800 dark:text-rose-200'
              : 'bg-lime-50 dark:bg-lime-900/20 text-lime-800 dark:text-lime-200'
          }`}
        >
          {wrong ? (
            <>
              <strong>Not a rhomb tiling.</strong> {shown.assembly.unpaired.length} triangles have a
              base no other triangle shares, and {shown.inside} of them are in the inner half of the
              patch, nowhere near an edge — the innermost sits at{' '}
              {(shown.nearest * 100).toFixed(0)}% of the radius. Every one is still a perfect
              Robinson triangle at 1/φ the size of its parent. The error is invisible to every check
              except this one.
            </>
          ) : (
            <>
              <strong>A rhomb tiling.</strong> {shown.assembly.unpaired.length} triangles are
              unpaired and every one of them is on the rim — none is closer in than{' '}
              {(shown.nearest * 100).toFixed(0)}% of the radius, and the inner half of the patch
              holds not a single one. Their partners are simply outside the patch, and the count
              grows by about φ per deflation, like a perimeter, while the triangle count grows by φ².
            </>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          Half a fat rhomb is a <strong>golden gnomon</strong>: sides 1, 1, φ with a 108&deg; apex.
          Half a thin rhomb is a <strong>golden triangle</strong>: sides 1, 1, 1/φ with a 36&deg;
          apex. Only one of a rhomb&rsquo;s two diagonals gives these — the other cut would leave
          apexes of 72&deg; or 144&deg;, which no Robinson triangle has.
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
