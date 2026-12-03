'use client';

import React, { useState } from 'react';
import { ToggleButton } from '@/components/shared/DemoControls';

/**
 * Demo 4: Vector Space Category Tour
 * Grid transformations for linear maps, matrix display
 */
export function VectorSpaceCategoryTour() {
  const [matrix, setMatrix] = useState<[[number, number], [number, number]]>([[2, 1], [0, 1]]);

  const presets: { name: string; m: [[number, number], [number, number]] }[] = [
    { name: 'Shear', m: [[1, 1], [0, 1]] },
    { name: 'Scale', m: [[2, 0], [0, 2]] },
    { name: 'Rotate 90°', m: [[0, -1], [1, 0]] },
    { name: 'Projection', m: [[1, 0], [0, 0]] },
  ];

  // Transform point by matrix
  const transform = (x: number, y: number): [number, number] => {
    return [
      matrix[0][0] * x + matrix[0][1] * y,
      matrix[1][0] * x + matrix[1][1] * y,
    ];
  };

  const det = matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0];
  const isIso = Math.abs(det) > 0.001;

  // Grid lines
  const gridLines: { x1: number; y1: number; x2: number; y2: number }[] = [];
  for (let i = -3; i <= 3; i++) {
    gridLines.push({ x1: i, y1: -3, x2: i, y2: 3 });
    gridLines.push({ x1: -3, y1: i, x2: 3, y2: i });
  }

  const scale = 25;
  const cx = 150;
  const cy = 100;

  const toSVG = (x: number, y: number) => ({
    x: cx + x * scale,
    y: cy - y * scale,
  });

  return (
    <div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {presets.map((p, i) => (
          <ToggleButton
            pressed={JSON.stringify(matrix) === JSON.stringify(p.m)}
            onPressedChange={() => setMatrix(p.m)}
            size="default"
            key={i}
          >
            {p.name}
          </ToggleButton>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-4 mb-4">
        {/* Original grid */}
        <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden">
          <div className="text-center text-xs font-bold text-muted-foreground pt-2">Before (R²)</div>
          <svg viewBox="0 0 300 200" className="w-full h-auto">
            {gridLines.map((l, i) => {
              const p1 = toSVG(l.x1, l.y1);
              const p2 = toSVG(l.x2, l.y2);
              return <line key={i} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="currentColor" strokeWidth="0.5" opacity="0.15" />;
            })}
            {/* Basis vectors */}
            {(() => { const e1 = toSVG(1, 0); return <line x1={cx} y1={cy} x2={e1.x} y2={e1.y} className="stroke-indigo-500" strokeWidth="2.5" />; })()}
            {(() => { const e2 = toSVG(0, 1); return <line x1={cx} y1={cy} x2={e2.x} y2={e2.y} className="stroke-violet-500" strokeWidth="2.5" />; })()}
            <circle cx={cx} cy={cy} r={3} className="fill-gray-500" />
          </svg>
        </div>

        {/* Transformed grid */}
        <div className="bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950 dark:to-violet-950 rounded-lg overflow-hidden">
          <div className="text-center text-xs font-bold text-muted-foreground pt-2">After (T applied)</div>
          <svg viewBox="0 0 300 200" className="w-full h-auto">
            {gridLines.map((l, i) => {
              const [tx1, ty1] = transform(l.x1, l.y1);
              const [tx2, ty2] = transform(l.x2, l.y2);
              const p1 = toSVG(tx1, ty1);
              const p2 = toSVG(tx2, ty2);
              return <line key={i} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} className="stroke-amber-400" strokeWidth="0.5" opacity="0.3" />;
            })}
            {/* Transformed basis vectors */}
            {(() => { const [x, y] = transform(1, 0); const p = toSVG(x, y); return <line x1={cx} y1={cy} x2={p.x} y2={p.y} className="stroke-indigo-500" strokeWidth="2.5" />; })()}
            {(() => { const [x, y] = transform(0, 1); const p = toSVG(x, y); return <line x1={cx} y1={cy} x2={p.x} y2={p.y} className="stroke-violet-500" strokeWidth="2.5" />; })()}
            <circle cx={cx} cy={cy} r={3} className="fill-gray-500" />
          </svg>
        </div>
      </div>

      {/* Matrix Display */}
      <div className="flex items-center justify-center gap-4 mb-4">
        <div className="font-mono text-sm bg-muted/50 rounded-lg px-4 py-2 border border-border">
          <div className="text-center text-foreground/80">
            [ {matrix[0][0]} &nbsp; {matrix[0][1]} ]
          </div>
          <div className="text-center text-foreground/80">
            [ {matrix[1][0]} &nbsp; {matrix[1][1]} ]
          </div>
        </div>
        <div className="text-sm">
          <div className="text-muted-foreground">det = <strong className={isIso ? 'text-green-600' : 'text-red-600'}>{det}</strong></div>
          <div className={`text-xs font-medium ${isIso ? 'text-green-600' : 'text-red-600'}`}>
            {isIso ? 'Invertible (isomorphism)' : 'Singular (not iso)'}
          </div>
        </div>
      </div>

    </div>
  );
}
