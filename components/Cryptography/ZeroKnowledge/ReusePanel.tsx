'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ActionButton, DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { modPow } from '@/lib/crypto/bigint';
import { freshSeed, randomBelow, seededRng } from '@/lib/crypto/random';
import { randomScalar, schnorrCommitment, schnorrExtract, schnorrResponse, schnorrVerify } from '@/lib/crypto/zero-knowledge';
import { INK } from '../shared/canvas';
import { SimButtons } from '../shared/ui';
import { Field, Ladder, Num, short, useSteps, type LadderMessage } from './shared';
import { GROUP, PEGGY, VICTOR, keysFor } from './schnorr';

/**
 * Special soundness, as an attack. A careless Peggy answers two challenges with the same r, so the
 * same t: then s₁ − s₂ = (c₁ − c₂)·x, and Victor divides to get x. With fresh r each round the same
 * arithmetic gives a useless number.
 */

type Mode = 'reuse' | 'fresh';

const END = 6;

export function ReusePanel() {
  const [mode, setMode] = useState<Mode>('reuse');
  const [seed, setSeed] = useState(8);
  const steps = useSteps(END, 1.1);

  const run = useMemo(() => {
    const rng = seededRng(seed * 2311 + 5);
    const { x, y } = keysFor(seed);
    const r1 = randomScalar(GROUP, rng);
    const r2 = mode === 'reuse' ? r1 : randomScalar(GROUP, rng);
    const c1 = randomBelow(rng, GROUP.q);
    let c2 = randomBelow(rng, GROUP.q);
    if (c2 === c1) c2 = (c1 + BigInt(1)) % GROUP.q;
    const t1 = schnorrCommitment(GROUP, r1);
    const t2 = schnorrCommitment(GROUP, r2);
    const s1 = schnorrResponse(GROUP, x, r1, c1);
    const s2 = schnorrResponse(GROUP, x, r2, c2);
    const extracted = schnorrExtract(GROUP, c1, s1, c2, s2);
    const works = extracted !== null && modPow(GROUP.g, extracted, GROUP.p) === y;
    return {
      x,
      y,
      t1,
      t2,
      c1,
      c2,
      s1,
      s2,
      extracted,
      works,
      bothPass: schnorrVerify(GROUP, y, t1, c1, s1) && schnorrVerify(GROUP, y, t2, c2, s2),
    };
  }, [seed, mode]);

  const messages: LadderMessage[] = useMemo(
    () => [
      { from: 'left', text: 't₁ = g^r', sub: short(run.t1), colour: INK.hash },
      { from: 'right', text: 'c₁', sub: short(run.c1), colour: INK.public },
      { from: 'left', text: 's₁ = r + c₁x', sub: short(run.s1), colour: INK.public },
      {
        from: 'left',
        text: mode === 'reuse' ? 't₂ = t₁ again: the same r' : 't₂ = g^r′ (a fresh r′)',
        sub: short(run.t2),
        colour: mode === 'reuse' ? INK.attack : INK.hash,
      },
      { from: 'right', text: 'c₂', sub: short(run.c2), colour: INK.public },
      { from: 'left', text: mode === 'reuse' ? 's₂ = r + c₂x' : 's₂ = r′ + c₂x', sub: short(run.s2), colour: INK.public },
    ],
    [run, mode],
  );
  const peggy = useMemo(() => ({ ...PEGGY, notes: [{ text: `knows x`, colour: INK.secret }] }), []);
  const victor = useMemo(() => ({ ...VICTOR, notes: [{ text: 'computes (s₁ − s₂)/(c₁ − c₂)', colour: INK.attack }] }), []);
  const done = steps.t >= END;
  const verdict = run.works
    ? { text: `x = ${short(run.extracted)}, and g^x = y: Victor has Peggy’s secret`, colour: INK.attack }
    : { text: `(s₁ − s₂)/(c₁ − c₂) = ${short(run.extracted)}, but g raised to it ≠ y: nothing learned`, colour: INK.public };

  return (
    <>
      <Ladder
        left={peggy}
        right={victor}
        messages={messages}
        t={steps.t}
        verdict={verdict}
        ariaLabel="Peggy runs two rounds. When she reuses the same commitment, Victor combines her two answers to compute her secret x."
      />
      <DemoControls>
        <SimButtons running={steps.running} onToggle={steps.toggle} onStep={steps.step} onReset={steps.reset}>
          <ActionButton
            onClick={() => {
              setSeed(freshSeed());
              steps.replay();
            }}
          >
            New key and rounds
          </ActionButton>
        </SimButtons>
        <OptionGroup<Mode>
          aria-label="Peggy’s randomness"
          options={[
            { value: 'reuse', label: 'Peggy reuses r', tone: 'rose' },
            { value: 'fresh', label: 'fresh r each round' },
          ]}
          value={mode}
          onValueChange={(v) => {
            setMode(v);
            steps.finish();
          }}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1 rounded-lg border p-3">
            <div className="text-sm font-semibold" style={{ color: VICTOR.colour }}>
              What Victor saw
            </div>
            <Field name="t₁ =">
              <Num value={run.t1} colour={INK.hash} />
            </Field>
            <Field name="t₂ =">
              <Num value={run.t2} colour={run.t1 === run.t2 ? INK.attack : INK.hash} />
              {run.t1 === run.t2 && <span style={{ color: INK.attack }}> (the same)</span>}
            </Field>
            <Field name="c₁, s₁ =">
              <Num value={run.c1} colour={INK.public} />, <Num value={run.s1} colour={INK.public} />
            </Field>
            <Field name="c₂, s₂ =">
              <Num value={run.c2} colour={INK.public} />, <Num value={run.s2} colour={INK.public} />
            </Field>
          </div>
          <div className="space-y-1 rounded-lg border border-red-400/40 p-3">
            <div className="text-sm font-semibold" style={{ color: INK.attack }}>
              Victor’s extraction
            </div>
            <Field name="(s₁ − s₂)·(c₁ − c₂)⁻¹ mod q =">{done ? <Num value={run.extracted} colour={INK.attack} /> : '— after both rounds'}</Field>
            <Field name="Peggy’s real x =">
              {done ? <Num value={run.x} colour={INK.secret} /> : <span className="text-muted-foreground">— revealed at the end, as a check</span>}
            </Field>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <DemoStat value={run.bothPass ? 'yes' : 'no'} label="both rounds pass Victor’s check" tone="emerald" />
          <DemoStat value={mode === 'reuse' ? 'same' : 'different'} label="the two commitments t" alarming={mode === 'reuse'} />
          <DemoStat value={done ? (run.works ? 'recovered' : 'not recovered') : '—'} label="Peggy’s secret x" alarming={done && run.works} />
        </div>
        <DemoCallout tone={run.works ? 'rose' : 'emerald'}>
          {mode === 'reuse'
            ? 'Both rounds pass, and that is the problem. With the same r, s₁ − s₂ = (c₁ − c₂)·x mod q: one division and Victor has x. This is “special soundness”: anyone who can answer two challenges for one commitment must know x, which is exactly why a cheater cannot.'
            : 'With a fresh r′ the difference s₁ − s₂ = r − r′ + (c₁ − c₂)·x hides x behind r − r′, which Victor does not know. Each round needs new, secret randomness.'}
        </DemoCallout>
        <DemoNote>
          Red marks the leak and what it gives away; orange is Peggy’s secret. The same slip broke real signatures: a repeated nonce in ECDSA
          gives away the private key in exactly this way. See{' '}
          <Link href="/cryptography/elliptic-curves" className="text-primary underline underline-offset-2">
            Elliptic-Curve Cryptography
          </Link>
          .
        </DemoNote>
      </DemoControls>
    </>
  );
}
