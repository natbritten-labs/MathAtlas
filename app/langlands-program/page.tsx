import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LANGLANDS_PAGES, getTotalLanglandsDemos } from '@/lib/langlands-program-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { LanglandsProgramIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'The Langlands Program | MathAtlas',
  description:
    'A web of conjectures linking number theory to symmetry. Reciprocity laws, modular forms and Hecke operators, elliptic curves and the modularity theorem, L-functions, the Sato–Tate law, Galois representations, adeles, the dual group and functoriality, Weil’s Rosetta stone, and the geometric Langlands proof.',
  keywords: [
    'Langlands program',
    'reciprocity law',
    'Frobenius element',
    'Chebotarev density theorem',
    'modular forms',
    'Hecke operators',
    'Ramanujan tau function',
    'elliptic curves',
    'modularity theorem',
    'Fermat’s Last Theorem',
    'L-functions',
    'Birch and Swinnerton-Dyer conjecture',
    'Sato–Tate conjecture',
    'Galois representations',
    'adeles',
    'automorphic representations',
    'Langlands dual group',
    'functoriality',
    'geometric Langlands',
    'fundamental lemma',
  ],
  openGraph: {
    title: 'The Langlands Program - A Bridge Across Mathematics',
    description:
      'Count solutions modulo primes, then find the same numbers inside modular forms. Reciprocity, modularity, L-functions, functoriality and the geometric Langlands proof, with every claim computed live.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'The Langlands Program - A Bridge Across Mathematics',
    description: 'Two sides of mathematics that keep producing the same numbers.',
  },
};

export default function LanglandsProgramOverview() {
  const totalDemos = getTotalLanglandsDemos();

  return (
    <ModuleOverviewLayout
      name="The Langlands Program"
      route="/langlands-program"
      accentColor="violet"
      icon={<LanglandsProgramIcon size={64} />}
      pages={LANGLANDS_PAGES}
    >
      <p className="text-lg text-foreground/80">
        In 1967 Robert Langlands wrote a seventeen-page letter to André Weil, proposing that two
        distant parts of mathematics are secretly one. On one side are equations and their symmetries:
        how many solutions a polynomial has modulo each prime. On the other are functions with an
        almost impossible amount of symmetry: modular forms and their relatives. The Langlands program
        says the two sides produce the same numbers. This module&rsquo;s{' '}
        <strong>{totalDemos} interactive demonstrations</strong> compute both sides in your browser
        and let you watch them agree. Find the law that governs the roots of a cubic inside an
        infinite product. Check the theorem behind Fermat&rsquo;s Last Theorem one prime at a time.
        Locate the zeros of an L-function, fill in the Sato&ndash;Tate semicircle, and turn a root
        system into its dual. Then see what is proved, what is not, and what fell in the last few years.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/number-theory" className="text-amber-600 dark:text-amber-400 hover:underline">
          Number Theory
        </Link>
        {' '}for modular arithmetic and the zeta function,{' '}
        <Link href="/galois-theory" className="text-purple-600 dark:text-purple-400 hover:underline">
          Galois Theory
        </Link>
        {' '}for the symmetries of roots,{' '}
        <Link href="/algebraic-geometry" className="text-violet-600 dark:text-violet-400 hover:underline">
          Algebraic Geometry
        </Link>
        {' '}for elliptic curves,{' '}
        <Link href="/p-adic-numbers" className="text-teal-600 dark:text-teal-400 hover:underline">
          p-adic Numbers
        </Link>
        {' '}for arithmetic one prime at a time, and{' '}
        <Link href="/lie-groups" className="text-rose-600 dark:text-rose-400 hover:underline">
          Lie Groups
        </Link>
        {' '}for root systems.
      </p>
    </ModuleOverviewLayout>
  );
}
