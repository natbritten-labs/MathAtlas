'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  edgeIndex,
  makeSeededRandom,
  randomColouring,
  type Colouring,
} from '@/lib/ramsey/colouring';
import { ActionButton, RangeInput, ToggleButton } from '@/components/shared/DemoControls';
import { MathText, SvgMathText } from '@/components/shared/MathText';

/**
 * The Erdős–Szekeres induction, one step at a time.
 *
 * R(s, t) ≤ R(s−1, t) + R(s, t−1). Take a graph on that many vertices, pick a
 * vertex, split the rest by the colour of the edge back to it, and pigeonhole
 * one of the two sides into a strictly smaller Ramsey problem. The whole proof
 * is one vertex and one counting argument, repeated.
 */

const SIZES = [3, 4, 5];
const VIEW_W = 440;
const VIEW_H = 240;

/** The Erdős–Szekeres bound itself, computed from the recursion it proves. */
function boundFor(s: number, t: number, memo = new Map<string, number>()): number {
  if (s === 2) return t;
  if (t === 2) return s;
  const key = `${s},${t}`;
  const cached = memo.get(key);
  if (cached !== undefined) return cached;
  const value = boundFor(s - 1, t, memo) + boundFor(s, t - 1, memo);
  memo.set(key, value);
  return value;
}

interface Point {
  x: number;
  y: number;
}

function gridLayout(count: number, x0: number, y0: number, w: number, h: number): Point[] {
  if (count === 0) return [];
  const cols = Math.max(1, Math.min(count, Math.round(Math.sqrt((count * w) / h))));
  const rows = Math.ceil(count / cols);
  const out: Point[] = [];
  for (let i = 0; i < count; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    out.push({
      x: x0 + ((col + 0.5) * w) / cols,
      y: y0 + ((row + 0.5) * h) / rows,
    });
  }
  return out;
}

const STEP_TITLES = [
  'A complete graph, every edge coloured',
  'Pick one vertex and look only at it',
  'Split the rest by the colour of the edge back',
  'Pigeonhole: one side has to be big',
  'Recurse into the big side',
  'The bound falls out',
];

export function InductionStep() {
  const [s, setS] = useState(4);
  const [t, setT] = useState(4);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const redTarget = boundFor(s - 1, t);
  const blueTarget = boundFor(s, t - 1);
  const n = redTarget + blueTarget;

  const [rawRedDegree, setRedDegree] = useState(redTarget);
  // s and t reset the split in an effect, so clamp for the render in between.
  const redDegree = Math.min(rawRedDegree, n - 1);

  // Changing s or t changes the whole picture; start over.
  useEffect(() => {
    setRedDegree(boundFor(s - 1, t));
    setStep(0);
    setPlaying(false);
  }, [s, t]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStep((current) => {
        if (current >= STEP_TITLES.length - 1) {
          setPlaying(false);
          return current;
        }
        return current + 1;
      });
    }, 1600);
    return () => window.clearInterval(id);
  }, [playing]);

  /**
   * A concrete colouring: the edges at v follow the slider, everything else is
   * seeded noise. The proof never inspects the rest, which is the point.
   */
  const colouring: Colouring = useMemo(() => {
    const c = randomColouring(n, 2, makeSeededRandom(20250807 + n));
    for (let u = 1; u < n; u++) {
      c[edgeIndex(n, 0, u)] = u <= redDegree ? 0 : 1;
    }
    return c;
  }, [n, redDegree]);

  const positions: Point[] = useMemo(() => {
    const out: Point[] = new Array(n);
    if (step === 0) {
      for (let i = 0; i < n; i++) {
        const angle = (2 * Math.PI * i) / n - Math.PI / 2;
        out[i] = { x: 250 + 95 * Math.cos(angle), y: 120 + 95 * Math.sin(angle) };
      }
      return out;
    }

    out[0] = { x: 56, y: 120 };

    if (step === 1) {
      for (let i = 1; i < n; i++) {
        const angle = (2 * Math.PI * (i - 1)) / (n - 1) - Math.PI / 2;
        out[i] = { x: 258 + 92 * Math.cos(angle), y: 120 + 92 * Math.sin(angle) };
      }
      return out;
    }

    const red = gridLayout(redDegree, 152, 16, 266, 90);
    const blue = gridLayout(n - 1 - redDegree, 152, 128, 266, 90);
    for (let i = 1; i <= redDegree; i++) out[i] = red[i - 1];
    for (let i = redDegree + 1; i < n; i++) out[i] = blue[i - redDegree - 1];
    return out;
  }, [n, step, redDegree]);

  const backgroundEdges = useMemo(() => {
    if (step !== 0) return [];
    const pairs: Array<[number, number]> = [];
    for (let a = 1; a < n; a++) {
      for (let b = a + 1; b < n; b++) pairs.push([a, b]);
    }
    const stride = Math.max(1, Math.ceil(pairs.length / 260));
    return pairs.filter((_, i) => i % stride === 0);
  }, [n, step]);

  const dotRadius = n > 40 ? 3 : n > 20 ? 4 : 5;
  const redWins = redDegree >= redTarget;
  const blueCount = n - 1 - redDegree;

  const advance = useCallback(() => {
    setPlaying(false);
    setStep((current) => Math.min(STEP_TITLES.length - 1, current + 1));
  }, []);

  const rewind = useCallback(() => {
    setPlaying(false);
    setStep((current) => Math.max(0, current - 1));
  }, []);

  const boxesVisible = step >= 2;
  const dimRed = step >= 4 && !redWins;
  const dimBlue = step >= 4 && redWins;

  return (
    <div className="rounded-xl border border-border bg-card p-4 space-y-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Red clique s</span>
          <div className="flex rounded-md overflow-hidden border border-border">
            {SIZES.map((value) => (
              <ToggleButton
                pressed={s === value}
                onPressedChange={() => setS(value)}
                key={value}
                className="font-mono"
              >
                {value}
              </ToggleButton>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Blue clique t</span>
          <div className="flex rounded-md overflow-hidden border border-border">
            {SIZES.map((value) => (
              <ToggleButton
                pressed={t === value}
                onPressedChange={() => setT(value)}
                tone="blue"
                key={value}
                className="font-mono"
              >
                {value}
              </ToggleButton>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-lg bg-muted/50 px-3 py-2 font-mono text-xs text-foreground">
        R({s},{t}) ≤ R({s - 1},{t}) + R({s},{t - 1}) ≤ {redTarget} + {blueTarget} ={' '}
        <span className="text-module font-semibold">{n}</span>
      </div>

      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="w-full h-auto touch-none select-none"
        role="img"
        aria-label={`Induction step for R(${s}, ${t})`}
      >
        <rect
          x="0"
          y="0"
          width={VIEW_W}
          height={VIEW_H}
          className="fill-gray-50 dark:fill-gray-900/40"
          rx="8"
        />

        {boxesVisible && (
          <>
            <rect
              x="146"
              y="12"
              width="278"
              height="98"
              rx="8"
              className={`fill-rose-100/60 dark:fill-rose-900/25 stroke-rose-400 dark:stroke-rose-500 transition-opacity duration-500 ${
                dimRed ? 'opacity-25' : 'opacity-100'
              }`}
              strokeWidth="1.5"
              strokeDasharray={step >= 4 && redWins ? '5 3' : undefined}
            />
            <rect
              x="146"
              y="124"
              width="278"
              height="98"
              rx="8"
              className={`fill-sky-100/60 dark:fill-sky-900/25 stroke-sky-400 dark:stroke-sky-500 transition-opacity duration-500 ${
                dimBlue ? 'opacity-25' : 'opacity-100'
              }`}
              strokeWidth="1.5"
              strokeDasharray={step >= 4 && !redWins ? '5 3' : undefined}
            />
            <text
              x="152"
              y="26"
              className="fill-rose-700 dark:fill-rose-300 text-[9px] font-mono"
            >
              red neighbours: {redDegree}
            </text>
            <text
              x="152"
              y="138"
              className="fill-sky-700 dark:fill-sky-300 text-[9px] font-mono"
            >
              blue neighbours: {blueCount}
            </text>
          </>
        )}

        {backgroundEdges.map(([a, b]) => {
          const colour = colouring[edgeIndex(n, a, b)];
          return (
            <line
              key={`bg-${a}-${b}`}
              x1={positions[a].x}
              y1={positions[a].y}
              x2={positions[b].x}
              y2={positions[b].y}
              className={
                colour === 0
                  ? 'stroke-rose-400 dark:stroke-rose-500'
                  : 'stroke-sky-400 dark:stroke-sky-500'
              }
              strokeWidth="0.6"
              opacity="0.35"
            />
          );
        })}

        {step >= 1 &&
          positions.slice(1).map((point, index) => {
            const u = index + 1;
            const isRed = u <= redDegree;
            const dimmed = (isRed && dimRed) || (!isRed && dimBlue);
            return (
              <line
                key={`v-${u}`}
                x1={positions[0].x}
                y1={positions[0].y}
                x2={point.x}
                y2={point.y}
                className={`transition-all duration-500 ${
                  isRed
                    ? 'stroke-rose-500 dark:stroke-rose-400'
                    : 'stroke-sky-500 dark:stroke-sky-400'
                } ${dimmed ? 'opacity-15' : 'opacity-70'}`}
                strokeWidth="1"
              />
            );
          })}

        {positions.map((point, index) => {
          const isV = index === 0 && step >= 1;
          const isRed = index >= 1 && index <= redDegree;
          const dimmed = step >= 4 && index >= 1 && ((isRed && dimRed) || (!isRed && dimBlue));
          return (
            <g
              key={index}
              transform={`translate(${point.x} ${point.y})`}
              style={{ transition: 'transform 600ms cubic-bezier(0.4, 0, 0.2, 1)' }}
            >
              <circle
                r={isV ? 8 : dotRadius}
                className={`transition-opacity duration-500 ${
                  isV
                    ? 'fill-gray-900 dark:fill-white'
                    : step < 2
                      ? 'fill-gray-400 dark:fill-gray-500'
                      : isRed
                        ? 'fill-rose-600 dark:fill-rose-400'
                        : 'fill-sky-600 dark:fill-sky-400'
                } ${dimmed ? 'opacity-25' : 'opacity-100'}`}
              />
            </g>
          );
        })}

        {step >= 1 && (
          <text
            x={positions[0].x}
            y={positions[0].y + 26}
            textAnchor="middle"
            className="fill-gray-700 dark:fill-gray-200 text-[11px] font-mono font-semibold"
          >
            v
          </text>
        )}

        {step >= 4 && (
          <text
            x="285"
            y={redWins ? 104 : 216}
            textAnchor="middle"
            className={`text-[10px] font-mono font-semibold ${
              redWins
                ? 'fill-rose-700 dark:fill-rose-300'
                : 'fill-sky-700 dark:fill-sky-300'
            }`}
          >
            <SvgMathText>{redWins
              ? `≥ R(${s - 1},${t}) vertices — recurse here`
              : `≥ R(${s},${t - 1}) vertices — recurse here`}</SvgMathText>
          </text>
        )}
      </svg>

      {step >= 2 && (
        <div className="flex items-center gap-3">
          <label className="text-xs text-muted-foreground shrink-0">
            Red degree at v
          </label>
          <RangeInput
            min={0}
            max={n - 1}
            value={redDegree}
            onChange={(e) => setRedDegree(parseInt(e.target.value, 10))}
            className="flex-1"
            aria-label="Number of red edges at the chosen vertex"
          />
          <span className="text-xs font-mono text-muted-foreground w-16 text-right">
            {redDegree} / {blueCount}
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <ActionButton onClick={rewind} disabled={step === 0}>
          Back
        </ActionButton>
        <ActionButton primary onClick={advance} disabled={step === STEP_TITLES.length - 1}>
          Next step
        </ActionButton>
        <ActionButton
          onClick={() => {
            if (step === STEP_TITLES.length - 1) setStep(0);
            setPlaying((p) => !p);
          }}
        >
          {playing ? 'Pause' : 'Play'}
        </ActionButton>
        <span className="text-[11px] font-mono text-muted-foreground ml-auto">
          {step + 1} / {STEP_TITLES.length}
        </span>
      </div>

      <div className="rounded-lg bg-primary/10 p-3">
        <p className="text-sm font-semibold text-foreground mb-1">
          <MathText>{STEP_TITLES[step]}</MathText>
        </p>
        <p className="text-xs text-foreground/80">
          {step === 0 && (
            <>
              Every one of the {(n * (n - 1)) / 2} edges is red or blue, chosen by an adversary
              who wants no red K<MathText>{sub(s)}</MathText> and no blue K<MathText>{sub(t)}</MathText>. We never look at most of them.
            </>
          )}
          {step === 1 && (
            <>
              Choose any vertex v at all — the argument does not care which. The other {n - 1}{' '}
              vertices each connect to v by exactly one edge, and that edge is red or blue.
            </>
          )}
          {step === 2 && (
            <>
              That single edge sorts every other vertex into one of two piles. The piles have{' '}
              {redDegree} and {blueCount} vertices, and they always total {n - 1}. Drag the
              slider to move the split.
            </>
          )}
          {step === 3 && (
            <>
              {redDegree} + {blueCount} = {n - 1} = {redTarget} + {blueTarget} − 1. Two piles
              cannot both fall short, so either the red pile reaches {redTarget} or the blue pile
              reaches {blueTarget}. Right now the{' '}
              <strong className={redWins ? 'text-module' : 'text-sky-600 dark:text-sky-400'}>
                {redWins ? 'red' : 'blue'}
              </strong>{' '}
              side is the big one — and no matter where you drag, one of them always is.
            </>
          )}
          {step === 4 &&
            (redWins ? (
              <>
                The red pile has at least R({s - 1},{t}) vertices, so inside it there is either a
                red K<MathText>{sub(s - 1)}</MathText> or a blue K<MathText>{sub(t)}</MathText>. A blue K<MathText>{sub(t)}</MathText> finishes immediately. A
                red K<MathText>{sub(s - 1)}</MathText> joins to v by red edges — every vertex in this pile does — so it
                becomes a red K<MathText>{sub(s)}</MathText>.
              </>
            ) : (
              <>
                The blue pile has at least R({s},{t - 1}) vertices, so inside it there is either a
                red K<MathText>{sub(s)}</MathText> or a blue K<MathText>{sub(t - 1)}</MathText>. A red K<MathText>{sub(s)}</MathText> finishes immediately. A blue
                K<MathText>{sub(t - 1)}</MathText> joins to v by blue edges, giving a blue K<MathText>{sub(t)}</MathText>.
              </>
            ))}
          {step === 5 && (
            <>
              Either way the adversary loses, so R({s},{t}) ≤ {n}. Unwinding the recursion from
              R(2,t) = t gives the binomial coefficient C({s + t - 2},{s - 1}) = {n}. The true
              value is often smaller — the argument throws away everything except one vertex&rsquo;s
              edges, and it is a little wasteful even so: when both R({s - 1},{t}) and R({s},
              {t - 1}) are even you can shave one more vertex off.
            </>
          )}
        </p>
      </div>
    </div>
  );
}

/** Subscript digits, so K_s reads as it should inside flowing text. */
function sub(value: number): string {
  const digits = '₀₁₂₃₄₅₆₇₈₉';
  return String(value)
    .split('')
    .map((d) => digits[Number(d)])
    .join('');
}
