'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { freshSeed, seededRng, shuffle } from '@/lib/crypto/random';
import { matchingRule, maximumMatchingSize } from '@/lib/set-theory/choice';
import { INK } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useExtension } from './useExtension';

/**
 * Demo 2, second tab: a maximal matching. Edges are tried in order and each joins if it shares no
 * endpoint with an edge already chosen. When nothing more fits the matching is maximal, but it need not
 * be maximum: the readout compares it with the largest matching, found by trying every set of edges.
 * Edges are buttons: tap one that still fits to add it next.
 */

interface Graph {
  points: [number, number][];
  edges: [number, number][];
  order: number[];
}

const GRAPHS: Record<'path' | 'network' | 'star', Graph> = {
  path: {
    points: [0, 1, 2, 3, 4, 5].map((i) => [0.08 + i * 0.168, i % 2 ? 0.35 : 0.65]),
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
    ],
    order: [1, 3, 0, 2, 4],
  },
  network: {
    points: [
      [0.5, 0.1],
      [0.82, 0.3],
      [0.82, 0.7],
      [0.5, 0.9],
      [0.18, 0.7],
      [0.18, 0.3],
      [0.5, 0.5],
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 0],
      [6, 0],
      [6, 2],
      [6, 4],
    ],
    order: [6, 7, 8, 0, 1, 2, 3, 4, 5],
  },
  star: {
    points: [
      [0.5, 0.5],
      ...[0, 1, 2, 3, 4].map((k): [number, number] => [0.5 + 0.36 * Math.cos((2 * Math.PI * k) / 5 - Math.PI / 2), 0.5 + 0.4 * Math.sin((2 * Math.PI * k) / 5 - Math.PI / 2)]),
    ],
    edges: [
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
      [0, 5],
    ],
    order: [0, 1, 2, 3, 4],
  },
};
type GraphName = keyof typeof GRAPHS;

const W = 360;
const H = 230;
const X = (p: [number, number]) => 24 + p[0] * (W - 48);
const Y = (p: [number, number]) => 20 + p[1] * (H - 40);

export function MatchingPanel() {
  const [name, setName] = useState<GraphName>('path');
  const g = GRAPHS[name];
  const rule = useMemo(() => matchingRule(g.edges), [g]);
  const best = useMemo(() => maximumMatchingSize(g.edges), [g]);
  const ext = useExtension(g.edges.length, rule, g.order);

  const matched = new Set(ext.chosen.flatMap((e) => g.edges[e]));

  const callout = (() => {
    if (ext.shown === 0) return 'No edges yet. Press Play or Step: each edge joins if it shares no endpoint with an edge already chosen.';
    if (!ext.done) return `${ext.shown} edge${ext.shown === 1 ? '' : 's'} so far. Greyed edges touch a chosen edge and can no longer join.`;
    return ext.shown < best
      ? `Maximal, but not maximum: no edge can be added to these ${ext.shown}, yet a matching with ${best} edges exists. Maximal means “nothing can be added”, not “as large as possible”. Zorn’s lemma promises maximal objects, nothing more.`
      : `Maximal, and as large as possible here: ${best} edge${best === 1 ? '' : 's'}. Shuffle the order to find a maximal matching that is smaller${name === 'star' ? ' (in a star every maximal matching has one edge)' : ''}.`;
  })();

  return (
    <>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Choose a graph"
          options={[
            { value: 'path', label: 'A path' },
            { value: 'network', label: 'A wheel' },
            { value: 'star', label: 'A star' },
          ]}
          value={name}
          onValueChange={(v) => {
            setName(v);
            ext.load(GRAPHS[v].order);
          }}
        />
      </div>
      <div style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block w-full max-w-[520px]" role="group" aria-label="The graph; edges are buttons">
          {g.edges.map(([u, v], i) => {
            const chosen = ext.chosen.includes(i);
            const blocked = ext.blocked.includes(i);
            const latest = ext.latest === i;
            const [p, q] = [g.points[u], g.points[v]];
            const act = () => ext.addByHand(i);
            return (
              <g
                key={i}
                role="button"
                tabIndex={chosen || blocked ? -1 : 0}
                aria-label={`Edge ${u + 1}–${v + 1}: ${chosen ? 'in the matching' : blocked ? 'touches a chosen edge' : 'can still join; press to add it next'}`}
                aria-disabled={chosen || blocked}
                style={{ cursor: chosen || blocked ? 'default' : 'pointer' }}
                onClick={act}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    act();
                  }
                }}
              >
                <line x1={X(p)} y1={Y(p)} x2={X(q)} y2={Y(q)} stroke="transparent" strokeWidth={18} />
                {latest && <line x1={X(p)} y1={Y(p)} x2={X(q)} y2={Y(q)} stroke={INK.goodSoft} strokeWidth={14} strokeLinecap="round" />}
                <line
                  x1={X(p)}
                  y1={Y(p)}
                  x2={X(q)}
                  y2={Y(q)}
                  stroke={chosen ? INK.good : blocked ? INK.dim : INK.a}
                  strokeWidth={chosen ? 5 : 2}
                  strokeDasharray={blocked ? '4 4' : undefined}
                  strokeLinecap="round"
                  opacity={blocked ? 0.6 : 1}
                />
              </g>
            );
          })}
          {g.points.map((p, i) => (
            <g key={i} pointerEvents="none">
              <circle cx={X(p)} cy={Y(p)} r={12} fill={matched.has(i) ? INK.good : INK.background} stroke={matched.has(i) ? INK.good : INK.arrow} strokeWidth={2} />
              <text x={X(p)} y={Y(p) + 4} textAnchor="middle" fontSize={11} fontWeight={600} fill={matched.has(i) ? INK.background : INK.text}>
                {i + 1}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <DemoControls>
        <SimButtons running={ext.running} onToggle={ext.toggle} onStep={ext.stepOnce} onReset={ext.reset}>
          <ActionButton onClick={() => ext.load(shuffle(seededRng(freshSeed()), g.edges.map((_, i) => i)))}>Shuffle the order</ActionButton>
        </SimButtons>
        <DemoCallout tone={ext.done ? (ext.shown < best ? 'amber' : 'emerald') : undefined}>{callout}</DemoCallout>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={ext.shown} label="edges in the matching" />
          <DemoStat value={ext.done ? 'yes' : 'not yet'} label="maximal (nothing can be added)" tone={ext.done ? 'emerald' : undefined} />
          <DemoStat value={best} label="edges in a largest matching" />
        </div>
        <Legend>
          <Key colour={INK.good}>in the matching</Key>
          <Key colour={INK.a}>can still join</Key>
          <Key colour={INK.dim} dashed>
            touches a chosen edge
          </Key>
        </Legend>
        <DemoNote>A matching is a set of edges, no two sharing an endpoint. Tap an edge that can still join to add it next.</DemoNote>
      </DemoControls>
    </>
  );
}
