'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { bothLegsSquare, generatorProblem, nearMisses, runDescent, type LineStatus } from '@/lib/proofs/fermatDescent';
import { INK } from '../shared/palette';

/**
 * Fermat's descent for x⁴ + y⁴ = z², run line by line on a Pythagorean triple the reader picks
 * through Euclid's generators (m, n). A solution would pass every line and produce a smaller
 * solution; each real triple fails somewhere, and the page shows where.
 */

const SEARCH_M = 300;
const MARK: Record<LineStatus, { colour: string; mark: string }> = {
  holds: { colour: INK.holds, mark: '✓' },
  fails: { colour: INK.fails, mark: '✗' },
  unreached: { colour: INK.muted, mark: '·' },
};

export function FermatDescentDemo() {
  const [m, setM] = useState(5);
  const [n, setN] = useState(4);
  const misses = useMemo(() => nearMisses(40).slice(0, 8), []);
  const both = useMemo(() => bothLegsSquare(SEARCH_M), []);
  const nn = Math.min(n, m - 1);
  const problem = generatorProblem(m, nn);
  const run = problem ? null : runDescent(m, nn);
  const preset = misses.find((p) => p.m === m && p.n === nn);

  const [a, b, c] = run ? run.triple : [0, 0, 0];
  const scale = run ? 150 / Math.max(a, b) : 1;
  const ax = 40 + b * scale;
  const ay = 180 - a * scale;
  const oddOk = run ? run.lines[1].status === 'holds' : false;
  const evenOk = run ? run.lines[2].status === 'holds' : false;

  return (
    <DemoFrame>
      <div className="grid gap-0 md:grid-cols-[1fr_1.4fr]" style={{ background: INK.background }}>
        <div className="p-2">
          <svg viewBox="0 0 240 210" width="100%" role="img" aria-label={run ? `The right triangle with legs ${a} and ${b} and hypotenuse ${c}.` : 'No triangle: the generators are not valid.'}>
            {run ? (
              <>
                <path d={`M40 180 L${ax} 180 L40 ${ay} Z`} fill={INK.object} fillOpacity={0.12} stroke={INK.object} strokeWidth={1.5} />
                <line x1={40} y1={180} x2={40} y2={ay} stroke={oddOk ? INK.holds : INK.fails} strokeWidth={4} />
                <line x1={40} y1={180} x2={ax} y2={180} stroke={evenOk ? INK.holds : INK.fails} strokeWidth={4} />
                <text x={34} y={(180 + ay) / 2} fontSize={11} fill={oddOk ? INK.holds : INK.fails} textAnchor="end">
                  {a}
                </text>
                <text x={(40 + ax) / 2} y={198} fontSize={11} fill={evenOk ? INK.holds : INK.fails} textAnchor="middle">
                  {b}
                </text>
                <text x={(40 + ax) / 2 + 8} y={(180 + ay) / 2 - 4} fontSize={11} fill={INK.text}>
                  {c}
                </text>
                <text x={4} y={14} fontSize={10} fill={INK.dim}>
                  green leg: a perfect square · rose: not
                </text>
              </>
            ) : (
              <text x={120} y={105} fontSize={11} fill={INK.fails} textAnchor="middle">
                not a primitive triple
              </text>
            )}
          </svg>
        </div>
        <ol className="space-y-1.5 p-3 text-xs" style={{ color: INK.text }}>
          {run
            ? run.lines.map((l, k) => (
                <li key={k} className="flex gap-2">
                  <span className="w-3 shrink-0 font-mono" style={{ color: MARK[l.status].colour }}>
                    {MARK[l.status].mark}
                  </span>
                  <span>
                    {k + 1}. {l.text} <span style={{ color: MARK[l.status].colour }}>{l.detail}</span>
                  </span>
                </li>
              ))
            : null}
        </ol>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Triples with one square leg"
          options={[...misses.map((p) => ({ value: `${p.m},${p.n}`, label: `(${p.triple.join(', ')})` })), { value: 'other', label: 'your own m, n', disabled: true }]}
          value={preset ? `${preset.m},${preset.n}` : 'other'}
          onValueChange={(v) => {
            const [pm, pn] = String(v).split(',').map(Number);
            if (pm && pn) {
              setM(pm);
              setN(pn);
            }
          }}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="m" value={m} min={2} max={40} onValueChange={setM} />
          <LabeledSlider label="n" value={nn} min={1} max={m - 1} onValueChange={setN} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={run ? `(${a}, ${b}, ${c})` : '–'} label="Triple (m² − n², 2mn, m² + n²)" />
          <DemoStat value={run && run.firstFailure !== null ? `line ${run.firstFailure + 1}` : '–'} label="First line that fails" alarming={!!run} />
          <DemoStat value={both.length} label={`Triples with m ≤ ${SEARCH_M} and both legs square`} tone="emerald" />
        </div>
        <DemoCallout tone={problem ? 'rose' : undefined}>
          {problem
            ? `Euclid’s formula gives a primitive triple only for coprime m > n of opposite parity: ${problem}. Move a slider.`
            : run!.firstFailure === 1 && !evenOk
              ? 'Neither leg is a square, so this triple is far from a solution. Pick one of the triples above, which have one square leg, to see the argument run further.'
              : run!.firstFailure === 1
                ? `The even leg ${b} is a square but the odd leg ${a} is not, so there is no x and the descent cannot start its second triple. In a solution both legs would be squares.`
                : `The odd leg is ${a}, a square, so the second triple and its generators r, s exist and those lines hold. The even leg ${b} is not a square, and that is exactly what line 6 would need: with it, r, s and m would all be squares and the argument would produce a smaller solution with w at most ${m} < ${c}. Every triple fails somewhere; Fermat’s descent shows one always must, because a solution would give a smaller one, and that one a smaller one still, forever.`}
        </DemoCallout>
        <DemoNote>
          The page searched every primitive triple with m ≤ {SEARCH_M} and found {both.length === 0 ? 'none' : both.length} with both legs perfect squares. That search is
          evidence; the descent is the proof that there are none at all.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
