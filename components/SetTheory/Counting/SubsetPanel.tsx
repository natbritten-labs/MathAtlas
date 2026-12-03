'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { formatBig, functionCount } from '@/lib/set-theory/counting';
import { formatSet, fullMask, has } from '@/lib/set-theory/finite';
import { bitsToSubset, subsetToBits } from '@/lib/set-theory/bijective';
import { INK, SERIES } from '../shared/canvas';
import { StepBar } from './StepBar';
import { useStepper } from './useStepper';

/**
 * Subsets of {1, …, n} ↔ bit strings of length n. Element i and bit i wear the same colour; press
 * either to toggle it and the other follows. Play walks through all 2ⁿ subsets by counting.
 */

const DEFAULT_N = 4;

export function SubsetPanel() {
  const [n, setN] = useState(DEFAULT_N);
  const total = fullMask(n) + 1;
  const stepper = useStepper(total, 0.6);
  const mask = stepper.index;
  const bits = subsetToBits(mask, n);
  const names = Array.from({ length: n }, (_, i) => String(i + 1));
  const toggle = (i: number) => {
    const flipped = bits.slice(0, i) + (bits[i] === '1' ? '0' : '1') + bits.slice(i + 1);
    stepper.setIndex(bitsToSubset(flipped) ?? mask);
  };

  const all = Array.from({ length: total }, (_, m) => m);
  const discW = 48;
  const width = Math.max(1, n) * discW + 32;

  return (
    <>
      <div className="space-y-4 p-3 md:p-4">
        <div className="grid gap-3 md:grid-cols-2">
          <figure className="rounded-xl p-3" style={{ background: INK.background }}>
            <figcaption className="mb-2 text-xs" style={{ color: INK.a }}>
              A subset S of {'{'}1, …, {n}{'}'}
            </figcaption>
            <svg viewBox={`0 0 ${width} 80`} className="block h-auto w-full" style={{ maxHeight: 120 }} role="group" aria-label={`The subset ${formatSet(mask, names)}`}>
              <rect x={4} y={8} width={width - 8} height={64} rx={30} fill={INK.aSoft} stroke={INK.a} strokeWidth={1.5} />
              {n === 0 && (
                <text x={width / 2} y={45} textAnchor="middle" fontSize={13} fill={INK.dim}>
                  no elements
                </text>
              )}
              {names.map((name, i) => {
                const on = has(mask, i);
                const cx = 16 + discW * (i + 0.5);
                return (
                  <g
                    key={i}
                    role="button"
                    tabIndex={0}
                    aria-pressed={on}
                    aria-label={`Element ${name}: ${on ? 'in S' : 'not in S'}. Press to toggle.`}
                    onClick={() => toggle(i)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggle(i);
                      }
                    }}
                    className="cursor-pointer"
                  >
                    <circle cx={cx} cy={40} r={17} fill={on ? SERIES[i] : 'transparent'} stroke={SERIES[i]} strokeWidth={2.5} strokeDasharray={on ? undefined : '4 3'} />
                    <text x={cx} y={45} textAnchor="middle" fontSize={14} fontWeight={700} fill={on ? INK.background : SERIES[i]} pointerEvents="none">
                      {name}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="mt-2 text-center font-mono text-base" aria-live="polite">
              S = {formatSet(mask, names)}
            </div>
          </figure>
          <figure className="rounded-xl p-3" style={{ background: INK.background }}>
            <figcaption className="mb-2 text-xs" style={{ color: INK.b }}>
              Its bit string: bit i is 1 when i ∈ S
            </figcaption>
            <div className="flex min-h-[80px] flex-wrap items-center justify-center gap-1.5">
              {n === 0 && <span className="font-mono text-sm" style={{ color: INK.dim }}>the empty string</span>}
              {Array.from(bits).map((b, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => toggle(i)}
                  aria-label={`Bit ${i + 1}: ${b}. Press to flip.`}
                  className="flex h-12 w-10 flex-col items-center justify-center rounded-md border-2 font-mono"
                  style={{ borderColor: SERIES[i], background: b === '1' ? `${SERIES[i]}40` : 'transparent', color: '#f8fafc' }}
                >
                  <span className="text-lg font-bold leading-none">{b}</span>
                  <span className="text-[10px] leading-none" style={{ color: SERIES[i] }}>
                    {i + 1}
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-2 text-center font-mono text-base">{n === 0 ? '(empty)' : bits}</div>
          </figure>
        </div>

        <div>
          <div className="mb-1 text-xs text-muted-foreground">Every bit string of length {n}, in the order Play visits them (press one to jump to it)</div>
          <div className="max-h-40 overflow-y-auto rounded-lg border p-2">
            <div className="flex flex-wrap gap-1">
              {all.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => stepper.setIndex(m)}
                  aria-label={`${subsetToBits(m, n) || 'empty string'} is ${formatSet(m, names)}`}
                  aria-current={m === mask}
                  className="rounded border px-1.5 py-0.5 font-mono text-xs"
                  style={{
                    borderColor: m === mask ? INK.result : m < mask ? INK.good : INK.grid,
                    background: m === mask ? INK.resultSoft : 'transparent',
                    color: m <= mask ? '#f8fafc' : INK.dim,
                  }}
                >
                  {subsetToBits(m, n) || '∅'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${mask + 1} / ${total}`} label="listed so far" />
          <DemoStat value={`2^${n} = ${formatBig(functionCount(n, 2))}`} label="the formula: two choices per element" />
          <DemoStat value={formatSet(mask, names)} label="this subset" />
        </div>
        <DemoCallout>
          {`Each subset gives one bit string and each bit string one subset, and reading the string back recovers the subset: a bijection. So the subsets number exactly as many as the strings, 2^${n} = ${formatBig(functionCount(n, 2))}${n === 0 ? ': the empty set has one subset, itself, matched with the empty string' : ''}.`}
        </DemoCallout>
      </div>
      <DemoControls>
        <LabeledSlider label="Size of the set n" value={n} min={0} max={6} onValueChange={setN} />
        <StepBar stepper={stepper} count={total} noun="subset" />
        <DemoNote>
          Element i and bit i share a colour. Press an element or a bit to toggle it; the other picture follows. Play lists the subsets by counting in binary, so the
          first bit flips fastest.
        </DemoNote>
      </DemoControls>
    </>
  );
}
