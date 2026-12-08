'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { grouped, ln } from '@/lib/abc/bigint';
import { factorNumber } from '@/lib/abc/factor';
import { pellPowerfulPair, pellSolutions } from '@/lib/abc/powers';
import { consecutivePowerful, radicalSieve } from '@/lib/abc/radical';
import { superscript } from '@/lib/abc/triple';
import { INK } from '../shared/canvas';

/**
 * Consecutive powerful numbers. Left: every pair n, n + 1 of powerful numbers up to a million, from
 * the sieve. Right: the endless supply from x² − 8y² = 1, where 8y² and x² are both powerful.
 * Each pair is an abc hit 1 + n = n + 1, since rad of a powerful number is at most its square root.
 */

const SIEVE_N = 1_000_000;

const factorText = (n: number) =>
  factorNumber(n)
    .map(([p, e]) => (e === 1 ? `${p}` : `${p}${superscript(e)}`))
    .join('·');

interface SievedPair {
  u: number;
  v: number;
  rad: number;
  pell: boolean;
}

// The sieve to a million takes about 0.1 s, so it runs once, after the first paint, and is kept.
let sieveCache: SievedPair[] | null = null;
function sievePairs(): SievedPair[] {
  if (!sieveCache) {
    const rad = radicalSieve(SIEVE_N + 1);
    sieveCache = consecutivePowerful(SIEVE_N, rad).map(([u, v]) => ({ u, v, rad: rad[u] * rad[v], pell: isSquare(v) && isEightSquare(u) }));
  }
  return sieveCache;
}

export function PowerfulNeighbours() {
  const [k, setK] = useState(3);
  const [sieved, setSieved] = useState<SievedPair[] | null>(null);
  useEffect(() => {
    const id = window.setTimeout(() => setSieved(sievePairs()), 0);
    return () => window.clearTimeout(id);
  }, []);
  const pell = useMemo(() => pellSolutions(8, [3, 1], 40).map(pellPowerfulPair), []);
  const [u, v] = pell[k - 1];
  const [x, y] = pellSolutions(8, [3, 1], k)[k - 1];
  // rad(8y²·x²) ≤ 2·y·x, so the quality of 1 + 8y² = x² is at least log x² / log(2xy).
  const qualityFloor = ln(v) / ln(BigInt(2) * x * y);

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="mb-2 text-xs text-muted-foreground">Every pair of consecutive powerful numbers up to {grouped(SIEVE_N)}</div>
          <div className="max-h-64 overflow-auto rounded-lg border">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th className="px-2 py-1">n</th>
                  <th className="px-2 py-1">n + 1</th>
                  <th className="px-2 py-1">quality of 1 + n = n + 1</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {sieved === null && (
                  <tr>
                    <td colSpan={3} className="px-2 py-2 text-muted-foreground">
                      Sieving to a million…
                    </td>
                  </tr>
                )}
                {(sieved ?? []).map((p) => (
                  <tr key={p.u} className="border-t">
                    <td className="px-2 py-1" style={{ color: p.pell ? INK.b : undefined }}>
                      {grouped(p.u)} <span className="text-muted-foreground">= {factorText(p.u)}</span>
                    </td>
                    <td className="px-2 py-1" style={{ color: p.pell ? INK.b : undefined }}>
                      {grouped(p.v)} <span className="text-muted-foreground">= {factorText(p.v)}</span>
                    </td>
                    <td className="px-2 py-1">{(Math.log(p.v) / Math.log(p.rad)).toFixed(4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="min-w-0 space-y-3">
          <LabeledSlider label="Solution of x² − 8y² = 1" value={k} min={1} max={40} step={1} onValueChange={(val) => setK(Math.round(val))} displayValue={`#${k}`} />
          <div className="space-y-1 rounded-lg border p-3 text-sm">
            <div className="break-all font-mono">
              <span className="text-muted-foreground">x = </span>
              {grouped(x)}
            </div>
            <div className="break-all font-mono">
              <span className="text-muted-foreground">y = </span>
              {grouped(y)}
            </div>
            <div className="break-all font-mono" style={{ color: INK.a }}>
              8y² = {grouped(u)}
            </div>
            <div className="break-all font-mono" style={{ color: INK.c }}>
              x² = {grouped(v)}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={v.toString().length} label="digits in x²" />
            <DemoStat value={qualityFloor.toFixed(6)} label="quality of 1 + 8y² = x², at least" tone="emerald" />
          </div>
        </div>
      </div>
      <DemoControls>
        <NeighboursCallout k={k} count={sieved?.length ?? null} floor={qualityFloor} />
        <DemoNote>
          n is powerful when every prime dividing it divides it at least twice. Pairs in amber are (8y², x²) from x² − 8y² = 1; the others,
          like 675 = 3³·5² and 676 = 26², come from other Pell equations. Each new solution is (3x + 8y, x + 3y). The quality is a lower bound
          because y may itself have repeated factors.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function isSquare(n: number): boolean {
  const r = Math.round(Math.sqrt(n));
  return r * r === n;
}

function isEightSquare(n: number): boolean {
  return n % 8 === 0 && isSquare(n / 8);
}

function NeighboursCallout({ k, count, floor }: { k: number; count: number | null; floor: number }) {
  if (k === 1)
    return (
      <DemoCallout tone="violet">
        8 and 9: 2³ and 3². {count === null ? 'The sieve is still running.' : `The sieve finds ${count} pairs of consecutive powerful numbers up to a million, and never three in a row.`} Erdős
        conjectured in 1976 that three consecutive powerful numbers never occur; abc would allow at most finitely many, because n − 1, n,
        n + 1 all powerful makes 1 + (n² − 1) = n² a triple of quality at least about 4/3.
      </DemoCallout>
    );
  return (
    <DemoCallout tone="emerald">
      Solution #{k} gives two consecutive powerful numbers, and the triple 1 + 8y² = x² has quality at
      least {floor.toFixed(6)}. Pairs never run out, so these are infinitely many abc hits, but their quality sinks towards 1:
      exactly what the conjecture allows. Three in a row would push the quality up to 4/3, and no such triple is known.
    </DemoCallout>
  );
}
