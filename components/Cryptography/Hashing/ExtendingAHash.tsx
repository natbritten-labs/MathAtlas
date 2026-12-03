'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoFrame,
  DemoNote,
  DemoStat,
  LabeledSlider,
  OptionGroup,
} from '@/components/shared/DemoControls';
import { toHex, utf8 } from '@/lib/crypto/bytes';
import { createMacServer, escapeBytes, lengthExtensionForge, parseRequest } from '@/lib/crypto/hashing';
import { freshSeed, randomBytes, randomInt, seededRng } from '@/lib/crypto/random';
import { sha256Padding } from '@/lib/crypto/sha256';
import { INK, arrow, label, useAnimationLoop, useCanvas } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { EveSees, HexLine, digestHex, hex8 } from './shared';

/**
 * Length extension. A toy server signs requests with MAC = SHA-256(secret ‖ message). Eve sees one
 * request and its MAC, guesses the secret’s length, rebuilds the padding the server’s hash added
 * (the glue), loads the MAC back in as SHA-256’s internal state and carries on hashing her own
 * extension. The server accepts when the guess is right. Switch the server to HMAC and every guess
 * fails.
 */

const MESSAGE = utf8('user=alice&amount=10');
const DEFAULT_EXTENSION = '&amount=1000000';
const EXT_LIMIT = 64;
const MAX_GUESS = 64;

type Scheme = 'naive' | 'hmac';

interface Attempt {
  guess: number;
  accepted: boolean;
  scheme: Scheme;
}

function makeSecret(seed: number): Uint8Array {
  const rng = seededRng(seed);
  return randomBytes(rng, 8 + randomInt(rng, 25));
}

const DEFAULT_SEED = 0xc0ffee;

/** The Merkle–Damgård chain: the server’s blocks as Eve pictures them, then Eve’s continuation. */
function Chain({
  guess,
  extension,
  scheme,
  accepted,
}: {
  guess: number;
  extension: Uint8Array;
  scheme: Scheme;
  accepted: boolean | null;
}) {
  const ref = useCanvas(
    (ctx, width) => {
      const left = 16;
      const right = width - 16;
      const prefix = guess + MESSAGE.length + sha256Padding(guess + MESSAGE.length).length;
      const tail = extension.length + sha256Padding(prefix + extension.length).length;
      const kindA = (i: number) => (i < guess ? INK.secret : i < guess + MESSAGE.length ? INK.plain : INK.dim);
      const kindB = (i: number) => (i < extension.length ? INK.attack : INK.dim);

      const row = (y: number, bytes: number, kind: (i: number) => string, start: string, end: string, endColour: string, title: string) => {
        label(ctx, title, left, y, INK.text);
        const blocks = bytes / 64;
        const gap = 34;
        const bw = (right - left - 40 - gap * (blocks - 1)) / blocks;
        const barY = y + 14;
        for (let b = 0; b < blocks; b++) {
          const x = left + 40 + b * (bw + gap);
          for (let j = 0; j < 64; j++) {
            ctx.fillStyle = kind(64 * b + j);
            ctx.fillRect(x + (j * bw) / 64, barY, bw / 64 + 0.3, 16);
          }
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
          ctx.strokeRect(x + 0.5, barY + 0.5, bw - 1, 15);
          // The compression function under each block.
          const fx = x + bw / 2;
          const fy = barY + 46;
          arrow(ctx, fx, barY + 18, 0, 16, 'rgba(148, 163, 184, 0.6)', 1.2);
          ctx.strokeStyle = INK.hash;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(fx, fy, 11, 0, 2 * Math.PI);
          ctx.stroke();
          label(ctx, 'f', fx, fy, INK.hash, 'center');
          const prevX = b === 0 ? left + 14 : x - gap - bw / 2 + 11;
          arrow(ctx, prevX, fy, fx - 11 - prevX, 0, INK.hash, 1.2);
          if (b === blocks - 1) arrow(ctx, fx + 11, fy, Math.max(8, right - 30 - fx - 11), 0, endColour, 1.5);
        }
        label(ctx, start, left + 6, barY + 46, start === 'IV' ? INK.measured : INK.hash, 'center');
        label(ctx, end, right - 4, barY + 62, endColour, 'right');
      };

      row(
        14,
        prefix,
        kindA,
        'IV',
        scheme === 'naive' ? 'MAC (Eve sees it)' : 'HMAC tag',
        INK.hash,
        scheme === 'naive'
          ? `What the server hashed, if the secret is ${guess} byte${guess === 1 ? '' : 's'}`
          : `What Eve assumes was hashed (the server really uses HMAC)`,
      );
      row(
        118,
        tail,
        kindB,
        'MAC',
        accepted === null ? 'forged MAC' : accepted ? 'forged MAC: accepted' : 'forged MAC: rejected',
        accepted === false ? INK.dim : INK.attack,
        'What Eve hashes next, starting from the MAC',
      );
    },
    [guess, extension, scheme, accepted],
  );
  return <canvas ref={ref} className="h-[220px] w-full" aria-label="The chain of compression functions, and Eve continuing it" />;
}

export function ExtendingAHash() {
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [scheme, setScheme] = useState<Scheme>('naive');
  const [guess, setGuess] = useState(8);
  const [extText, setExtText] = useState(DEFAULT_EXTENSION);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [sweeping, setSweeping] = useState(false);
  const [reveal, setReveal] = useState(false);
  const clock = useRef(0);

  const secret = useMemo(() => makeSecret(seed), [seed]);
  const server = useMemo(() => createMacServer(secret), [secret]);
  const knownMac = useMemo(() => (scheme === 'naive' ? server.mac(MESSAGE) : server.hmac(MESSAGE)), [server, scheme]);
  const extension = useMemo(() => utf8(extText), [extText]);
  const forgery = useMemo(() => lengthExtensionForge(knownMac, MESSAGE, guess, extension), [knownMac, guess, extension]);

  const last = attempts.length ? attempts[attempts.length - 1] : null;
  const lastForThis = last && last.guess === guess && last.scheme === scheme ? last : null;
  const success = attempts.find((a) => a.accepted && a.scheme === scheme) ?? null;
  const sweptAll = attempts.filter((a) => a.scheme === scheme).length >= MAX_GUESS + 1 && !success;
  const canReveal = success !== null || sweptAll;

  const send = (g: number): boolean => {
    const f = lengthExtensionForge(knownMac, MESSAGE, g, extension);
    if (!f) return false;
    const accepted = scheme === 'naive' ? server.verify(f.message, f.mac) : server.hmacVerify(f.message, f.mac);
    setAttempts((a) => [...a, { guess: g, accepted, scheme }]);
    return accepted;
  };

  useAnimationLoop((dt) => {
    clock.current += dt;
    if (clock.current < 0.12) return;
    clock.current = 0;
    const ok = send(guess);
    if (ok || guess >= MAX_GUESS) setSweeping(false);
    else setGuess(guess + 1);
  }, sweeping);

  const resetAttempts = () => {
    setSweeping(false);
    setAttempts([]);
    setReveal(false);
  };

  const parsed = forgery ? parseRequest(forgery.message) : null;
  const amount = parsed?.amount ?? '—';
  const accepted = lastForThis ? lastForThis.accepted : null;

  return (
    <DemoFrame>
      <div className="space-y-3 p-4">
        <EveSees>
          <HexLine name="request" text={`“${escapeBytes(MESSAGE)}”`} colour={INK.plain} />
          <HexLine name={scheme === 'naive' ? 'its MAC, SHA-256(secret ‖ request):' : 'its tag, HMAC(secret, request):'} text={digestHex(knownMac)} colour={INK.hash} />
          <div className="text-muted-foreground">
            The secret (and its length) stay on the server.{' '}
            {reveal ? (
              <span>
                Revealed as a check: {secret.length} bytes,{' '}
                <span className="break-all font-mono" style={{ color: INK.secret }}>
                  {toHex(secret, 1)}
                </span>
              </span>
            ) : null}
          </div>
        </EveSees>
        <Chain guess={guess} extension={extension} scheme={scheme} accepted={accepted} />
        {forgery && (
          <div className="space-y-1 text-xs">
            <HexLine name="state loaded from the MAC:" text={forgery.state.map(hex8).join(' ')} colour={INK.hash} />
            <HexLine name="glue padding (80, zeros, length in bits):" text={toHex(forgery.glue, 1)} colour={INK.measured} />
            <div>
              <span className="text-muted-foreground">forged request: </span>
              <span className="break-all font-mono">
                <span style={{ color: INK.plain }}>{escapeBytes(MESSAGE)}</span>
                <span style={{ color: INK.measured }}>{escapeBytes(forgery.glue)}</span>
                <span style={{ color: INK.attack }}>{escapeBytes(extension)}</span>
              </span>
            </div>
            <HexLine name="forged MAC:" text={digestHex(forgery.mac)} colour={INK.attack} />
          </div>
        )}
      </div>
      <DemoControls>
        <OptionGroup<Scheme>
          aria-label="Server’s MAC"
          options={[
            { value: 'naive', label: 'Server: SHA-256(secret ‖ message)' },
            { value: 'hmac', label: 'Server: HMAC-SHA-256' },
          ]}
          value={scheme}
          onValueChange={(v) => {
            setScheme(v);
            setSweeping(false);
            setReveal(false);
          }}
        />
        <LabeledSlider
          label="Eve’s guess at the secret’s length"
          value={guess}
          displayValue={`${guess} bytes`}
          min={0}
          max={MAX_GUESS}
          onValueChange={(g) => {
            setSweeping(false);
            setGuess(g);
          }}
          tone="rose"
        />
        <label className="block text-xs text-muted-foreground">
          <span className="mb-1 block">What Eve appends (up to {EXT_LIMIT} characters; the server keeps the last value of a repeated field)</span>
          <input
            type="text"
            value={extText}
            maxLength={EXT_LIMIT}
            spellCheck={false}
            autoComplete="off"
            onChange={(e) => {
              setSweeping(false);
              setExtText(Array.from(e.target.value).slice(0, EXT_LIMIT).join(''));
            }}
            className="w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm"
            style={{ color: INK.attack }}
          />
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <ActionButton primary onClick={() => send(guess)} disabled={sweeping}>
            Send the forgery
          </ActionButton>
        </div>
        <SimButtons
          running={sweeping}
          onToggle={() => {
            if (!sweeping && guess >= MAX_GUESS) setGuess(0);
            clock.current = 0;
            setSweeping(!sweeping);
          }}
          onStep={() => {
            if (!send(guess) && guess < MAX_GUESS) setGuess(guess + 1);
          }}
          onReset={() => {
            resetAttempts();
            setGuess(0);
          }}
        >
          <span className="text-xs text-muted-foreground">Try every length from here:</span>
        </SimButtons>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setReveal(true)} disabled={!canReveal || reveal}>
            Reveal the secret (a check)
          </ActionButton>
          <ActionButton
            onClick={() => {
              setSeed(freshSeed());
              resetAttempts();
            }}
          >
            New server secret
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={guess} label="guessed secret length, bytes" tone="rose" />
          <DemoStat value={attempts.filter((a) => a.scheme === scheme).length} label="forgeries sent" />
          <DemoStat
            value={accepted === null ? '—' : accepted ? 'accepted' : 'rejected'}
            label="server’s verdict on this guess"
            alarming={accepted === true}
          />
          <DemoStat value={accepted ? amount : '—'} label="amount the server would pay" tone="amber" />
        </div>
        <DemoCallout tone={accepted ? 'rose' : undefined}>
          {accepted
            ? `Accepted. Eve never learned the secret: she only guessed its length (${guess} bytes) and carried SHA-256 on from the MAC. The server reads user=${parsed?.user ?? '—'} and, since the last amount wins, amount=${amount}; the glue bytes just sit inside the first amount, which is overwritten.`
            : scheme === 'hmac'
              ? sweptAll
                ? `All ${MAX_GUESS + 1} lengths rejected. HMAC hashes the secret twice, inside and outside, so the published tag is the output of a second hash, not the state after the request; continuing from it computes nothing the server will ever check.`
                : 'The server now uses HMAC. Send the same forgery, or try every length.'
              : accepted === false
                ? `Rejected: with the wrong length, the glue (whose last bytes encode the total length) differs from what the server’s hash really added, so the server hashes different bytes. Try another length, or press Play to try them all.`
                : 'Choose a guess and send the forgery, or press Play to try every length in turn. Only the length matters, never the secret’s bytes.'}
        </DemoCallout>
        <Legend>
          <Key colour={INK.secret}>secret (unknown to Eve)</Key>
          <Key colour={INK.plain}>the visible request</Key>
          <Key colour={INK.measured}>glue padding</Key>
          <Key colour={INK.attack}>Eve’s extension</Key>
          <Key colour={INK.hash}>hash state and MAC</Key>
        </Legend>
        <DemoNote>
          The real SHA-256 and HMAC-SHA-256 (RFC 2104), checked against Node. Bytes outside printable ASCII are written \xNN. The server’s secret
          is 8 to 32 random bytes from a seeded generator; a real key comes from a secure generator, but no key length stops this attack, only
          a different construction.
        </DemoNote>
      </DemoControls>
    </DemoFrame>
  );
}
