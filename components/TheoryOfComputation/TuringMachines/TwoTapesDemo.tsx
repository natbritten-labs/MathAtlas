'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { Axes, FONT, linear, niceTicks, pathThrough, PixelSvg, useLoop } from '@/components/CollatzConjecture/shared/chart';
import { parseTM, singleTapeSimulationCost, TM_PRESETS, TmRun, TWO_TAPE_PALINDROME } from '@/lib/computation/turing';
import { TapeView } from '../shared/TapeView';
import { INK } from '../shared/palette';
import { inputOfSize } from './SpaceTimeDemo';

/**
 * A second tape against one. The two-tape palindrome checker copies the word, then reads it
 * forwards on one tape and backwards on the other: about 3n steps. The one-tape machine shuttles
 * back and forth: about n²/2. And any two-tape machine can be simulated on one tape by keeping
 * both tracks on it and sweeping between the head markers, which costs a quadratic slowdown at
 * worst (Hartmanis and Stearns 1965). The chart measures all three.
 */

const TWO = parseTM(TWO_TAPE_PALINDROME);
const ONE = parseTM(TM_PRESETS.find((p) => p.id === 'palindrome')!.text);
const SIZES = Array.from({ length: 30 }, (_, k) => 2 * (k + 1));

function measure(word: string) {
  const one = new TmRun(ONE, word);
  one.run(1_000_000);
  const two = new TmRun(TWO, word);
  two.run(1_000_000);
  const sim = singleTapeSimulationCost(TWO, word);
  return { one: one.steps, two: two.steps, sim: sim.singleSteps, accepted: two.accepted };
}

const SERIES = [
  { key: 'two', label: 'two tapes', colour: INK.stack },
  { key: 'sim', label: 'two tapes simulated on one', colour: INK.open },
  { key: 'one', label: 'one-tape machine', colour: INK.machine },
] as const;

export function TwoTapesDemo() {
  const [n, setN] = useState(10);
  const [spoil, setSpoil] = useState(false);
  const word = useMemo(() => {
    const w = inputOfSize('palindrome', n);
    return spoil ? `${w.slice(0, -1)}${w.endsWith('a') ? 'b' : 'a'}` : w;
  }, [n, spoil]);
  const data = useMemo(() => SIZES.map((s) => ({ n: s, ...measure(inputOfSize('palindrome', s)) })), []);
  const here = useMemo(() => measure(word), [word]);

  const runRef = useRef<{ word: string; run: TmRun } | null>(null);
  if (runRef.current?.word !== word) runRef.current = { word, run: new TmRun(TWO, word) };
  const run = runRef.current.run;
  const [, setVersion] = useState(0);
  const [playing, setPlaying] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const acc = useRef(0);
  useLoop(box, playing, (dt) => {
    acc.current += dt * 8;
    const k = Math.floor(acc.current);
    if (k > 0) {
      acc.current -= k;
      run.run(k);
      if (run.halted) setPlaying(false);
      setVersion((v) => v + 1);
    }
  });
  const snap = run.snapshot(Math.max(13, n + 4));
  const ratio = here.one / here.two;

  return (
    <DemoFrame>
      <div ref={box} className="space-y-2 p-3" style={{ background: INK.background, color: INK.text }}>
        <TapeView cells={snap.windows[0].cells} from={snap.windows[0].from} head={snap.heads[0]} state={snap.state} label="Tape 1 of the two-tape machine, holding the word." />
        <TapeView cells={snap.windows[1].cells} from={snap.windows[1].from} head={snap.heads[1]} colour={INK.stack} label="Tape 2, holding the copy, read backwards." />
        <PixelSvg height={285} label="Steps against word length for the two-tape machine, its one-tape simulation and the one-tape palindrome machine.">
          {(w, h) => {
            const box2 = { left: 50, right: w - 12, top: 52, bottom: h - 36 };
            const max = Math.max(...data.map((d) => Math.max(d.one, d.sim)));
            const x = linear(0, 60, box2.left, box2.right);
            const y = linear(0, max * 1.05, box2.bottom, box2.top);
            return (
              <>
                <Axes box={box2} x={x} y={y} xTicks={niceTicks(0, 60, 5)} yTicks={niceTicks(0, max, 4)} xLabel="word length n" />
                {SERIES.map((s, i) => (
                  <g key={s.key}>
                    <path d={pathThrough(data.map((d) => [x(d.n), y(d[s.key])]))} fill="none" stroke={s.colour} strokeWidth={2} />
                    <rect x={box2.left + 6} y={4 + i * 15} width={10} height={10} fill={s.colour} />
                    <text x={box2.left + 20} y={13 + i * 15} fontSize={FONT.tick} fill={INK.text}>
                      {s.label}
                    </text>
                  </g>
                ))}
                <line x1={x(n)} x2={x(n)} y1={box2.top} y2={box2.bottom} stroke={INK.current} strokeDasharray="3 3" />
              </>
            );
          }}
        </PixelSvg>
      </div>
      <DemoControls>
        <LabeledSlider label="Word length n" value={n} min={2} max={40} onValueChange={(v) => { setN(Math.round(v)); setPlaying(false); }} displayValue={`${n}: ${word}`} />
        <div className="flex flex-wrap gap-2">
          <ToggleButton pressed={spoil} onPressedChange={(p) => { setSpoil(p); setPlaying(false); }}>
            Change the last letter
          </ToggleButton>
          <ActionButton onClick={() => { run.step(); setVersion((v) => v + 1); }} disabled={run.halted}>
            Step
          </ActionButton>
          <ActionButton primary onClick={() => setPlaying((p) => !p)} disabled={run.halted}>
            {playing ? 'Pause' : 'Play'}
          </ActionButton>
          <ActionButton onClick={() => { runRef.current = { word, run: new TmRun(TWO, word) }; setPlaying(false); setVersion((v) => v + 1); }}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={here.two} label="Steps, two tapes" tone="violet" />
          <DemoStat value={here.sim} label="Simulated on one tape" tone="orange" />
          <DemoStat value={here.one} label="One-tape machine" />
        </div>
        <DemoCallout tone={run.halted ? (run.accepted ? 'emerald' : 'rose') : 'teal'}>
          {run.halted
            ? `The two-tape machine ${run.accepted ? 'accepts' : 'rejects'} ${word} after ${run.steps} steps: copy (${n} steps), rewind one head, compare forwards with backwards. `
            : `Step ${run.steps}, state ${run.state}. The first phase copies the word onto tape 2; then tape 1 rewinds and the heads move in opposite directions, comparing. `}
          {spoil
            ? `With the last letter changed, the one-tape machine finds the mismatch on its first trip (${here.one} steps), about as long as the two-tape machine spends just copying the word. Running times depend on the input; the chart compares palindromes, where every symbol must be checked.`
            : `On this palindrome the one-tape machine needs ${here.one} steps, ${ratio.toFixed(1)} times as many. Double n and the two-tape count doubles while the one-tape count roughly quadruples. Simulating the two tapes on one tape brings the quadratic cost back, but no more: a second tape saves time, never computing power.`}
        </DemoCallout>
        <DemoNote>The simulation count is exact for the standard construction: one tape with two tracks, the head sweeping from the leftmost head marker to the rightmost and back for every simulated step.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
