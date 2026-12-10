'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { OptionGroup } from '@/components/shared/DemoControls';
import { type KnotRecord, knotsTo10, knotsTo12 } from '@/lib/knots/table';
import { INK } from '../shared/palette';
import { Knot } from '../shared/Knot';

/**
 * The status board, as of December 2026. Proved results are emerald; open problems and claims not
 * yet refereed are violet, the module's colour for anything unverified. Two cards count, live from
 * the bundled table, the knots whose unknotting number or four-genus KnotInfo gives only as a range.
 */

type Status = 'proved' | 'unrefereed' | 'open';
const STATUS_LABEL: Record<Status, string> = { proved: 'Proved', unrefereed: 'Claimed, not yet refereed', open: 'Open' };
const STATUS_INK: Record<Status, string> = { proved: INK.positive, unrefereed: INK.open, open: INK.open };

interface Item {
  id: string;
  topic: string;
  title: string;
  year: number;
  date: string;
  status: Status;
  source: string;
  body: (t: TableCounts) => React.ReactNode;
}

interface TableCounts {
  total: number;
  uRange: number;
  gRange: number;
}

const ITEMS: Item[] = [
  {
    id: 'np',
    topic: 'Unknot recognition',
    title: 'Recognising the unknot is in NP',
    year: 1999,
    date: '1999',
    status: 'proved',
    source: 'Hass, Lagarias and Pippenger, Journal of the ACM 46 (1999)',
    body: () => <>Every unknot diagram has a proof of unknottedness, a disc it bounds, that can be checked in time polynomial in the number of crossings.</>,
  },
  {
    id: 'conp',
    topic: 'Unknot recognition',
    title: 'Recognising knottedness is in NP too (so the unknot is in co-NP)',
    year: 2021,
    date: '2014, 2021',
    status: 'proved',
    source: 'Kuperberg, Advances in Mathematics 256 (2014), assuming GRH; Lackenby, Advances in Mathematics 387 (2021), unconditionally',
    body: () => (
      <>
        Ian Agol announced a proof in 2002 but did not publish it. Greg Kuperberg proved it assuming the generalised Riemann hypothesis; Marc Lackenby removed the
        assumption. So the problem is in NP and co-NP, which suggests it is not NP-complete.
      </>
    ),
  },
  {
    id: 'quasi',
    topic: 'Unknot recognition',
    title: 'A quasi-polynomial algorithm for the unknot',
    year: 2021,
    date: 'February 2021',
    status: 'unrefereed',
    source: 'Lackenby, announced February 2021; first part of the write-up posted November 2026, without the quasi-polynomial bound',
    body: () => (
      <>
        An algorithm running in quasi-polynomial time, between polynomial and exponential, was announced. Without a written proof it cannot be checked, so it
        is not counted as known. No polynomial-time algorithm is known.
      </>
    ),
  },
  {
    id: 'jones',
    topic: 'Detection',
    title: 'Does the Jones polynomial detect the unknot?',
    year: 2021,
    date: 'checked to 2021',
    status: 'open',
    source: 'A question of Jones; Tuzun and Sikora, arXiv 2003.06724',
    body: () => <>No knotted knot with V(t) = 1 is known. Tuzun and Sikora checked every knot with up to 24 crossings; no verified search goes further.</>,
  },
  {
    id: 'khovanov',
    topic: 'Detection',
    title: 'Khovanov homology detects the unknot',
    year: 2011,
    date: '2011',
    status: 'proved',
    source: 'Kronheimer and Mrowka, “Khovanov homology is an unknot-detector”, Publications Mathématiques de l’IHÉS 113 (2011)',
    body: () => <>Khovanov homology refines the Jones polynomial, and unlike the polynomial it is known to tell the unknot from every other knot.</>,
  },
  {
    id: 'floer',
    topic: 'Detection',
    title: 'Knot Floer homology detects the genus and fibredness',
    year: 2007,
    date: '2004, 2007',
    status: 'proved',
    source: 'Ozsváth and Szabó (2004); Ni (2007)',
    body: () => <>Knot Floer homology refines the Alexander polynomial. It reads off the genus exactly, so it detects the unknot, and it detects whether a knot is fibred.</>,
  },
  {
    id: 'ribbon',
    topic: 'Four dimensions',
    title: 'The slice-ribbon conjecture',
    year: 1962,
    date: 'since 1962',
    status: 'open',
    source: 'Fox (1962)',
    body: () => <>Every ribbon knot is slice. The conjecture says every slice knot is ribbon. It has been proved for some families but not in general.</>,
  },
  {
    id: 'oliveira',
    topic: 'Four dimensions',
    title: 'A potential counterexample to slice-ribbon',
    year: 2026,
    date: '24 March 2026',
    status: 'unrefereed',
    source: 'Oliveira-Smith, arXiv 2603.23717',
    body: () => (
      <>
        Claims that an 18-crossing knot, 18nh00000601, is slice. It is not known to be ribbon, so if the claim holds it is a candidate counterexample, not a
        disproof.
      </>
    ),
  },
  {
    id: 'conway',
    topic: 'Four dimensions',
    title: 'The Conway knot is not slice',
    year: 2020,
    date: 'March 2020',
    status: 'proved',
    source: 'Piccirillo, Annals of Mathematics 191 (2020)',
    body: () => (
      <>
        Settled the last knot under 13 crossings whose sliceness was unknown. Its mutant, <Knot name="11n_42" />, is slice.
      </>
    ),
  },
  {
    id: 'additive',
    topic: 'Unknotting',
    title: 'Unknotting number is not additive',
    year: 2025,
    date: '30 June 2025',
    status: 'proved',
    source: 'Brittenham and Hermiller, Annals of Mathematics 204 (2026) 795–817 (arXiv 2506.24088); follow-up arXiv 2601.18757 (January 2026)',
    body: () => (
      <>
        <Knot name="7_1" /> has unknotting number 3, but <Knot name="7_1" /> joined to its mirror image can be unknotted with 5 changes, not 6. The exact value for
        the sum is still open.
      </>
    ),
  },
  {
    id: 'ranges',
    topic: 'Unknotting',
    title: 'Unknotting numbers still unknown in the table',
    year: 2026,
    date: 'December 2026',
    status: 'open',
    source: 'KnotInfo (Livingston and Moore), counted live from this page’s table',
    body: (t) => (
      <>
        Of the {t.total} prime knots up to {t.total > 300 ? 12 : 10} crossings, KnotInfo gives only a range for the unknotting number of {t.uRange}
        {t.gRange ? <>, and for the smooth four-genus of {t.gRange}</> : <>; every smooth four-genus among them is known</>}. Applebaum and others (arXiv 2409.09032, 2024) used reinforcement learning to search for unknotting sequences, but their results
        assumed additivity, which Brittenham and Hermiller showed can fail.
      </>
    ),
  },
  {
    id: 'tab',
    topic: 'Tabulation',
    title: 'Every prime knot with up to 20 crossings is listed',
    year: 2025,
    date: '1998, 2020, 2025',
    status: 'proved',
    source: 'Hoste, Thistlethwaite and Weeks (1998); Burton, SoCG 2020; Thistlethwaite, Algebraic and Geometric Topology 25 (2025)',
    body: () => (
      <>
        1,701,935 knots up to 16 crossings, then 352,152,252 up to 19, then 1,847,319,428 with exactly 20, of which all but 921 are hyperbolic. Burton matched the
        20-crossing count independently.
      </>
    ),
  },
  {
    id: 'theta',
    topic: 'Invariants',
    title: 'Θ, a strong invariant computable in polynomial time',
    year: 2025,
    date: 'September 2025',
    status: 'unrefereed',
    source: 'Bar-Natan and van der Veen, arXiv 2509.18456; Quanta Magazine, 22 April 2026',
    body: () => <>Reported to separate more knots up to 15 crossings than hyperbolic volume, HOMFLY-PT and Khovanov homology combined.</>,
  },
  {
    id: 'burau',
    topic: 'Invariants',
    title: 'The Burau representation of the four-strand braid group is faithful',
    year: 2026,
    date: 'July 2026',
    status: 'unrefereed',
    source: 'Bharathram, Birman and Brendle, arXiv 2607.05283',
    body: () => (
      <>
        Claims that this matrix representation of braids on four strands loses no information. It was already known to be unfaithful for five or more strands
        (Bigelow, 1999, and earlier work for more strands).
      </>
    ),
  },
];

type Filter = 'all' | Status;
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'proved', label: 'Proved' },
  { value: 'unrefereed', label: 'Not yet refereed' },
  { value: 'open', label: 'Open' },
];

const TL = { w: 360, h: 46, lo: 1960, hi: 2027, pad: 10 };
const tx = (year: number) => TL.pad + ((year - TL.lo) / (TL.hi - TL.lo)) * (TL.w - 2 * TL.pad);

export function StatusBoard() {
  const [filter, setFilter] = useState<Filter>('all');
  const [lit, setLit] = useState<string | null>(null);
  const [table, setTable] = useState<KnotRecord[]>(() => knotsTo10());

  useEffect(() => {
    let live = true;
    knotsTo12().then((t) => live && setTable(t));
    return () => {
      live = false;
    };
  }, []);

  const counts = useMemo<TableCounts>(() => {
    const knots = table.filter((k) => k.crossings > 0);
    return {
      total: knots.length,
      uRange: knots.filter((k) => Array.isArray(k.unknotting)).length,
      gRange: knots.filter((k) => Array.isArray(k.fourGenus)).length,
    };
  }, [table]);

  const shown = ITEMS.filter((i) => filter === 'all' || i.status === filter).sort((a, b) => b.year - a.year);
  const tally = (s: Status) => ITEMS.filter((i) => i.status === s).length;

  // Stack timeline dots that share a year.
  const rowOf = new Map<string, number>();
  const used = new Map<number, number>();
  for (const i of [...ITEMS].sort((a, b) => a.year - b.year)) {
    const r = used.get(i.year) ?? 0;
    used.set(i.year, r + 1);
    rowOf.set(i.id, r);
  }

  return (
    <div className="space-y-3 rounded-xl border border-border/60 bg-card/40 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <OptionGroup aria-label="Status" options={FILTERS} value={filter} onValueChange={setFilter} />
        <div className="text-[11px] text-muted-foreground">
          <span style={{ color: INK.positive }}>{tally('proved')} proved</span> ·{' '}
          <span style={{ color: INK.open }}>
            {tally('unrefereed')} not yet refereed · {tally('open')} open
          </span>{' '}
          · as of December 2026
        </div>
      </div>
      <svg viewBox={`0 0 ${TL.w} ${TL.h}`} className="w-full" role="img" aria-label="Timeline of the items on the board">
        <line x1={TL.pad} x2={TL.w - TL.pad} y1={TL.h - 14} y2={TL.h - 14} stroke={INK.grid} />
        {[1960, 1980, 2000, 2020].map((y) => (
          <text key={y} x={tx(y)} y={TL.h - 3} fontSize={8} fill={INK.dim} textAnchor="middle">
            {y}
          </text>
        ))}
        {ITEMS.map((i) => {
          const on = filter === 'all' || i.status === filter;
          return (
            <circle
              key={i.id}
              cx={tx(i.year)}
              cy={TL.h - 19 - 6 * rowOf.get(i.id)!}
              r={lit === i.id ? 4 : 2.8}
              fill={i.status === 'open' ? 'none' : STATUS_INK[i.status]}
              stroke={STATUS_INK[i.status]}
              strokeWidth={1.3}
              opacity={on ? 1 : 0.2}
              onMouseEnter={() => setLit(i.id)}
              onMouseLeave={() => setLit(null)}
              onClick={() => {
                setFilter('all');
                setLit(i.id);
                document.getElementById(`status-${i.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
              }}
              style={{ cursor: 'pointer' }}
            >
              <title>{`${i.date}: ${i.title}`}</title>
            </circle>
          );
        })}
      </svg>
      <div className="grid gap-2 md:grid-cols-2">
        {shown.map((i) => (
          <div
            key={i.id}
            id={`status-${i.id}`}
            onMouseEnter={() => setLit(i.id)}
            onMouseLeave={() => setLit(null)}
            className="rounded-lg border p-3 text-xs transition-colors"
            style={{ borderColor: lit === i.id ? STATUS_INK[i.status] : 'rgba(148, 163, 184, 0.25)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{i.topic}</span>
              <span
                className="rounded-full border px-2 py-0.5 text-[10px] font-medium"
                style={{
                  color: i.status === 'open' ? STATUS_INK[i.status] : '#0a0a1a',
                  background: i.status === 'open' ? 'transparent' : STATUS_INK[i.status],
                  borderColor: STATUS_INK[i.status],
                }}
              >
                {STATUS_LABEL[i.status]}
              </span>
            </div>
            <div className="mt-1 text-sm font-semibold text-foreground">{i.title}</div>
            <div className="mt-1 leading-relaxed text-muted-foreground">{i.body(counts)}</div>
            <div className="mt-2 text-[11px]" style={{ color: INK.data }}>
              {i.date} · {i.source}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
