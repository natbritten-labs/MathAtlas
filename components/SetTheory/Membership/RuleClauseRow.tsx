'use client';

import React, { useEffect, useState } from 'react';
import { ActionButton, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { normaliseClause, PREDICATE_ORDER, PREDICATES, type Clause, type Join, type PredicateKind } from '@/lib/set-theory/membership';

const FIELD = 'rounded-md border bg-background px-2 py-1 text-sm text-foreground focus:border-primary focus:outline-none';

/** A whole-number box that lets the reader type freely and only passes on values it can read. */
function NumberField({ value, min, max, label, onCommit }: { value: number; min: number; max: number; label: string; onCommit: (v: number) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  return (
    <label className="inline-flex items-center gap-1 text-xs text-muted-foreground">
      <span className="font-mono italic">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={text}
        aria-label={`Parameter ${label}, from ${min} to ${max}`}
        onChange={(e) => {
          setText(e.target.value);
          const v = Number(e.target.value.replace('−', '-'));
          if (e.target.value.trim() !== '' && Number.isFinite(v)) onCommit(v);
        }}
        onBlur={() => setText(String(value))}
        className={`${FIELD} w-[4.5rem] tabular-nums`}
      />
    </label>
  );
}

/** One clause of a set-builder rule: [and/or] [not] predicate [parameters] [remove]. */
export function RuleClauseRow({
  index,
  clause,
  join,
  verdict,
  onChange,
  onJoin,
  onRemove,
}: {
  index: number;
  clause: Clause;
  /** The word joining this clause to the one before (absent for the first clause). */
  join?: Join;
  /** Whether the inspected number satisfies this clause, if a number is being inspected. */
  verdict?: boolean;
  onChange: (c: Clause) => void;
  onJoin?: (j: Join) => void;
  onRemove?: () => void;
}) {
  const spec = PREDICATES[clause.kind];
  const set = (patch: Partial<Clause>) => onChange(normaliseClause({ ...clause, ...patch }));
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 p-2">
      {join && onJoin ? (
        <OptionGroup
          aria-label={`Join clause ${index + 1} to the one before`}
          options={[
            { value: 'and', label: 'and' },
            { value: 'or', label: 'or' },
          ]}
          value={join}
          onValueChange={onJoin}
        />
      ) : (
        <span className="px-1 text-sm text-muted-foreground">where</span>
      )}
      <ToggleButton pressed={clause.not} onPressedChange={(not) => set({ not })} aria-label={`Negate clause ${index + 1}`} tone="rose">
        not
      </ToggleButton>
      <select
        value={clause.kind}
        aria-label={`Condition for clause ${index + 1}`}
        onChange={(e) => {
          const kind = e.target.value as PredicateKind;
          const next = PREDICATES[kind];
          onChange(normaliseClause({ kind, not: clause.not, p: next.p?.initial ?? 0, q: next.q?.initial ?? 0 }));
        }}
        className={`${FIELD} max-w-full`}
      >
        {PREDICATE_ORDER.map((k) => (
          <option key={k} value={k}>
            {PREDICATES[k].menu}
          </option>
        ))}
      </select>
      {spec.p && <NumberField label={spec.p.label} value={clause.p} min={spec.p.min} max={spec.p.max} onCommit={(p) => set({ p })} />}
      {spec.q && (
        <NumberField
          label={spec.q.label}
          value={clause.q}
          min={spec.q.min}
          max={clause.kind === 'remainder' ? clause.p - 1 : spec.q.max}
          onCommit={(q) => set({ q })}
        />
      )}
      {verdict !== undefined && (
        <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${verdict ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'}`}>
          {verdict ? 'true' : 'false'}
        </span>
      )}
      {onRemove && (
        <ActionButton onClick={onRemove} aria-label={`Remove clause ${index + 1}`} className="ml-auto">
          Remove
        </ActionButton>
      )}
    </div>
  );
}
