'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';

type View = 'univalence' | 'settheory';

const A_LABELS = ['0', '1', '2', '3'];
const B_LABELS = ['e', 'r', 'r²', 'r³'];
const B_DEGREES = ['0°', '90°', '180°', '270°'];
const PAIR_COLORS = ['#a78bfa', '#fbbf24', '#22d3ee', '#34d399'];

const FIELD_W = 360;
const FIELD_H = 300;

/** The bystanders in the space of groups — one point each, nobody merging. */
const FIELD_NODES = [
  { label: 'ℤ₁', x: 52, y: 62 },
  { label: 'ℤ₂', x: 150, y: 46 },
  { label: 'ℤ₃', x: 300, y: 60 },
  { label: 'ℤ₅', x: 56, y: 212 },
  { label: 'ℤ₆', x: 148, y: 262 },
  { label: 'V₄', x: 300, y: 246 },
  { label: 'S₃', x: 318, y: 152 },
];

const CAND_A = { x: 116, y: 152 };
const CAND_B = { x: 248, y: 112 };
const MERGED = { x: 182, y: 132 };

/** The 4×4 operation table shared by (ℤ₄, +) and the rotations of a square. */
function OpTable({ op, labels, glow }: { op: string; labels: string[]; glow: boolean }) {
  return (
    <table
      className={`border-collapse font-mono text-[11px] transition-shadow ${
        glow ? 'ring-2 ring-violet-400 dark:ring-violet-600 rounded-sm' : ''
      }`}
    >
      <thead>
        <tr>
          <th className="border border-border px-1.5 py-0.5 text-module bg-secondary">
            {op}
          </th>
          {labels.map((l) => (
            <th
              key={l}
              className="border border-border px-1.5 py-0.5 text-module bg-secondary"
            >
              {l}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {labels.map((rowLabel, i) => (
          <tr key={rowLabel}>
            <th className="border border-border px-1.5 py-0.5 text-module bg-secondary">
              {rowLabel}
            </th>
            {labels.map((colLabel, j) => (
              <td
                key={colLabel}
                className="border border-border px-1.5 py-0.5 text-center text-foreground/80"
              >
                {labels[(i + j) % 4]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * The space of all groups: match two presentations of the same group — ℤ₄ as
 * numbers mod 4 versus the rotations of a square — into an isomorphism, and
 * watch their two candidate points in the space of groups merge into one.
 * A toggle contrasts the set-theoretic picture (two forever-distinct nodes
 * joined by an arrow) with the univalent one (a single point).
 */
export function StructureIdentity({ className = '' }: { className?: string }) {
  /** matches[a] = b means the number a is matched with the rotation b. */
  const [matches, setMatches] = useState<(number | null)[]>([null, null, null, null]);
  const [selectedA, setSelectedA] = useState<number | null>(null);
  const [view, setView] = useState<View>('univalence');

  const matchedCount = matches.filter((m) => m !== null).length;
  const complete = matchedCount === 4;

  const isIso = useMemo(() => {
    if (!complete) return false;
    const phi = matches as number[];
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        if (phi[(i + j) % 4] !== (phi[i] + phi[j]) % 4) return false;
    return true;
  }, [matches, complete]);

  const failure = useMemo(() => {
    if (!complete || isIso) return null;
    const phi = matches as number[];
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        if (phi[(i + j) % 4] !== (phi[i] + phi[j]) % 4) return { i, j };
    return null;
  }, [matches, complete, isIso]);

  const assignB = (b: number) => {
    if (selectedA === null) {
      // Clicking a matched rotation with nothing selected unmatches it
      const owner = matches.findIndex((m) => m === b);
      if (owner !== -1) {
        const next = [...matches];
        next[owner] = null;
        setMatches(next);
      }
      return;
    }
    const next = matches.map((m) => (m === b ? null : m));
    next[selectedA] = b;
    setMatches(next);
    const following = next.findIndex((m) => m === null);
    setSelectedA(following === -1 ? null : following);
  };

  const autoMatch = () => {
    setMatches([0, 1, 2, 3]);
    setSelectedA(null);
  };

  const reset = () => {
    setMatches([null, null, null, null]);
    setSelectedA(null);
  };

  const merged = isIso && view === 'univalence';
  const posA = merged ? MERGED : CAND_A;
  const posB = merged ? MERGED : CAND_B;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Controls */}
      <div className="flex flex-wrap gap-2 items-center">
        <ActionButton primary size="default" onClick={autoMatch}>
          Auto-match
        </ActionButton>
        <ActionButton onClick={reset} size="default" disabled={matchedCount === 0}>
          Reset
        </ActionButton>
        <span className="w-px h-6 bg-gray-300 dark:bg-gray-600 mx-1" />
        {(
          [
            { id: 'univalence', label: 'With univalence' },
            { id: 'settheory', label: 'In set theory' },
          ] as { id: View; label: string }[]
        ).map((v) => (
          <ToggleButton
            pressed={view === v.id}
            onPressedChange={() => setView(v.id)}
            size="default"
            key={v.id}
          >
            {v.label}
          </ToggleButton>
        ))}
        <span className="text-xs text-muted-foreground ml-auto">
          {matchedCount}/4 matched
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: two presentations of the same group */}
        <div className="space-y-3">
          <div className="rounded-lg border border-border bg-muted/50 p-3">
            <div className="text-sm font-semibold text-foreground mb-2">
              <span className="font-mono text-module">(ℤ₄, +)</span> —
              numbers mod 4
            </div>
            <div className="flex flex-wrap items-start gap-3">
              <div className="flex flex-wrap gap-2">
                {A_LABELS.map((l, i) => {
                  const b = matches[i];
                  return (
                    <button
                      key={l}
                      onClick={() => setSelectedA(selectedA === i ? null : i)}
                      style={b !== null ? { borderColor: PAIR_COLORS[i] } : undefined}
                      className={`px-3 py-1.5 rounded-md text-sm font-mono border-2 transition-colors ${
                        selectedA === i
                          ? 'bg-primary text-primary-foreground border-violet-400'
                          : b !== null
                            ? 'bg-muted text-foreground'
                            : 'bg-muted border-transparent text-foreground/80 hover:bg-gray-300 dark:hover:bg-gray-600'
                      }`}
                    >
                      {l}
                      {b !== null && (
                        <span className="ml-1 text-xs opacity-80">↦ {B_LABELS[b]}</span>
                      )}
                    </button>
                  );
                })}
              </div>
              <OpTable op="+" labels={A_LABELS} glow={isIso} />
            </div>
          </div>

          <div className="rounded-lg border border-border bg-muted/50 p-3">
            <div className="flex items-center gap-2 mb-2">
              <svg viewBox="0 0 52 52" className="w-11 h-11 shrink-0" aria-hidden="true">
                <rect
                  x={14}
                  y={14}
                  width={24}
                  height={24}
                  fill="none"
                  strokeWidth={1.5}
                  className="stroke-violet-500 dark:stroke-violet-400"
                />
                <circle cx={14} cy={14} r={2.5} fill="#fbbf24" />
                <path
                  d="M 44 26 A 18 18 0 1 1 26 8"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth={1.5}
                />
                <path d="M 26 4 L 33 8 L 26 12 Z" fill="#fbbf24" />
              </svg>
              <div className="text-sm font-semibold text-foreground">
                <span className="font-mono text-module">(Rot □, ∘)</span>{' '}
                — rotations of a square, r = quarter turn
              </div>
            </div>
            <div className="flex flex-wrap items-start gap-3">
              <div className="flex flex-wrap gap-2">
                {B_LABELS.map((l, b) => {
                  const owner = matches.findIndex((m) => m === b);
                  return (
                    <button
                      key={l}
                      onClick={() => assignB(b)}
                      style={owner !== -1 ? { borderColor: PAIR_COLORS[owner] } : undefined}
                      className={`px-3 py-1.5 rounded-md font-mono border-2 transition-colors flex flex-col items-center leading-tight ${
                        owner !== -1
                          ? 'bg-muted text-foreground'
                          : 'bg-muted border-transparent text-foreground/80 hover:bg-gray-300 dark:hover:bg-gray-600'
                      }`}
                    >
                      <span className="text-sm">{l}</span>
                      <span className="text-[9px] opacity-60">{B_DEGREES[b]}</span>
                    </button>
                  );
                })}
              </div>
              <OpTable op="∘" labels={B_LABELS} glow={isIso} />
            </div>
          </div>
        </div>

        {/* Right: the space of all groups */}
        <div className="rounded-lg border border-border bg-gray-950 p-2">
          <svg
            viewBox={`0 0 ${FIELD_W} ${FIELD_H}`}
            className="w-full h-auto"
            role="img"
            aria-label="The space of all groups, with one point per group"
          >
            <text x={12} y={22} fontSize="11" fill="#6b7280" fontStyle="italic">
              the space of all groups
            </text>

            {/* Bystander groups */}
            {FIELD_NODES.map((n) => (
              <g key={n.label}>
                <circle cx={n.x} cy={n.y} r={8} fill="#312e5e" stroke="#4c1d95" strokeWidth={1} />
                <text
                  x={n.x}
                  y={n.y - 14}
                  textAnchor="middle"
                  fontSize="11"
                  fill="#8b83b8"
                  fontFamily="ui-monospace, monospace"
                >
                  {n.label}
                </text>
              </g>
            ))}

            {/* Set-theory arrow between the two forever-distinct nodes */}
            {isIso && view === 'settheory' && (
              <g>
                <line
                  x1={CAND_A.x + 12}
                  y1={CAND_A.y - 4}
                  x2={CAND_B.x - 14}
                  y2={CAND_B.y + 5}
                  stroke="#fbbf24"
                  strokeWidth={1.5}
                />
                <path
                  d={`M ${CAND_B.x - 14} ${CAND_B.y + 5} l -9 0 l 6 7 Z`}
                  fill="#fbbf24"
                />
                <text
                  x={(CAND_A.x + CAND_B.x) / 2}
                  y={(CAND_A.y + CAND_B.y) / 2 + 20}
                  textAnchor="middle"
                  fontSize="13"
                  fill="#fbbf24"
                  fontFamily="ui-monospace, monospace"
                >
                  ≅
                </text>
              </g>
            )}

            {/* Candidate: numbers mod 4 */}
            <g
              style={{
                transform: `translate(${posA.x}px, ${posA.y}px)`,
                transition: 'transform 900ms ease-in-out',
              }}
            >
              <circle r={10} fill="#6d28d9" stroke="#a78bfa" strokeWidth={1.5} />
              <text
                y={26}
                textAnchor="middle"
                fontSize="11"
                fill="#ddd6fe"
                fontFamily="ui-monospace, monospace"
                style={{ opacity: merged ? 0 : 1, transition: 'opacity 500ms' }}
              >
                (ℤ₄, +)
              </text>
            </g>

            {/* Candidate: rotations of the square */}
            <g
              style={{
                transform: `translate(${posB.x}px, ${posB.y}px)`,
                transition: 'transform 900ms ease-in-out',
              }}
            >
              <circle r={10} fill="#6d28d9" stroke="#a78bfa" strokeWidth={1.5} />
              <text
                y={-16}
                textAnchor="middle"
                fontSize="11"
                fill="#ddd6fe"
                fontFamily="ui-monospace, monospace"
                style={{ opacity: merged ? 0 : 1, transition: 'opacity 500ms' }}
              >
                (Rot □, ∘)
              </text>
            </g>

            {/* Fused point */}
            <g
              transform={`translate(${MERGED.x}, ${MERGED.y})`}
              style={{
                opacity: merged ? 1 : 0,
                transition: merged ? 'opacity 700ms ease 700ms' : 'opacity 200ms',
              }}
              pointerEvents="none"
            >
              <circle r={18} fill="rgba(167, 139, 250, 0.22)" />
              <text
                y={-24}
                textAnchor="middle"
                fontSize="12"
                fill="#ddd6fe"
                fontFamily="ui-monospace, monospace"
              >
                ℤ₄ — one point
              </text>
            </g>
          </svg>
        </div>
      </div>

      {/* Status */}
      <div
        className={`rounded-md border px-4 py-3 text-sm ${
          isIso
            ? 'border-primary/30 bg-primary/10 text-violet-800 dark:text-violet-300'
            : complete
              ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300'
              : 'border-border bg-muted/50 text-foreground/80'
        }`}
      >
        {!complete ? (
          <>
            Click a number on the left, then the rotation it should become — or press{' '}
            <span className="font-semibold">auto-match</span>. Four matches define a candidate map
            φ : ℤ₄ → Rot □, and the space of groups on the right is waiting to see whether it
            respects the two tables.
          </>
        ) : !isIso && failure ? (
          <>
            <span className="font-semibold">Not an isomorphism.</span> φ({failure.i} + {failure.j})
            = φ({(failure.i + failure.j) % 4}) ={' '}
            <span className="font-mono">
              {B_LABELS[(matches as number[])[(failure.i + failure.j) % 4]]}
            </span>
            , but φ({failure.i}) ∘ φ({failure.j}) ={' '}
            <span className="font-mono">
              {B_LABELS[((matches as number[])[failure.i] + (matches as number[])[failure.j]) % 4]}
            </span>
            . This matching scrambles the tables — try sending 1 to a quarter turn.
          </>
        ) : view === 'univalence' ? (
          <>
            <span className="font-semibold">
              Isomorphism verified on all sixteen products — and the two nodes fuse.
            </span>{' '}
            With univalence, an isomorphism of groups <em>is</em> an equality of groups, so
            &ldquo;ℤ₄ as numbers&rdquo; and &ldquo;ℤ₄ as rotations&rdquo; were never two objects
            at all: just one point of the space of groups, described twice.
          </>
        ) : (
          <>
            <span className="font-semibold">The set-theoretic picture.</span> {'{'}0, 1, 2, 3{'}'}{' '}
            and the set of rotations are different sets, so they stay forever-distinct points; the
            best available is an arrow marked ≅ — plus a lifetime of checking, lemma by lemma,
            that every construction respects it.
          </>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        The type of groups has one point per isomorphism class, so every property and construction
        that can be written down automatically respects isomorphism. Note that V₄ keeps its own
        point: it has four elements too, but no matching of tables exists — merging is earned by
        isomorphism, never by size.
      </p>
    </div>
  );
}
