'use client';

import React, { useState, useMemo } from 'react';
import {
  TORIC_PRESETS,
  latticePoints,
  edgeLatticeLength,
  edgeSelfIntersections,
  normalFan,
  type LatticePolygon,
} from '@/lib/beautiful-varieties/toric';
import { ToggleButton } from '@/components/shared/DemoControls';

const SIZE = 360;
const PAD = 52;

type Feature =
  | { kind: 'vertex'; index: number }
  | { kind: 'edge'; index: number }
  | { kind: 'interior' }
  | null;

/**
 * The toric dictionary as a hoverable picture: vertices are torus-fixed
 * points, edges are invariant spheres, and the interior is the big torus.
 */
export function PolygonDictionary({ className = '' }: { className?: string }) {
  const [presetId, setPresetId] = useState(TORIC_PRESETS[0].id);
  const [feature, setFeature] = useState<Feature>(null);

  const preset = TORIC_PRESETS.find((p) => p.id === presetId) ?? TORIC_PRESETS[0];
  const polygon: LatticePolygon = preset.polygon;

  const points = useMemo(() => latticePoints(polygon), [polygon]);
  const selfInts = useMemo(() => edgeSelfIntersections(polygon), [polygon]);
  const fan = useMemo(() => normalFan(polygon), [polygon]);

  // Fit the polygon into the viewport
  const { sx, sy } = useMemo(() => {
    const xs = polygon.map((p) => p.x);
    const ys = polygon.map((p) => p.y);
    const xMin = Math.min(...xs);
    const xMax = Math.max(...xs);
    const yMin = Math.min(...ys);
    const yMax = Math.max(...ys);
    const span = Math.max(xMax - xMin, yMax - yMin, 1);
    const scale = (SIZE - 2 * PAD) / span;
    return {
      sx: (x: number) => PAD + (x - xMin) * scale,
      sy: (y: number) => SIZE - PAD - (y - yMin) * scale,
    };
  }, [polygon]);

  const n = polygon.length;

  const description = (() => {
    if (!feature) return null;
    if (feature.kind === 'vertex') {
      return {
        title: 'Vertex — a torus-fixed point',
        body: 'Each corner of the polygon is a single point of the surface, and it is the one place the torus action stands still. A smooth toric surface has exactly as many fixed points as the polygon has corners.',
      };
    }
    if (feature.kind === 'edge') {
      const i = feature.index;
      const len = edgeLatticeLength(polygon[i], polygon[(i + 1) % n]);
      const si = selfInts[i];
      return {
        title: `Edge — an invariant sphere (a P¹)`,
        body: `Every edge is a whole curve inside the surface, isomorphic to P¹. This one has lattice length ${len} and self-intersection ${Number.isFinite(si) ? (Object.is(si, -0) ? 0 : si) : '?'}${
          si === -1 ? ' — the fingerprint of a blown-up point' : ''
        }. Two edges meeting at a corner are two spheres crossing at that fixed point.`,
      };
    }
    return {
      title: 'Interior — the big torus (C*)²',
      body: 'The inside of the polygon is where the surface is at its most ordinary: a dense copy of the two-dimensional torus (C*)², on which the torus acts freely. The whole surface is this torus plus the boundary curves that compactify it.',
    };
  })();

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap gap-2">
        {TORIC_PRESETS.map((p) => (
          <ToggleButton
            pressed={presetId === p.id}
            onPressedChange={() => {
              setPresetId(p.id);
              setFeature(null);
            }}
            size="default"
            key={p.id}
          >
            {p.polygonName}
          </ToggleButton>
        ))}
      </div>

      <div className="flex flex-col lg:flex-row gap-5">
        <div className="rounded-lg border border-border bg-gray-950 p-2 mx-auto">
          <svg width={SIZE} height={SIZE}>
            {/* lattice dots */}
            {Array.from({ length: 9 }, (_, i) => i - 2).map((gx) =>
              Array.from({ length: 9 }, (_, j) => j - 2).map((gy) => (
                <circle key={`${gx},${gy}`} cx={sx(gx)} cy={sy(gy)} r={1.2} fill="#1f2937" />
              ))
            )}

            {/* interior */}
            <polygon
              points={polygon.map((p) => `${sx(p.x)},${sy(p.y)}`).join(' ')}
              fill="#d946ef"
              fillOpacity={feature?.kind === 'interior' ? 0.3 : 0.12}
              stroke="none"
              onMouseEnter={() => setFeature({ kind: 'interior' })}
              onMouseLeave={() => setFeature(null)}
              style={{ cursor: 'pointer' }}
            />

            {/* edges */}
            {polygon.map((v, i) => {
              const w = polygon[(i + 1) % n];
              const hot = feature?.kind === 'edge' && feature.index === i;
              const si = selfInts[i];
              const mx = (sx(v.x) + sx(w.x)) / 2;
              const my = (sy(v.y) + sy(w.y)) / 2;
              return (
                <g key={`e${i}`}>
                  <line
                    x1={sx(v.x)}
                    y1={sy(v.y)}
                    x2={sx(w.x)}
                    y2={sy(w.y)}
                    stroke={hot ? '#f0abfc' : '#c026d3'}
                    strokeWidth={hot ? 6 : 3.2}
                    strokeLinecap="round"
                    onMouseEnter={() => setFeature({ kind: 'edge', index: i })}
                    onMouseLeave={() => setFeature(null)}
                    style={{ cursor: 'pointer' }}
                  />
                  <text
                    x={mx + fan[i].x * -13}
                    y={my + fan[i].y * 13 + 4}
                    textAnchor="middle"
                    fontSize={11}
                    fill={hot ? '#f0abfc' : '#9333ea'}
                    className="font-mono"
                    style={{ pointerEvents: 'none' }}
                  >
                    {Object.is(si, -0) ? 0 : si}
                  </text>
                </g>
              );
            })}

            {/* vertices */}
            {polygon.map((v, i) => {
              const hot = feature?.kind === 'vertex' && feature.index === i;
              return (
                <circle
                  key={`v${i}`}
                  cx={sx(v.x)}
                  cy={sy(v.y)}
                  r={hot ? 9 : 6.5}
                  fill={hot ? '#fdf4ff' : '#f0abfc'}
                  stroke="#d946ef"
                  strokeWidth={2}
                  onMouseEnter={() => setFeature({ kind: 'vertex', index: i })}
                  onMouseLeave={() => setFeature(null)}
                  style={{ cursor: 'pointer' }}
                />
              );
            })}
          </svg>
          <div className="text-[11px] text-gray-500 px-2 pb-1 text-center">
            numbers on edges are self-intersections
          </div>
        </div>

        <div className="flex-1 space-y-3">
          <div className="bg-primary/10 border border-fuchsia-200 dark:border-fuchsia-900 rounded-md p-4">
            <div className="text-xs uppercase tracking-wide text-module mb-1">
              This polygon is
            </div>
            <div className="text-base font-semibold text-module mb-2">
              {preset.varietyName}
            </div>
            <p className="text-sm text-foreground/80">{preset.wowFact}</p>
          </div>

          <div className="bg-muted/50 rounded-md p-4 min-h-[120px]">
            {description ? (
              <>
                <div className="text-sm font-semibold text-module mb-1">
                  {description.title}
                </div>
                <p className="text-sm text-foreground/80">{description.body}</p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Hover a corner, an edge, or the interior. Each part of the polygon is a part of the
                surface: corners are points, edges are spheres, and the inside is a torus.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-muted/50 rounded-md p-3 text-center">
              <div className="text-2xl font-bold text-module">
                {points.length}
              </div>
              <div className="text-xs text-muted-foreground">
                lattice points = independent sections
              </div>
            </div>
            <div className="bg-muted/50 rounded-md p-3 text-center">
              <div className="text-2xl font-bold text-module">{n}</div>
              <div className="text-xs text-muted-foreground">
                edges = boundary spheres
              </div>
            </div>
          </div>
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Counting lattice points is doing geometry. The number of lattice points in the polygon is
        the dimension of the space of sections of the corresponding line bundle — so the dilated
        triangle 2&Delta;, with its 6 lattice points, is telling you that a conic&rsquo;s equation
        has exactly 6 coefficients, and hence that conics themselves, defined up to scale, form a
        5-dimensional family. A question about counting dots has become a question about curves.
      </p>
    </div>
  );
}
