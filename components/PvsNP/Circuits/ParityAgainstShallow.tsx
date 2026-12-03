'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { mulberry32 } from '@/lib/complexity/cnf';
import {
  andRows,
  dnfDecisionDepth,
  majorityRows,
  minimalDnf,
  orRows,
  parityRows,
  randomKDnf,
  randomRestriction,
  restrictDnf,
  restrictParity,
  restrictTerm,
  restrictionTrial,
  switchingBound,
  tailFractions,
  variableName,
  type Restriction,
  type Rows,
  type Term,
} from '@/lib/pnp/lower-bounds';
import { INK, MONO, SERIES, drawAxes, drawCurve, disc, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { niceStep, percent, ticks, useElementWidth } from './shared';

/**
 * Why parity defeats shallow circuits. Top: the smallest depth-2 circuit
 * (DNF) for parity, by exact minimisation, next to AND, OR and majority.
 * Middle: random restrictions, the tool behind the lower bound, applied to a
 * narrow DNF and to parity side by side. Bottom: what has been proved since.
 */

const FUNCTIONS: Array<{ id: string; name: string; colour: string; rows: (n: number) => Rows }> = [
  { id: 'parity', name: 'Parity', colour: INK.hard, rows: parityRows },
  { id: 'majority', name: 'Majority', colour: INK.witness, rows: majorityRows },
  { id: 'or', name: 'OR', colour: SERIES[5], rows: orRows },
  { id: 'and', name: 'AND', colour: INK.easy, rows: andRows },
];
const DNF_SIZES = [2, 3, 4, 5, 6];
const TRIALS = 2000;
const PER_FRAME = 40;

const LADDER: Array<{ name: string; what: string; result: string; who: string; proved: boolean }> = [
  {
    name: 'AC⁰',
    what: 'Constant depth; AND, OR and NOT gates with any number of inputs.',
    result: 'Cannot compute parity with polynomially many gates.',
    who: 'Furst, Saxe and Sipser, 1981; Ajtai, 1983; optimal bounds by Håstad, 1986',
    proved: true,
  },
  {
    name: 'Monotone circuits',
    what: 'Any depth, but AND and OR gates only: no NOT.',
    result: 'Clique needs more than polynomially many gates.',
    who: 'Razborov, 1985',
    proved: true,
  },
  {
    name: 'AC⁰ with mod-p gates',
    what: 'AC⁰ plus gates that count their inputs modulo a prime p.',
    result: 'Cannot count modulo a different prime q.',
    who: 'Razborov, 1987; Smolensky, 1987',
    proved: true,
  },
  {
    name: 'ACC⁰',
    what: 'AC⁰ plus counting gates modulo any fixed numbers.',
    result: 'Does not contain NEXP, nondeterministic exponential time: a class far larger than NP.',
    who: 'Ryan Williams, 2011',
    proved: true,
  },
  {
    name: 'TC⁰',
    what: 'Constant depth with threshold (majority) gates.',
    result: 'Almost nothing: no bound beyond polynomial is known for general threshold circuits, even of depth 2.',
    who: 'open',
    proved: false,
  },
  {
    name: 'P/poly',
    what: 'All circuits of polynomial size.',
    result: 'A bound beyond polynomial for a problem in NP would prove P ≠ NP. The best known is 3.1n gates.',
    who: 'open',
    proved: false,
  },
];

function TermText({ term, n }: { term: Term; n: number }) {
  const parts: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    const bit = 1 << i;
    if (!((term.pos | term.neg) & bit)) continue;
    parts.push(
      <span key={i} style={{ color: term.neg & bit ? INK.dim : INK.text }}>
        {term.neg & bit ? '¬' : ''}
        {variableName(i)}
      </span>,
    );
  }
  return <span className="inline-flex gap-1 rounded border px-1.5 py-0.5">{parts.length ? parts : '1'}</span>;
}

export function ParityAgainstShallow() {
  // ---- Panel 1: depth 2 ---------------------------------------------------
  const [dnfN, setDnfN] = useState(4);
  const [which, setWhich] = useState('parity');
  const minimal = useMemo(
    () => FUNCTIONS.map((f) => ({ ...f, byN: new Map(DNF_SIZES.map((n) => [n, minimalDnf(n, f.rows(n))])) })),
    [],
  );
  const chosen = minimal.find((f) => f.id === which) ?? minimal[0];
  const chosenDnf = chosen.byN.get(dnfN)!;

  const dnfRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [1.6, 6.4], [0, 34], { left: 44, right: 14, top: 14, bottom: 38 });
      drawAxes(ctx, plot, DNF_SIZES, [0, 8, 16, 24, 32], { xLabel: 'inputs, n', yLabel: 'terms in the smallest DNF' });
      ctx.fillStyle = INK.accentSoft;
      ctx.fillRect(plot.x(dnfN) - 14, plot.top, 28, plot.height);
      for (const f of [...minimal].reverse()) {
        const pts = DNF_SIZES.map((n) => [n, f.byN.get(n)!.terms.length] as [number, number]);
        drawCurve(ctx, plot, pts, f.colour, f.id === which ? 3 : 1.8);
        for (const [n, terms] of pts) disc(ctx, plot.x(n), plot.y(terms), f.id === which && n === dnfN ? 5.5 : 3.5, f.colour);
      }
      label(ctx, 'parity: 2^(n−1)', plot.x(5.6), plot.y(27), INK.hard, 'right');
      label(ctx, 'majority', plot.x(6) - 8, plot.y(15) - 12, INK.witness, 'right');
      label(ctx, 'OR: n', plot.x(6) - 4, plot.y(6) - 11, SERIES[5], 'right');
      label(ctx, 'AND: 1', plot.x(6) - 4, plot.y(1) - 10, INK.easy, 'right');
    },
    [dnfN, which, minimal],
  );

  // ---- Panel 2: random restrictions ---------------------------------------
  const [n, setN] = useState(16);
  const [k, setK] = useState(3);
  const [m, setM] = useState(8);
  const [p, setP] = useState(0.2);
  const [seed, setSeed] = useState(1);
  const [draw, setDraw] = useState(0);
  const [shown, setShown] = useState(16);
  const [playing, setPlaying] = useState(false);
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);
  const [boxRef, boxWidth] = useElementWidth<HTMLDivElement>(640);

  const dnf = useMemo(() => randomKDnf(n, m, k, mulberry32(seed * 7919 + n * 31 + m * 17 + k)), [n, m, k, seed]);
  const restriction = useMemo(
    () => randomRestriction(n, p, mulberry32(seed * 104729 + draw * 613 + n * 7 + Math.round(p * 100))),
    [n, p, seed, draw],
  );
  const experiment = useMemo(
    () => ({
      rng: mulberry32(seed * 15485863 + n * 11 + m * 5 + k * 3 + Math.round(p * 100)),
      dnf: new Array<number>(n + 1).fill(0),
      parity: new Array<number>(n + 1).fill(0),
      trials: 0,
      inexact: 0,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dnf, p],
  );
  useChunkedLoop(
    () => {
      for (let i = 0; i < PER_FRAME && experiment.trials < TRIALS; i++) {
        const trial = restrictionTrial(dnf, p, experiment.rng);
        experiment.dnf[trial.dnfDepth]++;
        experiment.parity[trial.free]++;
        experiment.trials++;
        if (!trial.exact) experiment.inexact++;
      }
      setTick((t) => t + 1);
      return experiment.trials < TRIALS;
    },
    running,
    { onDone: () => setRunning(false) },
  );

  const revealed = Math.min(shown, n);
  useAnimationLoop((dt) => {
    if (shown >= n) setPlaying(false);
    else setShown((s) => s + dt * 7);
  }, playing);
  const upTo = Math.floor(revealed);
  /** The restriction with the variables not yet revealed still counted as free. */
  const partial: Restriction = useMemo(
    () => ({ n, free: restriction.free | (((1 << n) - 1) & ~((1 << upTo) - 1)), values: restriction.values }),
    [restriction, upTo, n],
  );
  const complete = upTo >= n;
  const fates = useMemo(() => dnf.terms.map((t) => restrictTerm(t, partial)), [dnf, partial]);
  const after = useMemo(() => restrictDnf(dnf, partial), [dnf, partial]);
  const depthNow = useMemo(
    () => (after.constant === null ? dnfDecisionDepth(after.dnf) : { depth: 0, exact: true }),
    [after],
  );
  const parityNow = restrictParity(restriction);
  const aliveCount = fates.filter((f) => f.fate === 'alive').length;

  const litW = k >= 4 ? 23 : 26;
  const chipW = k * litW + 10;
  const cols = Math.max(1, Math.floor((boxWidth - 16) / (chipW + 8)));
  const termRows = Math.ceil(m / cols);
  const cell = Math.min(30, (boxWidth - 24) / n);
  const TERMS_TOP = 150;
  const restrictionHeight = TERMS_TOP + termRows * 30 + 10;

  const restrictRef = useCanvas(
    (ctx, width) => {
      const x0 = (width - n * cell) / 2;
      ctx.textBaseline = 'middle';
      label(ctx, 'restriction: fixed to 0 or 1, or left free (∗)', x0, 12, INK.dim);
      label(ctx, 'parity: fixed variables drop out, free ones never do', x0, 78, INK.dim);
      for (let i = 0; i < n; i++) {
        const x = x0 + i * cell;
        const known = i < upTo;
        const free = (restriction.free >> i) & 1;
        const value = (restriction.values >> i) & 1;
        // Row 1: the restriction itself.
        ctx.font = MONO;
        ctx.textAlign = 'center';
        if (!known) {
          ctx.fillStyle = INK.panel;
          ctx.fillRect(x + 1, 24, cell - 2, 26);
          ctx.fillStyle = INK.muted;
          ctx.fillText('?', x + cell / 2, 37);
        } else if (free) {
          ctx.fillStyle = INK.accentSoft;
          ctx.fillRect(x + 1, 24, cell - 2, 26);
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 2, 25, cell - 4, 24);
          ctx.fillStyle = INK.text;
          ctx.fillText('∗', x + cell / 2, 38);
        } else {
          ctx.fillStyle = value ? '#cbd5e1' : '#334155';
          ctx.fillRect(x + 1, 24, cell - 2, 26);
          ctx.fillStyle = value ? '#0f172a' : INK.text;
          ctx.fillText(String(value), x + cell / 2, 37);
        }
        ctx.font = '9px ui-sans-serif, system-ui, sans-serif';
        ctx.fillStyle = INK.dim;
        ctx.fillText(String(i + 1), x + cell / 2, 58);
        // Row 2: parity. Every variable that is not fixed is still needed.
        const gone = known && !free;
        ctx.globalAlpha = gone ? 0.25 : 1;
        ctx.fillStyle = gone ? INK.panel : INK.hardSoft;
        ctx.fillRect(x + 1, 90, cell - 2, 22);
        ctx.strokeStyle = gone ? INK.grid : INK.hard;
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x + 1.5, 90.5, cell - 3, 21);
        ctx.fillStyle = INK.text;
        ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(gone ? String(value) : '⊕', x + cell / 2, 101.5);
        ctx.globalAlpha = 1;
      }
      label(ctx, `the DNF: an OR of ${m} ANDs of ${k} literals each (¬ = negated)`, x0, TERMS_TOP - 14, INK.dim);

      const gridW = cols * (chipW + 8) - 8;
      const gx = Math.max(8, (width - gridW) / 2);
      dnf.terms.forEach((term, t) => {
        const cx = gx + (t % cols) * (chipW + 8);
        const cy = TERMS_TOP + Math.floor(t / cols) * 30;
        const fate = fates[t].fate;
        ctx.globalAlpha = fate === 'dead' ? 0.32 : 1;
        ctx.fillStyle = fate === 'true' ? INK.yesSoft : INK.panel;
        ctx.fillRect(cx, cy, chipW, 24);
        ctx.strokeStyle = fate === 'true' ? INK.yes : fate === 'dead' ? INK.grid : INK.easy;
        ctx.lineWidth = fate === 'true' ? 2 : 1;
        ctx.strokeRect(cx + 0.5, cy + 0.5, chipW - 1, 23);
        let slot = 0;
        for (let i = 0; i < n; i++) {
          const bit = 1 << i;
          if (!((term.pos | term.neg) & bit)) continue;
          const lx = cx + 5 + slot * litW;
          slot++;
          const negated = (term.neg & bit) !== 0;
          const fixed = !((partial.free >> i) & 1);
          const value = (restriction.values >> i) & 1;
          const falsified = fixed && (negated ? value === 1 : value === 0);
          const satisfied = fixed && !falsified;
          if (falsified) {
            ctx.fillStyle = INK.hard;
            ctx.fillRect(lx, cy + 4, litW - 2, 16);
          } else if (!fixed && i < upTo) {
            ctx.fillStyle = INK.accentSoft;
            ctx.fillRect(lx, cy + 4, litW - 2, 16);
          }
          ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = falsified ? '#0f172a' : satisfied ? INK.muted : INK.text;
          const text = `${negated ? '¬' : ''}${i + 1}`;
          ctx.fillText(text, lx + (litW - 2) / 2, cy + 12.5);
          if (satisfied) {
            const tw = ctx.measureText(text).width;
            ctx.strokeStyle = INK.muted;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(lx + (litW - 2 - tw) / 2, cy + 12.5);
            ctx.lineTo(lx + (litW - 2 + tw) / 2, cy + 12.5);
            ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;
      });
    },
    [dnf, restriction, partial, fates, upTo, cell, cols, chipW, litW, n, m, k],
  );

  const dnfTail = tailFractions(experiment.dnf);
  const parityTail = tailFractions(experiment.parity);
  const mean = (h: number[]) => (experiment.trials ? h.reduce((acc, c, d) => acc + c * d, 0) / experiment.trials : 0);
  const lemmaBase = 5 * p * k;

  const histRef = useCanvas(
    (ctx, width, height) => {
      const total = Math.max(1, experiment.trials);
      const peak = Math.max(0.1, ...experiment.dnf.map((c) => c / total), ...experiment.parity.map((c) => c / total));
      const yMax = Math.min(1, peak * 1.15);
      const plot = makePlot(width, height, [-0.6, n + 0.6], [0, yMax], { left: 48, right: 12, top: 14, bottom: 38 });
      drawAxes(ctx, plot, ticks(n, width < 520 ? 2 : 1), ticks(yMax, niceStep(yMax * 100, 4) / 100), {
        xLabel: 'decision-tree depth after the restriction',
        yLabel: 'share of restrictions',
        fmtY: (v) => `${Math.round(v * 100)}%`,
      });
      const slot = plot.x(1) - plot.x(0);
      const barW = Math.max(2, slot * 0.36);
      for (let d = 0; d <= n; d++) {
        const base = plot.top + plot.height;
        const a = experiment.dnf[d] / total;
        const b = experiment.parity[d] / total;
        ctx.fillStyle = INK.easy;
        if (a > 0) ctx.fillRect(plot.x(d) - barW, plot.y(a), barW, base - plot.y(a));
        ctx.fillStyle = INK.hard;
        if (b > 0) ctx.fillRect(plot.x(d), plot.y(b), barW, base - plot.y(b));
      }
      label(ctx, 'the DNF', plot.left + plot.width - 8, plot.top + 12, INK.easy, 'right');
      label(ctx, 'parity', plot.left + plot.width - 8, plot.top + 28, INK.hard, 'right');
    },
    [experiment, experiment.trials, n],
  );

  /** Change a parameter: start the reveal and the experiment again. */
  const change = (apply: () => void) => {
    apply();
    setPlaying(false);
    setShown(n);
    setRunning(true);
  };

  return (
    <DemoFrame>
      <div style={{ background: INK.background }}>
        <canvas
          ref={dnfRef}
          className="block w-full"
          style={{ height: 250 }}
          role="img"
          aria-label={`Number of terms in the smallest DNF of parity, majority, OR and AND for 2 to 6 inputs. At ${dnfN} inputs parity needs ${minimal[0].byN.get(dnfN)!.terms.length} terms.`}
        />
      </div>
      <DemoControls>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider label="Inputs, n" value={dnfN} min={2} max={6} onValueChange={setDnfN} />
          <OptionGroup
            options={FUNCTIONS.map((f) => ({ value: f.id, label: f.name }))}
            value={which}
            onValueChange={setWhich}
            aria-label="Function whose terms are listed"
          />
        </div>
        <div className="grid grid-cols-4 gap-3">
          {minimal.map((f) => (
            <DemoStat
              key={f.id}
              value={f.byN.get(dnfN)!.terms.length}
              label={`terms: ${f.name}`}
              tone={f.id === 'parity' ? 'rose' : f.id === 'majority' ? 'amber' : f.id === 'or' ? 'teal' : 'cyan'}
            />
          ))}
        </div>
        <div>
          <div className="mb-1 text-xs text-muted-foreground">
            The smallest DNF of {chosen.name} on {dnfN} inputs: an OR of these {chosenDnf.terms.length}{' '}
            {chosenDnf.terms.length === 1 ? 'term' : 'terms'}
          </div>
          <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-lg border p-2 font-mono text-xs" style={{ background: INK.background }}>
            {chosenDnf.terms.map((term, i) => (
              <TermText key={i} term={term} n={dnfN} />
            ))}
          </div>
        </div>
        <DemoNote>
          A DNF is a circuit of depth 2: one OR gate fed by AND gates, each AND reading as many inputs as it likes.
          The counts are exact, found by listing every prime implicant and searching for the smallest set of them that
          covers the function. Parity’s terms cannot merge: flip any one input and the answer changes, so each term
          has to name all n variables and covers a single row of the truth table.
        </DemoNote>
      </DemoControls>

      <div ref={boxRef} className="border-t" style={{ background: INK.background }}>
        <canvas
          ref={restrictRef}
          className="block w-full"
          style={{ height: restrictionHeight }}
          role="img"
          aria-label={`A random restriction of ${n} variables leaving ${parityNow.free} free, applied to parity and to a DNF of ${m} terms of width ${k}. ${aliveCount} terms are still alive.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (shown >= n) setShown(0);
              setPlaying(!playing);
            }}
          >
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => { setPlaying(false); setShown(Math.min(n, (upTo >= n ? 0 : upTo) + 1)); }}>Step</ActionButton>
          <ActionButton onClick={() => { setPlaying(false); setShown(0); }}>Reset</ActionButton>
          <ActionButton
            onClick={() => {
              setDraw((d) => d + 1);
              setShown(0);
              setPlaying(true);
            }}
          >
            New restriction
          </ActionButton>
          <ActionButton onClick={() => change(() => setSeed((s) => s + 1))}>New DNF</ActionButton>
        </div>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <LabeledSlider
            label="Chance a variable stays free, p"
            value={p}
            min={0.02}
            max={0.3}
            step={0.01}
            displayValue={p.toFixed(2)}
            onValueChange={(v) => change(() => setP(v))}
          />
          <LabeledSlider label="Width of each term, k" value={k} min={2} max={4} onValueChange={(v) => change(() => setK(v))} />
          <LabeledSlider label="Terms in the DNF" value={m} min={4} max={32} step={2} onValueChange={(v) => change(() => setM(v))} />
          <LabeledSlider
            label="Variables, n"
            value={n}
            min={12}
            max={16}
            onValueChange={(v) => {
              change(() => setN(v));
              setShown(v);
            }}
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={complete ? parityNow.free : `${upTo} of ${n}`} label={complete ? 'variables left free' : 'variables decided so far'} />
          <DemoStat value={after.constant === true ? 'true' : aliveCount} label={after.constant === true ? 'a term came true: the DNF is the constant 1' : `of ${m} terms still alive`} tone="cyan" />
          <DemoStat
            value={complete ? `${depthNow.exact ? '' : '≤ '}${depthNow.depth}` : '…'}
            label="queries needed to evaluate what is left of the DNF"
            tone="cyan"
          />
          <DemoStat value={complete ? parityNow.free : '…'} label="queries needed for what is left of parity" tone="rose" />
        </div>
        <DemoCallout tone={complete ? 'cyan' : 'indigo'}>
          {!complete ? (
            <>
              Deciding variable {Math.min(n, upTo + 1)}. A rose literal has been made false and kills its term; a
              struck-out literal has been made true and drops out of its term.
            </>
          ) : after.constant !== null ? (
            <>
              The DNF has collapsed to the constant {after.constant ? '1' : '0'}:{' '}
              {after.constant ? 'one term had every literal made true' : 'every term lost a literal'}. Nothing is left
              to ask. Parity is still {parityNow.flipped ? 'the complement of parity' : 'parity'} on all{' '}
              {parityNow.free} free {parityNow.free === 1 ? 'variable' : 'variables'}.
            </>
          ) : (
            <>
              {aliveCount} {aliveCount === 1 ? 'term survives' : 'terms survive'}, and {depthNow.exact ? 'exactly' : 'at most'}{' '}
              {depthNow.depth} well-chosen {depthNow.depth === 1 ? 'question settles' : 'questions settle'} the DNF. Parity
              is still {parityNow.flipped ? 'the complement of parity' : 'parity'} on all {parityNow.free} free{' '}
              {parityNow.free === 1 ? 'variable' : 'variables'}, and needs every one of them.
            </>
          )}
        </DemoCallout>
      </DemoControls>

      <div className="border-t" style={{ background: INK.background }}>
        <canvas
          ref={histRef}
          className="block w-full"
          style={{ height: 240 }}
          role="img"
          aria-label={`Histograms of decision-tree depth after ${experiment.trials} random restrictions: mean ${mean(experiment.dnf).toFixed(2)} for the DNF and ${mean(experiment.parity).toFixed(2)} for parity.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <ActionButton onClick={() => change(() => setSeed((s) => s + 1))} disabled={running}>
            Run {TRIALS.toLocaleString('en-US')} restrictions on a new DNF
          </ActionButton>
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {experiment.trials.toLocaleString('en-US')} of {TRIALS.toLocaleString('en-US')} restrictions
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={mean(experiment.dnf).toFixed(2)} label="mean depth left in the DNF" tone="cyan" />
          <DemoStat value={mean(experiment.parity).toFixed(2)} label="mean depth left in parity" tone="rose" />
          <DemoStat value={percent(experiment.trials ? experiment.dnf[0] / experiment.trials : 0)} label="of restrictions make the DNF constant" tone="cyan" />
          <DemoStat value={(n * p).toFixed(1)} label="free variables expected, pn" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[24rem] text-left font-mono text-xs">
            <thead className="font-sans text-muted-foreground">
              <tr>
                <th className="py-1 pr-3 font-normal">Depth at least t</th>
                {[1, 2, 3, 4, 5].map((t) => (
                  <th key={t} className="py-1 pr-3 font-normal">
                    t = {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-t">
                <td className="py-1 pr-3 font-sans" style={{ color: INK.easy }}>
                  DNF, measured
                </td>
                {[1, 2, 3, 4, 5].map((t) => (
                  <td key={t} className="py-1 pr-3">
                    {percent(dnfTail[t] ?? 0)}
                  </td>
                ))}
              </tr>
              <tr className="border-t">
                <td className="py-1 pr-3 font-sans text-muted-foreground">
                  Lemma’s bound, (5pk)<sup>t</sup>
                </td>
                {[1, 2, 3, 4, 5].map((t) => (
                  <td key={t} className="py-1 pr-3 text-muted-foreground">
                    {lemmaBase < 1 ? `≤ ${percent(switchingBound(p, k, t))}` : '—'}
                  </td>
                ))}
              </tr>
              <tr className="border-t">
                <td className="py-1 pr-3 font-sans" style={{ color: INK.hard }}>
                  Parity, measured
                </td>
                {[1, 2, 3, 4, 5].map((t) => (
                  <td key={t} className="py-1 pr-3">
                    {percent(parityTail[t] ?? 0)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
        <DemoCallout tone="indigo">
          {lemmaBase < 1 ? (
            <>
              With p = {p.toFixed(2)} and k = {k}, the switching lemma promises depth t or more with probability at most{' '}
              {lemmaBase.toFixed(2)}
              <sup>t</sup>, for every DNF of this width. The measured numbers sit well under it.
            </>
          ) : (
            <>
              With p = {p.toFixed(2)} and k = {k}, 5pk = {lemmaBase.toFixed(2)} is above 1, so the lemma promises nothing
              here; lower p below {(1 / (5 * k)).toFixed(3)} to bring its bound into play. The collapse is plain to see
              all the same.
            </>
          )}{' '}
          Parity keeps a depth equal to the number of free variables in every single trial.
          {experiment.inexact > 0 &&
            ` (In ${experiment.inexact} trials more than 10 variables survived in the DNF; for those the depth shown is an upper bound.)`}
        </DemoCallout>
        <DemoNote>
          Sky is the DNF, rose is parity, indigo marks free variables. Decision-tree depth is the number of variables
          an adaptive questioner must read in the worst case to learn the function’s value; it is computed exactly
          here, by dynamic programming over every subcube. This is a simulation on {n} variables illustrating what the
          switching lemma says. It is not a proof, and the real argument needs n large and one round of restriction
          for each layer of the circuit.
        </DemoNote>
      </DemoControls>

      <div className="border-t p-4">
        <div className="mb-2 text-xs text-muted-foreground">
          What has been proved since, one restricted kind of circuit at a time
        </div>
        <ol className="space-y-1.5">
          {LADDER.map((rung) => (
            <li
              key={rung.name}
              className="grid gap-x-3 gap-y-0.5 rounded-lg border px-3 py-2 text-sm sm:grid-cols-[9rem_1fr]"
              style={{
                borderStyle: rung.proved ? 'solid' : 'dashed',
                borderColor: rung.proved ? INK.yes : INK.open,
                background: rung.proved ? 'rgba(52, 211, 153, 0.07)' : undefined,
              }}
            >
              <div>
                <div className="font-semibold text-foreground">{rung.name}</div>
                <div className="text-[11px] font-medium" style={{ color: rung.proved ? INK.yes : INK.open }}>
                  {rung.proved ? 'lower bound proved' : 'open'}
                </div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">{rung.what}</div>
                <div className="text-foreground">{rung.result}</div>
                {rung.proved && <div className="text-xs text-muted-foreground">{rung.who}</div>}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </DemoFrame>
  );
}
