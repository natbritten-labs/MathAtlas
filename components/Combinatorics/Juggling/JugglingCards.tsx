'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ActionButton, DemoControls, DemoFrame, DemoStat } from '@/components/shared/DemoControls';
import { ballCount, cardsFor, patternCount, readPattern, runCards, throwName } from '@/lib/combinatorics/juggling';
import { below, makeRng } from '@/lib/combinatorics/random';
import { DemoCallout, INK, Stage, Stepper, TextField, Words, clamp, count, pressable, several, tint, useStill } from '../shared/kit';
import { JugglerView } from './figure';

/** A row of cards, each saying how high the next ball goes; every row makes a pattern, and every pattern comes from one row. */
export function JugglingCards() {
  const still = useStill();
  const [balls, setBalls] = useState(3);
  const [cards, setCards] = useState<readonly number[]>([3, 2, 1]);
  const [text, setText] = useState<string | null>(null);
  const [running, setRunning] = useState(() => !still);
  const rng = useRef(makeRng(6));
  const geometry = useRef({ left: 0, card: 1, base: 0, gap: 1 });
  const n = cards.length;
  const { throws } = useMemo(() => runCards(cards), [cards]);
  const name = throws.map(throwName).join('');
  const used = ballCount(throws);
  const total = patternCount(n, balls);
  const all = BigInt(balls + 1) ** BigInt(n);
  const wanted = text === null ? null : readPattern(text, 15);
  const answer = wanted?.ok ? cardsFor(wanted.throws) : null;
  const fits = answer && runCards(answer).throws.join() === (wanted as { throws: number[] }).throws.join();
  const problem = !wanted ? null : !wanted.ok ? wanted.error : wanted.throws.length > 8 ? 'use at most 8 throws' : !fits ? 'two balls would land together, so no row of cards makes this' : Math.max(...answer!) > 5 ? 'this one needs more than 5 balls' : null;

  const set = (i: number, k: number) => {
    setText(null);
    setCards(cards.map((c, j) => (j === i ? clamp(k, 0, balls) : c)));
  };
  const type = (s: string) => {
    setText(s);
    const r = readPattern(s, 15);
    if (!r.ok || r.throws.length > 8) return;
    const c = cardsFor(r.throws);
    if (runCards(c).throws.join() !== r.throws.join() || Math.max(...c) > 5) return;
    setCards(c);
    setBalls(Math.max(1, balls, ...c));
  };
  return (
    <DemoFrame>
      <div className="grid sm:grid-cols-[1fr_13rem]" style={{ background: INK.background }}>
        <Stage<number>
          height={330}
          pan
          label={`Cards ${cards.join(', ')} make the pattern ${name}.`}
          drag={{
            start: (x, y) => {
              const { left, card } = geometry.current;
              const i = Math.floor((x - left) / card);
              if (i < 0 || i >= n || y > 290) return null;
              const { base, gap } = geometry.current;
              set(i, Math.round((base - y) / gap));
              return i;
            },
            move: (_, y, i) => {
              const { base, gap } = geometry.current;
              const k = clamp(Math.round((base - y) / gap), 0, balls);
              if (k !== cards[i]) set(i, k);
            },
          }}
        >
          {(w) => {
            const shown = Math.max(n, Math.min(10, Math.floor(w / 62)));
            const card = (w - 20) / shown;
            const left = 10;
            const base = 262;
            const gap = Math.min(56, 212 / balls);
            geometry.current = { left, card, base, gap };
            const { heights } = runCards(cards, shown + 1);
            const Y = (level: number) => base - level * gap;
            const colourOf = (id: number) => tint(id);
            // Cards may use fewer strands than the reader allows; the idle ones wait on top.
            const idle = balls - heights[0].length;
            const dyn: React.ReactNode[] = [];
            for (let t = 0; t < shown; t++) {
              const k = cards[t % n];
              const [x0, x1] = [left + t * card + 2, left + (t + 1) * card - 2];
              const mid = (x0 + x1) / 2;
              heights[t].forEach((id, i) => {
                const from = i + 1;
                const to = heights[t + 1].indexOf(id) + 1;
                const thrown = k > 0 && i === 0;
                const c = (x1 - x0) * 0.45;
                dyn.push(
                  <path
                    key={`${t}-${id}`}
                    d={thrown ? `M${x0},${Y(from)} C${x0 + c * 0.6},${Y(from)} ${mid},${Y(0) - 20} ${mid},${Y(0)} C${mid},${Y(0) - 20} ${x1 - c * 0.6},${Y(to)} ${x1},${Y(to)}` : `M${x0},${Y(from)} C${x0 + c},${Y(from)} ${x1 - c},${Y(to)} ${x1},${Y(to)}`}
                    fill="none"
                    stroke={colourOf(id)}
                    strokeWidth={thrown ? 4 : 2.5}
                  />,
                );
              });
              for (let i = 0; i < idle; i++) dyn.push(<line key={`${t}i${i}`} x1={x0} x2={x1} y1={Y(balls - i)} y2={Y(balls - i)} stroke={INK.muted} strokeDasharray="3 5" />);
              dyn.push(<circle key={`${t}h`} cx={mid} cy={Y(0)} r={k ? 6 : 5} fill={k ? colourOf(heights[t][0]) : 'none'} stroke={INK.exact} strokeWidth={1.5} />);
            }
            return (
              <>
                <Words x={left} y={14} anchor="start" size={11} colour={INK.dim}>drag up or down on a card to choose how high the ball goes</Words>
                {Array.from({ length: shown }, (_, t) => {
                  const own = t < n;
                  const box = <rect x={left + t * card + 2} y={28} width={card - 4} height={base - 10} rx={8} fill={own ? INK.panel : 'transparent'} stroke={own ? INK.muted : INK.grid} strokeWidth={1.2} />;
                  return own ? (
                    <g
                      key={t}
                      {...pressable(`Card ${t + 1} sends the ball to height ${cards[t]}. Arrow keys change it.`, () => {}, {
                        onKey: (key) => {
                          if (key !== 'ArrowUp' && key !== 'ArrowDown') return false;
                          set(t, cards[t] + (key === 'ArrowUp' ? 1 : -1));
                          return true;
                        },
                      })}
                    >
                      {box}
                    </g>
                  ) : <g key={t}>{box}</g>;
                })}
                <g style={{ pointerEvents: 'none' }}>
                  {dyn}
                  {Array.from({ length: shown }, (_, t) => (
                    <g key={t} opacity={t < n ? 1 : 0.4}>
                      <text x={left + (t + 0.5) * card} y={304} fontSize={20} fontWeight={700} fill={INK.text} textAnchor="middle" dominantBaseline="central" fontFamily="ui-monospace, monospace">{throwName(throws[t % n])}</text>
                    </g>
                  ))}
                  <Words x={left} y={323} anchor="start" size={10.5} colour={INK.dim}>the throw each card makes; pale cards repeat the row</Words>
                </g>
              </>
            );
          }}
        </Stage>
        <JugglerView throws={throws} running={running} label={`A figure juggling ${name}`} className="h-60 sm:h-[330px]" />
      </div>
      <DemoControls>
        <TextField label="Or type a pattern and see its cards" value={text ?? name} onChange={type} maxLength={8} error={problem} />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Stepper label="Cards" value={n} min={1} max={8} onChange={(v) => { setText(null); setCards(v > n ? [...cards, balls] : cards.slice(0, v)); }} />
          <Stepper label="Balls at most" value={balls} min={1} max={5} onChange={(v) => { setText(null); setBalls(v); setCards(cards.map((c) => Math.min(c, v))); }} />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => { setText(null); setCards(Array.from({ length: n }, () => below(balls + 1, rng.current))); }}>Deal a random row</ActionButton>
          <ActionButton onClick={() => setRunning(!running)}>{running ? 'Pause the figure' : 'Start the figure'}</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={count(Number(all))} label={`rows of ${several(n, 'card')}: ${balls + 1}^{${n}}`} />
          <DemoStat value={count(Number(total))} label={`of them use exactly ${several(balls, 'ball')}`} tone="cyan" />
        </div>
        <DemoCallout>
          {problem
            ? `The cards still show ${name}. ${problem[0].toUpperCase()}${problem.slice(1)}.`
            : used === 0
              ? 'Every card leaves the hand empty, so no ball is ever thrown. This row is the pattern with no balls.'
              : `This row makes ${name}, a pattern with ${several(used, 'ball')}. ${used < balls ? `No card reaches height ${balls}, so ${balls - used === 1 ? 'one strand waits' : `${balls - used} strands wait`} on top and never come${balls - used === 1 ? 's' : ''} down.` : `Rows that never use height ${balls} are the ones with fewer balls. There are ${balls}^{${n}} of those, and taking them away leaves ${count(Number(total))}.`}`}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
