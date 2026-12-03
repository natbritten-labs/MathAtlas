import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { PNP_PAGES, getTotalPnpDemos } from '@/lib/p-versus-np-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { PvsNPIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'P versus NP | MathAtlas',
  description:
    'The P versus NP problem in depth. Turing machines and time, NP and certificates, the Cook–Levin theorem, NP-completeness and reductions, circuit lower bounds, the relativisation and natural proofs barriers, randomness, interactive proofs and zero knowledge, the PCP theorem, one-way functions and cryptography, quantum computing, and the state of the problem today.',
  keywords: [
    'P versus NP',
    'P vs NP',
    'NP-complete',
    'Turing machine',
    'Cook–Levin theorem',
    'polynomial time',
    'reductions',
    'circuit complexity',
    'relativisation',
    'natural proofs',
    'BPP',
    'interactive proofs',
    'sum-check protocol',
    'zero-knowledge proof',
    'PCP theorem',
    'hardness of approximation',
    'one-way functions',
    'Shor’s algorithm',
    'Grover’s algorithm',
    'Millennium Prize Problems',
  ],
  openGraph: {
    title: 'P versus NP - Is Finding as Easy as Checking?',
    description:
      'Program a Turing machine, compile it into a formula, build oracle worlds, catch a lying prover, and see what turns on the most famous open problem in computer science.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'P versus NP - Is Finding as Easy as Checking?',
    description: 'Fifty years, a million dollars, and three theorems explaining why nobody has solved it.',
  },
};

export default function PVersusNPOverview() {
  const totalDemos = getTotalPnpDemos();

  return (
    <ModuleOverviewLayout
      name="P versus NP"
      route="/p-versus-np"
      accentColor="indigo"
      icon={<PvsNPIcon size={64} />}
      pages={PNP_PAGES}
    >
      <p className="text-lg text-foreground/80">
        A filled-in Sudoku takes a moment to check and can take an afternoon to solve. Is that gap
        real, or have we just not been clever enough? That is the P versus NP problem, open since
        1971 and carrying a million-dollar prize. This module goes inside the question across{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. Program a Turing machine, then
        watch its entire run compiled into a logic formula and solved. Find the smallest circuit for
        every small function. Build an imaginary world where P equals NP and another where it does
        not, and see why that dooms most proof strategies. Catch a lying prover with a handful of
        random questions, prove you know a secret without revealing it, and find out what a quantum
        computer would and would not change.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/computational-complexity" className="text-fuchsia-600 dark:text-fuchsia-400 hover:underline">
          Computational Complexity
        </Link>
        {' '}for satisfiability, search algorithms and the Exponential Time Hypothesis,{' '}
        <Link href="/algorithms" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Algorithms
        </Link>
        {' '}for running times,{' '}
        <Link href="/logic" className="text-blue-600 dark:text-blue-400 hover:underline">
          Mathematical Logic
        </Link>
        {' '}for proofs and Gödel, and{' '}
        <Link href="/quantum" className="text-purple-600 dark:text-purple-400 hover:underline">
          Quantum
        </Link>
        {' '}for qubits and amplitudes.
      </p>
    </ModuleOverviewLayout>
  );
}
