'use client';

import React, { useState } from 'react';
import { TextField } from '@/components/Goldbach/shared/Plot';
import { splitFacts } from '@/lib/logic/assistant';
import { parse, signature, type Formula, type Language } from '@/lib/logic/formula';

export interface Argument {
  premises: Formula[];
  conclusion: Formula;
}
interface Reading {
  argument?: Argument;
  error: [premises: string | null, conclusion: string | null];
}
/** Premises separated by commas, and a conclusion, both typed by the reader. Keeps the last argument that could be read. */
export function useArgument(first: readonly [string, string], language: Language, refuse?: (a: Argument) => string | null) {
  const judge = (facts: string, goal: string): Reading => {
    const fs = splitFacts(facts).map((s) => parse(s, language));
    const g = parse(goal, language);
    const bad = fs.find((f) => !f.ok);
    const e: Reading['error'] = [fs.length > 6 ? 'at most six premises fit here' : bad && !bad.ok ? bad.error : null, g.ok ? null : g.error];
    if (e[0] || !g.ok) return { error: e };
    const argument = { premises: fs.flatMap((f) => (f.ok ? [f.formula] : [])), conclusion: g.formula };
    const sig = signature([...argument.premises, argument.conclusion]);
    const no = 'error' in sig ? sig.error : (refuse?.(argument) ?? null);
    return no ? { error: [null, no] } : { argument, error: [null, null] };
  };
  const [state, setState] = useState(() => ({ facts: first[0], goal: first[1], ...judge(...first), argument: judge(...first).argument! }));
  const set = (facts: string, goal: string): Argument | null => {
    const r = judge(facts, goal);
    setState((s) => ({ facts, goal, error: r.error, argument: r.argument ?? s.argument }));
    return r.argument ?? null;
  };
  return { ...state, set };
}

export function ArgumentFields({ input, onChange, labels = ['Premises, separated by commas', 'Conclusion'] }: { input: ReturnType<typeof useArgument>; onChange: (facts: string, goal: string) => void; labels?: readonly [string, string] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField label={labels[0]} value={input.facts} onChange={(x) => onChange(x, input.goal)} maxLength={260} error={input.error[0]} />
      <TextField label={labels[1]} value={input.goal} onChange={(x) => onChange(input.facts, x)} maxLength={160} error={input.error[1]} />
      {(input.error[0] || input.error[1]) && <p className="text-xs text-muted-foreground sm:col-span-2">The demo still shows the last argument it could read.</p>}
    </div>
  );
}
