'use client';

import React, { useEffect, useState } from 'react';
import { LabeledSlider } from '@/components/shared/DemoControls';
import { pct } from './format';

/**
 * A typed number with a label and a unit. Anything outside the limits is refused with a message,
 * and the demo keeps the last good value.
 */
export function NumberField({
  label, value, onValue, min, max, unit, digits = 2,
}: {
  label: string;
  value: number;
  onValue: (v: number) => void;
  min: number;
  max: number;
  /** Shown before the box, such as "$". */
  unit?: string;
  digits?: number;
}) {
  const show = (v: number) => String(+v.toFixed(digits));
  const [draft, setDraft] = useState(show(value));
  const [bad, setBad] = useState(false);
  useEffect(() => {
    // Follow outside changes (presets, sliders) without disturbing what is being typed.
    setDraft((d) => (d.trim() !== '' && Number(d.replace(/,/g, '')) === value ? d : String(+value.toFixed(digits))));
    setBad(false);
  }, [value, digits]);
  const change = (text: string) => {
    setDraft(text);
    const clean = text.replace(/[,$\s]/g, '').replace('−', '-');
    const v = clean === '' ? NaN : Number(clean);
    const ok = Number.isFinite(v) && v >= min && v <= max;
    setBad(!ok);
    if (ok) onValue(v);
  };
  return (
    <label className="block text-xs text-muted-foreground">
      <span className="mb-1 block">{label}</span>
      <span className={`flex items-center rounded-md border bg-background px-2 ${bad ? 'border-rose-500' : ''}`}>
        {unit && <span className="pr-1 text-sm">{unit}</span>}
        <input
          type="text"
          inputMode="decimal"
          value={draft}
          aria-invalid={bad}
          onChange={(e) => change(e.target.value)}
          onBlur={() => {
            setDraft(show(value));
            setBad(false);
          }}
          className="w-full min-w-0 bg-transparent py-1.5 font-mono text-base text-foreground outline-none sm:text-sm"
        />
      </span>
      {bad && (
        <span className="mt-1 block text-rose-600 dark:text-rose-400">
          Enter a number from {min.toLocaleString('en-US')} to {max.toLocaleString('en-US')}.
        </span>
      )}
    </label>
  );
}

/** A slider for a rate held as a decimal and shown as a percentage. */
export function RateSlider({
  label, value, onValue, min = 0, max = 0.15, step = 0.0025, digits = 2, tone,
}: {
  label: string;
  value: number;
  onValue: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  digits?: number;
  tone?: React.ComponentProps<typeof LabeledSlider>['tone'];
}) {
  return (
    <LabeledSlider label={label} value={value} displayValue={pct(value, digits)} min={min} max={max} step={step} onValueChange={(v) => onValue(+v.toFixed(6))} tone={tone} />
  );
}

/** The grid of controls under a demo. */
export function ControlGrid({ children, columns = 3 }: { children: React.ReactNode; columns?: 2 | 3 }) {
  return <div className={`grid gap-x-5 gap-y-3 sm:grid-cols-2 ${columns === 3 ? 'lg:grid-cols-3' : ''}`}>{children}</div>;
}

/** The row of headline numbers under a demo. */
export function StatRow({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 [&_div.truncate]:whitespace-normal">{children}</div>;
}
