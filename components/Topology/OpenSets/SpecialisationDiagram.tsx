'use client';

import React from 'react';
import { type Family, POINT_NAMES, indistinguishable, minimalNeighbourhood, specialisationCovers } from '@/lib/topology/finiteSpaces';
import { INK } from '../shared/palette';

/**
 * The specialisation order of a finite space drawn as a Hasse diagram: y sits above x when every
 * open set containing x also contains y (x lies in the closure of {y}). Points that no open set
 * tells apart share a node. A finite topology is determined by this picture: the open sets are
 * exactly the sets closed upwards.
 */
export function SpecialisationDiagram({ family, n, height = 150 }: { family: Family; n: number; height?: number }) {
  const covers = specialisationCovers(family, n);
  const reps: number[] = [];
  for (let x = 0; x < n; x++) if (!reps.some((r) => indistinguishable(family, n, r) & (1 << x))) reps.push(x);
  // Level: longest chain of covers ending at the node.
  const level = new Map<number, number>();
  const levelOf = (x: number): number => {
    if (level.has(x)) return level.get(x)!;
    const below = covers.filter(([, y]) => y === x).map(([a]) => a);
    const l = below.length ? 1 + Math.max(...below.map(levelOf)) : 0;
    level.set(x, l);
    return l;
  };
  reps.forEach(levelOf);
  const maxLevel = Math.max(0, ...reps.map((r) => level.get(r)!));
  const byLevel = new Map<number, number[]>();
  for (const r of reps) {
    const l = level.get(r)!;
    if (!byLevel.has(l)) byLevel.set(l, []);
    byLevel.get(l)!.push(r);
  }
  const W = 240;
  const pos = new Map<number, [number, number]>();
  for (const [l, nodes] of byLevel)
    nodes.forEach((r, i) => pos.set(r, [((i + 1) * W) / (nodes.length + 1), maxLevel === 0 ? height / 2 : height - 24 - ((height - 48) * l) / maxLevel]));
  const label = (r: number) => {
    const same = indistinguishable(family, n, r);
    return POINT_NAMES.slice(0, n).filter((_, i) => same & (1 << i)).join(' ');
  };
  const openPoint = (r: number) => minimalNeighbourhood(family, n, r) === indistinguishable(family, n, r);
  return (
    <svg viewBox={`0 0 ${W} ${height}`} width="100%" style={{ maxHeight: height }} role="img" aria-label={`Specialisation order: ${covers.length ? covers.map(([x, y]) => `${label(x)} below ${label(y)}`).join(', ') : 'no point lies in the closure of another'}`}>
      {covers.map(([x, y]) => {
        const [x1, y1] = pos.get(x)!;
        const [x2, y2] = pos.get(y)!;
        return <line key={`${x}-${y}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK.path} strokeWidth={1.5} />;
      })}
      {reps.map((r) => {
        const [x, y] = pos.get(r)!;
        // A pill wide enough for every point the node holds.
        const w = Math.max(28, 7 * label(r).length + 14);
        return (
          <g key={r}>
            <rect x={x - w / 2} y={y - 14} width={w} height={28} rx={14} fill={INK.panel} stroke={openPoint(r) ? INK.open : INK.space} strokeWidth={2} />
            <text x={x} y={y + 4} textAnchor="middle" fontSize={11} fill={INK.text} fontFamily="monospace">
              {label(r)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
