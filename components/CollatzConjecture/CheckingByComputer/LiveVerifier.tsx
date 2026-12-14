'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { advanceVerify, covered, startVerify, type VerifyMode, type VerifyState } from '@/lib/collatz/verify';
import { shortNumber } from '@/lib/collatz/input';
import { FONT, PixelSvg, linear, useLoop, WRAP_STAT } from '../shared/chart';
import { INK } from '../shared/palette';

/**
 * A verifier running in the browser. It checks starts in increasing order in one of three ways:
 * every orbit all the way to 1; each orbit only until it drops below its start; or that, with the
 * 2¹⁶ and mod 3 sieves skipping most starts. Work is done in slices of about 10 ms per animation
 * frame, paused while the demo is off screen, and the speed is the count of starts accounted for
 * divided by the time actually spent computing, so the comparison between methods is fair.
 */

const SIEVE_K = 16;
const SLICE_MS = 10;
const MEASURE_MS = 400;
const MODES: { value: VerifyMode; label: string }[] = [
  { value: 'full', label: 'Run to 1' },
  { value: 'drop', label: 'Stop below start' },
  { value: 'sieve', label: 'Sieves too' },
];
const STARTS = [
  { exp: 0, label: 'from 1' },
  { exp: 32, label: 'from 2³²' },
  { exp: 40, label: 'from 2⁴⁰' },
  { exp: 48, label: 'from 2⁴⁸' },
];
const MODE_COLOUR: Record<VerifyMode, string> = { full: INK.fails, drop: INK.orbit, sieve: INK.holds };

interface Live {
  state: VerifyState;
  cpuMs: number;
}

function fresh(mode: VerifyMode, exp: number): Live {
  return { state: startVerify(mode, 2 ** exp, SIEVE_K), cpuMs: 0 };
}

const rateOf = (live: Live) => (live.cpuMs > 0 ? covered(live.state) / (live.cpuMs / 1000) : 0);

export function LiveVerifier() {
  const ref = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<VerifyMode>('sieve');
  const [exp, setExp] = useState(40);
  const [running, setRunning] = useState(false);
  const [queue, setQueue] = useState<VerifyMode[]>([]);
  const [rates, setRates] = useState<Partial<Record<VerifyMode, number>>>({});
  const live = useRef<Live>(fresh('sieve', 40));
  const [, setTick] = useState(0);

  const restart = (m: VerifyMode, e: number) => {
    live.current = fresh(m, e);
    setTick((t) => t + 1);
  };

  useLoop(ref, running, () => {
    const l = live.current;
    const t0 = performance.now();
    let guard = 0;
    while (performance.now() - t0 < SLICE_MS && guard++ < 10_000) advanceVerify(l.state, l.state.mode === 'full' ? 200 : 2000);
    l.cpuMs += performance.now() - t0;
    if (l.cpuMs >= MEASURE_MS / 2) {
      const r = rateOf(l);
      setRates((old) => ({ ...old, [l.state.mode]: r }));
    }
    if (queue.length && l.cpuMs >= MEASURE_MS) {
      const rest = queue.slice(1);
      setQueue(rest);
      if (rest.length) {
        setMode(rest[0]);
        live.current = fresh(rest[0], exp);
      } else setRunning(false);
    }
    setTick((t) => t + 1);
  });

  const l = live.current;
  const s = l.state;
  const rate = rateOf(l);
  const iteratedShare = covered(s) > 0 ? s.checked / covered(s) : 0;
  const best = Math.max(1, ...Object.values(rates).map((v) => v ?? 0));
  const measured = (['full', 'drop', 'sieve'] as const).filter((m) => rates[m]);

  let callout: string;
  if (covered(s) === 0)
    callout = 'Press Start to check starts one after another, or measure all three methods on the same numbers. Each method reports how many starts it accounts for per second of computing.';
  else if (rates.full && rates.sieve)
    callout = `Measured here: running every orbit to 1 accounts for ${shortNumber(Math.round(rates.full))} starts a second, and with both sieves ${shortNumber(Math.round(rates.sieve))}: ${(rates.sieve / rates.full).toFixed(0)} times as many${rates.drop ? `, with stopping at the first drop alone giving ${(rates.drop / rates.full).toFixed(1)} times` : ''}. Barina’s fastest code, on a graphics card, checks 2⁴⁰ numbers in about 4.2 seconds, roughly 2.6 × 10¹¹ a second.`;
  else if (s.mode === 'full')
    callout = `Every orbit is run all the way to 1, so most of the work repeats numbers already checked: ${(s.steps / Math.max(1, s.checked)).toFixed(0)} steps per start on average.`;
  else if (s.mode === 'drop')
    callout = `Each orbit stops as soon as it drops below its start, since everything smaller is already done. That cuts the work to ${(s.steps / Math.max(1, s.checked)).toFixed(1)} steps per start: half the starts are even and drop in one step.`;
  else
    callout = `Only ${(100 * iteratedShare).toFixed(2)}% of the starts are run at all; the 2¹⁶ sieve and the mod 3 sieve account for the rest without a single step. The longest run so far is ${s.longest.steps} steps, from ${shortNumber(s.longest.n)}.`;

  return (
    <DemoFrame>
      <div ref={ref} className="space-y-3 p-3" style={{ background: INK.background, color: INK.text }}>
        <PixelSvg height={Math.max(120, 44 + 30 * 3)} label="Starts accounted for per second of computing, for each method measured.">
          {(w) => {
            const left = 118;
            const x = linear(0, Math.log10(best) + 0.2, left, w - 12);
            return (
              <>
                {(['full', 'drop', 'sieve'] as const).map((m, i) => {
                  const r = rates[m] ?? 0;
                  const y = 14 + i * 30;
                  const barW = r > 1 ? Math.max(1, x(Math.log10(r)) - left) : 0;
                  // A long bar leaves no room after it: write its value inside, at the end.
                  const inside = left + barW > w - 80;
                  return (
                    <g key={m}>
                      <text x={4} y={y + 14} fontSize={FONT.label} fill={INK.text}>
                        {MODES.find((o) => o.value === m)!.label}
                      </text>
                      <rect x={left} y={y} width={barW} height={20} fill={MODE_COLOUR[m]} fillOpacity={0.85} rx={3} />
                      <text
                        x={inside ? left + barW - 4 : left + 4 + barW}
                        y={y + 14}
                        textAnchor={inside ? 'end' : 'start'}
                        fontSize={FONT.tick}
                        fill={inside ? INK.background : INK.dim}
                        fontWeight={inside ? 600 : undefined}
                      >
                        {r > 0 ? `${shortNumber(Math.round(r))}/s` : 'not measured'}
                      </text>
                    </g>
                  );
                })}
                <text x={4} y={14 + 3 * 30 + 12} fontSize={FONT.tick} fill={INK.dim}>
                  starts per second of computing (log scale)
                </text>
              </>
            );
          }}
        </PixelSvg>
        <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <DemoStat value={shortNumber(s.frontier, 16)} label="Everything below is done" className={WRAP_STAT} />
          <DemoStat value={shortNumber(covered(s))} label="Starts accounted for" className={WRAP_STAT} />
          <DemoStat value={rate > 0 ? `${shortNumber(Math.round(rate))}/s` : '—'} label="Speed now" tone="emerald" />
          <DemoStat value={shortNumber(s.peak, 16)} label="Highest value met" className={WRAP_STAT} />
        </div>
      </div>
      <DemoControls>
        <OptionGroup
          aria-label="Method"
          options={MODES}
          value={mode}
          onValueChange={(m) => {
            setMode(m);
            setQueue([]);
            restart(m, exp);
          }}
        />
        <OptionGroup
          aria-label="Starting point"
          options={STARTS.map((o) => ({ value: o.exp, label: o.label }))}
          value={exp}
          onValueChange={(e) => {
            setExp(e);
            setRates({});
            setQueue([]);
            restart(mode, e);
          }}
        />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => setRunning((r) => !r)}>
            {running ? 'Pause' : 'Start'}
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRates({});
              setQueue(['full', 'drop', 'sieve']);
              setMode('full');
              restart('full', exp);
              setRunning(true);
            }}
          >
            Measure all three
          </ActionButton>
          <ActionButton
            onClick={() => {
              setRunning(false);
              setQueue([]);
              restart(mode, exp);
            }}
          >
            Reset
          </ActionButton>
        </div>
        <DemoCallout tone={measured.length === 3 ? 'emerald' : undefined}>{callout}</DemoCallout>
        <DemoNote>
          Exact arithmetic throughout: values switch to BigInt above 2⁵³/3. The sieve run starts at the first multiple of 2¹⁶ at or above the chosen start and skips
          classes that drop within 16 steps; the numbers below the start are taken as already checked, as they have been (to 2⁷¹). Speeds depend on your device and on
          what else it is doing.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
