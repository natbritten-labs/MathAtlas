'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { orderedByConvolution, primeTable } from '@/lib/goldbach/partitions';
import { Board, Key, PixelSvg, plural, useLoop } from '../shared/Plot';
import { INK } from '../shared/palette';

const MAX = 120;
const TABLE = primeTable(MAX);
const COUNT = orderedByConvolution(MAX, TABLE);

/** Two rows of primes, one of them reversed, sliding past each other. */
export function SlideTheRow() {
  const [n, setN] = useState(60);
  const [playing, setPlaying] = useState(false);
  const wait = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  useLoop(box, playing, (dt) => {
    wait.current += dt;
    if (wait.current < 0.12) return;
    wait.current = 0;
    if (n >= MAX) setPlaying(false);
    else setN(n + 1);
  });

  return (
    <DemoFrame>
      <Board boardRef={box}>
        <PixelSvg height={270} label={`A row of primes above and the same row reversed below, shifted so that numbers adding to ${n} line up. ${COUNT[n]} primes meet a prime.`}>
          {(w, h) => {
            const x = (v: number) => 12 + (v / MAX) * (w - 24);
            const step = (w - 24) / MAX;
            const top = Math.max(...COUNT);
            const base = h - 22;
            return (
              <>
                <text x={12} y={14} fontSize={12} fill={INK.text}>primes p</text>
                <text x={12} y={100} fontSize={12} fill={INK.text}>primes q, reversed: q sits at {n} − q</text>
                {Array.from({ length: MAX + 1 }, (_, m) => {
                  const other = n - m;
                  const below = other >= 0 && other <= MAX && TABLE[other];
                  const both = TABLE[m] && below;
                  return (
                    <g key={m}>
                      {both ? <rect x={x(m) - step / 2} y={22} width={Math.max(2, step)} height={64} fill={INK.sum} /> : null}
                      {TABLE[m] && !both ? <rect x={x(m) - step / 2 + 0.3} y={22} width={Math.max(1.5, step - 0.6)} height={22} fill={INK.prime} /> : null}
                      {below && !both ? <rect x={x(m) - step / 2 + 0.3} y={64} width={Math.max(1.5, step - 0.6)} height={22} fill={INK.prime} opacity={0.55} /> : null}
                    </g>
                  );
                })}
                <text x={12} y={130} fontSize={12} fill={INK.text}>matches at each shift</text>
                {Array.from({ length: MAX + 1 }, (_, m) => {
                  const tall = (COUNT[m] / top) * (base - 140);
                  return <rect key={m} x={x(m) - step / 2 + 0.4} y={base - tall} width={Math.max(1.5, step - 0.8)} height={tall} fill={m === n ? INK.picked : m <= n ? INK.sum : INK.faint} />;
                })}
                <line x1={12} x2={w - 12} y1={base} y2={base} stroke={INK.slate} />
                {[0, 30, 60, 90, 120].map((m) => <text key={m} x={x(m)} y={h - 6} fontSize={11} fill={INK.dim} textAnchor="middle">{m}</text>)}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.prime, 'a prime with no partner'], [INK.sum, 'a prime above a prime'], [INK.picked, `the shift ${n}`]]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Shift, which is the sum" value={n} min={0} max={MAX} onValueChange={setN} />
        <ActionButton primary onClick={() => { if (!playing && n >= MAX) setN(0); setPlaying(!playing); }}>{playing ? 'Pause' : 'Slide'}</ActionButton>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={COUNT[n]} label={`matches: pairs in order that add to ${n}`} />
          <DemoStat value={n % 2 ? 'odd' : 'even'} label="shift" />
        </div>
        <DemoCallout>
          {n % 2 === 1
            ? `At an odd shift one of the two primes must be 2, so there are at most two matches: here ${COUNT[n]}.`
            : COUNT[n] === 0
              ? `Nothing meets at ${n}. The smallest sum of two primes is 4.`
              : `${plural(COUNT[n], 'match', 'matches')} at ${n}. ${COUNT[n] === 1 ? `The only one is ${n / 2} with itself.` : TABLE[n / 2] ? `Each pair shows up twice, once from each side, except ${n / 2} with itself.` : 'Each pair shows up twice, once from each side.'} Doing this for every shift at once is called a convolution.`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
