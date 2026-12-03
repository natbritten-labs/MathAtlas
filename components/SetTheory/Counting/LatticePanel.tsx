'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { binomial, formatBig } from '@/lib/set-theory/counting';
import { latticeWords, positionsToWord, wordToPoints, wordToPositions } from '@/lib/set-theory/bijective';
import { INK } from '../shared/canvas';
import { StepBar } from './StepBar';
import { useStepper } from './useStepper';

/**
 * Lattice paths from (0, 0) to (a, b) ↔ words with a letters E and b letters N ↔ a-element subsets
 * of {1, …, a + b} (where the Es sit). East steps are sky, north steps amber, in every picture.
 */

const E_COLOUR = INK.a;
const N_COLOUR = INK.b;

export function LatticePanel() {
  const [a, setA] = useState(3);
  const [b, setB] = useState(2);
  const words = useMemo(() => latticeWords(a, b), [a, b]);
  const stepper = useStepper(words.length, 0.8, `${a},${b}`);
  const word = words[stepper.index] ?? '';
  const pts = wordToPoints(word);
  const positions = wordToPositions(word);
  const len = a + b;
  const count = binomial(len, a);
  const back = positionsToWord(positions, len) === word;

  const cell = Math.min(44, 220 / Math.max(1, a, b));
  const W = Math.max(1, a) * cell + 40;
  const H = Math.max(1, b) * cell + 40;
  const X = (x: number) => 20 + x * cell;
  const Y = (y: number) => H - 20 - y * cell;

  return (
    <>
      <div className="space-y-4 p-3 md:p-4">
        <div className="grid gap-3 lg:grid-cols-3">
          <figure className="rounded-xl p-3" style={{ background: INK.background }}>
            <figcaption className="mb-2 text-xs" style={{ color: INK.dim }}>
              A path from (0, 0) to ({a}, {b}) along the grid
            </figcaption>
            <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block h-auto w-full" style={{ maxHeight: 220 }} role="img" aria-label={`Lattice path ${word || 'of length 0'}`}>
              {Array.from({ length: b + 1 }, (_, y) => (
                <line key={`h${y}`} x1={X(0)} x2={X(a)} y1={Y(y)} y2={Y(y)} stroke={INK.grid} />
              ))}
              {Array.from({ length: a + 1 }, (_, x) => (
                <line key={`v${x}`} x1={X(x)} x2={X(x)} y1={Y(0)} y2={Y(b)} stroke={INK.grid} />
              ))}
              {Array.from(word).map((ch, i) => (
                <g key={i}>
                  <line
                    x1={X(pts[i][0])}
                    y1={Y(pts[i][1])}
                    x2={X(pts[i + 1][0])}
                    y2={Y(pts[i + 1][1])}
                    stroke={ch === 'E' ? E_COLOUR : N_COLOUR}
                    strokeWidth={4}
                    strokeLinecap="round"
                  />
                  <text
                    x={(X(pts[i][0]) + X(pts[i + 1][0])) / 2 + (ch === 'N' ? 9 : 0)}
                    y={(Y(pts[i][1]) + Y(pts[i + 1][1])) / 2 + (ch === 'E' ? -7 : 4)}
                    fontSize={10}
                    textAnchor="middle"
                    fill={INK.text}
                  >
                    {i + 1}
                  </text>
                </g>
              ))}
              <circle cx={X(0)} cy={Y(0)} r={4.5} fill={INK.text} />
              <circle cx={X(a)} cy={Y(b)} r={5.5} fill="none" stroke={INK.good} strokeWidth={2} />
            </svg>
          </figure>
          <figure className="rounded-xl p-3" style={{ background: INK.background }}>
            <figcaption className="mb-2 text-xs" style={{ color: INK.dim }}>
              Its word: E for a step east, N for a step north
            </figcaption>
            <div className="flex min-h-[6rem] flex-wrap items-center justify-center gap-1">
              {word === '' && <span className="font-mono text-sm" style={{ color: INK.dim }}>the empty word</span>}
              {Array.from(word).map((ch, i) => (
                <span key={i} className="flex w-7 flex-col items-center font-mono">
                  <span className="text-xl font-bold" style={{ color: ch === 'E' ? E_COLOUR : N_COLOUR }}>
                    {ch}
                  </span>
                  <span className="text-[10px]" style={{ color: INK.dim }}>
                    {i + 1}
                  </span>
                </span>
              ))}
            </div>
          </figure>
          <figure className="rounded-xl p-3" style={{ background: INK.background }}>
            <figcaption className="mb-2 text-xs" style={{ color: INK.dim }}>
              Where the Es are: a {a}-element subset of {'{'}1, …, {len}{'}'}
            </figcaption>
            <div className="flex min-h-[6rem] flex-wrap items-center justify-center gap-1.5">
              {Array.from({ length: len }, (_, i) => {
                const on = positions.includes(i + 1);
                return (
                  <span
                    key={i}
                    className="flex h-8 w-8 items-center justify-center rounded-full font-mono text-sm font-bold"
                    style={{ background: on ? E_COLOUR : 'transparent', color: on ? INK.background : INK.dim, border: on ? 'none' : `1.5px dashed ${INK.muted}` }}
                  >
                    {i + 1}
                  </span>
                );
              })}
            </div>
            <div className="mt-1 text-center font-mono text-sm">{positions.length ? `{${positions.join(', ')}}` : '∅'}</div>
          </figure>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`${stepper.index + 1} / ${words.length}`} label="listed so far" />
          <DemoStat value={`C(${len}, ${a}) = ${formatBig(count)}`} label="choose which steps go east" />
          <DemoStat value={back ? 'yes' : 'no'} label="subset turned back into a word gives this path" />
        </div>
        <DemoCallout>
          {`A path is decided by its word, and a word by the positions of its ${a} Es, so paths, words and ${a}-element subsets of a ${len}-element set are in bijection. Counting the subsets counts the paths: C(${len}, ${a}) = ${formatBig(count)}.${a === 0 || b === 0 ? ' With one of the counts zero there is only the straight path.' : ''}`}
        </DemoCallout>
      </div>
      <DemoControls>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider label="Steps east a" value={a} min={0} max={5} onValueChange={setA} tone="cyan" />
          <LabeledSlider label="Steps north b" value={b} min={0} max={5} onValueChange={setB} tone="amber" />
        </div>
        <StepBar stepper={stepper} count={words.length} noun="path" />
        <DemoNote>East steps and the letter E are sky; north steps and N are amber. The step numbers match the letter positions, and the filled discs mark the Es.</DemoNote>
      </DemoControls>
    </>
  );
}
