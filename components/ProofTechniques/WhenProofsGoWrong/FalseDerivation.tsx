'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { DERIVATIONS, auditDerivation, fmt, type DerivationParams } from '@/lib/proofs/falseProofs';
import { INK } from '../shared/palette';

/**
 * A false proof stepped through one line at a time, with every line evaluated on the reader's
 * numbers. A line whose two sides differ is marked in rose; a step whose side condition fails
 * (a division by zero, a square root that drops a sign) is flagged, even when the line it
 * produces happens to be true.
 */

const OPTIONS = DERIVATIONS.map((d) => ({ value: d.id, label: d.title }));

export function FalseDerivation() {
  const [id, setId] = useState(DERIVATIONS[0].id);
  const [params, setParams] = useState<DerivationParams>({ a: 3, b: 5 });
  const [shown, setShown] = useState(1);
  const derivation = DERIVATIONS.find((d) => d.id === id) ?? DERIVATIONS[0];
  const audit = auditDerivation(derivation, params);
  const total = audit.lines.length;
  const visible = audit.lines.slice(0, shown);
  const done = shown >= total;
  const falseShown = audit.firstFalse >= 0 && audit.firstFalse < shown;
  const illegalShown = audit.firstIllegal >= 0 && audit.firstIllegal < shown;
  const p = audit.params;
  const valuesText = derivation.params.map((q) => `${q.key} = ${fmt(p[q.key])}`).join(', ') + (derivation.normalise ? ` (so b = ${fmt(p.b)})` : '');

  const choose = (next: string) => {
    setId(next);
    setShown(1);
  };
  const setParam = (key: keyof DerivationParams, value: number) => {
    setParams((old) => ({ ...old, [key]: value }));
  };

  const firstIllegal = audit.firstIllegal >= 0 ? audit.lines[audit.firstIllegal] : null;

  return (
    <DemoFrame>
      <div className="space-y-1 p-3 font-mono text-sm" style={{ background: INK.background, color: INK.text }}>
        {visible.map((l, i) => {
          const bad = !l.holds;
          return (
            <div key={i}>
              {i > 0 && (
                <div className="flex flex-wrap gap-x-2 pl-6 text-[11px]" style={{ color: l.illegal ? INK.fails : INK.step }}>
                  <span>↓ {l.reason}</span>
                  {l.illegal && <span>· illegal here: {l.illegal}</span>}
                </div>
              )}
              <div className="flex flex-wrap items-baseline gap-x-3 rounded px-1" style={{ outline: i === shown - 1 ? `1px solid ${INK.highlight}` : undefined }}>
                <span className="w-5 text-right" style={{ color: bad ? INK.fails : INK.holds }}>
                  {bad ? '✗' : '✓'}
                </span>
                <span className="break-words" style={{ color: INK.text }}>
                  {l.text}
                </span>
                <span className="text-xs" style={{ color: bad ? INK.fails : INK.dim }}>
                  {fmt(l.lhs)} {bad ? '≠' : '='} {fmt(l.rhs)}
                </span>
              </div>
            </div>
          );
        })}
        {!done && <div className="pl-6 text-xs" style={{ color: INK.muted }}>… {total - shown} more line{total - shown === 1 ? '' : 's'}</div>}
      </div>
      <DemoControls>
        <OptionGroup aria-label="False proof" options={OPTIONS} value={id} onValueChange={choose} />
        <div className="grid gap-3 sm:grid-cols-2">
          {derivation.params.map((q) => (
            <LabeledSlider key={q.key} label={q.label} aria-label={`Value of ${q.key}`} value={params[q.key]} min={q.min} max={q.max} onValueChange={(v) => setParam(q.key, v)} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setShown((s) => Math.min(total, s + 1))} disabled={done}>
            Next line
          </ActionButton>
          <ActionButton onClick={() => setShown(total)} disabled={done}>
            Show every line
          </ActionButton>
          <ActionButton onClick={() => setShown(1)}>Start again</ActionButton>
        </div>
        <DemoCallout tone={falseShown || illegalShown ? 'rose' : done ? 'emerald' : undefined}>
          {!falseShown && !illegalShown ? (
            done ? (
              <>Every line holds with {valuesText}, and no step was illegal. These numbers slip through; change them and step through again.</>
            ) : (
              <>
                With {valuesText}, every line so far is true: both sides evaluate to the same number. Press “Next line” and watch for the first line where they stop agreeing.
              </>
            )
          ) : illegalShown && falseShown && audit.firstIllegal === audit.firstFalse ? (
            <>
              Line {audit.firstFalse + 1} is the first false one ({fmt(audit.lines[audit.firstFalse].lhs)} ≠ {fmt(audit.lines[audit.firstFalse].rhs)}), and the step into it is where the
              proof breaks: {firstIllegal!.illegal}. Every line before it is true, so the error is in that one step, not in the algebra around it.
            </>
          ) : illegalShown && !falseShown ? (
            <>
              The step into line {audit.firstIllegal + 1} is illegal ({firstIllegal!.illegal}), yet the line it produced is still true with {valuesText}. A broken step does not always
              produce a false line at once; keep going.
            </>
          ) : illegalShown && audit.firstIllegal < audit.firstFalse ? (
            <>
              The step into line {audit.firstIllegal + 1} was already illegal ({firstIllegal!.illegal}), although that line happened to be true. The falsehood only surfaces at line{' '}
              {audit.firstFalse + 1}, where the step is {audit.lines[audit.firstFalse].illegal ? `illegal again: ${audit.lines[audit.firstFalse].illegal}` : 'innocent'}. A proof is
              broken at its first illegal step, wherever the first false line turns up.
            </>
          ) : (
            <>Line {audit.firstFalse + 1} is false with {valuesText}. Look at the step into it.</>
          )}
        </DemoCallout>
        <DemoNote>
          Each line is evaluated exactly on your numbers; ✓ means the two sides are equal, ✗ that they differ. A step is flagged when the rule it uses needs a condition that your numbers
          break.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
