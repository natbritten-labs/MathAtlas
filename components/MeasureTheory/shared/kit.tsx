'use client';

import React from 'react';
import { several } from '@/components/Fractals/shared/kit';

export { DemoCallout, Key, Legend, clamp, count, disc, label, percent, pixels, line, rgb, several, tick, ticks, useSimLoop, useStill } from '@/components/Fractals/shared/kit';
export { ActionButton, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';

/**
 * Colours for the Measure Theory demos, the same in every lesson:
 *  - the set being measured, the function being integrated:  INK.set (rose, the module accent)
 *  - covers and upper bounds:                                INK.outer (sky)
 *  - what certainly lies inside, and lower bounds:           INK.inner (amber)
 *  - measure, mass and limits:                               INK.mass (teal)
 *  - a second set or function:                               INK.other (violet)
 *  - an exact value, for comparison:                         INK.exact (pale slate), dashed
 */
export const INK = {
  background: '#0a0a1a',
  grid: 'rgba(148, 163, 184, 0.14)',
  axis: 'rgba(148, 163, 184, 0.5)',
  muted: 'rgba(148, 163, 184, 0.55)',
  text: 'rgba(226, 232, 240, 0.92)',
  dim: 'rgba(226, 232, 240, 0.62)',
  set: '#fb7185',
  setSoft: 'rgba(251, 113, 133, 0.28)',
  outer: '#38bdf8',
  outerSoft: 'rgba(56, 189, 248, 0.22)',
  inner: '#fbbf24',
  innerSoft: 'rgba(251, 191, 36, 0.32)',
  mass: '#2dd4bf',
  massSoft: 'rgba(45, 212, 191, 0.28)',
  other: '#a78bfa',
  otherSoft: 'rgba(167, 139, 250, 0.3)',
  exact: '#e2e8f0',
};
/** For things that only need telling apart. Chosen to stay distinct without red–green vision. */
export const HUES = ['#fb7185', '#38bdf8', '#fbbf24', '#a78bfa', '#2dd4bf', '#e2e8f0', '#fb923c', '#a3e635'] as const;

export const fmt = (v: number, digits = 3) => (Number.isFinite(v) ? v.toFixed(digits).replace(/^-(0(?:\.0*)?)$/, '$1').replace('-', '−') : '∞');
/** A lower bound rounded down and an upper bound rounded up, so that what is shown is still a bound. */
export const fmtDown = (v: number, digits = 3) => fmt(Math.floor(v * 10 ** digits) / 10 ** digits, digits);
export const fmtUp = (v: number, digits = 3) => fmt(Math.ceil(v * 10 ** digits) / 10 ** digits, digits);
export const intervals = (n: number) => several(n, 'interval');

/**
 * Two bounds closing in on a value: solid amber up to the lower, striped sky up to the upper. They are
 * rounded outwards. With `names` of their own the two are ordinary values, rounded to the nearest.
 */
export function SqueezeBar({ lower, upper, exact, max = 1, label: name = 'measure', names }: { lower: number; upper: number; exact?: number; max?: number; label?: string; names?: readonly [string, string] }) {
  const [first, second] = names ? [`${names[0]} ${fmt(lower, 5)}`, `${names[1]} ${fmt(upper, 5)}`] : [`at least ${fmtDown(lower, 5)}`, `at most ${fmtUp(upper, 5)}`];
  const at = (v: number) => `${(100 * Math.max(0, Math.min(1, v / max))).toFixed(3)}%`;
  return (
    <div role="img" aria-label={`${name}: ${first}, ${second}`}>
      <div className="relative h-5 overflow-hidden rounded bg-[#0a0a1a]">
        <div className="absolute inset-y-0 left-0" style={{ width: at(upper), background: `repeating-linear-gradient(135deg, ${INK.outer} 0 3px, rgba(56,189,248,.35) 3px 7px)` }} />
        <div className="absolute inset-y-0 left-0" style={{ width: at(lower), background: INK.inner }} />
        {exact !== undefined && <div className="absolute inset-y-0 -ml-px w-0 border-l-2 border-dashed border-white" style={{ left: at(exact) }} />}
      </div>
      <div className="mt-1 flex flex-wrap justify-between gap-x-3 font-mono text-xs tabular-nums text-muted-foreground">
        <span>{first}</span>
        {exact !== undefined && <span>exact {fmt(exact, 5)}</span>}
        <span>{second}</span>
      </div>
    </div>
  );
}

/** A text box for a formula or a number, with its complaint underneath. */
export function TextBox({ label: name, value, onChange, error, className = '' }: { label: string; value: string; onChange: (v: string) => void; error?: string | null; className?: string }) {
  return (
    <label className={`block text-xs text-muted-foreground ${className}`}>
      {name}
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        aria-invalid={!!error}
        className="mt-1 block w-full rounded-md border bg-background px-3 py-2 font-mono text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm"
      />
      {error && <span role="alert" className="mt-1 block text-rose-700 dark:text-rose-300">{error}</span>}
    </label>
  );
}
