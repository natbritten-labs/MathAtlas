'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { DemoControls, DemoNote, DemoStat } from '@/components/shared/DemoControls';
import { LESSON_ATTACKS } from '@/lib/crypto/status';
import { QUANTUM_RECORDS, RESOURCE_ESTIMATES } from '@/lib/crypto/quantum-threat';
import { qubitWords } from '../Quantum/shared';
import { Dark } from './shared';

/**
 * Four open questions as cards: is any of it provably hard, when will a quantum computer arrive,
 * why most real breaks are implementation mistakes, and how to stay able to change algorithms.
 * Choose a card to open it.
 */

const LINK = 'text-primary underline underline-offset-2';

type Id = 'hard' | 'quantum' | 'implementation' | 'agility';

const rsaEstimates = RESOURCE_ESTIMATES.filter((e) => e.target === 'RSA-2048' && e.physicalQubits !== null);
const firstEstimate = rsaEstimates[0];
const lastEstimate = rsaEstimates[rsaEstimates.length - 1];
const largestShor = QUANTUM_RECORDS.filter((r) => r.method.startsWith('Shor')).reduce((m, r) => (r.bits > m.bits ? r : m));
const misuse = LESSON_ATTACKS.filter((a) => a.kind === 'reuse' || a.kind === 'leak').length;

const CARDS: { id: Id; title: string; short: string; stat: { value: string; label: string }; body: React.ReactNode }[] = [
  {
    id: 'hard',
    title: 'Is any of this provably hard?',
    short: 'No. Every public-key scheme rests on a problem nobody has proved hard.',
    stat: { value: 'none', label: 'hardness proofs for factoring, discrete logarithms or LWE' },
    body: (
      <>
        <p>
          Nobody has proved that factoring, discrete logarithms or learning with errors are hard. A proof that any one-way function exists would already show P ≠ NP,
          the most famous open problem in computer science, so a proof is not expected soon. What there is instead: decades of failed attacks, and reductions such as
          Oded Regev’s of 2005, which shows that solving learning with errors on average would solve certain lattice problems in their worst case, at least for a quantum computer.
        </p>
        <p>
          New problems need years of that scrutiny. SIKE and Rainbow passed several rounds of NIST’s process before classical attacks broke them, and in 2024 a
          claimed quantum algorithm for lattice problems was withdrawn after a bug was found. See also{' '}
          <Link href="/p-versus-np/cryptography" className={LINK}>
            P versus NP: cryptography
          </Link>{' '}
          and{' '}
          <Link href="/cryptography/lattices" className={LINK}>
            Lattices
          </Link>
          .
        </p>
      </>
    ),
  },
  {
    id: 'quantum',
    title: 'When will a quantum computer break RSA?',
    short: 'Nobody knows, but the estimated machine keeps shrinking.',
    stat: {
      value: `${qubitWords(firstEstimate.physicalQubits as number)} → ${qubitWords(lastEstimate.physicalQubits as number)}`,
      label: `physical qubits estimated for RSA-2048, ${firstEstimate.year} to ${lastEstimate.year}`,
    },
    body: (
      <>
        <p>
          Published estimates of the machine needed to factor a 2048-bit RSA modulus have fallen from about {qubitWords(firstEstimate.physicalQubits as number)}{' '}
          physical qubits ({firstEstimate.authors}, {firstEstimate.year}) to under {qubitWords(lastEstimate.physicalQubits as number)} ({lastEstimate.authors},{' '}
          {lastEstimate.year}
          {lastEstimate.caveat.includes('preprint') ? ', a preprint' : ''}), under stated assumptions about error rates and speed. As of November 2026 the largest number factored by Shor’s algorithm on real hardware is still {largestShor.number} ({largestShor.year}), with a
          circuit simplified using knowledge of the answer.
        </p>
        <p>
          The gap is enormous, and nobody can date its closing. That is why key exchange moved first: anything recorded today can be decrypted whenever such a
          machine appears. See also{' '}
          <Link href="/cryptography/the-quantum-threat" className={LINK}>
            The Quantum Threat
          </Link>
          .
        </p>
      </>
    ),
  },
  {
    id: 'implementation',
    title: 'Why do real systems break?',
    short: 'Mostly through mistakes in how the mathematics is used, not the mathematics.',
    stat: { value: `${misuse} of ${LESSON_ATTACKS.length}`, label: 'attacks in this module that exploit reuse or leaks, not weak maths' },
    body: (
      <>
        <p>
          Look back over this module’s attacks: a pad used twice, a reused nonce, an error message that says whether the padding was right, a MAC made by hashing
          the secret and the message together, a signature nonce that repeats. In each the algorithm was sound; the way it was used was not. Side channels add more: time, power or
          electromagnetic emissions that vary with the secret, which is why careful implementations take the same time whatever the key.
        </p>
        <p>
          Post-quantum code is newer and less tested than RSA or elliptic-curve code, which is one reason for deploying it as a hybrid beside the classical scheme.
          See the table in the next tab, and{' '}
          <Link href="/cryptography/modes-and-mistakes" className={LINK}>
            Modes and Mistakes
          </Link>
          .
        </p>
      </>
    ),
  },
  {
    id: 'agility',
    title: 'Can we change algorithms faster next time?',
    short: 'Only if systems are built to swap them: cryptographic agility.',
    stat: { value: '10–20 years', label: 'what earlier transitions took, from standard to full use (NIST IR 8547)' },
    body: (
      <>
        <p>
          NIST’s transition report notes that moving from a new standard to full use in deployed systems has taken 10 to 20 years before. Protocols that negotiate
          their algorithms, such as TLS 1.3 and SSH, could switch key exchange with a software update; hard-coded choices in firmware, smart cards, cars,
          satellites and industrial controllers cannot change so easily.
        </p>
        <p>
          Cryptographic agility means building for the next swap: an inventory of where cryptography is used, algorithm identifiers in every format, and room for
          bigger keys and signatures. The government plans start the same way: find out what you have.
        </p>
      </>
    ),
  },
];

export function QuestionsPanel() {
  const [open, setOpen] = useState<Id>('hard');
  const card = CARDS.find((c) => c.id === open) ?? CARDS[0];
  return (
    <>
      <Dark>
        <div className="grid gap-2 sm:grid-cols-2">
          {CARDS.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={c.id === open}
              onClick={() => setOpen(c.id)}
              className={`rounded-lg border p-3 text-left transition-colors ${c.id === open ? 'border-emerald-400/70 bg-emerald-500/10' : 'border-slate-800 bg-slate-900/60 hover:border-slate-600'}`}
            >
              <div className="text-sm font-semibold text-slate-100">{c.title}</div>
              <div className="mt-1 text-xs text-slate-400">{c.short}</div>
            </button>
          ))}
        </div>
        <div className="space-y-2 rounded-lg border border-slate-800 bg-slate-900/40 p-3 text-sm leading-relaxed text-slate-300">{card.body}</div>
      </Dark>
      <DemoControls>
        <div className="grid gap-3 sm:grid-cols-2">
          <DemoStat value={card.stat.value} label={card.stat.label} />
        </div>
        <DemoNote>Choose a question to open it. The figures come from this module’s dated data, as of November 2026.</DemoNote>
      </DemoControls>
    </>
  );
}
