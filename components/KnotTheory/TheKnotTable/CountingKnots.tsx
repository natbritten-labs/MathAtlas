'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { PRIME_KNOT_COUNTS, type KnotRecord, countsByCrossings, knotsTo10, knotsTo12 } from '@/lib/knots/table';
import { INK } from '../shared/palette';

/**
 * How many prime knots there are with each crossing number, on a logarithmic scale, from the
 * tabulations: Hoste–Thistlethwaite–Weeks to 16 crossings, Burton to 19 and Thistlethwaite at 20. The
 * bars up to 12 crossings are also recounted live from the bundled KnotInfo table.
 */

/** Thistlethwaite, "The enumeration and classification of prime 20-crossing knots", Algebr. Geom. Topol. 25 (2025). */
const TWENTY: [number, number] = [20, 1847319428];
const COUNTS: [number, number][] = [...PRIME_KNOT_COUNTS, TWENTY];

function source(n: number): string {
  if (n <= 10) return 'Tait, Kirkman and Little listed these by hand between 1876 and 1899, with one knot counted twice until Perko (1974).';
  if (n <= 16) return 'Hoste, Thistlethwaite and Weeks, “The first 1,701,936 knots”, Mathematical Intelligencer (1998), by computer.';
  if (n <= 19) return 'Burton, “The next 350 million knots”, Symposium on Computational Geometry (2020), by computer.';
  return 'Thistlethwaite, “The enumeration and classification of prime 20-crossing knots”, Algebraic & Geometric Topology 25 (2025), matched independently by Burton.';
}

const W = 600;
const H = 230;
const L = 38;
const B = 22;
const LOG_FLOOR = 0.3;

export function CountingKnots() {
  const [table, setTable] = useState<KnotRecord[]>(() => knotsTo10());
  const [picked, setPicked] = useState(10);
  useEffect(() => {
    let live = true;
    knotsTo12().then((t) => live && setTable(t));
    return () => {
      live = false;
    };
  }, []);
  const recount = useMemo(() => countsByCrossings(table), [table]);
  const maxLog = Math.log10(COUNTS[COUNTS.length - 1][1]);
  const bw = (W - L - 6) / COUNTS.length;
    // The axis starts at 1/2, not 1, so that the single knots with 3 and 4 crossings still get a bar.
  const y = (v: number) => H - B - ((H - B - 10) * (Math.log10(Math.max(v, 1)) + LOG_FLOOR)) / (Math.ceil(maxLog) + LOG_FLOOR);
  const count = COUNTS.find(([n]) => n === picked)![1];
  const prev = COUNTS.find(([n]) => n === picked - 1)?.[1];
  const total = COUNTS.filter(([n]) => n <= picked).reduce((s, [, c]) => s + c, 0);
  const tableCount = recount.get(picked);

  return (
    <DemoFrame>
      <div className="p-3">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Number of prime knots for each crossing number from 3 to 20, logarithmic scale">
          {Array.from({ length: Math.ceil(maxLog) + 1 }, (_, k) => k)
            .filter((k) => k % 3 === 0)
            .map((k) => (
              <g key={k}>
                <line x1={L} x2={W - 4} y1={y(10 ** k)} y2={y(10 ** k)} stroke={INK.grid} />
                <text x={L - 4} y={y(10 ** k) + 3} fontSize={8} fill={INK.dim} textAnchor="end">
                  {k === 0 ? '1' : `10${'⁰¹²³⁴⁵⁶⁷⁸⁹'[k]}`}
                </text>
              </g>
            ))}
          {COUNTS.map(([n, c], k) => {
            const x = L + k * bw + 1;
            const inTable = recount.get(n) === c;
            return (
              <g key={n} className="cursor-pointer" onClick={() => setPicked(n)} role="button" aria-label={`${n} crossings: ${c.toLocaleString('en-GB')} prime knots`}>
                <rect x={x} y={y(c)} width={bw - 2} height={H - B - y(c)} fill={n === picked ? INK.highlight : n <= 12 && inTable ? INK.knot : INK.data} opacity={n === picked ? 1 : 0.85} />
                <rect x={x} y={10} width={bw - 2} height={H - B - 10} fill="transparent" />
                <text x={x + (bw - 2) / 2} y={H - B + 11} fontSize={8} fill={n === picked ? INK.highlight : INK.dim} textAnchor="middle">
                  {n}
                </text>
              </g>
            );
          })}
          <text x={W - 4} y={H - 2} fontSize={8} fill={INK.dim} textAnchor="end">
            crossings
          </text>
        </svg>
        <div className="flex flex-wrap gap-x-4 gap-y-1 px-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: INK.knot }} /> recounted here from the KnotInfo table
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: INK.data }} /> published counts
          </span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 border-t p-4 sm:grid-cols-4">
        <DemoStat value={count.toLocaleString('en-GB')} label={`Prime knots with ${picked} crossings`} tone="amber" />
        <DemoStat value={prev ? `×${(count / prev).toFixed(2)}` : '–'} label="Growth from one fewer crossing" />
        <DemoStat value={total.toLocaleString('en-GB')} label={`All nontrivial prime knots up to ${picked}`} />
        <DemoStat value={picked <= 12 ? (tableCount ?? '…') : '–'} label="Counted in the bundled table" tone="cyan" />
      </div>
      <DemoControls>
        <DemoCallout>
          {picked <= 12 ? (
            <>
              {count.toLocaleString('en-GB')} prime knots with {picked} crossings, a knot and its mirror image counted once.{' '}
              {tableCount === count ? 'Counting the KnotInfo table on this page gives the same number.' : 'The table is still loading.'} {source(picked)}
            </>
          ) : (
            <>
              {count.toLocaleString('en-GB')} prime knots with {picked} crossings. {source(picked)} From 16 crossings on, the counts grow by a factor close to six with
              each extra crossing, so the next table will be far larger again.
            </>
          )}
        </DemoCallout>
        <p className="text-xs text-muted-foreground">
          Click a bar. Counts to 16 crossings: Hoste, Thistlethwaite and Weeks (1998), whose total of 1,701,936 includes the unknot; 17 to 19: Burton (2020); 20:
          Thistlethwaite (2025). Table: KnotInfo (Livingston and Moore).
        </p>
      </DemoControls>
    </DemoFrame>
  );
}
