'use client';

import React, { useMemo } from 'react';
import type { TuringMachine } from '@/lib/pnp/turing';
import { INK } from '../shared/canvas';
import { show } from './shared';

/**
 * A Turing machine's table drawn as a graph: one circle per state, one arrow
 * per group of rules. The current state is lit and the rule about to be
 * applied is drawn in the accent colour.
 */

const W = 420;
const H = 300;
const R = 19;
const CX = 172;
const CY = 150;

type Point = [number, number];

interface Edge {
  from: string;
  to: string;
  lines: string[];
}

/** "0,1 R" for symbols that are left alone, "0→□ R" for a symbol that is overwritten. */
function ruleLabels(rules: { read: string; write: string; move: string }[]): string[] {
  const kept = new Map<string, string[]>();
  const lines: string[] = [];
  for (const r of rules) {
    if (r.read === r.write) kept.set(r.move, [...(kept.get(r.move) ?? []), show(r.read)]);
    else lines.push(`${show(r.read)}→${show(r.write)} ${r.move}`);
  }
  for (const [move, reads] of kept) lines.unshift(`${reads.join(',')} ${move}`);
  return lines;
}

function buildEdges(m: TuringMachine): Edge[] {
  const groups = new Map<string, { from: string; to: string; rules: { read: string; write: string; move: string }[] }>();
  for (const [state, bySymbol] of Object.entries(m.rules)) {
    for (const [read, opts] of Object.entries(bySymbol)) {
      for (const t of opts) {
        const key = `${state}\u0000${t.next}`;
        if (!groups.has(key)) groups.set(key, { from: state, to: t.next, rules: [] });
        groups.get(key)!.rules.push({ read, write: t.write, move: t.move });
      }
    }
  }
  return [...groups.values()].map((g) => ({ from: g.from, to: g.to, lines: ruleLabels(g.rules) }));
}

function layout(m: TuringMachine, working: string[]): Map<string, Point> {
  const pos = new Map<string, Point>();
  const n = working.length;
  const rx = n <= 1 ? 0 : n === 2 ? 70 : 112;
  const ry = n <= 2 ? 0 : 92;
  working.forEach((s, i) => {
    const angle = Math.PI + (i * 2 * Math.PI) / n;
    pos.set(s, [CX + rx * Math.cos(angle), CY + ry * Math.sin(angle)]);
  });
  pos.set(m.accept, [W - 36, 70]);
  pos.set(m.reject, [W - 36, H - 70]);
  return pos;
}

export function StateDiagram({
  machine,
  current,
  activeTo,
}: {
  machine: TuringMachine;
  /** The state the machine is in now. */
  current: string;
  /** Where the rule about to be applied leads, or null when the machine has halted. */
  activeTo: string | null;
}) {
  const working = useMemo(() => Object.keys(machine.rules), [machine]);
  const pos = useMemo(() => layout(machine, working), [machine, working]);
  const edges = useMemo(() => buildEdges(machine), [machine]);

  const stateColour = (s: string) => (s === machine.accept ? INK.yes : s === machine.reject ? INK.hard : INK.axis);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="mx-auto block w-full max-w-[560px]"
      style={{ background: INK.background, borderRadius: 8 }}
      role="img"
      aria-label={`State diagram of the machine ${machine.name}: ${working.length} working states plus accept and reject. The machine is in state ${current}.`}
    >
      <defs>
        {[
          ['pnp-arrow', INK.muted],
          ['pnp-arrow-active', INK.accent],
        ].map(([id, colour]) => (
          <marker key={id} id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,1 L10,5 L0,9 z" fill={colour} />
          </marker>
        ))}
      </defs>

      {edges.map((e) => {
        const a = pos.get(e.from);
        const b = pos.get(e.to);
        if (!a || !b) return null;
        const active = e.from === current && e.to === activeTo;
        const stroke = active ? INK.accent : INK.muted;
        let d: string;
        let lx: number;
        let ly: number;
        if (e.from === e.to) {
          // A loop on the side facing away from the middle of the diagram.
          let ux = a[0] - CX;
          let uy = a[1] - CY;
          const len = Math.hypot(ux, uy);
          if (len < 1) {
            ux = 0;
            uy = -1;
          } else {
            ux /= len;
            uy /= len;
          }
          const rot = (t: number, r: number): Point => [
            a[0] + r * (ux * Math.cos(t) - uy * Math.sin(t)),
            a[1] + r * (ux * Math.sin(t) + uy * Math.cos(t)),
          ];
          const p0 = rot(-0.45, R);
          const p1 = rot(0.45, R + 3);
          const c0 = rot(-0.7, R + 40);
          const c1 = rot(0.7, R + 40);
          d = `M${p0[0]},${p0[1]} C${c0[0]},${c0[1]} ${c1[0]},${c1[1]} ${p1[0]},${p1[1]}`;
          lx = a[0] + ux * (R + 38);
          ly = a[1] + uy * (R + 38);
        } else {
          const dx = b[0] - a[0];
          const dy = b[1] - a[1];
          const len = Math.hypot(dx, dy);
          // Bend to the left of the direction of travel, so A→B and B→A do not overlap.
          const bend = Math.min(26, len * 0.16);
          const cx = (a[0] + b[0]) / 2 + (dy / len) * bend;
          const cy = (a[1] + b[1]) / 2 - (dx / len) * bend;
          const toward = (p: Point, r: number): Point => {
            const l = Math.hypot(cx - p[0], cy - p[1]);
            return [p[0] + ((cx - p[0]) / l) * r, p[1] + ((cy - p[1]) / l) * r];
          };
          const p0 = toward(a, R);
          const p1 = toward(b, R + 3);
          d = `M${p0[0]},${p0[1]} Q${cx},${cy} ${p1[0]},${p1[1]}`;
          lx = 0.25 * p0[0] + 0.5 * cx + 0.25 * p1[0] + (dy / len) * 5;
          ly = 0.25 * p0[1] + 0.5 * cy + 0.25 * p1[1] - (dx / len) * 5;
        }
        return (
          <g key={`${e.from}>${e.to}`}>
            <path d={d} fill="none" stroke={stroke} strokeWidth={active ? 2.4 : 1.2} markerEnd={`url(#${active ? 'pnp-arrow-active' : 'pnp-arrow'})`} />
            <text
              x={lx}
              y={ly - ((e.lines.length - 1) * 11) / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={10}
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              fill={active ? '#c7d2fe' : INK.dim}
              stroke={INK.background}
              strokeWidth={3}
              paintOrder="stroke"
            >
              {e.lines.map((line, i) => (
                <tspan key={i} x={lx} dy={i === 0 ? 0 : 11}>
                  {line}
                </tspan>
              ))}
            </text>
          </g>
        );
      })}

      {[...pos.entries()].map(([s, [x, y]]) => {
        const lit = s === current;
        const colour = stateColour(s);
        const halting = s === machine.accept || s === machine.reject;
        return (
          <g key={s}>
            <circle
              cx={x}
              cy={y}
              r={R}
              fill={lit ? (halting ? colour : INK.accent) : '#111827'}
              fillOpacity={lit ? 0.45 : 1}
              stroke={lit && !halting ? INK.accent : colour}
              strokeWidth={lit ? 2.6 : 1.4}
            />
            {halting && <circle cx={x} cy={y} r={R - 4} fill="none" stroke={colour} strokeWidth={1} />}
            <text
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={s.length > 5 ? 8.5 : 10}
              fill={INK.text}
              fontFamily="ui-sans-serif, system-ui, sans-serif"
            >
              {s}
            </text>
            {s === machine.start && (
              <path
                d={`M${x - R - 22},${y} L${x - R - 3},${y}`}
                stroke={INK.muted}
                strokeWidth={1.2}
                markerEnd="url(#pnp-arrow)"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
