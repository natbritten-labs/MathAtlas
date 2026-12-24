'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { primesUpTo } from '@/lib/abc/factor';
import { primeLadder } from '@/lib/goldbach/three';
import { Board, Key, PixelSvg, plural, whole } from '../shared/Plot';
import { INK } from '../shared/palette';

const LIMIT = 100_000;
const PRIMES = primesUpTo(LIMIT + 1000);
const SHOWN = 12;

/** Turn a check of the first even numbers into a check of many more odd ones. */
export function ClimbTheLadder() {
  const [checked, setChecked] = useState(40);
  const { rungs, stuck } = useMemo(() => primeLadder(checked, LIMIT, PRIMES), [checked]);
  const reach = Math.min(LIMIT, rungs[rungs.length - 1].reach);
  const view = rungs.slice(0, SHOWN);
  const top = view[view.length - 1].reach;
  const next = stuck ? PRIMES.find((p) => p > stuck)! : 0;

  return (
    <DemoFrame>
      <Board>
        <PixelSvg height={view.length * 24 + 30} label={`A ladder of ${rungs.length} primes. With even numbers checked to ${checked}, it covers odd numbers up to ${reach}.`}>
          {(w, h) => {
            const x = (v: number) => 8 + (v / top) * (w - 16);
            return (
              <>
                {view.map((r, i) => {
                  const y = 6 + i * 24;
                  // Long bars near the far end carry their label before the prime.
                  const flip = x(r.prime) > w * 0.6;
                  return (
                    <g key={r.prime}>
                      <rect x={x(r.prime + 4)} y={y} width={Math.max(2, x(r.reach) - x(r.prime + 4))} height={16} rx={3} fill={INK.sum} opacity={0.75} />
                      <circle cx={x(r.prime)} cy={y + 8} r={5} fill={INK.prime} />
                      <text x={flip ? x(r.prime) - 10 : x(r.reach) + 6} y={y + 12} fontSize={12} fill={INK.text} textAnchor={flip ? 'end' : 'start'}>{`${r.prime} + even`}</text>
                    </g>
                  );
                })}
                <line x1={x(0)} x2={x(top)} y1={h - 20} y2={h - 20} stroke={INK.slate} />
                {[0, Math.round(top / 2), top].map((v, i) => <text key={i} x={x(v)} y={h - 5} fontSize={11} fill={INK.dim} textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}>{whole(v)}</text>)}
              </>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.prime, 'a prime on the ladder'], [INK.sum, 'odd numbers it reaches: prime + a checked even number']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Even numbers checked up to" value={checked} min={6} max={120} step={2} onValueChange={setChecked} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={whole(rungs.length)} label="primes on the ladder" tone="blue" />
          <DemoStat value={`${whole(reach)}${stuck ? '' : '+'}`} label="odd numbers covered up to" />
          <DemoStat value={`${whole(Math.round(reach / checked))}×`} label="further than the check itself" />
        </div>
        <DemoCallout>
          {stuck
            ? `Stuck at ${whole(stuck)}. The next prime is ${whole(next)}, a step of ${next - stuck}, and checked numbers up to ${checked} only allow steps of ${checked - 2}. Check a few more even numbers and the ladder gets past.`
            : `${plural(rungs.length, 'prime')} carry the check from ${checked} past ${whole(LIMIT)}, where this page stops. With even numbers checked to 4 × 10^18, Helfgott and Platt built such a ladder up to 8.875 × 10^30.`}
          {rungs.length > SHOWN ? ` The picture shows the first ${SHOWN} rungs.` : ''}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
