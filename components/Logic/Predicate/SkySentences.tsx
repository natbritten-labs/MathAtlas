'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { isQuantified, read, type Formula } from '@/lib/logic/formula';
import { truth } from '@/lib/logic/model';
import { SKY_WORDS, skyProblem, skyWorld, type Body, type Thing } from '@/lib/logic/sky';
import { SENTENCES, START } from './skyStart';
import { Sky, thingName, thingText } from '../shared/Sky';
import { Board, FormulaField, FormulaText, INK, Key, Presets, Tf, listed, plural, useFormula } from '../shared/kit';

const ALL = SENTENCES.map(([s, says]) => ({ f: read(s), says }));

/** Things that settle a sentence starting with a quantifier: witnesses for “there is”, exceptions to “for all”. */
function deciders(f: Formula, things: readonly Thing[]): number[] {
  if (!isQuantified(f)) return [];
  const w = skyWorld(things);
  return things.map((_, i) => i).filter((i) => truth(f.a, w, { [f.v]: i }) === (f.k === 'ex'));
}

export function SkySentences() {
  const [things, setThings] = useState<Thing[]>(START);
  const [pick, setPick] = useState<number | null>(null);
  const [look, setLook] = useState(0);
  const mine = useFormula('∀x. Sun(x) → ∃y (Moon(y) ∧ bigger(x, y))', 'first-order', (f) => skyProblem(f, things));
  const lost = skyProblem(mine.formula, things);
  const world = useMemo(() => skyWorld(things), [things]);
  const rows = [...ALL, { f: mine.formula, says: 'Your own sentence.' }];
  const values = rows.map((r, i) => (i === ALL.length && lost ? null : truth(r.f, world)));
  const chosen = rows[look].f;
  const inner = values[look] === null ? chosen : chosen.k === 'not' && isQuantified(chosen.a) ? chosen.a : chosen;
  const who = values[look] === null ? [] : deciders(inner, things);
  const good = isQuantified(inner) && inner.k === 'ex';
  const marks = new Map(who.map((i) => [i, { ink: good ? INK.good : INK.bad, text: good ? '✓' : '✕' }]));
  const count = values.filter((x) => x === true).length;
  const t = pick === null ? null : things[pick];
  const change = (d: Partial<Thing>) => setThings(things.map((x, i) => (i === pick ? { ...x, ...d } : x)));
  const add = (body: Body) => {
    if (things.length >= 9) return;
    setThings([...things, { body, size: 2, x: 15 + ((things.length * 37) % 70), y: 15 + ((things.length * 53) % 70) }]);
    setPick(things.length);
  };
  return (
    <DemoFrame>
      <Board>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Sky things={things} picked={pick} onPick={setPick} ring={pick} marks={marks} onMove={(i, x, y) => setThings((ts) => ts.map((s, j) => (j === i ? { ...s, x, y } : s)))} />
            <p className="mt-1 text-xs" style={{ color: INK.dim }}>Drag things around. “Near” means inside the dashed ring.</p>
          </div>
          <ul className="space-y-1">
            {rows.map((r, i) => (
              <li key={i}>
                <button type="button" aria-pressed={look === i} onClick={() => setLook(i)} className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left focus-visible:outline-2 focus-visible:outline-yellow-300" style={{ background: look === i ? 'rgba(253,224,71,0.13)' : INK.panel, borderLeft: `4px solid ${values[i] === null ? INK.slate : values[i] ? INK.yes : INK.no}` }}>
                  <span className="mt-0.5 w-4 shrink-0 text-base">{values[i] === null ? '?' : <Tf x={values[i]!} />}</span>
                  <span className="min-w-0"><FormulaText f={r.f} className="text-[13px]" /><span className="block text-xs" style={{ color: INK.dim }}>{r.says}</span></span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <Key items={[[INK.yes, 'true'], [INK.no, 'false'], [INK.good, '✓ an example'], [INK.bad, '✕ an exception']]} />
      </Board>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-2">
          {(['sun', 'moon', 'comet'] as const).map((b) => <ActionButton key={b} disabled={things.length >= 9} onClick={() => add(b)}>Add a {b}</ActionButton>)}
          <ActionButton onClick={() => { setThings(START); setPick(null); }}>Start again</ActionButton>
        </div>
        {t && pick !== null ? (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border p-2">
            <span className="text-sm">The {thingText(t, pick)}:</span>
            <OptionGroup aria-label="Kind" value={t.body} onValueChange={(body) => change({ body })} options={(['sun', 'moon', 'comet'] as const).map((b) => ({ value: b, label: b }))} />
            <OptionGroup aria-label="Size" value={t.size} onValueChange={(size) => change({ size: size as 1 | 2 | 3 })} options={[{ value: 1, label: 'small' }, { value: 2, label: 'medium' }, { value: 3, label: 'large' }]} />
            <ActionButton onClick={() => { setThings(things.filter((_, i) => i !== pick)); setPick(null); }}>Remove it</ActionButton>
          </div>
        ) : <p className="text-xs text-muted-foreground">Press a thing in the sky to change its kind or size, or to remove it.</p>}
        <FormulaField label="Your own sentence" input={mine} language="first-order" />
        <Presets items={[['∀x. Sun(x) → ∃y (Moon(y) ∧ bigger(x, y))'], ['left(a, b) ∧ ¬near(a, b)'], ['∃x∀y. x = y ∨ above(x, y)'], ['∀x (Sun(x) ∨ Moon(x) ∨ Comet(x))']]} onPick={(s) => { mine.setText(s); setLook(ALL.length); }} />
        <DemoCallout tone={count === rows.length ? 'emerald' : undefined}>
          {values[look] === null ? <>Your sentence cannot be checked in this sky: {lost}.</> : !isQuantified(inner) ? <>This sentence is {values[look] ? 'true' : 'false'}. It does not begin with “for all” or “there is”, so no single thing settles it.</> : inner.k === 'all' ? (
            who.length ? <>False. {listed(who.map((i) => `The ${thingText(things[i], i)}`)).replace(/, The|and The/g, (s) => s.toLowerCase())} {who.length === 1 ? 'is an exception' : 'are exceptions'}. One is enough to sink “for all”.</> : things.length ? <>True: none of the {plural(things.length, 'thing')} is an exception.</> : <>True, because the sky is empty. “For all” asks for no exceptions, and nothing is no exception.</>
          ) : who.length ? <>{inner === chosen ? 'True' : 'False'}. {listed(who.map((i) => thingName(things[i], i)))} {who.length === 1 ? 'does' : 'do'} what is asked. One would be enough{inner === chosen ? '' : ' to sink “there is none”'}.</> : <>{inner === chosen ? 'False' : 'True'}: nothing in this sky does what the sentence asks for.</>}
          {' '}{count === rows.length ? 'All of them are true at once!' : `${count} of ${rows.length} are true now. Can you make a sky where all of them are?`}
        </DemoCallout>
        <DemoNote>Words you can use: {Object.keys(SKY_WORDS).join(', ')}, and =. Two of the things have the names a and b.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
