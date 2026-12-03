'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { getEntry } from '@/lib/bsd/catalogue';
import { bsdTerms } from '@/lib/bsd/formula';
import { fitLine, HEURISTIC_RANK_CEILING, RANK_RECORDS } from '@/lib/bsd/rank-statistics';
import { INK, MONO, disc, label, makePlot, pointerPos, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { RANK_COLOUR, RANK_LADDER, grouped, type LadderId } from '../Experiment/shared';
import { num, useAfterMount } from '../LFunction/shared';

/**
 * The smallest conductor known for each rank 0 … 4, on a log axis, with each curve's analytic rank
 * and leading Taylor coefficient computed live; and the record ranks with the Park–Poonen–Voight–Wood
 * heuristic ceiling.
 */

type Tab = 'ladder' | 'records';

export function RecordRanks() {
  const [tab, setTab] = useState<Tab>('ladder');
  return (
    <DemoFrame>
      <div className="flex flex-wrap gap-2 border-b p-3">
        <OptionGroup
          aria-label="View"
          options={[
            { value: 'ladder', label: 'Smallest conductors' },
            { value: 'records', label: 'Record ranks' },
          ]}
          value={tab}
          onValueChange={setTab}
        />
      </div>
      {tab === 'ladder' ? <LadderPanel /> : <RecordsPanel />}
    </DemoFrame>
  );
}

// ---------------------------------------------------------------------------
// Smallest conductors
// ---------------------------------------------------------------------------

const LADDER = RANK_LADDER.map((id) => {
  const e = getEntry(id);
  return { id, rank: e.rank, conductor: e.conductor, logN: Math.log10(e.conductor) };
});
const GUIDE = fitLine(LADDER.map((c) => ({ x: c.rank, y: c.logN })));
const TOP = LADDER.reduce((a, b) => (b.rank > a.rank ? b : a));
const R_MAX = 7;
const LOG_MAX = 9;

function LadderPanel() {
  const [selected, setSelected] = useState<LadderId>('5077a1');
  const entry = getEntry(selected);
  const terms = useAfterMount(() => bsdTerms(entry), selected);

  return (
    <>
      <LadderCanvas selected={selected} onPick={setSelected} />
      <DemoControls>
        <OptionGroup
          aria-label="Curve"
          options={RANK_LADDER.map((id) => ({ value: id, label: `${id} (rank ${getEntry(id).rank})` }))}
          value={selected}
          onValueChange={setSelected}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={grouped(entry.conductor)} label="conductor" tone="amber" />
          <DemoStat value={String(entry.generators.length)} label="independent points known (generators)" tone="emerald" />
          <DemoStat value={terms ? String(terms.analyticRank) : '…'} label="order of vanishing of L(E, s) at s = 1, computed" tone="fuchsia" />
          <DemoStat
            value={terms ? num(terms.leading, 10) : '…'}
            label={`L^(${entry.rank})(E, 1)/${entry.rank}!, computed${entry.ref?.special !== undefined ? ` (LMFDB ${num(entry.ref.special, 10)})` : ''}`}
            tone="fuchsia"
          />
        </div>
        <DemoCallout tone="amber">
          <div className="relative overflow-x-auto">
            <span className="font-mono">{entry.equation}</span>
          </div>
          <div className="mt-1 text-xs">
            {terms === null
              ? 'Computing the L-function from point counts…'
              : terms.analyticRank === entry.rank
                ? `The ${entry.generators.length} known independent points and the order of vanishing, ${terms.analyticRank}, agree, as the conjecture predicts. `
                : `The order of vanishing found numerically, ${terms.analyticRank}, differs from the ${entry.rank} known points. `}
            {entry.rank <= 1
              ? 'For rank 0 or 1 this agreement is a theorem (Gross–Zagier and Kolyvagin).'
              : 'For rank 2 or more no theorem links the two: here the lower Taylor coefficients are seen to vanish to about 10⁻¹⁰, numerically, and for a few curves (389a1, 5077a1) the exact order of vanishing has been proved separately.'}
          </div>
        </DemoCallout>
        <Legend>
          <Key colour={INK.curve}>smallest known conductor for each rank</Key>
          <Key colour={INK.muted} dashed>
            straight-line guide through them, extended
          </Key>
        </Legend>
        <DemoNote>
          The conductor measures how complicated a curve is (it is built from the primes where the curve goes bad), on a log scale here. Each
          step up in rank has cost a much larger conductor; for rank 5 and beyond, the smallest conductor is not known, so the dashed guide is a
          picture of the trend, not a prediction. Click a dot to choose its curve.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function LadderCanvas({ selected, onPick }: { selected: LadderId; onPick: (id: LadderId) => void }) {
  const plotFor = (width: number, height: number) =>
    makePlot(width, height, [-0.4, R_MAX + 0.4], [0, LOG_MAX], { left: 52, right: 16, top: 16, bottom: 40 });

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = plotFor(width, height);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let e = 0; e <= LOG_MAX; e += 1) {
        ctx.beginPath();
        ctx.moveTo(plot.left, plot.y(e));
        ctx.lineTo(plot.left + plot.width, plot.y(e));
        ctx.stroke();
        if (e % 2 === 1 || e === 0) label(ctx, e === 0 ? '1' : `10^${e}`, plot.left - 6, plot.y(e), INK.dim, 'right', MONO);
      }
      for (let r = 0; r <= R_MAX; r++) label(ctx, String(r), plot.x(r), plot.top + plot.height + 12, r <= 4 ? INK.text : INK.dim, 'center', MONO);
      label(ctx, 'rank', plot.left + plot.width / 2, plot.top + plot.height + 30, INK.dim, 'center');
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(plot.left, plot.top, plot.width, plot.height);
      label(ctx, 'conductor', plot.left + 6, plot.top + 10, INK.dim);

      // The unknown region.
      ctx.fillStyle = 'rgba(148, 163, 184, 0.06)';
      ctx.fillRect(plot.x(4.5), plot.top, plot.x(R_MAX + 0.4) - plot.x(4.5), plot.height);
      if (GUIDE) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(plot.left, plot.top, plot.width, plot.height);
        ctx.clip();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = INK.muted;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(plot.x(0), plot.y(GUIDE.intercept));
        ctx.lineTo(plot.x(R_MAX + 0.4), plot.y(GUIDE.intercept + GUIDE.slope * (R_MAX + 0.4)));
        ctx.stroke();
        ctx.restore();
        label(ctx, 'smallest conductor for higher ranks is unknown', plot.x(4.6), plot.top + 28, INK.muted, 'left');
      }
      for (const c of LADDER) {
        const px = plot.x(c.rank);
        const py = plot.y(c.logN);
        disc(ctx, px, py, c.id === selected ? 7 : 5.5, RANK_COLOUR[c.rank]);
        if (c.id === selected) {
          ctx.strokeStyle = INK.handle;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(px, py, 11, 0, 2 * Math.PI);
          ctx.stroke();
        }
        label(ctx, `${c.id}: ${grouped(c.conductor)}`, px + 10, py - 12, c.id === selected ? INK.text : INK.dim, 'left', MONO);
      }
    },
    [selected],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const rect = e.currentTarget.getBoundingClientRect();
    const plot = plotFor(rect.width, rect.height);
    let best: LadderId | null = null;
    let bestDist = 22;
    for (const c of LADDER) {
      const d = Math.hypot(plot.x(c.rank) - px, plot.y(c.logN) - py);
      if (d < bestDist) {
        bestDist = d;
        best = c.id;
      }
    }
    if (best) onPick(best);
  };

  return (
    <canvas
      ref={ref}
      onPointerDown={pick}
      className="h-[360px] w-full cursor-pointer"
      aria-label="The smallest known conductor for ranks 0 to 4 on a logarithmic axis, with a dashed guide into the region where the smallest conductor is unknown"
    />
  );
}

// ---------------------------------------------------------------------------
// Record ranks
// ---------------------------------------------------------------------------

const YEAR_MIN = 2000;
const YEAR_MAX = 2030;

function RecordsPanel() {
  const [showHeuristic, setShowHeuristic] = useState(true);
  const [showLadder, setShowLadder] = useState(true);
  const [selected, setSelected] = useState(RANK_RECORDS.length - 1);
  const record = RANK_RECORDS[selected];
  return (
    <>
      <RecordsCanvas showHeuristic={showHeuristic} showLadder={showLadder} selected={selected} onPick={setSelected} />
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={showHeuristic} onPressedChange={setShowHeuristic}>
            Heuristic ceiling (2019)
          </ToggleButton>
          <ToggleButton pressed={showLadder} onPressedChange={setShowLadder}>
            Ranks of this lesson’s curves, for scale
          </ToggleButton>
          {RANK_RECORDS.map((r, i) => (
            <ToggleButton key={r.year} pressed={selected === i} onPressedChange={() => setSelected(i)}>
              {r.year}: rank ≥ {r.rank}
            </ToggleButton>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={`≥ ${record.rank}`} label={`rank of the record curve found by ${record.who} (${record.year})`} tone="emerald" />
          <DemoStat value={String(HEURISTIC_RANK_CEILING)} label="above this rank, finitely many curves (heuristic prediction)" tone="rose" />
          <DemoStat value={String(TOP.rank)} label={`largest rank among this module’s curves (${TOP.id})`} tone="amber" />
        </div>
        <DemoCallout tone="emerald">
          {record.who} found a curve with {record.rank} independent rational points in {record.year}, so its rank is at least {record.rank}. The
          conjecture predicts that its L-function vanishes to order equal to its rank at s = 1, but its conductor is far too large for that
          order to be computed numerically, as it was for the curves in the first tab.
        </DemoCallout>
        <Legend>
          <Key colour={INK.generator}>record: a curve with at least this many independent points</Key>
          <Key colour={INK.sha} dashed>
            Park, Poonen, Voight and Wood: finitely many curves above rank 21
          </Key>
        </Legend>
        <DemoNote>
          Only the two records this lesson is sure of are shown. The ceiling is a heuristic built from a random model, not a theorem: it is
          still unknown whether ranks are bounded.
        </DemoNote>
      </DemoControls>
    </>
  );
}

function RecordsCanvas({
  showHeuristic,
  showLadder,
  selected,
  onPick,
}: {
  showHeuristic: boolean;
  showLadder: boolean;
  selected: number;
  onPick: (i: number) => void;
}) {
  const plotFor = (width: number, height: number) =>
    makePlot(width, height, [YEAR_MIN, YEAR_MAX], [0, 32], { left: 44, right: 16, top: 16, bottom: 40 });

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = plotFor(width, height);
      ctx.strokeStyle = INK.grid;
      ctx.lineWidth = 1;
      for (let r = 0; r <= 30; r += 5) {
        ctx.beginPath();
        ctx.moveTo(plot.left, plot.y(r));
        ctx.lineTo(plot.left + plot.width, plot.y(r));
        ctx.stroke();
        label(ctx, String(r), plot.left - 6, plot.y(r), INK.dim, 'right', MONO);
      }
      for (let y = YEAR_MIN; y <= YEAR_MAX; y += 10) label(ctx, String(y), plot.x(y), plot.top + plot.height + 12, INK.dim, 'center', MONO);
      label(ctx, 'year', plot.left + plot.width / 2, plot.top + plot.height + 30, INK.dim, 'center');
      ctx.strokeStyle = INK.axis;
      ctx.strokeRect(plot.left, plot.top, plot.width, plot.height);
      label(ctx, 'rank', plot.left + 6, plot.top + 10, INK.dim);

      if (showHeuristic) {
        ctx.fillStyle = INK.shaSoft;
        ctx.fillRect(plot.left, plot.y(32), plot.width, plot.y(HEURISTIC_RANK_CEILING) - plot.y(32));
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = INK.sha;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(plot.left, plot.y(HEURISTIC_RANK_CEILING));
        ctx.lineTo(plot.left + plot.width, plot.y(HEURISTIC_RANK_CEILING));
        ctx.stroke();
        ctx.setLineDash([]);
        label(ctx, 'heuristic (2019): only finitely many curves up here', plot.left + 8, plot.y(HEURISTIC_RANK_CEILING) - 10, INK.sha);
      }
      if (showLadder) {
        for (let r = 0; r <= 4; r++) {
          disc(ctx, plot.left + 14, plot.y(r), 3.5, RANK_COLOUR[r]);
        }
        label(ctx, 'ranks 0–4: 11a1 … 234446a1', plot.left + 24, plot.y(2), INK.dim);
      }
      RANK_RECORDS.forEach((r, i) => {
        const px = plot.x(r.year);
        const py = plot.y(r.rank);
        ctx.strokeStyle = INK.generator;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, plot.y(0));
        ctx.lineTo(px, py);
        ctx.stroke();
        disc(ctx, px, py, i === selected ? 7 : 5.5, INK.generator);
        if (i === selected) {
          ctx.strokeStyle = INK.handle;
          ctx.beginPath();
          ctx.arc(px, py, 11, 0, 2 * Math.PI);
          ctx.stroke();
        }
        label(ctx, `${r.who}: ≥ ${r.rank}`, px, py - (i % 2 === 0 ? 30 : 16), i === selected ? INK.text : INK.dim, 'center');
      });
    },
    [showHeuristic, showLadder, selected],
  );

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const [px, py] = pointerPos(e);
    const rect = e.currentTarget.getBoundingClientRect();
    const plot = plotFor(rect.width, rect.height);
    RANK_RECORDS.forEach((r, i) => {
      if (Math.hypot(plot.x(r.year) - px, plot.y(r.rank) - py) < 22) onPick(i);
    });
  };

  return (
    <canvas
      ref={ref}
      onPointerDown={pick}
      className="h-[340px] w-full cursor-pointer"
      aria-label="Record ranks by year: at least 28 in 2006 and at least 29 in 2024, above the heuristic ceiling of rank 21"
    />
  );
}
