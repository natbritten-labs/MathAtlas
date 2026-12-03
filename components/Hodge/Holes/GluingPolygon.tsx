'use client';

import React from 'react';
import { gluingWord, type Letter } from '@/lib/hodge/loop-classes';
import { INK } from '../shared/canvas';

/**
 * The polygon whose edges, glued in pairs, make the surface with g holes: 4g edges read round it as
 * a₁b₁a₁⁻¹b₁⁻¹ … (a 2-gon aa⁻¹ for the sphere). Each edge carries an arrow; an inverse letter's arrow
 * points against the direction of reading, so the two edges with the same letter are glued arrow to arrow.
 */

const SIZE = 260;
const C = SIZE / 2;
const R = 82;

function EdgeLabel({ letter, x, y, colour }: { letter: Letter; x: number; y: number; colour: string }) {
  return (
    <text x={x} y={y} fill={colour} fontSize={13} fontStyle="italic" textAnchor="middle" dominantBaseline="middle">
      {letter.name}
      <tspan dy="0.35em" fontSize="0.72em" fontStyle="normal">
        {letter.index}
      </tspan>
      {letter.inverse && (
        <tspan dy="-0.95em" fontSize="0.72em" fontStyle="normal">
          −1
        </tspan>
      )}
    </text>
  );
}

/** A chevron at (x, y) pointing along (dx, dy). */
function chevron(x: number, y: number, dx: number, dy: number, size = 6): string {
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l;
  const uy = dy / l;
  const bx = x - ux * size;
  const by = y - uy * size;
  return `M ${bx - uy * size * 0.7} ${by + ux * size * 0.7} L ${x} ${y} L ${bx + uy * size * 0.7} ${by - ux * size * 0.7}`;
}

export function GluingPolygon({ genus }: { genus: number }) {
  const word = gluingWord(genus);
  const colourOf = (l: Letter) => (l.name === 'a' ? INK.loopA : INK.loopB);
  const sides = word.length;

  if (genus === 0) {
    // A 2-gon: two arcs from the top corner to the bottom corner.
    const top = [C, C - R];
    const bottom = [C, C + R];
    return (
      <figure className="space-y-2">
        <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto h-[220px] w-full max-w-[260px]" role="img" aria-label="A 2-gon with edges a and a inverse: fold it shut along its edges and it closes up into a sphere.">
          <rect width={SIZE} height={SIZE} fill={INK.background} rx={8} />
          {/* reading anticlockwise from the top: down the left arc (a), then up the right arc (a⁻¹, arrow pointing down) */}
          <path d={`M ${top[0]} ${top[1]} Q ${C - 1.3 * R} ${C} ${bottom[0]} ${bottom[1]}`} fill="none" stroke={INK.loopA} strokeWidth={2.5} />
          <path d={`M ${bottom[0]} ${bottom[1]} Q ${C + 1.3 * R} ${C} ${top[0]} ${top[1]}`} fill="none" stroke={INK.loopA} strokeWidth={2.5} />
          <path d={chevron(C - 0.65 * R, C + 4, 0, 1)} fill="none" stroke={INK.loopA} strokeWidth={2} />
          <path d={chevron(C + 0.65 * R, C + 4, 0, 1)} fill="none" stroke={INK.loopA} strokeWidth={2} />
          <EdgeLabel letter={word[0]} x={C - 0.65 * R - 18} y={C} colour={INK.loopA} />
          <EdgeLabel letter={word[1]} x={C + 0.65 * R + 20} y={C} colour={INK.loopA} />
          <circle cx={top[0]} cy={top[1]} r={3.5} fill={INK.measured} />
          <circle cx={bottom[0]} cy={bottom[1]} r={3.5} fill={INK.measured} />
        </svg>
        <figcaption className="text-center text-xs text-muted-foreground">
          The sphere: the word a a<sup>−1</sup>, a 2-gon folded shut like a purse.
        </figcaption>
      </figure>
    );
  }

  // Corners anticlockwise on screen, starting at the top left so the first edge sits at the top.
  const corner = (i: number): [number, number] => {
    const t = Math.PI / 2 + Math.PI / sides + (2 * Math.PI * i) / sides;
    return [C + R * Math.cos(t), C - R * Math.sin(t)];
  };
  return (
    <figure className="space-y-2">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="mx-auto h-[220px] w-full max-w-[260px]"
        role="img"
        aria-label={`A polygon with ${sides} edges labelled ${word.map((l) => `${l.name}${l.index}${l.inverse ? ' inverse' : ''}`).join(', ')}. Gluing edges with the same label, arrow to arrow, gives the surface with ${genus} ${genus === 1 ? 'hole' : 'holes'}.`}
      >
        <rect width={SIZE} height={SIZE} fill={INK.background} rx={8} />
        <polygon points={word.map((_, i) => corner(i).join(',')).join(' ')} fill="rgba(71, 85, 105, 0.35)" />
        {word.map((l, i) => {
          const [x0, y0] = corner(i);
          const [x1, y1] = corner(i + 1);
          const colour = colourOf(l);
          const mx = (x0 + x1) / 2;
          const my = (y0 + y1) / 2;
          const dx = l.inverse ? x0 - x1 : x1 - x0;
          const dy = l.inverse ? y0 - y1 : y1 - y0;
          const out = Math.hypot(mx - C, my - C) || 1;
          const lx = C + ((mx - C) / out) * (out + (sides > 8 ? 17 : 20));
          const ly = C + ((my - C) / out) * (out + (sides > 8 ? 17 : 20));
          return (
            <g key={i}>
              <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={colour} strokeWidth={2.5} strokeLinecap="round" />
              <path d={chevron(mx + dx * 0.08, my + dy * 0.08, dx, dy, sides > 8 ? 4.5 : 6)} fill="none" stroke={colour} strokeWidth={2} />
              <EdgeLabel letter={l} x={lx} y={ly} colour={colour} />
            </g>
          );
        })}
        {word.map((_, i) => {
          const [x, y] = corner(i);
          return <circle key={i} cx={x} cy={y} r={3} fill={INK.measured} />;
        })}
      </svg>
      <figcaption className="text-center text-xs text-muted-foreground">
        {sides} edges, glued in pairs arrow to arrow; all {sides} corners become one point.
      </figcaption>
    </figure>
  );
}
