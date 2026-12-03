'use client';

import React from 'react';
import { polygonLayout, type Pt } from '@/lib/poincare/gluing';
import { formatSurfaceWord, type EdgeLabel } from '@/lib/poincare/surfaces';
import { GLUE, INK } from '../shared/canvas';

/**
 * A gluing diagram drawn in SVG: a regular polygon whose edges are coloured by letter (GLUE) with
 * arrows, corners coloured by the point of the surface they become, an optional cut (a dashed
 * INK.cut line) and an optional new letter picked out with an INK.cut glow.
 */

/** Colours for the corner classes: corners of one colour become one point of the surface. */
export const CORNER = ['#f1f5f9', '#f472b6', '#2dd4bf', '#a78bfa', '#fb923c', '#a3e635', '#fde68a', '#e879f9', '#94a3b8', '#67e8f9'];

export const letterColour = (letter: string) => GLUE[(letter.charCodeAt(0) - 97 + GLUE.length * 4) % GLUE.length];

const fmt = (n: number) => Number(n.toFixed(4));
const P = (p: Pt) => `${fmt(p[0])} ${fmt(-p[1])}`;

export function PolygonDiagram({
  edges,
  vertexClass,
  focus = [],
  cut,
  fresh,
  className = 'h-[260px] w-full sm:h-[300px]',
  label,
}: {
  edges: readonly EdgeLabel[];
  vertexClass?: readonly number[];
  focus?: readonly number[];
  cut?: [number, number];
  fresh?: string;
  className?: string;
  /** A caption drawn at the top of the picture. */
  label?: string;
}) {
  const n = edges.length;
  const layout = polygonLayout(n);
  const font = Math.max(0.1, Math.min(0.19, 2.4 / Math.max(n, 1)));
  const head = Math.max(0.05, Math.min(0.1, 1.1 / Math.max(n, 1)));
  const word = n ? formatSurfaceWord(edges) : 'empty';
  return (
    <svg viewBox="-1.55 -1.55 3.1 3.1" className={className} role="img" aria-label={`Gluing diagram for the word ${word}`}>
      <rect x={-1.55} y={-1.55} width={3.1} height={3.1} fill={INK.background} />
      {label && (
        <text x={-1.48} y={-1.4} fontSize={0.13} fill={INK.muted} dominantBaseline="hanging">
          {label}
        </text>
      )}
      {!layout ? (
        <text x={0} y={0} fontSize={0.14} fill={INK.muted} textAnchor="middle">
          {n === 0 ? 'Type or tap some letters' : 'A polygon needs at least two edges'}
        </text>
      ) : (
        <>
          <path
            d={`M ${P(layout.edges[0].start)} ${layout.edges.map((e) => `Q ${P(e.control)} ${P(e.end)}`).join(' ')} Z`}
            fill={INK.surfaceSoft}
            stroke="none"
          />
          {/* glows under the edges */}
          {layout.edges.map((e, i) => {
            const isFresh = fresh !== undefined && edges[i].letter === fresh;
            const isFocus = focus.includes(i);
            if (!isFresh && !isFocus) return null;
            return (
              <path
                key={`g${i}`}
                d={`M ${P(e.start)} Q ${P(e.control)} ${P(e.end)}`}
                fill="none"
                stroke={isFresh ? INK.cut : letterColour(edges[i].letter)}
                strokeOpacity={0.35}
                strokeWidth={0.13}
                strokeLinecap="round"
              />
            );
          })}
          {layout.edges.map((e, i) => {
            const colour = letterColour(edges[i].letter);
            const t: Pt = [e.tangent[0] * edges[i].dir, e.tangent[1] * edges[i].dir];
            const m = e.mid;
            const tip: Pt = [m[0] + t[0] * head * 0.8, m[1] + t[1] * head * 0.8];
            const base: Pt = [m[0] - t[0] * head * 0.6, m[1] - t[1] * head * 0.6];
            const side: Pt = [-t[1] * head * 0.65, t[0] * head * 0.65];
            const lab: Pt = [m[0] + e.normal[0] * (font * 0.95), m[1] + e.normal[1] * (font * 0.95)];
            const isFocus = focus.includes(i);
            return (
              <g key={i}>
                <path d={`M ${P(e.start)} Q ${P(e.control)} ${P(e.end)}`} fill="none" stroke={colour} strokeWidth={isFocus ? 0.055 : 0.035} strokeLinecap="round" />
                <path d={`M ${P(tip)} L ${P([base[0] + side[0], base[1] + side[1]])} L ${P([base[0] - side[0], base[1] - side[1]])} Z`} fill={colour} />
                <text
                  x={fmt(lab[0])}
                  y={fmt(-lab[1])}
                  fontSize={font}
                  fill={colour}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontStyle="italic"
                  fontFamily="Georgia, serif"
                >
                  {edges[i].letter}
                </text>
              </g>
            );
          })}
          {cut && cut[0] !== cut[1] && cut[0] >= 0 && cut[1] >= 0 && cut[0] < n && cut[1] < n && <Cut layout={layout.corners} cut={cut} n={n} fresh={fresh} font={font} />}
          {layout.corners.map((c, k) => (
            <circle
              key={`c${k}`}
              cx={fmt(c[0])}
              cy={fmt(-c[1])}
              r={Math.max(0.03, Math.min(0.055, 0.5 / n))}
              fill={vertexClass ? CORNER[vertexClass[k] % CORNER.length] : INK.muted}
              stroke={INK.background}
              strokeWidth={0.015}
            />
          ))}
        </>
      )}
    </svg>
  );
}

function Cut({ layout, cut, n, fresh, font }: { layout: Pt[]; cut: [number, number]; n: number; fresh?: string; font: number }) {
  const a = layout[cut[0]];
  const b = layout[cut[1]];
  const mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const adjacent = (cut[1] - cut[0] + n) % n === 1 || (cut[0] - cut[1] + n) % n === 1;
  // A cut between neighbouring corners would sit on top of an edge: bow it inwards.
  const control: Pt = adjacent ? [mid[0] * 0.45, mid[1] * 0.45] : mid;
  const labelAt: Pt = adjacent ? [mid[0] * 0.6, mid[1] * 0.6] : mid;
  // Nudge the label off the line.
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const off: Pt = [(-dy / len) * font * 0.75, (dx / len) * font * 0.75];
  return (
    <g>
      <path d={`M ${P(a)} Q ${P(control)} ${P(b)}`} fill="none" stroke={INK.cut} strokeWidth={0.03} strokeDasharray="0.07 0.05" />
      {fresh && (
        <text
          x={fmt(labelAt[0] + off[0])}
          y={fmt(-(labelAt[1] + off[1]))}
          fontSize={font}
          fill={INK.cut}
          textAnchor="middle"
          dominantBaseline="central"
          fontStyle="italic"
          fontFamily="Georgia, serif"
        >
          {fresh}
        </text>
      )}
    </g>
  );
}
