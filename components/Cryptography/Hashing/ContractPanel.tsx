'use client';

import React, { useMemo, useRef, useState } from 'react';
import { DemoCallout, DemoControls, DemoNote, DemoStat, LabeledSlider } from '@/components/shared/DemoControls';
import { formatBig } from '@/lib/crypto/bigint';
import { utf8 } from '@/lib/crypto/bytes';
import {
  FAIR_CONTRACT,
  FRAUD_CONTRACT,
  contractSlots,
  contractVariant,
  meaningfulCollision,
  signFingerprint,
  truncatedHash,
  truncatedHex,
  verifyFingerprint,
  type ContractPart,
  type MeaningfulCollision,
} from '@/lib/crypto/hashing';
import { seededRng } from '@/lib/crypto/random';
import { generateKeyPair } from '@/lib/crypto/rsa';
import { ALICE, EVE, INK, useChunkedLoop } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { big, count } from './shared';

/**
 * Yuval’s attack. Eve drafts a fair contract and a fraudulent one, each with 22 places where either
 * of two phrasings will do, and hashes variants of both until a fair and a fraudulent variant share
 * a truncated SHA-256 fingerprint. Alice signs the fair one’s fingerprint (textbook RSA), and the
 * same signature verifies on the fraudulent one.
 */

const SLOTS = contractSlots(FAIR_CONTRACT);
const KEY_SEED = 0xa11ce;
const OPTION_COLOURS = [INK.plain, INK.key];

function Contract({
  title,
  colour,
  parts,
  other,
  index,
}: {
  title: string;
  colour: string;
  parts: readonly ContractPart[];
  other: readonly ContractPart[];
  index: number;
}) {
  const { pieces } = contractVariant(parts, Math.max(0, index));
  return (
    <div className="min-w-0 rounded-lg border p-3" style={{ borderColor: colour }}>
      <div className="mb-1 text-xs font-semibold" style={{ color: colour }}>
        {title}
      </div>
      <p className="whitespace-pre-wrap text-sm leading-relaxed">
        {pieces.map((p, i) => {
          if (p.slot !== null)
            return (
              <span
                key={i}
                className="rounded-sm px-0.5"
                style={{ color: OPTION_COLOURS[p.option], background: p.option ? 'rgba(251,191,36,0.12)' : 'rgba(56,189,248,0.12)' }}
              >
                {p.text}
              </span>
            );
          const differs = typeof other[i] === 'string' && other[i] !== parts[i];
          return (
            <span key={i} style={differs ? { color: INK.attack, fontWeight: 600 } : undefined}>
              {p.text}
            </span>
          );
        })}
      </p>
    </div>
  );
}

export function ContractPanel() {
  const [bits, setBits] = useState(28);
  const [running, setRunning] = useState(false);
  const [, setTick] = useState(0);
  const [rate, setRate] = useState<number | null>(null);
  const search = useRef<MeaningfulCollision | null>(null);
  const seed = useRef(7);
  const work = useRef({ hashes: 0, ms: 0 });

  const s = search.current;
  const found = s?.found ?? null;
  const fairIndex = found ? found.fair : (s?.lastFair ?? 0);
  const fraudIndex = found ? found.fraud : (s?.lastFraud ?? 0);
  const fairText = contractVariant(FAIR_CONTRACT, Math.max(0, fairIndex)).text;
  const fraudText = contractVariant(FRAUD_CONTRACT, Math.max(0, fraudIndex)).text;
  const fairHash = truncatedHash(utf8(fairText), bits) ?? 0;
  const fraudHash = truncatedHash(utf8(fraudText), bits) ?? 0;

  const fresh = (b = bits) => {
    seed.current++;
    search.current = meaningfulCollision(b, seed.current);
    return search.current;
  };

  useChunkedLoop(
    (budgetMs) => {
      let srch = search.current;
      if (!srch || srch.found || srch.exhausted) srch = fresh();
      if (!srch) return false;
      const start = performance.now();
      const before = srch.fairCount + srch.fraudCount;
      while (performance.now() - start < budgetMs && !srch.found && !srch.exhausted) srch.step(32);
      const ms = performance.now() - start;
      work.current.hashes += srch.fairCount + srch.fraudCount - before;
      work.current.ms += ms;
      if (work.current.ms > 50) setRate((work.current.hashes / work.current.ms) * 1000);
      setTick((t) => (t + 1) % 1_000_000);
      if (srch.found || srch.exhausted) {
        setRunning(false);
        return false;
      }
      return true;
    },
    running,
    { budgetMs: 12 },
  );

  const reset = () => {
    setRunning(false);
    search.current = null;
    setTick((t) => (t + 1) % 1_000_000);
  };

  // A real (textbook) RSA signature on the fingerprint, made only once a pair is found.
  const signature = useMemo(() => {
    if (!found) return null;
    const key = generateKeyPair(seededRng(KEY_SEED), 512);
    const sig = signFingerprint(fairText, bits, key);
    if (sig === null) return null;
    return {
      sig,
      fairOk: verifyFingerprint(fairText, bits, sig, key),
      fraudOk: verifyFingerprint(fraudText, bits, sig, key),
    };
  }, [found, fairText, fraudText, bits]);

  const half = 2 ** (bits / 2);
  const expectedEach = (Math.sqrt(Math.PI * 2 ** bits) / 2) | 0;
  const tried = s ? s.fairCount + s.fraudCount : 0;

  return (
    <>
      <div className="grid gap-3 p-4 md:grid-cols-2">
        <div className="space-y-1">
          <Contract title="The fair contract (Alice reads this)" colour={ALICE.colour} parts={FAIR_CONTRACT} other={FRAUD_CONTRACT} index={fairIndex} />
          <div className="text-xs">
            <span className="text-muted-foreground">fingerprint </span>
            <span className="font-mono" style={{ color: found ? INK.attack : INK.hash }}>
              {truncatedHex(fairHash, bits)}
            </span>
          </div>
        </div>
        <div className="space-y-1">
          <Contract title="The fraudulent contract (Eve keeps this)" colour={EVE.colour} parts={FRAUD_CONTRACT} other={FAIR_CONTRACT} index={fraudIndex} />
          <div className="text-xs">
            <span className="text-muted-foreground">fingerprint </span>
            <span className="font-mono" style={{ color: found ? INK.attack : INK.hash }}>
              {truncatedHex(fraudHash, bits)}
            </span>
          </div>
        </div>
      </div>
      <DemoControls>
        <LabeledSlider
          label="Fingerprint length (first bits of SHA-256)"
          value={bits}
          displayValue={`${bits} bits`}
          min={24}
          max={32}
          step={2}
          onValueChange={(b) => {
            setBits(b);
            reset();
          }}
        />
        <SimButtons
          running={running}
          onToggle={() => {
            if (!running && (!search.current || found)) fresh();
            setRunning(!running);
          }}
          onStep={() => {
            let srch = search.current;
            if (!srch || srch.found) srch = fresh();
            srch?.step(1);
            setTick((t) => (t + 1) % 1_000_000);
          }}
          onReset={reset}
          resetLabel="Reset"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={count(s?.fairCount ?? 0)} label="fair variants hashed" tone="blue" />
          <DemoStat value={count(s?.fraudCount ?? 0)} label="fraudulent variants hashed" tone="rose" />
          <DemoStat value={count(expectedEach)} label="expected of each: ≈ 0.89 · 2^(b/2)" />
          <DemoStat value={rate ? big(rate) : '—'} label="hashes a second, measured here" tone="amber" />
        </div>
        {found && signature ? (
          <DemoCallout tone="rose">
            {`Found after ${count(tried)} hashes (${(tried / half).toFixed(2)} × 2^${bits / 2}): both contracts have fingerprint ${truncatedHex(found.hash, bits)}. ${ALICE.name} reads the fair one and signs its fingerprint: s = ${formatBig(signature.sig, 24)}. The signature checks out on the fair contract (${signature.fairOk ? 'valid' : 'invalid'}) and, because only the fingerprint was signed, just as well on the fraudulent one (${signature.fraudOk ? 'valid' : 'invalid'}). ${EVE.name} now holds a signed sale of the house.`}
          </DemoCallout>
        ) : s?.exhausted ? (
          <DemoCallout>
            {`Every one of the 2^${SLOTS} variants of each contract has been tried without a match. That is astronomically unlikely at these sizes; press Play to try a different order.`}
          </DemoCallout>
        ) : (
          <DemoCallout>
            {`Each contract has ${SLOTS} places with two phrasings, so 2^${SLOTS} ≈ ${big(2 ** SLOTS)} versions that mean the same thing. Eve needs only about ${count(expectedEach)} of each before some fair version and some fraudulent version share a ${bits}-bit fingerprint: ${count(expectedEach)}² ≈ 2^${bits} pairs to compare. Press Play.`}
          </DemoCallout>
        )}
        <Legend>
          <Key colour={OPTION_COLOURS[0]}>first phrasing</Key>
          <Key colour={OPTION_COLOURS[1]}>second phrasing (or a double space)</Key>
          <Key colour={INK.attack}>where the contracts really differ</Key>
        </Legend>
        <DemoNote>
          While searching, the texts show the variants just tried. Fingerprints are the first b bits of the real SHA-256; the signature is
          textbook RSA with a 512-bit key on the fingerprint as a number, a toy (real signatures pad a full-length hash). With the full 256
          bits, the same attack would need about 2<sup>128</sup> variants of each contract.
        </DemoNote>
      </DemoControls>
    </>
  );
}
