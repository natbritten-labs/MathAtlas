'use client';

import React, { useMemo, useState } from 'react';
import { formatSpin, intertwinerDimension, recouplingBasis } from '@/lib/loop-quantum-gravity/spin-network';
import { wigner6j } from '@/lib/loop-quantum-gravity/recoupling';
import { RangeInput, ToggleButton } from '@/components/shared/DemoControls';

const W = 560;
const H = 230;

/** External leg endpoints, fixed on screen so the re-pairing is visible as a re-routing. */
const LEG_ENDS = [
  { x: 62, y: 48 },
  { x: 62, y: 182 },
  { x: 498, y: 48 },
  { x: 498, y: 182 },
];
const LEFT = { x: 232, y: 115 };
const RIGHT = { x: 328, y: 115 };

type Pairing = 'A' | 'B';

interface Preset {
  id: string;
  label: string;
  spins: [number, number, number, number];
  blurb: string;
}

const PRESETS: Preset[] = [
  {
    id: 'halves',
    label: 'four spins 1/2',
    spins: [0.5, 0.5, 0.5, 0.5],
    blurb:
      'The smallest four-valent node. Two independent intertwiners, so the four spins do not determine the state: the node carries a genuine extra quantum number.',
  },
  {
    id: 'mixed',
    label: 'mixed 1/2, 1, 3/2, 1',
    spins: [0.5, 1, 1.5, 1],
    blurb:
      'The two pairings give completely disjoint lists of virtual spins, k in {1/2, 3/2} against k in {1, 2}, and yet both are bases of the same two-dimensional space. The virtual spin is a property of the basis, not of the node.',
  },
  {
    id: 'ones',
    label: 'all j = 1',
    spins: [1, 1, 1, 1],
    blurb:
      'Three intertwiners. The change-of-basis matrix is a genuine three by three rotation built entirely out of 6j symbols.',
  },
  {
    id: 'threehalves',
    label: 'all j = 3/2',
    spins: [1.5, 1.5, 1.5, 1.5],
    blurb:
      'Four intertwiners. Intertwiner dimension grows with the spins, which is why a node of fixed valence can carry more and more information as the geometry it describes gets larger.',
  },
  {
    id: 'illegal',
    label: 'no intertwiner',
    spins: [0.5, 0.5, 0.5, 2.5],
    blurb:
      'One spin is bigger than the other three put together, so the trivial representation never appears in the product. There is no gauge-invariant tensor to put at this node, and the labelling is not a state at all.',
  },
];

function spinColour(j: number): string {
  const twoJ = Math.round(2 * j);
  if (twoJ <= 1) return '#34d399';
  if (twoJ === 2) return '#22d3ee';
  if (twoJ === 3) return '#a78bfa';
  if (twoJ === 4) return '#fbbf24';
  return '#fb7185';
}

function spinWidth(j: number): number {
  return 1.6 + 2.1 * j;
}

/** Why no invariant tensor exists, in plain English. */
function failureReason(spins: number[]): string {
  const total = spins.reduce((s, j) => s + j, 0);
  if (Math.abs(total - Math.round(total)) > 1e-9) {
    return 'the four spins do not sum to a whole number, so no amount of fusing can reach the trivial representation';
  }
  const largest = Math.max(...spins);
  if (largest > total - largest + 1e-9) {
    return 'one spin exceeds the sum of the other three, so the fused triple can never be turned back into it';
  }
  return 'the tensor product contains no invariant vector';
}

/**
 * The node of a spin network carries an intertwiner: an SU(2)-invariant tensor
 * in the tensor product of the representations meeting there. Its existence is
 * the Gauss constraint. At a three-valent node the invariant is unique whenever
 * the Clebsch-Gordan conditions hold, so nothing is left to choose. From four
 * valence upward the space of invariants has dimension greater than one, and the
 * node carries information its spins do not fix.
 *
 * To name a vector in that space you have to choose a recoupling scheme: fuse
 * two of the four legs, read off the virtual spin k of the internal edge, and
 * pair the result against the other two. Different pairings give different
 * lists of allowed k, always of the same length, because they are two bases of
 * the same space. The matrix relating them is built from the Wigner 6j symbol,
 * and every entry on this panel is computed with the library's `wigner6j`, not
 * tabulated. The orthogonality of that matrix is checked live in the readout.
 *
 * Barbieri showed in 1998 that a four-valent intertwiner is the quantum state of
 * a tetrahedron whose four face areas are set by the four spins, with k the area
 * of an internal diagonal. Two areas that do not commute cannot be sharp at
 * once, which is why the two pairings are incompatible and not merely different.
 */
export function IntertwinerExplorer({ className = '' }: { className?: string }) {
  const [spins, setSpins] = useState<[number, number, number, number]>([0.5, 1, 1.5, 1]);
  const [presetId, setPresetId] = useState('mixed');
  const [pairing, setPairing] = useState<Pairing>('A');
  const [chosenA, setChosenA] = useState<number | null>(null);
  const [chosenB, setChosenB] = useState<number | null>(null);

  const [j1, j2, j3, j4] = spins;

  const dimension = useMemo(() => intertwinerDimension(spins), [spins]);
  const basisA = useMemo(() => recouplingBasis(j1, j2, j3, j4), [j1, j2, j3, j4]);
  const basisB = useMemo(() => recouplingBasis(j1, j3, j2, j4), [j1, j3, j2, j4]);

  /**
   * The change of basis between the (12)(34) and (13)(24) recoupling schemes.
   * M[k][l] = sqrt((2k+1)(2l+1)) * {j1 j2 k ; j4 j3 l}. The 6j orthogonality
   * relation makes this matrix orthogonal, which the readout below verifies.
   */
  const matrix = useMemo(
    () =>
      basisA.map((k) =>
        basisB.map((l) => Math.sqrt((2 * k + 1) * (2 * l + 1)) * wigner6j(j1, j2, k, j4, j3, l))
      ),
    [basisA, basisB, j1, j2, j3, j4]
  );

  const basis = pairing === 'A' ? basisA : basisB;
  const chosen = pairing === 'A' ? chosenA : chosenB;
  const activeK = basis.length === 0 ? null : chosen !== null && basis.includes(chosen) ? chosen : basis[0];
  const activeIndex = activeK === null ? -1 : basis.indexOf(activeK);

  /** The selected basis vector expanded in the other pairing's basis. */
  const expansion = useMemo(() => {
    if (activeIndex < 0) return [];
    const other = pairing === 'A' ? basisB : basisA;
    return other.map((value, i) => ({
      value,
      amplitude: pairing === 'A' ? matrix[activeIndex][i] : matrix[i][activeIndex],
    }));
  }, [activeIndex, pairing, basisA, basisB, matrix]);

  const normCheck = expansion.reduce((sum, e) => sum + e.amplitude * e.amplitude, 0);

  const setSpin = (index: number, value: number) => {
    setSpins((prev) => {
      const next = [...prev] as [number, number, number, number];
      next[index] = value;
      return next;
    });
    setPresetId('custom');
  };

  const preset = PRESETS.find((p) => p.id === presetId);

  /** Which internal node each leg attaches to under the current pairing. */
  const legTarget = (leg: number) => {
    if (pairing === 'A') return leg === 0 || leg === 1 ? LEFT : RIGHT;
    return leg === 0 || leg === 2 ? LEFT : RIGHT;
  };

  /** Route the two crossing legs around the internal edge so nothing overlaps. */
  const legPath = (leg: number) => {
    const from = LEG_ENDS[leg];
    const to = legTarget(leg);
    const crossing = pairing === 'B' && (leg === 1 || leg === 2);
    const lift = crossing ? (leg === 2 ? -46 : 46) : 0;
    const cx = (from.x + to.x) / 2;
    const cy = (from.y + to.y) / 2 + lift;
    return `M ${from.x} ${from.y} Q ${cx} ${cy} ${to.x} ${to.y}`;
  };

  const legLabelPos = (leg: number) => {
    const from = LEG_ENDS[leg];
    const to = legTarget(leg);
    return { x: from.x + (to.x - from.x) * 0.22, y: from.y + (to.y - from.y) * 0.22 - 9 };
  };

  const pairLabel = pairing === 'A' ? '(j1 j2)(j3 j4)' : '(j1 j3)(j2 j4)';
  const otherLabel = pairing === 'A' ? '(j1 j3)(j2 j4)' : '(j1 j2)(j3 j4)';

  return (
    <div className={`bg-gray-900 rounded-xl p-4 border border-gray-800 ${className}`}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        {PRESETS.map((p) => (
          <ToggleButton
            pressed={presetId === p.id}
            onPressedChange={() => {
              setSpins(p.spins);
              setPresetId(p.id);
              setChosenA(null);
              setChosenB(null);
            }}
            key={p.id}
          >
            {p.label}
          </ToggleButton>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 mb-4">
        {spins.map((j, index) => (
          <label key={index} className="flex items-center gap-3 text-xs text-gray-300">
            <span className="font-mono w-6 shrink-0" style={{ color: spinColour(j) }}>
              j{index + 1}
            </span>
            <RangeInput
              min={0.5}
              max={3}
              step={0.5}
              value={j}
              onChange={(e) => setSpin(index, parseFloat(e.target.value))}
              className="flex-1"
            />
            <span className="font-mono w-8 text-right">{formatSpin(j)}</span>
          </label>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-3">
        <span className="text-[11px] text-gray-500">recoupling scheme</span>
        {(['A', 'B'] as Pairing[]).map((p) => (
          <ToggleButton
            pressed={pairing === p}
            onPressedChange={() => setPairing(p)}
            key={p}
            className="font-mono"
          >
            {p === 'A' ? '(12)(34)' : '(13)(24)'}
          </ToggleButton>
        ))}
        <span
          className={`ml-auto font-mono text-xs ${
            dimension > 0 ? 'text-emerald-300' : 'text-red-400'
          }`}
        >
          dim Inv = {dimension}
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-lg" style={{ background: '#0a0a1a' }}>
        {[0, 1, 2, 3].map((leg) => {
          const label = legLabelPos(leg);
          return (
            <g key={leg}>
              <path
                d={legPath(leg)}
                fill="none"
                stroke={spinColour(spins[leg])}
                strokeWidth={spinWidth(spins[leg])}
                strokeLinecap="round"
                opacity={0.9}
              />
              <text
                x={label.x}
                y={label.y}
                textAnchor="middle"
                fontSize={12}
                fontFamily="ui-monospace, monospace"
                fill={spinColour(spins[leg])}
              >
                j{leg + 1} = {formatSpin(spins[leg])}
              </text>
            </g>
          );
        })}

        <path
          d={`M ${LEFT.x} ${LEFT.y} L ${RIGHT.x} ${RIGHT.y}`}
          stroke={activeK === null ? '#f87171' : '#fbbf24'}
          strokeWidth={activeK === null ? 2 : spinWidth(activeK)}
          strokeDasharray={activeK === null ? '5 4' : undefined}
          strokeLinecap="round"
        />
        <text
          x={(LEFT.x + RIGHT.x) / 2}
          y={LEFT.y - 16}
          textAnchor="middle"
          fontSize={12}
          fontFamily="ui-monospace, monospace"
          fill={activeK === null ? '#f87171' : '#fbbf24'}
        >
          {activeK === null ? 'no k' : `k = ${formatSpin(activeK)}`}
        </text>

        {[LEFT, RIGHT].map((node, i) => (
          <circle
            key={i}
            cx={node.x}
            cy={node.y}
            r={9}
            fill={dimension > 0 ? '#064e3b' : '#7f1d1d'}
            stroke={dimension > 0 ? '#34d399' : '#f87171'}
            strokeWidth={2}
          />
        ))}

        <text x={16} y={H - 12} fontSize={11} fontFamily="ui-monospace, monospace" fill="#64748b">
          {pairing === 'A' ? 'fuse j1 with j2, then pair against j3 j4' : 'fuse j1 with j3, then pair against j2 j4'}
        </text>
      </svg>

      {dimension === 0 ? (
        <div className="mt-3 rounded-lg border border-red-900 bg-red-950/40 px-3 py-2 text-xs text-red-300">
          No intertwiner exists: {failureReason(spins)}. The Gauss constraint fails at this node,
          so this labelling is not a vector in the Hilbert space at all.
        </div>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-gray-500 mr-1">basis vectors of the {pairLabel} scheme</span>
            {basis.map((k) => (
              <ToggleButton
                pressed={activeK === k}
                onPressedChange={() => (pairing === 'A' ? setChosenA(k) : setChosenB(k))}
                tone="amber"
                key={k}
                className="font-mono"
              >
                k = {formatSpin(k)}
              </ToggleButton>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-gray-800 bg-gray-950/60 p-3">
            <div className="text-xs text-gray-400 mb-2">
              change of basis, entry by entry a 6j symbol
            </div>
            <div className="overflow-x-auto">
              <table className="text-[11px] font-mono">
                <thead>
                  <tr>
                    <th className="px-2 py-1 text-left text-gray-500 font-normal">(12)(34) \ (13)(24)</th>
                    {basisB.map((l, li) => (
                      <th
                        key={l}
                        className={`px-2 py-1 text-right font-normal ${
                          pairing === 'B' && li === activeIndex ? 'text-amber-300' : 'text-gray-500'
                        }`}
                      >
                        k&rsquo; = {formatSpin(l)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {basisA.map((k, ki) => (
                    <tr key={k}>
                      <td
                        className={`px-2 py-1 ${
                          pairing === 'A' && ki === activeIndex ? 'text-amber-300' : 'text-gray-500'
                        }`}
                      >
                        k = {formatSpin(k)}
                      </td>
                      {basisB.map((l, li) => {
                        const highlighted =
                          (pairing === 'A' && ki === activeIndex) || (pairing === 'B' && li === activeIndex);
                        return (
                          <td
                            key={l}
                            className={`px-2 py-1 text-right ${
                              highlighted ? 'text-amber-300' : 'text-gray-400'
                            }`}
                          >
                            {matrix[ki][li].toFixed(4)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[11px] text-gray-500">
              The selected vector k = {activeK === null ? '' : formatSpin(activeK)} of the {pairLabel}{' '}
              scheme is a superposition of {expansion.length} vector
              {expansion.length === 1 ? '' : 's'} of the {otherLabel} scheme:{' '}
              {expansion
                .map((e) => `${e.amplitude.toFixed(3)} |k' = ${formatSpin(e.value)}>`)
                .join('  +  ')}
              . Its amplitudes squared sum to {normCheck.toFixed(6)}, computed live, which is the 6j
              orthogonality relation doing its job.
            </p>
          </div>
        </>
      )}

      <p className="mt-3 text-xs text-gray-500 leading-relaxed">
        {preset
          ? preset.blurb
          : 'Both schemes always list the same number of virtual spins, and that number is the dimension of the intertwiner space. Which values of k appear depends on how you chose to pair the legs; the space itself does not.'}
      </p>
    </div>
  );
}
