'use client';

/**
 * What curving an edge buys you, illustrated with a curve of our own.
 *
 * The curves in "A chiral aperiodic monotile" are not derived anywhere in this
 * module, and these are not them. What this panel shows is the mechanism, using
 * a plain S-curve, and every claim it makes about that S-curve is computed:
 * the curve traces the same points forwards and backwards, so two copies of the
 * tile can meet along it; it does not coincide with its own reflection, so a
 * mirrored copy cannot; and the area is unchanged, because each S adds one lobe
 * and removes a congruent one.
 */

import React, { useState } from 'react';

import { area } from '@/lib/aperiodic/hat';
import {
  BULGE,
  curvedArea,
  curvedOutline,
  curvedPathD,
  matchesMirror,
  matchesReversed,
  mirrorSeparation,
} from '@/lib/aperiodic/edgecurves';
import { spectreSkeleton } from '@/lib/aperiodic/spectre';
import { pathD, svgNum, viewBoxFor } from '../shared/svg';
import { ToggleButton } from '@/components/shared/DemoControls';

const POLYGON = spectreSkeleton();

export function CurvedEdges() {
  const [showMirror, setShowMirror] = useState(true);

  const curves = curvedOutline(POLYGON, 1);
  const mirroredCurves = curvedOutline(POLYGON, -1);

  const everyEdgeReverses = POLYGON.every((p, i) =>
    matchesReversed(p, POLYGON[(i + 1) % POLYGON.length]),
  );
  const anyEdgeMatchesMirror = POLYGON.some((p, i) =>
    matchesMirror(p, POLYGON[(i + 1) % POLYGON.length]),
  );
  const worstGap = Math.max(
    ...POLYGON.map((p, i) => mirrorSeparation(p, POLYGON[(i + 1) % POLYGON.length])),
  );

  const straightArea = area(POLYGON);
  const curved = curvedArea(POLYGON);

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="bg-[#140d02] p-2">
        <svg viewBox={viewBoxFor([POLYGON], 1)} className="w-full" style={{ maxHeight: 340 }}>
          <path
            d={pathD(POLYGON)}
            fill="none"
            stroke="rgba(255, 251, 235, 0.3)"
            strokeWidth={0.03}
            strokeDasharray="0.14 0.1"
          />
          <path
            d={curvedPathD(curves)}
            fill="#f59e0b"
            fillOpacity={0.5}
            stroke="#f59e0b"
            strokeWidth={0.07}
          />
          {showMirror && (
            <path
              d={curvedPathD(mirroredCurves)}
              fill="none"
              stroke="#38bdf8"
              strokeWidth={0.07}
            />
          )}
          {POLYGON.map((p, i) => (
            <circle key={i} cx={svgNum(p.x)} cy={svgNum(-p.y)} r={0.08} fill="#fffbeb" />
          ))}
        </svg>
      </div>

      <div className="p-4 space-y-3">
        <ToggleButton pressed={showMirror} onPressedChange={() => setShowMirror((v) => !v)}>
          The reflected decoration
        </ToggleButton>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Stat value={everyEdgeReverses ? 'yes' : 'no'} label="every edge fits its own reversal" />
          <Stat
            value={anyEdgeMatchesMirror ? 'yes' : 'no'}
            label="any edge fits its reflection"
          />
          <Stat value={worstGap.toFixed(4)} label="widest gap between an edge and its mirror" />
          <Stat
            value={Math.abs(curved - straightArea) < 1e-6 ? 'unchanged' : 'changed'}
            label={`area: ${curved.toFixed(6)} against ${straightArea.toFixed(6)}`}
          />
        </div>

        <div className="rounded-lg bg-primary/10 p-3 text-sm text-foreground/80">
          <strong>Not the spectre&rsquo;s curves.</strong> These are an S-curve of our own, chosen
          to show the mechanism. The paper&rsquo;s curves are different and are not derived anywhere
          in this module, and nothing here claims this shape tiles the plane.
        </div>

        <p className="text-xs text-muted-foreground">
          An edge has to serve two tiles at once: one walks it from P to Q and the other from Q to
          P, so the curve must be the same set of points either way round. A curve with half-turn
          symmetry about the edge&rsquo;s midpoint — an S — has exactly that. And the same S is what
          rules the mirror out: reflecting the tile bulges every S the other way, so a reflected
          copy fits happily against other reflected copies and never against an unreflected one. The
          blue outline is that reflected decoration, separated from the amber one by up to{' '}
          {worstGap.toFixed(3)} at a bulge of {(BULGE * 100).toFixed(0)}% of each edge&rsquo;s
          length.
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
