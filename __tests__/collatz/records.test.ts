import { describe, expect, it } from 'vitest';
import { totalStoppingTimes } from '@/lib/collatz/core';
import {
  PUBLISHED_DELAY_PAIRS,
  PUBLISHED_DELAY_RECORDS,
  PUBLISHED_PEAK_PAIRS,
  PUBLISHED_PEAK_RECORDS,
  advanceRecordScan,
  compareWithPublished,
  delayAsPairs,
  peakAsPairs,
  runRecordScan,
  scanRunning,
  startRecordScan,
  stoppingTimeHistogram,
} from '@/lib/collatz/records';

describe('record scans', () => {
  const scan = runRecordScan(2_000_000);

  it('recomputes every published delay record (OEIS A006877, A006878) below 2 million', () => {
    const c = compareWithPublished(delayAsPairs(scan), PUBLISHED_DELAY_PAIRS, scan.limit);
    expect(c.mismatch).toBeNull();
    expect(c.agree).toBe(c.expected);
    expect(c.expected).toBeGreaterThan(40);
    expect(scan.delayRecords.slice(0, 9)).toEqual([
      { n: 1, steps: 0 },
      { n: 2, steps: 1 },
      { n: 3, steps: 7 },
      { n: 6, steps: 8 },
      { n: 7, steps: 16 },
      { n: 9, steps: 19 },
      { n: 18, steps: 20 },
      { n: 25, steps: 23 },
      { n: 27, steps: 111 },
    ]);
    // 1,723,519 takes 556 steps, the record below 2 million.
    expect(scan.delayRecords[scan.delayRecords.length - 1]).toEqual({ n: 1_723_519, steps: 556 });
  });

  it('recomputes every published peak record (OEIS A006884, A006885) below 2 million', () => {
    const c = compareWithPublished(peakAsPairs(scan), PUBLISHED_PEAK_PAIRS, scan.limit);
    expect(c.mismatch).toBeNull();
    expect(c.agree).toBe(c.expected);
    expect(scan.peakRecords.slice(0, 7).map((r) => [r.n, r.peak])).toEqual([
      [1, 1],
      [2, 2],
      [3, 16],
      [7, 52],
      [15, 160],
      [27, 9232],
      [255, 13120],
    ]);
  });

  it('agrees with the shared memoised stopping times', () => {
    const ref = totalStoppingTimes(100_000);
    for (let n = 1; n <= 100_000; n++) expect(scan.times[n]).toBe(ref[n]);
  });

  it('gives the same answer in small chunks as in one go', () => {
    let s = startRecordScan(30_000);
    let chunks = 0;
    while (scanRunning(s)) {
      s = advanceRecordScan(s, 997);
      chunks++;
    }
    expect(chunks).toBeGreaterThan(10);
    expect(s.delayRecords).toEqual(runRecordScan(30_000).delayRecords);
    expect(s.peakRecords).toEqual(runRecordScan(30_000).peakRecords);
  });

  it('clamps silly limits', () => {
    expect(startRecordScan(0).limit).toBe(1);
    expect(startRecordScan(Number.NaN).limit).toBe(1);
    expect(startRecordScan(1e12).limit).toBe(10_000_000);
    expect(runRecordScan(1).delayRecords).toEqual([{ n: 1, steps: 0 }]);
  });

  it('counts stopping times: every even n drops in one step, n ≡ 1 mod 4 in three', () => {
    const s = runRecordScan(1000);
    const hist = stoppingTimeHistogram(s);
    expect(hist[1]).toBe(500); // the evens 2..1000
    expect(hist[3]).toBe(249); // 5, 9, …, 997
    expect(hist.reduce((a, b) => a + b, 0)).toBe(999);
    expect(s.stops?.[27]).toBe(96);
  });

  it('keeps the step histogram and sum as it goes, without a second 10⁷-entry array', () => {
    let s = startRecordScan(50_000);
    expect(s.stops).toBeNull();
    expect(stoppingTimeHistogram(s)).toEqual([]);
    while (scanRunning(s)) s = advanceRecordScan(s, 3_001);
    const hist: number[] = [];
    let sum = 0;
    for (let n = 1; n <= 50_000; n++) {
      const t = s.times[n];
      while (hist.length <= t) hist.push(0);
      hist[t]++;
      sum += t;
    }
    expect(s.stepCounts).toEqual(hist);
    expect(s.totalSteps).toBe(sum);
    expect(s.stepCounts[111]).toBeGreaterThan(0); // 27 among them
    expect(runRecordScan(100).stops).not.toBeNull();
  });
});

describe('the bundled OEIS records', () => {
  it('are increasing, and each published delay record really takes the published number of steps', () => {
    for (let i = 1; i < PUBLISHED_DELAY_RECORDS.length; i++) {
      expect(PUBLISHED_DELAY_RECORDS[i].n > PUBLISHED_DELAY_RECORDS[i - 1].n).toBe(true);
      expect(PUBLISHED_DELAY_RECORDS[i].steps).toBeGreaterThan(PUBLISHED_DELAY_RECORDS[i - 1].steps);
    }
    for (let i = 1; i < PUBLISHED_PEAK_RECORDS.length; i++) {
      expect(PUBLISHED_PEAK_RECORDS[i].n > PUBLISHED_PEAK_RECORDS[i - 1].n).toBe(true);
      expect(PUBLISHED_PEAK_RECORDS[i].peak > PUBLISHED_PEAK_RECORDS[i - 1].peak).toBe(true);
    }
    // Spot-check the largest entries by running their orbits in BigInt.
    const run = (n: bigint) => {
      let x = n;
      let k = 0;
      let peak = n;
      while (x !== BigInt(1)) {
        x = x % BigInt(2) === BigInt(0) ? x / BigInt(2) : BigInt(3) * x + BigInt(1);
        k++;
        if (x > peak) peak = x;
      }
      return { k, peak };
    };
    const lastDelay = PUBLISHED_DELAY_RECORDS[PUBLISHED_DELAY_RECORDS.length - 1];
    expect(run(lastDelay.n).k).toBe(lastDelay.steps);
    const lastPeak = PUBLISHED_PEAK_RECORDS[PUBLISHED_PEAK_RECORDS.length - 1];
    expect(run(lastPeak.n).peak).toBe(lastPeak.peak);
  });
});
