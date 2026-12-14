'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { groupDigits } from '@/lib/collatz/input';
import { advanceRecordScan, scanRunning, startRecordScan, type RecordScan } from '@/lib/collatz/records';
import { Axes, PixelSvg, linear, niceTicks } from '../shared/chart';
import { INK } from '../shared/palette';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';

/**
 * The conjecture tested on every start from 1 to N, in chunks: how many steps each start takes,
 * as a histogram, with the longest flight and the highest peak so far. Each start is followed only
 * until it drops below itself, because every smaller start has already been shown to reach 1.
 */

const LIMITS = [1_000, 100_000, 1_000_000, 10_000_000] as const;
const advance = (s: RecordScan) => advanceRecordScan(s, 150_000);

export function ConjectureCheck({ limits = LIMITS }: { limits?: readonly number[] }) {
  const [limit, setLimit] = useState<number>(limits[1] ?? limits[0]);
  const box = useRef<HTMLDivElement>(null);
  const start = useMemo(() => startRecordScan(limit), [limit]);
  const scan = usePausableRun(box, start, advance, scanRunning);
  const done = scan.next - 1;
  const finished = !scanRunning(scan);

  const hist = useMemo(() => {
    const h: number[] = [];
    for (let n = 1; n <= done; n++) {
      const t = scan.times[n];
      while (h.length <= t) h.push(0);
      h[t]++;
    }
    return h;
    // The typed array is filled in place; `done` changes whenever it does.
  }, [scan.times, done]);

  const longest = scan.delayRecords[scan.delayRecords.length - 1];
  const highest = scan.peakRecords[scan.peakRecords.length - 1];
  const mean = useMemo(() => {
    let sum = 0;
    for (let n = 1; n <= done; n++) sum += scan.times[n];
    return done ? sum / done : 0;
  }, [scan.times, done]);
  const mode = hist.reduce((best, c, i) => (c > hist[best] ? i : best), 0);

  const callout = !longest
    ? 'Starting…'
    : finished
      ? `Every start from 1 to ${groupDigits(limit)} reaches 1, and none falls into any other loop. The longest flight starts at ${groupDigits(longest.n)} and takes ${longest.steps} steps; the highest point, ${groupDigits(highest.peak)}, is reached from ${groupDigits(highest.n)}. A finite check like this one, however big, cannot prove the conjecture: it says nothing about ${groupDigits(limit + 1)}.`
      : `Checked ${groupDigits(done)} of ${groupDigits(limit)} so far, all reaching 1. Each start is only followed until it first drops below itself: every smaller start is already known to reach 1, so it must too.`;

  return (
    <DemoFrame>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(260, Math.max(190, w * 0.45))} label={`How many of the starts 1 to ${done} take each number of steps to reach 1.`}>
          {(w, h) => {
            const box2 = { left: 48, right: w - 10, top: 12, bottom: h - 34 };
            const maxSteps = Math.max(10, hist.length);
            const maxCount = Math.max(1, ...hist);
            const x = linear(0, maxSteps, box2.left, box2.right);
            const y = linear(0, maxCount * 1.1, box2.bottom, box2.top);
            let d = '';
            hist.forEach((c, t) => {
              if (c) d += `M${x(t + 0.5).toFixed(1)},${box2.bottom}V${y(c).toFixed(1)}`;
            });
            const bw = Math.max(1, ((box2.right - box2.left) / maxSteps) * 0.8);
            return (
              <>
                <Axes box={box2} x={x} y={y} xTicks={niceTicks(0, maxSteps, w < 420 ? 4 : 6)} yTicks={niceTicks(0, maxCount * 1.1, 4)} xLabel="steps to reach 1" yLabel="starts" />
                <path d={d} stroke={INK.holds} strokeWidth={bw} fill="none" />
                {longest && (
                  <line x1={x(longest.steps + 0.5)} x2={x(longest.steps + 0.5)} y1={box2.top} y2={box2.bottom} stroke={INK.highlight} strokeDasharray="4 3" />
                )}
              </>
            );
          }}
        </PixelSvg>
        <div className="h-1.5 w-full overflow-hidden rounded bg-white/10" aria-hidden>
          <div className="h-full" style={{ width: `${(100 * done) / limit}%`, background: INK.holds }} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Check every start up to"
          options={limits.map((l) => ({ value: l, label: `up to ${groupDigits(l)}` }))}
          value={limit}
          onValueChange={setLimit}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={groupDigits(done)} label="Starts checked, all reach 1" tone="emerald" />
          <DemoStat value={longest ? `${groupDigits(longest.n)}` : '—'} label={longest ? `Longest flight: ${longest.steps} steps` : 'Longest flight'} tone="amber" />
          <DemoStat value={mean.toFixed(1)} label="Mean steps" />
          <DemoStat value={mode} label="Most common step count" />
        </div>
        <DemoCallout tone={finished ? 'emerald' : 'blue'}>{callout}</DemoCallout>
        <DemoNote>
          Green bars: how many starts take each number of steps. The dashed yellow line marks the longest flight so far. The work runs in small chunks between frames and pauses
          while the demo is off screen.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
