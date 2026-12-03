'use client';

import React, { useDeferredValue, useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, OptionGroup } from '@/components/shared/DemoControls';
import { mod } from '@/lib/crypto/bigint';
import { utf8 } from '@/lib/crypto/bytes';
import { ecEqual, ecMultiply } from '@/lib/crypto/ec';
import { ecdsaSign, ecdsaVerify, hashToInt, recoverKeyFromReusedNonce, reusedNonceScenario, rfc6979Nonce } from '@/lib/crypto/ecdsa';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { sha256 } from '@/lib/crypto/sha256';
import { ALICE, EVE, INK } from '../shared/canvas';
import { Key, Legend, SimButtons } from '../shared/ui';
import { capMessage, EveSees, StepCard, TheFix } from '../RSA/shared';
import { Val, protocolCurve, showNum, showPoint, useStepper } from './shared';

/**
 * Eve's attack on a flawed signer who used one nonce for two signatures. She sees the two messages,
 * the two signatures and Alice's public key; equal r gives the reuse away, two subtractions and two
 * divisions modulo n give k and then d, and with d she signs a message of her own that verifies.
 * Alice's real k and d appear only at the last step, as a check.
 */

const LAST = 5;
const MAX = 120;

type Choice = 'toy' | 'k1';

function MessageBox({ label, value, onChange, colour }: { label: string; value: string; onChange: (v: string) => void; colour: string }) {
  return (
    <label className="block min-w-0 text-xs">
      <span className="mb-1 block text-muted-foreground">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(capMessage(e.target.value, MAX))}
        className="w-full rounded-md border bg-background px-2 py-1.5 font-mono text-sm"
        style={{ color: colour }}
        aria-label={label}
      />
    </label>
  );
}

export function ReusedNoncePanel() {
  const [choice, setChoice] = useState<Choice>('k1');
  const curve = protocolCurve(choice);
  const { E, G, n, big } = curve;
  const [seed, setSeed] = useState(42);
  const [m1, setM1] = useState('Send 10 coins to Bob');
  const [m2, setM2] = useState('Send 25 coins to Bob');
  const [m3, setM3] = useState('Send every coin to Eve');
  const d1 = useDeferredValue(m1);
  const d2 = useDeferredValue(m2);
  const d3 = useDeferredValue(m3);
  const stepper = useStepper(LAST);
  const s = stepper.stage;

  const sc = useMemo(() => reusedNonceScenario(E, G, n, seededRng(seed), sha256(utf8(d1)), sha256(utf8(d2))), [E, G, n, seed, d1, d2]);
  const rec = useMemo(() => (sc.sig1 && sc.sig2 ? recoverKeyFromReusedNonce(sc.sig1, sc.sig2, sc.h1, sc.h2, n) : null), [sc, n]);
  const check = useMemo(() => (rec ? ecMultiply(E, rec.d, G) : undefined), [rec, E, G]);
  const forged = useMemo(() => {
    if (!rec) return null;
    const hash = sha256(utf8(d3));
    const sig = ecdsaSign(E, G, n, rec.d, hash, rfc6979Nonce(rec.d, hash, n));
    return sig && { sig, valid: ecdsaVerify(E, G, n, sc.Q, hash, sig), e: hashToInt(hash, n) };
  }, [rec, d3, E, G, n, sc.Q]);

  const sameR = !!sc.sig1 && !!sc.sig2 && sc.sig1.r === sc.sig2.r;
  const reset = () => stepper.finish();
  const rBox = (v: bigint | undefined) => (
    <span className="rounded px-0.5" style={{ background: s >= 1 ? 'rgba(250, 204, 21, 0.18)' : undefined, color: s >= 1 ? INK.changed : INK.public }}>
      {showNum(v, big)}
    </span>
  );

  return (
    <DemoControls className="border-t-0">
      <div className="flex flex-wrap items-center gap-2">
        <OptionGroup<Choice>
          aria-label="Curve"
          options={[
            { value: 'toy', label: 'Toy curve (1019 points)' },
            { value: 'k1', label: 'secp256k1' },
          ]}
          value={choice}
          onValueChange={(c) => {
            setChoice(c);
            reset();
          }}
        />
        <ActionButton
          onClick={() => {
            setSeed(freshSeed());
            reset();
          }}
        >
          New flawed signer
        </ActionButton>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <MessageBox label="Alice signs message 1" value={m1} onChange={setM1} colour={INK.plain} />
        <MessageBox label="…and message 2, with the same nonce" value={m2} onChange={setM2} colour={INK.plain} />
      </div>
      <SimButtons running={stepper.running} onToggle={stepper.toggle} onStep={stepper.step} onReset={stepper.reset} />

      <EveSees>
        <Val name="message 1 and its signature (r, s):" value={<>“{d1}”</>} colour={INK.plain} mono={false} />
        <Val name={<>r<sub>1</sub> =</>} value={rBox(sc.sig1?.r)} />
        <Val name={<>s<sub>1</sub> =</>} value={showNum(sc.sig1?.s, big)} colour={INK.public} />
        <Val name="message 2 and its signature:" value={<>“{d2}”</>} colour={INK.plain} mono={false} />
        <Val name={<>r<sub>2</sub> =</>} value={rBox(sc.sig2?.r)} />
        <Val name={<>s<sub>2</sub> =</>} value={showNum(sc.sig2?.s, big)} colour={INK.public} />
        <Val name="Alice’s public key Q =" value={showPoint(sc.Q, big)} colour={INK.public} />
      </EveSees>

      <div className="grid gap-3 md:grid-cols-2">
        <StepCard index={1} title="Notice the repeat" lit={s >= 1} colour={INK.changed}>
          <div className="text-xs leading-relaxed">
            {sameR
              ? 'r₁ = r₂. Since r is the x-coordinate of k·G, both signatures were made with the same nonce k.'
              : 'The signer failed to produce two signatures.'}
          </div>
        </StepCard>
        <StepCard index={2} title="Solve for the nonce" lit={s >= 2} colour={EVE.colour}>
          <div className="text-xs text-slate-400">
            s<sub>1</sub> − s<sub>2</sub> = k<sup>−1</sup>(h<sub>1</sub> − h<sub>2</sub>), so k = (h<sub>1</sub> − h<sub>2</sub>) / (s
            <sub>1</sub> − s<sub>2</sub>) mod n
          </div>
          <Val name={<>h<sub>1</sub> − h<sub>2</sub> mod n =</>} value={showNum(mod(sc.h1 - sc.h2, n), big)} colour={INK.hash} />
          <Val name={<>s<sub>1</sub> − s<sub>2</sub> mod n =</>} value={sc.sig1 && sc.sig2 ? showNum(mod(sc.sig1.s - sc.sig2.s, n), big) : '—'} />
          <Val name="k =" value={showNum(rec?.k, big)} colour={INK.attack} />
          {!rec && (
            <div className="text-xs text-amber-300">
              s₁ = s₂: the two hashes agree modulo n (the same message, or a coincidence on the toy curve), so both signatures say the same
              thing and there is nothing to solve. Change one message.
            </div>
          )}
        </StepCard>
        <StepCard index={3} title="Solve for the private key" lit={s >= 3} colour={EVE.colour}>
          <div className="text-xs text-slate-400">
            s<sub>1</sub>k = h<sub>1</sub> + r·d, so d = (s<sub>1</sub>k − h<sub>1</sub>) / r mod n
          </div>
          <Val name="d =" value={showNum(rec?.d, big)} colour={INK.attack} />
        </StepCard>
        <StepCard index={4} title="Check it against the public key" lit={s >= 4} colour={EVE.colour}>
          <Val name="d·G =" value={showPoint(check, big)} colour={INK.attack} />
          <div className="text-xs" style={{ color: check !== undefined && ecEqual(check, sc.Q) ? INK.accent : INK.attack }}>
            {check === undefined ? '—' : ecEqual(check, sc.Q) ? 'Equals Alice’s public key Q: Eve has the private key.' : 'Does not match Q.'}
          </div>
        </StepCard>
      </div>
      <StepCard index={5} title="Sign as Alice" lit={s >= 5} colour={EVE.colour}>
        <MessageBox label="Eve’s message" value={m3} onChange={setM3} colour={INK.attack} />
        <Val name="signature r =" value={showNum(forged?.sig.r, big)} colour={INK.attack} />
        <Val name="s =" value={showNum(forged?.sig.s, big)} colour={INK.attack} />
        <div className="text-sm font-semibold" style={{ color: forged?.valid ? INK.attack : INK.dim }}>
          {forged ? (forged.valid ? 'Verifies with Alice’s public key: anyone checking will believe Alice signed it.' : 'Does not verify.') : '—'}
        </div>
        <div className="mt-2 border-t border-slate-700 pt-2 text-xs">
          <span style={{ color: ALICE.colour }}>Alice’s actual secrets, for comparison:</span> k ={' '}
          <span className="break-all font-mono" style={{ color: INK.secret }}>
            {showNum(sc.k, big)}
          </span>
          , d ={' '}
          <span className="break-all font-mono" style={{ color: INK.secret }}>
            {showNum(sc.d, big)}
          </span>
          {rec && <span style={{ color: INK.accent }}>{rec.k === sc.k && rec.d === sc.d ? ' — both match.' : ' — they differ.'}</span>}
        </div>
      </StepCard>

      <DemoCallout>
        Two signatures, one nonce: two equations s = k<sup>−1</sup>(h + r·d) with the same two unknowns, k and d. Two linear equations
        modulo n, and both unknowns fall out. No curve arithmetic was needed to break it, only to check.
      </DemoCallout>
      <TheFix>
        Never let k repeat or be guessable. RFC 6979 derives k from the private key and the message hash, so different messages get
        unrelated nonces and the same message the same signature; Ed25519 builds this in.
      </TheFix>
      <Legend>
        <Key colour={INK.plain}>messages</Key>
        <Key colour={INK.public}>public values</Key>
        <Key colour={INK.changed}>the repeated r</Key>
        <Key colour={INK.attack}>what Eve recovers</Key>
        <Key colour={INK.secret}>Alice’s real secrets</Key>
      </Legend>
      <DemoNote>
        h<sub>1</sub> and h<sub>2</sub> are the SHA-256 hashes as numbers (their leftmost bits on the toy curve). The flawed signer’s key
        and nonce come from a seeded generator; real signers must use a secure generator or RFC 6979. secp256k1 numbers are in hexadecimal,
        in 32-bit groups.
      </DemoNote>
    </DemoControls>
  );
}
