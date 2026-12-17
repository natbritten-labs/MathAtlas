'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { Axes, FONT, PixelSvg, niceTicks } from '@/components/CollatzConjecture/shared/chart';
import { BbEnumerator, type EnumerationStats } from '@/lib/computation/busy-beaver';
import { INK } from '../shared/palette';
import { useChunkLoop } from '../shared/useChunkLoop';
import { SpaceTime } from './SpaceTime';

/**
 * Every two- or three-state machine, enumerated in tree normal form and run live: a histogram of
 * how long the halting ones take, the champions, and the machines that the two simple deciders
 * here cannot classify, any of which can be opened as a space-time diagram.
 */

const fmt = (v: number) => v.toLocaleString('en-US');

export function EnumeratorDemo({ chunk = 60, autoStart = true }: { chunk?: number; autoStart?: boolean }) {
  const [states, setStates] = useState<2 | 3>(3);
  const en = useRef<BbEnumerator | null>(null);
  const [stats, setStats] = useState<EnumerationStats | null>(null);
  // All 4,057 three-state machines take a few tens of milliseconds, so the enumeration starts at once.
  const [running, setRunning] = useState(autoStart);
  const [picked, setPicked] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const reset = (n: 2 | 3 = states) => {
    en.current = null;
    setStats(null);
    setRunning(false);
    setPicked(null);
    setStates(n);
  };

  useChunkLoop(box, running, () => {
    if (!en.current) en.current = new BbEnumerator(states);
    const e = en.current;
    const s = e.advance(chunk);
    setStats({ ...s, stepHistogram: new Map(s.stepHistogram) });
    if (s.done) {
      setRunning(false);
      return false;
    }
    return true;
  });

  const start = () => {
    if (!en.current || stats?.done) {
      en.current = new BbEnumerator(states);
      setPicked(null);
    }
    setRunning(true);
  };

  const hist = stats ? [...stats.stepHistogram].sort((a, b) => a[0] - b[0]) : [];
  const maxSteps = states === 2 ? 6 : 21;
  const maxCount = Math.max(1, ...hist.map((h) => h[1]));
  const undecided = en.current?.undecidedExamples ?? [];
  const done = stats?.done ?? false;

  let callout: string;
  let tone: 'teal' | 'emerald' | 'orange' = 'teal';
  if (!stats) callout = `Press Enumerate to build every ${states}-state machine, one missing rule at a time, and run each from a blank tape.`;
  else if (!done) callout = `${fmt(stats.machines)} machines so far: ${fmt(stats.halting)} halted, the longest after ${stats.champion?.steps ?? 0} steps.`;
  else if (stats.undecided === 0) {
    tone = 'emerald';
    callout = `All ${fmt(stats.machines)} machines classified: ${fmt(stats.halting)} halt, and every other one is proved to run for ever by repeating itself exactly (${fmt(stats.cyclers)}) or shifted along the tape (${fmt(stats.translated)}). So S(2) = ${stats.champion?.steps}, no guessing involved.`;
  } else {
    tone = 'orange';
    callout = `${fmt(stats.machines)} machines: ${fmt(stats.halting)} halt, the longest after ${stats.champion?.steps} steps, and ${fmt(stats.cyclers + stats.translated)} are proved never to halt. That leaves ${fmt(stats.undecided)} that these two simple tests cannot classify (orange chips). Each is still running at step ${en.current?.cap ?? 200} and does in fact run for ever, but proving it takes a stronger argument; open one to see why it is not a simple repeat.`;
  }

  return (
    <DemoFrame>
      <div ref={box} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={200} label={`Histogram: number of halting ${states}-state machines by the number of steps they take.`}>
          {(w, h) => {
            const m = { left: 44, right: 12, top: 12, bottom: 34 };
            const pw = w - m.left - m.right;
            const ph = h - m.top - m.bottom;
            const bw = pw / maxSteps;
            const yTicks = niceTicks(0, maxCount, 4);
            const yMax = Math.max(maxCount, yTicks[yTicks.length - 1]);
            const xs = (v: number) => m.left + (v - 0.5) * bw;
            const ys = (v: number) => m.top + ph - (v / yMax) * ph;
            return (
              <>
                <Axes
                  box={{ left: m.left, right: w - m.right, top: m.top, bottom: m.top + ph }}
                  xTicks={Array.from({ length: maxSteps }, (_, i) => i + 1).filter((v) => maxSteps <= 8 || v % 5 === 0 || v === 1 || v === maxSteps)}
                  yTicks={yTicks}
                  x={(v) => xs(v) + bw / 2}
                  y={ys}
                  xLabel="steps to halt"
                  yLabel="machines"
                />
                {hist.map(([s, c]) => (
                  <rect key={s} x={xs(s) + 1} y={ys(c)} width={Math.max(1, bw - 2)} height={ys(0) - ys(c)} fill={s === stats?.champion?.steps ? INK.data : INK.accept} />
                ))}
                {!stats && (
                  <text x={w / 2} y={h / 2} textAnchor="middle" fontSize={FONT.label} fill={INK.dim}>
                    no machines run yet
                  </text>
                )}
              </>
            );
          }}
        </PixelSvg>
        {stats && (
          <div className="space-y-1 text-xs">
            <p style={{ color: INK.dim }}>Open a machine:</p>
            <div className="flex flex-wrap gap-1.5">
              {[stats.champion, stats.onesChampion].map(
                (c, i) =>
                  c && (
                    <button
                      key={`c${i}`}
                      type="button"
                      onClick={() => setPicked(c.code)}
                      className="rounded px-2 py-1 font-mono"
                      style={{ background: picked === c.code ? INK.panelLight : INK.panel, color: INK.data, border: `1px solid ${picked === c.code ? INK.current : 'transparent'}` }}
                    >
                      {c.code} · {i === 0 ? `${c.steps} steps` : `${c.ones} ones`}
                    </button>
                  ),
              )}
              {undecided.slice(0, 8).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setPicked(code)}
                  className="rounded px-2 py-1 font-mono"
                  style={{ background: picked === code ? INK.panelLight : INK.panel, color: INK.open, border: `1px solid ${picked === code ? INK.current : 'transparent'}` }}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>
        )}
        {picked && <SpaceTime code={picked} maxRows={undecided.includes(picked) ? 100 : 60} />}
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="States"
          options={[
            { value: 2, label: '2 states' },
            { value: 3, label: '3 states' },
          ]}
          value={states}
          onValueChange={(v) => reset(v)}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => (running ? setRunning(false) : start())}>
            {running ? 'Pause' : stats && !done ? 'Continue' : 'Enumerate'}
          </ActionButton>
          <ActionButton onClick={() => reset()}>Reset</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(stats?.machines ?? 0)} label="Machines" />
          <DemoStat value={fmt(stats?.halting ?? 0)} label="Halt" tone="emerald" />
          <DemoStat value={fmt((stats?.cyclers ?? 0) + (stats?.translated ?? 0))} label="Proved never to halt" tone="rose" />
          <DemoStat value={fmt(stats?.undecided ?? 0)} label="Undecided here" tone="orange" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={stats?.champion ? stats.champion.steps : '—'} label="Most steps, S(n)" tone="amber" />
          <DemoStat value={stats?.onesChampion ? stats.onesChampion.ones : '—'} label="Most ones, Σ(n)" tone="amber" />
        </div>
        <DemoCallout tone={tone}>{callout}</DemoCallout>
        <DemoNote>
          Machines are built in tree normal form: a rule is chosen, in every possible way, only when the run first needs it, with states named in order of use and the first move fixed
          as 1RB (1LB is its mirror image), so each machine counts once up to renaming states and reflecting the tape, and rules a run never uses are left out. Each runs for up to {states === 2 ? 50 : 200} steps.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
