'use client';

import React, { useMemo, useState } from 'react';
import { CUBE_ORDER, SOLVED, doMoves, invertMoves, moveText, movesText, scramble, toPieces, type Move } from '@/lib/group-theory/cube';
import { isIdentity, permOrder, seeded } from '@/lib/group-theory/perm';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoStat, OptionGroup, ToggleButton, count, several } from '../shared/kit';
import { useHelper } from '../shared/useHelper';
import { CubeView, TurnButtons, useCube } from './CubeView';

const FIRST = doMoves(scramble(seeded(7), 25));
interface Plan {
  moves: Move[];
  split: number;
  /** How long the log was when it began. */
  from: number;
  /** What the search took. */
  seconds: number;
  visited: number;
}

/** The puzzle itself: turn it by its faces, scramble it, or watch it being solved. */
export function CubePuzzle() {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [thinking, setThinking] = useState(false);
  const [rate, setRate] = useState(3);
  const [letters, setLetters] = useState(false);
  const ask = useHelper();
  const cube = useCube(FIRST, { rate: plan ? rate : Math.max(rate, 9), onHand: () => setPlan(null) });
  const { state, log } = cube;
  const solved = isIdentity(state);
  const home = useMemo(() => {
    const q = toPieces(state)!;
    return q.cp.filter((c, i) => c === i && !q.co[i]).length + q.ep.filter((e, i) => e === i && !q.eo[i]).length;
  }, [state]);
  const order = useMemo(() => permOrder(state), [state]);
  const done = plan ? log.length - plan.from : 0;

  const answer = () => {
    cube.finish();
    setThinking(true);
    const asked = cube.now.current!;
    void ask('cube', asked).then((s) => {
      setThinking(false);
      // If a layer was turned in the meantime, this answers a different question.
      if (!s || cube.now.current !== asked || cube.live.current) return;
      cube.put(asked);
      setPlan({ moves: s.moves, split: s.split, from: 0, seconds: s.seconds, visited: s.visited });
      cube.play(s.moves);
    });
  };

  return (
    <DemoFrame>
      <CubeView
        cube={cube}
        height={440}
        look={{ letters }}
        label={`A cube puzzle with ${home} of 20 pieces in place. Drag a sticker to turn its layer, or press U, D, L, R, F or B, with Shift for the other way. Drag outside the cube, or use the arrow keys, to look round it.`}
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary disabled={solved || thinking || cube.waiting > 0} onClick={answer}>{thinking ? 'Searching…' : 'Solve it'}</ActionButton>
          <ActionButton disabled={thinking} onClick={() => {
            setPlan(null);
            cube.finish();
            cube.play(scramble(Math.random, 20));
          }}>Scramble</ActionButton>
          <ActionButton disabled={thinking} onClick={() => {
            setPlan(null);
            cube.put(SOLVED);
          }}>Start from solved</ActionButton>
          <OptionGroup aria-label="Speed" options={[{ value: 1.2, label: 'Slow' }, { value: 3, label: 'Steady' }, { value: 9, label: 'Fast' }]} value={rate} onValueChange={setRate} />
          <ToggleButton pressed={letters} onPressedChange={setLetters}>Letters</ToggleButton>
        </div>
        <TurnButtons cube={cube} />
        <div className="grid grid-cols-3 gap-3">
          <DemoStat value={`${home} of 20`} label="pieces where they belong" />
          <DemoStat value={plan ? `${done} of ${plan.moves.length}` : log.length} label={plan ? 'turns of the solution' : 'turns since the start'} />
          <DemoStat value={count(order)} label="order of this position" />
        </div>
        <DemoCallout>
          {plan ? (
            <>
              <span className="block font-mono">
                {plan.moves.map((m, i) => (
                  <span key={i} className={i < done ? 'opacity-45' : i === done ? 'font-bold underline' : ''}>{moveText(m)} </span>
                ))}
              </span>
              {done < plan.split ? 'The first phase makes the position one that quarter-turns of the top and bottom, and half-turns of the rest, can finish.' : done < plan.moves.length ? 'The second phase finishes it with only those turns.' : `Solved in ${several(plan.moves.length, 'turn')}.`} The search looked at {count(plan.visited)} positions in {plan.seconds < 0.095 ? 'under a tenth of a second' : `${plan.seconds.toFixed(1)} seconds`}. This answer is short, but we do not claim that it is the shortest.
            </>
          ) : solved ? (
            <>This is the identity: every piece is at home. It is one position of {count(CUBE_ORDER)}, which makes the turns of the cube a group of that order.</>
          ) : log.length > 0 && log.length <= 12 && isIdentity(doMoves(invertMoves(log), state)) ? (
            <><strong>{movesText(log)}</strong>. {order === 1 ? '' : <>Do that {several(order, 'time')} from solved, and the cube comes back.</>}</>
          ) : (
            <>This is one of {count(CUBE_ORDER)} positions. Repeat the change that made it from a solved cube, and the cube is solved again after {count(order)} rounds.</>
          )}
        </DemoCallout>
      </DemoControls>
    </DemoFrame>
  );
}
