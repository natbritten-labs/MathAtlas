'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { parseInteger, groupDigits } from '@/lib/collatz/input';
import { DE_MOL, TagRun, unary } from '@/lib/collatz/tag';
import { shortcutStep } from '@/lib/collatz/core';
import { NumberField } from '../shared/NumberField';
import { useInView } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * De Mol's 2-tag system a → bc, b → a, c → aaa, run live from aⁿ. Each time the word is all a's
 * again its length is checked against the shortcut Collatz map T. "Run to 1" works in chunks
 * between frames, capped, and pauses off screen.
 */

const LETTER_COLOUR = [INK.orbit, INK.odd, INK.even];
const SHOW = 180;
const MAX_N = 100_000;
const STEP_CAP = 50_000_000;
const CHUNK = 400_000;
const LENGTH_CAP = 2_000_000;
const PASS_BUDGET = 2_000_000;

const stopped = (r: TagRun) => r.halted || r.steps >= STEP_CAP || r.length > LENGTH_CAP;

interface Pass {
  from: number;
  to: number;
  expected: number;
  steps: number;
}

export function TagSystemDemo() {
  const [text, setText] = useState('7');
  const parsed = useMemo(() => parseInteger(text, { min: 1, max: MAX_N, maxDigits: 6 }), [text]);
  const n = parsed.ok ? Number(parsed.value) : null;
  const run = useRef<TagRun | null>(null);
  const passStart = useRef({ length: 0, steps: 0 });
  const [passes, setPasses] = useState<Pass[]>([]);
  const [, setVersion] = useState(0);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const visible = useInView(box);

  const reset = (m: number | null) => {
    run.current = m === null ? null : new TagRun(DE_MOL, unary(m));
    passStart.current = { length: m ?? 0, steps: 0 };
    setPasses([]);
    setRunning(false);
    setVersion((v) => v + 1);
  };

  useEffect(() => {
    reset(n);
  }, [n]);

  /** Step until the word is uniform (all a's) or `budget` steps pass; record completed passes. */
  const advance = (budget: number, untilPass: boolean): boolean => {
    const r = run.current;
    if (!r) return false;
    const done: Pass[] = [];
    let used = 0;
    while (used < budget && !stopped(r)) {
      r.step();
      used++;
      if (r.uniform) {
        const from = passStart.current.length;
        done.push({ from, to: r.length, expected: Number(shortcutStep(BigInt(from))), steps: r.steps - passStart.current.steps });
        passStart.current = { length: r.length, steps: r.steps };
        if (untilPass) break;
      }
    }
    if (done.length) setPasses((p) => [...p, ...done].slice(-400));
    setVersion((v) => v + 1);
    return !stopped(r) && !(untilPass && done.length);
  };

  useEffect(() => {
    if (!running || !visible) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      if (!live) return;
      const more = advance(CHUNK, false);
      if (more) timer = setTimeout(tick, 0);
      else setRunning(false);
    };
    timer = setTimeout(tick, 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [running, visible]);

  const r = run.current;
  const symbols = r ? r.symbols(SHOW) : [];
  const allMatch = passes.every((p) => p.to === p.expected);
  const last = passes[passes.length - 1];

  let callout: string;
  if (!parsed.ok || !r) callout = `Type a whole number from 1 to ${groupDigits(MAX_N)}; the system starts from that many a's.`;
  else if (r.halted && r.length <= 1 && passes.length === 0 && n === 1) callout = 'The word a is shorter than the deletion number 2, so the system halts at once: 1 is where every Collatz orbit is conjectured to end.';
  else if (r.halted) callout = `The word shrank to a single a and the system halted after ${groupDigits(r.steps)} steps and ${passes.length} passes, one for each shortcut step from ${n} down to 1. Every pass matched (3n + 1)/2 or n/2 ${allMatch ? 'exactly' : 'except where marked'}. The Collatz conjecture says this happens from every aⁿ.`;
  else if (r.length > LENGTH_CAP)
    callout = `The word has grown past ${groupDigits(LENGTH_CAP)} letters, where the page stops: this orbit climbs high before it falls (the tag system needs one letter per unit of the value). ${passes.length} passes so far, all matching T.`;
  else if (r.steps >= STEP_CAP) callout = `Stopped at the cap of ${groupDigits(STEP_CAP)} tag steps, with the word ${groupDigits(r.length)} letters long. The system would carry on; nothing here proves it halts.`;
  else if (last)
    callout = `The word was a^${last.from} and is now a^${last.to}: ${last.from % 2 === 0 ? `${last.from} is even and ${last.from}/2 = ${last.expected}` : `${last.from} is odd and (3 × ${last.from} + 1)/2 = ${last.expected}`}. Reading an a writes bc, so pairs of a's become pairs bc; each b becomes a and each c becomes aaa. Halving and tripling come from the deletion of two letters at a time.`;
  else callout = `Start: ${n} a's. Each step reads the first letter, appends its rule (a → bc, b → a, c → aaa) and deletes two letters. Step through, or run to the next all-a word.`;

  return (
    <DemoFrame>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <div className="min-h-[4.5rem] rounded-md p-2 font-mono text-sm leading-relaxed [overflow-wrap:anywhere]" style={{ background: INK.panel }} aria-label="The current word">
          {symbols.map((s, i) => (
            <span key={i} style={{ color: LETTER_COLOUR[s], fontWeight: i < 2 ? 700 : 400, textDecoration: i < 2 && !r?.halted ? 'underline' : undefined }}>
              {DE_MOL.alphabet[s]}
            </span>
          ))}
          {r && r.length > SHOW && <span style={{ color: INK.dim }}> … ({groupDigits(r.length)} letters)</span>}
          {r && r.length === 0 && <span style={{ color: INK.dim }}>(empty)</span>}
        </div>
        <div className="text-xs" style={{ color: INK.dim }}>
          Rules: <span style={{ color: INK.orbit }}>a</span> → <span style={{ color: INK.odd }}>b</span>
          <span style={{ color: INK.even }}>c</span>, <span style={{ color: INK.odd }}>b</span> → <span style={{ color: INK.orbit }}>a</span>,{' '}
          <span style={{ color: INK.even }}>c</span> → <span style={{ color: INK.orbit }}>aaa</span>; read the first letter, append, delete two (underlined).
        </div>
        {passes.length > 0 && (
          <div className="max-h-32 overflow-y-auto overflow-x-auto text-xs tabular-nums">
            <table className="w-full">
              <thead>
                <tr style={{ color: INK.dim }}>
                  <th className="px-1 text-left font-normal">aⁿ</th>
                  <th className="px-1 text-left font-normal">became</th>
                  <th className="px-1 text-left font-normal">T(n)</th>
                  <th className="px-1 text-left font-normal">tag steps</th>
                </tr>
              </thead>
              <tbody>
                {passes
                  .slice(-12)
                  .reverse()
                  .map((p, i) => (
                    <tr key={`${p.from}-${i}`}>
                      <td className="px-1">{groupDigits(p.from)}</td>
                      <td className="px-1" style={{ color: p.to === p.expected ? INK.holds : INK.fails }}>
                        {groupDigits(p.to)}
                      </td>
                      <td className="px-1" style={{ color: INK.dim }}>
                        {groupDigits(p.expected)} {p.to === p.expected ? '✓' : '✗'}
                      </td>
                      <td className="px-1" style={{ color: INK.dim }}>
                        {groupDigits(p.steps)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <DemoControls>
        <NumberField label="Start with n a's" value={text} onChange={setText} error={parsed.ok ? null : parsed.error} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => advance(1, true)} disabled={!r || stopped(r) || running}>
            Step
          </ActionButton>
          <ActionButton onClick={() => advance(PASS_BUDGET, true)} disabled={!r || stopped(r) || running}>
            To the next aⁿ
          </ActionButton>
          <ActionButton primary onClick={() => setRunning((v) => !v)} disabled={!r || stopped(r)}>
            {running ? 'Pause' : 'Run to 1'}
          </ActionButton>
          <ActionButton onClick={() => reset(n)}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={r ? groupDigits(r.steps) : '—'} label="Tag steps" />
          <DemoStat value={r ? groupDigits(r.length) : '—'} label="Word length" />
          <DemoStat value={passes.length} label="Collatz steps computed" tone={allMatch ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={!parsed.ok ? 'rose' : r?.halted ? 'emerald' : 'blue'}>{callout}</DemoCallout>
        <DemoNote>
          Blue a, orange b, cyan c. A pass ends whenever the word is all a’s again; its length is compared with the shortcut map T(n) = n/2 or (3n + 1)/2 computed directly.
          Runs stop after {groupDigits(STEP_CAP)} tag steps or once the word passes {groupDigits(LENGTH_CAP)} letters.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
