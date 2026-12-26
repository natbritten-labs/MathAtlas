'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { SWEEP } from '@/lib/language-models/data/sweep';
import { fitPowerLaw } from '@/lib/language-models/scaling';
import { Axes, Board, Caption, Key, Panels, PixelSvg, linear, pathThrough, tickText } from '../shared/Kit';
import { INK, SERIES } from '../shared/palette';

const bits = (n: number) => n / Math.LN2;
const FINALS = SWEEP.map((r) => [r.parameters, r.curve[r.curve.length - 1][1]] as const);
const LAST = SWEEP.length - 1;

/**
 * Six real training runs of our model at six widths. Fit a power law to the smaller ones, predict the largest, then
 * reveal it: the bet that scaling laws let labs make before spending on a big run.
 */
export function ScalingFit() {
  const [use, setUse] = useState<boolean[]>(SWEEP.map((_, i) => i < LAST));
  const [revealed, setRevealed] = useState(false);
  const chosen = FINALS.filter((_, i) => use[i] && (i < LAST || revealed));
  const fit = useMemo(() => (chosen.length >= 3 ? fitPowerLaw(chosen) : null), [chosen]);
  const [nLast, lLast] = FINALS[LAST];
  const predicted = fit ? fit.predict(nLast) : NaN;
  const toggle = (i: number) => setUse((u) => u.map((x, j) => (j === i ? !x : x)));
  const lx = (n: number) => Math.log10(n);

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div className="space-y-2">
            <Caption>Held-out loss during training for the six widths (all on the same 12 million tokens).</Caption>
            <PixelSvg height={230} label="Six training curves; wider models end lower.">
              {(w, h) => {
                const b = { left: 40, right: w - 10, top: 24, bottom: h - 32 };
                const x = linear(5, 7.2, b.left, b.right);
                const y = linear(4.5, 9, b.bottom, b.top);
                return (
                  <>
                    <Axes box={b} x={x} y={y} xTicks={[5, 6, 7]} yTicks={[5, 6, 7, 8, 9]} xLabel="tokens seen" yLabel="bits per token" formatX={(v) => tickText(10 ** v)} />
                    {SWEEP.map((r, i) =>
                      i === LAST && !revealed ? null : (
                        <path key={r.width} d={pathThrough(r.curve.filter(([t]) => t >= 1e5).map(([t, l]) => [x(lx(t)), y(Math.min(9, bits(l)))]))} fill="none" stroke={SERIES[i]} strokeWidth={2} />
                      ),
                    )}
                  </>
                );
              }}
            </PixelSvg>
          </div>
          <div className="space-y-2">
            <Caption>Final loss against size, with the fitted curve E + A·N<sup>−α</sup> (cyan). Tap a dot to leave it out of the fit.</Caption>
            <PixelSvg height={230} label={`Fit predicts ${bits(predicted).toFixed(2)} bits per token for the largest model${revealed ? `; it scored ${bits(lLast).toFixed(2)}` : ''}.`}>
              {(w, h) => {
                const b = { left: 40, right: w - 10, top: 24, bottom: h - 32 };
                const x = linear(4.5, 6.5, b.left, b.right);
                const y = linear(4.6, 6, b.bottom, b.top);
                const curve = fit ? Array.from({ length: 60 }, (_, k) => 4.5 + (2 * k) / 59).map((v) => [x(v), y(bits(fit.predict(10 ** v)))] as [number, number]) : [];
                return (
                  <>
                    <Axes box={b} x={x} y={y} xTicks={[5, 5.5, 6, 6.5]} yTicks={[5, 5.5, 6]} xLabel="parameters (excluding token tables)" yLabel="bits per token" formatX={(v) => tickText(10 ** v)} />
                    <path d={pathThrough(curve)} fill="none" stroke={INK.predict} strokeWidth={2} strokeDasharray="5 3" />
                    {Number.isFinite(predicted) && <circle cx={x(lx(nLast))} cy={y(bits(predicted))} r={7} fill="none" stroke={INK.predict} strokeWidth={2} />}
                    {FINALS.map(([n, l], i) =>
                      i === LAST && !revealed ? (
                        <text key={i} x={x(lx(n))} y={y(bits(predicted)) - 12} textAnchor="middle" fontSize={16} fill={INK.picked}>?</text>
                      ) : (
                        <circle key={i} cx={x(lx(n))} cy={y(bits(l))} r={6} fill={use[i] ? SERIES[i] : 'transparent'} stroke={SERIES[i]} strokeWidth={2} style={{ cursor: 'pointer' }} onClick={() => toggle(i)} />
                      ),
                    )}
                  </>
                );
              }}
            </PixelSvg>
          </div>
        </Panels>
        <Key items={SWEEP.map((r, i) => [SERIES[i], `width ${r.width}`] as const)} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={revealed} onClick={() => setRevealed(true)}>Reveal the largest run</ActionButton>
          {SWEEP.map((r, i) =>
            i === LAST && !revealed ? null : (
              <ActionButton key={r.width} onClick={() => toggle(i)} aria-label={`${use[i] ? 'Leave out' : 'Include'} width ${r.width}`}>
                {use[i] ? '✓' : '○'} {r.width}
              </ActionButton>
            ),
          )}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={fit ? fit.alpha.toFixed(2) : '–'} label="fitted exponent α" />
          <DemoStat value={Number.isFinite(predicted) ? bits(predicted).toFixed(2) : '–'} label={`predicted for ${tickText(nLast)} parameters`} tone="cyan" />
          <DemoStat value={revealed ? bits(lLast).toFixed(2) : '?'} label="what it actually scored" />
        </div>
        <DemoCallout>
          {!fit
            ? 'Choose at least three runs to fit.'
            : !revealed
              ? `Fitted on ${chosen.length} runs, the curve predicts ${bits(predicted).toFixed(2)} bits per token for a model ${(nLast / FINALS[LAST - 1][0]).toFixed(1)} times the size of the next largest. Make your bet, then reveal it.`
              : `The largest run scored ${bits(lLast).toFixed(2)} bits per token; a fit to the ${use[LAST] ? 'runs including it' : 'smaller runs'} predicts ${bits(predicted).toFixed(2)}, off by ${Math.abs(bits(predicted) - bits(lLast)).toFixed(2)}. ${use[LAST] ? '' : Math.abs(bits(predicted) - bits(lLast)) < 0.1 ? 'A handful of small runs predicted the big one closely: this is why labs fit such curves before paying for a large run.' : 'Here the extrapolation misses noticeably: a few small runs over a narrow range of sizes are a thin basis.'}`}
        </DemoCallout>
        <DemoNote>
          Every run used the same data and settings; only the width changed. Parameters exclude the token and position tables, as Jared Kaplan and colleagues did in 2020. All six saw the same 12 million tokens, so the bigger ones
          are held back by data too, and the curve would flatten sooner than a law fitted on models trained to their best.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
