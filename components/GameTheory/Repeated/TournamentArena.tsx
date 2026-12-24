'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, ToggleButton } from '@/components/shared/DemoControls';
import { makeRng } from '@/lib/codes/random';
import { STRATEGIES, playMatch, tournament } from '@/lib/game-theory/repeated';
import { Bars, Board, Caption, Key, Panels, plain } from '../shared/Kit';
import { INK } from '../shared/palette';

const ROUNDS = 200;
const START = ['tft', 'gtft', 'wsls', 'allc', 'alld', 'grim', 'joss', 'random'];
const byId = (id: string) => STRATEGIES.find((s) => s.id === id)!;

function Moves({ list, name }: { list: readonly number[]; name: string }) {
  return (
    <div>
      <div className="mb-0.5 text-xs" style={{ color: INK.dim }}>{name}</div>
      <div className="flex h-4 gap-px" role="img" aria-label={`${name}: ${list.map((m) => (m ? 'cooperates' : 'defects')).join(', ')}`}>{list.map((m, i) => <span key={i} className="min-w-0 flex-1 rounded-sm" style={{ background: m ? INK.good : INK.bad }} />)}</div>
    </div>
  );
}

/** A round robin of the repeated prisoner's dilemma with a field the reader chooses. */
export function TournamentArena() {
  const [field, setField] = useState<readonly string[]>(START);
  const [noise, setNoise] = useState(0);
  const [seed, setSeed] = useState(1);
  const [pair, setPair] = useState<[string, string]>(['tft', 'joss']);
  const entrants = useMemo(() => STRATEGIES.filter((s) => field.includes(s.id)), [field]);
  const repeats = noise > 0 || entrants.some((e) => ['gtft', 'joss', 'random'].includes(e.id)) ? 12 : 1;
  const { standings } = useMemo(() => tournament(entrants, { rounds: ROUNDS, noise: noise / 100, repeats, rng: makeRng(seed) }), [entrants, noise, repeats, seed]);
  const match = useMemo(() => playMatch(byId(pair[0]), byId(pair[1]), 40, noise / 100, makeRng(seed + 50)), [pair, noise, seed]);
  const winner = standings[0];
  const level = standings.filter((s) => s.perRound > winner.perRound - 0.005);
  const toggle = (id: string) => setField(field.includes(id) ? (field.length > 2 ? field.filter((f) => f !== id) : field) : [...field, id]);
  const pickers = [0, 1] as const;

  return (
    <DemoFrame>
      <Board>
        <Caption>Average points for each round, against everybody in the field and a copy of itself</Caption>
        <Bars top={5} rows={standings.map((s, i) => ({ name: byId(s.id).name, value: s.perRound, colour: i === 0 ? INK.solved : INK.you }))} format={(v) => v.toFixed(2)} />
        <Panels>
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {pickers.map((k) => (
                <label key={k} className="text-xs" style={{ color: INK.dim }}>
                  {k === 0 ? 'Watch' : 'against'}
                  <select value={pair[k]} aria-label={k === 0 ? 'First player to watch' : 'Second player to watch'} onChange={(e) => setPair(k === 0 ? [e.target.value, pair[1]] : [pair[0], e.target.value])} className="mt-0.5 w-full rounded px-1 py-1.5 text-base sm:text-sm" style={{ background: INK.panel, color: INK.text, border: `1px solid ${INK.faint}` }}>
                    {STRATEGIES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </label>
              ))}
            </div>
            <Caption>{byId(pair[0]).rule}</Caption>
          </div>
          <div className="space-y-2">
            <Moves list={match.mine} name={`${byId(pair[0]).name}: ${match.score[0]} points in 40 rounds`} />
            <Moves list={match.theirs} name={`${byId(pair[1]).name}: ${match.score[1]} points`} />
          </div>
        </Panels>
        <Key items={[[INK.good, 'cooperates'], [INK.bad, 'defects'], [INK.solved, 'top of the table']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Who enters">
          {STRATEGIES.map((s) => <ToggleButton key={s.id} pressed={field.includes(s.id)} onPressedChange={() => toggle(s.id)} title={s.rule}>{s.name}</ToggleButton>)}
        </div>
        <LabeledSlider label="Slips: how often a move comes out wrong" value={noise} displayValue={`${noise}%`} min={0} max={20} onValueChange={setNoise} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setField(STRATEGIES.map((s) => s.id))}>Everybody enters</ActionButton>
          <ActionButton onClick={() => setSeed(seed + 1)}>Run it again</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={plain(winner.perRound)} label={`points a round for ${level.length > 1 ? 'the leaders' : byId(winner.id).name}; steady cooperation pays 3`} tone="amber" />
          <DemoStat value={level.length > 1 ? level.length : plain(winner.perRound - standings[1].perRound)} label={level.length > 1 ? 'strategies level at the top' : 'ahead of second place'} />
        </div>
        <DemoCallout tone="amber">
          {level.length > 1 ? `${level.length === entrants.length ? 'Everybody here' : level.slice(0, 3).map((s) => byId(s.id).name).join(', ') + (level.length > 3 ? ' and others' : '')} finished level or within a hair.` : `${byId(winner.id).name} wins this field of ${entrants.length}. ${byId(winner.id).rule}`}{' '}
          {noise === 0 && field.includes('alld') && level.every((s) => s.id !== 'alld') ? 'Always Defect never loses a single match, yet it does not win the tournament: whoever answers back gives it almost nothing. ' : ''}
          {noise > 0 && (pair[0] === 'tft' && pair[1] === 'tft') ? 'Two copies of Tit for Tat turn one slip into a long feud.' : noise === 0 ? 'Add a few slips and see who suffers.' : 'With slips, forgiving strategies recover and strict ones feud.'}
        </DemoCallout>
        <DemoNote>Points: 3 each for cooperating together, 1 each for defecting together, 5 and 0 when one defects on the other. Matches last {ROUNDS} rounds{repeats > 1 ? `, and each pairing is played ${repeats} times because chance is involved` : ''}. Which strategies are entered decides a lot, so no table here shows a best strategy.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
