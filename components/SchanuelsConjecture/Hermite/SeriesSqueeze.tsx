'use client';

import React, { useState } from 'react';
import { factorial, factorialTimesE } from '@/lib/schanuel/hermite';
import { bigText, Board, Caption, DemoCallout, DemoControls, DemoFrame, Ink, Key, LabeledSlider, PixelSvg, Stat, whole, withMath } from '../shared/Kit';
import { INK } from '../shared/palette';

const B1 = BigInt(1);

const SHOWN = 6;

/** Why e is not a fraction: q!·e always lands strictly between two whole numbers. */
export function SeriesSqueeze() {
  const [q, setQ] = useState(4);
  const { whole: n, leftover } = factorialTimesE(q);
  const f = factorial(q);
  const best = Math.round(q * Math.E);
  return (
    <DemoFrame>
      <Board>
        <Caption>Every term of <i>e</i> = 1 + 1/1! + 1/2! + 1/3! + …, multiplied by {q}!</Caption>
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          {Array.from({ length: Math.min(q, SHOWN) + 1 }, (_, k) => <span key={k} className="rounded px-2 py-1 font-mono" style={{ background: INK.algebraic, color: INK.background }}>{whole(factorial(q) / factorial(k))}</span>)}
          {q > SHOWN && <span style={{ color: INK.algebraic }}>… all whole, down to 1</span>}
          {[1, 2, 3].map((k) => <span key={`r${k}`} className="rounded border px-2 py-1 font-mono" style={{ borderColor: INK.free, color: INK.free }}>1/{whole(Array.from({ length: k }, (_, i) => q + 1 + i).reduce((s, v) => s * v, 1))}</span>)}
          <span style={{ color: INK.free }}>…</span>
        </div>
        <PixelSvg height={128} label={`${q} factorial times e lies between the whole numbers ${n} and ${n + B1}, a distance ${leftover.toFixed(4)} past the first`}>
          {(w) => {
            const [l, r, y] = [26, w - 26, 62];
            const x = (v: number) => l + v * (r - l);
            return (
              <g>
                <line x1={l - 14} x2={r + 14} y1={y} y2={y} stroke={INK.slate} strokeWidth={1.5} />
                <line x1={x(0)} x2={x(leftover)} y1={y} y2={y} stroke={INK.free} strokeWidth={9} />
                {[0, 1].map((v) => <line key={v} x1={x(v)} x2={x(v)} y1={y - 16} y2={y + 16} stroke={INK.algebraic} strokeWidth={3} />)}
                <text x={x(0) - 14} y={y + 36} fontSize={12} fill={INK.algebraic}>{bigText(n)}</text>
                <text x={x(1) + 14} y={y + 54} textAnchor="end" fontSize={12} fill={INK.algebraic}>{bigText(n + B1)}</text>
                <circle cx={x(leftover)} cy={y} r={7} fill={INK.free} stroke={INK.background} strokeWidth={2} />
                <text x={Math.min(x(leftover) + 10, r - 60)} y={y - 24} fontSize={13} fill={INK.free}>{q}! × e</text>
              </g>
            );
          }}
        </PixelSvg>
        <Key items={[[INK.algebraic, 'whole numbers'], [INK.free, 'what is left over']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="Suppose e were a fraction with denominator q" value={q} min={1} max={40} onValueChange={setQ} />
        <div className="grid grid-cols-2 gap-3">
          <Stat value={`${best}/${q}`} label={`the closest fraction with denominator ${q}`} />
          <Stat value={leftover.toFixed(5)} label={`always between 1/${q + 1} and 1/${q}`} />
        </div>
        <DemoCallout>
          If <i>e</i> were some whole number over {q}, then {q}! × <i>e</i> would be whole, because {q} divides {q}! = <Ink c="currentColor">{withMath(bigText(f))}</Ink>. But the first terms add up to a whole number and the rest add up to {leftover.toFixed(5)}, which is more than 0 and less than 1{q === 1 ? '' : ' (even less than 1/q)'}. So <i>e</i> is not a fraction with denominator {q}. The same goes for every other <i>q</i>.
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
