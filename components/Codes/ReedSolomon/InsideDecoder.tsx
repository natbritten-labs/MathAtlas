'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { GF16, polyEval } from '@/lib/codes/gf';
import { judge, rsDecode, rsEncode } from '@/lib/codes/reed-solomon';
import { Board, Cells, Ink, Key, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const F = GF16;
const CHECKS = 6;
const N = 15;
const MESSAGE = [3, 14, 1, 5, 9, 2, 6, 5, 3];
const SENT = rsEncode(F, MESSAGE, CHECKS);
const h = (v: number) => v.toString(16).toUpperCase();
const SUP = '⁰¹²³⁴⁵⁶';
const poly = (c: readonly number[]) => c.map((v, i) => (v === 0 ? null : i === 0 ? h(v) : `${v === 1 ? '' : h(v)}z${i > 1 ? SUP[i] : ''}`)).filter(Boolean).join(' + ') || '0';
type Stage = 1 | 2 | 3 | 4;

/** The four steps of a Reed–Solomon decoder on a word of fifteen symbols. */
export function InsideDecoder() {
  const [delta, setDelta] = useState<Record<number, number>>({ 4: 7, 11: 2 });
  const [stage, setStage] = useState<Stage>(3);
  const got = SENT.map((v, i) => v ^ (delta[i] ?? 0));
  const result = rsDecode(F, got, CHECKS);
  const verdict = judge(result, SENT);
  const degree = result.locator.length - 1;
  const zeros = result.positions.length;
  const stopped = degree !== zeros
    ? `the polynomial has degree ${degree} but only ${plural(zeros, 'zero')} among the fifteen places. The two should match.`
    : 2 * degree > CHECKS
      ? `the polynomial blames ${zeros} places, and six tests can settle at most ${CHECKS / 2}.`
      : 'the polynomial does not account for all six tests.';
  const hits = Object.values(delta).filter(Boolean).length;
  const at = (i: number) => polyEval(F, result.locator, F.pow(-(N - 1 - i)));
  const bump = (i: number) => setDelta((d) => {
    const next = { ...d };
    if (next[i]) delete next[i];
    else next[i] = ((i * 5) % 15) + 1;
    return next;
  });

  return (
    <DemoFrame>
      <Board>
        <div>
          <p className="mb-1 text-xs" style={{ color: INK.dim }}>Received word. Press a symbol to damage or restore it.</p>
          <Cells
            label="Received symbols" size={32} columns={15}
            cells={got.map((v, i) => ({ text: h(v), colour: i < N - CHECKS ? INK.data : INK.check, fill: delta[i] ? INK.hit : undefined, label: `Symbol ${i + 1}: ${h(v)}${delta[i] ? ', damaged' : ''}. Press to change.` }))}
            onPick={bump}
          />
        </div>
        <div>
          <p className="mb-1 text-xs" style={{ color: INK.dim }}>1. Six tests that every codeword passes with 0 (the syndromes)</p>
          <Cells label="Syndromes" size={32} cells={result.syndromes.map((v, i) => ({ text: h(v), colour: v ? INK.hit : INK.fixed, below: `S${'₀₁₂₃₄₅'[i]}`, label: `Syndrome ${i}: ${h(v)}` }))} />
        </div>
        {stage >= 2 && (
          <div>
            <p className="mb-1 text-xs" style={{ color: INK.dim }}>2. The shortest rule that generates those six numbers, written as a polynomial (the error locator)</p>
            <p className="font-mono text-base">Λ(z) = {poly(result.locator)}</p>
          </div>
        )}
        {stage >= 3 && (
          <div>
            <p className="mb-1 text-xs" style={{ color: INK.dim }}>3. Its value for each of the fifteen places. A zero marks a bad symbol.</p>
            <Cells label="Locator values" size={32} columns={15} cells={got.map((_, i) => { const v = at(i); return { text: h(v), colour: INK.dim, fill: v === 0 ? INK.picked : undefined, label: `Place ${i + 1}: ${h(v)}${v === 0 ? ', a root' : ''}` }; })} />
          </div>
        )}
        {stage >= 4 && (
          <div>
            <p className="mb-1 text-xs" style={{ color: INK.dim }}>4. How much each bad symbol is off by, and the repaired word</p>
            {result.ok ? (
              <Cells label="Repaired symbols" size={32} columns={15} cells={result.word.map((v, i) => { const change = v ^ got[i]; return { text: h(v), colour: i < N - CHECKS ? INK.data : INK.check, fill: v !== SENT[i] ? INK.fooled : change ? INK.fixed : undefined, below: change ? h(change) : ' ', label: `Symbol ${i + 1}: ${h(v)}${change ? `, changed by ${h(change)}` : ''}` }; })} />
            ) : (
              <p className="text-base"><Ink c={INK.hit}>Stopped: {stopped}</Ink></p>
            )}
          </div>
        )}
        <Key items={[[INK.data, 'data'], [INK.check, 'check'], [INK.hit, 'damaged, or a failed test'], [INK.picked, 'found'], [INK.fixed, 'repaired'], [INK.fooled, 'wrongly “repaired”']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Steps shown" value={stage} onValueChange={setStage} options={([[1, '1. Test'], [2, '2. Find the rule'], [3, '3. Locate'], [4, '4. Repair']] as const).map(([value, label]) => ({ value, label }))} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setDelta({ 4: 7, 11: 2 })}>Two errors</ActionButton>
          <ActionButton onClick={() => setDelta({ 0: 9, 7: 3, 13: 12 })}>Three errors</ActionButton>
          <ActionButton onClick={() => setDelta({ 1: 4, 5: 9, 8: 3, 12: 6 })}>Four errors</ActionButton>
          <ActionButton onClick={() => setDelta({})}>None</ActionButton>
        </div>
        <DemoCallout tone={verdict === 'fooled' ? 'amber' : verdict === 'gave up' ? 'rose' : 'emerald'}>
          {hits === 0
            ? 'Every test gives 0, so the decoder stops at step 1. Damage a symbol.'
            : verdict === 'repaired'
              ? stage < 3
                ? `${plural(hits, 'symbol')} damaged. The six tests mix the damage together: each one adds up all the errors, weighted differently. ${stage === 1 ? 'Go on to untangle them.' : `The polynomial has degree ${result.locator.length - 1}, so the decoder already knows how many errors there are, though not yet where.`}`
                : `The zeros fall exactly on the damaged places, although the decoder was never told where they are.${stage === 4 ? ' Knowing the places, it solves for the amounts and undoes them.' : ''}`
              : verdict === 'gave up'
                ? `${plural(hits, 'error')} is more than six tests can untangle. The steps still produce a polynomial, but it does not hold together, and the decoder reports failure.`
                : `${plural(hits, 'error')}, and yet all the steps fit together. The decoder has found a different codeword within reach and accepts it.`}
        </DemoCallout>
        <DemoNote>Symbols are the sixteen numbers 0 to F, multiplied in a field of sixteen. Step 2 is the algorithm of Elwyn Berlekamp and James Massey, step 3 a search named after Robert Chien, step 4 David Forney’s formula.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
