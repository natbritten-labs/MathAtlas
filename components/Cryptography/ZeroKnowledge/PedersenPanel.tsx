'use client';

import React, { useMemo, useState } from 'react';
import {
  ActionButton,
  DemoCallout,
  DemoControls,
  DemoNote,
  DemoStat,
  LabeledSlider,
  ToggleButton,
} from '@/components/shared/DemoControls';
import { bitLength } from '@/lib/crypto/bigint';
import { pedersenCommit, pedersenEquivocate, pedersenSetup, primeOrderGroup, randomScalar } from '@/lib/crypto/zero-knowledge';
import { freshSeed, seededRng } from '@/lib/crypto/random';
import { INK } from '../shared/canvas';
import { Field, Num } from './shared';

/**
 * Pedersen commitments C = gᵐhʳ mod p in the subgroup of prime order q of a 64-bit safe prime.
 * Every value m has exactly one r that gives a particular C, so C reveals nothing about m (perfect
 * hiding); but whoever knows τ = log_g h can compute that r, and so open C as anything (binding
 * rests on the discrete logarithm staying hard).
 */

const GROUP = primeOrderGroup(1991, 64);
const TRAPDOOR = randomScalar(GROUP, seededRng(1991));
const PARAMS = pedersenSetup(GROUP, TRAPDOOR);
const B = (n: number) => BigInt(n);

export function PedersenPanel() {
  const [m, setM] = useState(42);
  const [seed, setSeed] = useState(5);
  const [trapdoor, setTrapdoor] = useState(false);
  const [m2, setM2] = useState(7);

  const r = useMemo(() => randomScalar(GROUP, seededRng(seed)), [seed]);
  const C = useMemo(() => pedersenCommit(PARAMS, B(m), r), [m, r]);
  const r2 = useMemo(() => pedersenEquivocate(PARAMS, TRAPDOOR, B(m), r, B(m2)), [m, r, m2]);
  const C2 = r2 === null ? null : pedersenCommit(PARAMS, B(m2), r2);
  const fake = trapdoor && C2 !== null && C2 === C;
  const openings = useMemo(
    () =>
      [0, 1, 2, 99].map((v) => {
        const rv = pedersenEquivocate(PARAMS, TRAPDOOR, B(m), r, B(v));
        return { v, rv, ok: rv !== null && pedersenCommit(PARAMS, B(v), rv) === C };
      }),
    [m, r, C],
  );

  return (
    <>
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        <div className="space-y-1 rounded-lg border p-3">
          <div className="text-sm font-semibold" style={{ color: INK.public }}>
            Public set-up
          </div>
          <Field name="p =">
            <Num value={GROUP.p} colour={INK.public} />
          </Field>
          <Field name="q = (p − 1)/2 =">
            <Num value={GROUP.q} colour={INK.public} />
          </Field>
          <Field name="g =">
            <Num value={GROUP.g} colour={INK.public} />
          </Field>
          <Field name="h =">
            <Num value={PARAMS.h} colour={INK.public} />
          </Field>
          <Field name={<>trapdoor τ = log<sub>g</sub> h =</>}>
            {trapdoor ? <Num value={TRAPDOOR} colour={INK.attack} /> : <span className="text-muted-foreground">— thrown away at set-up</span>}
          </Field>
        </div>
        <div className="space-y-1 rounded-lg border p-3">
          <div className="text-sm font-semibold" style={{ color: INK.hash }}>
            Alice’s commitment
          </div>
          <Field name="value m =">
            <span className="font-mono" style={{ color: INK.plain }}>
              {m}
            </span>
          </Field>
          <Field name="randomness r =">
            <Num value={r} colour={INK.secret} />
          </Field>
          <Field name={<>C = g<sup>m</sup>h<sup>r</sup> mod p =</>}>
            <Num value={C} colour={INK.hash} />
          </Field>
          {trapdoor && (
            <>
              <div className="pt-2 text-sm font-semibold" style={{ color: INK.attack }}>
                Opening it as m′ = {m2}
              </div>
              <Field name="r′ = r + (m − m′)/τ mod q =">
                <Num value={r2} colour={INK.attack} />
              </Field>
              <Field name={<>g<sup>m′</sup>h<sup>r′</sup> mod p =</>}>
                <Num value={C2} colour={fake ? INK.hash : INK.attack} />
              </Field>
            </>
          )}
        </div>
      </div>
      <div className="mx-4 overflow-x-auto rounded-lg border p-3">
        <div className="mb-1 text-xs text-muted-foreground">
          The same C opens to other values too. Each has exactly one matching r′ (found here with τ, to show that it exists):
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="pr-3 font-normal">value m′</th>
              <th className="pr-3 font-normal">matching r′</th>
              <th className="font-normal">gives C</th>
            </tr>
          </thead>
          <tbody>
            {openings.map((o) => (
              <tr key={o.v}>
                <td className="pr-3 font-mono" style={{ color: INK.plain }}>
                  {o.v}
                </td>
                <td className="break-all pr-3 font-mono" style={{ color: INK.secret }}>
                  {o.rv === null ? '—' : o.rv.toString()}
                </td>
                <td style={{ color: o.ok ? INK.public : INK.attack }}>{o.ok ? 'yes' : 'no'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <DemoControls className="mt-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <LabeledSlider label="Alice’s value m" tone="cyan" min={0} max={100} value={m} onValueChange={setM} />
          {trapdoor && <LabeledSlider label="Value m′ she claims later" tone="rose" min={0} max={100} value={m2} onValueChange={setM2} />}
        </div>
        <div className="flex flex-wrap gap-2">
          <ActionButton onClick={() => setSeed(freshSeed())}>New randomness r</ActionButton>
          <ToggleButton pressed={trapdoor} onPressedChange={setTrapdoor} tone="rose">
            Give Alice the trapdoor τ
          </ToggleButton>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <DemoStat value={`${bitLength(GROUP.p)} bits`} label="size of p" />
          <DemoStat value="perfect" label="hiding: C fits every m equally well" tone="emerald" />
          <DemoStat value={trapdoor ? 'broken' : 'holds'} label="binding (needs τ secret)" alarming={trapdoor} />
          <DemoStat value={trapdoor ? (fake ? 'yes' : 'no') : '—'} label={<>g<sup>m′</sup>h<sup>r′</sup> = C</>} alarming={fake} />
        </div>
        <DemoCallout tone={trapdoor ? 'rose' : undefined}>
          {trapdoor
            ? `With τ, Alice opens the same C as ${m2} instead of ${m}: since h = g^τ, the commitment is g^(m + τr), and she just solves m + τr = m′ + τr′ for r′. Binding depends on nobody knowing τ.`
            : 'Unlike a hash, this envelope hides perfectly: for every value there is one r that fits, so even unlimited computing power learns nothing about m. The price is that binding is only as strong as the discrete logarithm.'}
        </DemoCallout>
        <DemoNote>
          Sky blue is the value, orange the randomness, violet the commitment, red the trapdoor and what it forges. Real Pedersen commitments use
          256-bit elliptic-curve groups, where h is made from a hash so that no one ever knows τ.
        </DemoNote>
      </DemoControls>
    </>
  );
}
