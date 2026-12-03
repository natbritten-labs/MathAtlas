'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { bruteForceSolve, formatClause, isSatisfied, mulberry32, randomKCnf, subscript } from '@/lib/complexity/cnf';
import { searchWithQuantifiedOracle, type QuantifiedCall } from '@/lib/pnp/barriers';
import { INK, useAnimationLoop } from '../shared/canvas';
import { count } from './shared';

/**
 * Part 3 of Oracle Worlds: the opposite world. Every machine gets an oracle
 * that answers questions about quantified formulas, a PSPACE-complete
 * problem. A deterministic machine then finds a satisfying assignment with
 * n + 1 calls, each call standing in for a whole tree of guesses.
 */

const VARIABLES = 5;
const CLAUSES = 16;
const SECONDS_PER_CALL = 1.1;

/** The question one call asks, e.g. ∃x₃ ∃x₄ φ(0, 1, x₃, x₄). */
function question(call: QuantifiedCall, n: number): string {
  const free = Array.from({ length: n - call.fixed.length }, (_, i) => `x${subscript(call.fixed.length + i + 1)}`);
  const args = [...call.fixed.map((v) => (v ? '1' : '0')), ...free];
  return `${free.map((name) => `∃${name}`).join(' ')} φ(${args.join(', ')})`;
}

export function OraclePspace() {
  const [seed, setSeed] = useState(4);
  const formula = useMemo(() => randomKCnf(VARIABLES, CLAUSES, 3, mulberry32(seed)), [seed]);
  const search = useMemo(() => searchWithQuantifiedOracle(formula), [formula]);
  const brute = useMemo(() => bruteForceSolve(formula), [formula]);
  const { calls, witness } = search;

  const [shown, setShown] = useState(calls.length);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(0);
  const position = useRef(calls.length);
  const show = (next: number) => {
    position.current = next;
    setShown(next);
  };
  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < SECONDS_PER_CALL) return;
    clock.current = 0;
    const next = Math.min(calls.length, position.current + 1);
    show(next);
    if (next >= calls.length) setPlaying(false);
  }, playing);

  const finished = shown >= calls.length;
  const play = () => {
    if (finished) show(0);
    clock.current = SECONDS_PER_CALL;
    setPlaying(true);
  };
  const step = () => {
    setPlaying(false);
    show(finished ? 1 : shown + 1);
  };
  const reset = () => {
    setPlaying(false);
    show(0);
  };
  const newFormula = () => {
    setPlaying(false);
    const next = seed + 1;
    setSeed(next);
    show(searchWithQuantifiedOracle(randomKCnf(VARIABLES, CLAUSES, 3, mulberry32(next))).calls.length);
  };

  const checked = witness !== null && isSatisfied(formula, witness);
  const total = 2 ** VARIABLES;

  return (
    <>
      <div className="space-y-3 p-4" style={{ background: INK.background, color: INK.text }}>
        <div className="text-xs" style={{ color: INK.dim }}>
          The formula φ, with {VARIABLES} variables and {CLAUSES} clauses. Is there an assignment that makes every clause
          true?
        </div>
        <div className="flex flex-wrap gap-x-1.5 gap-y-1 font-mono text-[11px] leading-snug" style={{ color: INK.text }}>
          {formula.clauses.map((clause, i) => (
            <span key={i} className="whitespace-nowrap">
              {formatClause(clause)}
              {i < formula.clauses.length - 1 ? ' ∧' : ''}
            </span>
          ))}
        </div>
        <ol className="space-y-1.5" aria-label="Calls to the oracle">
          {calls.map((call, k) => {
            const visible = k < shown;
            const conclusion =
              k === 0
                ? call.answer
                  ? 'so a solution exists'
                  : 'so there is no solution: stop'
                : `so x${subscript(k)} = ${call.answer ? 0 : 1}`;
            return (
              <li
                key={k}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md border px-2.5 py-1.5 text-xs"
                style={{
                  borderColor: visible ? INK.easy : INK.grid,
                  background: visible ? INK.easySoft : INK.panel,
                  opacity: visible ? 1 : 0.45,
                }}
              >
                <span className="font-semibold" style={{ color: INK.easy }}>
                  Call {k + 1}
                </span>
                <span className="font-mono">{visible ? `Is ${question(call, formula.n)} true?` : 'not asked yet'}</span>
                {visible && (
                  <>
                    <span className="font-bold" style={{ color: call.answer ? INK.yes : INK.hard }}>
                      {call.answer ? 'yes' : 'no'}
                    </span>
                    <span style={{ color: INK.dim }}>{conclusion}</span>
                  </>
                )}
              </li>
            );
          })}
        </ol>
        {finished && (
          <div
            className="rounded-md border px-2.5 py-2 font-mono text-xs"
            style={{ borderColor: witness ? INK.witness : INK.hard, background: witness ? INK.witnessSoft : INK.hardSoft }}
          >
            {witness ? (
              <>
                Found:{' '}
                {witness
                  .slice(1)
                  .map((value, i) => `x${subscript(i + 1)} = ${value ? 1 : 0}`)
                  .join(', ')}
                . {checked ? `Checked against all ${CLAUSES} clauses: every one is true.` : 'Check failed.'}
              </>
            ) : (
              <>One call, one “no”: no assignment satisfies φ. All {total} guesses would have failed.</>
            )}
          </div>
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={playing ? () => setPlaying(false) : play} primary>
            {playing ? 'Pause' : finished ? 'Replay the calls' : 'Play'}
          </ActionButton>
          <ActionButton onClick={step} disabled={playing}>
            Step one call
          </ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
          <ActionButton onClick={newFormula}>New formula</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${Math.min(shown, calls.length)} / ${calls.length}`} label="oracle calls by the deterministic machine" tone="cyan" />
          <DemoStat
            value={`${count(brute.tried)} / ${total}`}
            label="assignments tried by a search with no oracle"
            tone="rose"
          />
          <DemoStat value={total} label="branches of the guessing machine, one guess each" tone="amber" />
        </div>
        <DemoCallout tone="indigo">
          In this world guessing buys nothing. The machine that guesses tries all {total} assignments at once on
          separate branches. The deterministic machine asks the oracle “is there one?”, then pins the variables down
          one at a time: at most {VARIABLES + 1} calls here, and n + 1 for a formula with n variables. Relative to an
          oracle for a PSPACE-complete problem, P = NP.
        </DemoCallout>
        <DemoNote>
          An oracle answers in one step by decree. This page has no such box, so each answer shown is computed by
          searching the whole tree of assignments, which takes exponential time; the demo shows how few questions are
          needed, not how to answer them. The questions here use only ∃, but the oracle must also handle formulas
          that mix ∃ and ∀, which is the PSPACE-complete problem. That strength is what closes the loop: a guessing
          machine holding this oracle can be simulated in polynomial space, oracle calls included, and anything in
          polynomial space is one question to the oracle. See also: Between and Beyond, for the quantifier game.
        </DemoNote>
      </DemoControls>
    </>
  );
}
