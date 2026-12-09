import React from 'react';
import type { Drawing, Vec2 } from '@/lib/knots/layout';
import { INK } from '../shared/palette';

/**
 * Crossing signs written beside each crossing (emerald + and rose −), leaving the crossing itself
 * clear so over and under stay readable. Pass a normalised drawing and use DiagramView's `raw`.
 */
export function signLabels(drawing: Drawing, signs: readonly (1 | -1)[], picked: number | null = null) {
  return function SignOverlay(toScreen: (p: Vec2) => Vec2) {
    return (
      <g pointerEvents="none">
        {drawing.crossings.map((c, i) => {
          const s = signs[i];
          if (s === undefined) return null;
          const [x, y] = toScreen(c.p);
          const colour = s === 1 ? INK.positive : INK.negative;
          // Push the label outwards from the middle of the picture, where there is usually room.
          const dx = x - 150, dy = y - 150;
          const l = Math.hypot(dx, dy) || 1;
          const lx = x + (15 * (dx || 1)) / l, ly = y + (15 * (dy || -1)) / l;
          return (
            <g key={i}>
              {i === picked && <circle cx={x} cy={y} r={11} fill="none" stroke={INK.highlight} strokeWidth={2} />}
              <circle cx={lx} cy={ly} r={7.5} fill={INK.background} stroke={colour} strokeWidth={1.4} />
              <text x={lx} y={ly + 4.2} textAnchor="middle" fontSize={12} fontWeight={800} fill={colour}>
                {s === 1 ? '+' : '−'}
              </text>
            </g>
          );
        })}
      </g>
    );
  };
}
