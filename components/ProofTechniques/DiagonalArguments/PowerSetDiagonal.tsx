'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { type CantorCheck, MAX_SET_SIZE, continueCantorCheck, diagonalSet, setText, startCantorCheck } from '@/lib/proofs/diagonal';
import { seededRandom } from '@/lib/topology/plane-curves';
import { INK } from '../shared/palette';
import { useChunkedRun } from '../shared/useChunkedRun';

/**
 * Cantor’s theorem on a set the reader can see whole. A = {a, b, …}; the reader defines
 * f : A → P(A) by clicking a membership grid (row x, column y: is y in f(x)?). The diagonal set
 * D = {x : x ∉ f(x)} is computed and shown to differ from every f(x) at x. Pressing “f(x) := D”
 * tries to put D in the image, and D moves. Russell’s paradox is the same table read as sets
 * and membership.
 */

const NAMES = ['a', 'b', 'c', 'd', 'e'];
const advance = (s: CantorCheck) => continueCantorCheck(s, 150_000);
const running = (s: CantorCheck) => s.next < s.total;

type Mode = 'cantor' | 'russell';

function randomMap(n: number, seed: number): number[] {
  const rand = seededRandom(seed * 31 + n);
  return Array.from({ length: n }, () => Math.floor(rand() * (1 << n)));
}

export function PowerSetDiagonal() {
  const [mode, setMode] = useState<Mode>('cantor');
  const [n, setN] = useState(4);
  const [f, setF] = useState<number[]>([0b0011, 0b0000, 0b1101, 0b1010]);
  const [seed, setSeed] = useState(1);
  const [forced, setForced] = useState<{ x: number; before: number } | null>(null);
  const [runKey, setRunKey] = useState(0);

  const d = diagonalSet(f);
  const image = new Set(f);
  const hit = f.findIndex((fx) => fx === d);
  const set = (mask: number) => (mode === 'russell' ? setText(mask, n, NAMES.map((x) => x.toUpperCase())) : setText(mask, n, NAMES));
  const name = (x: number) => (mode === 'russell' ? NAMES[x].toUpperCase() : NAMES[x]);

  const toggle = (x: number, y: number) => {
    setF((g) => g.map((fx, i) => (i === x ? fx ^ (1 << y) : fx)));
    setForced(null);
  };
  const force = (x: number) => {
    setForced({ x, before: d });
    setF((g) => g.map((fx, i) => (i === x ? d : fx)));
  };

  const start = useMemo(() => (runKey > 0 ? startCantorCheck(n) : null), [runKey, n]);
  const check = useChunkedRun(start, advance, running);
  const checking = start !== null && (!check || running(check));

  const cell = Math.min(46, 210 / n);
  const left = 92;
  const top = 34;
  const h = top + (n + 1) * cell + 26;

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 400 ${h}`} width="100%" role="img" aria-label={`A map from a ${n}-element set to its subsets; the diagonal set is ${set(d)}.`}>
          <text x={8} y={14} fontSize={10} fill={INK.dim}>
            {mode === 'russell' ? 'row X, column Y: is Y a member of X?' : 'row x, column y: is y in f(x)?'} · click to change
          </text>
          {Array.from({ length: n }, (_, y) => (
            <text key={y} x={left + y * cell + cell / 2} y={top - 6} fontSize={11} fill={INK.dim} textAnchor="middle">
              {name(y)}
            </text>
          ))}
          {f.map((fx, x) => (
            <g key={x}>
              <text x={left - 8} y={top + x * cell + cell * 0.62} fontSize={11} fill={forced?.x === x ? INK.highlight : INK.text} textAnchor="end">
                {mode === 'russell' ? name(x) : `f(${name(x)})`}
              </text>
              {Array.from({ length: n }, (_, y) => {
                const inside = ((fx >>> y) & 1) === 1;
                return (
                  <g key={y} onClick={() => toggle(x, y)} style={{ cursor: 'pointer' }}>
                    <rect
                      x={left + y * cell + 2}
                      y={top + x * cell + 2}
                      width={cell - 4}
                      height={cell - 4}
                      rx={4}
                      fill={inside ? INK.object : INK.panel}
                      opacity={inside ? 0.85 : 1}
                      stroke={x === y ? INK.highlight : INK.grid}
                      strokeWidth={x === y ? 2.5 : 1}
                    />
                    {x === y && (
                      <text x={left + y * cell + cell / 2} y={top + x * cell + cell * 0.62} fontSize={10} fill={inside ? INK.background : INK.highlight} textAnchor="middle">
                        {inside ? '∈' : '∉'}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          ))}
          <text x={left - 8} y={top + n * cell + cell * 0.62 + 6} fontSize={11} fill={INK.second} textAnchor="end" fontWeight={600}>
            {mode === 'russell' ? 'R' : 'D'}
          </text>
          {Array.from({ length: n }, (_, y) => {
            const inside = ((d >>> y) & 1) === 1;
            return (
              <rect
                key={y}
                x={left + y * cell + 2}
                y={top + n * cell + 8}
                width={cell - 4}
                height={cell - 4}
                rx={4}
                fill={inside ? INK.second : INK.panel}
                stroke={INK.second}
                strokeWidth={1.5}
              />
            );
          })}
          <text x={8} y={h - 6} fontSize={9} fill={INK.muted}>
            teal: member · yellow: the diagonal · amber: {mode === 'russell' ? 'R = {X : X ∉ X}' : 'D = {x : x ∉ f(x)}'}, the diagonal flipped
          </text>
        </svg>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Reading"
          options={[
            { value: 'cantor', label: 'Cantor: f from A to its subsets' },
            { value: 'russell', label: 'Russell: sets that contain themselves' },
          ]}
          value={mode}
          onValueChange={setMode}
        />
        <LabeledSlider
          label="Size of A"
          min={1}
          max={MAX_SET_SIZE}
          value={n}
          onValueChange={(v) => {
            setN(v);
            setF(randomMap(v, seed));
            setForced(null);
            setRunKey(0);
          }}
        />
        <div className="flex flex-wrap gap-2">
          {f.map((_, x) => (
            <ActionButton key={x} onClick={() => force(x)} aria-label={`Set row ${name(x)} equal to the diagonal set`}>
              {mode === 'russell' ? `make ${name(x)} = R` : `f(${name(x)}) := D`}
            </ActionButton>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton
            onClick={() => {
              setSeed((s) => s + 1);
              setF(randomMap(n, seed + 1));
              setForced(null);
            }}
          >
            Random map
          </ActionButton>
          {checking ? (
            <ActionButton onClick={() => setRunKey(0)}>Stop the check</ActionButton>
          ) : (
            <ActionButton primary onClick={() => setRunKey((k) => k + 1)}>
              Check every map for |A| = {n}
            </ActionButton>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={set(d)} label={mode === 'russell' ? 'R, the sets not members of themselves' : 'D, the diagonal set'} />
          <DemoStat value={`${image.size} of ${2 ** n}`} label="Subsets in the image of f" />
          <DemoStat value={hit >= 0 ? 'yes' : 'no'} label="Is D in the image?" alarming={hit >= 0} />
          <DemoStat
            value={check ? `${check.next.toLocaleString('en-US')}${checking ? '…' : ''}` : '—'}
            label={check ? `maps checked of ${check.total.toLocaleString('en-US')}; ${check.hits} hit D` : 'Maps checked'}
          />
        </div>
        <DemoCallout tone={forced ? 'amber' : check && !checking ? 'emerald' : undefined}>
          {forced ? (
            <>
              You set {mode === 'russell' ? name(forced.x) : `f(${name(forced.x)})`} to {set(forced.before)}. That decided whether {name(forced.x)} belongs to its own row, so the diagonal
              cell flipped and {mode === 'russell' ? 'R' : 'D'} is now {set(d)}, different at {name(forced.x)}. However often you try, the diagonal set moves away.
              {mode === 'russell'
                ? ' Russell’s paradox: if R were one of the sets, R would belong to R exactly when it does not.'
                : ' Cantor’s theorem: no f from A to P(A) is onto, so P(A) is strictly bigger than A.'}
            </>
          ) : (
            <>
              {f.map((fx, x) => `${mode === 'russell' ? name(x) : `f(${name(x)})`} ${((fx >>> x) & 1) === 1 ? 'contains' : 'misses'} ${name(x)}`).join(', ')}, and{' '}
              {mode === 'russell' ? 'R' : 'D'} does the opposite at each. So {mode === 'russell' ? 'R' : 'D'} = {set(d)} differs from every row on the diagonal and is not in the image of
              f. Click cells, or try to put it in with the buttons.
            </>
          )}
          {check && !checking
            ? ` Checked: all ${check.total.toLocaleString('en-US')} maps from a ${check.n}-element set to its subsets, and ${check.hits} of them have their diagonal set in the image. The proof explains the zero without any search, and it works for infinite sets too.`
            : ''}
        </DemoCallout>
        <DemoNote>
          A has {n} element{n === 1 ? '' : 's'} and {2 ** n} subsets. The full check visits all (2<sup>{n}</sup>)<sup>{n}</sup> maps in chunks; for |A| = 5 that is 33,554,432 maps, and
          the check can be stopped at any time.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
