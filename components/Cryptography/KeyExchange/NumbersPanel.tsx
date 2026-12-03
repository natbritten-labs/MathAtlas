'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider, OptionGroup } from '@/components/shared/DemoControls';
import { bitLength, formatBig } from '@/lib/crypto/bigint';
import { bsgsCost, diffieHellman, generatorOfSafePrimeGroup, randomExponent, safePrime } from '@/lib/crypto/discrete-log';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { ALICE, BOB, EVE, INK } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { ProtocolCanvas, PROTOCOL_END, STAGE_TEXT, stageIndex, useProtocol, type ProtocolTokens } from './protocol';

/**
 * The real protocol: a safe prime p = 2q + 1, a generator g of the subgroup of order q, secrets
 * a and b in [1, q − 1], public A = gᵃ mod p and B = gᵇ mod p, and the shared key Bᵃ = Aᵇ = gᵃᵇ mod p.
 * Eve's panel lists what she has and what she lacks; her obvious move, A·B = gᵃ⁺ᵇ, is not the key.
 */

type Size = 'tiny' | 'b32' | 'b64';

interface Group {
  p: bigint;
  q: bigint;
  g: bigint;
}

const SIZE_SEEDS: Record<Exclude<Size, 'tiny'>, [number, number]> = { b32: [32001, 32], b64: [64001, 64] };

function makeGroup(size: Size): Group {
  if (size === 'tiny') return { p: BigInt(23), q: BigInt(11), g: BigInt(2) };
  const [seed, bits] = SIZE_SEEDS[size];
  const { p, q } = safePrime(seededRng(seed), bits);
  return { p, q, g: generatorOfSafePrimeGroup(p) };
}

/** A big number shortened to fit under a disc. */
function short(v: bigint): string {
  const s = v.toString();
  return s.length <= 8 ? s : `${s.slice(0, 3)}…${s.slice(-3)}`;
}

function Value({ colour, name, value, pending }: { colour: string; name: React.ReactNode; value: bigint | null; pending?: string }) {
  return (
    <div className="text-xs">
      <span className="text-muted-foreground">{name} </span>
      {value === null ? (
        <span className="text-muted-foreground">— {pending}</span>
      ) : (
        <span className="break-all font-mono" style={{ color: colour }}>
          {formatBig(value, 80)}
        </span>
      )}
    </div>
  );
}

export function NumbersPanel() {
  const [size, setSize] = useState<Size>('tiny');
  const [seed, setSeed] = useState(1);
  const [tinyA, setTinyA] = useState(6);
  const [tinyB, setTinyB] = useState(9);
  const protocol = useProtocol();

  const group = useMemo(() => makeGroup(size), [size]);
  const { a, b } = useMemo(() => {
    if (size === 'tiny') return { a: BigInt(tinyA), b: BigInt(tinyB) };
    const rng = seededRng(seed * 7919 + (size === 'b32' ? 1 : 2));
    return { a: randomExponent(rng, group.q), b: randomExponent(rng, group.q) };
  }, [size, seed, tinyA, tinyB, group.q]);
  const run = useMemo(() => diffieHellman(group.p, group.g, a, b), [group, a, b]);
  const eveProduct = (run.A * run.B) % group.p;

  const t = protocol.t;
  const stage = stageIndex(t);
  const mixed = t >= 1;
  const sent = t >= 2;
  const done = t >= PROTOCOL_END;
  const agree = run.sharedAlice === run.sharedBob;

  const tokens: ProtocolTokens = useMemo(
    () => ({
      base: { fill: INK.panel, ring: INK.public, inner: 'g', caption: 'p, g', sub: `g = ${short(group.g)}` },
      aliceSecret: { fill: INK.panel, ring: INK.secret, inner: 'a', caption: 'secret', sub: short(a) },
      bobSecret: { fill: INK.panel, ring: INK.secret, inner: 'b', caption: 'secret', sub: short(b) },
      aliceSends: { fill: INK.panel, ring: INK.public, inner: 'A', caption: 'A = g^a', sub: short(run.A) },
      bobSends: { fill: INK.panel, ring: INK.public, inner: 'B', caption: 'B = g^b', sub: short(run.B) },
      aliceFinal: { fill: INK.panel, ring: INK.key, inner: 'K', caption: 'B^a', sub: short(run.sharedAlice) },
      bobFinal: { fill: INK.panel, ring: INK.key, inner: 'K', caption: 'A^b', sub: short(run.sharedBob) },
      eveGuess: { fill: INK.panel, ring: INK.attack, inner: '?', caption: 'A·B = g^(a+b)', sub: short(eveProduct) },
    }),
    [group.g, a, b, run, eveProduct],
  );

  const sizeOptions = [
    { value: 'tiny' as Size, label: 'p = 23' },
    { value: 'b32' as Size, label: '32-bit p' },
    { value: 'b64' as Size, label: '64-bit p' },
  ];

  const newSecrets = () => {
    const s = freshSeed();
    if (size === 'tiny') {
      const rng = seededRng(s);
      setTinyA(1 + Math.floor(rng() * 10));
      setTinyB(1 + Math.floor(rng() * 10));
    } else setSeed(s);
    protocol.restart();
  };

  return (
    <>
      <ProtocolCanvas
        tokens={tokens}
        t={t}
        ariaLabel="Alice and Bob each raise g to a secret power modulo p, swap the results over a public channel that Eve copies, and each raises what arrived to their own secret, getting the same key."
      />
      <DemoControls>
        <SimButtons running={protocol.running} onToggle={protocol.toggle} onStep={protocol.step} onReset={protocol.reset}>
          <ActionButton onClick={newSecrets}>New secrets</ActionButton>
        </SimButtons>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-muted-foreground">Prime</span>
          <OptionGroup<Size>
            aria-label="Size of the prime"
            options={sizeOptions}
            value={size}
            onValueChange={(v) => {
              setSize(v);
              protocol.restart();
            }}
          />
        </div>
        {size === 'tiny' && (
          <div className="grid gap-3 sm:grid-cols-2">
            <LabeledSlider
              label="Alice’s secret a"
              tone="orange"
              min={1}
              max={10}
              value={tinyA}
              onValueChange={(v) => {
                setTinyA(v);
                protocol.restart();
              }}
            />
            <LabeledSlider
              label="Bob’s secret b"
              tone="orange"
              min={1}
              max={10}
              value={tinyB}
              onValueChange={(v) => {
                setTinyB(v);
                protocol.restart();
              }}
            />
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1 rounded-lg border p-3">
            <div className="text-sm font-semibold" style={{ color: ALICE.colour }}>
              Alice
            </div>
            <Value colour={INK.secret} name="secret a =" value={a} />
            <Value colour={INK.public} name={<>sends A = g<sup>a</sup> mod p =</>} value={mixed ? run.A : null} pending="after step 2" />
            <Value colour={INK.key} name={<>key B<sup>a</sup> mod p =</>} value={done ? run.sharedAlice : null} pending="after step 4" />
          </div>
          <div className="space-y-1 rounded-lg border border-red-400/40 p-3">
            <div className="text-sm font-semibold" style={{ color: EVE.colour }}>
              Eve has
            </div>
            <Value colour={INK.public} name="p =" value={group.p} />
            <Value colour={INK.public} name="g =" value={group.g} />
            <Value colour={INK.public} name="A =" value={sent ? run.A : null} pending="not sent yet" />
            <Value colour={INK.public} name="B =" value={sent ? run.B : null} pending="not sent yet" />
            <div className="pt-1 text-xs text-muted-foreground">
              She needs a or b: the exponent that turns g into A. Her obvious move, A·B mod p, gives g<sup>a+b</sup>
              {done ? (
                <>
                  {' '}
                  = <span className="break-all font-mono" style={{ color: INK.attack }}>{formatBig(eveProduct, 80)}</span>, not the key.
                </>
              ) : (
                ', not the key.'
              )}
            </div>
          </div>
          <div className="space-y-1 rounded-lg border p-3">
            <div className="text-sm font-semibold" style={{ color: BOB.colour }}>
              Bob
            </div>
            <Value colour={INK.secret} name="secret b =" value={b} />
            <Value colour={INK.public} name={<>sends B = g<sup>b</sup> mod p =</>} value={mixed ? run.B : null} pending="after step 2" />
            <Value colour={INK.key} name={<>key A<sup>b</sup> mod p =</>} value={done ? run.sharedBob : null} pending="after step 4" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${bitLength(group.p)} bits`} label="size of p" />
          <DemoStat value={formatBig(group.q, 12)} label="order q of g: secrets run from 1 to q − 1" />
          <DemoStat value={done ? (agree ? 'equal' : 'differ') : '—'} label="Alice’s key = Bob’s key" alarming={done && !agree} />
          <DemoStat value="≥ 2048 bits" label="p in real finite-field Diffie–Hellman" tone="amber" />
        </div>
        <DemoCallout tone={done ? 'emerald' : undefined}>
          <strong>Step {stage + 1} of 4.</strong> {STAGE_TEXT[stage]}
          {done && ' Both computed g^(ab) mod p, because (g^b)^a = g^(ba) = g^(ab) = (g^a)^b.'}
        </DemoCallout>
        <DemoNote>
          Orange marks a secret, emerald a value sent in public, amber the shared key, red Eve. p is a safe prime, p = 2q + 1 with q prime,
          and g = {group.g.toString()} generates the {formatBig(group.q, 12)} squares modulo p. None of these sizes is safe: baby-step giant-step (the next demo) needs only
          about {bsgsCost(group.q).toLocaleString('en-US')} steps here. Real keys use secrets from a secure random generator and primes of 2048 bits
          or more, or elliptic curves.
        </DemoNote>
      </DemoControls>
    </>
  );
}
