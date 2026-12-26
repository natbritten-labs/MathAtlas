'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { compute, FAULT, readCall, readNumber, readQuestion, sumQuestion, type Calculator, type Call } from '@/lib/language-models/tools';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Board, Caption, Key, ModelGate, TextField, useSeen } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useLM } from '../shared/useLM';
import { CHARS } from '../Training/charData';
import { converse, type Line } from './toolKit';

const N = 40;
const MODES: readonly { value: Calculator; label: string }[] = [
  { value: 'working', label: 'Calculator connected' },
  { value: 'broken', label: 'Broken calculator' },
  { value: 'none', label: 'No calculator' },
];
const EXAMPLES = ['What is 86 times 731?', 'What is 348 plus 97?', 'What day comes after Friday?', 'What is 2026 plus 1?'];
const COLOUR: Record<Line['by'], string> = { reader: INK.text, model: INK.predict, program: INK.right };

/**
 * A model that is poor at sums but has learned to ask. It writes a CALL line, a program answers with a RESULT line,
 * and the model reads the result. Take the program away and the model writes a result of its own.
 */
export function CalculatorOnCall() {
  const lm = useLM('tool');
  const { run } = lm;
  const ready = lm.status === 'ready';
  const [ref, seen] = useSeen();
  const [text, setText] = useState(EXAMPLES[0]);
  const [mode, setMode] = useState<Calculator>('working');
  const [talk, setTalk] = useState<{ key: string; lines: Line[] } | null>(null);
  const [scores, setScores] = useState<Partial<Record<Calculator, [plus: number, times: number]>>>({});
  const [error, setError] = useState<string | null>(null);
  const question = CHARS.decode(CHARS.encode(text.trim()));
  const key = `${mode}|${question}`;

  useEffect(() => {
    if (!ready || !question) return;
    let live = true;
    const timer = setTimeout(() => {
      converse(run, [`Q: ${question}`], mode).then(
        ([lines]) => live && setTalk({ key, lines }),
        (e: Error) => live && setError(e.message),
      );
    }, 200);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [ready, run, question, mode, key]);

  // The same forty sums put to the model each way, once the demo is near the screen.
  const sums = useMemo<Call[]>(() => {
    const r = makeRandom(12);
    return Array.from({ length: N }, (_, i) => ({ tool: i % 2 ? 'times' : 'add', x: 100 + Math.floor(900 * r()), y: 100 + Math.floor(900 * r()) }));
  }, []);
  useEffect(() => {
    if (!ready || !seen) return;
    let live = true;
    (async () => {
      for (const { value } of MODES) {
        const talks = await converse(run, sums.map(sumQuestion), value);
        if (!live) return;
        const right = (tool: Call['tool']) => talks.filter((t, i) => sums[i].tool === tool && readNumber(t[t.length - 1].text) === compute(sums[i])).length;
        const pair: [number, number] = [right('add'), right('times')];
        setScores((s) => ({ ...s, [value]: pair }));
      }
    })().catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [ready, seen, run, sums]);

  const lines = question && talk?.key === key ? talk.lines : null;
  const asked = readQuestion(question);
  const callLine = lines?.find((l) => l.by === 'model' && l.text.startsWith('CALL'));
  const call = callLine ? readCall(callLine.text) : null;
  const answer = lines ? readNumber(lines[lines.length - 1].text) : null;
  const same = asked && call && asked.tool === call.tool && asked.x === call.x && asked.y === call.y;
  const right = asked && answer === compute(asked);

  const message = error
    ? `The model could not run: ${error}.`
    : !question
      ? 'Type a question, or press an example.'
      : !lines
        ? 'Asking the model…'
        : !asked
          ? /^what day comes after (mon|tues|wednes|thurs|fri|satur|sun)day\s*\??$/i.test(question)
            ? callLine
              ? 'It reached for the calculator, which is no help with days.'
              : 'No call this time. Training taught it which questions need the calculator and which it can answer itself, and it writes the day directly.'
            : `This model has only ever seen two kinds of question: “What is 12 plus 34?” (or times), and “What day comes after Monday?”. Anything else gets the nearest thing it knows${callLine ? ', here a sum nobody asked for' : ''}.`
          : !call
            ? 'It did not write a call the calculator can read, so no sum was done.'
            : !same
              ? `The model misread the question: it was asked for ${asked.x} ${asked.tool === 'add' ? 'plus' : 'times'} ${asked.y} and called ${call.tool} ${call.x} ${call.y}. ${mode === 'working' ? 'The calculator did exactly what it was told, so the answer is wrong all the same.' : 'Nothing after that can come out right.'} ${Math.max(asked.x, asked.y) > 999 ? 'It never saw numbers of more than three digits in training.' : ''}`
              : mode === 'none'
                ? right
                  ? 'Nobody answered the call, so the model wrote the RESULT line itself, and this time it is right. Reading thousands of worked additions taught it some of them; multiplication it never got.'
                  : `Nobody answered the call, so the model wrote the RESULT line itself: a made-up number in the right place, copied into the answer as if it had been looked up. The true answer is ${compute(asked).toLocaleString('en-US')}.`
                : mode === 'broken'
                  ? `The calculator is ${FAULT} out, and the model passes the wrong number on without a murmur. ${right ? '' : `The true answer is ${compute(asked).toLocaleString('en-US')}.`} It learned to read the result, not to doubt it.`
                  : right
                    ? 'The model does not do the sum here. It works out which tool to call and what to give it, stops, and copies the result it is handed.'
                    : `The calculator was right, but the model copied the result wrongly. The true answer is ${compute(asked).toLocaleString('en-US')}.`;

  return (
    <DemoFrame>
      <ModelGate lm={lm} what="the calculator model">
        <Board boardRef={ref}>
          <Caption>The whole conversation, line by line. The colour shows who wrote each line.</Caption>
          <div className="min-h-32 space-y-1.5 rounded-md p-3 font-mono text-sm" style={{ background: INK.panel }} aria-live="polite">
            {(lines ?? (question ? [{ by: 'reader' as const, text: `Q: ${question}` }] : [])).map((l, i) => (
              <div key={i} className="break-words border-l-2 pl-2" style={{ borderColor: COLOUR[l.by], color: COLOUR[l.by] }}>
                {l.text || '(an empty line)'}
              </div>
            ))}
            {question && !lines && <div style={{ color: INK.dim }}>…</div>}
          </div>
          <Key items={[[INK.text, 'you'], [INK.predict, 'the model'], [INK.right, 'the calculator program']]} />
          <Caption>The same {N / 2} additions and {N / 2} multiplications of three-digit numbers, put to the model each way. Right answers:</Caption>
          <div className="space-y-2.5">
            {MODES.map(({ value, label }) => {
              const s = scores[value];
              return (
                <div key={value} className="text-xs">
                  <span style={{ color: value === mode ? INK.picked : INK.text }}>{label}</span>
                  {(['plus', 'times'] as const).map((op, j) => (
                    <div key={op} className="mt-1 flex items-center gap-2">
                      <span className="w-10 shrink-0" style={{ color: INK.dim }}>{op}</span>
                      <span className="relative h-3 flex-1 overflow-hidden rounded-sm" style={{ background: INK.panel }}>
                        <span className="absolute inset-y-0 left-0" style={{ width: `${s ? (100 * s[j]) / (N / 2) : 0}%`, background: INK.right }} />
                      </span>
                      <span className="w-16 shrink-0 text-right font-mono tabular-nums" style={{ color: INK.dim }}>{s ? `${s[j]} of ${N / 2}` : '…'}</span>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </Board>
      </ModelGate>
      <DemoControls>
        <TextField label="Your question (stays on this device)" value={text} onChange={setText} maxLength={48} />
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((e) => (
            <ActionButton key={e} onClick={() => setText(e)} disabled={text === e}>{e}</ActionButton>
          ))}
        </div>
        <OptionGroup aria-label="Calculator" value={mode} onValueChange={setMode} options={MODES} />
        <DemoCallout>{message}</DemoCallout>
        <DemoNote>
          We trained this small model for this page on worked examples of sums and days, with sums of up to three digits. In a tenth of the examples the result line held an arbitrary number, so that it would learn to use the result and not guess it. The models behind assistants
          choose among many tools and are trained to notice some bad results; this one shows only the mechanism, which is the same: the model writes a request as text, and an ordinary program carries it out.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
