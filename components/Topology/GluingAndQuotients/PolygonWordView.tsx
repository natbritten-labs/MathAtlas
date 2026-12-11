'use client';

import React from 'react';
import { polygonCorners, type P2 } from '@/lib/topology/polygonWalk';
import { displayLabel, letterCounts, vertexClasses, type Word } from '@/lib/topology/surfaceWords';
import { INK } from '../shared/palette';

/**
 * A polygon with its edges labelled by a word: each letter in its own colour with an arrow, unglued
 * edges dashed, and every corner dotted in the colour of the point it becomes after gluing.
 */

const EDGE_COLOURS = ['#38bdf8', '#fbbf24', '#34d399', '#f472b6', '#fb923c', '#a3e635', '#2dd4bf', '#e879f9', '#93c5fd', '#fca5a5', '#c4b5fd', '#fde68a'];
const VERTEX_COLOURS = ['#f8fafc', '#fde047', '#fb7185', '#2dd4bf', '#c084fc', '#a3e635', '#fb923c', '#93c5fd'];

/** A colour per letter, by order of first appearance, unless an order is given. */
export function letterColours(labels: string[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const l of labels) if (!map.has(l)) map.set(l, EDGE_COLOURS[map.size % EDGE_COLOURS.length]);
  return map;
}

export const vertexColour = (k: number) => VERTEX_COLOURS[k % VERTEX_COLOURS.length];

export function PolygonWordView({
  word,
  colours,
  highlight,
  cut,
  cornerClasses,
  letterTotals,
  showCorners = true,
  onEdgeClick,
  size = 300,
  ariaLabel,
  children,
}: {
  word: Word;
  colours?: Map<string, string>;
  /** A letter whose two edges are drawn thicker. */
  highlight?: string | null;
  /** A diagonal between two corners, drawn dashed in yellow. */
  cut?: [number, number] | null;
  /** Point classes of the corners, when the polygon is one of several faces. */
  cornerClasses?: number[];
  /** How often each letter is used across all faces, when the polygon is one of several. */
  letterTotals?: Map<string, number>;
  showCorners?: boolean;
  onEdgeClick?: (k: number) => void;
  size?: number;
  ariaLabel: string;
  /** Extra SVG drawn in polygon coordinates (circumradius 1, y up). */
  children?: React.ReactNode;
}) {
  const n = word.length;
  const corners = polygonCorners(Math.max(n, 2));
  // A 2-gon is drawn as a disc split into two arcs.
  const twoGon = n === 2;
  const cols = colours ?? letterColours(word.map((x) => x.label));
  const counts = letterTotals ?? letterCounts([word]);
  const classes = cornerClasses ?? (n ? vertexClasses([word])[0] : []);
  const fs = n > 14 ? 0.09 : n > 8 ? 0.11 : 0.14;
  const flipY = (p: P2): P2 => [p[0], -p[1]];

  const edgePath = (k: number) => {
    if (twoGon) {
      // Lower arc for edge 0 (from left corner to right corner), upper arc for edge 1.
      const a = flipY(corners[k]);
      const b = flipY(corners[(k + 1) % 2]);
      return `M ${a[0]} ${a[1]} A 1 1 0 0 0 ${b[0]} ${b[1]}`;
    }
    const a = flipY(corners[k]);
    const b = flipY(corners[(k + 1) % n]);
    return `M ${a[0]} ${a[1]} L ${b[0]} ${b[1]}`;
  };
  const midAndDir = (k: number): { m: P2; d: P2; out: P2 } => {
    if (twoGon) {
      const m: P2 = k === 0 ? [0, 1] : [0, -1];
      // Edge 0 runs left to right along the bottom; edge 1 right to left along the top (screen y down).
      const d: P2 = k === 0 ? [1, 0] : [-1, 0];
      return { m, d, out: k === 0 ? [0, 1] : [0, -1] };
    }
    const a = flipY(corners[k]);
    const b = flipY(corners[(k + 1) % n]);
    const m: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const d: P2 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
    const l = Math.hypot(m[0], m[1]) || 1;
    return { m, d, out: [m[0] / l, m[1] / l] };
  };

  return (
    <svg viewBox="-1.35 -1.35 2.7 2.7" width="100%" style={{ maxWidth: size, display: 'block', margin: '0 auto' }} role="img" aria-label={ariaLabel}>
      <rect x={-1.35} y={-1.35} width={2.7} height={2.7} fill={INK.background} rx={0.06} />
      {twoGon ? (
        <circle cx={0} cy={0} r={1} fill={INK.space} fillOpacity={0.16} />
      ) : (
        n > 0 && <polygon points={corners.map((c) => flipY(c).join(',')).join(' ')} fill={INK.space} fillOpacity={0.16} />
      )}
      {cut && n > 2 && (
        <line
          x1={flipY(corners[cut[0] % n])[0]}
          y1={flipY(corners[cut[0] % n])[1]}
          x2={flipY(corners[cut[1] % n])[0]}
          y2={flipY(corners[cut[1] % n])[1]}
          stroke={INK.highlight}
          strokeWidth={0.025}
          strokeDasharray="0.07 0.05"
        />
      )}
      {children}
      {word.map((x, k) => {
        const colour = cols.get(x.label) ?? INK.text;
        const free = counts.get(x.label) === 1;
        const { m, d, out } = midAndDir(k);
        const dir: P2 = x.e === 1 ? d : [-d[0], -d[1]];
        const s = 0.07;
        const tip: P2 = [m[0] + dir[0] * s, m[1] + dir[1] * s];
        const back: P2 = [m[0] - dir[0] * s, m[1] - dir[1] * s];
        const nrm: P2 = [-dir[1], dir[0]];
        const hl = highlight === x.label;
        return (
          <g
            key={k}
            onClick={onEdgeClick ? () => onEdgeClick(k) : undefined}
            role={onEdgeClick ? 'button' : undefined}
            aria-label={onEdgeClick ? `Edge ${k + 1}, letter ${displayLabel(x.label)}` : undefined}
            className={onEdgeClick ? 'cursor-pointer' : undefined}
          >
            {onEdgeClick && <path d={edgePath(k)} stroke="transparent" strokeWidth={0.18} fill="none" />}
            <path
              d={edgePath(k)}
              stroke={colour}
              strokeWidth={hl ? 0.06 : 0.035}
              fill="none"
              strokeDasharray={free ? '0.06 0.05' : undefined}
              strokeLinecap="round"
            />
            {!free && (
              <polygon
                points={[tip, [back[0] + nrm[0] * s * 0.8, back[1] + nrm[1] * s * 0.8], [back[0] - nrm[0] * s * 0.8, back[1] - nrm[1] * s * 0.8]]
                  .map((p) => p.join(','))
                  .join(' ')}
                fill={colour}
              />
            )}
            <text x={m[0] + out[0] * 0.16} y={m[1] + out[1] * 0.16 + fs * 0.35} fontSize={fs} fill={colour} textAnchor="middle" fontStyle="italic">
              {displayLabel(x.label)}
            </text>
          </g>
        );
      })}
      {showCorners &&
        n > 0 &&
        corners.slice(0, n).map((c, k) => {
          const p = flipY(c);
          return <circle key={k} cx={p[0]} cy={p[1]} r={n > 14 ? 0.035 : 0.05} fill={vertexColour(classes[k] ?? 0)} stroke={INK.background} strokeWidth={0.015} />;
        })}
    </svg>
  );
}
