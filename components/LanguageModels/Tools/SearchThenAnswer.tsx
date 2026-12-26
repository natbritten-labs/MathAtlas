'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { note, question, type Person } from '@/lib/language-models/facts';
import { SearchIndex } from '@/lib/language-models/retrieval';
import { Board, Caption, Ink, ModelGate, TextField, probText, useSeen, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';
import { CHARS } from '../Training/charData';
import { STEPS, STOP, grade } from '../MadeUp/factsKit';

const N = 40;
const SHOWN = 4;
type Many = { outputs: number[][]; probs: number[][] };

/** The name with one letter missing, a different one for each person. */
const misspell = (name: string, i: number) => {
  const k = 1 + ((i * 5) % (name.length - 2));
  return name.slice(0, k) + name.slice(k + 1);
};

/**
 * Retrieval, end to end: a library of notes the model never read, a small search engine that ranks them against the
 * question, and the model answering from whatever the search put in front of it.
 */
export function SearchThenAnswer() {
  const lm = useLM('facts');
  const C = lm.info?.config.context ?? 96;
  const [ref, seen] = useSeen();
  const people = useMemo(() => ((lm.info?.meta as { people?: Person[] } | undefined)?.people ?? []).filter((p) => p.count === 0), [lm.info]);
  const texts = useMemo(() => people.map((p) => note(p.name, 'town', p.town).trim()), [people]);
  const index = useMemo(() => new SearchIndex(texts), [texts]);
  const [typed, setTyped] = useState<string | null>(null);
  const [next, setNext] = useState(1);
  const [k, setK] = useState(1);
  const name = CHARS.decode(CHARS.encode((typed ?? people[0]?.name ?? '').trim()));
  const hits = useMemo(() => (name ? index.search(name, SHOWN) : []), [index, name]);
  const build = (who: string, count: number) => {
    // Best note last, next to the question, where the window is sure to hold it.
    const found = index.search(who, count).reverse();
    return `\n${found.map((h) => `${texts[h.index]}\n`).join('')}${question(who, 'town')}`;
  };
  const text = name ? build(name, k) : '';
  const job = useJob<Many>(lm, text && people.length ? { kind: 'many', prompts: [CHARS.encode(text)], steps: STEPS, decoding: { temperature: 0 }, seed: 1, stop: STOP } : null, text, 150);
  const meant = people.find((p) => p.name.toLowerCase() === name.toLowerCase());
  const said = job.result && people.length ? grade([meant ?? people[0]], 'town', job.result.outputs, job.result.probs)[0] : null;

  const group = people.slice(0, N);
  const tests = [
    { label: 'no search', count: 0, spell: false },
    { label: 'search, name spelt right', count: 1, spell: false },
    { label: 'search, a letter missing', count: 1, spell: true },
  ];
  const all = useJob<Many>(
    lm,
    seen && group.length ? { kind: 'many', prompts: tests.flatMap((t) => group.map((p, i) => CHARS.encode(build(t.spell ? misspell(p.name, i) : p.name, t.count)))), steps: STEPS, decoding: { temperature: 0 }, seed: 1, stop: STOP } : null,
    'search',
    600,
    true,
  ).result;
  const scores = all ? tests.map((_, j) => grade(group, 'town', all.outputs.slice(j * N, (j + 1) * N), all.probs.slice(j * N, (j + 1) * N)).filter((x) => x.right).length) : null;

  const best = hits[0] ? people[hits[0].index] : null;
  const over = Math.max(0, text.length - 1 - C);
  const message = job.error
    ? `The model could not run: ${job.error}.`
    : !people.length
      ? 'Loading the library…'
      : !name
        ? 'Type a name, or press “Someone in the library”.'
        : !said
          ? 'Searching, then asking the model…'
          : k === 0
            ? `With nothing looked up the model says ${said.answer}, ${probText(said.confidence)} sure${meant ? said.right ? '. A lucky guess: it has never read about this person' : `. The library says ${meant.town}` : ''}.`
            : !hits.length
              ? `Nothing in the library looks like “${name}”, so the model has to guess, and says ${said.answer} all the same.`
              : meant
                ? said.right
                  ? `The search found the note about ${meant.name}, and the model read the answer off it. It had never seen this person before; the knowledge is in the library, not in the model.`
                  : `The search found the right note, but the model still says ${said.answer} and not ${meant.town}.${over ? ` The text is ${over} characters too long for the window.` : ''}`
                : `Nobody in the library is called exactly “${name}”. The nearest note is about ${best!.name}, and the model says ${said.answer}${said.answer === best!.town ? `, the town in that note, as if the two were the same person` : ''}. It does not check whether the note is about the right person.`;

  return (
    <DemoFrame>
      <ModelGate lm={lm} what="the village model">
        <Board boardRef={ref}>
          <Caption><Ink c={INK.text}>1. Search.</Ink> A library of {people.length} notes about people the model never read about, ranked by how many letter patterns they share with the name.</Caption>
          <div className="min-h-28 space-y-1">
            {hits.map((h, i) => (
              <div key={h.index} className="flex items-center gap-2 text-xs">
                <span className="min-w-0 flex-1 break-words font-mono" style={{ color: i < k ? INK.attention : INK.dim }}>{texts[h.index].replace(/^Note: /, '')}</span>
                <span className="relative h-2.5 w-16 shrink-0 overflow-hidden rounded-sm sm:w-40" style={{ background: INK.panel }}>
                  <span className="absolute inset-y-0 left-0" style={{ width: `${100 * Math.min(1, h.score)}%`, background: i < k ? INK.attention : INK.faint }} />
                </span>
                <span className="w-9 shrink-0 text-right font-mono tabular-nums" style={{ color: INK.dim }}>{h.score.toFixed(2)}</span>
              </div>
            ))}
            {!hits.length && <p className="text-xs" style={{ color: INK.dim }}>Nothing found.</p>}
          </div>
          <Caption><Ink c={INK.text}>2. Read and answer.</Ink> What the model is given, and what it writes:</Caption>
          <p className="min-h-24 whitespace-pre-wrap break-words rounded-md p-3 font-mono text-sm leading-relaxed" style={{ background: INK.panel }}>
            {name && (
              <>
                {over > 0 && <s style={{ color: INK.attention, opacity: 0.3 }}>{text.slice(1, 1 + over)}</s>}
                <span style={{ color: INK.attention }}>{text.slice(1 + over, text.length - question(name, 'town').length)}</span>
                <span style={{ color: INK.token }}>{question(name, 'town')}</span>{' '}
                <strong style={{ color: !said ? INK.dim : meant ? (said.right ? INK.right : INK.loss) : INK.predict }}>{said ? `${said.answer}.` : '…'}</strong>
              </>
            )}
          </p>
          <Caption>The same question about {N} people from the library. Right answers:</Caption>
          <div className="space-y-1.5">
            {tests.map((t, j) => (
              <div key={t.label} className="flex items-center gap-2 text-xs">
                <span className="w-40 shrink-0" style={{ color: INK.text }}>{t.label}</span>
                <span className="relative h-4 flex-1 overflow-hidden rounded-sm" style={{ background: INK.panel }}>
                  <span className="absolute inset-y-0 left-0" style={{ width: `${scores ? (100 * scores[j]) / N : 0}%`, background: INK.right }} />
                </span>
                <span className="w-16 shrink-0 text-right font-mono tabular-nums" style={{ color: INK.dim }}>{scores ? `${scores[j]} of ${N}` : '…'}</span>
              </div>
            ))}
          </div>
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="Whose town do you want to know? (stays on this device)" value={typed ?? people[0]?.name ?? ''} onChange={setTyped} maxLength={24} />
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setTyped(people[(next * 13) % people.length].name); setNext((n) => n + 1); }} disabled={!people.length}>Someone in the library</ActionButton>
          <ActionButton onClick={() => setTyped(misspell(name, next + 3))} disabled={name.length < 4}>Drop a letter</ActionButton>
          <ActionButton onClick={() => setTyped(name.split(' ')[0])} disabled={!name.includes(' ')}>First name only</ActionButton>
        </div>
        <OptionGroup aria-label="Notes to give the model" value={k} onValueChange={setK} options={[{ value: 0, label: 'No notes' }, { value: 1, label: 'Best note' }, { value: 2, label: 'Best two' }]} />
        <Settled lm={lm}>
          <DemoCallout>{message}</DemoCallout>
        </Settled>
        <DemoNote>
          Looking something up and putting it in front of the question is called retrieval-augmented generation (Patrick Lewis and colleagues, 2020). Large systems usually compare vectors of meaning, as in Meaning as Direction, and often
          ordinary word search as well. Either way the model can only use what the search hands it, and everything handed over takes up room in the window.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
