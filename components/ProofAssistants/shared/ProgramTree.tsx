'use client';

import React from 'react';
import { type Expr, parseExpr } from '@/lib/proof-assistants/parser';
import { INK } from './palette';

interface Branch {
  /** Inputs that this part takes before it does anything. */
  takes: string[];
  head: string;
  parts: Branch[];
  /** Position in units of one leaf and one level. */
  x: number;
  y: number;
}
const TONES = [INK.known, INK.goal, INK.type, INK.good, INK.axiom, INK.bad];
const toneOf = (name: string): string => TONES[Math.max(0, 'xyzuvwpqrst'.indexOf(name[0])) % TONES.length];

/** A finished program is one input applied to smaller programs, so it can be drawn as a tree. */
function grow(e: Expr, y: number, next: { leaf: number }): Branch {
  const takes: string[] = [];
  while (e.k === 'fun') {
    takes.push(...e.bs.map((b) => b.x));
    e = e.body;
  }
  const args: Expr[] = [];
  while (e.k === 'app') {
    args.unshift(e.a);
    e = e.f;
  }
  const parts = args.map((a) => grow(a, y + 1, next));
  const x = parts.length ? (parts[0].x + parts[parts.length - 1].x) / 2 : next.leaf++;
  return { takes, head: e.k === 'name' ? e.name : '?', parts, x, y };
}
const all = (b: Branch): Branch[] => [b, ...b.parts.flatMap(all)];

export function ProgramTree({ text }: { text: string }) {
  const next = { leaf: 0 };
  const root = grow(parseExpr(text), 0, next);
  const nodes = all(root);
  const [w, h] = [Math.max(1, next.leaf) * 44 + 12, (Math.max(...nodes.map((n) => n.y)) + 1) * 38 + 10];
  const at = (b: Branch) => ({ x: b.x * 44 + 28, y: b.y * 38 + 22 });
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="mx-auto block h-auto max-w-full" aria-hidden="true">
      {nodes.flatMap((n) => n.parts.map((p, i) => <line key={`${n.x} ${n.y} ${i}`} x1={at(n).x} y1={at(n).y} x2={at(p).x} y2={at(p).y} stroke={INK.slate} strokeWidth={1.5} />))}
      {nodes.map((n) => {
        const { x, y } = at(n);
        return (
          <g key={`${n.x} ${n.y}`}>
            {n.takes.length > 0 && n !== root && <text x={x} y={y - 13} textAnchor="middle" fontSize={10} fill={INK.dim}>takes {n.takes.join(' ')}</text>}
            <circle cx={x} cy={y} r={11} fill={toneOf(n.head)} />
            <text x={x} y={y + 4} textAnchor="middle" fontSize={13} fontWeight={700} fontFamily="monospace" fill={INK.background}>{n.head}</text>
          </g>
        );
      })}
    </svg>
  );
}
