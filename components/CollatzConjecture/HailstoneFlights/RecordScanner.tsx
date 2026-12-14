'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { log10Big } from '@/lib/collatz/core';
import { groupDigits, shortNumber } from '@/lib/collatz/input';
import {
  PUBLISHED_DELAY_RECORDS,
  PUBLISHED_PEAK_RECORDS,
  advanceRecordScan,
  scanRunning,
  startRecordScan,
  type RecordScan,
} from '@/lib/collatz/records';
import { Axes, FONT, PixelSvg, linear, niceTicks } from '../shared/chart';
import { INK } from '../shared/palette';
import { powerLabel } from '../ThreeNPlusOne/FlightChart';
import { usePausableRun } from '@/components/CollatzConjecture/shared/usePausableRun';

/**
 * Delay records and peak records, recomputed live by scanning every start up to N in chunks, each
 * checked against the published OEIS lists (A006877/A006878 and A006884/A006885). Beyond N the
 * published records are shown in amber, up to the largest the bundled data holds.
 */

type Kind = 'delay' | 'peak';
const LIMITS = [10_000, 100_000, 1_000_000, 10_000_000] as const;
const ROWS_AFTER = 5;
const advance = (s: RecordScan) => advanceRecordScan(s, 150_000);

interface Row {
  n: bigint;
  value: bigint;
  live: boolean;
  matches: boolean | null;
}

export function RecordScanner({ limits = LIMITS }: { limits?: readonly number[] }) {
  const [limit, setLimit] = useState<number>(limits[1] ?? limits[0]);
  const [kind, setKind] = useState<Kind>('delay');
  const box = useRef<HTMLDivElement>(null);
  const start = useMemo(() => startRecordScan(limit), [limit]);
  const scan = usePausableRun(box, start, advance, scanRunning);
  const reached = scan.next - 1;
  const finished = !scanRunning(scan);

  const published = useMemo(
    () => (kind === 'delay' ? PUBLISHED_DELAY_RECORDS.map((r) => ({ n: r.n, value: BigInt(r.steps) })) : PUBLISHED_PEAK_RECORDS.map((r) => ({ n: r.n, value: r.peak }))),
    [kind],
  );
  const found = kind === 'delay' ? scan.delayRecords.map((r) => ({ n: r.n, value: r.steps })) : scan.peakRecords.map((r) => ({ n: r.n, value: r.peak }));

  const rows: Row[] = found.map((r, i) => {
    const p = published[i];
    return { n: BigInt(r.n), value: BigInt(r.value), live: true, matches: p ? p.n === BigInt(r.n) && p.value === BigInt(r.value) : null };
  });
  const allMatch = rows.every((r) => r.matches);
  const beyond = published.filter((p) => p.n > BigInt(reached));
  const lastPublished = published[published.length - 1];

  // Chart: log₁₀ of the start against steps (delay) or log₁₀ of the peak (peak).
  const yOf = (v: bigint) => (kind === 'delay' ? Number(v) : log10Big(v));
  const points = [
    ...rows.map((r) => ({ x: log10Big(r.n), y: yOf(r.value), live: true })),
    ...beyond.map((p) => ({ x: log10Big(p.n), y: yOf(p.value), live: false })),
  ];
  const xMax = Math.ceil(Math.max(1, ...points.map((p) => p.x)));
  const yMax = Math.max(1, ...points.map((p) => p.y)) * 1.06;

  const latest = rows[rows.length - 1];
  const callout = !latest
    ? 'Starting the scan…'
    : `${finished ? 'Done' : 'Scanning'}: every start up to ${groupDigits(reached)}. ${rows.length} ${kind} records so far${
        allMatch ? ', every one matching the published list in order' : ', but one differs from the published list'
      }. The latest is ${groupDigits(latest.n)}, ${
        kind === 'delay' ? `which takes ${latest.value} steps` : `which climbs to ${shortNumber(latest.value)}, about ${(log10Big(latest.value) / log10Big(latest.n)).toFixed(2)} times as many digits as its start`
      }. ${
        kind === 'delay'
          ? `Records are rare and slow: beyond your range the published list reaches ${shortNumber(lastPublished.n)}, whose flight takes ${lastPublished.value} steps.`
          : `Peak records climb much faster than their starts: the largest published one starts at ${shortNumber(lastPublished.n)} and peaks at ${shortNumber(lastPublished.value)}.`
      }`;

  const shownRows: Row[] = [
    ...rows,
    ...beyond.slice(0, ROWS_AFTER).map((p) => ({ n: p.n, value: p.value, live: false, matches: null })),
  ];

  return (
    <DemoFrame>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={(w) => Math.min(270, Math.max(200, w * 0.48))} label={`${kind === 'delay' ? 'Delay' : 'Peak'} records: found live and published.`}>
          {(w, h) => {
            const b = { left: 48, right: w - 10, top: 12, bottom: h - 34 };
            const x = linear(0, xMax, b.left, b.right);
            const y = linear(0, yMax, b.bottom, b.top);
            const xLimit = x(Math.log10(Math.max(1, reached)));
            return (
              <>
                <Axes
                  box={b}
                  x={x}
                  y={y}
                  xTicks={niceTicks(0, xMax, w < 420 ? 4 : 6).filter(Number.isInteger)}
                  yTicks={kind === 'delay' ? niceTicks(0, yMax, 4) : niceTicks(0, yMax, 4).filter(Number.isInteger)}
                  xLabel="start (log scale)"
                  yLabel={kind === 'delay' ? 'steps to reach 1' : 'peak (log scale)'}
                  formatX={powerLabel}
                  formatY={kind === 'delay' ? undefined : powerLabel}
                />
                <rect x={b.left} y={b.top} width={Math.max(0, xLimit - b.left)} height={b.bottom - b.top} fill={INK.holds} fillOpacity={0.06} />
                <text x={Math.min(b.right - 4, Math.max(b.left + 4, xLimit - 4))} y={b.top + 30} fontSize={FONT.tick} fill={INK.holds} textAnchor="end">
                  scanned
                </text>
                {points.map((p, i) =>
                  p.live ? (
                    <circle key={i} cx={x(p.x)} cy={y(p.y)} r={3} fill={INK.orbit} />
                  ) : (
                    <circle key={i} cx={x(p.x)} cy={y(p.y)} r={2.6} fill="none" stroke={INK.data} strokeWidth={1.2} />
                  ),
                )}
              </>
            );
          }}
        </PixelSvg>
        <div className="max-h-56 overflow-auto rounded border border-white/10">
          <table className="w-full text-left font-mono text-xs">
            <thead className="sticky top-0" style={{ background: INK.panel, color: INK.dim }}>
              <tr>
                <th className="px-2 py-1 font-normal">start</th>
                <th className="px-2 py-1 font-normal">{kind === 'delay' ? 'steps' : 'peak'}</th>
                <th className="px-2 py-1 font-normal">source</th>
              </tr>
            </thead>
            <tbody>
              {shownRows.map((r, i) => (
                <tr key={i} style={{ color: r.live ? INK.orbit : INK.data }}>
                  <td className="px-2 py-0.5 [overflow-wrap:anywhere]">{groupDigits(r.n)}</td>
                  <td className="px-2 py-0.5 [overflow-wrap:anywhere]">{groupDigits(r.value)}</td>
                  <td className="px-2 py-0.5" style={{ color: r.live ? (r.matches === false ? INK.fails : INK.holds) : INK.data }}>
                    {r.live ? (r.matches === false ? 'differs' : 'live ✓') : 'OEIS'}
                  </td>
                </tr>
              ))}
              {beyond.length > ROWS_AFTER && (
                <tr style={{ color: INK.dim }}>
                  <td className="px-2 py-1" colSpan={3}>
                    … {beyond.length - ROWS_AFTER} more published records, up to {shortNumber(lastPublished.n)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Record kind"
          options={[
            { value: 'delay', label: 'Delay records (most steps)' },
            { value: 'peak', label: 'Peak records (highest point)' },
          ]}
          value={kind}
          onValueChange={setKind}
        />
        <OptionGroup aria-label="Scan every start up to" options={limits.map((l) => ({ value: l, label: `scan to ${groupDigits(l)}` }))} value={limit} onValueChange={setLimit} />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <DemoStat value={groupDigits(reached)} label="Starts scanned" />
          <DemoStat value={rows.length} label="Records found live" />
          <DemoStat value={allMatch ? 'all agree' : 'differs'} label="Against the OEIS list" tone={allMatch ? 'emerald' : 'rose'} />
        </div>
        <DemoCallout tone={allMatch ? 'blue' : 'rose'}>{callout}</DemoCallout>
        <DemoNote>
          Blue dots: records found by this page. Amber rings: published records beyond the scan, from OEIS A006877 and A006878 (delay) and A006884 and A006885 (peak), which
          draw on Eric Roosendaal’s record tables; OEIS data is CC BY-SA 4.0. Both count every 3n + 1 step and every halving.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
