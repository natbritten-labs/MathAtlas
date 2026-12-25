'use client';

import React, { useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { type Report, attack } from '@/lib/proof-assistants/fuzz';
import type { Rules } from '@/lib/proof-assistants/kernel';
import { print } from '@/lib/proof-assistants/print';
import { DAMAGE } from '@/lib/proof-assistants/sabotage';
import { Board, Box, Code, Stat, Stats, useLoop } from '../shared/Kit';
import { INK } from '../shared/palette';

const TESTS = 12_000;
const TARGETS: { value: string; label: string; rules: Partial<Rules> }[] = [
  { value: 'arguments', label: 'It skips some arguments', rules: { arguments: false } },
  { value: 'universes', label: 'Type is in Type', rules: { universes: false } },
  { value: 'sound', label: 'No known mistake', rules: {} },
];
/** The first few tests are run at once, so that there is something to see. */
function opening(rules: Partial<Rules>, seed: number) {
  const work = attack(rules, seed, TESTS, 100);
  return { work, report: work.next().value };
}

export function HuntAtRandom() {
  const box = useRef<HTMLDivElement>(null);
  const [target, setTarget] = useState('arguments');
  const [seed, setSeed] = useState(2);
  const rules = TARGETS.find((t) => t.value === target)!.rules;
  const [state, setState] = useState(() => opening(rules, 2));
  const [running, setRunning] = useState(false);
  const { work, report } = state;
  const done = report.tests >= TESTS;
  useLoop(box, running && !done, () => {
    const r: Report = work.next().value;
    setState({ work, report: { ...r } });
    if (r.tests >= TESTS) setRunning(false);
  });
  const restart = (t: string, s: number) => {
    setTarget(t);
    setSeed(s);
    setRunning(false);
    setState(opening(TARGETS.find((x) => x.value === t)!.rules, s));
  };
  const find = report.found[0];
  return (
    <DemoFrame>
      <Board boardRef={box}>
        <Stats>
          <Stat value={report.tests.toLocaleString('en-US')} label="random proofs tried" />
          <Stat value={report.accepted.toLocaleString('en-US')} label="accepted by the checker under test" tone={INK.good} />
          <Stat value={report.found.length.toLocaleString('en-US')} label="where the second checker says otherwise" tone={report.found.length ? INK.bad : INK.good} />
          <Stat value={find ? find.test.toLocaleString('en-US') : '–'} label="first disagreement, at test" tone={find ? INK.bad : undefined} />
        </Stats>
        <div className="h-2 overflow-hidden rounded-full" style={{ background: INK.panel }} role="progressbar" aria-label="Tests done" aria-valuenow={report.tests} aria-valuemin={0} aria-valuemax={TESTS}>
          <div className="h-full" style={{ width: `${(100 * report.tests) / TESTS}%`, background: find ? INK.bad : INK.good }} />
        </div>
        {find ? (
          <Box tone={INK.bad} title={`Test ${find.test}: a proof of ${find.name} that ${DAMAGE[find.damage]}`}>
            <div className="max-h-52 overflow-y-auto" tabIndex={0} role="region" aria-label="The proof they disagree about"><Code text={print(find.proof.value)} small /></div>
            <p className="mt-2 text-xs" style={{ color: INK.dim }}>The checker under test: {find.first}. The second checker: {find.second}.</p>
          </Box>
        ) : (
          <Box tone={INK.good} title="No disagreement so far"><p className="text-xs" style={{ color: INK.dim }}>Every verdict of the checker under test was matched by the second checker, which has none of these mistakes that we know of.</p></Box>
        )}
      </Board>
      <DemoControls>
        <OptionGroup aria-label="The checker under test" options={TARGETS.map(({ value, label }) => ({ value, label }))} value={target} onValueChange={(t) => restart(t, seed)} />
        <div className="flex flex-wrap gap-2">
          <ActionButton primary disabled={done} onClick={() => setRunning(!running)}>{running && !done ? 'Pause' : done ? 'Finished' : 'Keep trying'}</ActionButton>
          <ActionButton onClick={() => restart(target, seed + 1)}>Start with other proofs</ActionButton>
        </div>
        <DemoCallout tone={find ? 'rose' : target === 'universes' ? 'amber' : 'emerald'}>
          {find ? `Found at test ${find.test}. A mistake that touches ordinary proofs does not stay hidden from random ones.`
            : target === 'universes' ? `${report.tests.toLocaleString('en-US')} proofs and nothing found, although this checker is broken. Girard’s paradox is sixteen careful lines, and chance does not write those. A person did.`
              : `${report.tests.toLocaleString('en-US')} proofs and nothing found. That is good news, and it is not a proof that nothing is there.`}
        </DemoCallout>
        <DemoNote>The random proofs are real ones from this module’s library with one piece damaged. Both checkers judge each of them, and we look for any difference. Compilers and web browsers are tested in the same way, and it is called fuzzing.</DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
