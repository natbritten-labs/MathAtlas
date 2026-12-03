'use client';

import React, { useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';

/**
 * Demo 1, second tab: Russell's shoes and socks. An endless row of pairs slides past. For shoes the
 * rule "take the left one" has already chosen from every pair, including those not yet on screen. For
 * socks the two in a pair are identical, so there is no rule: the reader taps one sock from each pair,
 * and the pairs keep coming faster than taps can follow.
 */

type Kind = 'shoes' | 'socks';

const W = 360;
const H = 150;
const GAP = 78; // distance between pairs, view-box units
const FIRST_X = 44;

// A shoe with its toe pointing right, 28 wide and 16 high, sole on y = 16.
const SHOE = 'M0,16 L0,4 Q0,0 4,0 L10,0 Q12,6 18,8 L24,9 Q28,10 28,14 L28,16 Z';
// A sock, 26 wide and 32 high, foot pointing right.
const SOCK = 'M2,0 L13,0 L13,18 Q13,23 18,23 L23,23 Q27,23 27,27.5 Q27,32 23,32 L8,32 Q2,32 2,26 Z';

export function ShoesSocksPanel() {
  const [kind, setKind] = useState<Kind>('socks');
  const [offset, setOffset] = useState(0); // how many pairs have slid past the left edge
  const [running, setRunning] = useState(false);
  const [speed, setSpeed] = useState(1.2); // pairs per second
  const [picks, setPicks] = useState<Record<number, 0 | 1>>({});
  const offsetRef = useRef(0);

  useAnimationLoop((dt) => {
    offsetRef.current += Math.min(dt, 0.05) * speed;
    setOffset(offsetRef.current);
  }, running);

  const reset = () => {
    setRunning(false);
    offsetRef.current = 0;
    setOffset(0);
    setPicks({});
  };
  const stepOnce = () => {
    offsetRef.current = Math.floor(offsetRef.current) + 1;
    setOffset(offsetRef.current);
  };

  const first = Math.max(0, Math.floor(offset - 1));
  const visible = Array.from({ length: 7 }, (_, i) => first + i);
  const xOf = (k: number) => FIRST_X + (k - offset) * GAP;
  const shown = Math.floor(offset + (W - FIRST_X) / GAP) + 1; // pairs that have appeared so far
  const gone = Math.max(0, Math.ceil(offset - FIRST_X / GAP)); // pairs whose centre has passed the left edge
  const chosenCount = Object.keys(picks).length;
  const missed = Array.from({ length: gone }, (_, k) => k).filter((k) => picks[k] === undefined).length;

  const choose = (pair: number, side: 0 | 1) => setPicks((p) => ({ ...p, [pair]: side }));

  const callout =
    kind === 'shoes'
      ? 'The rule “take the left shoe” names one shoe in every pair at once, including the millionth pair and every pair after it. A rule is a choice function, and no axiom is needed to say it exists.'
      : chosenCount === 0
        ? 'The two socks in a pair are exactly alike, so there is no rule to say which to take. Tap a sock in each pair, then press Play.'
        : missed > 0
          ? `You have chosen from ${chosenCount} pairs, and ${missed} have gone by without a choice. Any finite number of choices can be made one at a time, but no sequence of taps ever finishes the infinite list: that all the choices exist together is exactly what the axiom of choice asserts.`
          : `You have chosen from ${chosenCount} pairs. Finitely many choices are always possible, one after another; but however fast you tap, infinitely many pairs are still to come.`;

  return (
    <>
      <div className="border-b p-3">
        <OptionGroup
          aria-label="Shoes or socks"
          options={[
            { value: 'shoes', label: 'Pairs of shoes' },
            { value: 'socks', label: 'Pairs of socks' },
          ]}
          value={kind}
          onValueChange={(k) => {
            setKind(k);
            reset();
          }}
        />
      </div>
      <div style={{ background: INK.background }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block w-full max-w-[640px]" role="group" aria-label={`An endless row of pairs of ${kind}`}>
          <text x={W / 2} y={18} textAnchor="middle" fontSize={11} fill={INK.muted}>
            {kind === 'shoes' ? 'rule: the left shoe of every pair' : 'no rule: tap one sock in each pair'}
          </text>
          {visible.map((k) => {
            const x = xOf(k);
            if (x < -60 || x > W + 40) return null;
            const pick = picks[k];
            return (
              <g key={k} transform={`translate(${x}, 0)`}>
                <rect x={-30} y={34} width={60} height={78} rx={10} fill={INK.universeSoft} stroke={INK.universe} strokeWidth={1} />
                <text x={0} y={128} textAnchor="middle" fontSize={10} fill={INK.muted}>
                  pair {k + 1}
                </text>
                {kind === 'shoes'
                  ? [0, 1].map((side) => {
                      const left = side === 0;
                      return (
                        <g key={side} transform={left ? 'translate(-3, 70) scale(-0.85, 0.85)' : 'translate(3, 70) scale(0.85, 0.85)'}>
                          <path d={SHOE} fill={left ? INK.goodSoft : 'rgba(148, 163, 184, 0.15)'} stroke={left ? INK.good : INK.arrow} strokeWidth={left ? 2.4 : 1.4} />
                        </g>
                      );
                    })
                  : [0, 1].map((side) => {
                      const chosen = pick === side;
                      return (
                        <g
                          key={side}
                          role="button"
                          tabIndex={0}
                          aria-label={`Pair ${k + 1}, ${side === 0 ? 'first' : 'second'} sock${chosen ? ', chosen' : ''}`}
                          aria-pressed={chosen}
                          style={{ cursor: 'pointer' }}
                          onClick={() => choose(k, side as 0 | 1)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              choose(k, side as 0 | 1);
                            }
                          }}
                        >
                          <rect x={side === 0 ? -28 : 0} y={36} width={28} height={74} fill="transparent" />
                          <g transform={`translate(${side === 0 ? -27 : 1}, 52) scale(0.95)`}>
                            <path
                              d={SOCK}
                              fill={chosen ? INK.result : 'rgba(148, 163, 184, 0.15)'}
                              stroke={chosen ? INK.result : INK.arrow}
                              strokeWidth={chosen ? 2.2 : 1.4}
                            />
                          </g>
                        </g>
                      );
                    })}
                {kind === 'socks' && pick === undefined && (
                  <text x={0} y={48} textAnchor="middle" fontSize={11} fill={x < 20 ? INK.bad : INK.dim} pointerEvents="none">
                    ?
                  </text>
                )}
                {kind === 'shoes' && (
                  <text x={-14} y={48} textAnchor="middle" fontSize={10} fill={INK.good} pointerEvents="none">
                    ✓
                  </text>
                )}
              </g>
            );
          })}
          <text x={W - 6} y={128} textAnchor="end" fontSize={14} fill={INK.muted}>
            …
          </text>
        </svg>
      </div>
      <DemoControls>
        <SimButtons running={running} onToggle={() => setRunning((r) => !r)} onStep={stepOnce} onReset={reset} />
        <LabeledSlider label="Pairs per second" value={speed} displayValue={speed.toFixed(1)} min={0.2} max={4} step={0.2} onValueChange={setSpeed} />
        <DemoCallout tone={kind === 'shoes' ? 'emerald' : missed > 0 ? 'rose' : undefined}>{callout}</DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={shown} label="pairs shown so far" />
          {kind === 'shoes' ? (
            <DemoStat value="all of them" label="pairs chosen from, by the rule" tone="emerald" />
          ) : (
            <DemoStat value={chosenCount} label="pairs you have chosen from" />
          )}
          <DemoStat value="infinitely many" label="pairs still to come" />
        </div>
        <Legend>
          <Key colour={INK.good}>chosen by the rule</Key>
          <Key colour={INK.result}>chosen by you</Key>
          <Key colour={INK.bad}>a pair gone by unchosen</Key>
        </Legend>
        <DemoNote>
          Bertrand Russell’s example: to pick one shoe from each of infinitely many pairs, say “the left one”; for socks no such description exists, since the two
          are alike. Tap or press Enter on a sock to choose it.
        </DemoNote>
      </DemoControls>
    </>
  );
}
