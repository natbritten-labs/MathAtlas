'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { DemoCallout, DemoControls, DemoNote, DemoStat, OptionGroup } from '@/components/shared/DemoControls';
import { type MistakeKind, LESSON_ATTACKS, MISTAKE_KINDS } from '@/lib/crypto/status';
import { CRYPTOGRAPHY_PAGES } from '@/lib/cryptography-config';
import { INK } from '../shared/canvas';
import { Dark } from './shared';

/**
 * What each lesson's attack needed: a matrix of attack, the mistake that made it possible and the
 * fix, linking back to every lesson. Choose a kind of mistake to light up its rows.
 */

const KIND_COLOUR: Record<MistakeKind, string> = {
  leak: INK.cipher,
  reuse: INK.key,
  size: INK.lattice,
  quantum: INK.quantum,
};

const titleOf = (slug: string) => CRYPTOGRAPHY_PAGES.find((p) => p.slug === slug)?.title ?? slug;
const numberOf = (slug: string) => CRYPTOGRAPHY_PAGES.findIndex((p) => p.slug === slug) + 1;

export function RecapPanel() {
  const [kind, setKind] = useState<MistakeKind | 'all'>('all');
  const count = (k: MistakeKind) => LESSON_ATTACKS.filter((a) => a.kind === k).length;
  const lit = LESSON_ATTACKS.filter((a) => kind === 'all' || a.kind === kind);

  return (
    <>
      <Dark>
        <div className="relative max-h-[420px] overflow-auto rounded-md border border-slate-800">
          <table className="w-full min-w-[640px] text-[11px]">
            <thead className="sticky top-0 bg-slate-950">
              <tr className="text-left text-slate-500">
                <th className="px-2 py-1 font-normal">lesson</th>
                <th className="px-2 py-1 font-normal">the attack</th>
                <th className="px-2 py-1 font-normal">what made it possible</th>
                <th className="px-2 py-1 font-normal">the fix</th>
              </tr>
            </thead>
            <tbody className="text-slate-300">
              {LESSON_ATTACKS.map((a) => {
                const on = kind === 'all' || a.kind === kind;
                return (
                  <tr key={a.slug} className="align-top transition-opacity" style={{ opacity: on ? 1 : 0.3 }}>
                    <td className="px-2 py-1.5">
                      <Link href={`/cryptography/${a.slug}`} className="font-semibold text-primary underline underline-offset-2">
                        {numberOf(a.slug)}. {titleOf(a.slug)}
                      </Link>
                      <div className="text-slate-500">{a.demo}</div>
                    </td>
                    <td className="px-2 py-1.5" style={{ color: on ? INK.attack : undefined }}>
                      {a.attack}
                    </td>
                    <td className="px-2 py-1.5">
                      <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: KIND_COLOUR[a.kind] }} />
                      {a.mistake}
                    </td>
                    <td className="px-2 py-1.5" style={{ color: on ? INK.public : undefined }}>
                      {a.fix}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Dark>
      <DemoControls>
        <OptionGroup<MistakeKind | 'all'>
          aria-label="Kind of mistake"
          options={[
            { value: 'all', label: 'All attacks' },
            ...MISTAKE_KINDS.map((k) => ({ value: k.id, label: `${k.label} (${count(k.id)})` })),
          ]}
          value={kind}
          onValueChange={setKind}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {MISTAKE_KINDS.map((k) => (
            <DemoStat key={k.id} value={count(k.id)} label={k.label} />
          ))}
        </div>
        <DemoCallout>
          {kind === 'all'
            ? `Thirteen lessons, thirteen breaks. In ${count('leak') + count('reuse')} of them the mathematics was fine and the way it was used gave the secret away; in ${count('size')} the parameters were toy-sized on purpose, and the real sizes are far out of reach; one waits on a quantum computer.`
            : `${lit.length} attack${lit.length === 1 ? '' : 's'}: ${lit.map((a) => titleOf(a.slug)).join(', ')}.`}
        </DemoCallout>
        <DemoNote>
          Attack in red, fix in emerald; the dot marks the kind of mistake. Every attack in the module ran on its own generated data at toy sizes. Choose a kind to
          dim the others; each lesson name links back to it.
        </DemoNote>
      </DemoControls>
    </>
  );
}
