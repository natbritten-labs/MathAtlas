'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { useWidth } from '@/components/CollatzConjecture/shared/chart';
import { failureFunction, horspoolSearch, kmpSearch, naiveSearch, rabinKarpSearch, type MatchRun, type RabinKarpRun } from '@/lib/algorithms/core/strings';
import { INK } from '../shared/palette';
import { StepControls } from '../shared/StepControls';
import { TextField } from '../shared/TextField';
import { useStepper } from '../shared/useStepper';

type Method = 'naive' | 'kmp' | 'horspool' | 'rk';
const METHODS: { value: Method; label: string }[] = [
  { value: 'naive', label: 'Naive' },
  { value: 'kmp', label: 'Knuth–Morris–Pratt' },
  { value: 'horspool', label: 'Horspool' },
  { value: 'rk', label: 'Rabin–Karp' },
];
const PRESETS: { label: string; text: string; pattern: string }[] = [
  { label: 'Rabbit', text: 'when suddenly a White Rabbit with pink eyes ran close by her. There was nothing so very remarkable in that', pattern: 'Rabbit' },
  { label: 'Repetitive', text: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaab', pattern: 'aaaaab' },
  { label: 'Self-overlapping', text: 'abababacabababababacab', pattern: 'abababac' },
];
const CELL = 17;

/**
 * One alignment of the pattern against the text at a time. Each algorithm decides which characters
 * to compare and how far to slide; the comparisons are counted. KMP's failure function and
 * Rabin–Karp's hashes are shown with them.
 */
export function SlidingWindowDemo() {
  const [text, setText] = useState(PRESETS[0].text);
  const [pattern, setPattern] = useState(PRESETS[0].pattern);
  const [method, setMethod] = useState<Method>('naive');
  const [tinyHash, setTinyHash] = useState(false);
  const T = Array.from(text);
  const P = Array.from(pattern);
  const run: MatchRun = useMemo(() => {
    if (method === 'kmp') return kmpSearch(text, pattern, true);
    if (method === 'horspool') return horspoolSearch(text, pattern, true);
    if (method === 'rk') return rabinKarpSearch(text, pattern, tinyHash ? 7 : 1_000_003, 256, true);
    return naiveSearch(text, pattern, true);
  }, [method, text, pattern, tinyHash]);
  const fail = useMemo(() => failureFunction(pattern), [pattern]);
  const ref = useRef<HTMLDivElement>(null);
  const stepper = useStepper(ref, run.attempts.length, run, 3);
  const k = stepper.step;
  const done = stepper.finished;
  const att = k > 0 ? run.attempts[k - 1] : null;
  const usedSoFar = run.attempts.slice(0, k).reduce((s, a) => s + a.compared.length, 0);
  const found = run.attempts.slice(0, k).filter((a) => a.match).map((a) => a.shift);
  const matchesSoFar = found.length;

  const [wrapRef, width] = useWidth<HTMLDivElement>(480);
  const visible = Math.max(12, Math.floor((width - 16) / CELL));
  const shift = att?.shift ?? 0;
  const first = Math.max(0, Math.min(Math.max(0, T.length - visible), shift - Math.floor((visible - P.length) / 3)));
  const shown = T.slice(first, first + visible);
  const compared = new Map<number, boolean>();
  if (att) for (const j of att.compared) compared.set(j, T[att.shift + j] === P[j]);
  const rk = method === 'rk' ? (run as RabinKarpRun) : null;

  let callout: string;
  if (!P.length || !T.length) callout = 'Type a text and a pattern.';
  else if (P.length > T.length) callout = 'The pattern is longer than the text, so it cannot occur.';
  else if (!att)
    callout = {
      naive: 'The naive method tries every shift and compares left to right until a mismatch. Press Step.',
      kmp: 'Knuth–Morris–Pratt never re-reads a text character. After a mismatch it slides the pattern using the failure table below: how much of what just matched is also a prefix of the pattern. Press Step.',
      horspool: 'Horspool compares right to left and, after a mismatch, looks at the text character under the pattern’s last position. If it does not occur in the pattern, the whole pattern can jump past it. Press Step.',
      rk: 'Rabin–Karp turns each window of text into a number, a hash, updated in constant time as the window slides. Characters are compared only when the hashes agree. Press Step.',
    }[method];
  else if (!done) {
    const ok = att.match;
    callout =
      method === 'rk' && !att.hashHit
        ? `Shift ${att.shift}: the window’s hash differs from the pattern’s, so no characters need comparing.`
        : ok
          ? `Shift ${att.shift}: a match! ${att.compared.length} comparisons here.`
          : `Shift ${att.shift}: ${att.compared.length} comparison${att.compared.length === 1 ? '' : 's'}, then a mismatch${method === 'rk' ? ' after the hashes agreed: a false alarm' : ''}.${method === 'kmp' && att.compared.length > 1 ? ' The pattern slides on without going back in the text.' : ''}`;
  } else
    callout = `${run.matches.length} match${run.matches.length === 1 ? '' : 'es'} after ${run.comparisons} character comparisons, for a text of ${T.length} characters and a pattern of ${P.length}; ${run.attempts.length} alignments tried.${rk ? ` Hash checks: ${rk.hashChecks}; false alarms: ${rk.spurious}.` : ''} Switch algorithm to compare.`;

  return (
    <DemoFrame>
      <div ref={ref} style={{ background: INK.background }}>
        <div ref={wrapRef} className="space-y-1 p-2 font-mono text-[13px]">
          <div className="flex" aria-label="Text">
            {shown.map((ch, i) => {
              const pos = first + i;
              const j = att ? pos - att.shift : -1;
              const c = compared.get(j);
              const inMatch = found.some((m) => pos >= m && pos < m + P.length);
              return (
                <span
                  key={pos}
                  className="inline-flex items-center justify-center rounded-sm"
                  style={{
                    width: CELL,
                    height: 22,
                    background: c === true ? INK.done : c === false ? INK.wrong : inMatch ? 'rgba(52, 211, 153, 0.25)' : INK.panelLight,
                    color: c !== undefined ? INK.background : INK.text,
                  }}
                >
                  {ch === ' ' ? '·' : ch}
                </span>
              );
            })}
          </div>
          <div className="flex" aria-label="Pattern at the current shift">
            {shown.map((_, i) => {
              const pos = first + i;
              const j = att ? pos - att.shift : pos;
              const inside = j >= 0 && j < P.length;
              const c = compared.get(j);
              return (
                <span
                  key={pos}
                  className="inline-flex items-center justify-center rounded-sm"
                  style={{ width: CELL, height: 22, color: c === true ? INK.done : c === false ? INK.wrong : INK.item, border: inside ? `1px solid ${INK.itemDim}` : undefined }}
                >
                  {inside ? (P[j] === ' ' ? '·' : P[j]) : ''}
                </span>
              );
            })}
          </div>
          {method === 'kmp' && P.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-1 pt-1 text-[11px]" style={{ color: INK.dim }}>
              <span className="mr-1">failure table:</span>
              {P.map((ch, j) => (
                <span key={j} className="inline-flex flex-col items-center" style={{ minWidth: 14 }}>
                  <span style={{ color: INK.item }}>{ch === ' ' ? '·' : ch}</span>
                  <span style={{ color: INK.text }}>{fail[j]}</span>
                </span>
              ))}
            </div>
          )}
          {rk && att && (
            <div className="pt-1 text-[11px]" style={{ color: INK.dim }}>
              window hash {att.hashHit ? 'equals' : 'differs from'} the pattern’s hash{tinyHash ? ' (hashes taken modulo 7, so they often agree by chance)' : ''}
            </div>
          )}
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Algorithm" options={METHODS} value={method} onValueChange={setMethod} />
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <ActionButton
              key={p.label}
              onClick={() => {
                setText(p.text);
                setPattern(p.pattern);
              }}
            >
              {p.label}
            </ActionButton>
          ))}
          {method === 'rk' && (
            <ToggleButton pressed={tinyHash} onPressedChange={setTinyHash}>
              Tiny hash (modulo 7)
            </ToggleButton>
          )}
        </div>
        <TextField label="Text" value={text} onChange={setText} maxLength={200} />
        <TextField label="Pattern" value={pattern} onChange={setPattern} maxLength={20} />
        <StepControls stepper={stepper} label="alignments" />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={usedSoFar} label="comparisons so far" />
          <DemoStat value={matchesSoFar} label="matches found" />
          <DemoStat value={att ? att.shift : '–'} label="current shift" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>Emerald: characters compared and equal. Rose: the mismatch. · marks a space. The view follows the pattern along the text.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
