'use client';

import React, { useId, useMemo, useState } from 'react';
import { DemoStat } from '@/components/shared/DemoControls';
import { useDemoField } from '@/components/shared/DemoShare';
import { withMath } from '@/components/shared/MathText';
import { numeric } from '@/lib/share/demo';
import { Plot as PlainPlot, whole } from '@/components/Goldbach/shared/Plot';
import { tickText } from '@/components/CollatzConjecture/shared/chart';
import { readNumber } from '@/lib/schanuel/evaluate';
import { NeedMoreDigits, Reals, TooLarge } from '@/lib/schanuel/ball';
import { normalise, type Num, value } from '@/lib/schanuel/tower';

const B0 = BigInt(0);

export { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
export { Board, Caption, Key, Panels, PixelSvg, type PlotScale, pathThrough, plural, useLoop, whole } from '@/components/Goldbach/shared/Plot';
export { Ink } from '@/components/Codes/shared/Kit';
export { withMath } from '@/components/shared/MathText';

/** A figure whose value may be long: it wraps. */
export function Stat({ className = '', ...rest }: React.ComponentProps<typeof DemoStat>) {
  return <DemoStat className={`min-w-0 [&>div:first-child]:whitespace-normal [&>div:first-child]:[overflow-wrap:anywhere] [&>div:first-child]:text-base ${className}`} {...rest} />;
}

const minus = (v: number) => tickText(v).replace('-', '−');
/** The shared chart, with proper minus signs on its axes. */
export function Plot(props: React.ComponentProps<typeof PlainPlot>) {
  return <PlainPlot formatX={minus} formatY={minus} {...props} />;
}

export type Reading = { num: Num; source: string; error: null } | { num: null; source: string; error: string };

/** What a reader typed, understood exactly or turned down with a reason. */
export function readExact(source: string): Reading {
  try {
    return { num: normalise(readNumber(source)), source, error: null };
  } catch (e) {
    return { num: null, source, error: e instanceof Error && e.message && !(e instanceof RangeError || e instanceof SyntaxError || e instanceof TypeError) ? e.message : 'This page cannot read that' };
  }
}

/** A text box for an exact number, with examples to press. */
export function NumberField({ label, value: text, onChange, error, examples = [], echo }: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  error?: string | null;
  examples?: readonly string[];
  /** Shown under the box when there is no error. */
  echo?: React.ReactNode;
}) {
  const id = useId();
  const chosen = examples.indexOf(text);
  useDemoField(numeric(`number:${label}`, chosen, -1, examples.length - 1, (k) => {
    if (Number.isInteger(k) && examples[k] !== undefined) onChange(examples[k]);
  }));
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-xs text-muted-foreground">{label}</label>
      <input
        id={id}
        type="text"
        value={text}
        maxLength={120}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        aria-invalid={error ? true : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-md border bg-background px-3 py-1.5 font-mono text-base outline-none focus-visible:ring-2 focus-visible:ring-primary/50 sm:text-sm ${error ? 'border-rose-500/70' : ''}`}
      />
      {error ? <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">{error.replace(/\.$/, '')}.</p> : echo ? <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">{echo}</p> : null}
      {examples.length > 0 && <Chips label={`Examples for ${label}`} options={examples.map((x) => ({ value: x, label: pretty(x) }))} value={text} onPick={onChange} />}
    </div>
  );
}

/** Small round buttons that set a value. */
export function Chips<T extends string | number>({ label, options, value: chosen, onPick }: { label: string; options: readonly { value: T; label: React.ReactNode; name?: string }[]; value?: T; onPick: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" aria-label={o.name} aria-pressed={o.value === chosen} onClick={() => onPick(o.value)} className={`min-h-8 rounded-full border px-3 py-1 text-xs transition-colors ${o.value === chosen ? 'border-primary bg-primary/15 text-foreground' : 'text-muted-foreground hover:bg-muted'}`}>
          {withMath(o.label)}
        </button>
      ))}
    </div>
  );
}

/** "e^(pi*sqrt(163))" as a person would write it. */
export const pretty = (source: string): string =>
  source.replace(/sqrt\(([a-z0-9]+)\)/g, '√$1').replace(/\^√(\w+)/g, '^(√$1)').replace(/sqrt/g, '√').replace(/\bpi\b/g, 'π').replace(/\*/g, '·').replace(/-/g, '−');

/** Digits of an exact number, or null when it is too large to write or its digits cannot be settled. */
export function digitsOf(num: Num, digits = 20): string | null {
  for (const extra of [20, 80, 240]) {
    const R = Reals.forDigits(digits + extra);
    try {
      const v = value(R, num);
      // A number too small for the digits shown is written with a power of ten, never as 0.
      const show = (b: typeof v.re) => {
        const s = tidy(R.text(b, digits));
        return /^−?0(\.0*)?$/.test(s) && (b.m !== B0 || b.r !== B0) ? small(R.toNumber(b)) : s;
      };
      if (v.im.m === B0 && v.im.r === B0) return show(v.re);
      const im = show(v.im);
      if (v.re.m === B0 && v.re.r === B0) return `${im} i`;
      return `${show(v.re)} ${im.startsWith('−') ? '−' : '+'} ${im.replace('−', '')} i`;
    } catch (e) {
      if (e instanceof TooLarge) return null;
      if (!(e instanceof NeedMoreDigits)) throw e;
    }
  }
  return null;
}
const tidy = (s: string) => (/^[-−]?\d+\.0*$/.test(s) ? s.replace(/\.0*$/, '') : s).replace('-', '−');

/** An exact number with its value beneath, memoised. */
export function useExact(source: string): Reading {
  return useMemo(() => readExact(source), [source]);
}

/** Several rows of typed numbers, kept as text. */
export function useList(start: readonly string[]): [string[], (i: number, v: string) => void, (all: readonly string[]) => void] {
  const [list, setList] = useState<string[]>([...start]);
  return [list, (i, v) => setList((l) => l.map((x, k) => (k === i ? v : x))), (all) => setList([...all])];
}

export const signed = (v: number, digits = 3): string => v.toFixed(digits).replace('-', '−').replace(/^−(0\.?0*)$/, '$1');

/** 1.23 × 10^−7, for text that MathText or withMath renders. */
export function small(v: number, digits = 2): string {
  if (v === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(v)));
  if (e >= -3 && e < 5) return signed(v, Math.max(0, digits + (e < 0 ? -e : 0)));
  return `${signed(v / 10 ** e, digits)} × 10^${e < 0 ? '−' : ''}${Math.abs(e)}`;
}
/** Many equal dots as one path, which stays quick with thousands of them. */
export function Dots({ at, r, color, opacity = 0.7 }: { at: readonly (readonly [number, number])[]; r: number; color: string; opacity?: number }) {
  return <path d={at.map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}h0`).join('')} fill="none" stroke={color} strokeWidth={2 * r} strokeLinecap="round" opacity={opacity} />;
}
/** Red for a warning, and so on, on the page rather than on a dark board. */
export function Verdict({ good, children }: { good: boolean | null; children: React.ReactNode }) {
  return <span className={`font-semibold ${good === null ? 'text-amber-700 dark:text-amber-400' : good ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>{children}</span>;
}

/** A whole number in full when it is short, else its first and last digits. */
export function bigText(n: bigint, keep = 6): string {
  const s = String(n < B0 ? -n : n);
  const body = s.length <= 2 * keep + 3 ? whole(n < B0 ? -n : n) : `${s.slice(0, keep)}…${s.slice(-keep)} (${s.length} digits)`;
  return `${n < B0 ? '−' : ''}${body}`;
}

/** Tick text for a chart of powers of ten; the plot raises the exponent. */
export const powerTick = (v: number): string => (Math.round(v) === 0 ? '1' : `10${v < 0 ? '⁻' : ''}${[...String(Math.abs(Math.round(v)))].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('')}`);
