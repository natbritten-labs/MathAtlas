'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import { fits, makeIsland, reason, sayClaim, worlds, type Reason } from '@/lib/logic/islands';
import { Board, Caption, INK, Key, listed, plural } from '../shared/kit';
import { Bubble, NAMES, Person, kindInk, kindOf } from './people';

const Who = ({ i, h }: { i: number; h: boolean }) => <strong style={{ color: kindInk(h) }}>{NAMES[i]} is {kindOf(h)}</strong>;

function StepText({ s, given }: { s: Reason; given: boolean }) {
  if (!s.suppose) return <>What {NAMES[s.because]} says {given ? 'leaves' : 'now leaves'} only one possibility: <Who i={s.who} h={s.honest} />.</>;
  const { who, honest, follows, clash } = s.suppose;
  return (
    <>
      Suppose {NAMES[who]} were {kindOf(honest)}. {follows.length > 0 && <>Then {listed(follows.map((f) => `${NAMES[f.who]} is ${kindOf(f.honest)} (from ${NAMES[f.because]}’s words)`))}. </>}
      But then {NAMES[clash]}’s words fit neither an honest person nor a liar. So <Who i={s.who} h={s.honest} />.
    </>
  );
}

export function IslandPuzzle() {
  const [people, setPeople] = useState(4);
  const [seed, setSeed] = useState(3);
  const [marks, setMarks] = useState<Record<number, boolean>>({});
  const [shown, setShown] = useState(0);
  const isl = useMemo(() => makeIsland(people, seed), [people, seed]);
  const answer = useMemo(() => reason(isl), [isl]);
  const only = useMemo(() => worlds(isl)[0], [isl]);
  const fresh = (p: number, s: number) => {
    setPeople(p);
    setSeed(s);
    setMarks({});
    setShown(0);
  };
  const marked = Object.keys(marks).length;
  const world = Object.entries(marks).reduce((w, [i, h]) => (h ? w | (1 << +i) : w), 0);
  const complete = marked === people;
  const wrong = complete ? Array.from({ length: people }, (_, i) => i).filter((i) => !fits(isl, world, i)) : [];
  const solved = complete && !wrong.length;
  const seen = answer.steps.slice(0, shown);
  const cycle = (i: number) => {
    const next = { ...marks };
    if (marks[i] === undefined) next[i] = true;
    else if (marks[i]) next[i] = false;
    else delete next[i];
    setMarks(next);
  };
  return (
    <DemoFrame>
      <Board>
        <Caption>Honest people say only true things and liars say only false things. Press a person to call them honest, then a liar, then undecided.</Caption>
        <ul className="grid gap-2 lg:grid-cols-2">
          {isl.says.map((c, i) => (
            <li key={i} className="flex items-center gap-2">
              <button type="button" onClick={() => cycle(i)} aria-label={`${NAMES[i]}, marked ${kindOf(marks[i])}. Press to change.`} className="w-[76px] shrink-0 rounded-lg text-center hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-yellow-300">
                <span className="flex justify-center"><Person i={i} h={marks[i]} /></span>
                <span className="block text-xs font-semibold">{NAMES[i]}</span>
                <span className="block text-[11px]" style={{ color: kindInk(marks[i]) }}>{marks[i] === undefined ? '?' : kindOf(marks[i])}</span>
              </button>
              <Bubble bad={wrong.includes(i)}>
                “{((t) => t[0].toUpperCase() + t.slice(1))(sayClaim(c!, NAMES, i))}.”
                {wrong.includes(i) && <span className="mt-1 block text-xs" style={{ color: INK.bad }}>✕ With your marks, {marks[i] ? 'an honest person said something false' : 'a liar said something true'}.</span>}
              </Bubble>
            </li>
          ))}
        </ul>
        <Key items={[[INK.yes, 'honest: lantern up'], [INK.no, 'liar: lantern down'], [INK.slate, 'undecided']]} />
      </Board>
      <DemoControls>
        <LabeledSlider label="People on the island" value={people} min={2} max={7} onValueChange={(n) => fresh(n, seed)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary onClick={() => fresh(people, seed + 1)}>Sail to another island</ActionButton>
          <ActionButton disabled={shown >= answer.steps.length} onClick={() => setShown(shown + 1)}>{shown ? 'Next step of the reasoning' : 'Show one step of reasoning'}</ActionButton>
          <ActionButton onClick={() => { setShown(answer.steps.length); setMarks(Object.fromEntries(Array.from({ length: people }, (_, i) => [i, ((only >> i) & 1) === 1]))); }}>Show it all</ActionButton>
          <ActionButton disabled={!marked && !shown} onClick={() => { setMarks({}); setShown(0); }}>Clear</ActionButton>
        </div>
        {seen.length > 0 && (
          <ol className="space-y-2 rounded-lg border p-3 text-sm">
            {seen.map((s, k) => <li key={k} className="flex gap-2"><span className="font-mono text-xs text-muted-foreground">{k + 1}.</span><span><StepText s={s} given={k === 0} /></span></li>)}
          </ol>
        )}
        <DemoCallout tone={solved ? 'emerald' : undefined}>
          {solved ? (
            <>Everything fits, and this is the only way it can. Of the {2 ** people} ways to sort {plural(people, 'person', 'people')}, all the others fail.</>
          ) : complete ? (
            <>{listed(wrong.map((i) => NAMES[i]))} could not have said that if your marks are right. {wrong.length === 1 ? 'One clash is' : `${wrong.length} clashes are`} enough: something has to change.</>
          ) : marked ? (
            <>{plural(people - marked, 'person is', 'people are')} still undecided. When everyone is marked, each statement is checked against your marks.</>
          ) : (
            <>There are {2 ** people} ways to sort these {people} people, and exactly one fits everything they say. Nobody can say “I am a liar”: from an honest person it would be false, and from a liar it would be true.</>
          )}
        </DemoCallout>
        <DemoNote>Each island is made at random and kept only if it has exactly one solution. The reasoning is worked out by the same rules you would use: read one person’s words at a time, and when that is not enough, suppose the opposite and look for a clash.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
