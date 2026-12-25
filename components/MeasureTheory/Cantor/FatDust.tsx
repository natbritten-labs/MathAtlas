'use client';

import React, { useMemo, useRef, useState } from 'react';
import { fatGap, fatPiece, fatPieces, meetsFat } from '@/lib/measure-theory/cantor';
import { seeded } from '@/lib/measure-theory/random';
import { Board, box, type Pen } from '../shared/Board';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, INK, LabeledSlider, SqueezeBar, count, disc, fmt, label, useSimLoop } from '../shared/kit';

const ROWS = 7;
const MOST = 5000;

export function FatDust() {
  const [m, setM] = useState(0.5);
  const [n, setN] = useState(600);
  const [seed, setSeed] = useState(1);
  const [throwing, setThrowing] = useState(false);
  const holder = useRef<HTMLDivElement>(null);
  useSimLoop((dt) => {
    setN((v) => Math.min(MOST, v + Math.ceil(dt * 900)));
    if (n >= MOST) setThrowing(false);
  }, throwing, holder);
  const darts = useMemo(() => {
    const rand = seeded(seed);
    return Array.from({ length: MOST }, () => {
      const x = rand();
      return { x, h: rand(), hit: meetsFat(m, x, x) };
    });
  }, [m, seed]);
  const hits = darts.slice(0, n).filter((d) => d.hit).length;
  const rows = useMemo(() => Array.from({ length: ROWS }, (_, k) => fatPieces(m, k)), [m]);
  const draw = (pen: Pen) => {
    const { ctx, x, y } = pen;
    rows.forEach((row, k) => {
      for (const [a, b] of row) box(pen, a, -k * 0.6, b, -k * 0.6 - 0.46, INK.set);
      label(ctx, `round ${k}`, x(0) + 4, y(-k * 0.6 - 0.53), INK.dim, 'left', '10px ui-sans-serif, system-ui, sans-serif');
    });
    const top = -ROWS * 0.6 - 0.3;
    box(pen, 0, top, 1, top - 1.6, 'rgba(148,163,184,0.08)');
    for (let i = 0; i < n; i++) {
      const d = darts[i];
      disc(ctx, x(d.x), y(top - 0.08 - d.h * 1.44), d.hit ? 2 : 1.3, d.hit ? INK.mass : 'rgba(148,163,184,0.5)');
    }
  };
  const share = n ? hits / n : 0;
  const width = fatPiece(m, 20);
  return (
    <DemoFrame>
      <div ref={holder}>
        <Board view={[0, 1, -ROWS * 0.6 - 2, 0]} height={400} margin={{ left: 12, right: 12, top: 10, bottom: 6 }} draw={draw} label="Rounds of a fat Cantor set, with random points thrown at it" />
      </div>
      <DemoControls>
        <LabeledSlider label="Length to be left over" displayValue={fmt(m, 2)} value={m} min={0} max={0.95} step={0.01} onValueChange={setM} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary={!throwing} onClick={() => (n >= MOST && setN(0), setThrowing(!throwing))}>{throwing ? 'Stop' : 'Throw darts'}</ActionButton>
          <ActionButton onClick={() => (setSeed(seed + 1), setN(0), setThrowing(true))}>Start afresh</ActionButton>
        </div>
        <SqueezeBar lower={0} upper={m + (1 - m) * 2 ** -(ROWS - 1)} exact={m} label={`length after round ${ROWS - 1}`} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${count(hits)} of ${count(n)}`} label="darts that hit the finished set" />
          <DemoStat value={fmt(share, 3)} label="share of hits" />
          <DemoStat value={fmt(fatGap(m, 1), 3)} label="length of the first gap" />
        </div>
        <DemoCallout>
          {m === 0
            ? 'With nothing to be left over, each round removes half of what remains. This is dust of length 0, like Cantor’s, with different gaps.'
            : `Round k takes away only ${fmt(1 - m, 2)} divided by 2^k, so ${fmt(m, 2)} is left for good. After 20 rounds no piece is longer than ${width.toExponential(1).replace(/e-(\d+)/, ' × 10^{−$1}')}, so the finished set contains no interval at all. ${n < 100 ? 'Throw darts to see that it is really there.' : Math.abs(share - m) < 0.03 ? `Darts find it ${fmt(100 * share, 1)}% of the time.` : `So far darts have found it ${fmt(100 * share, 1)}% of the time.`}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
