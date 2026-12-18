'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { allShapes, catalanByRecurrence, dyckPath, shapeKey, shapeSize } from '@/lib/data-structures/catalan';
import { INK } from '../shared/palette';
import { ShapeView } from './ShapeView';

/** Every binary tree shape with n nodes. Pick one to see its balanced brackets and mountain path. */
export function ShapesDemo() {
  const [n, setN] = useState(4);
  const [pick, setPick] = useState(5);
  const shapes = useMemo(() => allShapes(n), [n]);
  const c = useMemo(() => catalanByRecurrence(n), [n]);
  const index = Math.min(pick, shapes.length - 1);
  const shape = shapes[index];
  const brackets = shapeKey(shape);
  const path = dyckPath(shape);
  const left = shapeSize(shape.left);
  const size = n <= 4 ? 52 : n === 5 ? 40 : 28;
  return (
    <DemoFrame>
      <div className="p-3" style={{ background: INK.background }}>
        <div className="flex flex-wrap justify-center gap-1" role="group" aria-label={`The ${shapes.length} shapes with ${n} nodes`}>
          {shapes.map((s, i) => (
            <button
              key={shapeKey(s)}
              type="button"
              onClick={() => setPick(i)}
              aria-label={`Shape ${i + 1}`}
              aria-pressed={i === index}
              className="rounded p-0.5"
              style={{ background: i === index ? 'rgba(244, 114, 182, 0.22)' : INK.panel, outline: i === index ? `2px solid ${INK.pointer}` : 'none' }}
            >
              <ShapeView shape={s} w={size} h={size} r={n <= 4 ? 4 : n === 5 ? 3 : 2} colour={shapeSize(s.left) === left ? INK.special : INK.item} />
            </button>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-3">
          <div className="shrink-0">
            <ShapeView shape={shape} w={120} h={120} r={9} labels colour={INK.pointer} />
          </div>
          <div className="min-w-0 flex-1">
            <PixelSvg height={120} label={`The mountain path of the chosen shape: ${brackets}`}>
              {(w, h) => {
                const dx = (w - 12) / path.length;
                const dy = (h - 40) / n;
                const base = h - 28;
                let level = 0;
                const pts = [`6,${base}`, ...path.map((s, i) => `${6 + (i + 1) * dx},${base - (level += s) * dy}`)];
                return (
                  <g>
                    <line x1={6} x2={w - 6} y1={base} y2={base} stroke={INK.axis} />
                    <polyline points={pts.join(' ')} fill="none" stroke={INK.current} strokeWidth={2.5} strokeLinejoin="round" />
                    {[...brackets].map((b, i) => (
                      <text key={i} x={6 + (i + 0.5) * dx} y={h - 8} textAnchor="middle" fontSize={14} fontWeight={700} fill={INK.current}>
                        {b}
                      </text>
                    ))}
                  </g>
                );
              }}
            </PixelSvg>
          </div>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider label="Nodes, n" value={n} min={1} max={6} onValueChange={setN} />
        <LabeledSlider label="Chosen shape" value={index + 1} min={1} max={Math.max(2, shapes.length)} onValueChange={(v) => setPick(v - 1)} disabled={shapes.length < 2} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={shapes.length} label={`shapes: the Catalan number C${['₀', '₁', '₂', '₃', '₄', '₅', '₆'][n]}`} />
          <DemoStat value={`${left} + ${n - 1 - left}`} label="nodes left and right of the root" />
          <DemoStat value={`${c[left]} × ${c[n - 1 - left]} = ${c[left] * c[n - 1 - left]}`} label="shapes with this split (violet)" />
        </div>
        <DemoCallout>
          {`Choosing the root fixes how many nodes go left, then each side takes any shape. Adding up every split: ${Array.from({ length: n }, (_, i) => `${c[i]}·${c[n - 1 - i]}`).join(' + ')} = ${c[n]}. The chosen tree is written ${brackets}: a bracket pair for the root with its left subtree inside and its right subtree after.`}
        </DemoCallout>
        <DemoNote>Violet: shapes with the same split as the one you chose. Yellow: the same shape as balanced brackets, up for ( and down for ). The path never dips below the ground, and every such path comes from exactly one tree.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
