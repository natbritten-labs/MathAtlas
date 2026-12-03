'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { MathText } from '@/components/shared/MathText';
import { QUERY_STRATEGIES, buildOracle, guessingMachine, oracleFromSet } from '@/lib/pnp/barriers';
import { INK, MONO, disc, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { bits, count } from './shared';

/**
 * Part 2 of Oracle Worlds: Baker, Gill and Solovay's construction, run on a
 * list of five deterministic strategies. Each stage picks a fresh length,
 * runs one strategy against B as built so far, and then adds or withholds a
 * single string so that the strategy's answer is wrong.
 */

const SECONDS_PER_STAGE = 2.6;
const QUERY_PART = 0.7;
const RESOLVE_AT = 0.82;
const PAST_QUERY = 'rgba(56, 189, 248, 0.45)';

type Order = 'listed' | 'reversed';

export function OracleConstruction() {
  const [order, setOrder] = useState<Order>('listed');
  const strategies = useMemo(() => (order === 'listed' ? QUERY_STRATEGIES : [...QUERY_STRATEGIES].reverse()), [order]);
  const staged = useMemo(() => buildOracle(strategies), [strategies]);
  const { stages } = staged;
  const [time, setTime] = useState(stages.length);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(time);
  const jump = (next: number) => {
    clock.current = next;
    setTime(next);
  };

  useAnimationLoop((dt) => {
    jump(Math.min(stages.length, clock.current + dt / SECONDS_PER_STAGE));
    if (clock.current >= stages.length) setPlaying(false);
  }, playing);

  const longest = Math.max(...stages.map((s) => Math.max(s.n, ...s.queries.map((q) => q.length))));
  const current = Math.min(stages.length - 1, Math.floor(time));
  const finished = time >= stages.length;
  const progress = (i: number) => Math.max(0, Math.min(1, time - i));
  const shown = (i: number) => Math.floor(Math.min(1, progress(i) / QUERY_PART) * stages[i].queries.length);
  const resolved = (i: number) => progress(i) >= RESOLVE_AT;
  const defeated = stages.filter((_, i) => resolved(i)).length;
  const oracle = useMemo(() => oracleFromSet(staged.members), [staged]);

  const canvasRef = useCanvas(
    (ctx, width, height) => {
      const left = 50;
      const right = 10;
      const top = 30;
      const rowHeight = (height - top - 8) / longest;
      const stripWidth = width - left - right;
      const stripHeight = Math.max(6, Math.min(16, rowHeight - 6));
      const rowY = (length: number) => top + (length - 1) * rowHeight + (rowHeight - stripHeight) / 2;
      const cellX = (length: number, index: number) => left + (index / 2 ** length) * stripWidth;
      const cellWidth = (length: number) => stripWidth / 2 ** length;

      const active = finished ? null : stages[current];
      label(
        ctx,
        active
          ? `Stage ${current + 1}: “${active.strategy.name}” on input n = ${active.n}`
          : `B is built: ${staged.members.size} strings, ${stages.length} machines defeated`,
        left,
        14,
        INK.text,
      );

      for (let length = 1; length <= longest; length++) {
        const y = rowY(length);
        const owner = stages.findIndex((s) => s.n === length);
        ctx.fillStyle = INK.panel;
        ctx.fillRect(left, y, stripWidth, stripHeight);
        label(ctx, `n = ${length}`, left - 6, y + stripHeight / 2, owner >= 0 && progress(owner) > 0 ? INK.text : INK.muted, 'right', MONO);
        // Cell boundaries while the cells are wide enough to see.
        if (cellWidth(length) >= 5) {
          ctx.strokeStyle = INK.grid;
          ctx.lineWidth = 1;
          for (let index = 1; index < 2 ** length; index++) {
            const x = Math.round(cellX(length, index)) + 0.5;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + stripHeight);
            ctx.stroke();
          }
        }
      }

      stages.forEach((stage, i) => {
        if (progress(i) <= 0) return;
        const isCurrent = !finished && i === current;
        const upTo = shown(i);
        for (let k = 0; k < upTo; k++) {
          const q = stage.queries[k];
          const w = cellWidth(q.length);
          ctx.fillStyle = q.answer ? INK.yes : isCurrent ? INK.easy : PAST_QUERY;
          ctx.fillRect(cellX(q.length, q.index) + (w >= 5 ? 1 : 0), rowY(q.length) + 1, Math.max(1, w - (w >= 5 ? 2 : 0)), stripHeight - 2);
        }
        if (isCurrent) {
          ctx.strokeStyle = INK.accent;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(left - 1, rowY(stage.n) - 1, stripWidth + 2, stripHeight + 2);
        }
        if (!resolved(i)) return;
        const y = rowY(stage.n);
        if (stage.planted === null) {
          ctx.save();
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = INK.hard;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(left - 1, y - 1, stripWidth + 2, stripHeight + 2);
          ctx.restore();
          label(ctx, 'left empty', left + stripWidth - 6, y + stripHeight / 2, INK.hard, 'right');
        } else {
          const x = cellX(stage.n, stage.planted) + cellWidth(stage.n) / 2;
          disc(ctx, x, y + stripHeight / 2, 6.5, INK.background);
          disc(ctx, x, y + stripHeight / 2, 5, INK.witness);
        }
      });
    },
    [staged, time, longest, current, finished],
  );

  const play = () => {
    if (finished) jump(0);
    setPlaying(true);
  };
  const step = () => {
    setPlaying(false);
    jump(clock.current >= stages.length ? 1 : Math.min(stages.length, Math.floor(clock.current + 1e-9) + 1));
  };
  const reset = () => {
    setPlaying(false);
    jump(0);
  };
  const changeOrder = (next: Order) => {
    setOrder(next);
    setPlaying(false);
    jump(stages.length);
  };

  const stage = stages[current];
  const heardYes = stage.queries.filter((q) => q.answer).length;

  return (
    <>
      <div className="border-t" style={{ background: INK.background }}>
        <canvas
          ref={canvasRef}
          className="block w-full"
          style={{ height: 360 }}
          role="img"
          aria-label={`The oracle B drawn as one row of strings for each length from 1 to ${longest}. ${defeated} of ${stages.length} machines have been defeated so far.`}
        />
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton onClick={playing ? () => setPlaying(false) : play} primary>
            {playing ? 'Pause' : finished ? 'Replay the construction' : 'Play'}
          </ActionButton>
          <ActionButton onClick={step} disabled={playing}>
            Step one stage
          </ActionButton>
          <ActionButton onClick={reset}>Reset</ActionButton>
          <OptionGroup
            options={[
              { value: 'listed', label: 'List as given' },
              { value: 'reversed', label: 'List reversed' },
            ]}
            value={order}
            onValueChange={changeOrder}
            aria-label="Order of the list of machines"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${defeated} / ${stages.length}`} label="listed machines defeated" tone="rose" />
          <DemoStat value={`${count(shown(current))} / ${count(stage.budget)}`} label={`questions asked at stage ${current + 1}`} tone="cyan" />
          <DemoStat value={count(2 ** stage.n)} label={`strings of length ${stage.n}`} />
          <DemoStat value={stages.filter((s, i) => resolved(i) && s.planted !== null).length} label="strings placed in B" tone="amber" />
        </div>
        <div className="overflow-x-auto rounded-md border">
          <table className="w-full min-w-[36rem] text-left text-xs">
            <thead className="text-muted-foreground">
              <tr className="border-b">
                <th className="px-2 py-1.5 font-medium">Machine</th>
                <th className="px-2 py-1.5 font-medium">Budget</th>
                <th className="px-2 py-1.5 font-medium">Defeated on</th>
                <th className="px-2 py-1.5 font-medium">It answered</th>
                <th className="px-2 py-1.5 font-medium">In truth</th>
                <th className="px-2 py-1.5 font-medium">Guessing machine</th>
              </tr>
            </thead>
            <tbody>
              {stages.map((s, i) => {
                const isResolved = resolved(i);
                const guess = guessingMachine(oracle, s.n);
                return (
                  <tr key={s.strategy.id} className="border-b last:border-b-0" style={i === current && !finished ? { background: INK.accentSoft } : undefined}>
                    <td className="px-2 py-1.5 font-medium text-foreground" title={s.strategy.description}>
                      {s.strategy.name}
                    </td>
                    <td className="px-2 py-1.5 font-mono">
                      <MathText>{s.strategy.budgetLabel}</MathText>
                    </td>
                    <td className="px-2 py-1.5 font-mono">
                      {progress(i) > 0 ? `n = ${s.n}: ${count(s.budget)} of ${count(2 ** s.n)}` : '—'}
                    </td>
                    <td className="px-2 py-1.5" style={{ color: isResolved ? INK.hard : undefined }}>
                      {isResolved ? (s.verdict ? 'yes (wrong)' : 'no (wrong)') : '—'}
                    </td>
                    <td className="px-2 py-1.5">{isResolved ? (s.truth ? 'a string is in B' : 'no string in B') : '—'}</td>
                    <td className="px-2 py-1.5" style={{ color: isResolved ? INK.yes : undefined }}>
                      {!isResolved ? '—' : guess.witness !== null ? `right: guesses ${bits(guess.witness, s.n)}` : 'right: every guess fails'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <DemoCallout tone="indigo">
          {finished ? (
            <>
              Every machine on the list is wrong about B on at least one input, and the machine that guesses is right on
              every input. Reverse the list and the construction builds a different B that does the same job. Relative to
              an oracle built this way for <em>all</em> polynomial-time machines, P ≠ NP.
            </>
          ) : !resolved(current) ? (
            <>
              “{stage.strategy.name}” has a budget of {count(stage.budget)} questions, so the construction waits for a
              length n with more than {count(stage.budget)} strings that nobody has touched: n = {stage.n}. Questions
              about strings not yet decided are answered “no”
              {heardYes > 0 && shown(current) === stage.queries.length ? `; ${heardYes} about a shorter string placed earlier got a true “yes”` : ''}.
            </>
          ) : stage.planted === null ? (
            <>
              The machine answered yes. The construction therefore puts no string of length {stage.n} into B, now or
              later, and the machine is wrong.
            </>
          ) : (
            <>
              The machine answered no after {count(stage.queries.length)} questions. The construction places{' '}
              {bits(stage.planted, stage.n)}, a string it never asked about, into B. Every answer it received is still
              true, and it is wrong.
            </>
          )}
        </DemoCallout>
        <DemoNote>
          Each row is every string of one length, in counting order from left to right; long rows are squeezed, so a
          sky mark may cover several strings. Sky: a question answered “no”. Emerald: a question answered “yes”,
          about a string placed at an earlier stage. Amber dot: the string placed in B. Dashed rose: a length kept
          empty because the machine bet on yes. Later stages work only at longer, untouched lengths, so they never
          undo an answer already given. This list has five hand-picked machines. The theorem lists every
          polynomial-time oracle machine, of which there are infinitely many, and the stages are the same.
        </DemoNote>
      </DemoControls>
    </>
  );
}
