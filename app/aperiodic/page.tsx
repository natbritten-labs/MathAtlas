import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { APERIODIC_PAGES, getTotalAperiodicDemos } from '@/lib/aperiodic-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { AperiodicIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Aperiodic Tilings | MathAtlas',
  description:
    'Interactive exploration of aperiodic tilings — substitution systems, matching rules, Penrose tilings, cut-and-project quasicrystals, and the hat and spectre monotiles discovered in 2022 and 2023.',
  keywords: [
    'aperiodic tiling',
    'hat monotile',
    'spectre monotile',
    'einstein problem',
    'Penrose tiling',
    'substitution system',
    'quasicrystal',
    'David Smith',
    'polykite',
    'mathematics education',
  ],
  openGraph: {
    title: 'Aperiodic Tilings - Interactive Learning',
    description:
      'One shape that tiles the plane and never repeats. Found in 2022 by an amateur with cut-out cardboard, after sixty years of searching.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aperiodic Tilings - Interactive Learning',
    description:
      'One shape that tiles the plane and never repeats. Found in 2022 by an amateur with cut-out cardboard, after sixty years of searching.',
  },
};

export default function AperiodicOverview() {
  const totalDemos = getTotalAperiodicDemos();

  return (
    <ModuleOverviewLayout
      name="Aperiodic Tilings"
      route="/aperiodic"
      accentColor="amber"
      icon={<AperiodicIcon size={64} />}
      pages={APERIODIC_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Most shapes that tile the plane do it the boring way: find a patch,
        repeat it forever. For sixty years the question was whether a single
        shape could tile the plane while <em>never</em> repeating — and the
        record crept down from 20,426 tiles to 104, to 6, to 2, and stopped.
        In November 2022 David Smith, a retired print technician cutting
        shapes out of cardboard, found one. Across{' '}
        <strong>{totalDemos} interactive demonstrations</strong>, build
        tilings by substitution, force aperiodicity with edge rules, slice a
        quasicrystal out of a higher-dimensional lattice, and grow the hat
        and the spectre yourself.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/symmetry" className="text-cyan-600 dark:text-cyan-400 hover:underline">
          Symmetry
        </Link>
        {' '}for the wallpaper groups a periodic tiling must belong to,{' '}
        <Link href="/fractals" className="text-teal-600 dark:text-teal-400 hover:underline">
          Fractals
        </Link>
        {' '}for other things built by substitution, and{' '}
        <Link href="/sphere-packing" className="text-violet-600 dark:text-violet-400 hover:underline">
          Sphere Packing
        </Link>
        {' '}for another question about filling space that stayed open for centuries.
      </p>
    </ModuleOverviewLayout>
  );
}
