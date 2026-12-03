'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
} from '@/components/shared/DemoControls';
import {
  MIU_AXIOM,
  MIU_MAX_PROOF,
  MIU_RULES,
  MIU_WIDTH,
  type Proof,
  type ProofSearch,
  advanceProofSearch,
  checkProof,
  corruptProof,
  createProofSearch,
  foundProof,
  iCount,
  isWellFormed,
  searchDepthOf,
  searchPath,
} from '@/lib/pnp/if-equal';
import { INK, disc, drawAxes, drawCurve, label, makePlot, useAnimationLoop, useCanvas, useChunkedLoop } from '../shared/canvas';
import { count } from './shared';

/**
 * Checking a proof against finding one, in a formal system small enough to
 * hold in the head: Hofstadter's MIU strings. Left, the checker redoes one
 * rule application per line. Right, the searcher tries every proof of length
 * 1, 2, 3, … until the theorem turns up. Below, the two costs on one chart.
 */

const PRESETS = ['MIU', 'MUIIU', 'MUII', 'MUUI', 'MUUUUI', 'MUUIUUIU', 'MU'];
const ROWS = MIU_MAX_PROOF + 1;
/** log₂ of the widest layer the tree is scaled to. */
const WIDEST = 14;
const HYPOTHETICAL_EXPONENT = 3;

/** Where line number `id` sits in the picture of the search. */
function nodeX(s: ProofSearch, id: number, depth: number, cx: number, half: number): number {
  const size = s.layers[depth].newLines;
  const spread = half * Math.max(0.03, Math.min(1, Math.log2(size + 1) / WIDEST));
  return cx + ((2 * (id - s.layerStart[depth] + 0.5)) / Math.max(1, size) - 1) * spread;
}

export function TheProofFinder() {
  const [target, setTarget] = useState('MUUI');
  const [draft, setDraft] = useState('MUUI');
  const [run, setRun] = useState(0);
  const [, setTick] = useState(0);
  const [searching, setSearching] = useState(true);
  const [flips, setFlips] = useState<Array<[number, number]>>([]);
  const [revealed, setRevealed] = useState(0);
  const [checking, setChecking] = useState(false);
  const clock = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const search = useMemo(() => createProofSearch(target), [target, run]);
  /** A search with no reachable target, run once in the background: the cost of every proof length. */
  const reference = useMemo(() => createProofSearch('MU'), []);
  const [referenceRunning, setReferenceRunning] = useState(true);

  useChunkedLoop(
    () => {
      const more = advanceProofSearch(search, Math.max(1, Math.ceil(search.candidates * 0.07)));
      setTick((t) => t + 1);
      return more;
    },
    searching,
    {
      onDone: () => {
        setSearching(false);
        setRevealed(0);
        setChecking(true);
      },
    },
  );
  useChunkedLoop(
    () => {
      const more = advanceProofSearch(reference, 2500);
      setTick((t) => t + 1);
      return more;
    },
    referenceRunning,
    { onDone: () => setReferenceRunning(false) },
  );

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const proof: Proof | null = useMemo(() => foundProof(search), [search, search.found]);
  const shown: Proof | null = useMemo(
    () => (proof ? flips.reduce((p, [step, symbol]) => corruptProof(p, step, symbol), proof) : null),
    [proof, flips],
  );
  const check = shown ? checkProof(target, shown) : null;
  const limit = check && shown ? (check.failedAt === null ? shown.length : Math.min(shown.length, check.failedAt + 1)) : 0;
  const verdictIn = check !== null && revealed >= limit;

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.28) return;
    clock.current = 0;
    setRevealed((r) => Math.min(limit, r + 1));
  }, checking && revealed < limit);

  const begin = (next: string) => {
    setTarget(next);
    setDraft(next);
    setRun((r) => r + 1);
    setFlips([]);
    setRevealed(0);
    setChecking(false);
    setSearching(true);
  };

  const flip = (step: number, symbol: number) => {
    setFlips((f) => {
      const without = f.filter(([s, k]) => s !== step || k !== symbol);
      return without.length === f.length ? [...f, [step, symbol]] : without;
    });
    setRevealed(0);
    clock.current = 0;
    setChecking(true);
  };

  const cleaned = draft.toUpperCase().replace(/[^MIU]/g, '');
  const draftOk = isWellFormed(cleaned);

  const depthNow = search.layers.length - 1;
  const gaveUp = search.done && search.found < 0;
  const impossible = iCount(target) % 3 === 0;

  // ---- The searcher's tree ------------------------------------------------
  const treeRef = useCanvas(
    (ctx, width, height) => {
      const left = 30;
      const right = width < 420 ? 62 : 78;
      const top = 26;
      const rowH = (height - top - 8) / ROWS;
      const cx = left + (width - left - right) / 2;
      const half = (width - left - right) / 2 - 4;
      const y = (d: number) => top + rowH * (d + 0.5);
      label(ctx, 'steps', 4, 12, INK.dim);
      label(ctx, 'tried', width - 6, 12, INK.dim, 'right');

      for (let d = 0; d < ROWS; d++) {
        label(ctx, String(d), 10, y(d), d < search.layers.length ? INK.text : INK.muted);
        if (d >= search.layers.length) continue;
        const layer = search.layers[d];
        if (d > 0) label(ctx, count(layer.candidates), width - 6, y(d), INK.hard, 'right');
        const size = layer.newLines;
        if (size === 0) continue;
        const spread = half * Math.max(0.03, Math.min(1, Math.log2(size + 1) / WIDEST));
        const dots = Math.min(size, Math.floor((2 * spread) / 5) + 1);
        // Edges to the line each sampled line was derived from.
        if (d > 0) {
          ctx.strokeStyle = INK.hardSoft;
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let i = 0; i < dots; i++) {
            const id = search.layerStart[d] + Math.floor((i * size) / dots);
            ctx.moveTo(nodeX(search, id, d, cx, half), y(d));
            ctx.lineTo(nodeX(search, search.parent[id], d - 1, cx, half), y(d - 1));
          }
          ctx.stroke();
        }
        for (let i = 0; i < dots; i++) {
          const id = search.layerStart[d] + Math.floor((i * size) / dots);
          disc(ctx, nodeX(search, id, d, cx, half), y(d), dots > 40 ? 1.6 : 2.6, INK.hard);
        }
      }
      // The line being extended right now.
      if (!search.done && search.cursor < search.lines.length) {
        const d = searchDepthOf(search, search.cursor);
        disc(ctx, nodeX(search, search.cursor, d, cx, half), y(d), 4, INK.accent);
      }
      // The proof that was found.
      if (search.found >= 0) {
        const path = searchPath(search, search.found);
        ctx.strokeStyle = INK.witness;
        ctx.lineWidth = 2.5;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        path.forEach((id, d) => {
          const px = nodeX(search, id, d, cx, half);
          if (d === 0) ctx.moveTo(px, y(d));
          else ctx.lineTo(px, y(d));
        });
        ctx.stroke();
        path.forEach((id, d) => disc(ctx, nodeX(search, id, d, cx, half), y(d), 4, INK.witness));
        const last = path.length - 1;
        const px = nodeX(search, search.found, last, cx, half);
        ctx.strokeStyle = INK.yes;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, y(last), 7.5, 0, 2 * Math.PI);
        ctx.stroke();
        label(ctx, target, px + 12 > width - right - 60 ? px - 12 : px + 12, y(last), INK.yes, px + 12 > width - right - 60 ? 'right' : 'left');
      }
      label(ctx, MIU_AXIOM, cx + 10, y(0), INK.text);
    },
    [search, search.candidates, search.done, target],
  );

  // ---- The two costs ------------------------------------------------------
  const chartRef = useCanvas(
    (ctx, width, height) => {
      const yMax = 5.6;
      const plot = makePlot(width, height, [0.5, MIU_MAX_PROOF + 0.5], [0, yMax], { left: 50, right: 14, top: 14, bottom: 40 });
      drawAxes(
        ctx,
        plot,
        Array.from({ length: MIU_MAX_PROOF }, (_, i) => i + 1).filter((d) => width > 480 || d % 2 === 0),
        [0, 1, 2, 3, 4, 5],
        { xLabel: 'steps in the proof, n', yLabel: 'work (log scale)', fmtY: (v) => (v === 0 ? '1' : v === 1 ? '10' : `10^${v}`) },
      );
      const lengths = Array.from({ length: MIU_MAX_PROOF }, (_, i) => i + 1);
      // If P = NP: some polynomial. The exponent is an arbitrary illustration.
      drawCurve(ctx, plot, lengths.map((d) => [d, HYPOTHETICAL_EXPONENT * Math.log10(d)]), INK.open, 2, [6, 5]);
      // Checking: one rule application per step.
      drawCurve(ctx, plot, lengths.map((d) => [d, Math.log10(d)]), INK.easy, 2.5);
      // Searching: everything tried before all proofs of length n have been examined.
      const cumulative = (s: ProofSearch) => {
        const pts: [number, number][] = [];
        let sum = 0;
        const complete = s.done ? s.layers.length - 1 : s.layers.length - 2;
        for (let d = 1; d <= complete; d++) {
          sum += s.layers[d].candidates;
          pts.push([d, Math.log10(Math.max(1, sum))]);
        }
        return pts;
      };
      const whole = cumulative(reference);
      drawCurve(ctx, plot, whole, INK.hardSoft, 2.5);
      const mine = cumulative(search);
      drawCurve(ctx, plot, mine, INK.hard, 2.5);
      for (const [d, v] of mine) disc(ctx, plot.x(d), plot.y(v), 3.5, INK.hard);
      const end = plot.left + plot.width - 6;
      if (whole.length) label(ctx, 'searching: candidates tried', end, plot.y(whole[whole.length - 1][1]) + 14, INK.hard, 'right');
      label(ctx, `if P = NP: a polynomial, say n^${HYPOTHETICAL_EXPONENT} (hypothetical)`, end, plot.y(HYPOTHETICAL_EXPONENT * Math.log10(MIU_MAX_PROOF)) - 12, INK.open, 'right');
      label(ctx, 'checking: n steps', end, plot.y(Math.log10(MIU_MAX_PROOF)) + 13, INK.easy, 'right');
    },
    [search, search.candidates, search.done, reference.candidates, reference.done],
  );

  const stepsChecked = check ? Math.min(revealed, limit) : 0;

  return (
    <DemoFrame>
      <div className="grid lg:grid-cols-2">
        {/* The checker */}
        <div className="min-w-0 border-b p-3 lg:border-b-0 lg:border-r" style={{ background: INK.background }}>
          <div className="mb-2 flex items-baseline justify-between gap-3 text-xs">
            <span className="font-semibold" style={{ color: INK.easy }}>
              The checker: given a proof, redo each step
            </span>
            <span className="font-mono" style={{ color: INK.dim }}>
              theorem: <span style={{ color: INK.text }}>{target}</span>
            </span>
          </div>
          <div className="overflow-x-auto">
            <ol className="min-w-max space-y-1 font-mono text-xs" aria-label={`Proof of ${target}`}>
              <li className="flex items-center gap-2">
                <span className="w-24 shrink-0" style={{ color: INK.dim }}>
                  axiom
                </span>
                <span className="tracking-[0.2em]" style={{ color: INK.text }}>
                  {MIU_AXIOM}
                </span>
              </li>
              {shown?.map((step, i) => {
                const seen = i < revealed;
                const failed = seen && check?.failedAt === i;
                const colour = failed ? INK.hard : seen ? INK.easy : INK.muted;
                return (
                  <li key={i} className="flex items-center gap-2">
                    <span className="w-24 shrink-0" style={{ color: colour }}>
                      {i + 1}. {MIU_RULES[step.rule].name.toLowerCase()} {failed ? '✗' : seen ? '✓' : ''}
                    </span>
                    <span className="flex">
                      <span className="flex h-6 w-3.5 items-center justify-center" style={{ color: INK.text }}>
                        M
                      </span>
                      {step.line
                        .slice(1)
                        .split('')
                        .map((ch, k) => {
                          const changed = flips.some(([s, at]) => s === i && at === k + 1);
                          return (
                            <button
                              key={k}
                              type="button"
                              onClick={() => flip(i, k + 1)}
                              aria-label={`Line ${i + 1}, symbol ${k + 2}: ${ch}. Tap to change it.`}
                              className="flex h-6 w-3.5 items-center justify-center rounded-sm hover:bg-white/10"
                              style={{
                                color: changed ? '#0f172a' : INK.text,
                                background: changed ? INK.hard : undefined,
                              }}
                            >
                              {ch}
                            </button>
                          );
                        })}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
          <p className="mt-3 text-xs" style={{ color: INK.dim }} aria-live="polite">
            {!shown
              ? gaveUp
                ? 'No proof to check: the searcher found none.'
                : 'Waiting for the searcher to hand over a proof…'
              : !verdictIn
                ? `Checking step ${Math.min(revealed + 1, shown.length)} of ${shown.length}…`
                : check?.valid
                  ? `Accepted. Every step is a legal rule application and the last line is ${target}.`
                  : `Rejected at step ${(check?.failedAt ?? 0) + 1}: ${check?.reason}.`}
          </p>
        </div>

        {/* The searcher */}
        <div className="min-w-0" style={{ background: INK.background }}>
          <div className="px-3 pt-3 text-xs font-semibold" style={{ color: INK.hard }}>
            The searcher: given only the theorem, try every proof
          </div>
          <canvas
            ref={treeRef}
            className="block w-full"
            style={{ height: 380 }}
            role="img"
            aria-label={`Breadth-first search for a proof of ${target}: ${count(search.candidates)} rule applications tried, reaching proofs of ${depthNow} steps.${
              search.found >= 0 ? ' A proof has been found.' : ''
            }`}
          />
        </div>
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">Theorem to prove:</span>
          {PRESETS.map((p) => (
            <ActionButton key={p} onClick={() => begin(p)} primary={p === target} className="font-mono">
              {p}
            </ActionButton>
          ))}
        </div>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (draftOk) begin(cleaned);
          }}
        >
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            Or type your own (M, then I and U)
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={MIU_WIDTH}
              spellCheck={false}
              autoCapitalize="characters"
              className="w-40 rounded-md border bg-background px-2 py-1 font-mono text-sm uppercase text-foreground"
            />
          </label>
          <ActionButton onClick={() => draftOk && begin(cleaned)} disabled={!draftOk}>
            Search for a proof
          </ActionButton>
        </form>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSearching((s) => !s)} disabled={search.done} primary>
            {searching ? 'Pause the search' : 'Play the search'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSearching(false);
              const more = advanceProofSearch(search, 1);
              setTick((t) => t + 1);
              if (!more) {
                setRevealed(0);
                setChecking(true);
              }
            }}
            disabled={search.done}
          >
            Step
          </ActionButton>
          <ActionButton onClick={() => begin(target)}>Reset</ActionButton>
          <ActionButton
            onClick={() => {
              setRevealed(0);
              clock.current = 0;
              setChecking(true);
            }}
            disabled={!shown}
          >
            Check the proof again
          </ActionButton>
          <ActionButton
            onClick={() => {
              setFlips([]);
              setRevealed(0);
              setChecking(true);
            }}
            disabled={flips.length === 0}
          >
            Undo my changes
          </ActionButton>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={proof ? proof.length : gaveUp ? 'none' : '…'} label="steps in the shortest proof" tone="amber" />
          <DemoStat value={count(search.candidates)} label="rule applications the searcher tried" tone="rose" />
          <DemoStat value={shown ? `${stepsChecked} of ${shown.length}` : '—'} label="rule applications the checker redid" tone="cyan" />
          <DemoStat
            value={proof && check?.valid && verdictIn ? `${count(Math.round(search.candidates / proof.length))}×` : '—'}
            label="searching cost ÷ checking cost"
          />
        </div>
      </DemoControls>

      <div className="border-t" style={{ background: INK.background }}>
        <canvas
          ref={chartRef}
          className="block w-full"
          style={{ height: 260 }}
          role="img"
          aria-label="Work against proof length on a log scale: checking grows in a straight line, the number of candidates the searcher tries grows geometrically, and a dashed curve marks the polynomial that P = NP would promise."
        />
      </div>
      <DemoControls>
        <DemoCallout tone={gaveUp ? 'rose' : 'indigo'}>
          {gaveUp ? (
            <>
              No proof of {target} has {MIU_MAX_PROOF} steps or fewer: the searcher tried all {count(search.candidates)}{' '}
              candidates.{' '}
              {impossible
                ? `And none ever will. Rule 2 doubles the number of I’s and rule 3 removes three of them, so starting from one I the count is never a multiple of 3, and ${target} has ${iCount(target)}. That argument is made about the system from outside it; no amount of searching inside would have settled the question.`
                : 'A longer proof may exist; this search does not say.'}
            </>
          ) : (
            <>
              “Is there a proof of this statement at most n symbols long?” is an NP problem for any reasonable formal
              system: the proof itself is the certificate, and checking it is mechanical. So if P = NP, that question
              would have a polynomial-time algorithm, for this toy system and equally for the systems in which real
              mathematics is written. That is the dashed curve. Nobody has such an algorithm, and most researchers
              believe none exists.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          The system is the MIU puzzle from Douglas Hofstadter’s <em>Gödel, Escher, Bach</em>: one axiom, MI, and four
          rules ({MIU_RULES.map((r) => `${r.name.toLowerCase()}: ${r.pattern}`).join('; ')}). To keep the search finite a
          line may be at most {MIU_WIDTH} symbols long, and the searcher stops at {MIU_MAX_PROOF} steps. Tap any I or U
          in the proof to change it and the sky ticks stop at the line that no longer follows. Each row of the tree
          holds the lines first reached by proofs of that length (rose; a sample when there are too many to draw); the
          amber path is the proof found, and the faint rose curve on the chart is the same search carried to{' '}
          {MIU_MAX_PROOF} steps. A dozen steps of a toy system show a trend and prove nothing about large n.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
