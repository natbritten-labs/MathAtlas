'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { qnPlusC, runOrbit } from '@/lib/collatz/generalised';
import { logBig } from '@/lib/collatz/core';
import { parseStart, shortNumber } from '@/lib/collatz/input';
import { NumberField } from '../shared/NumberField';
import { Axes, PixelSvg, linear, niceTicks, pathThrough, superscript, WRAP_STAT } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * Orbits of 3n + 1, 5n + 1 and 3n − 1 for any start, in exact BigInt arithmetic. Each orbit runs
 * until a value repeats (a cycle, found exactly), passes 3000 binary digits, or takes 5000 steps.
 * Under 5n + 1 most starts climb past the cap, which is the point: they look divergent.
 */

type Rule = '3n+1' | '5n+1' | '3n-1';
const MAPS = { '3n+1': qnPlusC(3, 1, false), '5n+1': qnPlusC(5, 1, false), '3n-1': qnPlusC(3, -1, false) };
const LABEL: Record<Rule, string> = { '3n+1': '3n + 1', '5n+1': '5n + 1', '3n-1': '3n − 1' };
const PRESETS: Record<Rule, string[]> = {
  '3n+1': ['27', '97', '2^100 - 1'],
  '5n+1': ['13', '17', '7', '5'],
  '3n-1': ['5', '17', '27'],
};
const MAX_STEPS = 20_000;
/** The size cap: 400 binary digits (about 120 decimal digits), or 200 more than the start has. */
const capFor = (n: bigint) => Math.max(400, n.toString(2).length + 200);

export function RuleExplorer() {
  const [rule, setRule] = useState<Rule>('5n+1');
  const [text, setText] = useState('13');
  const parsed = useMemo(() => parseStart(text, 200), [text]);
  const maxBits = parsed.ok ? capFor(parsed.value) : 400;
  const orbit = useMemo(() => (parsed.ok ? runOrbit(MAPS[rule], parsed.value, { maxSteps: MAX_STEPS, maxBits }) : null), [parsed, rule, maxBits]);

  const logs = useMemo(() => (orbit ? orbit.values.map((v) => logBig(v) / Math.LN10) : []), [orbit]);
  const cycle = orbit?.cycle ?? null;
  const cycleText = cycle ? cycle.values.map((v) => shortNumber(v, 10)).join(' → ') : '';

  let callout = 'Type a whole number of at least 1.';
  if (orbit) {
    const steps = orbit.values.length - 1;
    if (orbit.outcome === 'cycle' && cycle) {
      const one = cycle.min === BigInt(1);
      callout = one
        ? `Under ${LABEL[rule]} this start falls into the cycle through 1 after ${orbit.cycleStart} steps.`
        : `Under ${LABEL[rule]} this start falls into a cycle that misses 1: ${cycleText}, of ${cycle.values.length} steps. ${rule === '5n+1' ? 'Its numbers obey the cycle equation with 5 in place of 3.' : 'The 3n − 1 map is 3n + 1 on the negative numbers with the signs flipped.'}`;
    } else if (orbit.outcome === 'escaped')
      callout = `After ${steps} steps the orbit passed ${maxBits} binary digits (about ${Math.round(maxBits * Math.log10(2))} decimal digits), where the page stops. ${
        rule === '5n+1'
          ? 'Under 5n + 1 an odd step multiplies by about 5/2 and the halvings that follow average about 2, so the typical factor per odd step is 5/4 > 1: orbits like this one are expected to grow for ever, but no one has proved that any does.'
          : 'This is unexpected for this rule; try another start.'
      }`;
    else callout = `After ${MAX_STEPS} steps the orbit has neither repeated nor passed the size cap, so the page stops without a verdict.`;
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(240, Math.max(170, w * 0.4))} label={`The orbit under ${LABEL[rule]}, as decimal digits against step.`}>
          {(w, h) => {
            const box = { left: 40, right: w - 10, top: 12, bottom: h - 34 };
            const n = Math.max(1, logs.length - 1);
            const top = Math.max(1, ...logs);
            const x = linear(0, n, box.left, box.right);
            const y = linear(0, top, box.bottom, box.top);
            const step = Math.max(1, Math.floor(logs.length / 800));
            const pts: [number, number][] = [];
            for (let i = 0; i < logs.length; i += step) pts.push([x(i), y(logs[i])]);
            if (logs.length) pts.push([x(logs.length - 1), y(logs[logs.length - 1])]);
            return (
              <>
                <Axes box={box} x={x} y={y} xTicks={niceTicks(0, n, 5)} yTicks={niceTicks(0, top, 4)} formatY={(v) => `10${superscript(Math.round(v))}`} xLabel="step" />
                {orbit && orbit.cycleStart >= 0 && (
                  <rect x={x(orbit.cycleStart)} y={box.top} width={Math.max(1, box.right - x(orbit.cycleStart))} height={box.bottom - box.top} fill={cycle && cycle.min === BigInt(1) ? INK.holds : INK.fails} fillOpacity={0.12} />
                )}
                <path d={pathThrough(pts)} stroke={orbit?.outcome === 'escaped' ? INK.fails : INK.orbit} strokeWidth={1.6} fill="none" />
              </>
            );
          }}
        </PixelSvg>
        {cycle && (
          <p className="font-mono text-xs [overflow-wrap:anywhere]" style={{ color: cycle.min === BigInt(1) ? INK.holds : INK.fails }}>
            cycle: {cycleText} → {shortNumber(cycle.values[0], 10)}
          </p>
        )}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Rule"
          options={(Object.keys(LABEL) as Rule[]).map((r) => ({ value: r, label: LABEL[r] }))}
          value={rule}
          onValueChange={(r) => {
            setRule(r);
            setText(PRESETS[r][0]);
          }}
        />
        <NumberField label="Start" value={text} onChange={setText} error={parsed.ok ? null : parsed.error} />
        <div className="flex flex-wrap gap-2">
          {PRESETS[rule].map((p) => (
            <ActionButton key={p} onClick={() => setText(p)}>
              {p.replace('2^100 - 1', '2¹⁰⁰ − 1')}
            </ActionButton>
          ))}
        </div>
        {orbit && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <DemoStat value={orbit.values.length - 1} label="Steps run" />
            <DemoStat value={shortNumber(orbit.peak, 12)} label="Highest value" className={WRAP_STAT} />
            <DemoStat value={orbit.outcome === 'cycle' ? (cycle && cycle.min === BigInt(1) ? 'reaches 1' : 'other cycle') : orbit.outcome === 'escaped' ? 'passed the cap' : 'no verdict'} label="Outcome" alarming={orbit.outcome !== 'cycle' || (cycle !== null && cycle.min !== BigInt(1))} />
          </div>
        )}
        <DemoCallout tone={orbit?.outcome === 'escaped' || (cycle && cycle.min !== BigInt(1)) ? 'rose' : undefined}>{callout}</DemoCallout>
        <DemoNote>
          Exact arithmetic on starts of up to 200 digits. Each orbit stops at the first repeated value, past {maxBits} binary digits, or after {MAX_STEPS.toLocaleString('en-US')} steps. The shaded
          region is the cycle: emerald if it contains 1, rose if not.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
