'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { intToNat, natToInt } from '@/lib/set-theory/countable';
import { INK } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useWalk } from './useWalk';

/**
 * Demo 2, second tab: ℤ listed as 0, 1, −1, 2, −2, … Two rows, ℕ (sky) above and ℤ (amber) below,
 * with an arrow from n to the integer it names, drawn one at a time (Play / Step / Reset). Typing an
 * integer finds its place in the list; tapping an integer does the same.
 */

const SHOW = 13; // n = 0 … 12 on top, z = −6 … 6 below
const W = 480;
const HGT = 190;
const TOP = 46;
const BOT = 146;
const nx = (n: number) => 24 + n * ((W - 48) / (SHOW - 1));
const zx = (z: number) => W / 2 + z * ((W - 48) / (SHOW - 1));

const minus = (z: number) => (z < 0 ? `−${-z}` : String(z));

export function ZigzagPanel() {
  const walk = useWalk(SHOW, 5, 2.5);
  const [typed, setTyped] = useState('−4');

  const target = useMemo(() => {
    const clean = typed.trim().replace(/^[−–]/, '-');
    if (!/^-?\d{1,12}$/.test(clean)) return null;
    return Number(clean);
  }, [typed]);
  const targetN = target === null ? null : intToNat(target);

  const last = walk.step - 1;
  return (
    <>
      <div style={{ background: INK.background }} className="px-2 py-3">
        <svg viewBox={`0 0 ${W} ${HGT}`} className="block w-full" role="img" aria-label={`The natural numbers 0 to ${SHOW - 1} above, the integers −6 to 6 below, with arrows showing the zigzag listing; ${walk.step} arrows drawn.`}>
          <defs>
            <marker id="zz-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={INK.arrow} />
            </marker>
            <marker id="zz-head-hi" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill={INK.result} />
            </marker>
          </defs>
          <text x={4} y={16} fill={INK.a} fontSize={12}>ℕ</text>
          <text x={4} y={HGT - 8} fill={INK.b} fontSize={12}>ℤ</text>
          {Array.from({ length: SHOW }, (_, n) => {
            if (n >= walk.step && n !== targetN) return null;
            const hi = n === last || n === targetN;
            return (
              <line
                key={n}
                x1={nx(n)}
                y1={TOP + 12}
                x2={zx(natToInt(n))}
                y2={BOT - 13}
                stroke={hi ? INK.result : INK.arrow}
                strokeWidth={hi ? 2.2 : 1.2}
                strokeOpacity={hi ? 1 : 0.7}
                markerEnd={`url(#${hi ? 'zz-head-hi' : 'zz-head'})`}
              />
            );
          })}
          {Array.from({ length: SHOW }, (_, n) => (
            <g key={`n${n}`}>
              <circle cx={nx(n)} cy={TOP} r={11} fill={n < walk.step ? INK.aSoft : 'transparent'} stroke={INK.a} strokeWidth={n === targetN ? 2.5 : 1.2} />
              <text x={nx(n)} y={TOP + 4} textAnchor="middle" fontSize={11} fill={INK.text}>
                {n}
              </text>
            </g>
          ))}
          {Array.from({ length: SHOW }, (_, i) => {
            const z = i - (SHOW - 1) / 2;
            const reached = intToNat(z) < walk.step;
            return (
              <g
                key={`z${z}`}
                role="button"
                tabIndex={0}
                aria-label={`Find ${minus(z)} in the list`}
                className="cursor-pointer"
                onClick={() => setTyped(minus(z))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setTyped(minus(z));
                  }
                }}
              >
                <circle cx={zx(z)} cy={BOT} r={12} fill={reached ? INK.bSoft : 'transparent'} stroke={INK.b} strokeWidth={z === target ? 2.5 : 1.2} />
                <text x={zx(z)} y={BOT + 4} textAnchor="middle" fontSize={11} fill={INK.text}>
                  {minus(z)}
                </text>
              </g>
            );
          })}
          <text x={W - 4} y={TOP + 30} textAnchor="end" fontSize={11} fill={INK.muted}>
            …
          </text>
        </svg>
      </div>
      <DemoControls>
        <SimButtons running={walk.running} onToggle={walk.toggle} onStep={walk.stepOnce} onReset={walk.reset} />
        <DemoCallout>
          {last >= 0 ? (
            <>
              n = {last} is {last % 2 === 1 ? 'odd' : 'even'}, so it names {last % 2 === 1 ? `(${last} + 1)/2` : last === 0 ? '0' : `−${last}/2`} ={' '}
              <strong>{minus(natToInt(last))}</strong>. The list so far: {Array.from({ length: walk.step }, (_, n) => minus(natToInt(n))).join(', ')}.
            </>
          ) : (
            'Press Play or Step to start listing ℤ.'
          )}
        </DemoCallout>
        <label className="flex flex-wrap items-center gap-2 text-sm">
          <span>Where is the integer</span>
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            className="w-32 rounded-md border bg-background px-2 py-1 font-mono text-sm"
            aria-label="An integer to find in the list"
          />
          <span>?</span>
        </label>
        {target === null || targetN === null ? (
          <DemoNote>Type a whole number, positive, negative or zero, of up to 12 digits.</DemoNote>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <DemoStat value={targetN.toLocaleString('en-GB')} label={`its place in the list (from 0): ${target > 0 ? '2z − 1' : 'z ≤ 0, so −2z'}`} />
            <DemoStat value={minus(natToInt(targetN))} label="and back again: the list at that place" tone="emerald" />
          </div>
        )}
        <Legend>
          <Key colour={INK.a}>ℕ, the places in the list</Key>
          <Key colour={INK.b}>ℤ, the integers listed</Key>
          <Key colour={INK.result}>the latest arrow, or the integer you asked about</Key>
        </Legend>
        <DemoNote>
          Going “up” from 0 alone never reaches −1; the trick is to alternate. Odd places take the positive integers and even places the rest, so no integer is missed
          and none is listed twice.
        </DemoNote>
      </DemoControls>
    </>
  );
}
