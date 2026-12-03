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
import {
  serveTea,
  teaNullDistribution,
  teaSelections,
  teaThreshold,
  teaWays,
  teaWaysAtLeast,
  type TeaServing,
} from '@/lib/statistics/testing';
import { mulberry32, type Rng } from '@/lib/statistics/random';
import { INK, disc, label, useCanvas, useChunkedLoop } from '../shared/canvas';
import { count, percent, pText } from './shared';

/**
 * Fisher's tea-tasting experiment. The reader serves a tray of cups to a
 * taster of known (or hidden) skill, sees how many she names correctly, and
 * reads the result against the distribution a pure guesser would produce.
 * The design of the experiment, the number of cups and the split, is theirs
 * to change.
 */

const HEIGHT = 436;
const ALPHA = 0.05;
const REPEAT = 1000;
const PLOT_TOP = 196;
const PLOT_BOTTOM = HEIGHT - 44;

const CUP_OPTIONS = [6, 8, 10, 12].map((value) => ({ value, label: `${value} cups` }));

interface Sim {
  rng: Rng;
  /** tally[k]: servings in which this taster got k right. */
  tally: number[];
  served: number;
  last: TeaServing;
  /** Servings still to run from a "repeat" press. */
  pending: number;
}

function serveOnce(sim: Sim, cups: number, milk: number, skill: number) {
  const serving = serveTea(sim.rng, cups, milk, skill);
  sim.tally[serving.correct]++;
  sim.served++;
  sim.last = serving;
}

function createSim(cups: number, milk: number, skill: number, seed: number): Sim {
  const rng = mulberry32(seed * 7919 + cups * 131 + milk * 17 + Math.round(skill * 100));
  const first = serveTea(rng, cups, milk, skill);
  const tally = new Array<number>(milk + 1).fill(0);
  tally[first.correct] = 1;
  return { rng, tally, served: 1, last: first, pending: 0 };
}

function drawCup(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, chosen: boolean) {
  disc(ctx, x, y, r + 3, 'rgba(148, 163, 184, 0.22)');
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = Math.max(2, r * 0.22);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + r * 0.6, y - r * 0.6);
  ctx.lineTo(x + r * 1.05, y - r * 1.05);
  ctx.stroke();
  disc(ctx, x, y, r, '#e2e8f0');
  disc(ctx, x, y, r * 0.78, '#b0855a');
  if (chosen) {
    ctx.strokeStyle = INK.estimate;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, r + 5.5, 0, 2 * Math.PI);
    ctx.stroke();
  }
}

function drawVerdict(ctx: CanvasRenderingContext2D, x: number, y: number, right: boolean) {
  ctx.strokeStyle = right ? INK.good : INK.bad;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (right) {
    ctx.moveTo(x - 5, y);
    ctx.lineTo(x - 1.5, y + 4);
    ctx.lineTo(x + 5.5, y - 4.5);
  } else {
    ctx.moveTo(x - 4, y - 4);
    ctx.lineTo(x + 4, y + 4);
    ctx.moveTo(x + 4, y - 4);
    ctx.lineTo(x - 4, y + 4);
  }
  ctx.stroke();
}

function skillText(skill: number): string {
  if (skill <= 0) return 'pure guessing';
  if (skill >= 1) return 'never wrong';
  return `${Math.round(skill * 100)}%`;
}

export function LadyTastingTea() {
  const [cups, setCups] = useState(8);
  const [milk, setMilk] = useState(4);
  const [skill, setSkill] = useState(0.5);
  const [hidden, setHidden] = useState(false);
  const [mysteries, setMysteries] = useState(0);
  const [seed, setSeed] = useState(1);
  const [, setTick] = useState(0);

  const sim = useMemo(() => createSim(cups, milk, skill, seed), [cups, milk, skill, seed]);

  useChunkedLoop(
    () => {
      const batch = Math.min(sim.pending, 25);
      for (let i = 0; i < batch; i++) serveOnce(sim, cups, milk, skill);
      sim.pending -= batch;
      setTick((t) => t + 1);
      return sim.pending > 0;
    },
    sim.pending > 0,
  );

  const ways = useMemo(() => teaWays(cups, milk), [cups, milk]);
  const dist = useMemo(() => teaNullDistribution(cups, milk), [cups, milk]);
  const selections = teaSelections(cups, milk);
  const threshold = teaThreshold(cups, milk, ALPHA);
  const correct = sim.last.correct;
  const waysAtLeast = teaWaysAtLeast(cups, milk, correct);
  const p = waysAtLeast / selections;
  const convincing = threshold !== null && correct >= threshold;
  let convincedCount = 0;
  if (threshold !== null) for (let k = threshold; k <= milk; k++) convincedCount += sim.tally[k];
  const perfectWays = ways[milk];

  const canvasRef = useCanvas(
    (ctx, width) => {
      // --- the tray ---
      label(ctx, `The tray: ${cups} cups in random order, ${milk} with the milk poured first`, 12, 14, INK.text);
      const pitch = Math.min(62, (width - 24) / cups);
      const r = Math.min(19, pitch / 2 - 4.5);
      const cupY = 78;
      ctx.fillStyle = INK.panel;
      ctx.beginPath();
      ctx.roundRect(width / 2 - (cups * pitch) / 2 - 4, 30, cups * pitch + 8, 134, 10);
      ctx.fill();
      const word = pitch >= 44;
      for (let i = 0; i < cups; i++) {
        const x = width / 2 + (i - (cups - 1) / 2) * pitch;
        const chosen = sim.last.chosen[i];
        const isMilk = sim.last.milkFirst[i];
        drawCup(ctx, x, chosen ? cupY - 12 : cupY, r, chosen);
        label(ctx, isMilk ? (word ? 'milk' : 'M') : word ? 'tea' : 'T', x, cupY + r + 18, isMilk ? INK.truth : INK.muted, 'center');
        if (chosen) drawVerdict(ctx, x, cupY + r + 38, isMilk);
      }
      label(
        ctx,
        `She names ${milk} cup${milk === 1 ? '' : 's'} as milk-first and gets ${correct} right`,
        width / 2,
        180,
        INK.estimate,
        'center',
      );

      // --- what a guesser would do ---
      const left = 14;
      const right = width - 14;
      const slot = (right - left) / (milk + 1);
      const barWidth = Math.min(64, slot * 0.72);
      const barX = (k: number) => left + (k + 0.5) * slot;
      let tallest = 0;
      for (let k = 0; k <= milk; k++) tallest = Math.max(tallest, dist[k], sim.tally[k] / sim.served);
      const y = (v: number) => PLOT_BOTTOM - (v / (tallest * 1.22)) * (PLOT_BOTTOM - PLOT_TOP);

      for (let k = 0; k <= milk; k++) {
        const extreme = k >= correct;
        const top = y(dist[k]);
        if (dist[k] > 0) {
          ctx.fillStyle = extreme ? INK.badSoft : INK.nullSoft;
          ctx.strokeStyle = extreme ? INK.bad : INK.null;
          ctx.lineWidth = 1.5;
          ctx.fillRect(barX(k) - barWidth / 2, top, barWidth, PLOT_BOTTOM - top);
          ctx.strokeRect(barX(k) - barWidth / 2, top, barWidth, PLOT_BOTTOM - top);
          const text = slot >= 50 ? `${count(ways[k])}/${count(selections)}` : count(ways[k]);
          label(ctx, text, barX(k), top - 10, extreme ? INK.bad : INK.null, 'center');
        }
        label(ctx, String(k), barX(k), PLOT_BOTTOM + 12, k === correct ? INK.estimate : INK.dim, 'center');
      }
      ctx.strokeStyle = INK.axis;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(left, PLOT_BOTTOM + 0.5);
      ctx.lineTo(right, PLOT_BOTTOM + 0.5);
      ctx.stroke();

      // the score that would convince at the 0.05 level
      if (threshold !== null && threshold > 0) {
        const tx = left + threshold * slot;
        ctx.save();
        ctx.strokeStyle = INK.bad;
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(tx, PLOT_TOP - 4);
        ctx.lineTo(tx, PLOT_BOTTOM);
        ctx.stroke();
        ctx.restore();
        const onLeft = tx > (left + right) / 2;
        label(ctx, onLeft ? 'p ≤ 0.05 →' : '← p > 0.05', tx + (onLeft ? -6 : 6), PLOT_TOP + 2, INK.bad, onLeft ? 'right' : 'left');
      }

      // this taster's own record
      if (sim.served > 1) {
        ctx.strokeStyle = INK.alt;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let k = 0; k <= milk; k++) {
          const py = y(sim.tally[k] / sim.served);
          if (k === 0) ctx.moveTo(barX(k), py);
          else ctx.lineTo(barX(k), py);
        }
        ctx.stroke();
        for (let k = 0; k <= milk; k++) disc(ctx, barX(k), y(sim.tally[k] / sim.served), 4.5, INK.alt);
      }

      // the observed score
      ctx.fillStyle = INK.estimate;
      ctx.beginPath();
      ctx.moveTo(barX(correct), PLOT_BOTTOM + 22);
      ctx.lineTo(barX(correct) - 6, PLOT_BOTTOM + 31);
      ctx.lineTo(barX(correct) + 6, PLOT_BOTTOM + 31);
      ctx.closePath();
      ctx.fill();
      label(ctx, 'number of milk-first cups named correctly', (left + right) / 2, HEIGHT - 8, INK.text, 'center');
    },
    // the simulation mutates in place; every render follows a tick or a control
    [sim, sim.served, cups, milk],
  );

  const changeCups = (next: number) => {
    setCups(next);
    setMilk(next / 2);
  };

  const mysteryTaster = () => {
    const rng = mulberry32(9001 + 77 * mysteries);
    const guessing = rng() < 0.35;
    setSkill(guessing ? 0 : Math.round(rng() * 20) / 20);
    setMysteries((m) => m + 1);
    setHidden(true);
  };

  return (
    <DemoFrame>
      <canvas
        ref={canvasRef}
        className="block w-full"
        style={{ height: HEIGHT }}
        role="img"
        aria-label={`A tray of ${cups} cups; the taster named ${correct} of the ${milk} milk-first cups correctly. Below, the chance of each score for a taster who is only guessing; the chance of at least ${correct} is ${pText(p)}.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => { serveOnce(sim, cups, milk, skill); setTick((t) => t + 1); }}>
            Serve the tea
          </ActionButton>
          <ActionButton
            onClick={() => { sim.pending += REPEAT; setTick((t) => t + 1); }}
            disabled={sim.pending > 0}
          >
            Repeat {count(REPEAT)} times
          </ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>Start again</ActionButton>
          <ActionButton onClick={mysteryTaster}>Mystery taster</ActionButton>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3">
            <OptionGroup aria-label="Number of cups" options={CUP_OPTIONS} value={cups} onValueChange={changeCups} />
            <LabeledSlider
              label="Cups with the milk poured first"
              value={milk}
              displayValue={`${milk} of ${cups}`}
              min={1}
              max={cups - 1}
              onValueChange={setMilk}
            />
          </div>
          {hidden ? (
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span>This taster’s skill is hidden. Serve her some trays and judge from the results.</span>
              <ActionButton onClick={() => setHidden(false)}>Reveal her skill</ActionButton>
            </div>
          ) : (
            <LabeledSlider
              label="The taster’s true skill (the experimenter cannot see this)"
              value={Math.round(skill * 100)}
              displayValue={skillText(skill)}
              min={0}
              max={100}
              step={5}
              tone="violet"
              onValueChange={(v) => setSkill(v / 100)}
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${correct} of ${milk}`} label="right on this tray" tone="amber" />
          <DemoStat
            value={`${count(waysAtLeast)}/${count(selections)} = ${pText(p)}`}
            label={`p-value: chance a guesser gets ${correct} or more right`}
            tone="rose"
          />
          <DemoStat value={count(sim.served)} label="trays served to this taster" tone="violet" />
          <DemoStat
            value={threshold === null ? '—' : percent(convincedCount / sim.served, sim.served >= 100 ? 1 : 0)}
            label={
              threshold === null
                ? 'no score can reach p ≤ 0.05 with this design'
                : `of her trays reach p ≤ 0.05 (${threshold} or more right)`
            }
            tone="violet"
          />
        </div>

        <DemoCallout tone={convincing ? 'rose' : 'cyan'}>
          {convincing ? (
            <>
              Only {count(waysAtLeast)} of the {count(selections)} equally likely selections do this well, so a taster
              who was merely guessing would score {correct} or more with probability {pText(p)}. Either she can tell
              the cups apart or something rare has happened.
            </>
          ) : (
            <>
              A taster who was merely guessing would get {correct} or more right in {count(waysAtLeast)} of the{' '}
              {count(selections)} equally likely selections: p = {pText(p)}. That is too common to count against
              guessing, though it does not show that she <em>is</em> guessing.
            </>
          )}{' '}
          {threshold === null ? (
            <>
              With this design even a perfect score has p = {count(perfectWays)}/{count(selections)}, so no result
              could be convincing: the experiment is too small to learn anything.
            </>
          ) : hidden ? (
            <>One tray settles little. Repeat it and compare the violet record with the sky bars.</>
          ) : skill <= 0 ? (
            <>
              This taster really is guessing, so over many trays her violet record settles onto the sky bars, and she
              still reaches p ≤ 0.05 now and then by luck.
            </>
          ) : (
            <>
              This taster’s skill is {skillText(skill)}; press Repeat to see how often a taster that good produces a
              convincing tray.
            </>
          )}
        </DemoCallout>

        <DemoNote>
          Every cup looks the same; the word beneath it says what was really poured first. Amber rings mark the cups
          she names as milk-first, with a green tick or a red cross for each. Sky bars give the chance of each score
          for a pure guesser, as a count of selections out of {count(selections)}; the rose bars are the scores at
          least as good as hers, and their total is the p-value. Violet dots are this taster’s own record over all the
          trays served so far. Her skill sets how strongly a milk-first cup stands out against her cup-to-cup noise;
          she always names the {milk} that seem most milk-first.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
