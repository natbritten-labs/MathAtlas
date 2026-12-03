'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, ToggleButton } from '@/components/shared/DemoControls';
import { toHex } from '@/lib/crypto/bytes';
import { randomInt, seededRng, type Rng } from '@/lib/crypto/random';
import {
  COLOUR_PAIRS,
  GRAPHS,
  chiSquaredTwoSample,
  chiSquaredUniform,
  colourPairIndex,
  gmwCommit,
  gmwOpen,
  gmwSimulate,
  type GmwCommitment,
} from '@/lib/crypto/zero-knowledge';
import { INK, label, makePlot, useCanvas } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { COLOUR_NAMES, GRAPH_COLOURS, GraphCanvas } from './graph';

/**
 * Zero knowledge, made visible. Beside each real transcript (a prover who knows a colouring,
 * answering a random edge) is a simulated one, made by someone who knows no colouring at all: pick
 * the edge first, give its ends two different colours, seal junk everywhere else. Both kinds open
 * the same six colour pairs equally often, so the transcripts carry nothing the verifier could not
 * have made alone.
 */

const GRAPH = GRAPHS.find((g) => g.colouring) ?? GRAPHS[0];
const COLOURING = GRAPH.colouring ?? [];
/** The 5% critical value of chi-squared with 5 degrees of freedom. */
const CRITICAL = 11.07;

interface Pair {
  realEdge: number;
  real: GmwCommitment;
  simEdge: number;
  sim: GmwCommitment;
}

function makePair(rng: Rng): Pair {
  const realEdge = randomInt(rng, GRAPH.edges.length);
  const real = gmwCommit(COLOURING, rng);
  const simEdge = randomInt(rng, GRAPH.edges.length);
  const sim = gmwSimulate(GRAPH, simEdge, rng);
  return { realEdge, real, simEdge, sim };
}

interface Counts {
  real: number[];
  sim: number[];
  n: number;
}

function addPairs(counts: Counts, rng: Rng, n: number): Counts {
  const real = counts.real.slice();
  const sim = counts.sim.slice();
  for (let i = 0; i < n; i++) {
    const p = makePair(rng);
    const a = gmwOpen(GRAPH, p.real, p.realEdge);
    const b = gmwOpen(GRAPH, p.sim, p.simEdge);
    real[colourPairIndex(a.colourU, a.colourV)]++;
    sim[colourPairIndex(b.colourU, b.colourV)]++;
  }
  return { real, sim, n: counts.n + n };
}

const EMPTY: Counts = { real: [0, 0, 0, 0, 0, 0], sim: [0, 0, 0, 0, 0, 0], n: 0 };

function Transcript({
  title,
  colour,
  round,
  edge,
  inside,
  ariaLabel,
}: {
  title: string;
  colour: string;
  round: GmwCommitment;
  edge: number;
  inside: boolean;
  ariaLabel: string;
}) {
  const opening = gmwOpen(GRAPH, round, edge);
  const shown = round.colours.map((c, i) => (inside || i === opening.u || i === opening.v ? c : null));
  return (
    <div className="min-w-0">
      <div className="px-3 pt-2 text-sm font-semibold" style={{ color: colour }}>
        {title}
      </div>
      <GraphCanvas graph={GRAPH} shown={shown} selectedEdge={edge} height={230} ariaLabel={ariaLabel} />
      <div className="space-y-0.5 px-3 pb-2 text-xs">
        <div>
          <span className="text-muted-foreground">edge </span>
          <span className="font-mono">
            {opening.u}–{opening.v}
          </span>
          <span className="text-muted-foreground"> opens </span>
          <span style={{ color: GRAPH_COLOURS[opening.colourU] }}>{COLOUR_NAMES[opening.colourU]}</span>
          <span className="text-muted-foreground"> and </span>
          <span style={{ color: GRAPH_COLOURS[opening.colourV] }}>{COLOUR_NAMES[opening.colourV]}</span>
        </div>
        <div className="break-all font-mono">
          <span className="text-muted-foreground">envelopes: </span>
          <span style={{ color: INK.hash }}>{round.commitments.map((c) => toHex(c).slice(0, 4)).join(' ')}</span>
        </div>
      </div>
    </div>
  );
}

export function SimulatorPanel() {
  const [index, setIndex] = useState(1);
  const [inside, setInside] = useState(false);
  const [counts, setCounts] = useState<Counts>(() => addPairs(EMPTY, seededRng(2026), 600));
  const [batch, setBatch] = useState(1);
  const pair = useMemo(() => makePair(seededRng(index * 7907 + 1)), [index]);

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 6], [0, 0.3], { left: 40, right: 10, top: 12, bottom: 34 });
      ctx.save();
      ctx.strokeStyle = INK.grid;
      ctx.fillStyle = INK.dim;
      ctx.font = '11px ui-sans-serif, system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (const v of [0, 0.1, 0.2, 0.3]) {
        ctx.beginPath();
        ctx.moveTo(plot.left, plot.y(v));
        ctx.lineTo(plot.left + plot.width, plot.y(v));
        ctx.stroke();
        ctx.fillText(v.toFixed(1), plot.left - 5, plot.y(v));
      }
      ctx.restore();
      const n = Math.max(1, counts.n);
      const groupW = plot.width / 6;
      const barW = Math.min(26, groupW * 0.32);
      COLOUR_PAIRS.forEach(([a, b], k) => {
        const cx = plot.x(k + 0.5);
        const r = counts.real[k] / n;
        const s = counts.sim[k] / n;
        ctx.fillStyle = INK.public;
        ctx.fillRect(cx - barW - 1, plot.y(r), barW, plot.y(0) - plot.y(r));
        ctx.fillStyle = INK.hash;
        ctx.fillRect(cx + 1, plot.y(s), barW, plot.y(0) - plot.y(s));
        for (const [c, dx] of [
          [a, -7],
          [b, 7],
        ] as const) {
          ctx.fillStyle = GRAPH_COLOURS[c];
          ctx.beginPath();
          ctx.arc(cx + dx, plot.y(0) + 14, 5, 0, 2 * Math.PI);
          ctx.fill();
        }
      });
      ctx.save();
      ctx.strokeStyle = INK.measured;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(plot.left, plot.y(1 / 6));
      ctx.lineTo(plot.left + plot.width, plot.y(1 / 6));
      ctx.stroke();
      ctx.restore();
      label(ctx, '1/6', plot.left + plot.width - 4, plot.y(1 / 6) - 9, INK.measured, 'right');
    },
    [counts],
  );

  const chiReal = chiSquaredUniform(counts.real);
  const chiSim = chiSquaredUniform(counts.sim);
  const chiBoth = chiSquaredTwoSample(counts.real, counts.sim);

  return (
    <>
      <div className="grid sm:grid-cols-2">
        <Transcript
          title="Real: the prover knows a colouring"
          colour={INK.public}
          round={pair.real}
          edge={pair.realEdge}
          inside={inside}
          ariaLabel="A real transcript: sealed vertices with one edge opened."
        />
        <div className="border-t sm:border-l sm:border-t-0">
          <Transcript
            title="Simulated: no colouring at all"
            colour={INK.hash}
            round={pair.sim}
            edge={pair.simEdge}
            inside={inside}
            ariaLabel="A simulated transcript: sealed vertices with one edge opened, made without knowing any colouring."
          />
        </div>
      </div>
      <canvas
        ref={ref}
        className="h-[200px] w-full border-t bg-background"
        role="img"
        aria-label="How often each of the six ordered pairs of distinct colours is opened, in real and in simulated transcripts. Both are close to one sixth."
      />
      <DemoControls>
        <Legend>
          <Key colour={INK.public}>real transcripts</Key>
          <Key colour={INK.hash}>simulated transcripts</Key>
          <Key colour={INK.measured} dashed>
            1/6 each
          </Key>
        </Legend>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setIndex((i) => i + 1)} primary>
            New pair
          </ActionButton>
          <ActionButton
            onClick={() => {
              setCounts((c) => addPairs(c, seededRng(batch * 104729 + 17), 1000));
              setBatch((b) => b + 1);
            }}
          >
            Add 1,000 of each
          </ActionButton>
          <ActionButton onClick={() => setCounts(EMPTY)}>Clear counts</ActionButton>
          <ToggleButton pressed={inside} onPressedChange={setInside} tone="rose">
            Look inside the sealed envelopes
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={counts.n.toLocaleString('en-US')} label="transcripts of each kind counted" />
          <DemoStat value={counts.n ? chiReal.toFixed(2) : '—'} label="χ² of real pairs against uniform" tone="emerald" />
          <DemoStat value={counts.n ? chiSim.toFixed(2) : '—'} label="χ² of simulated pairs against uniform" tone="violet" />
          <DemoStat
            value={counts.n ? chiBoth.toFixed(2) : '—'}
            label={`χ² of real against simulated (below ${CRITICAL} is no detectable difference at 5%)`}
            alarming={chiBoth > CRITICAL}
          />
        </div>
        <DemoCallout tone={inside ? 'rose' : 'emerald'}>
          {inside
            ? 'Inside, the two differ: the real envelopes hold a full proper colouring, the simulated ones only two colours on the chosen edge and blue everywhere else. No verifier can look inside, because the commitments hide their contents, so to the verifier the two are the same.'
            : 'The verifier sees sealed envelopes, an edge, and two different colours, and the simulated transcripts look exactly the same: same pairs, same frequencies. Anything the verifier could learn from a real proof, they could have produced alone. That is what zero knowledge means.'}
        </DemoCallout>
        <DemoNote>
          Both columns use the Petersen graph. A χ² statistic with 5 degrees of freedom is about 5 on average for genuinely uniform counts and
          exceeds {CRITICAL} only 5% of the time, so an occasional value above it is expected. The simulator picks the edge first, which works
          when the verifier picks at random; against a verifier who chooses edges some other way it guesses and starts again when wrong.
        </DemoNote>
      </DemoControls>
    </>
  );
}
