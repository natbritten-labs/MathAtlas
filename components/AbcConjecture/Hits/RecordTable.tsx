'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { digitCount, grouped, shortBig } from '@/lib/abc/bigint';
import { finderNames, RECORD_TRIPLES, recordFactors, type RecordTriple } from '@/lib/abc/records';
import { FactorChips } from '../shared/FactorChips';
import { INK } from '../shared/canvas';

/**
 * The 241 known abc triples of quality above 1.4 (Bart de Smit’s list), with every radical and
 * quality recomputed from the factorisations.
 */

type SortKey = 'quality' | 'size' | 'date';
const PAGE = 12;

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'quality', label: 'by quality' },
  { value: 'size', label: 'by size of c' },
  { value: 'date', label: 'by date found' },
];

function compare(key: SortKey) {
  return (u: RecordTriple, v: RecordTriple) => {
    if (key === 'quality') return v.quality - u.quality;
    if (key === 'size') return u.c < v.c ? -1 : u.c > v.c ? 1 : 0;
    // undated last
    if (!u.date) return v.date ? 1 : u.rank - v.rank;
    if (!v.date) return -1;
    return u.date < v.date ? -1 : u.date > v.date ? 1 : u.rank - v.rank;
  };
}

export function RecordTable() {
  const [key, setKey] = useState<SortKey>('quality');
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<RecordTriple>(RECORD_TRIPLES[0]);
  const sorted = useMemo(() => RECORD_TRIPLES.slice().sort(compare(key)), [key]);
  const pages = Math.ceil(sorted.length / PAGE);
  const rows = sorted.slice(page * PAGE, page * PAGE + PAGE);
  const f = recordFactors(selected);
  const maxDev = useMemo(() => Math.max(...RECORD_TRIPLES.map((r) => Math.abs(r.quality - r.publishedQuality))), []);

  return (
    <DemoFrame>
      <DemoControls className="border-b border-t-0">
        <OptionGroup aria-label="Sort" options={SORTS} value={key} onValueChange={(k) => { setKey(k); setPage(0); }} />
      </DemoControls>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)]">
        <div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="py-1 pr-2">#</th>
                  <th className="py-1 pr-2">q</th>
                  <th className="py-1 pr-2">digits of c</th>
                  <th className="py-1 pr-2">found by</th>
                  <th className="py-1">date</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr
                    key={r.rank}
                    onClick={() => setSelected(r)}
                    className={`cursor-pointer border-t border-border hover:bg-muted/50 ${r === selected ? 'bg-primary/10' : ''}`}
                  >
                    <td className="py-1 pr-2 font-mono">{r.rank}</td>
                    <td className="py-1 pr-2 font-mono text-module">{r.quality.toFixed(4)}</td>
                    <td className="py-1 pr-2 font-mono">{digitCount(r.c)}</td>
                    <td className="py-1 pr-2">{finderNames(r.finders)}</td>
                    <td className="py-1 font-mono">{r.date ? r.date.slice(0, 4) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
            <ActionButton onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0}>
              Previous
            </ActionButton>
            <span>
              page {page + 1} of {pages}
            </span>
            <ActionButton onClick={() => setPage((p) => Math.min(pages - 1, p + 1))} disabled={page >= pages - 1}>
              Next
            </ActionButton>
          </div>
        </div>
        <div className="space-y-2 text-sm">
          <div className="font-semibold">
            #{selected.rank}, found by {finderNames(selected.finders)}
            {selected.date ? ` (${selected.date})` : ''}
          </div>
          {[
            { name: 'a', v: selected.a, fs: f.fa, colour: INK.a },
            { name: 'b', v: selected.b, fs: f.fb, colour: INK.b },
            { name: 'c', v: selected.c, fs: f.fc, colour: INK.c },
          ].map((row) => (
            <div key={row.name} className="space-y-1">
              <div className="font-mono text-xs">
                <span className="font-bold" style={{ color: row.colour }}>
                  {row.name}
                </span>{' '}
                = <span className="break-all">{grouped(row.v)}</span>
              </div>
              <FactorChips factors={row.fs} size="sm" />
            </div>
          ))}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <DemoStat value={shortBig(selected.rad)} label="rad(abc), recomputed" tone="rose" />
            <DemoStat value={selected.quality.toFixed(6)} label={`quality (list: ${selected.publishedQuality.toFixed(4)})`} />
          </div>
        </div>
      </div>
      <DemoControls>
        <RecordCallout r={selected} maxDev={maxDev} />
        <DemoNote>
          Source: Bart de Smit, “ABC triples”, the 241 known triples with q &gt; 1.4 (list updated 2 March 2019; read from the Internet Archive copy of
          October 2023). Every row is multiplied out, checked for a + b = c and gcd(a, b) = 1, and its radical and quality recomputed; a test factors
          each number afresh.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function RecordCallout({ r, maxDev }: { r: RecordTriple; maxDev: number }) {
  const ratio = Number(r.c / r.rad);
  return (
    <DemoCallout tone="orange">
      #{r.rank}: c has {digitCount(r.c)} digits, yet the distinct primes of a, b and c multiply to only {shortBig(r.rad)}, about{' '}
      {ratio > 1e6 ? shortBig(r.c / r.rad) : grouped(ratio)} times smaller. Recomputed quality {r.quality.toFixed(4)}; across all 241 rows the recomputed
      qualities agree with the published four-decimal values to within {maxDev.toExponential(1)}.
    </DemoCallout>
  );
}
