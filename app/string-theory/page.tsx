import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  STRING_THEORY_PAGES,
  getTotalStringTheoryDemos,
} from '@/lib/string-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { StringTheoryIcon } from '@/components/shared/ModuleIcons';
import { StringTheoryRoom } from '@/components/StringTheory/Room/StringTheoryRoom';
import { moduleSearchTitle, moduleShareMetadata } from '@/lib/share/metadata';

export const metadata: Metadata = {
  title: moduleSearchTitle('string-theory'),
  description:
    'Change the vibration of a string and explore how extra dimensions can curl up. See how branes and dualities fit into string theory.',
  keywords: [
    'string theory',
    'superstrings',
    'M-theory',
    'Calabi-Yau manifolds',
    'extra dimensions',
    'D-branes',
    'AdS/CFT',
    'holography',
    'quantum gravity',
    'mathematics education',
  ],
  ...moduleShareMetadata('string-theory'),
};

export default function StringTheoryOverview() {
  const totalDemos = getTotalStringTheoryDemos();

  return (
    <ModuleOverviewLayout
      name="String Theory"
      route="/string-theory"
      accentColor="indigo"
      icon={<StringTheoryIcon size={64} />}
      pages={STRING_THEORY_PAGES}
      room={<StringTheoryRoom />}
    >
      <p className="text-lg text-foreground/80">
        {metadata.description}
        <strong className="mt-2 block text-base text-module">{totalDemos} interactive demos</strong>
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/relativity" className="text-amber-600 dark:text-amber-400 hover:underline">
          Relativity
        </Link>
        {' '}for the gravity that strings quantize,{' '}
        <Link href="/particle-physics" className="text-rose-600 dark:text-rose-400 hover:underline">
          Particle Physics
        </Link>
        {' '}for the Standard Model that compactifications must reproduce, and{' '}
        <Link href="/quantum-mechanics" className="text-emerald-600 dark:text-emerald-400 hover:underline">
          Quantum Mechanics
        </Link>
        {' '}for the harmonic oscillators inside every string mode.
      </p>
    </ModuleOverviewLayout>
  );
}
