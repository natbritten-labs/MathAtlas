'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { DemoCallout, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { getQftPageInfo } from '@/lib/quantum-field-theory-config';
import {
  AXIOMS,
  AXIOM_SOURCES,
  DIMENSIONS,
  HIGGS_MASS,
  OPEN_QUESTIONS,
  RIGOUR_GRID,
  RIGOUR_STATUSES,
  THEORY_KINDS,
  TRIVIALITY_SOURCES,
  higgsMassBound,
  landauPoleLog10,
  renormalisedCoupling,
  rigourCell,
  trivialityBound,
  type RigourCell,
  type RigourStatus,
} from '@/lib/qft/state-of-play';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useCanvas } from '../shared/canvas';
import { fixed, sig, verticalMarker } from '../Vacuum/plot';
import { PanelHeading, SourceList, tenTo } from './shared';

/**
 * What has and has not been proved: the map of which field theories exist as
 * mathematics, the one-loop triviality bound as something to compute, and the
 * axioms a theory would have to satisfy to count as existing. The grid, the
 * axioms and the open questions are sourced data from lib/qft/state-of-play.ts.
 */

// ---------------------------------------------------------------------------
// A. The map of rigour
// ---------------------------------------------------------------------------

/** Solid for a theorem, dashed for a belief or an open problem, as everywhere in the module. */
const STATUS: Record<RigourStatus, { name: string; colour: string; fill: string; dashed: boolean; meaning: string }> = {
  constructed: {
    name: 'Constructed',
    colour: INK.exact,
    fill: 'rgba(52, 211, 153, 0.3)',
    dashed: false,
    meaning: 'proved to exist and to satisfy the axioms',
  },
  partial: {
    name: 'Partly constructed',
    colour: INK.exact,
    fill: 'rgba(52, 211, 153, 0.1)',
    dashed: false,
    meaning: 'built, with some axioms not verified',
  },
  'proved-trivial': {
    name: 'Proved trivial',
    colour: '#fbbf24',
    fill: 'rgba(251, 191, 36, 0.28)',
    dashed: false,
    meaning: 'the continuum limit is proved to be a free field',
  },
  'believed-trivial': {
    name: 'Believed trivial',
    colour: '#fbbf24',
    fill: 'rgba(251, 191, 36, 0.07)',
    dashed: true,
    meaning: 'expected to have no interacting continuum limit; not proved',
  },
  open: {
    name: 'Open',
    colour: INK.open,
    fill: 'rgba(148, 163, 184, 0.08)',
    dashed: true,
    meaning: 'existence is an unsolved problem',
  },
  'effective-only': {
    name: 'Effective only',
    colour: INK.uv,
    fill: 'rgba(232, 121, 249, 0.14)',
    dashed: true,
    meaning: 'works at low energy; not expected to exist as a fundamental theory',
  },
};

function CellButton({ cell, selected, onSelect }: { cell: RigourCell; selected: boolean; onSelect: () => void }) {
  const status = STATUS[cell.status];
  const kind = THEORY_KINDS.find((k) => k.id === cell.kind);
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${kind?.name ?? cell.kind} in ${cell.dimension} dimensions: ${cell.headline}`}
      className="flex min-h-[4.25rem] min-w-0 flex-col justify-between rounded-md p-1.5 text-left transition-shadow focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-400 sm:p-2"
      style={{
        background: status.fill,
        border: `1.5px ${status.dashed ? 'dashed' : 'solid'} ${status.colour}`,
        boxShadow: selected ? `0 0 0 2px ${INK.background}, 0 0 0 4px ${INK.accent}` : undefined,
      }}
    >
      <span className="text-[11px] leading-tight sm:text-xs" style={{ color: INK.text }}>
        {cell.headline}
      </span>
      <span className="font-mono text-[10px] tabular-nums" style={{ color: status.colour }}>
        {cell.year}
      </span>
    </button>
  );
}

function RigourMap() {
  const [selectedId, setSelectedId] = useState('phi4-4');
  const cell = RIGOUR_GRID.find((c) => c.id === selectedId) ?? RIGOUR_GRID[0];
  const status = STATUS[cell.status];
  const kind = THEORY_KINDS.find((k) => k.id === cell.kind);
  const lesson = cell.lesson ? getQftPageInfo(cell.lesson) : undefined;
  const count = (s: RigourStatus, dimension?: number) =>
    RIGOUR_GRID.filter((c) => c.status === s && (dimension === undefined || c.dimension === dimension)).length;
  const interactingInFour = RIGOUR_GRID.filter((c) => c.dimension === 4 && c.kind !== 'free');

  return (
    <div>
      <div className="p-3 sm:p-4" style={{ background: INK.background }}>
        <div className="grid grid-cols-[5.25rem_repeat(3,minmax(0,1fr))] gap-1.5 sm:grid-cols-[11rem_repeat(3,minmax(0,1fr))] sm:gap-2">
          <div />
          {DIMENSIONS.map((d) => (
            <div key={d} className="pb-1 text-center text-[11px] sm:text-xs" style={{ color: INK.dim }}>
              <span className="font-mono text-sm" style={{ color: INK.text }}>
                {d}
              </span>{' '}
              dimensions
            </div>
          ))}
          {THEORY_KINDS.map((k) => (
            <React.Fragment key={k.id}>
              <div className="flex min-w-0 flex-col justify-center pr-1">
                <span className="text-xs leading-tight sm:text-sm" style={{ color: INK.text }}>
                  {k.name}
                </span>
                <span className="hidden text-[11px] sm:block" style={{ color: INK.dim }}>
                  {k.blurb}
                </span>
              </div>
              {DIMENSIONS.map((d) => {
                const c = rigourCell(k.id, d);
                return c ? (
                  <CellButton key={c.id} cell={c} selected={c.id === cell.id} onSelect={() => setSelectedId(c.id)} />
                ) : (
                  <div key={d} />
                );
              })}
            </React.Fragment>
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px]" style={{ color: INK.dim }}>
          {RIGOUR_STATUSES.map((s) => (
            <li key={s} className="flex items-center gap-1.5">
              <span
                className="inline-block h-3 w-3 shrink-0 rounded-sm"
                style={{ background: STATUS[s].fill, border: `1.5px ${STATUS[s].dashed ? 'dashed' : 'solid'} ${STATUS[s].colour}` }}
                aria-hidden="true"
              />
              <span>
                <span style={{ color: INK.text }}>{STATUS[s].name}</span>: {STATUS[s].meaning}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-3 border-t p-4" aria-live="polite">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h5 className="text-sm font-semibold text-foreground">
            {kind?.name}, {cell.dimension} dimensions
          </h5>
          <span className="text-xs font-medium" style={{ color: status.colour }}>
            {status.name} ({cell.year})
          </span>
        </div>
        <p className="text-sm text-foreground">{cell.text}</p>
        {lesson && (
          <p className="text-xs text-muted-foreground">
            See also:{' '}
            <Link href={`/quantum-field-theory/${lesson.slug}`} className="text-primary underline underline-offset-2">
              {lesson.title}
            </Link>
          </p>
        )}
        <SourceList sources={cell.sources} />
        <DemoCallout tone="violet">
          Read the right-hand column. Of the {interactingInFour.length} kinds of interacting theory in four dimensions,
          the dimension we live in, {interactingInFour.filter((c) => c.status === 'constructed').length} have been
          constructed. {count('proved-trivial', 4)} is proved to have no interacting continuum limit, {count('believed-trivial', 4)} are
          believed to share that fate, {count('open', 4)} are open, and gravity works only as an effective theory. In
          two and three dimensions {count('constructed', 2) + count('constructed', 3)} of the{' '}
          {2 * THEORY_KINDS.length} squares are solid green: the methods exist, and none has yet reached an interacting
          theory in four dimensions.
        </DemoCallout>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// B. Triviality you can compute
// ---------------------------------------------------------------------------

const LOG_RANGE: [number, number] = [0, 40];
const Y_RANGE: [number, number] = [-1.5, 3];
/** Bare couplings drawn as faint reference curves: 0.1, 1, 10, 100, 1000 and 10⁶. */
const REFERENCE_BARE = [-1, 0, 1, 2, 3, 6];

function curve(f: (log: number) => number): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 240; i++) {
    const log = LOG_RANGE[0] + ((LOG_RANGE[1] - LOG_RANGE[0]) * i) / 240;
    const value = f(Math.max(log, 1e-3));
    pts.push([log, Math.max(Y_RANGE[0] - 1, Math.min(Y_RANGE[1] + 1, Math.log10(value)))]);
  }
  return pts;
}

function TrivialityPanel() {
  const [logBare, setLogBare] = useState(1);
  const [log, setLog] = useState(5);
  const bare = 10 ** logBare;
  const renormalised = renormalisedCoupling(bare, log);
  const bound = trivialityBound(log);
  const fraction = renormalised / bound;
  const higgsBound = higgsMassBound(log);
  const higgsCutoff = higgsBound * Math.exp(log);
  const saturated = fraction > 0.9;

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, LOG_RANGE, Y_RANGE, { left: 46, right: 14, top: 18, bottom: 40 });
      // The region no bare coupling can reach, above the bound.
      const boundPts = curve(trivialityBound);
      ctx.save();
      ctx.beginPath();
      ctx.rect(plot.left, plot.top, plot.width, plot.height);
      ctx.clip();
      ctx.beginPath();
      ctx.moveTo(plot.x(LOG_RANGE[0]), plot.top);
      for (const [x, y] of boundPts) ctx.lineTo(plot.x(x), plot.y(y));
      ctx.lineTo(plot.x(LOG_RANGE[1]), plot.top);
      ctx.closePath();
      ctx.fillStyle = 'rgba(251, 113, 133, 0.12)';
      ctx.fill();
      ctx.restore();

      drawAxes(ctx, plot, width < 460 ? [0, 10, 20, 30, 40] : [0, 5, 10, 15, 20, 25, 30, 35, 40], [-1, 0, 1, 2, 3], {
        xLabel: 'ln(Λ/m): how far the cutoff is above the mass',
        fmtY: (v) => (v < 0 ? '0.1' : String(10 ** v)),
      });
      for (const k of REFERENCE_BARE) {
        drawCurve(ctx, plot, curve((l) => renormalisedCoupling(10 ** k, l)), 'rgba(167, 139, 250, 0.3)', 1);
      }
      drawCurve(ctx, plot, boundPts, INK.exact, 2.5);
      drawCurve(ctx, plot, curve((l) => renormalisedCoupling(bare, l)), INK.accent, 2.5);
      verticalMarker(ctx, plot, log, INK.uv, [3, 4]);
      disc(ctx, plot.x(log), plot.y(Math.log10(renormalised)), 5, INK.accent);
      disc(ctx, plot.x(log), plot.y(Math.log10(bound)), 4, INK.exact);

      label(ctx, 'renormalised coupling λ_R', plot.left + 4, plot.top + 8, INK.text);
      label(ctx, 'out of reach for any bare coupling', plot.x(LOG_RANGE[1]) - 6, plot.y(2.45), INK.vertex, 'right');
      label(ctx, 'bound 16π²/(3 ln(Λ/m))', plot.x(22), plot.y(Math.log10(trivialityBound(22))) - 12, INK.exact, 'center');
      label(ctx, 'allowed', plot.x(22), plot.y(-0.9), INK.dim, 'center');
    },
    [logBare, log],
  );

  return (
    <div>
      <div style={{ background: INK.background }}>
        <canvas
          ref={ref}
          className="h-[300px] w-full"
          role="img"
          aria-label={`The renormalised coupling against the logarithm of the cutoff over the mass, on a logarithmic vertical axis. Every curve of fixed bare coupling lies below the bound, which falls as one over the logarithm. With bare coupling ${sig(bare, 2)} and logarithm ${fixed(log, 1)}, the renormalised coupling is ${sig(renormalised, 3)} and the bound is ${sig(bound, 3)}.`}
        />
      </div>
      <div className="space-y-4 border-t p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Bare coupling λ_0 at the cutoff"
            value={logBare}
            displayValue={sig(bare, 2)}
            aria-label="Bare coupling at the cutoff"
            min={-1}
            max={9}
            step={0.1}
            onValueChange={setLogBare}
          />
          <LabeledSlider
            label="ln(Λ/m)"
            value={log}
            displayValue={`${fixed(log, 1)}  (Λ/m = ${sig(Math.exp(log), 2)})`}
            min={0.5}
            max={40}
            step={0.1}
            onValueChange={setLog}
            tone="fuchsia"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={sig(renormalised, 3)} label="renormalised coupling at the scale m" tone="violet" />
          <DemoStat value={sig(bound, 3)} label="the most any bare coupling can give" tone="emerald" />
          <DemoStat value={`${fixed(100 * fraction, fraction > 0.999 ? 2 : 1)}%`} label="of that bound reached" tone={saturated ? 'amber' : 'violet'} />
          <DemoStat value={`${sig(higgsBound, 3)} GeV`} label={`Higgs mass bound if the theory holds to ${sig(higgsCutoff, 2)} GeV`} tone="fuchsia" />
        </div>
        <DemoCallout tone={saturated ? 'amber' : 'violet'}>
          {saturated ? (
            <>
              <strong>The bare coupling has stopped mattering.</strong> At λ<sub>0</sub> = {sig(bare, 2)} the coupling
              seen at the scale m is {sig(renormalised, 3)}, within {fixed(100 * (1 - fraction), fraction > 0.999 ? 2 : 1)}%
              of the ceiling {sig(bound, 3)}. Push λ<sub>0</sub> as high as the slider goes and the answer barely
              moves. Now raise ln(Λ/m): the ceiling itself comes down, as one over the logarithm, and reaches zero
              when the cutoff is removed.
            </>
          ) : (
            <>
              With λ<sub>0</sub> = {sig(bare, 2)} at a cutoff {sig(Math.exp(log), 2)} times the mass, the coupling at
              the scale m is {sig(renormalised, 3)}: screening has removed {fixed(100 * (1 - renormalised / bare), 0)}%
              of it. Raise λ<sub>0</sub> to make the interaction stronger and watch the violet curve press against the
              emerald one without ever crossing it.
            </>
          )}
        </DemoCallout>
        <DemoCallout tone="fuchsia">
          <strong>A consequence, as history.</strong> The Higgs boson’s mass is set by a coupling of this kind, so
          before 2012 the same argument capped it. In the one-loop estimate here, a theory that is to make sense up
          to {sig(higgsCutoff, 2)} GeV needs a Higgs boson lighter than {sig(higgsBound, 3)} GeV; set ln(Λ/m) near 1.4,
          a cutoff of a few TeV, for the 600 to 800 GeV quoted in the 1980s and 1990s. Lattice simulations, which do
          not rely on one loop, gave 710 ± 60 GeV (Heller and collaborators, 1993). The boson found in 2012 weighs{' '}
          {fixed(HIGGS_MASS, 2)} GeV, far below the cap.
        </DemoCallout>
        <DemoNote>
          Convention: the interaction is (λ/4!)φ<sup>4</sup> for one real field in four dimensions, and λ<sub>R</sub> =
          λ<sub>0</sub>/(1 + 3λ<sub>0</sub> ln(Λ/m)/16π<sup>2</sup>), the solution of the one-loop flow equation. The
          emerald curve is its limit as λ<sub>0</sub> → ∞, 16π<sup>2</sup>/(3 ln(Λ/m)); the faint curves are λ
          <sub>0</sub> = 0.1, 1, 10, 100, 1000 and 10<sup>6</sup>; the rose region is unreachable. Natural units; the
          couplings are pure numbers. This is a one-loop formula used far outside the weak coupling where one loop can
          be trusted: it illustrates the statement, and the Aizenman–Duminil-Copin theorem (2021) proves it without
          perturbation theory for lattice cutoffs. The Higgs figure uses four real fields, for which the coefficient 3
          becomes 4, and m<sub>H</sub>
          <sup>2</sup> = λv<sup>2</sup>/3. Electric charge runs the same way: with the electron alone, the one-loop
          coupling of QED becomes infinite near {tenTo(Math.round(landauPoleLog10()))} GeV.
        </DemoNote>
        <SourceList sources={TRIVIALITY_SOURCES} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// C. What "exists" would mean
// ---------------------------------------------------------------------------

function AxiomsPanel() {
  return (
    <div className="space-y-5 border-t p-4">
      <ol className="space-y-3">
        {AXIOMS.map((axiom, i) => {
          const lesson = getQftPageInfo(axiom.lesson);
          return (
            <li key={axiom.id} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2">
              <span
                className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-full font-mono text-xs"
                style={{ background: INK.accentSoft, color: INK.accent }}
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <div className="min-w-0">
                <p className="text-sm text-foreground">
                  <strong>{axiom.name}.</strong> {axiom.statement}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Where you saw it: {axiom.seen}
                  {lesson && (
                    <>
                      {' '}
                      See also:{' '}
                      <Link href={`/quantum-field-theory/${lesson.slug}`} className="text-primary underline underline-offset-2">
                        {lesson.title}
                      </Link>
                    </>
                  )}
                </p>
              </div>
            </li>
          );
        })}
      </ol>

      <DemoCallout tone="amber">
        <strong>Haag’s theorem (1955).</strong> The “interaction picture” used to derive Feynman diagrams treats the
        interacting field as a free field evolved by the interaction. Rudolf Haag showed that under these same axioms
        no such description exists, unless the theory is free after all. The diagrams give the right answers anyway,
        to twelve digits; the usual understanding is that cutoffs and renormalisation step round the theorem’s
        assumptions, but the textbook derivation is not a proof.
      </DemoCallout>

      <div>
        <h5 className="text-sm font-semibold text-foreground">Still open</h5>
        <ul className="mt-2 space-y-2.5">
          {OPEN_QUESTIONS.map((q) => {
            const external = q.link.startsWith('/');
            return (
              <li key={q.id} className="border-l-2 border-dashed pl-3" style={{ borderColor: INK.open }}>
                <p className="text-sm text-foreground">
                  <strong>{q.question}.</strong> {q.status}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  See also:{' '}
                  <Link href={external ? q.link : `/quantum-field-theory/${q.link}`} className="text-primary underline underline-offset-2">
                    {q.linkLabel}
                  </Link>
                  {external && <> (module)</>}
                </p>
              </li>
            );
          })}
        </ul>
      </div>

      <DemoNote>
        The first five items are the Wightman axioms of the 1950s, stated informally; the sixth is the equivalent list
        for imaginary time, which is the form every constructed theory has actually been checked in. Solid markers in
        this demo are theorems and dashed ones are open questions or expectations.
      </DemoNote>
      <SourceList sources={AXIOM_SOURCES} />
    </div>
  );
}

export function WhatNobodyHasProved() {
  return (
    <DemoFrame>
      <PanelHeading step="A" title="The map of rigour">
        Tap a square. Each is one kind of field theory in one number of spacetime dimensions, coloured by whether
        anyone has proved that it exists.
      </PanelHeading>
      <RigourMap />
      <PanelHeading step="B" title="Triviality you can compute">
        Make the bare coupling as large as you like, then move the cutoff away. The coupling that is left at low
        energy is squeezed under a ceiling that falls to zero.
      </PanelHeading>
      <TrivialityPanel />
      <PanelHeading step="C" title="What “exists” would mean">
        The conditions a quantum field theory must satisfy to count as a mathematical object, each with the place in
        this module where you met it, and the questions that remain.
      </PanelHeading>
      <AxiomsPanel />
    </DemoFrame>
  );
}
