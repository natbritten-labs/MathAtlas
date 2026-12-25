'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { type Report, attack } from '@/lib/proof-assistants/fuzz';
import type { Rules } from '@/lib/proof-assistants/kernel';
import { print } from '@/lib/proof-assistants/print';
import { DAMAGE } from '@/lib/proof-assistants/sabotage';
import { Board, Box, Code, Key, Stat, Stats, useLoop, useWidth } from '../shared/Kit';
import { INK } from '../shared/palette';

const TESTS = 12_000;
const TARGETS: { value: string; label: string; rules: Partial<Rules> }[] = [
  { value: 'arguments', label: 'It skips some arguments', rules: { arguments: false } },
  { value: 'universes', label: 'Type is in Type', rules: { universes: false } },
  { value: 'sound', label: 'No known mistake', rules: {} },
];
const AT_ONCE = 2000;
const BATCH = 100;
/** The first tests are run at once, so that there is something to see. It takes less than a tenth of a second. */
function opening(rules: Partial<Rules>, seed: number) {
  const work = attack(rules, seed, TESTS, BATCH);
  let report = work.next().value;
  while (report.tests < AT_ONCE) report = work.next().value;
  return { work, report };
}

const DOTS: Record<Report['log'][number], string> = { refused: 'rgba(148, 163, 184, 0.35)', accepted: INK.good, differ: INK.bad, 'gave up': INK.axiom };
/** One dot for each proof tried, row by row. Drawn on a canvas because there are thousands. */
function EveryTest({ log, count }: { log: Report['log']; count: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [box, width] = useWidth<HTMLDivElement>(340);
  const columns = width > 600 ? 240 : 150;
  const size = width / columns;
  const height = Math.ceil((TESTS / columns) * size);
  useEffect(() => {
    const c = canvas.current;
    const g = c?.getContext('2d');
    if (!c || !g) return;
    const scale = window.devicePixelRatio || 1;
    c.width = Math.round(width * scale);
    c.height = Math.round(height * scale);
    g.scale(scale, scale);
    // Disagreements last, and larger while they are rare, so that a single one can be seen.
    const rare = log.filter((x) => x === 'differ').length < 30;
    for (const pass of [false, true]) for (let i = 0; i < count; i++) {
      if ((log[i] === 'differ') !== pass) continue;
      const more = pass && rare ? 0.8 : 0;
      g.fillStyle = DOTS[log[i]];
      g.fillRect((i % columns) * size - more, Math.floor(i / columns) * size - more, size * 0.82 + 2 * more, size * 0.82 + 2 * more);
    }
  }, [log, count, width, height, columns, size]);
  return <div ref={box} className="rounded" style={{ background: INK.panel }}><canvas ref={canvas} role="img" aria-label={`${count} proofs tried, one dot each`} className="block w-full" style={{ height }} /></div>;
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
        <EveryTest log={report.log} count={report.tests} />
        <Key items={[[DOTS.refused, 'both refuse it'], [DOTS.accepted, 'both accept it: still a proof'], [DOTS.differ, 'they disagree'], ...(report.log.includes('gave up') ? [[DOTS['gave up'], 'stopped at the step limit'] as const] : [])]} />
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
