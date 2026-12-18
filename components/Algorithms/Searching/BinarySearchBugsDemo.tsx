'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { binarySearch, BINARY_VARIANTS, type BinaryVariant } from '@/lib/algorithms/core/search';
import { INK } from '../shared/palette';

const BUG_LINE: Record<BinaryVariant, number> = { correct: -1, 'hi-equals-mid': 5, 'lo-equals-mid': 4, 'strict-loop': 1 };

/**
 * Four binary searches, three with a classic one-character bug, each run on every possible target:
 * every value in the list and every gap around them. Targets are coloured by outcome, and tapping
 * one shows the probes, including the loop a broken search never escapes.
 */
export function BinarySearchBugsDemo() {
  const [variant, setVariant] = useState<BinaryVariant>('hi-equals-mid');
  const [n, setN] = useState(7);
  const a = useMemo(() => Array.from({ length: n }, (_, i) => 10 * (i + 1)), [n]);
  const targets = useMemo(() => {
    const t: number[] = [];
    for (const v of a) t.push(v - 5, v);
    t.push(a[a.length - 1] + 5);
    return t;
  }, [a]);
  // Run the version on every target and sort the failures into the two kinds.
  const report = useMemo(() => {
    const looped: number[] = [];
    const missed: number[] = [];
    const wrong: number[] = [];
    for (const t of targets) {
      const r = binarySearch(a, t, variant);
      if (r.outcome === 'loop') looped.push(t);
      else if (r.outcome === 'found' && a[r.index] !== t) wrong.push(t);
      else if (r.outcome === 'absent' && a.includes(t)) missed.push(t);
    }
    return { looped, missed, wrong };
  }, [a, targets, variant]);
  const [picked, setPicked] = useState<number | null>(null);
  const target = picked !== null && targets.includes(picked) ? picked : (report.looped[0] ?? report.missed[0] ?? a[0]);
  const run = binarySearch(a, target, variant);
  const looped = new Set(report.looped);
  const missed = new Set(report.missed);
  const bad = (t: number) => looped.has(t) || missed.has(t) || report.wrong.includes(t);
  const failures = targets.filter(bad).length;
  const code = BINARY_VARIANTS.find((v) => v.value === variant)!.code;

  let callout: string;
  if (variant === 'correct') callout = `All ${targets.length} targets behave: every value is found and every gap reported missing. The range lo … hi shrinks by at least one item on every probe, so the loop must stop.`;
  else if (variant === 'hi-equals-mid')
    callout = `“hi ← mid” keeps mid in the range. Once lo = hi and the target is smaller than a[mid], the range stays the same for ever: ${looped.size} of ${targets.length} targets loop.`;
  else if (variant === 'lo-equals-mid')
    callout = `“lo ← mid” keeps mid in the range. With two items left, mid = lo, so a target above a[lo] leaves the range unchanged: ${looped.size} of ${targets.length} targets loop.`;
  else
    callout = `“while lo < hi” stops when one item is left without looking at it, so ${missed.size} values that are in the list are reported missing. No target loops, so testing only absent values would never catch it.`;

  return (
    <DemoFrame>
      <div className="grid gap-3 p-3 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]" style={{ background: INK.background, color: INK.text }}>
        <pre className="overflow-x-auto font-mono text-xs leading-relaxed sm:text-sm">
          {code.map((line, i) => (
            <div key={i} style={{ color: i === BUG_LINE[variant] ? INK.wrong : INK.text, background: i === BUG_LINE[variant] ? 'rgba(251,113,133,0.12)' : undefined }}>
              {line}
            </div>
          ))}
        </pre>
        <div className="space-y-2">
          <div className="text-xs" style={{ color: INK.dim }}>
            List: {a.join(', ')}. Tap a target:
          </div>
          <div className="flex flex-wrap gap-1">
            {targets.map((t) => {
              const colour = looped.has(t) ? INK.moving : missed.has(t) || report.wrong.includes(t) ? INK.wrong : INK.done;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPicked(t)}
                  className="min-w-9 rounded border px-1.5 py-1 font-mono text-xs"
                  style={{ borderColor: t === target ? INK.current : 'rgba(148,163,184,0.3)', color: colour, background: t === target ? 'rgba(253,224,71,0.1)' : 'transparent' }}
                  aria-label={`Target ${t}: ${looped.has(t) ? 'loops for ever' : bad(t) ? 'wrong answer' : 'correct'}`}
                >
                  {t}
                </button>
              );
            })}
          </div>
          <div className="font-mono text-xs" style={{ color: INK.dim }}>
            Search for {target}:{' '}
            {run.probes.slice(0, 8).map((p, i) => (
              <span key={i} style={{ color: INK.text }}>
                {i ? ' → ' : ''}[{p.lo}, {p.hi}] mid {p.mid}
              </span>
            ))}
            {run.probes.length > 8 && ' → …'}
            <span style={{ color: run.outcome === 'loop' ? INK.moving : run.outcome === 'found' ? INK.done : bad(target) ? INK.wrong : INK.done }}>
              {' '}
              {run.outcome === 'loop' ? '(never stops)' : run.outcome === 'found' ? '(found)' : '(not found)'}
            </span>
          </div>
        </div>
      </div>
      <DemoControls>
        <OptionGroup aria-label="Version" options={BINARY_VARIANTS.map((v) => ({ value: v.value, label: v.label }))} value={variant} onValueChange={(v) => setVariant(v)} />
        <LabeledSlider label="List length" value={n} min={1} max={15} onValueChange={setN} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={targets.length} label="targets tried (values and gaps)" />
          <DemoStat value={failures} label="targets that fail" alarming={failures > 0} />
          <DemoStat value={looped.size} label="of them loop for ever" />
        </div>
        <DemoCallout tone={variant === 'correct' ? undefined : 'rose'}>{callout}</DemoCallout>
        <DemoNote>Green: right answer. Rose: wrong answer. Orange: still searching after the probe limit, which for these bugs means never stopping.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
