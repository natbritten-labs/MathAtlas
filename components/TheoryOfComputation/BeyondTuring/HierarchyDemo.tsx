'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { FONT, PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { QUESTIONS, levelName, levelOf, negatePrefix, oracleFor, type CheckResult, type Level } from '@/lib/computation/hierarchy';
import { INK } from '../shared/palette';

/**
 * The arithmetical hierarchy as a classifier. Pick a question, see it written with its quantifier
 * prefix, the blocks that count and its level; negate it to swap Σ and Π; and, where the inside can
 * be checked, run the check for small numbers.
 */

const EXISTS = INK.symbol;
const FORALL = INK.stack;

function levelKey(l: Level): string {
  return l.kind === 'Δ0' ? 'Δ0' : `${l.kind}${l.n}`;
}

export function HierarchyDemo() {
  const [id, setId] = useState('goldbach');
  const [negated, setNegated] = useState(false);
  const q = QUESTIONS.find((x) => x.id === id) ?? QUESTIONS[0];
  const [limit, setLimit] = useState(Math.min(100_000, q.maxLimit ?? 100_000));
  const [check, setCheck] = useState<{ id: string; limit: number; result: CheckResult } | null>(null);
  const [busy, setBusy] = useState(false);
  const prefix = negated ? negatePrefix(q.prefix) : q.prefix;
  const level = levelOf(prefix);

  const pick = (next: string) => {
    setId(next);
    setNegated(false);
    const nq = QUESTIONS.find((x) => x.id === next)!;
    setLimit(Math.min(100_000, nq.maxLimit ?? 100_000));
  };

  const runCheck = () => {
    if (!q.check) return;
    setBusy(true);
    // Let the button repaint before the (bounded) computation.
    setTimeout(() => {
      setCheck({ id: q.id, limit, result: q.check!(limit) });
      setBusy(false);
    }, 20);
  };

  // Place every question on the ladder.
  const placed = QUESTIONS.map((x) => {
    const l = levelOf(x.id === id && negated ? negatePrefix(x.prefix) : x.prefix);
    return { id: x.id, label: x.label, l };
  });

  const blocks: { q: '∀' | '∃'; vars: string[] }[] = [];
  for (const p of prefix) {
    if (p.bounded) continue;
    const last = blocks[blocks.length - 1];
    if (last && last.q === p.q) last.vars.push(p.v);
    else blocks.push({ q: p.q, vars: [p.v] });
  }

  const shownCheck = check && check.id === q.id ? check : null;
  const callout = `${negated ? `The negation of “${q.label}”` : q.label}: ${blocks.length} alternating block${blocks.length === 1 ? '' : 's'} of unbounded quantifiers, starting with ${blocks[0]?.q ?? 'none'}, so ${levelName(level)}. ${
    level.kind === 'Σ' && level.n === 1
      ? 'A search can confirm it when it is true, by finding the witness, but cannot refute it.'
      : level.kind === 'Π' && level.n === 1
        ? 'A search can refute it by finding a counterexample, and if it is false one will turn up; if it is true, no search ever finishes.'
        : 'No single search settles it in either direction: even a halting oracle answers only the inner question.'
  } Settled by an oracle for ${oracleFor(level)}.`;

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <p className="text-sm">{negated ? <>It is not the case that: {q.words}</> : q.words}</p>
        <p className="font-mono text-base leading-relaxed">
          {prefix.map((p, i) => (
            <span key={i} className="mr-1" style={{ color: p.bounded ? INK.dim : p.q === '∃' ? EXISTS : FORALL, textDecoration: p.bounded ? 'none' : undefined }}>
              {p.q}
              {p.v}
              {p.bounded ? <sub className="text-[11px]"> bounded</sub> : null}
            </span>
          ))}
          <span style={{ color: INK.machine }}>{negated ? `not ( ${q.matrix} )` : q.matrix}</span>
        </p>
        <PixelSvg height={180} label={`The arithmetical hierarchy with the questions placed on it; ${q.label} is at ${levelName(level)}.`}>
          {(w, h) => {
            const cols = ['Δ0', 'Σ1', 'Π1', 'Σ2', 'Π2', 'Σ3', 'Π3'];
            const xOf = (k: string) => {
              if (k === 'Δ0') return 30;
              const n = Number(k[1]);
              return 30 + n * ((w - 60) / 3);
            };
            const yOf = (k: string) => (k === 'Δ0' ? h / 2 : k[0] === 'Σ' ? h * 0.27 : h * 0.73);
            const groups = new Map<string, typeof placed>();
            for (const p of placed) {
              const k = levelKey(p.l);
              groups.set(k, [...(groups.get(k) ?? []), p]);
            }
            return (
              <>
                {cols.map((k) => (
                  <g key={k}>
                    {/* A real subscript: the Unicode subscript digits render at about half size. */}
                    <text x={xOf(k)} y={yOf(k) - 14} textAnchor="middle" fontSize={FONT.title + 2} fill={k[0] === 'Σ' ? EXISTS : k[0] === 'Π' ? FORALL : INK.text}>
                      {k[0]}
                      <tspan fontSize={FONT.label} dy={4}>
                        {k[1]}
                      </tspan>
                    </text>
                    {(groups.get(k) ?? []).map((p, j, arr) => (
                      <circle
                        key={p.id}
                        cx={xOf(k) + (j - (arr.length - 1) / 2) * 13}
                        cy={yOf(k) + 4}
                        r={p.id === id ? 6.5 : 4.5}
                        fill={p.id === id ? INK.current : INK.machineDim}
                        stroke={p.id === id ? INK.background : 'none'}
                      />
                    ))}
                  </g>
                ))}
                {[1, 2].map((n) => (
                  <g key={n} stroke={INK.grid}>
                    <line x1={xOf(`Σ${n}`) + 30} y1={yOf('Σ1')} x2={xOf(`Σ${n + 1}`) - 30} y2={yOf('Σ1')} />
                    <line x1={xOf(`Π${n}`) + 30} y1={yOf('Π1')} x2={xOf(`Π${n + 1}`) - 30} y2={yOf('Π1')} />
                    <line x1={xOf(`Σ${n}`) + 30} y1={yOf('Σ1')} x2={xOf(`Π${n + 1}`) - 30} y2={yOf('Π1')} />
                    <line x1={xOf(`Π${n}`) + 30} y1={yOf('Π1')} x2={xOf(`Σ${n + 1}`) - 30} y2={yOf('Σ1')} />
                  </g>
                ))}
                <text x={w - 6} y={h - 6} textAnchor="end" fontSize={FONT.tick} fill={INK.dim}>
                  harder →
                </text>
              </>
            );
          }}
        </PixelSvg>
        <p className="text-xs" style={{ color: INK.dim }}>
          {q.status}
        </p>
      </div>
      <DemoControls>
        <label className="block text-xs text-muted-foreground">
          Question
          <select className="mt-1 w-full rounded-md border bg-background px-2 py-1.5 text-sm text-foreground" value={id} onChange={(e) => pick(e.target.value)} aria-label="Question">
            {QUESTIONS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={negated} onPressedChange={setNegated}>
            Negate it
          </ToggleButton>
        </div>
        {q.check && q.maxLimit && (
          <div className="space-y-2">
            <LabeledSlider label="Check every n up to" value={limit} min={1000} max={q.maxLimit} step={1000} onValueChange={(v) => setLimit(Math.round(v))} displayValue={limit.toLocaleString('en-US')} />
            <ActionButton primary onClick={runCheck} disabled={busy}>
              {busy ? 'Checking…' : 'Run the bounded check'}
            </ActionButton>
            {shownCheck && (
              <p className="text-sm" style={{ color: shownCheck.result.holds ? INK.accept : INK.reject }}>
                {shownCheck.result.summary}
              </p>
            )}
          </div>
        )}
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          ∃ in sky blue, ∀ in violet; bounded quantifiers (grey) are loops a program can finish and do not count. Neighbouring quantifiers of the same kind merge, because a pair of
          numbers can be coded as one.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
