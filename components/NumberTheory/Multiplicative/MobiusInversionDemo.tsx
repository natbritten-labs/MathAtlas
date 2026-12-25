'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { undoSum } from '@/lib/number-theory/multiplicative';
import { Board, Caption, Key, Reading, Readings, list, plural } from '../shared/Kit';
import { INK, alpha } from '../shared/palette';

const N = 48;
const all = Array.from({ length: N }, (_, i) => i + 1);
const GOALS = {
  first: { label: 'Only lamp 1', at: (n: number) => (n === 1 ? 1 : 0), says: 'These are the values of the Möbius function μ: 0 when a square divides k, and otherwise 1 or −1 for an even or odd number of primes.' },
  square: { label: 'Lamps at squares', at: (n: number) => (Number.isInteger(Math.sqrt(n)) ? 1 : 0), says: 'These are the values of Liouville’s function λ: 1 or −1 for an even or odd number of primes, counting repeats.' },
  count: { label: 'Lamp n at brightness n', at: (n: number) => n, says: 'These are the values of Euler’s φ. It says once more that the φ’s of the divisors of n add up to n.' },
  even: { label: 'Even lamps only', at: (n: number) => (n % 2 ? 0 : 1), says: 'One press is enough.' },
} as const;
type Goal = keyof typeof GOALS;

/** A row of lamps: button k changes every k-th lamp. Which presses light only the first? */
export function MobiusInversionDemo() {
  const [goal, setGoal] = useState<Goal>('first');
  const [presses, setPresses] = useState<number[]>(() => new Array(N + 1).fill(0).map((_, k) => (k === 1 ? 1 : 0)));
  const [dim, setDim] = useState(false);
  const lamps = useMemo(() => [0, ...all.map((n) => all.reduce((s, k) => (n % k === 0 ? s + presses[k] : s), 0))], [presses]);
  const target = useMemo(() => [0, ...all.map(GOALS[goal].at)], [goal]);
  const answer = useMemo(() => undoSum(target), [target]);
  const wrong = all.find((n) => lamps[n] !== target[n]);
  const [last, setLast] = useState(1);
  const press = (k: number, by: number) => { setLast(k); setPresses((v) => v.map((c, i) => (i === k ? Math.max(-99, Math.min(99, c + by)) : c))); };
  const fix = () => { if (wrong) press(wrong, target[wrong] - lamps[wrong]); };
  const brightest = Math.max(1, ...target.map(Math.abs), ...lamps.map(Math.abs));
  const used = all.filter((k) => presses[k]).length;
  return (
    <DemoFrame>
      <Board>
        <Caption>Press a lamp’s own button and every multiple of its number {dim ? 'loses' : 'gains'} one unit of light. Large figure: light now. Small figure: net presses.</Caption>
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-12" role="group" aria-label="Forty-eight lamps">
          {all.map((n) => {
            const v = lamps[n];
            const right = v === target[n];
            const glow = Math.min(1, Math.abs(v) / brightest);
            const struck = n % last === 0;
            return (
              <button
                key={n}
                type="button"
                onClick={() => press(n, dim ? -1 : 1)}
                aria-label={`Lamp ${n}: light ${v}, wanted ${target[n]}. Its button has been pressed ${presses[n]} times.`}
                className="relative aspect-square min-w-0 rounded-lg focus-visible:outline-2 focus-visible:outline-yellow-300"
                style={{
                  background: v ? `radial-gradient(circle, ${alpha(v > 0 ? INK.prime : INK.other, 0.35 + 0.6 * glow)} 0%, ${alpha(v > 0 ? INK.prime : INK.other, 0.06)} 75%)` : INK.panel,
                  border: `2px solid ${struck ? INK.white : right ? alpha(INK.good, 0.55) : alpha(INK.bad, 0.7)}`,
                }}
              >
                <span className="absolute left-1 top-0.5 text-[10px]" style={{ color: INK.dim }}>{n}</span>
                <span className="font-mono text-base font-bold" style={{ color: v ? INK.white : INK.dim, textShadow: '0 1px 4px #000' }}>{v < 0 ? `−${-v}` : v}</span>
                {presses[n] !== 0 && <span className="absolute bottom-0 right-1 font-mono text-[11px] font-semibold" style={{ color: INK.white, textShadow: '0 1px 3px #000' }}>{presses[n] > 0 ? `+${presses[n]}` : `−${-presses[n]}`}</span>}
              </button>
            );
          })}
        </div>
        <Key items={[[INK.prime, 'light'], [INK.other, 'less than none'], [INK.good, 'border: as wanted'], [INK.bad, 'border: not yet'], [INK.white, `border: changed by button ${last}`]]} />
        <Readings>
          <Reading name="Lamps as wanted" colour={wrong ? INK.text : INK.good}>{all.filter((n) => lamps[n] === target[n]).length} of {N}</Reading>
          <Reading name="First lamp that is wrong">{wrong ?? 'none'}</Reading>
          <Reading name="Buttons in use">{used}</Reading>
          <Reading name={`Button ${last}`}>{presses[last] < 0 ? `−${-presses[last]}` : presses[last]}</Reading>
        </Readings>
      </Board>
      <DemoControls>
        <OptionGroup aria-label="What to light" value={goal} options={(Object.keys(GOALS) as Goal[]).map((g) => ({ value: g, label: GOALS[g].label }))} onValueChange={setGoal} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={fix} disabled={!wrong}>Fix the first wrong lamp</ActionButton>
          <ActionButton onClick={() => setPresses(answer)} disabled={!wrong}>Fix them all</ActionButton>
          <ActionButton onClick={() => { setPresses(answer.map(() => 0)); setLast(1); }}>All off</ActionButton>
          <ToggleButton pressed={dim} onPressedChange={setDim}>Buttons take light away</ToggleButton>
        </div>
        <DemoCallout tone={wrong ? undefined : 'emerald'}>
          {wrong
            ? `Lamp ${wrong} should be at ${target[wrong]} and is at ${lamps[wrong] < 0 ? `−${-lamps[wrong]}` : lamps[wrong]}. Lamps before it are right and must be left alone, so only button ${wrong} can mend it. That is why there is just one solution.`
            : `Done, with ${plural(used, 'button')}: ${used <= 8 ? list(all.filter((k) => presses[k]).map(String)) : `${all.filter((k) => presses[k]).slice(0, 6).join(', ')} and so on`}. ${GOALS[goal].says}`}
        </DemoCallout>
        <DemoNote>In symbols: lamp n shows the sum of the presses over all divisors of n, and you are solving for the presses. Möbius inversion writes the answer in one line.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
