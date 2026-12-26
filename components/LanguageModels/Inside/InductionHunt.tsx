'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, LabeledSlider } from '@/components/shared/DemoControls';
import type { Wire } from '@/lib/language-models/model';
import { makeRandom } from '@/lib/quantum-mechanics/random';
import { Axes, Board, Caption, Ink, Key, ModelGate, PixelSvg, TokenStrip, bits, linear, pathThrough, plain, probText, Settled } from '../shared/Kit';
import { INK } from '../shared/palette';
import { useJob, useLM } from '../shared/useLM';

interface HeadsResult {
  ids: number[];
  n: number;
  shift: number;
  prev: Float32Array;
  induction: Float32Array;
  duplicate: Float32Array;
  first: number;
  second: number;
  firstOff: Float32Array;
  secondOff: Float32Array;
}
interface Trace {
  attention: Float32Array;
  loss: Float32Array;
  lensIds: Int32Array;
  lensProbs: Float32Array;
}
interface LogRow {
  step: number;
  firstCopy: number;
  secondCopy: number;
}
type Input = Wire['input'];

const GAP = 3;
const TOP = 1;
const WIRES: readonly { input: Input; name: string; job: string }[] = [
  { input: 'q', name: 'queries', job: 'what a word looks for' },
  { input: 'k', name: 'keys', job: 'what a word is found by' },
  { input: 'v', name: 'values', job: 'what a word hands over' },
];
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/**
 * The copying model reads random words, a short gap, then the same words again. The reader follows one word through
 * the two steps of the induction circuit, then takes the circuit apart: any head can be switched off, and the wires
 * from layer 1 to layer 2's queries, keys and values can be cut one kind at a time.
 */
export function InductionHunt() {
  const lm = useLM('copy');
  const tok = lm.tokenizer;
  const L = lm.info?.config.layers ?? 2;
  const H = lm.info?.config.heads ?? 2;
  const words = useMemo(() => (lm.info?.meta.words as number[] | undefined) ?? [], [lm.info]);
  const log = useMemo(() => (lm.info?.meta.log as LogRow[] | undefined) ?? [], [lm.info]);
  const [seed, setSeed] = useState(3);
  const [length, setLength] = useState(8);
  const [step, setStep] = useState(3);
  const [off, setOff] = useState<number[]>([]);
  const [cut, setCut] = useState<Input[]>([]);
  const { run, gap } = useMemo(() => {
    if (!words.length) return { run: [], gap: [] };
    // Different words, so that each word of the repeat has exactly one earlier copy.
    const r = makeRandom(seed * 7919 + length);
    const pool = [...words];
    const draw = () => pool.splice(Math.floor(r() * pool.length), 1)[0];
    return { run: Array.from({ length }, draw), gap: Array.from({ length: GAP }, draw) };
  }, [seed, length, words]);
  const n = run.length;
  const shift = n + GAP;
  const ids = useMemo(() => [...run, ...gap, ...run], [run, gap]);
  const T = ids.length;
  const seq = ids.join(',');
  const heads = useJob<HeadsResult>(lm, n ? { kind: 'heads', run, gap } : null, seq, 60).result;
  const wires = useMemo<Wire[]>(
    () => cut.flatMap((input) => Array.from({ length: H * H }, (_, i) => ({ from: Math.floor(i / H), to: H + (i % H), input }))),
    [cut, H],
  );
  const job = useJob<Trace>(lm, n ? { kind: 'trace', ids, ablate: off, cut: wires, top: TOP } : null, `${seq}|${[...off].sort().join()}|${[...cut].sort().join()}`, 60);
  const now = job.result && job.result.attention.length === L * H * T * T ? job.result : null;
  const ready = now && heads && heads.ids.length === T ? heads : null;

  // The word in hand is in the repeat; its next word is what the model should predict.
  const i = Math.min(step, n - 2);
  const at = shift + i;
  const look = (l: number, from: number, to: number) => {
    if (!now) return 0;
    let s = 0;
    let k = 0;
    for (let h = 0; h < H; h++) {
      if (off.includes(l * H + h)) continue;
      s += now.attention[((l * H + h) * T + from) * T + to];
      k++;
    }
    return k ? s / k : 0;
  };
  // Where layer 2 looks hardest from the word in hand, and where layer 1 looked when that word was read.
  const found = now ? Array.from({ length: at + 1 }, (_, s) => s).reduce((b, s) => (look(1, at, s) > look(1, at, b) ? s : b), 0) : i + 1;
  const mark = Math.max(1, found);
  const word = (id: number | undefined) => (tok && id !== undefined ? plain(tok.text(id)).trim() : '…');
  const guess = now ? now.lensIds[(L * T + at) * TOP] : undefined;
  const guessP = now ? now.lensProbs[(L * T + at) * TOP] : 0;
  const right = guess === ids[at + 1];

  const mean = (a: number, b: number) => {
    if (!now) return NaN;
    let s = 0;
    for (let t = a; t < b; t++) s += now.loss[t];
    return bits(s / (b - a));
  };
  const firstNow = mean(0, n - 1);
  const repeatNow = mean(shift, T - 1);
  const blind = Math.log2(words.length || 64);
  const advantage = ready ? bits(ready.first - ready.second) : NaN;
  const damage = ready ? (repeatNow - bits(ready.second)) / Math.max(0.1, advantage) : 0;
  const changed = off.length + cut.length > 0;
  const toggle = <V,>(set: React.Dispatch<React.SetStateAction<V[]>>, v: V) => set((o) => (o.includes(v) ? o.filter((x) => x !== v) : [...o, v]));
  const headName = (k: number) => `layer ${Math.floor(k / H) + 1} head ${(k % H) + 1}`;
  const learnt = log.find((row) => row.firstCopy - row.secondCopy > Math.LN2);

  const headButton = (k: number) => {
    const isOff = off.includes(k);
    const early = k < H;
    const share = ready ? (early ? ready.prev[k] : ready.induction[k]) : 0;
    const what = early ? 'on the word before' : 'on the word after the earlier copy';
    return (
      <button
        key={k}
        type="button"
        onClick={() => toggle(setOff, k)}
        aria-pressed={isOff}
        aria-label={`${headName(k)}: ${Math.round(100 * share)}% of its attention ${what}. ${isOff ? 'Off; press to switch on.' : 'Press to switch off.'}`}
        className="min-h-11 flex-1 rounded-md border px-2 py-1.5 text-left text-xs leading-tight focus-visible:outline-2 focus-visible:outline-yellow-300"
        style={{ borderColor: isOff ? INK.loss : early ? INK.attention : INK.stream, borderStyle: isOff ? 'dashed' : 'solid', background: isOff ? 'transparent' : INK.panel, color: isOff ? INK.loss : INK.text }}
      >
        <span className="block font-semibold">{headName(k)}{isOff ? ' (off)' : ''}</span>
        <span className="block text-[11px]" style={{ color: INK.dim }}>{ready ? `${Math.round(100 * share)}% ${what}` : '…'}</span>
      </button>
    );
  };

  const changes = [...[...off].sort().map((k) => `${headName(k)} off`), ...WIRES.filter((w) => cut.includes(w.input)).map((w) => `the ${w.name} wire cut`)];
  const story = !ready
    ? ''
    : !changed
      ? `Layer 1 marked every word with the word before it. So when the model reads “${word(ids[at])}” again, layer 2 can look for the word marked “${word(ids[at])}”, finds “${word(ids[found])}”${found === i + 1 ? '' : ' (not the right place this time)'}, and predicts ${right ? 'it' : `“${word(guess)}”`}, at ${probText(guessP)}. Now break it: cut a wire, or switch off a head.`
      : damage > 0.8
        ? `With ${list(changes)}, the copying is gone: ${repeatNow.toFixed(1)} bits per word on the repeat, against ${bits(ready.second).toFixed(1)} with everything working and ${blind.toFixed(0)} for a blind guess${repeatNow > blind + 0.5 ? '. That is worse than guessing: the model is now confident of the wrong words' : ''}.${cut.length === 1 && cut[0] === 'k' && !off.length ? ' Every head still runs. All that is missing is layer 1’s mark on the words layer 2 searches, so layer 2 has nothing to find. This is the wire that makes the two layers one circuit.' : ''}`
        : damage > 0.25
          ? `With ${list(changes)}, the copying is damaged but not gone: ${repeatNow.toFixed(1)} bits per word on the repeat, against ${bits(ready.second).toFixed(1)} before. ${off.some((k) => k >= H) && off.length === 1 ? 'The other layer 2 head does the same job and covers part of the loss.' : 'Something the circuit uses is missing, but the main route still works.'}`
          : `With ${list(changes)}, the copying hardly notices: ${repeatNow.toFixed(1)} bits per word on the repeat, against ${bits(ready.second).toFixed(1)} before.${cut.length ? ' This is not the wire the trick depends on.' : ' Either this part does something else, or another part covers for it.'}`;

  return (
    <DemoFrame>
      <ModelGate lm={lm} what="the copying model">
        <Board>
          <Caption>
            {n} random words, {GAP} others, then the same {n} again. Press a word of the repeat to stop there: what does the model expect next, and how does it know?
          </Caption>
          {tok && (
            <>
              <div>
                <p className="mb-1 text-xs">
                  <Ink c={INK.stream}>Layer 2</Ink> at “<Ink c={INK.picked}>{word(ids[at])}</Ink>” looks at the <Ink c={INK.stream}>purple</Ink> words:
                </p>
                <TokenStrip
                  size="sm"
                  tokens={ids.map((id) => ` ${word(id)}`)}
                  picked={at}
                  onPick={(t) => setStep(Math.max(0, Math.min(n - 2, t >= shift ? t - shift : t)))}
                  fill={(t) => (t > at ? 'rgba(148,163,184,0.07)' : `rgba(167, 139, 250, ${(0.08 + 0.9 * look(1, at, t)).toFixed(3)})`)}
                  label="The words; press one of the repeat to stop there"
                />
              </div>
              <div>
                <p className="mb-1 text-xs">
                  <Ink c={INK.attention}>Layer 1</Ink>, when it read “<Ink c={INK.stream}>{word(ids[mark])}</Ink>”, looked at the <Ink c={INK.attention}>amber</Ink> words:
                </p>
                <TokenStrip size="sm" tokens={ids.slice(0, mark + 1).map((id) => ` ${word(id)}`)} fill={(t) => `rgba(251, 191, 36, ${(0.06 + 0.8 * look(0, mark, t)).toFixed(3)})`} label={`Where layer 1 looked at ${word(ids[mark])}`} />
              </div>
              <p className="text-sm">
                Next word expected:{' '}
                <strong style={{ color: right ? INK.right : INK.loss }}>{word(guess)}</strong> <span style={{ color: INK.dim }}>({now ? probText(guessP) : '…'}); the text says “{word(ids[at + 1])}”.</span>
              </p>
            </>
          )}
          <Caption>The wiring. Press a head to switch it off, or a wire to cut it.</Caption>
          <div className="mx-auto max-w-xl">
            <div className="flex gap-2">{Array.from({ length: H }, (_, h) => headButton(h))}</div>
            <div className="grid grid-cols-3 gap-2 px-2">
              {WIRES.map(({ input, name, job: does }) => {
                const isCut = cut.includes(input);
                const line = <span aria-hidden className="mx-auto block h-4 w-0" style={{ borderLeft: `${isCut ? 2 : 4}px ${isCut ? 'dotted' : 'solid'} ${isCut ? INK.loss : INK.stream}` }} />;
                return (
                  <div key={input}>
                    {line}
                    <button
                      type="button"
                      onClick={() => toggle(setCut, input)}
                      aria-pressed={isCut}
                      aria-label={`The ${name} wire from layer 1 to layer 2: ${does}. ${isCut ? 'Cut; press to join it.' : 'Press to cut it.'}`}
                      className="min-h-11 w-full rounded-md border px-1 py-1.5 text-center text-xs leading-tight focus-visible:outline-2 focus-visible:outline-yellow-300"
                      style={{ borderColor: isCut ? INK.loss : INK.faint, borderStyle: isCut ? 'dashed' : 'solid', color: isCut ? INK.loss : INK.text }}
                    >
                      <span className="block font-semibold">{name}{isCut ? ' (cut)' : ''}</span>
                      <span className="block text-[11px]" style={{ color: INK.dim }}>{does}</span>
                    </button>
                    {line}
                  </div>
                );
              })}
            </div>
            <div className="flex gap-2">{Array.from({ length: H }, (_, h) => headButton(H + h))}</div>
          </div>
          <PixelSvg height={150} label={`Surprise at each word: about ${firstNow.toFixed(1)} bits per word on the first run and ${repeatNow.toFixed(1)} on the repeat.`}>
            {(w, h) => {
              const bx = { left: 30, right: w - 8, top: 24, bottom: h - 20 };
              const max = 12;
              const x = linear(1, Math.max(2, T), bx.left, bx.right);
              const y = linear(0, max, bx.bottom, bx.top);
              const bw = Math.max(1, x(2) - x(1) - 2);
              return (
                <>
                  <Axes box={bx} x={x} y={y} xTicks={[]} yTicks={[0, 6, 12]} yLabel="surprise at each word (bits)" />
                  <line x1={bx.left} x2={bx.right} y1={y(blind)} y2={y(blind)} stroke={INK.text} strokeDasharray="4 3" opacity={0.6} />
                  {now &&
                    ids.slice(1).map((_, t) => {
                      const v = Math.min(max, bits(now.loss[t]));
                      return <rect key={t} x={x(t + 1) + 1} width={bw} y={y(v)} height={Math.max(0.5, bx.bottom - y(v))} fill={t === at ? INK.picked : t + 1 > shift ? INK.predict : t + 1 >= n ? INK.faint : INK.token} />;
                    })}
                  <text x={bx.right} y={h - 5} fontSize={11} fill={INK.dim} textAnchor="end">word in the sequence →</text>
                </>
              );
            }}
          </PixelSvg>
          <Key items={[[INK.token, 'first run'], [INK.faint, 'words between'], [INK.predict, 'the repeat'], [INK.picked, 'the word you stopped before'], [INK.text, `dashes: a blind guess, ${blind.toFixed(0)} bits`]]} />
        </Board>
      </ModelGate>
      <DemoControls>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => { setOff([]); setCut([]); }} disabled={!changed}>Repair everything</ActionButton>
          <ActionButton onClick={() => setSeed((s) => s + 1)}>New random words</ActionButton>
        </div>
        <LabeledSlider label="Words in the run" value={length} min={4} max={16} step={1} onValueChange={setLength} />
        <Settled lm={lm}>
          <DemoCallout>{job.error ? `The model could not run: ${job.error}.` : !ready ? 'Reading the words…' : story}</DemoCallout>
        </Settled>
        {log.length > 1 && (
            <PixelSvg height={150} label={learnt ? `During training the repeat became easier than the first run at about step ${learnt.step}.` : 'Training history of the copying model.'}>
              {(w, h) => {
                const bx = { left: 30, right: w - 24, top: 24, bottom: h - 34 };
                const last = log[log.length - 1].step;
                const x = linear(0, last, bx.left, bx.right);
                const y = linear(0, 8, bx.bottom, bx.top);
                const line = (key: 'firstCopy' | 'secondCopy') => pathThrough(log.map((r) => [x(r.step), y(Math.min(8, bits(r[key])))]));
                return (
                  <>
                    <rect width={w} height={h} rx={6} fill={INK.background} />
                    <Axes box={bx} x={x} y={y} xTicks={[0, Math.round(last / 2), last]} yTicks={[0, 4, 8]} yLabel="surprise during training (bits per word)" xLabel="training step" formatX={(v) => v.toLocaleString('en-US')} />
                    <path d={line('firstCopy')} fill="none" stroke={INK.token} strokeWidth={2} />
                    <path d={line('secondCopy')} fill="none" stroke={INK.right} strokeWidth={2} />
                    <text x={bx.right} y={y(6) - 6} fontSize={11} fill={INK.token} textAnchor="end">first run</text>
                    <text x={bx.right} y={y(0.3) - 8} fontSize={11} fill={INK.right} textAnchor="end">repeat</text>
                  </>
                );
              }}
            </PixelSvg>
        )}
        <DemoNote>
          We trained this model for this page, two layers of two heads, on nothing but runs of random words that come round again and again{learnt ? `. Copying appeared suddenly, at about step ${learnt.step.toLocaleString('en-US')}` : ''}. The pair of steps it learned is
          the <em>induction head</em> circuit Catherine Olsson and colleagues at Anthropic (2022) found in models of ordinary text. Cutting a wire gives layer 2 the stream as it would be if layer 1’s heads wrote only their average, which
          removes what they say about each word; a head switched off writes zeros. Percentages are for these words: in the first run for layer 1, in the repeat for layer 2.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
