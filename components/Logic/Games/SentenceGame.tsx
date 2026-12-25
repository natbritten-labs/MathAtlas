'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { type Formula } from '@/lib/logic/formula';
import { bestMove, filled, moves, play, readerWins, simplify, skyProblem, skyWorld, turn, type Position, type Thing } from '@/lib/logic/sky';
import { Sky, thingText } from '../shared/Sky';
import { Board, Caption, FormulaField, FormulaText, INK, Presets, reduced, useFormula } from '../shared/kit';

const START: Thing[] = [
  { body: 'sun', size: 3, x: 20, y: 74 },
  { body: 'moon', size: 1, x: 38, y: 60 },
  { body: 'moon', size: 2, x: 78, y: 70 },
  { body: 'sun', size: 1, x: 62, y: 36 },
  { body: 'comet', size: 2, x: 30, y: 26 },
];
const PRESETS = [
  ['∀x. Moon(x) → ∃y (Sun(y) ∧ near(x, y))', 'every moon has a sun near it'],
  ['∃x∀y. x = y ∨ bigger(x, y)', 'one thing is larger than all others'],
  ['∀x∃y. bigger(x, y) ∨ bigger(y, x)', 'everything differs in size from something'],
  ['∃x. Sun(x) ∧ ∀y. Moon(y) → left(x, y)', 'a sun to the left of every moon'],
] as const;
interface Move {
  who: 'reader' | 'computer';
  text: string;
}

export function SentenceGame() {
  const [things, setThings] = useState(START);
  const input = useFormula(PRESETS[0][0], 'first-order', (f) => skyProblem(f, START));
  const [side, setSide] = useState<'true' | 'false'>('false');
  const [past, setPast] = useState<Move[]>([]);
  const begin = (f: Formula, s: 'true' | 'false'): Position => ({ f, env: {}, defending: s === 'true' });
  const [game, setGame] = useState<Position>(() => begin(input.formula, side));
  const [on, setOn] = useState(input.formula);
  const reset = (f = input.formula, s = side) => {
    setGame(begin(f, s));
    setPast([]);
  };
  if (on !== input.formula) {
    setOn(input.formula);
    reset();
  }
  const world = useMemo(() => skyWorld(things), [things]);
  const now = simplify(game);
  const who = turn(game);
  const options = moves(game, world);
  const thing = now.f.k === 'all' || now.f.k === 'ex';
  const started = past.length > 0;
  const winnable = readerWins(begin(input.formula, side), world);
  const name = (i: number) => String(i + 1);
  const label = (m: number) => (thing ? `the ${thingText(things[m], m)}` : m ? 'the second part' : 'the first part');
  const move = (m: number, by: Move['who']) => {
    setPast([...past, { who: by, text: thing && 'v' in now.f ? `${by === 'reader' ? 'You pick' : 'The computer picks'} ${label(m)} for ${now.f.v}` : `${by === 'reader' ? 'You pick' : 'The computer picks'} ${label(m)}` }]);
    setGame(play(game, m));
  };
  useEffect(() => {
    if (who !== 'computer') return;
    const t = setTimeout(() => move(bestMove(game, world), 'computer'), reduced() ? 300 : 950);
    return () => clearTimeout(t);
  });
  const over = who === 'over';
  const won = over && readerWins(game, world);
  const alive = readerWins(game, world);
  const marks = new Map(Object.entries(now.env).map(([x, i]) => [i, { ink: INK.violet, text: `= ${x}` }]));
  const claim = filled(now, name);
  return (
    <DemoFrame>
      <Board>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Sky things={things} marks={marks} locked={started} onMove={(i, x, y) => setThings((ts) => ts.map((t, j) => (j === i ? { ...t, x, y } : t)))} onPick={(i) => i !== null && who === 'reader' && thing && move(i, 'reader')} label="The sky the game is about" />
            <p className="mt-1 text-xs" style={{ color: INK.dim }}>{started ? 'Things stay put while a game is on.' : 'Before the first move you may still drag things.'}</p>
          </div>
          <div className="space-y-3">
            <div className="rounded-lg p-3" style={{ background: INK.panel, borderLeft: `4px solid ${game.defending || !started ? INK.yes : INK.no}` }}>
              <Caption>What is left to settle. You say it is <strong style={{ color: now.defending ? INK.yes : INK.no }}>{now.defending ? 'true' : 'false'}</strong>.</Caption>
              <p className="mt-1 text-lg"><FormulaText f={claim} /></p>
            </div>
            <ol className="min-h-24 space-y-1 text-sm">
              {past.map((m, i) => <li key={i} style={{ color: m.who === 'reader' ? INK.picked : INK.pink }}>{i + 1}. {m.text}.</li>)}
              {!past.length && <li style={{ color: INK.dim }}>No moves yet.</li>}
            </ol>
            {who === 'reader' && !thing && (
              <div className="space-y-1.5">
                <Caption>Your move. Which part do you want to go on with?</Caption>
                {options.map((m) => <button key={m} type="button" onClick={() => move(m, 'reader')} className="block w-full rounded-lg border border-white/25 px-3 py-2 text-left hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-yellow-300"><FormulaText f={filled(play(game, m), name)} /></button>)}
              </div>
            )}
            {who === 'reader' && thing && <p className="rounded-lg px-3 py-2" style={{ border: `1px solid ${INK.picked}` }}>Your move. Press a thing in the sky to be <strong>{'v' in now.f ? now.f.v : ''}</strong>.</p>}
            {who === 'computer' && <p className="px-3 py-2" style={{ color: INK.pink }}>The computer is choosing …</p>}
          </div>
        </div>
      </Board>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <OptionGroup aria-label="Your side" value={side} onValueChange={(s) => { setSide(s); reset(undefined, s); }} options={[{ value: 'false', label: 'I say it is false' }, { value: 'true', label: 'I say it is true' }]} />
          <ActionButton disabled={!started} onClick={() => reset()}>New game</ActionButton>
        </div>
        <FormulaField label="The sentence" input={input} language="first-order" />
        <Presets items={PRESETS} onPick={input.setText} />
        <DemoCallout tone={over ? (won ? 'emerald' : 'rose') : undefined}>
          {over ? (
            won ? <>You win: <FormulaText f={claim} /> is {now.defending ? 'true' : 'false'}, as you said.</> : <>The computer wins: <FormulaText f={claim} /> is {now.defending ? 'false' : 'true'}. {winnable ? 'But you were on the right side. Another choice would have won.' : 'You were on the wrong side, and against good play nothing helps. Move something in the sky, or change sides.'}</>
          ) : started ? <>{who === 'reader' ? (now.f.k === 'ex' || now.f.k === 'or' ? 'You claim that some choice works, so you have to name it.' : 'You doubt that every choice works, so you have to name one that fails.') : 'Now it is the computer that has to choose.'} {alive ? '' : 'From here the computer can no longer lose if it plays well.'}</> : <>Whoever says “there is” must show an example. Whoever doubts a “for all” must show an exception. A “not” swaps the two sides. The sentence is true exactly when the side that says so can always win.</>}
        </DemoCallout>
        <DemoNote>An arrow A → B is played as “not A, or B”. The computer never misses a win that it has.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
