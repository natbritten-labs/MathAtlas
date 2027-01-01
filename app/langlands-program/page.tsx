import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { LANGLANDS_PAGES, getTotalLanglandsDemos } from '@/lib/langlands-program-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { LanglandsRoom } from '@/components/Langlands/Room/LanglandsRoom';
import { LanglandsProgramIcon } from '@/components/shared/ModuleIcons';
import { moduleShareMetadata } from '@/lib/share/metadata';

const totalDemos = getTotalLanglandsDemos();

export const metadata: Metadata = {
  title: `The Langlands Program in ${totalDemos} Interactive Demos | MathAtlas`,
  description:
    'Count points on elliptic curves and compare them with the coefficients of modular forms. Explore the Langlands program one prime at a time.',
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
  ...moduleShareMetadata('langlands-program'),
};

export default function LanglandsProgramOverview() {
  return (
    <ModuleOverviewLayout
      name="The Langlands Program"
      route="/langlands-program"
      accentColor="violet"
      icon={<LanglandsProgramIcon size={64} />}
      pages={LANGLANDS_PAGES}
      room={<LanglandsRoom />}
    >
      <p className="text-lg text-foreground/80">
        Explore the Langlands program through <strong>{totalDemos} interactive demos</strong>.
        Count points on an elliptic curve, then see how those counts predict the coefficients
        of a modular form, one prime at a time.
      </p>
      <p className="mt-3 text-foreground/80">
        In 1967, Robert Langlands wrote to André Weil proposing a connection between the
        symmetries of equations and a class of highly symmetric functions. Start with the
        roots of a cubic and find their pattern in an infinite product. Then explore the
        modularity theorem behind Fermat&rsquo;s Last Theorem, locate the zeros of an L-function,
        and discover which parts of the program remain open.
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
