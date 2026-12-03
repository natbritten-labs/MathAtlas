'use client';

import React, { useDeferredValue, useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { commit, enumerateNonces, guessCommitment, openCommitment } from '@/lib/crypto/zero-knowledge';
import { utf8 } from '@/lib/crypto/bytes';
import { freshSeed, randomBytes, seededRng, type Rng } from '@/lib/crypto/random';
import { ALICE, BOB, INK, arrow, label, useCanvas, useChunkedLoop } from '../shared/canvas';
import { Field, Hex, MAX_TEXT, shortHex } from './shared';

/**
 * A hash commitment, SHA-256(nonce ‖ value), sealed by Alice and held by Bob. Bob attacks hiding by
 * hashing the values he thinks possible with every nonce he can afford to try; Alice attacks binding
 * by opening the envelope as a different value. Both attacks run for real.
 */

type Choice = 'heads' | 'tails' | 'text';
type NonceKind = 'none' | 'short' | 'long';
type Opening = null | 'honest' | 'switch';

const NONCE_BYTES: Record<NonceKind, number> = { none: 0, short: 1, long: 16 };
/** How many 16-byte nonces Bob tries before giving up. */
const BOB_BUDGET = 20000;
/** Bob knows the prediction is one of these. */
const CANDIDATES = ['heads', 'tails'];

interface Search {
  running: boolean;
  /** Nonces tried so far. */
  nonces: number;
  hashes: number;
  match: string | null;
  done: boolean;
}

const IDLE: Search = { running: false, nonces: 0, hashes: 0, match: null, done: false };

function clampText(s: string): string {
  return Array.from(s).slice(0, MAX_TEXT).join('');
}

const SANS = (size: number, bold = false) => `${bold ? 'bold ' : ''}${size}px ui-sans-serif, system-ui, sans-serif`;

function drawLock(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, colour: string) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y - s * 0.35, s * 0.42, Math.PI, 0);
  ctx.stroke();
  ctx.fillRect(x - s * 0.6, y - s * 0.35, s * 1.2, s * 0.95);
  ctx.fillStyle = INK.background;
  ctx.beginPath();
  ctx.arc(x, y + 0.05 * s, s * 0.14, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}

export function CommitPanel() {
  const [choice, setChoice] = useState<Choice>('heads');
  const [text, setText] = useState('Rain on Saturday');
  const [claimText, setClaimText] = useState('Sun on Saturday');
  const [nonceKind, setNonceKind] = useState<NonceKind>('long');
  const [seed, setSeed] = useState(11);
  const [opening, setOpening] = useState<Opening>(null);
  const [search, setSearch] = useState<Search>(IDLE);
  const rngRef = useRef<Rng>(seededRng(1));
  // The search's progress, read by the frame loop (state may not have re-rendered between frames).
  const progressRef = useRef<Search>(IDLE);

  const typed = useDeferredValue(text);
  const typedClaim = useDeferredValue(claimText);
  const value = choice === 'text' ? typed : choice;
  const claimed = choice === 'heads' ? 'tails' : choice === 'tails' ? 'heads' : typedClaim;
  const nonce = useMemo(() => randomBytes(seededRng(seed), NONCE_BYTES[nonceKind]), [seed, nonceKind]);
  const commitment = useMemo(() => commit(value, nonce), [value, nonce]);
  const opened = opening === 'honest' ? value : opening === 'switch' ? claimed : null;
  const recomputed = useMemo(() => (opened === null ? null : commit(opened, nonce)), [opened, nonce]);
  const verified = opened === null ? null : openCommitment(commitment, opened, nonce);

  const restart = () => {
    setOpening(null);
    progressRef.current = IDLE;
    setSearch(IDLE);
  };

  const space = nonceKind === 'none' ? 1 : nonceKind === 'short' ? 256 : BOB_BUDGET;

  useChunkedLoop(
    () => {
      const search = progressRef.current;
      if (!search.running) return false;
      const batch = nonceKind === 'long' ? 250 : 6;
      const nonces =
        nonceKind === 'long'
          ? Array.from({ length: Math.min(batch, space - search.nonces) }, () => randomBytes(rngRef.current, 16))
          : enumerateNonces(NONCE_BYTES[nonceKind], search.nonces, batch);
      const result = guessCommitment(commitment, CANDIDATES, nonces);
      const tried = result.match ? nonces.findIndex((n) => n === result.match!.nonce) + 1 : nonces.length;
      const next: Search = {
        running: true,
        nonces: search.nonces + tried,
        hashes: search.hashes + result.hashes,
        match: result.match?.value ?? null,
        done: false,
      };
      next.done = next.match !== null || next.nonces >= space || nonces.length === 0;
      next.running = !next.done;
      progressRef.current = next;
      setSearch(next);
      return !next.done;
    },
    search.running,
  );

  const startSearch = () => {
    rngRef.current = seededRng(freshSeed());
    progressRef.current = { ...IDLE, running: true };
    setSearch(progressRef.current);
  };

  const ref = useCanvas(
    (ctx, width, height) => {
      const xA = Math.max(46, width * 0.13);
      const xB = width - xA;
      const cx = width / 2;
      const ew = Math.min(230, width * 0.46);
      const eh = 92;
      const ey = 100;
      label(ctx, ALICE.name, xA, 22, ALICE.colour, 'center', SANS(13, true));
      label(ctx, 'keeps value', xA, 42, INK.plain, 'center', SANS(10.5));
      label(ctx, nonceKind === 'none' ? 'no nonce' : 'and nonce', xA, 57, INK.secret, 'center', SANS(10.5));
      label(ctx, BOB.name, xB, 22, BOB.colour, 'center', SANS(13, true));
      label(ctx, 'holds the', xB, 42, INK.dim, 'center', SANS(10.5));
      label(ctx, 'envelope', xB, 57, INK.dim, 'center', SANS(10.5));

      // The envelope.
      const x0 = cx - ew / 2;
      const y0 = ey - eh / 2;
      const isOpen = opening !== null;
      const ok = verified === true;
      const edge = !isOpen ? INK.hash : ok ? INK.public : INK.attack;
      if (isOpen) {
        // The letter sticking out, with the value Alice claims.
        ctx.save();
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = INK.plain;
        ctx.lineWidth = 1.5;
        ctx.fillRect(x0 + 14, y0 - 40, ew - 28, 56);
        ctx.strokeRect(x0 + 14, y0 - 40, ew - 28, 56);
        ctx.restore();
        const shown = Array.from(opened ?? '').length > 26 ? `${Array.from(opened ?? '').slice(0, 25).join('')}…` : opened || '(empty)';
        label(ctx, `“${shown}”`, cx, y0 - 22, INK.plain, 'center', SANS(12, true));
      }
      ctx.save();
      ctx.fillStyle = '#111827';
      ctx.strokeStyle = edge;
      ctx.lineWidth = 2;
      ctx.fillRect(x0, y0, ew, eh);
      ctx.strokeRect(x0, y0, ew, eh);
      ctx.beginPath();
      if (isOpen) {
        ctx.moveTo(x0, y0);
        ctx.lineTo(cx, y0 - 34);
        ctx.lineTo(x0 + ew, y0);
      } else {
        ctx.moveTo(x0, y0);
        ctx.lineTo(cx, y0 + eh * 0.55);
        ctx.lineTo(x0 + ew, y0);
      }
      ctx.stroke();
      ctx.restore();
      if (!isOpen) drawLock(ctx, cx, y0 + eh * 0.55 + 4, 12, INK.hash);
      label(ctx, 'commitment', cx, y0 + eh - 22, INK.hash, 'center', SANS(10.5));
      label(ctx, shortHex(commitment), cx, y0 + eh - 9, INK.hash, 'center', '10px ui-monospace, SFMono-Regular, Menlo, monospace');

      arrow(ctx, xA + 30, ey, x0 - xA - 38, 0, INK.hash, 1.5);
      arrow(ctx, x0 + ew + 8, ey, xB - 30 - (x0 + ew + 8), 0, INK.hash, 1.5);

      // Opening verdict.
      if (isOpen && recomputed) {
        label(ctx, `SHA-256(nonce ‖ value) = ${shortHex(recomputed)}`, cx, y0 + eh + 18, INK.dim, 'center', SANS(10.5));
        label(
          ctx,
          ok ? 'matches the commitment: Bob accepts' : 'does not match: Bob rejects the opening',
          cx,
          y0 + eh + 36,
          ok ? INK.public : INK.attack,
          'center',
          SANS(12, true),
        );
      }

      // Bob's attack on hiding.
      const yBar = height - 40;
      const barW = Math.min(360, width - 40);
      const bx = cx - barW / 2;
      label(ctx, 'Bob hashes “heads” and “tails” with every nonce he tries', cx, yBar - 22, INK.attack, 'center', SANS(11));
      ctx.fillStyle = INK.bitOff;
      ctx.fillRect(bx, yBar - 7, barW, 14);
      const frac = nonceKind === 'long' ? 0 : search.nonces / space;
      if (frac > 0) {
        ctx.fillStyle = search.match ? INK.attack : INK.attackSoft;
        ctx.fillRect(bx, yBar - 7, Math.max(2, barW * frac), 14);
      }
      if (nonceKind === 'long' && search.nonces > 0) {
        // 20,000 nonces out of 2¹²⁸ is no visible fraction of the bar: a hairline.
        ctx.fillStyle = INK.attack;
        ctx.fillRect(bx, yBar - 7, 1, 14);
      }
      const status = search.match
        ? `Bob read it: “${search.match}” after ${search.hashes.toLocaleString('en-US')} hashes`
        : search.done
          ? `no match after ${search.hashes.toLocaleString('en-US')} hashes${nonceKind === 'long' ? ': the bar is 2¹²⁸ nonces long' : ''}`
          : search.running
            ? `${search.nonces.toLocaleString('en-US')} nonces tried…`
            : nonceKind === 'none'
              ? 'no nonce: one hash per guess'
              : nonceKind === 'short'
                ? 'nonce space: 256 values'
                : 'nonce space: 2¹²⁸ values';
      label(ctx, status, cx, yBar + 20, search.match ? INK.attack : INK.dim, 'center', SANS(11, !!search.match));
    },
    [commitment, opening, opened, recomputed, verified, search, nonceKind, space],
  );

  const bobNeeds =
    nonceKind === 'none' ? '2' : nonceKind === 'short' ? '512' : '6.8 × 10³⁸';

  return (
    <>
      <canvas
        ref={ref}
        className="h-[300px] w-full bg-background"
        role="img"
        aria-label="Alice seals a value in a hash commitment that Bob holds. Bob tries to read it by hashing guesses; Alice later opens it, honestly or as a different value."
      />
      <DemoControls>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Alice’s prediction</span>
          <OptionGroup<Choice>
            aria-label="Alice’s prediction"
            options={[
              { value: 'heads', label: 'heads' },
              { value: 'tails', label: 'tails' },
              { value: 'text', label: 'type one' },
            ]}
            value={choice}
            onValueChange={(v) => {
              setChoice(v);
              restart();
            }}
          />
        </div>
        {choice === 'text' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs text-muted-foreground">
              Alice’s prediction ({Array.from(text).length}/{MAX_TEXT})
              <input
                className="mt-1 w-full rounded-md border bg-background px-2 py-1 text-sm text-foreground"
                value={text}
                maxLength={MAX_TEXT * 2}
                onChange={(e) => {
                  setText(clampText(e.target.value));
                  restart();
                }}
              />
            </label>
            <label className="block text-xs text-muted-foreground">
              What she later claims instead
              <input
                className="mt-1 w-full rounded-md border bg-background px-2 py-1 text-sm text-foreground"
                value={claimText}
                maxLength={MAX_TEXT * 2}
                onChange={(e) => {
                  setClaimText(clampText(e.target.value));
                }}
              />
            </label>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Random nonce</span>
          <OptionGroup<NonceKind>
            aria-label="Length of the nonce"
            options={[
              { value: 'none', label: 'none' },
              { value: 'short', label: '1 byte' },
              { value: 'long', label: '16 bytes' },
            ]}
            value={nonceKind}
            onValueChange={(v) => {
              setNonceKind(v);
              restart();
            }}
          />
          <ActionButton
            onClick={() => {
              setSeed(freshSeed());
              restart();
            }}
            disabled={nonceKind === 'none'}
          >
            New nonce
          </ActionButton>
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={startSearch} disabled={search.running} tone="rose">
            Bob tries to read it
          </ActionButton>
          <ActionButton onClick={() => setOpening('honest')} primary={opening === null}>
            Alice opens honestly
          </ActionButton>
          <ActionButton onClick={() => setOpening('switch')} tone="rose">
            Alice opens as “{choice === 'text' ? 'her other claim' : claimed}”
          </ActionButton>
          <ActionButton onClick={restart}>Seal again</ActionButton>
        </div>

        <div className="space-y-1 rounded-lg border p-3">
          <Field name="commitment SHA-256(nonce ‖ value) =">
            <Hex bytes={commitment} colour={INK.hash} />
          </Field>
          <Field name="Alice’s nonce (secret until she opens) =">
            <Hex bytes={nonce} colour={INK.secret} />
          </Field>
          {recomputed && (
            <Field name={<>hash of the opening “{opened}” =</>}>
              <Hex bytes={recomputed} colour={INK.public} compare={commitment} />
            </Field>
          )}
          <Field name="value bytes (UTF-8) =">
            <span className="font-mono">{utf8(value).length}</span>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${NONCE_BYTES[nonceKind] * 8} bits`} label="nonce length" tone="orange" />
          <DemoStat value={search.hashes.toLocaleString('en-US')} label="hashes Bob has tried" tone="rose" />
          <DemoStat value={bobNeeds} label="hashes to try every nonce with both guesses" />
          <DemoStat
            value={verified === null ? '—' : verified ? 'yes' : 'no'}
            label="opening matches the commitment"
            alarming={verified === false}
          />
        </div>
        <DemoCallout tone={search.match ? 'rose' : verified === false ? 'rose' : undefined}>
          {search.match
            ? nonceKind === 'none'
              ? 'Without a nonce the envelope is see-through: Bob hashed both possible predictions and one matched. Hiding needs randomness.'
              : 'A one-byte nonce gives only 256 possibilities, so Bob simply tried them all. The nonce must be too long to guess.'
            : verified === false
              ? 'Binding: the hash of the new claim differs from the sealed commitment (differences in red). To get away with it Alice would need two inputs with the same SHA-256 hash, and no one knows how to find one.'
              : verified
                ? 'The opening checks: the value and nonce Alice revealed hash to exactly the commitment Bob has held all along.'
                : search.done
                  ? `Hiding: with a 16-byte nonce Bob’s ${search.hashes.toLocaleString('en-US')} hashes found nothing, and trying every nonce would take 2 × 2^128 hashes.`
                  : 'The envelope is sealed. Press “Bob tries to read it” to attack hiding, or open it as a different value to attack binding.'}
        </DemoCallout>
        <DemoNote>
          Violet is a commitment (a hash), sky blue the value, orange Alice’s secret nonce, red Bob’s attack. Bob is assumed to know the
          prediction is heads or tails; a typed prediction he did not guess will not match either way. The nonce here comes from a seeded
          generator; real nonces come from a secure random generator.
        </DemoNote>
      </DemoControls>
    </>
  );
}
