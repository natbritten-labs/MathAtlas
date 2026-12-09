'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Key, Legend } from '@/components/Mechanics/Rotation/shared';
import { LITTLEWOOD_PAIRS, MAX_LITTLEWOOD_Q, splitById, startLittlewood, stepLittlewood, type LittlewoodState } from '@/lib/diophantine/littlewood';
import { INK, disc, drawAxes, drawCurve, label, makePlot, superscript, useCanvas, useChunkedLoop } from '../shared/canvas';

/**
 * Littlewood’s product q·‖qα‖·‖qβ‖, swept from q = 1 to ten million in chunks between frames.
 * Each teal dot is a new record low; records are few and far between. The dashed curve is
 * 1/(log q)², the rate Gallagher (1962) proved is beaten by almost every pair.
 */

const CHUNK = 40_000;

export function LittlewoodSweep() {
  const [pairId, setPairId] = useState(LITTLEWOOD_PAIRS[0].id);
  const pair = LITTLEWOOD_PAIRS.find((p) => p.id === pairId) ?? LITTLEWOOD_PAIRS[0];
  const split = useMemo(() => ({ a: splitById(pair.a), b: splitById(pair.b) }), [pair]);
  const state = useRef<LittlewoodState>(startLittlewood());
  const [running, setRunning] = useState(true);
  const [, setTick] = useState(0);

  const reset = (id: string) => {
    setPairId(id);
    state.current = startLittlewood();
    setRunning(true);
    setTick((t) => t + 1);
  };

  useChunkedLoop(
    (budget) => {
      const t0 = performance.now();
      let more = true;
      while (more && performance.now() - t0 < budget) more = stepLittlewood(state.current, split.a, split.b, null, CHUNK, MAX_LITTLEWOOD_Q);
      setTick((t) => (t + 1) % 1_000_000);
      if (!more) setRunning(false);
      return more;
    },
    running,
    { budgetMs: 12 }
  );

  const st = state.current;
  const records = st.records;
  const last = records[records.length - 1];

  const ref = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [0, 7], [-6, 0], { left: 48, right: 14, top: 14, bottom: 36 });
      drawAxes(ctx, plot, [0, 1, 2, 3, 4, 5, 6, 7], [-6, -4, -2, 0], {
        xLabel: 'q',
        fmtX: (v) => (v === 0 ? '1' : `10${superscript(v)}`),
        fmtY: (v) => (v === 0 ? '1' : `10${superscript(v)}`),
      });
      const gallagher: [number, number][] = [];
      for (let x = 0.3; x <= 7; x += 0.05) gallagher.push([x, -2 * Math.log10(x * Math.LN10)]);
      drawCurve(ctx, plot, gallagher, INK.bound, 1.5, [5, 4]);
      // the sweep front
      const front = Math.log10(Math.max(1, st.q));
      ctx.fillStyle = 'rgba(148, 163, 184, 0.07)';
      ctx.fillRect(plot.x(front), plot.top, plot.left + plot.width - plot.x(front), plot.height);
      const pts = records.filter((r) => r.value > 0).map((r) => [Math.log10(r.q), Math.log10(r.value)] as [number, number]);
      drawCurve(ctx, plot, pts, INK.convergentSoft, 1.5);
      for (const [x, y] of pts) disc(ctx, plot.x(x), plot.y(Math.max(-6, y)), 3, INK.convergent);
      if (last) label(ctx, `${last.value.toExponential(2)} at q = ${last.q.toLocaleString('en-US')}`, plot.left + plot.width - 6, plot.top + 10, INK.target, 'right');
    },
    [st.q, records.length, last]
  );

  return (
    <DemoFrame>
      <div className="grid gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
        <canvas ref={ref} className="h-[300px] w-full rounded" role="img" aria-label="Record lows of q times the distances of q alpha and q beta to the nearest integers" />
        <div className="grid grid-cols-2 content-start gap-3">
          <DemoStat value={st.q.toLocaleString('en-US')} label="q checked so far" />
          <DemoStat value={records.length} label="record lows" tone="teal" />
          <DemoStat value={last ? last.value.toExponential(3) : '—'} label="smallest q‖qα‖‖qβ‖" />
          <DemoStat value={last ? last.q.toLocaleString('en-US') : '—'} label="at q =" />
        </div>
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup aria-label="pair" value={pairId} onValueChange={reset} options={LITTLEWOOD_PAIRS.map((p) => ({ value: p.id, label: p.label }))} />
          <ActionButton onClick={() => setRunning((r) => !r)} disabled={st.q >= MAX_LITTLEWOOD_Q}>
            {running ? 'Pause' : st.q >= MAX_LITTLEWOOD_Q ? 'Finished' : 'Resume'}
          </ActionButton>
          <ActionButton onClick={() => reset(pairId)}>Restart</ActionButton>
        </div>
        <Legend>
          <Key colour={INK.convergent}>record low of q‖qα‖‖qβ‖</Key>
          <Key colour={INK.bound} dashed>
            1/(log q)², reached by almost every pair
          </Key>
        </Legend>
        <SweepCallout
          q={st.q}
          best={last?.value ?? Infinity}
          bestQ={last?.q ?? 0}
          count={records.length}
          note={pair.note}
          done={st.q >= MAX_LITTLEWOOD_Q}
          badly={pair.id === 'sqrt2-sqrt3' || pair.id === 'phi-sqrt2'}
        />
        <DemoNote>
          ‖x‖ is the distance from x to the nearest integer. Fractional parts are tracked in exact integer fixed point plus a tiny correction, accurate for q
          up to 10⁷, and the sweep runs in chunks between frames. For a single badly approximable α, q‖qα‖ never goes below a fixed constant; Littlewood’s
          conjecture says that two of them together can always be beaten.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}

function SweepCallout({
  q,
  best,
  bestQ,
  count,
  note,
  done,
  badly,
}: {
  q: number;
  best: number;
  bestQ: number;
  count: number;
  note: string;
  done: boolean;
  badly: boolean;
}) {
  if (q < 10_000) return <DemoCallout>Sweeping… each dot is a new record low. {note}</DemoCallout>;
  // New records come rarely; say how long it has been since the last one rather than implying a steady rate.
  const quiet = bestQ > 0 && q >= 100 * bestQ;
  return (
    <DemoCallout tone={done ? 'teal' : undefined}>
      {done ? 'Done' : 'So far'}: out to q = {q.toLocaleString('en-US')} there have been {count} record lows, the smallest {best.toExponential(2)} at q ={' '}
      {bestQ.toLocaleString('en-US')}.{' '}
      {quiet
        ? 'Nothing has beaten it since, which is typical: the decline is so slow that a new record can be millions of steps away. '
        : 'Records arrive more and more rarely as q grows. '}
      {badly ? 'Both numbers are quadratic, hence badly approximable, so q‖qα‖ and q‖qβ‖ each stay above a constant; their product with q still reaches new lows. ' : ''}
      {note} No computation can settle the conjecture: it asks whether the records go to zero for ever.
    </DemoCallout>
  );
}
