'use client';

import React, { useMemo, useRef, useState } from 'react';
import { MathText } from '@/components/shared/MathText';
import { ActionButton, DemoControls, DemoFrame, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { dieFactors, product, readDie, type Die } from '@/lib/combinatorics/dice';
import { polyMul, polyText } from '@/lib/combinatorics/poly';
import { below, makeRng } from '@/lib/combinatorics/random';
import { DemoCallout, INK, Stage, Words, several, tint } from '../shared/kit';

const SIDES = [4, 6, 8, 9, 12] as const;
const SPOTS: Record<number, [number, number][]> = {
  0: [], 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]],
  5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]],
  7: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0], [0, 0]], 8: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0], [0, -1], [0, 1]],
};

function Face({ x, y, size, value, lit }: { x: number; y: number; size: number; value: number; lit?: boolean }) {
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-size / 2} y={-size / 2} width={size} height={size} rx={size * 0.18} fill={lit ? INK.point : INK.exact} />
      {SPOTS[value] ? SPOTS[value].map(([a, b], i) => <circle key={i} cx={a * size * 0.26} cy={b * size * 0.26} r={size * 0.09} fill={INK.background} />) : <text textAnchor="middle" dominantBaseline="central" fontSize={size * 0.5} fontWeight={700} fill={INK.background}>{value}</text>}
    </g>
  );
}

/** Two dice as polynomials. Move their factors from one die to the other and look for a new pair with the same sums. */
export function DicePolynomials() {
  const [sides, setSides] = useState<(typeof SIDES)[number]>(6);
  const factors = useMemo(() => dieFactors(sides), [sides]);
  // How many of the two copies of each factor the first die holds.
  const [first, setFirst] = useState<readonly number[]>([1, 1, 1, 1]);
  const [throws, setThrows] = useState<readonly number[]>([]);
  const [last, setLast] = useState<[number, number] | null>(null);
  const rng = useRef(makeRng(66));
  const share = (which: 0 | 1) => factors.flatMap((f, i) => new Array<readonly bigint[]>(which ? 2 - first[i] : first[i]).fill(f));
  const polys = [product(share(0)), product(share(1))];
  const dice: Die[] = polys.map((p) => readDie(p, sides));
  const both = polyMul(polys[0], polys[1]);
  const usual = first.every((v) => v === 1);
  const good = dice.every((d) => d.ok);
  const blank = dice.some((d) => d.ok && d.faces[0] === 0);
  const clear = () => {
    setThrows([]);
    setLast(null);
  };
  const move = (i: number, by: number) => {
    setFirst(first.map((v, k) => (k === i ? v + by : v)));
    clear();
  };
  const roll = (times: number) => {
    const [a, b] = dice;
    if (!a.ok || !b.ok) return;
    const tally = Array.from({ length: 2 * sides + 1 }, (_, i) => throws[i] ?? 0);
    let pair: [number, number] = [0, 0];
    for (let t = 0; t < times; t++) {
      pair = [below(sides, rng.current), below(sides, rng.current)];
      tally[a.faces[pair[0]] + b.faces[pair[1]]]++;
    }
    setThrows(tally);
    setLast(pair);
  };
  const thrown = throws.reduce((a, b) => a + b, 0);
  const why = (d: Die) => (d.ok ? null : d.why === 'sides' ? `would have ${several(d.sides, 'side')}, not ${sides}` : 'some face would have to appear less than zero times');
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-2" style={{ background: INK.background }}>
        {([0, 1] as const).map((which) => {
          const d = dice[which];
          return (
            <div key={which} className="space-y-2 border-white/10 p-3 max-sm:border-b sm:first:border-r">
              <div className="text-xs" style={{ color: INK.dim }}>{which ? 'Second die' : 'First die'}</div>
              <Stage height={64} label={d.ok ? `Faces ${d.faces.join(', ')}` : `Not a die: ${why(d)}`}>
                {(w) => {
                  if (!d.ok) return <Words x={w / 2} y={32} size={12} colour={INK.warn}>{`✕ ${why(d)}`}</Words>;
                  const step = Math.min(56, (w - 8) / sides);
                  return d.faces.map((v, i) => <Face key={i} x={w / 2 + (i - (sides - 1) / 2) * step} y={32} size={step - 6} value={v} lit={last?.[which] === i} />);
                }}
              </Stage>
              <div className="overflow-x-auto whitespace-nowrap font-mono text-xs" style={{ color: INK.text }}><MathText>{polyText(polys[which])}</MathText></div>
              <div className="flex min-h-11 flex-wrap gap-1.5" role="group" aria-label={`Factors of the ${which ? 'second' : 'first'} die`}>
                {factors.flatMap((f, i) => Array.from({ length: which ? 2 - first[i] : first[i] }, (_, k) => (
                  <button key={`${i},${k}`} type="button" onClick={() => move(i, which ? 1 : -1)} aria-label={`Move the factor ${polyText(f).replace(/[{}]/g, '')} to the other die`} className="min-h-10 rounded-md border-2 px-2 font-mono text-xs font-semibold hover:brightness-125" style={{ borderColor: tint(i), color: tint(i) }}>
                    <MathText>{polyText(f)}</MathText>
                  </button>
                )))}
              </div>
            </div>
          );
        })}
      </div>
      <Stage height={(w) => (w < 480 ? 210 : 240)} label={`How often each sum comes up among ${sides * sides} equally likely throws: ${both.slice(2).join(', ')}`}>
        {(w, h) => {
          const step = (w - 28) / (2 * sides - 1);
          const base = h - 26;
          const unit = (base - 44) / sides;
          return (
            <>
              <Words x={14} y={13} anchor="start" size={11} colour={INK.dim}>{thrown ? 'ways to reach each sum, and your throws as a line' : 'ways to reach each sum'}</Words>
              {both.map((c, v) => (v < 2 ? null : (
                <g key={v}>
                  <rect x={14 + (v - 2) * step + 2} y={base - Number(c) * unit} width={step - 4} height={Number(c) * unit} rx={2} fill={INK.main} fillOpacity={0.8} />
                  <Words x={14 + (v - 1.5) * step} y={h - 11} size={step < 16 ? 10 : 12} colour={INK.dim}>{String(v)}</Words>
                  {step > 18 && <Words x={14 + (v - 1.5) * step} y={base - Number(c) * unit - 10} size={11}>{String(c)}</Words>}
                </g>
              )))}
              {thrown > 0 && <polyline points={both.map((_, v) => (v < 2 ? '' : `${14 + (v - 1.5) * step},${Math.max(24, base - ((throws[v] ?? 0) / thrown) * sides * sides * unit)}`)).join(' ')} fill="none" stroke={INK.point} strokeWidth={2.5} />}
            </>
          );
        }}
      </Stage>
      <DemoControls>
        <OptionGroup aria-label="Sides of each die" value={sides} onValueChange={(s) => { setSides(s); setFirst(dieFactors(s).map(() => 1)); clear(); }} options={SIDES.map((s) => ({ value: s, label: s === 6 ? '6 sides' : String(s) }))} />
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => roll(1)} disabled={!good}>Throw once</ActionButton>
          <ActionButton onClick={() => roll(1000)} disabled={!good}>Throw 1,000 times</ActionButton>
          <ActionButton onClick={() => { setFirst(factors.map(() => 1)); clear(); }} disabled={usual}>Back to ordinary dice</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={`${sides} × ${sides} = ${sides * sides}`} label="equally likely throws" />
          <DemoStat value={thrown.toLocaleString('en-US')} label="throws so far" tone="amber" />
        </div>
        <DemoCallout>
          {!good
            ? 'The product of all the factors is still the same, so the bars have not moved. But a share of factors is a die only if it has the right number of sides and no face a negative number of times. Keep moving factors.'
            : usual
              ? `Two ordinary dice. A term like z^{${sides}} is a face with ${sides} spots, and multiplying the polynomials adds the spots of every pair of faces. Tap a factor to hand it to the other die.`
              : blank
                ? 'The sums are the same, but one die now has a face with no spots. Give each die one factor z and every face has at least one.'
                : `You have found another pair with exactly the same sums as two ordinary dice: ${dice.map((d) => (d.ok ? d.faces.join(', ') : '')).join(' and ')}.${sides === 6 ? ' George Sicherman found it, and with six sides and at least one spot on every face there is no other.' : ''}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
