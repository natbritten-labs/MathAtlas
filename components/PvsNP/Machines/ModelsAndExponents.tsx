'use client';

import React, { useMemo, useRef, useState } from 'react';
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
import { mulberry32 } from '@/lib/complexity/cnf';
import { BLANK, PALINDROME, history } from '@/lib/pnp/turing';
import {
  PALINDROME_COST,
  TWO_TAPE_PALINDROME,
  fitSlope,
  historyTwoTape,
  largestInputWithin,
  log10ExponentialChain,
  measurePalindrome,
  polynomialChain,
  ramPalindrome,
  type ModelId,
} from '@/lib/pnp/machines';
import {
  INK,
  SERIES,
  disc,
  drawAxes,
  drawCurve,
  label,
  makePlot,
  useAnimationLoop,
  useCanvas,
  useChunkedLoop,
} from '../shared/canvas';
import { count, drawCell, drawHead } from './shared';

/**
 * One problem, three kinds of machine. The race shows the same palindrome
 * being checked on one tape, on two tapes and with random access; the chart
 * measures how each scales; the table turns a step budget into the largest
 * input each can handle; and the last strip shows why "polynomial" survives
 * plugging one program into another.
 */

const RACE_HEIGHT = 296;
const PLOT_HEIGHT = 270;
/** Input lengths measured for the chart. The slopes are fitted from 64 upwards. */
const SIZES = [4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384, 512];
const FIT_FROM = 64;

const MODELS: { id: ModelId; name: string; colour: string; tone: 'cyan' | 'amber' | 'violet' }[] = [
  { id: 'oneTape', name: 'One tape', colour: SERIES[0], tone: 'cyan' },
  { id: 'twoTape', name: 'Two tapes', colour: SERIES[1], tone: 'amber' },
  { id: 'ram', name: 'Random access', colour: SERIES[2], tone: 'violet' },
];

const SPEEDS = [
  { value: 5, label: 'Slow' },
  { value: 16, label: 'Medium' },
  { value: 60, label: 'Fast' },
];
const DEGREES = [
  { value: 1, label: 'n' },
  { value: 2, label: 'n²' },
  { value: 3, label: 'n³' },
];

function randomPalindrome(n: number, seed: number): string {
  const rng = mulberry32(seed * 977 + n * 31);
  const half = Array.from({ length: Math.ceil(n / 2) }, () => (rng() < 0.5 ? '0' : '1'));
  const out = new Array<string>(n);
  for (let i = 0; i < half.length; i++) {
    out[i] = half[i];
    out[n - 1 - i] = half[i];
  }
  return out.join('');
}

const TWO_TAPE_PHASE: Record<string, string> = {
  copy: 'copying to tape 2',
  rewind: 'rewinding head 2',
  compare: 'comparing',
  accept: 'accepted',
  reject: 'rejected',
};

export function ModelsAndExponents() {
  const [n, setN] = useState(10);
  const [seed, setSeed] = useState(1);
  const [nearMiss, setNearMiss] = useState(false);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(16);
  const [budgetExp, setBudgetExp] = useState(6);
  const [degA, setDegA] = useState(2);
  const [degB, setDegB] = useState(3);
  const [chainN, setChainN] = useState(20);
  const [measured, setMeasured] = useState<Record<ModelId, [number, number][]>>({ oneTape: [], twoTape: [], ram: [] });

  const input = useMemo(() => {
    const p = randomPalindrome(n, seed);
    if (!nearMiss) return p;
    // Spoil the middle pair, so the mismatch is found as late as possible.
    const at = Math.floor(n / 2) - 1;
    return p.slice(0, at) + (p[at] === '0' ? '1' : '0') + p.slice(at + 1);
  }, [n, seed, nearMiss]);

  const one = useMemo(() => history(PALINDROME, input, 1000), [input]);
  const two = useMemo(() => historyTwoTape(TWO_TAPE_PALINDROME, input, 1000), [input]);
  const ram = useMemo(() => ramPalindrome(input), [input]);
  const totals: Record<ModelId, number> = { oneTape: one.length - 1, twoTape: two.length - 1, ram: ram.steps };
  const last = Math.max(totals.oneTape, totals.twoTape, totals.ram);
  const now = Math.min(t, last);
  const accepted = one[one.length - 1].state === PALINDROME.accept;

  const reset = () => {
    setT(0);
    setPlaying(false);
  };

  const acc = useRef(0);
  useAnimationLoop((dt) => {
    acc.current += dt * speed;
    const steps = Math.floor(acc.current);
    if (steps < 1) return;
    acc.current -= steps;
    const next = Math.min(last, now + steps);
    setT(next);
    if (next >= last) setPlaying(false);
  }, playing);

  // ---- the race ----
  const raceRef = useCanvas(
    (ctx, width) => {
      const cell = Math.min(26, (width - 16) / (n + 2));
      const x0 = (width - (n + 2) * cell) / 2;
      const xOf = (i: number) => x0 + (i + 1) * cell;
      const title = (model: number, y: number, steps: number, total: number, extra: string) => {
        const done = steps >= total;
        const text = `${MODELS[model].name}: step ${Math.min(steps, total)} of ${total}${extra ? ` · ${extra}` : ''}`;
        label(ctx, text, 10, y, done ? (accepted ? INK.yes : INK.hard) : MODELS[model].colour);
      };

      // One tape.
      const c1 = one[Math.min(now, totals.oneTape)];
      title(0, 14, now, totals.oneTape, c1.state === 'accept' ? 'accepted' : c1.state === 'reject' ? 'rejected' : '');
      for (let i = -1; i <= n; i++) drawCell(ctx, xOf(i), 38, cell, cell, c1.tape.get(i) ?? BLANK, i === c1.head ? MODELS[0].colour : null);
      drawHead(ctx, xOf(c1.head) + cell / 2, 37, MODELS[0].colour);

      // Two tapes.
      const top2 = 118;
      const c2 = two[Math.min(now, totals.twoTape)];
      title(1, 92, now, totals.twoTape, TWO_TAPE_PHASE[c2.state] ?? '');
      for (const k of [0, 1] as const) {
        const y = top2 + k * (cell + 3);
        for (let i = -1; i <= n; i++) drawCell(ctx, xOf(i), y, cell, cell, c2.tapes[k].get(i) ?? BLANK, i === c2.heads[k] ? MODELS[1].colour : null);
      }
      drawHead(ctx, xOf(c2.heads[0]) + cell / 2, top2 - 1, MODELS[1].colour);
      drawHead(ctx, xOf(c2.heads[1]) + cell / 2, top2 + 2 * cell + 4, MODELS[1].colour, true);

      // Random access.
      const top3 = top2 + 2 * cell + 62;
      const k = Math.min(now, ram.steps);
      title(2, top3 - 26, now, ram.steps, k >= ram.steps ? (ram.accepted ? 'accepted' : 'rejected') : '');
      const compared = new Set<number>();
      for (let p = 0; p < k; p++) {
        compared.add(ram.pairs[p][0]);
        compared.add(ram.pairs[p][1]);
      }
      const pointer = ram.pairs.length ? ram.pairs[Math.min(k, ram.pairs.length - 1)] : null;
      for (let i = 0; i < n; i++) {
        const on = pointer !== null && (i === pointer[0] || i === pointer[1]);
        drawCell(ctx, xOf(i), top3, cell, cell, input[i], on ? MODELS[2].colour : null);
        if (compared.has(i) && !on) {
          ctx.fillStyle = 'rgba(10, 10, 26, 0.55)';
          ctx.fillRect(xOf(i) + 1, top3 + 1, cell - 2, cell - 2);
        }
      }
      if (pointer) {
        drawHead(ctx, xOf(pointer[0]) + cell / 2, top3 - 1, MODELS[2].colour);
        drawHead(ctx, xOf(pointer[1]) + cell / 2, top3 - 1, MODELS[2].colour);
      }
    },
    [one, two, ram, now, n, input, accepted],
  );

  // ---- measuring how each model scales ----
  const sizeIndex = measured.ram.length;
  useChunkedLoop(
    () => {
      const size = SIZES[sizeIndex];
      const worstInput = '0'.repeat(size);
      setMeasured((m) =>
        m.ram.length !== sizeIndex
          ? m
          : {
              oneTape: [...m.oneTape, [size, measurePalindrome('oneTape', worstInput)]],
              twoTape: [...m.twoTape, [size, measurePalindrome('twoTape', worstInput)]],
              ram: [...m.ram, [size, measurePalindrome('ram', worstInput)]],
            },
      );
      return true;
    },
    sizeIndex < SIZES.length,
  );
  const measuring = sizeIndex < SIZES.length;
  const slopes = useMemo(() => {
    const out = {} as Record<ModelId, number>;
    for (const m of MODELS) out[m.id] = fitSlope(measured[m.id].filter(([size]) => size >= FIT_FROM));
    return out;
  }, [measured]);

  const plotRef = useCanvas(
    (ctx, width, height) => {
      const plot = makePlot(width, height, [2, 9.2], [0, 5.4]);
      drawAxes(ctx, plot, [2, 3, 4, 5, 6, 7, 8, 9], [0, 1, 2, 3, 4, 5], {
        xLabel: 'input length n (log scale)',
        yLabel: 'steps (log scale)',
        fmtX: (v) => String(2 ** v),
        fmtY: (v) => (v === 0 ? '1' : v <= 3 ? String(10 ** v) : `10^${v}`),
      });
      MODELS.forEach((m, index) => {
        const pts = measured[m.id].map(([size, steps]) => [Math.log2(size), Math.log10(steps)] as [number, number]);
        drawCurve(ctx, plot, pts, m.colour, 2);
        for (const [x, y] of pts) disc(ctx, plot.x(x), plot.y(y), 3, m.colour);
        if (!measuring) {
          const [x, y] = pts[pts.length - 1];
          label(ctx, `${m.name.toLowerCase()}: slope ${slopes[m.id].toFixed(2)}`, plot.x(x) - 8, plot.y(y) + (index === 0 ? 16 : index === 1 ? -13 : 15), m.colour, 'right');
        }
      });
      // The race above, as three rings on the same axes.
      if (n >= 4) {
        for (const m of MODELS) {
          const steps = PALINDROME_COST[m.id](n);
          ctx.strokeStyle = m.colour;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(plot.x(Math.log2(n)), plot.y(Math.log10(steps)), 6.5, 0, 2 * Math.PI);
          ctx.stroke();
        }
      }
    },
    [measured, measuring, slopes, n],
  );

  // ---- a budget of steps ----
  const budget = 10 ** budgetExp;
  const budgetRows = [
    { name: 'One tape', steps: <>(n + 1)(n + 2)/2</>, cost: PALINDROME_COST.oneTape, colour: MODELS[0].colour, exponential: false },
    { name: 'Two tapes', steps: <>3n + 3</>, cost: PALINDROME_COST.twoTape, colour: MODELS[1].colour, exponential: false },
    { name: 'Random access', steps: <>n/2, rounded down</>, cost: PALINDROME_COST.ram, colour: MODELS[2].colour, exponential: false },
    {
      name: 'For contrast: trying all strings',
      steps: (
        <>
          2<sup>n</sup>
        </>
      ),
      cost: (k: number) => 2 ** k,
      colour: INK.hard,
      exponential: true,
    },
  ].map((row) => ({ ...row, now: largestInputWithin(row.cost, budget), later: largestInputWithin(row.cost, budget * 1000) }));

  // ---- one program feeding another ----
  const chain = polynomialChain(chainN, degA, degB);
  const exponentialFirst = 2 ** chainN;
  const exponentialDigits = Math.floor(log10ExponentialChain(chainN)) + 1;

  return (
    <DemoFrame>
      <canvas
        ref={raceRef}
        className="block w-full"
        style={{ height: RACE_HEIGHT }}
        role="img"
        aria-label={`Three machines checking whether ${input} is a palindrome, ${now} steps in. One tape needs ${totals.oneTape} steps, two tapes ${totals.twoTape}, random access ${totals.ram} comparisons.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton
            primary
            onClick={() => {
              if (now >= last) setT(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? 'Pause' : now >= last ? 'Race again' : 'Start the race'}
          </ActionButton>
          <ActionButton onClick={() => { setPlaying(false); setT(Math.min(last, now + 1)); }} disabled={now >= last}>
            Step
          </ActionButton>
          <ActionButton onClick={reset} disabled={now === 0}>
            Reset
          </ActionButton>
          <ActionButton onClick={() => { setSeed((s) => s + 1); reset(); }}>New input</ActionButton>
          <OptionGroup aria-label="Speed" options={SPEEDS} value={speed} onValueChange={setSpeed} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <LabeledSlider
            label="Input length n"
            value={n}
            min={4}
            max={20}
            onValueChange={(v) => { setN(v); reset(); }}
          />
          <div className="flex items-end">
            <OptionGroup
              aria-label="Kind of input"
              options={[
                { value: 0, label: 'A palindrome (worst case)' },
                { value: 1, label: 'Spoilt in the middle' },
              ]}
              value={nearMiss ? 1 : 0}
              onValueChange={(v) => { setNearMiss(v === 1); reset(); }}
            />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {MODELS.map((m) => (
            <DemoStat
              key={m.id}
              value={count(totals[m.id])}
              label={`${m.name.toLowerCase()}: ${m.id === 'ram' ? 'comparisons' : 'steps'} on this input`}
              tone={m.tone}
            />
          ))}
        </div>
      </DemoControls>

      <div className="border-t">
        <div className="px-4 pt-4 text-sm font-medium">The same three machines on longer and longer palindromes</div>
        <canvas
          ref={plotRef}
          className="block w-full"
          style={{ height: PLOT_HEIGHT }}
          role="img"
          aria-label={`Steps against input length on log–log axes for the three models, measured up to length 512.${measuring ? '' : ` Fitted slopes: one tape ${slopes.oneTape.toFixed(2)}, two tapes ${slopes.twoTape.toFixed(2)}, random access ${slopes.ram.toFixed(2)}.`}`}
        />
        <div className="space-y-4 p-4 pt-2">
          <DemoCallout>
            On these axes a running time of n<sup>k</sup> is a straight line of slope k. One tape climbs with slope{' '}
            {measuring ? '…' : slopes.oneTape.toFixed(2)}; two tapes and random access both climb with slope about 1 (
            {measuring ? '…' : `${slopes.twoTape.toFixed(2)} and ${slopes.ram.toFixed(2)}`}). Changing the machine
            changed the exponent from 2 to 1. It did not turn a polynomial into anything else.
          </DemoCallout>

          <LabeledSlider
            label="A budget of steps"
            value={budgetExp}
            displayValue={`${count(budget)} steps`}
            min={2}
            max={12}
            onValueChange={setBudgetExp}
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[440px] text-left text-xs">
              <thead className="text-muted-foreground">
                <tr>
                  <th className="p-1.5 font-normal">Model</th>
                  <th className="p-1.5 font-normal">Steps for length n</th>
                  <th className="p-1.5 text-right font-normal">Longest input within the budget</th>
                  <th className="p-1.5 text-right font-normal">With 1,000 times the budget</th>
                </tr>
              </thead>
              <tbody className="font-mono">
                {budgetRows.map((row) => (
                  <tr key={row.name} className="border-t">
                    <td className="p-1.5 font-sans">
                      <span className="mr-2 inline-block h-2 w-2 rounded-full" style={{ background: row.colour }} />
                      {row.name}
                    </td>
                    <td className="p-1.5">{row.steps}</td>
                    <td className="p-1.5 text-right tabular-nums">{count(row.now)}</td>
                    <td className="p-1.5 text-right tabular-nums">
                      {count(row.later)}{' '}
                      <span className="font-sans text-muted-foreground">
                        {row.exponential ? `(+${row.later - row.now})` : `(× ${(row.later / Math.max(1, row.now)).toFixed(0)})`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 rounded-lg border p-3">
            <div className="text-sm font-medium">Feed one program’s output into another</div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-2">
                First program takes
                <OptionGroup aria-label="Running time of the first program" options={DEGREES} value={degA} onValueChange={setDegA} />
              </span>
              <span className="flex items-center gap-2">
                second takes
                <OptionGroup aria-label="Running time of the second program" options={DEGREES} value={degB} onValueChange={setDegB} />
              </span>
            </div>
            <LabeledSlider label="Input length n" value={chainN} min={2} max={40} onValueChange={setChainN} />
            <DemoCallout tone="cyan">
              <strong>Polynomial into polynomial.</strong> The first program runs for {count(chain.first)} steps, so it
              writes at most {count(chain.first)} symbols. The second then runs for at most {count(chain.second)} steps:
              that is n<sup>{chain.degree}</sup>, still a polynomial.
            </DemoCallout>
            <DemoCallout tone="rose">
              <strong>Exponential into exponential.</strong> The first program runs for 2<sup>{chainN}</sup> ={' '}
              {count(exponentialFirst)} steps and may write that many symbols. The second then runs for up to 2 to the
              power {count(exponentialFirst)} steps, a number with {count(exponentialDigits)} digits. That is no longer
              2<sup>n</sup>, nor 2 to any fixed power of n.
            </DemoCallout>
          </div>

          <DemoNote>
            The race runs real machines: the one-tape table from the workbench, a two-tape machine that copies, rewinds
            and compares, and a loop that reads positions i and n − 1 − i directly. The chart runs each on a palindrome
            of every length shown, up to 512 (a palindrome is the slowest input for all three; the tests check this
            exhaustively for lengths up to 10), and fits the slope from length {FIT_FROM} upwards. Rings mark the race
            above. Random access is counted in comparisons, each of which is a few instructions on a real computer, so
            its row is for scale. The table’s formulas are the measured worst cases; the last row is not a way to
            recognise palindromes, only a 2ⁿ curve to compare with.
          </DemoNote>
        </div>
      </div>
    </DemoFrame>
  );
}
