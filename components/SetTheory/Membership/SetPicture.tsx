'use client';

import React from 'react';
import { SvgMathText } from '@/components/shared/MathText';
import { INK } from '@/components/SetTheory/shared/canvas';
import { canonical, keyOf, type Item, type SetValue } from '@/lib/set-theory/membership';

/**
 * A set drawn as a soft-filled blob with its members inside: plain elements are discs, members that are
 * themselves sets are smaller blobs (recursively), and ∅ is an empty dashed blob. Members are placed in
 * canonical order, so the same set always gets the same picture however it was typed; each entry as
 * typed gets its own disc, and repeated entries slide onto their twin when `merged` turns on.
 */

interface Laid {
  item: Item;
  r: number;
  kids: { node: Laid; x: number; y: number }[];
}

const GAP = 5;
const PAD = 7;

function atomRadius(name: string): number {
  return Math.min(24, Math.max(13, 5 + name.length * 3.8));
}

/** Angles proportional to each member’s size, and the smallest ring that keeps neighbours apart. */
function ring(radii: number[]): { ringR: number; angles: number[] } {
  const n = radii.length;
  const weights = radii.map((r) => 2 * r + GAP);
  const total = weights.reduce((s, w) => s + w, 0);
  const angles: number[] = [];
  let acc = -Math.PI / 2;
  for (let i = 0; i < n; i++) {
    angles.push(acc + (Math.PI * weights[i]) / total);
    acc += (2 * Math.PI * weights[i]) / total;
  }
  let ringR = 0;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    let d = angles[j] - angles[i];
    if (d <= 0) d += 2 * Math.PI;
    d = Math.min(d, 2 * Math.PI - d);
    ringR = Math.max(ringR, (radii[i] + radii[j] + GAP) / (2 * Math.sin(Math.max(d, 0.05) / 2)));
  }
  return { ringR, angles };
}

function layout(item: Item): Laid {
  if (item.kind === 'atom') return { item, r: atomRadius(item.name), kids: [] };
  const kids = canonical(item).items.map(layout);
  if (kids.length === 0) return { item, r: 11, kids: [] };
  if (kids.length === 1) return { item, r: kids[0].r + PAD, kids: [{ node: kids[0], x: 0, y: 0 }] };
  const { ringR, angles } = ring(kids.map((k) => k.r));
  const maxR = Math.max(...kids.map((k) => k.r));
  return {
    item,
    r: ringR + maxR + PAD,
    kids: kids.map((node, i) => ({ node, x: ringR * Math.cos(angles[i]), y: ringR * Math.sin(angles[i]) })),
  };
}

/** The radius the picture of a set needs, so two pictures can share a scale. */
export function pictureRadius(s: SetValue): number {
  return Math.max(46, layout(s).r);
}

function hexAlpha(hex: string, a: number): string {
  const v = parseInt(hex.slice(1), 16);
  return `rgba(${(v >> 16) & 255}, ${(v >> 8) & 255}, ${v & 255}, ${a})`;
}

function NodeView({ node, colour, depth }: { node: Laid; colour: string; depth: number }) {
  if (node.item.kind === 'atom') {
    return (
      <g>
        <circle r={node.r} fill={INK.panel} stroke={colour} strokeWidth={1.6} />
        <text
          textAnchor="middle"
          dy="0.35em"
          fontSize={Math.min(12, (2 * node.r - 4) / (0.62 * Math.max(1, node.item.name.length)))}
          fill={INK.text}
          fontFamily="ui-monospace, monospace"
        >
          <SvgMathText>{node.item.name}</SvgMathText>
        </text>
      </g>
    );
  }
  const empty = node.kids.length === 0;
  return (
    <g>
      <circle
        r={node.r}
        fill={hexAlpha(colour, empty ? 0.06 : 0.1 + 0.04 * depth)}
        stroke={colour}
        strokeWidth={1.3}
        strokeDasharray={empty ? '3 3' : undefined}
      />
      {empty && (
        <text textAnchor="middle" dy="0.35em" fontSize={11} fill={colour}>
          ∅
        </text>
      )}
      {node.kids.map((k, i) => (
        <g key={i} transform={`translate(${k.x.toFixed(2)} ${k.y.toFixed(2)})`}>
          <NodeView node={k.node} colour={colour} depth={depth + 1} />
        </g>
      ))}
    </g>
  );
}

export function SetPicture({
  name,
  set,
  colour,
  scaleR,
  merged,
  highlights,
}: {
  name: string;
  /** The set exactly as typed (order and repeats kept). */
  set: SetValue;
  colour: string;
  /** Shared radius for the view box, so two pictures are drawn at the same scale. */
  scaleR: number;
  /** Whether repeated entries have slid onto their twins yet. */
  merged: boolean;
  /** Members to mark, by canonical key: the witness of a difference (rose) or the other set (blue). */
  highlights: Map<string, { colour: string; tag: string }>;
}) {
  const laid = layout(set);
  const outerR = Math.max(46, laid.r);
  const pos = new Map<string, { x: number; y: number; node: Laid }>();
  for (const k of laid.kids) pos.set(keyOf(k.node.item), { x: k.x, y: k.y, node: k.node });
  const seen = new Map<string, number>();
  const half = scaleR + 22;
  const empty = set.items.length === 0;

  return (
    <svg
      viewBox={`${-half} ${-half} ${2 * half} ${2 * half}`}
      className="mx-auto block h-[230px] w-full max-w-[320px]"
      role="img"
      aria-label={`Picture of ${name} = ${keyOf(set)}`}
    >
      <circle r={outerR} fill={hexAlpha(colour, 0.14)} stroke={colour} strokeWidth={2.2} strokeDasharray={empty ? '6 5' : undefined} />
      <text x={-outerR * 0.72 - 6} y={-outerR * 0.72 - 6} fontSize={16} fontWeight={700} fill={colour} textAnchor="end">
        {name}
      </text>
      {empty && (
        <>
          <text textAnchor="middle" dy="-0.1em" fontSize={20} fill={colour}>
            ∅
          </text>
          <text textAnchor="middle" dy="1.6em" fontSize={10} fill={INK.muted}>
            no members
          </text>
        </>
      )}
      {set.items.map((item, i) => {
        const key = keyOf(item);
        const p = pos.get(key);
        if (!p) return null;
        const copy = seen.get(key) ?? 0;
        seen.set(key, copy + 1);
        // A repeated entry starts beside its twin (outwards, a little further for each repeat) and slides in.
        const len = Math.hypot(p.x, p.y) || 1;
        const off = merged ? 0 : copy * (p.node.r * 1.25 + 4);
        const dx = p.x + (p.x === 0 && p.y === 0 ? off : (p.x / len) * off * 0.6 + off * 0.5);
        const dy = p.y - off * 0.6;
        const mark = highlights.get(key);
        return (
          <g
            key={i}
            className="motion-reduce:transition-none"
            style={{
              transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`,
              transition: 'transform 700ms ease-in-out, opacity 700ms ease-in-out',
              opacity: copy > 0 && merged ? 0 : 1,
            }}
          >
            {mark && <circle r={p.node.r + 4} fill="none" stroke={mark.colour} strokeWidth={3} />}
            <NodeView node={p.node} colour={mark ? mark.colour : colour} depth={1} />
            {mark && copy === 0 && (
              <text x={p.node.r * 0.75 + 3} y={-p.node.r * 0.75 - 3} fontSize={11} fontWeight={700} fill={mark.colour}>
                {mark.tag}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
