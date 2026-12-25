'use client';

import React, { useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup, ToggleButton } from '@/components/shared/DemoControls';
import { ACTIONS, BELIEFS, type Route } from '@/lib/proof-assistants/trust';
import { Board, Caption, Key, plural } from '../shared/Kit';
import { INK } from '../shared/palette';

export function LeftToBelieve() {
  const [route, setRoute] = useState<Route>('lean');
  const [done, setDone] = useState<ReadonlySet<string>>(new Set(['rebuild', 'axioms']));
  const beliefs = BELIEFS.filter((b) => b.route === route);
  const actions = ACTIONS.filter((a) => a.route === route);
  const settled = beliefs.filter((b) => b.by.some((a) => done.has(a)));
  const always = beliefs.filter((b) => !b.by.length);
  const open = beliefs.length - settled.length - always.length;
  const flip = (id: string) => {
    const next = new Set(done);
    if (!next.delete(id)) next.add(id);
    setDone(next);
  };
  return (
    <DemoFrame>
      <Board>
        <Caption>What you believe when you believe the theorem</Caption>
        <ul className="space-y-1.5">
          {beliefs.map((b) => {
            const by = b.by.filter((a) => done.has(a));
            const tone = by.length ? INK.good : b.by.length ? INK.goal : INK.type;
            return (
              <li key={b.id} className="rounded-md px-3 py-2" style={{ background: INK.panel, borderLeft: `4px solid ${tone}` }}>
                <p className="text-sm" style={{ color: by.length ? INK.dim : INK.text }}>{by.length ? '✓ ' : ''}{b.text}</p>
                <p className="text-xs" style={{ color: tone }}>{by.length ? b.then : b.by.length ? 'You are taking this on trust.' : 'Nothing you can do here removes it.'}</p>
              </li>
            );
          })}
        </ul>
        <Key items={[[INK.goal, `taken on trust: ${open}`], [INK.good, `looked into: ${settled.length}`], [INK.type, `always there: ${always.length}`]]} />
      </Board>
      <DemoControls>
        <OptionGroup aria-label="Kind of proof" options={[{ value: 'paper', label: 'A proof on paper' }, { value: 'lean', label: 'A proof in Lean' }]} value={route} onValueChange={setRoute} />
        <div className="flex flex-wrap gap-2" role="group" aria-label="What you do about it">
          {actions.map((a) => <ToggleButton key={a.id} pressed={done.has(a.id)} onPressedChange={() => flip(a.id)}>{a.label}</ToggleButton>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setDone(new Set([...done, ...actions.map((a) => a.id)]))}>Do all of it</ActionButton>
          <ActionButton onClick={() => setDone(new Set([...done].filter((d) => !actions.some((a) => a.id === d))))}>Do nothing</ActionButton>
        </div>
        <DemoCallout tone={open ? 'amber' : 'emerald'}>
          {open ? `${plural(open, 'belief')} you could still look into. Checking does not end trust. It moves it to fewer and simpler things.`
            : `You have done what can be done. ${always.length === 1 ? 'One belief is' : `${always.length} beliefs are`} left. ${route === 'paper' ? 'That one is why a second reading, years later, still finds mistakes now and then.' : 'A great many other proofs rest on the same two, so a failure would show in more places than this.'}`}
        </DemoCallout>
        <DemoNote>The two lists are not a contest. A paper that was read closely has been understood by somebody, and no action in the Lean list gives you that.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
