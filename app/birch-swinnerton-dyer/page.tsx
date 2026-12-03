import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { BSD_PAGES, getTotalBsdDemos } from '@/lib/birch-swinnerton-dyer-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { BsdIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Birch and Swinnerton-Dyer | MathAtlas',
  description:
    'The Birch and Swinnerton-Dyer conjecture, one of the seven Millennium Prize problems, built from the ground up and computed live: congruent numbers, the chord-and-tangent group law, generators and torsion, point counts modulo primes, the L-function of an elliptic curve, heights and the regulator, the real period and Tamagawa numbers, the full formula, the Tate–Shafarevich group, Heegner points, rank statistics and where the problem stands.',
  keywords: [
    'Birch and Swinnerton-Dyer conjecture',
    'Millennium Prize problems',
    'elliptic curves',
    'rational points',
    'congruent number problem',
    'group law',
    'Mordell–Weil theorem',
    'rank of an elliptic curve',
    'torsion points',
    'Nagell–Lutz theorem',
    'Mazur’s theorem',
    'L-function',
    'modularity theorem',
    'canonical height',
    'regulator',
    'real period',
    'arithmetic–geometric mean',
    'Tamagawa numbers',
    'Tate–Shafarevich group',
    'Selmer group',
    'Heegner points',
    'Gross–Zagier theorem',
    'Kolyvagin',
    'Bhargava–Shankar',
  ],
  openGraph: {
    title: 'Birch and Swinnerton-Dyer - Counting the Points on a Curve',
    description:
      'Add points by chords and tangents, count them modulo primes, build the L-function, compute every term of the formula and watch Sha come out a perfect square, then see what is proved and what is open.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Birch and Swinnerton-Dyer - Counting the Points on a Curve',
    description: 'The Millennium problem about rational points on elliptic curves, computed live.',
  },
};

export default function BsdOverview() {
  const totalDemos = getTotalBsdDemos();

  return (
    <ModuleOverviewLayout
      name="Birch and Swinnerton-Dyer"
      route="/birch-swinnerton-dyer"
      accentColor="amber"
      icon={<BsdIcon size={64} />}
      pages={BSD_PAGES}
    >
      <p className="text-lg text-foreground/80">
        An elliptic curve is the set of solutions of an equation like y² = x³ − x + 1, and its rational
        points, the solutions in fractions, form a group: a line through two of them meets the curve in a
        third. Some curves have finitely many rational points and some have infinitely many, and nobody
        knows an algorithm that always tells which. In the early 1960s Bryan Birch and Peter
        Swinnerton-Dyer counted points modulo primes on an early computer and saw that curves with many
        rational points have slightly more points modulo primes. Their conjecture, one of the seven
        Millennium Prize problems, says a function built from those counts vanishes at one point to
        exactly the number of independent rational points, and predicts its leading value term by term.
        It is still open. This module computes both sides through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>: turn right triangles into points, add
        points in exact fractions, find generators and torsion, count points modulo primes and rerun the
        original experiment, build the L-function and watch it vanish, measure points by their heights,
        put the whole formula together, build a rational point from a modular form, and see what has been
        proved, what has been claimed and what is open.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/algebraic-geometry" className="text-violet-600 dark:text-violet-400 hover:underline">
          Algebraic Geometry
        </Link>
        {' '}for elliptic curves and the group law over the real numbers,{' '}
        <Link href="/langlands-program" className="text-violet-600 dark:text-violet-400 hover:underline">
          Langlands Program
        </Link>
        {' '}for modular forms, modularity and L-functions in general,{' '}
        <Link href="/number-theory" className="text-indigo-600 dark:text-indigo-400 hover:underline">
          Number Theory
        </Link>
        {' '}for primes and modular arithmetic,{' '}
        <Link href="/p-adic-numbers" className="text-amber-600 dark:text-amber-400 hover:underline">
          p-adic Numbers
        </Link>
        {' '}for working one prime at a time,{' '}
        <Link href="/complex-analysis" className="text-orange-600 dark:text-orange-400 hover:underline">
          Complex Analysis
        </Link>
        {' '}for analytic continuation, and{' '}
        <Link href="/riemann-hypothesis" className="text-fuchsia-600 dark:text-fuchsia-400 hover:underline">
          Riemann Hypothesis
        </Link>
        {' '}for another Millennium problem about an L-function.
      </p>
    </ModuleOverviewLayout>
  );
}
