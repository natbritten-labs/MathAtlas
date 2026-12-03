'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { fromUtf8, printable, toHex, utf8 } from '@/lib/crypto/bytes';
import {
  SUSPECT_PHRASES,
  fitBytes,
  fitLetters,
  keyForPlaintext,
  lettersToText,
  messageCountLog10,
  padDecrypt,
  padEncrypt,
  randomPad,
  textToLetters,
  type PadKind,
} from '@/lib/crypto/pad';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { INK } from '../shared/canvas';
import { Key, Legend } from '../shared/ui';
import { EveSees, SymbolColumn, cutToBytes, hex2, type Cell } from './shared';

/**
 * Every message at once. Alice encrypts the reader's message with a random pad; Eve sees only the
 * ciphertext. For any message of the same length she names, there is exactly one key that would turn
 * the ciphertext into it, computed live by `keyForPlaintext`: the ciphertext rules nothing out.
 */

/** The longest message, in letters (letters mode) or bytes (bytes mode). */
const MAX = 40;
const INPUT_LIMIT = 80;
const DEFAULT_MESSAGE = 'Attack at dawn';
const DEFAULT_GUESS = 'Retreat at six';
const DEFAULT_SEED = 1917;

interface Encoded {
  message: Uint8Array;
  /** Characters lost: letters mode drops non-letters, bytes mode cuts at MAX bytes. */
  dropped: boolean;
  cut: boolean;
  nonAscii: boolean;
}

function encode(text: string, kind: PadKind): Encoded {
  const nonAscii = /[^\x00-\x7f]/.test(text);
  if (kind === 'letters') {
    const all = textToLetters(text);
    return {
      message: all.slice(0, MAX),
      dropped: /[^A-Za-z]/.test(text),
      cut: all.length > MAX,
      nonAscii,
    };
  }
  const { text: kept, cut } = cutToBytes(text, MAX);
  return { message: utf8(kept), dropped: false, cut, nonAscii };
}

/** How one symbol is shown: a letter, or a byte as its character with the hex underneath. */
function cell(v: number, kind: PadKind, colour: string): Cell {
  if (kind === 'letters') return { text: String.fromCharCode(65 + v), colour };
  return { text: v === 0x20 ? '␣' : printable(v), sub: hex2(v), colour };
}

function show(values: Uint8Array, kind: PadKind): string {
  return kind === 'letters' ? lettersToText(values) : fromUtf8(values);
}

export function EveryMessageAtOnce() {
  const [kind, setKind] = useState<PadKind>('letters');
  const [text, setText] = useState(DEFAULT_MESSAGE);
  const [guess, setGuess] = useState(DEFAULT_GUESS);
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const deferredText = useDeferredValue(text);
  const deferredGuess = useDeferredValue(guess);

  // The pad is drawn for the longest message, so typing never changes the key symbols already in use.
  const pad = useMemo(() => randomPad(seededRng(seed), MAX, kind), [seed, kind]);
  const enc = useMemo(() => encode(deferredText, kind), [deferredText, kind]);
  const n = enc.message.length;
  const key = useMemo(() => pad.slice(0, n), [pad, n]);
  const cipher = useMemo(() => padEncrypt(enc.message, key, kind) ?? new Uint8Array(0), [enc, key, kind]);

  // Eve's chosen message, fitted to the intercepted length, and the key that would produce it.
  const eve = useMemo(() => {
    if (kind === 'letters') {
      const f = fitLetters(deferredGuess, n);
      return { message: f.letters, padded: f.padded, cut: f.cut };
    }
    const f = fitBytes(utf8(deferredGuess), n);
    return { message: f.bytes, padded: f.padded, cut: f.cut };
  }, [deferredGuess, n, kind]);
  const eveKey = useMemo(() => keyForPlaintext(cipher, eve.message, kind), [cipher, eve, kind]);
  const check = eveKey ? padDecrypt(cipher, eveKey, kind) : null;

  // Famous phrases fitted to the same length: exact fits first.
  const suspects = useMemo(() => {
    if (n === 0) return [];
    return SUSPECT_PHRASES.map((p) => {
      if (kind === 'letters') {
        const f = fitLetters(p, n);
        return { phrase: p, message: f.letters, exact: !f.padded && !f.cut, padded: f.padded };
      }
      const f = fitBytes(utf8(p), n);
      return { phrase: p, message: f.bytes, exact: !f.padded && !f.cut, padded: f.padded };
    })
      .sort((a, b) => Number(b.exact) - Number(a.exact))
      .slice(0, 8)
      .map((s) => ({ ...s, key: keyForPlaintext(cipher, s.message, kind)! }));
  }, [cipher, n, kind]);

  const log10 = messageCountLog10(n, kind);
  const base = kind === 'letters' ? 26 : 256;
  const keyText = (k: Uint8Array) => (kind === 'letters' ? lettersToText(k) : toHex(k, 1));

  const columns = (rows: { values: Uint8Array; colour: string; name: React.ReactNode }[]) => (
    <div className="flex flex-wrap items-start">
      <SymbolColumn names cells={rows.map((r) => ({ text: r.name, colour: r.colour, sub: kind === 'bytes' ? '' : undefined }))} />
      {Array.from({ length: n }, (_, i) => (
        <SymbolColumn key={i} index={i % 5 === 0 ? i : undefined} cells={rows.map((r) => cell(r.values[i], kind, r.colour))} />
      ))}
    </div>
  );

  return (
    <DemoFrame>
      <div className="space-y-4 p-4" style={{ background: INK.background }}>
        <div>
          <div className="mb-1 text-xs font-semibold" style={{ color: INK.plain }}>
            Alice encrypts
          </div>
          {n === 0 ? (
            <p className="text-sm text-muted-foreground">Type a message below to encrypt it.</p>
          ) : (
            columns([
              { values: enc.message, colour: INK.plain, name: 'message' },
              { values: key, colour: INK.key, name: kind === 'letters' ? '+ key' : '⊕ key' },
              { values: cipher, colour: INK.cipher, name: '= cipher' },
            ])
          )}
        </div>
        {n > 0 && eveKey && check && (
          <EveSees title="Eve sees only the ciphertext, and tries a message of her own">
            {columns([
              { values: cipher, colour: INK.cipher, name: 'cipher' },
              { values: eveKey, colour: INK.attack, name: kind === 'letters' ? '− key?' : '⊕ key?' },
              { values: check, colour: INK.attack, name: '= message?' },
            ])}
            <p className="text-muted-foreground">
              The key in red is the one that would turn this ciphertext into Eve’s message. It is as random-looking as the real key, and
              Eve has no way to tell them apart.
            </p>
          </EveSees>
        )}
        {suspects.length > 0 && (
          <div className="space-y-1 rounded-lg border border-white/10 p-3 text-xs">
            <div className="font-semibold text-foreground">More messages the same ciphertext could hide (tap one to try it)</div>
            <div className="grid gap-1">
              {suspects.map((s) => (
                <button
                  key={s.phrase}
                  type="button"
                  onClick={() => setGuess(s.phrase)}
                  className="flex flex-wrap items-baseline gap-x-3 rounded px-1 py-0.5 text-left hover:bg-white/5"
                >
                  <span className="min-w-[10rem] break-all font-mono" style={{ color: INK.attack }}>
                    {show(s.message, kind)}
                  </span>
                  <span className="break-all font-mono" style={{ color: INK.key }}>
                    key {keyText(s.key)}
                  </span>
                  {!s.exact && <span className="text-muted-foreground">{s.padded ? `(padded with ${kind === 'letters' ? 'X' : 'spaces'})` : '(cut to fit)'}</span>}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <DemoControls>
        <div className="flex flex-wrap items-end gap-3">
          <label className="block min-w-[12rem] flex-1 text-xs text-muted-foreground">
            <span className="mb-1 block">Alice’s message</span>
            <input
              type="text"
              value={text}
              maxLength={INPUT_LIMIT}
              spellCheck={false}
              autoComplete="off"
              onChange={(e) => setText(e.target.value.slice(0, INPUT_LIMIT))}
              className="w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm text-foreground"
            />
          </label>
          <label className="block min-w-[12rem] flex-1 text-xs text-muted-foreground">
            <span className="mb-1 block">Eve tries the message</span>
            <input
              type="text"
              value={guess}
              maxLength={INPUT_LIMIT}
              spellCheck={false}
              autoComplete="off"
              onChange={(e) => setGuess(e.target.value.slice(0, INPUT_LIMIT))}
              className="w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm text-foreground"
            />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <OptionGroup<PadKind>
            aria-label="Pad on letters or bytes"
            options={[
              { value: 'letters', label: 'Letters (add mod 26)' },
              { value: 'bytes', label: 'Bytes (XOR)' },
            ]}
            value={kind}
            onValueChange={setKind}
          />
          <ActionButton onClick={() => setSeed(freshSeed())}>New pad</ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={n === 0 ? '—' : `${n} ${kind === 'letters' ? 'letters' : 'bytes'}`} label="key length = message length" tone="amber" />
          <DemoStat
            value={n === 0 ? '—' : `${base}^${n}`}
            label={n === 0 ? 'possible messages' : `possible messages, about 10^${Math.floor(log10)}`}
          />
          <DemoStat value={n === 0 ? '—' : '1 each'} label="keys that fit each of them" tone="amber" />
          <DemoStat value="0 bits" label="what the ciphertext tells Eve" tone="rose" />
        </div>
        <DemoCallout tone="rose">
          {n === 0
            ? 'With no message there is nothing to encrypt.'
            : `Every one of the ${base}^${n} messages of this length has exactly one key that produces this ciphertext, and every key was equally likely. So the ciphertext is equally consistent with “${show(enc.message, kind)}” and with “${show(eve.message, kind)}”: Eve learns the length and nothing else.`}
        </DemoCallout>
        <Legend>
          <Key colour={INK.plain}>message</Key>
          <Key colour={INK.key}>key (the pad)</Key>
          <Key colour={INK.cipher}>ciphertext</Key>
          <Key colour={INK.attack}>Eve’s alternative key and message</Key>
        </Legend>
        <DemoNote>
          Letters mode keeps only the letters A–Z (A = 0, …, Z = 25) and adds the key letter mod 26; bytes mode encrypts the UTF-8 bytes
          with XOR, each byte shown as its character (␣ is a space, · not printable) over its hex. Eve’s message is padded or cut to the
          intercepted length. At most {MAX} {kind === 'letters' ? 'letters' : 'bytes'}.
          {enc.cut && ` Your message was cut to ${MAX} ${kind === 'letters' ? 'letters' : 'bytes'}.`}
          {kind === 'letters' && enc.dropped && ' Spaces, digits and punctuation are dropped, and accented letters lose their accents.'}
          {kind === 'bytes' && enc.nonAscii && ' Letters outside ASCII take two to four bytes each.'}
          {eve.padded && ` Eve’s message was padded with ${kind === 'letters' ? 'X' : 'spaces'} to fit.`}
          {eve.cut && ' Eve’s message was cut to fit.'} The pad comes from a seeded generator so the page is repeatable; a real pad must
          come from a truly random source.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
