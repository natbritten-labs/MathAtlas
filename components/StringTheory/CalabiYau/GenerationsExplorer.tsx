'use client';

import React, { useState } from 'react';
import { HodgeDiamond, HodgeCellInfo, HodgeRole } from './HodgeDiamond';
import { ToggleButton } from '@/components/shared/DemoControls';

interface Manifold {
  id: 'quintic' | 'threegen';
  label: string;
  h11: number;
  h21: number;
  note: string;
}

const MANIFOLDS: Manifold[] = [
  {
    id: 'quintic',
    label: 'Quintic threefold',
    h11: 1,
    h21: 101,
    note: 'The classic example: degree-5 hypersurface in CP⁴.',
  },
  {
    id: 'threegen',
    label: 'Three-generation manifold (schematic)',
    h11: 6,
    h21: 9,
    note: 'Illustrative Hodge numbers with |χ| = 6 — the kind of manifold physicists hunted for.',
  },
];

const roleExplanations: Record<HodgeRole, { title: string; body: string }> = {
  corner: {
    title: 'h⁰⁰ and h³³ = 1',
    body: 'There is exactly one constant function on the manifold (and one top-degree form). These 1s say the space is connected — a single piece.',
  },
  holo: {
    title: 'h³⁰ and h⁰³ = 1',
    body: 'The single holomorphic 3-form. Its existence is the hallmark of a Calabi–Yau: it is what makes Ricci-flatness (and preserved supersymmetry) possible.',
  },
  h11: {
    title: 'h¹¹ — Kähler moduli',
    body: 'Counts independent ways to resize the manifold: the volumes of its 2-dimensional cycles. Each one is a massless field in 4D whose value sets a size.',
  },
  h21: {
    title: 'h²¹ — complex-structure moduli',
    body: 'Counts independent ways to reshape the manifold without tearing it. In heterotic string compactifications, these are tied to families of matter particles.',
  },
  zero: {
    title: 'Zero entries',
    body: 'These vanish on any simply connected Calabi–Yau threefold: there are no 1-dimensional cycles for anything to wrap, so no corresponding forms exist.',
  },
};

/**
 * Euler characteristic & generations: an interactive Hodge diamond whose
 * cells explain themselves on hover, plus a visual link from |χ|/2 to the
 * number of particle generations.
 */
export function GenerationsExplorer() {
  const [manifoldId, setManifoldId] = useState<Manifold['id']>('quintic');
  const [hovered, setHovered] = useState<HodgeCellInfo | null>(null);

  const manifold = MANIFOLDS.find((m) => m.id === manifoldId) ?? MANIFOLDS[0];
  const chi = 2 * (manifold.h11 - manifold.h21);
  const generations = Math.abs(chi) / 2;

  const explanation = hovered ? roleExplanations[hovered.role] : null;

  return (
    <div className="bg-gray-950 rounded-lg border border-gray-800 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-gray-800">
        <span className="text-sm font-mono text-gray-400">
          &chi; = 2(h&sup1;&sup1; &minus; h&sup2;&sup1;) &nbsp;&middot;&nbsp; generations = |&chi;| / 2
        </span>
        <div className="flex gap-1">
          {MANIFOLDS.map((m) => (
            <ToggleButton
              pressed={manifoldId === m.id}
              onPressedChange={() => setManifoldId(m.id)}
              key={m.id}
            >
              {m.id === 'quintic' ? 'Quintic' : '3-generation'}
            </ToggleButton>
          ))}
        </div>
      </div>

      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Interactive diamond */}
        <div className="flex flex-col items-center gap-3">
          <span className="text-sm text-gray-300 font-medium">{manifold.label}</span>
          <HodgeDiamond
            h11={manifold.h11}
            h21={manifold.h21}
            hoveredKey={hovered ? `${hovered.p},${hovered.q}` : null}
            onCellHover={setHovered}
          />
          <div className="flex gap-3 text-[11px] text-gray-500">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-violet-900/60 border border-violet-600 inline-block" />
              h&sup1;&sup1; sizes
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-cyan-900/60 border border-cyan-600 inline-block" />
              h&sup2;&sup1; shapes
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-sm bg-indigo-950 border border-indigo-800 inline-block" />
              3-form
            </span>
          </div>
        </div>

        {/* Explanation + generations readout */}
        <div className="space-y-4">
          <div className="bg-gray-900 rounded-lg p-4 border border-gray-800 min-h-[110px]">
            {explanation ? (
              <>
                <div className="text-sm font-semibold text-indigo-300 mb-1">
                  {explanation.title}
                </div>
                <p className="text-sm text-gray-400">{explanation.body}</p>
              </>
            ) : (
              <p className="text-sm text-gray-500 italic">
                Hover over any cell of the diamond to see what that Hodge number
                counts.
              </p>
            )}
          </div>

          <div className="bg-gray-900 rounded-lg p-4 border border-gray-800 space-y-3">
            <div className="flex items-baseline justify-between">
              <span className="text-sm text-gray-300">
                &chi; = 2({manifold.h11} &minus; {manifold.h21}) ={' '}
                <span className="font-mono text-indigo-400">{chi}</span>
              </span>
              <span className="text-sm text-gray-300">
                |&chi;| / 2 ={' '}
                <span className="font-mono text-violet-400">{generations}</span>{' '}
                generations
              </span>
            </div>

            {/* One square per predicted generation; the first three are what we observe */}
            <div className="flex flex-wrap gap-1">
              {Array.from({ length: generations }, (_, i) => (
                <span
                  key={i}
                  className={`w-3 h-3 rounded-sm ${
                    i < 3
                      ? 'bg-emerald-500'
                      : 'bg-indigo-800/70 border border-indigo-700'
                  }`}
                />
              ))}
            </div>
            <p className="text-xs text-gray-500">
              <span className="text-emerald-400">Green</span> = the three
              generations actually observed (electron, muon, tau families).
              The quintic predicts {MANIFOLDS[0].h21 - MANIFOLDS[0].h11}{' '}
              &mdash; far too many &mdash; which is why physicists in the 1980s
              hunted for Calabi&ndash;Yau manifolds with &chi; = &plusmn;6.
              {manifoldId === 'threegen' &&
                ' This schematic manifold hits the target exactly: three generations.'}
            </p>
          </div>

          <p className="text-xs text-gray-500 italic">{manifold.note}</p>
        </div>
      </div>
    </div>
  );
}
