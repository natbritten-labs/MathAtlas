'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { Axes, Board, Caption, Key, PixelSvg, linear, pathThrough, superscript } from '../shared/Kit';
import { INK } from '../shared/palette';

/** An invented, smoothly improving model family: per-token accuracy rises along a logistic curve in log(size). */
const perToken = (logN: number) => 1 / (1 + Math.exp(-(logN - 8) * 0.9)) * 0.995 + 0.002;
const LO = 6;
const HI = 12;

type Metric = 'exact' | 'token' | 'both';

/**
 * Schaeffer, Miranda and Koyejo's argument (2023) in one picture: if every token of a k-token answer must be right,
 * exact-match accuracy is roughly p^k, which turns a smooth rise in per-token accuracy p into a sudden jump.
 */
export function EmergenceMirage() {
  const [k, setK] = useState(12);
  const [metric, setMetric] = useState<Metric>('both');
  const xs = Array.from({ length: 121 }, (_, i) => LO + ((HI - LO) * i) / 120);
  const exact = (v: number) => perToken(v) ** k;
  const cross = (f: (v: number) => number, level: number) => xs.find((v) => f(v) >= level) ?? NaN;
  const a = cross(exact, 0.05);
  const b = cross(exact, 0.5);
  const ta = cross(perToken, 0.5);

  return (
    <DemoFrame>
      <Board>
        <Caption>One invented family of models, scored two ways on {k}-token answers. Per-token accuracy rises smoothly; exact match counts an answer only if all {k} tokens are right.</Caption>
        <PixelSvg height={240} label={Number.isFinite(b) ? `Exact match on ${k}-token answers jumps from 5% to 50% between about 10^${a.toFixed(1)} and 10^${b.toFixed(1)} parameters.` : `Exact match on ${k}-token answers passes 5% near 10^${a.toFixed(1)} parameters and stays below 50% on this chart.`}>
          {(w, h) => {
            const bx = { left: 44, right: w - 12, top: 24, bottom: h - 32 };
            const x = linear(LO, HI, bx.left, bx.right);
            const y = linear(0, 1, bx.bottom, bx.top);
            return (
              <>
                <Axes box={bx} x={x} y={y} xTicks={[6, 7, 8, 9, 10, 11, 12]} yTicks={[0, 0.25, 0.5, 0.75, 1]} xLabel="model size (parameters)" yLabel="accuracy" formatX={(v) => `10${superscript(v)}`} formatY={(v) => `${Math.round(v * 100)}%`} />
                {metric !== 'exact' && <path d={pathThrough(xs.map((v) => [x(v), y(perToken(v))]))} fill="none" stroke={INK.predict} strokeWidth={2.5} />}
                {metric !== 'token' && <path d={pathThrough(xs.map((v) => [x(v), y(exact(v))]))} fill="none" stroke={INK.attention} strokeWidth={2.5} />}
                {metric !== 'token' && Number.isFinite(a) && <rect x={x(a)} width={Math.max(1, x(Number.isFinite(b) ? b : HI) - x(a))} y={bx.top} height={bx.bottom - bx.top} fill={INK.picked} opacity={0.12} />}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.predict, 'per-token accuracy'], [INK.attention, `exact match, all ${k} tokens right`], [INK.picked, 'where exact match goes from 5% to 50%']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Show" value={metric} onValueChange={setMetric} options={[{ value: 'exact', label: 'Exact match only' }, { value: 'token', label: 'Per token only' }, { value: 'both', label: 'Both' }]} />
        <LabeledSlider label="Tokens in each answer" value={k} min={1} max={40} step={1} onValueChange={setK} />
        <DemoCallout>
          {metric === 'token'
            ? `Measured per token, the family improves steadily, passing 50% near 10^${ta.toFixed(1)} parameters, with no jump anywhere. Now show exact match.`
            : k === 1
              ? 'With one-token answers the two measures are the same curve. Lengthen the answers.'
              : `Scored by exact match, the ${k}-token task looks dead until about 10^${a.toFixed(1)} parameters, ${Number.isFinite(b) ? `then goes from 5% to 50% within a factor of ${Math.round(10 ** (b - a)).toLocaleString('en-US')} in size, as if an ability had switched on` : 'then starts to climb, and does not reach 50% even at the right-hand edge'}. ${metric === 'exact' ? 'Seen alone, that looks like emergence. ' : ''}Underneath, per-token accuracy rose smoothly all along: the sharpness comes from the measure, since ${k} right tokens in a row happen with probability about p${superscript(k)}.`}
        </DemoCallout>
        <DemoNote>
          The family is made up, and treating tokens as independent is a simplification. Jason Wei and colleagues (2022) catalogued abilities that appeared suddenly as models grew; Rylan Schaeffer, Brando Miranda and Sanmi Koyejo
          (2023) showed that many of these jumps soften under continuous measures. Whether some abilities are genuinely sudden is still argued.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
