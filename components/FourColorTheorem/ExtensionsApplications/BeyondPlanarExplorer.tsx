'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Surface {
  name: string;
  genus: number;
  orientable: boolean;
  crosscaps?: number;
  chromaticNumber: number;
  heawoodNumber: number;
  description: string;
}

function heawoodFormula(genus: number): number {
  if (genus === 0) return 4; // Heawood gives 4 for sphere but proof is different
  return Math.floor((7 + Math.sqrt(48 * genus + 1)) / 2);
}

const SURFACES: Surface[] = [
  {
    name: 'Plane / Sphere',
    genus: 0,
    orientable: true,
    chromaticNumber: 4,
    heawoodNumber: heawoodFormula(0),
    description:
      'The plane and sphere are equivalent for coloring purposes. The four color theorem (proved by Appel and Haken, 1976) states that 4 colors suffice. The Heawood formula does not apply directly -- it gives an upper bound of 4 but does not prove it.',
  },
  {
    name: 'Torus',
    genus: 1,
    orientable: true,
    chromaticNumber: 7,
    heawoodNumber: heawoodFormula(1),
    description:
      'On a torus (a doughnut shape), 7 colors are both necessary and sufficient. Heawood himself settled the torus case in 1890; Ringel and Youngs completed the remaining surfaces in 1968. Seven mutually adjacent regions can be drawn on a torus.',
  },
  {
    name: 'Klein Bottle',
    genus: 2, // non-orientable genus = crosscap number
    orientable: false,
    crosscaps: 2,
    chromaticNumber: 6,
    heawoodNumber: 7,
    description:
      'The Klein bottle is a non-orientable surface. The Heawood formula gives 7, but the actual chromatic number is 6 (Franklin, 1934). This is the only non-orientable surface where the Heawood bound is not tight.',
  },
  {
    name: 'Double Torus',
    genus: 2,
    orientable: true,
    chromaticNumber: 8,
    heawoodNumber: heawoodFormula(2),
    description:
      'The double torus (genus 2, a surface with two handles) requires 8 colors. The Heawood formula gives exactly 8, and maps achieving this bound exist. This was confirmed as part of the Ringel-Youngs proof.',
  },
];

const SVG_WIDTH = 400;
const SVG_HEIGHT = 300;

function PlaneSphereMap() {
  // 4 regions requiring 4 colors on a sphere (tetrahedron-like map)
  const colors = ['#ef4444', '#3b82f6', '#22c55e', '#eab308'];
  return (
    <svg viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`} className="w-full">
      {/* Four mutually adjacent regions */}
      <polygon points="200,30 350,250 50,250" fill={colors[0]} stroke="#374151" strokeWidth={2} />
      <polygon points="200,30 350,250 200,190" fill={colors[1]} stroke="#374151" strokeWidth={2} />
      <polygon points="200,30 50,250 200,190" fill={colors[2]} stroke="#374151" strokeWidth={2} />
      <polygon points="50,250 350,250 200,190" fill={colors[3]} stroke="#374151" strokeWidth={2} />
      <text x={200} y={100} textAnchor="middle" className="text-xs fill-white font-bold">Region 1</text>
      <text x={270} y={220} textAnchor="middle" className="text-xs fill-white font-bold">Region 2</text>
      <text x={130} y={220} textAnchor="middle" className="text-xs fill-white font-bold">Region 3</text>
      <text x={200} y={240} textAnchor="middle" className="text-xs fill-white font-bold">Region 4</text>
      <text x={200} y={280} textAnchor="middle" className="text-xs fill-gray-500 dark:fill-gray-400">
        4 mutually adjacent regions (tetrahedron projection)
      </text>
    </svg>
  );
}

function TorusMap() {
  // Flat torus: rectangle with edge identifications showing 7 regions
  const colors = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316', '#06b6d4'];
  const labels = ['1', '2', '3', '4', '5', '6', '7'];
  // 7-region torus map: hexagonal tiling on flat torus
  // Simplified: show a rectangle with identified edges and 7 colored regions
  const w = 320;
  const h = 200;
  const ox = 40;
  const oy = 30;

  return (
    <svg viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`} className="w-full">
      {/* Background rectangle */}
      <rect x={ox} y={oy} width={w} height={h} fill="none" stroke="#374151" strokeWidth={2} />

      {/* 7 regions arranged in the flat torus */}
      {/* Row 1 */}
      <rect x={ox} y={oy} width={w / 3} height={h / 3} fill={colors[0]} stroke="#374151" strokeWidth={1} />
      <rect x={ox + w / 3} y={oy} width={w / 3} height={h / 3} fill={colors[1]} stroke="#374151" strokeWidth={1} />
      <rect x={ox + (2 * w) / 3} y={oy} width={w / 3} height={h / 3} fill={colors[2]} stroke="#374151" strokeWidth={1} />
      {/* Row 2 - offset */}
      <rect x={ox} y={oy + h / 3} width={w / 4} height={h / 3} fill={colors[3]} stroke="#374151" strokeWidth={1} />
      <rect x={ox + w / 4} y={oy + h / 3} width={w / 4} height={h / 3} fill={colors[4]} stroke="#374151" strokeWidth={1} />
      <rect x={ox + w / 2} y={oy + h / 3} width={w / 4} height={h / 3} fill={colors[5]} stroke="#374151" strokeWidth={1} />
      <rect x={ox + (3 * w) / 4} y={oy + h / 3} width={w / 4} height={h / 3} fill={colors[6]} stroke="#374151" strokeWidth={1} />
      {/* Row 3 - wraps to meet row 1 via identification */}
      <rect x={ox} y={oy + (2 * h) / 3} width={w / 3} height={h / 3} fill={colors[4]} stroke="#374151" strokeWidth={1} />
      <rect x={ox + w / 3} y={oy + (2 * h) / 3} width={w / 3} height={h / 3} fill={colors[5]} stroke="#374151" strokeWidth={1} />
      <rect x={ox + (2 * w) / 3} y={oy + (2 * h) / 3} width={w / 3} height={h / 3} fill={colors[6]} stroke="#374151" strokeWidth={1} />

      {/* Labels */}
      {[0, 1, 2].map((i) => (
        <text key={`r1-${i}`} x={ox + (i * w) / 3 + w / 6} y={oy + h / 6 + 4} textAnchor="middle" className="text-xs fill-white font-bold">
          {labels[i]}
        </text>
      ))}
      {[3, 4, 5, 6].map((i, idx) => (
        <text key={`r2-${i}`} x={ox + (idx * w) / 4 + w / 8} y={oy + h / 2 + 4} textAnchor="middle" className="text-xs fill-white font-bold">
          {labels[i]}
        </text>
      ))}
      {[4, 5, 6].map((i, idx) => (
        <text key={`r3-${i}`} x={ox + (idx * w) / 3 + w / 6} y={oy + (5 * h) / 6 + 4} textAnchor="middle" className="text-xs fill-white font-bold">
          {labels[i]}
        </text>
      ))}

      {/* Edge identification arrows - top/bottom */}
      <defs>
        <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
          <polygon points="0 0, 8 3, 0 6" fill="#3b82f6" />
        </marker>
        <marker id="arrowhead2" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
          <polygon points="0 0, 8 3, 0 6" fill="#ef4444" />
        </marker>
      </defs>
      {/* Top edge arrows (blue) */}
      <line x1={ox + 20} y1={oy - 8} x2={ox + w / 2 - 10} y2={oy - 8} stroke="#3b82f6" strokeWidth={2} markerEnd="url(#arrowhead)" />
      {/* Bottom edge arrows (blue, same direction) */}
      <line x1={ox + 20} y1={oy + h + 8} x2={ox + w / 2 - 10} y2={oy + h + 8} stroke="#3b82f6" strokeWidth={2} markerEnd="url(#arrowhead)" />
      {/* Left edge arrows (red) */}
      <line x1={ox - 8} y1={oy + 20} x2={ox - 8} y2={oy + h / 2 - 10} stroke="#ef4444" strokeWidth={2} markerEnd="url(#arrowhead2)" />
      {/* Right edge arrows (red, same direction) */}
      <line x1={ox + w + 8} y1={oy + 20} x2={ox + w + 8} y2={oy + h / 2 - 10} stroke="#ef4444" strokeWidth={2} markerEnd="url(#arrowhead2)" />

      <text x={200} y={oy + h + 28} textAnchor="middle" className="text-xs fill-gray-500 dark:fill-gray-400">
        Flat torus: opposite edges identified (matching arrows)
      </text>
    </svg>
  );
}

function KleinBottleMap() {
  const colors = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316'];
  const w = 320;
  const h = 200;
  const ox = 40;
  const oy = 30;

  return (
    <svg viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`} className="w-full">
      <rect x={ox} y={oy} width={w} height={h} fill="none" stroke="#374151" strokeWidth={2} />

      {/* 6 regions */}
      <rect x={ox} y={oy} width={w / 3} height={h / 2} fill={colors[0]} stroke="#374151" strokeWidth={1} />
      <rect x={ox + w / 3} y={oy} width={w / 3} height={h / 2} fill={colors[1]} stroke="#374151" strokeWidth={1} />
      <rect x={ox + (2 * w) / 3} y={oy} width={w / 3} height={h / 2} fill={colors[2]} stroke="#374151" strokeWidth={1} />
      <rect x={ox} y={oy + h / 2} width={w / 3} height={h / 2} fill={colors[3]} stroke="#374151" strokeWidth={1} />
      <rect x={ox + w / 3} y={oy + h / 2} width={w / 3} height={h / 2} fill={colors[4]} stroke="#374151" strokeWidth={1} />
      <rect x={ox + (2 * w) / 3} y={oy + h / 2} width={w / 3} height={h / 2} fill={colors[5]} stroke="#374151" strokeWidth={1} />

      {/* Labels */}
      {colors.map((_, i) => (
        <text
          key={`kl-${i}`}
          x={ox + ((i % 3) * w) / 3 + w / 6}
          y={oy + (Math.floor(i / 3) * h) / 2 + h / 4 + 4}
          textAnchor="middle"
          className="text-xs fill-white font-bold"
        >
          {i + 1}
        </text>
      ))}

      {/* Edge identifications */}
      <defs>
        <marker id="kb-arrow-blue" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
          <polygon points="0 0, 8 3, 0 6" fill="#3b82f6" />
        </marker>
        <marker id="kb-arrow-red" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
          <polygon points="0 0, 8 3, 0 6" fill="#ef4444" />
        </marker>
        <marker id="kb-arrow-red-rev" markerWidth="8" markerHeight="6" refX="0" refY="3" orient="auto">
          <polygon points="8 0, 0 3, 8 6" fill="#ef4444" />
        </marker>
      </defs>
      {/* Top/bottom: same direction (torus-like) */}
      <line x1={ox + 20} y1={oy - 8} x2={ox + w / 2 - 10} y2={oy - 8} stroke="#3b82f6" strokeWidth={2} markerEnd="url(#kb-arrow-blue)" />
      <line x1={ox + 20} y1={oy + h + 8} x2={ox + w / 2 - 10} y2={oy + h + 8} stroke="#3b82f6" strokeWidth={2} markerEnd="url(#kb-arrow-blue)" />
      {/* Left/right: opposite direction (Klein bottle) */}
      <line x1={ox - 8} y1={oy + 20} x2={ox - 8} y2={oy + h / 2 - 10} stroke="#ef4444" strokeWidth={2} markerEnd="url(#kb-arrow-red)" />
      <line x1={ox + w + 8} y1={oy + h / 2 - 10} x2={ox + w + 8} y2={oy + 20} stroke="#ef4444" strokeWidth={2} markerEnd="url(#kb-arrow-red)" />

      <text x={200} y={oy + h + 28} textAnchor="middle" className="text-xs fill-gray-500 dark:fill-gray-400">
        Klein bottle: top/bottom same direction, left/right reversed
      </text>
    </svg>
  );
}

function DoubleTorusMap() {
  const colors = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316', '#06b6d4', '#ec4899'];
  const w = 320;
  const h = 200;
  const ox = 40;
  const oy = 30;

  return (
    <svg viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`} className="w-full">
      {/* Octagonal fundamental domain for genus 2 */}
      <rect x={ox} y={oy} width={w} height={h} fill="none" stroke="#374151" strokeWidth={2} />

      {/* 8 regions */}
      <rect x={ox} y={oy} width={w / 4} height={h / 2} fill={colors[0]} stroke="#374151" strokeWidth={1} />
      <rect x={ox + w / 4} y={oy} width={w / 4} height={h / 2} fill={colors[1]} stroke="#374151" strokeWidth={1} />
      <rect x={ox + w / 2} y={oy} width={w / 4} height={h / 2} fill={colors[2]} stroke="#374151" strokeWidth={1} />
      <rect x={ox + (3 * w) / 4} y={oy} width={w / 4} height={h / 2} fill={colors[3]} stroke="#374151" strokeWidth={1} />
      <rect x={ox} y={oy + h / 2} width={w / 4} height={h / 2} fill={colors[4]} stroke="#374151" strokeWidth={1} />
      <rect x={ox + w / 4} y={oy + h / 2} width={w / 4} height={h / 2} fill={colors[5]} stroke="#374151" strokeWidth={1} />
      <rect x={ox + w / 2} y={oy + h / 2} width={w / 4} height={h / 2} fill={colors[6]} stroke="#374151" strokeWidth={1} />
      <rect x={ox + (3 * w) / 4} y={oy + h / 2} width={w / 4} height={h / 2} fill={colors[7]} stroke="#374151" strokeWidth={1} />

      {/* Labels */}
      {colors.map((_, i) => (
        <text
          key={`dt-${i}`}
          x={ox + ((i % 4) * w) / 4 + w / 8}
          y={oy + (Math.floor(i / 4) * h) / 2 + h / 4 + 4}
          textAnchor="middle"
          className="text-xs fill-white font-bold"
        >
          {i + 1}
        </text>
      ))}

      {/* Edge identification arrows */}
      <defs>
        <marker id="dt-arrow-a" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
          <polygon points="0 0, 8 3, 0 6" fill="#3b82f6" />
        </marker>
        <marker id="dt-arrow-b" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
          <polygon points="0 0, 8 3, 0 6" fill="#ef4444" />
        </marker>
      </defs>
      <line x1={ox + 20} y1={oy - 8} x2={ox + w / 4 - 10} y2={oy - 8} stroke="#3b82f6" strokeWidth={2} markerEnd="url(#dt-arrow-a)" />
      <line x1={ox + w / 4 + 20} y1={oy - 8} x2={ox + w / 2 - 10} y2={oy - 8} stroke="#ef4444" strokeWidth={2} markerEnd="url(#dt-arrow-b)" />
      <line x1={ox + 20} y1={oy + h + 8} x2={ox + w / 4 - 10} y2={oy + h + 8} stroke="#3b82f6" strokeWidth={2} markerEnd="url(#dt-arrow-a)" />
      <line x1={ox + w / 4 + 20} y1={oy + h + 8} x2={ox + w / 2 - 10} y2={oy + h + 8} stroke="#ef4444" strokeWidth={2} markerEnd="url(#dt-arrow-b)" />

      <text x={200} y={oy + h + 28} textAnchor="middle" className="text-xs fill-gray-500 dark:fill-gray-400">
        Double torus fundamental domain: genus 2 with edge identifications
      </text>
    </svg>
  );
}

export function BeyondPlanarExplorer() {
  const [surfaceIndex, setSurfaceIndex] = useState(0);
  const surface = SURFACES[surfaceIndex];

  const renderMap = () => {
    switch (surfaceIndex) {
      case 0:
        return <PlaneSphereMap />;
      case 1:
        return <TorusMap />;
      case 2:
        return <KleinBottleMap />;
      case 3:
        return <DoubleTorusMap />;
      default:
        return null;
    }
  };

  return (
    <div className="bg-card rounded-lg border border-border p-4">
      {/* Surface selector */}
      <div className="flex flex-wrap gap-2 mb-4">
        {SURFACES.map((s, i) => (
          <ToggleButton
            pressed={surfaceIndex === i}
            onPressedChange={() => setSurfaceIndex(i)}
            size="default"
            key={s.name}
          >
            {s.name}
          </ToggleButton>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Map visualization */}
        <div className="border border-border rounded bg-muted/50 p-2">
          {renderMap()}
        </div>

        {/* Info panel */}
        <div>
          <h4 className="text-lg font-semibold text-foreground mb-2">
            {surface.name}
          </h4>

          <div className="space-y-3">
            <div className="bg-muted/50 rounded p-3 border border-border">
              <p className="text-xs text-muted-foreground mb-1">Surface properties</p>
              <p className="text-sm text-foreground">
                <strong>Genus:</strong> {surface.genus}
                {' | '}
                <strong>{surface.orientable ? 'Orientable' : 'Non-orientable'}</strong>
              </p>
            </div>

            <div className="bg-primary/10 rounded p-3 border border-primary/30">
              <p className="text-xs text-module mb-1">Chromatic number</p>
              <p className="text-2xl font-bold text-module">
                {surface.chromaticNumber}
              </p>
            </div>

            <div className="bg-muted/50 rounded p-3 border border-border">
              <p className="text-xs text-muted-foreground mb-1">Heawood formula</p>
              <p className="text-sm font-mono text-foreground mb-1">
                H(g) = floor( (7 + √(48g + 1)) / 2 )
              </p>
              {!surface.orientable && surface.crosscaps ? (
                <>
                  <p className="text-sm font-mono text-foreground/80">
                    Non-orientable, {surface.crosscaps} crosscaps: H = floor( (7 + √({24 * surface.crosscaps + 1})) / 2 )
                    {' = '}
                    floor({((7 + Math.sqrt(24 * surface.crosscaps + 1)) / 2).toFixed(2)})
                    {' = '}
                    <strong>{surface.heawoodNumber}</strong>
                  </p>
                  <p className="text-sm text-foreground/80 mt-1">
                    The formula&apos;s value is not tight here: the true chromatic number is {surface.chromaticNumber}.
                  </p>
                </>
              ) : surface.genus > 0 ? (
                <p className="text-sm font-mono text-foreground/80">
                  H({surface.genus}) = floor( (7 + √({48 * surface.genus + 1})) / 2 )
                  {' = '}
                  floor( (7 + {Math.sqrt(48 * surface.genus + 1).toFixed(2)}) / 2 )
                  {' = '}
                  floor({((7 + Math.sqrt(48 * surface.genus + 1)) / 2).toFixed(2)})
                  {' = '}
                  <strong>{surface.heawoodNumber}</strong>
                </p>
              ) : (
                <p className="text-sm text-foreground/80">
                  For genus 0, the formula gives 4 but the four color theorem requires a separate (much harder) proof.
                </p>
              )}
            </div>

            <p className="text-sm text-foreground/80">{surface.description}</p>

            {surface.genus === 0 && (
              <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded p-3 text-sm text-yellow-700 dark:text-yellow-300">
                <strong>The hard case:</strong> For the plane the Heawood formula gives the right value, 4, but Heawood&apos;s counting argument cannot prove it here — a separate proof took over a century and a computer. (The Klein bottle is the only surface where the formula&apos;s value is actually wrong.)
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
