'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { type ProofLine, THEOREMS, checkProof, findTheorem, typedLine } from '@/lib/proofs/proof-builder';
import { INK } from '../shared/palette';

/**
 * Build a direct proof from offered lines, some sound and some not, and add algebra lines of your
 * own. Every line is checked as it is placed: algebra by expanding both sides exactly, the rest
 * against the rules of a direct proof.
 */

const STATUS_COLOUR = { ok: INK.holds, warning: INK.second, error: INK.fails } as const;
const STATUS_MARK = { ok: '✓', warning: '!', error: '✗' } as const;

export function ProofBuilder() {
  const [theoremId, setTheoremId] = useState(THEOREMS[0].id);
  const [lines, setLines] = useState<ProofLine[]>([]);
  const [draft, setDraft] = useState('');
  const [typedCount, setTypedCount] = useState(0);
  const theorem = findTheorem(theoremId);
  const check = useMemo(() => checkProof(theorem, lines), [theorem, lines]);
  const used = new Set(lines.map((l) => l.id));
  const errors = check.lines.filter((l) => l.status === 'error').length;

  const choose = (id: string) => {
    setTheoremId(id);
    setLines([]);
    setDraft('');
  };
  const move = (i: number, by: number) =>
    setLines((ls) => {
      const j = i + by;
      if (j < 0 || j >= ls.length) return ls;
      const next = [...ls];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const addTyped = () => {
    const text = draft.trim();
    if (!text || lines.length >= 20) return;
    setLines((ls) => [...ls, typedLine(text.slice(0, 160), typedCount)]);
    setTypedCount((c) => c + 1);
    setDraft('');
  };

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <p className="text-sm">
          <span className="font-semibold" style={{ color: INK.object }}>
            Theorem.
          </span>{' '}
          <em>{theorem.statement}</em>
        </p>
        <ol className="space-y-1">
          {lines.length === 0 && (
            <li className="text-sm" style={{ color: INK.dim }}>
              The proof is empty. Add lines from the list below.
            </li>
          )}
          {lines.map((line, i) => {
            const c = check.lines[i];
            return (
              <li key={`${line.id}-${i}`} className="rounded-md border p-2" style={{ borderColor: STATUS_COLOUR[c.status], borderLeftWidth: 4 }}>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <span className="text-sm">
                    <span className="mr-2 font-mono" style={{ color: STATUS_COLOUR[c.status] }}>
                      {STATUS_MARK[c.status]}
                    </span>
                    {line.text}
                  </span>
                  <span className="flex gap-1">
                    <ActionButton size="sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move line ${i + 1} up`}>
                      ↑
                    </ActionButton>
                    <ActionButton size="sm" onClick={() => move(i, 1)} disabled={i === lines.length - 1} aria-label={`Move line ${i + 1} down`}>
                      ↓
                    </ActionButton>
                    <ActionButton size="sm" onClick={() => setLines((ls) => ls.filter((_, k) => k !== i))} aria-label={`Remove line ${i + 1}`}>
                      ✕
                    </ActionButton>
                  </span>
                </div>
                <p className="mt-1 text-xs [overflow-wrap:anywhere]" style={{ color: c.status === 'ok' ? INK.dim : STATUS_COLOUR[c.status] }}>
                  {c.message}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Theorem" options={THEOREMS.map((t) => ({ value: t.id, label: t.label }))} value={theoremId} onValueChange={choose} />
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Offered lines (some of them are not sound): click to add to the end of the proof</p>
          <div className="flex flex-col gap-1">
            {theorem.pool.map((line) => (
              <button
                key={line.id}
                type="button"
                disabled={used.has(line.id) || lines.length >= 20}
                onClick={() => setLines((ls) => [...ls, line])}
                className="rounded-md border px-3 py-1.5 text-left text-sm hover:border-primary disabled:opacity-40"
              >
                {line.text}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="block min-w-[200px] flex-1 space-y-1 text-xs text-muted-foreground">
            <span>Or write an algebra line of your own (it must equal the line before)</span>
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addTyped();
              }}
              placeholder="= 2(2ab + a + b) + 1"
              spellCheck={false}
              className="w-full rounded-md border bg-background px-3 py-2 font-mono text-sm text-foreground"
            />
          </label>
          <ActionButton onClick={addTyped} disabled={!draft.trim()}>
            Add my line
          </ActionButton>
          <ActionButton onClick={() => setLines([])} disabled={lines.length === 0}>
            Clear the proof
          </ActionButton>
        </div>
        <DemoCallout tone={check.complete ? 'emerald' : errors ? 'rose' : undefined}>
          {check.complete ? (
            <>
              Every line checks, and the last one is the conclusion: this is a complete direct proof.{' '}
              {check.lines.some((l) => l.status === 'warning') ? 'The example lines are harmless but add nothing; a finished write-up would drop them.' : ''} Its shape is
              the shape of every direct proof: assume the hypotheses, replace each word by its definition, compute, and recognise the definition of the conclusion in
              the result.
            </>
          ) : errors ? (
            <>
              {errors} line{errors === 1 ? '' : 's'} fail{errors === 1 ? 's' : ''} the check, marked in rose with the reason. {check.missing}
            </>
          ) : (
            <>{check.missing}</>
          )}
        </DemoCallout>
        <DemoNote>
          Algebra lines are checked exactly: both sides are expanded as polynomials, with each definition (such as m = 2a + 1) substituted, and compared term by term,
          which proves the identity for all integers at once. The conclusion is checked by dividing the last line by 2, by 3 or by a.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
