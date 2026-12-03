'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import type { AccentColor } from '@/components/shared/ModulePageLayout';
import { getQftPageInfo } from '@/lib/quantum-field-theory-config';
import {
  SCOREBOARD,
  formatQuoted,
  precisionOf,
  pullOf,
  statusCounts,
  yearOf,
  type PrecisionTest,
  type Sector,
  type TestStatus,
} from '@/lib/qft/state-of-play';
import { INK } from '../shared/canvas';
import { fixed, sig } from '../Vacuum/plot';
import { SourceList, tenTo } from './shared';

/**
 * The scoreboard: every entry is sourced data from lib/qft/state-of-play.ts,
 * and the pull and the relative precision are computed from the stored
 * numbers. Nothing here is simulated.
 */

const STATUS: Record<TestStatus, { name: string; colour: string; tone: AccentColor; meaning: string }> = {
  agreement: { name: 'Agreement', colour: INK.exact, tone: 'emerald', meaning: 'within two standard deviations' },
  tension: { name: 'Tension', colour: '#fbbf24', tone: 'amber', meaning: 'two or more standard deviations, unexplained' },
  open: { name: 'Open', colour: '#fb923c', tone: 'orange', meaning: 'the inputs or the experiments disagree among themselves' },
  resolved: { name: 'Resolved', colour: INK.ir, tone: 'teal', meaning: 'a reported discrepancy that went away' },
  input: { name: 'Input', colour: INK.open, tone: 'indigo', meaning: 'measured, not predicted' },
};
const STATUS_ORDER: TestStatus[] = ['agreement', 'tension', 'open', 'resolved', 'input'];

const SECTOR_NAMES: Record<Sector, string> = {
  qed: 'QED and atoms',
  electroweak: 'Electroweak',
  qcd: 'QCD',
  flavour: 'Flavour',
};

const SECTOR_OPTIONS: { value: Sector | 'all'; label: string }[] = [
  { value: 'all', label: 'All sectors' },
  ...(Object.keys(SECTOR_NAMES) as Sector[]).map((s) => ({ value: s, label: SECTOR_NAMES[s] })),
];
const STATUS_OPTIONS: { value: TestStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'Any status' },
  ...STATUS_ORDER.map((s) => ({ value: s, label: STATUS[s].name })),
];

/** The pull axis runs from −6.5σ to +6.5σ; anything beyond is pinned to the edge with an arrow. */
const PULL_EDGE = 6.5;
/** The precision axis: log₁₀ from −13 to 0. */
const PRECISION_DECADES = 13;

const pullLeft = (pull: number) => ((Math.max(-PULL_EDGE, Math.min(PULL_EDGE, pull)) + PULL_EDGE) / (2 * PULL_EDGE)) * 100;
const precisionLeft = (p: number) => Math.max(0, Math.min(100, ((Math.log10(p) + PRECISION_DECADES) / PRECISION_DECADES) * 100));

function signed(pull: number): string {
  return `${pull > 0 ? '+' : ''}${fixed(pull, 1)}σ`;
}

/** 1.4 × 10⁻¹⁰, or a percentage once it is large enough to read as one. */
function precisionText(p: number): string {
  return p >= 1e-3 ? `${sig(p * 100, 2)}%` : sig(p, 2);
}

function PullTrack({ pull, colour }: { pull: number | null; colour: string }) {
  return (
    <div className="relative h-7 min-w-0 rounded" style={{ background: 'rgba(148, 163, 184, 0.07)' }}>
      {/* ±2σ and ±1σ bands, and the centre line. */}
      <div className="absolute inset-y-0" style={{ left: `${pullLeft(-2)}%`, width: `${pullLeft(2) - pullLeft(-2)}%`, background: 'rgba(52, 211, 153, 0.08)' }} />
      <div className="absolute inset-y-0" style={{ left: `${pullLeft(-1)}%`, width: `${pullLeft(1) - pullLeft(-1)}%`, background: 'rgba(52, 211, 153, 0.1)' }} />
      {[-6, -4, -2, 0, 2, 4, 6].map((t) => (
        <div key={t} className="absolute inset-y-0 w-px" style={{ left: `${pullLeft(t)}%`, background: t === 0 ? INK.axis : INK.grid }} />
      ))}
      {pull === null ? (
        <span className="absolute inset-0 flex items-center justify-center text-[11px]" style={{ color: INK.dim }}>
          an input: no prediction to compare
        </span>
      ) : (
        <>
          <div
            className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ left: `${pullLeft(pull)}%`, background: colour, boxShadow: `0 0 0 3px ${INK.background}` }}
          />
          <span
            className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap font-mono text-[11px] tabular-nums"
            style={
              pull > 0
                ? { right: `${100 - pullLeft(pull) + 4}%`, color: colour }
                : { left: `${pullLeft(pull) + 4}%`, color: colour }
            }
          >
            {Math.abs(pull) > PULL_EDGE ? (pull > 0 ? `${signed(pull)} →` : `← ${signed(pull)}`) : signed(pull)}
          </span>
        </>
      )}
    </div>
  );
}

function PrecisionTrack({ precision }: { precision: number }) {
  return (
    <div className="min-w-0">
      <div className="relative h-7 rounded" style={{ background: 'rgba(148, 163, 184, 0.07)' }}>
        {[-12, -9, -6, -3].map((t) => (
          <div key={t} className="absolute inset-y-0 w-px" style={{ left: `${precisionLeft(10 ** t)}%`, background: INK.grid }} />
        ))}
        <div className="absolute inset-y-2 left-0 rounded-r" style={{ width: `${precisionLeft(precision)}%`, background: 'rgba(232, 121, 249, 0.25)' }} />
        <div
          className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ left: `${precisionLeft(precision)}%`, background: INK.uv }}
        />
      </div>
    </div>
  );
}

function AxisHeader() {
  return (
    <div
      className="grid grid-cols-[minmax(0,1fr)_5.5rem] gap-x-3 px-3 pb-1 pt-3 text-[10px] sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_8rem]"
      style={{ color: INK.dim }}
      aria-hidden="true"
    >
      <div className="hidden sm:block" />
      <div className="relative h-8">
        <span className="absolute left-0 top-0">measurement below theory</span>
        <span className="absolute right-0 top-0">above</span>
        {[-6, -4, -2, 0, 2, 4, 6].map((t) => (
          <span key={t} className="absolute bottom-0 -translate-x-1/2 font-mono" style={{ left: `${pullLeft(t)}%` }}>
            {t === 0 ? '0' : `${t > 0 ? '+' : '−'}${Math.abs(t)}σ`}
          </span>
        ))}
      </div>
      <div className="relative h-8">
        <span className="absolute left-0 top-0">relative precision</span>
        <span className="absolute bottom-0 left-0 font-mono">{tenTo(-13)}</span>
        <span className="absolute bottom-0 right-0 font-mono">1</span>
      </div>
    </div>
  );
}

function Row({ test, open, onToggle }: { test: PrecisionTest; open: boolean; onToggle: () => void }) {
  const pull = pullOf(test);
  const precision = precisionOf(test);
  const status = STATUS[test.status];
  return (
    <li className="border-t" style={{ borderColor: INK.grid }}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="grid w-full grid-cols-[minmax(0,1fr)_5.5rem] items-center gap-x-3 gap-y-1 px-3 py-2 text-left transition-colors hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-400 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_8rem]"
        style={open ? { background: 'rgba(167, 139, 250, 0.1)' } : undefined}
      >
        <span className="col-span-2 flex items-center gap-2 sm:col-span-1">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: status.colour }} aria-hidden="true" />
          <span className="min-w-0 text-sm leading-tight" style={{ color: INK.text }}>
            {test.name}
            <span className="ml-2 whitespace-nowrap text-[11px]" style={{ color: status.colour }}>
              {status.name.toLowerCase()}
            </span>
          </span>
        </span>
        <PullTrack pull={pull} colour={status.colour} />
        <span className="flex min-w-0 flex-col">
          <PrecisionTrack precision={precision} />
          <span className="truncate font-mono text-[10px] tabular-nums" style={{ color: INK.dim }}>
            {precisionText(precision)}
          </span>
        </span>
      </button>
      {open && <Detail test={test} />}
    </li>
  );
}

function Detail({ test }: { test: PrecisionTest }) {
  const pull = pullOf(test);
  const status = STATUS[test.status];
  const lesson = test.lesson ? getQftPageInfo(test.lesson) : undefined;
  const unit = test.unit ? ` ${test.unit}` : '';
  return (
    <div className="space-y-3 px-3 pb-4 pt-1" style={{ background: 'rgba(167, 139, 250, 0.06)' }}>
      <div className="grid gap-3 sm:grid-cols-2">
        {test.theory && (
          <div>
            <div className="text-[11px] uppercase tracking-wide" style={{ color: INK.exact }}>
              Theory ({test.theory.year})
            </div>
            <div className="font-mono text-base font-semibold tabular-nums" style={{ color: INK.exact }}>
              {formatQuoted(test.theory)}
              {unit}
            </div>
            <div className="mt-0.5 text-xs" style={{ color: INK.dim }}>
              {test.theory.how}
            </div>
          </div>
        )}
        <div>
          <div className="text-[11px] uppercase tracking-wide" style={{ color: INK.sampled }}>
            Measured ({test.measured.year})
          </div>
          <div className="font-mono text-base font-semibold tabular-nums" style={{ color: INK.sampled }}>
            {formatQuoted(test.measured)}
            {unit}
          </div>
          <div className="mt-0.5 text-xs" style={{ color: INK.dim }}>
            {test.measured.how}
          </div>
        </div>
      </div>
      <p className="text-xs" style={{ color: INK.text }}>
        <span style={{ color: status.colour }}>
          {status.name}
          {pull !== null && <>: measurement minus theory is {signed(pull)}</>}
        </span>
        {pull !== null && <>, with the two uncertainties combined in quadrature. </>}
        {pull === null && <>. </>}
        The comparison is sharp to {precisionText(precisionOf(test))} of the quantity.
      </p>
      <p className="text-sm" style={{ color: INK.text }}>
        {test.context}
      </p>
      {test.note && (
        <p className="border-l-2 pl-3 text-xs" style={{ borderColor: status.colour, color: INK.dim }}>
          {test.note}
        </p>
      )}
      {lesson && (
        <p className="text-xs" style={{ color: INK.dim }}>
          See also:{' '}
          <Link href={`/quantum-field-theory/${lesson.slug}`} className="text-violet-300 underline underline-offset-2">
            {lesson.title}
          </Link>
        </p>
      )}
      <div className="[&_a:hover]:text-slate-100 [&_span]:text-slate-200" style={{ color: INK.dim }}>
        <SourceList sources={test.sources} />
      </div>
    </div>
  );
}

export function TheoryAgainstExperiment() {
  const [sector, setSector] = useState<Sector | 'all'>('all');
  const [status, setStatus] = useState<TestStatus | 'all'>('all');
  const [openId, setOpenId] = useState<string | null>('muon-g2');

  const shown = SCOREBOARD.filter((t) => (sector === 'all' || t.sector === sector) && (status === 'all' || t.status === status));
  const counts = statusCounts();
  const sharpest = SCOREBOARD.reduce((a, b) => (precisionOf(a) < precisionOf(b) ? a : b));
  const largestTension = Math.max(...SCOREBOARD.filter((t) => t.status === 'tension').map((t) => Math.abs(pullOf(t) ?? 0)));
  const latest = Math.max(...SCOREBOARD.map(yearOf));

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <AxisHeader />
        {shown.length === 0 ? (
          <p className="px-3 py-8 text-center text-sm" style={{ color: INK.dim }}>
            No entry has that combination of sector and status.
          </p>
        ) : (
          <ul>
            {shown.map((test) => (
              <Row key={test.id} test={test} open={openId === test.id} onToggle={() => setOpenId(openId === test.id ? null : test.id)} />
            ))}
          </ul>
        )}
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Sector:</span>
          <OptionGroup aria-label="Filter by sector" options={SECTOR_OPTIONS} value={sector} onValueChange={setSector} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Status:</span>
          <OptionGroup aria-label="Filter by status" options={STATUS_OPTIONS} value={status} onValueChange={setStatus} />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {STATUS_ORDER.map((s) => (
            <DemoStat key={s} value={counts[s]} label={`${STATUS[s].name.toLowerCase()}: ${STATUS[s].meaning}`} tone={STATUS[s].tone} />
          ))}
        </div>

        <DemoCallout tone="violet">
          Of {SCOREBOARD.length} comparisons, {counts.agreement} agree within two standard deviations, the sharpest (
          {sharpest.name.toLowerCase()}) to {precisionText(precisionOf(sharpest))}. The {counts.tension} marked as
          tensions reach at most {fixed(largestTension, 1)}σ, short of the five that particle physics asks of a
          discovery, and the {counts.open} marked open are disagreements between measurements, not between measurement
          and theory. As of November 2026 there is no confirmed disagreement with the Standard Model in any laboratory
          experiment in particle physics. There is, all the same, clear evidence that it is incomplete: neutrinos have
          masses, most of the matter in the universe is dark, matter outnumbers antimatter, and gravity is not in it.
        </DemoCallout>

        <DemoNote>
          Tap a row for its numbers and sources. The pull is (measurement − theory) divided by the two uncertainties
          combined in quadrature; the shaded bands are one and two standard deviations, and a marker with an arrow lies
          beyond the end of the axis. The fuchsia bar is the relative precision of the comparison, the combined
          uncertainty over the size of the quantity, on a logarithmic axis: further left is sharper. In an open row,
          emerald is the prediction and lime the measurement. “Theory” in the two proton-radius rows means quantum
          electrodynamics applied to a second measurement, so those rows test the theory’s consistency. The electron
          rows are computed from the same data as the Gauge Symmetry lesson. Values are the latest published as of 22
          November 2026 (the most recent is from {latest}); two of the flavour averages are preliminary.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
