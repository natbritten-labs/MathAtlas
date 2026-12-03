'use client';

import React, { useDeferredValue, useMemo, useRef, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoFrame, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { caesar } from '@/lib/crypto/classical';
import { indexOfCoincidence, letterCounts, lettersOnly } from '@/lib/crypto/english';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { RANDOM_IOC, randomKeyword, vigenere } from '@/lib/crypto/vigenere';
import { MessagePicker, OWN, RunText, TextBox, cleanText, sampleText } from '../Classical/shared';
import { INK, useAnimationLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { FrequencyProfile, IoCCurve, TabulaRecta } from './RepeatingKeyCanvases';
import { ALPHABET, MAX_MESSAGE, fmt } from './shared';

/**
 * The Repeating Key. The reader's message is encrypted with a keyword, letter by letter, on the Vigenère
 * square; beside it the letter counts of the Vigenère ciphertext are compared with a Caesar ciphertext of
 * the same text, and the index of coincidence is followed as the keyword grows from 1 letter (a Caesar
 * shift) to the length of the message (a one-time pad, if the letters are random).
 */

const MAX_KEY = 1000;
const CAESAR_SHIFT = 3;
const WINDOW = 13;
const LETTERS_PER_SECOND = 2.5;
/** Key lengths drawn on the IoC curve. */
const CURVE_MAX = 100;

export function TheRepeatingKey() {
  const [source, setSource] = useState('babbage');
  const [own, setOwn] = useState('Attack at dawn. The bridge is guarded; cross by the ford below the mill.');
  const [keyword, setKeyword] = useState('LEMON');
  const [seed, setSeed] = useState(1553);
  const [pos, setPos] = useState(0);
  const [running, setRunning] = useState(false);
  const clock = useRef(0);

  const message = source === OWN ? cleanText(own, MAX_MESSAGE) : sampleText(source);
  const deferred = useDeferredValue(message);
  const key = useMemo(() => lettersOnly(keyword).slice(0, MAX_KEY), [keyword]);
  const deferredKey = useDeferredValue(key);

  const letters = useMemo(() => lettersOnly(deferred), [deferred]);
  const N = letters.length;
  // Lengthening the keyword with the slider keeps the reader's letters and adds seeded random ones.
  const extension = useMemo(() => randomKeyword(seededRng(seed), MAX_KEY), [seed]);
  const lengthen = (L: number) => (key + extension).slice(0, Math.max(1, Math.min(MAX_KEY, L)));

  const ciphertext = useMemo(() => vigenere(deferred, deferredKey), [deferred, deferredKey]);
  const caesarText = useMemo(() => caesar(deferred, CAESAR_SHIFT), [deferred]);
  const stats = useMemo(
    () => ({
      plain: indexOfCoincidence(deferred),
      caesar: indexOfCoincidence(caesarText),
      vigenere: indexOfCoincidence(ciphertext),
      caesarCounts: letterCounts(caesarText),
      vigenereCounts: letterCounts(ciphertext),
    }),
    [deferred, caesarText, ciphertext],
  );
  const curve = useMemo(() => {
    const base = deferredKey + extension;
    const pts: [number, number][] = [];
    const top = Math.min(CURVE_MAX, N);
    for (let L = 1; L <= top; L++) {
      const ioc = indexOfCoincidence(vigenere(letters, base.slice(0, L)));
      if (ioc !== null) pts.push([L, ioc]);
    }
    return pts;
  }, [letters, N, deferredKey, extension]);

  // The letter being encrypted, as an index into the letters of the message.
  const at = N === 0 ? 0 : Math.min(pos, N - 1);
  const plainIndex = N > 0 ? letters.charCodeAt(at) - 65 : null;
  const keyIndex = N > 0 && key.length > 0 ? key.charCodeAt(at % key.length) - 65 : null;

  useAnimationLoop((dt) => {
    clock.current += dt * LETTERS_PER_SECOND;
    if (clock.current < 1) return;
    clock.current -= 1;
    setPos((p) => {
      if (p + 1 >= N) {
        setRunning(false);
        return p;
      }
      return p + 1;
    });
  }, running && N > 0 && key.length > 0);

  // Character positions of the current letter in the plaintext and ciphertext boxes.
  const charAt = useMemo(() => {
    let seen = -1;
    for (let i = 0; i < deferred.length; i++) {
      if (/[A-Za-z]/.test(deferred[i])) {
        seen++;
        if (seen === at) return i;
      }
    }
    return -1;
  }, [deferred, at]);

  const start = Math.max(0, Math.min(at - Math.floor(WINDOW / 2), N - WINDOW));
  const strip = [];
  for (let i = start; i < Math.min(N, start + WINDOW); i++) {
    const p = letters.charCodeAt(i) - 65;
    const k = key.length ? key.charCodeAt(i % key.length) - 65 : null;
    strip.push({ i, p, k, c: k === null ? p : (p + k) % 26 });
  }

  const L = key.length;
  const allA = L > 0 && /^A+$/.test(key);
  const onKeyword = (text: string) => {
    setKeyword(text.toUpperCase().slice(0, MAX_KEY));
    setPos(0);
  };

  return (
    <DemoFrame>
      <div className="grid gap-0 lg:grid-cols-2">
        <div className="border-b lg:border-b-0 lg:border-r">
          <TabulaRecta plain={plainIndex} keyLetter={keyIndex} />
        </div>
        <div className="space-y-1 p-2">
          <FrequencyProfile caesarCounts={stats.caesarCounts} vigenereCounts={stats.vigenereCounts} />
          <IoCCurve points={curve} current={L} plainIoC={stats.plain} randomIoC={RANDOM_IOC} />
        </div>
      </div>
      <DemoControls>
        <div className="relative overflow-x-auto">
          <div className="flex min-w-max gap-1 font-mono text-sm" aria-label="The letters around the current one: plaintext, key letter, cipher letter">
            <div className="flex flex-col items-end gap-0.5 pr-1 text-[10px] leading-6 text-muted-foreground">
              <span>plain</span>
              <span>+ key</span>
              <span>= cipher</span>
            </div>
            {strip.map((s) => {
              const current = s.i === at;
              return (
                <div
                  key={s.i}
                  className="flex w-6 flex-col items-center gap-0.5 rounded leading-6"
                  style={current ? { boxShadow: `0 0 0 2px ${INK.cipher}` } : undefined}
                >
                  <span style={{ color: INK.plain }}>{ALPHABET[s.p]}</span>
                  <span style={{ color: INK.key }}>{s.k === null ? '·' : ALPHABET[s.k]}</span>
                  <span className="font-bold" style={{ color: INK.cipher }}>
                    {ALPHABET[s.c]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && at >= N - 1) setPos(0);
            clock.current = 0;
            setRunning((r) => !r);
          }}
          onStep={() => setPos((p) => Math.min(Math.max(0, N - 1), p + 1))}
          onReset={() => {
            setRunning(false);
            setPos(0);
          }}
        >
          <span className="text-xs text-muted-foreground">
            letter {N ? (at + 1).toLocaleString('en-GB') : 0} of {N.toLocaleString('en-GB')}
            {L > 0 && N > 0 ? `, key letter ${(at % L) + 1} of ${L}` : ''}
          </span>
        </SimButtons>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs text-muted-foreground">
            <span className="mb-1 block">Keyword (letters only, up to {MAX_KEY.toLocaleString('en-GB')})</span>
            <input
              value={keyword}
              onChange={(e) => onKeyword(e.target.value)}
              maxLength={MAX_KEY}
              spellCheck={false}
              autoCapitalize="characters"
              aria-label="Keyword"
              className="w-full rounded-md border border-input bg-transparent px-2.5 py-1.5 font-mono text-sm uppercase tracking-wider outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              style={{ color: INK.key }}
            />
          </label>
          <LabeledSlider
            label="Keyword length"
            value={Math.max(1, L)}
            min={1}
            max={Math.max(2, Math.min(MAX_KEY, N))}
            onValueChange={(v) => {
              setKeyword(lengthen(v));
              setPos(0);
            }}
            displayValue={L === 0 ? '—' : L === 1 ? '1 (Caesar)' : L >= N && N > 0 ? `${L} (as long as the message)` : String(L)}
            tone="amber"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => onKeyword('LEMON')}>LEMON</ActionButton>
          <ActionButton onClick={() => onKeyword(lengthen(1))}>One letter (Caesar)</ActionButton>
          <ActionButton
            onClick={() => {
              setKeyword(randomKeyword(seededRng(seed + 7), Math.max(1, Math.min(MAX_KEY, N))));
              setPos(0);
            }}
            disabled={N === 0}
          >
            Random, as long as the message
          </ActionButton>
          <ActionButton
            onClick={() => {
              const s = freshSeed();
              setSeed(s);
              setKeyword(randomKeyword(seededRng(s), Math.max(1, L || 5)));
              setPos(0);
            }}
          >
            New random keyword
          </ActionButton>
        </div>

        <MessagePicker
          source={source}
          onSource={(id) => {
            setSource(id);
            setPos(0);
          }}
          own={own}
          onOwn={(t) => {
            setOwn(t);
            setPos(0);
          }}
          maxLength={MAX_MESSAGE}
          placeholder="Type a message to encrypt"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <TextBox title="Plaintext" colour={INK.plain}>
            {deferred ? (
              <RunText
                text={deferred}
                styleOf={(i) => (i === charAt ? 'on' : 'off')}
                styles={{ on: { background: INK.plainSoft, color: INK.text, fontWeight: 700 }, off: {} }}
              />
            ) : (
              <span className="text-muted-foreground">(empty: type something above)</span>
            )}
          </TextBox>
          <TextBox title={L ? `Vigenère ciphertext (keyword ${L > 12 ? `${key.slice(0, 12)}…` : key})` : 'Vigenère ciphertext'} colour={INK.cipher}>
            {ciphertext ? (
              <RunText
                text={ciphertext}
                styleOf={(i) => (i === charAt ? 'on' : 'off')}
                styles={{ on: { background: INK.cipherSoft, color: INK.text, fontWeight: 700 }, off: {} }}
              />
            ) : (
              <span className="text-muted-foreground">(nothing to encrypt)</span>
            )}
          </TextBox>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={fmt(stats.plain)} label="IoC of the plaintext" tone="cyan" />
          <DemoStat value={fmt(stats.caesar)} label={`IoC of a Caesar ciphertext (shift ${CAESAR_SHIFT}): the same`} />
          <DemoStat value={fmt(stats.vigenere)} label={`IoC of the Vigenère ciphertext (keyword of ${L || '—'})`} tone="rose" />
          <DemoStat value={fmt(RANDOM_IOC)} label="IoC of random letters, 1/26" />
        </div>
        <DemoCallout tone="amber">
          {N === 0
            ? 'There are no letters to encrypt: pick a sample passage or type a message.'
            : L === 0
              ? 'The keyword has no letters, so nothing is shifted and the ciphertext is the message itself. Type a keyword, or use the slider.'
              : allA
                ? 'Every key letter is A, a shift of 0: the “ciphertext” is the message. A keyword needs letters other than A to hide anything.'
                : L === 1
                  ? 'A keyword of one letter shifts every letter the same way: this is a Caesar cipher, and its letter counts are the plaintext’s, relabelled.'
                  : L >= N
                    ? 'The keyword is as long as the message, so it never repeats. If its letters are truly random and never reused, this is a one-time pad, and no amount of counting helps: that is the next lesson.'
                    : `Each letter is shifted by the next letter of the ${L}-letter keyword, so the same plaintext letter turns into up to ${Math.min(L, 26)} different cipher letters and the counts flatten. But the keyword repeats every ${L} letters: letters ${L} apart share a shift.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.plain}>plaintext letter (column)</Key>
          <Key colour={INK.key}>key letter (row)</Key>
          <Key colour={INK.cipher}>cipher letter (crossing)</Key>
          <Key colour={INK.measured}>Caesar profile</Key>
        </Legend>
        <DemoNote>
          A = 0, B = 1, …, Z = 25: the key letter is a shift, and cipher = plain + key mod 26. Only A–Z are encrypted and only they move
          the keyword on; accents are dropped. The slider keeps your keyword and adds random letters (seeded, not cryptographic) to
          lengthen it. The IoC is the chance that two letters picked at random from a text are the same.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
