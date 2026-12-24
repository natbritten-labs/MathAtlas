'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { TAKING_GAMES, grundyValues, leaves, nimSum, period, type TakingGame } from '@/lib/game-theory/impartial';
import { Board, Caption, Key, list, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

const MOST = 400;
const SHOWN = 90;
const HUES = ['#475569', '#38bdf8', '#fb923c', '#a78bfa', '#34d399', '#f472b6', '#fde047', '#22d3ee', '#f87171', '#a3e635', '#e879f9'];
type Kind = 'take' | 'Kayles' | 'Dawson’s Kayles';

/** Grundy values of a heap, worked out one after another by the rule of the smallest missing number. */
export function FindThePattern() {
  const [kind, setKind] = useState<Kind>('take');
  const [takes, setTakes] = useState<readonly number[]>([1, 3, 4]);
  const [n, setN] = useState(11);
  const rules: TakingGame = useMemo(() => (kind === 'take' ? Array.from({ length: Math.max(...takes) }, (_, k) => { const ok = takes.includes(k + 1); return { clear: ok, one: ok, two: false }; }) : TAKING_GAMES[kind]), [kind, takes]);
  const values = useMemo(() => grundyValues(rules, MOST), [rules]);
  const cycle = useMemo(() => period(rules, values), [rules, values]);
  const options = leaves(rules, n);
  const reach = [...new Set(options.map((m) => nimSum(m.left.map((h) => values[h]))))].sort((a, b) => a - b);
  const text = (m: { take: number; left: number[] }) => (m.left.length === 0 ? 'nothing' : m.left.join(' and '));
  const lost = values.slice(0, 40).flatMap((v, i) => (v === 0 && i > 0 ? [i] : []));

  return (
    <DemoFrame>
      <Board>
        <Caption>{kind === 'take' ? `One heap. A move takes ${list(takes.map(String), 'or')} counters.` : kind === 'Kayles' ? 'A row of skittles. A ball knocks over one skittle or two neighbours, which may split the row.' : 'A row of skittles. A ball knocks over exactly two neighbours, which may split the row.'} Whoever cannot move loses. Press a size.</Caption>
        <div className="grid gap-1" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(2.1rem, 1fr))' }}>
          {values.slice(0, SHOWN).map((v, i) => (
            <button key={i} type="button" aria-pressed={i === n} aria-label={`Size ${i}, value ${v}`} onClick={() => setN(i)} className="rounded py-0.5 text-center leading-tight focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: HUES[v % HUES.length], color: v === 0 ? '#fff' : '#0a0a1a', boxShadow: i === n ? `0 0 0 3px ${INK.text}` : undefined }}>
              <span className="block text-[10px] opacity-80">{i}</span><span className="block font-mono text-sm font-bold">{v}</span>
            </button>
          ))}
        </div>
        <Key items={[[HUES[0], 'value 0: whoever has to move loses'], [INK.text, 'small numbers: size; large: value']]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Game" value={kind} onValueChange={setKind} options={[{ value: 'take', label: 'Choose what may be taken' }, { value: 'Kayles', label: 'Kayles' }, { value: 'Dawson’s Kayles', label: 'Dawson’s Kayles' }]} />
        {kind === 'take' && <div className="flex flex-wrap gap-1.5" role="group" aria-label="Numbers that may be taken">{Array.from({ length: 9 }, (_, i) => i + 1).map((k) => <ToggleButton key={k} pressed={takes.includes(k)} disabled={takes.length === 1 && takes[0] === k} onPressedChange={(on) => setTakes((on ? [...takes, k] : takes.filter((t) => t !== k)).sort((a, b) => a - b))}>{k}</ToggleButton>)}</div>}
        <LabeledSlider label="Size to look at" value={n} min={0} max={SHOWN - 1} onValueChange={setN} />
        <div className="grid grid-cols-2 gap-3">
          <DemoStat value={values[n]} label={`value of size ${n}`} tone="amber" />
          <DemoStat value={cycle ? cycle.length : 'not found'} label={cycle ? `length of the repeating pattern, from size ${cycle.from}` : `repeating pattern up to size ${MOST}`} />
        </div>
        <DemoCallout tone={values[n] === 0 ? 'rose' : 'emerald'}>
          {options.length === 0
            ? `At size ${n} there is no move, so the value is 0.`
            : `From ${n} a move leaves ${list([...new Set(options.map(text))].slice(0, 6), 'or')}${options.length > 6 ? ', and so on' : ''}. Their values are ${list(reach.map(String))}, and the smallest whole number missing from that list is ${values[n]}.`}{' '}
          {values[n] === 0 ? 'Every move from here hands the other player a winning position.' : 'Some move from here leaves value 0, so the player to move wins.'}{' '}
          {kind !== 'take' ? 'When a row splits, the values of its parts are combined by nim-sum.' : `Lost sizes: ${list(lost.slice(0, 6).map(String))}${lost.length > 6 ? ' and so on' : ''}.`}
        </DemoCallout>
        <DemoNote>Roland Sprague (1935) and Patrick Grundy (1939) found independently that every game of this kind behaves like a single Nim heap of the size shown. {cycle ? `The pattern is certain for ever, not only as far as computed: a check of enough terms proves it (Guy and Smith, 1956).` : 'No repeating pattern has been proved within the sizes computed here.'}</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
