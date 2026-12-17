'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { FONT, PixelSvg, useLoop } from '@/components/CollatzConjecture/shared/chart';
import { assemble } from '@/lib/computers/assembler';
import { branchTrace } from '@/lib/computers/cpu';
import { COUNTER_STATES, Predictor, runPredictor, type PredictorConfig, type PredictorKind } from '@/lib/computers/predictor';
import { BUBBLE_SORT, FACTORIAL_LOOP, FIB_RECURSIVE, SUM_TO_TEN } from '@/lib/computers/programs';
import { INK } from '../shared/palette';

/**
 * Branch predictors guessing on real branches: each program runs on the simulator and every
 * conditional branch's outcome is recorded. Step through the trace to watch a predictor's table
 * learn, and compare every predictor's accuracy on the whole run.
 */

type Which = 'sum' | 'fact' | 'sort' | 'fib';
const PROGRAMS: Record<Which, { label: string; source: string }> = {
  sum: { label: 'Sum 1 to 10', source: SUM_TO_TEN.source },
  fact: { label: 'Factorial (nested loops)', source: FACTORIAL_LOOP.source },
  sort: { label: 'Bubble sort', source: BUBBLE_SORT.source },
  fib: { label: 'Fibonacci (recursive)', source: FIB_RECURSIVE.source },
};
const KINDS: { value: PredictorKind; label: string }[] = [
  { value: 'never-taken', label: 'Never taken' },
  { value: 'always-taken', label: 'Always taken' },
  { value: 'one-bit', label: '1-bit' },
  { value: 'two-bit', label: '2-bit' },
  { value: 'gshare', label: 'gshare' },
];
const TABLE = 16;
const HISTORY = 4;
const cfg = (kind: PredictorKind): PredictorConfig => ({
  kind,
  tableSize: TABLE,
  historyBits: HISTORY,
});
const STATE_COLOUR = ['#fb7185', '#fda4af', '#86efac', '#34d399'];

export function PredictorDemo() {
  const [which, setWhich] = useState<Which>('fact');
  const [kind, setKind] = useState<PredictorKind>('two-bit');
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const program = useMemo(() => assemble(PROGRAMS[which].source), [which]);
  const trace = useMemo(() => branchTrace(program, 50_000).trace, [program]);
  const accuracies = useMemo(() => KINDS.map((k) => ({ ...k, ...runPredictor(cfg(k.value), trace) })), [trace]);
  const state = useMemo(() => {
    const p = new Predictor(cfg(kind));
    const preds = trace.slice(0, pos).map((b) => p.update(b.pc, b.taken));
    return { p, preds, last: preds[preds.length - 1] ?? null };
  }, [kind, trace, pos]);
  const { p, last } = state;

  const acc = useRef(0);
  useLoop(ref, playing && pos < trace.length, (dt) => {
    acc.current += dt * 6;
    const n = Math.floor(acc.current);
    if (n < 1) return;
    acc.current -= n;
    const next = Math.min(trace.length, pos + n);
    setPos(next);
    if (next >= trace.length) setPlaying(false);
  });
  const restart = () => {
    setPos(0);
    setPlaying(false);
  };

  const source = (pc: number) => (program.byAddress.get(pc)?.source ?? '').replace(/#.*$/, '').trim();
  const counters = kind === 'two-bit' || kind === 'gshare';
  const best = accuracies.reduce((a, b) => (b.accuracy > a.accuracy ? b : a));
  const mine = accuracies.find((a) => a.value === kind)!;
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

  let callout: React.ReactNode;
  if (pos >= trace.length)
    callout = (
      <>
        Over all {trace.length} branches, {KINDS.find((k) => k.value === kind)!.label} guessed right {pct(mine.accuracy)} of the time; the best here is {best.label} at{' '}
        {pct(best.accuracy)}.{' '}
        {kind === 'one-bit'
          ? 'A 1-bit entry flips at every surprise, so a loop branch costs two mistakes per run of the loop: the exit, and the first pass of the next run.'
          : kind === 'two-bit'
            ? 'Two wrong guesses in a row are needed to change a 2-bit counter’s mind, so a loop’s single exit costs one mistake, not two.'
            : kind === 'gshare'
              ? 'gshare mixes the last few outcomes into the index, so the same branch can be predicted differently depending on the path that led to it.'
              : 'A fixed guess cannot learn anything; it does well only when branches mostly go one way.'}{' '}
        In a 5-stage pipeline each wrong guess costs two cycles; in a modern core with a pipeline 15 or more stages deep, it costs more.
      </>
    );
  else if (!last) callout = <>Step through the program’s {trace.length} conditional branches. Each guess is made before the outcome is known; then the table learns from it.</>;
  else
    callout = (
      <>
        Branch at 0x{last.pc.toString(16)} (<code>{source(last.pc)}</code>): predicted <strong>{last.predicted ? 'taken' : 'not taken'}</strong>, actually{' '}
        <strong
          style={{
            color: last.predicted === last.taken ? INK.good : INK.fault,
          }}
        >
          {last.taken ? 'taken' : 'not taken'}
        </strong>
        {last.predicted === last.taken ? '.' : ': a misprediction.'}
        {counters && (
          <>
            {' '}
            Entry {last.index} went from {COUNTER_STATES[last.state]} to {COUNTER_STATES[p.table[last.index]]}.
          </>
        )}
        {kind === 'one-bit' && (
          <>
            {' '}
            Entry {last.index} now remembers {p.table[last.index] ? 'taken' : 'not taken'}.
          </>
        )}
      </>
    );

  const recent = trace.slice(Math.max(0, pos - 40), pos);
  const recentPreds = state.preds.slice(Math.max(0, pos - 40));

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-2 p-3" style={{ background: INK.background }}>
        <PixelSvg height={200} label="Predictor table, recent branches and accuracy of every predictor">
          {(w) => {
            const cell = Math.min(30, (w - 8) / TABLE);
            const sq = Math.min(14, (w - 8) / 40);
            const barX = Math.min(110, w * 0.3);
            return (
              <g fontSize={FONT.tick}>
                <text x={4} y={12} fill={INK.dim}>
                  {kind === 'never-taken' || kind === 'always-taken'
                    ? 'no table: the guess never changes'
                    : `table of ${TABLE} entries${kind === 'gshare' ? `, indexed by address XOR ${HISTORY} bits of history` : ', indexed by address'}`}
                </text>
                {(kind === 'one-bit' || counters) &&
                  Array.from(p.table).map((v, i) => {
                    const colour = counters ? STATE_COLOUR[v] : v ? STATE_COLOUR[3] : STATE_COLOUR[0];
                    const lit = last && last.index === i;
                    return (
                      <g key={i}>
                        <rect x={4 + i * cell} y={18} width={cell - 3} height={24} rx={3} fill={`${colour}44`} stroke={lit ? INK.one : colour} strokeWidth={lit ? 2.5 : 1} />
                        <text x={4 + i * cell + (cell - 3) / 2} y={34} textAnchor="middle" fill={colour}>
                          {counters ? v : v ? 'T' : 'N'}
                        </text>
                      </g>
                    );
                  })}
                <text x={4} y={60} fill={INK.dim}>
                  last {recent.length} branches (yellow taken, grey not; rose mark: wrong guess)
                </text>
                {recent.map((b, i) => (
                  <g key={i}>
                    <rect x={4 + i * sq} y={66} width={sq - 2} height={sq - 2} rx={2} fill={b.taken ? INK.one : INK.zero} />
                    {recentPreds[i] && recentPreds[i].predicted !== b.taken && <rect x={4 + i * sq} y={66 + sq} width={sq - 2} height={3} fill={INK.fault} />}
                  </g>
                ))}
                {accuracies.map((a, i) => {
                  const y = 96 + i * 20;
                  const lit = a.value === kind;
                  return (
                    <g key={a.value}>
                      <text x={4} y={y + 12} fill={lit ? INK.text : INK.dim}>
                        {a.label}
                      </text>
                      <rect x={barX} y={y + 2} width={Math.max(1, (w - barX - 56) * a.accuracy)} height={13} rx={2} fill={lit ? INK.machine : INK.machineDim} />
                      <text x={w - 4} y={y + 12} textAnchor="end" fill={lit ? INK.text : INK.dim}>
                        {pct(a.accuracy)}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <OptionGroup<Which>
          aria-label="Program"
          value={which}
          onValueChange={(v) => {
            setWhich(v);
            restart();
          }}
          options={(Object.keys(PROGRAMS) as Which[]).map((k) => ({
            value: k,
            label: PROGRAMS[k].label,
          }))}
        />
        <OptionGroup<PredictorKind>
          aria-label="Predictor"
          value={kind}
          onValueChange={(v) => {
            setKind(v);
            restart();
          }}
          options={KINDS}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setPos((x) => Math.min(trace.length, x + 1))} disabled={pos >= trace.length}>
            Next branch
          </ActionButton>
          <ActionButton onClick={() => setPlaying((x) => !x)} disabled={pos >= trace.length}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => setPos(trace.length)} disabled={pos >= trace.length}>
            Run to the end
          </ActionButton>
          <ActionButton onClick={restart}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${pos}/${trace.length}`} label="branches" />
          <DemoStat value={pos ? pct(p.accuracy) : '—'} label="right so far" />
          <DemoStat value={pos - p.correct} label="mispredictions" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Counter states: 0 strongly not taken, 1 weakly not taken, 2 weakly taken, 3 strongly taken. The bars are each predictor run over the program’s whole branch trace.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
