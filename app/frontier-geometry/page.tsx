import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import {
  FRONTIER_GEOMETRY_PAGES,
  getTotalFrontierGeometryDemos,
} from '@/lib/frontier-geometry-config';
import { ModuleOverviewLayout } from '@/components/shared/ModuleOverviewLayout';
import { FrontierGeometryIcon } from '@/components/shared/ModuleIcons';

export const metadata: Metadata = {
  title: 'Frontier Geometry | MathAtlas',
  description:
    'Shapes from the last few years of research — the unit distance conjecture an AI model disproved, the Noperthedron, the moving sofa, the Kakeya needle problem in three dimensions, and a chair-shaped tile that fills space without repeating.',
  keywords: [
    'unit distance problem',
    'Erdős',
    'AI mathematics',
    'Noperthedron',
    'Rupert property',
    'Prince Rupert cube',
    'moving sofa problem',
    'Gerver sofa',
    'Kakeya conjecture',
    'Besicovitch set',
    'aperiodic monotile',
    '3D chair tiling',
    'discrete geometry',
    'recent mathematics',
  ],
  openGraph: {
    title: 'Frontier Geometry - Shapes Discovered This Decade',
    description:
      'The unit distance counterexample, the Noperthedron, Gerver’s sofa, Kakeya sets and a 3D monotile — recent geometry you can turn over in your hands.',
    type: 'website',
    siteName: 'MathAtlas',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Frontier Geometry - Shapes Discovered This Decade',
    description:
      'Five problems that fell between 2024 and 2026, each one a shape you can play with.',
  },
};

export default function FrontierGeometryOverview() {
  const totalDemos = getTotalFrontierGeometryDemos();

  return (
    <ModuleOverviewLayout
      name="Frontier Geometry"
      route="/frontier-geometry"
      accentColor="orange"
      icon={<FrontierGeometryIcon size={64} />}
      pages={FRONTIER_GEOMETRY_PAGES}
    >
      <p className="text-lg text-foreground/80">
        Five problems that were open for decades and fell between 2024 and 2026, each one a
        shape you can pick up and turn over &mdash;{' '}
        <strong>{totalDemos} interactive demonstrations</strong>. A point set with more unit
        distances than Erdős thought possible, found by an AI model. A 90-vertex solid that
        cannot pass through a copy of itself. The largest sofa that turns a corner. A needle
        that turns around in no area at all, and the 2025 proof that in three dimensions
        the set it sweeps is never thin. And a chair-shaped tile that claims to fill space
        without ever repeating. Each lesson is honest about what is proved, what is
        computer-checked, and what is still a preprint.
      </p>
      <p className="text-sm text-muted-foreground mt-3">
        See also:{' '}
        <Link href="/aperiodic" className="text-amber-600 dark:text-amber-400 hover:underline">
          Aperiodic Tilings
        </Link>
        {' '}for the hat, the spectre, and the two-dimensional story the chair continues,{' '}
        <Link href="/sphere-packing" className="text-violet-600 dark:text-violet-400 hover:underline">
          Sphere Packing
        </Link>
        {' '}for kissing numbers and another place machines are now finding records,{' '}
        <Link href="/measure-theory" className="text-rose-600 dark:text-rose-400 hover:underline">
          Measure Theory
        </Link>
        {' '}for the measure-zero sets behind Kakeya, and{' '}
        <Link href="/number-theory" className="text-amber-600 dark:text-amber-400 hover:underline">
          Number Theory
        </Link>
        {' '}for the sums of two squares that power the unit distance grid.
      </p>
    </ModuleOverviewLayout>
  );
}
