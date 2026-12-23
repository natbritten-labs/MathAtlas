'use client';

import React, { useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { CATALOGUE, getEntry } from '@/lib/bsd/catalogue';
import { bsdTerms, lDataOf, nearestSquare } from '@/lib/bsd/formula';
import { taylorAtOne } from '@/lib/bsd/l-series';
import {
  AS_OF,
  LEVEL_LABEL,
  RANK_COLUMNS,
  STATEMENTS,
  STATEMENT_LABEL,
  curveKnowledge,
  formatDate,
  getCell,
  getEvent,
  levelAt,
  levelTally,
  yearStart,
  type Level,
  type RankColumn,
  type Statement,
} from '@/lib/bsd/status';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { num, useAfterMount } from '../LFunction/shared';
import { LEVEL_COLOUR, LEVEL_FILL, ProvedMark, SourceLink } from './shared';

/**
 * The map of what is proved: analytic rank (0, 1, 2, 3, 4 or more) against four statements (rank =
 * analytic rank, Sha finite, the p-part of the formula, the full formula), each cell coloured by how
 * much is proved on the date the reader drags to. A cell opens the theorems behind it with their
 * sources. Below the grid the catalogue curves sit in their rank's column; one opens what is known for
 * that curve, beside the analytic rank, leading coefficient and order of Sha computed live.
 */

const FIRST_YEAR = 1963;
const LAST_YEAR = 2026;
const SECONDS_PER_YEAR = 0.35;
const RANK_HEAD: Record<RankColumn, string> = { 0: '0', 1: '1', 2: '2', 3: '3', 4: '≥ 4' };
const SHORT: Record<Level, string> = { all: 'all curves', lean: 'all (Lean)', many: 'many', some: 'particular', open: 'open' };
const ROW_LABEL: Record<Statement, React.ReactNode> = {
  rank: <>rank = analytic rank</>,
  sha: <>Sha is finite</>,
  ppart: <>p-part of the formula</>,
  full: <>the full formula</>,
};

/** The last year shows the state on the date of record; earlier years show 1 January of that year. */
const dateOfYear = (year: number) => (year >= LAST_YEAR ? AS_OF : yearStart(year));
const columnOf = (rank: number): RankColumn => (rank >= 4 ? 4 : (rank as RankColumn));

function CellCard({ rank, statement, date }: { rank: RankColumn; statement: Statement; date: string }) {
  const c = getCell(rank, statement);
  const level = levelAt(c, date);
  const past = c.history.filter((h) => h.date <= date);
  const isNow = date === AS_OF;
  return (
    <div className="space-y-2 rounded-lg border border-slate-700 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">
          Analytic rank {RANK_HEAD[rank]}: {STATEMENT_LABEL[statement]}
        </span>
        <span
          className="rounded-full border px-2 py-0.5 text-[10px]"
          style={{ borderColor: LEVEL_COLOUR[level], color: LEVEL_COLOUR[level], borderStyle: level === 'open' ? 'dashed' : 'solid' }}
        >
          {LEVEL_LABEL[level]} {isNow ? '(as of December 2026)' : `(on ${formatDate(date)})`}
        </span>
      </div>
      {isNow && <p>{c.now}</p>}
      {past.length === 0 ? (
        <p className="text-muted-foreground">{isNow ? 'No theorem covers this cell.' : `Nothing proved for this cell by ${formatDate(date)}.`}</p>
      ) : (
        <ol className="space-y-2">
          {past.map((h) => (
            <li key={h.date + h.level} className="border-l-2 pl-2" style={{ borderColor: LEVEL_COLOUR[h.level] }}>
              <span className="font-mono text-xs text-muted-foreground">{h.date.slice(0, 4)}</span>{' '}
              <span style={{ color: LEVEL_COLOUR[h.level] }}>{LEVEL_LABEL[h.level]}</span>: {h.note}
              {h.eventIds.map((id) => {
                const e = getEvent(id);
                return (
                  <span key={id} className="mt-1 block text-xs text-muted-foreground">
                    {e.who}, {formatDate(e.date, e.precision)}. {e.sources.map((s, i) => (
                      <React.Fragment key={s.url}>
                        {i > 0 && '; '}
                        <SourceLink source={s} />
                      </React.Fragment>
                    ))}
                  </span>
                );
              })}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

interface Computed {
  r: number;
  lower: number[];
  leading: number;
  sha: number;
  square: number;
  distance: number;
}

function computeCurve(label: string): Computed {
  const entry = getEntry(label);
  const t = bsdTerms(entry);
  const lower = t.analyticRank > 0 ? taylorAtOne(lDataOf(entry), t.analyticRank - 1) : [];
  const ns = nearestSquare(t.shaAnalytic);
  return { r: t.analyticRank, lower, leading: t.leading, sha: t.shaAnalytic, square: ns.square, distance: ns.error };
}

function CurveCard({ label }: { label: string }) {
  const entry = getEntry(label);
  const known = curveKnowledge(entry);
  const computed = useAfterMount(() => computeCurve(label), label);
  return (
    <div className="space-y-2 rounded-lg border border-slate-700 p-3 text-sm">
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="font-semibold">{entry.label}</span>
        <span className="font-mono text-xs text-muted-foreground">{entry.equation}</span>
      </div>
      {known && (
        <ul className="space-y-1">
          <li>
            <ProvedMark proved={known.proved.rank} lean={known.lean?.rank} numerical={!known.proved.rank} /> · {known.rank}
          </li>
          <li>
            <ProvedMark proved={known.proved.sha} lean={known.lean?.sha} /> · {known.sha}
          </li>
          <li>
            <ProvedMark proved={known.proved.formula} numerical={!known.proved.formula} /> · {known.formula}
          </li>
        </ul>
      )}
      <div className="rounded border border-slate-800 bg-slate-950/50 p-2 font-mono text-xs" aria-live="polite">
        {computed === null ? (
          <span className="text-muted-foreground">computing L(E, s) at s = 1…</span>
        ) : (
          <div className="space-y-1">
            {computed.lower.map((v, k) => (
              <div key={k} style={{ color: INK.analytic }}>
                L<sup>({k})</sup>(E, 1)/{k}! ≈ {num(v, 3)} <span className="text-muted-foreground">(zero to rounding)</span>
              </div>
            ))}
            <div style={{ color: INK.analytic }}>
              L<sup>({computed.r})</sup>(E, 1)/{computed.r}! = {num(computed.leading, 10)}{' '}
              <span className="text-muted-foreground">so the analytic rank is {computed.r} (judged numerically)</span>
            </div>
            <div style={{ color: INK.sha }}>
              order of Sha from the formula = {num(computed.sha, 10)}{' '}
              <span className="text-muted-foreground">
                ({num(computed.distance, 2)} from {computed.square})
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function WhatIsProved() {
  const [year, setYear] = useState(LAST_YEAR);
  const [cellKey, setCellKey] = useState<{ rank: RankColumn; statement: Statement }>({ rank: 2, statement: 'sha' });
  const [curve, setCurve] = useState('389a1');
  const [playing, setPlaying] = useState(false);
  const clock = useRef(0);

  const date = dateOfYear(year);
  const tally = levelTally(date);

  useAnimationLoop((dt) => {
    clock.current += Math.min(dt, 0.1);
    if (clock.current < SECONDS_PER_YEAR) return;
    clock.current = 0;
    if (year >= LAST_YEAR) setPlaying(false);
    else setYear(year + 1);
  }, playing);

  const toggle = () => {
    if (!playing && year >= LAST_YEAR) setYear(FIRST_YEAR);
    clock.current = 0;
    setPlaying((p) => !p);
  };

  return (
    <DemoFrame>
      <div className="space-y-4 p-4" style={{ background: INK.background }}>
        <div className="overflow-x-auto">
          <div
            className="grid min-w-[340px] gap-1 text-[11px] sm:text-xs"
            style={{ gridTemplateColumns: 'minmax(84px, 1.3fr) repeat(5, minmax(0, 1fr))' }}
            role="grid"
            aria-label="What is proved, by analytic rank and statement"
          >
            <div className="self-end pb-1 text-slate-400">analytic rank →</div>
            {RANK_COLUMNS.map((r) => (
              <div key={r} className="pb-1 text-center font-mono text-sm text-slate-200" style={{ color: INK.analytic }}>
                {RANK_HEAD[r]}
              </div>
            ))}
            {STATEMENTS.map((s) => (
              <React.Fragment key={s}>
                <div className="flex items-center pr-1 leading-tight text-slate-300">{ROW_LABEL[s]}</div>
                {RANK_COLUMNS.map((r) => {
                  const level = levelAt(getCell(r, s), date);
                  const isSel = cellKey.rank === r && cellKey.statement === s;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setCellKey({ rank: r, statement: s })}
                      aria-pressed={isSel}
                      aria-label={`Analytic rank ${RANK_HEAD[r]}, ${STATEMENT_LABEL[s]}: ${LEVEL_LABEL[level]}`}
                      className={cn('min-h-[44px] rounded-md border px-0.5 text-center leading-tight text-slate-100 transition-colors', isSel && 'ring-2 ring-white')}
                      style={{ background: LEVEL_FILL[level], borderColor: LEVEL_COLOUR[level], borderStyle: level === 'open' ? 'dashed' : 'solid' }}
                    >
                      {SHORT[level]}
                    </button>
                  );
                })}
              </React.Fragment>
            ))}
            <div className="flex items-start pr-1 pt-2 leading-tight text-slate-400">catalogue curves</div>
            {RANK_COLUMNS.map((r) => (
              <div key={r} className="flex flex-col items-center gap-1 pt-2">
                {CATALOGUE.filter((e) => columnOf(e.rank) === r).map((e) => (
                  <button
                    key={e.label}
                    type="button"
                    onClick={() => setCurve(e.label)}
                    aria-pressed={curve === e.label}
                    className={cn(
                      'w-full truncate rounded border px-0.5 py-0.5 font-mono text-[10px] text-slate-200',
                      curve === e.label ? 'border-amber-400 bg-amber-400/20' : 'border-slate-700 hover:border-slate-500',
                    )}
                    title={e.name}
                  >
                    {e.label}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          <CellCard rank={cellKey.rank} statement={cellKey.statement} date={date} />
          <CurveCard label={curve} />
        </div>
      </div>
      <DemoControls>
        <LabeledSlider
          label="Date"
          value={year}
          min={FIRST_YEAR}
          max={LAST_YEAR}
          displayValue={year >= LAST_YEAR ? 'December 2026' : `1 January ${year}`}
          onValueChange={(v) => {
            setPlaying(false);
            setYear(v);
          }}
        />
        <SimButtons
          running={playing}
          onToggle={toggle}
          onStep={() => setYear((y) => Math.min(LAST_YEAR, y + 1))}
          onReset={() => {
            setPlaying(false);
            setYear(LAST_YEAR);
          }}
          resetLabel="Today"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <DemoStat value={tally.all} label="cells proved for all curves" tone="emerald" />
          <DemoStat value={tally.lean} label="cells with a Lean proof, not yet refereed" tone="violet" />
          <DemoStat value={tally.many} label="cells proved for many curves" tone="cyan" />
          <DemoStat value={tally.some} label="cells known for particular curves" tone="amber" />
          <DemoStat value={tally.open} label="cells open" />
        </div>
        <Legend>
          <Key colour={LEVEL_COLOUR.all}>proved for every curve</Key>
          <Key colour={LEVEL_COLOUR.lean}>Lean proof for every curve, not yet refereed</Key>
          <Key colour={LEVEL_COLOUR.many}>proved for many curves (infinitely many, or a large range)</Key>
          <Key colour={LEVEL_COLOUR.some}>known for particular curves</Key>
          <Key colour={LEVEL_COLOUR.open} dashed>
            open
          </Key>
        </Legend>
        <DemoNote>
          The grid shows the state on 1 January of the chosen year, and on 23 December 2026 at the right end. The curve readouts are computed live from point
          counts; an order of vanishing found this way is numerical (the lower Taylor coefficients come out at the size of rounding), and the order of Sha is the one
          the formula predicts. What each curve has proved is stated beside it.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
