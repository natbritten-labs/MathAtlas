'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { parseStart, shortNumber } from '@/lib/collatz/input';
import { BENFORD, CHI2_8_CRITICAL, benfordDistance, chiSquared, digitCounts, discrepancy, mantissa, shortcutOrbit } from '@/lib/collatz/benford';
import { orbit } from '@/lib/collatz/core';
import { NumberField } from '../shared/NumberField';
import { Axes, FONT, PixelSvg, linear, niceTicks, WRAP_STAT } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * Leading digits of a hailstone orbit against Benford's law. The reader types a start and chooses
 * which values to count: the shortcut orbit under T (the setting of Lagarias and Soundararajan), the
 * full Collatz orbit, or only its odd values (the setting of Kontorovich and Miller). The demo
 * counts leading digits exactly and reports chi-squared, total variation and the discrepancy of
 * log₁₀ of the values mod 1.
 */

type Which = 'shortcut' | 'collatz' | 'odd';

const CAP = 60_000;

export function LeadingDigits() {
  const [text, setText] = useState('2^900 + 1');
  const [which, setWhich] = useState<Which>('shortcut');
  const parsed = useMemo(() => parseStart(text), [text]);

  const data = useMemo(() => {
    if (!parsed.ok) return null;
    let values: bigint[];
    if (which === 'shortcut') values = shortcutOrbit(parsed.value, CAP);
    else {
      const o = orbit(parsed.value, { maxSteps: CAP });
      values = which === 'collatz' ? o.values : o.values.filter((v) => (v & BigInt(1)) === BigInt(1));
    }
    const counts = digitCounts(values);
    return {
      count: values.length,
      counts,
      chi2: chiSquared(counts),
      tv: benfordDistance(counts),
      d: discrepancy(values.map((v) => mantissa(v))),
    };
  }, [parsed, which]);

  let callout: string;
  let tone: 'rose' | 'emerald' | 'amber' | 'blue' = 'blue';
  if (!parsed.ok || !data) {
    callout = 'Type a positive whole number, such as 2^900 + 1 or a long string of digits, up to 300 digits.';
    tone = 'rose';
  } else if (data.count < 60) {
    callout = `Only ${data.count} values: too few for digit frequencies to settle. Try a start with 50 or more digits, whose orbit has hundreds of values.`;
    tone = 'amber';
  } else if (data.chi2 < CHI2_8_CRITICAL) {
    callout = `${data.count} values, and their leading digits match Benford’s law: chi-squared ${data.chi2.toFixed(1)}, below the 5% threshold of ${CHI2_8_CRITICAL} for 8 degrees of freedom, so a test could not tell these digits from Benford’s, which puts 30.1% on the digit 1 and 4.6% on 9 (here ${((100 * data.counts[1]) / data.count).toFixed(1)}% and ${((100 * data.counts[9]) / data.count).toFixed(1)}%). Each step adds log₁₀(3/2) or log₁₀(1/2) to the logarithm, numbers that are irrational, so the logarithms spread evenly mod 1 (discrepancy ${data.d.toFixed(3)}).`;
    tone = 'emerald';
  } else {
    callout = `${data.count} values; chi-squared ${data.chi2.toFixed(1)} is above the 5% threshold of ${CHI2_8_CRITICAL}, though the distance from Benford’s law is ${data.tv.toFixed(3)}. Long runs of halvings or of rises (as in 2^k or 2^k − 1) repeat a pattern in the digits; the theorem of Lagarias and Soundararajan is about most starts, not every one.`;
    tone = 'amber';
  }

  return (
    <DemoFrame>
      <div className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(260, Math.max(200, w * 0.42))} label="Share of orbit values starting with each digit 1 to 9 (blue bars) against Benford's law (pink circles).">
          {(w, h) => {
            const b = { left: 44, right: w - 10, top: 14, bottom: h - 36 };
            const x = linear(0.4, 9.6, b.left, b.right);
            const top = 0.4;
            const y = linear(0, top, b.bottom, b.top);
            const bw = ((b.right - b.left) / 9) * 0.6;
            const total = data ? Math.max(1, data.count) : 1;
            return (
              <>
                <Axes box={b} x={x} y={y} xTicks={[1, 2, 3, 4, 5, 6, 7, 8, 9]} yTicks={niceTicks(0, top, 4)} xLabel="leading digit" yLabel="share" />
                {data &&
                  data.counts.map((c, d) => {
                    if (d === 0) return null;
                    const p = Math.min(top, c / total);
                    return <rect key={d} x={x(d) - bw / 2} y={y(p)} width={bw} height={Math.max(0, b.bottom - y(p))} fill={INK.orbit} fillOpacity={0.85} />;
                  })}
                {BENFORD.map((p, d) => (d === 0 ? null : <circle key={`b${d}`} cx={x(d)} cy={y(p)} r={4.5} fill="none" stroke={INK.model} strokeWidth={2} />))}
                <text x={b.right} y={b.top + 4} textAnchor="end" fontSize={FONT.tick} fill={INK.model}>
                  ○ log₁₀(1 + 1/d)
                </text>
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <NumberField label="Start" value={text} onChange={setText} error={parsed.ok ? null : parsed.error} />
        <OptionGroup
          aria-label="Values counted"
          options={[
            { value: 'shortcut', label: 'Shortcut orbit T' },
            { value: 'collatz', label: 'Full orbit, 3n + 1 and n/2' },
            { value: 'odd', label: 'Odd values only' },
          ]}
          value={which}
          onValueChange={setWhich}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={data ? data.count : '—'} label="Values counted" />
          <DemoStat value={data ? data.chi2.toFixed(1) : '—'} label={`Chi-squared (5% threshold ${CHI2_8_CRITICAL})`} tone={data && data.chi2 < CHI2_8_CRITICAL ? 'emerald' : 'amber'} />
          <DemoStat value={data ? data.tv.toFixed(3) : '—'} label="Distance from Benford" />
          <DemoStat value={parsed.ok ? shortNumber(parsed.value, 12) : '—'} label="Start" className={WRAP_STAT} />
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          Leading digits are read from the exact BigInt values. Discrepancy is the largest gap, over all intervals, between the share of the values of log₁₀ (mod 1) falling
          in the interval and its length. Orbits stop at 1 or after {CAP.toLocaleString('en-US')} steps.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

