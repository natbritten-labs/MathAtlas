import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  STRING_THEORY_PAGES,
  getTotalStringTheoryDemos,
} from '@/lib/string-theory-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { StringTheoryIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'String Theory | MathAtlas',
  description:
    'Interactive exploration of String Theory — vibrating strings, worldsheets, extra dimensions, Calabi–Yau manifolds, dualities, D-branes, and holography.',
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
  openGraph: {
    title: 'String Theory - Interactive Learning',
    description:
      'Watch strings vibrate into particles, curl dimensions into Calabi–Yau shapes, and project the universe onto its boundary — all in your browser.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'String Theory - Interactive Learning',
    description:
      'Watch strings vibrate into particles, curl dimensions into Calabi–Yau shapes, and project the universe onto its boundary — all in your browser.',
  },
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
    >
      <p className="text-lg text-foreground/80">
        From a single vibrating string to the eleven-dimensional M-theory web
        through <strong>{totalDemos} interactive demonstrations</strong>.
        Watch vibration modes become particles, curl six dimensions into
        Calabi–Yau shapes, end open strings on D-branes, and project a
        universe onto its boundary — all in your browser.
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
        <Link href="/quantum" className="text-cyan-600 dark:text-cyan-400 hover:underline">
          Quantum Mechanics
        </Link>
        {' '}for the harmonic oscillators inside every string mode.
      </p>
    </ModuleOverviewLayout>
  );
}
