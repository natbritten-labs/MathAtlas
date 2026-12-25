'use client';

import React, { useId } from 'react';
import { Caption } from '@/components/Codes/shared/Kit';
import type { FileReport, Line } from '@/lib/proof-assistants/session';
import type { OpenGoal } from '@/lib/proof-assistants/game';
import { INK } from './palette';

export { niceTicks, pathThrough } from '@/components/CollatzConjecture/shared/chart';
export { Axes, Board, Caption, Ink, Key, Panels, PixelSvg, TextField, linear, percent, plural, useLoop, useWidth } from '@/components/Codes/shared/Kit';

const TOKENS = /(--.*$)|\b(theorem|def|inductive|axiom|match|with|fun|by|intro|exact|apply|cases|induction|rw|rfl|constructor|exists|assumption|have|compute)\b|\b(sorry)\b|\b(Prop|Type|Nat)\b|(⬚\d*)/gm;
/** Coloured text of a proof. Colouring is a help to the eye and is not used by any checker. */
function paint(text: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const m of text.matchAll(TOKENS)) {
    out.push(text.slice(at, m.index));
    const colour = m[1] ? INK.slate : m[2] ? '#f0abfc' : m[3] ? INK.axiom : m[4] ? INK.type : INK.goal;
    out.push(<span key={m.index} style={{ color: colour }}>{m[0]}</span>);
    at = m.index + m[0].length;
  }
  out.push(text.slice(at));
  return out;
}
export function Code({ text, colour, small = false, plain = false, className = '' }: { text: string; colour?: string; small?: boolean; plain?: boolean; className?: string }) {
  return (
    <code className={`block whitespace-pre-wrap break-words font-mono ${small ? 'text-xs' : 'text-[13px]'} leading-relaxed ${className}`} style={{ color: colour ?? INK.text, overflowWrap: 'anywhere' }}>
      {plain ? text : paint(text)}
    </code>
  );
}
/** A framed area inside a board, with a heading. */
export function Box({ title, tone, children, className = '' }: { title?: React.ReactNode; tone?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 rounded-md p-3 ${className}`} style={{ background: INK.panel, borderLeft: `3px solid ${tone ?? INK.faint}` }}>
      {title && <p className="mb-1 text-xs font-semibold" style={{ color: tone ?? INK.dim }}>{title}</p>}
      {children}
    </div>
  );
}
export function Editor({ label, value, onChange, rows = 6, error = false }: { label: string; value: string; onChange: (s: string) => void; rows?: number; error?: boolean }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs text-muted-foreground">{label}</label>
      <textarea
        id={id}
        data-keyboard-scope
        className="w-full rounded-md border bg-background px-2 py-1.5 font-mono text-base leading-relaxed text-foreground sm:text-sm"
        rows={rows}
        value={value}
        maxLength={6000}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        aria-invalid={error || undefined}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
const PROSE = /^(the|an?|this|that|there|nothing|no|only|every|each|it|in|was|could|to|two|both|expected|something|not|one|none|a number|replayed|these|here|type)\b(?! (has|is) )|^(this|that|there|nothing|it|the)\b/;
/** A message as a sentence. A message that starts with a name out of a proof keeps it as it is, because h and H differ. */
export const sentence = (s: string): string => {
  const t = s.trim();
  return `${PROSE.test(t) ? t[0].toUpperCase() : t[0] ?? ''}${t.slice(1)}${/[.?!”]$/.test(t) ? '' : '.'}`;
};
const STAGES = { parser: 'could not be read', elaborator: 'was not understood', kernel: 'was refused by the kernel', limit: 'was stopped at the step limit' } as const;
export const refusal = (l: Line): string => `“${l.name}” ${STAGES[l.stage ?? 'kernel']}: ${l.message}`;
/** One row for each declaration of a checked file. */
export function Verdicts({ report }: { report: FileReport }) {
  if (report.syntax) return <Box tone={INK.bad} title="✕ The text cannot be read"><p className="text-xs">{sentence(report.syntax.message)}</p></Box>;
  if (!report.lines.length) return <Caption>Nothing to check yet.</Caption>;
  return (
    <ul className="space-y-1.5">
      {report.lines.map((l, i) => {
        const tone = !l.ok ? INK.bad : l.assumes.length ? INK.axiom : INK.good;
        return (
          <li key={i} className="min-w-0 rounded-md px-3 py-1.5" style={{ background: INK.panel, borderLeft: `3px solid ${tone}` }}>
            <span className="break-words font-mono text-[13px] font-semibold" style={{ color: tone }}>{l.ok ? (l.assumes.length ? '!' : '✓') : '✕'} {l.name}</span>
            <span className="ml-2 break-words text-xs" style={{ color: INK.dim }}>
              {l.ok ? (l.command.k === 'axiom' ? 'assumed, not proved' : l.assumes.length ? `accepted, but it rests on ${l.assumes.join(', ')}` : 'accepted') : sentence(refusal(l).replace(/^“[^”]*” /, ''))}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
/** What is known, and what has to be proved. */
export function GoalView({ goal, title }: { goal: OpenGoal; title?: React.ReactNode }) {
  return (
    <Box tone={INK.goal} title={title}>
      <ul>
        {goal.known.map((k, i) => (
          <li key={i} className="font-mono text-[13px]" style={{ overflowWrap: 'anywhere' }}>
            <span style={{ color: k.data ? INK.type : INK.known }}>{k.name}</span> : {k.text}
          </li>
        ))}
      </ul>
      <p className="mt-1 border-t pt-1 font-mono text-sm font-semibold" style={{ borderColor: INK.faint, color: INK.goal, overflowWrap: 'anywhere' }}>⊢ {goal.text}</p>
    </Box>
  );
}
export function Stat({ value, label, tone }: { value: React.ReactNode; label: React.ReactNode; tone?: string }) {
  return (
    <div className="min-w-0">
      <div className="break-words font-mono text-lg font-bold tabular-nums" style={{ color: tone ?? INK.text }}>{value}</div>
      <div className="text-[11px] leading-tight" style={{ color: INK.dim }}>{label}</div>
    </div>
  );
}
export function Stats({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{children}</div>;
}
/** A block that can be pressed, for boards where the pieces themselves are the controls. */
export function Tile({ onClick, pressed, label, tone, children, disabled }: { onClick: () => void; pressed?: boolean; label: string; tone?: string; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className="min-h-9 min-w-9 rounded-md px-2.5 py-1.5 text-left font-mono text-[13px] focus-visible:outline-2 focus-visible:outline-yellow-300 disabled:opacity-40"
      style={{ background: pressed ? tone ?? INK.picked : INK.panel, color: pressed ? INK.background : INK.text, border: `1px solid ${tone ?? INK.faint}`, overflowWrap: 'anywhere' }}
    >
      {children}
    </button>
  );
}
