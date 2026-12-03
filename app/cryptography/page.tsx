import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { CRYPTOGRAPHY_PAGES, getTotalCryptographyDemos } from '@/lib/cryptography-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { CryptographyIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Cryptography | MathAtlas',
  description:
    'Cryptography by making and breaking codes: substitution and Vigenère ciphers and the statistics that break them, the one-time pad, AES round by round, modes of operation and padding oracles, SHA-256 and birthday collisions, Diffie–Hellman and discrete logarithms, RSA and its textbook breaks, factoring algorithms, elliptic-curve cryptography, zero-knowledge proofs, the quantum threat, lattices and the post-quantum standards.',
  keywords: [
    'cryptography',
    'substitution cipher',
    'frequency analysis',
    'Vigenère cipher',
    'index of coincidence',
    'one-time pad',
    'perfect secrecy',
    'AES',
    'block cipher modes',
    'padding oracle attack',
    'SHA-256',
    'birthday attack',
    'Diffie–Hellman',
    'discrete logarithm',
    'RSA',
    'Wiener’s attack',
    'integer factorisation',
    'quadratic sieve',
    'elliptic-curve cryptography',
    'ECDSA',
    'zero-knowledge proofs',
    'Shor’s algorithm',
    'learning with errors',
    'ML-KEM',
    'post-quantum cryptography',
  ],
  openGraph: {
    title: 'Cryptography - Making and Breaking Codes',
    description:
      'Every cipher runs live and every attack breaks something: frequency analysis, AES, padding oracles, RSA, elliptic curves, zero knowledge, Shor’s algorithm and lattices.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Cryptography - Making and Breaking Codes',
    description: 'Ciphers you can run and attacks you can watch, from Caesar to post-quantum lattices.',
  },
};

export default function CryptographyOverview() {
  const totalDemos = getTotalCryptographyDemos();

  return (
    <ModuleOverviewLayout
      name="Cryptography"
      route="/cryptography"
      accentColor="emerald"
      icon={<CryptographyIcon size={64} />}
      pages={CRYPTOGRAPHY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Cryptography is the mathematics of keeping secrets in public: scrambling a message so that only the
        holder of a key can read it, agreeing a key with someone you have never met while others listen,
        and signing a message so that nobody can forge it. Its history is a contest between makers and
        breakers, and every lasting idea in it came from a break. This module plays both sides through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>: every cipher runs live, and every attack
        actually breaks something. Break substitution and Vigenère ciphers by their statistics, reuse a
        one-time pad, step through AES and SHA-256 on official test vectors, decrypt a message through a
        padding oracle, find hash collisions, agree keys in public and break them in weak groups, make and
        break RSA keys, race factoring algorithms, sign with elliptic curves, prove a secret without
        revealing it, see what a quantum computer would break, and encrypt with the noisy lattices that
        are replacing RSA.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/number-theory" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Number Theory
        </Link>
        {' '}for modular arithmetic and primes,{' '}
        <Link href="/information-theory" className="text-teal-600 dark:text-teal-400 hover:underline">
          Information Theory
        </Link>
        {' '}for entropy and Shannon’s other great paper,{' '}
        <Link href="/computational-complexity" className="text-cyan-600 dark:text-cyan-400 hover:underline">
          Computational Complexity
        </Link>
        {' '}and{' '}
        <Link href="/p-versus-np" className="text-rose-600 dark:text-rose-400 hover:underline">
          P versus NP
        </Link>
        {' '}for why hard problems make security possible,{' '}
        <Link href="/quantum" className="text-purple-600 dark:text-purple-400 hover:underline">
          Quantum
        </Link>
        {' '}for Shor’s and Grover’s algorithms, and{' '}
        <Link href="/birch-swinnerton-dyer" className="text-amber-600 dark:text-amber-400 hover:underline">
          Birch and Swinnerton-Dyer
        </Link>
        {' '}for the elliptic curves behind modern keys.
      </p>
    </ModuleOverviewLayout>
  );
}
