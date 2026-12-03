import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  SPHERE_PACKING_PAGES,
  getTotalSpherePackingDemos,
} from '@/lib/sphere-packing-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { SpherePackingIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Sphere Packing | MathAtlas',
  description:
    'Interactive exploration of sphere packing — Kepler’s conjecture, kissing numbers, lattices, E8 and the Leech lattice, error-correcting codes, and the 2025–2026 breakthroughs that moved bounds untouched for decades.',
  keywords: [
    'sphere packing',
    'Kepler conjecture',
    'kissing number',
    'E8 lattice',
    'Leech lattice',
    'Viazovska',
    'Klartag',
    'lattice packing',
    'Golay code',
    'mathematics education',
  ],
  openGraph: {
    title: 'Sphere Packing - Interactive Learning',
    description:
      'From stacking oranges in 1611 to a machine-checked proof in 2026 — pour spheres, orbit the E8 root system, and watch a random ellipsoid break a 78-year record.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sphere Packing - Interactive Learning',
    description:
      'From stacking oranges in 1611 to a machine-checked proof in 2026 — pour spheres, orbit the E8 root system, and watch a random ellipsoid break a 78-year record.',
  },
};

export default function SpherePackingOverview() {
  const totalDemos = getTotalSpherePackingDemos();

  return (
    <ModuleOverviewLayout
      name="Sphere Packing"
      route="/sphere-packing"
      accentColor="violet"
      icon={<SpherePackingIcon size={64} />}
      pages={SPHERE_PACKING_PAGES}
    >
      <p className="text-lg text-foreground/80">
        How much of space can you fill with equal spheres? Kepler guessed the
        answer in 1611 and it took almost four centuries to prove — and in
        every dimension except 1, 2, 3, 8 and 24 nobody knows to this day.
        Follow the question through{' '}
        <strong>{totalDemos} interactive demonstrations</strong>: pour
        thousands of spheres into a box, orbit the 240 roots of E₈, watch a
        random ellipsoid inflate its way to a 2025 record, and see an AI move
        a bound that had not shifted since 1978.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/lie-groups" className="text-rose-600 dark:text-rose-400 hover:underline">
          Lie Groups
        </Link>
        {' '}for the root systems behind E₈,{' '}
        <Link href="/information-theory" className="text-amber-600 dark:text-amber-400 hover:underline">
          Information Theory
        </Link>
        {' '}for the codes that are secretly packings, and{' '}
        <Link href="/fourier" className="text-purple-600 dark:text-purple-400 hover:underline">
          Fourier Analysis
        </Link>
        {' '}for the transforms that certify the upper bounds.
      </p>
    </ModuleOverviewLayout>
  );
}
