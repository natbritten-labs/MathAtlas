'use client';

import React from 'react';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import type { LaidOutNode } from '@/lib/data-structures/trees';
import { INK } from './palette';

/**
 * A binary tree drawn with each node in the column of its in-order rank and the row of its depth,
 * so the keys read left to right in sorted order. `fill` colours a node, `edge` the link from its
 * parent (red links in a red–black tree), `caption` puts a note under it. Tapping a node calls
 * `onNodeClick`; every demo that uses it also takes keys typed into a text field.
 */
export function TreeView({
  nodes,
  fill,
  edge,
  caption,
  onNodeClick,
  label,
  rowHeight = 46,
  minHeight = 120,
  empty = 'The tree is empty.',
}: {
  nodes: readonly LaidOutNode[];
  fill?: (n: LaidOutNode) => string;
  edge?: (child: LaidOutNode) => string;
  caption?: (n: LaidOutNode) => string | null;
  onNodeClick?: (key: number) => void;
  label: string;
  rowHeight?: number;
  minHeight?: number;
  empty?: string;
}) {
  const depth = nodes.reduce((m, n) => Math.max(m, n.depth), 0);
  const hasCaption = !!caption;
  const height = Math.max(minHeight, 24 + (depth + 1) * rowHeight + (hasCaption ? 12 : 0));
  const byKey = new Map(nodes.map((n) => [n.key, n]));
  return (
    <PixelSvg height={height} label={label}>
      {(w, h) => {
        const pad = 10;
        const cols = Math.max(1, nodes.length);
        const colW = (w - 2 * pad) / cols;
        const r = Math.max(4, Math.min(15, colW * 0.42));
        const showText = colW >= 17;
        const X = (n: LaidOutNode) => pad + (n.x + 0.5) * colW;
        const Y = (n: LaidOutNode) => 22 + n.depth * rowHeight;
        return (
          <g>
            <rect x={0} y={0} width={w} height={h} fill={INK.background} />
            {!nodes.length && (
              <text x={w / 2} y={h / 2} textAnchor="middle" fontSize={12} fill={INK.dim}>
                {empty}
              </text>
            )}
            {nodes.map((n) => {
              const p = n.parent === null ? undefined : byKey.get(n.parent);
              if (!p) return null;
              return <line key={`e${n.key}`} x1={X(p)} y1={Y(p)} x2={X(n)} y2={Y(n)} stroke={edge ? edge(n) : INK.axis} strokeWidth={edge && edge(n) === INK.red ? 3 : 1.5} />;
            })}
            {nodes.map((n) => (
              <g
                key={n.key}
                onClick={onNodeClick ? () => onNodeClick(n.key) : undefined}
                style={{ cursor: onNodeClick ? 'pointer' : undefined }}
              >
                <circle cx={X(n)} cy={Y(n)} r={r} fill={fill ? fill(n) : INK.item} stroke={INK.background} strokeWidth={1.5} />
                {onNodeClick && <circle cx={X(n)} cy={Y(n)} r={Math.max(r, 14)} fill="transparent" />}
                {showText && (
                  <text x={X(n)} y={Y(n) + 4} textAnchor="middle" fontSize={r >= 12 ? 12 : 10} fontWeight={600} fill={INK.background} pointerEvents="none">
                    {n.key}
                  </text>
                )}
                {caption && showText && caption(n) && (
                  <text x={X(n)} y={Y(n) + r + 11} textAnchor="middle" fontSize={10} fill={INK.dim} pointerEvents="none">
                    {caption(n)}
                  </text>
                )}
              </g>
            ))}
          </g>
        );
      }}
    </PixelSvg>
  );
}
