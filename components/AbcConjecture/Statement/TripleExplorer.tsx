'use client';

import React, { useEffect, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { grouped, ln } from '@/lib/abc/bigint';
import { analyseWithBudget, parsePositive, type BudgetedTriple } from '@/lib/abc/statement';
import { FactorChips } from '../shared/FactorChips';
import { INK } from '../shared/canvas';

/**
 * Pick a and b, see c = a + b, all three factorised with every prime in its own colour, and
 * rad(abc) set against c on a logarithmic bar.
 */

const PRESETS = [
  { id: 'p1', label: '1 + 8', a: '1', b: '8' },
  { id: 'p2', label: '5 + 27', a: '5', b: '27' },
  { id: 'p3', label: '3 + 125', a: '3', b: '125' },
  { id: 'p4', label: '1 + 4374', a: '1', b: '2*3^7' },
  { id: 'p5', label: 'Reyssat', a: '2', b: '3^10*109' },
  { id: 'p6', label: 'de Weger', a: '11^2', b: '3^2*5^6*7^3' },
  { id: 'p7', label: '5 + 7', a: '5', b: '7' },
] as const;

const MAX_DIGITS = 30;
const SLIDER_MAX = 7; // 10^7

function analyse(aText: string, bText: string): BudgetedTriple | string {
  const a = parsePositive(aText, MAX_DIGITS);
  const b = parsePositive(bText, MAX_DIGITS);
  if (a === null || b === null) return `Type positive whole numbers of at most ${MAX_DIGITS} digits, such as 4374 or 2*3^7.`;
  return analyseWithBudget(a, b);
}

const toSlider = (text: string) => {
  const n = parsePositive(text, MAX_DIGITS);
  return n === null ? 0 : Math.min(SLIDER_MAX, ln(n) / Math.LN10);
};

export function TripleExplorer() {
  const [aText, setAText] = useState('2');
  const [bText, setBText] = useState('3^10*109');
  const [preset, setPreset] = useState<string>('p5');
  const [result, setResult] = useState<BudgetedTriple | string>(() => analyse('2', '3^10*109'));

  // Factor after the reader stops typing, so a long number never blocks a keystroke.
  useEffect(() => {
    const id = window.setTimeout(() => setResult(analyse(aText, bText)), 200);
    return () => window.clearTimeout(id);
  }, [aText, bText]);

  const choose = (id: string) => {
    const p = PRESETS.find((q) => q.id === id);
    if (!p) return;
    setPreset(id);
    setAText(p.a);
    setBText(p.b);
  };

  const setFromSlider = (which: 'a' | 'b', t: number) => {
    const n = Math.max(1, Math.round(10 ** t));
    setPreset('');
    if (which === 'a') setAText(String(n));
    else setBText(String(n));
  };

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="Preset" options={PRESETS.map((p) => ({ value: p.id, label: p.label }))} value={preset || 'none'} onValueChange={choose} />
        <div className="grid gap-3 sm:grid-cols-2">
          <NumberField label="a" colour={INK.a} value={aText} onChange={(v) => { setPreset(''); setAText(v); }} />
          <NumberField label="b" colour={INK.b} value={bText} onChange={(v) => { setPreset(''); setBText(v); }} />
          <LabeledSlider label="a (log scale)" min={0} max={SLIDER_MAX} step={0.01} value={toSlider(aText)} displayValue={shortText(aText)} onValueChange={(t) => setFromSlider('a', t)} />
          <LabeledSlider label="b (log scale)" min={0} max={SLIDER_MAX} step={0.01} value={toSlider(bText)} displayValue={shortText(bText)} onValueChange={(t) => setFromSlider('b', t)} />
        </div>
      </DemoControls>
      {typeof result === 'string' ? (
        <div className="p-4 text-sm text-muted-foreground">{result}</div>
      ) : (
        <TripleView t={result} />
      )}
    </DemoFrame>
  );
}

function shortText(text: string) {
  const n = parsePositive(text, MAX_DIGITS);
  if (n === null) return '—';
  const s = n.toString();
  return s.length > 9 ? `${s.length} digits` : grouped(n);
}

function NumberField({ label, colour, value, onChange }: { label: string; colour: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="w-4 font-mono font-bold" style={{ color: colour }}>
        {label}
      </span>
      <input
        className="min-w-0 flex-1 rounded border border-border bg-background px-2 py-1 font-mono text-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        inputMode="text"
        aria-label={`${label}, a whole number or a product like 3^10*109`}
      />
    </label>
  );
}

function TripleView({ t }: { t: BudgetedTriple }) {
  const rows: { name: string; colour: string; value: bigint; factors: BudgetedTriple['fa']; unknown: bigint }[] = [
    { name: 'a', colour: INK.a, value: t.a, factors: t.fa, unknown: t.unknown[0] },
    { name: 'b', colour: INK.b, value: t.b, factors: t.fb, unknown: t.unknown[1] },
    { name: 'c', colour: INK.c, value: t.c, factors: t.fc, unknown: t.unknown[2] },
  ];
  const logC = ln(t.c) / Math.LN10;
  const logRad = t.rad === null ? null : ln(t.rad) / Math.LN10;
  const scale = Math.max(logC, logRad ?? 0, 1);
  return (
    <>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,280px)]">
        <div className="space-y-3">
          {rows.map((r) => (
            <div key={r.name} className="space-y-1">
              <div className="flex flex-wrap items-baseline gap-2 font-mono text-sm">
                <span className="font-bold" style={{ color: r.colour }}>
                  {r.name} =
                </span>
                <span className="break-all">{grouped(r.value)}</span>
              </div>
              <FactorChips factors={r.factors} unknown={r.unknown} />
            </div>
          ))}
          <div className="space-y-2 pt-2">
            <Bar label="c" colour={INK.c} fraction={logC / scale} text={<>10<sup>{logC.toFixed(2)}</sup></>} />
            <Bar label="rad(abc)" colour={INK.rad} fraction={logRad === null ? 0 : logRad / scale} text={logRad === null ? 'not fully factored' : <>10<sup>{logRad.toFixed(2)}</sup></>} />
            <p className="text-[11px] text-muted-foreground">Bars on a logarithmic scale: their lengths are the numbers of digits.</p>
          </div>
        </div>
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={t.rad === null ? '—' : grouped(t.rad)} label="rad(abc), the product of the distinct primes" tone="rose" />
          <DemoStat value={t.quality === null ? '—' : t.quality.toFixed(4)} label="quality q = log c / log rad(abc)" />
          <DemoStat value={t.coprime ? 'yes' : 'no'} label="a and b coprime" />
          <DemoStat value={t.hit ? 'hit' : 'no'} label="rad(abc) < c?" tone={t.hit ? 'emerald' : undefined} />
        </div>
      </div>
      <DemoControls>
        <TripleCallout t={t} />
        <DemoNote>
          Type a number or a product of powers (<code>3^10*109</code>). Factoring is exact, with BigInt arithmetic: trial division, the Miller–Rabin test and
          Pollard’s rho method. Primes up to 29 have their own colours in every demo of this module; larger primes are grey.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function Bar({ label, colour, fraction, text }: { label: string; colour: string; fraction: number; text: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-16 shrink-0 text-muted-foreground">{label}</span>
      <div className="h-3 flex-1 rounded bg-muted">
        <div className="h-3 rounded" style={{ width: `${Math.max(0, Math.min(1, fraction)) * 100}%`, backgroundColor: colour }} />
      </div>
      <span className="w-28 shrink-0 text-right font-mono">{text}</span>
    </div>
  );
}

function TripleCallout({ t }: { t: BudgetedTriple }) {
  if (!t.coprime) {
    return (
      <DemoCallout tone="amber">
        a and b share a prime factor, so every prime of the common factor appears in all three numbers and the triple says nothing about adding.
        The conjecture only counts coprime triples: divide out the common factor and look again.
      </DemoCallout>
    );
  }
  if (!t.complete) {
    return (
      <DemoCallout>
        One of the numbers has a composite part that did not split within the time this demo allows (dashed chip), so rad(abc) is not known exactly
        here. Its radical is at most that part itself, so this is almost certainly not a hit.
      </DemoCallout>
    );
  }
  const q = t.quality ?? 0;
  if (t.a === BigInt(2) && t.b === BigInt(6436341)) {
    return (
      <DemoCallout tone="emerald">
        Eric Reyssat’s triple: 2 + 3¹⁰·109 = 23⁵. All three numbers together use only the primes 2, 3, 23 and 109, so rad(abc) = 15,042 while c is
        over six million. Its quality, {q.toFixed(4)}, is the highest known for any abc triple.
      </DemoCallout>
    );
  }
  if (t.hit) {
    return (
      <DemoCallout tone="emerald">
        A hit: the distinct primes of a, b and c multiply to {grouped(t.rad!)}, less than c = {grouped(t.c)}. Quality {q.toFixed(4)}
        {q > 1.4 ? ', above 1.4: one of the rare “good” triples.' : '.'} Hits happen when a, b and c are made of repeated small primes.
      </DemoCallout>
    );
  }
  return (
    <DemoCallout>
      Not a hit: rad(abc) = {grouped(t.rad!)} is {t.rad! > t.c * BigInt(1000) ? 'far ' : ''}larger than c. This is the usual case. Choosing a and b
      from small primes does not help unless c, which you do not control, also turns out to be built from repeated small primes.
    </DemoCallout>
  );
}
