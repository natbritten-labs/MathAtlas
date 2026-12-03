'use client';

import React, { useDeferredValue, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { toHex, xorBytes } from '@/lib/crypto/bytes';
import {
  PAD_SENTENCES,
  SPACE,
  createTwoTimeAttack,
  padEncrypt,
  symbolChar,
  symbolsToBytes,
  toSymbols,
  twoTimeAccuracy,
} from '@/lib/crypto/pad';
import { freshSeed, randomBytes, randomInt, seededRng } from '@/lib/crypto/random';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { EveSees, SymbolColumn, hex2, type Cell } from './shared';

/**
 * The automatic two-time pad attack. Two messages are encrypted with the same random byte pad; Eve
 * XORs the ciphertexts, the pad cancels, and a beam search scored by a character model of English
 * (`createTwoTimeAttack`) reads both messages off c₁ ⊕ c₂ left to right. Each column shows the leading
 * hypothesis and how much of the beam agrees with it; tap a column for the alternatives.
 */

const INPUT_LIMIT = 100;
/** Picks a default pair the attack reads well but not perfectly (about 94% of characters). */
const DEFAULT_PAIR_SEED = 17;
const DEFAULT_PAD_SEED = 7;
const DIM_BELOW = 0.6;

type Source = 'sample' | 'typed';

function pickPair(seed: number): [string, string] {
  const rng = seededRng(seed);
  const i = randomInt(rng, PAD_SENTENCES.length);
  const j = (i + 1 + randomInt(rng, PAD_SENTENCES.length - 1)) % PAD_SENTENCES.length;
  return [PAD_SENTENCES[i], PAD_SENTENCES[j]];
}

const show = (s: number) => (s === SPACE ? '␣' : s === 255 ? '?' : symbolChar(s));

export function AttackPanel() {
  const [source, setSource] = useState<Source>('sample');
  const [pairSeed, setPairSeed] = useState(DEFAULT_PAIR_SEED);
  const [padSeed, setPadSeed] = useState(DEFAULT_PAD_SEED);
  const [typed1, setTyped1] = useState('Meet me by the river at nine and bring the letters');
  const [typed2, setTyped2] = useState('The money is hidden under the floor of the old barn');
  const deferred1 = useDeferredValue(typed1);
  const deferred2 = useDeferredValue(typed2);
  const [beamWidth, setBeamWidth] = useState(200);
  const [speed, setSpeed] = useState(8);
  const [running, setRunning] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [reveal, setReveal] = useState(false);
  const [, setTick] = useState(0);
  const carry = useRef(0);

  const texts = useMemo<[string, string]>(() => (source === 'sample' ? pickPair(pairSeed) : [deferred1, deferred2]), [source, pairSeed, deferred1, deferred2]);
  const data = useMemo(() => {
    const s1 = toSymbols(texts[0]);
    const s2 = toSymbols(texts[1]);
    const n = Math.min(s1.length, s2.length);
    const m1 = s1.slice(0, n);
    const m2 = s2.slice(0, n);
    const pad = randomBytes(seededRng(padSeed), n);
    const c1 = padEncrypt(symbolsToBytes(m1), pad, 'bytes')!;
    const c2 = padEncrypt(symbolsToBytes(m2), pad, 'bytes')!;
    return { m1, m2, c1, c2, x: xorBytes(c1, c2), n, lost: Math.max(s1.length, s2.length) - n };
  }, [texts, padSeed]);

  // A fresh attack whenever the ciphertexts or the beam width change (or on Reset, via `run`).
  const [run, setRun] = useState(0);
  const attack = useMemo(() => createTwoTimeAttack(data.x, beamWidth), [data, beamWidth, run]); // eslint-disable-line react-hooks/exhaustive-deps

  const restart = () => {
    setRunning(false);
    setSelected(null);
    setReveal(false);
    carry.current = 0;
    setRun((r) => r + 1);
  };

  useAnimationLoop((dt) => {
    carry.current += dt * speed;
    const k = Math.floor(carry.current);
    if (k > 0) {
      carry.current -= k;
      attack.step(k);
      setTick((t) => (t + 1) % 1_000_000);
    }
    if (attack.done) setRunning(false);
  }, running && !attack.done);

  const reading = attack.reading();
  const pos = attack.position;
  const n = data.n;
  const done = attack.done && n > 0;
  const accuracy = done ? twoTimeAccuracy(reading.first, reading.second, data.m1, data.m2) : null;
  const shownAt = selected !== null && selected < pos ? selected : pos > 0 ? pos - 1 : null;
  const alternatives = shownAt !== null ? attack.alternatives(shownAt, 6) : [];
  const confident = reading.confidence.reduce((s, c) => s + (c >= DIM_BELOW ? 1 : 0), 0);

  // When revealed, the true messages are shown in the order that matches the guesses best.
  const t1 = accuracy?.swapped ? data.m2 : data.m1;
  const t2 = accuracy?.swapped ? data.m1 : data.m2;

  const columns = useMemo(() => {
    const out: React.ReactNode[] = [];
    const names: Cell[] = [
      { text: <>c<sub>1</sub> ⊕ c<sub>2</sub></>, colour: INK.attack },
      { text: 'message A?', colour: INK.attack },
      { text: 'message B?', colour: INK.attack },
      { text: 'agreement', colour: INK.muted },
    ];
    if (reveal && done) names.push({ text: 'true A', colour: INK.plain }, { text: 'true B', colour: INK.plain });
    out.push(<SymbolColumn key="names" names cells={names} />);
    for (let i = 0; i < n; i++) {
      const known = i < pos;
      const conf = known ? reading.confidence[i] : 0;
      const g1 = known ? reading.first[i] : -1;
      const g2 = known ? reading.second[i] : -1;
      const right = (g1 === data.m1[i] && g2 === data.m2[i]) || (g1 === data.m2[i] && g2 === data.m1[i]);
      const wrong = reveal && done && !right;
      const cells: Cell[] = [
        { text: hex2(data.x[i]), colour: INK.attack },
        { text: known ? show(g1) : '·', colour: known ? INK.attack : INK.dim, faded: known && conf < DIM_BELOW, struck: wrong },
        { text: known ? show(g2) : '·', colour: known ? INK.attack : INK.dim, faded: known && conf < DIM_BELOW, struck: wrong },
        {
          text: (
            <span className="inline-block h-1.5 w-4 rounded-sm bg-white/10 align-middle">
              <span className="block h-full rounded-sm" style={{ width: `${Math.round(conf * 100)}%`, background: INK.accent }} />
            </span>
          ),
          colour: INK.accent,
        },
      ];
      if (reveal && done) cells.push({ text: show(t1[i]), colour: INK.plain }, { text: show(t2[i]), colour: INK.plain });
      out.push(
        <SymbolColumn
          key={i}
          index={i % 5 === 0 ? i : undefined}
          cells={cells}
          highlight={i === shownAt}
          onClick={known ? () => setSelected(i) : undefined}
          ariaLabel={known ? `Position ${i}: show the alternatives` : undefined}
        />,
      );
    }
    return out;
  }, [n, pos, reading, data, reveal, done, t1, t2, shownAt]);

  return (
    <>
      <div className="space-y-3 p-3" style={{ background: INK.background }}>
        <EveSees>
          <div className="relative space-y-1 overflow-x-auto">
            <div>
              <span className="text-muted-foreground">c<sub>1</sub> = </span>
              <span className="break-all font-mono" style={{ color: INK.cipher }}>
                {n ? toHex(data.c1, 1) : '—'}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">c<sub>2</sub> = </span>
              <span className="break-all font-mono" style={{ color: INK.cipher }}>
                {n ? toHex(data.c2, 1) : '—'}
              </span>
            </div>
          </div>
          <p className="text-muted-foreground">
            Both were encrypted with the same pad, so c<sub>1</sub> ⊕ c<sub>2</sub> = m<sub>1</sub> ⊕ m<sub>2</sub>: the pad is gone. The
            attack works on that line alone, shown in red in the first row below.
          </p>
        </EveSees>
        {n === 0 ? (
          <p className="text-sm text-muted-foreground">Type two messages below (letters and spaces) to encrypt them with one pad.</p>
        ) : (
          <div className="flex flex-wrap items-start">{columns}</div>
        )}
        {shownAt !== null && alternatives.length > 0 && (
          <div className="rounded-lg border border-white/10 p-2 text-xs">
            <span className="text-muted-foreground">
              Position {shownAt}, c<sub>1</sub> ⊕ c<sub>2</sub> = <span className="font-mono">{hex2(data.x[shownAt])}</span>: the beam’s
              readings{' '}
            </span>
            {alternatives.map((a, k) => (
              <span key={k} className="mr-3 inline-block font-mono" style={{ color: k === 0 ? INK.attack : INK.muted }}>
                {show(a.a)}/{show(a.b)} {(a.weight * 100).toFixed(a.weight < 0.01 ? 2 : 0)}%
              </span>
            ))}
          </div>
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<Source>
            aria-label="Messages"
            options={[
              { value: 'sample', label: 'Sample messages' },
              { value: 'typed', label: 'Type your own' },
            ]}
            value={source}
            onValueChange={(v) => {
              setSource(v);
              restart();
            }}
          />
          {source === 'sample' && (
            <ActionButton
              onClick={() => {
                setPairSeed(freshSeed());
                restart();
              }}
            >
              New pair of messages
            </ActionButton>
          )}
          <ActionButton
            onClick={() => {
              setPadSeed(freshSeed());
              restart();
            }}
          >
            New pad
          </ActionButton>
        </div>
        {source === 'typed' && (
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              [typed1, setTyped1, 'Message 1'] as const,
              [typed2, setTyped2, 'Message 2'] as const,
            ].map(([value, set, name]) => (
              <label key={name} className="block text-xs text-muted-foreground">
                <span className="mb-1 block">{name} (letters and spaces)</span>
                <input
                  type="text"
                  value={value}
                  maxLength={INPUT_LIMIT}
                  spellCheck={false}
                  autoComplete="off"
                  onChange={(e) => {
                    set(e.target.value.slice(0, INPUT_LIMIT));
                    restart();
                  }}
                  className="w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm text-foreground"
                />
              </label>
            ))}
          </div>
        )}
        <SimButtons
          running={running}
          onToggle={() => setRunning((r) => !r && !attack.done)}
          onStep={() => {
            attack.step(1);
            setSelected(null);
            setTick((t) => (t + 1) % 1_000_000);
          }}
          onReset={restart}
        >
          <ActionButton
            onClick={() => {
              attack.step(n);
              setRunning(false);
              setTick((t) => (t + 1) % 1_000_000);
            }}
            disabled={attack.done}
          >
            Finish
          </ActionButton>
        </SimButtons>
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Speed" value={speed} displayValue={`${speed} characters a second`} min={1} max={40} onValueChange={(v) => setSpeed(Math.round(v))} />
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>Beam width (hypotheses kept)</span>
            <OptionGroup<number>
              aria-label="Beam width"
              options={[
                { value: 1, label: '1' },
                { value: 10, label: '10' },
                { value: 200, label: '200' },
                { value: 1000, label: '1000' },
              ]}
              value={beamWidth}
              onValueChange={(v) => {
                setBeamWidth(v);
                restart();
              }}
            />
          </div>
        </div>
        <ToggleButton pressed={reveal} onPressedChange={setReveal} disabled={!done}>
          Reveal the true messages
        </ToggleButton>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={n ? `${pos} of ${n}` : '—'} label="characters read" tone="rose" />
          <DemoStat value={pos ? `${confident} of ${pos}` : '—'} label={`positions where ≥ ${DIM_BELOW * 100}% of the beam agrees`} />
          <DemoStat value={attack.scored.toLocaleString('en-GB')} label={`pairs of guesses scored (${attack.beamSize} kept)`} tone="amber" />
          <DemoStat
            value={accuracy && reveal ? `${(accuracy.recovered * 100).toFixed(1)}%` : '—'}
            label={accuracy && reveal ? `characters recovered (${(accuracy.strict * 100).toFixed(1)}% in the right message)` : 'characters recovered (shown after the reveal)'}
            tone="rose"
          />
        </div>
        <DemoCallout tone="rose">
          {n === 0
            ? 'There is nothing to attack yet.'
            : !done
              ? pos === 0
                ? 'Press Play. At every position Eve knows only the XOR of the two characters; the search tries every pair of letters or spaces with that XOR and keeps the pairs of texts that read most like English.'
                : `After ${pos} characters the leading guess reads “${Array.from(reading.first, show).join('')}” and “${Array.from(reading.second, show).join('')}”. Faded characters are ones the beam is still unsure about.`
              : reveal && accuracy
                ? `${(accuracy.recovered * 100).toFixed(1)}% of the characters of both messages recovered from c₁ ⊕ c₂ alone, with no key. Where the texts were swapped mid-line the search followed the wrong message for a while: c₁ ⊕ c₂ cannot say which message a character belongs to, but both readings still make sense.`
                : 'The search has reached the end. Read the two guesses, then reveal the true messages to check them.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.attack}>what Eve computes and recovers (␣ is a space)</Key>
          <Key colour={INK.accent}>share of the beam agreeing</Key>
          <Key colour={INK.plain}>true messages, after the reveal</Key>
          <Key colour={INK.cipher}>ciphertexts</Key>
        </Legend>
        <DemoNote>
          Messages are capital letters and spaces, encrypted as ASCII bytes with XOR. A letter ⊕ a letter is below 20 in hex, a letter ⊕ a
          space is 60 or more, and 00 means the characters are equal. The model scores each guess by how often each character follows the
          three before it in about five thousand words of English prose; the sample messages are not in that text. Messages of different lengths are compared
          only over the shorter one.
          {data.lost > 0 && ` The last ${data.lost} characters of the longer message cannot be recovered this way.`}
          {source === 'typed' && ' Lower case is raised, accents are dropped, and digits and punctuation become spaces.'}
          {source === 'typed' && n > 0 && n < 25 && ' Short messages give the model little to go on, so expect more mistakes.'}
          {beamWidth === 1 && ' A beam of 1 keeps only the single best guess at each step, and one early mistake can derail it.'}
        </DemoNote>
      </DemoControls>
    </>
  );
}
