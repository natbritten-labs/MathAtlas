'use client';

import React, { useMemo, useState } from 'react';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { bitLength } from '@/lib/crypto/bigint';
import { freshSeed, randomBelow, seededRng } from '@/lib/crypto/random';
import { randomScalar, schnorrCommitment, schnorrResponse, schnorrSides } from '@/lib/crypto/zero-knowledge';
import { INK } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { Field, Ladder, Num, short, useSteps, type LadderMessage } from './shared';
import { GROUP, PEGGY, VICTOR, keysFor } from './schnorr';

/**
 * One honest round of Schnorr identification: Peggy sends t = gʳ, Victor replies with a random
 * challenge c, Peggy answers s = r + c·x mod q, and Victor checks gˢ = t·yᶜ (mod p).
 */

export function HonestPanel() {
  const [keySeed, setKeySeed] = useState(1);
  const [roundSeed, setRoundSeed] = useState(1);
  const steps = useSteps(3, 0.75);
  const { x, y } = useMemo(() => keysFor(keySeed), [keySeed]);
  const { r, c } = useMemo(() => {
    const rng = seededRng(roundSeed * 31 + 7);
    return { r: randomScalar(GROUP, rng), c: randomBelow(rng, GROUP.q) };
  }, [roundSeed]);
  const t = useMemo(() => schnorrCommitment(GROUP, r), [r]);
  const s = useMemo(() => schnorrResponse(GROUP, x, r, c), [x, r, c]);
  const { left, right } = useMemo(() => schnorrSides(GROUP, y, t, c, s), [y, t, c, s]);
  const ok = left === right;
  const stage = Math.min(3, Math.floor(steps.t + 1e-9));

  const messages: LadderMessage[] = useMemo(
    () => [
      { from: 'left', text: 'commitment t = g^r mod p', sub: short(t), colour: INK.hash },
      { from: 'right', text: 'random challenge c', sub: short(c), colour: INK.public },
      { from: 'left', text: 'response s = r + c·x mod q', sub: short(s), colour: INK.public },
    ],
    [t, c, s],
  );
  const peggy = useMemo(
    () => ({ ...PEGGY, notes: [{ text: `knows x = ${short(x)}`, colour: INK.secret }, { text: `picks r = ${short(r)}`, colour: INK.secret }] }),
    [x, r],
  );
  const victor = useMemo(
    () => ({ ...VICTOR, notes: [{ text: `knows y = ${short(y)}`, colour: INK.public }, { text: 'and p, q, g', colour: INK.public }] }),
    [y],
  );
  const verdict = ok
    ? { text: `g^s = t·y^c mod p = ${short(left)}: Victor accepts`, colour: INK.public }
    : { text: 'g^s ≠ t·y^c: Victor rejects', colour: INK.attack };

  const STAGES = [
    'Peggy picks a fresh random r, keeps it secret, and sends t = g^r. This commits her before she sees the question.',
    'Victor replies with a random challenge c. Peggy could not have known it when she chose t.',
    'Peggy answers s = r + c·x mod q. On its own s looks random, because r is random and secret.',
    'Victor checks g^s = t·y^c. It holds because g^s = g^(r + cx) = g^r·(g^x)^c = t·y^c.',
  ];

  return (
    <>
      <Ladder
        left={peggy}
        right={victor}
        messages={messages}
        t={steps.t}
        verdict={verdict}
        ariaLabel="Peggy sends a commitment t, Victor sends a challenge c, Peggy sends a response s, and Victor checks that g to the s equals t times y to the c."
      />
      <DemoControls>
        <SimButtons running={steps.running} onToggle={steps.toggle} onStep={steps.step} onReset={steps.reset}>
          <ActionButton
            onClick={() => {
              setRoundSeed(freshSeed());
              steps.replay();
            }}
          >
            New round
          </ActionButton>
          <ActionButton
            onClick={() => {
              setKeySeed(freshSeed());
              setRoundSeed(freshSeed());
              steps.finish();
            }}
          >
            New key pair
          </ActionButton>
        </SimButtons>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1 rounded-lg border p-3">
            <div className="text-sm font-semibold" style={{ color: INK.public }}>
              Public
            </div>
            <Field name="p =">
              <Num value={GROUP.p} colour={INK.public} />
            </Field>
            <Field name="q =">
              <Num value={GROUP.q} colour={INK.public} />
            </Field>
            <Field name="g =">
              <Num value={GROUP.g} colour={INK.public} />
            </Field>
            <Field name={<>y = g<sup>x</sup> mod p =</>}>
              <Num value={y} colour={INK.public} />
            </Field>
          </div>
          <div className="space-y-1 rounded-lg border p-3">
            <div className="text-sm font-semibold" style={{ color: PEGGY.colour }}>
              The round
            </div>
            <Field name="t =">
              <Num value={t} colour={INK.hash} />
            </Field>
            <Field name="c =">{stage >= 2 ? <Num value={c} colour={INK.public} /> : <span className="text-muted-foreground">— not sent yet</span>}</Field>
            <Field name="s =">{stage >= 3 ? <Num value={s} colour={INK.public} /> : <span className="text-muted-foreground">— not sent yet</span>}</Field>
            <Field name={<>g<sup>s</sup> mod p =</>}>{stage >= 3 ? <Num value={left} colour={INK.measured} /> : '—'}</Field>
            <Field name={<>t·y<sup>c</sup> mod p =</>}>{stage >= 3 ? <Num value={right} colour={INK.measured} /> : '—'}</Field>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${bitLength(GROUP.p)} bits`} label="size of p" />
          <DemoStat value={`${bitLength(GROUP.q)} bits`} label="size of the group order q" />
          <DemoStat value={stage >= 3 ? (ok ? 'accepts' : 'rejects') : '—'} label="Victor’s check" alarming={stage >= 3 && !ok} />
          <DemoStat value="256 bits" label="group order in real use (curves)" tone="amber" />
        </div>
        <DemoCallout tone={stage >= 3 && ok ? 'emerald' : undefined}>
          <strong>Step {Math.min(stage + 1, 4)} of 4.</strong> {STAGES[stage]}
        </DemoCallout>
        <DemoNote>
          Orange is Peggy’s secret, violet her commitment, emerald what is public or sent. Here q has {bitLength(GROUP.q)} bits, so the secret x could be
          found by baby-step giant-step in about 2<sup>{Math.ceil(bitLength(GROUP.q) / 2)}</sup> steps; real systems use groups of order about 2<sup>256</sup>, where that would take
          about 2<sup>128</sup>. The randomness comes from a seeded generator; real provers use a secure one.
        </DemoNote>
      </DemoControls>
    </>
  );
}
