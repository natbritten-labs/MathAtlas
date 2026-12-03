'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { adversaryReveal } from '@/lib/pnp/barriers';
import { INK } from '../shared/canvas';
import { bits } from './shared';

/**
 * Part 1 of Oracle Worlds: the reader is the deterministic algorithm. Open
 * hidden strings, within a budget, then say whether any string of this length
 * is in B. The adversary answers "not in B" every time and, once the reader
 * commits, reveals a B that agrees with every answer and makes them wrong.
 */
export function OracleGame() {
  const [n, setN] = useState(5);
  const [budget, setBudget] = useState(12);
  const [opened, setOpened] = useState<number[]>([]);
  const [verdict, setVerdict] = useState<boolean | null>(null);

  const size = 2 ** n;
  const reveal = useMemo(() => (verdict === null ? null : adversaryReveal(n, opened, verdict)), [n, opened, verdict]);
  const planted = reveal?.members[0] ?? null;
  const left = budget - opened.length;
  const done = verdict !== null;

  const reset = () => {
    setOpened([]);
    setVerdict(null);
  };
  const changeN = (next: number) => {
    setN(next);
    setBudget(Math.min(2 ** next - 1, next * next));
    reset();
  };
  const changeBudget = (next: number) => {
    setBudget(next);
    if (done || opened.length > next) reset();
  };
  const open = (index: number) => {
    if (done || left <= 0 || opened.includes(index)) return;
    setOpened([...opened, index]);
  };

  return (
    <>
      <div className="p-4" style={{ background: INK.background }}>
        <div className="mb-3 text-xs" style={{ color: INK.dim }}>
          The {size} strings of length {n}. Tap a string to ask the oracle whether it is in B.
        </div>
        <div className="grid grid-cols-4 gap-1 sm:grid-cols-8" role="group" aria-label={`The ${size} strings of length ${n}`}>
          {Array.from({ length: size }, (_, index) => {
            const isOpen = opened.includes(index);
            const isPlanted = planted === index;
            const state = isPlanted ? 'in B' : isOpen ? 'asked: not in B' : done ? 'never asked: not in B' : 'not asked yet';
            return (
              <button
                key={index}
                type="button"
                onClick={() => open(index)}
                disabled={done || isOpen || left <= 0}
                aria-label={`String ${bits(index, n)}, ${state}`}
                className="flex h-10 flex-col items-center justify-center rounded-md border font-mono leading-none transition-colors"
                style={{
                  background: isPlanted ? INK.witness : isOpen ? INK.easySoft : INK.panel,
                  borderColor: isPlanted ? INK.witness : isOpen ? INK.easy : INK.grid,
                  color: isPlanted ? '#0f172a' : isOpen ? INK.text : INK.dim,
                  cursor: done || isOpen || left <= 0 ? 'default' : 'pointer',
                }}
              >
                <span className="text-[10px]">{bits(index, n)}</span>
                <span className="mt-0.5 text-[9px] font-bold">{isPlanted ? 'in B' : isOpen ? 'no' : done ? '·' : '?'}</span>
              </button>
            );
          })}
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <OptionGroup
            options={[4, 5, 6].map((value) => ({ value, label: `n = ${value}: ${2 ** value} strings` }))}
            value={n}
            onValueChange={changeN}
            aria-label="Length of the strings"
          />
          <ActionButton onClick={reset}>Start again</ActionButton>
        </div>
        <LabeledSlider
          label="Your budget of questions"
          value={budget}
          min={1}
          max={size - 1}
          onValueChange={changeBudget}
          displayValue={`${budget} of ${size} strings`}
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Is any string of length {n} in B?</span>
          <ActionButton onClick={() => setVerdict(true)} disabled={done} primary tone="emerald">
            Answer yes
          </ActionButton>
          <ActionButton onClick={() => setVerdict(false)} disabled={done} primary tone="rose">
            Answer no
          </ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${opened.length} / ${budget}`} label="questions asked" tone="cyan" />
          <DemoStat value={size - opened.length} label="strings you know nothing about" tone="rose" />
          <DemoStat value={1} label="question on the guessing machine’s lucky branch" tone="amber" />
        </div>
        <DemoCallout tone={!done ? 'indigo' : 'rose'}>
          {!done ? (
            left > 0 ? (
              <>
                Every answer so far has been “not in B”. You have {left} {left === 1 ? 'question' : 'questions'} left, and
                you may answer at any time.
              </>
            ) : (
              <>
                The budget is spent, every answer was “not in B”, and {size - opened.length}{' '}
                {size - opened.length === 1 ? 'string is' : 'strings are'} still hidden. Now you must answer.
              </>
            )
          ) : verdict ? (
            <>
              You said yes. The adversary reveals that B has no string of length {n} at all. That agrees with every
              answer you were given, so nothing you saw could have warned you. You are wrong.
            </>
          ) : (
            <>
              You said no. The adversary reveals that {bits(planted ?? 0, n)} was in B all along (amber). You never asked
              about it, so that agrees with every answer you were given. You are wrong.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The adversary does not fix B in advance. It says “not in B” to every question and decides what B is only
          after you commit, which is fair because any B that agrees with its answers was possible all along. With fewer
          than 2<sup>n</sup> questions you cannot win. A machine that may guess needs one question: it guesses the
          amber string and asks about that. The game is capped at n = 6 so that the grid fits; a budget of n
          <sup>2</sup> or n<sup>3</sup> questions falls below 2<sup>n</sup> for every large n.
        </DemoNote>
      </DemoControls>
    </>
  );
}
