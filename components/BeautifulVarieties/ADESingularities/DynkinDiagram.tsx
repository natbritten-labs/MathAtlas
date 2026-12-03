'use client';

import React from 'react';
import type { DynkinDiagram as DynkinDiagramData } from '@/lib/beautiful-varieties/ade';

interface DynkinDiagramSVGProps {
  diagram: DynkinDiagramData;
  /** Pixel spacing between adjacent chain nodes */
  spacing?: number;
  /** Node circle radius in pixels */
  nodeRadius?: number;
  /** Node indices to render; if omitted, all nodes are shown */
  visibleNodes?: number[];
  /** Node index to highlight (e.g. on hover) */
  highlightedNode?: number | null;
  /** Show 'Eᵢ' labels above nodes and '−2' below */
  showLabels?: boolean;
  onNodeHover?: (index: number | null) => void;
  className?: string;
}

const NODE_SUBSCRIPTS = '₀₁₂₃₄₅₆₇₈₉';

function sub(n: number): string {
  return String(n)
    .split('')
    .map((d) => NODE_SUBSCRIPTS[Number(d)])
    .join('');
}

/**
 * Renders a Dynkin diagram where each node is drawn as a small shaded sphere —
 * a reminder that in the resolution of a du Val singularity, every node is an
 * exceptional curve isomorphic to P¹ (a sphere), and every edge is a
 * transversal intersection point of two such spheres.
 */
export function DynkinDiagramSVG({
  diagram,
  spacing = 44,
  nodeRadius = 11,
  visibleNodes,
  highlightedNode = null,
  showLabels = false,
  onNodeHover,
  className = '',
}: DynkinDiagramSVGProps) {
  const gradientId = React.useId();

  const visible = visibleNodes ?? diagram.nodes.map((_, i) => i);
  const visibleSet = new Set(visible);

  const pad = nodeRadius + (showLabels ? 20 : 6);
  const xs = diagram.nodes.map((n) => n.x * spacing);
  const ys = diagram.nodes.map((n) => n.y * spacing);
  const minX = Math.min(...xs) - pad;
  const maxX = Math.max(...xs) + pad;
  const minY = Math.min(...ys) - pad;
  const maxY = Math.max(...ys) + pad;
  const width = maxX - minX;
  const height = maxY - minY;

  return (
    <svg
      viewBox={`${minX} ${minY} ${width} ${height}`}
      width={width}
      height={height}
      className={className}
      role="img"
      aria-label="Dynkin diagram"
    >
      <defs>
        <radialGradient id={gradientId} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor="#f5d0fe" />
          <stop offset="55%" stopColor="#d946ef" />
          <stop offset="100%" stopColor="#86198f" />
        </radialGradient>
      </defs>

      {diagram.edges.map(([a, b], i) => {
        if (!visibleSet.has(a) || !visibleSet.has(b)) return null;
        const isHot = highlightedNode === a || highlightedNode === b;
        return (
          <line
            key={`e${i}`}
            x1={xs[a]}
            y1={ys[a]}
            x2={xs[b]}
            y2={ys[b]}
            stroke={isHot ? '#e879f9' : '#9ca3af'}
            strokeWidth={isHot ? 3 : 2}
          />
        );
      })}

      {diagram.nodes.map((_, i) => {
        if (!visibleSet.has(i)) return null;
        const isHot = highlightedNode === i;
        return (
          <g
            key={`n${i}`}
            onMouseEnter={onNodeHover ? () => onNodeHover(i) : undefined}
            onMouseLeave={onNodeHover ? () => onNodeHover(null) : undefined}
            style={{ cursor: onNodeHover ? 'pointer' : 'default' }}
          >
            <circle
              cx={xs[i]}
              cy={ys[i]}
              r={isHot ? nodeRadius + 2 : nodeRadius}
              fill={`url(#${gradientId})`}
              stroke={isHot ? '#f0abfc' : '#701a75'}
              strokeWidth={isHot ? 2.5 : 1.5}
            />
            {showLabels && (
              <>
                <text
                  x={xs[i]}
                  y={ys[i] - nodeRadius - 6}
                  textAnchor="middle"
                  fontSize="11"
                  className="fill-gray-500 dark:fill-gray-400"
                >
                  E{sub(i + 1)}
                </text>
                <text
                  x={xs[i]}
                  y={ys[i] + nodeRadius + 14}
                  textAnchor="middle"
                  fontSize="10"
                  className="fill-fuchsia-600 dark:fill-fuchsia-400"
                >
                  −2
                </text>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
