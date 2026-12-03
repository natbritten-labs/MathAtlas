'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { freshSeed, seededRng, type Rng } from '@/lib/crypto/random';
import { GRAPHS, gmwCaughtAt, roundsForConfidence, searchColourings, survivalProbability } from '@/lib/crypto/zero-knowledge';
import { INK, drawAxes, drawCurve, makePlot, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';

/**
 * Many cheating proofs at once. A cheater whose colouring gets b of the E edges wrong survives a
 * round with chance 1 − b/E, so t rounds with (1 − b/E)ᵗ. The plot puts that curve beside the share
 * of simulated proofs still standing after each round.
 */

interface Tally {
  /** caught[t] = proofs caught in round t (1-based). */
  caught: number[];
  survivedAll: number;
  done: number;
  running: boolean;
  /** The settings it was run with, so a frame that runs before a re-render adds nothing stale. */
  key: string;
}

function emptyTally(key: string, rounds: number, running: boolean): Tally {
  return { caught: new Array(rounds + 1).fill(0), survivedAll: 0, done: 0, running, key };
}

export function CheaterPanel() {
  const [graphId, setGraphId] = useState('odd-wheel');
  const [rounds, setRounds] = useState(40);
  const [trials, setTrials] = useState(1000);
  const [tally, setTally] = useState<Tally>(() => emptyTally('odd-wheel/40/1000', 40, true));
  const tallyRef = useRef<Tally>(tally);
  const rngRef = useRef<Rng>(seededRng(404));
  const graph = GRAPHS.find((g) => g.id === graphId) ?? GRAPHS[1];
  const { cheat, cheatBad } = useMemo(() => searchColourings(graph), [graph]);
  const E = graph.edges.length;

  const key = `${graphId}/${rounds}/${trials}`;

  const restart = (gid = graphId, r = rounds, tr = trials) => {
    rngRef.current = seededRng(freshSeed());
    tallyRef.current = emptyTally(`${gid}/${r}/${tr}`, r, true);
    setTally(tallyRef.current);
  };

  useChunkedLoop(
    (budgetMs) => {
      const cur = tallyRef.current;
      if (!cur.running) return false;
      if (cur.key !== key) return true;
      const next: Tally = { ...cur, caught: cur.caught.slice() };
      const start = performance.now();
      while (next.done < trials && performance.now() - start < budgetMs) {
        for (let k = 0; k < 50 && next.done < trials; k++) {
          const at = gmwCaughtAt(graph, cheat, rounds, rngRef.current);
          if (at === null) next.survivedAll++;
          else next.caught[at]++;
          next.done++;
        }
      }
      next.running = next.done < trials;
      tallyRef.current = next;
      setTally(next);
      return next.running;
    },
    tally.running,
  );

  const empirical = useMemo(() => {
    const out: [number, number][] = [];
    if (tally.done === 0) return out;
    let alive = tally.done;
    out.push([0, 1]);
    for (let t = 1; t <= rounds; t++) {
      out.push([t, alive / tally.done]);
      alive -= tally.caught[t] ?? 0;
      out.push([t, alive / tally.done]);
    }
    return out;
  }, [tally, rounds]);

  const theory = useMemo(
    () => Array.from({ length: 201 }, (_, i) => [(rounds * i) / 200, survivalProbability(cheatBad, E, (rounds * i) / 200)] as [number, number]),
    [rounds, cheatBad, E],
  );

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, rounds], [0, 1.02], { left: 46, right: 14, top: 14, bottom: 40 });
      const step = rounds <= 20 ? 5 : rounds <= 60 ? 10 : 25;
      const xt: number[] = [];
      for (let t = 0; t <= rounds; t += step) xt.push(t);
      if (xt[xt.length - 1] !== rounds && rounds - xt[xt.length - 1] >= step / 2) xt.push(rounds);
      drawAxes(ctx, plot, xt, [0, 0.25, 0.5, 0.75, 1], { xLabel: 'rounds', yLabel: 'share still believed', fmtY: (v) => v.toFixed(2) });
      drawCurve(ctx, plot, [[0, 1], [rounds, 1]], INK.public, 1.5);
      drawCurve(ctx, plot, theory, INK.measured, 2, [6, 5]);
      if (empirical.length) drawCurve(ctx, plot, empirical, INK.attack, 2.2);
    },
    [theory, empirical, rounds],
  );

  const empiricalEnd = tally.done ? tally.survivedAll / tally.done : null;
  const theoryEnd = survivalProbability(cheatBad, E, rounds);
  const million = roundsForConfidence(cheatBad / E, 1e-6);
  const fmt = (p: number) => (p === 0 ? '0' : p < 1e-3 ? p.toExponential(1) : p.toFixed(3));

  return (
    <>
      <canvas
        ref={ref}
        className="h-[300px] w-full bg-background"
        role="img"
        aria-label="The share of cheating proofs that survive each round: the theoretical curve one minus b over E to the power t, and the share measured over many simulated proofs."
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.measured} dashed>
            (1 − b/E)<sup>t</sup>
          </Key>
          <Key colour={INK.attack}>cheating proofs still standing</Key>
          <Key colour={INK.public}>honest prover: always passes</Key>
        </Legend>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Graph</span>
          <OptionGroup<string>
            aria-label="Graph"
            options={GRAPHS.map((g) => ({ value: g.id, label: g.name }))}
            value={graphId}
            onValueChange={(v) => {
              setGraphId(v);
              restart(v);
            }}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider
            label="Rounds per proof"
            min={1}
            max={150}
            value={rounds}
            onValueChange={(v) => {
              setRounds(v);
              restart(graphId, v);
            }}
          />
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs text-muted-foreground">Proofs</span>
            <OptionGroup<number>
              aria-label="Number of proofs"
              options={[
                { value: 100, label: '100' },
                { value: 1000, label: '1,000' },
                { value: 10000, label: '10,000' },
              ]}
              value={trials}
              onValueChange={(v) => {
                setTrials(v);
                restart(graphId, rounds, v);
              }}
            />
            <ActionButton onClick={() => restart()} primary={!tally.running}>
              Run again
            </ActionButton>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${cheatBad} of ${E}`} label="edges the cheater gets wrong (b of E)" tone="rose" />
          <DemoStat value={fmt(theoryEnd)} label={`predicted survival after ${rounds} rounds`} />
          <DemoStat
            value={empiricalEnd === null ? '—' : fmt(empiricalEnd)}
            label={`measured: ${tally.survivedAll.toLocaleString('en-US')} of ${tally.done.toLocaleString('en-US')} proofs survived`}
            tone="rose"
          />
          <DemoStat value={million === null ? '—' : million.toLocaleString('en-US')} label="rounds to push survival below one in a million" />
        </div>
        <DemoCallout>
          {`Each round catches this cheater with chance ${cheatBad}/${E}, so a single round proves little. But the rounds are independent, and the chances multiply: ${rounds} rounds leave ${fmt(theoryEnd)}, and ${million ?? '—'} rounds leave less than one in a million. A cheater with only one wrong edge is the hardest to catch; any more and the curve falls faster.`}
        </DemoCallout>
        <DemoNote>
          Each proof picks a random edge every round and stops at the first one whose ends share a colour. The trials skip the hashing: because a
          commitment cannot be opened two ways, a round’s outcome depends only on which edge is picked. The dashed curve is exact; the red one
          is measured.
        </DemoNote>
      </DemoControls>
    </>
  );
}
