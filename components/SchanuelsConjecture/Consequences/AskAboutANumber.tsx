'use client';

import React, { useMemo, useState } from 'react';
import { askAbout, type Verdict as Answer } from '@/lib/schanuel/machine';
import { atomText, numText } from '@/lib/schanuel/tower';
import { Board, DemoCallout, DemoControls, DemoFrame, DemoNote, digitsOf, Key, NumberField, pretty, readExact, Stat, useExact, Verdict, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const TILES = ['e', 'pi', 'e+pi', 'e*pi', 'e^e', 'pi^e', 'e^pi', 'pi^pi', 'log(pi)', '2^sqrt(2)', '2^e', '2^pi', 'i^i', 'log(2)*log(3)', 'log(2)/log(3)', 'e^(pi^2)', 'log(log(2))', 'pi+e^pi', 'e/pi', 'sqrt(2)+sqrt(3)'];
const COLOUR: Record<Answer['kind'], string> = { algebraic: INK.algebraic, classical: INK.free, schanuel: INK.input, unknown: INK.slate };
const label = (s: string) => pretty(s).replace(/log\(([^()]+)\)/g, 'log $1').replace('+', ' + ').replace('log(log 2)', 'log (log 2)').replace('/', ' / ').replace(/log (\d)·/, 'log $1 · ');
const ANSWERS = TILES.map((s) => ({ s, kind: askAbout(readExact(s).num!).kind }));

/** Ask about any number built from e, π, powers and logarithms: algebraic, long known, or settled by the conjecture. */
export function AskAboutANumber() {
  const [source, setSource] = useState('e+pi');
  const read = useExact(source);
  const answer = useMemo(() => (read.num ? askAbout(read.num) : null), [read]);
  const digits = useMemo(() => (read.num ? digitsOf(read.num, 24) : null), [read]);
  return (
    <DemoFrame>
      <Board>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-5" role="group" aria-label="Numbers to ask about">
          {ANSWERS.map(({ s, kind }) => (
            <button key={s} type="button" aria-pressed={s === source} aria-label={`${pretty(s)}: ${kind === 'schanuel' ? 'from Schanuel' : kind === 'classical' ? 'older theorem' : kind}`} onClick={() => setSource(s)} className="flex min-h-14 items-center justify-center rounded-md border-2 px-1 text-sm font-semibold sm:text-base" style={{ borderColor: s === source ? INK.white : COLOUR[kind], color: s === source ? INK.background : COLOUR[kind], background: s === source ? COLOUR[kind] : INK.panel }}>
              <span>{withMath(label(s))}</span>
            </button>
          ))}
        </div>
        <Key items={[[INK.algebraic, 'algebraic'], [INK.free, 'transcendental by an older theorem'], [INK.input, 'transcendental if Schanuel holds']]} />
      </Board>
      <DemoControls>
        <NumberField label="Your number" value={source} onChange={setSource} error={read.error} />
        {digits && <Stat value={withMath(`${digits}${/\.\d{15,}/.test(digits) ? '…' : ''}`)} label="its value" />}
        {answer && answer.runs.length > 0 && (
          <ol className="list-decimal space-y-1.5 pl-5 text-sm">
            {answer.runs.map(({ list, report }, i) => (
              <li key={i}>
                Apply the conjecture to {withMath(list.map(numText).join(', '))}.{' '}
                {report.settled ? <>Result: {withMath(report.atoms.map((a) => atomText(a)).join(', '))} {report.atoms.length === 1 ? 'is transcendental' : 'are independent'}{report.classical ? ' (an older theorem already)' : ''}.</> : 'This run leaves a gap.'}
              </li>
            ))}
          </ol>
        )}
        <DemoCallout>
          {!answer ? (
            <>The page cannot read this number yet.</>
          ) : answer.kind === 'algebraic' ? (
            <><Verdict good>Algebraic.</Verdict> Simplified exactly, it contains only fractions, square roots and i.</>
          ) : answer.kind === 'classical' ? (
            <><Verdict good>Transcendental, and long known.</Verdict> {withMath(answer.why.replace(/\.$/, ''))}.</>
          ) : answer.kind === 'schanuel' ? (
            <><Verdict good>Transcendental if Schanuel’s conjecture holds.</Verdict> {withMath(answer.why)} This page knows no older theorem that settles it.</>
          ) : (
            <><Verdict good={null}>Not settled here.</Verdict> The page tries one natural list, and that list does not decide this number. A cleverer list might.</>
          )}
        </DemoCallout>
        <DemoNote>The answers are worked out on the page, from the exact form of the number. Digits play no part in them.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
