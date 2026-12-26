'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { makeRandom, gaussian } from '@/lib/quantum-mechanics/random';
import { frequencies, rotaryScore, rotate } from '@/lib/language-models/rope';
import { Axes, Board, Caption, Key, Panels, PixelSvg, linear, pathThrough } from '../shared/Kit';
import { INK } from '../shared/palette';

const D = 16;
const BASE = 100;
const MAX = 48;

function pair(seed: number): [Float64Array, Float64Array] {
  const r = makeRandom(seed);
  const q = Float64Array.from({ length: D }, () => gaussian(r));
  // A key that partly matches the query, so the score is large near offset 0 and varies with the offset.
  const k = Float64Array.from(q, (v) => 0.8 * v + 0.6 * gaussian(r));
  return [q, k];
}

/**
 * Rotary positions on a 16-number query and key: each pair of numbers is turned through an angle proportional to the
 * token's position, at a different speed for each pair. The score then depends only on how far apart the two tokens
 * are, which the slide-both button makes visible.
 */
export function RotaryPositions() {
  const [seed, setSeed] = useState(3);
  const [m, setM] = useState(30);
  const [n, setN] = useState(24);
  const [q, k] = useMemo(() => pair(seed), [seed]);
  const score = rotaryScore(q, k, m, n, BASE);
  const curve = useMemo(() => Array.from({ length: 2 * MAX + 1 }, (_, i) => i - MAX).map((o) => [o, rotaryScore(q, k, o, 0, BASE)] as const), [q, k]);
  const top = Math.max(...curve.map(([, s]) => Math.abs(s)));
  const rq = rotate(q, m, BASE);
  const rk = rotate(k, n, BASE);
  const theta = frequencies(D, BASE);
  const offset = m - n;
  const up = MAX - Math.max(m, n);
  const down = Math.min(m, n);
  const slide = up >= down ? Math.min(10, up) : -Math.min(10, down);

  return (
    <DemoFrame>
      <Board>
        <Panels>
          <div className="space-y-2">
            <Caption>The first pair of numbers of the query (amber) and key (sky), turned for their positions. The slowest pair, the last, is drawn faint.</Caption>
            <PixelSvg height={(w) => Math.min(240, w * 0.8)} label={`Query at position ${m}, key at position ${n}: the first pair turned by ${m} and ${n} radians.`}>
              {(w, h) => {
                const cx = w / 2;
                const cy = h / 2;
                const R = Math.min(w, h) / 2 - 14;
                const len = (v: Float64Array, i: number) => Math.hypot(v[2 * i], v[2 * i + 1]);
                const s = R / Math.max(len(rq, 0), len(rk, 0), len(rq, D / 2 - 1), len(rk, D / 2 - 1));
                const arrow = (v: Float64Array, i: number, c: string, o: number) => <line x1={cx} y1={cy} x2={cx + s * v[2 * i]} y2={cy - s * v[2 * i + 1]} stroke={c} strokeWidth={3} opacity={o} strokeLinecap="round" />;
                return (
                  <>
                    <circle cx={cx} cy={cy} r={R} fill="none" stroke={INK.grid} />
                    {arrow(rq, D / 2 - 1, INK.attention, 0.35)}
                    {arrow(rk, D / 2 - 1, INK.token, 0.35)}
                    {arrow(rq, 0, INK.attention, 1)}
                    {arrow(rk, 0, INK.token, 1)}
                  </>
                );
              }}
            </PixelSvg>
          </div>
          <div className="space-y-2">
            <Caption>The score for every offset between the query’s and the key’s positions. The yellow dot is your pair.</Caption>
            <PixelSvg height={240} label={`Score ${score.toFixed(2)} at offset ${offset}.`}>
              {(w, h) => {
                const b = { left: 40, right: w - 10, top: 24, bottom: h - 34 };
                const x = linear(-MAX, MAX, b.left, b.right);
                const y = linear(-top, top, b.bottom, b.top);
                const t = Math.round(top);
                return (
                  <>
                    <Axes box={b} x={x} y={y} xTicks={[-48, -24, 0, 24, 48]} yTicks={[-t, 0, t]} xLabel="query position − key position" yLabel="attention score" formatX={(v) => String(v)} />
                    <path d={pathThrough(curve.map(([o, s]) => [x(o), y(s)]))} fill="none" stroke={INK.attention} strokeWidth={2} />
                    <circle cx={x(offset)} cy={y(score)} r={6} fill={INK.picked} />
                  </>
                );
              }}
            </PixelSvg>
          </div>
        </Panels>
        <Key items={[[INK.attention, 'query'], [INK.token, 'key'], [INK.picked, 'your positions']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Query position m" value={m} min={0} max={MAX} step={1} onValueChange={setM} />
        <LabeledSlider label="Key position n" value={n} min={0} max={MAX} step={1} onValueChange={setN} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={slide === 0} onClick={() => { setM(m + slide); setN(n + slide); }}>{slide === 0 ? 'No room to slide both' : `Slide both by ${slide > 0 ? '+' : '−'}${Math.abs(slide)}`}</ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New query and key</ActionButton>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={offset} label="offset m − n" />
          <DemoStat value={score.toFixed(3)} label="score" tone="amber" />
          <DemoStat value={theta[D / 2 - 1].toFixed(3)} label={`turn per position of the slowest pair, in radians (the fastest turns ${theta[0].toFixed(0)})`} />
        </div>
        <DemoCallout>
          {`The query at position ${m} and the key at position ${n} score ${score.toFixed(3)}. Every pair of positions ${Math.abs(offset)} apart in the same order gives exactly this score, because turning both arrows by the same extra angle leaves the angle between them unchanged. ${offset === 0 ? 'At offset 0 the rotations cancel completely and the score is the plain dot product.' : offset < 0 ? 'Here the key comes after the query; a language model’s mask would hide it, but the arithmetic is the same.' : 'The score wanders as the offset grows, because the fast pairs spin in and out of line while the slow ones barely move.'}`}
        </DemoCallout>
        <DemoNote>
          The query and key here are random, with base {BASE} instead of the usual 10,000 so the slow pairs visibly turn within 48 positions. In a real model the query and key come from the token’s vector, and the network learns to use the
          fast pairs for nearby words and the slow ones for distant context.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
