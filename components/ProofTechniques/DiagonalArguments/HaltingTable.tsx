'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { INPUTS, PROGRAMS, defaultOracle, diagonalRow, oracleErrors, trueTable } from '@/lib/proofs/halting';
import { INK } from '../shared/palette';

/**
 * Turing’s argument as a table. Six real (tiny) programs, inputs 0–5. The reader fills in the
 * table of claimed answers, the would-be halting decider. The diagonal program D does the opposite
 * of the table on the diagonal, so it differs from every listed program. The last step, which a
 * finite table can only describe, asks the decider about D itself.
 */

type Claim = 'none' | 'halts' | 'loops';

const LEFT = 34;
const TOP = 30;
const CELL = 48;
const ROW = 26;
const SUB = '₀₁₂₃₄₅₆₇₈₉';

export function HaltingTable() {
  const truth = useMemo(() => trueTable(), []);
  const [oracle, setOracle] = useState<boolean[][]>(() => defaultOracle(truth));
  const [selected, setSelected] = useState(5);
  const [claim, setClaim] = useState<Claim>('none');

  const d = diagonalRow(oracle);
  const errors = oracleErrors(oracle, truth);
  const isError = (i: number, j: number) => errors.some(([a, b]) => a === i && b === j);
  const toggle = (i: number, j: number) => setOracle((o) => o.map((row, a) => (a === i ? row.map((v, b) => (b === j ? !v : v)) : row)));
  const height = TOP + (PROGRAMS.length + 1) * ROW + 30;
  const program = PROGRAMS[selected];

  return (
    <DemoFrame>
      <div className="p-2" style={{ background: INK.background }}>
        <svg viewBox={`0 0 400 ${height}`} width="100%" role="img" aria-label="A table claiming which programs halt on which inputs, and the diagonal program built from it.">
          <text x={8} y={14} fontSize={10} fill={INK.dim}>
            the table’s claims: H halts, L loops · click to change · yellow: diagonal
          </text>
          {Array.from({ length: INPUTS }, (_, j) => (
            <text key={j} x={LEFT + j * CELL + CELL / 2} y={TOP - 4} fontSize={10} fill={INK.dim} textAnchor="middle">
              input {j}
            </text>
          ))}
          {PROGRAMS.map((p, i) => (
            <g key={i}>
              <text
                x={4}
                y={TOP + i * ROW + ROW * 0.66}
                fontSize={11}
                fill={selected === i ? INK.object : INK.text}
                onClick={() => setSelected(i)}
                style={{ cursor: 'pointer' }}
                fontWeight={selected === i ? 700 : 400}
              >
                {p.name}
              </text>
              {oracle[i].map((v, j) => {
                const open = truth[i][j].behaviour === 'open';
                const wrong = isError(i, j);
                return (
                  <g key={j} onClick={() => toggle(i, j)} style={{ cursor: 'pointer' }}>
                    <rect
                      x={LEFT + j * CELL + 2}
                      y={TOP + i * ROW + 2}
                      width={CELL - 4}
                      height={ROW - 4}
                      rx={3}
                      fill={INK.panel}
                      stroke={i === j ? INK.highlight : wrong ? INK.fails : open ? INK.muted : 'transparent'}
                      strokeWidth={i === j || wrong ? 2 : 1}
                      strokeDasharray={open && i !== j ? '3 2' : undefined}
                    />
                    <text x={LEFT + j * CELL + CELL / 2} y={TOP + i * ROW + ROW * 0.66} fontSize={11} fill={wrong ? INK.fails : v ? INK.holds : INK.step} textAnchor="middle" fontFamily="monospace">
                      {v ? 'H' : 'L'}
                    </text>
                  </g>
                );
              })}
            </g>
          ))}
          <text x={4} y={TOP + PROGRAMS.length * ROW + 8 + ROW * 0.66} fontSize={11} fill={INK.second} fontWeight={700}>
            D
          </text>
          {d.map((v, j) => (
            <g key={j}>
              <rect x={LEFT + j * CELL + 2} y={TOP + PROGRAMS.length * ROW + 10} width={CELL - 4} height={ROW - 4} rx={3} fill="rgba(251, 191, 36, 0.15)" stroke={INK.second} />
              <text x={LEFT + j * CELL + CELL / 2} y={TOP + PROGRAMS.length * ROW + 8 + ROW * 0.66} fontSize={11} fill={INK.second} textAnchor="middle" fontFamily="monospace">
                {v ? 'H' : 'L'}
              </text>
            </g>
          ))}
          <text x={8} y={height - 6} fontSize={9} fill={INK.muted}>
            rose: contradicts a settled answer · dashed: nobody knows (Goldbach)
          </text>
        </svg>
      </div>
      <DemoControls>
        <div className="rounded-md border border-border/50 p-2 text-xs">
          <div className="mb-1 flex flex-wrap gap-1">
            {PROGRAMS.map((p, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setSelected(i)}
                aria-pressed={selected === i}
                className={`rounded border px-2 py-0.5 font-mono ${selected === i ? 'border-teal-400 bg-teal-400/20 text-teal-200' : 'text-muted-foreground'}`}
              >
                {p.name}
              </button>
            ))}
          </div>
          <p>
            <span className="font-mono text-module">{program.name}</span>: {program.code}.
          </p>
          <p className="text-muted-foreground [overflow-wrap:anywhere]">
            {truth[selected].map((v, j) => `input ${j}: ${v.behaviour === 'open' ? 'open' : v.behaviour} (${v.why})`).join('; ')}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setOracle(defaultOracle(truth))}>Reset to the known answers</ActionButton>
          <ActionButton onClick={() => setOracle((o) => o.map((row, i) => row.map((v, j) => (i === j ? !v : v))))}>Flip the whole diagonal</ActionButton>
        </div>
        <OptionGroup
          aria-label="What the decider says about D on its own number"
          options={[
            { value: 'none', label: 'Not yet asked' },
            { value: 'halts', label: 'Decider: D halts on its own number' },
            { value: 'loops', label: 'Decider: D loops on its own number' },
          ]}
          value={claim}
          onValueChange={setClaim}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={d.map((v) => (v ? 'H' : 'L')).join(' ')} label="D on inputs 0–5" />
          <DemoStat value={`${PROGRAMS.length} of ${PROGRAMS.length}`} label="Listed programs D differs from" />
          <DemoStat value={errors.length} label="Claims contradicting a settled answer" alarming={errors.length > 0} />
        </div>
        <DemoCallout tone={claim !== 'none' ? 'rose' : errors.length ? 'amber' : undefined}>
          {claim !== 'none' ? (
            <>
              Suppose the table came from a real program H that decides halting. Then D is a real program too: “on input j, run H on (program j, input j) and do the opposite”. So D
              has a number d in the complete list of programs. H says D {claim === 'halts' ? 'halts' : 'loops'} on d, so D, doing the opposite, {claim === 'halts' ? 'loops' : 'halts'}{' '}
              on d. H is wrong about D either way, so no such H exists (Turing, 1936).
            </>
          ) : (
            <>
              D does the opposite of the table’s diagonal:{' '}
              {d
                .map((v, j) => `P${SUB[j]} on ${j} is claimed ${oracle[j][j] ? 'H' : 'L'}, so D ${v ? 'halts' : 'loops'} on ${j}`)
                .slice(0, 3)
                .join('; ')}
              ; and so on. D differs from P<sub>k</sub> at input k for every k, so D is not any listed program.{' '}
              {errors.length
                ? `The table now contradicts ${errors.length} settled answer${errors.length === 1 ? '' : 's'}; D still differs from every row, because the construction uses only the table.`
                : `The table’s claim about P${SUB[5]} is a guess: nobody knows whether it halts, since that is Goldbach’s conjecture. A real decider would settle it.`}
            </>
          )}
        </DemoCallout>
        <DemoNote>
          A model, not a proof: six programs cannot be all programs, and the table is whatever you type. What carries over exactly is the diagonal step, and the last step, asking the
          decider about D itself, is the one the model can only describe. P{SUB[3]} is run (Collatz steps to 1) and P{SUB[5]} is searched up to 100,000 now in your browser.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
