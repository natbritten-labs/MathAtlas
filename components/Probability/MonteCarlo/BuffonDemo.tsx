'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { PixelSvg } from '@/components/CollatzConjecture/shared/chart';
import { binomialPmf } from '@/lib/statistics/distributions';
import { LAZZARINI, buffonProbability, dropNeedle, piFromNeedles, type Needle } from '@/lib/probability/monte-carlo';
import { mulberry32 } from '@/lib/probability/random';
import { ChartPanel, Legend } from '../shared/charts';
import { INK } from '../shared/palette';
import { fix, int, pct } from '../shared/format';

/**
 * Buffon's needle. Drop a needle on a floor ruled with parallel lines; the chance it crosses a
 * line is 2L/(πd), so counting crossings estimates π. Then Lazzarini's 1901 result, which was too
 * good: with his needle, the chance of landing that close to π honestly is about 1 in 70.
 */

const W = 8;
const H = 5;
const SHOW = 400;
/** Needles already dropped when the demo opens, so the floor is not empty before any press. */
const START = 60;

function startState() {
  const rng = mulberry32(1733);
  const needles = Array.from({ length: START }, () => dropNeedle(rng, 0.75, 1, W, H));
  return { n: START, crossings: needles.filter((nd) => nd.crosses).length, needles };
}

export function BuffonDemo() {
  const [ratio, setRatio] = useState(0.75);
  const [lazzarini, setLazzarini] = useState(false);
  const rng = useRef(mulberry32(1777));
  const [state, setState] = useState(startState);
  const L = lazzarini ? LAZZARINI.ratio : ratio;
  const p = buffonProbability(L, 1);

  const drop = (k: number) => {
    const fresh: Needle[] = [];
    let c = 0;
    for (let i = 0; i < k; i++) {
      const nd = dropNeedle(rng.current, L, 1, W, H);
      if (nd.crosses) c++;
      if (k - i <= SHOW) fresh.push(nd);
    }
    setState({ n: state.n + k, crossings: state.crossings + c, needles: [...state.needles, ...fresh].slice(-SHOW) });
  };
  const clear = (nextRatio = ratio, nextLaz = lazzarini) => {
    setRatio(nextRatio);
    setLazzarini(nextLaz);
    setState({ n: 0, crossings: 0, needles: [] });
  };

  const est = L <= 1 ? piFromNeedles(L, 1, state.n, state.crossings) : NaN;
  const lazEst = piFromNeedles(LAZZARINI.ratio, 1, LAZZARINI.throws, LAZZARINI.crossings);
  const pLaz = buffonProbability(LAZZARINI.ratio, 1);
  const exactlyHis = binomialPmf(LAZZARINI.crossings, LAZZARINI.throws, pLaz);

  let callout = state.n
    ? `${int(state.n)} needles, ${int(state.crossings)} crossing a line: a share of ${pct(state.crossings / state.n, 2)}, against the exact chance ${pct(p, 2)}.`
    : `A needle ${fix(L, 2)} times as long as the gap between lines crosses one with probability ${L <= 1 ? '2L/(πd)' : 'given by the long-needle formula'} = ${pct(p, 2)}. Drop some.`;
  if (state.n && L <= 1) callout += ` Solving 2L/(πd) = share for π gives ${fix(est, 4)}.`;
  if (L > 1) callout += ' A needle longer than the gap can cross several lines; the estimate of π is only shown for L ≤ d.';
  if (lazzarini)
    callout += ` Mario Lazzarini reported 1,808 crossings in 3,408 throws with this needle in 1901, giving ${fix(lazEst, 7)}, the fraction 355/113, correct to six decimal places. An honest run of 3,408 throws lands on exactly 1,808 crossings with probability ${pct(exactlyHis, 2)}, and the number of throws is suspiciously convenient: the result is almost certainly not an honest experiment.`;

  return (
    <DemoFrame>
      <ChartPanel>
        <PixelSvg height={(w) => Math.min(300, Math.max(180, (w * H) / W))} label={`A floor ruled with lines one unit apart and the last ${SHOW} needles dropped on it.`}>
          {(w, h) => {
            const sx = (w - 8) / W;
            const sy = (h - 8) / H;
            const s = Math.min(sx, sy);
            const ox = (w - s * W) / 2;
            const oy = (h - s * H) / 2;
            return (
              <>
                {Array.from({ length: H + 1 }, (_, i) => (
                  <line key={i} x1={ox} x2={ox + s * W} y1={oy + i * s} y2={oy + i * s} stroke={INK.axis} />
                ))}
                {state.needles.map((nd, i) => {
                  const dx = (L / 2) * Math.cos(nd.angle) * s;
                  const dy = (L / 2) * Math.sin(nd.angle) * s;
                  const cx = ox + nd.x * s;
                  const cy = oy + nd.y * s;
                  return <line key={i} x1={cx - dx} y1={cy - dy} x2={cx + dx} y2={cy + dy} stroke={nd.crosses ? INK.sim : INK.alt} strokeWidth={1.4} strokeOpacity={0.85} />;
                })}
              </>
            );
          }}
        </PixelSvg>
        <Legend
          items={[
            { colour: INK.sim, label: 'crosses a line' },
            { colour: INK.alt, label: 'misses' },
          ]}
        />
      </ChartPanel>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => drop(1)}>Drop 1</ActionButton>
          <ActionButton onClick={() => drop(100)}>Drop 100</ActionButton>
          <ActionButton onClick={() => drop(10_000)}>Drop 10,000</ActionButton>
          <ActionButton onClick={() => drop(LAZZARINI.throws)}>Drop 3,408</ActionButton>
          <ActionButton onClick={() => clear()}>Clear</ActionButton>
        </div>
        <LabeledSlider
          label="Needle length L, as a multiple of the gap d"
          value={L}
          min={0.1}
          max={2}
          step={0.05}
          displayValue={fix(L, 2)}
          onValueChange={(v) => clear(v, false)}
        />
        <ToggleButton pressed={lazzarini} onPressedChange={(on) => clear(ratio, on)}>
          Lazzarini&rsquo;s needle (L = 5/6 d)
        </ToggleButton>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={state.n ? pct(state.crossings / state.n, 2) : '—'} label="share crossing" />
          <DemoStat value={pct(p, 2)} label="exact chance" tone="cyan" />
          <DemoStat value={state.n && L <= 1 ? fix(est, 4) : '—'} label="estimate of π" />
        </div>
        <DemoCallout>{callout}</DemoCallout>
        <DemoNote>
          Needles land at a uniformly random position and angle. Clearing happens when the length changes. The floor drawn is a small window; the drop is the same
          everywhere.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
