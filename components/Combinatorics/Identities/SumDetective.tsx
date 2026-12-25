'use client';

import React, { useMemo, useState } from 'react';
import { DemoControls, DemoFrame, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { fadd, frac, full, ratio, show, type Frac } from '@/lib/combinatorics/exact';
import type { Poly } from '@/lib/combinatorics/poly';
import { detect, readSummand, sums, valueAt } from '@/lib/combinatorics/summand';
import { MathText } from '@/components/shared/MathText';
import { DemoCallout, INK, Stage, TextField, Words } from '../shared/kit';

const TERMS = 36;
const EXAMPLES = ['C(n,k)', 'C(n,k)^2', 'k C(n,k)', '(-1)^k C(n,k)', '(-1)^k C(n,k)/(k+1)', 'C(n,k)^3', 'k^3', 'k!'];
const text = (f: Frac, longest = 12) => (f.d === BigInt(1) ? show(f.n, longest) : `${show(f.n, longest)}/${show(f.d, longest)}`);

/** "(n + 1) a(n + 1) = (4n + 2) a(n)", with the latest total alone on its side. */
function ruleText(q: readonly Poly[]): string {
  const falling = (p: Poly): [boolean, string] => {
    const terms = p.map((c, i) => [c, i] as const).filter(([c]) => c !== BigInt(0)).reverse();
    const minus = terms[0][0] < BigInt(0);
    const body = terms.map(([c, i], j) => {
      const v = minus ? -c : c;
      const size = v < BigInt(0) ? -v : v;
      return `${j ? (v < BigInt(0) ? ' − ' : ' + ') : ''}${size === BigInt(1) && i ? '' : size}${i ? 'n' : ''}${i > 1 ? `^{${i}}` : ''}`;
    }).join('');
    return [minus, body === '1' ? '' : terms.length > 1 ? `(${body}) ` : `${body} `];
  };
  const last = q.length - 1;
  const right = q.slice(0, last).map((p, i) => [p, i] as const).filter(([p]) => p.length).reverse().map(([p, i], j) => {
    const [minus, body] = falling(p);
    // Moving a term to the other side turns its sign round.
    return `${minus ? (j ? ' + ' : '') : j ? ' − ' : '−'}${body}a(n${i ? ` + ${i}` : ''})`;
  });
  return `${falling(q[last])[1]}a(n + ${last}) = ${right.join('') || '0'}`;
}

/** Type a summand; the machine adds it up exactly and looks for the rule behind the totals. */
export function SumDetective() {
  const [input, setInput] = useState('C(n,k)^2');
  const [used, setUsed] = useState('C(n,k)^2');
  const [error, setError] = useState<string | null>(null);
  const [n, setN] = useState(6);

  const type = (t: string) => {
    setInput(t);
    const e = readSummand(t);
    if (!e.ok) return setError(e.error);
    const a = sums(e.value, TERMS);
    if (!a.ok) return setError(a.error);
    setError(null);
    setUsed(t);
  };
  const { formula, totals, verdict } = useMemo(() => {
    const e = readSummand(used);
    const a = e.ok ? sums(e.value, TERMS) : null;
    const totals = a?.ok ? a.value : [frac(0)];
    return { formula: e.ok ? e.value : null, totals, verdict: detect(totals) };
  }, [used]);
  const terms = useMemo(() => (formula ? Array.from({ length: n + 1 }, (_, k) => valueAt(formula, n, k)) : []), [formula, n]);
  const running = terms.reduce<Frac[]>((s, t) => [...s, fadd(s[s.length - 1] ?? frac(0), t)], []);
  const values = terms.map((t) => ratio(t.n, t.d));
  const tops = running.map((t) => ratio(t.n, t.d));
  const rule = verdict.recurrence && ruleText(verdict.recurrence);
  return (
    <DemoFrame>
      <Stage height={330} label={`The ${n + 1} terms of the sum for n = ${n}, stacked one after another. Total ${text(totals[n] ?? frac(0))}.`}>
        {(w, h) => {
          const lo = Math.min(0, ...tops);
          const hi = Math.max(0, ...tops);
          const span = hi - lo || 1;
          const [top, base] = [48, h - 40];
          const y = (v: number) => base - ((v - lo) / span) * (base - top);
          const step = (w - 24) / (n + 2);
          return (
            <>
              <Words x={12} y={16} size={12} anchor="start">{`terms for k = 0 to ${n}, stacked in steps`}</Words>
              <line x1={8} x2={w - 8} y1={y(0)} y2={y(0)} stroke={INK.axis} />
              {values.map((v, k) => {
                const from = k ? tops[k - 1] : 0;
                const [a, b] = [y(Math.max(from, tops[k])), y(Math.min(from, tops[k]))];
                const x = 12 + k * step;
                const label = text(terms[k], 6);
                return (
                  <g key={k}>
                    <rect x={x + step * 0.1} y={a} width={step * 0.8} height={Math.max(1.5, b - a)} fill={v < 0 ? INK.other : INK.main} rx={2} />
                    {k < n && <line x1={x + step * 0.1} x2={x + step * 1.9} y1={y(tops[k])} y2={y(tops[k])} stroke={INK.muted} strokeDasharray="2 3" />}
                    {step > 30 && label.length * 6.6 < step && <Words x={x + step / 2} y={v < 0 ? b + 11 : a - 10} size={11}>{label}</Words>}
                    {(step > 16 || k % 5 === 0) && <Words x={x + step / 2} y={h - 24} size={11} colour={INK.dim}>{String(k)}</Words>}
                  </g>
                );
              })}
              {tops.length > 0 && (
                <>
                  <rect x={12 + (n + 1) * step + step * 0.1} y={y(Math.max(0, tops[n]))} width={step * 0.8} height={Math.max(2, Math.abs(y(0) - y(tops[n])))} fill={INK.good} rx={2} />
                  <Words x={Math.min(w - 8, 12 + (n + 1.9) * step)} y={Math.max(34, y(Math.max(0, tops[n])) - 12)} size={12} bold colour={INK.good} anchor="end">{text(totals[n])}</Words>
                  <Words x={12 + (n + 1.5) * step} y={h - 24} size={11} colour={INK.good}>sum</Words>
                </>
              )}
              <Words x={w / 2} y={h - 8} size={11} colour={INK.dim}>k</Words>
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <TextField label="Term to add for k = 0, 1, …, n" value={input} onChange={type} error={error} maxLength={80} />
        <OptionGroup aria-label="Examples" value={EXAMPLES.indexOf(used)} onValueChange={(i) => i >= 0 && type(EXAMPLES[i])} options={EXAMPLES.map((e, i) => ({ value: i, label: e.replace(/-/g, '−') }))} />
        <LabeledSlider label="n in the picture" value={n} min={0} max={20} onValueChange={setN} />
        <p className="overflow-x-auto whitespace-nowrap rounded-lg p-3 font-mono text-sm" style={{ background: INK.background, color: INK.text }}>
          <MathText>{`n = 0, 1, 2, …:  ${totals.slice(0, 10).map((t) => text(t)).join(',  ')}, …`}</MathText>
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <DemoStat value={verdict.closed ?? 'none found'} label="closed form for the sum" className="[&>div:first-child]:whitespace-normal" />
          <DemoStat
            value={rule ?? 'none found'}
            label="rule that links neighbouring totals"
            tone="cyan"
            className="[&>div:first-child]:whitespace-normal [&>div:first-child]:text-base"
          />
        </div>
        <DemoCallout>
          {`${verdict.closed
            ? `All ${full(TERMS)} totals that were worked out agree with this closed form.`
            : rule
              ? `Every total up to n = ${TERMS - 1} obeys the rule, but no simple product fits. Some sums, like the cubes of binomials, have a rule and provably no such closed form.`
              : 'No short rule fits the first totals. There may be a longer one, or none.'} That is evidence, not proof. Doron Zeilberger’s algorithm would supply the proof for sums of this kind when they are built from binomials, factorials and powers.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
