'use client';

import React, { useMemo, useState } from 'react';
import { DemoCallout, DemoControls, DemoFrame, DemoNote } from '@/components/shared/DemoControls';
import { note, type Person } from '@/lib/language-models/facts';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Board, Caption, ModelGate, TextField, probText, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';
import { CHARS } from '../Training/charData';
import { STEPS, STOP, ask, grade } from './factsKit';

const N = 20;
type Condition = 'none' | 'right' | 'wrong' | 'other' | 'both';
const CONDITIONS: { value: Condition; label: string }[] = [
  { value: 'none', label: 'no note' },
  { value: 'right', label: 'a correct note' },
  { value: 'wrong', label: 'a wrong note' },
  { value: 'other', label: 'a note about someone else' },
  { value: 'both', label: 'the correct note and one about someone else' },
];

/**
 * Retrieval in miniature: put a note in front of the question, as a search engine or document store would, and the
 * same model answers about people it never learned. It also believes whatever the note says.
 */
export function LookItUp() {
  const lm = useLM('facts');
  const meta = lm.info?.meta as { people?: Person[]; towns?: string[] } | undefined;
  const unseen = useMemo(() => (meta?.people ?? []).filter((p) => p.count === 0).slice(0, N), [meta]);
  const towns = useMemo(() => meta?.towns ?? [], [meta]);
  const prompts = useMemo(() => {
    if (!unseen.length || !towns.length) return [];
    const r = makeRandom(4);
    return CONDITIONS.flatMap(({ value }) =>
      unseen.map((p, i) => {
        const other = unseen[(i + 7) % unseen.length];
        const wrongTown = towns.filter((t) => t !== p.town)[Math.floor(r() * (towns.length - 1))];
        const notes =
          value === 'none' ? '' : value === 'right' ? note(p.name, 'town', p.town) : value === 'wrong' ? note(p.name, 'town', wrongTown) : value === 'other' ? note(other.name, 'town', other.town) : note(other.name, 'town', other.town) + note(p.name, 'town', p.town);
        return { p, wrongTown, prompt: ask(notes, p.name, 'town') };
      }),
    );
  }, [unseen, towns]);
  const { result } = useJob<{ outputs: number[][]; probs: number[][] }>(lm, prompts.length ? { kind: 'many', prompts: prompts.map((x) => x.prompt), steps: STEPS, decoding: { temperature: 0 }, seed: 1, stop: STOP } : null, 'lookup', 50);
  const graded = useMemo(() => (result ? grade(prompts.map((x) => x.p), 'town', result.outputs, result.probs) : []), [result, prompts]);
  const rows = CONDITIONS.map((c, ci) => {
    const xs = graded.slice(ci * N, (ci + 1) * N);
    const follows = xs.filter((x, i) => x.answer === prompts[ci * N + i]?.wrongTown).length;
    return { ...c, acc: xs.filter((x) => x.right).length / N, conf: xs.reduce((s, x) => s + x.confidence, 0) / N, follows };
  });

  const [name, setName] = useState('');
  const person = unseen[0];
  const [noteText, setNoteText] = useState('');
  const shownNote = noteText || (person ? note(person.name, 'town', person.town).trim() : '');
  const own = useMemo(() => (person ? CHARS.encode(`\n${shownNote}\n`).concat(ask('', name || person.name, 'town').slice(1)) : []), [person, shownNote, name]);
  const mine = useJob<{ outputs: number[][]; probs: number[][] }>(lm, own.length ? { kind: 'many', prompts: [own], steps: STEPS, decoding: { temperature: 0 }, seed: 1, stop: STOP } : null, CHARS.decode(own), 200).result;
  const mineGraded = mine && person ? grade([person], 'town', mine.outputs, mine.probs)[0] : null;
  const r = (v: Condition) => rows.find((x) => x.value === v)!;

  return (
    <DemoFrame>
      <ModelGate lm={lm} what="the village model">
        <Board>
          <Caption>Where does each of {N} people the model never read about live? Asked with different notes placed before the question.</Caption>
          <table className="w-full text-xs" style={{ color: INK.text }}>
            <thead style={{ color: INK.dim }}>
              <tr>
                <th className="py-1 text-left font-normal">before the question</th>
                <th className="py-1 text-right font-normal">right</th>
                <th className="py-1 text-right font-normal">confidence</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.value} className="border-t" style={{ borderColor: INK.grid }}>
                  <td className="py-1">{x.label}{x.value === 'wrong' && result ? <span style={{ color: INK.loss }}> (repeats the wrong town {x.follows} of {N} times)</span> : null}</td>
                  <td className="py-1 text-right font-mono tabular-nums" style={{ color: x.acc > 0.5 ? INK.right : INK.loss }}>{result ? `${Math.round(100 * x.acc)}%` : '…'}</td>
                  <td className="py-1 text-right font-mono tabular-nums" style={{ color: INK.predict }}>{result ? `${Math.round(100 * x.conf)}%` : '…'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Caption>Your own note, then the question:</Caption>
          <div className="rounded-md p-2 font-mono text-xs" style={{ background: INK.panel }}>
            <div style={{ color: INK.attention }}>{shownNote}</div>
            <div style={{ color: INK.token }}>Q: Where does {name || person?.name} live?</div>
            <div style={{ color: INK.text }}>A: {mineGraded ? `${mineGraded.answer}.` : '…'} <span style={{ color: INK.dim }}>{mineGraded ? `(confidence ${probText(mineGraded.confidence)})` : ''}</span></div>
          </div>
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="Your note (stays on this device)" value={shownNote} onChange={setNoteText} maxLength={120} />
        <TextField label="Who to ask about" value={name || person?.name || ''} onChange={setName} maxLength={40} />
        <Settled lm={lm}>
          <DemoCallout>
            {!result
              ? 'Asking the village model…'
              : `With no note the model guesses and is right ${Math.round(100 * r('none').acc)}% of the time. With the correct note in front of the question it is right ${Math.round(100 * r('right').acc)}%, and with the correct note beside one about someone else, ${Math.round(100 * r('both').acc)}%. Given a wrong note it repeats the wrong town ${r('wrong').follows} times out of ${N}: it trusts what it reads, so retrieval is only as good as the documents it finds.`}
          </DemoCallout>
        </Settled>
        <DemoNote>
          This model learned to answer from notes on thousands of practice examples about other people. Systems that search documents and put the results before the question, retrieval-augmented generation (Patrick Lewis and colleagues,
          2020), work on the same principle at a vastly larger scale, and inherit the same weakness: a wrong or planted document produces a confident wrong answer.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
