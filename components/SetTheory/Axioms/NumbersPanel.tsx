'use client';

import React, { useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import {
  braceLength,
  isMember,
  isSubset,
  isTransitive,
  singleton,
  size,
  vonNeumann,
  vonNeumannValue,
  zermelo,
  zermeloValue,
  type PureSet,
} from '@/lib/set-theory/pure-sets';
import { INK, SERIES } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { useWalk } from '../Countable/useWalk';
import { SetBubbles } from './SetBubbles';
import { BraceLine } from './parts';

/**
 * Everything from nothing, tab one: the natural numbers as pure sets. Play / Step builds n + 1 from n
 * in three beats: n, then n beside {n}, then their union n ∪ {n} with the new member lit (von
 * Neumann), or n wrapped in one more pair of braces (Zermelo). Tap a member, or move the m slider,
 * to test m ∈ n against m < n.
 */

const MAX_N = 5;
const BEATS = 3;
type Kind = 'vn' | 'z';

const numeral = (kind: Kind, n: number) => (kind === 'vn' ? vonNeumann(n) : zermelo(n));

/** Which numeral of the current kind a set is, for colouring Zermelo numerals too. */
function valueOf(kind: Kind, s: PureSet): number | null {
  return kind === 'vn' ? vonNeumannValue(s) : zermeloValue(s);
}

export function NumbersPanel() {
  const [kind, setKind] = useState<Kind>('vn');
  const walk = useWalk(MAX_N * BEATS, 2 * BEATS, 1.2);
  const [m, setM] = useState(2);

  const n = Math.floor(walk.step / BEATS);
  const beat = walk.step % BEATS;
  const now = numeral(kind, n);
  const next = n < MAX_N ? numeral(kind, n + 1) : null;
  const shown = beat === 2 && next ? next : now;
  const shownN = beat === 2 && next ? n + 1 : n;
  const mClamped = Math.min(m, MAX_N);
  const mSet = numeral(kind, mClamped);

  const colourOf = (s: PureSet) => {
    const v = valueOf(kind, s);
    return v === null ? INK.universe : SERIES[v % SERIES.length];
  };
  const newMember = beat === 2 && next ? now : null;

  const mIn = isMember(mSet, shown);
  const mLess = mClamped < shownN;
  const mSub = isSubset(mSet, shown) && mSet !== shown;

  const pick = (member: PureSet) => {
    const v = valueOf(kind, member);
    if (v !== null) setM(v);
  };

  const formula = kind === 'vn' ? `${n} + 1 = ${n} ∪ {${n}}` : `${n} + 1 = {${n}}`;

  return (
    <>
      <div className="space-y-3 p-3 md:p-4" style={{ background: INK.background }}>
        <p className="text-center font-mono text-sm" style={{ color: INK.text }} aria-live="polite">
          {beat === 0 ? `${n}` : beat === 1 ? (next ? formula : `${n} (the last one shown here)`) : next ? `${n + 1}` : `${n}`}
        </p>
        {beat === 1 && next ? (
          <div className="flex items-center justify-center gap-2">
            {kind === 'vn' && (
              <>
                <div className="min-w-0 flex-[3]">
                  <SetBubbles set={now} colourOf={colourOf} maxHeight={150} minWidth={40} ariaLabel={`${n} as a set`} />
                </div>
                <span className="font-mono text-lg" style={{ color: INK.text }}>
                  ∪
                </span>
              </>
            )}
            <div className="min-w-0 flex-[3]">
              <SetBubbles set={singleton(now)} colourOf={colourOf} emphasise={(s, d) => d === 1} maxHeight={150} minWidth={40} ariaLabel={`The set whose only member is ${n}`} />
            </div>
          </div>
        ) : (
          <SetBubbles
            set={shown}
            colourOf={colourOf}
            emphasise={(s, d) => d === 1 && s === newMember}
            onPick={pick}
            picked={mIn ? mSet : null}
            maxHeight={200}
            ariaLabel={`${shownN} as a set; tap a member to test it`}
          />
        )}
        <BraceLine set={shown} numerals prefix={`${shownN} = `} className="text-center" />
        <BraceLine set={shown} prefix="in full: " className="text-center text-xs text-muted-foreground" />
      </div>

      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <SimButtons running={walk.running} onToggle={walk.toggle} onStep={walk.stepOnce} onReset={walk.reset} />
          <OptionGroup
            aria-label="Which numerals"
            options={[
              { value: 'vn', label: 'von Neumann' },
              { value: 'z', label: 'Zermelo' },
            ]}
            value={kind}
            onValueChange={setKind}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Jump to n" value={n} min={0} max={MAX_N} onValueChange={(v) => walk.setStep(v * BEATS)} />
          <LabeledSlider label="Test the number m" value={mClamped} min={0} max={MAX_N} onValueChange={setM} />
        </div>
        <DemoCallout tone={mIn === mLess ? 'emerald' : 'amber'}>
          {mClamped} ∈ {shownN}? <strong>{mIn ? 'yes' : 'no'}</strong>. {mClamped} &lt; {shownN}? <strong>{mLess ? 'yes' : 'no'}</strong>.{' '}
          {kind === 'vn'
            ? `For von Neumann numerals these always agree: n = {0, 1, …, n − 1}, so being a member of n is being smaller than n${mSub ? `, and ${mClamped} ⊂ ${shownN} as well` : ''}.`
            : shownN === 0
              ? 'Zermelo’s 0 is ∅, with no members at all.'
              : mIn === mLess
              ? `They agree here, but Zermelo’s ${shownN} has only one member, ${shownN - 1}: m ∈ n only when m = n − 1.`
              : `They disagree: Zermelo’s ${shownN} has just one member, ${shownN - 1}, so ${mClamped} is smaller without being a member.`}
        </DemoCallout>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={size(shown)} label={`members of ${shownN}`} />
          <DemoStat value={isTransitive(shown) ? 'yes' : 'no'} label="transitive (members are subsets)" tone={isTransitive(shown) ? 'emerald' : 'rose'} />
          <DemoStat value={braceLength(vonNeumann(shownN))} label={`characters for von Neumann ${shownN}`} />
          <DemoStat value={braceLength(zermelo(shownN))} label={`characters for Zermelo ${shownN}`} />
        </div>
        <Legend>
          {Array.from({ length: MAX_N + 1 }, (_, k) => (
            <Key key={k} colour={SERIES[k]}>
              {k}
            </Key>
          ))}
        </Legend>
        <DemoNote>
          Each numeral keeps its colour inside every bigger one; ∅ is the ringed circle. Von Neumann’s n has exactly n members, 0 to n − 1. Zermelo’s numerals are
          simpler to write but every one after 0 has a single member.
        </DemoNote>
      </DemoControls>
    </>
  );
}
