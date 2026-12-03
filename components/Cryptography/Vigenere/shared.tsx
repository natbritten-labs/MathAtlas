'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { ActionButton, ToggleButton } from '@/components/shared/DemoControls';
import { lettersOnly } from '@/lib/crypto/english';
import { freshSeed, randomInt, seededRng } from '@/lib/crypto/random';
import { randomKeyword, vigenere } from '@/lib/crypto/vigenere';
import { MessagePicker, OWN, cleanText, sampleText } from '../Classical/shared';
import { INK } from '../shared/canvas';

/** Pieces shared by the three Patterns in the Key demos. */

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Longest message the reader may type. */
export const MAX_MESSAGE = 400;

/** Longest key length the attack demos consider. */
export const MAX_KEY_LENGTH = 20;

/** Number formatting with British separators; "—" for anything missing. */
export function fmt(value: number | null | undefined, digits = 3): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return value.toFixed(digits);
}

/** Letters A–Z with a space after every `group` letters, and a map from letter index to character index. */
export function grouped(letters: string, group = 5): { text: string; at: number[] } {
  let text = '';
  const at: number[] = [];
  for (let i = 0; i < letters.length; i++) {
    if (i > 0 && i % group === 0) text += ' ';
    at.push(text.length);
    text += letters[i];
  }
  return { text, at };
}

/**
 * The attack demos' setup: a message (a sample passage or the reader's own), a secret keyword Eve does
 * not know, and the ciphertext. The first paint uses a fixed seed so server and client agree; "New
 * secret keyword" draws a fresh seed in its click handler.
 */
export function useSecretMessage(initialSource: string, initialSeed: number) {
  const [source, setSource] = useState(initialSource);
  const [own, setOwn] = useState('');
  const [seed, setSeed] = useState(initialSeed);
  const [reveal, setReveal] = useState(false);

  const message = source === OWN ? cleanText(own, MAX_MESSAGE) : sampleText(source);
  const deferred = useDeferredValue(message);
  const secretKey = useMemo(() => {
    const rng = seededRng(seed);
    return randomKeyword(rng, 4 + randomInt(rng, 6));
  }, [seed]);
  const ciphertext = useMemo(() => vigenere(deferred, secretKey), [deferred, secretKey]);
  const cipherLetters = useMemo(() => lettersOnly(ciphertext), [ciphertext]);
  const plainLetters = useMemo(() => lettersOnly(deferred), [deferred]);

  const newKey = () => {
    setSeed(freshSeed());
    setReveal(false);
  };
  const changeSource = (id: string) => {
    setSource(id);
    setReveal(false);
  };

  return { source, setSource: changeSource, own, setOwn, secretKey, ciphertext, cipherLetters, plainLetters, reveal, setReveal, newKey };
}

/** The message chooser, the "new secret keyword" button and the reveal switch for the attack demos. */
export function SecretControls({
  setup,
  children,
}: {
  setup: ReturnType<typeof useSecretMessage>;
  children?: React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      <MessagePicker
        source={setup.source}
        onSource={setup.setSource}
        own={setup.own}
        onOwn={setup.setOwn}
        maxLength={MAX_MESSAGE}
        label="Alice’s message (Eve never sees it)"
        placeholder="Type a message for Alice to encrypt; a few hundred letters give the attack something to work with"
      />
      <div className="flex flex-wrap items-center gap-2">
        <ActionButton onClick={setup.newKey}>New secret keyword</ActionButton>
        <ToggleButton pressed={setup.reveal} onPressedChange={setup.setReveal} tone="amber">
          {setup.reveal ? 'Hide the keyword' : 'Reveal the keyword'}
        </ToggleButton>
        <span className="text-xs text-muted-foreground">
          Keyword:{' '}
          <span className="font-mono font-semibold" style={{ color: INK.key }}>
            {setup.reveal ? setup.secretKey : '???'}
          </span>
          {setup.reveal ? ` (${setup.secretKey.length} letters)` : ' (hidden, even its length: Eve has only the ciphertext)'}
        </span>
        {children}
      </div>
    </div>
  );
}
